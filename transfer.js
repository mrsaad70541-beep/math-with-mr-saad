/* Progress transfer: save local progress to a file and restore it on another device, merging.
   Local only: nothing is sent anywhere. The file is untrusted input, so every value is validated against a strict
   whitelist before it can reach localStorage (the app renders some of these values into HTML). */
(function (root) {
  'use strict';
  var MAX_BYTES = 262144, APP = 'saad-progress', VER = 1;
  var KEYS = { saved: 'saad.saved.v1', last: 'saad.last.v1', vpos: 'saad.vpos.v1', quizbest: 'saad.quizbest.v1', ach: 'saad.ach.v1', plan: 'saad.plan.v1', chhist: 'saad.chhist.v1' };
  var BAD = { '__proto__': 1, constructor: 1, prototype: 1 };
  var URL_RE = /^#\/[A-Za-z0-9_\/.\-]{1,120}$/, YT_RE = /^[A-Za-z0-9_-]{6,15}$/, ID_RE = /^[a-z0-9_-]{1,30}$/, ISO_RE = /^\d{4}-\d{2}-\d{2}(T[0-9:.]{1,14}Z?)?$/;
  var isObj = function (o) { return o && typeof o === 'object' && !Array.isArray(o); };
  var str = function (s, n) { return typeof s === 'string' && s.length > 0 && s.length <= n; };
  var own = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  function cleanSaved(a) { var out = [], seen = {}; if (!Array.isArray(a)) return out; a.forEach(function (x) { if (out.length < 500 && isObj(x) && typeof x.u === 'string' && URL_RE.test(x.u) && str(x.t, 200) && !own(seen, x.u)) { seen[x.u] = 1; out.push({ u: x.u, t: x.t }); } }); return out; }
  function cleanLast(o) { return isObj(o) && typeof o.u === 'string' && URL_RE.test(o.u) && str(o.t, 200) ? { u: o.u, t: o.t } : null; }
  function cleanVpos(o) { var out = {}; if (!isObj(o)) return out; Object.keys(o).slice(0, 2000).forEach(function (k) { var v = o[k]; if (!BAD[k] && YT_RE.test(k) && isObj(v) && Number.isInteger(v.t) && v.t >= 5 && v.t <= 86400 && Number.isInteger(v.at) && v.at > 0 && v.at < 4e12) out[k] = { t: v.t, at: v.at }; }); return out; }
  function cleanBest(o) { var out = {}; if (!isObj(o)) return out; Object.keys(o).slice(0, 500).forEach(function (k) { var v = o[k]; if (!BAD[k] && str(k, 120) && typeof v === 'number' && isFinite(v) && v >= 0 && v <= 1000) out[k] = v; }); return out; }
  function cleanAch(o) { var out = {}; if (!isObj(o)) return out; Object.keys(o).slice(0, 100).forEach(function (k) { var v = o[k]; if (!BAD[k] && ID_RE.test(k) && typeof v === 'string' && ISO_RE.test(v)) out[k] = v; }); return out; }
  function cleanPlan(o) { var out = {}; if (!isObj(o)) return out; Object.keys(o).slice(0, 500).forEach(function (k) { if (!BAD[k] && str(k, 120) && typeof o[k] === 'boolean') out[k] = o[k]; }); return out; }
  function cleanChh(a) { var out = [], seen = {}; if (!Array.isArray(a)) return out; a.forEach(function (x) { if (out.length < 60 && isObj(x) && str(x.iso, 30) && ISO_RE.test(x.iso) && typeof x.d === 'string' && x.d.length <= 30 && typeof x.ok === 'boolean' && !own(seen, x.iso)) { seen[x.iso] = 1; out.push({ iso: x.iso, d: x.d, ok: x.ok }); } }); return out; }
  var CLEAN = { saved: cleanSaved, last: cleanLast, vpos: cleanVpos, quizbest: cleanBest, ach: cleanAch, plan: cleanPlan, chhist: cleanChh };
  function parseLS(raw, d) { try { var v = JSON.parse(raw); return v == null ? d : v; } catch (e) { return d; } }
  /* read(key) returns the raw localStorage string or null. Returns the file text. */
  function exportText(read, nowIso) {
    var data = {};
    Object.keys(KEYS).forEach(function (n) { var c = CLEAN[n](parseLS(read(KEYS[n]), null)); if (c && (Array.isArray(c) ? c.length : Object.keys(c).length)) data[n] = c; });
    return JSON.stringify({ app: APP, v: VER, saved_at: nowIso || new Date().toISOString(), data: data });
  }
  /* Returns {ok, error?, merged?: {storageKey: jsonString}, summary?: {name: {added, total}}}. Never throws. */
  function importMerge(text, read) {
    if (typeof text !== 'string' || text.length === 0 || text.length > MAX_BYTES) return { ok: false, error: 'size' };
    var f; try { f = JSON.parse(text); } catch (e) { return { ok: false, error: 'json' }; }
    if (!isObj(f) || f.app !== APP || f.v !== VER || !isObj(f.data)) return { ok: false, error: 'format' };
    var merged = {}, summary = {};
    Object.keys(KEYS).forEach(function (n) {
      if (!own(f.data, n)) return;
      var inc = CLEAN[n](f.data[n]), loc = CLEAN[n](parseLS(read(KEYS[n]), null)), out, added = 0;
      if (n === 'saved') { out = loc.slice(); var s = {}; loc.forEach(function (x) { s[x.u] = 1; }); inc.forEach(function (x) { if (out.length < 500 && !own(s, x.u)) { s[x.u] = 1; out.push(x); added++; } }); }
      else if (n === 'chhist') { out = loc.slice(); var h = {}; loc.forEach(function (x) { h[x.iso] = 1; }); inc.forEach(function (x) { if (out.length < 60 && !own(h, x.iso)) { h[x.iso] = 1; out.push(x); added++; } }); }
      else if (n === 'last') { out = loc || inc; if (!loc && inc) added = 1; }
      else if (n === 'vpos') { out = {}; Object.keys(loc).forEach(function (k) { out[k] = loc[k]; }); Object.keys(inc).forEach(function (k) { if (!own(out, k)) { out[k] = inc[k]; added++; } else if (inc[k].at > out[k].at) { out[k] = inc[k]; added++; } }); }
      else if (n === 'quizbest') { out = {}; Object.keys(loc).forEach(function (k) { out[k] = loc[k]; }); Object.keys(inc).forEach(function (k) { if (!own(out, k) || inc[k] > out[k]) { out[k] = inc[k]; added++; } }); }
      else if (n === 'ach') { out = {}; Object.keys(loc).forEach(function (k) { out[k] = loc[k]; }); Object.keys(inc).forEach(function (k) { if (!own(out, k)) { out[k] = inc[k]; added++; } else if (inc[k] < out[k]) { out[k] = inc[k]; } }); }
      else { out = {}; Object.keys(loc).forEach(function (k) { out[k] = loc[k]; }); Object.keys(inc).forEach(function (k) { if (!own(out, k)) { out[k] = inc[k]; added++; } }); }
      merged[KEYS[n]] = JSON.stringify(out); summary[n] = { added: added };
    });
    return { ok: true, merged: merged, summary: summary };
  }
  var api = { exportText: exportText, importMerge: importMerge, KEYS: KEYS, MAX_BYTES: MAX_BYTES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SaadTransfer = api;
})(typeof window !== 'undefined' ? window : this);
