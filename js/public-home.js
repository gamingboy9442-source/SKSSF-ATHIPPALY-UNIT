/**
 * SKSSF ATHIPPALY UNIT – ഒരു വർഷത്തെ കുറി
 * Public Home Page Controller
 */
(function () {
  'use strict';

  const { escapeHtml, formatINR, formatEligibilityRule, initHeaderMenu, showToast, renderSetupNotice } = window.SKUI;

  document.addEventListener('DOMContentLoaded', function () {
    initHeaderMenu();
    const refreshBtn = document.getElementById('refreshPublicBtn');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', loadPublicHome);
    }
    loadPublicHome();
  });

  async function loadPublicHome() {
    const setupBanner = document.getElementById('setupBannerArea');
    if (!window.SKApi.isConfigured()) {
      renderSetupNotice(setupBanner);
      renderUnconfiguredPlaceholder();
      return;
    }

    try {
      const data = await window.SKApi.getPublicSummary();
      if (setupBanner) setupBanner.innerHTML = '';
      renderSettings(data.settings, data.stats);
      renderWinnerSpotlight(data.currentWinner, data.latestWinner, data.stats);
      renderKpis(data.stats);
      renderCurrentMonthMemberLists(data.currentMonthStatuses, data.settings, data.stats);
      renderRecentWinners(data.recentWinners, data.latestWinner);
      renderMonthlyOverview(data.monthlyOverview, data.stats.currentMonth);
    } catch (err) {
      if (err.code === 'BACKEND_NOT_CONFIGURED') {
        renderSetupNotice(setupBanner);
      } else {
        showToast(err.message || 'വിവരങ്ങൾ ലോഡ് ചെയ്യാനായില്ല.', 'error');
      }
      renderErrorState(err.message);
    }
  }

  function renderSettings(settings, stats) {
    if (!settings) return;
    document.getElementById('headerOrgName').textContent = settings.organizationName || 'SKSSF ATHIPPALY UNIT';
    document.getElementById('headerKuriTitle').textContent = settings.kuriTitle || 'ഒരു വർഷത്തെ കുറി';
    document.getElementById('heroOrgName').textContent = settings.organizationName || 'SKSSF ATHIPPALY UNIT';
    document.getElementById('heroKuriTitle').textContent = settings.kuriTitle || 'ഒരു വർഷത്തെ കുറി';
    document.getElementById('heroYearPill').textContent = 'വർഷം: ' + (settings.kuriYear || '2026-2027');
    document.getElementById('heroAmountPill').textContent = 'പ്രതിമാസ തുക: ' + formatINR(settings.monthlyAmount || 1000);
    document.getElementById('heroMonthPill').textContent = 'നടപ്പ് മാസം: ' + (stats.currentMonthLabel || ('മാസം ' + stats.currentMonth));

    document.getElementById('contactPersonVal').textContent = settings.contactPerson || 'SKSSF അത്തിപ്പള്ളി യൂണിറ്റ് കമ്മിറ്റി';
    const phoneEl = document.getElementById('contactPhoneVal');
    phoneEl.textContent = settings.contactPhone || '-';
    phoneEl.href = 'tel:' + String(settings.contactPhone || '').replace(/\s+/g, '');

    const emailEl = document.getElementById('contactEmailVal');
    emailEl.textContent = settings.contactEmail || '-';
    emailEl.href = 'mailto:' + String(settings.contactEmail || '');

    document.getElementById('contactAddressVal').textContent = settings.contactAddress || 'അത്തിപ്പള്ളി';
  }

  function renderWinnerSpotlight(currentWinner, latestWinner, stats) {
    const card = document.getElementById('winnerSpotlightCard');
    const displayWinner = currentWinner || latestWinner;

    if (!displayWinner) {
      card.innerHTML =
        '<div class="spotlight-badge pending-badge">നറുക്കെടുപ്പ് അപ്ഡേറ്റ്</div>' +
        '<div class="spotlight-winner-box">' +
          '<div class="spotlight-trophy" style="background:var(--sk-blue);">' +
            '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>' +
          '</div>' +
          '<h2 class="spotlight-name" style="font-size:19px;">' + escapeHtml(stats.currentMonthLabel) + ' നറുക്കെടുപ്പ്</h2>' +
          '<p style="margin:6px 0 0;color:var(--text-muted);font-size:14px;">നടപ്പ് മാസത്തെ നറുക്കെടുപ്പ് ഇതുവരെ നടന്നിട്ടില്ല. നറുക്കെടുപ്പിന് ശേഷം വിജയിയെ ഇവിടെ കാണാം.</p>' +
        '</div>';
      return;
    }

    const isCurrent = Boolean(currentWinner);
    const badgeLabel = isCurrent
      ? escapeHtml(stats.currentMonthLabel) + ' വിജയി (Current Month Winner)'
      : 'ഏറ്റവും പുതിയ വിജയി (' + escapeHtml(displayWinner.monthLabel) + ')';

    card.innerHTML =
      '<div class="spotlight-badge">' + badgeLabel + '</div>' +
      '<div class="spotlight-winner-box">' +
        '<div class="spotlight-trophy">' +
          '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>' +
        '</div>' +
        '<h2 class="spotlight-name">' + escapeHtml(displayWinner.winnerName) + '</h2>' +
        '<div class="spotlight-id">ID: ' + escapeHtml(displayWinner.winnerMemberId) + '</div>' +
        '<div class="spotlight-meta">' +
          '<div class="spotlight-meta-item">' +
            '<span>നറുക്കെടുപ്പ് തീയതി</span>' +
            '<strong>' + escapeHtml(displayWinner.drawDateTime) + '</strong>' +
          '</div>' +
          '<div class="spotlight-meta-item">' +
            '<span>യോഗ്യതാ നിയമം</span>' +
            '<strong>' + escapeHtml(displayWinner.eligibilityRule === 'ALL_MEMBERS' ? 'എല്ലാ അംഗങ്ങളും' : 'പണമടച്ചവർ മാത്രം') + '</strong>' +
          '</div>' +
        '</div>' +
      '</div>' +
      (!isCurrent
        ? '<p style="margin:10px 0 0;font-size:12.5px;color:var(--text-muted);text-align:center;">' + escapeHtml(stats.currentMonthLabel) + ' നറുക്കെടുപ്പ് ഇതുവരെ നടന്നിട്ടില്ല.</p>'
        : '');
  }

  function renderKpis(stats) {
    document.getElementById('kpiTotalMembers').textContent = stats.totalMembers;
    document.getElementById('kpiPaidMembers').textContent = stats.paidCount;
    document.getElementById('kpiPendingMembers').textContent = stats.pendingCount;
    document.getElementById('kpiDrawsCompleted').textContent = stats.drawsCompleted + ' / ' + stats.totalMonths;
    document.getElementById('kpiPaidMonthSub').textContent = stats.currentMonthLabel + ' വരെ അടച്ചവർ';
  }

  function renderCurrentMonthMemberLists(statuses, settings, stats) {
    const heading = document.getElementById('currentStatusHeading');
    heading.textContent = stats.currentMonthLabel + ' — അടവ് പട്ടിക';

    const paidListEl = document.getElementById('publicPaidList');
    const pendingListEl = document.getElementById('publicPendingList');
    const paidBadge = document.getElementById('paidListCountBadge');
    const pendingBadge = document.getElementById('pendingListCountBadge');

    if (!settings.showPublicMemberStatus) {
      paidBadge.textContent = stats.paidCount;
      pendingBadge.textContent = stats.pendingCount;
      const hiddenMsg = '<p style="color:var(--text-muted);font-size:14px;margin:8px 0;">അംഗങ്ങളുടെ പേരുവിവരങ്ങൾ അഡ്മിൻ ക്രമീകരണത്തിൽ മറച്ചിരിക്കുന്നു. ആകെ എണ്ണം മുകളിൽ കാണാം.</p>';
      paidListEl.innerHTML = hiddenMsg;
      pendingListEl.innerHTML = hiddenMsg;
      return;
    }

    const paid = (statuses && statuses.paidMembers) || [];
    const pending = (statuses && statuses.pendingMembers) || [];
    paidBadge.textContent = paid.length + ' പേർ';
    pendingBadge.textContent = pending.length + ' പേർ';

    paidListEl.innerHTML = paid.length === 0
      ? '<p style="color:var(--text-muted);margin:8px 0;">ഈ മാസം ഇതുവരെ അടവുകൾ രേഖപ്പെടുത്തിയിട്ടില്ല.</p>'
      : paid.map(function (m) {
          return '<div class="member-status-item paid">' +
            '<div><strong>' + escapeHtml(m.name) + '</strong> <span style="font-size:12px;color:var(--text-muted);">(' + escapeHtml(m.memberId) + ')</span></div>' +
            '<span class="badge badge-paid">PAID</span>' +
          '</div>';
        }).join('');

    pendingListEl.innerHTML = pending.length === 0
      ? '<p style="color:var(--sk-green-dark);font-weight:700;margin:8px 0;">ഈ മാസം എല്ലാ അംഗങ്ങളും പണമടച്ചു കഴിഞ്ഞു!</p>'
      : pending.map(function (m) {
          return '<div class="member-status-item pending">' +
            '<div><strong>' + escapeHtml(m.name) + '</strong> <span style="font-size:12px;color:var(--text-muted);">(' + escapeHtml(m.memberId) + ')</span></div>' +
            '<span class="badge badge-pending">PENDING</span>' +
          '</div>';
        }).join('');
  }

  function renderRecentWinners(winners, latestWinner) {
    const tbody = document.getElementById('recentWinnersBody');
    if (!winners || winners.length === 0) {
      tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;color:var(--text-muted);padding:24px;">ഇതുവരെ നറുക്കെടുപ്പുകൾ ഒന്നും പൂർത്തിയായിട്ടില്ല.</td></tr>';
      return;
    }

    const latestId = latestWinner ? latestWinner.drawId : null;
    tbody.innerHTML = winners.map(function (w) {
      const isLatest = w.drawId === latestId;
      return '<tr class="' + (isLatest ? 'row-highlight' : '') + '">' +
        '<td><strong>' + escapeHtml(w.monthLabel) + '</strong> ' + (isLatest ? '<span class="badge badge-paid" style="margin-left:6px;">പുതിയത്</span>' : '') + '</td>' +
        '<td><strong>' + escapeHtml(w.winnerName) + '</strong></td>' +
        '<td><span class="badge badge-blue">' + escapeHtml(w.winnerMemberId) + '</span></td>' +
        '<td>' + escapeHtml(w.drawDateTime) + '</td>' +
      '</tr>';
    }).join('');
  }

  function renderMonthlyOverview(overview, currentMonth) {
    const tbody = document.getElementById('monthlyOverviewBody');
    if (!overview || overview.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);">വിവരങ്ങൾ ലഭ്യമല്ല.</td></tr>';
      return;
    }

    tbody.innerHTML = overview.map(function (m) {
      const total = m.totalMembers || 0;
      const pct = total > 0 ? Math.round((m.paidCount / total) * 100) : 0;
      const isCurrent = m.monthNumber === currentMonth;

      const drawCell = m.winner
        ? '<span class="badge badge-paid">' + escapeHtml(m.winner.winnerName) + ' (' + escapeHtml(m.winner.winnerMemberId) + ')</span>'
        : '<span class="badge badge-neutral">നടന്നിട്ടില്ല</span>';

      return '<tr class="' + (isCurrent ? 'row-highlight' : '') + '">' +
        '<td><strong>' + escapeHtml(m.monthLabel) + '</strong>' + (isCurrent ? ' <span class="badge badge-blue">നടപ്പ് മാസം</span>' : '') + '</td>' +
        '<td><span class="badge badge-paid">' + m.paidCount + ' PAID</span></td>' +
        '<td><span class="badge badge-pending">' + m.pendingCount + ' PENDING</span></td>' +
        '<td style="min-width:160px;">' +
          '<div style="display:flex;align-items:center;gap:8px;">' +
            '<div class="progress-track"><div class="progress-fill" style="width:' + pct + '%;"></div></div>' +
            '<span style="font-size:12px;font-weight:700;">' + pct + '%</span>' +
          '</div>' +
        '</td>' +
        '<td>' + drawCell + '</td>' +
      '</tr>';
    }).join('');
  }

  function renderUnconfiguredPlaceholder() {
    document.getElementById('winnerSpotlightCard').innerHTML =
      '<div class="spotlight-badge pending-badge">Setup Pending</div>' +
      '<p style="margin:0;color:var(--text-secondary);">Google Sheets API കണക്ഷൻ പൂർത്തിയാക്കുമ്പോൾ നടപ്പ് മാസത്തെ വിജയിയെ ഇവിടെ കാണാം.</p>';
    document.getElementById('publicPaidList').innerHTML = '<p style="color:var(--text-muted);">ബാക്കെൻഡ് കണക്ട് ചെയ്യുക.</p>';
    document.getElementById('publicPendingList').innerHTML = '<p style="color:var(--text-muted);">ബാക്കെൻഡ് കണക്ട് ചെയ്യുക.</p>';
    document.getElementById('recentWinnersBody').innerHTML = '<tr><td colspan="4" style="text-align:center;color:var(--text-muted);">ബാക്കെൻഡ് കണക്ട് ചെയ്യുക.</td></tr>';
    document.getElementById('monthlyOverviewBody').innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);">ബാക്കെൻഡ് കണക്ട് ചെയ്യുക.</td></tr>';
  }

  function renderErrorState(msg) {
    document.getElementById('winnerSpotlightCard').innerHTML =
      '<div class="alert alert-danger" style="margin:0;">ഡാറ്റ ലോഡ് ചെയ്യുന്നതിൽ പിശക്: ' + escapeHtml(msg) + '</div>';
  }
})();
