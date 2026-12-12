/**
 * SKSSF ATHIPPALY UNIT – ഒരു വർഷത്തെ കുറി
 * Full-Stack Zero-Dependency Node.js Server (Render / Vercel / Localhost)
 *
 * Persistence order:
 *   1. Upstash / Vercel KV Redis REST (UPSTASH_REDIS_REST_URL or KV_REST_API_URL)
 *   2. Local / Persistent Disk JSON file (DATA_DIR/kuri-db.json, or os.tmpdir() on Vercel)
 */
'use strict';

const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

const ROOT_DIR = path.resolve(__dirname, '..');
const IS_SERVERLESS = !!(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : (IS_SERVERLESS ? path.join(os.tmpdir(), 'skssf-kuri-data') : path.join(ROOT_DIR, 'data'));
const DB_FILE = path.join(DATA_DIR, 'kuri-db.json');

function resolveFirstEnvPair(exactPairs, urlSuffixRegex, urlToTokenFn) {
  for (let i = 0; i < exactPairs.length; i++) {
    const u = (process.env[exactPairs[i][0]] || '').trim();
    const t = (process.env[exactPairs[i][1]] || '').trim();
    if (u && t) return { url: u.replace(/\/+$/, ''), key: t };
  }
  const keys = Object.keys(process.env);
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    if (urlSuffixRegex.test(k)) {
      const candidateKeys = urlToTokenFn(k);
      const u = (process.env[k] || '').trim();
      for (let j = 0; j < candidateKeys.length; j++) {
        const t = (process.env[candidateKeys[j]] || '').trim();
        if (u && t) return { url: u.replace(/\/+$/, ''), key: t };
      }
    }
  }
  return { url: '', key: '' };
}

function resolveSupabaseCredentials() {
  return resolveFirstEnvPair(
    [
      ['SUPABASE_URL', 'SUPABASE_SECRET_KEY'],
      ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'],
      ['NEXT_PUBLIC_SUPABASE_URL', 'SUPABASE_SECRET_KEY'],
      ['NEXT_PUBLIC_SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY']
    ],
    /(?:^|_)SUPABASE_URL$/i,
    function (urlKey) {
      const base = urlKey.replace(/SUPABASE_URL$/i, '');
      const cleanBase = base.replace(/^NEXT_PUBLIC_/i, '');
      return [
        cleanBase + 'SUPABASE_SECRET_KEY',
        cleanBase + 'SUPABASE_SERVICE_ROLE_KEY',
        base + 'SUPABASE_SECRET_KEY',
        base + 'SUPABASE_SERVICE_ROLE_KEY'
      ];
    }
  );
}

function resolveUpstashCredentials() {
  const creds = resolveFirstEnvPair(
    [
      ['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN'],
      ['KV_REST_API_URL', 'KV_REST_API_TOKEN']
    ],
    /(UPSTASH_REDIS_REST|KV_REST_API|REDIS_REST_API)_URL$/i,
    function (urlKey) { return [urlKey.replace(/_URL$/i, '_TOKEN')]; }
  );
  return { url: creds.url, token: creds.key };
}

const SUPABASE_CREDS = resolveSupabaseCredentials();
const SUPABASE_URL = SUPABASE_CREDS.url;
const SUPABASE_SECRET_KEY = SUPABASE_CREDS.key;
const SUPABASE_TABLE = (process.env.SUPABASE_DB_TABLE || 'kuri_store').replace(/[^a-zA-Z0-9_]/g, '') || 'kuri_store';
const DB_RECORD_ID = process.env.SUPABASE_DB_KEY || process.env.UPSTASH_DB_KEY || 'skssf_athippaly_kuri_db_v1';

const UPSTASH_CREDS = resolveUpstashCredentials();
const UPSTASH_URL = UPSTASH_CREDS.url;
const UPSTASH_TOKEN = UPSTASH_CREDS.token;
const UPSTASH_KEY = DB_RECORD_ID;

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const MAX_LOGIN_ATTEMPTS = 5;
const LOGIN_LOCKOUT_MS = 5 * 60 * 1000; // 5 minutes
const MAX_BODY_BYTES = 1024 * 1024; // 1 MB

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.ico': 'image/x-icon'
};

const BLOCKED_PREFIXES = ['/backend/', '/data/', '/.git/', '/api/', '/supabase/'];
const BLOCKED_EXACT = new Set([
  '/server.js',
  '/package.json',
  '/package-lock.json',
  '/render.yaml',
  '/vercel.json',
  '/start-localhost.bat',
  '/readme.md',
  '/.gitignore',
  '/.nojekyll',
  '/.env'
]);

const DEFAULT_MONTH_NAMES = [
  'Month 1', 'Month 2', 'Month 3', 'Month 4', 'Month 5', 'Month 6',
  'Month 7', 'Month 8', 'Month 9', 'Month 10', 'Month 11', 'Month 12',
  'Month 13', 'Month 14', 'Month 15', 'Month 16', 'Month 17'
];

const failedLogins = new Map();
let mutexChain = Promise.resolve();

function withLock(fn) {
  const next = mutexChain.then(fn, fn);
  mutexChain = next.catch(function () {});
  return next;
}

function createApiError(message, code) {
  const err = new Error(message);
  err.code = code || 400;
  return err;
}

function nowIST() {
  try {
    return new Date().toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour12: true
    });
  } catch (e) {
    return new Date().toISOString();
  }
}

function todayISO() {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(new Date());
    const map = {};
    parts.forEach(function (pt) { map[pt.type] = pt.value; });
    return map.year + '-' + map.month + '-' + map.day;
  } catch (e) {
    return new Date().toISOString().slice(0, 10);
  }
}

function hashPassword(password, saltHex) {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 32).toString('hex');
  return { salt: salt, hash: hash };
}

function verifyPassword(password, admin) {
  if (!admin || !admin.passwordSalt || !admin.passwordHash) return false;
  try {
    const actual = crypto.scryptSync(String(password), admin.passwordSalt, 32);
    const expected = Buffer.from(admin.passwordHash, 'hex');
    if (actual.length !== expected.length) return false;
    return crypto.timingSafeEqual(actual, expected);
  } catch (e) {
    return false;
  }
}

function sha256Hex(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}

function base64UrlEncode(str) {
  return Buffer.from(str, 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function base64UrlDecode(b64u) {
  const b64 = String(b64u || '').replace(/-/g, '+').replace(/_/g, '/');
  const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
  return Buffer.from(b64 + pad, 'base64').toString('utf8');
}

function getSessionSigningSecret() {
  const explicit = (process.env.SESSION_SECRET || '').trim();
  if (explicit) return explicit;
  const adminUser = (process.env.ADMIN_USERNAME || 'admin').trim().toLowerCase() || 'admin';
  const adminPass = process.env.ADMIN_PASSWORD || 'admin123';
  const storeScope = SUPABASE_SECRET_KEY || SUPABASE_URL || UPSTASH_TOKEN || UPSTASH_URL || 'local-or-tmp';
  return sha256Hex('SKSSF-KURI-HMAC-V2|' + adminUser + '|' + adminPass + '|' + storeScope);
}

function signTokenPayload(data) {
  const encoded = base64UrlEncode(JSON.stringify(data));
  const sig = crypto
    .createHmac('sha256', getSessionSigningSecret())
    .update(encoded)
    .digest('hex');
  return encoded + '.' + sig;
}

function verifySignedToken(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  const expectedHex = crypto
    .createHmac('sha256', getSessionSigningSecret())
    .update(parts[0])
    .digest('hex');
  try {
    const actual = Buffer.from(parts[1], 'hex');
    const expected = Buffer.from(expectedHex, 'hex');
    if (actual.length === 0 || actual.length !== expected.length) return null;
    if (!crypto.timingSafeEqual(actual, expected)) return null;
    const decoded = JSON.parse(base64UrlDecode(parts[0]));
    if (!decoded || !decoded.u || !decoded.exp || Number(decoded.exp) <= Date.now()) {
      return null;
    }
    return decoded;
  } catch (e) {
    return null;
  }
}

function getPersistenceMode() {
  if (SUPABASE_URL && SUPABASE_SECRET_KEY) return 'supabase';
  if (UPSTASH_URL && UPSTASH_TOKEN) return 'upstash-redis';
  return IS_SERVERLESS ? 'tmp-json' : 'json-file';
}

function buildSupabaseHeaders(extra) {
  const headers = Object.assign({
    apikey: SUPABASE_SECRET_KEY,
    'Content-Type': 'application/json'
  }, extra || {});
  // Legacy service_role JWTs start with eyJ and work with Authorization Bearer;
  // modern sb_secret_ keys are non-JWT and must be sent via apikey only.
  if (SUPABASE_SECRET_KEY.indexOf('eyJ') === 0) {
    headers.Authorization = 'Bearer ' + SUPABASE_SECRET_KEY;
  }
  return headers;
}

function buildInitialDb() {
  const username = (process.env.ADMIN_USERNAME || 'admin').trim() || 'admin';
  const password = process.env.ADMIN_PASSWORD || 'admin123';
  const creds = hashPassword(password);

  return {
    schemaVersion: 1,
    members: [],
    payments: [],
    drawHistory: [],
    sessions: [],
    admins: [
      {
        adminId: 'ADM-001',
        username: username,
        displayName: 'SKSSF Athippaly Admin',
        passwordSalt: creds.salt,
        passwordHash: creds.hash,
        role: 'SUPER_ADMIN',
        active: true,
        createdAt: new Date().toISOString(),
        lastLoginAt: ''
      }
    ],
    settings: {
      kuriTitle: 'One Year Kuri',
      organizationName: 'SKSSF ATHIPPALY UNIT',
      kuriYear: '2026-2027',
      totalMonths: 17,
      monthlyAmount: 1000,
      currentMonth: 1,
      drawEligibilityRule: 'ALL_MEMBERS',
      monthNames: DEFAULT_MONTH_NAMES.slice(),
      contactPerson: 'SKSSF Athippaly Unit Committee',
      contactPhone: '+91 00000 00000',
      contactEmail: 'skssfathippaly@gmail.com',
      contactAddress: 'Athippaly, Kerala',
      showPublicMemberStatus: true
    },
    revokedTokens: [],
    tokenRevokedBefore: 0,
    auditLogs: []
  };
}

function normalizeDb(raw) {
  const fallback = buildInitialDb();
  const db = raw && typeof raw === 'object' ? raw : fallback;
  if (!Array.isArray(db.members)) db.members = [];
  if (!Array.isArray(db.payments)) db.payments = [];
  if (!Array.isArray(db.drawHistory)) db.drawHistory = [];
  if (!Array.isArray(db.sessions)) db.sessions = [];
  if (!Array.isArray(db.revokedTokens)) db.revokedTokens = [];
  if (typeof db.tokenRevokedBefore !== 'number') db.tokenRevokedBefore = 0;
  if (!Array.isArray(db.admins) || db.admins.length === 0) db.admins = fallback.admins;
  if (!Array.isArray(db.auditLogs)) db.auditLogs = [];
  db.settings = Object.assign({}, fallback.settings, db.settings || {});
  if (!Array.isArray(db.settings.monthNames)) {
    db.settings.monthNames = DEFAULT_MONTH_NAMES.slice();
  }
  return db;
}

async function loadDb() {
  if (SUPABASE_URL && SUPABASE_SECRET_KEY) {
    const queryUrl = SUPABASE_URL + '/rest/v1/' + encodeURIComponent(SUPABASE_TABLE) +
      '?id=eq.' + encodeURIComponent(DB_RECORD_ID) + '&select=data&limit=1';
    const res = await fetch(queryUrl, {
      method: 'GET',
      cache: 'no-store',
      headers: buildSupabaseHeaders()
    });
    if (!res.ok) {
      const errText = await res.text().catch(function () { return ''; });
      if (res.status === 404 || errText.indexOf('PGRST205') !== -1 || errText.indexOf('does not exist') !== -1) {
        throw new Error('Supabase table "' + SUPABASE_TABLE + '" not found. Run backend/supabase-schema.sql in Supabase SQL Editor.');
      }
      throw new Error('Failed to load database from Supabase (' + res.status + '): ' + errText.slice(0, 160));
    }
    const rows = await res.json();
    if (Array.isArray(rows) && rows.length > 0 && rows[0] && rows[0].data) {
      return normalizeDb(rows[0].data);
    }
    const seeded = buildInitialDb();
    await saveDb(seeded);
    return seeded;
  }

  if (UPSTASH_URL && UPSTASH_TOKEN) {
    const res = await fetch(UPSTASH_URL, {
      method: 'POST',
      cache: 'no-store',
      headers: {
        Authorization: 'Bearer ' + UPSTASH_TOKEN,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(['GET', UPSTASH_KEY])
    });
    if (!res.ok) {
      throw new Error('Failed to load database from Upstash Redis (' + res.status + ')');
    }
    const json = await res.json();
    if (json && json.error) {
      throw new Error('Upstash Redis error: ' + json.error);
    }
    if (json && json.result) {
      let parsed = JSON.parse(json.result);
      if (typeof parsed === 'string') parsed = JSON.parse(parsed);
      return normalizeDb(parsed);
    }
    const seeded = buildInitialDb();
    await saveDb(seeded);
    return seeded;
  }

  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (fs.existsSync(DB_FILE)) {
    const content = fs.readFileSync(DB_FILE, 'utf8');
    if (content.trim()) {
      return normalizeDb(JSON.parse(content));
    }
  }
  const seeded = buildInitialDb();
  await saveDb(seeded);
  return seeded;
}

async function saveDb(db) {
  if (SUPABASE_URL && SUPABASE_SECRET_KEY) {
    const upsertUrl = SUPABASE_URL + '/rest/v1/' + encodeURIComponent(SUPABASE_TABLE) + '?on_conflict=id';
    const res = await fetch(upsertUrl, {
      method: 'POST',
      cache: 'no-store',
      headers: buildSupabaseHeaders({
        Prefer: 'resolution=merge-duplicates,return=minimal'
      }),
      body: JSON.stringify([
        {
          id: DB_RECORD_ID,
          data: db,
          updated_at: new Date().toISOString()
        }
      ])
    });
    if (!res.ok) {
      const errText = await res.text().catch(function () { return ''; });
      throw new Error('Failed to persist database to Supabase (' + res.status + '): ' + errText.slice(0, 160));
    }
    return;
  }

  const serialized = JSON.stringify(db);
  if (UPSTASH_URL && UPSTASH_TOKEN) {
    const res = await fetch(UPSTASH_URL, {
      method: 'POST',
      cache: 'no-store',
      headers: {
        Authorization: 'Bearer ' + UPSTASH_TOKEN,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(['SET', UPSTASH_KEY, serialized])
    });
    if (!res.ok) {
      throw new Error('Failed to persist database to Upstash Redis (' + res.status + ')');
    }
    const json = await res.json();
    if (json && json.error) {
      throw new Error('Failed to persist database to Upstash Redis: ' + json.error);
    }
    return;
  }

  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpFile = DB_FILE + '.tmp';
  fs.writeFileSync(tmpFile, serialized, 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

function addAudit(db, actor, action, entityType, entityId, details) {
  db.auditLogs.push({
    logId: 'LOG-' + crypto.randomBytes(4).toString('hex').toUpperCase(),
    timestamp: nowIST(),
    actor: actor || 'SYSTEM',
    action: action,
    entityType: entityType,
    entityId: entityId,
    details: details
  });
  if (db.auditLogs.length > 300) {
    db.auditLogs = db.auditLogs.slice(-300);
  }
}

function clampTotalMonths(val) {
  const n = parseInt(val, 10);
  if (!Number.isFinite(n)) return 17;
  return Math.max(1, Math.min(60, n));
}

function clampMonth(val, totalMonths) {
  const limit = clampTotalMonths(totalMonths);
  const n = parseInt(val, 10);
  if (!Number.isFinite(n)) return 1;
  return Math.max(1, Math.min(limit, n));
}

function buildMonthStats(db, monthNumber) {
  const m = Number(monthNumber);
  const monthLabel = (db.settings.monthNames && db.settings.monthNames[m - 1]) || ('മാസം ' + m);
  const defaultAmount = Number(db.settings.monthlyAmount || 1000);
  const payMap = {};
  const history = [];

  db.payments.forEach(function (p) {
    if (Number(p.monthNumber) === m) {
      payMap[p.memberId] = p;
      const mem = db.members.find(function (x) { return x.memberId === p.memberId; });
      history.push(Object.assign({}, p, { memberName: mem ? mem.name : p.memberId }));
    }
  });

  const paidMembers = [];
  const pendingMembers = [];
  const allMembers = [];
  let collectedAmount = 0;

  db.members.forEach(function (mem) {
    const rec = payMap[mem.memberId];
    const isPaid = rec && rec.status === 'PAID';
    const amount = isPaid ? Number(rec.amount || 0) : 0;
    const row = {
      memberId: mem.memberId,
      name: mem.name,
      phone: mem.phone,
      address: mem.address,
      status: isPaid ? 'PAID' : 'PENDING',
      amount: amount,
      expectedAmount: defaultAmount,
      paymentDate: rec ? (rec.paymentDate || '') : '',
      reference: rec ? (rec.reference || '') : '',
      updatedBy: rec ? (rec.updatedBy || '') : '',
      updatedAt: rec ? (rec.updatedAt || '') : ''
    };
    allMembers.push(row);
    if (isPaid) {
      collectedAmount += amount;
      paidMembers.push(row);
    } else {
      pendingMembers.push(row);
    }
  });

  history.sort(function (a, b) {
    return String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
  });

  return {
    monthNumber: m,
    monthLabel: monthLabel,
    defaultAmount: defaultAmount,
    collectedAmount: collectedAmount,
    allMembers: allMembers,
    paidMembers: paidMembers,
    pendingMembers: pendingMembers,
    paymentHistory: history
  };
}

function getCompletedWinnerMap(db, excludeMonthNumber) {
  const map = {};
  (db.drawHistory || []).forEach(function (d) {
    if (
      d.status === 'COMPLETED' &&
      (excludeMonthNumber === undefined || Number(d.monthNumber) !== Number(excludeMonthNumber))
    ) {
      const id = String(d.winnerMemberId || '').trim().toUpperCase();
      if (id) map[id] = d;
    }
  });
  return map;
}

function sanitizePublicWinner(d) {
  return {
    drawId: d.drawId,
    monthNumber: Number(d.monthNumber),
    monthLabel: d.monthLabel,
    winnerMemberId: String(d.winnerMemberId),
    winnerName: d.winnerName,
    drawDateTime: d.drawDateTime,
    eligibilityRule: d.eligibilityRule,
    eligibleCount: Number(d.eligibleCount || 0)
  };
}

function requireAuth(db, payload) {
  const token = String((payload && payload.token) || '').trim();
  if (!token) {
    throw createApiError('Unauthorized: please sign in again.', 401);
  }
  const now = Date.now();
  db.revokedTokens = (db.revokedTokens || []).filter(function (r) { return r && r.exp > now; });

  const signed = verifySignedToken(token);
  if (signed) {
    if (db.tokenRevokedBefore && Number(signed.iat || 0) < Number(db.tokenRevokedBefore)) {
      throw createApiError('Session expired. Please sign in again.', 401);
    }
    const jtiHash = sha256Hex(signed.jti || token);
    if (db.revokedTokens.some(function (r) { return r.jtiHash === jtiHash; })) {
      throw createApiError('Session expired. Please sign in again.', 401);
    }
    const signedAdmin = db.admins.find(function (a) {
      return a.username.toLowerCase() === String(signed.u).toLowerCase() && a.active;
    });
    if (!signedAdmin) {
      throw createApiError('Admin account not found.', 401);
    }
    return { username: signedAdmin.username, displayName: signedAdmin.displayName, role: signedAdmin.role };
  }

  // Fallback for legacy stateful session tokens
  const tokenHash = sha256Hex(token);
  db.sessions = db.sessions.filter(function (s) { return s && s.expiresAt > now; });

  const session = db.sessions.find(function (s) { return s.tokenHash === tokenHash; });
  if (!session) {
    throw createApiError('Session expired. Please sign in again.', 401);
  }
  const admin = db.admins.find(function (a) {
    return a.username === session.username && a.active;
  });
  if (!admin) {
    throw createApiError('Admin account not found.', 401);
  }
  return { username: admin.username, displayName: admin.displayName, role: admin.role };
}

function checkRateLimit(clientIp) {
  const now = Date.now();
  const entries = (failedLogins.get(clientIp) || []).filter(function (ts) {
    return now - ts < LOGIN_LOCKOUT_MS;
  });
  failedLogins.set(clientIp, entries);
  if (entries.length >= MAX_LOGIN_ATTEMPTS) {
    throw createApiError('നിരവധി തെറ്റായ ശ്രമങ്ങൾ. 5 മിനിറ്റിന് ശേഷം വീണ്ടും ശ്രമിക്കുക.', 429);
  }
}

function recordFailedLogin(clientIp) {
  const list = failedLogins.get(clientIp) || [];
  list.push(Date.now());
  failedLogins.set(clientIp, list);
}

function clearFailedLogins(clientIp) {
  failedLogins.delete(clientIp);
}

async function dispatchAction(action, payload, clientIp) {
  const p = payload || {};

  if (action === 'ping') {
    return {
      service: 'SKSSF Athippaly Unit - Node.js API',
      persistence: getPersistenceMode(),
      isServerless: IS_SERVERLESS,
      timestamp: new Date().toISOString()
    };
  }

  if (action === 'getPublicSummary') {
    const db = await loadDb();
    const totalM = clampTotalMonths(db.settings.totalMonths);
    const curM = clampMonth(db.settings.currentMonth || 1, totalM);
    const curStats = buildMonthStats(db, curM);
    const completed = db.drawHistory.filter(function (d) { return d.status === 'COMPLETED'; });
    const sorted = completed.slice().sort(function (a, b) { return b.monthNumber - a.monthNumber; });
    const currentWinner = completed.find(function (d) { return Number(d.monthNumber) === curM; }) || null;
    const monthlyOverview = [];

    for (let m = 1; m <= totalM; m++) {
      const ms = buildMonthStats(db, m);
      const md = completed.find(function (d) { return Number(d.monthNumber) === m; }) || null;
      monthlyOverview.push({
        monthNumber: m,
        monthLabel: ms.monthLabel,
        paidCount: ms.paidMembers.length,
        pendingCount: ms.pendingMembers.length,
        totalMembers: db.members.length,
        winner: md ? {
          winnerName: md.winnerName,
          winnerMemberId: md.winnerMemberId,
          drawDateTime: md.drawDateTime
        } : null
      });
    }

    return {
      settings: db.settings,
      stats: {
        totalMembers: db.members.length,
        currentMonth: curM,
        currentMonthLabel: curStats.monthLabel,
        paidCount: curStats.paidMembers.length,
        pendingCount: curStats.pendingMembers.length,
        drawsCompleted: completed.length,
        totalMonths: totalM
      },
      currentWinner: currentWinner ? sanitizePublicWinner(currentWinner) : null,
      latestWinner: sorted[0] ? sanitizePublicWinner(sorted[0]) : null,
      recentWinners: sorted.slice(0, 6).map(sanitizePublicWinner),
      monthlyOverview: monthlyOverview,
      currentMonthStatuses: db.settings.showPublicMemberStatus ? {
        paidMembers: curStats.paidMembers.map(function (x) { return { memberId: x.memberId, name: x.name }; }),
        pendingMembers: curStats.pendingMembers.map(function (x) { return { memberId: x.memberId, name: x.name }; })
      } : { paidMembers: [], pendingMembers: [] }
    };
  }

  if (action === 'getPublicWinners') {
    const db = await loadDb();
    const completed = db.drawHistory
      .filter(function (d) { return d.status === 'COMPLETED'; })
      .sort(function (a, b) { return b.monthNumber - a.monthNumber; });
    const latestId = completed[0] ? completed[0].drawId : null;
    return {
      settings: db.settings,
      latestWinner: completed[0] ? sanitizePublicWinner(completed[0]) : null,
      winners: completed.map(function (d) {
        return Object.assign(sanitizePublicWinner(d), { isLatest: d.drawId === latestId });
      })
    };
  }

  return withLock(async function () {
    const db = await loadDb();

    if (action === 'login') {
      checkRateLimit(clientIp);
      const uname = String(p.username || '').trim().toLowerCase();
      const pass = String(p.password || '');
      const admin = db.admins.find(function (a) {
        return a.username.toLowerCase() === uname && a.active;
      });
      if (!admin || !verifyPassword(pass, admin)) {
        recordFailedLogin(clientIp);
        addAudit(db, uname || 'unknown', 'LOGIN_FAILED', 'AUTH', uname, 'Invalid login attempt');
        await saveDb(db);
        throw createApiError('Invalid username or password.', 401);
      }

      clearFailedLogins(clientIp);
      const now = Date.now();
      const rawToken = signTokenPayload({
        u: admin.username,
        r: admin.role,
        iat: now,
        exp: now + SESSION_TTL_MS,
        jti: crypto.randomBytes(12).toString('hex')
      });

      const adminInfo = { username: admin.username, displayName: admin.displayName, role: admin.role };
      admin.lastLoginAt = new Date().toISOString();
      addAudit(db, admin.username, 'LOGIN_SUCCESS', 'AUTH', admin.username, 'Admin logged in');
      await saveDb(db);
      return { token: rawToken, admin: adminInfo };
    }

    if (action === 'logout') {
      const token = String(p.token || '').trim();
      if (token) {
        const now = Date.now();
        db.revokedTokens = (db.revokedTokens || []).filter(function (r) { return r && r.exp > now; });
        const signed = verifySignedToken(token);
        if (signed) {
          db.revokedTokens.push({
            jtiHash: sha256Hex(signed.jti || token),
            exp: Number(signed.exp || (now + SESSION_TTL_MS))
          });
          addAudit(db, signed.u, 'LOGOUT', 'AUTH', signed.u, 'Admin logged out');
        } else {
          const tokenHash = sha256Hex(token);
          const match = db.sessions.find(function (s) { return s.tokenHash === tokenHash; });
          db.sessions = db.sessions.filter(function (s) { return s.tokenHash !== tokenHash; });
          if (match) {
            addAudit(db, match.username, 'LOGOUT', 'AUTH', match.username, 'Admin logged out');
          }
        }
        await saveDb(db);
      }
      return { loggedOut: true };
    }

    if (action === 'verifySession') {
      return { authenticated: true, admin: requireAuth(db, p) };
    }

    function normalizePhone(raw) {
      const digits = String(raw || '').replace(/\D/g, '');
      return digits.length > 10 ? digits.slice(-10) : digits;
    }

    function requireMemberAuth(curDb, params) {
      const token = String((params && params.token) || '').trim();
      if (!token) throw createApiError('Member authentication required.', 401);
      const payload = verifySignedToken(token);
      if (!payload || payload.r !== 'MEMBER') {
        throw createApiError('Invalid or expired member session.', 401);
      }
      const now = Date.now();
      const jtiHash = sha256Hex(payload.jti || token);
      if ((curDb.revokedTokens || []).some(function (r) { return r && r.jtiHash === jtiHash && r.exp > now; })) {
        throw createApiError('Session expired. Please sign in again.', 401);
      }
      const member = (curDb.members || []).find(function (m) {
        return m.memberId === payload.u && m.active !== false;
      });
      if (!member) throw createApiError('Member record not found.', 401);
      return member;
    }

    if (action === 'memberLogin') {
      checkRateLimit(clientIp);
      const norm = normalizePhone(p.phone);
      if (!norm || norm.length < 8) {
        throw createApiError('Please enter a valid registered mobile number.', 400);
      }
      const member = (db.members || []).find(function (m) {
        return m.active !== false && normalizePhone(m.phone) === norm;
      });
      if (!member) {
        recordFailedLogin(clientIp);
        throw createApiError('This mobile number is not registered. Only existing members added by Admin can sign in.', 404);
      }
      clearFailedLogins(clientIp);
      const now = Date.now();
      const token = signTokenPayload({
        u: member.memberId,
        r: 'MEMBER',
        iat: now,
        exp: now + SESSION_TTL_MS,
        jti: crypto.randomBytes(12).toString('hex')
      });
      addAudit(db, member.memberId, 'MEMBER_LOGIN', 'AUTH', member.memberId, 'Member signed in via mobile');
      await saveDb(db);
      return {
        token: token,
        member: {
          memberId: member.memberId,
          name: member.name,
          phone: member.phone,
          address: member.address || '',
          joinedAt: member.joinedAt || '',
          registrationPaid: Boolean(member.registrationPaid)
        }
      };
    }

    if (action === 'memberLogout') {
      const token = String(p.token || '').trim();
      if (token) {
        const now = Date.now();
        db.revokedTokens = (db.revokedTokens || []).filter(function (r) { return r && r.exp > now; });
        const signed = verifySignedToken(token);
        if (signed && signed.r === 'MEMBER') {
          db.revokedTokens.push({
            jtiHash: sha256Hex(signed.jti || token),
            exp: Number(signed.exp || (now + SESSION_TTL_MS))
          });
          await saveDb(db);
        }
      }
      return { loggedOut: true };
    }

    if (action === 'getMemberDashboard') {
      const member = requireMemberAuth(db, p);
      const totalM = clampTotalMonths(db.settings.totalMonths);
      const curM = clampMonth(db.settings.currentMonth || 1, totalM);
      const rawNames = (db.settings && db.settings.monthNames) || [];
      const memberPayments = [];
      let paidCount = 0;
      let pendingCount = 0;
      let totalPaidAmount = 0;

      for (let m = 1; m <= totalM; m++) {
        const rec = (db.payments || []).find(function (pay) {
          return pay.memberId === member.memberId && Number(pay.monthNumber) === m;
        });
        const isPaid = Boolean(rec && rec.status === 'PAID');
        if (isPaid) {
          paidCount++;
          totalPaidAmount += Number(rec.amount || 0);
        } else if (m <= curM) {
          pendingCount++;
        }
        memberPayments.push({
          monthNumber: m,
          monthLabel: rawNames[m - 1] || ('Month ' + m),
          status: isPaid ? 'PAID' : 'PENDING',
          amount: rec ? Number(rec.amount || 0) : 0,
          paymentDate: rec ? (rec.paymentDate || '') : '',
          reference: rec ? (rec.reference || '') : ''
        });
      }

      const completedDraws = (db.drawHistory || [])
        .filter(function (d) { return d.status === 'COMPLETED'; })
        .sort(function (a, b) { return b.monthNumber - a.monthNumber; })
        .map(sanitizePublicWinner);
      const memberWins = completedDraws.filter(function (d) {
        return d.winnerMemberId === member.memberId;
      });
      const upiRequests = (db.upiRequests || [])
        .filter(function (r) { return r.memberId === member.memberId; })
        .slice()
        .reverse();

      return {
        member: {
          memberId: member.memberId,
          name: member.name,
          phone: member.phone,
          address: member.address || '',
          joinedAt: member.joinedAt || '',
          registrationPaid: Boolean(member.registrationPaid)
        },
        settings: Object.assign({}, db.settings, {
          upiId: 'babugdr3@okhdfcbank',
          registrationAmount: 3000
        }),
        summary: {
          currentMonth: curM,
          currentMonthStatus: (memberPayments[curM - 1] && memberPayments[curM - 1].status) || 'PENDING',
          paidCount: paidCount,
          pendingCount: pendingCount,
          totalPaidAmount: totalPaidAmount
        },
        payments: memberPayments,
        upiRequests: upiRequests,
        draws: completedDraws,
        memberWins: memberWins
      };
    }

    if (action === 'submitMemberUpiPayment') {
      const member = requireMemberAuth(db, p);
      const purpose = String(p.purpose || 'REGISTRATION').toUpperCase() === 'MONTHLY' ? 'MONTHLY' : 'REGISTRATION';
      const totalM = clampTotalMonths(db.settings.totalMonths);
      const monthNumber = purpose === 'MONTHLY' ? clampMonth(p.monthNumber || db.settings.currentMonth || 1, totalM) : 0;
      const amount = purpose === 'REGISTRATION' ? 3000 : Math.max(1, Number(p.amount || db.settings.monthlyAmount || 1000));
      const utrRef = String(p.utrRef || '').trim();
      const appName = String(p.appName || 'UPI').trim().slice(0, 30);

      if (utrRef.length < 4) {
        throw createApiError('Please enter a valid UPI Transaction ID / UTR Reference (min 4 characters).', 400);
      }

      db.upiRequests = db.upiRequests || [];
      const duplicate = db.upiRequests.find(function (r) {
        return r.utrRef && r.utrRef.toLowerCase() === utrRef.toLowerCase() && r.status !== 'REJECTED';
      });
      if (duplicate) {
        throw createApiError('This transaction reference has already been submitted.', 409);
      }

      const reqRecord = {
        requestId: 'UPI-' + Date.now() + '-' + crypto.randomBytes(2).toString('hex').toUpperCase(),
        memberId: member.memberId,
        memberName: member.name,
        memberPhone: member.phone,
        purpose: purpose,
        monthNumber: monthNumber,
        amount: amount,
        upiId: 'babugdr3@okhdfcbank',
        appName: appName,
        utrRef: utrRef,
        status: 'PENDING_VERIFICATION',
        submittedAt: new Date().toISOString(),
        verifiedAt: '',
        verifiedBy: '',
        rejectionReason: ''
      };
      db.upiRequests.push(reqRecord);
      addAudit(db, member.memberId, 'UPI_SUBMITTED', 'PAYMENT', reqRecord.requestId, purpose + ' ₹' + amount + ' UTR: ' + utrRef);
      await saveDb(db);
      return { request: reqRecord };
    }

    const admin = requireAuth(db, p);

    if (action === 'getAdminDashboard') {
      const totalM = clampTotalMonths(db.settings.totalMonths);
      const activeMonth = clampMonth(db.settings.currentMonth || 1, totalM);
      const selectedMonth = clampMonth(p.monthNumber || activeMonth, totalM);
      const activeStats = buildMonthStats(db, activeMonth);
      const selectedStats = selectedMonth === activeMonth ? activeStats : buildMonthStats(db, selectedMonth);

      let totalCollectedAmount = 0;
      let totalPaidRecords = 0;
      const activeIds = {};
      db.members.forEach(function (m) { activeIds[m.memberId] = true; });
      db.payments.forEach(function (pay) {
        if (pay.status === 'PAID' && activeIds[pay.memberId]) {
          totalCollectedAmount += Number(pay.amount || 0);
          totalPaidRecords++;
        }
      });

      let cumulativePending = 0;
      for (let m = 1; m <= activeMonth; m++) {
        cumulativePending += buildMonthStats(db, m).pendingMembers.length;
      }

      const completedDraws = db.drawHistory.filter(function (d) { return d.status === 'COMPLETED'; });
      return {
        admin: admin,
        serverMeta: {
          persistence: getPersistenceMode(),
          isServerless: IS_SERVERLESS
        },
        settings: db.settings,
        selectedMonth: selectedMonth,
        kpis: {
          totalMembers: db.members.length,
          totalCollectedAmount: totalCollectedAmount,
          totalPaidRecords: totalPaidRecords,
          totalPendingCount: cumulativePending,
          currentMonth: activeMonth,
          currentMonthLabel: activeStats.monthLabel,
          currentMonthPaidCount: activeStats.paidMembers.length,
          currentMonthPendingCount: activeStats.pendingMembers.length,
          currentMonthCollectedAmount: activeStats.collectedAmount,
          drawsCompleted: completedDraws.length
        },
        members: db.members.slice(),
        monthPayments: selectedStats,
        drawHistory: db.drawHistory.slice().reverse(),
        upiRequests: (db.upiRequests || []).slice().reverse(),
        auditLogs: db.auditLogs.slice(-100).reverse()
      };
    }

    if (action === 'addMember') {
      const name = String(p.name || '').trim();
      const phone = String(p.phone || '').trim();
      const address = String(p.address || '').trim();
      let memberId = String(p.memberId || '').trim().toUpperCase();

      if (!name) throw createApiError('അംഗത്തിന്റെ പേര് നിർബന്ധമാണ്.', 400);
      if (!phone || phone.replace(/\D/g, '').length < 7) {
        throw createApiError('സാധുവായ ഫോൺ നമ്പർ നൽകുക.', 400);
      }

      if (!memberId) {
        let maxN = 0;
        db.members.concat(db.drawHistory).forEach(function (item) {
          const match = String(item.memberId || item.winnerMemberId || '').match(/(\d+)$/);
          if (match) maxN = Math.max(maxN, parseInt(match[1], 10));
        });
        memberId = 'SK-' + String(maxN + 1).padStart(3, '0');
      }

      if (db.members.some(function (m) { return m.memberId === memberId; })) {
        throw createApiError('ഈ അംഗത്വ നമ്പർ (' + memberId + ') ഇതിനകം നിലവിലുണ്ട്.', 409);
      }

      const member = {
        memberId: memberId,
        name: name,
        phone: phone,
        address: address,
        status: 'ACTIVE',
        joinedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      db.members.push(member);
      addAudit(db, admin.username, 'MEMBER_ADD', 'MEMBER', memberId, 'Added member: ' + name);
      await saveDb(db);
      return { member: member };
    }

    if (action === 'updateMember') {
      const memberId = String(p.memberId || '').trim().toUpperCase();
      const name = String(p.name || '').trim();
      const phone = String(p.phone || '').trim();
      if (!name) throw createApiError('അംഗത്തിന്റെ പേര് നിർബന്ധമാണ്.', 400);
      if (!phone || phone.replace(/\D/g, '').length < 7) {
        throw createApiError('സാധുവായ ഫോൺ നമ്പർ നൽകുക.', 400);
      }

      const m = db.members.find(function (x) { return x.memberId === memberId; });
      if (!m) throw createApiError('അംഗത്തെ കണ്ടെത്തിയില്ല.', 404);
      m.name = name;
      m.phone = phone;
      m.address = String(p.address || '').trim();
      m.updatedAt = new Date().toISOString();
      addAudit(db, admin.username, 'MEMBER_UPDATE', 'MEMBER', memberId, 'Updated member: ' + m.name);
      await saveDb(db);
      return { member: m };
    }

    if (action === 'deleteMember') {
      const memberId = String(p.memberId || '').trim().toUpperCase();
      const idx = db.members.findIndex(function (x) { return x.memberId === memberId; });
      if (idx === -1) throw createApiError('അംഗത്തെ കണ്ടെത്തിയില്ല.', 404);
      const removed = db.members.splice(idx, 1)[0];
      db.payments = db.payments.filter(function (pay) { return pay.memberId !== memberId; });
      addAudit(db, admin.username, 'MEMBER_DELETE', 'MEMBER', memberId, 'Deleted member: ' + removed.name);
      await saveDb(db);
      return { deletedMemberId: memberId };
    }

    if (action === 'getMonthPayments') {
      const m = clampMonth(p.monthNumber || 1, db.settings.totalMonths);
      return buildMonthStats(db, m);
    }

    if (action === 'savePayment') {
      const m = clampMonth(p.monthNumber, db.settings.totalMonths);
      const memberId = String(p.memberId || '').trim().toUpperCase();
      const status = String(p.status || 'PENDING').toUpperCase();
      const amount = Number(p.amount || 0);
      const paymentDate = status === 'PAID' ? (p.paymentDate || todayISO()) : (p.paymentDate || '');
      const reference = String(p.reference || '').trim();
      const monthLabel = (db.settings.monthNames && db.settings.monthNames[m - 1]) || ('മാസം ' + m);

      if (!db.members.some(function (mem) { return mem.memberId === memberId; })) {
        throw createApiError('അംഗത്തെ കണ്ടെത്തിയില്ല.', 404);
      }

      let rec = db.payments.find(function (x) {
        return Number(x.monthNumber) === m && x.memberId === memberId;
      });
      if (rec) {
        rec.status = status;
        rec.amount = amount;
        rec.paymentDate = paymentDate;
        rec.reference = reference;
        rec.updatedBy = admin.username;
        rec.updatedAt = new Date().toISOString();
      } else {
        db.payments.push({
          paymentId: 'PAY-M' + String(m).padStart(2, '0') + '-' + memberId,
          monthNumber: m,
          monthLabel: monthLabel,
          memberId: memberId,
          status: status,
          amount: amount,
          paymentDate: paymentDate,
          reference: reference,
          updatedBy: admin.username,
          updatedAt: new Date().toISOString()
        });
      }
      addAudit(db, admin.username, 'PAYMENT_UPDATE', 'PAYMENT', 'M' + m + '-' + memberId, monthLabel + ' -> ' + status + ' (₹' + amount + ')');
      await saveDb(db);
      return buildMonthStats(db, m);
    }

    if (action === 'runDraw') {
      const m = clampMonth(p.monthNumber, db.settings.totalMonths);
      const rule = String(p.eligibilityRule || db.settings.drawEligibilityRule || 'PAID_ONLY').toUpperCase();
      if (rule !== 'PAID_ONLY' && rule !== 'ALL_MEMBERS') {
        throw createApiError('Invalid draw eligibility rule.', 400);
      }
      const existing = db.drawHistory.find(function (d) {
        return Number(d.monthNumber) === m && d.status === 'COMPLETED';
      });
      if (existing) {
        throw createApiError('This month draw is already completed.', 409);
      }

      const ms = buildMonthStats(db, m);
      const pastWinnerMap = getCompletedWinnerMap(db, m);
      const basePool = rule === 'PAID_ONLY' ? ms.paidMembers : db.members;
      const eligible = basePool.filter(function (mem) {
        return !pastWinnerMap[String(mem.memberId || '').trim().toUpperCase()];
      });
      if (eligible.length === 0) {
        throw createApiError('No eligible members remaining after excluding previous winners.', 400);
      }

      const winner = eligible[crypto.randomInt(0, eligible.length)];
      const drawRecord = {
        drawId: 'DRAW-M' + String(m).padStart(2, '0') + '-' + crypto.randomBytes(3).toString('hex').toUpperCase(),
        monthNumber: m,
        monthLabel: ms.monthLabel,
        winnerMemberId: winner.memberId,
        winnerName: winner.name,
        drawDateTime: nowIST(),
        eligibilityRule: rule,
        eligibleCount: eligible.length,
        conductedBy: admin.username,
        status: 'COMPLETED',
        resetBy: '',
        resetAt: '',
        resetReason: ''
      };
      db.drawHistory.push(drawRecord);
      addAudit(db, admin.username, 'DRAW_EXECUTED', 'DRAW', drawRecord.drawId, ms.monthLabel + ' Winner: ' + winner.name);
      await saveDb(db);
      return {
        drawRecord: drawRecord,
        eligibleMembers: eligible.map(function (x) { return { memberId: x.memberId, name: x.name }; })
      };
    }

    if (action === 'recordManualWinner') {
      const m = clampMonth(p.monthNumber, db.settings.totalMonths);
      const winnerMemberId = String(p.winnerMemberId || '').trim().toUpperCase();
      const existing = db.drawHistory.find(function (d) {
        return Number(d.monthNumber) === m && d.status === 'COMPLETED';
      });
      if (existing) {
        throw createApiError('This month draw is already recorded.', 409);
      }

      const winner = db.members.find(function (x) { return x.memberId === winnerMemberId; });
      if (!winner) throw createApiError('Selected member not found.', 404);

      const pastWinnerMap = getCompletedWinnerMap(db, m);
      const priorWin = pastWinnerMap[winnerMemberId];
      if (priorWin) {
        throw createApiError(
          winner.name + ' (' + winnerMemberId + ') already won in ' + priorWin.monthLabel + ' and cannot participate in subsequent draws.',
          409
        );
      }
      const eligibleMembersCount = db.members.filter(function (mem) {
        return !pastWinnerMap[String(mem.memberId || '').trim().toUpperCase()];
      }).length;

      const ms = buildMonthStats(db, m);
      const drawRecord = {
        drawId: 'DRAW-M' + String(m).padStart(2, '0') + '-' + crypto.randomBytes(3).toString('hex').toUpperCase(),
        monthNumber: m,
        monthLabel: ms.monthLabel,
        winnerMemberId: winner.memberId,
        winnerName: winner.name,
        drawDateTime: String(p.drawDateTime || '').trim() || nowIST(),
        eligibilityRule: 'MANUAL_ENTRY',
        eligibleCount: eligibleMembersCount,
        conductedBy: admin.username,
        status: 'COMPLETED',
        resetBy: '',
        resetAt: '',
        resetReason: ''
      };
      db.drawHistory.push(drawRecord);
      addAudit(db, admin.username, 'DRAW_MANUAL_ENTRY', 'DRAW', drawRecord.drawId, ms.monthLabel + ' Manual Winner: ' + winner.name + ' (' + winner.memberId + ')');
      await saveDb(db);
      return { drawRecord: drawRecord };
    }

    if (action === 'resetDraw') {
      const m = clampMonth(p.monthNumber, db.settings.totalMonths);
      const reason = String(p.reason || '').trim();
      if (reason.length < 5) throw createApiError('കുറഞ്ഞത് 5 അക്ഷരങ്ങളുള്ള കാരണം നൽകുക.', 400);
      const active = db.drawHistory.find(function (d) {
        return Number(d.monthNumber) === m && d.status === 'COMPLETED';
      });
      if (!active) throw createApiError('റീസെറ്റ് ചെയ്യാൻ നറുക്കെടുപ്പ് കണ്ടെത്തിയില്ല.', 404);
      active.status = 'RESET';
      active.resetBy = admin.username;
      active.resetAt = nowIST();
      active.resetReason = reason;
      addAudit(db, admin.username, 'DRAW_RESET', 'DRAW', active.drawId, 'Reset draw for ' + active.monthLabel + ': ' + reason);
      await saveDb(db);
      return { resetDrawId: active.drawId };
    }

    if (action === 'deleteDraw') {
      const drawId = String(p.drawId || '').trim();
      const idx = db.drawHistory.findIndex(function (d) { return d.drawId === drawId; });
      if (idx === -1) throw createApiError('നറുക്കെടുപ്പ് രേഖ കണ്ടെത്തിയില്ല.', 404);
      const removed = db.drawHistory.splice(idx, 1)[0];
      addAudit(db, admin.username, 'DRAW_DELETED', 'DRAW', drawId, 'Deleted draw record: ' + removed.monthLabel + ' - ' + removed.winnerName + ' (' + removed.winnerMemberId + ')');
      await saveDb(db);
      return { deletedDrawId: drawId };
    }

    if (action === 'getMonthlyReport') {
      const m = clampMonth(p.monthNumber || 1, db.settings.totalMonths);
      const ms = buildMonthStats(db, m);
      const winner = db.drawHistory.find(function (d) {
        return Number(d.monthNumber) === m && d.status === 'COMPLETED';
      }) || null;
      return {
        organizationName: db.settings.organizationName,
        kuriTitle: db.settings.kuriTitle,
        kuriYear: db.settings.kuriYear,
        monthNumber: m,
        monthLabel: ms.monthLabel,
        generatedAt: nowIST(),
        totalMembers: db.members.length,
        paidCount: ms.paidMembers.length,
        pendingCount: ms.pendingMembers.length,
        totalCollectedAmount: ms.collectedAmount,
        paidMembers: ms.paidMembers,
        pendingMembers: ms.pendingMembers,
        paymentHistory: ms.paymentHistory,
        winner: winner
      };
    }

    if (action === 'updateSettings') {
      const incoming = Object.assign({}, p.settings || {});
      if (incoming.totalMonths !== undefined) {
        const tm = clampTotalMonths(incoming.totalMonths);
        incoming.totalMonths = tm;
        const names = Array.isArray(incoming.monthNames)
          ? incoming.monthNames.slice(0, tm)
          : (db.settings.monthNames || []).slice(0, tm);
        while (names.length < tm) names.push('മാസം ' + (names.length + 1));
        incoming.monthNames = names;
        if (Number(incoming.currentMonth || db.settings.currentMonth) > tm) {
          incoming.currentMonth = tm;
        }
      }
      Object.assign(db.settings, incoming);
      addAudit(db, admin.username, 'SETTINGS_UPDATED', 'SETTINGS', 'CONFIG', 'Updated Kuri settings');
      await saveDb(db);
      return { updated: true };
    }

    if (action === 'changePassword') {
      const cur = String(p.currentPassword || '');
      const next = String(p.newPassword || '');
      if (next.length < 8) throw createApiError('പുതിയ പാസ്‌വേഡിന് കുറഞ്ഞത് 8 അക്ഷരങ്ങൾ വേണം.', 400);
      const dbAdmin = db.admins.find(function (a) { return a.username === admin.username; });
      if (!dbAdmin || !verifyPassword(cur, dbAdmin)) {
        throw createApiError('നിലവിലെ പാസ്‌വേഡ് ശരിയല്ല.', 401);
      }
      const nextCreds = hashPassword(next);
      dbAdmin.passwordSalt = nextCreds.salt;
      dbAdmin.passwordHash = nextCreds.hash;
      const changeTs = Date.now();
      db.tokenRevokedBefore = changeTs;
      addAudit(db, admin.username, 'PASSWORD_CHANGED', 'AUTH', admin.username, 'Admin changed password');
      await saveDb(db);
      const refreshedToken = signTokenPayload({
        u: dbAdmin.username,
        r: dbAdmin.role,
        iat: changeTs + 1,
        exp: changeTs + 1 + SESSION_TTL_MS,
        jti: crypto.randomBytes(12).toString('hex')
      });
      return { updated: true, token: refreshedToken };
    }

    if (action === 'verifyMemberPayment') {
      const requestId = String(p.requestId || '').trim();
      const decision = String(p.decision || '').toUpperCase();
      const note = String(p.note || '').trim();
      if (!requestId || (decision !== 'APPROVE' && decision !== 'REJECT')) {
        throw createApiError('Invalid verification request.', 400);
      }
      db.upiRequests = db.upiRequests || [];
      const reqRec = db.upiRequests.find(function (r) { return r.requestId === requestId; });
      if (!reqRec) throw createApiError('UPI request not found.', 404);
      if (reqRec.status !== 'PENDING_VERIFICATION') {
        throw createApiError('This UPI request has already been processed.', 400);
      }

      reqRec.verifiedAt = new Date().toISOString();
      reqRec.verifiedBy = admin.username;

      if (decision === 'APPROVE') {
        reqRec.status = 'VERIFIED';
        const member = (db.members || []).find(function (m) { return m.memberId === reqRec.memberId; });
        if (reqRec.purpose === 'REGISTRATION' && member) {
          member.registrationPaid = true;
          member.registrationRef = reqRec.utrRef;
        } else if (reqRec.purpose === 'MONTHLY' && reqRec.monthNumber > 0) {
          const totalM = clampTotalMonths(db.settings.totalMonths);
          const mNum = clampMonth(reqRec.monthNumber, totalM);
          const today = new Date().toISOString().slice(0, 10);
          let pay = (db.payments || []).find(function (x) {
            return x.memberId === reqRec.memberId && Number(x.monthNumber) === mNum;
          });
          if (!pay) {
            pay = {
              paymentId: 'PAY-' + Date.now() + '-' + crypto.randomBytes(2).toString('hex').toUpperCase(),
              memberId: reqRec.memberId,
              monthNumber: mNum,
              status: 'PAID',
              amount: reqRec.amount,
              paymentDate: today,
              reference: 'UPI Verified: ' + reqRec.utrRef,
              updatedBy: admin.username,
              updatedAt: new Date().toISOString()
            };
            db.payments.push(pay);
          } else {
            pay.status = 'PAID';
            pay.amount = reqRec.amount;
            pay.paymentDate = today;
            pay.reference = 'UPI Verified: ' + reqRec.utrRef;
            pay.updatedBy = admin.username;
            pay.updatedAt = new Date().toISOString();
          }
        }
        addAudit(db, admin.username, 'UPI_VERIFIED', 'PAYMENT', reqRec.requestId, 'Approved ' + reqRec.memberId + ' ₹' + reqRec.amount);
      } else {
        reqRec.status = 'REJECTED';
        reqRec.rejectionReason = note || 'Transaction reference could not be verified.';
        addAudit(db, admin.username, 'UPI_REJECTED', 'PAYMENT', reqRec.requestId, 'Rejected ' + reqRec.memberId + ': ' + reqRec.rejectionReason);
      }
      await saveDb(db);
      return { request: reqRec };
    }

    throw createApiError('Unsupported action: ' + action, 404);
  });
}

function getClientIp(req) {
  const xff = req.headers && req.headers['x-forwarded-for'];
  if (xff) return String(xff).split(',')[0].trim();
  return (req.socket && req.socket.remoteAddress) || 'local';
}

function readRequestBody(req) {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
      return Promise.resolve(req.body);
    }
    const text = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : String(req.body);
    if (!text.trim()) return Promise.resolve({});
    try {
      return Promise.resolve(JSON.parse(text));
    } catch (e) {
      return Promise.reject(createApiError('Invalid JSON payload', 400));
    }
  }

  return new Promise(function (resolve, reject) {
    let size = 0;
    const chunks = [];
    req.on('data', function (chunk) {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(createApiError('Request body too large', 413));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', function () {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw.trim()) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (e) {
        reject(createApiError('Invalid JSON payload', 400));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, statusCode, obj) {
  const body = Buffer.from(JSON.stringify(obj), 'utf8');
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
    'Pragma': 'no-cache',
    'Expires': '0',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN',
    'Referrer-Policy': 'strict-origin-when-cross-origin'
  });
  res.end(body);
}

async function handleApiRequest(req, res) {
  const parsedUrl = new URL(req.url || '/api', 'http://localhost');
  const method = (req.method || 'GET').toUpperCase();
  const clientIp = getClientIp(req);

  if (method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    res.end();
    return;
  }

  try {
    let action = '';
    let payload = {};

    if (method === 'GET') {
      action = (parsedUrl.searchParams.get('action') || 'ping').trim();
    } else if (method === 'POST') {
      payload = await readRequestBody(req);
      action = String(payload.action || '').trim();
    } else {
      return sendJson(res, 405, { ok: false, error: 'Method not allowed', code: 405 });
    }

    if (!action) {
      return sendJson(res, 400, { ok: false, error: 'Missing action parameter', code: 400 });
    }

    const data = await dispatchAction(action, payload, clientIp);
    return sendJson(res, 200, { ok: true, data: data });
  } catch (err) {
    const code = Number(err.code) || 400;
    return sendJson(res, code >= 400 && code < 600 ? code : 500, {
      ok: false,
      error: err.message || 'Server error',
      code: code
    });
  }
}

function serveStaticFile(req, res, pathname) {
  let normalized = pathname === '/' ? '/index.html' : pathname;
  const lower = normalized.toLowerCase();

  for (let i = 0; i < BLOCKED_PREFIXES.length; i++) {
    if (lower.startsWith(BLOCKED_PREFIXES[i])) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }
  }
  if (BLOCKED_EXACT.has(lower)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }

  const safeRel = path.normalize(normalized).replace(/^([/\\])+/, '');
  const fullPath = path.resolve(ROOT_DIR, safeRel);
  if (!fullPath.startsWith(ROOT_DIR + path.sep) && fullPath !== ROOT_DIR) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  fs.stat(fullPath, function (err, stats) {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    fs.readFile(fullPath, function (readErr, buf) {
      if (readErr) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Internal Server Error');
        return;
      }
      res.writeHead(200, {
        'Content-Type': contentType,
        'Content-Length': buf.length,
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'SAMEORIGIN',
        'Referrer-Policy': 'strict-origin-when-cross-origin'
      });
      res.end(buf);
    });
  });
}

function createServer() {
  return http.createServer(function (req, res) {
    const parsedUrl = new URL(req.url || '/', 'http://localhost');
    const pathname = decodeURIComponent(parsedUrl.pathname);

    if (pathname === '/healthz') {
      return sendJson(res, 200, { ok: true, status: 'healthy', time: new Date().toISOString() });
    }
    if (pathname === '/api' || pathname === '/api/') {
      return handleApiRequest(req, res);
    }
    return serveStaticFile(req, res, pathname);
  });
}

if (require.main === module) {
  const port = parseInt(process.env.PORT || '8080', 10) || 8080;
  const host = process.env.HOST || '0.0.0.0';
  const server = createServer();
  server.listen(port, host, function () {
    console.log('SKSSF Athippaly Unit Kuri Server listening on http://' + host + ':' + port);
  });
}

module.exports = {
  createServer: createServer,
  handleApiRequest: handleApiRequest
};
