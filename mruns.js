/* ===== MRUNS: shared math-run renderer (single implementation for the app and the PDF reader) =====
   render(escapedHtml): input MUST already be HTML-escaped (or trusted markup); wraps numeric/equation runs in
   direction-isolated spans, fractions a/b, ^ exponents, and hands matrices/determinants to MATHX when loaded.
   text(raw): escapes plain text first, then renders. Used by app.js (mruns) and reader/pdfview.js. */
window.MRUNS = (function () {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // spoken equivalent for runs that contain a fraction, exponent or operator (plain numbers stay plain text)
  function say(t) {
    if (!/[\/^²³×÷=]/.test(t)) return '';
    var s = t.replace(/([0-9٠-٩]+)\/([0-9٠-٩]+)/g, '$1 على $2').replace(/\^([−\-]?[0-9٠-٩]+)/g, ' أس $1').replace(/²/g, ' تربيع').replace(/³/g, ' تكعيب')
      .replace(/×/g, ' ضرب ').replace(/÷/g, ' قسمة ').replace(/=/g, ' يساوي ').replace(/−/g, ' ناقص ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/["&<>]/g, '').replace(/\s+/g, ' ').trim();
    return ' role="img" aria-label="' + s + '"';
  }
  function render(html) {
  let inMath = 0;
  return String(html).split(/(<[^>]+>)/).map((part) => {
    if (part.charAt(0) === '<') {
      if (/^<math[\s>]/i.test(part)) inMath++;
      else if (/^<\/math>/i.test(part)) inMath = Math.max(0, inMath - 1);
      return part;
    }
    if (inMath) return part;
    const _r = part.replace(/[=+\-−×÷]?\s*[−+\-]?\s*\(*[0-9٠-٩][0-9٠-٩\s+\-−×÷=\/().٫,%^²³]*[0-9٠-٩)%]|[=+\-−×÷]\s*[−+\-]?\s*\(*[0-9٠-٩]|\(*[0-9٠-٩]/g, (m) => m.match(/^\s*/)[0] + '<span class="mrun" dir="rtl"' + say(m.trim()) + '>' + m.trim().replace(/([0-9٠-٩]+)\/([0-9٠-٩]+)/g, '<span class="fr"><span class="fn">$1</span><span class="fd">$2</span></span>').replace(/\^([−\-]?[0-9٠-٩]+)/g, '<sup>$1</sup>').replace(/([²³]+)/g, '<sup>$1</sup>') + '</span>');
    return window.MATHX ? window.MATHX.render(_r) : _r;
  }).join('');
}
  return { render: render, text: function (raw) { return render(esc(raw)); }, esc: esc };
})();
