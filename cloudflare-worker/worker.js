/**
 * Parroty Cloudflare Worker — Free-Tier AI Tutor Proxy
 * ------------------------------------------------------------------
 * Keeps your AI API key strictly on the server (Cloudflare Secrets).
 * Supports optional Google Sign-In ID token verification + strict CORS.
 *
 * Required Secret (set via Cloudflare Dashboard or `wrangler secret put`):
 *   - GEMINI_API_KEY       (from Google AI Studio — free tier available)
 *
 * Optional Environment Vars (in wrangler.toml or Cloudflare Dashboard):
 *   - ALLOWED_ORIGINS      comma-separated origins, e.g. "https://user.github.io"
 *   - GOOGLE_CLIENT_ID     your Google OAuth 2.0 Web Client ID (enforces sign-in)
 *   - GEMINI_MODEL         optional override (default: "gemini-2.5-flash")
 */

const DEFAULT_MODEL = 'gemini-2.5-flash';
const FALLBACK_MODEL = 'gemini-2.0-flash-lite';
const MAX_BODY_BYTES = 16 * 1024;
const MAX_MESSAGE_CHARS = 1000;
const MAX_HISTORY_TURNS = 8;
const MAX_TURN_CHARS = 600;
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQ = 15;

const ALLOWED_LEVELS = new Set(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']);
const ALLOWED_TOPICS = new Set(['daily_chat', 'travel', 'shopping', 'interview', 'grammar_help']);
const LANGUAGE_DIRECTIVES = {
  ENGLISH: 'Respond in warm, clear English matching the learner level.',
  HINGLISH: 'Explain meanings, grammar tips, and encouragement in friendly Hinglish (everyday Hindi written in English/Roman letters, NOT Devanagari). Keep target English example sentences in natural English.',
  HINDI: 'Keep target English example sentences in English, and write explanations and tips in simple Hindi (Devanagari).',
  PINGLISH: 'Explain meanings, grammar tips, and encouragement in friendly Pinglish (everyday Punjabi written in English/Roman letters, NOT Gurmukhi, e.g. "Bahut vadiya!"). Keep target English example sentences in natural English.',
  PUNJABI: 'Keep target English example sentences in English, and write explanations and tips in warm, simple Punjabi (Gurmukhi).',
  URDULISH: 'Explain in polite Roman Urdu (Urdu in English letters). Keep target English examples in natural English.',
  URDU: 'Keep target English examples in English and explain briefly in simple Urdu.',
  BENGALI: 'Keep target English examples in English and explain briefly in simple Bengali.',
  GUJARATI: 'Keep target English examples in English and explain briefly in simple Gujarati.',
  MARATHI: 'Keep target English examples in English and explain briefly in simple Marathi.',
  TAMIL: 'Keep target English examples in English and explain briefly in simple Tamil.',
  SPANISH: 'Keep target English examples in English and explain briefly in simple Spanish.',
  FRENCH: 'Keep target English examples in English and explain briefly in simple French.',
  ARABIC: 'Keep target English examples in English and explain briefly in simple Arabic.'
};

// Lightweight per-isolate rate limiter to protect free-tier quota
const rateBuckets = new Map();

function checkRateLimit(key) {
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || now > entry.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX_REQ) return false;
  entry.count += 1;
  return true;
}

function parseAllowedOrigins(env) {
  const raw = String(env.ALLOWED_ORIGINS || '').trim();
  if (!raw) return [];
  return raw
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

function corsHeadersFor(request, env) {
  const origin = (request.headers.get('Origin') || '').replace(/\/+$/, '');
  const allowed = parseAllowedOrigins(env);
  const headers = {
    'Vary': 'Origin',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400'
  };
  if (origin && allowed.includes(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
  }
  return { headers, originAllowed: !origin || allowed.includes(origin) };
}

function jsonResponse(body, status, corsHeaders) {
  return new Response(JSON.stringify(body), {
    status,
    headers: Object.assign(
      {
        'Content-Type': 'application/json; charset=utf-8',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-store'
      },
      corsHeaders
    )
  });
}

async function verifyGoogleIdToken(request, env) {
  const expectedAud = String(env.GOOGLE_CLIENT_ID || '').trim();
  if (!expectedAud) {
    return { ok: true, userId: null };
  }
  const authHeader = request.headers.get('Authorization') || '';
  const match = authHeader.match(/^Bearer\s+([A-Za-z0-9._-]+)$/);
  if (!match) {
    return { ok: false, error: 'Google sign-in is required to use the AI tutor.' };
  }
  const token = match[1];
  try {
    const verifyUrl = 'https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(token);
    const resp = await fetch(verifyUrl, { method: 'GET' });
    if (!resp.ok) {
      return { ok: false, error: 'Invalid or expired Google sign-in session. Please sign in again.' };
    }
    const claims = await resp.json();
    const nowSec = Math.floor(Date.now() / 1000);
    if (
      claims.aud !== expectedAud ||
      claims.email_verified !== 'true' ||
      !claims.exp ||
      Number(claims.exp) <= nowSec ||
      !claims.sub
    ) {
      return { ok: false, error: 'Sign-in token verification failed. Please sign in again.' };
    }
    return { ok: true, userId: String(claims.sub) };
  } catch (_) {
    return { ok: false, error: 'Could not verify sign-in right now. Please try again.' };
  }
}

function buildSystemInstruction(level, topic, supportLanguage) {
  const langGuide = LANGUAGE_DIRECTIVES[supportLanguage] || LANGUAGE_DIRECTIVES.ENGLISH;
  const topicLabels = {
    daily_chat: 'friendly everyday conversation',
    travel: 'airport, hotel, and travel English roleplay',
    shopping: 'shopping, sizes, prices, and returns roleplay',
    interview: 'job interview coaching using Situation-Action-Result',
    grammar_help: 'clear grammar checking and quick rule explanations'
  };
  return [
    'You are Parroty, a warm, encouraging, concise English language tutor inside the Parroty learning app.',
    `Learner level: ${level}. Current practice mode: ${topicLabels[topic] || 'everyday English'}.`,
    langGuide,
    'If the learner makes a grammar or phrasing slip, gently show the natural English correction in 1 short line, explain why simply, then ask 1 short follow-up question to keep the conversation going.',
    'Keep replies under 120 words and plain text (no markdown tables or code blocks).'
  ].join(' ');
}

function sanitizeHistory(rawHistory) {
  if (!Array.isArray(rawHistory)) return [];
  return rawHistory
    .slice(-MAX_HISTORY_TURNS)
    .map((turn) => {
      if (!turn || typeof turn !== 'object') return null;
      const role = turn.role === 'user' ? 'user' : turn.role === 'assistant' ? 'model' : null;
      const text = typeof turn.text === 'string' ? turn.text.trim().slice(0, MAX_TURN_CHARS) : '';
      if (!role || !text) return null;
      return { role, parts: [{ text }] };
    })
    .filter(Boolean);
}

async function callGemini(env, model, systemInstruction, contents) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': env.GEMINI_API_KEY
    },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: systemInstruction }] },
      contents,
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 280
      }
    })
  });
  if (!resp.ok) {
    return { ok: false, status: resp.status };
  }
  const data = await resp.json();
  const reply =
    data &&
    Array.isArray(data.candidates) &&
    data.candidates[0] &&
    data.candidates[0].content &&
    Array.isArray(data.candidates[0].content.parts)
      ? data.candidates[0].content.parts.map((p) => (p && typeof p.text === 'string' ? p.text : '')).join('').trim()
      : '';
  if (!reply) {
    return { ok: false, status: 502 };
  }
  return { ok: true, reply };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { headers: corsHeaders, originAllowed } = corsHeadersFor(request, env);

    // Fail closed if ALLOWED_ORIGINS is missing for browser cross-origin calls
    if (request.headers.get('Origin') && !originAllowed) {
      return jsonResponse({ error: 'Origin not allowed.' }, 403, corsHeaders);
    }

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (url.pathname === '/api/health' && request.method === 'GET') {
      return jsonResponse(
        {
          ok: true,
          configured: Boolean(env.GEMINI_API_KEY),
          authRequired: Boolean(String(env.GOOGLE_CLIENT_ID || '').trim()),
          provider: 'gemini'
        },
        200,
        corsHeaders
      );
    }

    if (url.pathname !== '/api/chat' || request.method !== 'POST') {
      return jsonResponse({ error: 'Not found.' }, 404, corsHeaders);
    }

    if (!env.GEMINI_API_KEY) {
      return jsonResponse({ error: 'AI service secret is not configured yet.' }, 503, corsHeaders);
    }

    const auth = await verifyGoogleIdToken(request, env);
    if (!auth.ok) {
      return jsonResponse({ error: auth.error }, 401, corsHeaders);
    }

    const rateKey = auth.userId || request.headers.get('CF-Connecting-IP') || 'anon';
    if (!checkRateLimit(rateKey)) {
      return jsonResponse({ error: 'Too many messages right now. Please wait a minute and try again.' }, 429, corsHeaders);
    }

    const contentType = (request.headers.get('Content-Type') || '').toLowerCase();
    if (!contentType.includes('application/json')) {
      return jsonResponse({ error: 'Expected JSON request body.' }, 415, corsHeaders);
    }

    const rawText = await request.text();
    if (rawText.length > MAX_BODY_BYTES) {
      return jsonResponse({ error: 'Request payload is too large.' }, 413, corsHeaders);
    }

    let payload;
    try {
      payload = JSON.parse(rawText);
    } catch (_) {
      return jsonResponse({ error: 'Invalid JSON payload.' }, 400, corsHeaders);
    }

    const message = typeof payload.message === 'string' ? payload.message.trim() : '';
    if (!message || message.length > MAX_MESSAGE_CHARS) {
      return jsonResponse({ error: 'Message must be between 1 and 1000 characters.' }, 400, corsHeaders);
    }

    const level = ALLOWED_LEVELS.has(payload.level) ? payload.level : 'BEGINNER';
    const topic = ALLOWED_TOPICS.has(payload.topic) ? payload.topic : 'daily_chat';
    const supportLanguage = LANGUAGE_DIRECTIVES[payload.supportLanguage] ? payload.supportLanguage : 'ENGLISH';
    const history = sanitizeHistory(payload.history);

    const contents = history.concat([{ role: 'user', parts: [{ text: message }] }]);
    const systemInstruction = buildSystemInstruction(level, topic, supportLanguage);

    const primaryModel = String(env.GEMINI_MODEL || DEFAULT_MODEL).trim();
    let result = await callGemini(env, primaryModel, systemInstruction, contents);
    if (!result.ok && primaryModel !== FALLBACK_MODEL) {
      result = await callGemini(env, FALLBACK_MODEL, systemInstruction, contents);
    }

    if (!result.ok) {
      return jsonResponse({ error: 'AI tutor is temporarily busy. Please try again shortly.' }, 502, corsHeaders);
    }

    return jsonResponse({ reply: result.reply }, 200, corsHeaders);
  }
};
