/**
 * SKSSF ATHIPPALY UNIT - ഒരു വർഷത്തെ കുറി
 * Google Sheets Database Initializer & Admin Provisioning
 *
 * Creates the 6 required sheets:
 *   1. Members
 *   2. Payments
 *   3. DrawHistory
 *   4. Admins
 *   5. Settings
 *   6. AuditLogs
 */

const SHEET_SCHEMAS = {
  Members: [
    'memberId',
    'name',
    'phone',
    'address',
    'status',
    'joinedAt',
    'updatedAt'
  ],
  Payments: [
    'paymentId',
    'monthNumber',
    'monthLabel',
    'memberId',
    'status',
    'amount',
    'paymentDate',
    'reference',
    'updatedBy',
    'updatedAt'
  ],
  DrawHistory: [
    'drawId',
    'monthNumber',
    'monthLabel',
    'winnerMemberId',
    'winnerName',
    'drawDateTime',
    'eligibilityRule',
    'eligibleCount',
    'eligibleMemberIds',
    'conductedBy',
    'status',
    'resetBy',
    'resetAt',
    'resetReason'
  ],
  Admins: [
    'adminId',
    'username',
    'displayName',
    'passwordHash',
    'salt',
    'role',
    'active',
    'createdAt',
    'lastLoginAt'
  ],
  Settings: [
    'key',
    'value',
    'description',
    'updatedAt',
    'updatedBy'
  ],
  AuditLogs: [
    'logId',
    'timestamp',
    'actor',
    'action',
    'entityType',
    'entityId',
    'details'
  ]
};

const DEFAULT_MONTH_NAMES = [
  'മാസം 1',
  'മാസം 2',
  'മാസം 3',
  'മാസം 4',
  'മാസം 5',
  'മാസം 6',
  'മാസം 7',
  'മാസം 8',
  'മാസം 9',
  'മാസം 10',
  'മാസം 11',
  'മാസം 12'
];

const DEFAULT_SETTINGS = [
  ['kuriTitle', 'ഒരു വർഷത്തെ കുറി', 'Main website title in Malayalam'],
  ['organizationName', 'SKSSF ATHIPPALY UNIT', 'Organization unit name'],
  ['kuriYear', '2026-2027', 'Active kuri cycle year'],
  ['monthlyAmount', '1000', 'Default monthly contribution amount in INR'],
  ['currentMonth', '1', 'Currently active month number (1-12)'],
  ['drawEligibilityRule', 'ALL_MEMBERS', 'PAID_ONLY or ALL_MEMBERS'],
  ['monthNames', JSON.stringify(DEFAULT_MONTH_NAMES), 'JSON array of 12 month labels'],
  ['contactPerson', 'SKSSF അത്തിപ്പള്ളി യൂണിറ്റ് കമ്മിറ്റി', 'Unit contact name'],
  ['contactPhone', '+91 00000 00000', 'Unit contact phone number'],
  ['contactEmail', 'skssfathippaly@gmail.com', 'Unit contact email'],
  ['contactAddress', 'അത്തിപ്പള്ളി, കേരളം', 'Unit office / place address'],
  ['showPublicMemberStatus', 'TRUE', 'Show public Paid/Pending member names & IDs without phone/address']
];

/**
 * Adds a custom menu inside Google Sheets for easy one-click setup.
 */
function onOpen() {
  try {
    SpreadsheetApp.getUi()
      .createMenu('SKSSF Kuri Database')
      .addItem('1. Initialize 6 Sheets & Default Settings', 'setupDatabase')
      .addItem('2. Create / Update Admin Password', 'setupAdminFromUi')
      .addToUi();
  } catch (err) {
    Logger.log('onOpen menu skipped: ' + err.message);
  }
}

/**
 * Initializes all 6 required sheets, headers, formatting, and default Settings.
 * Safe to run multiple times without erasing existing data.
 */
function setupDatabase() {
  const ss = getSpreadsheet_();
  const now = new Date().toISOString();

  Object.keys(SHEET_SCHEMAS).forEach(function (sheetName) {
    const headers = SHEET_SCHEMAS[sheetName];
    let sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
    }

    const lastCol = headers.length;
    const currentHeaders = sheet.getLastRow() >= 1
      ? sheet.getRange(1, 1, 1, lastCol).getValues()[0]
      : [];

    const hasHeader = currentHeaders.some(function (cell) { return String(cell).trim() !== ''; });
    if (!hasHeader) {
      sheet.getRange(1, 1, 1, lastCol).setValues([headers]);
    } else {
      // Ensure any newly added trailing schema columns are appended safely
      for (let i = 0; i < headers.length; i++) {
        if (!currentHeaders[i]) {
          sheet.getRange(1, i + 1).setValue(headers[i]);
        }
      }
    }

    // Apply SKSSF Blue header branding
    const headerRange = sheet.getRange(1, 1, 1, lastCol);
    headerRange
      .setBackground('#0754B8')
      .setFontColor('#FFFFFF')
      .setFontWeight('bold')
      .setHorizontalAlignment('left');
    sheet.setFrozenRows(1);

    // Format ID/Phone columns as plain text to preserve leading zeros
    if (sheetName === 'Members') {
      sheet.getRange(2, 1, Math.max(sheet.getMaxRows() - 1, 1), 3).setNumberFormat('@');
    } else if (sheetName === 'Payments') {
      sheet.getRange(2, 4, Math.max(sheet.getMaxRows() - 1, 1), 1).setNumberFormat('@');
      sheet.getRange(2, 7, Math.max(sheet.getMaxRows() - 1, 1), 1).setNumberFormat('@');
    }
  });

  // Remove default empty "Sheet1" if all 6 sheets exist and Sheet1 has no data
  const defaultSheet = ss.getSheetByName('Sheet1');
  if (defaultSheet && ss.getSheets().length > 6 && defaultSheet.getLastRow() === 0) {
    ss.deleteSheet(defaultSheet);
  }

  // Insert missing default Settings rows without overwriting existing customized values
  const settingsSheet = getSheet_('Settings');
  const existingSettings = readSheetObjects_('Settings');
  const existingKeys = {};
  existingSettings.forEach(function (row) {
    existingKeys[String(row.key).trim()] = true;
  });

  DEFAULT_SETTINGS.forEach(function (entry) {
    if (!existingKeys[entry[0]]) {
      settingsSheet.appendRow([entry[0], entry[1], entry[2], now, 'SYSTEM']);
    }
  });

  // Optional bootstrap password from Script Properties (never hardcoded in source)
  const admins = readSheetObjects_('Admins');
  const bootstrapPass = PropertiesService.getScriptProperties().getProperty('ADMIN_BOOTSTRAP_PASS');
  if (admins.length === 0 && bootstrapPass) {
    createOrUpdateAdmin('admin', bootstrapPass, 'SKSSF Unit Admin', 'SUPER_ADMIN');
    PropertiesService.getScriptProperties().deleteProperty('ADMIN_BOOTSTRAP_PASS');
  }

  logAudit_('SYSTEM', 'DATABASE_SETUP', 'SETTINGS', 'ALL', 'Initialized 6-sheet Kuri database');
  Logger.log('SKSSF Kuri 6-sheet database initialized successfully.');
  return { ok: true, spreadsheetId: ss.getId(), sheets: Object.keys(SHEET_SCHEMAS) };
}

/**
 * Google Sheets UI prompt to securely create or update an admin account.
 */
function setupAdminFromUi() {
  const ui = SpreadsheetApp.getUi();
  const userResp = ui.prompt(
    'SKSSF Admin Setup',
    'Enter admin username (e.g., admin):',
    ui.ButtonSet.OK_CANCEL
  );
  if (userResp.getSelectedButton() !== ui.Button.OK) return;

  const username = String(userResp.getResponseText() || '').trim().toLowerCase();
  if (!username || username.length < 3) {
    ui.alert('Username must be at least 3 characters.');
    return;
  }

  const passResp = ui.prompt(
    'Set Admin Password',
    'Enter a strong password (minimum 8 characters) for "' + username + '":',
    ui.ButtonSet.OK_CANCEL
  );
  if (passResp.getSelectedButton() !== ui.Button.OK) return;

  const password = String(passResp.getResponseText() || '');
  if (password.length < 8) {
    ui.alert('Password must be at least 8 characters long.');
    return;
  }

  createOrUpdateAdmin(username, password, 'SKSSF Athippaly Admin', 'SUPER_ADMIN');
  ui.alert('Admin "' + username + '" saved securely with salted SHA-256 hash.');
}

/**
 * Programmatic helper to create or update an admin account from Apps Script Editor.
 * Example: createOrUpdateAdmin('admin', 'MyStrongPass#2026', 'Unit Secretary', 'SUPER_ADMIN')
 */
function createOrUpdateAdmin(username, plainPassword, displayName, role) {
  const cleanUser = String(username || '').trim().toLowerCase();
  const pass = String(plainPassword || '');
  if (!cleanUser || cleanUser.length < 3) {
    throw new Error('Admin username must be at least 3 characters.');
  }
  if (pass.length < 8) {
    throw new Error('Admin password must be at least 8 characters.');
  }

  const sheet = getSheet_('Admins');
  const rows = readSheetObjects_('Admins');
  const salt = generateRandomHex_(32);
  const hash = hashPassword_(pass, salt);
  const now = new Date().toISOString();
  const safeRole = role === 'ADMIN' ? 'ADMIN' : 'SUPER_ADMIN';
  const safeDisplay = String(displayName || cleanUser).trim();

  const existing = rows.find(function (r) {
    return String(r.username).trim().toLowerCase() === cleanUser;
  });

  if (existing) {
    updateSheetRow_(sheet, existing._rowIndex, SHEET_SCHEMAS.Admins, {
      displayName: safeDisplay,
      passwordHash: hash,
      salt: salt,
      role: safeRole,
      active: 'TRUE'
    });
    logAudit_('SYSTEM', 'ADMIN_UPDATED', 'AUTH', cleanUser, 'Admin credentials updated via setup');
  } else {
    const adminId = 'ADM-' + Utilities.getUuid().slice(0, 8).toUpperCase();
    sheet.appendRow([
      adminId,
      cleanUser,
      safeDisplay,
      hash,
      salt,
      safeRole,
      'TRUE',
      now,
      ''
    ]);
    logAudit_('SYSTEM', 'ADMIN_CREATED', 'AUTH', cleanUser, 'Admin account provisioned');
  }

  return { ok: true, username: cleanUser };
}
