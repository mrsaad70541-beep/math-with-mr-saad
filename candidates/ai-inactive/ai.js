/* DORMANT study-assistant client (local prep only, not referenced by index.html, not deployed).
   Inert unless window.SAAD_AI = { url: 'https://.../api/ai/ask', notice: '<owner-approved notice text>' } is set before it loads.
   No notice text means no assistant: the owner must supply the age/processor notice. Sends only {q}. No cookies, no storage, no history.
   Answers are shown with textContent only (never as HTML). */
(function () {
  var C = window.SAAD_AI;
  if (!C || typeof C.url !== 'string' || (C.url.indexOf('https://') !== 0 && !C.allowLocal) || typeof C.notice !== 'string' || !C.notice.trim()) return;
  var MAXQ = 500, busy = false, root = null;
  function el(t, p, x) { var e = document.createElement(t); if (p) for (var k in p) e[k] = p[k]; if (x != null) e.textContent = x; return e; }
  function close() { if (root) { root.remove(); root = null; } busy = false; document.removeEventListener('keydown', onKey); }
  function onKey(ev) { if (ev.key === 'Escape') close(); }
  window.SAAD_AI_OPEN = function () {
    if (root) return;
    root = el('div', { id: 'saad-ai', role: 'dialog', dir: 'rtl' });
    root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'مساعد المذاكرة');
    root.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:99999;display:flex;align-items:center;justify-content:center;padding:12px';
    var box = el('div'); box.style.cssText = 'background:#fff;color:#111;max-width:520px;width:100%;max-height:92vh;overflow:auto;border-radius:12px;padding:16px;font-family:inherit';
    var h = el('h2', null, 'مساعد المذاكرة (تجريبي)'); h.style.cssText = 'margin:0 0 8px;font-size:18px';
    var note = el('p', { id: 'saad-ai-notice' }, C.notice); note.style.cssText = 'font-size:14px;line-height:1.7;margin:0 0 8px';
    var warn = el('p', null, 'الإجابة آلية وقد تخطئ. راجع معلمك أو كتابك. لا تكتب اسمك أو رقمك أو أي بيانات شخصية.'); warn.style.cssText = 'font-size:13px;color:#555;margin:0 0 8px';
    var lab = el('label'); lab.style.cssText = 'display:flex;gap:8px;align-items:center;font-size:14px;margin:0 0 8px';
    var cb = el('input', { type: 'checkbox', id: 'saad-ai-consent' }); lab.appendChild(cb); lab.appendChild(el('span', null, 'قرأت التنبيه وأوافق على إرسال سؤالي'));
    var ta = el('textarea', { id: 'saad-ai-q', maxLength: MAXQ, rows: 3 }); ta.setAttribute('aria-label', 'سؤالك في الرياضيات'); ta.style.cssText = 'width:100%;box-sizing:border-box;font-size:15px';
    var cnt = el('div', null, '0/' + MAXQ); cnt.style.cssText = 'font-size:12px;color:#777;margin:2px 0 8px';
    var send = el('button', { id: 'saad-ai-send', type: 'button', disabled: true }, 'إرسال'); var cl = el('button', { id: 'saad-ai-close', type: 'button' }, 'إغلاق'); cl.style.marginInlineStart = '8px';
    var out = el('div', { id: 'saad-ai-out' }); out.setAttribute('aria-live', 'polite'); out.style.cssText = 'margin-top:12px;font-size:15px;line-height:1.8;white-space:pre-wrap';
    function upd() { var n = ta.value.trim().length; cnt.textContent = ta.value.length + '/' + MAXQ; send.disabled = busy || !cb.checked || n < 1 || n > MAXQ; }
    cb.addEventListener('change', upd); ta.addEventListener('input', upd); cl.addEventListener('click', close);
    send.addEventListener('click', function () {
      if (busy || send.disabled) return; var q = ta.value.trim(); busy = true; upd(); out.textContent = 'جارٍ التفكير...';
      var ac = new AbortController(), to = setTimeout(function () { ac.abort(); }, C.timeoutMs || 20000);
      fetch(C.url, { method: 'POST', body: JSON.stringify({ q: q }), headers: { 'Content-Type': 'text/plain' }, credentials: 'omit', mode: 'cors', signal: ac.signal })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { s: r.status, j: j }; }); })
        .then(function (x) {
          if (!root) return;
          if (x.s === 200 && typeof x.j.a === 'string') out.textContent = x.j.a;
          else if (x.s === 429) out.textContent = 'وصل المساعد للحد اليومي. جرّب غدًا.';
          else if (x.s === 422) out.textContent = 'يبدو أن سؤالك فيه بيانات شخصية. احذفها وأعد المحاولة.';
          else out.textContent = 'المساعد غير متاح الآن.';
        })
        .catch(function () { if (root) out.textContent = 'المساعد غير متاح الآن.'; })
        .then(function () { clearTimeout(to); busy = false; if (root) upd(); });
    });
    [h, note, warn, lab, ta, cnt, send, cl, out].forEach(function (n) { box.appendChild(n); }); root.appendChild(box); document.body.appendChild(root);
    document.addEventListener('keydown', onKey); cb.focus();
  };
})();
