/* DORMANT stats sender (local prep only, not referenced by index.html, not deployed).
   Does nothing unless window.SAAD_STATS = { url: 'https://.../api/stats/event' } is set before it loads.
   Sends only {m, k} with m in the worker's METRICS list and k from fixed buckets or published content ids.
   No user id, no cookie, no localStorage, no URL, no free text. Simple CORS request (text/plain) so no preflight. */
(function () {
  var C = window.SAAD_STATS;
  if (!C || typeof C.url !== 'string' || C.url.indexOf('https://') !== 0 && !C.allowLocal) return;
  var sent = {}, N = 0, MAX = 40;
  function send(m, k) {
    if (N >= MAX) return; N++;
    try { fetch(C.url, { method: 'POST', body: JSON.stringify({ m: m, k: k }), headers: { 'Content-Type': 'text/plain' }, keepalive: true, credentials: 'omit', mode: 'cors' }).catch(function () {}); } catch (e) {}
  }
  function once(m, k) { var s = m + '|' + k; if (sent[s]) return; sent[s] = 1; send(m, k); }
  /* source category of the inbound referrer, once per page load */
  (function () {
    var r = document.referrer, c = 'direct';
    if (r) { try { var h = new URL(r); if (h.origin === location.origin) c = 'internal'; else if (/(^|\.)(google|bing|duckduckgo|yahoo|yandex)\./i.test(h.hostname)) c = 'search'; else if (/(^|\.)(facebook|fb|instagram|t\.co|twitter|x|whatsapp|wa\.me|telegram|t\.me|youtube|tiktok)(\.|$)/i.test(h.hostname)) c = 'social'; else c = 'other'; } catch (e) { c = 'other'; } }
    once('source', c);
  })();
  /* js errors: error constructor name only, never the message or stack */
  var ET = ['Error', 'TypeError', 'RangeError', 'ReferenceError', 'SyntaxError', 'NetworkError'];
  window.addEventListener('error', function (ev) { var n = ev && ev.error && ev.error.name; send('js_error', ET.indexOf(n) >= 0 ? n : 'Error'); });
  /* performance: only coarse good / needs-improvement / poor buckets */
  function bucket(v, g, p) { return v <= g ? 'good' : (v <= p ? 'ni' : 'poor'); }
  try {
    var lcp = 0, cls = 0, inp = 0;
    new PerformanceObserver(function (l) { l.getEntries().forEach(function (e) { lcp = e.startTime; }); }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver(function (l) { l.getEntries().forEach(function (e) { if (!e.hadRecentInput) cls += e.value; }); }).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver(function (l) { l.getEntries().forEach(function (e) { if (e.interactionId && e.duration > inp) inp = e.duration; }); }).observe({ type: 'event', durationThreshold: 16, buffered: true });
    var done = false;
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState !== 'hidden' || done) return; done = true;
      if (lcp) once('perf', 'lcp:' + bucket(lcp, 2500, 4000));
      once('perf', 'cls:' + bucket(cls, 0.1, 0.25));
      if (inp) once('perf', 'inp:' + bucket(inp, 200, 500));
    });
  } catch (e) {}
  /* search: length bucket of the query only, never the text */
  var st; window.SAAD_STATS_SEARCH = function (q) { var n = String(q || '').trim().length; clearTimeout(st); if (!n) return; st = setTimeout(function () { send('search', n <= 2 ? '1-2' : n <= 5 ? '3-5' : n <= 10 ? '6-10' : '11+'); }, 1500); };
  /* content events: caller passes a published content key (the worker rejects anything else) */
  window.SAAD_STATS_EVENT = function (m, k) { if (['visit', 'share', 'quiz_done', 'q_wrong', 'lesson_done'].indexOf(m) >= 0 && typeof k === 'string' && k.length < 80) send(m, k); };
})();
