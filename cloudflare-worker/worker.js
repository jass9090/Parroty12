const DEFAULT_MODEL = 'gemini-flash-lite-latest';
const FALLBACK_MODELS = ['gemini-flash-latest', 'gemini-2.5-flash-lite'];
const MAX_CHAT_BODY_BYTES = 16 * 1024;
const MAX_PROGRESS_BODY_BYTES = 128 * 1024;
const MAX_MESSAGE_CHARS = 1000;
const MAX_HISTORY_TURNS = 8;
const MAX_TURN_CHARS = 600;
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const LEADERBOARD_CACHE_MS = 20 * 1000;
const LEADERBOARD_TOP_LIMIT = 50;

const ALLOWED_LEVELS = new Set(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']);
const ALLOWED_TOPICS = new Set(['daily_chat', 'travel', 'shopping', 'interview', 'grammar_help']);
const ALLOWED_THEMES = new Set(['light', 'dark', 'auto']);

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

const rateBuckets = new Map();
let leaderboardCache = { at: 0, entries: [] };

function checkRateLimit(key, maxReq) {
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || now > entry.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (entry.count >= maxReq) return false;
  entry.count += 1;
  return true;
}

function parseAllowedOrigins(env) {
  const raw = String(env.ALLOWED_ORIGINS || '').trim();
  if (!raw) return [];
  return raw
    .split(',')
    .map((s) => {
      const trimmed = s.trim();
      if (!trimmed) return '';
      try {
        return new URL(trimmed).origin;
      } catch (_) {
        return trimmed.replace(/\/+$/, '');
      }
    })
    .filter(Boolean);
}

function corsHeadersFor(request, env) {
  const origin = (request.headers.get('Origin') || '').replace(/\/+$/, '');
  const allowed = parseAllowedOrigins(env);
  const headers = {
    'Vary': 'Origin',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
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

function clampInt(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function clampFloat(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n * 100) / 100));
}

function safeHttpsUrl(raw) {
  try {
    const u = new URL(String(raw || ''));
    return u.protocol === 'https:' ? u.href.slice(0, 300) : '';
  } catch (_) {
    return '';
  }
}

function sanitizeShortText(raw, maxLen, fallback) {
  const s = typeof raw === 'string' ? raw.replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLen) : '';
  return s || fallback;
}

function sanitizeStringArray(arr, maxItems, maxItemLen) {
  if (!Array.isArray(arr)) return [];
  const out = [];
  for (const item of arr) {
    if (typeof item === 'string') {
      const clean = item.trim().slice(0, maxItemLen);
      if (clean && !out.includes(clean)) out.push(clean);
      if (out.length >= maxItems) break;
    }
  }
  return out;
}

function getRankTier(xp) {
  if (xp >= 3000) return { id: 'legend', label: 'Legend', icon: '👑', minXp: 3000, nextXp: 3000 };
  if (xp >= 1500) return { id: 'diamond', label: 'Diamond', icon: '💎', minXp: 1500, nextXp: 3000 };
  if (xp >= 700) return { id: 'gold', label: 'Gold', icon: '🥇', minXp: 700, nextXp: 1500 };
  if (xp >= 300) return { id: 'silver', label: 'Silver', icon: '🥈', minXp: 300, nextXp: 700 };
  if (xp >= 100) return { id: 'bronze', label: 'Bronze', icon: '🥉', minXp: 100, nextXp: 300 };
  return { id: 'seed', label: 'Seed', icon: '🥚', minXp: 0, nextXp: 100 };
}

async function shortPublicId(sub) {
  const bytes = new TextEncoder().encode(`parroty_rank_v1:${sub}`);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest).slice(0, 8))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function verifyGoogleIdToken(request, env, required) {
  const expectedAud = String(env.GOOGLE_CLIENT_ID || '').trim();
  const authHeader = request.headers.get('Authorization') || '';
  const match = authHeader.match(/^Bearer\s+([A-Za-z0-9._-]+)$/);

  if (!expectedAud) {
    if (required) {
      return { ok: false, status: 503, error: 'Google Sign-In is not configured on the Worker yet.' };
    }
    return { ok: true, userId: null, name: '', picture: '' };
  }

  if (!match) {
    if (!required) {
      return { ok: true, userId: null, name: '', picture: '' };
    }
    return { ok: false, status: 401, error: 'Please sign in with Google first.' };
  }

  try {
    const verifyUrl = 'https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(match[1]);
    const resp = await fetch(verifyUrl, { method: 'GET' });
    if (!resp.ok) {
      if (!required) return { ok: true, userId: null, name: '', picture: '' };
      return { ok: false, status: 401, error: 'Your Google session expired. Please sign in again.' };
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
      if (!required) return { ok: true, userId: null, name: '', picture: '' };
      return { ok: false, status: 401, error: 'Google sign-in verification failed. Please sign in again.' };
    }
    return {
      ok: true,
      userId: String(claims.sub),
      name: sanitizeShortText(claims.name || claims.given_name, 32, 'Learner'),
      picture: safeHttpsUrl(claims.picture)
    };
  } catch (_) {
    if (!required) return { ok: true, userId: null, name: '', picture: '' };
    return { ok: false, status: 502, error: 'Could not verify Google sign-in right now.' };
  }
}

function sanitizeDailyXpHistory(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const keys = Object.keys(raw)
    .filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k))
    .sort()
    .slice(-90);
  for (const k of keys) {
    out[k] = clampInt(raw[k], 0, 5000, 0);
  }
  return out;
}

function sanitizeLessonProgress(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const keys = Object.keys(raw).slice(0, 300);
  for (const k of keys) {
    const cleanKey = k.trim().slice(0, 64);
    const val = raw[k];
    if (!cleanKey || !val || typeof val !== 'object') continue;
    out[cleanKey] = {
      completed: Boolean(val.completed),
      bestScore: clampInt(val.bestScore, 0, 100, 0),
      attempts: clampInt(val.attempts, 0, 9999, 0)
    };
  }
  return out;
}

function sanitizeGarden(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const item of raw.slice(0, 200)) {
    if (!item || typeof item !== 'object') continue;
    const word = sanitizeShortText(item.word, 40, '');
    if (!word) continue;
    out.push({
      word,
      phonetic: sanitizeShortText(item.phonetic, 60, ''),
      meaning: sanitizeShortText(item.meaning, 220, ''),
      example: sanitizeShortText(item.example, 240, ''),
      tag: sanitizeShortText(item.tag, 32, 'General'),
      level: ALLOWED_LEVELS.has(item.level) ? item.level : 'BEGINNER',
      stage: clampInt(item.stage, 1, 4, 1),
      intervalDays: clampInt(item.intervalDays, 1, 365, 1),
      nextReviewAt: clampInt(item.nextReviewAt, 0, 4102444800000, Date.now()),
      reviews: clampInt(item.reviews, 0, 9999, 0)
    });
  }
  return out;
}

function sanitizeCloudState(rawState, auth) {
  if (!rawState || typeof rawState !== 'object' || !rawState.profile || typeof rawState.profile !== 'object') {
    return null;
  }
  const p = rawState.profile;
  const vocabScore = clampInt(p.vocabScore, 0, 100, 0);
  const grammarScore = clampInt(p.grammarScore, 0, 100, 0);
  const listeningScore = clampInt(p.listeningScore, 0, 100, 0);
  const speakingScore = clampInt(p.speakingScore, 0, 100, 0);
  const readingScore = clampInt(p.readingScore, 0, 100, 0);
  const writingScore = clampInt(p.writingScore, 0, 100, 0);

  const profile = {
    displayName: sanitizeShortText(p.displayName, 32, auth.name || 'Learner'),
    level: ALLOWED_LEVELS.has(p.level) ? p.level : 'BEGINNER',
    supportLanguage: LANGUAGE_DIRECTIVES[p.supportLanguage] ? p.supportLanguage : 'ENGLISH',
    onboardingDone: Boolean(p.onboardingDone),
    dailyGoalMinutes: clampInt(p.dailyGoalMinutes, 5, 120, 15),
    xp: clampInt(p.xp, 0, 500000, 0),
    hearts: clampInt(p.hearts, 0, 5, 5),
    unlimitedHearts: Boolean(p.unlimitedHearts),
    streakDays: clampInt(p.streakDays, 0, 3650, 0),
    lastPracticeDate: typeof p.lastPracticeDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(p.lastPracticeDate) ? p.lastPracticeDate : '',
    todayXp: clampInt(p.todayXp, 0, 5000, 0),
    dailyXpHistory: sanitizeDailyXpHistory(p.dailyXpHistory),
    lessonsCompletedCount: clampInt(p.lessonsCompletedCount, 0, 50000, 0),
    speakingSessionsCount: clampInt(p.speakingSessionsCount, 0, 50000, 0),
    speakingAccuracySum: clampInt(p.speakingAccuracySum, 0, 5000000, 0),
    vocabScore,
    grammarScore,
    listeningScore,
    speakingScore,
    readingScore,
    writingScore,
    soundEffectsEnabled: p.soundEffectsEnabled !== false,
    speechRate: clampFloat(p.speechRate, 0.5, 1.4, 0.9),
    theme: ALLOWED_THEMES.has(p.theme) ? p.theme : 'light',
    completedMissionIds: sanitizeStringArray(p.completedMissionIds, 50, 64),
    completedStoryIds: sanitizeStringArray(p.completedStoryIds, 50, 64),
    unlockedBadgeIds: sanitizeStringArray(p.unlockedBadgeIds, 50, 64)
  };

  const state = {
    profile,
    lessonProgress: sanitizeLessonProgress(rawState.lessonProgress),
    garden: sanitizeGarden(rawState.garden),
    mistakes: [],
    endlessSessionCount: clampInt(rawState.endlessSessionCount, 1, 99999, 1),
    endlessUnitCount: clampInt(rawState.endlessUnitCount, 1, 99999, 1)
  };

  const confidence = Math.min(100, Math.round((vocabScore + grammarScore + listeningScore + speakingScore + readingScore + writingScore) / 6));
  const level = Math.floor(profile.xp / 250) + 1;
  return { state, confidence, level };
}

async function loadAllRankedEntries(env) {
  const now = Date.now();
  if (leaderboardCache.at > 0 && now - leaderboardCache.at < LEADERBOARD_CACHE_MS) {
    return leaderboardCache.entries;
  }
  const entries = [];
  const listed = await env.PARROTY_KV.list({ prefix: 'rank:', limit: 200 });
  const keys = listed && Array.isArray(listed.keys) ? listed.keys : [];
  const values = await Promise.all(
    keys.map((k) => env.PARROTY_KV.get(k.name, 'json').catch(() => null))
  );
  for (const v of values) {
    if (!v || typeof v !== 'object' || !v.id) continue;
    const xp = clampInt(v.xp, 0, 500000, 0);
    entries.push({
      id: String(v.id),
      name: sanitizeShortText(v.name, 32, 'Learner'),
      picture: safeHttpsUrl(v.picture),
      xp,
      streakDays: clampInt(v.streakDays, 0, 3650, 0),
      level: Math.floor(xp / 250) + 1,
      confidence: clampInt(v.confidence, 0, 100, 0),
      tier: getRankTier(xp),
      updatedAt: Number(v.updatedAt) || 0
    });
  }
  entries.sort((a, b) => {
    if (b.xp !== a.xp) return b.xp - a.xp;
    if (b.streakDays !== a.streakDays) return b.streakDays - a.streakDays;
    return a.updatedAt - b.updatedAt;
  });
  const ranked = entries.map((e, idx) => Object.assign({ rank: idx + 1 }, e));
  leaderboardCache = { at: now, entries: ranked };
  return ranked;
}

function buildSystemInstruction(level, topic, supportLanguage, voiceMode) {
  const langGuide = LANGUAGE_DIRECTIVES[supportLanguage] || LANGUAGE_DIRECTIVES.ENGLISH;
  const topicLabels = {
    daily_chat: 'friendly everyday conversation',
    travel: 'airport, hotel, and travel English roleplay',
    shopping: 'shopping, sizes, prices, and returns roleplay',
    interview: 'job interview coaching using Situation-Action-Result',
    grammar_help: 'clear grammar checking and quick rule explanations'
  };
  const styleRule = voiceMode
    ? 'This is a live spoken voice conversation. Reply in 1 to 3 short, natural spoken sentences (under 45 words total). Avoid emojis, bullet points, asterisks, and markdown.'
    : 'Keep replies under 120 words and plain text (no markdown tables or code blocks).';
  return [
    'You are Parroty, a warm, encouraging, concise English language tutor inside the Parroty learning app.',
    `Learner level: ${level}. Current practice mode: ${topicLabels[topic] || 'everyday English'}.`,
    langGuide,
    'If the learner makes a grammar or phrasing slip, gently show the natural English correction in 1 short line, explain why simply, then ask 1 short follow-up question to keep the conversation going.',
    styleRule
  ].join(' ');
}

function buildContents(rawHistory, currentMessage) {
  const rawTurns = Array.isArray(rawHistory)
    ? rawHistory
        .slice(-MAX_HISTORY_TURNS)
        .map((turn) => {
          if (!turn || typeof turn !== 'object') return null;
          const role = turn.role === 'user' ? 'user' : turn.role === 'assistant' ? 'model' : null;
          const text = typeof turn.text === 'string' ? turn.text.trim().slice(0, MAX_TURN_CHARS) : '';
          if (!role || !text) return null;
          return { role, text };
        })
        .filter(Boolean)
    : [];

  rawTurns.push({ role: 'user', text: currentMessage });

  while (rawTurns.length > 1 && rawTurns[0].role !== 'user') {
    rawTurns.shift();
  }

  const merged = [];
  for (const turn of rawTurns) {
    const prev = merged[merged.length - 1];
    if (prev && prev.role === turn.role) {
      prev.parts[0].text = `${prev.parts[0].text}\n${turn.text}`.slice(0, MAX_MESSAGE_CHARS);
    } else {
      merged.push({ role: turn.role, parts: [{ text: turn.text }] });
    }
  }
  return merged;
}

function formatGeminiError(status, rawStatus) {
  if (status === 401 || status === 403 || rawStatus === 'PERMISSION_DENIED') {
    return 'Gemini API key permission error. Check your GEMINI_API_KEY secret in Cloudflare.';
  }
  if (status === 400 && rawStatus === 'INVALID_ARGUMENT') {
    return 'AI request was rejected by Gemini (check GEMINI_API_KEY validity).';
  }
  if (status === 404 || rawStatus === 'NOT_FOUND') {
    return 'Configured AI model was not found. Redeploy the updated worker.js.';
  }
  if (status === 429 || rawStatus === 'RESOURCE_EXHAUSTED') {
    return 'Free-tier AI rate limit reached. Please wait a minute and try again.';
  }
  return 'AI tutor is temporarily busy. Please try again shortly.';
}

async function callGemini(env, model, systemInstruction, contents) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  let resp;
  try {
    resp = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': env.GEMINI_API_KEY
      },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemInstruction }] },
        contents,
        generationConfig: {
          maxOutputTokens: 700
        }
      })
    });
  } catch (_) {
    return { ok: false, status: 502, rawStatus: 'NETWORK_ERROR' };
  }

  let data = null;
  try {
    data = await resp.json();
  } catch (_) {
    data = null;
  }

  if (!resp.ok) {
    const rawStatus = data && data.error && typeof data.error.status === 'string' ? data.error.status : '';
    return { ok: false, status: resp.status, rawStatus };
  }

  const parts =
    data &&
    Array.isArray(data.candidates) &&
    data.candidates[0] &&
    data.candidates[0].content &&
    Array.isArray(data.candidates[0].content.parts)
      ? data.candidates[0].content.parts
      : [];

  const reply = parts
    .filter((p) => p && !p.thought && typeof p.text === 'string')
    .map((p) => p.text)
    .join('')
    .trim();

  if (!reply) {
    return { ok: false, status: 502, rawStatus: 'EMPTY_REPLY' };
  }
  return { ok: true, reply, model };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { headers: corsHeaders, originAllowed } = corsHeadersFor(request, env);

    if (request.headers.get('Origin') && !originAllowed) {
      return jsonResponse({ error: 'Origin not allowed.' }, 403, corsHeaders);
    }

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (url.pathname === '/api/health' && request.method === 'GET') {
      const configuredModel = String(env.GEMINI_MODEL || DEFAULT_MODEL).trim();
      return jsonResponse(
        {
          ok: true,
          configured: Boolean(env.GEMINI_API_KEY),
          authRequired: Boolean(String(env.GOOGLE_CLIENT_ID || '').trim()),
          cloudSyncEnabled: Boolean(env.PARROTY_KV),
          provider: 'gemini',
          model: configuredModel
        },
        200,
        corsHeaders
      );
    }

    if (url.pathname === '/api/leaderboard' && request.method === 'GET') {
      const ipKey = 'lb:' + (request.headers.get('CF-Connecting-IP') || 'anon');
      if (!checkRateLimit(ipKey, 60)) {
        return jsonResponse({ error: 'Too many requests. Please wait a moment.' }, 429, corsHeaders);
      }
      if (!env.PARROTY_KV) {
        return jsonResponse({ error: 'Cloud storage (PARROTY_KV) is not connected on the Worker yet.', cloudSyncEnabled: false }, 503, corsHeaders);
      }
      const auth = await verifyGoogleIdToken(request, env, false);
      const myPubId = auth.ok && auth.userId ? await shortPublicId(auth.userId) : '';
      const ranked = await loadAllRankedEntries(env);
      const myRank = myPubId ? ranked.find((r) => r.id === myPubId) || null : null;
      return jsonResponse(
        {
          ok: true,
          totalUsers: ranked.length,
          entries: ranked.slice(0, LEADERBOARD_TOP_LIMIT),
          myRank
        },
        200,
        corsHeaders
      );
    }

    if (url.pathname === '/api/progress' && request.method === 'GET') {
      if (!env.PARROTY_KV) {
        return jsonResponse({ error: 'Cloud storage (PARROTY_KV) is not connected on the Worker yet.' }, 503, corsHeaders);
      }
      const auth = await verifyGoogleIdToken(request, env, true);
      if (!auth.ok) {
        return jsonResponse({ error: auth.error }, auth.status, corsHeaders);
      }
      if (!checkRateLimit('pg:' + auth.userId, 30)) {
        return jsonResponse({ error: 'Too many sync requests. Please wait a moment.' }, 429, corsHeaders);
      }
      const saved = await env.PARROTY_KV.get(`progress:${auth.userId}`, 'json');
      const myPubId = await shortPublicId(auth.userId);
      const ranked = await loadAllRankedEntries(env);
      const myRank = ranked.find((r) => r.id === myPubId) || null;
      return jsonResponse(
        {
          ok: true,
          state: saved && saved.state ? saved.state : null,
          updatedAt: saved && saved.updatedAt ? saved.updatedAt : null,
          totalUsers: ranked.length,
          myRank
        },
        200,
        corsHeaders
      );
    }

    if (url.pathname === '/api/progress' && request.method === 'PUT') {
      if (!env.PARROTY_KV) {
        return jsonResponse({ error: 'Cloud storage (PARROTY_KV) is not connected on the Worker yet.' }, 503, corsHeaders);
      }
      const auth = await verifyGoogleIdToken(request, env, true);
      if (!auth.ok) {
        return jsonResponse({ error: auth.error }, auth.status, corsHeaders);
      }
      if (!checkRateLimit('pw:' + auth.userId, 20)) {
        return jsonResponse({ error: 'Syncing too fast. Please wait a few seconds.' }, 429, corsHeaders);
      }
      const contentType = (request.headers.get('Content-Type') || '').toLowerCase();
      if (!contentType.includes('application/json')) {
        return jsonResponse({ error: 'Expected JSON request body.' }, 415, corsHeaders);
      }
      const rawText = await request.text();
      if (rawText.length > MAX_PROGRESS_BODY_BYTES) {
        return jsonResponse({ error: 'Progress payload is too large.' }, 413, corsHeaders);
      }
      let body;
      try {
        body = JSON.parse(rawText);
      } catch (_) {
        return jsonResponse({ error: 'Invalid JSON payload.' }, 400, corsHeaders);
      }
      const cleaned = sanitizeCloudState(body && body.state, auth);
      if (!cleaned) {
        return jsonResponse({ error: 'Invalid progress object.' }, 400, corsHeaders);
      }

      const updatedAt = Date.now();
      const pubId = await shortPublicId(auth.userId);
      const publicRankDoc = {
        id: pubId,
        name: cleaned.state.profile.displayName || auth.name || 'Learner',
        picture: auth.picture || '',
        xp: cleaned.state.profile.xp,
        streakDays: cleaned.state.profile.streakDays,
        level: cleaned.level,
        confidence: cleaned.confidence,
        updatedAt
      };

      await env.PARROTY_KV.put(`progress:${auth.userId}`, JSON.stringify({ state: cleaned.state, updatedAt }));
      await env.PARROTY_KV.put(`rank:${auth.userId}`, JSON.stringify(publicRankDoc));
      leaderboardCache = { at: 0, entries: [] };

      const ranked = await loadAllRankedEntries(env);
      const myRank = ranked.find((r) => r.id === pubId) || null;
      return jsonResponse(
        {
          ok: true,
          updatedAt,
          totalUsers: ranked.length,
          myRank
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

    const auth = await verifyGoogleIdToken(request, env, Boolean(String(env.GOOGLE_CLIENT_ID || '').trim()));
    if (!auth.ok) {
      return jsonResponse({ error: auth.error }, auth.status, corsHeaders);
    }

    const rateKey = 'chat:' + (auth.userId || request.headers.get('CF-Connecting-IP') || 'anon');
    if (!checkRateLimit(rateKey, 15)) {
      return jsonResponse({ error: 'Too many messages right now. Please wait a minute and try again.' }, 429, corsHeaders);
    }

    const contentType = (request.headers.get('Content-Type') || '').toLowerCase();
    if (!contentType.includes('application/json')) {
      return jsonResponse({ error: 'Expected JSON request body.' }, 415, corsHeaders);
    }

    const rawText = await request.text();
    if (rawText.length > MAX_CHAT_BODY_BYTES) {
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
    const voiceMode = payload.voiceMode === true;

    const contents = buildContents(payload.history, message);
    const systemInstruction = buildSystemInstruction(level, topic, supportLanguage, voiceMode);

    const primaryModel = String(env.GEMINI_MODEL || DEFAULT_MODEL).trim();
    const modelChain = [primaryModel].concat(FALLBACK_MODELS).filter((m, idx, arr) => m && arr.indexOf(m) === idx);

    let result = { ok: false, status: 502, rawStatus: '' };
    for (const model of modelChain) {
      result = await callGemini(env, model, systemInstruction, contents);
      if (result.ok) break;
      if (result.status === 401 || result.status === 403 || result.rawStatus === 'PERMISSION_DENIED') {
        break;
      }
    }

    if (!result.ok) {
      return jsonResponse(
        {
          error: formatGeminiError(result.status, result.rawStatus),
          code: result.status
        },
        result.status === 429 ? 429 : 502,
        corsHeaders
      );
    }

    return jsonResponse({ reply: result.reply, model: result.model }, 200, corsHeaders);
  }
};
