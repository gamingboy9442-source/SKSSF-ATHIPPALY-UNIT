/**
 * SKSSF ATHIPPALY UNIT – ഒരു വർഷത്തെ കുറി
 * Admin Dashboard, Members, 12-Month Payments, Lucky Draw, Reports & Settings
 */
(function () {
  'use strict';

  const {
    escapeHtml,
    formatINR,
    formatEligibilityRule,
    initHeaderMenu,
    showToast,
    confirmDialog,
    downloadCSV,
    renderSetupNotice
  } = window.SKUI;

  const state = {
    admin: null,
    settings: null,
    kpis: null,
    members: [],
    selectedMonth: 1,
    drawMonth: 1,
    reportMonth: 1,
    monthPayments: null,
    drawMonthPayments: null,
    drawHistory: [],
    auditLogs: [],
    currentReport: null,
    isDrawing: false
  };

  document.addEventListener('DOMContentLoaded', function () {
    initHeaderMenu();
    bindStaticEvents();
    bootstrapAdmin();
  });

  function bindStaticEvents() {
    // Login & password visibility
    document.getElementById('adminLoginForm').addEventListener('submit', handleLoginSubmit);
    document.getElementById('togglePasswordBtn').addEventListener('click', function () {
      const inp = document.getElementById('loginPassword');
      const isPwd = inp.type === 'password';
      inp.type = isPwd ? 'text' : 'password';
      this.textContent = isPwd ? 'മറയ്ക്കുക' : 'കാണുക';
    });

    document.getElementById('adminLogoutBtn').addEventListener('click', handleLogout);
    document.getElementById('adminRefreshBtn').addEventListener('click', function () {
      loadDashboard(state.selectedMonth);
    });

    // Tabs
    document.querySelectorAll('.admin-tab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchTab(btn.getAttribute('data-tab'));
      });
    });

    // Quick actions & deep links
    document.querySelectorAll('[data-goto-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchTab(btn.getAttribute('data-goto-tab'));
      });
    });

    document.querySelectorAll('[data-quick]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const action = btn.getAttribute('data-quick');
        if (action === 'add-member') {
          switchTab('members');
          openMemberModal('add');
        } else if (action === 'go-payments') {
          switchTab('payments');
        } else if (action === 'go-draw') {
          switchTab('draw');
        } else if (action === 'go-reports') {
          switchTab('reports');
        }
      });
    });

    // Modal close buttons
    document.querySelectorAll('[data-close-modal]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        closeModal(btn.getAttribute('data-close-modal'));
      });
    });

    // Members
    document.getElementById('openAddMemberBtn').addEventListener('click', function () {
      openMemberModal('add');
    });
    document.getElementById('memberSearchInput').addEventListener('input', renderMembersTable);
    document.getElementById('exportMembersCsvBtn').addEventListener('click', exportMembersCsv);
    document.getElementById('memberForm').addEventListener('submit', handleMemberSubmit);

    // Payments
    document.getElementById('paymentMonthSelect').addEventListener('change', function () {
      selectPaymentMonth(Number(this.value));
    });
    document.getElementById('paymentSearchInput').addEventListener('input', renderPaymentsView);
    document.getElementById('exportMonthPaymentsCsvBtn').addEventListener('click', exportMonthPaymentsCsv);
    document.getElementById('paymentForm').addEventListener('submit', handlePaymentSubmit);
    document.getElementById('payStatusInput').addEventListener('change', function () {
      const amountInp = document.getElementById('payAmountInput');
      const dateInp = document.getElementById('payDateInput');
      if (this.value === 'PAID') {
        if (!Number(amountInp.value)) {
          amountInp.value = (state.settings && state.settings.monthlyAmount) || 1000;
        }
        if (!dateInp.value) {
          dateInp.value = getTodayISO();
        }
      } else {
        amountInp.value = 0;
      }
    });

    // Lucky Draw
    document.getElementById('drawMonthSelect').addEventListener('change', function () {
      selectDrawMonth(Number(this.value));
    });
    document.getElementById('drawRuleSelect').addEventListener('change', handleDrawRuleChange);
    document.getElementById('startDrawBtn').addEventListener('click', handleStartDraw);
    document.getElementById('resetDrawBtn').addEventListener('click', handleResetDraw);
    document.getElementById('manualWinnerForm').addEventListener('submit', handleManualWinnerSubmit);

    // Reports
    document.getElementById('reportMonthSelect').addEventListener('change', function () {
      loadReport(Number(this.value));
    });
    document.getElementById('printReportBtn').addEventListener('click', function () {
      window.print();
    });
    document.getElementById('downloadReportCsvBtn').addEventListener('click', exportReportCsv);

    // Settings & Password
    document.getElementById('settingsForm').addEventListener('submit', handleSettingsSubmit);
    document.getElementById('setTotalMonths').addEventListener('input', function () {
      const count = Math.max(1, Math.min(60, parseInt(this.value, 10) || 17));
      const grid = document.getElementById('monthNamesInputsGrid');
      const existing = Array.from(grid.querySelectorAll('.month-name-input')).map(function (i) { return i.value; });
      const labels = [];
      for (let i = 0; i < count; i++) {
        labels.push(existing[i] || ('മാസം ' + (i + 1)));
      }
      grid.innerHTML = labels.map(function (label, idx) {
        return '<div class="form-group">' +
          '<input type="text" class="form-control month-name-input" data-month-idx="' + idx + '" value="' + escapeHtml(label) + '" required>' +
        '</div>';
      }).join('');
    });
    document.getElementById('changePasswordForm').addEventListener('submit', handleChangePasswordSubmit);
  }

  async function bootstrapAdmin() {
    const setupArea = document.getElementById('setupBannerArea');
    if (!window.SKApi.isConfigured()) {
      renderSetupNotice(setupArea);
      showLoginScreen();
      return;
    }

    if (!window.SKApi.getToken()) {
      showLoginScreen();
      return;
    }

    try {
      await loadDashboard();
      showAdminWorkspace();
    } catch (err) {
      window.SKApi.clearSession();
      showLoginScreen();
    }
  }

  function showLoginScreen() {
    document.getElementById('adminLoginSection').classList.remove('hidden');
    document.getElementById('adminAppSection').classList.add('hidden');
  }

  function showAdminWorkspace() {
    document.getElementById('adminLoginSection').classList.add('hidden');
    document.getElementById('adminAppSection').classList.remove('hidden');
  }

  async function handleLoginSubmit(e) {
    e.preventDefault();
    const alertBox = document.getElementById('loginErrorAlert');
    alertBox.classList.add('hidden');

    if (!window.SKApi.isConfigured()) {
      renderSetupNotice(document.getElementById('setupBannerArea'));
      alertBox.textContent = 'Google Apps Script URL ക്രമീകരിച്ചിട്ടില്ല.';
      alertBox.classList.remove('hidden');
      return;
    }

    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value;
    const submitBtn = document.getElementById('loginSubmitBtn');

    submitBtn.disabled = true;
    submitBtn.textContent = 'പരിശോധിക്കുന്നു...';

    try {
      await window.SKApi.login(username, password);
      document.getElementById('loginPassword').value = '';
      await loadDashboard();
      showAdminWorkspace();
      showToast('വിജയകരമായി ലോഗിൻ ചെയ്തു.', 'success');
    } catch (err) {
      alertBox.textContent = err.message || 'ലോഗിൻ പരാജയപ്പെട്ടു.';
      alertBox.classList.remove('hidden');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'ലോഗിൻ ചെയ്യുക (Sign In)';
    }
  }

  async function handleLogout() {
    await window.SKApi.logout();
    state.admin = null;
    showLoginScreen();
    showToast('ലോഗൗട്ട് ചെയ്തു.', 'info');
  }

  async function loadDashboard(monthOverride) {
    const requestedMonth = monthOverride || state.selectedMonth || undefined;
    try {
      const data = await window.SKApi.getAdminDashboard(requestedMonth);
      state.admin = data.admin;
      state.settings = data.settings;
      state.kpis = data.kpis;
      state.members = data.members || [];
      state.selectedMonth = data.selectedMonth || data.settings.currentMonth || 1;
      if (!monthOverride) {
        state.drawMonth = state.settings.currentMonth || 1;
        state.reportMonth = state.settings.currentMonth || 1;
      }
      state.monthPayments = data.monthPayments;
      state.drawHistory = data.drawHistory || [];
      state.auditLogs = data.auditLogs || [];

      renderAdminHeader();
      populateMonthSelectors();
      renderDashboardOverview();
      renderMembersTable();
      renderPaymentsView();
      await loadDrawMonthData();
      renderSettingsAndLogs();
      if (!document.getElementById('tab-reports').classList.contains('hidden')) {
        await loadReport(state.reportMonth);
      }
    } catch (err) {
      if (err.code === 401) {
        showLoginScreen();
        showToast(err.message, 'error');
      } else {
        showToast(err.message || 'ഡാറ്റ ലോഡ് ചെയ്യാനായില്ല.', 'error');
      }
      throw err;
    }
  }

  function switchTab(tabName) {
    document.querySelectorAll('.admin-tab-btn').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tabName);
    });
    document.querySelectorAll('.admin-tab-panel').forEach(function (panel) {
      panel.classList.toggle('hidden', panel.id !== 'tab-' + tabName);
    });

    if (tabName === 'draw') {
      loadDrawMonthData();
    } else if (tabName === 'reports') {
      loadReport(state.reportMonth);
    }
  }

  function renderAdminHeader() {
    if (!state.admin) return;
    document.getElementById('adminDisplayName').textContent = state.admin.displayName || state.admin.username;
    document.getElementById('adminRoleLabel').textContent = '(' + state.admin.role + ')';
  }

  function populateMonthSelectors() {
    const totalMonths = Math.max(1, Number((state.settings && state.settings.totalMonths) || 17));
    const rawNames = (state.settings && state.settings.monthNames) || window.SK_CONFIG.DEFAULT_MONTH_NAMES;
    const monthNames = [];
    for (let i = 0; i < totalMonths; i++) {
      monthNames.push(rawNames[i] || ('മാസം ' + (i + 1)));
    }
    const selects = [
      { id: 'paymentMonthSelect', val: state.selectedMonth },
      { id: 'drawMonthSelect', val: state.drawMonth },
      { id: 'reportMonthSelect', val: state.reportMonth },
      { id: 'setCurrentMonth', val: state.settings.currentMonth }
    ];

    selects.forEach(function (selInfo) {
      const el = document.getElementById(selInfo.id);
      if (!el) return;
      el.innerHTML = monthNames.map(function (label, idx) {
        const m = idx + 1;
        return '<option value="' + m + '"' + (m === Number(selInfo.val) ? ' selected' : '') + '>' + m + '. ' + escapeHtml(label) + '</option>';
      }).join('');
    });

    // Payment 12-month pill strip
    const completedSet = {};
    state.drawHistory.forEach(function (d) {
      if (d.status === 'COMPLETED') completedSet[d.monthNumber] = true;
    });

    const pillsEl = document.getElementById('paymentMonthPills');
    pillsEl.innerHTML = monthNames.map(function (label, idx) {
      const m = idx + 1;
      const cls = ['month-pill'];
      if (m === state.selectedMonth) cls.push('active');
      if (completedSet[m]) cls.push('has-draw');
      return '<button type="button" class="' + cls.join(' ') + '" data-pay-month="' + m + '">' + escapeHtml(label) + '</button>';
    }).join('');

    pillsEl.querySelectorAll('[data-pay-month]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectPaymentMonth(Number(btn.getAttribute('data-pay-month')));
      });
    });
  }

  /* ==========================================================================
     Dashboard Overview
     ========================================================================== */
  function renderDashboardOverview() {
    const k = state.kpis;
    if (!k) return;

    document.getElementById('dashTotalMembers').textContent = k.totalMembers;
    document.getElementById('dashTotalCollected').textContent = formatINR(k.totalCollectedAmount);
    document.getElementById('dashPaidRecordsSub').textContent = k.totalPaidRecords + ' പേയ്മെന്റുകൾ';
    document.getElementById('dashTotalPending').textContent = k.totalPendingCount;
    document.getElementById('dashCurrentMonthTitle').textContent = (k.currentMonthLabel || 'നടപ്പ് മാസം') + ' (Paid / Pending)';
    document.getElementById('dashCurrentMonthStats').textContent = k.currentMonthPaidCount + ' Paid / ' + k.currentMonthPendingCount + ' Pending';
    document.getElementById('dashCurrentMonthAmount').textContent = formatINR(k.currentMonthCollectedAmount) + ' ലഭിച്ചു';
    const totalMonths = Math.max(1, Number((state.settings && state.settings.totalMonths) || 17));
    document.getElementById('dashDrawsCompleted').textContent = k.drawsCompleted + ' / ' + totalMonths;

    const recentDrawsBody = document.getElementById('dashRecentDrawsBody');
    const completed = state.drawHistory.filter(function (d) { return d.status === 'COMPLETED'; }).slice(0, 6);
    recentDrawsBody.innerHTML = completed.length === 0
      ? '<tr><td colspan="3" style="text-align:center;color:var(--text-muted);">നറുക്കെടുപ്പുകൾ ഒന്നും നടന്നിട്ടില്ല.</td></tr>'
      : completed.map(function (d) {
          return '<tr>' +
            '<td><strong>' + escapeHtml(d.monthLabel) + '</strong></td>' +
            '<td>' + escapeHtml(d.winnerName) + ' <span class="badge badge-blue">' + escapeHtml(d.winnerMemberId) + '</span></td>' +
            '<td><span class="badge badge-paid">COMPLETED</span></td>' +
          '</tr>';
        }).join('');

    const auditList = document.getElementById('dashRecentAuditList');
    const logs = state.auditLogs.slice(0, 8);
    auditList.innerHTML = logs.length === 0
      ? '<p style="color:var(--text-muted);">ലോഗുകൾ ഇല്ല.</p>'
      : logs.map(function (l) {
          return '<div class="member-status-item">' +
            '<div>' +
              '<span class="badge badge-blue" style="margin-right:6px;">' + escapeHtml(l.action) + '</span>' +
              '<span style="font-size:13px;">' + escapeHtml(l.details) + '</span>' +
            '</div>' +
            '<span style="font-size:11.5px;color:var(--text-muted);white-space:nowrap;">' + escapeHtml(l.timestamp) + '</span>' +
          '</div>';
        }).join('');
  }

  /* ==========================================================================
     Member Management
     ========================================================================== */
  function renderMembersTable() {
    const query = (document.getElementById('memberSearchInput').value || '').trim().toLowerCase();
    const filtered = state.members.filter(function (m) {
      if (!query) return true;
      return m.name.toLowerCase().indexOf(query) !== -1 ||
        m.memberId.toLowerCase().indexOf(query) !== -1 ||
        String(m.phone).toLowerCase().indexOf(query) !== -1;
    });

    document.getElementById('membersCountText').textContent =
      'ആകെ അംഗങ്ങൾ: ' + state.members.length + ' (അംഗസംഖ്യയ്ക്ക് പരിധിയില്ല)';

    const tbody = document.getElementById('membersTableBody');
    if (filtered.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:24px;">അംഗങ്ങളെ കണ്ടെത്തിയില്ല.</td></tr>';
      return;
    }

    tbody.innerHTML = filtered.map(function (m) {
      return '<tr>' +
        '<td><span class="badge badge-blue">' + escapeHtml(m.memberId) + '</span></td>' +
        '<td><strong>' + escapeHtml(m.name) + '</strong></td>' +
        '<td>' + escapeHtml(m.phone) + '</td>' +
        '<td>' + escapeHtml(m.address || '-') + '</td>' +
        '<td>' +
          '<div style="display:flex;gap:6px;">' +
            '<button type="button" class="btn btn-outline btn-sm" data-edit-member="' + escapeHtml(m.memberId) + '">എഡിറ്റ്</button>' +
            '<button type="button" class="btn btn-danger btn-sm" data-delete-member="' + escapeHtml(m.memberId) + '">നീക്കം ചെയ്യുക</button>' +
          '</div>' +
        '</td>' +
      '</tr>';
    }).join('');

    tbody.querySelectorAll('[data-edit-member]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const id = btn.getAttribute('data-edit-member');
        const member = state.members.find(function (m) { return m.memberId === id; });
        if (member) openMemberModal('edit', member);
      });
    });

    tbody.querySelectorAll('[data-delete-member]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        confirmDeleteMember(btn.getAttribute('data-delete-member'));
      });
    });
  }

  function openMemberModal(mode, member) {
    document.getElementById('memberFormMode').value = mode;
    const idInp = document.getElementById('memberIdInput');
    const nameInp = document.getElementById('memberNameInput');
    const phoneInp = document.getElementById('memberPhoneInput');
    const addrInp = document.getElementById('memberAddressInput');

    if (mode === 'edit' && member) {
      document.getElementById('memberModalTitle').textContent = 'അംഗത്തിന്റെ വിവരങ്ങൾ എഡിറ്റ് ചെയ്യുക';
      idInp.value = member.memberId;
      idInp.readOnly = true;
      idInp.style.background = 'var(--bg-subtle)';
      document.getElementById('memberIdHint').textContent = 'അക്കൗണ്ട് സുരക്ഷയ്ക്കായി Member ID മാറ്റാനാവില്ല.';
      nameInp.value = member.name;
      phoneInp.value = member.phone;
      addrInp.value = member.address || '';
    } else {
      document.getElementById('memberModalTitle').textContent = 'പുതിയ അംഗത്തെ ചേർക്കുക';
      idInp.value = '';
      idInp.readOnly = false;
      idInp.style.background = '';
      document.getElementById('memberIdHint').textContent = 'തനതായ ID നൽകുക (ഉദാ: SK-001) അല്ലെങ്കിൽ ഓട്ടോ-ജനറേറ്റ് ആകാൻ ഒഴിച്ചിടുക.';
      nameInp.value = '';
      phoneInp.value = '';
      addrInp.value = '';
    }

    openModal('memberModal');
    nameInp.focus();
  }

  async function handleMemberSubmit(e) {
    e.preventDefault();
    const mode = document.getElementById('memberFormMode').value;
    const payload = {
      memberId: document.getElementById('memberIdInput').value.trim(),
      name: document.getElementById('memberNameInput').value.trim(),
      phone: document.getElementById('memberPhoneInput').value.trim(),
      address: document.getElementById('memberAddressInput').value.trim()
    };

    const btn = document.getElementById('memberSaveBtn');
    btn.disabled = true;

    try {
      if (mode === 'edit') {
        await window.SKApi.updateMember(payload);
        showToast('അംഗത്തിന്റെ വിവരങ്ങൾ അപ്ഡേറ്റ് ചെയ്തു.', 'success');
      } else {
        await window.SKApi.addMember(payload);
        showToast('പുതിയ അംഗത്തെ വിജയകരമായി ചേർത്തു.', 'success');
      }
      closeModal('memberModal');
      await loadDashboard(state.selectedMonth);
    } catch (err) {
      showToast(err.message || 'സേവ് ചെയ്യുന്നതിൽ പിശക്.', 'error');
    } finally {
      btn.disabled = false;
    }
  }

  async function confirmDeleteMember(memberId) {
    const member = state.members.find(function (m) { return m.memberId === memberId; });
    if (!member) return;

    const confirmed = await confirmDialog({
      title: 'അംഗത്തെ നീക്കം ചെയ്യണോ?',
      message: '"' + member.name + '" (' + member.memberId + ') എന്ന അംഗത്തെയും അവരുടെ പേയ്മെന്റ് രേഖകളെയും നീക്കം ചെയ്യാൻ ഉറപ്പാണോ? (മുൻപ് നേടിയ നറുക്കെടുപ്പ് ചരിത്രം സുരക്ഷിതമായി നിലനിൽക്കും).',
      confirmText: 'അതെ, നീക്കം ചെയ്യുക (Delete)',
      danger: true
    });
    if (!confirmed) return;

    try {
      await window.SKApi.deleteMember(memberId);
      showToast('അംഗത്തെ നീക്കം ചെയ്തു.', 'success');
      await loadDashboard(state.selectedMonth);
    } catch (err) {
      showToast(err.message || 'നീക്കം ചെയ്യാനായില്ല.', 'error');
    }
  }

  function exportMembersCsv() {
    if (state.members.length === 0) {
      showToast('എക്സ്പോർട്ട് ചെയ്യാൻ അംഗങ്ങളില്ല.', 'error');
      return;
    }
    const headers = ['Member ID', 'Name', 'Phone', 'Address', 'Status', 'Joined At'];
    const rows = state.members.map(function (m) {
      return [m.memberId, m.name, m.phone, m.address, m.status, m.joinedAt];
    });
    downloadCSV('skssf-athippaly-members.csv', headers, rows);
  }

  /* ==========================================================================
     Monthly Payment Management (12 Months)
     ========================================================================== */
  async function selectPaymentMonth(monthNumber) {
    state.selectedMonth = monthNumber;
    populateMonthSelectors();
    try {
      const mp = await window.SKApi.getMonthPayments(monthNumber);
      state.monthPayments = mp;
      renderPaymentsView();
    } catch (err) {
      showToast(err.message || 'മാസത്തെ അടവുകൾ ലോഡ് ചെയ്യാനായില്ല.', 'error');
    }
  }

  function renderPaymentsView() {
    const mp = state.monthPayments;
    if (!mp) return;

    document.getElementById('paySummaryPaid').textContent = 'PAID: ' + mp.paidMembers.length;
    document.getElementById('paySummaryPending').textContent = 'PENDING: ' + mp.pendingMembers.length;
    document.getElementById('paySummaryCollected').textContent = 'ലഭിച്ച തുക: ' + formatINR(mp.collectedAmount);
    document.getElementById('adminPaidListBadge').textContent = mp.paidMembers.length + ' പേർ';
    document.getElementById('adminPendingListBadge').textContent = mp.pendingMembers.length + ' പേർ';

    const query = (document.getElementById('paymentSearchInput').value || '').trim().toLowerCase();
    const rows = mp.allMembers.filter(function (row) {
      if (!query) return true;
      return row.name.toLowerCase().indexOf(query) !== -1 ||
        row.memberId.toLowerCase().indexOf(query) !== -1;
    });

    const tbody = document.getElementById('paymentsTableBody');
    if (rows.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--text-muted);padding:24px;">അംഗങ്ങളെ കണ്ടെത്തിയില്ല.</td></tr>';
    } else {
      tbody.innerHTML = rows.map(function (r) {
        const isPaid = r.status === 'PAID';
        const statusBadge = isPaid
          ? '<span class="badge badge-paid"><span class="dot dot-green"></span> PAID</span>'
          : '<span class="badge badge-pending"><span class="dot dot-red"></span> PENDING</span>';

        return '<tr>' +
          '<td><span class="badge badge-blue">' + escapeHtml(r.memberId) + '</span></td>' +
          '<td><strong>' + escapeHtml(r.name) + '</strong></td>' +
          '<td>' + statusBadge + '</td>' +
          '<td>' + (isPaid ? '<strong>' + formatINR(r.amount) + '</strong>' : '-') + '</td>' +
          '<td>' + escapeHtml(r.paymentDate || '-') + '</td>' +
          '<td>' + escapeHtml(r.reference || '-') + '</td>' +
          '<td>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
              (isPaid
                ? '<button type="button" class="btn btn-outline btn-sm" data-edit-pay="' + escapeHtml(r.memberId) + '">എഡിറ്റ്</button>'
                : '<button type="button" class="btn btn-success btn-sm" data-quick-paid="' + escapeHtml(r.memberId) + '">PAID ആക്കുക</button>' +
                  '<button type="button" class="btn btn-outline btn-sm" data-edit-pay="' + escapeHtml(r.memberId) + '">വിശദമായി</button>') +
            '</div>' +
          '</td>' +
        '</tr>';
      }).join('');

      tbody.querySelectorAll('[data-edit-pay]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          openPaymentModal(btn.getAttribute('data-edit-pay'));
        });
      });

      tbody.querySelectorAll('[data-quick-paid]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          quickMarkPaid(btn.getAttribute('data-quick-paid'));
        });
      });
    }

    // Auto-generated PAID MEMBERS LIST
    const paidListEl = document.getElementById('adminPaidMembersList');
    paidListEl.innerHTML = mp.paidMembers.length === 0
      ? '<p style="color:var(--text-muted);margin:8px 0;">ഈ മാസം ഇതുവരെ ആരും പണമടച്ചിട്ടില്ല.</p>'
      : mp.paidMembers.map(function (m) {
          return '<div class="member-status-item paid">' +
            '<div>' +
              '<strong>' + escapeHtml(m.name) + '</strong> <span style="font-size:12px;color:var(--text-muted);">(' + escapeHtml(m.memberId) + ')</span><br>' +
              '<span style="font-size:12px;color:var(--sk-green-dark);">' + formatINR(m.amount) + ' • ' + escapeHtml(m.paymentDate || '') + (m.reference ? ' • ' + escapeHtml(m.reference) : '') + '</span>' +
            '</div>' +
            '<span class="badge badge-paid">PAID</span>' +
          '</div>';
        }).join('');

    // Auto-generated PENDING MEMBERS LIST
    const pendingListEl = document.getElementById('adminPendingMembersList');
    pendingListEl.innerHTML = mp.pendingMembers.length === 0
      ? '<p style="color:var(--sk-green-dark);font-weight:700;margin:8px 0;">എല്ലാ അംഗങ്ങളും പണമടച്ചു കഴിഞ്ഞു!</p>'
      : mp.pendingMembers.map(function (m) {
          return '<div class="member-status-item pending">' +
            '<div>' +
              '<strong>' + escapeHtml(m.name) + '</strong> <span style="font-size:12px;color:var(--text-muted);">(' + escapeHtml(m.memberId) + ')</span><br>' +
              '<span style="font-size:12px;color:var(--text-muted);">' + escapeHtml(m.phone) + '</span>' +
            '</div>' +
            '<button type="button" class="btn btn-success btn-sm" data-pending-mark-paid="' + escapeHtml(m.memberId) + '">PAID</button>' +
          '</div>';
        }).join('');

    pendingListEl.querySelectorAll('[data-pending-mark-paid]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openPaymentModal(btn.getAttribute('data-pending-mark-paid'), true);
      });
    });

    // Monthly Payment History
    const histBody = document.getElementById('monthPaymentHistoryBody');
    histBody.innerHTML = (!mp.paymentHistory || mp.paymentHistory.length === 0)
      ? '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:20px;">ഈ മാസത്തെ അടവ് ചരിത്രം ലഭ്യമല്ല.</td></tr>'
      : mp.paymentHistory.map(function (h) {
          return '<tr>' +
            '<td><strong>' + escapeHtml(h.memberName) + '</strong> (' + escapeHtml(h.memberId) + ')</td>' +
            '<td><span class="badge ' + (h.status === 'PAID' ? 'badge-paid' : 'badge-pending') + '">' + escapeHtml(h.status) + '</span></td>' +
            '<td>' + formatINR(h.amount) + '</td>' +
            '<td>' + escapeHtml(h.paymentDate || '-') + '</td>' +
            '<td>' + escapeHtml(h.reference || '-') + '</td>' +
            '<td>' + escapeHtml(h.updatedBy || '-') + '</td>' +
          '</tr>';
        }).join('');
  }

  function openPaymentModal(memberId, presetPaid) {
    const mp = state.monthPayments;
    if (!mp) return;
    const row = mp.allMembers.find(function (m) { return m.memberId === memberId; });
    if (!row) return;

    document.getElementById('payMonthInput').value = mp.monthNumber;
    document.getElementById('payMemberIdInput').value = row.memberId;
    document.getElementById('payMemberDisplayName').textContent = row.name + ' (' + row.memberId + ')';
    document.getElementById('payMonthDisplayLabel').textContent = mp.monthLabel;

    const status = presetPaid ? 'PAID' : row.status;
    document.getElementById('payStatusInput').value = status;
    document.getElementById('payAmountInput').value = status === 'PAID'
      ? (row.amount || mp.defaultAmount || 1000)
      : (row.amount || 0);
    document.getElementById('payDateInput').value = row.paymentDate || getTodayISO();
    document.getElementById('payRefInput').value = row.reference || '';

    openModal('paymentModal');
  }

  async function quickMarkPaid(memberId) {
    const mp = state.monthPayments;
    if (!mp) return;
    try {
      const updated = await window.SKApi.savePayment({
        monthNumber: mp.monthNumber,
        memberId: memberId,
        status: 'PAID',
        amount: mp.defaultAmount || (state.settings && state.settings.monthlyAmount) || 1000,
        paymentDate: getTodayISO(),
        reference: 'Marked Paid'
      });
      state.monthPayments = updated;
      showToast('പേയ്മെന്റ് PAID ആയി രേഖപ്പെടുത്തി.', 'success');
      await loadDashboard(state.selectedMonth);
    } catch (err) {
      showToast(err.message || 'അടവ് രേഖപ്പെടുത്താനായില്ല.', 'error');
    }
  }

  async function handlePaymentSubmit(e) {
    e.preventDefault();
    const btn = document.getElementById('paymentSaveBtn');
    btn.disabled = true;

    try {
      const payload = {
        monthNumber: Number(document.getElementById('payMonthInput').value),
        memberId: document.getElementById('payMemberIdInput').value,
        status: document.getElementById('payStatusInput').value,
        amount: Number(document.getElementById('payAmountInput').value),
        paymentDate: document.getElementById('payDateInput').value,
        reference: document.getElementById('payRefInput').value.trim()
      };
      const updated = await window.SKApi.savePayment(payload);
      state.monthPayments = updated;
      closeModal('paymentModal');
      showToast('അടവ് വിവരങ്ങൾ സേവ് ചെയ്തു.', 'success');
      await loadDashboard(state.selectedMonth);
    } catch (err) {
      showToast(err.message || 'അപ്ഡേറ്റ് പരാജയപ്പെട്ടു.', 'error');
    } finally {
      btn.disabled = false;
    }
  }

  function exportMonthPaymentsCsv() {
    const mp = state.monthPayments;
    if (!mp || mp.allMembers.length === 0) {
      showToast('എക്സ്പോർട്ട് ചെയ്യാൻ വിവരങ്ങളില്ല.', 'error');
      return;
    }
    const headers = ['Month', 'Member ID', 'Name', 'Phone', 'Status', 'Amount (INR)', 'Payment Date', 'Reference'];
    const rows = mp.allMembers.map(function (r) {
      return [mp.monthLabel, r.memberId, r.name, r.phone, r.status, r.amount, r.paymentDate, r.reference];
    });
    downloadCSV('skssf-payments-month-' + mp.monthNumber + '.csv', headers, rows);
  }

  /* ==========================================================================
     Configurable Monthly Lucky Draw System
     ========================================================================== */
  async function selectDrawMonth(monthNumber) {
    state.drawMonth = monthNumber;
    populateMonthSelectors();
    await loadDrawMonthData();
  }

  async function loadDrawMonthData() {
    try {
      state.drawMonthPayments = await window.SKApi.getMonthPayments(state.drawMonth);
      renderDrawTab();
    } catch (err) {
      showToast(err.message || 'നറുക്കെടുപ്പ് വിവരങ്ങൾ ലഭിച്ചില്ല.', 'error');
    }
  }

  function renderDrawTab() {
    const mp = state.drawMonthPayments;
    if (!mp || !state.settings) return;

    const completedDraw = state.drawHistory.find(function (d) {
      return Number(d.monthNumber) === state.drawMonth && d.status === 'COMPLETED';
    });

    const activeRule = completedDraw
      ? completedDraw.eligibilityRule
      : (state.settings.drawEligibilityRule || 'PAID_ONLY');

    const ruleSelect = document.getElementById('drawRuleSelect');
    ruleSelect.value = activeRule;
    ruleSelect.disabled = Boolean(completedDraw);

    const pastWinnerIds = {};
    state.drawHistory.forEach(function (d) {
      if (d.status === 'COMPLETED' && Number(d.monthNumber) !== state.drawMonth) {
        pastWinnerIds[d.winnerMemberId] = true;
      }
    });
    const basePool = activeRule === 'ALL_MEMBERS' ? state.members : mp.paidMembers;
    const eligible = basePool.filter(function (m) { return !pastWinnerIds[m.memberId]; });
    document.getElementById('drawActiveRuleDisplay').textContent = formatEligibilityRule(activeRule) + ' • മുൻ വിജയികളെ ഒഴിവാക്കി';
    document.getElementById('drawEligibleCountText').textContent =
      'യോഗ്യരായ അംഗങ്ങൾ: ' + eligible.length + ' (ആകെ അംഗങ്ങൾ: ' + state.members.length + ')';

    document.getElementById('drawMonthBadge').textContent = mp.monthLabel;
    document.getElementById('eligiblePoolCount').textContent = eligible.length;

    const poolEl = document.getElementById('eligiblePoolList');
    poolEl.innerHTML = eligible.length === 0
      ? '<span class="badge badge-pending">ഈ നിയമപ്രകാരം യോഗ്യരായ അംഗങ്ങളില്ല.</span>'
      : eligible.map(function (m) {
          return '<span class="badge badge-blue">' + escapeHtml(m.name) + ' (' + escapeHtml(m.memberId) + ')</span>';
        }).join('');

    const drum = document.getElementById('drawDrum');
    const drumLabel = document.getElementById('drawDrumLabel');
    const drumName = document.getElementById('drawDrumName');
    const drumId = document.getElementById('drawDrumId');
    const meta = document.getElementById('drawCompletedMeta');
    const startBtn = document.getElementById('startDrawBtn');
    const resetBtn = document.getElementById('resetDrawBtn');

    if (completedDraw) {
      drum.className = 'draw-drum winner-revealed';
      drumLabel.textContent = 'നറുക്കെടുപ്പ് പൂർത്തിയായി (OFFICIAL WINNER)';
      drumName.textContent = completedDraw.winnerName;
      drumId.textContent = 'ID: ' + completedDraw.winnerMemberId;
      meta.innerHTML =
        'തീയതി &amp; സമയം: <strong>' + escapeHtml(completedDraw.drawDateTime) + '</strong> • ' +
        'യോഗ്യർ: <strong>' + completedDraw.eligibleCount + '</strong> • ' +
        'നടത്തിയത്: <strong>' + escapeHtml(completedDraw.conductedBy) + '</strong>';
      startBtn.classList.add('hidden');
      resetBtn.classList.remove('hidden');
    } else if (!state.isDrawing) {
      drum.className = 'draw-drum';
      drumLabel.textContent = 'നറുക്കെടുപ്പിന് തയ്യാർ';
      drumName.textContent = eligible.length > 0 ? eligible.length + ' അംഗങ്ങൾ തയ്യാർ' : 'യോഗ്യരായ അംഗങ്ങളില്ല';
      drumId.textContent = formatEligibilityRule(activeRule);
      meta.textContent = '';
      startBtn.classList.remove('hidden');
      startBtn.disabled = eligible.length === 0;
      resetBtn.classList.add('hidden');
    }

    // Manual Winner Card (visible only when selected month is not yet drawn)
    const manualCard = document.getElementById('manualWinnerCard');
    const manualSelect = document.getElementById('manualWinnerSelect');
    if (manualCard && manualSelect) {
      manualCard.classList.toggle('hidden', Boolean(completedDraw));
      manualSelect.innerHTML = state.members.length === 0
        ? '<option value="">ആദ്യം അംഗങ്ങളെ ചേർക്കുക</option>'
        : state.members.map(function (m) {
            return '<option value="' + escapeHtml(m.memberId) + '">' + escapeHtml(m.name) + ' (' + escapeHtml(m.memberId) + ')</option>';
          }).join('');
      document.getElementById('saveManualWinnerBtn').disabled = state.members.length === 0;
    }

    // Draw History & Audit Table
    const histBody = document.getElementById('adminDrawHistoryBody');
    histBody.innerHTML = state.drawHistory.length === 0
      ? '<tr><td colspan="7" style="text-align:center;color:var(--text-muted);padding:20px;">ഇതുവരെ നറുക്കെടുപ്പുകൾ നടന്നിട്ടില്ല.</td></tr>'
      : state.drawHistory.map(function (d) {
          const isReset = d.status === 'RESET';
          const statusCell = isReset
            ? '<span class="badge badge-pending">RESET</span><div class="form-hint">' + escapeHtml(d.resetReason) + ' (' + escapeHtml(d.resetBy) + ')</div>'
            : '<span class="badge badge-paid">COMPLETED</span>';
          return '<tr class="' + (!isReset ? 'row-highlight' : '') + '">' +
            '<td><strong>' + escapeHtml(d.monthLabel) + '</strong></td>' +
            '<td><strong>' + escapeHtml(d.winnerName) + '</strong></td>' +
            '<td><span class="badge badge-blue">' + escapeHtml(d.winnerMemberId) + '</span></td>' +
            '<td>' + escapeHtml(d.drawDateTime) + '</td>' +
            '<td>' + escapeHtml(d.eligibilityRule) + ' (' + d.eligibleCount + ')</td>' +
            '<td>' + statusCell + '</td>' +
            '<td><button type="button" class="btn btn-danger btn-sm" data-delete-draw="' + escapeHtml(d.drawId) + '">നീക്കം ചെയ്യുക</button></td>' +
          '</tr>';
        }).join('');

    histBody.querySelectorAll('[data-delete-draw]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        confirmDeleteDraw(btn.getAttribute('data-delete-draw'));
      });
    });
  }

  async function handleDrawRuleChange() {
    const newRule = document.getElementById('drawRuleSelect').value;
    try {
      await window.SKApi.updateSettings({ drawEligibilityRule: newRule });
      state.settings.drawEligibilityRule = newRule;
      showToast('നറുക്കെടുപ്പ് യോഗ്യതാ നിയമം അപ്ഡേറ്റ് ചെയ്തു.', 'success');
      renderDrawTab();
    } catch (err) {
      showToast(err.message || 'നിയമം മാറ്റാനായില്ല.', 'error');
    }
  }

  async function handleStartDraw() {
    if (state.isDrawing) return;
    const rule = document.getElementById('drawRuleSelect').value;
    const mp = state.drawMonthPayments;
    const eligible = rule === 'ALL_MEMBERS' ? state.members : mp.paidMembers;

    if (!eligible || eligible.length === 0) {
      showToast('നറുക്കെടുപ്പിന് യോഗ്യരായ അംഗങ്ങളില്ല.', 'error');
      return;
    }

    const ok = await confirmDialog({
      title: mp.monthLabel + ' — നറുക്കെടുപ്പ് സ്ഥിരീകരണം',
      message: 'നിയമം: ' + formatEligibilityRule(rule) + ' | യോഗ്യരായ അംഗങ്ങൾ: ' + eligible.length + '. നറുക്കെടുപ്പ് ആരംഭിച്ചാൽ വിജയിയെ സ്വയമേവ സേവ് ചെയ്യുന്നതാണ്. തുടരണോ?',
      confirmText: 'അതെ, നറുക്കെടുപ്പ് തുടങ്ങുക'
    });
    if (!ok) return;

    state.isDrawing = true;
    const startBtn = document.getElementById('startDrawBtn');
    const drum = document.getElementById('drawDrum');
    const drumLabel = document.getElementById('drawDrumLabel');
    const drumName = document.getElementById('drawDrumName');
    const drumId = document.getElementById('drawDrumId');
    const meta = document.getElementById('drawCompletedMeta');

    startBtn.disabled = true;
    drum.className = 'draw-drum spinning';
    drumLabel.textContent = 'സുരക്ഷിത റാൻഡം തിരഞ്ഞെടുപ്പ് നടക്കുന്നു...';
    meta.textContent = '';

    try {
      // Server performs authoritative random draw & persists atomically first
      const result = await window.SKApi.runDraw(state.drawMonth, rule);
      const pool = (result.eligibleMembers && result.eligibleMembers.length > 0) ? result.eligibleMembers : eligible;
      const winner = result.drawRecord;

      // Exciting 3.2-second animated shuffle decelerating onto the server-chosen winner
      await runDrawAnimation(pool, winner, drumName, drumId);

      drum.className = 'draw-drum winner-revealed';
      drumLabel.textContent = 'അഭിനന്ദനങ്ങൾ! മാസത്തെ വിജയി (WINNER)';
      drumName.textContent = winner.winnerName;
      drumId.textContent = 'ID: ' + winner.winnerMemberId;
      meta.innerHTML = 'തീയതി &amp; സമയം: <strong>' + escapeHtml(winner.drawDateTime) + '</strong>';

      showToast('വിജയി: ' + winner.winnerName + ' (' + winner.winnerMemberId + ')', 'success');
      state.isDrawing = false;
      await loadDashboard(state.selectedMonth);
    } catch (err) {
      state.isDrawing = false;
      drum.className = 'draw-drum';
      showToast(err.message || 'നറുക്കെടുപ്പ് പരാജയപ്പെട്ടു.', 'error');
      renderDrawTab();
    }
  }

  function runDrawAnimation(pool, winner, nameEl, idEl) {
    return new Promise(function (resolve) {
      let step = 0;
      const totalSteps = 26;

      function tick() {
        step++;
        if (step >= totalSteps) {
          nameEl.textContent = winner.winnerName;
          idEl.textContent = 'ID: ' + winner.winnerMemberId;
          resolve();
          return;
        }
        const pick = pool[Math.floor(Math.random() * pool.length)];
        nameEl.textContent = pick.name;
        idEl.textContent = 'ID: ' + pick.memberId;

        // Smooth deceleration from 65ms up to 280ms
        const delay = 65 + Math.floor((step / totalSteps) * (step / totalSteps) * 220);
        setTimeout(tick, delay);
      }

      tick();
    });
  }

  async function handleManualWinnerSubmit(e) {
    e.preventDefault();
    const memberId = document.getElementById('manualWinnerSelect').value;
    const drawDateTime = document.getElementById('manualDrawDateInput').value.trim();
    if (!memberId) {
      showToast('ദയവായി ഒരു അംഗത്തെ തിരഞ്ഞെടുക്കുക.', 'error');
      return;
    }

    const member = state.members.find(function (m) { return m.memberId === memberId; });
    const mp = state.drawMonthPayments;
    const ok = await confirmDialog({
      title: (mp ? mp.monthLabel : 'മാസം ' + state.drawMonth) + ' — വിജയിയെ സ്ഥിരീകരിക്കുക',
      message: '"' + (member ? member.name : memberId) + '" (' + memberId + ') എന്ന അംഗത്തെ ഈ മാസത്തെ നറുക്കെടുപ്പ് വിജയിയായി രേഖപ്പെടുത്തണോ?',
      confirmText: 'അതെ, സേവ് ചെയ്യുക'
    });
    if (!ok) return;

    const btn = document.getElementById('saveManualWinnerBtn');
    btn.disabled = true;
    try {
      await window.SKApi.recordManualWinner(state.drawMonth, memberId, drawDateTime);
      document.getElementById('manualDrawDateInput').value = '';
      showToast('വിജയിയെ വിജയകരമായി രേഖപ്പെടുത്തി.', 'success');
      await loadDashboard(state.selectedMonth);
    } catch (err) {
      showToast(err.message || 'സേവ് ചെയ്യുന്നതിൽ പിശക്.', 'error');
    } finally {
      btn.disabled = false;
    }
  }

  async function confirmDeleteDraw(drawId) {
    const draw = state.drawHistory.find(function (d) { return d.drawId === drawId; });
    if (!draw) return;

    const ok = await confirmDialog({
      title: 'നറുക്കെടുപ്പ് വിജയിയെ നീക്കം ചെയ്യണോ?',
      message: draw.monthLabel + ' വിജയിയായ "' + draw.winnerName + '" (' + draw.winnerMemberId + ') എന്ന രേഖ പൂർണ്ണമായും നീക്കം ചെയ്യാൻ ഉറപ്പാണോ?',
      confirmText: 'അതെ, നീക്കം ചെയ്യുക (Delete)',
      danger: true
    });
    if (!ok) return;

    try {
      await window.SKApi.deleteDraw(drawId);
      showToast('നറുക്കെടുപ്പ് രേഖ നീക്കം ചെയ്തു.', 'success');
      await loadDashboard(state.selectedMonth);
    } catch (err) {
      showToast(err.message || 'നീക്കം ചെയ്യാനായില്ല.', 'error');
    }
  }

  async function handleResetDraw() {
    const mp = state.drawMonthPayments;
    const reason = await confirmDialog({
      title: 'നറുക്കെടുപ്പ് റീസെറ്റ് ചെയ്യണോ?',
      message: (mp ? mp.monthLabel : 'ഈ മാസത്തെ') + ' നറുക്കെടുപ്പ് റീസെറ്റ് ചെയ്താൽ പഴയ രേഖ Audit Log-ൽ RESET ആയി സൂക്ഷിക്കുകയും പുതിയ നറുക്കെടുപ്പിന് അനുമതി നൽകുകയും ചെയ്യും.',
      confirmText: 'റീസെറ്റ് സ്ഥിരീകരിക്കുക (Reset Draw)',
      danger: true,
      requireReason: true,
      reasonLabel: 'റീസെറ്റ് ചെയ്യാനുള്ള കാരണം (Audit Log-ൽ രേഖപ്പെടുത്തും):',
      reasonPlaceholder: 'ഉദാ: സാങ്കേതിക പിശക് കാരണം പുനർനറുക്കെടുപ്പ്...'
    });
    if (!reason) return;

    try {
      await window.SKApi.resetDraw(state.drawMonth, reason);
      showToast('നറുക്കെടുപ്പ് റീസെറ്റ് ചെയ്തു. ചരിത്രം Audit Log-ൽ രേഖപ്പെടുത്തി.', 'success');
      await loadDashboard(state.selectedMonth);
    } catch (err) {
      showToast(err.message || 'റീസെറ്റ് പരാജയപ്പെട്ടു.', 'error');
    }
  }

  /* ==========================================================================
     Monthly Reports (PDF Print & CSV Export)
     ========================================================================== */
  async function loadReport(monthNumber) {
    state.reportMonth = monthNumber;
    const area = document.getElementById('reportContentArea');
    area.innerHTML = '<div class="loading-box"><div class="spinner"></div><span>റിപ്പോർട്ട് തയ്യാറാക്കുന്നു...</span></div>';

    try {
      const rep = await window.SKApi.getMonthlyReport(monthNumber);
      state.currentReport = rep;

      document.getElementById('printOrgTitle').textContent = rep.organizationName;
      document.getElementById('printKuriTitle').textContent = rep.kuriTitle + ' (' + rep.kuriYear + ') — മാസാന്ത റിപ്പോർട്ട്';
      document.getElementById('printMonthBadge').textContent = rep.monthLabel;
      document.getElementById('printTimestamp').textContent = 'തയ്യാറാക്കിയ സമയം: ' + rep.generatedAt;

      const winnerHtml = rep.winner
        ? '<div class="alert alert-success" style="justify-content:space-between;align-items:center;">' +
            '<div><strong>മാസത്തെ വിജയി: ' + escapeHtml(rep.winner.winnerName) + '</strong> (' + escapeHtml(rep.winner.winnerMemberId) + ')<br>' +
            '<span style="font-size:12.5px;">തീയതി: ' + escapeHtml(rep.winner.drawDateTime) + ' • നിയമം: ' + escapeHtml(rep.winner.eligibilityRule) + '</span></div>' +
            '<span class="badge badge-paid">DRAWN</span>' +
          '</div>'
        : '<div class="alert alert-info">ഈ മാസത്തെ നറുക്കെടുപ്പ് ഇതുവരെ നടന്നിട്ടില്ല.</div>';

      const paidRowsHtml = rep.paidMembers.length === 0
        ? '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);">പണമടച്ച അംഗങ്ങളില്ല.</td></tr>'
        : rep.paidMembers.map(function (m) {
            return '<tr>' +
              '<td>' + escapeHtml(m.memberId) + '</td>' +
              '<td><strong>' + escapeHtml(m.name) + '</strong></td>' +
              '<td>' + formatINR(m.amount) + '</td>' +
              '<td>' + escapeHtml(m.paymentDate || '-') + '</td>' +
              '<td>' + escapeHtml(m.reference || '-') + '</td>' +
            '</tr>';
          }).join('');

      const pendingRowsHtml = rep.pendingMembers.length === 0
        ? '<tr><td colspan="3" style="text-align:center;color:var(--sk-green-dark);font-weight:700;">ബാക്കിയുള്ള അംഗങ്ങളില്ല.</td></tr>'
        : rep.pendingMembers.map(function (m) {
            return '<tr>' +
              '<td>' + escapeHtml(m.memberId) + '</td>' +
              '<td><strong>' + escapeHtml(m.name) + '</strong></td>' +
              '<td>' + escapeHtml(m.phone) + '</td>' +
            '</tr>';
          }).join('');

      const historyRowsHtml = rep.paymentHistory.length === 0
        ? '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);">പേയ്മെന്റ് ചരിത്രമില്ല.</td></tr>'
        : rep.paymentHistory.map(function (h) {
            return '<tr>' +
              '<td>' + escapeHtml(h.memberName) + ' (' + escapeHtml(h.memberId) + ')</td>' +
              '<td><span class="badge ' + (h.status === 'PAID' ? 'badge-paid' : 'badge-pending') + '">' + escapeHtml(h.status) + '</span></td>' +
              '<td>' + formatINR(h.amount) + '</td>' +
              '<td>' + escapeHtml(h.paymentDate || '-') + '</td>' +
              '<td>' + escapeHtml(h.reference || '-') + '</td>' +
            '</tr>';
          }).join('');

      area.innerHTML =
        '<div class="kpi-grid" style="margin-bottom:18px;">' +
          '<div class="kpi-card"><span class="kpi-label">ആകെ അംഗങ്ങൾ</span><div class="kpi-value">' + rep.totalMembers + '</div></div>' +
          '<div class="kpi-card kpi-green"><span class="kpi-label">പണമടച്ചവർ (Paid)</span><div class="kpi-value" style="color:var(--sk-green);">' + rep.paidCount + '</div></div>' +
          '<div class="kpi-card kpi-red"><span class="kpi-label">ബാക്കിയുള്ളവർ (Pending)</span><div class="kpi-value" style="color:var(--sk-red);">' + rep.pendingCount + '</div></div>' +
          '<div class="kpi-card kpi-green"><span class="kpi-label">ആകെ ലഭിച്ച തുക</span><div class="kpi-value" style="color:var(--sk-green);">' + formatINR(rep.totalCollectedAmount) + '</div></div>' +
        '</div>' +
        winnerHtml +
        '<div class="grid-2" style="margin-bottom:18px;">' +
          '<div class="card"><div class="card-header"><h3 class="card-title" style="color:var(--sk-green-dark);">പണമടച്ച അംഗങ്ങൾ (' + rep.paidCount + ')</h3></div>' +
            '<div class="table-wrap"><table><thead><tr><th>ID</th><th>പേര്</th><th>തുക</th><th>തീയതി</th><th>റഫറൻസ്</th></tr></thead><tbody>' + paidRowsHtml + '</tbody></table></div>' +
          '</div>' +
          '<div class="card"><div class="card-header"><h3 class="card-title" style="color:var(--sk-red-dark);">പണമടയ്ക്കാൻ ബാക്കി (' + rep.pendingCount + ')</h3></div>' +
            '<div class="table-wrap"><table><thead><tr><th>ID</th><th>പേര്</th><th>ഫോൺ</th></tr></thead><tbody>' + pendingRowsHtml + '</tbody></table></div>' +
          '</div>' +
        '</div>' +
        '<div class="card"><div class="card-header"><h3 class="card-title">പേയ്മെന്റ് ചരിത്രം (Payment History)</h3></div>' +
          '<div class="table-wrap"><table><thead><tr><th>അംഗം</th><th>നില</th><th>തുക</th><th>തീയതി</th><th>റഫറൻസ്</th></tr></thead><tbody>' + historyRowsHtml + '</tbody></table></div>' +
        '</div>';
    } catch (err) {
      area.innerHTML = '<div class="alert alert-danger">' + escapeHtml(err.message) + '</div>';
    }
  }

  function exportReportCsv() {
    const rep = state.currentReport;
    if (!rep) {
      showToast('റിപ്പോർട്ട് ലോഡ് ചെയ്ത ശേഷം ശ്രമിക്കുക.', 'error');
      return;
    }
    const headers = ['Report Month', 'Section', 'Member ID', 'Member Name', 'Phone', 'Status', 'Amount (INR)', 'Date', 'Reference'];
    const rows = [];

    rows.push([
      rep.monthLabel,
      'SUMMARY',
      '-',
      'Total Members: ' + rep.totalMembers + ' | Paid: ' + rep.paidCount + ' | Pending: ' + rep.pendingCount,
      '-',
      rep.winner ? ('Winner: ' + rep.winner.winnerName + ' (' + rep.winner.winnerMemberId + ')') : 'Draw Pending',
      rep.totalCollectedAmount,
      rep.generatedAt,
      ''
    ]);

    rep.paidMembers.forEach(function (m) {
      rows.push([rep.monthLabel, 'PAID_LIST', m.memberId, m.name, m.phone, 'PAID', m.amount, m.paymentDate, m.reference]);
    });
    rep.pendingMembers.forEach(function (m) {
      rows.push([rep.monthLabel, 'PENDING_LIST', m.memberId, m.name, m.phone, 'PENDING', 0, '', '']);
    });

    downloadCSV('skssf-report-month-' + rep.monthNumber + '.csv', headers, rows);
  }

  /* ==========================================================================
     Settings, Password Change & Audit Logs
     ========================================================================== */
  function renderSettingsAndLogs() {
    const s = state.settings;
    if (s) {
      document.getElementById('setOrgName').value = s.organizationName || '';
      document.getElementById('setKuriTitle').value = s.kuriTitle || '';
      document.getElementById('setKuriYear').value = s.kuriYear || '';
      document.getElementById('setTotalMonths').value = s.totalMonths || 17;
      document.getElementById('setMonthlyAmount').value = s.monthlyAmount || 1000;
      document.getElementById('setCurrentMonth').value = s.currentMonth || 1;
      document.getElementById('setDrawRule').value = s.drawEligibilityRule || 'PAID_ONLY';
      document.getElementById('setContactPerson').value = s.contactPerson || '';
      document.getElementById('setContactPhone').value = s.contactPhone || '';
      document.getElementById('setContactEmail').value = s.contactEmail || '';
      document.getElementById('setContactAddress').value = s.contactAddress || '';
      document.getElementById('setShowPublicStatus').checked = Boolean(s.showPublicMemberStatus);

      const totalMonths = Math.max(1, Number(s.totalMonths || 17));
      const grid = document.getElementById('monthNamesInputsGrid');
      const rawNames = s.monthNames || window.SK_CONFIG.DEFAULT_MONTH_NAMES;
      const monthNames = [];
      for (let i = 0; i < totalMonths; i++) {
        monthNames.push(rawNames[i] || ('മാസം ' + (i + 1)));
      }
      grid.innerHTML = monthNames.map(function (label, idx) {
        return '<div class="form-group">' +
          '<input type="text" class="form-control month-name-input" data-month-idx="' + idx + '" value="' + escapeHtml(label) + '" required>' +
        '</div>';
      }).join('');
    }

    const logBody = document.getElementById('auditLogsTableBody');
    logBody.innerHTML = state.auditLogs.length === 0
      ? '<tr><td colspan="4" style="text-align:center;color:var(--text-muted);">ഓഡിറ്റ് ലോഗുകൾ ഇല്ല.</td></tr>'
      : state.auditLogs.map(function (l) {
          return '<tr>' +
            '<td style="white-space:nowrap;font-size:12px;">' + escapeHtml(l.timestamp) + '</td>' +
            '<td><strong>' + escapeHtml(l.actor) + '</strong></td>' +
            '<td><span class="badge badge-blue">' + escapeHtml(l.action) + '</span></td>' +
            '<td style="font-size:13px;">' + escapeHtml(l.details) + '</td>' +
          '</tr>';
        }).join('');
  }

  async function handleSettingsSubmit(e) {
    e.preventDefault();
    const monthNames = Array.from(document.querySelectorAll('.month-name-input')).map(function (inp) {
      return inp.value.trim();
    });

    const settingsPayload = {
      organizationName: document.getElementById('setOrgName').value.trim(),
      kuriTitle: document.getElementById('setKuriTitle').value.trim(),
      kuriYear: document.getElementById('setKuriYear').value.trim(),
      totalMonths: Number(document.getElementById('setTotalMonths').value),
      monthlyAmount: Number(document.getElementById('setMonthlyAmount').value),
      currentMonth: Number(document.getElementById('setCurrentMonth').value),
      drawEligibilityRule: document.getElementById('setDrawRule').value,
      contactPerson: document.getElementById('setContactPerson').value.trim(),
      contactPhone: document.getElementById('setContactPhone').value.trim(),
      contactEmail: document.getElementById('setContactEmail').value.trim(),
      contactAddress: document.getElementById('setContactAddress').value.trim(),
      showPublicMemberStatus: document.getElementById('setShowPublicStatus').checked,
      monthNames: monthNames
    };

    try {
      await window.SKApi.updateSettings(settingsPayload);
      showToast('ക്രമീകരണങ്ങൾ വിജയകരമായി സേവ് ചെയ്തു.', 'success');
      await loadDashboard(state.selectedMonth);
    } catch (err) {
      showToast(err.message || 'സേവ് ചെയ്യുന്നതിൽ പിശക്.', 'error');
    }
  }

  async function handleChangePasswordSubmit(e) {
    e.preventDefault();
    const currentPassword = document.getElementById('curPasswordInput').value;
    const newPassword = document.getElementById('newPasswordInput').value;
    const confirmPass = document.getElementById('confirmNewPasswordInput').value;

    if (newPassword !== confirmPass) {
      showToast('പുതിയ പാസ്‌വേഡുകൾ തമ്മിൽ പൊരുത്തപ്പെടുന്നില്ല.', 'error');
      return;
    }

    try {
      await window.SKApi.changePassword(currentPassword, newPassword);
      document.getElementById('changePasswordForm').reset();
      showToast('പാസ്‌വേഡ് സുരക്ഷിതമായി അപ്ഡേറ്റ് ചെയ്തു.', 'success');
      await loadDashboard(state.selectedMonth);
    } catch (err) {
      showToast(err.message || 'പാസ്‌വേഡ് മാറ്റാനായില്ല.', 'error');
    }
  }

  /* ==========================================================================
     Utilities
     ========================================================================== */
  function openModal(id) {
    document.getElementById(id).classList.remove('hidden');
  }

  function closeModal(id) {
    document.getElementById(id).classList.add('hidden');
  }

  function getTodayISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  }
})();
