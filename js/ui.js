/**
 * SKSSF ATHIPPALY UNIT – ഒരു വർഷത്തെ കുറി
 * Shared UI Helpers, Formatting, Modals, Toasts & CSV Export
 */
(function (global) {
  'use strict';

  function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatINR(amount) {
    const num = Number(amount || 0);
    return '₹' + num.toLocaleString('en-IN');
  }

  function tr(key, vars) {
    if (global.SKI18n && typeof global.SKI18n.t === 'function') {
      return global.SKI18n.t(key, vars);
    }
    return key;
  }

  function formatEligibilityRule(rule) {
    if (String(rule).toUpperCase() === 'ALL_MEMBERS') {
      return tr('rule_all_members');
    }
    return tr('rule_paid_only');
  }

  function initHeaderMenu() {
    const btn = document.getElementById('mobileMenuBtn');
    const drawer = document.getElementById('mobileDrawer');
    if (!btn || !drawer) return;

    btn.addEventListener('click', function () {
      const isOpen = drawer.classList.toggle('open');
      btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });

    drawer.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        drawer.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  function showToast(message, type) {
    let container = document.getElementById('toastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toastContainer';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = 'toast ' + (type === 'error' ? 'toast-error' : type === 'success' ? 'toast-success' : '');
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(function () {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.25s ease';
      setTimeout(function () { toast.remove(); }, 260);
    }, 3800);
  }

  /**
   * Accessible Promise-based confirmation modal (supports required reason input for Draw Reset).
   */
  function confirmDialog(options) {
    return new Promise(function (resolve) {
      const opts = options || {};
      const backdrop = document.createElement('div');
      backdrop.className = 'modal-backdrop';

      const requireReason = Boolean(opts.requireReason);
      const dangerClass = opts.danger ? 'modal-danger' : '';
      const confirmBtnClass = opts.danger ? 'btn btn-danger' : 'btn btn-primary';

      backdrop.innerHTML =
        '<div class="modal-dialog ' + dangerClass + '" role="dialog" aria-modal="true">' +
          '<div class="modal-header">' +
            '<h3 class="modal-title">' + escapeHtml(opts.title || tr('confirm_title')) + '</h3>' +
            '<button type="button" class="modal-close" data-cancel aria-label="Close">&times;</button>' +
          '</div>' +
          '<div class="modal-body">' +
            '<p style="margin-top:0;">' + escapeHtml(opts.message || tr('confirm_msg')) + '</p>' +
            (requireReason
              ? '<div class="form-group" style="margin-top:12px;">' +
                  '<label class="form-label" for="confirmReasonInput">' + escapeHtml(opts.reasonLabel || 'Reason') + '</label>' +
                  '<textarea id="confirmReasonInput" class="form-control" rows="2" placeholder="' + escapeHtml(opts.reasonPlaceholder || tr('reset_reason_ph')) + '"></textarea>' +
                  '<div id="confirmReasonError" class="form-hint" style="color:var(--sk-red);display:none;">' + escapeHtml(tr('confirm_reason_err')) + '</div>' +
                '</div>'
              : '') +
          '</div>' +
          '<div class="modal-footer">' +
            '<button type="button" class="btn btn-outline" data-cancel>' + escapeHtml(opts.cancelText || tr('btn_cancel')) + '</button>' +
            '<button type="button" class="' + confirmBtnClass + '" data-confirm>' + escapeHtml(opts.confirmText || tr('confirm_ok')) + '</button>' +
          '</div>' +
        '</div>';

      document.body.appendChild(backdrop);
      document.body.classList.add('modal-open');

      const close = function (result) {
        document.removeEventListener('keydown', onKeyDown);
        backdrop.remove();
        if (!document.querySelector('.modal-backdrop:not(.hidden)')) {
          document.body.classList.remove('modal-open');
        }
        resolve(result);
      };

      const onKeyDown = function (e) {
        if (e.key === 'Escape') close(requireReason ? null : false);
      };
      document.addEventListener('keydown', onKeyDown);

      backdrop.addEventListener('click', function (e) {
        if (e.target === backdrop) close(requireReason ? null : false);
      });

      backdrop.querySelectorAll('[data-cancel]').forEach(function (el) {
        el.addEventListener('click', function () {
          close(requireReason ? null : false);
        });
      });

      backdrop.querySelector('[data-confirm]').addEventListener('click', function () {
        if (requireReason) {
          const val = (backdrop.querySelector('#confirmReasonInput').value || '').trim();
          if (val.length < 5) {
            backdrop.querySelector('#confirmReasonError').style.display = 'block';
            return;
          }
          close(val);
        } else {
          close(true);
        }
      });
    });
  }

  /**
   * Generates a UTF-8 BOM CSV download compatible with Excel & Google Sheets for Malayalam text.
   */
  function downloadCSV(filename, headers, rows) {
    const escapeCell = function (val) {
      const str = val === null || val === undefined ? '' : String(val);
      return '"' + str.replace(/"/g, '""') + '"';
    };

    const lines = [headers.map(escapeCell).join(',')];
    rows.forEach(function (row) {
      lines.push(row.map(escapeCell).join(','));
    });

    const csvContent = '\uFEFF' + lines.join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      a.remove();
      URL.revokeObjectURL(url);
    }, 100);
  }

  function renderSetupNotice(containerEl) {
    if (!containerEl) return;
    containerEl.innerHTML =
      '<div class="card" style="border-top:4px solid var(--sk-blue);">' +
        '<h3 style="margin-top:0;color:var(--sk-blue-deep);">Google Sheets ബാക്കെൻഡ് ബന്ധിപ്പിച്ചിട്ടില്ല (Setup Required)</h3>' +
        '<p>ഈ വെബ്സൈറ്റ് Google Sheets &amp; Google Apps Script ഉപയോഗിച്ചാണ് പ്രവർത്തിക്കുന്നത്. ഡാറ്റ ലഭിക്കുന്നതിന് <code>js/config.js</code> ഫയലിൽ നിങ്ങളുടെ Google Apps Script Web App URL നൽകുക.</p>' +
        '<div class="form-grid" style="max-width:640px;">' +
          '<div class="form-group">' +
            '<label class="form-label" for="quickApiUrlInput">താൽക്കാലിക പരിശോധനയ്ക്ക് Apps Script Web App URL നൽകാം:</label>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
              '<input id="quickApiUrlInput" type="url" class="form-control" style="flex:1;min-width:240px;" placeholder="https://script.google.com/macros/s/.../exec">' +
              '<button type="button" id="quickApiUrlBtn" class="btn btn-primary">Connect</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<p class="form-hint" style="margin-bottom:0;">പൂർണ്ണ നിർദ്ദേശങ്ങൾക്കായി പ്രോജക്ടിലെ <code>README.md</code> കാണുക.</p>' +
      '</div>';

    const btn = containerEl.querySelector('#quickApiUrlBtn');
    const input = containerEl.querySelector('#quickApiUrlInput');
    if (btn && input) {
      btn.addEventListener('click', function () {
        const val = input.value.trim();
        if (!val) {
          showToast('ദയവായി സാധുവായ URL നൽകുക.', 'error');
          return;
        }
        global.SKApi.setSessionOverrideUrl(val);
        global.location.reload();
      });
    }
  }

  global.SKUI = {
    escapeHtml: escapeHtml,
    formatINR: formatINR,
    formatEligibilityRule: formatEligibilityRule,
    initHeaderMenu: initHeaderMenu,
    showToast: showToast,
    confirmDialog: confirmDialog,
    downloadCSV: downloadCSV,
    renderSetupNotice: renderSetupNotice
  };
})(window);
