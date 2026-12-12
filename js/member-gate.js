/**
 * SKSSF ATHIPPALY UNIT – Site-Wide Existing-Member Phone Login Gate
 * Requires registered member mobile login immediately on site entry.
 */
(function () {
  'use strict';

  function hasAccess() {
    if (!window.SKApi) return false;
    return Boolean(window.SKApi.getMemberToken());
  }

  function buildGateOverlay() {
    if (document.getElementById('memberGateOverlay')) return;
    document.body.classList.add('sk-gate-locked');

    const overlay = document.createElement('div');
    overlay.id = 'memberGateOverlay';
    overlay.style.cssText = [
      'position:fixed',
      'inset:0',
      'z-index:1600',
      'overflow-y:auto',
      'display:flex',
      'align-items:center',
      'justify-content:center',
      'padding:20px',
      'background:radial-gradient(circle at 50% 25%, #095AC4 0%, #042D69 65%, #055E31 100%)'
    ].join(';');

    overlay.innerHTML =
      '<div class="admin-login-card" style="width:100%;max-width:430px;box-shadow:0 24px 60px rgba(0,0,0,0.45);">' +
        '<div class="admin-login-banner">' +
          '<div class="hero-flag-badge" style="margin:0 auto 12px;width:64px;height:42px;">' +
            '<img src="assets/skssf-flag.png" onerror="this.onerror=null;this.src=\'assets/skssf-flag.svg\';" alt="SKSSF Flag">' +
          '</div>' +
          '<div style="font-size:12px;font-weight:800;letter-spacing:0.08em;opacity:0.9;">SKSSF ATHIPPALY UNIT</div>' +
          '<h1 style="margin:4px 0 0;font-size:21px;">അംഗം ലോഗിൻ (Member Login)</h1>' +
        '</div>' +
        '<div class="admin-login-body">' +
          '<div id="gateLoginError" class="alert alert-danger hidden"></div>' +
          '<form id="gateLoginForm" class="form-grid">' +
            '<div class="form-group">' +
              '<label class="form-label" for="gatePhoneInput">രജിസ്റ്റർ ചെയ്ത മൊബൈൽ നമ്പർ (Registered Mobile)</label>' +
              '<input type="tel" id="gatePhoneInput" class="form-control" autocomplete="tel" required placeholder="ഉദാ: 9876543210">' +
            '</div>' +
            '<button type="submit" id="gateLoginBtn" class="btn btn-primary" style="width:100%;margin-top:6px;">സൈറ്റിൽ പ്രവേശിക്കുക (Enter Site)</button>' +
          '</form>' +
          '<p class="form-hint" style="margin:14px 0 6px;text-align:center;">നിലവിലുള്ള അംഗങ്ങൾക്ക് മാത്രം പ്രവേശനം.</p>' +
          '<div style="text-align:center;"><a href="admin.html" style="font-size:12.5px;font-weight:700;">Admin Login</a></div>' +
        '</div>' +
      '</div>';

    document.body.appendChild(overlay);

    const form = overlay.querySelector('#gateLoginForm');
    const errBox = overlay.querySelector('#gateLoginError');
    const btn = overlay.querySelector('#gateLoginBtn');

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      errBox.classList.add('hidden');
      const phone = overlay.querySelector('#gatePhoneInput').value.trim();
      btn.disabled = true;
      try {
        await window.SKApi.memberLogin(phone);
        document.body.classList.remove('sk-gate-locked');
        overlay.remove();
      } catch (err) {
        errBox.textContent = err.message || 'ഈ നമ്പർ രജിസ്റ്റർ ചെയ്തിട്ടില്ല.';
        errBox.classList.remove('hidden');
      } finally {
        btn.disabled = false;
      }
    });
  }

  function addHeaderLogoutBtn() {
    if (!window.SKApi || !window.SKApi.getMemberToken()) return;
    const controls = document.querySelector('.header-controls');
    if (!controls || document.getElementById('memberGateLogoutBtn')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'memberGateLogoutBtn';
    btn.className = 'btn btn-outline btn-sm';
    btn.textContent = 'Logout';
    btn.addEventListener('click', async function () {
      await window.SKApi.memberLogout();
      window.location.reload();
    });
    controls.insertBefore(btn, controls.firstChild);
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (!hasAccess()) {
      buildGateOverlay();
    } else {
      addHeaderLogoutBtn();
    }
  });
})();
