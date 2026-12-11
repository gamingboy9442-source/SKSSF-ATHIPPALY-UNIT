/**
 * SKSSF ATHIPPALY UNIT - ഒരു വർഷത്തെ കുറി
 * Google Apps Script Backend API (Code.gs)
 *
 * Deployed as a Web App (Execute as: Me, Who has access: Anyone).
 * Uses Google Sheets as the persistent 6-sheet database.
 */

const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
const MAX_LOGIN_ATTEMPTS = 5;
const LOGIN_LOCKOUT_MS = 5 * 60 * 1000; // 5 minutes
const PASSWORD_HASH_ROUNDS = 1200;

/**
 * HTTP GET handler for public endpoints & health checks.
 */
function doGet(e) {
  try {
    const params = (e && e.parameter) ? e.parameter : {};
    const action = String(params.action || 'ping').trim();

    if (action === 'ping') {
      return jsonResponse_({
        ok: true,
        service: 'SKSSF Athippaly Unit - Oru Varshathe Kuri API',
        timestamp: new Date().toISOString()
      });
    }
    if (action === 'getPublicSummary') {
      return jsonResponse_({ ok: true, data: handleGetPublicSummary_() });
    }
    if (action === 'getPublicWinners') {
      return jsonResponse_({ ok: true, data: handleGetPublicWinners_() });
    }

    return jsonResponse_({ ok: false, error: 'Unknown GET action: ' + action });
  } catch (err) {
    return jsonResponse_({ ok: false, error: err.message || 'Server error' });
  }
}

/**
 * HTTP POST handler for auth, public/admin queries, and all mutations.
 * Accepts text/plain or application/json bodies to support CORS without preflight.
 */
function doPost(e) {
  try {
    const rawBody = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const payload = JSON.parse(rawBody);
    const action = String(payload.action || '').trim();

    if (!action) {
      return jsonResponse_({ ok: false, error: 'Missing action parameter' });
    }

    const handlers = {
      // Auth & public
      ping: function () { return { service: 'SKSSF Kuri API', timestamp: new Date().toISOString() }; },
      getPublicSummary: function () { return handleGetPublicSummary_(); },
      getPublicWinners: function () { return handleGetPublicWinners_(); },
      login: function (p) { return withScriptLock_(function () { return handleLogin_(p); }); },
      logout: function (p) { return handleLogout_(p); },
      verifySession: function (p) {
        const admin = requireAuth_(p);
        return { authenticated: true, admin: admin };
      },

      // Admin protected operations
      getAdminDashboard: function (p) {
        const admin = requireAuth_(p);
        return handleGetAdminDashboard_(p, admin);
      },
      addMember: function (p) {
        const admin = requireAuth_(p);
        return withScriptLock_(function () { return handleAddMember_(p, admin); });
      },
      updateMember: function (p) {
        const admin = requireAuth_(p);
        return withScriptLock_(function () { return handleUpdateMember_(p, admin); });
      },
      deleteMember: function (p) {
        const admin = requireAuth_(p);
        return withScriptLock_(function () { return handleDeleteMember_(p, admin); });
      },
      getMonthPayments: function (p) {
        requireAuth_(p);
        return handleGetMonthPayments_(p);
      },
      savePayment: function (p) {
        const admin = requireAuth_(p);
        return withScriptLock_(function () { return handleSavePayment_(p, admin); });
      },
      runDraw: function (p) {
        const admin = requireAuth_(p);
        return withScriptLock_(function () { return handleRunDraw_(p, admin); });
      },
      recordManualWinner: function (p) {
        const admin = requireAuth_(p);
        return withScriptLock_(function () { return handleRecordManualWinner_(p, admin); });
      },
      resetDraw: function (p) {
        const admin = requireAuth_(p);
        return withScriptLock_(function () { return handleResetDraw_(p, admin); });
      },
      deleteDraw: function (p) {
        const admin = requireAuth_(p);
        return withScriptLock_(function () { return handleDeleteDraw_(p, admin); });
      },
      getMonthlyReport: function (p) {
        requireAuth_(p);
        return handleGetMonthlyReport_(p);
      },
      updateSettings: function (p) {
        const admin = requireAuth_(p);
        return withScriptLock_(function () { return handleUpdateSettings_(p, admin); });
      },
      changePassword: function (p) {
        const admin = requireAuth_(p);
        return withScriptLock_(function () { return handleChangePassword_(p, admin); });
      }
    };

    const handler = handlers[action];
    if (!handler) {
      return jsonResponse_({ ok: false, error: 'Unsupported action: ' + action });
    }

    const result = handler(payload);
    return jsonResponse_({ ok: true, data: result });
  } catch (err) {
    const code = err.code || 400;
    return jsonResponse_({
      ok: false,
      code: code,
      error: err.message || 'Operation failed'
    });
  }
}

/* ==========================================================================
   Public Data Handlers (Strictly Privacy-Filtered)
   ========================================================================== */

function handleGetPublicSummary_() {
  const settings = getSettingsMap_();
  const members = readSheetObjects_('Members').filter(isActiveMember_);
  const payments = readSheetObjects_('Payments');
  const completedDraws = getCompletedDraws_();
  const currentMonth = clampMonth_(settings.currentMonth || 1);
  const monthNames = parseMonthNames_(settings.monthNames);
  const showPublicMemberStatus = String(settings.showPublicMemberStatus || 'TRUE').toUpperCase() === 'TRUE';

  const currentMonthView = buildMonthPaymentStats_(members, payments, currentMonth);
  const currentWinner = completedDraws.find(function (d) {
    return Number(d.monthNumber) === currentMonth;
  }) || null;

  const sortedDraws = sortDrawsNewestFirst_(completedDraws);
  const latestWinner = sortedDraws.length > 0 ? sortedDraws[0] : null;

  const monthlyOverview = [];
  for (let m = 1; m <= 12; m++) {
    const mStats = buildMonthPaymentStats_(members, payments, m);
    const mDraw = completedDraws.find(function (d) { return Number(d.monthNumber) === m; }) || null;
    monthlyOverview.push({
      monthNumber: m,
      monthLabel: monthNames[m - 1],
      paidCount: mStats.paidMembers.length,
      pendingCount: mStats.pendingMembers.length,
      totalMembers: members.length,
      winner: mDraw ? {
        winnerName: mDraw.winnerName,
        winnerMemberId: mDraw.winnerMemberId,
        drawDateTime: mDraw.drawDateTime
      } : null
    });
  }

  return {
    settings: buildPublicSettings_(settings, monthNames, currentMonth),
    stats: {
      totalMembers: members.length,
      currentMonth: currentMonth,
      currentMonthLabel: monthNames[currentMonth - 1],
      paidCount: currentMonthView.paidMembers.length,
      pendingCount: currentMonthView.pendingMembers.length,
      drawsCompleted: completedDraws.length,
      totalMonths: 12
    },
    currentWinner: currentWinner ? sanitizePublicWinner_(currentWinner) : null,
    latestWinner: latestWinner ? sanitizePublicWinner_(latestWinner) : null,
    recentWinners: sortedDraws.slice(0, 6).map(sanitizePublicWinner_),
    monthlyOverview: monthlyOverview,
    currentMonthStatuses: showPublicMemberStatus ? {
      paidMembers: currentMonthView.paidMembers.map(function (m) {
        return { memberId: m.memberId, name: m.name };
      }),
      pendingMembers: currentMonthView.pendingMembers.map(function (m) {
        return { memberId: m.memberId, name: m.name };
      })
    } : { paidMembers: [], pendingMembers: [] }
  };
}

function handleGetPublicWinners_() {
  const settings = getSettingsMap_();
  const monthNames = parseMonthNames_(settings.monthNames);
  const currentMonth = clampMonth_(settings.currentMonth || 1);
  const completedDraws = sortDrawsNewestFirst_(getCompletedDraws_());
  const latestId = completedDraws.length > 0 ? completedDraws[0].drawId : null;

  return {
    settings: buildPublicSettings_(settings, monthNames, currentMonth),
    latestWinner: completedDraws.length > 0 ? sanitizePublicWinner_(completedDraws[0]) : null,
    winners: completedDraws.map(function (d) {
      const clean = sanitizePublicWinner_(d);
      clean.isLatest = d.drawId === latestId;
      return clean;
    })
  };
}

function buildPublicSettings_(settings, monthNames, currentMonth) {
  return {
    kuriTitle: settings.kuriTitle || 'ഒരു വർഷത്തെ കുറി',
    organizationName: settings.organizationName || 'SKSSF ATHIPPALY UNIT',
    kuriYear: settings.kuriYear || '2026-2027',
    monthlyAmount: Number(settings.monthlyAmount || 1000),
    currentMonth: currentMonth,
    monthNames: monthNames,
    drawEligibilityRule: settings.drawEligibilityRule || 'PAID_ONLY',
    contactPerson: settings.contactPerson || '',
    contactPhone: settings.contactPhone || '',
    contactEmail: settings.contactEmail || '',
    contactAddress: settings.contactAddress || '',
    showPublicMemberStatus: String(settings.showPublicMemberStatus || 'TRUE').toUpperCase() === 'TRUE'
  };
}

function sanitizePublicWinner_(draw) {
  return {
    drawId: draw.drawId,
    monthNumber: Number(draw.monthNumber),
    monthLabel: draw.monthLabel,
    winnerMemberId: String(draw.winnerMemberId),
    winnerName: draw.winnerName,
    drawDateTime: draw.drawDateTime,
    eligibilityRule: draw.eligibilityRule,
    eligibleCount: Number(draw.eligibleCount || 0)
  };
}

/* ==========================================================================
   Authentication & Session Security
   ========================================================================== */

function handleLogin_(payload) {
  const username = String(payload.username || '').trim().toLowerCase();
  const password = String(payload.password || '');

  if (!username || !password) {
    throw createError_('യൂസർനെയിമും പാസ്‌വേഡും നൽകുക (Username and password required).', 400);
  }

  const props = PropertiesService.getScriptProperties();
  const failKey = 'LOGIN_FAIL_' + username;
  const failRecordRaw = props.getProperty(failKey);
  const nowMs = Date.now();

  if (failRecordRaw) {
    const failRecord = JSON.parse(failRecordRaw);
    if (failRecord.lockedUntil && nowMs < failRecord.lockedUntil) {
      const waitMin = Math.ceil((failRecord.lockedUntil - nowMs) / 60000);
      throw createError_(
        'നിരവധി തെറ്റായ ശ്രമങ്ങൾ കാരണം താൽക്കാലികമായി തടഞ്ഞിരിക്കുന്നു. ' + waitMin + ' മിനിറ്റിന് ശേഷം ശ്രമിക്കുക.',
        429
      );
    }
  }

  const admins = readSheetObjects_('Admins');
  const admin = admins.find(function (a) {
    return String(a.username || '').trim().toLowerCase() === username;
  });

  const valid = admin &&
    String(admin.active).toUpperCase() === 'TRUE' &&
    constantTimeEqual_(hashPassword_(password, String(admin.salt)), String(admin.passwordHash));

  if (!valid) {
    const prev = failRecordRaw ? JSON.parse(failRecordRaw) : { count: 0, lockedUntil: 0 };
    const nextCount = (prev.lockedUntil && nowMs >= prev.lockedUntil) ? 1 : (prev.count + 1);
    const lockedUntil = nextCount >= MAX_LOGIN_ATTEMPTS ? (nowMs + LOGIN_LOCKOUT_MS) : 0;
    props.setProperty(failKey, JSON.stringify({ count: nextCount, lockedUntil: lockedUntil }));
    logAudit_(username, lockedUntil ? 'LOGIN_LOCKED' : 'LOGIN_FAILED', 'AUTH', username, 'Invalid admin login attempt');
    throw createError_('തെറ്റായ യൂസർനെയിം അല്ലെങ്കിൽ പാസ്‌വേഡ് (Invalid credentials).', 401);
  }

  props.deleteProperty(failKey);
  pruneExpiredSessions_(props, nowMs);

  const rawToken = generateRandomHex_(32) + '-' + Utilities.getUuid();
  const tokenHash = sha256Hex_(rawToken);
  const expiresAt = nowMs + SESSION_TTL_MS;

  const sessionObj = {
    username: String(admin.username).trim().toLowerCase(),
    displayName: admin.displayName || admin.username,
    role: admin.role || 'ADMIN',
    expiresAt: expiresAt
  };
  props.setProperty('SESSION_' + tokenHash, JSON.stringify(sessionObj));

  updateSheetRow_(getSheet_('Admins'), admin._rowIndex, SHEET_SCHEMAS.Admins, {
    lastLoginAt: new Date(nowMs).toISOString()
  });

  logAudit_(sessionObj.username, 'LOGIN_SUCCESS', 'AUTH', sessionObj.username, 'Admin logged in');

  return {
    token: rawToken,
    expiresAt: new Date(expiresAt).toISOString(),
    admin: {
      username: sessionObj.username,
      displayName: sessionObj.displayName,
      role: sessionObj.role
    }
  };
}

function handleLogout_(payload) {
  const token = String(payload.token || '').trim();
  if (token) {
    const props = PropertiesService.getScriptProperties();
    const key = 'SESSION_' + sha256Hex_(token);
    const raw = props.getProperty(key);
    if (raw) {
      const sess = JSON.parse(raw);
      props.deleteProperty(key);
      logAudit_(sess.username, 'LOGOUT', 'AUTH', sess.username, 'Admin logged out');
    }
  }
  return { loggedOut: true };
}

function requireAuth_(payload) {
  const token = String((payload && payload.token) || '').trim();
  if (!token) {
    throw createError_('അനുമതിയില്ല: ദയവായി വീണ്ടും ലോഗിൻ ചെയ്യുക (Unauthorized).', 401);
  }

  const props = PropertiesService.getScriptProperties();
  const key = 'SESSION_' + sha256Hex_(token);
  const raw = props.getProperty(key);
  if (!raw) {
    throw createError_('സെഷൻ കാലഹരണപ്പെട്ടു. ദയവായി വീണ്ടും ലോഗിൻ ചെയ്യുക (Session expired).', 401);
  }

  const session = JSON.parse(raw);
  if (!session.expiresAt || Date.now() > session.expiresAt) {
    props.deleteProperty(key);
    throw createError_('സെഷൻ സമയം അവസാനിച്ചു. വീണ്ടും ലോഗിൻ ചെയ്യുക.', 401);
  }

  const admins = readSheetObjects_('Admins');
  const dbAdmin = admins.find(function (a) {
    return String(a.username).trim().toLowerCase() === session.username &&
      String(a.active).toUpperCase() === 'TRUE';
  });
  if (!dbAdmin) {
    props.deleteProperty(key);
    throw createError_('അഡ്മിൻ അക്കൗണ്ട് നിർജീവമാണ്.', 401);
  }

  return {
    username: session.username,
    displayName: dbAdmin.displayName || session.displayName,
    role: dbAdmin.role || session.role
  };
}

function handleChangePassword_(payload, admin) {
  const currentPassword = String(payload.currentPassword || '');
  const newPassword = String(payload.newPassword || '');

  if (newPassword.length < 8) {
    throw createError_('പുതിയ പാസ്‌വേഡിന് കുറഞ്ഞത് 8 അക്ഷരങ്ങൾ ഉണ്ടായിരിക്കണം.', 400);
  }

  const admins = readSheetObjects_('Admins');
  const dbAdmin = admins.find(function (a) {
    return String(a.username).trim().toLowerCase() === admin.username;
  });
  if (!dbAdmin || !constantTimeEqual_(hashPassword_(currentPassword, String(dbAdmin.salt)), String(dbAdmin.passwordHash))) {
    throw createError_('നിലവിലെ പാസ്‌വേഡ് ശരിയല്ല (Current password incorrect).', 401);
  }

  const newSalt = generateRandomHex_(32);
  const newHash = hashPassword_(newPassword, newSalt);
  updateSheetRow_(getSheet_('Admins'), dbAdmin._rowIndex, SHEET_SCHEMAS.Admins, {
    salt: newSalt,
    passwordHash: newHash
  });

  logAudit_(admin.username, 'PASSWORD_CHANGED', 'AUTH', admin.username, 'Admin changed password');
  return { updated: true };
}

/* ==========================================================================
   Admin Dashboard & Members CRUD
   ========================================================================== */

function handleGetAdminDashboard_(payload, admin) {
  const settings = getSettingsMap_();
  const monthNames = parseMonthNames_(settings.monthNames);
  const activeMonth = clampMonth_(settings.currentMonth || 1);
  const selectedMonth = clampMonth_(payload.monthNumber || activeMonth);
  const members = readSheetObjects_('Members').filter(isActiveMember_).map(sanitizeMember_);
  const payments = readSheetObjects_('Payments');
  const allDraws = readSheetObjects_('DrawHistory');
  const completedDraws = allDraws.filter(isCompletedDraw_);

  const activeMemberIds = {};
  members.forEach(function (m) { activeMemberIds[m.memberId] = true; });

  let totalCollectedAmount = 0;
  let totalPaidRecords = 0;
  payments.forEach(function (p) {
    const mId = String(p.memberId || '').trim().toUpperCase();
    if (String(p.status).toUpperCase() === 'PAID' && activeMemberIds[mId]) {
      totalCollectedAmount += Number(p.amount || 0);
      totalPaidRecords += 1;
    }
  });

  const activeMonthView = buildMonthPaymentStats_(members, payments, activeMonth, settings);
  const selectedMonthView = selectedMonth === activeMonth
    ? activeMonthView
    : buildMonthPaymentStats_(members, payments, selectedMonth, settings);

  let cumulativePendingCount = 0;
  for (let m = 1; m <= activeMonth; m++) {
    cumulativePendingCount += buildMonthPaymentStats_(members, payments, m, settings).pendingMembers.length;
  }

  const auditLogs = readSheetObjects_('AuditLogs').slice(-100).reverse();

  return {
    admin: admin,
    settings: buildPublicSettings_(settings, monthNames, activeMonth),
    selectedMonth: selectedMonth,
    kpis: {
      totalMembers: members.length,
      totalCollectedAmount: totalCollectedAmount,
      totalPaidRecords: totalPaidRecords,
      totalPendingCount: cumulativePendingCount,
      currentMonth: activeMonth,
      currentMonthLabel: monthNames[activeMonth - 1],
      currentMonthPaidCount: activeMonthView.paidMembers.length,
      currentMonthPendingCount: activeMonthView.pendingMembers.length,
      currentMonthCollectedAmount: activeMonthView.collectedAmount,
      drawsCompleted: completedDraws.length
    },
    members: members,
    monthPayments: selectedMonthView,
    drawHistory: allDraws.slice().reverse().map(formatDrawRecord_),
    auditLogs: auditLogs
  };
}

function handleAddMember_(payload, admin) {
  const name = String(payload.name || '').trim();
  const phone = String(payload.phone || '').trim();
  const address = String(payload.address || '').trim();
  let memberId = String(payload.memberId || '').trim().toUpperCase();

  if (!name) {
    throw createError_('അംഗത്തിന്റെ പേര് നിർബന്ധമാണ് (Member name is required).', 400);
  }
  if (!phone || phone.replace(/\D/g, '').length < 7) {
    throw createError_('സാധുവായ ഫോൺ നമ്പർ നൽകുക (Valid phone number required).', 400);
  }

  const members = readSheetObjects_('Members');
  const draws = readSheetObjects_('DrawHistory');

  if (!memberId) {
    memberId = generateNextMemberId_(members, draws);
  }

  const duplicate = members.find(function (m) {
    return String(m.memberId).trim().toUpperCase() === memberId;
  });
  if (duplicate) {
    throw createError_('ഈ അംഗത്വ നമ്പർ (' + memberId + ') ഇതിനകം നിലവിലുണ്ട്.', 409);
  }

  const now = new Date().toISOString();
  const sheet = getSheet_('Members');
  sheet.appendRow([memberId, name, phone, address, 'ACTIVE', now, now]);

  logAudit_(admin.username, 'MEMBER_ADD', 'MEMBER', memberId, 'Added member: ' + name + ' (' + phone + ')');

  return {
    member: {
      memberId: memberId,
      name: name,
      phone: phone,
      address: address,
      status: 'ACTIVE',
      joinedAt: now,
      updatedAt: now
    }
  };
}

function handleUpdateMember_(payload, admin) {
  const memberId = String(payload.memberId || '').trim().toUpperCase();
  const name = String(payload.name || '').trim();
  const phone = String(payload.phone || '').trim();
  const address = String(payload.address || '').trim();

  if (!memberId || !name) {
    throw createError_('അംഗത്വ നമ്പറും പേരും ആവശ്യമാണ്.', 400);
  }
  if (!phone || phone.replace(/\D/g, '').length < 7) {
    throw createError_('സാധുവായ ഫോൺ നമ്പർ നൽകുക.', 400);
  }

  const members = readSheetObjects_('Members');
  const existing = members.find(function (m) {
    return String(m.memberId).trim().toUpperCase() === memberId;
  });
  if (!existing) {
    throw createError_('അംഗത്തെ കണ്ടെത്തിയില്ല (' + memberId + ').', 404);
  }

  const now = new Date().toISOString();
  updateSheetRow_(getSheet_('Members'), existing._rowIndex, SHEET_SCHEMAS.Members, {
    name: name,
    phone: phone,
    address: address,
    updatedAt: now
  });

  logAudit_(
    admin.username,
    'MEMBER_UPDATE',
    'MEMBER',
    memberId,
    'Updated member from "' + existing.name + '" to "' + name + '"'
  );

  return {
    member: {
      memberId: memberId,
      name: name,
      phone: phone,
      address: address,
      status: existing.status || 'ACTIVE',
      joinedAt: existing.joinedAt,
      updatedAt: now
    }
  };
}

function handleDeleteMember_(payload, admin) {
  const memberId = String(payload.memberId || '').trim().toUpperCase();
  if (!memberId) {
    throw createError_('Member ID required.', 400);
  }

  const members = readSheetObjects_('Members');
  const existing = members.find(function (m) {
    return String(m.memberId).trim().toUpperCase() === memberId;
  });
  if (!existing) {
    throw createError_('അംഗത്തെ കണ്ടെത്തിയില്ല (' + memberId + ').', 404);
  }

  getSheet_('Members').deleteRow(existing._rowIndex);

  // Remove associated payment rows bottom-up so row indices stay valid
  const paymentsSheet = getSheet_('Payments');
  const memberPayments = readSheetObjects_('Payments')
    .filter(function (p) { return String(p.memberId || '').trim().toUpperCase() === memberId; })
    .sort(function (a, b) { return b._rowIndex - a._rowIndex; });
  memberPayments.forEach(function (p) {
    paymentsSheet.deleteRow(p._rowIndex);
  });

  logAudit_(
    admin.username,
    'MEMBER_DELETE',
    'MEMBER',
    memberId,
    'Deleted member: ' + existing.name + ' (Phone: ' + existing.phone + ', removed ' + memberPayments.length + ' payment records)'
  );

  return { deletedMemberId: memberId, removedPayments: memberPayments.length };
}

/* ==========================================================================
   12-Month Payment Management
   ========================================================================== */

function handleGetMonthPayments_(payload) {
  const monthNumber = clampMonth_(payload.monthNumber || 1);
  const settings = getSettingsMap_();
  const members = readSheetObjects_('Members').filter(isActiveMember_).map(sanitizeMember_);
  const payments = readSheetObjects_('Payments');
  return buildMonthPaymentStats_(members, payments, monthNumber, settings);
}

function handleSavePayment_(payload, admin) {
  const monthNumber = clampMonth_(payload.monthNumber);
  const memberId = String(payload.memberId || '').trim().toUpperCase();
  const status = String(payload.status || '').trim().toUpperCase();
  const reference = String(payload.reference || '').trim();
  const settings = getSettingsMap_();
  const monthNames = parseMonthNames_(settings.monthNames);
  const defaultAmount = Number(settings.monthlyAmount || 1000);

  if (status !== 'PAID' && status !== 'PENDING') {
    throw createError_('അടവ് നില PAID അല്ലെങ്കിൽ PENDING ആയിരിക്കണം.', 400);
  }

  const members = readSheetObjects_('Members').filter(isActiveMember_);
  const member = members.find(function (m) {
    return String(m.memberId).trim().toUpperCase() === memberId;
  });
  if (!member) {
    throw createError_('അംഗത്തെ കണ്ടെത്തിയില്ല (' + memberId + ').', 404);
  }

  let amount = Number(payload.amount);
  if (isNaN(amount) || amount < 0) {
    amount = status === 'PAID' ? defaultAmount : 0;
  }
  if (status === 'PENDING' && payload.amount === undefined) {
    amount = 0;
  }

  const paymentDate = status === 'PAID'
    ? (String(payload.paymentDate || '').trim() || formatDateIST_(new Date()))
    : String(payload.paymentDate || '').trim();

  const payments = readSheetObjects_('Payments');
  const existing = payments.find(function (p) {
    return Number(p.monthNumber) === monthNumber &&
      String(p.memberId).trim().toUpperCase() === memberId;
  });

  const now = new Date().toISOString();
  const monthLabel = monthNames[monthNumber - 1];
  const sheet = getSheet_('Payments');

  if (existing) {
    updateSheetRow_(sheet, existing._rowIndex, SHEET_SCHEMAS.Payments, {
      monthLabel: monthLabel,
      status: status,
      amount: amount,
      paymentDate: paymentDate,
      reference: reference,
      updatedBy: admin.username,
      updatedAt: now
    });
  } else {
    const paymentId = 'PAY-M' + String(monthNumber).padStart(2, '0') + '-' + memberId;
    sheet.appendRow([
      paymentId,
      monthNumber,
      monthLabel,
      memberId,
      status,
      amount,
      paymentDate,
      reference,
      admin.username,
      now
    ]);
  }

  logAudit_(
    admin.username,
    'PAYMENT_UPDATE',
    'PAYMENT',
    'M' + monthNumber + '-' + memberId,
    monthLabel + ' | ' + member.name + ' (' + memberId + ') -> ' + status + ' (₹' + amount + ')'
  );

  return buildMonthPaymentStats_(
    members.map(sanitizeMember_),
    readSheetObjects_('Payments'),
    monthNumber,
    settings
  );
}

/* ==========================================================================
   Configurable Monthly Lucky Draw & Audit Protection
   ========================================================================== */

function handleRunDraw_(payload, admin) {
  const monthNumber = clampMonth_(payload.monthNumber);
  const settings = getSettingsMap_();
  const monthNames = parseMonthNames_(settings.monthNames);
  const monthLabel = monthNames[monthNumber - 1];

  const rule = String(payload.eligibilityRule || settings.drawEligibilityRule || 'PAID_ONLY').trim().toUpperCase();
  if (rule !== 'PAID_ONLY' && rule !== 'ALL_MEMBERS') {
    throw createError_('അസാധുവായ നറുക്കെടുപ്പ് നിയമം (Invalid eligibilityRule).', 400);
  }

  // Strictly prevent duplicate draws for the same month unless reset by admin
  const existingDraw = getCompletedDraws_().find(function (d) {
    return Number(d.monthNumber) === monthNumber;
  });
  if (existingDraw) {
    throw createError_(
      monthLabel + ' നറുക്കെടുപ്പ് ഇതിനകം പൂർത്തിയായി (' + existingDraw.winnerName + '). ഡ്യൂപ്ലിക്കേറ്റ് നറുക്കെടുപ്പ് അനുവദനീയമല്ല.',
      409
    );
  }

  const members = readSheetObjects_('Members').filter(isActiveMember_).map(sanitizeMember_);
  if (members.length === 0) {
    throw createError_('നറുക്കെടുപ്പിന് അംഗങ്ങളാരും രജിസ്റ്റർ ചെയ്തിട്ടില്ല.', 400);
  }

  const payments = readSheetObjects_('Payments');
  const monthStats = buildMonthPaymentStats_(members, payments, monthNumber, settings);
  const pastWinnerIds = {};
  getCompletedDraws_().forEach(function (d) {
    pastWinnerIds[String(d.winnerMemberId).trim().toUpperCase()] = true;
  });
  const basePool = rule === 'PAID_ONLY' ? monthStats.paidMembers : members;
  const eligible = basePool.filter(function (m) { return !pastWinnerIds[m.memberId]; });

  if (eligible.length === 0) {
    throw createError_(
      'മുൻ മാസങ്ങളിൽ വിജയിച്ചവരെ ഒഴിവാക്കിയ ശേഷം യോഗ്യരായ അംഗങ്ങളില്ല.',
      400
    );
  }

  // Server-side uniform random selection (cannot be forged or altered by frontend)
  const winnerIndex = secureRandomInt_(eligible.length);
  const winner = eligible[winnerIndex];
  const now = new Date();
  const drawId = 'DRAW-M' + String(monthNumber).padStart(2, '0') + '-' + Utilities.getUuid().slice(0, 8).toUpperCase();
  const drawDateTime = formatDateTimeIST_(now);
  const eligibleIds = eligible.map(function (m) { return m.memberId; }).join(', ');

  getSheet_('DrawHistory').appendRow([
    drawId,
    monthNumber,
    monthLabel,
    winner.memberId,
    winner.name,
    drawDateTime,
    rule,
    eligible.length,
    eligibleIds,
    admin.username,
    'COMPLETED',
    '',
    '',
    ''
  ]);

  logAudit_(
    admin.username,
    'DRAW_EXECUTED',
    'DRAW',
    drawId,
    monthLabel + ' Winner: ' + winner.name + ' (' + winner.memberId + ') | Rule: ' + rule + ' | Pool: ' + eligible.length
  );

  return {
    drawRecord: {
      drawId: drawId,
      monthNumber: monthNumber,
      monthLabel: monthLabel,
      winnerMemberId: winner.memberId,
      winnerName: winner.name,
      drawDateTime: drawDateTime,
      eligibilityRule: rule,
      eligibleCount: eligible.length,
      conductedBy: admin.username,
      status: 'COMPLETED'
    },
    eligibleMembers: eligible.map(function (m) {
      return { memberId: m.memberId, name: m.name };
    })
  };
}

function handleRecordManualWinner_(payload, admin) {
  const monthNumber = clampMonth_(payload.monthNumber);
  const winnerMemberId = String(payload.winnerMemberId || '').trim().toUpperCase();
  const settings = getSettingsMap_();
  const monthNames = parseMonthNames_(settings.monthNames);
  const monthLabel = monthNames[monthNumber - 1];

  const existingDraw = getCompletedDraws_().find(function (d) {
    return Number(d.monthNumber) === monthNumber;
  });
  if (existingDraw) {
    throw createError_(monthLabel + ' നറുക്കെടുപ്പ് ഇതിനകം രേഖപ്പെടുത്തിയിട്ടുണ്ട് (' + existingDraw.winnerName + ').', 409);
  }

  const members = readSheetObjects_('Members').filter(isActiveMember_).map(sanitizeMember_);
  const winner = members.find(function (m) { return m.memberId === winnerMemberId; });
  if (!winner) {
    throw createError_('തിരഞ്ഞെടുത്ത അംഗത്തെ കണ്ടെത്തിയില്ല (' + winnerMemberId + ').', 404);
  }

  const pastWinnerMap = {};
  getCompletedDraws_().forEach(function (d) {
    if (Number(d.monthNumber) !== monthNumber) {
      pastWinnerMap[String(d.winnerMemberId || '').trim().toUpperCase()] = d;
    }
  });
  const priorWin = pastWinnerMap[winnerMemberId];
  if (priorWin) {
    throw createError_(
      winner.name + ' (' + winnerMemberId + ') ഇതിനകം ' + priorWin.monthLabel + ' നറുക്കെടുപ്പിൽ വിജയിച്ചതാണ്. വീണ്ടും പങ്കെടുക്കാൻ കഴിയില്ല.',
      409
    );
  }
  const eligibleCount = members.filter(function (m) { return !pastWinnerMap[m.memberId]; }).length;

  const drawId = 'DRAW-M' + String(monthNumber).padStart(2, '0') + '-' + Utilities.getUuid().slice(0, 8).toUpperCase();
  const drawDateTime = String(payload.drawDateTime || '').trim() || formatDateTimeIST_(new Date());

  getSheet_('DrawHistory').appendRow([
    drawId,
    monthNumber,
    monthLabel,
    winner.memberId,
    winner.name,
    drawDateTime,
    'MANUAL_ENTRY',
    eligibleCount,
    winner.memberId,
    admin.username,
    'COMPLETED',
    '',
    '',
    ''
  ]);

  logAudit_(
    admin.username,
    'DRAW_MANUAL_ENTRY',
    'DRAW',
    drawId,
    monthLabel + ' Manual Winner: ' + winner.name + ' (' + winner.memberId + ')'
  );

  return {
    drawRecord: {
      drawId: drawId,
      monthNumber: monthNumber,
      monthLabel: monthLabel,
      winnerMemberId: winner.memberId,
      winnerName: winner.name,
      drawDateTime: drawDateTime,
      eligibilityRule: 'MANUAL_ENTRY',
      eligibleCount: eligibleCount,
      conductedBy: admin.username,
      status: 'COMPLETED'
    }
  };
}

function handleResetDraw_(payload, admin) {
  const monthNumber = clampMonth_(payload.monthNumber);
  const reason = String(payload.reason || '').trim();
  if (reason.length < 5) {
    throw createError_('നറുക്കെടുപ്പ് റീസെറ്റ് ചെയ്യുന്നതിന് വ്യക്തമായ കാരണം (കുറഞ്ഞത് 5 അക്ഷരങ്ങൾ) നൽകണം.', 400);
  }

  const allDraws = readSheetObjects_('DrawHistory');
  const activeDraw = allDraws.find(function (d) {
    return Number(d.monthNumber) === monthNumber && isCompletedDraw_(d);
  });

  if (!activeDraw) {
    throw createError_('ഈ മാസത്തിൽ റീസെറ്റ് ചെയ്യാൻ പൂർത്തിയായ നറുക്കെടുപ്പ് കണ്ടെത്തിയില്ല.', 404);
  }

  const resetAt = formatDateTimeIST_(new Date());
  updateSheetRow_(getSheet_('DrawHistory'), activeDraw._rowIndex, SHEET_SCHEMAS.DrawHistory, {
    status: 'RESET',
    resetBy: admin.username,
    resetAt: resetAt,
    resetReason: reason
  });

  logAudit_(
    admin.username,
    'DRAW_RESET',
    'DRAW',
    activeDraw.drawId,
    activeDraw.monthLabel + ' draw reset (Previous winner: ' + activeDraw.winnerName + ' [' + activeDraw.winnerMemberId + ']). Reason: ' + reason
  );

  return { resetDrawId: activeDraw.drawId, monthNumber: monthNumber };
}

function handleDeleteDraw_(payload, admin) {
  const drawId = String(payload.drawId || '').trim();
  if (!drawId) {
    throw createError_('Draw ID required.', 400);
  }

  const allDraws = readSheetObjects_('DrawHistory');
  const existing = allDraws.find(function (d) { return String(d.drawId).trim() === drawId; });
  if (!existing) {
    throw createError_('നറുക്കെടുപ്പ് രേഖ കണ്ടെത്തിയില്ല.', 404);
  }

  getSheet_('DrawHistory').deleteRow(existing._rowIndex);
  logAudit_(
    admin.username,
    'DRAW_DELETED',
    'DRAW',
    drawId,
    'Deleted draw record: ' + existing.monthLabel + ' - ' + existing.winnerName + ' (' + existing.winnerMemberId + ')'
  );

  return { deletedDrawId: drawId };
}

/* ==========================================================================
   Reports & Settings
   ========================================================================== */

function handleGetMonthlyReport_(payload) {
  const monthNumber = clampMonth_(payload.monthNumber || 1);
  const settings = getSettingsMap_();
  const monthNames = parseMonthNames_(settings.monthNames);
  const members = readSheetObjects_('Members').filter(isActiveMember_).map(sanitizeMember_);
  const payments = readSheetObjects_('Payments');
  const monthStats = buildMonthPaymentStats_(members, payments, monthNumber, settings);
  const winner = getCompletedDraws_().find(function (d) {
    return Number(d.monthNumber) === monthNumber;
  }) || null;

  return {
    organizationName: settings.organizationName || 'SKSSF ATHIPPALY UNIT',
    kuriTitle: settings.kuriTitle || 'ഒരു വർഷത്തെ കുറി',
    kuriYear: settings.kuriYear || '2026-2027',
    monthNumber: monthNumber,
    monthLabel: monthNames[monthNumber - 1],
    generatedAt: formatDateTimeIST_(new Date()),
    totalMembers: members.length,
    paidCount: monthStats.paidMembers.length,
    pendingCount: monthStats.pendingMembers.length,
    totalCollectedAmount: monthStats.collectedAmount,
    paidMembers: monthStats.paidMembers,
    pendingMembers: monthStats.pendingMembers,
    paymentHistory: monthStats.paymentHistory,
    winner: winner ? formatDrawRecord_(winner) : null
  };
}

function handleUpdateSettings_(payload, admin) {
  const incoming = payload.settings || {};
  const allowedKeys = [
    'kuriTitle',
    'organizationName',
    'kuriYear',
    'monthlyAmount',
    'currentMonth',
    'drawEligibilityRule',
    'monthNames',
    'contactPerson',
    'contactPhone',
    'contactEmail',
    'contactAddress',
    'showPublicMemberStatus'
  ];

  const sheet = getSheet_('Settings');
  const rows = readSheetObjects_('Settings');
  const now = new Date().toISOString();
  const updatedKeys = [];

  allowedKeys.forEach(function (key) {
    if (incoming[key] === undefined) return;
    let val = incoming[key];

    if (key === 'currentMonth') {
      val = String(clampMonth_(val));
    } else if (key === 'monthlyAmount') {
      const num = Number(val);
      if (isNaN(num) || num <= 0) throw createError_('പ്രതിമാസ തുക 0-നേക്കാൾ കൂടുതലായിരിക്കണം.', 400);
      val = String(num);
    } else if (key === 'drawEligibilityRule') {
      val = String(val).trim().toUpperCase();
      if (val !== 'PAID_ONLY' && val !== 'ALL_MEMBERS') {
        throw createError_('Invalid drawEligibilityRule', 400);
      }
    } else if (key === 'monthNames') {
      const arr = Array.isArray(val) ? val : JSON.parse(String(val));
      if (!Array.isArray(arr) || arr.length !== 12) {
        throw createError_('monthNames must contain exactly 12 labels.', 400);
      }
      val = JSON.stringify(arr.map(function (x) { return String(x).trim(); }));
    } else if (key === 'showPublicMemberStatus') {
      val = (val === true || String(val).toUpperCase() === 'TRUE') ? 'TRUE' : 'FALSE';
    } else {
      val = String(val).trim();
    }

    const row = rows.find(function (r) { return String(r.key).trim() === key; });
    if (row) {
      updateSheetRow_(sheet, row._rowIndex, SHEET_SCHEMAS.Settings, {
        value: val,
        updatedAt: now,
        updatedBy: admin.username
      });
    } else {
      sheet.appendRow([key, val, '', now, admin.username]);
    }
    updatedKeys.push(key);
  });

  logAudit_(admin.username, 'SETTINGS_UPDATED', 'SETTINGS', 'CONFIG', 'Updated keys: ' + updatedKeys.join(', '));
  return { updatedKeys: updatedKeys };
}

/* ==========================================================================
   Domain & Spreadsheet Utility Helpers
   ========================================================================== */

function getSpreadsheet_() {
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) return active;

  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (id) return SpreadsheetApp.openById(id);

  throw createError_('Spreadsheet not bound. Run setupDatabase() from the bound Sheet or set SPREADSHEET_ID in Script Properties.', 500);
}

function getSheet_(name) {
  const sheet = getSpreadsheet_().getSheetByName(name);
  if (!sheet) {
    throw createError_('Sheet "' + name + '" missing. Run setupDatabase() first.', 500);
  }
  return sheet;
}

function readSheetObjects_(sheetName) {
  const sheet = getSheet_(sheetName);
  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();
  if (lastRow < 2 || lastCol < 1) return [];

  const values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  const headers = values[0].map(function (h) { return String(h).trim(); });
  const results = [];

  for (let r = 1; r < values.length; r++) {
    const row = values[r];
    const hasContent = row.some(function (cell) { return cell !== '' && cell !== null && cell !== undefined; });
    if (!hasContent) continue;

    const obj = { _rowIndex: r + 1 };
    for (let c = 0; c < headers.length; c++) {
      if (headers[c]) {
        obj[headers[c]] = row[c];
      }
    }
    results.push(obj);
  }
  return results;
}

function updateSheetRow_(sheet, rowIndex, schemaHeaders, patchObj) {
  const current = sheet.getRange(rowIndex, 1, 1, schemaHeaders.length).getValues()[0];
  const updated = schemaHeaders.map(function (header, idx) {
    return Object.prototype.hasOwnProperty.call(patchObj, header) ? patchObj[header] : current[idx];
  });
  sheet.getRange(rowIndex, 1, 1, schemaHeaders.length).setValues([updated]);
}

function getSettingsMap_() {
  const rows = readSheetObjects_('Settings');
  const map = {};
  rows.forEach(function (r) {
    map[String(r.key).trim()] = r.value;
  });
  return map;
}

function parseMonthNames_(raw) {
  try {
    const parsed = Array.isArray(raw) ? raw : JSON.parse(String(raw || ''));
    if (Array.isArray(parsed) && parsed.length === 12) {
      return parsed.map(function (s, idx) { return String(s || ('മാസം ' + (idx + 1))).trim(); });
    }
  } catch (e) { /* fallback below */ }
  return DEFAULT_MONTH_NAMES.slice();
}

function buildMonthPaymentStats_(members, payments, monthNumber, settingsObj) {
  const settings = settingsObj || getSettingsMap_();
  const monthNames = parseMonthNames_(settings.monthNames);
  const defaultAmount = Number(settings.monthlyAmount || 1000);

  const monthPaymentsMap = {};
  const paymentHistory = [];

  payments.forEach(function (p) {
    if (Number(p.monthNumber) === monthNumber) {
      const mId = String(p.memberId || '').trim().toUpperCase();
      monthPaymentsMap[mId] = p;
      paymentHistory.push({
        paymentId: p.paymentId,
        memberId: mId,
        status: String(p.status || 'PENDING').toUpperCase(),
        amount: Number(p.amount || 0),
        paymentDate: String(p.paymentDate || ''),
        reference: String(p.reference || ''),
        updatedBy: String(p.updatedBy || ''),
        updatedAt: String(p.updatedAt || '')
      });
    }
  });

  const paidMembers = [];
  const pendingMembers = [];
  const allMemberRows = [];
  let collectedAmount = 0;

  members.forEach(function (member) {
    const mId = String(member.memberId).trim().toUpperCase();
    const rec = monthPaymentsMap[mId];
    const isPaid = rec && String(rec.status).toUpperCase() === 'PAID';
    const amount = rec ? Number(rec.amount || 0) : 0;

    const merged = {
      memberId: mId,
      name: member.name,
      phone: member.phone,
      address: member.address,
      status: isPaid ? 'PAID' : 'PENDING',
      amount: isPaid ? amount : 0,
      expectedAmount: defaultAmount,
      paymentDate: rec ? String(rec.paymentDate || '') : '',
      reference: rec ? String(rec.reference || '') : '',
      updatedBy: rec ? String(rec.updatedBy || '') : '',
      updatedAt: rec ? String(rec.updatedAt || '') : ''
    };

    allMemberRows.push(merged);
    if (isPaid) {
      collectedAmount += amount;
      paidMembers.push(merged);
    } else {
      pendingMembers.push(merged);
    }
  });

  // Enrich payment history with member names
  const memberById = {};
  members.forEach(function (m) { memberById[String(m.memberId).trim().toUpperCase()] = m.name; });
  paymentHistory.forEach(function (item) {
    item.memberName = memberById[item.memberId] || item.memberId;
  });
  paymentHistory.sort(function (a, b) {
    return String(b.updatedAt).localeCompare(String(a.updatedAt));
  });

  return {
    monthNumber: monthNumber,
    monthLabel: monthNames[monthNumber - 1],
    defaultAmount: defaultAmount,
    collectedAmount: collectedAmount,
    allMembers: allMemberRows,
    paidMembers: paidMembers,
    pendingMembers: pendingMembers,
    paymentHistory: paymentHistory
  };
}

function getCompletedDraws_() {
  return readSheetObjects_('DrawHistory').filter(isCompletedDraw_);
}

function isCompletedDraw_(d) {
  return String(d.status || '').trim().toUpperCase() === 'COMPLETED';
}

function isActiveMember_(m) {
  return String(m.status || 'ACTIVE').trim().toUpperCase() !== 'DELETED';
}

function sanitizeMember_(m) {
  return {
    memberId: String(m.memberId || '').trim().toUpperCase(),
    name: String(m.name || '').trim(),
    phone: String(m.phone || '').trim(),
    address: String(m.address || '').trim(),
    status: String(m.status || 'ACTIVE').trim().toUpperCase(),
    joinedAt: String(m.joinedAt || ''),
    updatedAt: String(m.updatedAt || '')
  };
}

function formatDrawRecord_(d) {
  return {
    drawId: String(d.drawId || ''),
    monthNumber: Number(d.monthNumber),
    monthLabel: String(d.monthLabel || ''),
    winnerMemberId: String(d.winnerMemberId || ''),
    winnerName: String(d.winnerName || ''),
    drawDateTime: String(d.drawDateTime || ''),
    eligibilityRule: String(d.eligibilityRule || 'PAID_ONLY'),
    eligibleCount: Number(d.eligibleCount || 0),
    conductedBy: String(d.conductedBy || ''),
    status: String(d.status || 'COMPLETED'),
    resetBy: String(d.resetBy || ''),
    resetAt: String(d.resetAt || ''),
    resetReason: String(d.resetReason || '')
  };
}

function sortDrawsNewestFirst_(draws) {
  return draws.slice().sort(function (a, b) {
    const monthDiff = Number(b.monthNumber) - Number(a.monthNumber);
    if (monthDiff !== 0) return monthDiff;
    return String(b.drawDateTime).localeCompare(String(a.drawDateTime));
  });
}

function generateNextMemberId_(members, draws) {
  let maxNum = 0;
  const extract = function (idStr) {
    const match = String(idStr || '').match(/(\d+)$/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  };
  members.forEach(function (m) { extract(m.memberId); });
  draws.forEach(function (d) { extract(d.winnerMemberId); });
  return 'SK-' + String(maxNum + 1).padStart(3, '0');
}

function clampMonth_(val) {
  const m = parseInt(val, 10);
  if (isNaN(m) || m < 1 || m > 12) {
    throw createError_('മാസം 1 മുതൽ 12 വരെയായിരിക്കണം (Invalid month).', 400);
  }
  return m;
}

function logAudit_(actor, action, entityType, entityId, details) {
  try {
    const sheet = getSheet_('AuditLogs');
    sheet.appendRow([
      'LOG-' + Utilities.getUuid().slice(0, 8).toUpperCase(),
      formatDateTimeIST_(new Date()),
      String(actor || 'SYSTEM'),
      String(action),
      String(entityType),
      String(entityId),
      String(details || '')
    ]);
  } catch (err) {
    Logger.log('Audit log failed: ' + err.message);
  }
}

/* ==========================================================================
   Cryptographic, Locking & Formatting Helpers
   ========================================================================== */

function withScriptLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

function hashPassword_(plainPassword, salt) {
  let digest = salt + ':' + plainPassword;
  for (let i = 0; i < PASSWORD_HASH_ROUNDS; i++) {
    digest = sha256Hex_(digest + ':' + salt);
  }
  return digest;
}

function sha256Hex_(text) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(text), Utilities.Charset.UTF_8);
  return bytesToHex_(bytes);
}

function bytesToHex_(bytes) {
  return bytes.map(function (b) {
    const unsigned = b < 0 ? b + 256 : b;
    return unsigned.toString(16).padStart(2, '0');
  }).join('');
}

function generateRandomHex_(length) {
  let out = '';
  while (out.length < length) {
    out += sha256Hex_(Utilities.getUuid() + ':' + Date.now() + ':' + Math.random());
  }
  return out.slice(0, length);
}

function constantTimeEqual_(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function secureRandomInt_(maxExclusive) {
  if (maxExclusive <= 1) return 0;
  const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
  while (true) {
    const entropyHex = sha256Hex_(Utilities.getUuid() + '|' + Date.now() + '|' + Math.random());
    const uint32 = parseInt(entropyHex.slice(0, 8), 16);
    if (uint32 < limit) {
      return uint32 % maxExclusive;
    }
  }
}

function pruneExpiredSessions_(props, nowMs) {
  const all = props.getProperties();
  Object.keys(all).forEach(function (k) {
    if (k.indexOf('SESSION_') === 0) {
      try {
        const s = JSON.parse(all[k]);
        if (!s.expiresAt || nowMs > s.expiresAt) {
          props.deleteProperty(k);
        }
      } catch (e) {
        props.deleteProperty(k);
      }
    }
  });
}

function formatDateIST_(date) {
  return Utilities.formatDate(date, 'Asia/Kolkata', 'yyyy-MM-dd');
}

function formatDateTimeIST_(date) {
  return Utilities.formatDate(date, 'Asia/Kolkata', 'dd-MM-yyyy hh:mm:ss a');
}

function createError_(message, code) {
  const err = new Error(message);
  err.code = code || 400;
  return err;
}

function jsonResponse_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
