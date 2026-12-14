/**
 * SKSSF ATHIPPALY UNIT – One Year Kuri
 * Admin Dashboard, Members, Monthly Payments, Lucky Draw, Reports & Settings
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

  const { t, localizeMonthLabel, localizeKuriTitle } = window.SKI18n;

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
    serverMeta: null,
    isDrawing: false
  };
  let lastDashboardSig = '';
  let isDashboardSyncing = false;

  function shouldPauseAdminSync() {
    if (state.isDrawing) return true;
    if (document.querySelector('.modal-backdrop:not(.hidden)')) return true;
    const activeEl = document.activeElement;
    if (activeEl && /^(INPUT|TEXTAREA|SELECT)$/i.test(activeEl.tagName)) {
      if (activeEl.closest && activeEl.closest('#settingsForm, #changePasswordForm, #manualWinnerForm')) {
        return true;
      }
    }
    return false;
  }

  document.addEventListener('DOMContentLoaded', function () {
    initHeaderMenu();
    bindStaticEvents();
    window.addEventListener('skssf:langchange', function () {
      const toggleBtn = document.getElementById('togglePasswordBtn');
      const pwdInp = document.getElementById('loginPassword');
      if (toggleBtn && pwdInp) {
        toggleBtn.textContent = pwdInp.type === 'text' ? t('btn_hide') : t('btn_show');
      }
      if (state.admin && state.kpis) {
        renderAdminHeader();
        renderStorageWarningBanner();
        populateMonthSelectors();
        renderDashboardOverview();
        renderMembersTable();
        renderPaymentsView();
        renderDrawTab();
        renderSettingsAndLogs();
        if (!document.getElementById('tab-reports').classList.contains('hidden')) {
          loadReport(state.reportMonth);
        }
      }
    });

    if (typeof window.SKApi.subscribeDataSync === 'function') {
      window.SKApi.subscribeDataSync(function () {
        if (state.admin && !shouldPauseAdminSync()) {
          loadDashboard(state.selectedMonth, true);
        }
      });
    }
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && state.admin && !shouldPauseAdminSync()) {
        loadDashboard(state.selectedMonth, true);
      }
    });
    window.addEventListener('focus', function () {
      if (state.admin && !shouldPauseAdminSync()) {
        loadDashboard(state.selectedMonth, true);
      }
    });
    window.addEventListener('pageshow', function () {
      if (state.admin && !shouldPauseAdminSync()) {
        loadDashboard(state.selectedMonth, true);
      }
    });
    setInterval(function () {
      if (!document.hidden && state.admin && !shouldPauseAdminSync()) {
        loadDashboard(state.selectedMonth, true);
      }
    }, 20000);

    bootstrapAdmin();
  });

  function bindStaticEvents() {
    document.getElementById('adminLoginForm').addEventListener('submit', handleLoginSubmit);
    document.getElementById('togglePasswordBtn').addEventListener('click', function () {
      const inp = document.getElementById('loginPassword');
      const isPwd = inp.type === 'password';
      inp.type = isPwd ? 'text' : 'password';
      this.textContent = isPwd ? t('btn_hide') : t('btn_show');
    });

    document.getElementById('adminLogoutBtn').addEventListener('click', handleLogout);
    document.getElementById('adminRefreshBtn').addEventListener('click', function () {
      loadDashboard(state.selectedMonth);
    });

    document.querySelectorAll('.admin-tab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchTab(btn.getAttribute('data-tab'));
      });
    });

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

    document.querySelectorAll('[data-close-modal]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        closeModal(btn.getAttribute('data-close-modal'));
      });
    });

    document.querySelectorAll('.modal-backdrop').forEach(function (backdrop) {
      backdrop.addEventListener('click', function (e) {
        if (e.target === backdrop && backdrop.id) {
          closeModal(backdrop.id);
        }
      });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      ['memberModal', 'paymentModal'].forEach(function (id) {
        const el = document.getElementById(id);
        if (el && !el.classList.contains('hidden')) closeModal(id);
      });
    });

    document.getElementById('openAddMemberBtn').addEventListener('click', function () {
      openMemberModal('add');
    });
    document.getElementById('memberSearchInput').addEventListener('input', renderMembersTable);
    document.getElementById('exportMembersCsvBtn').addEventListener('click', exportMembersCsv);
    document.getElementById('memberForm').addEventListener('submit', handleMemberSubmit);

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

    document.getElementById('drawMonthSelect').addEventListener('change', function () {
      selectDrawMonth(Number(this.value));
    });
    document.getElementById('drawRuleSelect').addEventListener('change', handleDrawRuleChange);
    document.getElementById('startDrawBtn').addEventListener('click', handleStartDraw);
    document.getElementById('resetDrawBtn').addEventListener('click', handleResetDraw);
    document.getElementById('manualWinnerForm').addEventListener('submit', handleManualWinnerSubmit);

    document.getElementById('reportMonthSelect').addEventListener('change', function () {
      loadReport(Number(this.value));
    });
    document.getElementById('printReportBtn').addEventListener('click', function () {
      window.print();
    });
    document.getElementById('downloadReportCsvBtn').addEventListener('click', exportReportCsv);

    document.getElementById('settingsForm').addEventListener('submit', handleSettingsSubmit);
    document.getElementById('setTotalMonths').addEventListener('input', function () {
      const count = Math.max(1, Math.min(60, parseInt(this.value, 10) || 17));
      const grid = document.getElementById('monthNamesInputsGrid');
      const existing = Array.from(grid.querySelectorAll('.month-name-input')).map(function (i) { return i.value; });
      const labels = [];
      for (let i = 0; i < count; i++) {
        labels.push(existing[i] || localizeMonthLabel('Month ' + (i + 1), i + 1));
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
      if (err && err.code === 401) {
        window.SKApi.clearSession();
        showLoginScreen();
      } else {
        const savedAdmin = window.SKApi.getSavedAdmin();
        if (savedAdmin && window.SKApi.getToken()) {
          state.admin = savedAdmin;
          renderAdminHeader();
          showAdminWorkspace();
        } else {
          showLoginScreen();
        }
      }
    }
  }

  function showLoginScreen() {
    document.getElementById('adminLoginSection').classList.remove('hidden');
    document.getElementById('adminAppSection').classList.add('hidden');
  }

  function showAdminWorkspace() {
    document.getElementById('adminLoginSection').classList.add('hidden');
    const app = document.getElementById('adminAppSection');
    app.classList.remove('hidden');
    if (window.SKAnim) {
      window.SKAnim.revealPanel(app);
    }
  }

  async function handleLoginSubmit(e) {
    e.preventDefault();
    const alertBox = document.getElementById('loginErrorAlert');
    alertBox.classList.add('hidden');

    if (!window.SKApi.isConfigured()) {
      renderSetupNotice(document.getElementById('setupBannerArea'));
      alertBox.textContent = t('connect_backend_msg');
      alertBox.classList.remove('hidden');
      return;
    }

    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value;
    const submitBtn = document.getElementById('loginSubmitBtn');

    submitBtn.disabled = true;
    submitBtn.textContent = t('btn_signing_in');

    try {
      await window.SKApi.login(username, password);
      document.getElementById('loginPassword').value = '';
      await loadDashboard();
      showAdminWorkspace();
      showToast(t('login_success'), 'success');
    } catch (err) {
      alertBox.textContent = err.message || t('login_failed');
      alertBox.classList.remove('hidden');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = t('btn_sign_in');
    }
  }

  async function handleLogout() {
    await window.SKApi.logout();
    state.admin = null;
    showLoginScreen();
    showToast(t('logout_done'), 'info');
  }

  function renderStorageWarningBanner() {
    const el = document.getElementById('storageWarningBanner');
    if (!el) return;
    if (state.serverMeta && state.serverMeta.isServerless && state.serverMeta.persistence === 'tmp-json') {
      el.classList.remove('hidden');
      el.innerHTML =
        '<div class="alert alert-warning" style="margin-bottom:14px;">' +
          '<div>' +
            '<strong>' + escapeHtml(t('storage_warn_title')) + '</strong><br>' +
            '<span style="font-size:13px;">' + escapeHtml(t('storage_warn_desc')) + '</span>' +
          '</div>' +
        '</div>';
    } else {
      el.classList.add('hidden');
      el.innerHTML = '';
    }
  }

  async function loadDashboard(monthOverride, silent) {
    if (silent && isDashboardSyncing) return;
    const requestedMonth = monthOverride || state.selectedMonth || undefined;
    isDashboardSyncing = true;
    try {
      const data = await window.SKApi.getAdminDashboard(requestedMonth);
      const sig = JSON.stringify({
        kpis: data.kpis,
        settings: data.settings,
        members: data.members,
        monthPayments: data.monthPayments,
        drawHistory: data.drawHistory,
        selectedMonth: data.selectedMonth
      });
      if (silent && sig === lastDashboardSig) {
        return;
      }
      lastDashboardSig = sig;
      state.admin = data.admin;
      state.serverMeta = data.serverMeta || null;
      state.settings = data.settings;
      state.kpis = data.kpis;
      state.members = data.members || [];
      state.selectedMonth = data.selectedMonth || data.settings.currentMonth || 1;
      if (!monthOverride && !silent) {
        state.drawMonth = state.settings.currentMonth || 1;
        state.reportMonth = state.settings.currentMonth || 1;
      }
      state.monthPayments = data.monthPayments;
      state.drawHistory = data.drawHistory || [];
      state.auditLogs = data.auditLogs || [];

      renderAdminHeader();
      renderStorageWarningBanner();
      populateMonthSelectors();
      renderDashboardOverview();
      renderMembersTable();
      renderPaymentsView();
      await loadDrawMonthData();
      if (!silent || !shouldPauseAdminSync()) {
        renderSettingsAndLogs();
      }
      if (!document.getElementById('tab-reports').classList.contains('hidden')) {
        await loadReport(state.reportMonth);
      }
    } catch (err) {
      if (err && err.code === 401) {
        state.admin = null;
        showLoginScreen();
        if (!silent) showToast(err.message, 'error');
      } else if (!silent) {
        showToast(err.message || t('load_failed'), 'error');
      }
      if (!silent) throw err;
    } finally {
      isDashboardSyncing = false;
    }
  }

  function switchTab(tabName) {
    document.querySelectorAll('.admin-tab-btn').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tabName);
    });
    let activePanel = null;
    document.querySelectorAll('.admin-tab-panel').forEach(function (panel) {
      const match = panel.id === 'tab-' + tabName;
      panel.classList.toggle('hidden', !match);
      if (match) activePanel = panel;
    });
    if (activePanel && window.SKAnim) {
      window.SKAnim.revealPanel(activePanel);
    }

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
      monthNames.push(localizeMonthLabel(rawNames[i] || ('Month ' + (i + 1)), i + 1));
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

  function renderDashboardOverview() {
    const k = state.kpis;
    if (!k) return;

    const curLabel = localizeMonthLabel(k.currentMonthLabel, k.currentMonth);
    const totalMonths = Math.max(1, Number((state.settings && state.settings.totalMonths) || 17));
    const anim = window.SKAnim;
    if (anim && typeof anim.animateCounter === 'function') {
      anim.animateCounter(document.getElementById('dashTotalMembers'), k.totalMembers);
      anim.animateCounter(document.getElementById('dashTotalCollected'), k.currentMonthCollectedAmount, {
        formatter: function (v) { return formatINR(Math.round(v)); }
      });
      anim.animateCounter(document.getElementById('dashTotalPending'), k.totalPendingCount);
      anim.animateCounter(document.getElementById('dashDrawsCompleted'), k.drawsCompleted, {
        suffix: '/' + totalMonths,
        formatter: function (v) { return Math.round(v) + ' / ' + totalMonths; }
      });
    } else {
      document.getElementById('dashTotalMembers').textContent = k.totalMembers;
      document.getElementById('dashTotalCollected').textContent = formatINR(k.currentMonthCollectedAmount);
      document.getElementById('dashTotalPending').textContent = k.totalPendingCount;
      document.getElementById('dashDrawsCompleted').textContent = k.drawsCompleted + ' / ' + totalMonths;
    }
    document.getElementById('dashPaidRecordsSub').textContent = curLabel + ' • ' + t('dash_paid_records', { count: k.currentMonthPaidCount });
    document.getElementById('dashCurrentMonthTitle').textContent = curLabel + ' (Paid / Pending)';
    document.getElementById('dashCurrentMonthStats').textContent = k.currentMonthPaidCount + ' ' + t('badge_paid') + ' / ' + k.currentMonthPendingCount + ' ' + t('badge_pending');
    document.getElementById('dashCurrentMonthAmount').textContent = t('dash_month_stats_sub', { amount: formatINR(k.currentMonthCollectedAmount) });

    const recentDrawsBody = document.getElementById('dashRecentDrawsBody');
    const completed = state.drawHistory.filter(function (d) { return d.status === 'COMPLETED'; }).slice(0, 6);
    recentDrawsBody.innerHTML = completed.length === 0
      ? '<tr><td colspan="3" style="text-align:center;color:var(--text-muted);">' + escapeHtml(t('no_draws_yet')) + '</td></tr>'
      : completed.map(function (d) {
          return '<tr>' +
            '<td data-label="' + escapeHtml(t('col_month')) + '"><strong>' + escapeHtml(localizeMonthLabel(d.monthLabel, d.monthNumber)) + '</strong></td>' +
            '<td data-label="' + escapeHtml(t('col_winner')) + '"><span>' + escapeHtml(d.winnerName) + ' <span class="badge badge-blue">' + escapeHtml(d.winnerMemberId) + '</span></span></td>' +
            '<td data-label="' + escapeHtml(t('col_status')) + '"><span class="badge badge-paid">COMPLETED</span></td>' +
          '</tr>';
        }).join('');

    const auditList = document.getElementById('dashRecentAuditList');
    const logs = state.auditLogs.slice(0, 8);
    auditList.innerHTML = logs.length === 0
      ? '<p style="color:var(--text-muted);">' + escapeHtml(t('no_logs')) + '</p>'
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

  function renderMembersTable() {
    const query = (document.getElementById('memberSearchInput').value || '').trim().toLowerCase();
    const filtered = state.members.filter(function (m) {
      if (!query) return true;
      return m.name.toLowerCase().indexOf(query) !== -1 ||
        m.memberId.toLowerCase().indexOf(query) !== -1 ||
        String(m.phone).toLowerCase().indexOf(query) !== -1;
    });

    document.getElementById('membersCountText').textContent = t('members_count_text', { count: state.members.length });

    const tbody = document.getElementById('membersTableBody');
    if (filtered.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:24px;">' + escapeHtml(t('no_members_found')) + '</td></tr>';
      return;
    }

    tbody.innerHTML = filtered.map(function (m) {
      return '<tr>' +
        '<td data-label="' + escapeHtml(t('col_member_id')) + '"><span class="badge badge-blue">' + escapeHtml(m.memberId) + '</span></td>' +
        '<td data-label="' + escapeHtml(t('col_name')) + '"><strong>' + escapeHtml(m.name) + '</strong></td>' +
        '<td data-label="' + escapeHtml(t('col_phone')) + '">' + escapeHtml(m.phone) + '</td>' +
        '<td data-label="' + escapeHtml(t('col_address')) + '">' + escapeHtml(m.address || '-') + '</td>' +
        '<td data-label="' + escapeHtml(t('col_actions')) + '" class="td-actions">' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;">' +
            '<button type="button" class="btn btn-outline btn-sm" data-edit-member="' + escapeHtml(m.memberId) + '">' + escapeHtml(t('btn_edit')) + '</button>' +
            '<button type="button" class="btn btn-danger btn-sm" data-delete-member="' + escapeHtml(m.memberId) + '">' + escapeHtml(t('btn_delete')) + '</button>' +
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
      document.getElementById('memberModalTitle').textContent = t('modal_edit_member');
      idInp.value = member.memberId;
      idInp.readOnly = true;
      idInp.style.background = 'var(--bg-subtle)';
      document.getElementById('memberIdHint').textContent = t('hint_member_id_edit');
      nameInp.value = member.name;
      phoneInp.value = member.phone;
      addrInp.value = member.address || '';
    } else {
      document.getElementById('memberModalTitle').textContent = t('modal_add_member');
      idInp.value = '';
      idInp.readOnly = false;
      idInp.style.background = '';
      document.getElementById('memberIdHint').textContent = t('hint_member_id_add');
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
        showToast(t('member_updated'), 'success');
      } else {
        await window.SKApi.addMember(payload);
        showToast(t('member_added'), 'success');
      }
      closeModal('memberModal');
      await loadDashboard(state.selectedMonth);
    } catch (err) {
      showToast(err.message || t('save_error'), 'error');
    } finally {
      btn.disabled = false;
    }
  }

  async function confirmDeleteMember(memberId) {
    const member = state.members.find(function (m) { return m.memberId === memberId; });
    if (!member) return;

    const confirmed = await confirmDialog({
      title: t('delete_member_title'),
      message: t('delete_member_msg', { name: member.name, id: member.memberId }),
      confirmText: t('btn_confirm_delete'),
      danger: true
    });
    if (!confirmed) return;

    try {
      await window.SKApi.deleteMember(memberId);
      showToast(t('member_deleted'), 'success');
      await loadDashboard(state.selectedMonth);
    } catch (err) {
      showToast(err.message || t('save_error'), 'error');
    }
  }

  function exportMembersCsv() {
    if (state.members.length === 0) {
      showToast(t('no_members_export'), 'error');
      return;
    }
    const headers = ['Member ID', 'Name', 'Phone', 'Address', 'Status', 'Joined At'];
    const rows = state.members.map(function (m) {
      return [m.memberId, m.name, m.phone, m.address, m.status, m.joinedAt];
    });
    downloadCSV('skssf-athippaly-members.csv', headers, rows);
  }

  async function selectPaymentMonth(monthNumber) {
    state.selectedMonth = monthNumber;
    populateMonthSelectors();
    try {
      const mp = await window.SKApi.getMonthPayments(monthNumber);
      state.monthPayments = mp;
      renderPaymentsView();
    } catch (err) {
      showToast(err.message || t('load_failed'), 'error');
    }
  }

  function renderPaymentsView() {
    const mp = state.monthPayments;
    if (!mp) return;

    document.getElementById('paySummaryPaid').textContent = t('badge_paid') + ': ' + mp.paidMembers.length;
    document.getElementById('paySummaryPending').textContent = t('badge_pending') + ': ' + mp.pendingMembers.length;
    document.getElementById('paySummaryCollected').textContent = t('pay_collected_badge', { amount: formatINR(mp.collectedAmount) });
    document.getElementById('adminPaidListBadge').textContent = t('people_count', { count: mp.paidMembers.length });
    document.getElementById('adminPendingListBadge').textContent = t('people_count', { count: mp.pendingMembers.length });

    const query = (document.getElementById('paymentSearchInput').value || '').trim().toLowerCase();
    const rows = mp.allMembers.filter(function (row) {
      if (!query) return true;
      return row.name.toLowerCase().indexOf(query) !== -1 ||
        row.memberId.toLowerCase().indexOf(query) !== -1;
    });

    const tbody = document.getElementById('paymentsTableBody');
    if (rows.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--text-muted);padding:24px;">' + escapeHtml(t('no_members_found')) + '</td></tr>';
    } else {
      tbody.innerHTML = rows.map(function (r) {
        const isPaid = r.status === 'PAID';
        const statusBadge = isPaid
          ? '<span class="badge badge-paid"><span class="dot dot-green"></span> ' + escapeHtml(t('badge_paid')) + '</span>'
          : '<span class="badge badge-pending"><span class="dot dot-red"></span> ' + escapeHtml(t('badge_pending')) + '</span>';

        return '<tr>' +
          '<td data-label="' + escapeHtml(t('col_member_id')) + '"><span class="badge badge-blue">' + escapeHtml(r.memberId) + '</span></td>' +
          '<td data-label="' + escapeHtml(t('col_name')) + '"><strong>' + escapeHtml(r.name) + '</strong></td>' +
          '<td data-label="' + escapeHtml(t('col_status')) + '">' + statusBadge + '</td>' +
          '<td data-label="' + escapeHtml(t('col_amount')) + '">' + (isPaid ? '<strong>' + formatINR(r.amount) + '</strong>' : '-') + '</td>' +
          '<td data-label="' + escapeHtml(t('col_date')) + '">' + escapeHtml(r.paymentDate || '-') + '</td>' +
          '<td data-label="' + escapeHtml(t('col_reference')) + '">' + escapeHtml(r.reference || '-') + '</td>' +
          '<td data-label="' + escapeHtml(t('col_action')) + '" class="td-actions">' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;">' +
              (isPaid
                ? '<button type="button" class="btn btn-outline btn-sm" data-edit-pay="' + escapeHtml(r.memberId) + '">' + escapeHtml(t('btn_edit')) + '</button>'
                : '<button type="button" class="btn btn-success btn-sm" data-quick-paid="' + escapeHtml(r.memberId) + '">' + escapeHtml(t('btn_mark_paid')) + '</button>' +
                  '<button type="button" class="btn btn-outline btn-sm" data-edit-pay="' + escapeHtml(r.memberId) + '">' + escapeHtml(t('btn_details')) + '</button>') +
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

    const paidListEl = document.getElementById('adminPaidMembersList');
    paidListEl.innerHTML = mp.paidMembers.length === 0
      ? '<p style="color:var(--text-muted);margin:8px 0;">' + escapeHtml(t('no_paid_this_month')) + '</p>'
      : mp.paidMembers.map(function (m) {
          return '<div class="member-status-item paid">' +
            '<div>' +
              '<strong>' + escapeHtml(m.name) + '</strong> <span style="font-size:12px;color:var(--text-muted);">(' + escapeHtml(m.memberId) + ')</span><br>' +
              '<span style="font-size:12px;color:var(--sk-green);">' + formatINR(m.amount) + ' • ' + escapeHtml(m.paymentDate || '') + (m.reference ? ' • ' + escapeHtml(m.reference) : '') + '</span>' +
            '</div>' +
            '<span class="badge badge-paid">' + escapeHtml(t('badge_paid')) + '</span>' +
          '</div>';
        }).join('');

    const pendingListEl = document.getElementById('adminPendingMembersList');
    pendingListEl.innerHTML = mp.pendingMembers.length === 0
      ? '<p style="color:var(--sk-green);font-weight:700;margin:8px 0;">' + escapeHtml(t('no_pending_this_month')) + '</p>'
      : mp.pendingMembers.map(function (m) {
          return '<div class="member-status-item pending">' +
            '<div>' +
              '<strong>' + escapeHtml(m.name) + '</strong> <span style="font-size:12px;color:var(--text-muted);">(' + escapeHtml(m.memberId) + ')</span><br>' +
              '<span style="font-size:12px;color:var(--text-muted);">' + escapeHtml(m.phone) + '</span>' +
            '</div>' +
            '<button type="button" class="btn btn-success btn-sm" data-pending-mark-paid="' + escapeHtml(m.memberId) + '">' + escapeHtml(t('badge_paid')) + '</button>' +
          '</div>';
        }).join('');

    pendingListEl.querySelectorAll('[data-pending-mark-paid]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openPaymentModal(btn.getAttribute('data-pending-mark-paid'), true);
      });
    });

    const histBody = document.getElementById('monthPaymentHistoryBody');
    histBody.innerHTML = (!mp.paymentHistory || mp.paymentHistory.length === 0)
      ? '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:20px;">' + escapeHtml(t('no_pay_history')) + '</td></tr>'
      : mp.paymentHistory.map(function (h) {
          return '<tr>' +
            '<td data-label="' + escapeHtml(t('col_member')) + '"><span><strong>' + escapeHtml(h.memberName) + '</strong> (' + escapeHtml(h.memberId) + ')</span></td>' +
            '<td data-label="' + escapeHtml(t('col_status')) + '"><span class="badge ' + (h.status === 'PAID' ? 'badge-paid' : 'badge-pending') + '">' + escapeHtml(h.status) + '</span></td>' +
            '<td data-label="' + escapeHtml(t('col_amount')) + '">' + formatINR(h.amount) + '</td>' +
            '<td data-label="' + escapeHtml(t('col_date')) + '">' + escapeHtml(h.paymentDate || '-') + '</td>' +
            '<td data-label="' + escapeHtml(t('col_reference')) + '">' + escapeHtml(h.reference || '-') + '</td>' +
            '<td data-label="' + escapeHtml(t('col_updated_by')) + '">' + escapeHtml(h.updatedBy || '-') + '</td>' +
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
    document.getElementById('payMonthDisplayLabel').textContent = localizeMonthLabel(mp.monthLabel, mp.monthNumber);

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
      showToast(t('payment_marked_paid'), 'success');
      await loadDashboard(state.selectedMonth);
    } catch (err) {
      showToast(err.message || t('save_error'), 'error');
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
      showToast(t('payment_saved'), 'success');
      await loadDashboard(state.selectedMonth);
    } catch (err) {
      showToast(err.message || t('save_error'), 'error');
    } finally {
      btn.disabled = false;
    }
  }

  function exportMonthPaymentsCsv() {
    const mp = state.monthPayments;
    if (!mp || mp.allMembers.length === 0) {
      showToast(t('no_data_export'), 'error');
      return;
    }
    const headers = ['Month', 'Member ID', 'Name', 'Phone', 'Status', 'Amount (INR)', 'Payment Date', 'Reference'];
    const mLabel = localizeMonthLabel(mp.monthLabel, mp.monthNumber);
    const rows = mp.allMembers.map(function (r) {
      return [mLabel, r.memberId, r.name, r.phone, r.status, r.amount, r.paymentDate, r.reference];
    });
    downloadCSV('skssf-payments-month-' + mp.monthNumber + '.csv', headers, rows);
  }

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
      showToast(err.message || t('load_failed'), 'error');
    }
  }

  function getDrawEligibilityInfo(monthNumber, rule, mp) {
    const pastWinnerMap = {};
    state.drawHistory.forEach(function (d) {
      if (d.status === 'COMPLETED' && Number(d.monthNumber) !== Number(monthNumber)) {
        const id = String(d.winnerMemberId || '').trim().toUpperCase();
        if (id) pastWinnerMap[id] = d;
      }
    });

    const basePool = rule === 'ALL_MEMBERS' ? state.members : ((mp && mp.paidMembers) || []);
    const eligible = basePool.filter(function (m) {
      return !pastWinnerMap[String(m.memberId || '').trim().toUpperCase()];
    });
    const manualEligible = state.members.filter(function (m) {
      return !pastWinnerMap[String(m.memberId || '').trim().toUpperCase()];
    });
    const excluded = state.members
      .map(function (m) {
        const priorWin = pastWinnerMap[String(m.memberId || '').trim().toUpperCase()];
        return priorWin ? { member: m, win: priorWin } : null;
      })
      .filter(Boolean);

    return {
      pastWinnerMap: pastWinnerMap,
      eligible: eligible,
      manualEligible: manualEligible,
      excluded: excluded
    };
  }

  function renderDrawTab() {
    const mp = state.drawMonthPayments;
    if (!mp || !state.settings) return;

    const mLabel = localizeMonthLabel(mp.monthLabel, mp.monthNumber);
    const completedDraw = state.drawHistory.find(function (d) {
      return Number(d.monthNumber) === state.drawMonth && d.status === 'COMPLETED';
    });

    const activeRule = completedDraw
      ? completedDraw.eligibilityRule
      : (state.settings.drawEligibilityRule || 'PAID_ONLY');

    const ruleSelect = document.getElementById('drawRuleSelect');
    ruleSelect.value = activeRule;
    ruleSelect.disabled = Boolean(completedDraw);

    const eligInfo = getDrawEligibilityInfo(state.drawMonth, activeRule, mp);
    const eligible = eligInfo.eligible;
    document.getElementById('drawActiveRuleDisplay').textContent = formatEligibilityRule(activeRule) + ' • ' + t('draw_excluding_past');
    document.getElementById('drawEligibleCountText').textContent =
      t('draw_eligible_count', { eligible: eligible.length, total: state.members.length });

    document.getElementById('drawMonthBadge').textContent = mLabel;
    document.getElementById('eligiblePoolCount').textContent = eligible.length;

    const poolEl = document.getElementById('eligiblePoolList');
    poolEl.innerHTML = eligible.length === 0
      ? '<span class="badge badge-pending">' + escapeHtml(t('no_eligible_badge')) + '</span>'
      : eligible.map(function (m) {
          const isDrawWinner = completedDraw && completedDraw.winnerMemberId === m.memberId;
          return '<span class="badge badge-blue' + (isDrawWinner ? ' pool-chip-winner' : '') + '">' + escapeHtml(m.name) + ' (' + escapeHtml(m.memberId) + ')</span>';
        }).join('');

    const exclBox = document.getElementById('excludedWinnersBox');
    const exclCountEl = document.getElementById('excludedWinnersCount');
    const exclListEl = document.getElementById('excludedWinnersList');
    if (exclBox && exclCountEl && exclListEl) {
      exclCountEl.textContent = eligInfo.excluded.length;
      if (eligInfo.excluded.length === 0) {
        exclBox.classList.add('hidden');
        exclListEl.innerHTML = '';
      } else {
        exclBox.classList.remove('hidden');
        exclListEl.innerHTML = eligInfo.excluded.map(function (item) {
          const winMonth = localizeMonthLabel(item.win.monthLabel, item.win.monthNumber);
          return '<span class="badge badge-neutral">' +
            escapeHtml(item.member.name) + ' (' + escapeHtml(item.member.memberId) + ' • ' + escapeHtml(winMonth) + ')' +
          '</span>';
        }).join('');
      }
    }

    const drum = document.getElementById('drawDrum');
    const drumLabel = document.getElementById('drawDrumLabel');
    const drumName = document.getElementById('drawDrumName');
    const drumId = document.getElementById('drawDrumId');
    const meta = document.getElementById('drawCompletedMeta');
    const startBtn = document.getElementById('startDrawBtn');
    const resetBtn = document.getElementById('resetDrawBtn');

    if (completedDraw) {
      drum.className = 'draw-drum winner-revealed';
      drumLabel.textContent = t('draw_official_winner');
      drumName.textContent = completedDraw.winnerName;
      drumId.textContent = 'ID: ' + completedDraw.winnerMemberId;
      meta.innerHTML = t('draw_meta_line', {
        dt: escapeHtml(completedDraw.drawDateTime),
        count: completedDraw.eligibleCount,
        by: escapeHtml(completedDraw.conductedBy)
      });
      startBtn.classList.add('hidden');
      resetBtn.classList.remove('hidden');
      if (window.SKAnim && typeof window.SKAnim.startFallingPetals === 'function') {
        window.SKAnim.startFallingPetals(drum, { mode: 'celebration' });
      }
    } else if (!state.isDrawing) {
      drum.className = 'draw-drum';
      drumLabel.textContent = t('draw_ready_label');
      drumName.textContent = eligible.length > 0 ? t('draw_ready_count', { count: eligible.length }) : t('draw_none_eligible');
      drumId.textContent = formatEligibilityRule(activeRule);
      meta.textContent = '';
      startBtn.classList.remove('hidden');
      startBtn.disabled = eligible.length === 0;
      resetBtn.classList.add('hidden');
      if (window.SKAnim && typeof window.SKAnim.stopFallingPetals === 'function') {
        window.SKAnim.stopFallingPetals(drum);
      }
    }

    const manualCard = document.getElementById('manualWinnerCard');
    const manualSelect = document.getElementById('manualWinnerSelect');
    if (manualCard && manualSelect) {
      manualCard.classList.toggle('hidden', Boolean(completedDraw));
      if (state.members.length === 0) {
        manualSelect.innerHTML = '<option value="">' + escapeHtml(t('opt_add_members_first')) + '</option>';
        document.getElementById('saveManualWinnerBtn').disabled = true;
      } else if (eligInfo.manualEligible.length === 0) {
        manualSelect.innerHTML = '<option value="">' + escapeHtml(t('opt_all_already_won')) + '</option>';
        document.getElementById('saveManualWinnerBtn').disabled = true;
      } else {
        manualSelect.innerHTML = eligInfo.manualEligible.map(function (m) {
          return '<option value="' + escapeHtml(m.memberId) + '">' + escapeHtml(m.name) + ' (' + escapeHtml(m.memberId) + ')</option>';
        }).join('');
        document.getElementById('saveManualWinnerBtn').disabled = false;
      }
    }

    const histBody = document.getElementById('adminDrawHistoryBody');
    histBody.innerHTML = state.drawHistory.length === 0
      ? '<tr><td colspan="7" style="text-align:center;color:var(--text-muted);padding:20px;">' + escapeHtml(t('no_draws_yet')) + '</td></tr>'
      : state.drawHistory.map(function (d) {
          const isReset = d.status === 'RESET';
          const statusCell = isReset
            ? '<span class="badge badge-pending">RESET</span><div class="form-hint">' + escapeHtml(d.resetReason) + ' (' + escapeHtml(d.resetBy) + ')</div>'
            : '<span class="badge badge-paid">COMPLETED</span>';
          return '<tr class="' + (!isReset ? 'row-highlight' : '') + '">' +
            '<td data-label="' + escapeHtml(t('col_month')) + '"><strong>' + escapeHtml(localizeMonthLabel(d.monthLabel, d.monthNumber)) + '</strong></td>' +
            '<td data-label="' + escapeHtml(t('col_winner')) + '"><strong>' + escapeHtml(d.winnerName) + '</strong></td>' +
            '<td data-label="' + escapeHtml(t('col_member_id')) + '"><span class="badge badge-blue">' + escapeHtml(d.winnerMemberId) + '</span></td>' +
            '<td data-label="' + escapeHtml(t('draw_date_time_label')) + '">' + escapeHtml(d.drawDateTime) + '</td>' +
            '<td data-label="' + escapeHtml(t('col_rule_eligible')) + '">' + escapeHtml(d.eligibilityRule) + ' (' + d.eligibleCount + ')</td>' +
            '<td data-label="' + escapeHtml(t('col_status')) + '"><span>' + statusCell + '</span></td>' +
            '<td data-label="' + escapeHtml(t('col_actions')) + '" class="td-actions"><button type="button" class="btn btn-danger btn-sm" data-delete-draw="' + escapeHtml(d.drawId) + '">' + escapeHtml(t('btn_delete')) + '</button></td>' +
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
      showToast(t('draw_rule_updated'), 'success');
      renderDrawTab();
    } catch (err) {
      showToast(err.message || t('save_error'), 'error');
    }
  }

  async function handleStartDraw() {
    if (state.isDrawing) return;
    const rule = document.getElementById('drawRuleSelect').value;
    const mp = state.drawMonthPayments;
    const eligInfo = getDrawEligibilityInfo(state.drawMonth, rule, mp);
    const eligible = eligInfo.eligible;
    const mLabel = localizeMonthLabel(mp.monthLabel, mp.monthNumber);

    if (!eligible || eligible.length === 0) {
      showToast(t('err_no_eligible_exclude'), 'error');
      return;
    }

    const ok = await confirmDialog({
      title: t('draw_confirm_title', { month: mLabel }),
      message: t('draw_confirm_msg', { rule: formatEligibilityRule(rule), count: eligible.length }),
      confirmText: t('draw_confirm_btn')
    });
    if (!ok) return;

    state.isDrawing = true;
    const startBtn = document.getElementById('startDrawBtn');
    const arena = document.getElementById('drawArena');
    const drum = document.getElementById('drawDrum');
    const drumLabel = document.getElementById('drawDrumLabel');
    const drumName = document.getElementById('drawDrumName');
    const drumId = document.getElementById('drawDrumId');
    const meta = document.getElementById('drawCompletedMeta');
    const chipPulser = (window.SKAnim && typeof window.SKAnim.pulsePoolChips === 'function')
      ? window.SKAnim.pulsePoolChips(document.getElementById('eligiblePoolList'))
      : { stop: function () {} };

    startBtn.disabled = true;
    if (arena) arena.classList.add('is-spinning');
    drum.className = 'draw-drum spinning';
    drumLabel.textContent = t('draw_spinning_label');
    meta.textContent = '';
    if (window.SKAnim && typeof window.SKAnim.startFallingPetals === 'function') {
      window.SKAnim.startFallingPetals(drum, { mode: 'ambient', restart: true });
    }

    try {
      const result = await window.SKApi.runDraw(state.drawMonth, rule);
      const pool = (result.eligibleMembers && result.eligibleMembers.length > 0) ? result.eligibleMembers : eligible;
      const winner = result.drawRecord;

      await runDrawAnimation(pool, winner, drumName, drumId);

      chipPulser.stop(winner.winnerMemberId);
      if (arena) arena.classList.remove('is-spinning');
      drum.className = 'draw-drum winner-revealed';
      drumLabel.textContent = t('draw_winner_banner');
      drumName.textContent = winner.winnerName;
      drumId.textContent = 'ID: ' + winner.winnerMemberId;
      meta.innerHTML = escapeHtml(t('draw_date_time_label')) + ': <strong>' + escapeHtml(winner.drawDateTime) + '</strong>';
      if (window.SKAnim && typeof window.SKAnim.startFallingPetals === 'function') {
        window.SKAnim.startFallingPetals(drum, { mode: 'celebration', restart: true });
      }
      if (window.SKAnim && typeof window.SKAnim.launchConfetti === 'function') {
        window.SKAnim.launchConfetti(drum);
      }

      showToast(t('draw_winner_toast', { name: winner.winnerName, id: winner.winnerMemberId }), 'success');
      state.isDrawing = false;
      await loadDashboard(state.selectedMonth);
    } catch (err) {
      chipPulser.stop();
      if (arena) arena.classList.remove('is-spinning');
      if (window.SKAnim && typeof window.SKAnim.stopFallingPetals === 'function') {
        window.SKAnim.stopFallingPetals(drum);
      }
      state.isDrawing = false;
      drum.className = 'draw-drum';
      showToast(err.message || t('save_error'), 'error');
      renderDrawTab();
    }
  }

  function runDrawAnimation(pool, winner, nameEl, idEl) {
    return new Promise(function (resolve) {
      if (window.SKAnim && window.SKAnim.prefersReducedMotion()) {
        nameEl.textContent = winner.winnerName;
        idEl.textContent = 'ID: ' + winner.winnerMemberId;
        resolve();
        return;
      }

      let step = 0;
      let lastIdx = -1;
      const totalSteps = 36;
      const finalSuspenseDelays = [360, 450, 560, 700];

      function triggerTickAnim() {
        nameEl.classList.remove('is-ticking');
        idEl.classList.remove('is-ticking');
        void nameEl.offsetWidth;
        nameEl.classList.add('is-ticking');
        idEl.classList.add('is-ticking');
      }

      function tick() {
        step++;
        if (step >= totalSteps) {
          nameEl.classList.remove('is-ticking');
          idEl.classList.remove('is-ticking');
          nameEl.textContent = winner.winnerName;
          idEl.textContent = 'ID: ' + winner.winnerMemberId;
          triggerTickAnim();
          resolve();
          return;
        }

        let pickIdx = Math.floor(Math.random() * pool.length);
        if (pool.length > 1 && pickIdx === lastIdx) {
          pickIdx = (pickIdx + 1) % pool.length;
        }
        lastIdx = pickIdx;
        const pick = pool[pickIdx];
        nameEl.textContent = pick.name;
        idEl.textContent = 'ID: ' + pick.memberId;
        triggerTickAnim();

        const remaining = totalSteps - step;
        let delay;
        if (remaining <= finalSuspenseDelays.length) {
          delay = finalSuspenseDelays[finalSuspenseDelays.length - remaining];
        } else {
          const progress = step / (totalSteps - finalSuspenseDelays.length);
          delay = 55 + Math.floor(Math.pow(progress, 2.15) * 235);
        }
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
      showToast(t('opt_add_members_first'), 'error');
      return;
    }

    const member = state.members.find(function (m) { return m.memberId === memberId; });
    const mp = state.drawMonthPayments;
    const mLabel = mp ? localizeMonthLabel(mp.monthLabel, mp.monthNumber) : localizeMonthLabel('Month ' + state.drawMonth, state.drawMonth);

    const ok = await confirmDialog({
      title: t('manual_confirm_title', { month: mLabel }),
      message: t('manual_confirm_msg', { name: member ? member.name : memberId, id: memberId }),
      confirmText: t('btn_confirm_save')
    });
    if (!ok) return;

    const btn = document.getElementById('saveManualWinnerBtn');
    btn.disabled = true;
    try {
      await window.SKApi.recordManualWinner(state.drawMonth, memberId, drawDateTime);
      document.getElementById('manualDrawDateInput').value = '';
      showToast(t('manual_saved'), 'success');
      await loadDashboard(state.selectedMonth);
    } catch (err) {
      showToast(err.message || t('save_error'), 'error');
    } finally {
      btn.disabled = false;
    }
  }

  async function confirmDeleteDraw(drawId) {
    const draw = state.drawHistory.find(function (d) { return d.drawId === drawId; });
    if (!draw) return;

    const mLabel = localizeMonthLabel(draw.monthLabel, draw.monthNumber);
    const ok = await confirmDialog({
      title: t('delete_draw_title'),
      message: t('delete_draw_msg', { month: mLabel, name: draw.winnerName, id: draw.winnerMemberId }),
      confirmText: t('btn_confirm_delete'),
      danger: true
    });
    if (!ok) return;

    try {
      await window.SKApi.deleteDraw(drawId);
      showToast(t('draw_deleted'), 'success');
      await loadDashboard(state.selectedMonth);
    } catch (err) {
      showToast(err.message || t('save_error'), 'error');
    }
  }

  async function handleResetDraw() {
    const mp = state.drawMonthPayments;
    const mLabel = mp ? localizeMonthLabel(mp.monthLabel, mp.monthNumber) : localizeMonthLabel('Month ' + state.drawMonth, state.drawMonth);
    const reason = await confirmDialog({
      title: t('reset_draw_title'),
      message: t('reset_draw_msg', { month: mLabel }),
      confirmText: t('reset_draw_confirm'),
      danger: true,
      requireReason: true,
      reasonLabel: t('reset_reason_label'),
      reasonPlaceholder: t('reset_reason_ph')
    });
    if (!reason) return;

    try {
      await window.SKApi.resetDraw(state.drawMonth, reason);
      showToast(t('draw_reset_done'), 'success');
      await loadDashboard(state.selectedMonth);
    } catch (err) {
      showToast(err.message || t('save_error'), 'error');
    }
  }

  async function loadReport(monthNumber) {
    state.reportMonth = monthNumber;
    const area = document.getElementById('reportContentArea');
    area.innerHTML = '<div class="loading-box"><div class="spinner"></div><span>' + escapeHtml(t('report_preparing')) + '</span></div>';

    try {
      const rep = await window.SKApi.getMonthlyReport(monthNumber);
      state.currentReport = rep;

      const mLabel = localizeMonthLabel(rep.monthLabel, rep.monthNumber);
      document.getElementById('printOrgTitle').textContent = rep.organizationName;
      document.getElementById('printKuriTitle').textContent = t('report_print_sub', { title: localizeKuriTitle(rep.kuriTitle), year: rep.kuriYear });
      document.getElementById('printMonthBadge').textContent = mLabel;
      document.getElementById('printTimestamp').textContent = t('report_generated_at', { dt: rep.generatedAt });

      const winnerHtml = rep.winner
        ? '<div class="alert alert-success" style="justify-content:space-between;align-items:center;">' +
            '<div><strong>' + escapeHtml(t('report_winner_banner', { name: rep.winner.winnerName })) + '</strong> (' + escapeHtml(rep.winner.winnerMemberId) + ')<br>' +
            '<span style="font-size:12.5px;">' + escapeHtml(t('col_draw_date')) + ': ' + escapeHtml(rep.winner.drawDateTime) + ' • ' + escapeHtml(t('spotlight_rule')) + ': ' + escapeHtml(rep.winner.eligibilityRule) + '</span></div>' +
            '<span class="badge badge-paid">DRAWN</span>' +
          '</div>'
        : '<div class="alert alert-info">' + escapeHtml(t('report_no_draw')) + '</div>';

      const paidRowsHtml = rep.paidMembers.length === 0
        ? '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);">' + escapeHtml(t('report_no_paid')) + '</td></tr>'
        : rep.paidMembers.map(function (m) {
            return '<tr>' +
              '<td data-label="ID">' + escapeHtml(m.memberId) + '</td>' +
              '<td data-label="' + escapeHtml(t('col_name')) + '"><strong>' + escapeHtml(m.name) + '</strong></td>' +
              '<td data-label="' + escapeHtml(t('col_amount')) + '">' + formatINR(m.amount) + '</td>' +
              '<td data-label="' + escapeHtml(t('col_date')) + '">' + escapeHtml(m.paymentDate || '-') + '</td>' +
              '<td data-label="' + escapeHtml(t('col_reference')) + '">' + escapeHtml(m.reference || '-') + '</td>' +
            '</tr>';
          }).join('');

      const pendingRowsHtml = rep.pendingMembers.length === 0
        ? '<tr><td colspan="3" style="text-align:center;color:var(--sk-green);font-weight:700;">' + escapeHtml(t('report_no_pending')) + '</td></tr>'
        : rep.pendingMembers.map(function (m) {
            return '<tr>' +
              '<td data-label="ID">' + escapeHtml(m.memberId) + '</td>' +
              '<td data-label="' + escapeHtml(t('col_name')) + '"><strong>' + escapeHtml(m.name) + '</strong></td>' +
              '<td data-label="' + escapeHtml(t('col_phone')) + '">' + escapeHtml(m.phone) + '</td>' +
            '</tr>';
          }).join('');

      const historyRowsHtml = rep.paymentHistory.length === 0
        ? '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);">' + escapeHtml(t('report_no_history')) + '</td></tr>'
        : rep.paymentHistory.map(function (h) {
            return '<tr>' +
              '<td data-label="' + escapeHtml(t('col_member')) + '">' + escapeHtml(h.memberName) + ' (' + escapeHtml(h.memberId) + ')</td>' +
              '<td data-label="' + escapeHtml(t('col_status')) + '"><span class="badge ' + (h.status === 'PAID' ? 'badge-paid' : 'badge-pending') + '">' + escapeHtml(h.status) + '</span></td>' +
              '<td data-label="' + escapeHtml(t('col_amount')) + '">' + formatINR(h.amount) + '</td>' +
              '<td data-label="' + escapeHtml(t('col_date')) + '">' + escapeHtml(h.paymentDate || '-') + '</td>' +
              '<td data-label="' + escapeHtml(t('col_reference')) + '">' + escapeHtml(h.reference || '-') + '</td>' +
            '</tr>';
          }).join('');

      area.innerHTML =
        '<div class="kpi-grid" style="margin-bottom:18px;">' +
          '<div class="kpi-card"><span class="kpi-label">' + escapeHtml(t('kpi_total_members')) + '</span><div class="kpi-value">' + rep.totalMembers + '</div></div>' +
          '<div class="kpi-card kpi-green"><span class="kpi-label">' + escapeHtml(t('col_paid')) + ' (PAID)</span><div class="kpi-value" style="color:var(--sk-green);">' + rep.paidCount + '</div></div>' +
          '<div class="kpi-card kpi-red"><span class="kpi-label">' + escapeHtml(t('col_pending')) + ' (PENDING)</span><div class="kpi-value" style="color:var(--sk-red);">' + rep.pendingCount + '</div></div>' +
          '<div class="kpi-card kpi-green"><span class="kpi-label">' + escapeHtml(t('dash_total_collected')) + '</span><div class="kpi-value" style="color:var(--sk-green);">' + formatINR(rep.totalCollectedAmount) + '</div></div>' +
        '</div>' +
        winnerHtml +
        '<div class="grid-2" style="margin-bottom:18px;">' +
          '<div class="card"><div class="card-header"><h3 class="card-title" style="color:var(--sk-green);">' + escapeHtml(t('report_paid_heading', { count: rep.paidCount })) + '</h3></div>' +
            '<div class="table-wrap"><table class="responsive-table"><thead><tr><th>ID</th><th>' + escapeHtml(t('col_name')) + '</th><th>' + escapeHtml(t('col_amount')) + '</th><th>' + escapeHtml(t('col_date')) + '</th><th>' + escapeHtml(t('col_reference')) + '</th></tr></thead><tbody>' + paidRowsHtml + '</tbody></table></div>' +
          '</div>' +
          '<div class="card"><div class="card-header"><h3 class="card-title" style="color:var(--sk-red);">' + escapeHtml(t('report_pending_heading', { count: rep.pendingCount })) + '</h3></div>' +
            '<div class="table-wrap"><table class="responsive-table"><thead><tr><th>ID</th><th>' + escapeHtml(t('col_name')) + '</th><th>' + escapeHtml(t('col_phone')) + '</th></tr></thead><tbody>' + pendingRowsHtml + '</tbody></table></div>' +
          '</div>' +
        '</div>' +
        '<div class="card"><div class="card-header"><h3 class="card-title">' + escapeHtml(t('report_history_heading')) + '</h3></div>' +
          '<div class="table-wrap"><table class="responsive-table"><thead><tr><th>' + escapeHtml(t('col_member')) + '</th><th>' + escapeHtml(t('col_status')) + '</th><th>' + escapeHtml(t('col_amount')) + '</th><th>' + escapeHtml(t('col_date')) + '</th><th>' + escapeHtml(t('col_reference')) + '</th></tr></thead><tbody>' + historyRowsHtml + '</tbody></table></div>' +
        '</div>';
    } catch (err) {
      area.innerHTML = '<div class="alert alert-danger">' + escapeHtml(err.message) + '</div>';
    }
  }

  function exportReportCsv() {
    const rep = state.currentReport;
    if (!rep) {
      showToast(t('report_load_first'), 'error');
      return;
    }
    const headers = ['Report Month', 'Section', 'Member ID', 'Member Name', 'Phone', 'Status', 'Amount (INR)', 'Date', 'Reference'];
    const rows = [];
    const mLabel = localizeMonthLabel(rep.monthLabel, rep.monthNumber);

    rows.push([
      mLabel,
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
      rows.push([mLabel, 'PAID_LIST', m.memberId, m.name, m.phone, 'PAID', m.amount, m.paymentDate, m.reference]);
    });
    rep.pendingMembers.forEach(function (m) {
      rows.push([mLabel, 'PENDING_LIST', m.memberId, m.name, m.phone, 'PENDING', 0, '', '']);
    });

    downloadCSV('skssf-report-month-' + rep.monthNumber + '.csv', headers, rows);
  }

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
        monthNames.push(rawNames[i] || ('Month ' + (i + 1)));
      }
      grid.innerHTML = monthNames.map(function (label, idx) {
        return '<div class="form-group">' +
          '<input type="text" class="form-control month-name-input" data-month-idx="' + idx + '" value="' + escapeHtml(label) + '" required>' +
        '</div>';
      }).join('');
    }

    const logBody = document.getElementById('auditLogsTableBody');
    logBody.innerHTML = state.auditLogs.length === 0
      ? '<tr><td colspan="4" style="text-align:center;color:var(--text-muted);">' + escapeHtml(t('no_logs')) + '</td></tr>'
      : state.auditLogs.map(function (l) {
          return '<tr>' +
            '<td data-label="' + escapeHtml(t('col_time')) + '" style="white-space:nowrap;font-size:12px;">' + escapeHtml(l.timestamp) + '</td>' +
            '<td data-label="' + escapeHtml(t('col_admin')) + '"><strong>' + escapeHtml(l.actor) + '</strong></td>' +
            '<td data-label="' + escapeHtml(t('col_action')) + '"><span class="badge badge-blue">' + escapeHtml(l.action) + '</span></td>' +
            '<td data-label="' + escapeHtml(t('col_details')) + '" style="font-size:13px;">' + escapeHtml(l.details) + '</td>' +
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
      showToast(t('settings_saved'), 'success');
      await loadDashboard(state.selectedMonth);
    } catch (err) {
      showToast(err.message || t('save_error'), 'error');
    }
  }

  async function handleChangePasswordSubmit(e) {
    e.preventDefault();
    const currentPassword = document.getElementById('curPasswordInput').value;
    const newPassword = document.getElementById('newPasswordInput').value;
    const confirmPass = document.getElementById('confirmNewPasswordInput').value;

    if (newPassword !== confirmPass) {
      showToast(t('pass_mismatch'), 'error');
      return;
    }

    try {
      await window.SKApi.changePassword(currentPassword, newPassword);
      document.getElementById('changePasswordForm').reset();
      showToast(t('pass_updated'), 'success');
      await loadDashboard(state.selectedMonth);
    } catch (err) {
      showToast(err.message || t('save_error'), 'error');
    }
  }

  function openModal(id) {
    document.getElementById(id).classList.remove('hidden');
    document.body.classList.add('modal-open');
  }

  function closeModal(id) {
    document.getElementById(id).classList.add('hidden');
    if (!document.querySelector('.modal-backdrop:not(.hidden)')) {
      document.body.classList.remove('modal-open');
    }
  }

  function getTodayISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  }
})();
