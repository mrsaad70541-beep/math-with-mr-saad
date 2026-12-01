// Five-card Qudurat skill view. Loaded after app.js and overrides only the Qudurat routes.
// Keep the installable manifest selected by index.html.
(function () {
  var SHORT = ["الجمع والطرح", "مجاميع الأعداد", "الأعداد الصحيحة", "قوى العشرة والوحدات", "الضرب والقسمة الذهنية", "قابلية القسمة والبواقي", "القاسم والمضاعف المشترك", "مقارنة الأعداد العشرية", "العمليات العشرية", "تبسيط الكسور ومقارنتها", "جمع الكسور وطرحها", "ضرب الكسور وقسمتها", "تطبيقات الكسور", "مفاهيم الأسس", "قوانين الأسس", "جمع الأسس وطرحها", "المعادلات الأسية", "مقارنة القوى", "الجذور وتقريبها", "تبسيط الجذور", "الجذور المتداخلة", "الكسور والمعادلات الجذرية", "النسبة والتناسب", "التقسيم التناسبي", "التناسب الطردي والعكسي", "النسبة المئوية", "التغير المئوي والتخفيضات", "الربح والخسارة", "الخلائط والمحاليل", "المعادلات الخطية", "نظام المعادلتين", "المتطابقات الجبرية", "المتباينات", "الميل والخط المستقيم", "ترجمة المسائل لمعادلات", "الزوايا", "التوازي والقواطع", "المثلث والمضلعات", "فيثاغورث", "محيط المثلث ومساحته", "الأشكال الرباعية", "محيط الدائرة ومساحتها", "علاقات الدائرة", "المساحات المظللة", "المجسمات والحجوم", "المتوسط والوسيط والمنوال", "العد والاحتمالات", "تحليل البيانات", "أشكال فن والأنماط", "السرعة والمسافة والزمن", "السرعة النسبية والعمل", "تطبيقات لفظية متنوعة"];
  if (window.QUDRAT && Array.isArray(window.QUDRAT.skills)) window.QUDRAT.skills.forEach(function (s, i) { s.short = SHORT[i] || s.t; });
  var oldHome = window.home;
  window.home = function () {
    return oldHome.apply(this, arguments).replace(
      '<h3>القدرات الكمي</h3><span class="st">قريبًا</span>',
      '<h3>القدرات الكمي</h3><span class="st on">متاح الآن</span>'
    );
  };
  var oldTrack = window.track;
  window.track = function (tid) {
    if (tid !== 'qudurat') return oldTrack(tid);
    var t = DATA[tid];
    var h = '<a class="back" href="#/">‹ الرئيسية</a><div class="section-title">' + esc(t.title) + ' — ' + esc(t.subtitle) + '</div>';
    (window.QUDRAT ? window.QUDRAT.skills : []).forEach(function (s) {
      h += '<a class="card" href="#/t/qudurat/s/' + s.n + '"><span class="chip">' + s.n + '</span><span class="txt"><h2>المهارة ' + s.n + '</h2><div class="sub">' + esc(s.short || s.t) + '</div></span><span class="arrow">‹</span></a>';
    });
    if (!window.QUDRAT) h += '<div class="note">المكتبة غير جاهزة الآن</div>';
    return h;
  };
  window.qudratSkill = function (n) {
    var Q = window.QUDRAT, s = Q && Q.skills.find(function (x) { return x.n === n; });
    if (!s) return '<a class="back" href="#/t/qudurat">‹ القدرات الكمي</a><div class="note">هذه المهارة غير متاحة حاليًا.</div>';
    var base = Q.worker + '/learn?s=' + n;
    var row = function (ic, label, sub, href) {
      return '<a class="card" href="' + esc(href || '#/soon') + '"' + (href ? ' target="_blank" rel="noopener"' : '') + '><span class="chip">' + ic + '</span><span class="txt"><h2>' + label + '</h2><div class="sub">' + sub + '</div></span><span class="arrow">‹</span></a>';
    };
    return '<a class="back" href="#/t/qudurat">‹ القدرات الكمي</a><div class="section-title">المهارة ' + n + '</div><p class="mut" style="font-size:14px;margin:0 0 18px;line-height:1.5">' + esc(s.short || s.t) + '</p>' +
      row(IC.quiz, 'اختبار تحديد مستوى', 'اختبار قبلي للمهارة', base + '&view=pre') +
      row(IC.pdf, 'شرح المهارة PDF', 'شرح وأمثلة محلولة', base + '&view=pdf') +
      row(IC.vid, 'فيديو شرح المهارة', s.video === true ? 'شاهد الشرح على المنصة' : 'غير متاح بعد', s.video === true ? base + '&view=video' : '') +
      row(IC.quiz, 'اختبار تفاعلي', 'النتيجة والإجابات والمحاولات', base) +
      row(IC.pdf, 'الإجابات النموذجية', 'مقفول حتى تسلّم محاولة واحدة', base + '&view=answers');
  };
  if (typeof window.route === 'function') window.route();
})();
