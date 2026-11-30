const app = document.getElementById('app');
const toArNum = (n) => String(n).replace(/[0-9]/g, (c) => '٠١٢٣٤٥٦٧٨٩'[c]);
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ===== theme (light/dark, local) ===== */
function applyTheme() {
  const t = localStorage.getItem('saad.theme.v1') || 'auto';
  const dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', dark);
}
applyTheme();
function applyTz() { const z = +localStorage.getItem('saad.tz.v1') || 1; document.documentElement.style.setProperty('--tz', z); }
applyTz();
function setTz(z) { localStorage.setItem('saad.tz.v1', z); applyTz(); route(); }
window.setTz = setTz;
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);

/* ===== scroll memory + connection feedback (brief §4) ===== */
const scrollMem = {};
const navStack = [location.hash];
let navIdx = 0;
window.addEventListener('scroll', () => { scrollMem[location.hash] = window.scrollY; }, { passive: true });
function trackNav() {
  const h = location.hash;
  if (navStack[navIdx] === h) return scrollMem[h] || 0;
  if (navStack[navIdx - 1] === h) navIdx--;
  else if (navStack[navIdx + 1] === h) navIdx++;
  else { navStack.length = navIdx + 1; navStack.push(h); navIdx++; }
  return scrollMem[h] || 0;
}
window.addEventListener('offline', () => toast('انقطع الاتصال بالإنترنت — المحتوى المحفوظ على جهازك يفضل شغال'));
window.addEventListener('online', () => toast('رجع الاتصال بالإنترنت'));
function setTheme(t) { localStorage.setItem('saad.theme.v1', t); applyTheme(); route(); }
window.setTheme = setTheme;

function toast(msg, undo) {
  let t = document.querySelector('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
  t.textContent = msg;
  if (undo) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'toast-undo'; b.textContent = 'تراجع';
    b.onclick = () => { clearTimeout(t._h); t.classList.remove('show'); undo(); };
    t.appendChild(b);
  }
  requestAnimationFrame(() => t.classList.add('show'));
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove('show'), undo ? 6000 : 2200);
}

/* ===== storage: saved / last-watched / mistakes ===== */
function jget(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }
/* ===== local technical error log: stays on this device, never sent; only name/short message (quoted text removed), file name and line ===== */
const ERRKEY = 'saad.errlog.v1';
const ERRTYPES = ['Error', 'TypeError', 'RangeError', 'ReferenceError', 'SyntaxError', 'EvalError', 'URIError', 'DOMException'];
function logErr(kind, msg, src, line) {
  try {
    const l = jget(ERRKEY, []);
    const fb = String(src || '').split('?')[0].split('#')[0].split('/').pop(); const file = ['app.js', 'lab.js', 'data.js', 'sw.js', 'index.html'].indexOf(fb) > -1 ? fb : (src ? 'other' : '');
    const mm = /^(?:Uncaught )?([A-Za-z]*Error)\b/.exec(String(msg || '')); const m = mm && ERRTYPES.indexOf(mm[1]) > -1 ? mm[1] : 'Error'; /* error type only: the message text can contain page or typed content */
    l.unshift({ t: new Date().toISOString().slice(0, 16), k: kind, m: m, f: file, l: +line || 0 });
    localStorage.setItem(ERRKEY, JSON.stringify(l.slice(0, 20)));
  } catch (e) { /* storage unavailable */ }
}
window.addEventListener('error', (e) => logErr('error', e.message, e.filename, e.lineno));
window.addEventListener('unhandledrejection', (e) => logErr('promise', String(e.reason && e.reason.name || 'Error') + ':', '', 0));
function localKeys() { const k = []; try { for (let i = 0; i < localStorage.length; i++) { const n = localStorage.key(i); if (n && n.indexOf('saad.') === 0) k.push(n); } } catch (e) { /* none */ } return k; }
/* progress transfer (local only; the file moves only if the user moves it): see transfer.js */
function exportProgress() {
  try {
    const t = SaadTransfer.exportText((k) => localStorage.getItem(k));
    const u = URL.createObjectURL(new Blob([t], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = u; a.download = 'saad-progress-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
    toast('تم حفظ ملف تقدّمك على جهازك');
  } catch (e) { toast('تعذّر حفظ الملف'); }
}
function importProgress(inp) {
  const f = inp.files && inp.files[0]; inp.value = '';
  if (!f) return;
  if (f.size > SaadTransfer.MAX_BYTES) { toast('الملف كبير وغير صالح'); return; }
  const rd = new FileReader();
  rd.onerror = () => toast('تعذّرت قراءة الملف');
  rd.onload = () => {
    const r = SaadTransfer.importMerge(String(rd.result), (k) => localStorage.getItem(k));
    if (!r.ok) { toast('هذا الملف ليس ملف تقدّم صالحًا'); return; }
    try { Object.keys(r.merged).forEach((k) => localStorage.setItem(k, r.merged[k])); } catch (e) { toast('تعذّر الحفظ في هذا المتصفح'); return; }
    const n = Object.keys(r.summary).reduce((s, k) => s + r.summary[k].added, 0);
    toast(n ? 'تم دمج تقدّمك (' + n + ' عنصر جديد)' : 'لا جديد في هذا الملف'); route();
  };
  rd.readAsText(f);
}
window.exportProgress = exportProgress; window.importProgress = importProgress;
function askClearLocal() { const b = document.getElementById('clrbox'); if (b) b.hidden = !b.hidden; }
function doClearLocal() { localKeys().forEach((n) => localStorage.removeItem(n)); toast('تم حذف بيانات هذا الجهاز'); location.hash = '#/'; route(); }
function clearErrLog() { try { localStorage.removeItem(ERRKEY); } catch (e) { /* none */ } route(); }
function copyErrLog() { const t = jget(ERRKEY, []).map((x) => [x.t, x.k, x.f + ':' + x.l, x.m].join(' | ')).join('\n'); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('تم نسخ السجل'), () => toast('تعذّر النسخ')); }
/* update prompt: shown only when a new service worker takes over a page that already had one; never reloads by itself */
(function () {
  if (!('serviceWorker' in navigator)) return;
  let had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!had) { had = true; return; }
    if (document.getElementById('updbar')) return;
    const b = document.createElement('div');
    b.id = 'updbar'; b.setAttribute('role', 'status');
    b.style.cssText = 'position:fixed;inset-inline:12px;bottom:76px;z-index:60;background:#102B49;color:#fff;border:1px solid #f2c14e;border-radius:14px;padding:12px 14px;display:flex;gap:10px;align-items:center;justify-content:space-between;font-size:14px;box-shadow:0 6px 24px rgba(0,0,0,.35)';
    b.innerHTML = '<span>تتوفر نسخة جديدة من التطبيق.</span><span style="display:flex;gap:8px"><button type="button" id="updgo" style="background:#f2c14e;color:#102B49;border:0;border-radius:10px;padding:8px 14px;font:inherit;font-weight:800">إعادة التحميل</button><button type="button" id="updno" style="background:transparent;color:#fff;border:1px solid #ffffff55;border-radius:10px;padding:8px 12px;font:inherit">لاحقًا</button></span>';
    document.body.appendChild(b);
    document.getElementById('updgo').onclick = () => location.reload();
    document.getElementById('updno').onclick = () => b.remove();
  });
})();
window.askClearLocal = askClearLocal; window.doClearLocal = doClearLocal; window.clearErrLog = clearErrLog; window.copyErrLog = copyErrLog;
const getSaved = () => jget('saad.saved.v1', []);
const isSaved = (u) => getSaved().some((x) => x.u === u);
function toggleSave(u, t) {
  let s = getSaved();
  if (s.some((x) => x.u === u)) {
    const old = s.slice(); s = s.filter((x) => x.u !== u);
    toast('اتشالت من محفوظاتك', () => { localStorage.setItem('saad.saved.v1', JSON.stringify(old)); route(); });
  }
  else { s.unshift({ u, t }); toast('اتحفظت في محفوظاتك'); }
  localStorage.setItem('saad.saved.v1', JSON.stringify(s));
  route();
}
window.toggleSave = toggleSave;
const getLast = () => jget('saad.last.v1', null);
const setLast = (u, t) => localStorage.setItem('saad.last.v1', JSON.stringify({ u, t }));
const getMistakes = () => jget('saad.mistakes.v1', []);
function removeMistake(q) { localStorage.setItem('saad.mistakes.v1', JSON.stringify(getMistakes().filter((x) => x.q !== q))); }
function addMistake(m) {
  const ms = getMistakes().filter((x) => x.q !== m.q);
  ms.unshift(m);
  localStorage.setItem('saad.mistakes.v1', JSON.stringify(ms.slice(0, 50)));
}

/* ===== share (real links) ===== */
const WSHARE = 'https://secureadmin.mrsaad70541.workers.dev/s/c/';
const CH_TZ = 'Asia/Riyadh';

/* Stable item ids: lessons/videos resolve by permanent id. Numeric URL segments are
   legacy positional links frozen at the 2026-11-27 migration: index -> id aliases below.
   New links always use ids; old numeric URLs keep resolving to their ORIGINAL entities. */
const LEGACY_L = { g1: ['g1l1'], g2: ['g2l1'], g3: ['g3l1'] };
const LEGACY_V = { g1l1: ['v1'], g2l1: ['v1', 'v2'], g3l1: ['v1', 'v2', 'v3'] };
function findLesson(g, seg) {
  if (!g) return -1;
  let i = g.lessons.findIndex((l) => l.lid === seg);
  if (i >= 0) return i;
  if (/^\d+$/.test(seg)) {
    const lid = (LEGACY_L[g.id] || [])[+seg];
    if (lid) return g.lessons.findIndex((l) => l.lid === lid); // legacy alias: resolve its entity or fail, never a shifted occupant
    i = +seg; const occ = g.lessons[i]; // no alias (post-migration index): positional only for id-less content
    return (occ && !occ.lid) ? i : -1;
  }
  return -1;
}
function findVideo(l, seg) {
  if (!l) return -1;
  let i = l.videos.findIndex((v) => v.vid === seg);
  if (i >= 0) return i;
  if (/^\d+$/.test(seg)) {
    const vid = (LEGACY_V[l.lid] || [])[+seg];
    if (vid) return l.videos.findIndex((v) => v.vid === vid); // legacy alias: resolve its entity or fail, never a shifted occupant
    i = +seg; const occ = l.videos[i]; // no alias (post-migration index): positional only for id-less content
    return (occ && !occ.vid) ? i : -1;
  }
  return -1;
}
function lHash(g, li) { const l = g.lessons[li]; return '#/g/' + g.id + '/l/' + (l.lid || li); }
function vHash(g, li, vi) { const l = g.lessons[li], v = l.videos[vi]; return '#/g/' + g.id + '/l/' + (l.lid || li) + '/v/' + (v.vid || vi); }
function migrateIdUrl(u) {
  return typeof u === 'string' ? u.replace(/#\/g\/(g\d)\/l\/(\d+)(\/v\/(\d+))?/g, (m, gid, li, _v, vi) => {
    const lid = (LEGACY_L[gid] || [])[+li];
    if (!lid) return m;
    let out = '#/g/' + gid + '/l/' + lid;
    if (vi != null) out += '/v/' + ((LEGACY_V[lid] || [])[+vi] || vi);
    return out;
  }) : u;
}
function seoUrl(u) {
  const ml = /^#\/g\/(g[123])\/l\/0$/.exec(u);
  if (ml && typeof DATA === 'undefined') return null;
  if (ml) { const gl = DATA.grades.find((x) => x.id === ml[1]), l0 = gl && gl.lessons[0]; return l0 && !l0.cid ? location.origin + location.pathname + 's/lesson-' + ml[1] + '-l0.html' : null; }
  const m = /^#\/g\/(g\d)\/l\/(\d+)\/v\/(\d+)$/.exec(u);
  if (!m || typeof DATA === 'undefined') return null;
  const g = DATA.grades.find((x) => x.id === m[1]), l = g && g.lessons[+m[2]];
  return l && l.videos[+m[3]] ? location.origin + location.pathname + 's/' + m[1] + '-l' + m[2] + '-v' + m[3] + '.html' : null;
}
function fullUrl(u) { return /^https?:\/\//.test(u) ? u : (seoUrl(u) || location.origin + location.pathname + u); }
window.fullUrl = fullUrl;
function shareLink(title, u, text) {
  const url = fullUrl(u);
  const body = (text || title) + '\n' + url;
  if (navigator.share) { navigator.share({ title, text: text || title, url }).catch(() => {}); }
  else if (navigator.clipboard) { navigator.clipboard.writeText(body).then(() => toast('اتنسخ الرابط')); }
  else toast('انسخ الرابط من شريط العنوان');
}
window.shareLink = shareLink;
function showQR(title, u) {
  const url = fullUrl(u);
  if (document.getElementById('qrwrap')) return;
  if (!document.getElementById('qrstyle')) {
    const st = document.createElement('style'); st.id = 'qrstyle';
    st.textContent = '#qrwrap button:focus-visible{outline:3px solid #E8A33D;outline-offset:2px}';
    document.head.appendChild(st);
  }
  const prevFocus = document.activeElement;
  const w = document.createElement('div');
  w.id = 'qrwrap'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', 'رمز QR للمشاركة');
  w.style.cssText = 'position:fixed;inset:0;z-index:70;background:rgba(7,12,20,.6);display:flex;align-items:center;justify-content:center;padding:16px';
  const c = document.createElement('div');
  c.style.cssText = 'background:#fff;color:#102B49;border-radius:16px;padding:18px;max-width:320px;width:100%;text-align:center;box-shadow:0 12px 40px rgba(0,0,0,.4)';
  c.innerHTML = '<div style="font-weight:800;margin-bottom:10px">' + esc(title || 'مشاركة الرابط') + '</div><canvas id="qrcnv" width="264" height="264" style="width:264px;height:auto;max-width:100%" role="img" aria-label="رمز QR يفتح الرابط"></canvas><div style="font-size:12px;direction:ltr;word-break:break-all;color:#456;margin:8px 0">' + esc(url) + '</div><div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap"><button type="button" id="qrcopy" style="background:#102B49;color:#fff;border:0;border-radius:10px;padding:8px 14px;font:inherit">نسخ الرابط</button><button type="button" id="qrclose" style="background:#eee;color:#102B49;border:0;border-radius:10px;padding:8px 14px;font:inherit">إغلاق</button></div>';
  w.appendChild(c); document.body.appendChild(w);
  try {
    const q = qrcode(0, 'M'); q.addData(url); q.make();
    const n = q.getModuleCount(), ctx = document.getElementById('qrcnv').getContext('2d'), sc = 264 / (n + 8);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 264, 264); ctx.fillStyle = '#102B49';
    for (let r = 0; r < n; r++) for (let col = 0; col < n; col++) if (q.isDark(r, col)) ctx.fillRect((col + 4) * sc, (r + 4) * sc, Math.ceil(sc), Math.ceil(sc));
  } catch (e) { const d = document.createElement('div'); d.textContent = 'تعذر إنشاء الرمز'; document.getElementById('qrcnv').replaceWith(d); }
  const focusables = [document.getElementById('qrcopy'), document.getElementById('qrclose')];
  const close = () => { w.remove(); document.removeEventListener('keydown', onk, true); if (prevFocus && prevFocus.focus) prevFocus.focus(); };
  const onk = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key === 'Tab') {
      e.preventDefault();
      const i = focusables.indexOf(document.activeElement);
      const next = e.shiftKey ? (i <= 0 ? focusables.length - 1 : i - 1) : (i < 0 || i === focusables.length - 1 ? 0 : i + 1);
      focusables[next].focus();
    }
  };
  document.addEventListener('keydown', onk, true);
  w.addEventListener('click', (e) => { if (e.target === w) close(); });
  document.getElementById('qrclose').onclick = close;
  document.getElementById('qrcopy').onclick = () => { if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => toast('اتنسخ الرابط'), () => toast('انسخ الرابط يدويًا')); else toast('انسخ الرابط يدويًا'); };
  document.getElementById('qrclose').focus();
}
window.showQR = showQR;
function qrBtn(u, title) { return `<button class="savebtn" onclick="showQR(this.dataset.t, this.dataset.u)" data-t="${esc(title || '')}" data-u="${esc(u)}" aria-label="رمز QR للرابط" title="رمز QR">${IC.qr}</button>`; }

/* ===== Arabic-normalizing search ===== */
function norm(s) {
  return (s || '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/[ً-ْ]/g, '')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).toLowerCase();
}
const SEARCH = [];
DATA.grades.forEach((g) => g.lessons.forEach((l, li) => {
  if (l._gone) return;
  const lm0 = (typeof LESSON_META !== 'undefined' && LESSON_META) ? LESSON_META[g.id + '/' + li] : null;
  const lk = ((l.skills && l.skills.length ? l.skills : (lm0 && lm0.skills) || [])).join(' ');
  l.videos.forEach((v, vi) => { if (v.yt && !v._gone) SEARCH.push({ t: `${v.n} — ${l.title} · ${g.title}`, u: vHash(g, li, vi), k: lk }); });
  SEARCH.push({ t: `درس ${l.title} — ${g.title}`, u: lHash(g, li), k: lk });
  if (l.quiz) SEARCH.push({ t: `اختبار درس ${l.title}`, u: '#/test/' + l.quiz, k: lk });
}));
DATA.grades.forEach((g) => SEARCH.push({ t: g.title + ' — المنهج المصري', u: `#/g/${g.id}` }));
SEARCH.push({ t: 'المنهج المصري — الصفوف الإعدادية', u: '#/manhag' });
QUDURAT_CHAPTERS.forEach((c) => SEARCH.push({ t: c + ' — القدرات الكمي', u: '#/t/qudurat' }));
LEH_CATS.forEach((c) => SEARCH.push({ t: c + ' — ليه؟', u: '#/t/leh' }));
SEARCH.push({ t: 'القدرات الكمي — المنهج السعودي', u: '#/t/qudurat' });
SEARCH.push({ t: 'ليه؟ — رياضيات عامة', u: '#/t/leh' });
SEARCH.push({ t: LEH_SAMPLE.n + ' — ليه؟ (نموذج)', u: '#/v/' + LEH_SAMPLE.yt });
chAvail().forEach((c) => SEARCH.push({ t: 'تحدي اليوم: ' + c.title, u: '#/challenge/' + c.id }));
SEARCH.push({ t: 'اكتشف مستواك — اختبار تشخيصي', u: '#/diagnostic' });
SEARCH.push({ t: 'إنجازاتي', u: '#/account' });
SEARCH.push({ t: 'مكتبة الملفات', u: '#/files' });
LIB_CATS.forEach((c) => SEARCH.push({ t: c.n + ' — مكتبة الملفات', u: '#/files/' + c.id }));
SEARCH.push({ t: 'مختبر الرياضيات — تجارب تفاعلية', u: '#/lab' });
SEARCH.push({ t: 'اكتشف النظرية بنفسك — نماذج تفاعلية للنظريات', u: '#/theorems' });
THEO.models.forEach((m) => SEARCH.push({ t: 'نظرية: ' + m.title + ' — ' + THEO.GR[m.g] + ' · اكتشف النظرية بنفسك', u: '#/theorem/' + m.id }));
LAB.EXPERIMENTS.forEach((e) => SEARCH.push({ t: 'تجربة: ' + e.title + ' — مختبر الرياضيات', u: '#/lab/' + e.id }));
SEARCH.push({ t: 'الكتاب التفاعلي — نموذج قوى القوى', u: '#/book' });
SEARCH.push({ t: 'محفوظاتي', u: '#/saved' });
SEARCH.push({ t: 'أخطائي — بنك الأخطاء', u: '#/mistakes' });
const SKINDS = [['all', 'الكل'], ['video', 'فيديو'], ['lesson', 'درس'], ['quiz', 'اختبار'], ['lab', 'تجربة'], ['file', 'ملفات وكتب'], ['other', 'أخرى']];
function sKind(u) {
  if (/^#\/g\/[^/]+\/l\/\d+\/v\//.test(u) || /^#\/v\//.test(u)) return 'video';
  if (/^#\/g\/[^/]+\/l\//.test(u)) return 'lesson';
  if (/^#\/(test|diagnostic|challenge)/.test(u)) return 'quiz';
  if (/^#\/lab/.test(u)) return 'lab';
  if (/^#\/(files|book)/.test(u)) return 'file';
  return 'other';
}
let SFILTER = 'all';
function saFilter(k) { SFILTER = k; const el = document.getElementById('q'); saSearch(el ? el.value : ''); }
function saSearch(q) {
  const box = document.getElementById('sres');
  if (!box) return;
  const nq = norm(q).trim();
  if (!nq) { box.classList.remove('open'); box.innerHTML = ''; return; }
  const scored = [];
  SEARCH.forEach((s) => {
    const t = norm(s.t), k = norm(s.k || '');
    let sc = -1;
    if (t.startsWith(nq)) sc = 0;
    else if (t.split(/[\s—:·-]+/).some((w) => w.startsWith(nq))) sc = 1;
    else if (t.includes(nq)) sc = 2;
    else if (k.includes(nq)) sc = 3;
    if (sc >= 0) scored.push({ s: s, sc: sc, kind: sKind(s.u) });
  });
  scored.sort((a, b) => a.sc - b.sc || a.s.t.length - b.s.t.length);
  const counts = {};
  scored.forEach((x) => { counts[x.kind] = (counts[x.kind] || 0) + 1; });
  if (SFILTER !== 'all' && !counts[SFILTER]) SFILTER = 'all';
  const hits = scored.filter((x) => SFILTER === 'all' || x.kind === SFILTER).slice(0, 8);
  const chips = scored.length > 1 ? '<div class="schips">' + SKINDS.filter((c) => c[0] === 'all' || counts[c[0]]).map((c) => `<button type="button" class="${SFILTER === c[0] ? 'on' : ''}" onmousedown="event.preventDefault()" onclick="saFilter('${c[0]}')">${c[1]}${c[0] === 'all' ? '' : ' ' + counts[c[0]]}</button>`).join('') + '</div>' : '';
  box.innerHTML = chips + (hits.length
    ? hits.map((h) => `<a href="${h.s.u}">${esc(h.s.t)}</a>`).join('')
    : '<span class="none">لا توجد نتائج مطابقة</span>');
  box.classList.add('open');
}
window.saFilter = saFilter;
window.saSearch = saSearch;

/* ===== icons (line SVG) ===== */
const IC = {
  pdf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/></svg>',
  quiz: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="m8 9 1.5 1.5L12 8"/><path d="M14 9.5h3M8 15h9"/></svg>',
  vid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9.5 5 2.5-5 2.5Z"/></svg>',
  cap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4 2 9l10 5 10-5Z"/><path d="M6 11.5V16c0 1.5 2.7 3 6 3s6-1.5 6-3v-4.5"/><path d="M22 9v5"/></svg>',
  bulb: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6"/><path d="M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10.5c.7.6 1 1.5 1 2.5h6c0-1 .3-1.9 1-2.5A6 6 0 0 0 12 3Z"/></svg>',
  sigma: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17 5H7l6 7-6 7h10"/></svg>',
  quiz: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="3"/><path d="m8.5 12.5 2 2 4.5-4.5"/><path d="M8.5 7.5h7"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 5.5C4 4 7 3.6 12 5.4c5-1.8 8-1.4 10 .1V19c-2-1.5-5-1.9-10-.1-5-1.8-8-1.4-10 .1Z"/><path d="M12 5.4V18.9"/></svg>',
  flask: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6"/><path d="M10 3v6L4.5 18a2 2 0 0 0 1.8 3h11.4a2 2 0 0 0 1.8-3L14 9V3"/><path d="M7.5 14h9"/></svg>',
  folder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/></svg>',
  mark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12v18l-6-4.5L6 21Z"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5Z"/></svg>',
  qr: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14h1M14 21h1M17 17h4v4h-4z" fill="currentColor" stroke="none"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6"/></svg>',
  award: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="9" r="5.5"/><path d="m8.6 13.5-1.8 7 5.2-3 5.2 3-1.8-7"/></svg>',
  target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/></svg>',
};

function saveBtn(u, t) {
  return `<button class="savebtn ${isSaved(u) ? 'on' : ''}" onclick="toggleSave(this.dataset.u, this.dataset.t)" data-u="${esc(u)}" data-t="${esc(t)}" aria-label="حفظ">${IC.mark}</button>`;
}
function shareBtn(title, u, text) {
  return `<button class="savebtn" onclick="shareLink(this.dataset.t, this.dataset.u, this.dataset.x)" data-t="${esc(title)}" data-u="${esc(u)}" data-x="${esc(text || '')}" aria-label="مشاركة">${IC.share}</button>`;
}

/* ===== pages ===== */
function soon() {
  return `<a class="back" href="#/">‹ الرئيسية</a><div class="section-title">قريبًا</div>
  <div class="qcard"><div class="qhead">هذه الميزة قيد التجهيز</div>
  <p style="font-size:13.5px;line-height:1.9;color:var(--mut);margin:6px 0 0">شغالين على تجهيزها وهتتاح هنا أول ما تخلص. المتاح حاليًا: دروس المنهج المصري والاختبارات والمختبر والكتاب التجريبي وتحدي اليوم — كلها من الصفحة الرئيسية.</p></div>`;
}
var HOME_IDS = ['paths', 'challenge', 'tools', 'latest'];
var HOME_NAMES = { paths: 'مسارات التعلم', challenge: 'تحدي اليوم', tools: 'أدوات التعلم', latest: 'أحدث المحتويات' };
var HOMECFG = { order: HOME_IDS.slice(), hide: [], soon: [] };
var NOTICES = [];
function noticesHtml() {
  const gone = jget('saad.notice.gone', []);
  return NOTICES.filter((n) => gone.indexOf(n.id) < 0).map((n) => `<div class="note" role="status" style="border-color:var(--gold)"><b>${n.t}</b><div>${n.x}</div><button type="button" class="btn2 sm ghost" onclick="dismissNotice('${n.id}')">إخفاء</button></div>`).join('');
}
function dismissNotice(id) { const g = jget('saad.notice.gone', []); if (g.indexOf(id) < 0) g.push(id); localStorage.setItem('saad.notice.gone', JSON.stringify(g.slice(-50))); if (typeof route === 'function') route(); }
window.dismissNotice = dismissNotice;
var HOME_ITEMS = { '#/manhag': 'manhag', '#/t/leh': 'leh', '#/t/qudurat': 'qudurat', '#/test': 'test', '#/book': 'book', '#/lab': 'lab', '#/diagnostic': 'diagnostic', '#/files': 'files' };
function homeItems(html) {
  var hi = HOMECFG.hideItems || [], si = HOMECFG.soonItems || [];
  if (!hi.length && !si.length) return html;
  return html.split('\n').map(function (ln) {
    var m = ln.match(/<a [^>]*href="(#\/[^"]+)"/);
    var id = m && HOME_ITEMS[m[1]];
    if (!id) return ln;
    if (hi.indexOf(id) >= 0) return '';
    if (si.indexOf(id) >= 0) {
      return ln.replace(/<a ([^>]*?)href="#\/[^"]+"/, '<a aria-disabled="true" style="opacity:.75;cursor:default" $1')
        .replace(/<span class="st[^"]*">[^<]*<\/span>/, '<span class="st">قريبًا</span>');
    }
    return ln;
  }).join('\n');
}
function home() {
  const last = getLast();
  const ch = chAvail()[0];
  let h = `
  <div class="searchwrap">
    <div class="searchbar">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
      <input id="q" type="search" placeholder="ابحث عن درس أو مهارة" oninput="saSearch(this.value)" autocomplete="off">
    </div>
    <div id="sres" class="sres"></div>
  </div>`;
  if (last) h += `
  <a class="contcard" href="${last.u}">
    <span class="lbl">استكمل تعلمك</span>
    <span class="cbr"></span>
    <span class="t">${esc(last.t)}</span>
    <span class="go">متابعة ‹</span>
  </a>`;
  const B = {};
  B.paths = `
  <div class="section-title">مسارات التعلم</div>
  <div class="trio">
    <a class="p1" href="#/manhag"><span class="ic">${IC.cap}</span><h3>المنهج المصري</h3><span class="st on">متاح الآن</span></a>
    <a class="p2" href="#/t/leh"><span class="ic">${IC.bulb}</span><h3>ليه؟</h3><span class="st on2">نموذج متاح</span></a>
    <a class="p3" href="#/t/qudurat"><span class="ic">${IC.sigma}</span><h3>القدرات الكمي</h3><span class="st">قريبًا</span></a>
  </div>
`;
  B.challenge = ch ? `
  <a class="chcard" href="#/challenge">
    <span class="ic">${IC.target}</span>
    <span class="txt"><span class="lbl">${chLabel(ch)} · ${esc(ch.date)}</span><span class="t">${esc(ch.title)}</span></span>
    <span class="go">ابدأ التحدي</span>
  </a>
` : '';
  B.tools = `
  <div class="section-title">أدوات التعلم</div>
  <div class="tools"><div class="grid">
    <a class="tile" href="#/test"><span class="ic">${IC.quiz}</span><span class="name">الاختبارات والتدريبات</span><span class="st on">نموذج متاح</span></a>
    <a class="tile" href="#/book"><span class="ic">${IC.book}</span><span class="name">الكتاب التفاعلي</span><span class="st on">نموذج متاح</span></a>
    <a class="tile" href="#/lab"><span class="ic">${IC.flask}</span><span class="name">مختبر الرياضيات</span><span class="st on2">متاح الآن</span></a>
    <a class="tile" href="#/theorems"><span class="ic">${IC.flask}</span><span class="name">اكتشف النظرية بنفسك</span><span class="st on2">جديد</span></a>
    <a class="tile" href="#/diagnostic"><span class="ic">${IC.target || IC.quiz}</span><span class="name">اكتشف مستواك</span><span class="st on2">متاح الآن</span></a>
    <a class="tile" href="#/files"><span class="ic">${IC.folder}</span><span class="name">مكتبة الملفات</span><span class="st">${LIB_FILES.length ? toArNum(LIB_FILES.length) + ' ملف' : 'بانتظار المحتوى'}</span></a>
  </div></div>
`;
  let lh = `
  <div class="section-title">أحدث المحتويات</div>`;
  const latest = [];
  DATA.grades.forEach((g) => g.lessons.forEach((l, li) => l.videos.forEach((v, vi) => {
    if (v._gone) return;
    if (v.yt) latest.push({ t: v.n, s: `${l.title} · ${g.title}`, u: vHash(g, li, vi) });
  })));
  latest.slice(-3).reverse().forEach((x) => {
    lh += `<div class="vrow">${saveBtn(x.u, x.t)}<span class="vn">${esc(x.t)}<span class="vsub">${esc(x.s)}</span></span><a class="play" href="${x.u}">${IC.play} تشغيل</a></div>`;
  });
  B.latest = lh;
  const cfg = (typeof HOMECFG !== 'undefined') ? HOMECFG : { order: ['paths','challenge','tools','latest'], hide: [], soon: [] };
  cfg.order.forEach((id) => {
    if (!B[id] || cfg.hide.indexOf(id) >= 0) return;
    h += (cfg.soon.indexOf(id) >= 0) ? `<div class="section-title">${HOME_NAMES[id]}</div><div class="note">قريبًا</div>` : ((id === 'paths' || id === 'tools') ? homeItems(B[id]) : B[id]);
  });
  return noticesHtml() + h;
}
function manhag() {
  let h = '<a class="back" href="#/">‹ رجوع</a><div class="section-title">المنهج المصري — اختر صفّك</div>';
  const nums = { g1: '١', g2: '٢', g3: '٣' };
  const card = (g) => `<a class="card" href="#/g/${g.id}"><span class="chip">${nums[g.id] || '•'}</span><span class="txt"><h2>${esc(g.title)}</h2><div class="sub">المرحلة الإعدادية</div></span><span class="arrow">‹</span></a>`;
  const stages = DATA._stages && Object.keys(DATA._stages).length ? Object.keys(DATA._stages).map((k) => ({ sid: k, t: DATA._stages[k].title, ord: DATA._stages[k].ord == null ? 99 : DATA._stages[k].ord, grades: Array.isArray(DATA._stages[k].grades) ? DATA._stages[k].grades : [] })).sort((a, b) => a.ord - b.ord) : null;
  if (!stages) { for (const g of DATA.grades) h += card(g); return h; }
  const inStage = {};
  stages.forEach((st) => st.grades.forEach((gid) => { inStage[gid] = st.sid; }));
  stages.forEach((st) => {
    const gs = st.grades.map((gid) => DATA.grades.find((g) => g.id === gid)).filter(Boolean);
    if (!gs.length) return;
    h += `<div class="section-title" style="margin-top:14px">${esc(st.t)}</div>`;
    gs.forEach((g) => { h += card(g); });
  });
  const rest = DATA.grades.filter((g) => !inStage[g.id]);
  rest.forEach((g) => { h += card(g); });
  return h;
}
function vidOrder(l) { return l.videos.map((v, vi) => ({ v, vi })).sort((x, y) => ((x.v.ord || x.vi + 1) - (y.v.ord || y.vi + 1)) || (x.vi - y.vi)); }
function lessonOrder(g) { return g.lessons.map((l, i) => ({ l, i })).sort((x, y) => ((x.l.ord || x.i + 1) - (y.l.ord || y.i + 1)) || ((y.l.ord ? 1 : 0) - (x.l.ord ? 1 : 0)) || (x.i - y.i)); }
function grade(gid) {
  const g = DATA.grades.find((x) => x.id === gid);
  let h = `<a class="back" href="#/manhag">‹ المنهج المصري</a><div class="section-title">${esc(g.title)} — الدروس</div>`;
  const hasTerms = !!(g._terms && Object.keys(g._terms).length);
  const termOf = (l) => { const t = String(l.term || '').trim(); if (!t || !hasTerms) return null; for (const k in g._terms) if (g._terms[k].title === t) return g._terms[k]; return null; };
  const ordered = lessonOrder(g).filter((o) => { const tm = termOf(o.l); return !(tm && tm.hide); });
  const hasUnits = (g._units && Object.keys(g._units).length) || ordered.some((o) => o.l.unit && String(o.l.unit).trim());
  const renderLesson = (o, pos) => {
    const l = o.l, i = o.i;
    if (l._gone) return `<div class="card"><span class="chip">${pos + 1}</span><span class="txt"><h2>درس غير متاح حاليًا</h2></span></div>`;
    return `<a class="card" href="${lHash(g, i)}"><span class="chip">${pos + 1}</span><span class="txt"><h2>${esc(l.title)}</h2><div class="sub">${esc(l.label)}</div></span><span class="arrow">‹</span></a>`;
  };
  let pos = 0;
  const renderBucket = (items) => {
  if (!hasUnits) {
    items.forEach((o) => { h += renderLesson(o, pos++); });
  } else {
    const unitName = (l) => {
      if (l.unitId && g._units && g._units[l.unitId]) return { n: g._units[l.unitId].title, o: g._units[l.unitId].ord || 0 };
      const t = String(l.unit || '').trim();
      if (t && g._units) { for (const uid in g._units) if (g._units[uid].title === t) return { n: g._units[uid].title, o: g._units[uid].ord || 0 }; }
      return t ? { n: t, o: 0 } : null;
    };
    const groups = [];
    items.forEach((o) => {
      const u = unitName(o.l);
      const key = u ? u.n : '';
      let gr = groups.find((x) => x.key === key);
      if (!gr) { gr = { key, ord: u ? u.ord : 1e9, items: [] }; groups.push(gr); }
      gr.items.push(o);
    });
    groups.sort((a, b) => (a.ord - b.ord) || (a.key ? (b.key ? a.key.localeCompare(b.key, 'ar') : 1) : (b.key ? -1 : 0)));
    groups.forEach((gr) => {
      if (gr.key) h += `<div class="section-title" style="font-size:15px;margin-top:14px">${esc(gr.key)}</div>`;
      gr.items.forEach((o) => { h += renderLesson(o, pos++); });
    });
  }
  };
  if (!hasTerms) renderBucket(ordered);
  else {
    const tb = [];
    ordered.forEach((o) => {
      const tm = termOf(o.l); const t = String(o.l.term || '').trim();
      const key = tm ? tm.title : t;
      let b = tb.find((x) => x.key === key);
      if (!b) { b = { key, ord: tm ? (tm.ord || 0) : (t ? 0 : 1e9), items: [] }; tb.push(b); }
      b.items.push(o);
    });
    tb.sort((a, b) => (a.ord - b.ord) || (a.key ? (b.key ? a.key.localeCompare(b.key, 'ar') : -1) : (b.key ? 1 : 0)));
    tb.forEach((b) => { if (b.key) h += `<div class="section-title" style="font-size:17px;margin-top:18px">${esc(b.key)}</div>`; renderBucket(b.items); });
  }
  h += `<div class="note">باقي دروس الصف قريبًا</div>`;
  return h;
}
function lesson(gid, li) {
  const g = DATA.grades.find((x) => x.id === gid);
  const l = g.lessons[li];
  if (!l || l._gone) return `<a class="back" href="#/g/${g.id}">‹ ${esc(g.title)}</a><div class="note">هذا الدرس غير متاح حاليًا</div>`;
  const meta = (typeof LESSON_META !== 'undefined') ? LESSON_META[gid + '/' + li] : null;
  let h = `<a class="back" href="#/g/${g.id}">‹ ${esc(g.title)}</a><div class="section-title">${esc(l.title)} <span class="stag">${esc(l.label)}</span></div>`;
  h += `<div class="lactions">${saveBtn(lHash(g, li), l.title + ' — ' + g.title)}<button class="btn2 sm ghost" onclick="shareLink(this.dataset.t, this.dataset.u, this.dataset.x)" data-t="${esc(l.title)} — رياضيات مع مستر سعد" data-u="${esc(l.cid ? WSHARE + l.cid : lHash(g, li))}" data-x="درس ${esc(l.title)} (${esc(g.title)})">مشاركة الدرس</button>${qrBtn(lHash(g, li), l.title)}</div>`;
  if (meta && meta.objectives) h += `<div class="lmeta"><h3>أهداف التعلم</h3><ul class="objlist">${meta.objectives.map((o) => `<li><span class="ot">${esc(o.t)}</span>${o.e ? `<span class="eqline">${o.e}</span>` : ''}${o.c ? `<span class="econd">${o.c}</span>` : ''}</li>`).join('')}</ul></div>`;
  if (l.term || l.unit) h += `<div class="lmeta"><p>${esc([l.term, l.unit].filter(Boolean).join(' · '))}</p></div>`;
  if (l.skills && l.skills.length) h += `<div class="lmeta"><h3>المهارات المرتبطة</h3><div class="skillchips">${l.skills.map((x) => `<a class="skillchip" href="?saq=${encodeURIComponent(x)}#/">${esc(x)}</a>`).join('')}</div></div>`;
  if (l.cmeta) {
    h += '<div class="lmeta">';
    if (l.cmeta.d) h += `<p>${esc(l.cmeta.d)}</p>`;
    const chips = (l.cmeta.level ? [l.cmeta.level] : []).concat(l.cmeta.tags || []);
    if (chips.length) h += `<div class="skillchips">${chips.map((c) => `<span class="skillchip">${esc(c)}</span>`).join('')}</div>`;
    h += '</div>';
  }
  h += `<h3 class="subhead">شرح الدرس بالفيديو</h3>`;
  vidOrder(l).forEach(({ v, vi }) => {
    if (v._gone) return;
    const u = vHash(g, li, vi);
    h += v.yt
      ? `<div class="vrow">${saveBtn(u, v.n)}<span class="vn">${esc(v.n)}</span><a class="play" href="${u}">${IC.play} تشغيل</a></div>`
      : `<div class="vrow"><span class="vn">${esc(v.n)}</span><a class="play off" href="#/soon">قريبًا</a></div>`;
  });
  if (meta && meta.summary) h += `<div class="lmeta"><h3>ملخص الدرس</h3><p>${meta.summary}</p></div>`;
  if (meta && meta.skills) h += `<div class="lmeta"><h3>المهارات المرتبطة</h3><div class="skillchips">${meta.skills.map((s) => `<a class="skillchip" href="?saq=${encodeURIComponent(s)}#/">${esc(s)}</a>`).join('')}</div></div>`;
  if (meta && meta.examples) h += `<div class="lmeta"><h3>أمثلة محلولة</h3>${meta.examples.map((e, i) => `<div class="excard"><div class="exq"><span class="exlabel">مثال ${'٠١٢٣٤٥٦٧٨٩'[i + 1]}</span><span class="eqline">${e.q} = ؟</span></div><button class="btn2 sm ghost" onclick="this.nextElementSibling.classList.toggle('open');this.textContent=this.nextElementSibling.classList.contains('open')?'إخفاء الحل':'عرض الحل'">عرض الحل</button><div class="exsol"><span class="ot">${esc(e.solT)}</span><span class="eqline">${e.solE}</span></div></div>`).join('')}</div>`;
  if (l.quiz) h += `<a class="card quizlink" href="#/test/${l.quiz}"><span class="chip">${IC.quiz}</span><span class="txt"><h2>اختبار الدرس</h2><div class="sub">${QUIZSETS[l.quiz].questions.length} أسئلة مع تصحيح فوري وتفسير</div></span><span class="arrow">‹</span></a>`;
  const ordl = lessonOrder(g), dpos = ordl.findIndex((o) => o.i === li);
  const pe = dpos > 0 ? ordl[dpos - 1] : null, ne = dpos >= 0 && dpos < ordl.length - 1 ? ordl[dpos + 1] : null;
  const prev = pe && pe.l, next = ne && ne.l;
  if (prev || next) {
    h += '<div class="lessonnav">';
    h += prev ? `<a class="btn2 sm ghost" href="${lHash(g, pe.i)}">‹ السابق: ${esc(prev.title)}</a>` : '<span></span>';
    h += next ? `<a class="btn2 sm ghost" href="${lHash(g, ne.i)}">التالي: ${esc(next.title)} ›</a>` : '<span></span>';
    h += '</div>';
  }
  if (!meta) h += `<div class="note">باقي تفاصيل الدرس قريبًا</div>`;
  return h;
}
function track(tid) {
  const t = DATA[tid];
  let h = `<a class="back" href="#/">‹ الرئيسية</a><div class="section-title">${esc(t.title)} — ${esc(t.subtitle)}</div>`;
  if (tid === 'qudurat') {
    (window.QUDRAT ? window.QUDRAT.skills : []).forEach((s) => {
      h += `<a class="card" href="#/t/qudurat/s/${s.n}"><span class="chip">${s.n}</span><span class="txt"><h2>${esc(s.t)}</h2></span><span class="arrow">‹</span></a>`;
    });
    if (!window.QUDRAT) h += `<div class="note">قريبًا — شغالين على تجهيز المكتبة كاملة</div>`;
  } else if (tid === 'leh') {
    h += `<div class="vrow">${saveBtn('#/v/' + LEH_SAMPLE.yt, LEH_SAMPLE.n)}<span class="vn">${esc(LEH_SAMPLE.n)}<span class="vsub">${esc(LEH_SAMPLE.t)}</span></span><a class="play" href="#/v/${LEH_SAMPLE.yt}">${IC.play} تشغيل</a></div>`;
    LEH_CATS.forEach((c) => {
      h += `<div class="vrow"><span class="vn">${esc(c)}</span><span class="badge soon">قريبًا</span></div>`;
    });
    h += `<div class="note">قسم «ليه؟» للرياضيات الممتعة — المحتوى قيد التجهيز</div>`;
  } else if (!t.groups.length) h += `<div class="note">قريبًا — شغالين على تجهيز المكتبة كاملة</div>`;
  t.groups.forEach((gr, i) => {
    h += `<a class="card" href="#/t/${tid}/c/${i}"><span class="chip">${i + 1}</span><span class="txt"><h2>${esc(gr.title)}</h2></span><span class="arrow">‹</span></a>`;
  });
  return h;
}
function qudratSkill(n) {
  const Q = window.QUDRAT, s = Q && Q.skills.find((x) => x.n === n);
  if (!s) return '<a class="back" href="#/t/qudurat">‹ القدرات الكمي</a><div class="note">هذه المهارة غير متاحة حاليًا.</div>';
  const nm = esc(s.t);
  const row = (ic, lab, href, ext) => `<div class="vrow"><span class="ic" style="width:22px;height:22px;flex:none;color:var(--gold-ink)">${ic}</span><span class="vn">${lab}<span class="vsub">${nm}</span></span>` +
    (href ? `<a class="play" href="${esc(href)}"${ext ? ' target="_blank" rel="noopener"' : ''}>${ext ? 'فتح' : IC.play + ' تشغيل'}</a>` : `<a class="play off" href="#/soon">قريبًا</a>`) + '</div>';
  const pdf = s.pdf && /^[a-f0-9]{24}$/.test(s.pdf) ? Q.worker + '/api/pdf/' + s.pdf : '';
  const ex = Q.examOpen ? Q.worker + '/exam' : '';
  const vu = s.video && /^v\d{2}$/.test(s.video) && Q.videoBase ? Q.videoBase + s.video + '.mp4' : '';
  return `<a class="back" href="#/t/qudurat">‹ القدرات الكمي</a><div class="section-title">${nm}</div>` +
    row(IC.pdf, 'PDF', pdf, true) + row(IC.quiz, 'تفاعلي', ex, true) + row(IC.vid, 'فيديو', '', false).replace(vu ? /<a class="play off" href="#\/soon">قريبًا<\/a>/ : /$^/, '') + (vu ? `<video class="qvid" controls playsinline preload="none" src="${esc(vu)}" style="display:block;width:100%;max-width:420px;margin:8px auto;border-radius:12px;background:#000"></video>` : '');
}
function trackGroup(tid, ci) {
  const t = DATA[tid];
  const gr = t.groups[ci];
  let h = `<a class="back" href="#/t/${tid}">‹ ${esc(t.title)}</a><div class="section-title">${esc(gr.title)}</div>`;
  gr.skills.forEach((s) => {
    h += `<div class="vrow"><span class="vn">${esc(s)}</span><a class="play off" href="#/soon">قريبًا</a></div>`;
  });
  return h;
}
/* ===== video player extras: resume, speed, next (YouTube IFrame API, plain iframe stays as fallback) ===== */
function voffHtml() {
  return '<div class="voff" role="status"><svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M1 1l22 22"/><path d="M8.5 16.5a5 5 0 0 1 7 0"/><path d="M2 8.82a15 15 0 0 1 4.17-2.65"/><path d="M10.66 5c4.01-.36 8.14.9 11.34 3.76"/><path d="M5 13a10 10 0 0 1 5.24-2.76"/><circle cx="12" cy="20" r="1" fill="currentColor"/></svg><b>الفيديو يحتاج اتصالًا بالإنترنت</b><span>تحقق من اتصالك بالشبكة ثم اضغط إعادة المحاولة.</span><button type="button" class="btn2 gold" onclick="location.reload()">إعادة المحاولة</button></div>';
}
window.addEventListener('online', function () { if (document.querySelector('.voff')) route(); });
window.addEventListener('offline', function () { const pw = document.querySelector('.playerwrap[data-yt]'); if (pw && !pw.querySelector('.voff')) pw.innerHTML = voffHtml(); });
const VPOS = 'saad.vpos.v1';
const VP = { pl: null, iv: 0, key: '' };
function vpGet() { try { return JSON.parse(localStorage.getItem(VPOS) || '{}'); } catch (e) { return {}; } }
function vpSet(o) { try { localStorage.setItem(VPOS, JSON.stringify(o)); } catch (e) { /* storage off */ } }
function vpStart(yt) { const p = vpGet()[yt]; return p && p.t >= 5 ? '&start=' + Math.floor(p.t) : ''; }
function vpFmt(t) { t = Math.floor(t); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); }
function vpStop() { if (VP.iv) clearInterval(VP.iv); VP.iv = 0; VP.pl = null; }
function vpInit(yt, nu, nname, tries) {
  vpStop();
  const fr = document.getElementById('ytframe'), tools = document.getElementById('vtools');
  if (!fr) return; // offline placeholder shown instead of the player
  if (!fr || !tools) { if ((tries || 0) < 25) setTimeout(() => vpInit(yt, nu, nname, (tries || 0) + 1), 120); return; }
  if (fr.src.indexOf(yt) < 0) return; // stale retry from a previous route
  let saved = vpGet()[yt];
  const load = (cb) => {
    if (window.YT && window.YT.Player) return cb();
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { if (prev) prev(); cb(); };
    if (!document.getElementById('ytapi')) { const sc = document.createElement('script'); sc.id = 'ytapi'; sc.src = 'https://www.youtube.com/iframe_api'; sc.async = true; document.head.appendChild(sc); }
  };
  load(() => {
    if (document.getElementById('ytframe') !== fr) return; // route changed meanwhile
    try {
      VP.pl = new window.YT.Player(fr, { events: {
        onReady: () => {
          const rates = [0.75, 1, 1.25, 1.5, 2];
          let dur = 0; try { dur = VP.pl.getDuration() || 0; } catch (e) { dur = 0; }
          if (saved && (!(dur > 0) || saved.t > dur - 10)) {
            // stored position does not fit this video: drop it, no resume offer, start from 0
            const o = vpGet(); delete o[yt]; vpSet(o);
            if (dur > 0) { try { VP.pl.cueVideoById({ videoId: yt, startSeconds: 0 }); } catch (e) { /* ignore */ } }
            saved = null;
          }
          tools.hidden = false;
          tools.innerHTML = (saved && saved.t >= 5 ? '<div class="vresume">تكمل من ' + vpFmt(saved.t) + ' · <button type="button" id="vrestart">من البداية</button></div>' : '') +
            '<div class="vspeed"><span>السرعة</span>' + rates.map((r) => '<button type="button" data-r="' + r + '" class="' + (r === 1 ? 'on' : '') + '">' + String(r).replace('.', '٫') + '×</button>').join('') + '</div>';
          tools.onclick = (e) => {
            const b = e.target.closest('button'); if (!b || !VP.pl) return;
            if (b.id === 'vrestart') { VP.pl.seekTo(0, true); return; }
            if (b.dataset.r) { VP.pl.setPlaybackRate(+b.dataset.r); tools.querySelectorAll('.vspeed button').forEach((x) => x.classList.toggle('on', x === b)); }
          };
        },
        onStateChange: (ev) => {
          const st = ev.data;
          if (st === 0) {
            const o = vpGet(); delete o[yt]; vpSet(o);
            const rz = document.querySelector('.vresume'); if (rz) rz.remove();
            const nx = document.getElementById('vnext');
            if (nx && nu) { nx.hidden = false; nx.innerHTML = '<a class="nextbtn" href="' + nu + '">التالي: ' + esc(nname || 'المهارة التالية') + ' ‹</a>'; }
          }
        },
      } });
      VP.iv = setInterval(() => {
        if (document.getElementById('ytframe') !== fr) { vpStop(); return; }
        try {
          if (VP.pl && VP.pl.getPlayerState && VP.pl.getPlayerState() === 1) {
            const t = VP.pl.getCurrentTime(), d = VP.pl.getDuration();
            const o = vpGet();
            if (d && t > d - 10) delete o[yt]; else if (t >= 5) o[yt] = { t: Math.floor(t), at: Date.now() };
            vpSet(o);
          }
        } catch (e) { /* player not ready */ }
      }, 4000);
    } catch (e) { /* API blocked: plain iframe keeps working */ }
  });
}
function chSan(a) {
  if (!Array.isArray(a)) return null;
  var o = [];
  a.forEach(function (c) {
    if (!c || typeof c.n !== 'string') return;
    var t = Math.floor(+c.t), n = c.n.replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, 80);
    if (!(t >= 0 && t <= 86400) || !n) return;
    o.push({ t: t, n: n });
  });
  o.sort(function (x, y) { return x.t - y.t; });
  var u = []; o.forEach(function (c) { if (!u.length || u[u.length - 1].t !== c.t) u.push(c); });
  return u.length ? u.slice(0, 50) : null;
}
function chHtml(v) {
  if (!v.ch || !v.ch.length) return '';
  return '<div class="vchaps" id="vchaps"><div class="vch-h">فصول الفيديو</div>' + v.ch.map(function (c) {
    return '<button type="button" class="vch" data-t="' + c.t + '"><span class="vch-t">' + vpFmt(c.t) + '</span> ' + esc(c.n) + '</button>';
  }).join('') + '</div>';
}
function chBind() {
  var box = document.getElementById('vchaps'); if (!box) return;
  box.onclick = function (e) {
    var b = e.target.closest('button.vch'); if (!b) return;
    var t = +b.dataset.t, fr = document.getElementById('ytframe');
    try { if (VP.pl && VP.pl.seekTo) { VP.pl.seekTo(t, true); VP.pl.playVideo && VP.pl.playVideo(); return; } } catch (err) { /* fall through */ }
    if (fr && fr.src) { try { var u = new URL(fr.src); u.searchParams.set('start', String(t)); u.searchParams.set('autoplay', '1'); fr.src = u.toString(); } catch (err2) { /* ignore */ } }
  };
}
function watch(gid, li, vi) {
  const g = DATA.grades.find((x) => x.id === gid);
  const l = g.lessons[li];
  const v = l.videos[vi];
  if (!v || v._gone || !v.yt) return `<a class="back" href="${lHash(g, li)}">‹ ${esc(l.title)}</a><div class="note">هذا المحتوى غير متاح حاليًا</div>`;
  const u = vHash(g, li, vi);
  setLast(u, v.n);
  const vo = vidOrder(l).filter((x) => !x.v._gone), vpos = vo.findIndex((x) => x.vi === vi), nx = vpos >= 0 ? vo[vpos + 1] : null;
  const next = nx && nx.v;
  const nu = next && next.yt ? vHash(g, li, nx.vi) : null;
  setTimeout(() => { vpInit(v.yt, nu, next && next.n); chBind(); }, 0);
  return `<a class="back" href="${lHash(g, li)}">‹ ${esc(l.title)}</a>
  <div class="section-title">${esc(v.n)}</div>
  <div class="playerwrap" data-yt="1">${navigator.onLine === false ? voffHtml() : `<iframe id="ytframe" src="https://www.youtube-nocookie.com/embed/${esc(v.yt)}?enablejsapi=1&cc_load_policy=1&origin=${encodeURIComponent(location.origin)}${vpStart(v.yt)}" title="${esc(v.n)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`}</div>
  <div class="actionrow">
    ${saveBtn(u, v.n)}
    ${shareBtn(v.n, u)}
    ${qrBtn(u, v.n)}
    ${nu ? `<a class="nextbtn" href="${nu}">المهارة التالية ‹</a>` : ''}
  </div>
  <div id="vtools" class="vtools" hidden></div>${chHtml(v)}<div id="vnext" class="vnextcard" hidden></div>`;
}
function saved() {
  const s = getSaved();
  let h = `<a class="back" href="#/">‹ الرئيسية</a><div class="section-title">محفوظاتي</div>`;
  if (!s.length) return h + `<div class="note">لسه ما حفظتش حاجة. افتح أي درس ودوس على علامة الحفظ.</div>`;
  s.forEach((x) => {
    h += `<div class="vrow">${saveBtn(x.u, x.t)}<span class="vn">${esc(x.t)}</span><a class="play" href="${x.u}">${IC.play} تشغيل</a></div>`;
  });
  return h;
}

/* ===== quiz engine (real, local, mistakes captured) ===== */
let qState = null;
const QPROG = 'saad.quizprog.v1';
const QTEXT = ['num', 'frac', 'fill'];
function qProg() { try { return JSON.parse(localStorage.getItem(QPROG) || 'null'); } catch (e) { return null; } }
function qSave() {
  try {
    if (!qState || qState.done || qState.id === '_mistakes') { localStorage.removeItem(QPROG); return; }
    localStorage.setItem(QPROG, JSON.stringify({ id: qState.id, i: qState.i, score: qState.score, shuffle: qState.shuffle, practice: qState.practice, timer: qState.timer, orders: qState.orders, qord: qState.qord }));
  } catch (e) { /* storage unavailable: quiz still works */ }
}
function mruns(html) {
  let inMath = 0;
  return String(html).split(/(<[^>]+>)/).map((part) => {
    if (part.charAt(0) === '<') {
      if (/^<math[\s>]/i.test(part)) inMath++;
      else if (/^<\/math>/i.test(part)) inMath = Math.max(0, inMath - 1);
      return part;
    }
    if (inMath) return part;
    const _r = part.replace(/[=+\-−×÷]?\s*[−+\-]?\s*\(*[0-9٠-٩][0-9٠-٩\s+\-−×÷=\/().٫,%^²³]*[0-9٠-٩)%]|[=+\-−×÷]\s*[−+\-]?\s*\(*[0-9٠-٩]|\(*[0-9٠-٩]/g, (m) => '<span class="mrun" dir="rtl">' + m.trim().replace(/([0-9٠-٩]+)\/([0-9٠-٩]+)/g, '<span class="fr"><span class="fn">$1</span><span class="fd">$2</span></span>').replace(/\^([−\-]?[0-9٠-٩]+)/g, '<sup>$1</sup>').replace(/([²³]+)/g, '<sup>$1</sup>') + '</span>');
    return window.MATHX ? window.MATHX.render(_r) : _r;
  }).join('');
}
function qVisual(cur) {
  let vis = '';
  if (cur.img && /^https:\/\//.test(cur.img)) vis += `<img class="qimg" src="${esc(cur.img)}" alt="${esc(cur.alt || '')}" loading="lazy">`;
  if (cur.geo) vis += geoSvg(cur.geo);
  return vis;
}
function qTimerStop() { if (qState && qState.tid) { clearInterval(qState.tid); qState.tid = 0; } }
function qPendingReroute() {
  const m = (location.hash.match(/^#\/test\/([^/?]+)/) || [])[1];
  if (m && m !== '_mistakes' && (!qState || (QUIZSETS[m] && qState.id !== m && qState.i === 0 && !qState.locked && !(qState.score > 0)))) route();
}
function test(id) {
  qTimerStop();
  if (id && id !== '_mistakes' && !QUIZSETS[id]) {
    qState = null;
    const back = '<a class="back" href="#/">‹ الرئيسية</a>';
    if (window.__qRemote === 'ok') return back + '<div class="section-title">الاختبار غير متاح</div><div class="note">هذا الاختبار غير موجود أو تم إيقافه. يمكنك العودة للرئيسية واختيار اختبار آخر.</div><a class="btn2" href="#/test">اختبار الدرس الأساسي</a>';
    if (window.__qRemote === 'fail') return back + '<div class="section-title">تعذّر تحميل الاختبار</div><div class="note">تأكد من اتصالك بالإنترنت ثم حاول مرة أخرى.</div><a class="btn2" href="javascript:location.reload()">إعادة المحاولة</a>';
    return back + '<div class="section-title">جارٍ تحميل الاختبار…</div><div class="note">لحظات ونعرض الاختبار.</div>';
  }
  let pseudo = null;
  if (id === '_mistakes') {
    const qs = [];
    getMistakes().forEach((m) => {
      const st = m.setId && QUIZSETS[m.setId], qq = st && st.questions[m.qi];
      if (qq) qs.push(Object.assign({}, qq, { _sid: m.setId, _qi: m.qi, _mk: m.q }));
    });
    pseudo = { title: 'مراجعة أخطائي', skill: '', questions: qs };
    if (!qs.length) return `<a class="back" href="#/mistakes">‹ أخطائي</a><div class="section-title">مراجعة أخطائي</div><div class="note">لا توجد أخطاء قابلة للإعادة الآن.</div>`;
  }
  id = pseudo ? '_mistakes' : ((id && QUIZSETS[id]) ? id : 'g3l1');
  const pr = pseudo ? null : qProg();
  const n = (pseudo || QUIZSETS[id]).questions.length;
  qState = { id: id, set: pseudo || QUIZSETS[id], i: 0, score: 0, wrong: 0, locked: false, shuffle: false, practice: false, timer: 0, orders: [], qord: null, tid: 0,
    resume: (pr && pr.id === id && pr.i > 0 && pr.i < n) ? pr : null };
  return quizHtml();
}
function qIdx(i) { return (qState && qState.qord && qState.qord[i] != null) ? qState.qord[i] : i; }
function qOrder(i) {
  const cur = qState.set.questions[qIdx(i)];
  if (!qState.orders[i]) {
    const idx = cur.o.map((x, k) => k);
    if (qState.shuffle && cur.t !== 'tf') for (let k = idx.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); const t = idx[k]; idx[k] = idx[j]; idx[j] = t; }
    qState.orders[i] = idx;
  }
  return qState.orders[i];
}
function qDigits(s) {
  return String(s || '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[٫،]/g, '.').replace(/[−–]/g, '-').replace(/[÷⁄∕]/g, '/').replace(/\s+/g, '');
}
function qGcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a; }
function qCheckText(cur, raw) {
  const v = qDigits(raw);
  if (!v) return false;
  if (cur.t === 'num') {
    const x = parseFloat(v), a = parseFloat(qDigits(cur.ans));
    return isFinite(x) && /^-?\d*\.?\d+$/.test(v) && isFinite(a) && Math.abs(x - a) <= (Number(cur.tol) || 0) + 1e-9;
  }
  if (cur.t === 'frac') {
    const m = v.match(/^(-?\d+)\/(-?\d+)$/), k = qDigits(cur.ans).match(/^(-?\d+)\/(-?\d+)$/);
    if (!m || !k) return false;
    const a = +m[1], b = +m[2], c = +k[1], d = +k[2];
    if (!b || !d || a * d !== c * b) return false;
    return cur.reduced ? qGcd(a, b) === 1 : true;
  }
  const n = norm(String(raw).trim().replace(/\s+/g, ' '));
  return [cur.ans].concat(cur.alts || []).some((x) => norm(String(x).trim().replace(/\s+/g, ' ')) === n);
}
function geoSvg(g) {
  if (!g || typeof g !== 'object') return '';
  const f = (x) => (isFinite(Number(x)) ? Number(x) : 0);
  const T = (x, y, s) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="11" fill="currentColor">${esc(String(s))}</text>`;
  let b = '';
  if (g.shape === 'rect') {
    const w = Math.max(f(g.w), 1), hh = Math.max(f(g.h), 1), k = Math.min(140 / w, 80 / hh), W = w * k, H = hh * k, x0 = (200 - W) / 2, y0 = (120 - H) / 2;
    b = `<rect x="${x0}" y="${y0}" width="${W}" height="${H}" fill="none" stroke="currentColor" stroke-width="2"/>${T(100, y0 + H + 14, g.w)}${T(x0 - 12, y0 + H / 2 + 4, g.h)}`;
  } else if (g.shape === 'tri') {
    const a = Math.max(f(g.a), 1), c = Math.max(f(g.b), 1), k = Math.min(140 / a, 90 / c), A = a * k, C = c * k, x0 = (200 - A) / 2, y0 = 110;
    b = `<polygon points="${x0},${y0} ${x0 + A},${y0} ${x0},${y0 - C}" fill="none" stroke="currentColor" stroke-width="2"/><path d="M${x0} ${y0 - 10}h10v10" fill="none" stroke="currentColor"/>${T(100, y0 + 14, g.a)}${T(x0 - 12, y0 - C / 2, g.b)}${g.c ? T(x0 + A / 2 + 14, y0 - C / 2 - 4, g.c) : ''}`;
  } else if (g.shape === 'circle') {
    b = `<circle cx="100" cy="60" r="45" fill="none" stroke="currentColor" stroke-width="2"/><line x1="100" y1="60" x2="145" y2="60" stroke="currentColor" stroke-width="2"/><circle cx="100" cy="60" r="2" fill="currentColor"/>${T(124, 54, g.r)}`;
  } else if (g.shape === 'angle') {
    const d = Math.min(Math.max(f(g.deg), 1), 179), r = d * Math.PI / 180, L = 80;
    b = `<line x1="40" y1="100" x2="${40 + L * 1.6}" y2="100" stroke="currentColor" stroke-width="2"/><line x1="40" y1="100" x2="${40 + L * Math.cos(r)}" y2="${100 - L * Math.sin(r)}" stroke="currentColor" stroke-width="2"/><path d="M${40 + 28} 100 A28 28 0 0 0 ${40 + 28 * Math.cos(r)} ${100 - 28 * Math.sin(r)}" fill="none" stroke="currentColor"/>${T(40 + 46, 92, g.deg + '°')}`;
  } else return '';
  return `<svg class="qgeo" viewBox="0 0 200 130" role="img" aria-label="شكل هندسي">${b}</svg>`;
}
function qOptsBar() {
  if (qState.i !== 0 || qState.locked) return '';
  const on = (v) => (v ? ' on' : '');
  return `<div class="qopts">
    <button class="chipbtn${on(qState.shuffle)}" onclick="qOpt('shuffle')">ترتيب عشوائي</button>
    <button class="chipbtn${on(qState.timer)}" onclick="qOpt('timer')">مؤقت ٣٠ ثانية</button>
    <button class="chipbtn${on(qState.practice)}" onclick="qOpt('practice')">وضع التدريب</button>
  </div>${qState.resume ? `<div class="note">لديك تقدم محفوظ في سؤال ${qState.resume.i + 1} <button class="btn2 sm" onclick="qResume()">استكمال</button> <button class="btn2 sm ghost" onclick="qFresh()">بدء من جديد</button></div>` : ''}`;
}
function quizHtml() {
  const set = qState.set;
  qTimerStop();
  if (qState.i >= set.questions.length) {
    if (!qState.done) { qState.done = true; qSave(); if (qState.id !== '_mistakes') onQuizDone(); }
    const others = Object.keys(QUIZSETS).filter((k) => k !== qState.id && QUIZSETS[k].questions.length);
    const totalM = getMistakes().length;
    return `<a class="back" href="#/">‹ الرئيسية</a><div class="section-title">${esc(set.title)}</div>
    <div class="quiz"><div class="qcard result">
      <div class="qhead">نتيجتك</div>
      <div class="score">${qState.score} <span class="of">من</span> ${set.questions.length}</div>
      <div class="cap">${qState.score === set.questions.length ? 'ممتاز! جاهز للدرس اللي بعده' : 'راجع الدرس وحاول تاني — الأسئلة اللي غلطت فيها اتحفظت في «أخطائي»'}</div>
      <div class="cap sub">أخطاء هذه المحاولة: ${qState.wrong} · المحفوظ في «أخطائي» من كل المحاولات: ${totalM}</div>
      <button class="btn2" onclick="restartQuiz()">إعادة الاختبار</button>
      <a class="btn2 ghost" href="#/g/g3/l/g3l1">مراجعة الدرس</a>
      ${set.cid ? `<button class="btn2 ghost" onclick="shareLink(this.dataset.t, this.dataset.u, this.dataset.x)" data-t="${esc(set.title)} — رياضيات مع مستر سعد" data-u="${WSHARE}${esc(set.cid)}" data-x="اختبار في تطبيق رياضيات مع مستر سعد">مشاركة الاختبار</button>` : ''}
      ${totalM ? `<a class="btn2 ghost" href="#/mistakes">كل أخطائي المحفوظة (${totalM})</a>` : ''}
      ${others.length ? `<div class="qmore"><h3>اختبارات أخرى</h3>${others.map((k) => `<a class="btn2 sm ghost" href="#/test/${esc(k)}">${esc(QUIZSETS[k].title)}</a>`).join(' ')}</div>` : ''}
    </div></div>`;
  }
  const cur = set.questions[qIdx(qState.i)];
  const t = cur.t || 'mcq';
  const vis = qVisual(cur);
  let inp;
  if (QTEXT.indexOf(t) >= 0) {
    inp = `<div class="qin"><input id="qin" type="text" dir="ltr" inputmode="${t === 'fill' ? 'text' : 'decimal'}" autocomplete="off" placeholder="${t === 'frac' ? 'مثال: ٣/٤' : t === 'num' ? 'اكتب الرقم' : 'اكتب الإجابة'}" onkeydown="if(event.key==='Enter')answerText()"><button class="btn2" onclick="answerText()">تحقق</button></div>`;
  } else {
    const ord = qOrder(qState.i);
    inp = `<div class="opts">${ord.map((oi, pos) => `<button onclick="answer(${pos})">${mruns(cur.o[oi])}</button>`).join('')}</div>`;
  }
  const timer = qState.timer ? `<div class="qtimer" id="qtimer" aria-live="off">⏱ ${qState.timer}</div>` : '';
  const html = `<a class="back" href="#/">‹ الرئيسية</a><div class="section-title">${esc(set.title)}</div>
  <div class="quiz">${qOptsBar()}<div class="qcard">
    <div class="qhead">سؤال ${qState.i + 1} من ${set.questions.length}${timer}</div>
    <div class="qtext eqwrap">${mruns(cur.q)}</div>${vis}
    ${inp}
    <div id="qfb"></div>
  </div></div>`;
  if (qState.timer) setTimeout(qTimerStart, 0);
  return html;
}
function qTimerStart() {
  qTimerStop();
  if (!qState || !qState.timer || qState.done) return;
  qState.left = qState.timer;
  qState.tid = setInterval(() => {
    if (!qState || qState.locked) return qTimerStop();
    if (!location.hash.startsWith('#/test')) return qTimerStop();
    qState.left--;
    const el = document.getElementById('qtimer'); if (el) el.textContent = '⏱ ' + Math.max(qState.left, 0);
    if (qState.left <= 0) { qTimerStop(); qFinish(false, '', true); }
  }, 1000);
}
function qRight(cur) {
  if (QTEXT.indexOf(cur.t) >= 0) return String(cur.ans);
  return cur.o[cur.a];
}
function qFinish(ok, yourText, timeout) {
  if (qState.locked) return;
  qState.locked = true; qTimerStop();
  const set = qState.set, cur = set.questions[qIdx(qState.i)];
  if (ok) qState.score++;
  else {
    const isT = QTEXT.indexOf(cur.t) >= 0;
    addMistake({ q: cur.q + qVisual(cur), your: timeout ? 'انتهى الوقت' : (isT ? esc(yourText) : yourText), right: isT ? esc(qRight(cur)) : qRight(cur), exT: cur.exT, exE: cur.exE, skill: set.skill, from: '#/test/' + (qState.id === '_mistakes' ? '_mistakes' : qState.id), setId: cur._sid || qState.id, qi: cur._qi != null ? cur._qi : qIdx(qState.i) });
    qState.wrong++;
  }
  if (ok && qState.id === '_mistakes' && cur._mk) removeMistake(cur._mk);
  const fb = document.getElementById('qfb');
  if (fb) {
    let m = ok ? '<b>إجابة صحيحة</b>' : (timeout ? '<b>انتهى الوقت</b>' : '<b>إجابة غير صحيحة</b>');
    if (!ok) m += ' الإجابة الصحيحة: <span class="eqwrap">' + (QTEXT.indexOf(cur.t) >= 0 ? '<span class="mrun" dir="ltr">' + esc(qRight(cur)) + '</span>' : mruns(qRight(cur))) + '</span>';
    if (qState.practice) m += (cur.exT ? '<div>' + esc(cur.exT) + '</div>' : '') + (cur.exE ? '<div class="eqwrap">' + mruns(cur.exE) + '</div>' : '');
    fb.innerHTML = '<div class="qfb ' + (ok ? 'ok' : 'no') + '">' + m + '</div>' + (qState.practice ? '<button class="btn2" id="qnext" onclick="qNext()">التالي</button>' : '');
  }
  if (!qState.practice) setTimeout(qNext, 1100);
}
function qNext() {
  if (!qState || !qState.locked) return;
  if (!location.hash.startsWith('#/test')) return;
  qState.i++; qState.locked = false; qState.resume = null; qSave();
  app.innerHTML = quizHtml(); window.scrollTo(0, 0);
}
function answer(pos) {
  if (qState.locked) return;
  const set = qState.set, cur = set.questions[qIdx(qState.i)], ord = qOrder(qState.i), oi = ord[pos];
  const btns = document.querySelectorAll('.quiz .opts button');
  btns.forEach((b, bi) => {
    b.disabled = true;
    if (ord[bi] === cur.a) b.classList.add('ok');
    else if (bi === pos) b.classList.add('no');
  });
  qFinish(oi === cur.a, cur.o[oi], false);
}
function answerText() {
  if (qState.locked) return;
  const el = document.getElementById('qin'); if (!el || !String(el.value).trim()) return;
  const cur = qState.set.questions[qIdx(qState.i)];
  el.disabled = true;
  qFinish(qCheckText(cur, el.value), el.value, false);
}
function qOpt(k) {
  if (!qState || qState.i !== 0 || qState.locked) return;
  if (k === 'timer') qState.timer = qState.timer ? 0 : 30; else qState[k] = !qState[k];
  if (k === 'shuffle') {
    qState.orders = [];
    if (qState.shuffle) {
      const n = qState.set.questions.length, a = [];
      for (let x = 0; x < n; x++) a.push(x);
      for (let x = a.length - 1; x > 0; x--) { const j = Math.floor(Math.random() * (x + 1)); const t = a[x]; a[x] = a[j]; a[j] = t; }
      qState.qord = a;
    } else qState.qord = null;
  }
  app.innerHTML = quizHtml();
}
function qResume() {
  const pr = qState.resume; if (!pr) return;
  qState.i = pr.i; qState.score = pr.score; qState.shuffle = !!pr.shuffle; qState.practice = !!pr.practice; qState.timer = pr.timer || 0; qState.orders = Array.isArray(pr.orders) ? pr.orders : []; qState.qord = (qState.shuffle && Array.isArray(pr.qord) && pr.qord.length === qState.set.questions.length) ? pr.qord : null; qState.resume = null;
  app.innerHTML = quizHtml();
}
function qFresh() { try { localStorage.removeItem(QPROG); } catch (e) {} qState.resume = null; app.innerHTML = quizHtml(); }
function restartQuiz() { const id = qState && qState.id; try { localStorage.removeItem(QPROG); } catch (e) {} app.innerHTML = test(id); window.scrollTo(0, 0); }
window.answer = answer; window.answerText = answerText; window.qOpt = qOpt; window.qResume = qResume; window.qFresh = qFresh; window.qNext = qNext; window.restartQuiz = restartQuiz;


/* ===== achievements (local, learning-tied) ===== */
function getAch() { try { return JSON.parse(localStorage.getItem('saad.ach.v1') || '{}'); } catch (e) { return {}; } }
function getBest() { try { return JSON.parse(localStorage.getItem('saad.quizbest.v1') || '{}'); } catch (e) { return {}; } }
function unlock(id) {
  const ach = getAch();
  if (ach[id]) return;
  ach[id] = new Date().toISOString();
  localStorage.setItem('saad.ach.v1', JSON.stringify(ach));
  const def = ACHIEVEMENTS.find((x) => x.id === id);
  if (def) setTimeout(() => toast('إنجاز جديد: ' + def.n), 300);
}
function onQuizDone() {
  const set = qState.set;
  unlock('lesson');
  const best = getBest();
  const prev = best[set.title];
  const full = qState.score === set.questions.length;
  if (full) {
    unlock('master');
    if (getMistakes().some((m) => m.skill === set.skill)) unlock('fix');
  }
  if (prev != null && qState.score > prev) unlock('improve');
  if (prev == null || qState.score > prev) {
    best[set.title] = qState.score;
    localStorage.setItem('saad.quizbest.v1', JSON.stringify(best));
  }
  if (getAch().master && getAch().challenge) unlock('cert');
}
function goalGet() { try { return JSON.parse(localStorage.getItem('saad.goal.v1') || 'null'); } catch (e) { return null; } }
function goalSet() {
  const el = document.getElementById('goalInput');
  const text = (el.value || '').trim();
  if (!text) return;
  localStorage.setItem('saad.goal.v1', JSON.stringify({ text, done: false }));
  route();
}
function goalToggle() {
  const g = goalGet();
  if (!g) return;
  g.done = !g.done;
  localStorage.setItem('saad.goal.v1', JSON.stringify(g));
  route();
}
window.goalSet = goalSet; window.goalToggle = goalToggle;
function achBlock() {
  const ach = getAch();
  const g = goalGet();
  let h = '<div class="section-title">إنجازاتي</div>';
  h += `<div class="qcard"><div class="qhead">هدفي التعليمي</div>`;
  if (g) {
    h += `<div class="goalrow"><label class="goalchk"><input type="checkbox" ${g.done ? 'checked' : ''} onchange="goalToggle()"> <span class="${g.done ? 'goaldone' : ''}">${esc(g.text)}</span></label></div>`;
  }
  h += `<div class="goalrow"><input id="goalInput" class="goalinput" type="text" maxlength="80" placeholder="مثال: أخلص درس قوى القوى هذا الأسبوع" value=""><button class="btn2 sm" onclick="goalSet()">حفظ الهدف</button></div>`;
  h += `<p class="dim" style="font-size:12px;margin:8px 0 0">هدف شخصي محفوظ على جهازك فقط — بدون ضغط ولا تذكيرات مزعجة.</p></div>`;
  h += '<div class="achgrid">';
  ACHIEVEMENTS.forEach((d) => {
    const got = ach[d.id];
    h += `<div class="achcard ${got ? 'on' : ''}"><div class="achic">${got ? '✓' : '·'}</div><div class="achn">${esc(d.n)}</div><div class="achd">${esc(d.desc)}</div>${got ? `<div class="achdate">${esc(got.slice(0, 10))}</div>` : ''}</div>`;
  });
  h += '</div>';
  const certReady = ach.master && ach.challenge;
  h += certReady
    ? `<a class="card quizlink" href="#/certificate"><span class="chip">${IC.award}</span><span class="txt"><h2>شهادة إتمام الوحدة</h2><div class="sub">تحققت شروطها: إتقان المهارة + حل التحدي</div></span><span class="arrow">‹</span></a>`
    : `<div class="qcard"><div class="qhead">شهادة إتمام الوحدة</div><p class="dim" style="font-size:13px;margin:6px 0 0">تُفتح عند تحقق شرطيها الفعليين: إتقان مهارة الدرس (علامة كاملة) وحل تحدي اليوم. حالتك الآن: إتقان ${ach.master ? '✓' : '—'} · تحدي ${ach.challenge ? '✓' : '—'}</p></div>`;
  return h;
}
function certificate() {
  const ach = getAch();
  if (!(ach.master && ach.challenge)) return account();
  const d = new Date().toISOString().slice(0, 10);
  return `<a class="back" href="#/account">‹ حسابي</a><div class="section-title">شهادة إتمام</div>
  <div class="cert">
    <div class="certband">رياضيات مع مستر سعد</div>
    <div class="certtitle">شهادة إتمام وحدة قوى القوى</div>
    <p class="certline">تشهد المنصة بأن هذا الطالب (وضع الزائر على هذا الجهاز) أتقن اختبار درس قوى القوى بالعلامة الكاملة وحل تحدي اليوم حلًّا صحيحًا.</p>
    <div class="certmeta"><span>التاريخ: ${d}</span><span>الرقم: ${'CERT-' + (ach.cert || d).slice(0, 10).replace(/-/g, '')}</span></div>
    <button class="btn2" onclick="shareLink('شهادة إتمام وحدة قوى القوى', '#/certificate', 'حصلت على شهادة إتمام وحدة قوى القوى في تطبيق رياضيات مع مستر سعد')">مشاركة</button>
  </div>`;
}

/* ===== اكتشف مستواك (diagnostic) ===== */
function diagTraining(lessonHash) {
  const m = /^#\/g\/(g[123])\/l\/([^/]+)$/.exec(lessonHash || '');
  const g = m && DATA.grades.find((x) => x.id === m[1]);
  const li = g ? findLesson(g, m[2]) : -1;
  const l = li >= 0 ? g.lessons[li] : null;
  if (l && l.quiz && QUIZSETS[l.quiz]) return `والتدريب المناسب: <a href="#/test/${esc(l.quiz)}">${esc(QUIZSETS[l.quiz].title)}</a>`;
  return 'ولا يتوفر تدريب مخصص لهذه المهارة حاليًا — ننصح بمشاهدة فيديوهات الدرس';
}
let dState = null;
function diag() {
  dState = { i: 0, per: {}, locked: false, plan: planGet() };
  return diagHtml();
}
function planGet() { try { return JSON.parse(localStorage.getItem('saad.plan.v1') || '{}'); } catch (e) { return {}; } }
function planToggle(skill) {
  const p = planGet();
  p[skill] = p[skill] === false;
  localStorage.setItem('saad.plan.v1', JSON.stringify(p));
}
window.planToggle = planToggle;
function diagHtml() {
  const qs = DIAG.questions;
  if (dState.i >= qs.length) {
    const skills = [...new Set(qs.map((q) => q.skill))];
    let h = `<a class="back" href="#/">‹ الرئيسية</a><div class="section-title">نتيجة التشخيص</div>`;
    h += `<p class="dim labintro">${esc(DIAG.note)}</p>`;
    const needs = [];
    skills.forEach((s) => {
      const p = dState.per[s] || { c: 0, t: 0 };
      const mastered = p.c === p.t && p.t > 0;
      if (!mastered) needs.push(s);
      const q = qs.find((x) => x.skill === s);
      h += `<div class="labcard"><span class="labtag">${mastered ? 'متقنة' : 'تحتاج مراجعة'}</span><h3 style="margin:8px 0 4px;font-size:15px">${esc(s)} — أجبت صحيحًا على <bdi>${toArNum(p.c)} من ${toArNum(p.t)}</bdi></h3>
        ${mastered ? '<p class="dim">أداؤك هنا يشير إلى إتقان أولي لهذه المهارة.</p>'
          : `<p class="dim">الدرس المقترح: <a href="${q.lesson}">فتح الدرس</a> · ${diagTraining(q.lesson)} · راجع أخطاءك في <a href="#/mistakes">أخطائي</a>.</p>`}</div>`;
    });
    if (needs.length) {
      const plan = planGet();
      h += `<div class="labcard"><span class="labtag">خطة مراجعة قابلة للتعديل</span><p class="dim" style="margin-top:8px">اختر ما تريد إدراجه في خطتك — تُحفظ على جهازك:</p>`;
      needs.forEach((s) => {
        const on = plan[s] !== false;
        h += `<label class="goalchk planrow"><input type="checkbox" ${on ? 'checked' : ''} onchange="planToggle('${s}')"> مراجعة «${esc(s)}» ثم إعادة التشخيص</label>`;
      });
      h += '</div>';
    } else {
      h += `<div class="labcard"><p style="text-align:center">ممتاز — إجاباتك كلها صحيحة في هذا التشخيص الأولي. جرّب <a href="#/challenge">تحدي اليوم</a>.</p></div>`;
    }
    h += `<button class="btn2" onclick="location.hash='#/diagnostic'">إعادة التشخيص</button>`;
    return h;
  }
  const cur = qs[dState.i];
  return `<a class="back" href="#/">‹ الرئيسية</a><div class="section-title">${esc(DIAG.title)}</div>
  <p class="dim labintro">${esc(DIAG.note)}</p>
  <div class="quiz"><div class="qcard">
    <div class="qhead">سؤال ${dState.i + 1} من ${qs.length} · ${esc(cur.skill)}</div>
    <div class="qtext eqwrap">${cur.q}</div>
    <div class="opts">${cur.o.map((o, oi) => `<button onclick="diagAnswer(${oi})">${o}</button>`).join('')}</div>
  </div></div>`;
}
function diagAnswer(oi) {
  if (dState.locked) return;
  dState.locked = true;
  const cur = DIAG.questions[dState.i];
  const p = dState.per[cur.skill] || (dState.per[cur.skill] = { c: 0, t: 0 });
  p.t++;
  const btns = document.querySelectorAll('.quiz .opts button');
  btns.forEach((b, bi) => {
    b.disabled = true;
    if (bi === cur.a) b.classList.add('ok');
    else if (bi === oi) b.classList.add('no');
  });
  if (oi === cur.a) p.c++;
  else addMistake({ q: cur.q, your: cur.o[oi], right: cur.o[cur.a], exH: cur.ex, skill: cur.skill, from: '#/diagnostic' });
  setTimeout(() => { if (!location.hash.startsWith('#/diagnostic')) return; dState.i++; dState.locked = false; app.innerHTML = diagHtml(); window.scrollTo(0, 0); }, 1100);
}
window.diagAnswer = diagAnswer;

/* ===== daily challenge ===== */
function todayIso() { return new Intl.DateTimeFormat('en-CA', { timeZone: CH_TZ }).format(new Date()); }
function chIsToday(c) { return c.iso === todayIso(); }
function chAvail() { const t = todayIso(); return CHALLENGES.filter((c) => c.iso <= t); }
function chLabel(c) { return c !== chAvail()[0] ? 'تحدٍ سابق' : (chIsToday(c) ? 'تحدي اليوم' : 'أحدث تحدٍ منشور'); }
let chState = null;
let chCur = null;
function challenge(id) {
  window._chDone = false;
  const avail = chAvail();
  const found = id ? avail.find((c) => String(c.id) === String(id)) : avail[0];
  if (!found) {
    chCur = avail[0] || CHALLENGES[0];
    return '<div class="note" role="status"><b>هذا التحدي غير متاح</b><div>الرابط يشير إلى تحدٍ غير موجود أو غير منشور حاليًا.</div><button type="button" class="btn2 gold" onclick="location.hash=\'#/challenge\'">افتح أحدث تحدٍ</button> <button type="button" class="btn2 ghost" onclick="location.hash=\'#/\'">الرئيسية</button></div>';
  }
  chCur = found;
  chState = { done: false };
  return challengeHtml(chCur);
}
function chHash(c) { return '#/challenge' + (c && c !== CHALLENGES[0] ? '/' + c.id : ''); }
function challengeHtml(c, done, picked) {
  let h = `<a class="back" href="#/">‹ الرئيسية</a><div class="section-title">${chLabel(c)} · ${esc(c.date)}</div>
  <div class="quiz"><div class="qcard">
    <div class="qhead">${esc(c.cat)} · مستوى: ${esc(c.level)}</div>
    <div class="qtext eqwrap">${c.q}</div>
    <div class="opts">${c.o.map((o, oi) => {
      let cls = '';
      if (done) { if (oi === c.a) cls = ' class="ok"'; else if (oi === picked) cls = ' class="no"'; }
      return `<button${cls} onclick="chAnswer(${oi})" ${done ? 'disabled' : ''}>${o}</button>`;
    }).join('')}</div>`;
  if (done) {
    h += `<div class="explain ${picked === c.a ? 'good' : 'bad'}">
      <b>${picked === c.a ? 'إجابة صحيحة!' : 'الإجابة الصحيحة: ' + c.o[c.a]}</b>
      <div class="ot">${esc(c.exT)}</div>
      <span class="eqline">${mruns(c.exE)}</span>
    </div>
    ${c.sv ? `<div class="qcard"><div class="qhead">فيديو الحل</div><div class="playerwrap" data-yt="1">${navigator.onLine === false ? voffHtml() : `<iframe src="https://www.youtube-nocookie.com/embed/${esc(c.sv)}?cc_load_policy=1" title="فيديو الحل" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`}</div></div>` : ''}
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <button class="btn2" onclick="location.hash='${chHash(c)}'">محاولة تانية</button>
      <button class="btn2 ghost" onclick="shareLink(this.dataset.t, this.dataset.u, this.dataset.x)" data-t="تحدي — رياضيات مع مستر سعد" data-u="${esc(c.cid ? WSHARE + c.cid : '#/challenge/' + c.id)}" data-x="حل تحدي في تطبيق رياضيات مع مستر سعد">شارك السؤال</button>
      <button class="btn2 ghost" onclick="chShareImage()">شارك كصورة</button>
    </div>`;
  }
  h += `</div></div>${c !== chAvail()[0] ? '<div class="note">هذا تحدٍ سابق من أرشيف التحديات المنشورة، بتاريخه الظاهر أعلاه.</div>' : chIsToday(c) ? '<div class="note">تحدي جديد كل يوم — أرشيف التحديات السابقة هيظهر هنا مع أول تحدي سابق</div>' : '<div class="note">هذا أحدث تحدٍ منشور بتاريخه الظاهر أعلاه — لا يوجد تحدٍ جديد اليوم بعد.</div>'}`;
  return h + '<div class="quiz">' + chArchive() + '</div>';
}
function chHist() { return jget('saad.chhist.v1', []); }
function chSaveResult(c, ok) {
  const h = chHist().filter((x) => x.iso !== c.iso);
  h.unshift({ iso: c.iso, d: c.date, ok: !!ok });
  localStorage.setItem('saad.chhist.v1', JSON.stringify(h.slice(0, 60)));
}
function chArchive() {
  const h = chHist();
  const rows = h.length ? h.map((x) => '<div class="chrow"><span>' + esc(x.d || x.iso) + '</span><b class="' + (x.ok ? 'ok' : 'no') + '">' + (x.ok ? 'صحيحة ✓' : 'غير صحيحة ✗') + '</b></div>').join('') : '<div class="dim" style="font-size:13px">لسه ما حليتش أي تحدي — نتيجتك هتتسجل هنا على جهازك.</div>';
  const older = chAvail().length > 1 ? '' : '<div class="dim" style="font-size:12px;margin-top:8px">التحديات السابقة هتظهر هنا لما يتنشر تحدي جديد.</div>';
  const others = chAvail().filter((c) => c !== chCur);
  const list = others.length ? '<div class="qcard chhist"><div class="qhead">التحديات المنشورة</div>' + others.map((c) => '<a class="chrow" style="text-decoration:none;color:inherit" href="' + chHash(c) + '"><span>' + esc(c.date || c.iso || '') + ' · ' + esc(c.title) + '</span><b>' + (c === chAvail()[0] ? 'الأحدث' : 'فتح') + '</b></a>').join('') + '</div>' : '';
  return list + '<div class="qcard chhist"><div class="qhead">أرشيف تحدياتك ونتائجك</div>' + rows + older + '</div>';
}
function chAnswer(oi) {
  if (window._chDone) return;
  window._chDone = true;
  const c = chCur || CHALLENGES[0];
  chSaveResult(c, oi === c.a);
  if (oi === c.a) { unlock('challenge'); if (getAch().master) unlock('cert'); }
  if (oi !== c.a) addMistake({ q: c.q, your: c.o[oi], right: c.o[c.a], exT: c.exT, exE: c.exE, skill: c.cat, from: '#/challenge' });
  app.innerHTML = challengeHtml(c, true, oi);
  window.scrollTo(0, 0);
}
window.chAnswer = chAnswer;


/* ===== challenge share-image (question + options only, never the answer) ===== */
function chImgSvg(c) {
  const X = 'xmlns="http://www.w3.org/1999/xhtml"';
  const mm = (t) => t.replace(/<math /g, '<math xmlns="http://www.w3.org/1998/Math/MathML" ');
  const opts = c.o.map((o, i) => `<div style="display:flex;align-items:center;gap:18px;background:#14213d;border:2px solid #2b3d63;border-radius:22px;padding:18px 28px;margin-top:16px;font-size:44px;direction:ltr;justify-content:flex-end"><span>${mm(o)}</span><span style="font-size:30px;color:#e9c85a;font-family:sans-serif">${'ABCD'[i] || i + 1}</span></div>`).join('');
  const body = `<div ${X} dir="rtl" style="width:1080px;height:1080px;box-sizing:border-box;padding:70px;background:#0b1424;color:#fff;font-family:Tahoma,Arial,sans-serif;display:flex;flex-direction:column"><div style="font-size:34px;color:#e9c85a;font-weight:bold">رياضيات مع مستر سعد</div><div style="font-size:30px;color:#9fb3d1;margin-top:10px">${esc(chLabel(c))} · ${esc(c.date)}</div><div style="font-size:54px;font-weight:bold;margin:48px 0 20px;direction:ltr;text-align:center">${mm(c.q)}</div>${opts}<div style="margin-top:auto;font-size:28px;color:#9fb3d1;text-align:center">${esc(c.cat)} · جرّب الحل في التطبيق</div></div>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080"><foreignObject width="1080" height="1080">${body}</foreignObject></svg>`;
}
function chImgBlob() {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => { try { const cv = document.createElement('canvas'); cv.width = cv.height = 1080; cv.getContext('2d').drawImage(img, 0, 0); cv.toBlob((b) => b ? res(b) : rej(new Error('blob')), 'image/png'); } catch (e) { rej(e); } };
    img.onerror = () => rej(new Error('img'));
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(chImgSvg(chCur || CHALLENGES[0]));
  });
}
function chShareImage() {
  chImgBlob().then((b) => {
    const f = new File([b], 'saad-challenge.png', { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f], title: 'تحدي اليوم — رياضيات مع مستر سعد', text: fullUrl((chCur && chCur.cid) ? WSHARE + chCur.cid : '#/challenge/' + (chCur || CHALLENGES[0]).id) }).catch(() => {});
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'saad-challenge.png'; document.body.appendChild(a); a.click(); a.remove(); toast('تم حفظ صورة التحدي');
  }).catch(() => { toast('تعذر إنشاء الصورة على هذا المتصفح — استخدم مشاركة الرابط'); });
}
window.chShareImage = chShareImage; window.chImgBlob = chImgBlob;
/* ===== mistakes bank ===== */
/* Skill of a stored mistake, derived from its saved explanation title (existing question
   metadata), falling back to the set's lesson skill. Keeps the mistakes-bank analysis
   per actual rule (قوة القوة / حاصل ضرب القوى / حاصل قسمة القوى / إشارة القوة). */
function mistakeSkill(m) {
  const t = (m && m.exT) || '';
  if (/قوة القوة|رفع قوة إلى قوة|نضرب الأسس/.test(t)) return 'قوة القوة';
  if (/حاصل الضرب|نجمع الأسس/.test(t)) return 'حاصل ضرب القوى';
  if (/حاصل القسمة|نطرح الأسس/.test(t)) return 'حاصل قسمة القوى';
  if (/الإشارة|الأس الفردي|الأس الزوجي/.test(t)) return 'إشارة القوة';
  return (m && m.skill) || 'بدون مهارة';
}
function mistakes() {
  const ms = getMistakes();
  let h = `<a class="back" href="#/account">‹ حسابي</a><div class="section-title">أخطائي</div>`;
  if (!ms.length) return h + `<div class="note">مفيش أخطاء محفوظة — أي إجابة غلط في اختبار أو تحدي هتتسجل هنا تلقائيًا للمراجعة.</div>`;
  if (ms.some((m) => m.setId && QUIZSETS[m.setId] && QUIZSETS[m.setId].questions[m.qi])) h += `<a class="btn2" href="#/test/_mistakes">تدرّب على أخطائي</a>`;
  const bySkill = {};
  ms.forEach((m) => { if (typeof m === 'string') return; const k = mistakeSkill(m); bySkill[k] = (bySkill[k] || 0) + 1; });
  const skl = Object.keys(bySkill).sort((a, b) => bySkill[b] - bySkill[a]);
  if (skl.length) h += `<div class="note">تحليل الأخطاء حسب المهارة: ${skl.map((k) => `${esc(k)} (${toArNum(bySkill[k])})`).join(' · ')}</div>`;
  ms.forEach((m, i) => {
    if (typeof m === 'string') { h += `<div class="qcard mcard"><div class="qtext" style="font-size:15px">سؤال محفوظ من نسخة أقدم</div><a class="btn2 ghost" href="${m}">إعادة المحاولة</a></div>`; return; }
    h += `<div class="qcard mcard">
      <div class="qhead">${esc(mistakeSkill(m))}</div>
      <div class="qtext" style="font-size:15px">${mruns(m.q || '')}</div>
      <div class="mline bad">إجابتك: ${mruns(m.your || '')}</div>
      <div class="mline good">الصح: ${mruns(m.right || '')}</div>
      <div class="mex">${m.exE ? `<span class="ot">${esc(m.exT || '')}</span><span class="eqline">${mruns(m.exE)}</span>` : (m.exH || esc(m.ex || ''))}</div>
      ${m.from ? `<a class="btn2 ghost" href="${m.from}">إعادة المحاولة</a>` : ''}
    </div>`;
  });
  return h;
}

/* ===== interactive book sample ===== */
let bp = 0;
let CURBK = '';
let CURED = null; // pinned edition for the current book view (null = follow latest)
const BOOKS = {};
function bkp() { return CURBK ? CURBK + '.' : ''; }
function bkpE() { return CURBK ? bkp() + bkEd() + '.' : ''; }
function bkGetE(k, d) { return jget('saad.book.' + bkpE() + k, d); }
function bkSetE(k, v) { localStorage.setItem('saad.book.' + bkpE() + k, JSON.stringify(v)); }
function bkEds() {
  if (!CURBK || !BOOKS[CURBK]) return [''];
  const seen = {}, out = [];
  BOOKS[CURBK].pages.forEach((p) => { const e = p.ed || ''; if (!seen[e]) { seen[e] = 1; out.push(e); } });
  out.sort((a, b) => String(a).localeCompare(String(b), undefined, { numeric: true }));
  return out.length ? out : [''];
}
function bkEd() {
  const eds = bkEds();
  if (CURED !== null && eds.indexOf(CURED) >= 0) return CURED;
  return eds[eds.length - 1];
}
function bkEdInit() {
  const eds = bkEds();
  if (CURED !== null && eds.indexOf(CURED) >= 0) return;
  const r = CURBK ? bkGet('ed', null) : null;
  CURED = (typeof r === 'string' && eds.indexOf(r) >= 0) ? r : null;
}
function curPages() {
  const src = CURBK && BOOKS[CURBK] ? BOOKS[CURBK].pages : BOOK;
  const ed = CURBK ? bkEd() : null, out = []; // legacy sample book (no book id): no edition filter, but PDF items still expand per page
  src.forEach((p) => {
    if (ed !== null && (p.ed || '') !== ed) return;
    if (p.pdf && p.pc > 0) { for (let i = 1; i <= p.pc; i++) out.push({ pdf: p.pdf, pno: i, pcnt: p.pc, t: p.t + ' — صفحة ' + i, cid: p.cid, ed: p.ed || '' }); return; }
    out.push(p);
  });
  return out;
}
// In-app PDF reader entry. Version id = stable hash(edition + '|' + pdf url), IDENTICAL to stableVid in reader/pdfview.js:
// adding/reordering/removing other editions never changes it, so saved notes and shared links keep their PDF.
function readerVid(ed, url) {
  const s = String(ed) + '|' + String(url); let h1 = 0x811c9dc5, h2 = 5381;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 ^= c; h1 = Math.imul(h1, 16777619); h2 = (Math.imul(h2, 33) ^ c) | 0; }
  return 'e' + (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36);
}
function readerHref(pg) {
  if (!(pg.pno > 0) || !pg.pdf) return ''; // curPages() expansion drops ed: the active edition is bkEd()
  return 'reader/pdfview.html?v=2' + (window.__pvOn ? '&pv=1' : '') + '#book=' + (CURBK || 'main') + '&v=' + readerVid(CURBK ? bkEd() : (pg.ed || ''), pg.pdf) + (pg.cid && /^[\w-]{1,40}$/.test(pg.cid) ? '&c=' + pg.cid : '') + '&page=' + pg.pno;
}
function bkUrl(n, ed) {
  if (!CURBK) return '#/book/' + n;
  const eds = bkEds();
  const e = ed !== undefined ? ed : bkEd();
  return '#/bk/' + CURBK + '/' + (e !== eds[eds.length - 1] ? e + '/' : '') + n;
}
function bkGet(k, d) { return jget('saad.book.' + bkp() + k, d); }
function bkZ() { return Math.min(1.6, Math.max(0.8, +bkGet('zoom', 1) || 1)); }
function bookZ(d) { bkSet('zoom', Math.round((bkZ() + d) * 10) / 10); const y = window.scrollY; app.innerHTML = bookHtml(); window.scrollTo(0, y); }
window.bookZ = bookZ;
function bkSet(k, v) { localStorage.setItem('saad.book.' + bkp() + k, JSON.stringify(v)); }
function book() {
  CURBK = '';
  CURED = null;
  const m = /^#\/book\/(\d+)/.exec(location.hash);
  const n = m ? +m[1] : (+bkGetE('last', 1) || 1);
  bp = Math.min(curPages().length - 1, Math.max(0, n - 1));
  bkSetE('last', bp + 1); bkSetE('maxp', Math.max(+bkGetE('maxp', 0) || 0, bp + 1));
  return bookHtml();
}
function bookHtml() {
  const pg = curPages()[bp];
  const bms = bkGetE('bm', []), isbm = bms.indexOf(bp + 1) >= 0;
  const note = (bkGetE('notes', {}))[bp + 1] || '';
  const eds = bkEds();
  return `<a class="back" href="#/">‹ الرئيسية</a><div class="section-title">${CURBK ? esc(BOOKS[CURBK].name) : 'الكتاب التفاعلي — نموذج'}</div>
  ${CURBK && eds.length > 1 ? `<div class="bkeds"><span>إصدار الكتاب:</span>${eds.map((e) => `<a class="btn2 sm ${e === bkEd() ? '' : 'ghost'}" href="${bkUrl(bp + 1, e)}">${esc(e || 'الأساسي')}</a>`).join('')}</div>` : ''}
  <div class="bkzoom"><span>تكبير الصفحة</span><button type="button" onclick="bookZ(-0.1)" aria-label="تصغير">−</button><b>${Math.round(bkZ() * 100)}٪</b><button type="button" onclick="bookZ(0.1)" aria-label="تكبير">+</button><span class="bkprog">تقدّم القراءة: ${Math.min(curPages().length, Math.max(bkGetE("maxp", 0), bp + 1))} من ${curPages().length} صفحات</span></div>
  ${pg.pdf ? `<div class="bookpg bkpdf">
    <div class="ptag">صفحة ${bp + 1} من ${curPages().length} — ملف PDF أصلي</div>
    <div class="bkpdflink"><div class="note">ملف PDF أصلي — صفحة ${pg.pno} من ${pg.pcnt || 1}.</div>${readerHref(pg) ? `<a class="btn2" id="bkReader" href="${readerHref(pg)}">اقرأ في القارئ (بحث وإشارات وملاحظات)</a> ` : ''}<a class="btn2 ghost" href="${pg.pdf}#page=${pg.pno}" target="_blank" rel="noopener">افتح صفحة PDF ${pg.pno} في تبويب جديد</a></div>
  </div>` : `<div class="bookpg" style="zoom:${bkZ()}">
    <div class="ptag">${pg.cid ? '' : 'وحدة قوى القوى · الصف الثالث الإعدادي · '}صفحة ${bp + 1} من ${curPages().length}</div>
    <h3>${pg.t}</h3>
    <p>${pg.p}</p>
    ${pg.cid && !pg.ft ? '' : `<div class="f eqwrap">${pg.f}</div>`}
    ${pg.cid && !pg.ex ? '' : `<div class="ex"><span class="exlabel">مثال</span><span class="eqline">${pg.ex}</span></div>`}
  </div>`}
  ${pg.qs && pg.qs.length ? `<div class="qcard bkq"><div class="qhead">أسئلة الصفحة وحلولها</div>${pg.qs.map((q) => `<div class="bkqr" data-n="${q.n}" data-k="${bkQk(pg, q)}"><button type="button" class="bkqt" onclick="this.parentNode.classList.toggle('open')">سؤال ${q.n}</button><button type="button" class="bkqsh" onclick="bkQs(this)" aria-label="مشاركة رابط السؤال ${q.n}">مشاركة رابط السؤال</button><div class="bkqb">${q.s ? `<div class="bkqs">${q.s}</div>` : ''}${q.sp ? `<a class="btn2 sm ghost" href="${bkUrl(q.sp)}">الحل في صفحة ${q.sp}</a>` : ''}${q.v ? `<button type="button" class="btn2 sm ghost" onclick="bkQv(this)">فيديو الشرح</button><div class="playerwrap bkqv" data-v="${q.v}" hidden></div>` : ''}</div></div>`).join('')}</div>` : ''}
  ${pg.xr && pg.xr.length ? `<div class="qcard bkx"><div class="qhead">تدريب تفاعلي</div>${pg.xr.map((x, xi) => bkXrQ(x, xi)).join('')}</div>` : ''}
  <div class="booknav">
    <button onclick="bookGo(-1)" ${bp === 0 ? 'disabled' : ''}>‹ السابق</button>
    <button onclick="bookGo(1)" ${bp === curPages().length - 1 ? 'disabled' : ''}>التالي ›</button>
  </div>
  <div class="dots">${curPages().map((_, i) => `<i class="${i === bp ? 'on' : ''}"></i>`).join('')}</div>
  <div class="bktools">
    <label>اذهب إلى صفحة <select id="bkgo" onchange="bookTo(+this.value)">${curPages().map((_, i) => `<option value="${i + 1}"${i === bp ? ' selected' : ''}>${i + 1}</option>`).join('')}</select></label>
    <button type="button" class="btn2 sm ${isbm ? '' : 'ghost'}" onclick="bookBm()">${isbm ? 'إزالة الإشارة المرجعية' : 'إشارة مرجعية للصفحة'}</button>
    <button type="button" class="btn2 sm ghost" onclick="shareLink('الكتاب التفاعلي — صفحة ${bp + 1}', '${bkUrl(bp + 1)}', 'صفحة ${bp + 1} من الكتاب التفاعلي')">مشاركة الصفحة</button>
  </div>
  <div class="qcard bkidx"><div class="qhead">فهرس الكتاب والبحث فيه</div>
    <input id="bksearch" type="search" placeholder="ابحث في صفحات الكتاب…" oninput="bookSearch(this.value)" aria-label="بحث في الكتاب">
    <div id="bkres">${bookIndexHtml('')}</div></div>
  ${pg.cid ? '' : '<div class="bktools"><a class="btn2 sm ghost" href="#/g/g3/l/g3l1">فيديوهات الدرس</a><a class="btn2 sm ghost" href="#/test/g3l1">اختبار الدرس</a></div>'}
  <div class="qcard bknote"><div class="qhead">ملاحظتي على هذه الصفحة (محفوظة على جهازك فقط)</div>
    <textarea id="bknote" rows="3" placeholder="اكتب ملاحظتك…" oninput="bookNote(this.value)">${esc(note)}</textarea></div>
  ${bms.length ? '<div class="note">صفحاتك المُشار إليها: ' + bms.slice().sort((x, y) => x - y).map((x) => '<a href="' + bkUrl(x) + '">' + x + '</a>').join(' · ') + '</div>' : ''}
  ${CURBK ? '<a class="btn2 sm ghost" href="#/book">‹ الكتاب التفاعلي</a>' : '<div class="note">نموذج تجريبي من ٤ صفحات — الكتاب الكامل قريبًا</div>'}
  ${CURBK ? '' : otherBooksHtml()}`;
}
function bkPlain(h) { const d = document.createElement('div'); d.innerHTML = String(h || ''); return (d.textContent || '').replace(/\s+/g, ' '); }
function bookIndexHtml(q) {
  const k = (q || '').trim();
  const r = curPages().map((p, i) => ({ i, p })).filter((x) => !k || (x.p.t + ' ' + bkPlain(x.p.p)).indexOf(k) >= 0);
  return r.length ? r.map((x) => '<a class="bkrow' + (x.i === bp ? ' on' : '') + '" href="' + bkUrl(x.i + 1) + '"><b>' + (x.i + 1) + '</b> ' + esc(x.p.t) + '</a>').join('') : '<div class="dim" style="font-size:13px">لا توجد صفحة تطابق بحثك.</div>';
}
function bookSearch(v) { const e = document.getElementById('bkres'); if (e) e.innerHTML = bookIndexHtml(v); }
window.bookSearch = bookSearch;
function bookTo(n) {
  bp = Math.min(curPages().length - 1, Math.max(0, n - 1));
  bkSetE('last', bp + 1); bkSetE('maxp', Math.max(+bkGetE('maxp', 0) || 0, bp + 1));
  history.replaceState(null, '', bkUrl(bp + 1));
  app.innerHTML = bookHtml();
  window.scrollTo(0, 0);
}
window.bookTo = bookTo;
function bookGo(d) { bookTo(bp + 1 + d); }
function bookBm() {
  const b = bkGetE('bm', []), i = b.indexOf(bp + 1);
  if (i >= 0) b.splice(i, 1); else b.push(bp + 1);
  bkSetE('bm', b);
  const y = window.scrollY; app.innerHTML = bookHtml(); window.scrollTo(0, y);
  toast(i >= 0 ? 'أُزيلت الإشارة المرجعية' : 'تمت الإشارة المرجعية للصفحة');
}
window.bookBm = bookBm;
function bookNote(v) { const n = bkGetE('notes', {}); if (v.trim()) n[bp + 1] = v; else delete n[bp + 1]; bkSetE('notes', n); }
window.bookNote = bookNote;
window.bookGo = bookGo;
/* Question deep link: #/book/N?q=<question number> or #/bk/<id>[/<ed>]/N?q=<n>. Question number is the book's own number (unchanged).
   The link highlights the question row only; the solution stays collapsed, and the shared text never contains the solution. */
let BKQ = '', BKK = '';
/* Anchor check token (not security or access control): a local 64-bit (two fixed-width 32-bit halves) mix digest of existing public
   page identity and page-facing fields: item id, edition, PDF url, page title/text/formula/example, plus printed question number, sp and v.
   The solution text is NOT an input, so the link carries nothing derived from the answer. Replacing the page source or editing the page text
   changes the token; a solution-only edit keeps the anchor valid (it is still the same question). It cannot prove identity of content we do not store. */
function bkQk(pg, q) {
  const str = [pg.cid || '', pg.ed || '', pg.pdf || '', pg.t || '', pg.p || '', pg.ft || '', pg.ex || '', q.n, q.sp || 0, q.v || ''].join('\u0001');
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const hx = (x) => ('00000000' + (x >>> 0).toString(16)).slice(-8);
  return hx(h1) + hx(h2);
}
function bkQs(b) {
  const r = b.closest('.bkqr'); if (!r) return;
  const n = r.getAttribute('data-n') || '';
  shareLink('سؤال ' + n, bkUrl(bp + 1) + '?q=' + encodeURIComponent(n) + '&k=' + encodeURIComponent(r.getAttribute('data-k') || ''), 'سؤال ' + n + ' — صفحة ' + (bp + 1));
}
function bkQfocus() {
  const n = BKQ, k = BKK; BKQ = ''; BKK = ''; if (!n) return;
  const m = k ? Array.prototype.filter.call(document.querySelectorAll('.bkq .bkqr'), (x) => x.getAttribute('data-n') === n && x.getAttribute('data-k') === k) : [];
  if (m.length === 1) {
    m[0].classList.add('hl');
    try { m[0].scrollIntoView({ block: 'center' }); } catch (e) { /* older browsers */ }
    return;
  }
  /* no token (older link), changed, removed, reused or duplicated number: never highlight a replacement */
  const card = document.querySelector('.bkq') || document.querySelector('.bookpg'); if (!card) return;
  const d = document.createElement('div'); d.className = 'note bkqnote'; d.setAttribute('role', 'status');
  d.textContent = 'السؤال المشار إليه تغيّر أو لم يعد متاحًا في هذه الصفحة.';
  card.parentNode.insertBefore(d, card);
}
function bkQv(b) {
  const w = b.parentNode.querySelector('.bkqv');
  if (!w) return;
  if (w.hidden) {
    if (!w.dataset.on && navigator.onLine !== false) { w.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${w.dataset.v}?cc_load_policy=1" title="فيديو الشرح" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`; w.dataset.on = '1'; }
    w.hidden = false;
  } else w.hidden = true;
}
window.bkQv = bkQv;
function bkXrQ(x, xi) {
  const idp = 'bkx' + xi;
  const done = ((bkGetE('xr', {}))[String(bp + 1)] || {})[xi];
  let inp = '';
  if (x.t === 'mcq') inp = `<div class="opts">${x.o.map((o, oi) => `<button type="button" ${done !== undefined ? 'disabled ' : ''}${done !== undefined && oi === x.a ? 'class="ok" ' : ''} onclick="bkXrMc(${xi},${oi},this)">${o}</button>`).join('')}</div>`;
  else if (x.t === 'tf') inp = `<div class="opts">${[0, 1].map((oi) => `<button type="button" ${done !== undefined ? 'disabled ' : ''}${done !== undefined && oi === x.a ? 'class="ok" ' : ''} onclick="bkXrMc(${xi},${oi},this)">${oi === 0 ? 'صح' : 'خطأ'}</button>`).join('')}</div>`;
  else inp = `<div class="qin"><input id="${idp}in" ${done !== undefined ? 'disabled ' : ''}type="text" dir="ltr" inputmode="${x.t === 'fill' ? 'text' : 'decimal'}" autocomplete="off" placeholder="${x.t === 'frac' ? 'مثال: ٣/٤' : x.t === 'num' ? 'اكتب الرقم' : 'اكتب الإجابة'}" onkeydown="if(event.key==='Enter')bkXrTx(${xi})"><button class="btn2" ${done !== undefined ? 'disabled ' : ''}onclick="bkXrTx(${xi})">تحقق</button></div>`;
  const fb0 = done === undefined ? '' : '<div class="qfb ' + (done ? 'ok' : 'no') + '">' + (done ? '<b>إجابة صحيحة</b>' : '<b>إجابة غير صحيحة</b> <button class="btn2 sm ghost" onclick="bkXrRe(' + xi + ')">حاول مجددًا</button>') + '</div>';
  return `<div class="bkxq" id="${idp}"><div class="bkxqt">${x.q}</div>${inp}<div class="bkxfb" id="${idp}fb">${fb0}</div></div>`;
}
function bkXrDone(xi, ok) {
  const fb = document.getElementById('bkx' + xi + 'fb');
  if (fb) fb.innerHTML = '<div class="qfb ' + (ok ? 'ok' : 'no') + '">' + (ok ? '<b>إجابة صحيحة</b>' : '<b>إجابة غير صحيحة</b> <button class="btn2 sm ghost" onclick="bkXrRe(' + xi + ')">حاول مجددًا</button>') + '</div>';
  const st = bkGetE('xr', {}), pk = String(bp + 1), m = st[pk] || (st[pk] = {});
  m[xi] = ok ? 1 : 0; bkSetE('xr', st);
}
function bkXrRe(xi) {
  const st = bkGetE('xr', {}), pk = String(bp + 1);
  if (st[pk]) delete st[pk][xi];
  bkSetE('xr', st);
  const y = window.scrollY; app.innerHTML = bookHtml(); window.scrollTo(0, y);
}
window.bkXrRe = bkXrRe;
function bkXrMc(xi, oi, btn) {
  const pg = curPages()[bp], x = pg && pg.xr && pg.xr[xi]; if (!x) return;
  const box = btn.parentNode.querySelectorAll('button');
  box.forEach((b, bi) => { b.disabled = true; if (bi === x.a) b.classList.add('ok'); else if (bi === oi) b.classList.add('no'); });
  bkXrDone(xi, oi === x.a);
}
window.bkXrMc = bkXrMc;
function bkXrTx(xi) {
  const pg = curPages()[bp], x = pg && pg.xr && pg.xr[xi]; if (!x) return;
  const el = document.getElementById('bkx' + xi + 'in'); if (!el || !String(el.value).trim()) return;
  el.disabled = true;
  bkXrDone(xi, qCheckText({ t: x.t, ans: x.ans, tol: x.tol, reduced: x.reduced }, el.value));
}
window.bkXrTx = bkXrTx;

function otherBooksHtml() {
  const ids = Object.keys(BOOKS);
  if (!ids.length) return '';
  return '<div class="qcard"><div class="qhead">كتب أخرى</div>' + ids.map((id) => '<a class="bkrow" href="#/bk/' + id + '">' + esc(BOOKS[id].name) + ' <span class="dim">(' + toArNum(BOOKS[id].pages.length) + ' صفحة)</span></a>').join('') + '</div>';
}
function bookExtra(id, ed, n) {
  if (!BOOKS[id]) return soon();
  CURBK = id;
  CURED = (typeof ed === 'string' && /^[0-9A-Za-z-]{1,24}$/.test(ed)) ? ed : null;
  bkEdInit();
  if (CURED !== null) bkSet('ed', CURED);
  bp = Math.min(curPages().length - 1, Math.max(0, (n || +bkGetE('last', 1) || 1) - 1));
  bkSetE('last', bp + 1); bkSetE('maxp', Math.max(+bkGetE('maxp', 0) || 0, bp + 1));
  return bookHtml();
}
/* ===== sample video (approved ليه؟ sample) ===== */
function watchSample(yt) {
  const v = LEH_SAMPLE;
  if (yt !== v.yt) return soon();
  const u = '#/v/' + v.yt;
  setLast(u, v.n);
  return `<a class="back" href="#/t/leh">‹ ليه؟</a>
  <div class="section-title">${esc(v.n)}</div>
  <div class="playerwrap" data-yt="1">${navigator.onLine === false ? voffHtml() : `<iframe src="https://www.youtube-nocookie.com/embed/${esc(v.yt)}?cc_load_policy=1" title="${esc(v.n)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`}</div>
  <div class="actionrow">
    ${saveBtn(u, v.n)}
    ${shareBtn(v.n, u)}
    ${qrBtn(u, v.n)}
  </div>`;
}

/* ===== account (guest, local) ===== */
function account() {
  const t = localStorage.getItem('saad.theme.v1') || 'auto';
  const s = getSaved().length, m = getMistakes().length, last = getLast();
  return `<a class="back" href="#/">‹ الرئيسية</a><div class="section-title">حسابي</div>
  <div class="qcard">
    <div class="qhead">وضع الزائر</div>
    <p style="font-size:13.5px;line-height:1.9;color:var(--mut);margin:6px 0 0">تقدّمك محفوظ على جهازك فقط — بدون تسجيل. إنشاء الحسابات والمزامنة بين الأجهزة قريبًا.</p>
  </div>
  <a class="card" href="#/saved"><span class="chip">${IC.mark}</span><span class="txt"><h2>محفوظاتي</h2><div class="sub">${s} عنصر محفوظ</div></span><span class="arrow">‹</span></a>
  <a class="card" href="#/mistakes"><span class="chip">!</span><span class="txt"><h2>أخطائي</h2><div class="sub">${m} سؤال للمراجعة</div></span><span class="arrow">‹</span></a>
  ${last ? `<a class="card" href="${last.u}"><span class="chip">▶</span><span class="txt"><h2>آخر ما شاهدت</h2><div class="sub">${esc(last.t)}</div></span><span class="arrow">‹</span></a>` : ''}
  <div class="section-title">الإعدادات</div>
  <div class="qcard">
    <div class="qhead">المظهر</div>
    <div class="themerow">
      <button class="tbtn ${t === 'auto' ? 'on' : ''}" onclick="setTheme('auto')">تلقائي</button>
      <button class="tbtn ${t === 'light' ? 'on' : ''}" onclick="setTheme('light')">نهاري</button>
      <button class="tbtn ${t === 'dark' ? 'on' : ''}" onclick="setTheme('dark')">ليلي</button>
    </div>
  </div>
  <div class="qcard">
    <div class="qhead">حجم النص</div>
    <div class="themerow">
      ${[[1, 'عادي'], [1.15, 'كبير'], [1.3, 'أكبر']].map((z) => `<button class="tbtn ${(+localStorage.getItem('saad.tz.v1') || 1) === z[0] ? 'on' : ''}" onclick="setTz(${z[0]})">${z[1]}</button>`).join('')}
    </div>
  </div>
  <div class="qcard">
    <div class="qhead">الخصوصية وبيانات هذا الجهاز</div>
    <p style="font-size:13.5px;line-height:1.9;color:var(--mut);margin:6px 0 0">تقدّمك وتفضيلاتك وملاحظاتك وسجل الأخطاء محفوظة في هذا المتصفح، ولا يرسلها التطبيق تلقائيًا. الخدمات الخارجية التي يستخدمها التطبيق (المحتوى والخطوط ويوتيوب) تستقبل معلومات الاتصال المعتادة، وتفاصيلها في صفحة الخصوصية.</p>
    <div class="themerow"><a class="tbtn" href="#/privacy" style="text-align:center;text-decoration:none">صفحة الخصوصية</a><button type="button" class="tbtn" onclick="askClearLocal()">حذف بيانات هذا الجهاز</button></div>
    <div class="themerow" id="xfer"><button type="button" class="tbtn" onclick="exportProgress()">حفظ تقدّمي في ملف</button><button type="button" class="tbtn" onclick="document.getElementById('pimp').click()">استعادة تقدّمي من ملف</button><input type="file" id="pimp" accept=".json,application/json" hidden onchange="importProgress(this)"></div>
    <p style="font-size:12.5px;line-height:1.8;color:var(--mut);margin:4px 0 0">الملف يُحفظ على جهازك فقط ولا يُرسل لأي مكان. انقله بنفسك لجهاز آخر ثم استعده هناك؛ يُدمج مع ما فيه ولا يمسح شيئًا. لا يشمل سجل الأخطاء ولا بنك الأخطاء ولا الكتب.</p>
    <div id="clrbox" hidden style="margin-top:12px;font-size:13.5px;line-height:1.9">
      <p style="margin:0 0 8px">سيُحذف من هذا المتصفح فقط: المحفوظات، آخر ما شاهدت، مواضع المشاهدة، أخطائي، نتائج الاختبارات والتحديات، الإنجازات والأهداف والخطة، تقدّم الكتاب والإشارات والملاحظات، المظهر وحجم النص، الإشعارات التي أغلقتها، وسجل الأخطاء التقني. لا يُحذف أي حساب في يوتيوب أو جوجل، ولا أي بيانات خارج هذا الجهاز، ولا نسخة التطبيق المخزّنة للعمل دون إنترنت. لا يمكن التراجع.</p>
      <div class="themerow"><button type="button" class="tbtn on" onclick="doClearLocal()">نعم، احذف بيانات هذا الجهاز</button><button type="button" class="tbtn" onclick="askClearLocal()">إلغاء</button></div>
    </div>
  </div>
  ${(() => { const l = jget(ERRKEY, []); return `<div class="qcard"><div class="qhead">سجل الأخطاء التقني</div><p style="font-size:13.5px;line-height:1.9;color:var(--mut);margin:6px 0 0">يحفظ التطبيق على جهازك فقط أحدث الأخطاء البرمجية (حتى 20) (الوقت ونوع الخطأ واسم الملف ورقم السطر، دون نص الرسالة). لا يُرسل تلقائيًا، ولا يتضمن محتوى الصفحات أو ما تكتبه أو ملاحظاتك. الحالي: ${l.length} ${l.length ? '' : '(لا أخطاء)'}</p>${l.length ? '<div class="themerow"><button type="button" class="tbtn" onclick="copyErrLog()">نسخ السجل</button><button type="button" class="tbtn" onclick="clearErrLog()">مسح السجل</button></div>' : ''}</div>`; })()}
  ${achBlock()}`;
}

function privacy() {
  const li = (t) => '<li style="margin:6px 0">' + t + '</li>';
  return `<a class="back" href="#/account">‹ حسابي</a><div class="section-title">الخصوصية</div>
  <div class="qcard" style="font-size:14px;line-height:2">
    <div class="qhead">ما يفعله التطبيق الآن</div>
    <ul style="margin:6px 0;padding-inline-start:20px">
      ${li('لا توجد حسابات ولا تسجيل دخول. التطبيق يعمل بوضع الزائر.')}
      ${li('يحفظ على جهازك فقط (تخزين المتصفح): المحفوظات، آخر ما شاهدت ومواضع المشاهدة، أخطائي، نتائج الاختبارات والتحديات، الإنجازات والأهداف والخطة، تقدّم الكتاب والإشارات والملاحظات، المظهر وحجم النص، والإشعارات التي أغلقتها.')}
      ${li('لا يرسل التطبيق هذه البيانات المحفوظة (التقدّم والتفضيلات والملاحظات) ولا سجل الأخطاء إلى أي خادم، ولا تحتوي ملفاته على أدوات تحليلات أو تتبع إعلاني.')}
      ${li('عند فتح التطبيق يجلب المحتوى المنشور من خدمة المحتوى الخاصة بالمنصة، ويحمّل الخطوط من خدمة خطوط جوجل. وعند فتح صفحة فيديو يُنشأ مشغّل يوتيوب (نطاق youtube-nocookie.com) ويحمّل سكربت واجهة المشغّل من youtube.com ويتصل بخوادم يوتيوب، وذلك قبل الضغط على تشغيل. هذه الجهات تستقبل معلومات الطلب والاتصال المعتادة (مثل عنوان الشبكة ونوع المتصفح والصفحة المرجعية) وفق سياساتها الخاصة، ولا يتحكم التطبيق في ذلك.')}
      ${li('الصفحة مستضافة على GitHub Pages، وتنطبق عليها سياسة الاستضافة.')}
      ${li('سجل الأخطاء التقني محلي على جهازك ولا يُرسل تلقائيًا.')}
    </ul>
  </div>
  <div class="qcard" style="font-size:14px;line-height:2">
    <div class="qhead">على الخادم والامتحانات والقياس</div>
    <ul style="margin:6px 0;padding-inline-start:20px">
      ${li('التطبيق العام للطلاب لا ينشئ حسابات ولا يرسل إلى الخادم تقدّم الطالب أو تفضيلاته. وللمنصة جانب خادم تشغيلي يحفظ محتوى المنصة ودخول المالك وبيانات الإدارة التشغيلية (مثل سجل التعديلات)، وهذه خارج هذا الوصف. وقد تسجّل خدمات الاستضافة طلبات الاتصال العادية وفق سياساتها.')}
      ${li('منطقة امتحانات الطلاب مغلقة للعامة حاليًا: لا تسجيل ذاتي ولا دخول للطلاب. وفي آخر مراجعة (29 نوفمبر 2026) كان عدد سجلات الطلاب الحالية في الخادم صفرًا. هذا عدّ للسجلات الحالية فقط ولا يثبت شيئًا عن الماضي.')}
      ${li('إن فُعّلت الامتحانات للطلاب مستقبلًا فسيُحدَّث هذا النص قبل التفعيل ليذكر ما يُحفظ (مثل الاسم والإجابات والدرجات) وكيفية الحذف.')}
      ${li('قياس الاستخدام (أعداد الزيارات والمشاهدات) غير مفعّل حاليًا ولا يُجمع منه شيء. وإن فُعّل فسيُذكر هنا قبل أن يبدأ.')}
      ${li('روابط ملفات الكتب (PDF) غير مُدرجة في قوائم عامة، لكنها ليست محمية بكلمة مرور: من يعرف الرابط يستطيع فتح الملف حتى لو كان عنصر الكتاب غير منشور، وقد يبقى الملف متاحًا حتى ساعة بعد حذفه من الذاكرة المؤقتة.')}
      ${li('المحتوى موجّه لطلاب المرحلة الإعدادية وقد يكونون دون 18 سنة. التطبيق لا يطلب اسمًا ولا بريدًا إلكترونيًا ولا رقم هاتف.')}
    </ul>
  </div>
  <div class="qcard" style="font-size:14px;line-height:2">
    <div class="qhead">حذف البيانات</div>
    <p style="margin:6px 0">من صفحة «حسابي» يمكنك حذف كل بيانات هذا الجهاز بنقرة تأكيد صريحة. حذف بيانات الجهاز لا يحذف شيئًا من الخادم. لا توجد حاليًا سجلات طلاب في الخادم حسب العدّ الحالي. وإن حُفظت بيانات طلاب على الخادم مستقبلًا فسيتولى مالك المنصة حذفها بطلب، وستُذكر وسيلة التواصل هنا قبل تفعيل ذلك.</p>
    <a class="btn2 sm ghost" href="#/account">فتح حسابي</a>
  </div>
  <div class="note">تصف هذه الصفحة سلوك التطبيق الحالي، وليست استشارة قانونية. تُحدَّث عند تغيّر السلوك.</div>`;
}

/* ===== router ===== */
function fileCard(f) {
  return `<div class="fcard">
    <div class="fic">${IC.folder}</div>
    <div class="fmeta">
      <div class="ft">${esc(f.title)}</div>
      <div class="fd">${esc(f.desc || '')}</div>
      <div class="ftags">${esc(f.grade || '')}${f.subject ? ' · ' + esc(f.subject) : ''}${f.added ? ' · أضيف ' + esc(f.added) : ''}</div>
    </div>
    <div class="fbtns">
      <a class="btn2 sm" href="${esc(f.url)}" target="_blank" rel="noopener">معاينة</a>
      ${f.allowDownload ? `<a class="btn2 sm ghost" href="${esc(f.url)}" download>تحميل</a>` : ''}
      <button class="btn2 sm ghost" onclick="shareLink(this.dataset.t, this.dataset.u, this.dataset.x)" data-t="${esc(f.title)}" data-u="${esc(f.url)}" data-x="">مشاركة</button>
    </div>
  </div>`;
}
function filesHome() {
  let h = '<a class="back" href="#/">‹ الرئيسية</a><div class="section-title">مكتبة الملفات</div>';
  h += '<p class="dim labintro">أوراق عمل واختبارات وملخصات للمعلم والطالب. تُعرض هنا الملفات المعتمدة للنشر فقط.</p>';
  h += '<div class="labgrid">';
  LIB_CATS.forEach((c) => {
    const n = LIB_FILES.filter((f) => f.cat === c.id).length;
    h += `<a class="labitem" href="#/files/${c.id}"><span class="ic">${IC.folder}</span><span class="lt">${esc(c.n)}</span><span class="go">${n ? toArNum(n) + ' ملف' : 'فارغ حاليًا'}</span></a>`;
  });
  h += '</div>';
  return h;
}
function filesCat(id) {
  const c = LIB_CATS.find((x) => x.id === id);
  if (!c) return filesHome();
  const files = LIB_FILES.filter((f) => f.cat === id).sort((x, y) => (x.book ? 1 : 0) - (y.book ? 1 : 0) || (x.book || '').localeCompare(y.book || '', 'ar') || (x.order || 0) - (y.order || 0));
  let h = `<a class="back" href="#/files">‹ مكتبة الملفات</a><div class="section-title">${esc(c.n)}</div>`;
  if (!files.length) {
    h += `<div class="labcard"><p class="dim" style="text-align:center;padding:18px 0">لا توجد ملفات منشورة في هذا التصنيف بعد.<br>تُضاف الملفات هنا بعد اعتمادها للنشر.</p></div>`;
  } else { let lastBook = ''; files.forEach((f) => { if (f.book && f.book !== lastBook) { h += `<div class="section-title" style="font-size:15px;margin-top:14px">${esc(f.book)}</div>`; } lastBook = f.book || ''; h += fileCard(f); }); }
  return h;
}
function route() {
  BKQ = ''; BKK = '';
  let hh = location.hash;
  if (/^#\/(book|bk)\//.test(hh)) {
    const qi = hh.indexOf('?q=');
    if (qi >= 0) {
      try { const parts = hh.slice(qi + 1).split('&'); parts.forEach((x) => { if (x.indexOf('q=') === 0) BKQ = decodeURIComponent(x.slice(2)).slice(0, 20); else if (x.indexOf('k=') === 0) BKK = decodeURIComponent(x.slice(2)).slice(0, 16); }); } catch (e) { BKQ = ''; BKK = ''; }
      hh = hh.slice(0, qi);
    }
  }
  const p = hh.replace(/^#\//, '').split('/').filter(Boolean);
  let html;
  if (p[0] === 'c' && p[1]) {
    let fg = null, fi = -1;
    DATA.grades.forEach((g) => g.lessons.forEach((l, i) => { if (!fg && l.cid && l.cid === p[1] && !l._gone) { fg = g; fi = i; } }));
    if (fg) { history.replaceState(null, '', lHash(fg, fi)); html = lesson(fg.id, fi); }
    else html = '<a class="back" href="#/manhag">‹ المنهج المصري</a><div class="note">هذا الدرس غير متاح حاليًا.</div>';
  } else if (p[0] === 'manhag') html = manhag();
  else if (p[0] === 'g' && p[2] === 'l' && p[4] === 'v') {
    const g = DATA.grades.find((x) => x.id === p[1]);
    const li = findLesson(g, p[3]), vi = li >= 0 ? findVideo(g.lessons[li], p[5]) : -1;
    if (g && li >= 0 && vi >= 0 && !g.lessons[li]._gone && !g.lessons[li].videos[vi]._gone) { history.replaceState(null, '', vHash(g, li, vi)); html = watch(g.id, li, vi); }
    else html = '<a class="back" href="#/manhag">‹ المنهج المصري</a><div class="note">هذا الفيديو غير متاح حاليًا.</div>';
  } else if (p[0] === 'g' && p[2] === 'l') {
    const g = DATA.grades.find((x) => x.id === p[1]);
    const li = findLesson(g, p[3]);
    if (g && li >= 0 && !g.lessons[li]._gone) { history.replaceState(null, '', lHash(g, li)); html = lesson(g.id, li); }
    else html = '<a class="back" href="#/manhag">‹ المنهج المصري</a><div class="note">هذا الدرس غير متاح حاليًا.</div>';
  }
  else if (p[0] === 'g') html = DATA.grades.some((x) => x.id === p[1]) ? grade(p[1]) : '<a class="back" href="#/manhag">‹ المنهج المصري</a><div class="note">هذا الصف غير متاح حاليًا.</div>';
  else if (p[0] === 't' && p[1] === 'qudurat' && p[2] === 's') html = qudratSkill(+p[3]);
  else if (p[0] === 't' && p[2] === 'c') html = trackGroup(p[1], +p[3]);
  else if (p[0] === 't') html = track(p[1]);
  else if (p[0] === 'test') html = test(p[1]);
  else if (p[0] === 'bk') html = (p.length > 3 && p[3] !== '') ? bookExtra(p[1], p[2], +p[3]) : bookExtra(p[1], null, +p[2]);
  else if (p[0] === 'book') html = book();
  else if (p[0] === 'saved') html = saved();
  else if (p[0] === 'challenge') html = challenge(p[1]);
  else if (p[0] === 'diagnostic') html = diag();
  else if (p[0] === 'certificate') html = certificate();
  else if (p[0] === 'v' && p[1]) html = watchSample(p[1]);
  else if (p[0] === 'files' && p[1]) html = filesCat(p[1]);
  else if (p[0] === 'files') html = filesHome();
  else if (p[0] === 'theorems') html = THEO.home(IC.flask);
  else if (p[0] === 'theorem' && p[1]) html = THEO.page(p[1]);
  else if (p[0] === 'lab' && p[1]) html = LAB.labExp(p[1]);
  else if (p[0] === 'lab') html = LAB.labHome();
  else if (p[0] === 'mistakes') html = mistakes();
  else if (p[0] === 'soon') html = soon();
  else if (p[0] === 'privacy') html = privacy();
  else if (p[0] === 'account') html = account();
  else html = home();
  app.innerHTML = html;
  if (BKQ) bkQfocus();
  document.body.classList.toggle('sub', p.length > 0);
  const q = document.getElementById('q');
  const sr = document.getElementById('sres');
  if (sr) { sr.classList.remove('open'); sr.innerHTML = ''; }
  document.querySelectorAll('#tabbar a').forEach((a) => a.classList.toggle('active',
    (p[0] === 'manhag' || p[0] === 'g' || p[0] === 't') ? a.dataset.route === 'manhag'
    : (p[0] === 'saved') ? a.dataset.route === 'saved'
    : (p[0] === 'theorems' || p[0] === 'theorem') ? a.dataset.route === 'manhag'
    : (p[0] === 'account' || p[0] === 'mistakes' || p[0] === 'privacy') ? a.dataset.route === 'account'
    : a.dataset.route === 'home' && p.length === 0));
  const sy = trackNav();
  window.scrollTo(0, sy);
  if (sy) setTimeout(() => window.scrollTo(0, sy), 150);
  LAB.afterRender(p);
  THEO.after(p);
}
/* One-time migration: rewrite stored positional lesson/video URLs to stable ids
   (saved items, continue-last, mistake origins) so existing references survive
   future content reordering/insertion. */
(function migrateStoredIds() {
  try {
    const last = jget('saad.last.v1', null);
    if (last && last.u) { const nu = migrateIdUrl(last.u); if (nu !== last.u) { last.u = nu; localStorage.setItem('saad.last.v1', JSON.stringify(last)); } }
  } catch (e) {}
  try {
    const sv = jget('saad.saved.v1', []);
    let changed = false;
    sv.forEach((x) => { if (x && x.u) { const nu = migrateIdUrl(x.u); if (nu !== x.u) { x.u = nu; changed = true; } } });
    if (changed) localStorage.setItem('saad.saved.v1', JSON.stringify(sv));
  } catch (e) {}
  try {
    const ms = jget('saad.mistakes.v1', []);
    let changed = false;
    ms.forEach((x) => { if (x && x.from) { const nu = migrateIdUrl(x.from); if (nu !== x.from) { x.from = nu; changed = true; } } });
    if (changed) localStorage.setItem('saad.mistakes.v1', JSON.stringify(ms));
  } catch (e) {}
})();
window.addEventListener('hashchange', route);
/* First-paint playback gate: a direct deep link to a bundled video must not
   mount its player before the CMS loader's first fetch resolves - a withdrawn
   (tombstoned) video may never start, even briefly. Non-player routes render
   immediately; the fallback timer matches the loader timeout so offline users
   are never trapped. */
var __initialRouteDone = false;
function __initialRoute() { if (__initialRouteDone) return; __initialRouteDone = true; route(); }
window.__resolveInitialRoute = __initialRoute;
if (/^#\/g\/[^/]+\/l\/[^/]+\/v\/[^/]+/.test(location.hash || '')) {
  app.innerHTML = '<div class="note">جارٍ التحميل…</div>';
  setTimeout(__initialRoute, 4000);
} else __initialRoute();
const __saq = new URLSearchParams(location.search).get('saq');
if (__saq) {
  const __qi = document.getElementById('q');
  if (__qi) __qi.value = __saq;
  saSearch(__saq);
}

/* QA hooks (only active with ?qa= in URL) */
(function(){
  const m = location.search.match(/[?&]qa=(\w+)/);
  if (!m) return;
  const mode = m[1];
  if (mode === 'book3') { book(); bp = 2; app.innerHTML = bookHtml(); }
  if (mode === 'quizpass' || mode === 'quizfail') {
    app.innerHTML = test();
    const set = qState.set;
    set.questions.forEach((cur, i) => {
      const pick = (mode === 'quizfail' && i === 0) ? (cur.a + 1) % cur.o.length : cur.a;
      if (pick === cur.a) qState.score++;
      else addMistake({ q: cur.q, your: cur.o[pick], right: cur.o[cur.a], ex: cur.ex, skill: set.skill, from: '#/test' });
      qState.i++;
    });
    app.innerHTML = quizHtml();
  }
  if (mode === 'chpass') { app.innerHTML = challengeHtml(CHALLENGES[0], true, CHALLENGES[0].a); }
  if (mode === 'chfail') {
    const c = CHALLENGES[0]; const wrong = (c.a + 1) % c.o.length;
    addMistake({ q: c.q, your: c.o[wrong], right: c.o[c.a], ex: c.ex, skill: c.cat, from: '#/challenge' });
    app.innerHTML = challengeHtml(c, true, wrong);
  }
  if (mode === 'mistakes') {
    addMistake({ q: '٢³ × ٢⁴ = ؟'.replace('٢\u0764','٢⁴'), your: '٢¹²', right: '٢⁷', ex: 'حاصل الضرب لنفس الأساس: نجمع الأسس', skill: 'قوى القوى', from: '#/test' });
    app.innerHTML = mistakes();
  }
  if (mode === 'saved2') {
    localStorage.setItem('saad.saved.v1', JSON.stringify([{u:'#/g/g3/l/0/v/0',t:'المهارة ١: قوة القوة'},{u:'#/g/g2/l/0/v/0',t:'المهارة ١: العدد غير النسبي'}]));
    app.innerHTML = saved();
  }
  if (mode === 'homefull') {
    localStorage.setItem('saad.last.v1', JSON.stringify({u:'#/g/g3/l/0/v/1',t:'المهارة ٢: الإشارة'}));
    route();
  }
})();

/* ===== SecureAdmin public content loader (additive, fail-safe) =====
   Loads published content from the private backend. Policy:
   - Bundled DATA is the fallback and is never wiped by absence/empties/errors.
   - A published CMS item whose payload carries `bundled` (key) REPLACES the
     bundled entity it names. Keys: video:<g>:<li>:<vi> | lesson:<g>:<li> |
     quiz:<id> | challenge:<id>.
   - A tombstone item (status 'tombstone', payload {bundled:key}) REMOVES the
     bundled entity for this session (CMS hidden/archived = suppressed).
   - Deleting the CMS record entirely returns authority to the bundled copy.
   - Merged content appears immediately only when no quiz is active and no
     video player is open; otherwise it shows on the next navigation. */
(function () {
  var REMOTE = 'https://secureadmin.mrsaad70541.workers.dev/api/public/content';
  var TIMEOUT_MS = 3500;
  var YT = /^[A-Za-z0-9_-]{6,15}$/;
  /* Allowlist sanitizer for CMS-entered HTML/MathML (structure tags only). */
  function sanHTML(str) {
    if (typeof DOMParser === 'undefined') return String(str == null ? '' : str);
    var ALLOW = { MATH: 1, MROW: 1, MSUP: 1, MSUB: 1, MSUBSUP: 1, MFRAC: 1, MSQRT: 1, MROOT: 1, MO: 1, MN: 1, MI: 1, MTEXT: 1, MSPACE: 1, MSTYLE: 1, MUNDER: 1, MOVER: 1, MUNDEROVER: 1, MTABLE: 1, MTR: 1, MTD: 1, SPAN: 1, B: 1, STRONG: 1, I: 1, EM: 1, U: 1, BR: 1, DIV: 1, P: 1, SUB: 1, SUP: 1 };
    var ATTR = { DIR: 1, CLASS: 1, MATHVARIANT: 1, DISPLAY: 1 };
    var doc = new DOMParser().parseFromString('<div>' + String(str == null ? '' : str) + '</div>', 'text/html');
    (function walk(node) {
      var kids = [].slice.call(node.childNodes);
      for (var i = 0; i < kids.length; i++) {
        var k = kids[i];
        if (k.nodeType === 1) {
          if (!ALLOW[String(k.tagName).toUpperCase()]) { var t = document.createTextNode(k.textContent || ''); node.replaceChild(t, k); continue; }
          var attrs = [].slice.call(k.attributes);
          for (var j = 0; j < attrs.length; j++) { if (!ATTR[attrs[j].name.toUpperCase()]) k.removeAttribute(attrs[j].name); }
          walk(k);
        } else if (k.nodeType !== 3) { node.removeChild(k); }
      }
    })(doc.body);
    return doc.body.firstChild.innerHTML;
  }
  function payloadOf(it) {
    var p = it.payload;
    if (typeof p === 'string') { try { p = JSON.parse(p); } catch (e) { return null; } }
    return (p && typeof p === 'object') ? p : null;
  }
  function gradeOf(g) { return DATA.grades.find(function (x) { return x.id === g; }); }
  function removeBundled(key) {
    var k = String(key || '').split(':');
    if (k[0] === 'video' && k.length === 4) {
      var g = gradeOf(k[1]); if (!g) return false;
      var l = g.lessons[+k[2]]; if (!l || !l.videos[+k[3]] || l.videos[+k[3]]._gone) return false;
      l.videos[+k[3]] = { _gone: true, n: '', yt: '' }; return true; // in-place: links never retarget
    }
    if (k[0] === 'lesson' && k.length === 3) {
      var g2 = gradeOf(k[1]); if (!g2 || !g2.lessons[+k[2]] || g2.lessons[+k[2]]._gone) return false;
      g2.lessons[+k[2]] = { _gone: true, title: '', label: '', videos: [] }; return true;
    }
    if (k[0] === 'quiz' && k.length === 2) {
      if (!QUIZSETS[k[1]]) return false; delete QUIZSETS[k[1]]; return true;
    }
    if (k[0] === 'challenge' && k.length === 2) {
      var ci = CHALLENGES.findIndex(function (c) { return c.id === k[1]; });
      if (ci < 0) return false; CHALLENGES.splice(ci, 1); return true;
    }
    return false;
  }
  function ordOf(p) { var o = parseInt(p && p.ord, 10); return o >= 1 && o <= 999 ? o : 0; }
  function replaceBundled(key, it, p) {
    var k = String(key || '').split(':');
    if (k[0] === 'video' && k.length === 4 && YT.test(p.yt || '') && p.n) {
      var g = gradeOf(k[1]); if (!g) return false;
      var l = g.lessons[+k[2]]; if (!l || !l.videos[+k[3]]) return false;
      var ov = l.videos[+k[3]];
      var nv = { n: String(p.n).slice(0, 200), yt: p.yt };
      if (ov && ov.vid) nv.vid = ov.vid; // keep stable id: watch routes must survive an override
      if (ov && ov.cmeta !== undefined) nv.cmeta = ov.cmeta;
      l.videos[+k[3]] = nv; return true;
    }
    if (k[0] === 'lesson' && k.length === 3 && p.title) {
      var g2 = gradeOf(k[1]); if (!g2 || !g2.lessons[+k[2]]) return false;
      var old = g2.lessons[+k[2]];
      var nl2 = { ord: ordOf(p), title: String(p.title).slice(0, 120),
        label: String(p.label || old.label || '').slice(0, 120),
        videos: (function () {
          var usedVid = {};
          return (Array.isArray(p.videos) ? p.videos : old.videos)
            .map(function (v) {
              if (!v || typeof v !== 'object') return null;
              // identity preservation: honor a payload vid only when it is one of THIS
              // lesson's existing stable ids (once); otherwise match a unique original
              // by yt; never infer identity from position.
              var src = null;
              if (typeof v.vid === 'string' && /^[A-Za-z0-9_-]{1,24}$/.test(v.vid) && !usedVid[v.vid]) {
                var byId = old.videos.filter(function (x) { return x && x.vid === v.vid; });
                if (byId.length === 1) src = byId[0];
              }
              if (!src && typeof v.yt === 'string' && v.yt) {
                var mm = old.videos.filter(function (x) { return x && x.yt === v.yt && x.vid && !usedVid[x.vid]; });
                if (mm.length === 1) src = mm[0];
              }
              var yt = YT.test(v.yt || '') ? v.yt : (src ? src.yt : ''); // omitted field = preserve original
              var n = (typeof v.n === 'string' && v.n.trim()) ? v.n : (src ? src.n : '');
              if (!YT.test(yt) || !n) return null; // invalid entry: dropped, never positionally filled
              var o = { n: String(n).slice(0, 200), yt: yt, ord: ordOf(v) };
              if (src && src.vid) { o.vid = src.vid; usedVid[src.vid] = true; }
              if (src && src.cmeta !== undefined) o.cmeta = src.cmeta;
              return o;
            })
            .filter(function (x) { return !!x; });
        })() };
      if (old.lid) nl2.lid = old.lid; // keep stable id: lesson routes must survive an override
      if (old.cid) nl2.cid = old.cid;
      if (typeof p.term === 'string' && p.term.trim()) nl2.term = p.term.trim().slice(0, 80); else if (old.term) nl2.term = old.term;
      if (typeof p.unit === 'string' && p.unit.trim()) nl2.unit = p.unit.trim().slice(0, 80); else if (old.unit) nl2.unit = old.unit;
      if (Array.isArray(p.skills) && p.skills.length) nl2.skills = p.skills.filter(function (x) { return typeof x === 'string' && x.trim(); }).slice(0, 20).map(function (x) { return x.trim().slice(0, 80); }); else if (Array.isArray(old.skills)) nl2.skills = old.skills;
      g2.lessons[+k[2]] = nl2;
      if (p.quiz && QUIZSETS[p.quiz]) g2.lessons[+k[2]].quiz = p.quiz;
      return true;
    }
    return false;
  }
  var THEO_META_LIVE = false;
  function mergeItems(rawItems) {
    var applied = 0;
          var THEO_META = {}; var THEO_META_U = {};
    var items = rawItems.slice().sort(function (a, b) {
      return (a.type === 'quiz' ? -1 : 0) - (b.type === 'quiz' ? -1 : 0);
    });
    items.forEach(function (it) {
      try {
        var p = payloadOf(it);
        if (!p) return;
        if (it.status === 'tombstone' || p.tombstone === true) {
          if (p.bundled && removeBundled(p.bundled)) applied++;
          return;
        }
        if (it.status && it.status !== 'published' && it.status !== 'scheduled') return;
        if (p.bundled && replaceBundled(p.bundled, it, p)) { applied++; return; }
        if (it.type === 'video') {
          var g = gradeOf(p.g);
          if (!g || !YT.test(p.yt || '') || !p.n) return;
          var l = (typeof p.li === 'number') ? g.lessons[p.li]
            : g.lessons.find(function (x) { return x.title === p.lesson; });
          if (!l || l.videos.some(function (v) { return v.yt === p.yt; })) return;
          var vm = metaOf(p); l.videos.push({ n: String(p.n).slice(0, 200), yt: p.yt, cmeta: vm, ch: chSan(p.ch) });
          SEARCH.push({ k: metaKeys(vm), t: String(p.n) + ' — ' + l.title + ' · ' + g.title, u: vHash(g, g.lessons.indexOf(l), l.videos.length - 1) });
          applied++;
        } else if (it.type === 'lesson') {
          var g2 = gradeOf(p.g);
          if (!g2 || !p.title || g2.lessons.some(function (x) { return x.title === p.title; })) return;
          var vids = (Array.isArray(p.videos) ? p.videos : [])
            .filter(function (v) { return v && YT.test(v.yt || '') && v.n; })
            .map(function (v) { return { n: String(v.n).slice(0, 200), yt: v.yt, ord: ordOf(v), ch: chSan(v.ch) }; });
          var nl = { cid: String(it.id || ''), ord: ordOf(p), title: String(p.title).slice(0, 120), label: String(p.label || '').slice(0, 120), videos: vids, cmeta: metaOf(p), term: String(p.term || '').slice(0, 80), unit: String(p.unit || '').slice(0, 80), skills: (Array.isArray(p.skills) ? p.skills : []).filter(function (x) { return typeof x === 'string' && x.trim(); }).slice(0, 20).map(function (x) { return x.trim().slice(0, 80); }) };
          if (p.quiz && QUIZSETS[p.quiz]) nl.quiz = p.quiz;
          g2.lessons.push(nl);
          SEARCH.push({ k: metaKeys(nl.cmeta) + ' ' + nl.term + ' ' + nl.unit + ' ' + nl.skills.join(' '), t: 'درس ' + nl.title + ' — ' + g2.title, u: lHash(g2, g2.lessons.length - 1) });
          applied++;
        } else if (it.type === 'quiz') {
          if (!p.id || !Array.isArray(p.questions) || !p.questions.length) return;
          var sani = function (q) {
            var t = ['mcq', 'tf', 'num', 'frac', 'fill'].indexOf(q.t) >= 0 ? q.t : 'mcq';
            var o = { q: sanHTML(q.q), o: (Array.isArray(q.o) ? q.o : []).map(sanHTML), a: (typeof q.a === 'number' ? q.a : 0), exT: typeof q.exT === 'string' ? q.exT : '', exE: sanHTML(q.exE), t: t };
            if (t === 'tf' && o.o.length !== 2) o.o = ['صح', 'خطأ'];
            if (t === 'tf' && o.a > 1) o.a = 0;
            if (t === 'num' || t === 'frac' || t === 'fill') { o.ans = String(q.ans == null ? '' : q.ans).slice(0, 80); o.alts = (Array.isArray(q.alts) ? q.alts : []).slice(0, 10).map(function (x) { return String(x).slice(0, 80); }); o.tol = Math.max(0, Number(q.tol) || 0); o.reduced = q.reduced === true; if (!o.ans) o.q = ''; }
            if (typeof q.img === 'string' && /^https:\/\/[^ ]{1,300}$/.test(q.img)) { o.img = q.img; o.alt = String(q.alt || '').slice(0, 200); }
            var gg = q.geo;
            if (gg && typeof gg === 'object' && ['rect', 'tri', 'circle', 'angle'].indexOf(gg.shape) >= 0) { var nn = function (x) { x = Number(x); return isFinite(x) ? x : 0; }; o.geo = { shape: gg.shape, w: nn(gg.w), h: nn(gg.h), a: nn(gg.a), b: nn(gg.b), c: gg.c ? String(gg.c).slice(0, 12) : '', r: String(gg.r == null ? '' : gg.r).slice(0, 12), deg: nn(gg.deg) }; }
            return o;
          };
          QUIZSETS[p.id] = { cid: String(it.id || ''), title: String(p.title || it.title || '').slice(0, 200), skill: String(p.skill || '').slice(0, 120), questions: p.questions.map(sani).filter(function (q) { return q.q && (q.o.length || ['num', 'frac', 'fill'].indexOf(q.t) >= 0); }) };
          if (!QUIZSETS[p.id].questions.length) { delete QUIZSETS[p.id]; return; }
          applied++;
        } else if (it.type === 'challenge') {
          if (!p.id || !p.q || !Array.isArray(p.o) || !p.o.length) return;
          var nc = { id: p.id, cid: String(it.id || ''), date: p.date || '', iso: p.iso || '', title: String(p.title || it.title || '').slice(0, 200),
            q: sanHTML(p.q), o: p.o.map(sanHTML), a: (typeof p.a === 'number' ? p.a : 0), exT: typeof p.exT === 'string' ? p.exT : '', exE: sanHTML(p.exE),
            sv: (typeof p.sv === 'string' && /^[A-Za-z0-9_-]{6,15}$/.test(p.sv)) ? p.sv : '',
            level: String(p.level || '').slice(0, 60), cat: String(p.cat || '').slice(0, 60) };
          var ci = CHALLENGES.findIndex(function (c) { return c.id === p.id; });
          if (ci >= 0) CHALLENGES[ci] = nc; else CHALLENGES.unshift(nc);
          applied++;
        } else if (it.type === 'home') {
          var ids = ['paths', 'challenge', 'tools', 'latest'];
          var hl = function (a) { return (Array.isArray(a) ? a : []).filter(function (x, i, ar) { return ids.indexOf(x) >= 0 && ar.indexOf(x) === i; }); };
          var ord = hl(p.order); ids.forEach(function (x) { if (ord.indexOf(x) < 0) ord.push(x); });
          var iids = ['manhag', 'leh', 'qudurat', 'test', 'book', 'lab', 'diagnostic', 'files'];
          var il = function (a) { return (Array.isArray(a) ? a : []).filter(function (x) { return iids.indexOf(x) >= 0; }); };
          HOMECFG = { order: ord, hide: hl(p.hide), soon: hl(p.soon), hideItems: il(p.hideItems), soonItems: il(p.soonItems) };
          applied++;
        } else if (it.type === 'file') {
          if (!it.id || !/^[A-Za-z0-9_-]{1,64}$/.test(String(it.id)) || typeof p.url !== 'string' || !/^https:\/\/[^ ]{1,300}$/.test(p.url)) return;
          var fcat = LIB_CATS.some(function (c) { return c.id === p.cat; }) ? p.cat : 'educational';
          var fobj = { id: 'cms-' + it.id, title: String(it.title || '').slice(0, 200), desc: String(p.desc || '').slice(0, 300), grade: String(p.grade || '').slice(0, 40), subject: String(p.subject || '').slice(0, 60), cat: fcat, url: p.url, added: '', allowDownload: p.allowDownload === true, book: String(p.book || '').slice(0, 80), order: Math.max(0, Math.min(999, parseInt(p.order, 10) || 0)) };
          var fidx = LIB_FILES.findIndex(function (x) { return x.id === fobj.id; });
          if (fidx >= 0) LIB_FILES[fidx] = fobj; else LIB_FILES.push(fobj);
          applied++;
        } else if (it.type === 'experiment') {
          if (!LAB.addCms(it, p)) return;
          SEARCH.push({ t: 'تجربة: ' + String(it.title || '').slice(0, 120) + ' — مختبر الرياضيات', u: '#/lab/x-' + it.id });
          applied++;
        } else if (it.type === 'thm') {
          if (typeof p.id !== 'string' || !/^[a-z0-9-]{1,40}$/.test(p.id)) return;
          if (!window.THEO || !THEO.models.some(function (x) { return x.id === p.id; })) return;
          // Duplicate precedence (explicit): the most recently UPDATED override wins;
          // ties break by created_at then item id — deterministic regardless of list order.
          var ukey = String(it.updated_at || '') + '|' + String(it.created_at || '') + '|' + String(it.id || '');
          if (!(p.id in THEO_META) || ukey >= (THEO_META_U[p.id] || '')) { THEO_META[p.id] = p; THEO_META_U[p.id] = ukey; }
          applied++;
        } else if (it.type === 'notice') {
          if (typeof p.text !== 'string' || !p.text.trim() || !it.id || !/^[A-Za-z0-9_-]{1,64}$/.test(String(it.id))) return;
          var nn = { id: String(it.id), t: esc(String(it.title || '').slice(0, 120)), x: esc(p.text.slice(0, 300)) };
          var ni = NOTICES.findIndex(function (x) { return x.id === nn.id; });
          if (ni >= 0) NOTICES[ni] = nn; else NOTICES.push(nn);
          applied++;
        } else if (it.type === 'book') {
          if (typeof p.t !== 'string' || !p.t.trim() || !it.id) return;
          var isPdf = typeof p.pdf === 'string' && /^https:\/\/[^ "'<>]{1,300}$/.test(p.pdf);
          if (!isPdf && (typeof p.p !== 'string' || !p.p.trim())) return;
          var bpg = { cid: String(it.id), ed: (typeof p.ed === 'string' && /^[0-9A-Za-z-]{1,24}$/.test(p.ed)) ? p.ed : '',
            ft: String(p.ft || '').trim(), t: esc(p.t.slice(0, 120)), p: esc(String(p.p || '').slice(0, 1500)),
            f: '<span dir="rtl">' + esc(String(p.ft || '').slice(0, 200)) + '</span>', ex: esc(String(p.ex || '').slice(0, 300)) };
          if (isPdf) {
            bpg.pc = Math.max(1, Math.min(2000, parseInt(p.pc, 10) || 0));
            if (!(parseInt(p.pc, 10) >= 1)) return;
            bpg.pdf = p.pdf;
          }
          if (Array.isArray(p.qs)) {
            var qsq = [];
            p.qs.slice(0, 20).forEach(function (q) {
              if (!q || typeof q.n !== 'string' || !q.n.trim()) return;
              var qo = { n: esc(q.n.trim().slice(0, 20)), s: typeof q.s === 'string' ? esc(q.s.slice(0, 600)) : '', sp: 0, v: '' };
              var spn = parseInt(q.sp, 10); if (isFinite(spn) && spn >= 1 && spn <= 5000) qo.sp = spn;
              if (typeof q.v === 'string' && /^[A-Za-z0-9_-]{6,15}$/.test(q.v)) qo.v = q.v;
              if (qo.s || qo.sp || qo.v) qsq.push(qo);
            });
            if (qsq.length) bpg.qs = qsq;
          }
          if (Array.isArray(p.xr)) {
            var xrq = [];
            p.xr.slice(0, 10).forEach(function (x) {
              if (!x || typeof x.q !== 'string' || !x.q.trim()) return;
              if (['mcq', 'tf', 'num', 'frac', 'fill'].indexOf(x.t) < 0) return;
              var xe = { t: x.t, q: esc(x.q.slice(0, 300)) };
              if (x.t === 'mcq') {
                if (!Array.isArray(x.o) || x.o.length < 2) return;
                xe.o = x.o.slice(0, 6).map(function (o) { return esc(String(o).slice(0, 120)); });
                xe.a = (typeof x.a === 'number' && x.a >= 0 && x.a < xe.o.length) ? x.a : 0;
              } else if (x.t === 'tf') { xe.a = x.a === 1 ? 1 : 0; }
              else {
                if (typeof x.ans !== 'string' || !x.ans.trim()) return;
                xe.ans = x.ans.slice(0, 60);
                if (x.t === 'num') xe.tol = Math.max(0, Math.min(100, parseFloat(x.tol) || 0));
                if (x.t === 'frac') xe.reduced = x.reduced === true;
              }
              xrq.push(xe);
            });
            if (xrq.length) bpg.xr = xrq;
          }
          if (typeof p.bk === 'string' && p.bk.trim()) {
            var bname = p.bk.trim().slice(0, 80), hh = 0;
            for (var hi = 0; hi < bname.length; hi++) hh = (hh * 31 + bname.charCodeAt(hi)) | 0;
            var bslug = (typeof p.bi === 'string' && /^[a-z0-9-]{1,24}$/.test(p.bi)) ? 'b-' + p.bi : 'k' + Math.abs(hh).toString(36);
            var bxo = BOOKS[bslug] || (BOOKS[bslug] = { name: bname, no: 1e9, pages: [] });
            bpg.o = Math.max(0, Math.min(999, parseInt(p.order, 10) || 0));
            if (bpg.o <= bxo.no) { bxo.no = bpg.o; bxo.name = bname; }
            var bxi = bxo.pages.findIndex(function (x) { return x.cid === bpg.cid; });
            if (bxi >= 0) bxo.pages[bxi] = bpg; else bxo.pages.push(bpg);
            bxo.pages.sort(function (x, y) { return x.o - y.o; });
            applied++;
            return;
          }
          var bi = BOOK.findIndex(function (x) { return x.cid === bpg.cid; });
          bpg.o = Math.max(0, Math.min(999, parseInt(p.order, 10) || 0));
          if (bi >= 0) BOOK[bi] = bpg; else BOOK.push(bpg);
          var bcms = BOOK.filter(function (x) { return x.cid; }).sort(function (x, y) { return x.o - y.o; });
          var bsmp = BOOK.filter(function (x) { return !x.cid; });
          BOOK.length = 0; bsmp.concat(bcms).forEach(function (x) { BOOK.push(x); });
          applied++;
        } else if (it.type === 'section') {
          if (p.track === 'qudurat' || p.track === 'leh') {
            var t = DATA[p.track];
            if (!p.title || t.groups.some(function (gr) { return gr.title === p.title; })) return;
            t.groups.push({ title: String(p.title).slice(0, 120), skills: Array.isArray(p.skills) ? p.skills.slice(0, 60).map(String) : [] });
            applied++;
          } else if (p.id && p.title && /^[a-z0-9_-]{1,24}$/.test(p.id) && !gradeOf(p.id)) {
            DATA.grades.push({ id: p.id, title: String(p.title).slice(0, 120), lessons: [] });
            applied++;
          }
        } else if (it.type === 'unit') {
          var gu = gradeOf(p.g);
          if (!gu || typeof p.uid !== 'string' || !/^[a-z0-9_-]{1,24}$/.test(p.uid) || typeof p.title !== 'string' || !p.title.trim()) return;
          gu._units = gu._units || {};
          var uu = gu._units[p.uid] || (gu._units[p.uid] = { ord: 0 });
          uu.title = p.title.trim().slice(0, 120);
          var uo = parseInt(p.ord, 10); if (uo >= 1 && uo <= 999) uu.ord = uo;
          applied++;
        } else if (it.type === 'grade') {
          if (typeof p.id !== 'string' || !/^[a-z0-9_-]{1,24}$/.test(p.id) || typeof p.title !== 'string' || !p.title.trim()) return 0;
          var ge = gradeOf(p.id);
          if (!ge) { DATA.grades.push({ id: p.id, title: p.title.trim().slice(0, 120), lessons: [] }); }
          else { ge.title = p.title.trim().slice(0, 120); }
          applied++;
          return 1;
        } else if (it.type === 'stage') {
          if (typeof p.sid !== 'string' || !/^[a-z0-9_-]{1,24}$/.test(p.sid) || typeof p.title !== 'string' || !p.title.trim()) return 0;
          DATA._stages = DATA._stages || {};
          var sg = DATA._stages[p.sid] || (DATA._stages[p.sid] = {});
          sg.title = p.title.trim().slice(0, 120);
          sg.ord = (typeof p.ord === 'number' && p.ord >= 0 && p.ord <= 99) ? p.ord : 99;
          if (Array.isArray(p.grades)) sg.grades = p.grades.filter(function (x) { return typeof x === 'string' && !!gradeOf(x); }).slice(0, 20);
          applied++;
          return 1;
        } else if (it.type === 'skill') {
          var gs = gradeOf(p.g);
          if (!gs || typeof p.skill !== 'string' || !p.skill.trim()) return;
          var ls = (typeof p.li === 'number') ? gs.lessons[p.li] : gs.lessons.find(function (x) { return x.title === p.lesson; });
          if (!ls || ls._gone) return;
          ls.skills = Array.isArray(ls.skills) ? ls.skills : [];
          var sv = p.skill.trim().slice(0, 80);
          var six = ls.skills.indexOf(sv);
          if (p.remove === true) { if (six >= 0) { ls.skills.splice(six, 1); applied++; } return; }
          if (six < 0 && ls.skills.length < 20) { ls.skills.push(sv); applied++; }
        } else if (it.type === 'term') {
          var gtm = gradeOf(p.g);
          if (!gtm || typeof p.tid !== 'string' || !/^[a-z0-9_-]{1,24}$/.test(p.tid) || typeof p.title !== 'string' || !p.title.trim()) return;
          gtm._terms = gtm._terms || Object.create(null); // null prototype: reserved ids (__proto__, constructor) are plain own keys, never inherited
          var tm = gtm._terms[p.tid] || (gtm._terms[p.tid] = { ord: 0 });
          tm.title = p.title.trim().slice(0, 120);
          var tmo = parseInt(p.ord, 10); tm.ord = (tmo >= 1 && tmo <= 999) ? tmo : 0;
          tm.hide = p.hide === true;
          applied++;
        }
      } catch (e) { /* one bad item never breaks the app */ }
    });
    if (window.THEO && THEO.applyMeta && (Object.keys(THEO_META).length || THEO_META_LIVE)) { THEO.applyMeta(THEO_META); THEO_META_LIVE = true; }
    return applied;
  }
  function metaOf(p) {
    var m = p && p.meta; if (!m || typeof m !== 'object') return null;
    var o = {};
    if (typeof m.desc === 'string' && m.desc.trim()) o.d = m.desc.trim().slice(0, 500);
    if (Array.isArray(m.tags)) o.tags = m.tags.filter(function (x) { return typeof x === 'string' && x.trim(); }).slice(0, 10).map(function (x) { return x.trim().slice(0, 30); });
    if (['سهل', 'متوسط', 'صعب'].indexOf(m.level) >= 0) o.level = m.level;
    return (o.d || (o.tags && o.tags.length) || o.level) ? o : null;
  }
  function metaKeys(o) { return o ? ((o.d || '') + ' ' + (o.tags || []).join(' ')) : ''; }
  function currentRouteGone() {
    try {
      var m = (location.hash || '').match(/^#\/g\/([^/]+)\/l\/(\d+)(?:\/v\/(\d+))?/);
      if (!m) return false;
      var g = gradeOf(m[1]); if (!g) return false;
      var l = g.lessons[+m[2]]; if (!l) return false;
      if (l._gone) return true;
      if (m[3] != null) { var v = l.videos[+m[3]]; return !!v && !!v._gone; }
      return false;
    } catch (e) { return false; }
  }
  function safeToRerender() {
    try {
      if (typeof qState !== 'undefined' && qState && !qState.done) return false; // quiz in progress
      if (document.querySelector('#app iframe')) return false; // video player open
      var ae = document.activeElement;
      if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.tagName === 'SELECT')) return false; // form/search in use
    } catch (e) { return false; }
    return true;
  }
  var __fsR; window.__feedSettled = new Promise(function (r) { __fsR = r; });
  var ac = ('AbortController' in window) ? new AbortController() : null;
  var to = setTimeout(function () { if (ac) ac.abort(); }, TIMEOUT_MS);
  fetch(REMOTE, ac ? { signal: ac.signal, cache: 'no-store' } : { cache: 'no-store' })
    .then(function (r) { if (!r.ok) throw new Error('http'); return r.json(); })
    .then(function (d) {
      clearTimeout(to);
      if (!d || !Array.isArray(d.items) || !d.items.length) { window.__qRemote = (d && Array.isArray(d.items)) ? 'ok' : 'fail'; qPendingReroute(); return; } // empty never wipes anything
      window.__qRemote = 'ok';
      var applied = mergeItems(d.items);
      var alreadyRouted = __initialRouteDone;
      if (window.__resolveInitialRoute) window.__resolveInitialRoute(); // gated first paint renders merged content
      // A tombstoned deep target must never keep playing: force re-render when the
      // current route's entity was withdrawn, even over the player-iframe guard.
      if (applied > 0 && alreadyRouted && (currentRouteGone() || safeToRerender())) route();
      qPendingReroute();
    })
    .catch(function () { clearTimeout(to); window.__qRemote = 'fail'; qPendingReroute(); if (window.__resolveInitialRoute) window.__resolveInitialRoute(); /* bundled content stands */ })
    .then(function () { __fsR(); /* settled: merged, empty, or failed — preview overlay runs only after this */ });

  /* ===== Draft preview (owner-session only, postMessage handoff, read-only) =====
     The admin preview page (session-authed on the worker) embeds the app at
     #/preview-embed and postMessages ONE saved item. The item is retained on
     arrival, then overlaid EXACTLY ONCE after the public feed settles, so a
     late feed merge can never wipe or reorder the previewed content (each
     merge reinitializes theorem metadata). Render is confirmed before ack.
     localStorage is quarantined to an in-memory overlay for the whole preview,
     so playback/history/bookmark writes never persist. */
  previewBoot();
  function previewBoot() {
    if (window.__pvBoot) return; window.__pvBoot = true;
    if (!/^#\/preview-embed\/?$/.test(location.hash || '')) return;
    var ORIGIN = 'https://secureadmin.mrsaad70541.workers.dev';
    var pvActive = false, pvTarget = null, pvScope = null, pvBar = null, readyTimer = null;
    // Faithful in-memory SNAPSHOT of real storage: every Storage method operates on the
    // snapshot only, so update/remove/clear of EXISTING keys behave exactly like real
    // storage while never touching it. Installation is verified by a live probe; if the
    // platform refuses, the preview FAILS CLOSED (no merge, no render, no ready).
    function quarantineStorage() {
      try {
        var real = window.localStorage;
        var snap = new Map();
        for (var i = 0; i < real.length; i++) { var k0 = real.key(i); if (k0 !== null) snap.set(k0, real.getItem(k0)); }
        var shim = {
          getItem: function (k) { k = String(k); return snap.has(k) ? snap.get(k) : null; },
          setItem: function (k, v) { snap.set(String(k), String(v)); },
          removeItem: function (k) { snap.delete(String(k)); },
          clear: function () { snap.clear(); },
          key: function (i) { var ks = Array.from(snap.keys()); return (i >= 0 && i < ks.length) ? ks[i] : null; },
          get length() { return snap.size; }
        };
        Object.defineProperty(window, 'localStorage', { configurable: true, get: function () { return shim; } });
        var probe = 'saad.pvprobe.' + Date.now();
        var before = real.getItem(probe);
        window.localStorage.setItem(probe, '1');
        var okShim = window.localStorage === shim && window.localStorage.getItem(probe) === '1' && real.getItem(probe) === before;
        window.localStorage.removeItem(probe);
        return !!okShim;
      } catch (e) { return false; }
    }
    function applySpacing() {
      if (!pvBar) return;
      var h = pvBar.offsetHeight || 48;
      var tb = document.getElementById('tabbar');
      var th = tb ? tb.offsetHeight : 0;
      if (tb) tb.style.bottom = h + 'px'; // keep bottom navigation reachable above the banner
      document.body.style.paddingBottom = (h + th) + 'px'; // content clears BOTH nav and banner
    }
    function showBanner(txt, bad) {
      var old = document.getElementById('pv-bar'); if (old) old.remove();
      var d = document.createElement('div');
      d.id = 'pv-bar'; d.setAttribute('dir', 'rtl');
      d.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:9999;background:' + (bad ? '#7f1d1d' : '#1b365d') + ';color:#fff;padding:10px 14px;font-size:14px;display:flex;justify-content:space-between;align-items:center;box-shadow:0 -2px 10px rgba(0,0,0,.25)';
      var s = document.createElement('span'); s.textContent = txt; d.appendChild(s);
      var b = document.createElement('button'); b.textContent = 'إنهاء المعاينة';
      b.style.cssText = 'background:#e8b23a;color:#1a1206;border:0;border-radius:8px;padding:6px 12px;font-weight:700;cursor:pointer;flex:none';
      b.onclick = function () { location.hash = '#/'; };
      d.appendChild(b); document.body.appendChild(d);
      pvBar = d; applySpacing();
    }
    window.addEventListener('resize', applySpacing);
    if (!quarantineStorage()) { // fail closed: never run an unisolated preview
      showBanner('تعذّر عزل التخزين المحلي — أُلغيت المعاينة حمايةً لبيانات هذا الجهاز.', true);
      return;
    }
    // Mirrors the worker's public-visibility rule exactly: status alone is NOT visibility.
    function visOf(it) {
      var st = String(it.status || ''), pa = it.publish_at ? Date.parse(it.publish_at) : NaN, now = Date.now();
      if (st === 'published') return (isNaN(pa) || pa <= now) ? 'now' : 'future';
      if (st === 'scheduled') return (!isNaN(pa) && pa <= now) ? 'now' : 'future';
      return 'never';
    }
    function fmtWhen(it) { // instant rendered in the ACTUAL publish timezone, labeled
      var t = it.publish_at ? Date.parse(it.publish_at) : NaN;
      if (isNaN(t)) return '';
      var tz = (typeof it.publish_tz === 'string' && it.publish_tz) || 'UTC';
      try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); } catch (e) { tz = 'UTC'; }
      try {
        return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(t)) + ' (' + tz + ')';
      } catch (e) { return new Date(t).toISOString().slice(0, 16).replace('T', ' ') + ' (UTC)'; }
    }
    var STATUS_WORD = { draft: 'مسودة', scheduled: 'مجدول', hidden: 'مخفي', archived: 'مؤرشف', published: 'منشور' };
    function truthText(it, applied) {
      var st = String(it.status || ''), vis = visOf(it);
      var when = fmtWhen(it);
      var t;
      if (it.type === 'home') t = 'معاينة إعدادات الصفحة الرئيسية — تُعرض الرئيسية بهذه الإعدادات فقط';
      else if (vis === 'now') t = (st === 'scheduled') ? 'هذا العنصر «مجدول» وحان موعده — ظاهر للطلاب الآن' : 'هذا العنصر منشور وظاهر للطلاب الآن — تعرض المعاينة نسخته المحفوظة';
      else if (vis === 'future') t = (st === 'published' ? 'منشور لكنه لا يظهر للطلاب قبل ' : '«مجدول» — يظهر للطلاب في ') + (when || 'موعد لاحق');
      else t = 'معاينة قبل النشر — هذا العنصر «' + (STATUS_WORD[st] || st) + '» ولا يراه الطلاب';
      if (it.type !== 'home' && applied === 0) t += ' — تعذّر دمجه في العرض';
      return t;
    }
    // Runs AFTER mergeItems, so it routes through the app's own link builders
    // (lHash/vHash prefer stable lid/vid over positional indexes).
    function targetOf(it) {
      var p = payloadOf(it); if (!p) return '#/';
      if (it.type === 'thm' && typeof p.id === 'string') return '#/theorem/' + p.id;
      var k = String(p.bundled || '').split(':');
      if (k[0] === 'video' && k.length === 4) {
        var gb = gradeOf(k[1]); if (!gb) return '#/';
        var lb = gb.lessons[+k[2]]; if (!lb || lb._gone) return '#/';
        if (!lb.videos[+k[3]] || lb.videos[+k[3]]._gone) return '#/';
        return vHash(gb, +k[2], +k[3]);
      }
      if (k[0] === 'lesson' && k.length === 3) {
        var gl = gradeOf(k[1]); if (!gl) return '#/';
        if (!gl.lessons[+k[2]] || gl.lessons[+k[2]]._gone) return '#/';
        return lHash(gl, +k[2]);
      }
      if (it.type === 'experiment') return '#/lab/x-' + it.id;
      if (it.type === 'video' && p.g) {
        var g = gradeOf(p.g); if (!g) return '#/';
        var li = (typeof p.li === 'number') ? p.li : g.lessons.findIndex(function (x) { return x.title === p.lesson; });
        var l = g.lessons[li]; if (!l) return '#/';
        var vi = l.videos.findIndex(function (v) { return v.yt === p.yt; });
        return vi >= 0 ? vHash(g, li, vi) : lHash(g, li);
      }
      if (it.type === 'lesson' && p.g) {
        var g2 = gradeOf(p.g); if (!g2) return '#/';
        var li2 = g2.lessons.findIndex(function (x) { return x.title === p.title; });
        if (li2 < 0) li2 = g2.lessons.length - 1;
        return lHash(g2, Math.max(0, li2));
      }
      if (it.type === 'quiz' && p.id && QUIZSETS[p.id]) return '#/test/' + p.id;
      if (it.type === 'file') return '#/files/' + (LIB_CATS.some(function (c) { return c.id === p.cat; }) ? p.cat : 'educational');
      if (it.type === 'book') {
        // First page of THIS item in the real route the app would use (named book -> #/bk/<slug>[/<ed>]/<n>; legacy -> #/book/<n>),
        // counting PDF items as one page per PDF page like curPages(). Falls back to the book home when not found.
        var span = function (x) { return (x.pdf && x.pc > 0) ? x.pc : 1; };
        if (typeof p.bk === 'string' && p.bk.trim()) {
          var pbn = p.bk.trim().slice(0, 80), ph = 0;
          for (var pj = 0; pj < pbn.length; pj++) ph = (ph * 31 + pbn.charCodeAt(pj)) | 0;
          var pslug = (typeof p.bi === 'string' && /^[a-z0-9-]{1,24}$/.test(p.bi)) ? 'b-' + p.bi : 'k' + Math.abs(ph).toString(36);
          var pbk = BOOKS[pslug], ped = (typeof p.ed === 'string' && /^[0-9A-Za-z-]{1,24}$/.test(p.ed)) ? p.ed : '';
          if (!pbk) return '#/book';
          var pn = 1, pfound = false;
          pbk.pages.forEach(function (x) { if (pfound || (x.ed || '') !== ped) return; if (x.cid === String(it.id)) pfound = true; else pn += span(x); });
          return '#/bk/' + pslug + (ped ? '/' + ped : '') + '/' + (pfound ? pn : 1);
        }
        var ln = 1, lfound = false;
        BOOK.forEach(function (x) { if (lfound) return; if (x.cid === String(it.id)) lfound = true; else ln += span(x); });
        return lfound ? '#/book/' + ln : '#/book';
      }
      if (it.type === 'section') {
        if ((p.track === 'qudurat' || p.track === 'leh') && DATA[p.track]) {
          var gi = DATA[p.track].groups.findIndex(function (gr) { return gr.title === p.title; });
          if (gi >= 0) return '#/t/' + p.track + '/c/' + gi;
        }
        if (p.id && gradeOf(p.id)) return '#/g/' + p.id;
        return '#/';
      }
      if ((it.type === 'unit' || it.type === 'skill') && p.g) return '#/g/' + p.g;
      return '#/';
    }
    // Render proof: the ack reports the ACTUAL rendered outcome, never elapsed time.
    // A matching hash alone is not proof — the same route can render an
    // unavailable/placeholder state or a different model.
    var UNAVAIL_RE = /غير متاح|غير موجود|تعذّر تحميل|تعذر العثور/;
    function markerOf(it) { // model-identity text that MUST be in the rendered target
      var p = payloadOf(it) || {};
      var m = p.title || p.n || p.text || p.desc || p.t || p.q || (p.questions && p.questions[0] && p.questions[0].q) || '';
      return (typeof m === 'string' ? m.trim() : '').slice(0, 60);
    }
    function renderOutcome(it) { // 'rendered' | 'unavailable' | 'missing' | 'pending'
      if (location.hash !== pvTarget) return 'pending';
      var appEl = document.getElementById('app');
      var txt = appEl ? (appEl.innerText || '') : '';
      if (UNAVAIL_RE.test(txt)) return 'unavailable';
      var m = markerOf(it);
      if (m === '') return txt.length > 40 ? 'rendered' : 'pending'; // home/settings: page rendered at all
      return txt.indexOf(m) !== -1 ? 'rendered' : 'pending';
    }
    window.addEventListener('hashchange', function () {
      // Exit = full state reset. Paging inside the previewed book (same book route prefix, numeric page only) is NOT an exit;
      // any other route change (another book/edition, home, a different section) still resets.
      var pvIn = pvScope && location.hash.indexOf(pvScope) === 0 && /^(?:[0-9A-Za-z-]{1,24}\/)?\d{1,4}(\?.*)?$/.test(location.hash.slice(pvScope.length));
      if (pvActive && pvTarget && location.hash !== pvTarget && !pvIn) location.reload();
    });
    window.addEventListener('message', function (e) {
      if (e.origin !== ORIGIN || e.source !== window.parent || pvActive) return;
      var it = e.data && e.data.saadPreview;
      if (!it || typeof it !== 'object' || typeof it.id !== 'string' || typeof it.type !== 'string') return;
      pvActive = true; if (readyTimer) { clearInterval(readyTimer); readyTimer = null; } window.__pvOn = true; // reader links from this preview open the reader in owner-preview mode (?pv=1)
      var apply = function () { // exactly once, after the public feed settles
        var vis = visOf(it);
        var applied = 0;
        try { applied = mergeItems([Object.assign({}, it, { status: 'published' })]); } catch (err) { applied = 0; } // in-memory copy only; source status preserved in `it`
        if (vis !== 'now' && typeof window.shareLink === 'function') {
          window.shareLink = function () { if (typeof toast === 'function') toast('المشاركة متاحة بعد نشر العنصر'); }; // no misleading draft share links
        }
        showBanner(truthText(it, applied), false);
        pvTarget = targetOf(it);
        var pvm = /^(#\/book\/|#\/bk\/[^\/]+\/)(?:[0-9A-Za-z-]{1,24}\/)?\d{1,4}$/.exec(pvTarget);
        pvScope = pvm ? pvm[1] : null;
        location.hash = pvTarget;
        var pvTries = 0;
        var pvIv = setInterval(function () { // poll the ROUTER'S DOM RESULT; the wait is not the proof
          pvTries++;
          var oc = renderOutcome(it);
          if (oc === 'pending' && pvTries <= 40) return; // ~5s ceiling for slow devices
          clearInterval(pvIv);
          var rendered = applied > 0 && oc === 'rendered';
          try { window.parent.postMessage({ saadPreviewAck: { id: it.id, applied: applied, rendered: rendered, outcome: oc, target: pvTarget } }, ORIGIN); } catch (e2) {}
        }, 120);
      };
      if (window.__feedSettled) window.__feedSettled.then(apply); else apply();
    });
    if (window.parent !== window) {
      var posts = 0;
      var postReady = function () { try { window.parent.postMessage({ saadPreviewReady: true }, ORIGIN); } catch (e) {} };
      postReady();
      readyTimer = setInterval(function () {
        if (pvActive || ++posts > 20) {
          clearInterval(readyTimer); readyTimer = null;
          if (!pvActive) showBanner('تعذّر استلام بيانات المعاينة من لوحة التحكم.', true);
          return;
        }
        postReady();
      }, 750); // keep announcing readiness until the parent answers (covers slow API/feed races)
    } else {
      showBanner('صفحة المعاينة تُفتح من لوحة التحكم فقط.', true);
    }
  }
})();

