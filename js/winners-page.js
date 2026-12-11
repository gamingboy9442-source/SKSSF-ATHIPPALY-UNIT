/**
 * SKSSF ATHIPPALY UNIT – ഒരു വർഷത്തെ കുറി
 * Public Winner History Page Controller ("മുൻ മാസങ്ങളിലെ വിജയികൾ")
 */
(function () {
  'use strict';

  const { escapeHtml, initHeaderMenu, showToast, downloadCSV, renderSetupNotice } = window.SKUI;

  let allWinners = [];

  document.addEventListener('DOMContentLoaded', function () {
    initHeaderMenu();

    document.getElementById('winnerSearchInput').addEventListener('input', renderTable);
    document.getElementById('exportWinnersCsvBtn').addEventListener('click', exportWinnersCsv);
    document.getElementById('printWinnersBtn').addEventListener('click', function () {
      const printDate = document.getElementById('printGeneratedAt');
      if (printDate) printDate.textContent = 'തീയതി: ' + new Date().toLocaleDateString('en-IN');
      window.print();
    });

    loadWinners();
  });

  async function loadWinners() {
    const setupBanner = document.getElementById('setupBannerArea');
    if (!window.SKApi.isConfigured()) {
      renderSetupNotice(setupBanner);
      document.getElementById('latestWinnerBanner').innerHTML =
        '<p style="margin:0;color:var(--text-muted);">Google Sheets ബാക്കെൻഡ് ബന്ധിപ്പിച്ച ശേഷം വിജയികളുടെ പട്ടിക ഇവിടെ കാണാം.</p>';
      document.getElementById('winnersTableBody').innerHTML =
        '<tr><td colspan="4" style="text-align:center;color:var(--text-muted);">ബാക്കെൻഡ് കണക്ട് ചെയ്യുക.</td></tr>';
      return;
    }

    try {
      const data = await window.SKApi.getPublicWinners();
      if (setupBanner) setupBanner.innerHTML = '';

      if (data.settings) {
        document.getElementById('headerOrgName').textContent = data.settings.organizationName || 'SKSSF ATHIPPALY UNIT';
        document.getElementById('headerKuriTitle').textContent = data.settings.kuriTitle || 'ഒരു വർഷത്തെ കുറി';
        document.getElementById('heroOrgName').textContent = data.settings.organizationName || 'SKSSF ATHIPPALY UNIT';
      }

      allWinners = data.winners || [];
      renderLatestWinner(data.latestWinner);
      renderTable();
    } catch (err) {
      showToast(err.message || 'വിവരങ്ങൾ ലോഡ് ചെയ്യാനായില്ല.', 'error');
      document.getElementById('latestWinnerBanner').innerHTML =
        '<div class="alert alert-danger" style="margin:0;">' + escapeHtml(err.message) + '</div>';
    }
  }

  function renderLatestWinner(latest) {
    const banner = document.getElementById('latestWinnerBanner');
    if (!latest) {
      banner.innerHTML =
        '<div style="text-align:center;padding:12px;">' +
          '<span class="badge badge-blue">നറുക്കെടുപ്പ് അപ്ഡേറ്റ്</span>' +
          '<h3 style="margin:10px 0 4px;">ഇതുവരെ നറുക്കെടുപ്പുകൾ പൂർത്തിയായിട്ടില്ല</h3>' +
          '<p style="margin:0;color:var(--text-muted);">ആദ്യ മാസത്തെ നറുക്കെടുപ്പ് നടക്കുമ്പോൾ വിജയിയെ ഇവിടെ ഹൈലൈറ്റ് ചെയ്യും.</p>' +
        '</div>';
      return;
    }

    banner.innerHTML =
      '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px;">' +
        '<div style="display:flex;align-items:center;gap:14px;">' +
          '<div class="spotlight-trophy" style="margin:0;width:58px;height:58px;">' +
            '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>' +
          '</div>' +
          '<div>' +
            '<span class="badge badge-paid">ഏറ്റവും പുതിയ വിജയി (Latest Winner)</span>' +
            '<h2 style="margin:6px 0 4px;color:var(--sk-blue-deep);font-size:24px;">' + escapeHtml(latest.winnerName) + '</h2>' +
            '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">' +
              '<span class="badge badge-blue">Member ID: ' + escapeHtml(latest.winnerMemberId) + '</span>' +
              '<span class="badge badge-neutral">' + escapeHtml(latest.monthLabel) + '</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div style="text-align:left;background:var(--sk-white);padding:12px 16px;border-radius:12px;border:1px solid var(--sk-green-tint);">' +
          '<div style="font-size:12px;color:var(--text-muted);font-weight:700;">നറുക്കെടുപ്പ് തീയതി &amp; സമയം</div>' +
          '<strong style="font-size:15px;color:var(--text-main);">' + escapeHtml(latest.drawDateTime) + '</strong>' +
        '</div>' +
      '</div>';
  }

  function renderTable() {
    const query = (document.getElementById('winnerSearchInput').value || '').trim().toLowerCase();
    const filtered = allWinners.filter(function (w) {
      if (!query) return true;
      return String(w.winnerName).toLowerCase().indexOf(query) !== -1 ||
        String(w.winnerMemberId).toLowerCase().indexOf(query) !== -1 ||
        String(w.monthLabel).toLowerCase().indexOf(query) !== -1;
    });

    const totalMonths = (window.SK_CONFIG && window.SK_CONFIG.DEFAULT_MONTH_NAMES && window.SK_CONFIG.DEFAULT_MONTH_NAMES.length) || 17;
    document.getElementById('winnerCountSubtitle').textContent =
      'ആകെ പൂർത്തിയായ നറുക്കെടുപ്പുകൾ: ' + allWinners.length + ' / ' + totalMonths;

    const tbody = document.getElementById('winnersTableBody');
    if (filtered.length === 0) {
      tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;color:var(--text-muted);padding:26px;">വിജയികളെ കണ്ടെത്തിയില്ല.</td></tr>';
      return;
    }

    tbody.innerHTML = filtered.map(function (w) {
      return '<tr class="' + (w.isLatest ? 'row-highlight' : '') + '">' +
        '<td>' +
          '<strong>' + escapeHtml(w.monthLabel) + '</strong> ' +
          (w.isLatest ? '<span class="badge badge-paid" style="margin-left:6px;">ഏറ്റവും പുതിയ വിജയി</span>' : '') +
        '</td>' +
        '<td><strong style="font-size:15.5px;">' + escapeHtml(w.winnerName) + '</strong></td>' +
        '<td><span class="badge badge-blue">' + escapeHtml(w.winnerMemberId) + '</span></td>' +
        '<td>' + escapeHtml(w.drawDateTime) + '</td>' +
      '</tr>';
    }).join('');
  }

  function exportWinnersCsv() {
    if (allWinners.length === 0) {
      showToast('ഡൗൺലോഡ് ചെയ്യാൻ വിജയികളുടെ വിവരങ്ങൾ ഇല്ല.', 'error');
      return;
    }
    const headers = ['Month', 'Winner Name', 'Member ID', 'Draw Date', 'Eligibility Rule'];
    const rows = allWinners.map(function (w) {
      return [w.monthLabel, w.winnerName, w.winnerMemberId, w.drawDateTime, w.eligibilityRule];
    });
    downloadCSV('skssf-athippaly-kuri-winners.csv', headers, rows);
  }
})();
