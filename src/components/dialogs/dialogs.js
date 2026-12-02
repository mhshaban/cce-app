/* CCE StableOS in-app messages (v4.53.0).
   - window.alert(...) shows a short toast at the bottom of the screen in the
     app's style instead of the browser's grey box (it never blocked anything
     the code relied on: every call site returns right after it).
   - cceConfirm(message, opts) is a styled confirm dialog that returns a
     Promise<boolean>; callers use `if(!await cceConfirm(...))return;`.
   - ccePrompt(message, default) is the same dialog with a text box and
     returns the text, or null on cancel (like prompt()).
   Messages and buttons follow the app language (CCE.i18nDom.tr). */
(function () {
  'use strict';
  const nativeAlert = window.alert ? window.alert.bind(window) : null;
  const ar = () => (typeof currentLang !== 'undefined' ? currentLang : document.documentElement.lang) === 'ar';
  const tr = text => (window.CCE && window.CCE.i18nDom ? window.CCE.i18nDom.trMessage(String(text ?? '')) : String(text ?? ''));

  function host() {
    let el = document.getElementById('cceToastHost');
    if (!el) {
      el = document.createElement('div');
      el.id = 'cceToastHost';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    return el;
  }

  function tone(text) {
    if (/^\s*(❌|⛔|Error|خطأ)/.test(text) || /failed|error|invalid|فشل/i.test(text)) return 'error';
    if (/^\s*(⚠️|⚠)/.test(text) || /^(Please|Fill|Select|Enter|يرجى|اختر|اكتب)/i.test(text)) return 'warn';
    if (/^\s*(✅|✓|☑)/.test(text) || /saved|done|sent|تم /i.test(text)) return 'success';
    return 'info';
  }

  function toast(message, opts = {}) {
    if (!document.body) { if (nativeAlert) nativeAlert(message); return; }
    const text = tr(message);
    const el = document.createElement('div');
    el.className = 'cce-toast cce-toast-' + (opts.tone || tone(text));
    el.dir = 'auto';
    el.textContent = text;
    el.addEventListener('click', () => close());
    host().appendChild(el);
    requestAnimationFrame(() => el.classList.add('is-in'));
    const ms = opts.ms || Math.min(9000, 3200 + text.length * 35);
    const timer = setTimeout(close, ms);
    function close() { clearTimeout(timer); el.classList.remove('is-in'); setTimeout(() => el.remove(), 250); }
    return close;
  }

  function cceConfirm(message, opts = {}) {
    return dialog(message, opts, false);
  }

  // Styled replacement for prompt(): resolves to the typed text, or null on cancel.
  function ccePrompt(message, defaultValue = '', opts = {}) {
    return dialog(message, Object.assign({ danger: false, value: defaultValue }, opts), true);
  }

  function dialog(message, opts, withInput) {
    return new Promise(resolve => {
      if (!document.body) { resolve(withInput ? window.prompt(message, opts.value ?? '') : window.confirm(message)); return; }
      const text = tr(message);
      const danger = opts.danger ?? /delete|remove|reset|cancel|reject|clear|حذف|إلغاء|مسح/i.test(String(message));
      const okLabel = opts.okLabel || (withInput ? (ar() ? 'موافق' : 'OK') : danger ? (ar() ? 'نعم، تابع' : 'Yes, continue') : (ar() ? 'تأكيد' : 'Confirm'));
      const cancelLabel = opts.cancelLabel || (ar() ? 'إلغاء' : 'Cancel');
      const wrap = document.createElement('div');
      wrap.className = 'cce-dialog-backdrop';
      wrap.innerHTML = '<div class="cce-dialog" role="alertdialog" aria-modal="true"><div class="cce-dialog-text" dir="auto"></div>' + (withInput ? '<input class="cce-dialog-input" type="text" dir="auto"/>' : '') + '<div class="cce-dialog-actions"><button type="button" class="cce-dialog-cancel"></button><button type="button" class="cce-dialog-ok"></button></div></div>';
      wrap.querySelector('.cce-dialog-text').textContent = text;
      const ok = wrap.querySelector('.cce-dialog-ok');
      const cancel = wrap.querySelector('.cce-dialog-cancel');
      ok.textContent = okLabel; cancel.textContent = cancelLabel;
      const input = wrap.querySelector('.cce-dialog-input');
      if (input) input.value = opts.value == null ? '' : String(opts.value);
      if (danger) ok.classList.add('is-danger');
      const done = confirmed => {
        const value = withInput ? (confirmed ? input.value : null) : confirmed;
        document.removeEventListener('keydown', onKey, true);
        wrap.classList.remove('is-in');
        setTimeout(() => wrap.remove(), 180);
        resolve(value);
      };
      const onKey = e => {
        if (e.key === 'Escape') { e.preventDefault(); done(false); }
        if (e.key === 'Enter') { e.preventDefault(); done(true); }
      };
      ok.addEventListener('click', () => done(true));
      cancel.addEventListener('click', () => done(false));
      wrap.addEventListener('click', e => { if (e.target === wrap) done(false); });
      document.addEventListener('keydown', onKey, true);
      document.body.appendChild(wrap);
      requestAnimationFrame(() => { wrap.classList.add('is-in'); if (input) { input.focus(); input.select(); } else ok.focus(); });
    });
  }

  window.cceToast = toast;
  window.cceConfirm = cceConfirm;
  window.ccePrompt = ccePrompt;
  window.alert = message => { toast(message); };
})();
