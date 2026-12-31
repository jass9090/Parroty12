/* =====================================================================
   Parroty Installable PWA — Complete Client-Side App Engine
   Zero API keys • 100% static • Offline-first with localStorage
   ===================================================================== */
(function () {
  'use strict';

  const D = window.PARROTY_DATA;
  const STORAGE_KEY = 'parroty_pwa_state_v1';

  // --- Safe DOM Helper (prevents XSS / raw HTML injection) ---
  function h(tag, attrs, children) {
    const el = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        const v = attrs[k];
        if (v == null || v === false) return;
        if (k === 'class') el.className = v;
        else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
        else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
        else if (k === 'value') el.value = v;
        else if (k === 'checked' || k === 'disabled') el[k] = Boolean(v);
        else el.setAttribute(k, v === true ? '' : String(v));
      });
    }
    if (children != null) {
      (Array.isArray(children) ? children : [children]).forEach(function (c) {
        if (c == null || c === false) return;
        el.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
      });
    }
    return el;
  }

  function svgEl(tag, attrs, children) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (attrs[k] != null) el.setAttribute(k, String(attrs[k]));
      });
    }
    if (children) children.forEach(function (c) { if (c) el.appendChild(c); });
    return el;
  }

  function todayIso() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function yesterdayIso() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  // --- Initial State & Persistence ---
  function defaultState() {
    return {
      profile: {
        displayName: 'Learner',
        level: 'BEGINNER',
        supportLanguage: 'ENGLISH',
        onboardingDone: false,
        dailyGoalMinutes: 15,
        xp: 0,
        hearts: 5,
        unlimitedHearts: false,
        streakDays: 0,
        lastPracticeDate: '',
        todayXp: 0,
        dailyXpHistory: {},
        lessonsCompletedCount: 0,
        speakingSessionsCount: 0,
        speakingAccuracySum: 0,
        vocabScore: 0,
        grammarScore: 0,
        listeningScore: 0,
        speakingScore: 0,
        readingScore: 0,
        writingScore: 0,
        soundEffectsEnabled: true,
        speechRate: 0.9,
        theme: 'light',
        workerUrl: '',
        googleClientId: '',
        completedMissionIds: [],
        completedStoryIds: [],
        unlockedBadgeIds: []
      },
      lessonProgress: {}, // lessonId -> { completed, bestScore, attempts }
      garden: [
        { word: 'Curious', phonetic: '/ˈkjʊəriəs/', meaning: 'Eager to know or learn something new.', example: 'She is curious about how languages evolve.', tag: 'Daily Life', level: 'BEGINNER', stage: 1, intervalDays: 1, nextReviewAt: Date.now() - 1000, reviews: 0 },
        { word: 'Journey', phonetic: '/ˈdʒɜːrni/', meaning: 'An act of traveling from one place to another.', example: 'Every fluent speaker began with a single journey.', tag: 'Travel', level: 'BEGINNER', stage: 1, intervalDays: 1, nextReviewAt: Date.now() - 1000, reviews: 0 },
        { word: 'Practice', phonetic: '/ˈpræktɪs/', meaning: 'Repeated exercise to improve a skill.', example: 'Short daily practice builds lasting fluency.', tag: 'Growth', level: 'BEGINNER', stage: 2, intervalDays: 3, nextReviewAt: Date.now() + 86400000, reviews: 1 }
      ],
      mistakes: [], // array of step objects missed
      endlessSessionCount: 1,
      endlessUnitCount: 1
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      const base = defaultState();
      return {
        profile: Object.assign({}, base.profile, parsed.profile || {}),
        lessonProgress: parsed.lessonProgress || {},
        garden: Array.isArray(parsed.garden) ? parsed.garden : base.garden,
        mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : [],
        endlessSessionCount: typeof parsed.endlessSessionCount === 'number' ? parsed.endlessSessionCount : 1,
        endlessUnitCount: typeof parsed.endlessUnitCount === 'number' ? parsed.endlessUnitCount : 1
      };
    } catch (_) {
      return defaultState();
    }
  }

  let state = loadState();
  let cloudSyncTimer = null;
  function saveState(skipCloud) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      /* Ignore storage quota errors cleanly */
    }
    if (!skipCloud && typeof scheduleCloudSync === 'function') {
      scheduleCloudSync();
    }
  }

  // Runtime UI state (ephemeral)
  const ui = {
    route: state.profile.onboardingDone ? 'home' : 'onboarding',
    pathLevel: state.profile.level,
    pathView: 'map', // 'map' | 'list'
    pathCategory: 'ALL',
    activeLesson: null,
    lessonIdx: 0,
    lessonCorrect: 0,
    lessonWrong: 0,
    lessonSelected: null, // mcq / fill / dialogue / detective index
    lessonOrderPicked: [],
    lessonWriteText: '',
    lessonFeedback: null, // { ok, title, text }
    lessonDone: false,
    lessonLastXp: 0,
    speakIndex: 0,
    speakLevel: state.profile.level,
    speakListening: false,
    speakTranscript: '',
    speakScore: null,
    coachTopicId: 'daily_chat',
    coachMessages: [],
    coachSending: false,
    coachAutoSpeak: false,
    coachVoiceCall: false,
    coachListening: false,
    coachSpeaking: false,
    coachInterim: '',
    coachVoiceError: '',
    coachSpeakingMsgIdx: -1,
    googleIdToken: '', // strictly in-memory only, never persisted to localStorage
    googleUser: null,  // { name, email, picture }
    gsiReady: false,
    gsiLoading: false,
    workerTestStatus: '',
    cloudSyncStatus: 'idle', // 'idle' | 'syncing' | 'synced' | 'error'
    cloudSyncMessage: '',
    cloudLastSyncAt: 0,
    cloudRank: null,
    leaderboardLoading: false,
    leaderboardError: '',
    leaderboardEntries: [],
    leaderboardTotal: 0,
    leaderboardMyRank: null,
    leaderboardReady: true,
    gardenTab: 'due', // 'due' | 'all' | 'bank'
    gardenReveal: false,
    activeStory: null,
    storyChapterId: null,
    storyFeedback: null,
    onboardStep: 0,
    installPrompt: null,
    endlessCache: {} // key -> lessons array
  };

  function sanitizeWorkerUrl(raw) {
    const val = String(raw || '').trim().replace(/\/+$/, '');
    if (!val) return '';
    try {
      const parsed = new URL(val);
      const isHttps = parsed.protocol === 'https:';
      const isLocal = parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1');
      if (!isHttps && !isLocal) return '';
      return parsed.origin + parsed.pathname.replace(/\/+$/, '');
    } catch (_) {
      return '';
    }
  }

  function getActiveWorkerUrl() {
    const cfg = window.PARROTY_CONFIG || {};
    return sanitizeWorkerUrl(state.profile.workerUrl) || sanitizeWorkerUrl(cfg.workerUrl);
  }

  function getGoogleClientId() {
    const cfg = window.PARROTY_CONFIG || {};
    return String(state.profile.googleClientId || cfg.googleClientId || '').trim();
  }

  function getRankTier(xp) {
    const val = Number(xp) || 0;
    if (val >= 3000) return { id: 'legend', label: 'Legend', icon: '👑', minXp: 3000, nextXp: 3000 };
    if (val >= 1500) return { id: 'diamond', label: 'Diamond', icon: '💎', minXp: 1500, nextXp: 3000 };
    if (val >= 700) return { id: 'gold', label: 'Gold', icon: '🥇', minXp: 700, nextXp: 1500 };
    if (val >= 300) return { id: 'silver', label: 'Silver', icon: '🥈', minXp: 300, nextXp: 700 };
    if (val >= 100) return { id: 'bronze', label: 'Bronze', icon: '🥉', minXp: 100, nextXp: 300 };
    return { id: 'seed', label: 'Seed', icon: '🥚', minXp: 0, nextXp: 100 };
  }

  function buildCloudPayload() {
    const pCopy = Object.assign({}, state.profile);
    delete pCopy.workerUrl;
    delete pCopy.googleClientId;
    return {
      profile: pCopy,
      lessonProgress: state.lessonProgress || {},
      garden: Array.isArray(state.garden) ? state.garden.slice(0, 200) : [],
      mistakes: [],
      endlessSessionCount: state.endlessSessionCount || 1,
      endlessUnitCount: state.endlessUnitCount || 1
    };
  }

  function unionStrings(a, b) {
    const set = {};
    const out = [];
    (Array.isArray(a) ? a : []).concat(Array.isArray(b) ? b : []).forEach(function (v) {
      if (typeof v === 'string' && v && !set[v]) {
        set[v] = true;
        out.push(v);
      }
    });
    return out;
  }

  function mergeCloudAndLocal(localS, remoteS) {
    const base = defaultState();
    const lp = localS.profile || {};
    const rp = remoteS.profile || {};
    const remoteNewer = (rp.xp || 0) >= (lp.xp || 0);
    const mergedHistory = Object.assign({}, lp.dailyXpHistory || {});
    Object.keys(rp.dailyXpHistory || {}).forEach(function (d) {
      mergedHistory[d] = Math.max(mergedHistory[d] || 0, rp.dailyXpHistory[d] || 0);
    });
    const mergedLessons = Object.assign({}, localS.lessonProgress || {});
    Object.keys(remoteS.lessonProgress || {}).forEach(function (lid) {
      const a = mergedLessons[lid];
      const b = remoteS.lessonProgress[lid];
      if (!a) {
        mergedLessons[lid] = b;
      } else {
        mergedLessons[lid] = {
          completed: Boolean(a.completed || b.completed),
          bestScore: Math.max(a.bestScore || 0, b.bestScore || 0),
          attempts: Math.max(a.attempts || 0, b.attempts || 0)
        };
      }
    });
    const gardenMap = {};
    (Array.isArray(localS.garden) ? localS.garden : []).concat(Array.isArray(remoteS.garden) ? remoteS.garden : []).forEach(function (item) {
      if (!item || !item.word) return;
      const key = String(item.word).toLowerCase();
      if (!gardenMap[key] || (item.reviews || 0) > (gardenMap[key].reviews || 0)) {
        gardenMap[key] = item;
      }
    });
    const mergedProfile = Object.assign({}, base.profile, remoteNewer ? rp : lp, {
      workerUrl: lp.workerUrl || '',
      googleClientId: lp.googleClientId || '',
      displayName: (remoteNewer ? rp.displayName : lp.displayName) || lp.displayName || rp.displayName || 'Learner',
      xp: Math.max(lp.xp || 0, rp.xp || 0),
      streakDays: Math.max(lp.streakDays || 0, rp.streakDays || 0),
      lastPracticeDate: (lp.lastPracticeDate || '') >= (rp.lastPracticeDate || '') ? (lp.lastPracticeDate || '') : (rp.lastPracticeDate || ''),
      todayXp: Math.max(lp.todayXp || 0, rp.todayXp || 0),
      dailyXpHistory: mergedHistory,
      lessonsCompletedCount: Math.max(lp.lessonsCompletedCount || 0, rp.lessonsCompletedCount || 0),
      speakingSessionsCount: Math.max(lp.speakingSessionsCount || 0, rp.speakingSessionsCount || 0),
      speakingAccuracySum: Math.max(lp.speakingAccuracySum || 0, rp.speakingAccuracySum || 0),
      vocabScore: Math.max(lp.vocabScore || 0, rp.vocabScore || 0),
      grammarScore: Math.max(lp.grammarScore || 0, rp.grammarScore || 0),
      listeningScore: Math.max(lp.listeningScore || 0, rp.listeningScore || 0),
      speakingScore: Math.max(lp.speakingScore || 0, rp.speakingScore || 0),
      readingScore: Math.max(lp.readingScore || 0, rp.readingScore || 0),
      writingScore: Math.max(lp.writingScore || 0, rp.writingScore || 0),
      completedMissionIds: unionStrings(lp.completedMissionIds, rp.completedMissionIds),
      completedStoryIds: unionStrings(lp.completedStoryIds, rp.completedStoryIds),
      unlockedBadgeIds: unionStrings(lp.unlockedBadgeIds, rp.unlockedBadgeIds)
    });
    return {
      profile: mergedProfile,
      lessonProgress: mergedLessons,
      garden: Object.keys(gardenMap).map(function (k) { return gardenMap[k]; }),
      mistakes: Array.isArray(localS.mistakes) ? localS.mistakes : [],
      endlessSessionCount: Math.max(localS.endlessSessionCount || 1, remoteS.endlessSessionCount || 1),
      endlessUnitCount: Math.max(localS.endlessUnitCount || 1, remoteS.endlessUnitCount || 1)
    };
  }

  function scheduleCloudSync() {
    if (!ui.googleIdToken || !getActiveWorkerUrl() || !navigator.onLine) return;
    if (cloudSyncTimer) clearTimeout(cloudSyncTimer);
    cloudSyncTimer = setTimeout(function () {
      cloudSyncTimer = null;
      pushCloudProgress(false);
    }, 3000);
  }

  function pushCloudProgress(manual) {
    const workerUrl = getActiveWorkerUrl();
    if (!workerUrl || !ui.googleIdToken || !navigator.onLine) {
      if (manual) toast('Sign in with Google & connect Worker URL to sync.');
      return;
    }
    ui.cloudSyncStatus = 'syncing';
    ui.cloudSyncMessage = 'Saving to cloud...';
    if (manual) render();
    fetch(workerUrl + '/api/progress', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + ui.googleIdToken
      },
      body: JSON.stringify({ state: buildCloudPayload() })
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok, status: r.status, d: d }; });
    }).then(function (res) {
      if (!res.ok) {
        if (res.status === 401) { ui.googleIdToken = ''; ui.googleUser = null; }
        ui.cloudSyncStatus = 'error';
        ui.cloudSyncMessage = res.d && res.d.error ? res.d.error : 'Cloud sync failed.';
        if (res.status === 503) ui.leaderboardReady = false;
        if (manual) toast(ui.cloudSyncMessage);
      } else {
        ui.cloudSyncStatus = 'synced';
        ui.cloudLastSyncAt = res.d.updatedAt || Date.now();
        ui.cloudRank = res.d.myRank || null;
        ui.leaderboardTotal = res.d.totalUsers || ui.leaderboardTotal;
        ui.leaderboardMyRank = res.d.myRank || ui.leaderboardMyRank;
        ui.leaderboardReady = true;
        ui.cloudSyncMessage = 'Saved to cloud' + (ui.cloudRank ? ' · Rank #' + ui.cloudRank.rank : '');
        if (manual) {
          toast('Progress synced to cloud!');
          fetchLeaderboard();
        }
      }
      if (ui.route === 'progress' || ui.route === 'profile' || ui.route === 'home') render();
    }).catch(function () {
      ui.cloudSyncStatus = 'error';
      ui.cloudSyncMessage = 'Offline — saved safely on this device.';
      if (manual) toast(ui.cloudSyncMessage);
      if (ui.route === 'progress' || ui.route === 'profile') render();
    });
  }

  function pullCloudProgress() {
    const workerUrl = getActiveWorkerUrl();
    if (!workerUrl || !ui.googleIdToken || !navigator.onLine) return;
    ui.cloudSyncStatus = 'syncing';
    ui.cloudSyncMessage = 'Checking cloud backup...';
    render();
    fetch(workerUrl + '/api/progress', {
      method: 'GET',
      headers: { 'Authorization': 'Bearer ' + ui.googleIdToken }
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok, status: r.status, d: d }; });
    }).then(function (res) {
      if (!res.ok) {
        if (res.status === 401) { ui.googleIdToken = ''; ui.googleUser = null; }
        ui.cloudSyncStatus = 'error';
        ui.cloudSyncMessage = res.d && res.d.error ? res.d.error : 'Could not load cloud progress.';
        if (res.status === 503) ui.leaderboardReady = false;
        render();
        return;
      }
      ui.leaderboardReady = true;
      if (res.d && res.d.state) {
        state = mergeCloudAndLocal(state, res.d.state);
        saveState(true);
        applyTheme();
      }
      ui.cloudRank = res.d.myRank || null;
      ui.leaderboardTotal = res.d.totalUsers || ui.leaderboardTotal;
      ui.leaderboardMyRank = res.d.myRank || null;
      pushCloudProgress(false);
      fetchLeaderboard();
    }).catch(function () {
      ui.cloudSyncStatus = 'error';
      ui.cloudSyncMessage = 'Could not reach cloud right now.';
      render();
    });
  }

  function fetchLeaderboard() {
    const workerUrl = getActiveWorkerUrl();
    if (!workerUrl || !navigator.onLine) {
      ui.leaderboardLoading = false;
      ui.leaderboardError = '';
      return;
    }
    ui.leaderboardLoading = true;
    ui.leaderboardError = '';
    const headers = {};
    if (ui.googleIdToken) headers['Authorization'] = 'Bearer ' + ui.googleIdToken;
    fetch(workerUrl + '/api/leaderboard', { method: 'GET', headers: headers })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok, status: r.status, d: d }; });
      })
      .then(function (res) {
        ui.leaderboardLoading = false;
        if (!res.ok) {
          if (res.status === 503) ui.leaderboardReady = false;
          ui.leaderboardError = res.d && res.d.error ? res.d.error : 'Could not load rankings.';
        } else {
          ui.leaderboardReady = true;
          ui.leaderboardEntries = Array.isArray(res.d.entries) ? res.d.entries : [];
          ui.leaderboardTotal = res.d.totalUsers || ui.leaderboardEntries.length;
          ui.leaderboardMyRank = res.d.myRank || ui.leaderboardMyRank;
          if (res.d.myRank) ui.cloudRank = res.d.myRank;
        }
        if (ui.route === 'progress' || ui.route === 'profile') render();
      })
      .catch(function () {
        ui.leaderboardLoading = false;
        ui.leaderboardError = 'Could not load rankings right now.';
        if (ui.route === 'progress') render();
      });
  }

  function decodeGooglePayload(jwt) {
    try {
      const parts = String(jwt || '').split('.');
      if (parts.length !== 3) return null;
      const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = b64 + '==='.slice((b64.length + 3) % 4);
      const json = decodeURIComponent(atob(padded).split('').map(function (c) {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
      }).join(''));
      return JSON.parse(json);
    } catch (_) {
      return null;
    }
  }

  function safeHttpsUrl(raw) {
    try {
      const u = new URL(String(raw || ''));
      return u.protocol === 'https:' ? u.href : '';
    } catch (_) {
      return '';
    }
  }

  function ensureGoogleSignIn(onReady) {
    const cid = getGoogleClientId();
    if (!cid) return;
    function initGsi() {
      try {
        window.google.accounts.id.initialize({
          client_id: cid,
          callback: function (resp) {
            if (!resp || !resp.credential) return;
            ui.googleIdToken = resp.credential;
            const claims = decodeGooglePayload(resp.credential);
            if (claims) {
              ui.googleUser = {
                name: typeof claims.name === 'string' ? claims.name : 'Learner',
                email: typeof claims.email === 'string' ? claims.email : '',
                picture: safeHttpsUrl(claims.picture)
              };
              if (!state.profile.displayName || state.profile.displayName === 'Learner') {
                state.profile.displayName = ui.googleUser.name.split(' ')[0];
                saveState(true);
              }
            }
            toast('Signed in with Google!');
            pullCloudProgress();
            render();
          }
        });
        ui.gsiReady = true;
        if (onReady) onReady();
        else render();
      } catch (_) {
        ui.gsiReady = false;
      }
    }
    if (window.google && window.google.accounts && window.google.accounts.id) {
      if (ui.gsiReady) {
        if (onReady) onReady();
      } else {
        initGsi();
      }
      return;
    }
    if (ui.gsiLoading) return;
    ui.gsiLoading = true;
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.defer = true;
    s.onload = function () {
      ui.gsiLoading = false;
      initGsi();
    };
    s.onerror = function () {
      ui.gsiLoading = false;
      toast('Could not load Google Sign-In (check internet connection).');
    };
    document.head.appendChild(s);
  }

  function signOutGoogle() {
    if (cloudSyncTimer) { clearTimeout(cloudSyncTimer); cloudSyncTimer = null; }
    ui.googleIdToken = '';
    ui.googleUser = null;
    ui.cloudSyncStatus = 'idle';
    ui.cloudSyncMessage = '';
    ui.cloudRank = null;
    ui.leaderboardMyRank = null;
    try {
      if (window.google && window.google.accounts && window.google.accounts.id) {
        window.google.accounts.id.disableAutoSelect();
      }
    } catch (_) {}
    toast('Signed out.');
    render();
  }

  function renderGoogleButtonSlot(containerId) {
    const cid = getGoogleClientId();
    if (!cid || ui.googleUser) return null;
    const slot = h('div', { id: containerId, style: { minHeight: '44px', display: 'flex', justifyContent: 'center' } });
    setTimeout(function () {
      const node = document.getElementById(containerId);
      if (!node || !cid) return;
      ensureGoogleSignIn(function () {
        const target = document.getElementById(containerId);
        if (!target || target.childNodes.length > 0) return;
        try {
          window.google.accounts.id.renderButton(target, { theme: 'filled_blue', size: 'large', shape: 'pill', text: 'signin_with' });
        } catch (_) {}
      });
    }, 30);
    return slot;
  }

  function applyTheme() {
    const t = state.profile.theme || 'light';
    const isDark = t === 'dark' || (t === 'auto' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  }
  applyTheme();

  // --- Audio & Speech Helpers ---
  function playTone(type) {
    if (!state.profile.soundEffectsEnabled) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      const now = ctx.currentTime;
      if (type === 'ok') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.14);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc.start(now); osc.stop(now + 0.29);
      } else if (type === 'bad') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.linearRampToValueAtTime(170, now + 0.18);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.start(now); osc.stop(now + 0.23);
      } else {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(659.25, now + 0.1);
        osc.frequency.setValueAtTime(783.99, now + 0.2);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        osc.start(now); osc.stop(now + 0.46);
      }
      setTimeout(function () { ctx.close().catch(function () {}); }, 600);
    } catch (_) {}
  }

  let coachRec = null;

  function cleanTextForSpeech(text) {
    return String(text || '')
      .replace(/\(Offline Coach Tip\)/gi, '')
      .replace(/^⚠️[^\n]*\n*/gm, '')
      .replace(/[*_`#>~]+/g, ' ')
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function pickEnglishVoice() {
    try {
      const voices = window.speechSynthesis.getVoices() || [];
      return (
        voices.find(function (v) { return v.lang === 'en-US' && /google|natural|samantha|aria/i.test(v.name); }) ||
        voices.find(function (v) { return v.lang === 'en-US'; }) ||
        voices.find(function (v) { return /^en[-_]/i.test(v.lang); }) ||
        null
      );
    } catch (_) {
      return null;
    }
  }

  function stopCoachVoice(keepCallState) {
    if (coachRec) {
      try { coachRec.onend = null; coachRec.onerror = null; coachRec.onresult = null; coachRec.stop(); } catch (_) {}
      coachRec = null;
    }
    try {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    } catch (_) {}
    ui.coachListening = false;
    ui.coachSpeaking = false;
    ui.coachInterim = '';
    ui.coachSpeakingMsgIdx = -1;
    if (!keepCallState) {
      ui.coachVoiceCall = false;
    }
  }

  function speakCoachReply(text, msgIdx, onDone) {
    if (!('speechSynthesis' in window)) {
      ui.coachSpeaking = false;
      ui.coachSpeakingMsgIdx = -1;
      if (onDone) onDone();
      return;
    }
    const clean = cleanTextForSpeech(text);
    if (!clean) {
      if (onDone) onDone();
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(clean);
      u.lang = 'en-US';
      const chosen = pickEnglishVoice();
      if (chosen) u.voice = chosen;
      u.rate = state.profile.speechRate || 0.95;
      ui.coachSpeaking = true;
      ui.coachSpeakingMsgIdx = typeof msgIdx === 'number' ? msgIdx : -1;
      let finished = false;
      const finish = function () {
        if (finished) return;
        finished = true;
        ui.coachSpeaking = false;
        ui.coachSpeakingMsgIdx = -1;
        if (ui.route === 'coach') render();
        if (onDone) onDone();
      };
      u.onend = finish;
      u.onerror = finish;
      window.speechSynthesis.speak(u);
      if (ui.route === 'coach') render();
    } catch (_) {
      ui.coachSpeaking = false;
      ui.coachSpeakingMsgIdx = -1;
      if (onDone) onDone();
    }
  }

  function speakText(text, rateOverride) {
    if (!('speechSynthesis' in window)) {
      toast('Audio playback is not supported on this browser.');
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(String(text));
      u.lang = 'en-US';
      const chosen = pickEnglishVoice();
      if (chosen) u.voice = chosen;
      u.rate = rateOverride || state.profile.speechRate || 0.9;
      window.speechSynthesis.speak(u);
    } catch (_) {
      toast('Could not play voice right now.');
    }
  }

  function toast(msg) {
    const root = document.getElementById('toast-root');
    if (!root) return;
    const item = h('div', { class: 'toast-item' }, msg);
    root.appendChild(item);
    setTimeout(function () { item.remove(); }, 2600);
  }

  function closeModal() {
    const root = document.getElementById('modal-root');
    if (root) root.innerHTML = '';
  }

  function openModal(contentEl) {
    const root = document.getElementById('modal-root');
    if (!root) return;
    root.innerHTML = '';
    const backdrop = h('div', {
      class: 'modal-backdrop',
      onClick: function (e) { if (e.target === backdrop) closeModal(); }
    }, [h('div', { class: 'modal-sheet' }, [contentEl])]);
    root.appendChild(backdrop);
  }

  // --- Progress, XP, Streak, Badges, Confidence ---
  function confidenceScore() {
    const p = state.profile;
    return Math.min(100, Math.round((p.vocabScore + p.grammarScore + p.listeningScore + p.speakingScore + p.readingScore + p.writingScore) / 6));
  }

  function numericLevel() {
    return Math.floor(state.profile.xp / 250) + 1;
  }

  function dueGardenWords() {
    const now = Date.now();
    return state.garden.filter(function (w) { return (w.nextReviewAt || 0) <= now; });
  }

  function dailyMissions() {
    const today = todayIso();
    const p = state.profile;
    const lessonDone = p.completedMissionIds.indexOf(today + '_lesson') >= 0;
    const todayXp = p.lastPracticeDate === today ? p.todayXp : 0;
    const speakDone = p.completedMissionIds.indexOf(today + '_speak') >= 0 || p.completedMissionIds.indexOf(today + '_garden') >= 0;
    return [
      { id: today + '_lesson', title: 'Complete 1 Lesson', sub: 'Finish any vocab, grammar, listening, or endless lesson.', xp: 15, progress: lessonDone ? 1 : 0, target: 1, done: lessonDone },
      { id: today + '_xp50', title: 'Earn 50 XP Today', sub: 'Stack XP across lessons, speaking, stories, or garden.', xp: 20, progress: Math.min(50, todayXp), target: 50, done: todayXp >= 50 },
      { id: today + '_speak', title: 'Voice or Garden Check', sub: 'Practice 1 sentence in Speak & Correct or review 1 garden word.', xp: 15, progress: speakDone ? 1 : 0, target: 1, done: speakDone }
    ];
  }

  function awardXp(amount, skillKey, missionTag) {
    const p = state.profile;
    const today = todayIso();
    if (p.lastPracticeDate !== today) {
      if (p.lastPracticeDate === yesterdayIso()) p.streakDays += 1;
      else p.streakDays = Math.max(1, p.streakDays === 0 ? 1 : 1);
      p.todayXp = 0;
      p.lastPracticeDate = today;
    } else if (p.streakDays === 0) {
      p.streakDays = 1;
    }
    p.xp += amount;
    p.todayXp += amount;
    p.dailyXpHistory = p.dailyXpHistory || {};
    p.dailyXpHistory[today] = (p.dailyXpHistory[today] || 0) + amount;

    if (skillKey) {
      const prop = skillKey + 'Score';
      if (typeof p[prop] === 'number') {
        p[prop] = Math.min(100, Math.max(p[prop], p[prop] + 8));
      }
    }
    if (missionTag) {
      const key = today + '_' + missionTag;
      if (p.completedMissionIds.indexOf(key) < 0) p.completedMissionIds.push(key);
    }
    checkBadges();
    saveState();
  }

  function checkBadges() {
    const p = state.profile;
    const unlock = function (id) {
      if (p.unlockedBadgeIds.indexOf(id) < 0) {
        p.unlockedBadgeIds.push(id);
        const b = D.BADGES.find(function (x) { return x.id === id; });
        if (b) toast(b.icon + ' Badge Unlocked: ' + b.title + '!');
      }
    };
    if (p.lessonsCompletedCount >= 1) unlock('first_lesson');
    if (p.lessonsCompletedCount >= 5) unlock('five_lessons');
    if (p.streakDays >= 3) unlock('streak_3');
    if (p.streakDays >= 7) unlock('streak_7');
    if (p.xp >= 100) unlock('xp_100');
    if (p.xp >= 500) unlock('xp_500');
    if (p.speakingSessionsCount >= 1) unlock('first_speak');
    if (state.garden.length >= 5) unlock('garden_5');
    if (p.completedStoryIds.length >= 1) unlock('first_story');
    if (confidenceScore() >= 50) unlock('confidence_50');
  }

  function getEndlessUnitsForLevel(level) {
    const key = level + '_' + state.endlessUnitCount;
    if (!ui.endlessCache[key]) {
      const list = [];
      for (let u = 1; u <= state.endlessUnitCount; u++) {
        list.push.apply(list, D.generateEndlessUnit(level, 4 + u));
      }
      ui.endlessCache[key] = list;
    }
    return ui.endlessCache[key];
  }

  // --- Shared UI Builders ---
  function brandLogo(onLight) {
    return h('div', { class: 'wordmark' + (onLight ? ' on-light' : '') }, [
      h('img', { src: './icon.svg?v=5', alt: 'Parroty', width: 36, height: 36, style: { borderRadius: '11px', boxShadow: '0 3px 8px rgba(0,0,0,.2)' } }),
      h('span', { class: 'wordmark-text' }, 'Parroty')
    ]);
  }

  function confidenceRing(percent, isLarge) {
    const size = isLarge ? 112 : 78;
    const r = isLarge ? 46 : 32;
    const c = 2 * Math.PI * r;
    const offset = c * (1 - Math.max(0, Math.min(100, percent)) / 100);
    const svg = svgEl('svg', { viewBox: '0 0 ' + size + ' ' + size }, [
      svgEl('circle', { cx: size / 2, cy: size / 2, r: r, fill: 'none', stroke: 'var(--surface-soft)', 'stroke-width': isLarge ? 10 : 8 }),
      svgEl('circle', {
        cx: size / 2, cy: size / 2, r: r, fill: 'none',
        stroke: percent >= 70 ? 'var(--emerald)' : percent >= 35 ? 'var(--violet)' : 'var(--amber)',
        'stroke-width': isLarge ? 10 : 8,
        'stroke-linecap': 'round',
        'stroke-dasharray': c,
        'stroke-dashoffset': offset
      })
    ]);
    return h('div', { class: 'ring-wrap' + (isLarge ? ' large' : '') }, [
      svg,
      h('div', { class: 'ring-label' }, percent + '%')
    ]);
  }

  function openLanguagePicker() {
    const grid = h('div', { class: 'lang-grid mt-12' }, D.SUPPORT_LANGUAGES.map(function (lang) {
      return h('button', {
        class: 'lang-option' + (state.profile.supportLanguage === lang.id ? ' active' : ''),
        onClick: function () {
          state.profile.supportLanguage = lang.id;
          saveState();
          closeModal();
          toast('Language set to ' + lang.name + ' (' + lang.native + ')');
          render();
        }
      }, [
        h('strong', null, lang.name + ' · ' + lang.code),
        h('small', null, lang.hint)
      ]);
    }));
    openModal(h('div', null, [
      h('div', { class: 'row-between' }, [
        h('h2', { style: { margin: 0, fontSize: '1.2rem', fontWeight: 900 } }, 'Support Language'),
        h('button', { class: 'btn btn-ghost', onClick: closeModal }, 'Close')
      ]),
      h('p', { class: 'text-muted text-sm mt-8' }, 'Learn English with Hinglish, Pinglish, Hindi, Punjabi & 10 more languages!'),
      grid
    ]));
  }

  function openMissionsModal() {
    const missions = dailyMissions();
    openModal(h('div', null, [
      h('div', { class: 'row-between mb-8' }, [
        h('h2', { style: { margin: 0, fontSize: '1.2rem', fontWeight: 900 } }, '🎯 Daily Missions'),
        h('button', { class: 'btn btn-ghost', onClick: closeModal }, 'Close')
      ]),
      h('div', { class: 'card-stack' }, missions.map(function (m) {
        const pct = Math.round((m.progress / m.target) * 100);
        return h('div', { class: 'card', style: { borderColor: m.done ? 'var(--emerald)' : 'var(--outline)' } }, [
          h('div', { class: 'row-between' }, [
            h('strong', null, (m.done ? '✅ ' : '⬜ ') + m.title),
            h('span', { class: 'pill ' + (m.done ? 'pill-emerald' : 'pill-amber') }, '+' + m.xp + ' XP')
          ]),
          h('p', { class: 'text-muted text-xs mt-8', style: { marginBottom: '8px' } }, m.sub),
          h('div', { class: 'bar-track' }, [h('div', { class: 'bar-fill', style: { width: pct + '%', background: m.done ? 'var(--emerald)' : 'var(--violet)' } })]),
          h('div', { class: 'text-xs text-muted mt-8 fw-900' }, m.progress + ' / ' + m.target)
        ]);
      }))
    ]));
  }

  // --- Navigation ---
  function navigate(route) {
    if (ui.route === 'coach' && route !== 'coach') {
      stopCoachVoice(false);
    }
    ui.route = route;
    if (route === 'coach' && ui.coachMessages.length === 0) {
      resetCoachTopic(ui.coachTopicId);
    }
    if (route === 'progress' && getActiveWorkerUrl() && navigator.onLine) {
      fetchLeaderboard();
    }
    window.scrollTo(0, 0);
    render();
  }

  function startLesson(lesson) {
    ui.activeLesson = lesson;
    ui.lessonIdx = 0;
    ui.lessonCorrect = 0;
    ui.lessonWrong = 0;
    ui.lessonSelected = null;
    ui.lessonOrderPicked = [];
    ui.lessonWriteText = '';
    ui.lessonFeedback = null;
    ui.lessonDone = false;
    ui.lessonLastXp = 0;
    ui.route = 'lesson';
    window.scrollTo(0, 0);
    render();
  }

  function startNextEndless(level, cat) {
    const lesson = D.generateEndlessLesson(level || state.profile.level, cat || null, state.endlessSessionCount);
    state.endlessSessionCount += 1;
    saveState();
    startLesson(lesson);
  }

  function resetCoachTopic(topicId) {
    stopCoachVoice(false);
    ui.coachTopicId = topicId;
    ui.coachVoiceError = '';
    const topic = D.COACH_TOPICS.find(function (t) { return t.id === topicId; }) || D.COACH_TOPICS[0];
    const lang = D.getLanguage(state.profile.supportLanguage);
    ui.coachMessages = [
      { sender: 'tutor', text: topic.opening + (lang.coachNote ? '\n\n' + lang.coachNote : '') }
    ];
  }

  // --- Render Navigation Bar / Rail ---
  function renderNav() {
    const dueCount = dueGardenWords().length;
    const items = [
      { id: 'home', label: 'Home', icon: '🏠' },
      { id: 'learn', label: 'Learn', icon: '📚' },
      { id: 'coach', label: 'Coach', icon: '💬' },
      { id: 'garden', label: 'Garden', icon: '🌿', badge: dueCount > 0 ? dueCount : null },
      { id: 'progress', label: 'Progress', icon: '📊' }
    ];
    return h('nav', { class: 'bottom-nav', 'aria-label': 'Primary Navigation' }, [
      h('div', { class: 'nav-brand' }, [
        h('img', { src: './icon.svg?v=5', alt: 'Parroty' }),
        h('span', null, 'Parroty')
      ])
    ].concat(items.map(function (item) {
      const active = ui.route === item.id || (item.id === 'home' && ['speak', 'stories', 'profile'].indexOf(ui.route) >= 0);
      return h('button', {
        class: 'nav-item' + (active ? ' active' : ''),
        onClick: function () { navigate(item.id); }
      }, [
        h('span', { class: 'nav-pill' }, item.icon),
        h('span', null, item.label),
        item.badge ? h('span', { class: 'nav-badge' }, String(item.badge)) : null
      ]);
    })));
  }

  // --- Screen 1: Onboarding ---
  function renderOnboarding() {
    const p = state.profile;
    return h('div', { class: 'onboard-wrap' }, [
      h('div', { class: 'onboard-hero' }, [
        h('img', { src: './icon.svg?v=5', alt: 'Parroty Mascot' }),
        h('h1', null, 'Welcome to Parroty!'),
        h('p', null, '42 curated offline lessons + ∞ endless practice, Grammar Detective, Word Garden & Stories — zero API keys needed.')
      ]),
      h('div', { class: 'card card-stack' }, [
        h('div', null, [
          h('label', { class: 'text-sm fw-900', for: 'ob-name' }, 'What should Parroty call you?'),
          h('input', {
            id: 'ob-name',
            class: 'input mt-8',
            type: 'text',
            placeholder: 'Enter your name (e.g. Simran)',
            value: p.displayName === 'Learner' ? '' : p.displayName,
            onInput: function (e) { p.displayName = e.target.value.trim() || 'Learner'; }
          })
        ]),
        h('div', null, [
          h('div', { class: 'text-sm fw-900 mb-8' }, 'Choose your English level'),
          h('div', { class: 'segmented on-light' }, ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'].map(function (lvl) {
            return h('button', {
              class: 'seg-btn' + (p.level === lvl ? ' active' : ''),
              onClick: function () { p.level = lvl; ui.pathLevel = lvl; ui.speakLevel = lvl; render(); }
            }, D.LEVELS[lvl].label);
          })),
          h('p', { class: 'text-xs text-muted mt-8' }, D.LEVELS[p.level].cefr + ' · ' + D.LEVELS[p.level].subtitle)
        ]),
        h('div', null, [
          h('div', { class: 'text-sm fw-900 mb-8' }, 'Support Language (includes Hinglish & Pinglish!)'),
          h('div', { class: 'lang-grid' }, D.SUPPORT_LANGUAGES.slice(0, 6).map(function (lang) {
            return h('button', {
              class: 'lang-option' + (p.supportLanguage === lang.id ? ' active' : ''),
              onClick: function () { p.supportLanguage = lang.id; render(); }
            }, [
              h('strong', null, lang.name),
              h('small', null, lang.hint)
            ]);
          })),
          h('button', { class: 'btn btn-ghost text-sm', onClick: openLanguagePicker }, 'See all 14 languages →')
        ]),
        h('button', {
          class: 'btn btn-green btn-block',
          onClick: function () {
            p.onboardingDone = true;
            saveState();
            playTone('win');
            navigate('home');
          }
        }, 'Start Learning Free 🚀')
      ])
    ]);
  }

  // --- Screen 2: Home Dashboard ---
  function renderHome() {
    const p = state.profile;
    const lang = D.getLanguage(p.supportLanguage);
    const greet = lang.greet.replace('{name}', p.displayName || 'Learner');
    const sub = p.lessonsCompletedCount === 0 ? lang.first : lang.sub;
    const isOffline = !navigator.onLine;
    const levelLessons = D.CURATED_LESSONS.filter(function (l) { return l.level === p.level; });

    // Sliding window so home preview advances as user completes lessons
    let firstInc = levelLessons.findIndex(function (l) { return !(state.lessonProgress[l.id] && state.lessonProgress[l.id].completed); });
    const allDone = firstInc === -1;
    if (allDone) firstInc = Math.max(0, levelLessons.length - 4);
    const startIdx = Math.max(0, Math.min(firstInc - 1, Math.max(0, levelLessons.length - 4)));
    const preview = levelLessons.slice(startIdx, startIdx + 4);
    const missions = dailyMissions();
    const missionsDone = missions.filter(function (m) { return m.done; }).length;
    const dueCount = dueGardenWords().length;
    const conf = confidenceScore();

    return h('div', { class: 'card-stack' }, [
      // Hero Banner
      h('header', { class: 'hero-banner' }, [
        h('div', { class: 'hero-topbar' }, [
          brandLogo(false),
          h('div', { class: 'hero-actions' }, [
            h('button', { class: 'lang-pill-btn', onClick: openLanguagePicker, 'aria-label': 'Change support language' }, [
              h('span', null, '🌐'),
              h('span', null, lang.name)
            ]),
            h('button', { class: 'icon-btn', onClick: function () { navigate('profile'); }, 'aria-label': 'Profile and settings' }, '⚙️')
          ])
        ]),
        h('div', { class: 'hero-body' }, [
          h('div', { class: 'hero-mascot-wrap' }, [
            h('img', { src: './icon.svg?v=5', alt: 'Parroty', width: 64, height: 64, style: { borderRadius: '18px' } })
          ]),
          h('div', { class: 'hero-speech' }, [
            h('h1', null, greet + ' 👋'),
            h('p', null, sub),
            h('div', { class: 'row mt-8', style: { gap: '6px' } }, [
              h('span', { class: 'pill pill-teal', style: { fontSize: '0.68rem', padding: '3px 8px' } }, [
                h('span', { class: 'offline-dot' + (isOffline ? ' is-offline' : '') }),
                isOffline ? 'Offline Ready' : 'PWA Ready · 100% Local'
              ])
            ])
          ])
        ])
      ]),

      // Stats Strip
      h('section', { class: 'card stats-card' }, [
        h('div', { class: 'stat-cell' }, [
          h('span', { class: 'stat-emoji' }, '🔥'),
          h('div', null, [
            h('div', { class: 'stat-value' }, p.streakDays + ' ' + (p.streakDays === 1 ? 'Day' : 'Days')),
            h('div', { class: 'stat-label' }, 'Streak')
          ])
        ]),
        h('div', { class: 'stat-cell' }, [
          h('span', { class: 'stat-emoji' }, '⭐'),
          h('div', { style: { flex: 1 } }, [
            h('div', { class: 'stat-value' }, p.xp + ' XP'),
            h('div', { class: 'stat-label' }, 'Level ' + numericLevel()),
            h('div', { class: 'xp-bar-mini' }, [h('span', { style: { width: Math.round(((p.xp % 250) / 250) * 100) + '%' } })])
          ])
        ]),
        h('button', {
          class: 'stat-cell',
          onClick: function () {
            p.unlimitedHearts = !p.unlimitedHearts;
            if (!p.unlimitedHearts && p.hearts === 0) p.hearts = 5;
            saveState();
            toast(p.unlimitedHearts ? '∞ Unlimited Hearts ON!' : 'Hearts mode ON (5 max)');
            render();
          }
        }, [
          h('span', { class: 'stat-emoji' }, '❤️'),
          h('div', null, [
            h('div', { class: 'stat-value' }, p.unlimitedHearts ? '∞' : String(p.hearts)),
            h('div', { class: 'stat-label' }, p.unlimitedHearts ? 'Endless' : 'Hearts')
          ])
        ])
      ]),

      // Sliding-Window Learning Path Preview
      h('section', { class: 'card' }, [
        h('div', { class: 'section-head' }, [
          h('div', null, [
            h('h2', null, '📍 Your Learning Journey'),
            h('p', { class: 'section-sub' }, D.LEVELS[p.level].label + ' (' + D.LEVELS[p.level].cefr + ') · ' + (allDone ? 'All done! Endless units ready ∞' : 'Next up automatically highlighted'))
          ]),
          h('button', { class: 'btn btn-ghost text-sm', onClick: function () { ui.pathLevel = p.level; navigate('learn'); } }, 'View Map →')
        ]),
        h('div', { class: 'path-preview-track' }, preview.map(function (lesson, i) {
          const done = Boolean(state.lessonProgress[lesson.id] && state.lessonProgress[lesson.id].completed);
          const isCurrent = !done && (i === 0 || (state.lessonProgress[preview[i - 1].id] && state.lessonProgress[preview[i - 1].id].completed));
          const cat = D.CATEGORIES[lesson.category];
          return h('button', { class: 'preview-node', onClick: function () { startLesson(lesson); } }, [
            h('div', { class: 'preview-circle' + (done ? ' done' : isCurrent ? ' current' : '') }, [
              h('span', null, cat.icon),
              done ? h('span', { class: 'preview-check' }, '✓') : null
            ]),
            h('span', { class: 'preview-label' }, (startIdx + i + 1) + '. ' + cat.short)
          ]);
        }))
      ]),

      // Unlimited Practice Spotlight
      h('section', { class: 'spotlight-banner' }, [
        h('div', null, [
          h('span', { class: 'pill pill-glass', style: { fontSize: '0.68rem', padding: '3px 9px' } }, '42 CURATED • ∞ ENDLESS'),
          h('h3', null, 'Never run out of lessons'),
          h('p', null, 'Generate fresh grammar, vocab & roleplay sessions offline anytime.')
        ]),
        h('button', { class: 'btn btn-gold', onClick: function () { startNextEndless(p.level); } }, 'Start ∞')
      ]),

      // 6 Colorful 3D Category Tiles
      h('section', null, [
        h('div', { class: 'tile-grid' }, [
          { icon: '🔤', title: 'Vocabulary', sub: 'Build new words', cls: 'tile-blue', fn: function () { ui.pathLevel = p.level; ui.pathCategory = 'VOCABULARY'; navigate('learn'); } },
          { icon: '✅', title: 'Grammar', sub: 'Learn the rules', cls: 'tile-purple', fn: function () { ui.pathLevel = p.level; ui.pathCategory = 'GRAMMAR'; navigate('learn'); } },
          { icon: '🎧', title: 'Listening', sub: 'Train your ears', cls: 'tile-orange', fn: function () { ui.pathLevel = p.level; ui.pathCategory = 'LISTENING'; navigate('learn'); } },
          { icon: '🎙️', title: 'Speaking', sub: 'Speak & Correct', cls: 'tile-pink', fn: function () { navigate('speak'); } },
          { icon: '📖', title: 'Stories', sub: 'Read & choose', cls: 'tile-green', fn: function () { navigate('stories'); } },
          { icon: '🎯', title: 'Daily Mission', sub: missionsDone + '/3 done today', cls: 'tile-cyan', fn: openMissionsModal }
        ].map(function (t) {
          return h('button', { class: 'cat-tile ' + t.cls, onClick: t.fn }, [
            h('div', { class: 'tile-icon' }, t.icon),
            h('strong', null, t.title),
            h('span', null, t.sub)
          ]);
        }))
      ]),

      // Quick Feature Shortcuts
      h('section', { class: 'shortcut-row' }, [
        state.mistakes.length > 0 ? h('button', {
          class: 'shortcut-chip',
          style: { borderColor: 'var(--danger)' },
          onClick: function () {
            const rev = D.buildMistakeReviewLesson(state.mistakes, p.level);
            if (rev) startLesson(rev);
          }
        }, [
          h('div', { class: 'shortcut-icon', style: { background: 'var(--danger-soft)' } }, '🩹'),
          h('div', null, [h('strong', null, 'Mistake Review'), h('small', null, state.mistakes.length + ' weak items')])
        ]) : null,
        h('button', { class: 'shortcut-chip', onClick: function () { navigate('coach'); } }, [
          h('div', { class: 'shortcut-icon' }, '💬'),
          h('div', null, [h('strong', null, 'Offline Coach'), h('small', null, 'Rule-based guide')])
        ]),
        h('button', { class: 'shortcut-chip', onClick: function () { navigate('garden'); } }, [
          h('div', { class: 'shortcut-icon', style: { background: 'var(--emerald-soft)' } }, '🌱'),
          h('div', null, [h('strong', null, 'Word Garden'), h('small', null, dueCount + ' due today')])
        ]),
        h('button', { class: 'shortcut-chip', onClick: function () { ui.pathLevel = p.level; ui.pathCategory = 'DETECTIVE'; navigate('learn'); } }, [
          h('div', { class: 'shortcut-icon', style: { background: 'var(--amber-soft)' } }, '🕵️'),
          h('div', null, [h('strong', null, 'Grammar Detective'), h('small', null, 'Spot the bug')])
        ])
      ]),

      // Confidence Score Card
      h('button', { class: 'card row-between', style: { textAlign: 'left', width: '100%' }, onClick: function () { navigate('progress'); } }, [
        h('div', { class: 'row' }, [
          h('span', { style: { fontSize: '2rem' } }, '🏆'),
          h('div', null, [
            h('div', { style: { fontWeight: 900, fontSize: '1.05rem' } }, 'Confidence Score'),
            h('div', { class: 'text-sm text-muted' }, 'Overall progress across 6 English skills')
          ])
        ]),
        confidenceRing(conf, false)
      ])
    ]);
  }

  // --- Screen 3: Learning Journey (Map / List + Endless Units) ---
  function renderLearn() {
    const p = state.profile;
    const curated = D.CURATED_LESSONS.filter(function (l) { return l.level === ui.pathLevel; });
    const endless = getEndlessUnitsForLevel(ui.pathLevel);
    const allForLevel = curated.concat(endless);
    const filtered = ui.pathCategory === 'ALL' ? allForLevel : allForLevel.filter(function (l) { return l.category === ui.pathCategory; });
    const completedInLevel = curated.filter(function (l) { return state.lessonProgress[l.id] && state.lessonProgress[l.id].completed; }).length;
    const cats = ['ALL', 'VOCABULARY', 'GRAMMAR', 'DETECTIVE', 'LISTENING', 'READING', 'WRITING', 'MISSION'];

    // Group by unit for Map view
    const unitOrder = [];
    const unitMap = {};
    filtered.forEach(function (l) {
      if (!unitMap[l.unit]) { unitMap[l.unit] = []; unitOrder.push(l.unit); }
      unitMap[l.unit].push(l);
    });

    const firstIncompleteId = (allForLevel.find(function (l) { return !(state.lessonProgress[l.id] && state.lessonProgress[l.id].completed); }) || {}).id;

    return h('div', { class: 'card-stack' }, [
      h('header', { class: 'page-header' }, [
        h('div', { class: 'page-header-top' }, [
          h('div', null, [
            h('h1', null, 'Learning Journey'),
            h('p', null, completedInLevel + '/' + curated.length + ' ' + D.LEVELS[ui.pathLevel].label + ' · 42 Curated + ∞ Endless')
          ]),
          h('div', { class: 'header-pills' }, [
            h('span', { class: 'pill pill-glass' }, '🔥 ' + p.streakDays),
            h('span', { class: 'pill pill-glass' }, '⭐ ' + p.xp)
          ])
        ]),
        h('div', { class: 'segmented' }, ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'].map(function (lvl) {
          return h('button', {
            class: 'seg-btn' + (ui.pathLevel === lvl ? ' active' : ''),
            onClick: function () { ui.pathLevel = lvl; render(); }
          }, D.LEVELS[lvl].label);
        }))
      ]),

      // Map / List toggle
      h('div', { class: 'segmented on-light cols-2' }, [
        h('button', { class: 'seg-btn' + (ui.pathView === 'map' ? ' active' : ''), onClick: function () { ui.pathView = 'map'; render(); } }, '🗺️ Journey Map'),
        h('button', { class: 'seg-btn' + (ui.pathView === 'list' ? ' active' : ''), onClick: function () { ui.pathView = 'list'; render(); } }, '📋 List View')
      ]),

      // Unlimited Studio card
      h('section', { class: 'studio-card' }, [
        h('span', { class: 'pill pill-glass', style: { fontSize: '0.68rem', padding: '3px 9px' } }, 'OFFLINE UNLIMITED STUDIO ∞'),
        h('h3', null, 'Keep learning with zero daily limit'),
        h('p', null, 'Every click creates a fresh shuffled mix of vocab, fill-in-the-blank, Detective, Listening & roleplay.'),
        h('div', { class: 'studio-actions' }, [
          h('button', { class: 'btn btn-gold', onClick: function () { startNextEndless(ui.pathLevel); } }, '∞ Endless Lesson'),
          h('button', { class: 'btn btn-teal', onClick: function () { startLesson(D.buildSpeedMixLesson(ui.pathLevel)); } }, '🔀 Speed Mix'),
          h('button', {
            class: 'btn btn-soft',
            style: { color: '#2b1378' },
            onClick: function () {
              p.unlimitedHearts = !p.unlimitedHearts;
              saveState();
              toast(p.unlimitedHearts ? '∞ Unlimited Hearts enabled!' : 'Standard 5 Hearts enabled');
              render();
            }
          }, p.unlimitedHearts ? '❤️ Hearts: ∞ ON' : '❤️ Hearts: 5')
        ])
      ]),

      // Smart Mistake Review card (only when mistakes recorded)
      state.mistakes.length > 0 ? h('div', { class: 'card row-between', style: { borderColor: 'var(--danger)' } }, [
        h('div', null, [
          h('div', { style: { fontWeight: 900 } }, '🩹 Smart Practice Hub'),
          h('div', { class: 'text-xs text-muted' }, state.mistakes.length + ' missed question(s) ready to retry.')
        ]),
        h('button', {
          class: 'btn btn-danger',
          onClick: function () {
            const rev = D.buildMistakeReviewLesson(state.mistakes, ui.pathLevel);
            if (rev) startLesson(rev);
          }
        }, 'Fix Mistakes')
      ]) : null,

      // Category Filter Chips
      h('div', { class: 'chip-row' }, cats.map(function (cid) {
        const label = cid === 'ALL' ? 'All' : D.CATEGORIES[cid].icon + ' ' + D.CATEGORIES[cid].short;
        return h('button', {
          class: 'filter-chip' + (ui.pathCategory === cid ? ' active' : ''),
          onClick: function () { ui.pathCategory = cid; render(); }
        }, label);
      })),

      // Map or List
      ui.pathView === 'map'
        ? h('div', { class: 'journey-map' }, unitOrder.map(function (unitName, uIdx) {
            const lessons = unitMap[unitName];
            const isEndlessUnit = unitName.indexOf('Unit ') === 0 && parseInt(unitName.slice(5), 10) >= 5;
            return h('div', null, [
              h('div', { class: 'unit-banner' + (isEndlessUnit || uIdx % 2 === 1 ? ' teal' : '') }, [
                h('div', null, [
                  h('strong', null, unitName),
                  h('div', null, h('span', null, lessons.length + ' lessons' + (isEndlessUnit ? ' · Endless Generated ∞' : ' · Unlocked')))
                ]),
                h('span', null, isEndlessUnit ? '∞' : '⭐')
              ]),
              h('div', null, lessons.map(function (lesson, idx) {
                const done = Boolean(state.lessonProgress[lesson.id] && state.lessonProgress[lesson.id].completed);
                const best = state.lessonProgress[lesson.id] ? state.lessonProgress[lesson.id].bestScore : null;
                const cat = D.CATEGORIES[lesson.category];
                const isCur = lesson.id === firstIncompleteId;
                return h('div', { class: 'map-node-row pos-' + (idx % 4) }, [
                  h('button', {
                    class: 'node-bubble ' + (done ? 'done' : cat.color) + (isCur ? ' current' : ''),
                    'aria-label': 'Start ' + lesson.title,
                    onClick: function () { startLesson(lesson); }
                  }, [
                    h('span', null, cat.icon),
                    done ? h('span', { class: 'node-check-badge' }, '✓') : null
                  ]),
                  h('button', { class: 'node-card-label', onClick: function () { startLesson(lesson); } }, [
                    h('strong', null, lesson.title),
                    h('small', null, cat.short + ' · +' + lesson.xp + ' XP' + (best != null ? ' · Best ' + best + '%' : ''))
                  ])
                ]);
              }))
            ]);
          }))
        : h('div', { class: 'card-stack' }, filtered.map(function (lesson, idx) {
            const done = Boolean(state.lessonProgress[lesson.id] && state.lessonProgress[lesson.id].completed);
            const best = state.lessonProgress[lesson.id] ? state.lessonProgress[lesson.id].bestScore : null;
            const cat = D.CATEGORIES[lesson.category];
            return h('button', { class: 'lesson-list-card' + (done ? ' done' : ''), onClick: function () { startLesson(lesson); } }, [
              h('div', { class: 'lesson-icon-box ' + cat.tile }, [
                h('span', null, cat.icon),
                done ? h('span', { class: 'preview-check' }, '✓') : null
              ]),
              h('div', { class: 'lesson-info' }, [
                h('div', { class: 'lesson-meta' }, [
                  h('span', null, (idx + 1) + '. ' + cat.label),
                  best != null ? h('span', { class: 'pill pill-emerald', style: { padding: '2px 7px', fontSize: '0.66rem' } }, 'Best ' + best + '%') : null,
                  lesson.isEndless ? h('span', { class: 'pill pill-teal', style: { padding: '2px 7px', fontSize: '0.66rem' } }, '∞') : null
                ]),
                h('h3', null, lesson.title),
                h('p', null, lesson.description),
                h('div', { class: 'lesson-stats' }, [
                  h('span', null, '⏱ ' + lesson.mins + ' min'),
                  h('span', null, '⭐ +' + lesson.xp + ' XP'),
                  h('span', null, lesson.steps.length + ' steps')
                ])
              ])
            ]);
          })),

      // Expand Endless Units Footer
      h('div', { class: 'row', style: { marginTop: '6px' } }, [
        h('button', {
          class: 'btn btn-primary',
          style: { flex: 1 },
          onClick: function () {
            state.endlessUnitCount += 1;
            saveState();
            toast('Added Unit ' + (4 + state.endlessUnitCount) + ' to your Journey Map!');
            render();
          }
        }, '+ Add Unit ' + (5 + state.endlessUnitCount)),
        h('button', { class: 'btn btn-gold', onClick: function () { startNextEndless(ui.pathLevel); } }, 'Quick ∞')
      ])
    ]);
  }

  // --- Screen 4: Interactive Lesson Runner ---
  function renderLesson() {
    const lesson = ui.activeLesson;
    if (!lesson) { navigate('learn'); return h('div'); }
    const p = state.profile;

    if (ui.lessonDone) {
      const total = ui.lessonCorrect + ui.lessonWrong;
      const pct = total > 0 ? Math.round((ui.lessonCorrect / total) * 100) : 100;
      return h('div', { class: 'celebration-card' }, [
        h('div', { style: { fontSize: '3.6rem' } }, pct >= 70 ? '🎉' : '💪'),
        h('h1', { style: { margin: '8px 0 4px', fontSize: '1.7rem', fontWeight: 900 } }, pct >= 80 ? 'Amazing Flight!' : 'Lesson Complete!'),
        h('p', { class: 'text-muted text-sm' }, lesson.title),
        h('div', { class: 'celebration-stats' }, [
          h('div', { class: 'c-stat' }, [h('strong', null, '+' + ui.lessonLastXp), h('span', null, 'XP Earned')]),
          h('div', { class: 'c-stat' }, [h('strong', { style: { color: 'var(--emerald)' } }, pct + '%'), h('span', null, 'Accuracy')]),
          h('div', { class: 'c-stat' }, [h('strong', { style: { color: 'var(--flame)' } }, String(p.streakDays)), h('span', null, 'Day Streak')])
        ]),
        h('div', { class: 'card-stack' }, [
          h('button', { class: 'btn btn-green btn-block', onClick: function () { startNextEndless(lesson.level); } }, 'Next Endless Lesson ∞'),
          h('button', { class: 'btn btn-soft btn-block', onClick: function () { navigate('learn'); } }, 'Back to Learning Journey')
        ])
      ]);
    }

    const step = lesson.steps[ui.lessonIdx];
    const progressPct = Math.round(((ui.lessonIdx) / lesson.steps.length) * 100);
    const cat = D.CATEGORIES[lesson.category] || D.CATEGORIES.VOCABULARY;

    function checkCurrentStep() {
      let ok = false;
      let explain = step.explain || '';
      if (step.type === 'word') {
        advanceStep();
        return;
      } else if (step.type === 'mcq' || step.type === 'listen' || step.type === 'reading' || step.type === 'dialogue') {
        if (ui.lessonSelected == null) { toast('Pick an option first!'); return; }
        ok = ui.lessonSelected === step.answer;
      } else if (step.type === 'fill') {
        if (ui.lessonSelected == null) { toast('Choose a word to fill the blank!'); return; }
        ok = String(step.choices[ui.lessonSelected]).toLowerCase() === String(step.answer).toLowerCase();
      } else if (step.type === 'detective') {
        if (ui.lessonSelected == null) { toast('Tap the word that has the grammar error!'); return; }
        ok = ui.lessonSelected === step.errorIndex;
        explain = 'Fix: "' + step.tokens[step.errorIndex] + '" → ' + step.correction + '. ' + step.explain;
      } else if (step.type === 'order') {
        if (!ui.lessonOrderPicked.length) { toast('Tap words to build the sentence!'); return; }
        const built = ui.lessonOrderPicked.map(function (i) { return step.tokens[i]; }).join(' ').replace(/\s+([?.!,])/g, '$1').trim().toLowerCase();
        const target = step.sentence.trim().toLowerCase();
        ok = built === target;
        if (!ok) explain = 'Correct order: "' + step.sentence + '". ' + step.explain;
      } else if (step.type === 'writing') {
        const txt = ui.lessonWriteText.trim();
        const words = txt.split(/\s+/).filter(Boolean).length;
        if (words < 2) { toast('Write a full short sentence first!'); return; }
        const low = txt.toLowerCase();
        const hasKeyword = !step.keywords || step.keywords.some(function (k) { return low.indexOf(k.toLowerCase()) >= 0; });
        ok = words >= (step.minWords || 4) && hasKeyword;
        explain = (ok ? 'Strong sentence! ' : 'Try including ' + (step.keywords || []).join(', ') + ' and at least ' + (step.minWords || 4) + ' words. ') + 'Model: "' + step.model + '"';
      }

      if (ok) {
        ui.lessonCorrect += 1;
        playTone('ok');
      } else {
        ui.lessonWrong += 1;
        playTone('bad');
        if (!p.unlimitedHearts && p.hearts > 0) p.hearts -= 1;
        // Record real mistake for Smart Mistake Review
        if (!lesson.isReview) {
          const exists = state.mistakes.some(function (m) { return m.id === step.id; });
          if (!exists) state.mistakes.push(step);
          if (state.mistakes.length > 20) state.mistakes = state.mistakes.slice(-20);
        }
        saveState();
      }
      ui.lessonFeedback = { ok: ok, title: ok ? 'Awesome!' : 'Good try — learn from this!', text: explain };
      render();
    }

    function advanceStep() {
      if (ui.lessonIdx + 1 >= lesson.steps.length) {
        const total = ui.lessonCorrect + ui.lessonWrong;
        const score = total > 0 ? Math.round((ui.lessonCorrect / total) * 100) : 100;
        const xpGain = lesson.xp + (score === 100 ? 10 : 0);
        ui.lessonLastXp = xpGain;
        const prev = state.lessonProgress[lesson.id];
        state.lessonProgress[lesson.id] = {
          completed: true,
          bestScore: prev ? Math.max(prev.bestScore, score) : score,
          attempts: prev ? prev.attempts + 1 : 1
        };
        if (lesson.isReview && score >= 60) {
          state.mistakes = [];
        }
        p.lessonsCompletedCount += 1;
        awardXp(xpGain, cat.skill, 'lesson');
        playTone('win');
        ui.lessonDone = true;
      } else {
        ui.lessonIdx += 1;
        ui.lessonSelected = null;
        ui.lessonOrderPicked = [];
        ui.lessonWriteText = '';
        ui.lessonFeedback = null;
      }
      render();
    }

    // Build step body
    let body;
    const hint = step.word ? D.getHint(step.word, p.supportLanguage) : null;
    if (step.type === 'word') {
      const inGarden = state.garden.some(function (g) { return g.word.toLowerCase() === step.word.toLowerCase(); });
      body = h('div', { class: 'word-showcase' }, [
        h('span', { class: 'pill pill-violet' }, step.tag + ' · ' + step.pos),
        h('div', { class: 'word-big' }, step.word),
        h('button', { class: 'phonetic-btn', onClick: function () { speakText(step.word); } }, '🔊 ' + step.phonetic),
        h('p', { style: { fontWeight: 700, margin: '4px 0 8px' } }, step.meaning),
        h('p', { class: 'text-muted text-sm', style: { fontStyle: 'italic' } }, '"' + step.example + '"'),
        hint ? h('div', { class: 'hint-box' }, '🌐 ' + D.getLanguage(p.supportLanguage).name + ': ' + hint) : null,
        h('div', { class: 'mt-12' }, [
          h('button', {
            class: 'btn ' + (inGarden ? 'btn-soft' : 'btn-teal'),
            disabled: inGarden,
            onClick: function () {
              state.garden.push({ word: step.word, phonetic: step.phonetic, meaning: step.meaning, example: step.example, tag: step.tag, level: lesson.level, stage: 1, intervalDays: 1, nextReviewAt: Date.now() + 86400000, reviews: 0 });
              checkBadges();
              saveState();
              toast('Planted "' + step.word + '" in Word Garden! 🌱');
              render();
            }
          }, inGarden ? '✓ Planted in Garden' : '🌱 Plant in Word Garden')
        ])
      ]);
    } else if (step.type === 'mcq' || step.type === 'listen' || step.type === 'reading') {
      body = h('div', null, [
        step.type === 'listen' ? h('div', { class: 'card mb-8 text-center', style: { background: 'var(--violet-soft)' } }, [
          h('div', { class: 'row', style: { justifyContent: 'center' } }, [
            h('button', { class: 'btn btn-primary', onClick: function () { speakText(step.spoken); } }, '🔊 Play Audio'),
            h('button', { class: 'btn btn-soft', onClick: function () { speakText(step.spoken, 0.65); } }, '🐢 Slow')
          ])
        ]) : null,
        step.type === 'reading' ? h('div', { class: 'card mb-8', style: { background: 'var(--surface-alt)' } }, [
          h('div', { class: 'text-xs fw-900', style: { color: 'var(--violet)' } }, step.title),
          h('p', { class: 'text-sm mt-8', style: { marginBottom: 0 } }, step.passage)
        ]) : null,
        h('div', { class: 'question-title' }, step.question),
        h('div', { class: 'option-list' }, step.options.map(function (opt, i) {
          let cls = 'option-btn';
          if (ui.lessonFeedback) {
            if (i === step.answer) cls += ' correct';
            else if (i === ui.lessonSelected) cls += ' wrong';
          } else if (ui.lessonSelected === i) cls += ' selected';
          return h('button', {
            class: cls,
            disabled: Boolean(ui.lessonFeedback),
            onClick: function () { ui.lessonSelected = i; render(); }
          }, [
            h('span', { class: 'opt-key' }, String.fromCharCode(65 + i)),
            h('span', null, opt)
          ]);
        }))
      ]);
    } else if (step.type === 'fill') {
      body = h('div', null, [
        h('span', { class: 'pill pill-violet mb-8' }, 'Fill in the blank'),
        h('div', { class: 'question-title' }, step.sentence.replace('____', ui.lessonSelected != null ? ' [ ' + step.choices[ui.lessonSelected] + ' ] ' : ' ______ ')),
        h('div', { class: 'token-bank' }, step.choices.map(function (c, i) {
          let cls = 'token-chip';
          if (ui.lessonFeedback) {
            if (c.toLowerCase() === step.answer.toLowerCase()) cls += ' error-hit';
            else if (i === ui.lessonSelected) cls += ' wrong-hit';
          } else if (ui.lessonSelected === i) cls += ' selected';
          return h('button', { class: cls, disabled: Boolean(ui.lessonFeedback), onClick: function () { ui.lessonSelected = i; render(); } }, c);
        }))
      ]);
    } else if (step.type === 'detective') {
      body = h('div', null, [
        h('span', { class: 'pill pill-amber mb-8' }, '🕵️ ' + step.title),
        h('div', { class: 'question-title' }, 'Tap the word with the grammar mistake:'),
        h('div', { class: 'token-bank' }, step.tokens.map(function (tok, i) {
          let cls = 'token-chip';
          if (ui.lessonFeedback) {
            if (i === step.errorIndex) cls += ' error-hit';
            else if (i === ui.lessonSelected) cls += ' wrong-hit';
          } else if (ui.lessonSelected === i) cls += ' selected';
          return h('button', { class: cls, disabled: Boolean(ui.lessonFeedback), onClick: function () { ui.lessonSelected = i; render(); } }, tok);
        }))
      ]);
    } else if (step.type === 'order') {
      body = h('div', null, [
        h('span', { class: 'pill pill-violet mb-8' }, 'Word Builder'),
        h('div', { class: 'question-title' }, step.instruction),
        h('div', { class: 'token-zone' }, ui.lessonOrderPicked.length === 0
          ? h('span', { class: 'text-muted text-sm' }, 'Tap words below in order...')
          : ui.lessonOrderPicked.map(function (tokIdx, pos) {
              return h('button', {
                class: 'token-chip selected',
                disabled: Boolean(ui.lessonFeedback),
                onClick: function () { ui.lessonOrderPicked.splice(pos, 1); render(); }
              }, step.tokens[tokIdx]);
            })),
        h('div', { class: 'token-bank' }, step.tokens.map(function (tok, i) {
          if (ui.lessonOrderPicked.indexOf(i) >= 0) return null;
          return h('button', {
            class: 'token-chip',
            disabled: Boolean(ui.lessonFeedback),
            onClick: function () { ui.lessonOrderPicked.push(i); render(); }
          }, tok);
        }))
      ]);
    } else if (step.type === 'dialogue') {
      body = h('div', null, [
        h('span', { class: 'pill pill-teal mb-8' }, '🎯 ' + step.place),
        h('div', { class: 'card mb-8', style: { background: 'var(--teal-soft)' } }, [
          h('div', { class: 'text-xs fw-900', style: { color: 'var(--teal-dark)' } }, step.speaker + ' says:'),
          h('div', { style: { fontWeight: 800, marginTop: '4px' } }, '"' + step.line + '"')
        ]),
        h('div', { class: 'question-title' }, 'Choose the best response:'),
        h('div', { class: 'option-list' }, step.options.map(function (opt, i) {
          let cls = 'option-btn';
          if (ui.lessonFeedback) {
            if (i === step.answer) cls += ' correct';
            else if (i === ui.lessonSelected) cls += ' wrong';
          } else if (ui.lessonSelected === i) cls += ' selected';
          return h('button', { class: cls, disabled: Boolean(ui.lessonFeedback), onClick: function () { ui.lessonSelected = i; render(); } }, [
            h('span', { class: 'opt-key' }, String.fromCharCode(65 + i)),
            h('span', null, opt)
          ]);
        }))
      ]);
    } else if (step.type === 'writing') {
      body = h('div', null, [
        h('span', { class: 'pill pill-violet mb-8' }, '✍️ Writing Practice'),
        h('div', { class: 'question-title' }, step.scenario),
        h('textarea', {
          class: 'textarea',
          placeholder: 'Write your English sentence here...',
          value: ui.lessonWriteText,
          disabled: Boolean(ui.lessonFeedback),
          onInput: function (e) { ui.lessonWriteText = e.target.value; }
        })
      ]);
    }

    return h('div', { class: 'card-stack' }, [
      h('div', { class: 'lesson-topbar' }, [
        h('button', { class: 'icon-btn light-surface', 'aria-label': 'Exit lesson', onClick: function () { navigate('learn'); } }, '✕'),
        h('div', { class: 'progress-track' }, [h('div', { class: 'progress-fill', style: { width: progressPct + '%' } })]),
        h('span', { class: 'pill pill-danger' }, '❤️ ' + (p.unlimitedHearts ? '∞' : p.hearts))
      ]),
      h('div', { class: 'lesson-stage' }, [
        h('div', { class: 'mascot-coach-row' }, [
          h('img', { src: './icon.svg?v=5', alt: 'Parroty', width: 44, height: 44, style: { borderRadius: '14px' } }),
          h('div', { class: 'mascot-bubble' }, lesson.title + ' · Step ' + (ui.lessonIdx + 1) + '/' + lesson.steps.length),
          h('span', { class: 'pill pill-teal' }, lesson.isEndless ? 'Endless ∞' : 'Offline')
        ]),
        body,
        ui.lessonFeedback ? h('div', { class: 'feedback-banner ' + (ui.lessonFeedback.ok ? 'ok' : 'bad') }, [
          h('h4', null, (ui.lessonFeedback.ok ? '✅ ' : '💡 ') + ui.lessonFeedback.title),
          h('p', null, ui.lessonFeedback.text)
        ]) : null,
        h('div', { class: 'mt-16' }, [
          ui.lessonFeedback
            ? h('button', { class: 'btn ' + (ui.lessonFeedback.ok ? 'btn-green' : 'btn-primary') + ' btn-block', onClick: advanceStep }, ui.lessonIdx + 1 >= lesson.steps.length ? 'Finish & Collect XP 🎉' : 'Continue →')
            : h('button', { class: 'btn btn-green btn-block', onClick: checkCurrentStep }, step.type === 'word' ? 'Got It! Next →' : 'Check Answer')
        ])
      ])
    ]);
  }

  // --- Screen 5: Speak & Correct ---
  function scoreSpeech(target, spoken) {
    const clean = function (s) { return s.toLowerCase().replace(/[^a-z0-9\s']/g, '').split(/\s+/).filter(Boolean); };
    const tWords = clean(target);
    const sWords = clean(spoken);
    let hits = 0;
    const details = tWords.map(function (tw) {
      const ok = sWords.indexOf(tw) >= 0;
      if (ok) hits += 1;
      return { word: tw, ok: ok };
    });
    const pct = tWords.length ? Math.round((hits / tWords.length) * 100) : 0;
    return { pct: pct, details: details };
  }

  function renderSpeak() {
    const phrases = D.SPEAKING_PHRASES.filter(function (x) { return x.level === ui.speakLevel; });
    if (ui.speakIndex >= phrases.length) ui.speakIndex = 0;
    const phrase = phrases[ui.speakIndex];
    const hint = D.getHint(phrase.id, state.profile.supportLanguage);
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;

    function startMic() {
      if (!SpeechRec) {
        toast('Mic recognition isn\'t supported in this browser — try typing what you read below!');
        return;
      }
      try {
        const rec = new SpeechRec();
        rec.lang = 'en-US';
        rec.interimResults = false;
        rec.maxAlternatives = 1;
        ui.speakListening = true;
        ui.speakTranscript = '';
        ui.speakScore = null;
        render();
        rec.onresult = function (e) {
          const text = e.results[0][0].transcript;
          ui.speakTranscript = text;
          ui.speakScore = scoreSpeech(phrase.text, text);
          state.profile.speakingSessionsCount += 1;
          state.profile.speakingAccuracySum += ui.speakScore.pct;
          awardXp(ui.speakScore.pct >= 60 ? 20 : 10, 'speaking', 'speak');
          playTone(ui.speakScore.pct >= 60 ? 'ok' : 'bad');
        };
        rec.onerror = function () { toast('Could not hear clearly. Please try again!'); };
        rec.onend = function () { ui.speakListening = false; render(); };
        rec.start();
      } catch (_) {
        ui.speakListening = false;
        toast('Microphone access unavailable.');
        render();
      }
    }

    return h('div', { class: 'card-stack' }, [
      h('header', { class: 'page-header' }, [
        h('div', { class: 'page-header-top' }, [
          h('div', null, [
            h('h1', null, '🎙️ Speak & Correct'),
            h('p', null, SpeechRec ? 'Uses your browser\'s live speech recognition' : 'Voice playback + typed self-check (mic API unavailable here)')
          ]),
          h('button', { class: 'icon-btn', onClick: function () { navigate('home'); }, 'aria-label': 'Back home' }, '✕')
        ]),
        h('div', { class: 'segmented' }, ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'].map(function (lvl) {
          return h('button', {
            class: 'seg-btn' + (ui.speakLevel === lvl ? ' active' : ''),
            onClick: function () { ui.speakLevel = lvl; ui.speakIndex = 0; ui.speakScore = null; ui.speakTranscript = ''; render(); }
          }, D.LEVELS[lvl].label);
        }))
      ]),
      h('section', { class: 'card text-center' }, [
        h('span', { class: 'pill pill-violet' }, phrase.tag + ' · ' + (ui.speakIndex + 1) + '/' + phrases.length),
        h('h2', { style: { fontSize: '1.35rem', fontWeight: 900, margin: '14px 0 6px' } }, phrase.text),
        h('div', { class: 'text-muted text-sm' }, phrase.phonetic),
        hint ? h('div', { class: 'hint-box' }, '🌐 ' + hint) : null,
        h('div', { class: 'text-xs text-muted mt-12' }, '💡 Tip: ' + phrase.tip),
        h('div', { class: 'row mt-12', style: { justifyContent: 'center' } }, [
          h('button', { class: 'btn btn-primary', onClick: function () { speakText(phrase.text); } }, '🔊 Listen'),
          h('button', { class: 'btn btn-soft', onClick: function () { speakText(phrase.text, 0.65); } }, '🐢 Slow')
        ]),
        h('div', { class: 'mt-16' }, [
          h('button', { class: 'mic-pulse-btn' + (ui.speakListening ? ' recording' : ''), onClick: startMic, 'aria-label': 'Tap to speak' }, ui.speakListening ? '⏹' : '🎤'),
          h('div', { class: 'text-sm fw-900 mt-8' }, ui.speakListening ? 'Listening... speak clearly!' : (SpeechRec ? 'Tap mic & read aloud' : 'Browser mic unavailable — type below to check'))
        ]),
        !SpeechRec ? h('div', { class: 'chat-composer mt-12' }, [
          h('input', {
            id: 'speak-fallback',
            class: 'input',
            placeholder: 'Type the sentence from memory...',
            value: ui.speakTranscript,
            onInput: function (e) { ui.speakTranscript = e.target.value; }
          }),
          h('button', {
            class: 'btn btn-green',
            onClick: function () {
              if (!ui.speakTranscript.trim()) return;
              ui.speakScore = scoreSpeech(phrase.text, ui.speakTranscript);
              state.profile.speakingSessionsCount += 1;
              state.profile.speakingAccuracySum += ui.speakScore.pct;
              awardXp(15, 'speaking', 'speak');
              render();
            }
          }, 'Check')
        ]) : null,
        ui.speakScore ? h('div', { class: 'card mt-16', style: { background: 'var(--surface-alt)' } }, [
          h('div', { style: { fontSize: '1.6rem', fontWeight: 900, color: ui.speakScore.pct >= 70 ? 'var(--emerald)' : 'var(--amber)' } }, ui.speakScore.pct + '% Match'),
          ui.speakTranscript ? h('div', { class: 'text-xs text-muted mt-8' }, 'Heard: "' + ui.speakTranscript + '"') : null,
          h('div', { class: 'word-diff-row' }, ui.speakScore.details.map(function (d) {
            return h('span', { class: 'wd-chip ' + (d.ok ? 'wd-ok' : 'wd-miss') }, d.word);
          }))
        ]) : null,
        h('div', { class: 'row-between mt-16' }, [
          h('button', { class: 'btn btn-soft', onClick: function () { ui.speakIndex = (ui.speakIndex - 1 + phrases.length) % phrases.length; ui.speakScore = null; ui.speakTranscript = ''; render(); } }, '← Prev'),
          h('button', { class: 'btn btn-primary', onClick: function () { ui.speakIndex = (ui.speakIndex + 1) % phrases.length; ui.speakScore = null; ui.speakTranscript = ''; render(); } }, 'Next →')
        ])
      ])
    ]);
  }

  // --- Screen 6: Parroty Coach (Live Cloudflare Worker AI + Voice Conversation + Offline Mode) ---
  function renderCoach() {
    const lang = D.getLanguage(state.profile.supportLanguage);
    const topic = D.COACH_TOPICS.find(function (t) { return t.id === ui.coachTopicId; }) || D.COACH_TOPICS[0];
    const workerUrl = getActiveWorkerUrl();
    const googleCid = getGoogleClientId();
    const useLiveAi = Boolean(workerUrl) && navigator.onLine;
    const needsSignIn = useLiveAi && Boolean(googleCid) && !ui.googleIdToken;
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;

    function scrollCoachBottom() {
      setTimeout(function () {
        const box = document.querySelector('.chat-box');
        if (box) box.scrollTop = box.scrollHeight;
      }, 20);
    }

    function afterTutorReply(replyText, msgIdx, shouldSpeak) {
      if (shouldSpeak && ('speechSynthesis' in window)) {
        speakCoachReply(replyText, msgIdx, function () {
          if (ui.coachVoiceCall && ui.route === 'coach' && !ui.coachSending && !needsSignIn) {
            setTimeout(function () {
              if (ui.coachVoiceCall && ui.route === 'coach' && !ui.coachListening && !ui.coachSending && !ui.coachSpeaking) {
                startVoiceInput(true);
              }
            }, 350);
          }
        });
      }
    }

    function startVoiceInput(fromCallLoop) {
      if (!SpeechRec) {
        ui.coachVoiceError = 'Voice input needs Chrome or Edge on HTTPS.';
        ui.coachVoiceCall = false;
        render();
        return;
      }
      if (ui.coachSending) return;
      if (ui.coachListening && !fromCallLoop) {
        stopCoachVoice(ui.coachVoiceCall);
        render();
        return;
      }
      stopCoachVoice(true);
      ui.coachVoiceError = '';
      ui.coachInterim = '';
      let finalTranscript = '';

      try {
        const rec = new SpeechRec();
        coachRec = rec;
        rec.lang = 'en-US';
        rec.interimResults = true;
        rec.maxAlternatives = 1;
        rec.continuous = false;

        rec.onstart = function () {
          ui.coachListening = true;
          render();
        };

        rec.onresult = function (e) {
          let interim = '';
          for (let i = e.resultIndex; i < e.results.length; i += 1) {
            const res = e.results[i];
            if (!res || !res[0]) continue;
            if (res.isFinal) {
              finalTranscript += res[0].transcript + ' ';
            } else {
              interim += res[0].transcript;
            }
          }
          ui.coachInterim = (finalTranscript + interim).trim();
          const cap = document.getElementById('coach-voice-caption');
          if (cap) cap.textContent = ui.coachInterim || 'Listening... speak in English';
        };

        rec.onerror = function (e) {
          const err = e && e.error ? String(e.error) : '';
          coachRec = null;
          ui.coachListening = false;
          ui.coachInterim = '';
          if (err === 'not-allowed' || err === 'service-not-allowed') {
            ui.coachVoiceCall = false;
            ui.coachVoiceError = 'Mic permission blocked — allow microphone in Chrome site settings.';
          } else if (err === 'no-speech') {
            ui.coachVoiceError = ui.coachVoiceCall ? 'Did not hear you — tap Speak Again to continue.' : 'No speech detected. Tap mic and try again.';
            ui.coachVoiceCall = false;
          } else if (err !== 'aborted') {
            ui.coachVoiceError = 'Voice input stopped. Tap mic to try again.';
            ui.coachVoiceCall = false;
          }
          render();
        };

        rec.onend = function () {
          coachRec = null;
          ui.coachListening = false;
          const spoken = (finalTranscript || ui.coachInterim || '').trim();
          ui.coachInterim = '';
          if (spoken) {
            sendMsg(spoken, true);
          } else {
            render();
          }
        };

        rec.start();
      } catch (_) {
        coachRec = null;
        ui.coachListening = false;
        ui.coachVoiceCall = false;
        ui.coachVoiceError = 'Could not start microphone right now.';
        render();
      }
    }

    function toggleVoiceCall() {
      if (ui.coachVoiceCall) {
        stopCoachVoice(false);
        ui.coachVoiceError = '';
        render();
        return;
      }
      if (!SpeechRec) {
        ui.coachVoiceError = 'Voice Call needs Chrome or Edge on HTTPS. You can still tap 🔊 on replies.';
        render();
        return;
      }
      if (needsSignIn) {
        ui.coachVoiceError = 'Please sign in with Google first to start live voice call.';
        render();
        return;
      }
      ui.coachVoiceCall = true;
      ui.coachAutoSpeak = true;
      ui.coachVoiceError = '';
      startVoiceInput(true);
    }

    function buildCleanHistory() {
      const prior = ui.coachMessages
        .slice(0, -1)
        .filter(function (m) { return !m.isError; })
        .slice(-8)
        .map(function (m) { return { role: m.sender === 'user' ? 'user' : 'assistant', text: String(m.text).slice(0, 600) }; });
      while (prior.length > 0 && prior[0].role !== 'user') {
        prior.shift();
      }
      return prior;
    }

    function sendMsg(raw, fromVoice) {
      const text = String(raw || '').trim();
      if (!text || ui.coachSending) return;
      ui.coachVoiceError = '';
      const speakThisReply = Boolean(fromVoice || ui.coachAutoSpeak || ui.coachVoiceCall);
      ui.coachMessages.push({ sender: 'user', text: text });

      if (!useLiveAi) {
        const reply = D.analyzeCoachMessage(text, ui.coachTopicId, state.profile.supportLanguage);
        ui.coachMessages.push({ sender: 'tutor', text: reply });
        const idx = ui.coachMessages.length - 1;
        awardXp(fromVoice ? 8 : 5, fromVoice ? 'speaking' : 'writing', null);
        render();
        scrollCoachBottom();
        afterTutorReply(reply, idx, speakThisReply);
        return;
      }

      if (needsSignIn) {
        ui.coachMessages.push({ sender: 'tutor', text: 'Please sign in with Google below to unlock the live AI tutor, or turn off Worker URL in Settings for offline rule-based practice.', isError: true });
        render();
        scrollCoachBottom();
        return;
      }

      const history = buildCleanHistory();

      ui.coachSending = true;
      render();
      scrollCoachBottom();

      const headers = { 'Content-Type': 'application/json' };
      if (ui.googleIdToken) {
        headers['Authorization'] = 'Bearer ' + ui.googleIdToken;
      }

      fetch(workerUrl + '/api/chat', {
        method: 'POST',
        headers: headers,
        body: JSON.stringify({
          message: text.slice(0, 1000),
          topic: ui.coachTopicId,
          level: state.profile.level,
          supportLanguage: state.profile.supportLanguage,
          voiceMode: Boolean(ui.coachVoiceCall || fromVoice),
          history: history
        })
      }).then(function (resp) {
        return resp.json().catch(function () { return {}; }).then(function (data) {
          if (!resp.ok || !data.reply) {
            if (resp.status === 401) {
              ui.googleIdToken = '';
              ui.googleUser = null;
            }
            const errMsg = data && typeof data.error === 'string' ? data.error : 'AI tutor is unreachable right now.';
            const fallback = D.analyzeCoachMessage(text, ui.coachTopicId, state.profile.supportLanguage);
            ui.coachMessages.push({ sender: 'tutor', text: '⚠️ ' + errMsg + '\n\n(Offline Coach Tip)\n' + fallback, isError: true });
            return { reply: fallback, idx: ui.coachMessages.length - 1, isError: true };
          } else {
            ui.coachMessages.push({ sender: 'tutor', text: data.reply });
            awardXp(fromVoice ? 10 : 8, fromVoice ? 'speaking' : 'writing', null);
            return { reply: data.reply, idx: ui.coachMessages.length - 1, isError: false };
          }
        });
      }).catch(function () {
        const fallback = D.analyzeCoachMessage(text, ui.coachTopicId, state.profile.supportLanguage);
        ui.coachMessages.push({ sender: 'tutor', text: '⚠️ Could not reach your Cloudflare Worker.\n\n(Offline Coach Tip)\n' + fallback, isError: true });
        return { reply: fallback, idx: ui.coachMessages.length - 1, isError: true };
      }).then(function (outcome) {
        ui.coachSending = false;
        render();
        scrollCoachBottom();
        if (outcome && !outcome.isError) {
          afterTutorReply(outcome.reply, outcome.idx, speakThisReply);
        } else if (outcome && outcome.isError && ui.coachVoiceCall) {
          ui.coachVoiceCall = false;
          render();
        }
      });
    }

    const voiceStatusLabel = ui.coachListening
      ? '🎙 Listening... speak in English'
      : ui.coachSending
      ? '🧠 Parroty is thinking...'
      : ui.coachSpeaking
      ? '🔊 Parroty is speaking...'
      : '📞 Voice Call active';

    return h('div', { class: 'card-stack' }, [
      h('header', { class: 'page-header' }, [
        h('div', { class: 'page-header-top' }, [
          h('div', null, [
            h('h1', null, '💬 Parroty Coach'),
            h('p', null, useLiveAi ? 'Live AI Tutor · Connected via Cloudflare Worker' : 'Prepared Offline Mode · Rule-based tips (configure Worker in Settings for live AI)')
          ]),
          h('button', { class: 'lang-pill-btn', onClick: openLanguagePicker }, '🌐 ' + lang.code)
        ])
      ]),
      needsSignIn ? h('div', { class: 'card text-center' }, [
        h('div', { class: 'text-sm fw-900 mb-8' }, 'Sign in with Google to chat with the Live AI Tutor'),
        renderGoogleButtonSlot('gsi-coach-btn')
      ]) : null,
      h('div', { class: 'chip-row' }, D.COACH_TOPICS.map(function (t) {
        return h('button', {
          class: 'filter-chip' + (t.id === ui.coachTopicId ? ' active' : ''),
          onClick: function () { resetCoachTopic(t.id); render(); }
        }, t.title);
      })),
      h('section', { class: 'card' }, [
        h('div', { class: 'coach-voice-toolbar' }, [
          h('button', {
            class: 'btn ' + (ui.coachVoiceCall ? 'btn-danger' : 'btn-primary') + ' coach-call-btn',
            type: 'button',
            onClick: toggleVoiceCall
          }, ui.coachVoiceCall ? '⏹ End Voice Call' : '📞 Voice Call'),
          h('button', {
            class: 'filter-chip' + (ui.coachAutoSpeak ? ' active' : ''),
            type: 'button',
            onClick: function () {
              ui.coachAutoSpeak = !ui.coachAutoSpeak;
              if (!ui.coachAutoSpeak && ui.coachSpeaking) stopCoachVoice(ui.coachVoiceCall);
              render();
            },
            'aria-pressed': String(ui.coachAutoSpeak)
          }, ui.coachAutoSpeak ? '🔊 Auto-Speak ON' : '🔇 Auto-Speak OFF')
        ]),
        (ui.coachVoiceCall || ui.coachListening || ui.coachSpeaking) ? h('div', { class: 'coach-voice-banner' + (ui.coachListening ? ' listening' : ui.coachSpeaking ? ' speaking' : '') }, [
          h('div', { class: 'coach-voice-dot' }),
          h('div', { class: 'coach-voice-info' }, [
            h('div', { class: 'text-xs fw-900' }, voiceStatusLabel),
            h('div', { class: 'text-xs text-muted', id: 'coach-voice-caption' }, ui.coachInterim || (ui.coachListening ? 'Speak naturally — sends automatically when you pause.' : ui.coachSpeaking ? 'Tap Stop to interrupt.' : 'Preparing microphone...'))
          ]),
          h('button', {
            class: 'btn btn-soft coach-stop-btn',
            type: 'button',
            onClick: function () { stopCoachVoice(false); render(); }
          }, 'Stop')
        ]) : null,
        ui.coachVoiceError ? h('div', { class: 'coach-voice-error text-xs' }, ui.coachVoiceError) : null,
        h('div', { class: 'chat-box' }, ui.coachMessages.map(function (m, idx) {
          if (m.sender === 'tutor') {
            const isThisSpeaking = ui.coachSpeaking && ui.coachSpeakingMsgIdx === idx;
            return h('div', { class: 'chat-msg tutor' }, [
              h('div', { class: 'chat-msg-text' }, m.text),
              h('div', { class: 'chat-msg-actions' }, [
                h('button', {
                  class: 'chat-speak-btn' + (isThisSpeaking ? ' active' : ''),
                  type: 'button',
                  'aria-label': isThisSpeaking ? 'Stop speaking' : 'Listen to reply',
                  onClick: function () {
                    if (isThisSpeaking) {
                      stopCoachVoice(ui.coachVoiceCall);
                      render();
                    } else {
                      speakCoachReply(m.text, idx);
                    }
                  }
                }, isThisSpeaking ? '⏹ Stop' : '🔊 Listen')
              ])
            ]);
          }
          return h('div', { class: 'chat-msg user' }, m.text);
        }).concat(ui.coachSending ? [h('div', { class: 'chat-msg tutor', style: { opacity: '0.75' } }, 'Thinking...')] : [])),
        h('div', { class: 'chip-row mt-12' }, topic.replies.map(function (qr) {
          return h('button', { class: 'filter-chip', disabled: ui.coachSending, onClick: function () { sendMsg(qr, false); } }, qr);
        })),
        h('form', {
          class: 'chat-composer',
          onSubmit: function (e) {
            e.preventDefault();
            const inp = e.target.querySelector('input');
            if (inp) { sendMsg(inp.value, false); inp.value = ''; }
          }
        }, [
          h('input', { class: 'input', type: 'text', placeholder: ui.coachListening ? 'Listening...' : lang.input, disabled: ui.coachSending, 'aria-label': 'Practice message' }),
          h('button', {
            class: 'chat-mic-btn' + (ui.coachListening ? ' recording' : ''),
            type: 'button',
            disabled: ui.coachSending,
            'aria-label': ui.coachListening ? 'Stop listening' : 'Speak your message',
            title: SpeechRec ? 'Speak in English' : 'Voice input unavailable in this browser',
            onClick: function () { startVoiceInput(false); }
          }, ui.coachListening ? '⏹' : '🎤'),
          h('button', { class: 'btn btn-primary', type: 'submit', disabled: ui.coachSending }, ui.coachSending ? '...' : 'Send')
        ])
      ])
    ]);
  }

  // --- Screen 7: Word Memory Garden ---
  function renderGarden() {
    const due = dueGardenWords();
    const list = ui.gardenTab === 'due' ? due : state.garden;
    const stageEmoji = function (s) { return s >= 4 ? '🌸' : s === 3 ? '🌷' : s === 2 ? '🌿' : '🌱'; };

    function reviewWord(wordObj, quality) {
      if (quality === 'hard') {
        wordObj.intervalDays = 1;
        wordObj.stage = Math.max(1, wordObj.stage);
      } else if (quality === 'good') {
        wordObj.intervalDays = Math.min(30, wordObj.intervalDays * 2);
        wordObj.stage = Math.min(4, wordObj.stage + 1);
      } else {
        wordObj.intervalDays = Math.min(60, wordObj.intervalDays * 3);
        wordObj.stage = Math.min(4, wordObj.stage + 1);
      }
      wordObj.reviews = (wordObj.reviews || 0) + 1;
      wordObj.nextReviewAt = Date.now() + wordObj.intervalDays * 86400000;
      ui.gardenReveal = false;
      awardXp(10, 'vocab', 'garden');
      playTone('ok');
      toast('Next review for "' + wordObj.word + '" in ' + wordObj.intervalDays + 'd!');
      render();
    }

    function openAddWordModal() {
      let w = '', m = '', ex = '';
      openModal(h('div', { class: 'card-stack' }, [
        h('div', { class: 'row-between' }, [
          h('h2', { style: { margin: 0, fontWeight: 900 } }, '🌱 Plant a New Word'),
          h('button', { class: 'btn btn-ghost', onClick: closeModal }, 'Close')
        ]),
        h('input', { class: 'input', placeholder: 'English word (e.g. Resilient)', onInput: function (e) { w = e.target.value; } }),
        h('input', { class: 'input', placeholder: 'Meaning in your own words', onInput: function (e) { m = e.target.value; } }),
        h('input', { class: 'input', placeholder: 'Example sentence (optional)', onInput: function (e) { ex = e.target.value; } }),
        h('button', {
          class: 'btn btn-green btn-block',
          onClick: function () {
            if (!w.trim() || !m.trim()) { toast('Enter both a word and its meaning!'); return; }
            state.garden.push({ word: w.trim(), phonetic: '', meaning: m.trim(), example: ex.trim() || ('I practiced "' + w.trim() + '" today.'), tag: 'Custom', level: state.profile.level, stage: 1, intervalDays: 1, nextReviewAt: Date.now() - 1000, reviews: 0 });
            checkBadges();
            saveState();
            closeModal();
            toast('Planted "' + w.trim() + '"! 🌱');
            render();
          }
        }, 'Plant Seed')
      ]));
    }

    return h('div', { class: 'card-stack' }, [
      h('section', { class: 'garden-hero' }, [
        h('div', { class: 'row-between' }, [
          h('div', null, [
            h('h1', { style: { margin: 0, fontSize: '1.45rem', fontWeight: 900 } }, '🌿 Word Memory Garden'),
            h('p', { style: { margin: '4px 0 0', fontSize: '0.84rem', opacity: 0.94 } }, state.garden.length + ' words planted · ' + due.length + ' due for spaced revision')
          ]),
          h('button', { class: 'btn btn-gold', onClick: openAddWordModal }, '+ Add')
        ])
      ]),
      h('div', { class: 'segmented on-light' }, [
        h('button', { class: 'seg-btn' + (ui.gardenTab === 'due' ? ' active' : ''), onClick: function () { ui.gardenTab = 'due'; ui.gardenReveal = false; render(); } }, 'Due (' + due.length + ')'),
        h('button', { class: 'seg-btn' + (ui.gardenTab === 'all' ? ' active' : ''), onClick: function () { ui.gardenTab = 'all'; render(); } }, 'All (' + state.garden.length + ')'),
        h('button', { class: 'seg-btn' + (ui.gardenTab === 'bank' ? ' active' : ''), onClick: function () { ui.gardenTab = 'bank'; render(); } }, 'Word Bank')
      ]),

      ui.gardenTab === 'due'
        ? (due.length === 0
            ? h('div', { class: 'card text-center' }, [
                h('div', { style: { fontSize: '2.8rem' } }, '🌸'),
                h('h3', { style: { margin: '8px 0 4px', fontWeight: 900 } }, 'All caught up!'),
                h('p', { class: 'text-muted text-sm' }, 'Your garden is watered. Plant more words from the Word Bank!')
              ])
            : (function () {
                const cur = due[0];
                const hint = D.getHint(cur.word, state.profile.supportLanguage);
                return h('div', { class: 'card text-center' }, [
                  h('div', { style: { fontSize: '2.5rem' } }, stageEmoji(cur.stage)),
                  h('h2', { style: { fontSize: '1.8rem', fontWeight: 900, margin: '6px 0' } }, cur.word),
                  cur.phonetic ? h('button', { class: 'phonetic-btn', onClick: function () { speakText(cur.word); } }, '🔊 ' + cur.phonetic) : h('button', { class: 'btn btn-soft', onClick: function () { speakText(cur.word); } }, '🔊 Hear'),
                  !ui.gardenReveal
                    ? h('div', { class: 'mt-16' }, [h('button', { class: 'btn btn-primary btn-block', onClick: function () { ui.gardenReveal = true; render(); } }, 'Tap to Reveal Meaning')])
                    : h('div', { class: 'mt-12' }, [
                        h('p', { style: { fontWeight: 800, fontSize: '1rem' } }, cur.meaning),
                        h('p', { class: 'text-muted text-sm', style: { fontStyle: 'italic' } }, '"' + cur.example + '"'),
                        hint ? h('div', { class: 'hint-box' }, '🌐 ' + hint) : null,
                        h('div', { class: 'row mt-16', style: { justifyContent: 'center' } }, [
                          h('button', { class: 'btn btn-danger', style: { flex: 1 }, onClick: function () { reviewWord(cur, 'hard'); } }, 'Hard · 1d'),
                          h('button', { class: 'btn btn-primary', style: { flex: 1 }, onClick: function () { reviewWord(cur, 'good'); } }, 'Good'),
                          h('button', { class: 'btn btn-green', style: { flex: 1 }, onClick: function () { reviewWord(cur, 'easy'); } }, 'Easy')
                        ])
                      ])
                ]);
              })())
        : ui.gardenTab === 'all'
          ? h('div', { class: 'garden-grid' }, list.map(function (w) {
              const isDue = (w.nextReviewAt || 0) <= Date.now();
              return h('div', { class: 'plant-card' + (isDue ? ' due' : '') }, [
                h('div', { class: 'plant-emoji' }, stageEmoji(w.stage)),
                h('strong', { style: { display: 'block', marginTop: '4px' } }, w.word),
                h('div', { class: 'text-xs text-muted' }, w.meaning),
                h('div', { class: 'mt-8' }, [h('span', { class: 'pill ' + (isDue ? 'pill-amber' : 'pill-emerald'), style: { fontSize: '0.68rem' } }, isDue ? 'Due now' : 'Stage ' + w.stage)])
              ]);
            }))
          : h('div', { class: 'card-stack' }, D.DICTIONARY_WORDS.map(function (dw) {
              const planted = state.garden.some(function (g) { return g.word.toLowerCase() === dw.word.toLowerCase(); });
              const hint = D.getHint(dw.word, state.profile.supportLanguage);
              return h('div', { class: 'card row-between' }, [
                h('div', { style: { flex: 1 } }, [
                  h('div', { class: 'row', style: { gap: '6px' } }, [
                    h('strong', null, dw.word),
                    h('span', { class: 'text-xs text-muted' }, dw.phonetic),
                    h('span', { class: 'pill pill-violet', style: { fontSize: '0.65rem', padding: '2px 7px' } }, dw.tag)
                  ]),
                  h('div', { class: 'text-sm text-muted mt-8' }, dw.meaning),
                  hint ? h('div', { class: 'text-xs', style: { color: 'var(--teal-dark)', fontWeight: 700, marginTop: '3px' } }, '🌐 ' + hint) : null
                ]),
                h('button', {
                  class: 'btn ' + (planted ? 'btn-soft' : 'btn-green'),
                  disabled: planted,
                  onClick: function () {
                    state.garden.push({ word: dw.word, phonetic: dw.phonetic, meaning: dw.meaning, example: dw.example, tag: dw.tag, level: dw.level, stage: 1, intervalDays: 1, nextReviewAt: Date.now() - 1000, reviews: 0 });
                    checkBadges();
                    saveState();
                    toast('Planted "' + dw.word + '"! 🌱');
                    render();
                  }
                }, planted ? '✓' : 'Plant')
              ]);
            }))
    ]);
  }

  // --- Screen 8: Story Adventures ---
  function renderStories() {
    if (ui.activeStory) {
      const st = ui.activeStory;
      const ch = st.chapters.find(function (c) { return c.id === ui.storyChapterId; }) || st.chapters[0];
      const hint = D.getHint(ch.keyWord, state.profile.supportLanguage);
      return h('div', { class: 'card-stack' }, [
        h('div', { class: 'row-between' }, [
          h('button', { class: 'btn btn-soft', onClick: function () { ui.activeStory = null; ui.storyFeedback = null; render(); } }, '← Stories'),
          h('span', { class: 'pill pill-emerald' }, st.tag + ' · +' + st.xp + ' XP')
        ]),
        h('article', { class: 'card' }, [
          h('h2', { style: { margin: '0 0 8px', fontWeight: 900 } }, ch.title),
          h('p', { style: { fontSize: '1rem', lineHeight: 1.6 } }, ch.text),
          h('button', { class: 'btn btn-soft mt-8', onClick: function () { speakText(ch.text); } }, '🔊 Read Aloud'),
          h('div', { class: 'hint-box mt-12' }, '🔑 Key word: ' + ch.keyWord + ' — ' + ch.keyMeaning + (hint ? ' (' + hint + ')' : '')),
          h('div', { class: 'question-title mt-16' }, ch.question),
          h('div', { class: 'option-list' }, ch.choices.map(function (c) {
            return h('button', {
              class: 'option-btn',
              onClick: function () {
                toast(c.feedback);
                if (c.next) {
                  ui.storyChapterId = c.next;
                  playTone('ok');
                } else {
                  if (state.profile.completedStoryIds.indexOf(st.id) < 0) state.profile.completedStoryIds.push(st.id);
                  awardXp(st.xp, 'reading', null);
                  playTone('win');
                  ui.activeStory = null;
                  toast('Story complete! +' + st.xp + ' XP 🎉');
                }
                render();
              }
            }, c.label);
          }))
        ])
      ]);
    }

    return h('div', { class: 'card-stack' }, [
      h('header', { class: 'page-header' }, [
        h('div', { class: 'page-header-top' }, [
          h('div', null, [
            h('h1', null, '📖 Story Adventures'),
            h('p', null, 'Interactive branching stories with key words & audio')
          ]),
          h('button', { class: 'icon-btn', onClick: function () { navigate('home'); } }, '✕')
        ])
      ]),
      D.STORIES.map(function (st) {
        const done = state.profile.completedStoryIds.indexOf(st.id) >= 0;
        return h('div', { class: 'card', style: { borderColor: done ? 'var(--emerald)' : 'var(--outline)' } }, [
          h('div', { class: 'row-between' }, [
            h('span', { class: 'pill pill-violet' }, D.LEVELS[st.level].label + ' · ' + st.tag),
            done ? h('span', { class: 'pill pill-emerald' }, '✓ Read') : h('span', { class: 'pill pill-amber' }, '+' + st.xp + ' XP')
          ]),
          h('h3', { style: { margin: '10px 0 4px', fontWeight: 900 } }, st.title),
          h('p', { class: 'text-sm text-muted', style: { margin: '0 0 12px' } }, st.subtitle),
          h('button', {
            class: 'btn btn-green btn-block',
            onClick: function () { ui.activeStory = st; ui.storyChapterId = st.chapters[0].id; render(); }
          }, done ? 'Read Again' : 'Start Story →')
        ]);
      })
    ]);
  }

  // --- Screen 9: Progress Dashboard ---
  function renderProgress() {
    const p = state.profile;
    const conf = confidenceScore();
    const skills = [
      { label: 'Vocabulary', val: p.vocabScore, color: '#176ee6' },
      { label: 'Grammar', val: p.grammarScore, color: '#7738ea' },
      { label: 'Listening', val: p.listeningScore, color: '#f37216' },
      { label: 'Speaking', val: p.speakingScore, color: '#e22d7b' },
      { label: 'Reading', val: p.readingScore, color: '#1ca532' },
      { label: 'Writing', val: p.writingScore, color: '#0d8ec7' }
    ];

    const days = [];
    let maxXp = 50;
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      const val = (p.dailyXpHistory && p.dailyXpHistory[iso]) || 0;
      if (val > maxXp) maxXp = val;
      days.push({ label: d.toLocaleDateString(undefined, { weekday: 'narrow' }), val: val });
    }

    const tier = getRankTier(p.xp);
    const tierSpan = Math.max(1, tier.nextXp - tier.minXp);
    const tierPct = tier.id === 'legend' ? 100 : Math.min(100, Math.round(((p.xp - tier.minXp) / tierSpan) * 100));
    const myRankNum = ui.leaderboardMyRank ? ui.leaderboardMyRank.rank : (ui.cloudRank ? ui.cloudRank.rank : null);
    const myPubId = ui.leaderboardMyRank ? ui.leaderboardMyRank.id : (ui.cloudRank ? ui.cloudRank.id : '');
    const workerUrl = getActiveWorkerUrl();
    const googleCid = getGoogleClientId();

    return h('div', { class: 'card-stack' }, [
      h('header', { class: 'page-header' }, [
        h('div', { class: 'page-header-top' }, [
          h('div', null, [
            h('h1', null, '📊 Your Progress'),
            h('p', null, p.lessonsCompletedCount + ' sessions · Level ' + numericLevel() + ' · ' + p.xp + ' total XP')
          ]),
          h('button', { class: 'icon-btn', onClick: function () { navigate('profile'); }, 'aria-label': 'Settings' }, '⚙️')
        ])
      ]),
      h('section', { class: 'card row', style: { gap: '18px' } }, [
        confidenceRing(conf, true),
        h('div', null, [
          h('h2', { style: { margin: 0, fontWeight: 900 } }, 'Confidence Score'),
          h('p', { class: 'text-sm text-muted mt-8', style: { marginBottom: 0 } }, conf >= 60 ? 'Your English foundation is shining!' : 'Complete lessons, speaking checks & stories to lift all 6 skills.')
        ])
      ]),
      h('section', { class: 'card rank-hero-card' }, [
        h('div', { class: 'row-between' }, [
          h('div', { class: 'row', style: { gap: '12px' } }, [
            h('div', { class: 'rank-tier-icon' }, tier.icon),
            h('div', null, [
              h('div', { class: 'text-xs text-muted fw-900' }, 'CURRENT RANK TIER'),
              h('h2', { style: { margin: 0, fontWeight: 900, fontSize: '1.15rem' } }, tier.label + ' League'),
              h('div', { class: 'text-xs text-muted' }, myRankNum ? 'Global Rank #' + myRankNum + ' of ' + (ui.leaderboardTotal || 1) : (tier.id === 'legend' ? 'Top tier unlocked!' : (tier.nextXp - p.xp) + ' XP to next tier'))
            ])
          ]),
          ui.googleUser
            ? h('button', { class: 'btn btn-soft', onClick: function () { pushCloudProgress(true); }, disabled: ui.cloudSyncStatus === 'syncing' }, ui.cloudSyncStatus === 'syncing' ? '...' : '☁️ Sync')
            : h('button', { class: 'btn btn-primary', onClick: function () { navigate('profile'); } }, 'Sign In')
        ]),
        h('div', { class: 'bar-track mt-12' }, [
          h('div', { class: 'bar-fill', style: { width: tierPct + '%', background: 'linear-gradient(90deg, var(--violet), var(--emerald))' } })
        ]),
        ui.cloudSyncMessage ? h('div', { class: 'text-xs text-muted mt-8 fw-900' }, ui.cloudSyncMessage) : null
      ]),
      h('section', { class: 'card card-stack' }, [
        h('div', { class: 'row-between' }, [
          h('h2', { style: { margin: 0, fontSize: '1.05rem', fontWeight: 900 } }, '🏆 Global Rank Board'),
          workerUrl ? h('button', { class: 'btn btn-soft', style: { padding: '6px 12px', fontSize: '0.78rem' }, onClick: fetchLeaderboard }, ui.leaderboardLoading ? '...' : '↻ Refresh') : null
        ]),
        !workerUrl
          ? h('p', { class: 'text-xs text-muted', style: { margin: 0 } }, 'Connect your Cloudflare Worker URL in Settings to see live global learner rankings.')
          : !ui.leaderboardReady
          ? h('p', { class: 'text-xs text-muted', style: { margin: 0 } }, 'Cloud rankings need a free Cloudflare KV binding named PARROTY_KV on your Worker.')
          : ui.leaderboardError
          ? h('p', { class: 'text-xs text-muted', style: { margin: 0 } }, ui.leaderboardError)
          : ui.leaderboardLoading && ui.leaderboardEntries.length === 0
          ? h('p', { class: 'text-xs text-muted', style: { margin: 0 } }, 'Loading rankings...')
          : ui.leaderboardEntries.length === 0
          ? h('div', { class: 'text-center' }, [
              h('p', { class: 'text-xs text-muted' }, 'No ranked learners yet — sign in with Google and sync to take #1!'),
              (!ui.googleUser && googleCid) ? renderGoogleButtonSlot('gsi-lb-btn') : null
            ])
          : h('div', { class: 'leaderboard-list' }, ui.leaderboardEntries.map(function (entry) {
              const medal = entry.rank === 1 ? '🥇' : entry.rank === 2 ? '🥈' : entry.rank === 3 ? '🥉' : '#' + entry.rank;
              const isMe = myPubId && entry.id === myPubId;
              const initial = (entry.name || 'L').charAt(0).toUpperCase();
              return h('div', { class: 'lb-row' + (isMe ? ' is-me' : '') + (entry.rank <= 3 ? ' top-three' : '') }, [
                h('div', { class: 'lb-rank' }, medal),
                entry.picture
                  ? h('img', { class: 'lb-avatar', src: safeHttpsUrl(entry.picture), alt: entry.name })
                  : h('div', { class: 'lb-avatar lb-avatar-fallback' }, initial),
                h('div', { class: 'lb-info' }, [
                  h('div', { class: 'lb-name' }, entry.name + (isMe ? ' (YOU)' : '')),
                  h('div', { class: 'lb-meta' }, (entry.tier ? entry.tier.icon + ' ' + entry.tier.label : '') + ' · Lvl ' + (entry.level || 1) + ' · 🔥 ' + (entry.streakDays || 0))
                ]),
                h('div', { class: 'lb-xp' }, (entry.xp || 0) + ' XP')
              ]);
            })),
        (!ui.googleUser && googleCid && workerUrl && ui.leaderboardEntries.length > 0) ? h('div', { class: 'text-center mt-8' }, [
          h('div', { class: 'text-xs text-muted mb-8' }, 'Sign in with Google to save your XP to the cloud & appear on this board'),
          renderGoogleButtonSlot('gsi-lb-footer-btn')
        ]) : null
      ]),
      h('section', { class: 'card card-stack' }, [
        h('h2', { style: { margin: 0, fontSize: '1.05rem', fontWeight: 900 } }, 'Skill Breakdown')
      ].concat(skills.map(function (s) {
        return h('div', { class: 'skill-row' }, [
          h('div', { class: 'skill-row-head' }, [h('span', null, s.label), h('span', null, s.val + '%')]),
          h('div', { class: 'bar-track' }, [h('div', { class: 'bar-fill', style: { width: s.val + '%', background: s.color } })])
        ]);
      }))),
      h('section', { class: 'card' }, [
        h('h2', { style: { margin: 0, fontSize: '1.05rem', fontWeight: 900 } }, 'Last 7 Days XP'),
        h('div', { class: 'week-chart' }, days.map(function (d) {
          const pct = Math.max(6, Math.round((d.val / maxXp) * 100));
          return h('div', { class: 'week-col' }, [
            h('div', { class: 'week-bar' + (d.val > 0 ? ' active' : ''), style: { height: pct + '%' }, title: d.val + ' XP' }),
            h('span', null, d.label)
          ]);
        }))
      ]),
      h('section', null, [
        h('div', { class: 'section-head' }, [
          h('h2', null, '🏅 Achievements (' + p.unlockedBadgeIds.length + '/' + D.BADGES.length + ')')
        ]),
        h('div', { class: 'badge-grid' }, D.BADGES.map(function (b) {
          const un = p.unlockedBadgeIds.indexOf(b.id) >= 0;
          return h('div', { class: 'badge-tile' + (un ? ' unlocked' : '') }, [
            h('div', { class: 'b-icon' }, b.icon),
            h('strong', null, b.title),
            h('small', null, un ? b.desc : b.req)
          ]);
        }))
      ])
    ]);
  }

  // --- Screen 10: Profile & Settings (Backup/Restore, Install PWA, Language, Theme) ---
  function renderProfile() {
    const p = state.profile;
    const lang = D.getLanguage(p.supportLanguage);

    function exportBackup() {
      const payload = {
        app: 'Parroty',
        version: 1,
        exportedAt: new Date().toISOString(),
        state: state
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'parroty-backup-' + todayIso() + '.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast('Backup downloaded!');
    }

    function importBackup(file) {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function () {
        try {
          const data = JSON.parse(String(reader.result));
          if (!data || (data.app !== 'Parroty' && data.app !== 'Parrot English') || !data.state || !data.state.profile) {
            toast('Invalid Parroty backup file.');
            return;
          }
          const base = defaultState();
          state = {
            profile: Object.assign({}, base.profile, data.state.profile),
            lessonProgress: data.state.lessonProgress || {},
            garden: Array.isArray(data.state.garden) ? data.state.garden : base.garden,
            mistakes: Array.isArray(data.state.mistakes) ? data.state.mistakes : [],
            endlessSessionCount: typeof data.state.endlessSessionCount === 'number' ? data.state.endlessSessionCount : 1,
            endlessUnitCount: typeof data.state.endlessUnitCount === 'number' ? data.state.endlessUnitCount : 1
          };
          saveState();
          applyTheme();
          toast('Progress restored successfully!');
          render();
        } catch (_) {
          toast('Could not read backup JSON.');
        }
      };
      reader.readAsText(file);
    }

    return h('div', { class: 'card-stack' }, [
      h('header', { class: 'page-header' }, [
        h('div', { class: 'page-header-top' }, [
          h('div', null, [
            h('h1', null, '⚙️ Profile & Settings'),
            h('p', null, 'Parroty PWA · Local offline storage · Zero API keys')
          ]),
          h('button', { class: 'icon-btn', onClick: function () { navigate('home'); } }, '✕')
        ])
      ]),
      ui.installPrompt ? h('section', { class: 'spotlight-banner' }, [
        h('div', null, [
          h('h3', null, 'Install Parroty App'),
          h('p', null, 'Add Parroty to your home screen for quick offline access.')
        ]),
        h('button', {
          class: 'btn btn-gold',
          onClick: function () {
            ui.installPrompt.prompt();
            ui.installPrompt.userChoice.finally(function () { ui.installPrompt = null; render(); });
          }
        }, 'Install')
      ]) : null,
      h('section', { class: 'card card-stack' }, [
        h('div', null, [
          h('label', { class: 'text-sm fw-900', for: 'pf-name' }, 'Display Name'),
          h('input', {
            id: 'pf-name', class: 'input mt-8', value: p.displayName,
            onChange: function (e) { p.displayName = e.target.value.trim() || 'Learner'; saveState(); toast('Name updated!'); }
          })
        ]),
        h('div', null, [
          h('div', { class: 'text-sm fw-900 mb-8' }, 'Active English Level'),
          h('div', { class: 'segmented on-light' }, ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'].map(function (lvl) {
            return h('button', {
              class: 'seg-btn' + (p.level === lvl ? ' active' : ''),
              onClick: function () { p.level = lvl; ui.pathLevel = lvl; ui.speakLevel = lvl; saveState(); render(); }
            }, D.LEVELS[lvl].label);
          }))
        ]),
        h('div', { class: 'toggle-row' }, [
          h('div', null, [h('strong', null, 'Support Language'), h('div', { class: 'text-xs text-muted' }, lang.name + ' (' + lang.native + ')')]),
          h('button', { class: 'btn btn-soft', onClick: openLanguagePicker }, 'Change')
        ]),
        h('div', { class: 'toggle-row' }, [
          h('div', null, [h('strong', null, '∞ Unlimited Hearts'), h('div', { class: 'text-xs text-muted' }, 'Practice endlessly without heart pauses')]),
          h('button', { class: 'switch' + (p.unlimitedHearts ? ' on' : ''), 'aria-label': 'Toggle unlimited hearts', onClick: function () { p.unlimitedHearts = !p.unlimitedHearts; saveState(); render(); } })
        ]),
        h('div', { class: 'toggle-row' }, [
          h('div', null, [h('strong', null, 'Sound Effects'), h('div', { class: 'text-xs text-muted' }, 'Play cheerful feedback chimes')]),
          h('button', { class: 'switch' + (p.soundEffectsEnabled ? ' on' : ''), 'aria-label': 'Toggle sound effects', onClick: function () { p.soundEffectsEnabled = !p.soundEffectsEnabled; saveState(); render(); } })
        ]),
        h('div', { class: 'toggle-row' }, [
          h('div', null, [h('strong', null, 'Dark Mode'), h('div', { class: 'text-xs text-muted' }, 'Comfortable night reading theme')]),
          h('button', { class: 'switch' + (p.theme === 'dark' ? ' on' : ''), 'aria-label': 'Toggle dark mode', onClick: function () { p.theme = p.theme === 'dark' ? 'light' : 'dark'; applyTheme(); saveState(); render(); } })
        ]),
        h('div', null, [
          h('div', { class: 'row-between text-sm fw-900' }, [
            h('span', null, 'Speech Rate'),
            h('span', null, Number(p.speechRate).toFixed(2) + 'x')
          ]),
          h('input', {
            type: 'range', min: '0.6', max: '1.2', step: '0.05', value: String(p.speechRate),
            style: { width: '100%', marginTop: '6px' },
            onInput: function (e) { p.speechRate = parseFloat(e.target.value); saveState(); render(); }
          })
        ])
      ]),
      h('section', { class: 'card card-stack' }, [
        h('h2', { style: { margin: 0, fontSize: '1.05rem', fontWeight: 900 } }, '☁️ Live AI Tutor, Cloud Sync & Google Sign-In'),
        h('p', { class: 'text-xs text-muted', style: { margin: 0 } }, 'Connect your Cloudflare Worker URL for free-tier AI chat, plus a public Google OAuth Web Client ID for Google Sign-In, Cloud Progress Sync & Global Rank Board.'),
        h('div', null, [
          h('label', { class: 'text-sm fw-900', for: 'pf-worker' }, 'Cloudflare Worker URL'),
          h('input', {
            id: 'pf-worker',
            class: 'input mt-8',
            type: 'url',
            placeholder: 'https://parroty-ai-worker.yourname.workers.dev',
            value: p.workerUrl || (window.PARROTY_CONFIG && window.PARROTY_CONFIG.workerUrl) || ''
          })
        ]),
        h('div', null, [
          h('label', { class: 'text-sm fw-900', for: 'pf-google-cid' }, 'Google OAuth Web Client ID (public)'),
          h('input', {
            id: 'pf-google-cid',
            class: 'input mt-8',
            type: 'text',
            placeholder: '123456789-abc.apps.googleusercontent.com',
            value: p.googleClientId || (window.PARROTY_CONFIG && window.PARROTY_CONFIG.googleClientId) || ''
          })
        ]),
        h('div', { class: 'row' }, [
          h('button', {
            class: 'btn btn-primary',
            style: { flex: 1 },
            onClick: function () {
              const inp = document.getElementById('pf-worker');
              const gidInp = document.getElementById('pf-google-cid');
              const raw = inp ? inp.value.trim() : '';
              const gid = gidInp ? gidInp.value.trim() : '';
              p.googleClientId = gid;
              if (!raw) {
                p.workerUrl = '';
                ui.workerTestStatus = 'Saved — Coach is using Offline Mode.';
                saveState(true);
                render();
                return;
              }
              const clean = sanitizeWorkerUrl(raw);
              if (!clean) {
                toast('Please enter a valid https:// Worker URL.');
                return;
              }
              p.workerUrl = clean;
              ui.workerTestStatus = 'Saved! Tap Test Connection to verify.';
              ui.gsiReady = false;
              saveState(true);
              render();
            }
          }, 'Save Settings'),
          h('button', {
            class: 'btn btn-soft',
            style: { flex: 1 },
            onClick: function () {
              const target = getActiveWorkerUrl();
              if (!target) {
                toast('Enter and save a Worker URL first.');
                return;
              }
              ui.workerTestStatus = 'Testing...';
              render();
              fetch(target + '/api/health')
                .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
                .then(function (res) {
                  if (res.ok && res.d && res.d.ok) {
                    ui.leaderboardReady = Boolean(res.d.cloudSyncEnabled);
                    ui.workerTestStatus = 'Connected! AI key: ' + (res.d.configured ? 'Yes' : 'No') + ' · Google login: ' + (res.d.authRequired ? 'Required' : 'Optional') + ' · Cloud Sync (KV): ' + (res.d.cloudSyncEnabled ? 'Ready' : 'Not bound');
                  } else {
                    ui.workerTestStatus = 'Worker responded with an error.';
                  }
                  render();
                })
                .catch(function () {
                  ui.workerTestStatus = 'Could not reach Worker — check URL and ALLOWED_ORIGINS.';
                  render();
                });
            }
          }, 'Test Connection')
        ]),
        ui.workerTestStatus ? h('div', { class: 'text-xs', style: { color: 'var(--teal-dark)', fontWeight: 700 } }, ui.workerTestStatus) : null,
        getGoogleClientId()
          ? (ui.googleUser
              ? h('div', { class: 'card-stack', style: { borderTop: '1px solid var(--outline)', paddingTop: '12px' } }, [
                  h('div', { class: 'toggle-row', style: { border: 'none', padding: 0 } }, [
                    h('div', { class: 'row', style: { gap: '10px' } }, [
                      ui.googleUser.picture ? h('img', { src: ui.googleUser.picture, alt: ui.googleUser.name, width: 38, height: 38, style: { borderRadius: '50%' } }) : null,
                      h('div', null, [
                        h('strong', null, ui.googleUser.name),
                        h('div', { class: 'text-xs text-muted' }, ui.googleUser.email)
                      ])
                    ]),
                    h('button', { class: 'btn btn-soft', onClick: signOutGoogle }, 'Sign Out')
                  ]),
                  h('div', { class: 'row-between' }, [
                    h('span', { class: 'text-xs text-muted fw-900' }, ui.cloudSyncMessage || 'Cloud Sync active — auto-saves after lessons.'),
                    h('button', { class: 'btn btn-primary', style: { padding: '8px 14px', fontSize: '0.8rem' }, disabled: ui.cloudSyncStatus === 'syncing', onClick: function () { pushCloudProgress(true); } }, ui.cloudSyncStatus === 'syncing' ? '...' : 'Sync Now')
                  ])
                ])
              : h('div', { style: { borderTop: '1px solid var(--outline)', paddingTop: '12px', textAlign: 'center' } }, [
                  h('div', { class: 'text-xs text-muted mb-8' }, 'Sign in with Google to save progress in the cloud & join the Global Rank Board'),
                  renderGoogleButtonSlot('gsi-profile-btn')
                ]))
          : h('div', { class: 'text-xs text-muted' }, 'To enable Google Sign-In, paste your public Google OAuth Web Client ID above (or in public/config.js).')
      ]),
      h('section', { class: 'card card-stack' }, [
        h('h2', { style: { margin: 0, fontSize: '1.05rem', fontWeight: 900 } }, '💾 Backup & Restore'),
        h('p', { class: 'text-xs text-muted', style: { margin: 0 } }, 'All progress saves locally on this device. Export a JSON backup to move progress across phones or browsers.'),
        h('div', { class: 'row' }, [
          h('button', { class: 'btn btn-primary', style: { flex: 1 }, onClick: exportBackup }, 'Export JSON'),
          h('label', { class: 'btn btn-soft', style: { flex: 1, cursor: 'pointer' } }, [
            'Import JSON',
            h('input', { type: 'file', accept: '.json,application/json', class: 'sr-only', onChange: function (e) { importBackup(e.target.files[0]); } })
          ])
        ]),
        h('button', {
          class: 'btn btn-danger',
          onClick: function () {
            openModal(h('div', { class: 'card-stack text-center' }, [
              h('h2', { style: { margin: 0, fontWeight: 900 } }, 'Reset all progress?'),
              h('p', { class: 'text-sm text-muted' }, 'This clears XP, streaks, completed lessons, and your Word Garden on this browser.'),
              h('div', { class: 'row' }, [
                h('button', { class: 'btn btn-soft', style: { flex: 1 }, onClick: closeModal }, 'Cancel'),
                h('button', {
                  class: 'btn btn-danger', style: { flex: 1 },
                  onClick: function () {
                    localStorage.removeItem(STORAGE_KEY);
                    state = defaultState();
                    ui.endlessCache = {};
                    closeModal();
                    applyTheme();
                    navigate('onboarding');
                  }
                }, 'Reset')
              ])
            ]));
          }
        }, 'Reset Progress')
      ])
    ]);
  }

  // --- Root Render ---
  function render() {
    const app = document.getElementById('app');
    if (!app) return;
    app.innerHTML = '';

    const showNav = ['home', 'learn', 'coach', 'garden', 'progress', 'speak', 'stories', 'profile'].indexOf(ui.route) >= 0;
    app.className = 'app-shell' + (showNav ? ' with-nav' : '');

    if (showNav) app.appendChild(renderNav());

    if (ui.route === 'onboarding') {
      app.appendChild(renderOnboarding());
      return;
    }

    const main = h('main', { class: 'main-content' + (showNav ? '' : ' fullscreen') });
    if (ui.route === 'home') main.appendChild(renderHome());
    else if (ui.route === 'learn') main.appendChild(renderLearn());
    else if (ui.route === 'lesson') main.appendChild(renderLesson());
    else if (ui.route === 'speak') main.appendChild(renderSpeak());
    else if (ui.route === 'coach') main.appendChild(renderCoach());
    else if (ui.route === 'garden') main.appendChild(renderGarden());
    else if (ui.route === 'stories') main.appendChild(renderStories());
    else if (ui.route === 'progress') main.appendChild(renderProgress());
    else if (ui.route === 'profile') main.appendChild(renderProfile());
    else main.appendChild(renderHome());

    app.appendChild(main);
  }

  // PWA Install Prompt & Online/Offline Events
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    ui.installPrompt = e;
    if (ui.route === 'profile') render();
  });
  window.addEventListener('online', function () { toast('Back online!'); if (ui.route === 'home') render(); });
  window.addEventListener('offline', function () { toast('Offline mode — all 42 lessons & Endless Studio work!'); if (ui.route === 'home') render(); });

  render();
})();
