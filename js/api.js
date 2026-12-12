/**
 * SKSSF ATHIPPALY UNIT – ഒരു വർഷത്തെ കുറി
 * Unified API Client:
 *  - Uses Built-in Browser Admin Dashboard Storage when APPS_SCRIPT_URL is empty
 *  - Uses Google Apps Script Web App when APPS_SCRIPT_URL is configured in js/config.js
 */
(function (global) {
  'use strict';

  const TOKEN_KEY = 'skssf_kuri_admin_token';
  const ADMIN_INFO_KEY = 'skssf_kuri_admin_info';
  const MEMBER_TOKEN_KEY = 'skssf_kuri_member_token';
  const MEMBER_INFO_KEY = 'skssf_kuri_member_info';
  const CUSTOM_URL_KEY = 'skssf_kuri_api_url_override';
  const LOCAL_DB_KEY = 'skssf_athippaly_kuri_db_v1';
  const SYNC_KEY = 'skssf_kuri_last_sync';
  const MUTATION_ACTIONS = new Set([
    'addMember', 'updateMember', 'deleteMember', 'savePayment',
    'runDraw', 'recordManualWinner', 'resetDraw', 'deleteDraw', 'updateSettings'
  ]);
  let syncChannel = null;
  try {
    if (typeof global.BroadcastChannel === 'function') {
      syncChannel = new global.BroadcastChannel('skssf_kuri_sync');
    }
  } catch (e) { syncChannel = null; }
  let staticNoBackend = false;

  function getEndpointUrl() {
    try {
      const params = new URLSearchParams(global.location.search);
      const fromQuery = params.get('api');
      if (fromQuery) return fromQuery.trim();
      const fromSession = global.sessionStorage.getItem(CUSTOM_URL_KEY);
      if (fromSession) return fromSession.trim();
    } catch (e) { /* ignore */ }

    const configured = (global.SK_CONFIG && global.SK_CONFIG.APPS_SCRIPT_URL
      ? global.SK_CONFIG.APPS_SCRIPT_URL.trim()
      : '');
    if (configured) return configured;

    const host = (global.location && global.location.hostname) || '';
    const isGithubPages = host.endsWith('.github.io');
    if (!staticNoBackend && !isGithubPages && global.location && (global.location.protocol === 'http:' || global.location.protocol === 'https:')) {
      return '/api';
    }
    return '';
  }

  function isLocalMode() {
    return !getEndpointUrl();
  }

  function isConfigured() {
    return true; // Always ready (Built-in Admin Dashboard or Google Apps Script)
  }

  function setSessionOverrideUrl(url) {
    if (url && url.trim()) {
      global.sessionStorage.setItem(CUSTOM_URL_KEY, url.trim());
    } else {
      global.sessionStorage.removeItem(CUSTOM_URL_KEY);
    }
  }

  function getToken() {
    try {
      const fromLocal = global.localStorage.getItem(TOKEN_KEY);
      if (fromLocal) return fromLocal;
      const legacy = global.sessionStorage.getItem(TOKEN_KEY);
      if (legacy) {
        try { global.localStorage.setItem(TOKEN_KEY, legacy); } catch (e) {}
        return legacy;
      }
      return '';
    } catch (e) {
      try { return global.sessionStorage.getItem(TOKEN_KEY) || ''; } catch (err) { return ''; }
    }
  }

  function getSavedAdmin() {
    try {
      const raw = global.localStorage.getItem(ADMIN_INFO_KEY) || global.sessionStorage.getItem(ADMIN_INFO_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function setSession(token, adminInfo) {
    try {
      global.localStorage.setItem(TOKEN_KEY, token);
      global.localStorage.setItem(ADMIN_INFO_KEY, JSON.stringify(adminInfo));
    } catch (e) { /* fallback below */ }
    try {
      global.sessionStorage.setItem(TOKEN_KEY, token);
      global.sessionStorage.setItem(ADMIN_INFO_KEY, JSON.stringify(adminInfo));
    } catch (e) { /* ignore */ }
  }

  function clearSession() {
    try {
      global.localStorage.removeItem(TOKEN_KEY);
      global.localStorage.removeItem(ADMIN_INFO_KEY);
    } catch (e) {}
    try {
      global.sessionStorage.removeItem(TOKEN_KEY);
      global.sessionStorage.removeItem(ADMIN_INFO_KEY);
    } catch (e) {}
  }

  function getMemberToken() {
    try { return global.localStorage.getItem(MEMBER_TOKEN_KEY) || ''; } catch (e) { return ''; }
  }

  function getSavedMember() {
    try {
      const raw = global.localStorage.getItem(MEMBER_INFO_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function setMemberSession(token, memberInfo) {
    try {
      global.localStorage.setItem(MEMBER_TOKEN_KEY, token);
      global.localStorage.setItem(MEMBER_INFO_KEY, JSON.stringify(memberInfo));
    } catch (e) {}
  }

  function clearMemberSession() {
    try {
      global.localStorage.removeItem(MEMBER_TOKEN_KEY);
      global.localStorage.removeItem(MEMBER_INFO_KEY);
    } catch (e) {}
  }

  function emitDataSync(reason) {
    const stamp = String(Date.now()) + ':' + String(reason || 'update');
    try { global.localStorage.setItem(SYNC_KEY, stamp); } catch (e) {}
    if (syncChannel) {
      try { syncChannel.postMessage({ type: 'sync', reason: reason || 'update', ts: Date.now() }); } catch (e) {}
    }
  }

  function subscribeDataSync(handler) {
    if (typeof handler !== 'function') return function () {};
    const onStorage = function (e) {
      if (!e || !e.key || e.key === SYNC_KEY || e.key === LOCAL_DB_KEY) {
        handler();
      }
    };
    const onChannel = function () {
      handler();
    };
    global.addEventListener('storage', onStorage);
    if (syncChannel) {
      syncChannel.addEventListener('message', onChannel);
    }
    return function () {
      global.removeEventListener('storage', onStorage);
      if (syncChannel) syncChannel.removeEventListener('message', onChannel);
    };
  }

  /* ==========================================================================
     Built-in Local Admin Dashboard Backend (Zero External Setup Required)
     ========================================================================== */
  function loadLocalDb() {
    const defaultMonths = (global.SK_CONFIG && global.SK_CONFIG.DEFAULT_MONTH_NAMES) || [
      'Month 1', 'Month 2', 'Month 3', 'Month 4', 'Month 5', 'Month 6',
      'Month 7', 'Month 8', 'Month 9', 'Month 10', 'Month 11', 'Month 12',
      'Month 13', 'Month 14', 'Month 15', 'Month 16', 'Month 17'
    ];
    let db = null;
    try {
      const raw = global.localStorage.getItem(LOCAL_DB_KEY);
      if (raw) db = JSON.parse(raw);
    } catch (e) { db = null; }

    if (!db) {
      db = {
        members: [],
        payments: [],
        drawHistory: [],
        admins: [
          {
            adminId: 'ADM-001',
            username: 'admin',
            displayName: 'SKSSF Athippaly Admin',
            password: 'admin123',
            role: 'SUPER_ADMIN',
            active: true,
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
          monthNames: defaultMonths.slice(),
          contactPerson: 'SKSSF Athippaly Unit Committee',
          contactPhone: '+91 00000 00000',
          contactEmail: 'skssfathippaly@gmail.com',
          contactAddress: 'Athippaly, Kerala',
          showPublicMemberStatus: true
        },
        auditLogs: []
      };
      saveLocalDb(db);
    }
    return db;
  }

  function saveLocalDb(db) {
    global.localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(db));
  }

  function nowIST() {
    return new Date().toLocaleString('en-IN', { hour12: true });
  }

  function todayISO() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function addAudit(db, actor, action, entityType, entityId, details) {
    db.auditLogs.push({
      logId: 'LOG-' + Math.random().toString(36).slice(2, 10).toUpperCase(),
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

  function requireLocalAuth(db) {
    const tok = getToken();
    const saved = getSavedAdmin();
    if (!tok || !saved) {
      const err = new Error('അനുമതിയില്ല: ദയവായി വീണ്ടും ലോഗിൻ ചെയ്യുക (Unauthorized).');
      err.code = 401;
      throw err;
    }
    const admin = db.admins.find(function (a) {
      return a.username === saved.username && a.active;
    });
    if (!admin) {
      clearSession();
      const err = new Error('അഡ്മിൻ അക്കൗണ്ട് ലഭ്യമല്ല.');
      err.code = 401;
      throw err;
    }
    return { username: admin.username, displayName: admin.displayName, role: admin.role };
  }

  function buildMonthStatsLocal(db, monthNumber) {
    const m = Number(monthNumber);
    const monthLabel = db.settings.monthNames[m - 1] || ('മാസം ' + m);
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

    history.sort(function (a, b) { return String(b.updatedAt).localeCompare(String(a.updatedAt)); });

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

  function localDispatch(action, payload) {
    const db = loadLocalDb();
    const p = payload || {};

    if (action === 'ping') {
      return { service: 'SKSSF Local Admin Dashboard', timestamp: new Date().toISOString() };
    }

    if (action === 'getPublicSummary') {
      const curM = Number(db.settings.currentMonth || 1);
      const totalM = Math.max(1, Math.min(60, Number(db.settings.totalMonths || 17)));
      const curStats = buildMonthStatsLocal(db, curM);
      const completed = db.drawHistory.filter(function (d) { return d.status === 'COMPLETED'; });
      const sorted = completed.slice().sort(function (a, b) { return b.monthNumber - a.monthNumber; });
      const currentWinner = completed.find(function (d) { return d.monthNumber === curM; }) || null;
      const monthlyOverview = [];
      for (let m = 1; m <= totalM; m++) {
        const ms = buildMonthStatsLocal(db, m);
        const md = completed.find(function (d) { return d.monthNumber === m; }) || null;
        monthlyOverview.push({
          monthNumber: m,
          monthLabel: ms.monthLabel,
          paidCount: ms.paidMembers.length,
          pendingCount: ms.pendingMembers.length,
          totalMembers: db.members.length,
          winner: md ? { winnerName: md.winnerName, winnerMemberId: md.winnerMemberId, drawDateTime: md.drawDateTime } : null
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
        currentWinner: currentWinner,
        latestWinner: sorted[0] || null,
        recentWinners: sorted.slice(0, 6),
        monthlyOverview: monthlyOverview,
        currentMonthStatuses: db.settings.showPublicMemberStatus ? {
          paidMembers: curStats.paidMembers.map(function (x) { return { memberId: x.memberId, name: x.name }; }),
          pendingMembers: curStats.pendingMembers.map(function (x) { return { memberId: x.memberId, name: x.name }; })
        } : { paidMembers: [], pendingMembers: [] }
      };
    }

    if (action === 'getPublicWinners') {
      const completed = db.drawHistory
        .filter(function (d) { return d.status === 'COMPLETED'; })
        .sort(function (a, b) { return b.monthNumber - a.monthNumber; });
      const latestId = completed[0] ? completed[0].drawId : null;
      return {
        settings: db.settings,
        latestWinner: completed[0] || null,
        winners: completed.map(function (d) {
          return Object.assign({}, d, { isLatest: d.drawId === latestId });
        })
      };
    }

    if (action === 'login') {
      const uname = String(p.username || '').trim().toLowerCase();
      const pass = String(p.password || '');
      const admin = db.admins.find(function (a) {
        return a.username.toLowerCase() === uname && a.active && a.password === pass;
      });
      if (!admin) {
        addAudit(db, uname || 'unknown', 'LOGIN_FAILED', 'AUTH', uname, 'Invalid login attempt');
        saveLocalDb(db);
        const err = new Error('Invalid username or password (Default: admin / admin123).');
        err.code = 401;
        throw err;
      }
      const token = 'LOC-' + Math.random().toString(36).slice(2) + Date.now();
      const adminInfo = { username: admin.username, displayName: admin.displayName, role: admin.role };
      admin.lastLoginAt = new Date().toISOString();
      addAudit(db, admin.username, 'LOGIN_SUCCESS', 'AUTH', admin.username, 'Admin logged in');
      saveLocalDb(db);
      setSession(token, adminInfo);
      return { token: token, admin: adminInfo };
    }

    if (action === 'logout') {
      const saved = getSavedAdmin();
      if (saved) {
        addAudit(db, saved.username, 'LOGOUT', 'AUTH', saved.username, 'Admin logged out');
        saveLocalDb(db);
      }
      clearSession();
      return { loggedOut: true };
    }

    if (action === 'verifySession') {
      return { authenticated: true, admin: requireLocalAuth(db) };
    }

    // Protected Admin Endpoints
    const admin = requireLocalAuth(db);

    if (action === 'getAdminDashboard') {
      const activeMonth = Number(db.settings.currentMonth || 1);
      const selectedMonth = Number(p.monthNumber || activeMonth);
      const activeStats = buildMonthStatsLocal(db, activeMonth);
      const selectedStats = selectedMonth === activeMonth ? activeStats : buildMonthStatsLocal(db, selectedMonth);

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
        cumulativePending += buildMonthStatsLocal(db, m).pendingMembers.length;
      }

      const completedDraws = db.drawHistory.filter(function (d) { return d.status === 'COMPLETED'; });
      return {
        admin: admin,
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
        auditLogs: db.auditLogs.slice(-100).reverse()
      };
    }

    if (action === 'addMember') {
      const name = String(p.name || '').trim();
      const phone = String(p.phone || '').trim();
      const address = String(p.address || '').trim();
      let memberId = String(p.memberId || '').trim().toUpperCase();

      if (!name) throw new Error('അംഗത്തിന്റെ പേര് നിർബന്ധമാണ്.');
      if (!phone || phone.replace(/\D/g, '').length < 7) throw new Error('സാധുവായ ഫോൺ നമ്പർ നൽകുക.');

      if (!memberId) {
        let maxN = 0;
        db.members.concat(db.drawHistory).forEach(function (item) {
          const match = String(item.memberId || item.winnerMemberId || '').match(/(\d+)$/);
          if (match) maxN = Math.max(maxN, parseInt(match[1], 10));
        });
        memberId = 'SK-' + String(maxN + 1).padStart(3, '0');
      }

      if (db.members.some(function (m) { return m.memberId === memberId; })) {
        throw new Error('ഈ അംഗത്വ നമ്പർ (' + memberId + ') ഇതിനകം നിലവിലുണ്ട്.');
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
      saveLocalDb(db);
      return { member: member };
    }

    if (action === 'updateMember') {
      const memberId = String(p.memberId || '').trim().toUpperCase();
      const m = db.members.find(function (x) { return x.memberId === memberId; });
      if (!m) throw new Error('അംഗത്തെ കണ്ടെത്തിയില്ല.');
      m.name = String(p.name || '').trim();
      m.phone = String(p.phone || '').trim();
      m.address = String(p.address || '').trim();
      m.updatedAt = new Date().toISOString();
      addAudit(db, admin.username, 'MEMBER_UPDATE', 'MEMBER', memberId, 'Updated member: ' + m.name);
      saveLocalDb(db);
      return { member: m };
    }

    if (action === 'deleteMember') {
      const memberId = String(p.memberId || '').trim().toUpperCase();
      const idx = db.members.findIndex(function (x) { return x.memberId === memberId; });
      if (idx === -1) throw new Error('അംഗത്തെ കണ്ടെത്തിയില്ല.');
      const removed = db.members.splice(idx, 1)[0];
      db.payments = db.payments.filter(function (pay) { return pay.memberId !== memberId; });
      addAudit(db, admin.username, 'MEMBER_DELETE', 'MEMBER', memberId, 'Deleted member: ' + removed.name);
      saveLocalDb(db);
      return { deletedMemberId: memberId };
    }

    if (action === 'getMonthPayments') {
      return buildMonthStatsLocal(db, p.monthNumber || 1);
    }

    if (action === 'savePayment') {
      const m = Number(p.monthNumber);
      const memberId = String(p.memberId || '').trim().toUpperCase();
      const status = String(p.status || 'PENDING').toUpperCase();
      const amount = Number(p.amount || 0);
      const paymentDate = status === 'PAID' ? (p.paymentDate || todayISO()) : (p.paymentDate || '');
      const reference = String(p.reference || '').trim();
      const monthLabel = db.settings.monthNames[m - 1] || ('മാസം ' + m);

      let rec = db.payments.find(function (x) { return Number(x.monthNumber) === m && x.memberId === memberId; });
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
      saveLocalDb(db);
      return buildMonthStatsLocal(db, m);
    }

    if (action === 'runDraw') {
      const m = Number(p.monthNumber);
      const rule = String(p.eligibilityRule || db.settings.drawEligibilityRule || 'PAID_ONLY').toUpperCase();
      const existing = db.drawHistory.find(function (d) { return d.monthNumber === m && d.status === 'COMPLETED'; });
      if (existing) throw new Error('ഈ മാസത്തെ നറുക്കെടുപ്പ് ഇതിനകം പൂർത്തിയായി.');

      const ms = buildMonthStatsLocal(db, m);
      const pastWinnerIds = {};
      db.drawHistory.forEach(function (d) {
        if (d.status === 'COMPLETED') pastWinnerIds[d.winnerMemberId] = true;
      });
      const basePool = rule === 'PAID_ONLY' ? ms.paidMembers : db.members;
      const eligible = basePool.filter(function (mem) { return !pastWinnerIds[mem.memberId]; });
      if (eligible.length === 0) throw new Error('മുൻ മാസങ്ങളിൽ വിജയിച്ചവരെ ഒഴിവാക്കിയ ശേഷം നറുക്കെടുപ്പിന് യോഗ്യരായ അംഗങ്ങളില്ല.');

      const winner = eligible[Math.floor(Math.random() * eligible.length)];
      const drawRecord = {
        drawId: 'DRAW-M' + String(m).padStart(2, '0') + '-' + Math.random().toString(36).slice(2, 8).toUpperCase(),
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
      saveLocalDb(db);
      return {
        drawRecord: drawRecord,
        eligibleMembers: eligible.map(function (x) { return { memberId: x.memberId, name: x.name }; })
      };
    }

    if (action === 'recordManualWinner') {
      const m = Number(p.monthNumber);
      const winnerMemberId = String(p.winnerMemberId || '').trim().toUpperCase();
      const existing = db.drawHistory.find(function (d) { return d.monthNumber === m && d.status === 'COMPLETED'; });
      if (existing) throw new Error('ഈ മാസത്തെ നറുക്കെടുപ്പ് ഇതിനകം രേഖപ്പെടുത്തിയിട്ടുണ്ട്.');

      const winner = db.members.find(function (x) { return x.memberId === winnerMemberId; });
      if (!winner) throw new Error('Selected member not found.');

      const pastWinnerMap = {};
      db.drawHistory.forEach(function (d) {
        if (d.status === 'COMPLETED' && Number(d.monthNumber) !== m) {
          pastWinnerMap[String(d.winnerMemberId || '').trim().toUpperCase()] = d;
        }
      });
      if (pastWinnerMap[winnerMemberId]) {
        throw new Error(winner.name + ' already won a previous draw and cannot participate again.');
      }

      const ms = buildMonthStatsLocal(db, m);
      const drawRecord = {
        drawId: 'DRAW-M' + String(m).padStart(2, '0') + '-' + Math.random().toString(36).slice(2, 8).toUpperCase(),
        monthNumber: m,
        monthLabel: ms.monthLabel,
        winnerMemberId: winner.memberId,
        winnerName: winner.name,
        drawDateTime: String(p.drawDateTime || '').trim() || nowIST(),
        eligibilityRule: 'MANUAL_ENTRY',
        eligibleCount: db.members.length,
        conductedBy: admin.username,
        status: 'COMPLETED',
        resetBy: '',
        resetAt: '',
        resetReason: ''
      };
      db.drawHistory.push(drawRecord);
      addAudit(db, admin.username, 'DRAW_MANUAL_ENTRY', 'DRAW', drawRecord.drawId, ms.monthLabel + ' Manual Winner: ' + winner.name + ' (' + winner.memberId + ')');
      saveLocalDb(db);
      return { drawRecord: drawRecord };
    }

    if (action === 'resetDraw') {
      const m = Number(p.monthNumber);
      const reason = String(p.reason || '').trim();
      if (reason.length < 5) throw new Error('കുറഞ്ഞത് 5 അക്ഷരങ്ങളുള്ള കാരണം നൽകുക.');
      const active = db.drawHistory.find(function (d) { return d.monthNumber === m && d.status === 'COMPLETED'; });
      if (!active) throw new Error('റീസെറ്റ് ചെയ്യാൻ നറുക്കെടുപ്പ് കണ്ടെത്തിയില്ല.');
      active.status = 'RESET';
      active.resetBy = admin.username;
      active.resetAt = nowIST();
      active.resetReason = reason;
      addAudit(db, admin.username, 'DRAW_RESET', 'DRAW', active.drawId, 'Reset draw for ' + active.monthLabel + ': ' + reason);
      saveLocalDb(db);
      return { resetDrawId: active.drawId };
    }

    if (action === 'deleteDraw') {
      const drawId = String(p.drawId || '').trim();
      const idx = db.drawHistory.findIndex(function (d) { return d.drawId === drawId; });
      if (idx === -1) throw new Error('നറുക്കെടുപ്പ് രേഖ കണ്ടെത്തിയില്ല.');
      const removed = db.drawHistory.splice(idx, 1)[0];
      addAudit(db, admin.username, 'DRAW_DELETED', 'DRAW', drawId, 'Deleted draw record: ' + removed.monthLabel + ' - ' + removed.winnerName + ' (' + removed.winnerMemberId + ')');
      saveLocalDb(db);
      return { deletedDrawId: drawId };
    }

    if (action === 'getMonthlyReport') {
      const m = Number(p.monthNumber || 1);
      const ms = buildMonthStatsLocal(db, m);
      const winner = db.drawHistory.find(function (d) { return d.monthNumber === m && d.status === 'COMPLETED'; }) || null;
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
      const incoming = p.settings || {};
      if (incoming.totalMonths !== undefined) {
        const tm = Math.max(1, Math.min(60, parseInt(incoming.totalMonths, 10) || 12));
        incoming.totalMonths = tm;
        const names = Array.isArray(incoming.monthNames) ? incoming.monthNames.slice(0, tm) : (db.settings.monthNames || []).slice(0, tm);
        while (names.length < tm) names.push('മാസം ' + (names.length + 1));
        incoming.monthNames = names;
        if (Number(incoming.currentMonth || db.settings.currentMonth) > tm) {
          incoming.currentMonth = tm;
        }
      }
      Object.assign(db.settings, incoming);
      addAudit(db, admin.username, 'SETTINGS_UPDATED', 'SETTINGS', 'CONFIG', 'Updated Kuri settings');
      saveLocalDb(db);
      return { updated: true };
    }

    if (action === 'changePassword') {
      const cur = String(p.currentPassword || '');
      const next = String(p.newPassword || '');
      if (next.length < 8) throw new Error('പുതിയ പാസ്‌വേഡിന് കുറഞ്ഞത് 8 അക്ഷരങ്ങൾ വേണം.');
      const dbAdmin = db.admins.find(function (a) { return a.username === admin.username; });
      if (!dbAdmin || dbAdmin.password !== cur) throw new Error('നിലവിലെ പാസ്‌വേഡ് ശരിയല്ല.');
      dbAdmin.password = next;
      addAudit(db, admin.username, 'PASSWORD_CHANGED', 'AUTH', admin.username, 'Admin changed password');
      saveLocalDb(db);
      return { updated: true };
    }

    throw new Error('Unsupported action: ' + action);
  }

  /* ==========================================================================
     Remote Backend Client (/api Node.js / Vercel or Google Apps Script URL)
     ========================================================================== */
  async function requestGet(action) {
    const baseUrl = getEndpointUrl();
    if (!baseUrl) return localDispatch(action, {});
    const sep = baseUrl.indexOf('?') === -1 ? '?' : '&';
    const url = baseUrl + sep + 'action=' + encodeURIComponent(action) + '&_t=' + Date.now();
    const response = await fetch(url, { method: 'GET', cache: 'no-store', redirect: 'follow' });
    if (baseUrl === '/api' && !isJsonContent(response)) {
      staticNoBackend = true;
      return localDispatch(action, {});
    }
    return parseApiResponse(response);
  }

  async function requestPost(action, payload) {
    const baseUrl = getEndpointUrl();
    if (!baseUrl) {
      const localRes = localDispatch(action, payload);
      if (MUTATION_ACTIONS.has(action)) emitDataSync(action);
      return localRes;
    }
    const body = Object.assign({}, payload || {}, { action: action });
    const token = getToken();
    if (token && !body.token) body.token = token;

    const isSameOriginApi = baseUrl === '/api';
    const response = await fetch(baseUrl, {
      method: 'POST',
      cache: 'no-store',
      redirect: 'follow',
      headers: { 'Content-Type': isSameOriginApi ? 'application/json;charset=utf-8' : 'text/plain;charset=utf-8' },
      body: JSON.stringify(body)
    });
    if (isSameOriginApi && !isJsonContent(response)) {
      staticNoBackend = true;
      const fallbackRes = localDispatch(action, payload);
      if (MUTATION_ACTIONS.has(action)) emitDataSync(action);
      return fallbackRes;
    }
    const parsed = await parseApiResponse(response);
    if (MUTATION_ACTIONS.has(action)) emitDataSync(action);
    return parsed;
  }

  function isJsonContent(response) {
    const ct = (response.headers && response.headers.get('content-type')) || '';
    return ct.toLowerCase().indexOf('application/json') !== -1;
  }

  async function parseApiResponse(response) {
    const text = await response.text();
    let json;
    try { json = JSON.parse(text); } catch (e) {
      throw new Error('ബാക്കെൻഡ് സെർവറിൽ നിന്ന് അസാധുവായ മറുപടി ലഭിച്ചു.');
    }
    if (!json || json.ok !== true) {
      const err = new Error((json && json.error) || 'അഭ്യർത്ഥന പരാജയപ്പെട്ടു.');
      err.code = (json && json.code) || response.status || 400;
      if (err.code === 401) clearSession();
      throw err;
    }
    return json.data;
  }

  global.SKApi = {
    isConfigured: isConfigured,
    isLocalMode: isLocalMode,
    getEndpointUrl: getEndpointUrl,
    setSessionOverrideUrl: setSessionOverrideUrl,
    getToken: getToken,
    getSavedAdmin: getSavedAdmin,
    setSession: setSession,
    clearSession: clearSession,
    subscribeDataSync: subscribeDataSync,

    getPublicSummary: function () { return requestGet('getPublicSummary'); },
    getPublicWinners: function () { return requestGet('getPublicWinners'); },
    ping: function () { return requestGet('ping'); },

    login: async function (username, password) {
      const data = await requestPost('login', { username: username, password: password });
      setSession(data.token, data.admin);
      return data;
    },
    logout: async function () {
      try { if (getToken()) await requestPost('logout', {}); } finally { clearSession(); }
    },
    verifySession: function () { return requestPost('verifySession', {}); },

    getAdminDashboard: function (monthNumber) { return requestPost('getAdminDashboard', { monthNumber: monthNumber }); },
    addMember: function (member) { return requestPost('addMember', member); },
    updateMember: function (member) { return requestPost('updateMember', member); },
    deleteMember: function (memberId) { return requestPost('deleteMember', { memberId: memberId }); },
    getMonthPayments: function (monthNumber) { return requestPost('getMonthPayments', { monthNumber: monthNumber }); },
    savePayment: function (payment) { return requestPost('savePayment', payment); },
    runDraw: function (monthNumber, eligibilityRule) { return requestPost('runDraw', { monthNumber: monthNumber, eligibilityRule: eligibilityRule }); },
    recordManualWinner: function (monthNumber, winnerMemberId, drawDateTime) {
      return requestPost('recordManualWinner', {
        monthNumber: monthNumber,
        winnerMemberId: winnerMemberId,
        drawDateTime: drawDateTime
      });
    },
    resetDraw: function (monthNumber, reason) { return requestPost('resetDraw', { monthNumber: monthNumber, reason: reason }); },
    deleteDraw: function (drawId) { return requestPost('deleteDraw', { drawId: drawId }); },
    getMonthlyReport: function (monthNumber) { return requestPost('getMonthlyReport', { monthNumber: monthNumber }); },
    updateSettings: function (settings) { return requestPost('updateSettings', { settings: settings }); },
    changePassword: async function (currentPassword, newPassword) {
      const res = await requestPost('changePassword', { currentPassword: currentPassword, newPassword: newPassword });
      if (res && res.token) {
        setSession(res.token, getSavedAdmin() || { username: 'admin', displayName: 'Admin', role: 'SUPER_ADMIN' });
      }
      return res;
    },
    verifyMemberPayment: function (requestId, decision, note) {
      return requestPost('verifyMemberPayment', { requestId: requestId, decision: decision, note: note || '' });
    },

    getMemberToken: getMemberToken,
    getSavedMember: getSavedMember,
    clearMemberSession: clearMemberSession,
    memberLogin: async function (phone) {
      const data = await requestPost('memberLogin', { phone: phone });
      setMemberSession(data.token, data.member);
      return data;
    },
    memberLogout: async function () {
      try {
        const mt = getMemberToken();
        if (mt) await requestPost('memberLogout', { token: mt });
      } finally {
        clearMemberSession();
      }
    },
    getMemberDashboard: function () {
      return requestPost('getMemberDashboard', { token: getMemberToken() });
    },
    submitMemberUpiPayment: function (payload) {
      return requestPost('submitMemberUpiPayment', Object.assign({}, payload || {}, { token: getMemberToken() }));
    }
  };
})(window);
