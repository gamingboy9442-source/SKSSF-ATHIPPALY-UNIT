/**
 * SKSSF ATHIPPALY UNIT – ഒരു വർഷത്തെ കുറി
 * Existing Member Login & Member Dashboard Controller
 */
(function () {
  'use strict';

  const { escapeHtml, formatINR, initHeaderMenu, showToast } = window.SKUI;

  const state = {
    data: null,
    congratsShown: false,
    qrTimer: null
  };

  document.addEventListener('DOMContentLoaded', function () {
    initHeaderMenu();
    bindEvents();
    bootstrapMember();
  });

  function bindEvents() {
    document.getElementById('memberLoginForm').addEventListener('submit', handleLogin);
    document.getElementById('memLogoutBtn').addEventListener('click', handleLogout);
    document.getElementById('memRefreshBtn').addEventListener('click', function () {
      loadMemberDashboard();
    });
    document.getElementById('upiPurposeSelect').addEventListener('change', updateUpiLinks);
    document.getElementById('upiMonthSelect').addEventListener('change', updateUpiLinks);

    document.getElementById('closeCongratsBtn').addEventListener('click', closeCongrats);
    document.getElementById('okCongratsBtn').addEventListener('click', closeCongrats);
  }

  async function bootstrapMember() {
    if (!window.SKApi.getMemberToken()) {
      showLogin();
      return;
    }
    try {
      await loadMemberDashboard();
      showDashboard();
    } catch (err) {
      window.SKApi.clearMemberSession();
      showLogin();
    }
  }

  function showLogin() {
    document.getElementById('memberLoginSection').classList.remove('hidden');
    document.getElementById('memberAppSection').classList.add('hidden');
  }

  function showDashboard() {
    document.getElementById('memberLoginSection').classList.add('hidden');
    const app = document.getElementById('memberAppSection');
    app.classList.remove('hidden');
    if (window.SKAnim) window.SKAnim.revealPanel(app);
  }

  async function handleLogin(e) {
    e.preventDefault();
    const errBox = document.getElementById('memberLoginError');
    errBox.classList.add('hidden');
    const phone = document.getElementById('memberPhoneInput').value.trim();
    const btn = document.getElementById('memberLoginBtn');
    btn.disabled = true;

    try {
      await window.SKApi.memberLogin(phone);
      await loadMemberDashboard();
      showDashboard();
      showToast('ലോഗിൻ വിജയകരമായി!', 'success');
    } catch (err) {
      errBox.textContent = err.message || 'Login failed.';
      errBox.classList.remove('hidden');
    } finally {
      btn.disabled = false;
    }
  }

  async function handleLogout() {
    await window.SKApi.memberLogout();
    state.data = null;
    state.congratsShown = false;
    showLogin();
    showToast('ലോഗൗട്ട് ചെയ്തു.', 'info');
  }

  async function loadMemberDashboard() {
    const data = await window.SKApi.getMemberDashboard();
    state.data = data;
    renderDashboard(data);
  }

  function renderDashboard(data) {
    const m = data.member;
    const s = data.summary;
    const set = data.settings || {};

    document.getElementById('memIdBadge').textContent = 'ID: ' + m.memberId;
    document.getElementById('memNameDisplay').textContent = m.name;
    document.getElementById('memPhoneDisplay').textContent = m.phone;

    const curBadge = s.currentMonthStatus === 'PAID'
      ? '<span class="badge badge-paid">PAID</span>'
      : '<span class="badge badge-pending">PENDING</span>';
    document.getElementById('memCurMonthStatus').innerHTML = curBadge;
    document.getElementById('memCurMonthLabel').textContent =
      (set.monthNames && set.monthNames[s.currentMonth - 1]) || ('Month ' + s.currentMonth);
    document.getElementById('memPaidCount').textContent = s.paidCount;
    document.getElementById('memTotalPaidAmt').textContent = formatINR(s.totalPaidAmount);
    document.getElementById('memPendingCount').textContent = s.pendingCount;

    const monthSel = document.getElementById('upiMonthSelect');
    monthSel.innerHTML = (data.payments || []).map(function (p) {
      return '<option value="' + p.monthNumber + '"' + (p.monthNumber === s.currentMonth ? ' selected' : '') + '>' +
        escapeHtml(p.monthLabel) + ' (' + p.status + ')</option>';
    }).join('');

    updateUpiLinks();
    renderPaymentsTable(data.payments || []);
    renderDrawsTable(data.draws || [], m.memberId);

    if (!state.congratsShown && data.memberWins && data.memberWins.length > 0) {
      state.congratsShown = true;
      showCongratsModal(m, data.memberWins[0]);
    }
  }

  function updateUpiLinks() {
    if (!state.data) return;
    const m = state.data.member;
    const set = state.data.settings || {};
    const purpose = 'MONTHLY';
    const monthGroup = document.getElementById('upiMonthGroup');
    if (monthGroup) monthGroup.classList.remove('hidden');

    if (state.qrTimer) {
      clearTimeout(state.qrTimer);
      state.qrTimer = null;
    }

    const monthNum = document.getElementById('upiMonthSelect').value || state.data.summary.currentMonth;
    const paidBox = document.getElementById('upiPaidBox');
    const unpaidBox = document.getElementById('upiUnpaidBox');
    const selectedPay = (state.data.payments || []).find(function (p) {
      return Number(p.monthNumber) === Number(monthNum);
    });

    if (selectedPay && selectedPay.status === 'PAID') {
      if (paidBox) paidBox.classList.remove('hidden');
      if (unpaidBox) unpaidBox.classList.add('hidden');
      const detailsEl = document.getElementById('upiPaidDetails');
      if (detailsEl) {
        detailsEl.textContent = selectedPay.monthLabel + ' • ' + formatINR(selectedPay.amount) +
          (selectedPay.paymentDate ? (' (' + selectedPay.paymentDate + ')') : '');
      }
      return;
    }

    if (paidBox) paidBox.classList.add('hidden');
    if (unpaidBox) unpaidBox.classList.remove('hidden');

    const amount = Number(set.monthlyAmount || 1000);
    const note = 'SKSSF Kuri M' + monthNum + ' - ' + m.name + ' (' + m.memberId + ')';

    document.getElementById('upiAmountLabel').textContent = formatINR(amount);
    document.getElementById('upiNotePreview').textContent = note;

    const upiId = set.upiId || 'babugdr3@okhdfcbank';
    const baseParams = 'pa=' + encodeURIComponent(upiId) +
      '&pn=' + encodeURIComponent('SKSSF ATHIPPALY UNIT') +
      '&am=' + encodeURIComponent(String(amount)) +
      '&cu=INR' +
      '&tn=' + encodeURIComponent(note);

    const genericUri = 'upi://pay?' + baseParams;
    document.getElementById('upiPayGeneric').href = genericUri;

    const qrImg = document.getElementById('upiQrImage');
    const qrStage = document.getElementById('upiQrStage');
    const qrLoader = document.getElementById('upiQrLoader');
    const qrUrl = 'https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=' + encodeURIComponent(genericUri);

    if (state.qrTimer) {
      clearTimeout(state.qrTimer);
      state.qrTimer = null;
    }

    if (qrStage && qrLoader) {
      qrStage.classList.remove('is-ready');
      qrStage.classList.add('is-loading');
      qrLoader.classList.remove('hidden');
      qrImg.src = qrUrl;
      state.qrTimer = setTimeout(function () {
        qrStage.classList.remove('is-loading');
        qrStage.classList.add('is-ready');
        qrLoader.classList.add('hidden');
        state.qrTimer = null;
      }, 3000);
    } else {
      qrImg.src = qrUrl;
    }
  }

  function renderPaymentsTable(payments) {
    const tbody = document.getElementById('memPaymentsBody');
    tbody.innerHTML = payments.map(function (p) {
      const badge = p.status === 'PAID'
        ? '<span class="badge badge-paid">PAID</span>'
        : '<span class="badge badge-pending">PENDING</span>';
      return '<tr>' +
        '<td data-label="മാസം"><strong>' + escapeHtml(p.monthLabel) + '</strong></td>' +
        '<td data-label="സ്റ്റാറ്റസ്">' + badge + '</td>' +
        '<td data-label="തുക">' + (p.amount ? formatINR(p.amount) : '-') + '</td>' +
        '<td data-label="തീയതി">' + escapeHtml(p.paymentDate || '-') + '</td>' +
      '</tr>';
    }).join('');
  }

  function renderDrawsTable(draws, myId) {
    const tbody = document.getElementById('memDrawsBody');
    if (!draws.length) {
      tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;color:var(--text-muted);">നറുക്കെടുപ്പുകൾ ഇതുവരെ നടന്നിട്ടില്ല.</td></tr>';
      return;
    }
    tbody.innerHTML = draws.map(function (d) {
      const isMe = d.winnerMemberId === myId;
      return '<tr class="' + (isMe ? 'row-highlight' : '') + '">' +
        '<td data-label="മാസം"><strong>' + escapeHtml(d.monthLabel) + '</strong></td>' +
        '<td data-label="വിജയി"><strong>' + escapeHtml(d.winnerName) + '</strong>' + (isMe ? ' <span class="badge badge-paid">YOU WON</span>' : '') + '</td>' +
        '<td data-label="ID"><span class="badge badge-blue">' + escapeHtml(d.winnerMemberId) + '</span></td>' +
        '<td data-label="തീയതി">' + escapeHtml(d.drawDateTime) + '</td>' +
      '</tr>';
    }).join('');
  }

  function showCongratsModal(member, win) {
    const modal = document.getElementById('congratsModal');
    document.getElementById('congratsWinnerName').textContent = member.name + ' (' + member.memberId + ')';
    document.getElementById('congratsMessage').textContent =
      win.monthLabel + ' നറുക്കെടുപ്പിൽ നിങ്ങൾ വിജയിയായിരിക്കുന്നു! (' + win.drawDateTime + ')';
    modal.classList.remove('hidden');
    document.body.classList.add('modal-open');
    if (window.SKAnim) {
      window.SKAnim.launchConfetti(modal.querySelector('.modal-dialog'));
      window.SKAnim.startFallingPetals(modal.querySelector('.modal-dialog'), { mode: 'celebration' });
    }
  }

  function closeCongrats() {
    const modal = document.getElementById('congratsModal');
    modal.classList.add('hidden');
    document.body.classList.remove('modal-open');
    if (window.SKAnim) window.SKAnim.stopFallingPetals(modal.querySelector('.modal-dialog'));
  }
})();
