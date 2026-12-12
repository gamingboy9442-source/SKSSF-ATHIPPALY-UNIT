/**
 * SKSSF ATHIPPALY UNIT – One Year Kuri
 * Public Home Page Controller
 */
(function () {
  'use strict';

  const { escapeHtml, initHeaderMenu, showToast, renderSetupNotice } = window.SKUI;
  const { t, localizeMonthLabel, localizeKuriTitle, localizeContactValue } = window.SKI18n;

  let cachedData = null;
  let lastDataSignature = '';
  let isLoading = false;
  let hasInitialRendered = false;

  document.addEventListener('DOMContentLoaded', function () {
    initHeaderMenu();
    const refreshBtn = document.getElementById('refreshPublicBtn');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', function () { loadPublicHome(false); });
    }
    window.addEventListener('skssf:langchange', function () {
      if (cachedData) {
        renderAll(cachedData);
      } else {
        loadPublicHome(false);
      }
    });

    if (typeof window.SKApi.subscribeDataSync === 'function') {
      window.SKApi.subscribeDataSync(function () { loadPublicHome(true); });
    }
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) loadPublicHome(true);
    });
    window.addEventListener('focus', function () { loadPublicHome(true); });
    window.addEventListener('pageshow', function () { loadPublicHome(true); });
    setInterval(function () {
      if (!document.hidden) loadPublicHome(true);
    }, 10000);

    loadPublicHome(false);
  });

  async function loadPublicHome(silent) {
    if (isLoading) return;
    const setupBanner = document.getElementById('setupBannerArea');
    if (!window.SKApi.isConfigured()) {
      renderSetupNotice(setupBanner);
      renderUnconfiguredPlaceholder();
      return;
    }

    isLoading = true;
    try {
      const data = await window.SKApi.getPublicSummary();
      const sig = JSON.stringify(data);
      if (setupBanner) setupBanner.innerHTML = '';
      if (!silent || sig !== lastDataSignature) {
        cachedData = data;
        lastDataSignature = sig;
        renderAll(data, Boolean(silent && hasInitialRendered));
        hasInitialRendered = true;
      }
    } catch (err) {
      if (!silent) {
        if (err.code === 'BACKEND_NOT_CONFIGURED') {
          renderSetupNotice(setupBanner);
        } else {
          showToast(err.message || t('load_failed'), 'error');
        }
        renderErrorState(err.message);
      }
    } finally {
      isLoading = false;
    }
  }

  function renderAll(data, isSilentUpdate) {
    renderSettings(data.settings, data.stats);
    renderWinnerSpotlight(data.currentWinner, data.latestWinner, data.stats);
    renderKpis(data.stats);
    renderCurrentMonthMemberLists(data.currentMonthStatuses, data.settings, data.stats, isSilentUpdate);
    renderRecentWinners(data.recentWinners, data.latestWinner, isSilentUpdate);
    renderMonthlyOverview(data.monthlyOverview, data.stats.currentMonth, isSilentUpdate);
    if (window.SKAnim) window.SKAnim.refreshScrollReveals();
  }

  function formatAmount(amount) {
    return window.SKUI.formatINR(amount);
  }

  function renderSettings(settings, stats) {
    if (!settings) return;
    const kuriTitle = localizeKuriTitle(settings.kuriTitle);
    const curMonthLabel = localizeMonthLabel(stats.currentMonthLabel, stats.currentMonth);

    const heroTitleEl = document.getElementById('heroKuriTitle');
    const normTitle = String(kuriTitle || '').replace(/\s+/g, ' ').trim();
    const prevTitle = heroTitleEl ? String(heroTitleEl.dataset.skWordsText || heroTitleEl.textContent || '').replace(/\s+/g, ' ').trim() : '';

    document.getElementById('headerOrgName').textContent = settings.organizationName || 'SKSSF ATHIPPALY UNIT';
    document.getElementById('headerKuriTitle').textContent = kuriTitle;
    document.getElementById('heroOrgName').textContent = settings.organizationName || 'SKSSF ATHIPPALY UNIT';
    if (heroTitleEl && prevTitle !== normTitle) {
      heroTitleEl.textContent = kuriTitle;
      if (window.SKAnim && typeof window.SKAnim.animateWords === 'function') {
        window.SKAnim.animateWords(heroTitleEl, { baseDelay: 120, stepDelay: 95, force: true });
      }
    }
    document.getElementById('heroYearPill').textContent = t('hero_year_prefix') + (settings.kuriYear || '2026-2027');
    document.getElementById('heroAmountPill').textContent = t('hero_amount_prefix') + formatAmount(settings.monthlyAmount || 1000);
    document.getElementById('heroMonthPill').textContent = t('hero_month_prefix') + curMonthLabel;

    document.getElementById('contactPersonVal').textContent = localizeContactValue(settings.contactPerson, 'person');
    const phoneEl = document.getElementById('contactPhoneVal');
    phoneEl.textContent = settings.contactPhone || '-';
    phoneEl.href = 'tel:' + String(settings.contactPhone || '').replace(/\s+/g, '');

    const emailEl = document.getElementById('contactEmailVal');
    emailEl.textContent = settings.contactEmail || '-';
    emailEl.href = 'mailto:' + String(settings.contactEmail || '');

    document.getElementById('contactAddressVal').textContent = localizeContactValue(settings.contactAddress, 'address');
  }

  function renderWinnerSpotlight(currentWinner, latestWinner, stats) {
    const card = document.getElementById('winnerSpotlightCard');
    const displayWinner = currentWinner || latestWinner;
    const curMonthLabel = localizeMonthLabel(stats.currentMonthLabel, stats.currentMonth);

    if (!displayWinner) {
      card.innerHTML =
        '<div class="spotlight-badge pending-badge">' + escapeHtml(t('spotlight_update_badge')) + '</div>' +
        '<div class="spotlight-winner-box">' +
          '<div class="spotlight-trophy" style="background:var(--sk-blue);">' +
            '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>' +
          '</div>' +
          '<h2 class="spotlight-name" style="font-size:19px;">' + escapeHtml(t('spotlight_no_draw_title', { month: curMonthLabel })) + '</h2>' +
          '<p style="margin:6px 0 0;color:var(--text-muted);font-size:14px;">' + escapeHtml(t('spotlight_no_draw_desc')) + '</p>' +
        '</div>';
      return;
    }

    const isCurrent = Boolean(currentWinner);
    const dispMonthLabel = localizeMonthLabel(displayWinner.monthLabel, displayWinner.monthNumber);
    const badgeLabel = isCurrent
      ? t('spotlight_current_winner', { month: curMonthLabel })
      : t('spotlight_latest_winner', { month: dispMonthLabel });

    card.innerHTML =
      '<div class="spotlight-badge">' + escapeHtml(badgeLabel) + '</div>' +
      '<div class="spotlight-winner-box">' +
        '<div class="spotlight-trophy">' +
          '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>' +
        '</div>' +
        '<h2 class="spotlight-name">' + escapeHtml(displayWinner.winnerName) + '</h2>' +
        '<div class="spotlight-id">ID: ' + escapeHtml(displayWinner.winnerMemberId) + '</div>' +
        '<div class="spotlight-meta">' +
          '<div class="spotlight-meta-item">' +
            '<span>' + escapeHtml(t('spotlight_draw_date')) + '</span>' +
            '<strong>' + escapeHtml(displayWinner.drawDateTime) + '</strong>' +
          '</div>' +
          '<div class="spotlight-meta-item">' +
            '<span>' + escapeHtml(t('spotlight_rule')) + '</span>' +
            '<strong>' + escapeHtml(displayWinner.eligibilityRule === 'ALL_MEMBERS' ? t('rule_all_members') : t('rule_paid_only')) + '</strong>' +
          '</div>' +
        '</div>' +
      '</div>' +
      (!isCurrent
        ? '<p style="margin:10px 0 0;font-size:12.5px;color:var(--text-muted);text-align:center;">' + escapeHtml(t('spotlight_not_drawn_note', { month: curMonthLabel })) + '</p>'
        : '');

    const spotlightBox = card.querySelector('.spotlight-winner-box');
    if (spotlightBox && window.SKAnim && typeof window.SKAnim.startFallingPetals === 'function') {
      window.SKAnim.startFallingPetals(spotlightBox, { mode: isCurrent ? 'celebration' : 'ambient' });
    }
  }

  function renderKpis(stats) {
    const curMonthLabel = localizeMonthLabel(stats.currentMonthLabel, stats.currentMonth);
    const anim = window.SKAnim;
    if (anim && typeof anim.animateCounter === 'function') {
      anim.animateCounter(document.getElementById('kpiTotalMembers'), stats.totalMembers);
      anim.animateCounter(document.getElementById('kpiPaidMembers'), stats.paidCount);
      anim.animateCounter(document.getElementById('kpiPendingMembers'), stats.pendingCount);
      anim.animateCounter(document.getElementById('kpiDrawsCompleted'), stats.drawsCompleted, {
        suffix: '/' + stats.totalMonths,
        formatter: function (v) { return Math.round(v) + ' / ' + stats.totalMonths; }
      });
    } else {
      document.getElementById('kpiTotalMembers').textContent = stats.totalMembers;
      document.getElementById('kpiPaidMembers').textContent = stats.paidCount;
      document.getElementById('kpiPendingMembers').textContent = stats.pendingCount;
      document.getElementById('kpiDrawsCompleted').textContent = stats.drawsCompleted + ' / ' + stats.totalMonths;
    }
    document.getElementById('kpiPaidMonthSub').textContent = t('kpi_paid_sub_suffix', { month: curMonthLabel });
  }

  function renderCurrentMonthMemberLists(statuses, settings, stats, isSilentUpdate) {
    const curMonthLabel = localizeMonthLabel(stats.currentMonthLabel, stats.currentMonth);
    const heading = document.getElementById('currentStatusHeading');
    const nextHeading = t('current_month_status_title', { month: curMonthLabel });
    const prevHeading = String(heading.dataset.skWordsText || heading.textContent || '').replace(/\s+/g, ' ').trim();
    if (prevHeading !== String(nextHeading || '').replace(/\s+/g, ' ').trim()) {
      heading.textContent = nextHeading;
      if (heading.classList.contains('is-visible') && window.SKAnim && typeof window.SKAnim.animateWords === 'function') {
        window.SKAnim.animateWords(heading, { baseDelay: 40, stepDelay: 70, force: true });
      }
    }

    const paidListEl = document.getElementById('publicPaidList');
    const pendingListEl = document.getElementById('publicPendingList');
    const paidBadge = document.getElementById('paidListCountBadge');
    const pendingBadge = document.getElementById('pendingListCountBadge');

    if (!settings.showPublicMemberStatus) {
      paidBadge.textContent = stats.paidCount;
      pendingBadge.textContent = stats.pendingCount;
      const hiddenMsg = '<p style="color:var(--text-muted);font-size:14px;margin:8px 0;">' + escapeHtml(t('names_hidden_msg')) + '</p>';
      paidListEl.innerHTML = hiddenMsg;
      pendingListEl.innerHTML = hiddenMsg;
      return;
    }

    const paid = (statuses && statuses.paidMembers) || [];
    const pending = (statuses && statuses.pendingMembers) || [];
    paidBadge.textContent = t('people_count', { count: paid.length });
    pendingBadge.textContent = t('people_count', { count: pending.length });

    paidListEl.innerHTML = paid.length === 0
      ? '<p style="color:var(--text-muted);margin:8px 0;">' + escapeHtml(t('no_payments_recorded')) + '</p>'
      : paid.map(function (m) {
          return '<div class="member-status-item paid">' +
            '<div><strong>' + escapeHtml(m.name) + '</strong> <span style="font-size:12px;color:var(--text-muted);">(' + escapeHtml(m.memberId) + ')</span></div>' +
            '<span class="badge badge-paid">' + escapeHtml(t('badge_paid')) + '</span>' +
          '</div>';
        }).join('');

    pendingListEl.innerHTML = pending.length === 0
      ? '<p style="color:var(--sk-green);font-weight:700;margin:8px 0;">' + escapeHtml(t('all_members_paid')) + '</p>'
      : pending.map(function (m) {
          return '<div class="member-status-item pending">' +
            '<div><strong>' + escapeHtml(m.name) + '</strong> <span style="font-size:12px;color:var(--text-muted);">(' + escapeHtml(m.memberId) + ')</span></div>' +
            '<span class="badge badge-pending">' + escapeHtml(t('badge_pending')) + '</span>' +
          '</div>';
        }).join('');

    if (!isSilentUpdate && window.SKAnim) {
      window.SKAnim.staggerChildren(paidListEl, '.member-status-item');
      window.SKAnim.staggerChildren(pendingListEl, '.member-status-item');
    }
  }

  function renderRecentWinners(winners, latestWinner, isSilentUpdate) {
    const tbody = document.getElementById('recentWinnersBody');
    if (!winners || winners.length === 0) {
      tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;color:var(--text-muted);padding:24px;">' + escapeHtml(t('no_draws_yet')) + '</td></tr>';
      return;
    }

    const latestId = latestWinner ? latestWinner.drawId : null;
    tbody.innerHTML = winners.map(function (w) {
      const isLatest = w.drawId === latestId;
      const mLabel = localizeMonthLabel(w.monthLabel, w.monthNumber);
      return '<tr class="' + (isLatest ? 'row-highlight' : '') + '">' +
        '<td data-label="' + escapeHtml(t('col_month')) + '"><span><strong>' + escapeHtml(mLabel) + '</strong>' + (isLatest ? ' <span class="badge badge-paid" style="margin-left:6px;">' + escapeHtml(t('badge_new')) + '</span>' : '') + '</span></td>' +
        '<td data-label="' + escapeHtml(t('col_winner_name')) + '"><strong>' + escapeHtml(w.winnerName) + '</strong></td>' +
        '<td data-label="' + escapeHtml(t('col_member_id')) + '"><span class="badge badge-blue">' + escapeHtml(w.winnerMemberId) + '</span></td>' +
        '<td data-label="' + escapeHtml(t('col_draw_date')) + '">' + escapeHtml(w.drawDateTime) + '</td>' +
      '</tr>';
    }).join('');
    if (!isSilentUpdate && window.SKAnim) {
      window.SKAnim.staggerChildren(tbody, 'tr');
    }
  }

  function renderMonthlyOverview(overview, currentMonth, isSilentUpdate) {
    const tbody = document.getElementById('monthlyOverviewBody');
    if (!overview || overview.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);">' + escapeHtml(t('no_data_available')) + '</td></tr>';
      return;
    }

    tbody.innerHTML = overview.map(function (m) {
      const total = m.totalMembers || 0;
      const pct = total > 0 ? Math.round((m.paidCount / total) * 100) : 0;
      const isCurrent = m.monthNumber === currentMonth;
      const mLabel = localizeMonthLabel(m.monthLabel, m.monthNumber);

      const drawCell = m.winner
        ? '<span class="badge badge-paid">' + escapeHtml(m.winner.winnerName) + ' (' + escapeHtml(m.winner.winnerMemberId) + ')</span>'
        : '<span class="badge badge-neutral">' + escapeHtml(t('not_drawn_yet')) + '</span>';

      return '<tr class="mobile-month-row' + (isCurrent ? ' row-highlight' : '') + '">' +
        '<td data-label="' + escapeHtml(t('col_month')) + '"><span><strong>' + escapeHtml(mLabel) + '</strong>' + (isCurrent ? ' <span class="badge badge-blue">' + escapeHtml(t('current_month_badge')) + '</span>' : '') + '</span></td>' +
        '<td data-label="' + escapeHtml(t('col_paid')) + '"><span class="badge badge-paid">' + m.paidCount + ' ' + escapeHtml(t('badge_paid')) + '</span></td>' +
        '<td data-label="' + escapeHtml(t('col_pending')) + '"><span class="badge badge-pending">' + m.pendingCount + ' ' + escapeHtml(t('badge_pending')) + '</span></td>' +
        '<td data-label="' + escapeHtml(t('col_progress')) + '" style="min-width:160px;">' +
          '<div class="progress-cell-wrap">' +
            '<div class="progress-track"><div class="progress-fill" data-target-width="' + pct + '%" style="width:' + (!isSilentUpdate ? '0%' : pct + '%') + ';"></div></div>' +
            '<span style="font-size:12px;font-weight:700;">' + pct + '%</span>' +
          '</div>' +
        '</td>' +
        '<td data-label="' + escapeHtml(t('col_draw_status')) + '">' + drawCell + '</td>' +
      '</tr>';
    }).join('');

    if (!isSilentUpdate) {
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          tbody.querySelectorAll('.progress-fill[data-target-width]').forEach(function (bar) {
            bar.style.width = bar.getAttribute('data-target-width');
          });
        });
      });
    }
  }

  function renderUnconfiguredPlaceholder() {
    const msg = escapeHtml(t('connect_backend_msg'));
    document.getElementById('winnerSpotlightCard').innerHTML =
      '<div class="spotlight-badge pending-badge">Setup Pending</div>' +
      '<p style="margin:0;color:var(--text-secondary);">' + msg + '</p>';
    document.getElementById('publicPaidList').innerHTML = '<p style="color:var(--text-muted);">' + msg + '</p>';
    document.getElementById('publicPendingList').innerHTML = '<p style="color:var(--text-muted);">' + msg + '</p>';
    document.getElementById('recentWinnersBody').innerHTML = '<tr><td colspan="4" style="text-align:center;color:var(--text-muted);">' + msg + '</td></tr>';
    document.getElementById('monthlyOverviewBody').innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);">' + msg + '</td></tr>';
  }

  function renderErrorState(msg) {
    document.getElementById('winnerSpotlightCard').innerHTML =
      '<div class="alert alert-danger" style="margin:0;">' + escapeHtml(t('data_load_error', { msg: msg })) + '</div>';
  }
})();
