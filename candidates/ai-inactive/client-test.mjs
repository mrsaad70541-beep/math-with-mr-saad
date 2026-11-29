import { createRequire } from 'module'; import fs from 'fs';
const require = createRequire(process.cwd() + '/'); const puppeteer = require('puppeteer-core');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const JS = fs.readFileSync(process.env.AI_JS || './ai.js', 'utf8'); const APP = 'https://app.test', API = 'https://ai.test/api/ai/ask';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--headless=new'] });
async function run(cfg, mode) {
  const p = await b.newPage(); await p.setRequestInterception(true); const reqs = []; let hits = 0;
  p.on('request', (r) => { const u = r.url();
    if (u.startsWith(API)) { hits++; reqs.push({ body: r.postData(), cred: r.headers().cookie, ct: r.headers()['content-type'] });
      if (mode === 'hang') return; const m = { ok: [200, { a: 'الجواب: س = 3' }], evil: [200, { a: '<img src=x onerror="window.__pwn=1"><b>x</b>' }], cap: [429, { error: 'budget' }], pii: [422, { error: 'personal' }], down: [502, { error: 'unavailable' }] }[mode] || [200, { a: 'x' }];
      return r.respond({ status: m[0], headers: { 'access-control-allow-origin': APP, 'content-type': 'application/json' }, body: JSON.stringify(m[1]) }); }
    if (u === APP + '/') return r.respond({ status: 200, contentType: 'text/html', body: '<html><body><div id="page">p</div></body></html>' });
    return r.abort(); });
  await p.goto(APP + '/'); await p.evaluate((c, js) => { if (c) window.SAAD_AI = c; (0, eval)(js); }, cfg, JS); return { p, reqs, hits: () => hits };
}
const CFG = { url: API, notice: 'تنبيه تجريبي للاختبار فقط' };
// inert cases
for (const [n, c] of [['no config', null], ['http url', { url: 'http://ai.test/x', notice: 'n' }], ['no notice', { url: API }], ['blank notice', { url: API, notice: '  ' }]]) { const { p } = await run(c, 'ok'); ok(await p.evaluate(() => typeof window.SAAD_AI_OPEN) === 'undefined', 'inert: ' + n); await p.close(); }
// normal flow
let { p, reqs } = await run(CFG, 'ok'); await p.evaluate(() => window.SAAD_AI_OPEN());
ok(await p.evaluate(() => !!document.getElementById('saad-ai') && document.getElementById('saad-ai-notice').textContent === 'تنبيه تجريبي للاختبار فقط'), 'dialog opens and shows the owner notice verbatim');
ok(await p.evaluate(() => document.getElementById('saad-ai-send').disabled), 'send disabled before consent and text');
await p.type('#saad-ai-q', 'كيف أحل 2س+3=9؟'); ok(await p.evaluate(() => document.getElementById('saad-ai-send').disabled), 'send still disabled without the consent tick');
await p.click('#saad-ai-consent'); ok(await p.evaluate(() => !document.getElementById('saad-ai-send').disabled), 'send enabled after consent + text');
const ls0 = await p.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length);
await p.click('#saad-ai-send'); await sleep(500);
ok(reqs.length === 1 && Object.keys(JSON.parse(reqs[0].body)).join() === 'q' && JSON.parse(reqs[0].body).q === 'كيف أحل 2س+3=9؟', 'payload is exactly {q}');
ok(!reqs[0].cred && reqs[0].ct === 'text/plain', 'no cookies, simple text/plain request');
ok(await p.evaluate(() => document.getElementById('saad-ai-out').textContent) === 'الجواب: س = 3', 'answer shown');
ok(await p.evaluate((n) => localStorage.length + sessionStorage.length + document.cookie.length === n, ls0), 'nothing written to localStorage, sessionStorage or cookies');
ok(await p.evaluate(async () => (await indexedDB.databases()).length === 0), 'no IndexedDB');
await p.keyboard.press('Escape'); ok(await p.evaluate(() => !document.getElementById('saad-ai')), 'Esc closes and removes the dialog (question and answer gone from the DOM)'); await p.close();
// maxlength
({ p } = await run(CFG, 'ok')); await p.evaluate(() => window.SAAD_AI_OPEN()); await p.evaluate(() => { const t = document.getElementById('saad-ai-q'); t.value = 'ا'.repeat(520); t.dispatchEvent(new Event('input')); });
ok(await p.evaluate(() => document.getElementById('saad-ai-q').maxLength) === 500, 'textarea maxlength 500'); await p.close();
// XSS
({ p } = await run(CFG, 'evil')); await p.evaluate(() => window.SAAD_AI_OPEN()); await p.type('#saad-ai-q', 'x'); await p.click('#saad-ai-consent'); await p.click('#saad-ai-send'); await sleep(500);
ok(await p.evaluate(() => window.__pwn === undefined && document.querySelectorAll('#saad-ai-out img, #saad-ai-out b').length === 0 && document.getElementById('saad-ai-out').textContent.includes('<img')), 'hostile answer is shown as text, not parsed as HTML'); await p.close();
// error mapping
for (const [m, re] of [['cap', /الحد اليومي|للحد اليومي/], ['pii', /بيانات شخصية/], ['down', /غير متاح/]]) { ({ p } = await run(CFG, m)); await p.evaluate(() => window.SAAD_AI_OPEN()); await p.type('#saad-ai-q', 'x'); await p.click('#saad-ai-consent'); await p.click('#saad-ai-send'); await sleep(500); const tx = await p.evaluate(() => document.getElementById('saad-ai-out').textContent); ok(re.test(tx), 'status ' + m + ' gives its own plain message' + (re.test(tx) ? '' : ' GOT: ' + tx)); await p.close(); }
// timeout + single flight
({ p, reqs } = await run({ ...CFG, timeoutMs: 800 }, 'hang')); await p.evaluate(() => window.SAAD_AI_OPEN()); await p.type('#saad-ai-q', 'x'); await p.click('#saad-ai-consent'); await p.click('#saad-ai-send');
ok(await p.evaluate(() => document.getElementById('saad-ai-send').disabled), 'send disabled while a request is in flight'); await sleep(1500);
ok(reqs.length === 1 && /غير متاح/.test(await p.evaluate(() => document.getElementById('saad-ai-out').textContent)), 'timeout after the limit gives the unavailable message, one request only');
ok(await p.evaluate(() => !document.getElementById('saad-ai-send').disabled), 'send usable again after timeout'); await p.close();
await b.close(); console.log(fails ? 'FAILS ' + fails : 'ALL PASS');
