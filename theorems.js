/* ===== اكتشف النظرية بنفسك =====
   كل نموذج: توقّع ← جرّب ← لاحظ ← استنتج ← هل هذا برهان؟
   calc(P) دالة رياضية بحتة تُختبر آليًا بحالات عشوائية (sample) قبل النشر. */
window.THEO = (function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const D2R = Math.PI / 180;
  const toAr = (n, d) => {
    d = d == null ? 1 : d;
    let s = (+n).toFixed(d);
    if (/\.0+$/.test(s)) s = s.replace(/\.0+$/, '');
    else if (d > 0 && s.indexOf('.') > -1) s = s.replace(/0+$/, '');
    if (s === '-0') s = '0';
    return s.replace(/[0-9]/g, (c) => '٠١٢٣٤٥٦٧٨٩'[c]).replace('-', '−').replace('.', '٫');
  };
  const deg = (n) => toAr(n, 1) + '°';
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const rtx = (x) => x.charAt(0) === '√' ? '<span class="rt"><b class="rg">√</b><span class="rr">' + x.slice(1) + '</span></span>' : x;
  const mxh0 = (t) => esc(t).replace(/(?<![أ-ي])(−?[أ-ي][٠-٩]?)\/([أ-ي][٠-٩]?)(?![أ-ي])/g, '<span class="fr"><span class="fn">$1</span><span class="fd">$2</span></span>').replace(/(√?[٠-٩0-9]+)\/(√?[٠-٩0-9]+)/g, (m0, n, dn) => '<span class="fr"><span class="fn">' + rtx(n) + '</span><span class="fd">' + rtx(dn) + '</span></span>').replace(/√([٠-٩0-9]+)/g, '<span class="rt"><b class="rg">√</b><span class="rr">$1</span></span>').replace(/\^\(([^)]*)\)/g, '<sup>$1</sup>').replace(/\^([٠-٩0-9]+|[أ-ي])/g, '<sup>$1</sup>');
  const mxh = (t) => (window.MATHX ? window.MATHX.render(mxh0(t)) : mxh0(t));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
  const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y });
  const mul = (a, k) => ({ x: a.x * k, y: a.y * k });
  const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const cross = (a, b) => a.x * b.y - a.y * b.x;
  const area3 = (a, b, c) => Math.abs(cross(sub(b, a), sub(c, a))) / 2;
  function ang(a, b, c) { // الزاوية عند b بالدرجات (0..180)
    const u = sub(a, b), v = sub(c, b);
    const t = Math.atan2(Math.abs(cross(u, v)), u.x * v.x + u.y * v.y) / D2R;
    return t;
  }
  function polyArea(ps) { let s = 0; for (let i = 0; i < ps.length; i++) { const p = ps[i], q = ps[(i + 1) % ps.length]; s += cross(p, q); } return Math.abs(s) / 2; }
  function isConvex(ps) {
    let sg = 0;
    for (let i = 0; i < ps.length; i++) {
      const c = cross(sub(ps[(i + 1) % ps.length], ps[i]), sub(ps[(i + 2) % ps.length], ps[(i + 1) % ps.length]));
      if (Math.abs(c) < 1e-6) return false;
      if (sg === 0) sg = Math.sign(c); else if (Math.sign(c) !== sg) return false;
    }
    return true;
  }
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const AR = 'ABCDEFGHIJ'.split('');
  const LAT = { A: 'أ', B: 'ب', C: 'ج', D: 'د', E: 'هـ', F: 'و', G: 'ز', H: 'ح', M: 'م', O: 'م', N: 'ن' };
  const L = (k) => LAT[k] || k;
  const W = 340, H = 300;
  const triOK = (a, b, c) => area3(a, b, c) > 900 && Math.min(ang(b, a, c), ang(a, b, c), ang(a, c, b)) > 12;

  /* ---------- النماذج ---------- */
  const M = [];

  /* مجموع زوايا المثلث */
  M.push({
    id: 'tri-sum', g: 'g1', lesson: 'المثلث', title: 'مجموع زوايا المثلث',
    claim: 'مجموع قياسات الزوايا الداخلية لأي مثلث = ١٨٠°.',
    cond: 'مثلث أي شكل (غير منفرج التدهور). لا شروط إضافية.',
    q: 'لو سحبت رءوس المثلث وغيّرت شكله، ماذا يحدث لمجموع زواياه الثلاث؟',
    opts: ['يزيد كلما كبر المثلث', 'يتغير حسب الشكل', 'يبقى ثابتًا'], a: 2,
    pts: { A: [170, 50], B: [60, 240], C: [280, 230] },
    ok: (P) => triOK(P.A, P.B, P.C),
    sample() { for (;;) { const P = { A: { x: rnd(20, 320), y: rnd(20, 280) }, B: { x: rnd(20, 320), y: rnd(20, 280) }, C: { x: rnd(20, 320), y: rnd(20, 280) } }; if (this.ok(P)) return P; } },
    calc(P) { const a = ang(P.B, P.A, P.C), b = ang(P.A, P.B, P.C), c = ang(P.A, P.C, P.B); return { rows: [['∠أ', a], ['∠ب', b], ['∠ج', c], ['المجموع', a + b + c, 1]], eq: [[a + b + c, 180]] }; },
    draw(P, d) { d.poly([P.A, P.B, P.C]); d.angle(P.A, P.B, P.C); d.angle(P.B, P.A, P.C); d.angle(P.A, P.C, P.B); },
    concl: 'في كل الأشكال التي جرّبتها كان المجموع ١٨٠°.',
    steps: [
      { say: 'نرسم من الرأس أ مستقيمًا يوازي الضلع ب ج.', proofIdx: 0, draw(P, d) { const u = sub(P.C, P.B), n = Math.hypot(u.x, u.y), ux = u.x / n, uy = u.y / n; d.seg({ x: P.A.x - ux * 130, y: P.A.y - uy * 130 }, { x: P.A.x + ux * 130, y: P.A.y + uy * 130 }, 2); } },
      { say: 'الزاويتان المتبادلتان داخلياً عند أ تساويان زاويتي ب وج.', proofIdx: 1, draw(P, d) { const u = sub(P.C, P.B), n = Math.hypot(u.x, u.y), ux = u.x / n, uy = u.y / n; const a1 = { x: P.A.x - ux * 130, y: P.A.y - uy * 130 }, a2 = { x: P.A.x + ux * 130, y: P.A.y + uy * 130 }; d.seg(a1, a2, 2); d.angle(a1, P.A, P.B); d.angle(a2, P.A, P.C); } },
      { say: 'فتكوّن الزوايا الثلاث عند أ زاوية مستقيمة قياسها ١٨٠ درجة.', proofIdx: 1, draw(P, d) { const u = sub(P.C, P.B), n = Math.hypot(u.x, u.y), ux = u.x / n, uy = u.y / n; const a1 = { x: P.A.x - ux * 130, y: P.A.y - uy * 130 }, a2 = { x: P.A.x + ux * 130, y: P.A.y + uy * 130 }; d.seg(a1, a2, 2); d.angle(a1, P.A, P.B); d.angle(a2, P.A, P.C); d.angle(a1, P.A, a2, ' ', 30); d.txt({ x: P.A.x, y: Math.max(16, P.A.y - 36) }, '١٨٠°'); } },
    ],
    proof: 'البرهان: نرسم من أحد الرءوس مستقيمًا يوازي الضلع المقابل. الزاويتان المتبادلتان تساويان زاويتين من المثلث، فيكوّن مع الزاوية الثالثة زاوية مستقيمة ١٨٠°.'
  });

  /* الزاوية الخارجية */
  M.push({
    id: 'tri-ext', g: 'g1', lesson: 'المثلث', title: 'الزاوية الخارجية للمثلث',
    claim: 'قياس الزاوية الخارجية للمثلث = مجموع قياسي الزاويتين الداخليتين البعيدتين عنها.',
    cond: 'نمد أحد أضلاع المثلث على استقامته من أحد طرفيه.',
    q: 'الزاوية الخارجية عند ج، ما علاقتها بالزاويتين الداخليتين عند أ وب؟',
    opts: ['تساوي مجموعهما', 'تساوي الفرق بينهما', 'تساوي الزاوية الداخلية عند ج'], a: 0,
    pts: { A: [150, 50], B: [50, 240], C: [200, 240] },
    ok: (P) => triOK(P.A, P.B, P.C),
    sample() { return M[0].sample(); },
    calc(P) {
      const a = ang(P.B, P.A, P.C), b = ang(P.A, P.B, P.C);
      const D = add(P.C, mul(sub(P.C, P.B), 0.5));
      const e = ang(P.A, P.C, D);
      return { rows: [['∠أ', a], ['∠ب', b], ['أ + ب', a + b], ['الخارجية عند ج', e, 1]], eq: [[e, a + b]], D };
    },
    draw(P, d, r) { d.poly([P.A, P.B, P.C]); d.seg(P.C, r.D, 1); d.angle(P.A, P.B, P.C); d.angle(P.B, P.A, P.C); d.angle(P.A, P.C, r.D); },
    concl: 'الزاوية الخارجية كانت تساوي مجموع الداخليتين البعيدتين في كل حالة.',
    proof: 'البرهان: الخارجية + الداخلية عند ج = ١٨٠° (زاوية مستقيمة)، ومجموع زوايا المثلث = ١٨٠°، فتساوي الخارجية مجموع الزاويتين الأخريين.'
  });

  /* الزاويتان المتقابلتان بالرأس */
  M.push({
    id: 'vertical', g: 'g1', lesson: 'تابع العلاقات بين الزوايا', title: 'الزاويتان المتقابلتان بالرأس',
    claim: 'الزاويتان المتقابلتان بالرأس متساويتان في القياس.',
    cond: 'مستقيمان متقاطعان في نقطة.',
    q: 'عندما يتقاطع مستقيمان، هل الزاويتان المتقابلتان بالرأس متساويتان دائمًا؟',
    opts: ['نعم دائمًا', 'فقط إذا تعامد المستقيمان', 'لا تتساويان أبدًا'], a: 0,
    pts: { P: [250, 100], Q: [250, 210] }, circ: { c: [170, 155], r: 110 },
    ok: (P) => { const O = { x: 170, y: 155 }; const t = ang(P.P, O, P.Q); return t > 15 && t < 165; },
    sample() { const t1 = rnd(0, 6.28), t2 = t1 + rnd(0.3, 2.8); const O = { x: 170, y: 155 }; return { P: { x: O.x + 110 * Math.cos(t1), y: O.y + 110 * Math.sin(t1) }, Q: { x: O.x + 110 * Math.cos(t2), y: O.y + 110 * Math.sin(t2) } }; },
    calc(P) {
      const O = { x: 170, y: 155 }, P2 = sub(O, sub(P.P, O)), Q2 = sub(O, sub(P.Q, O));
      P2.x = 2 * O.x - P.P.x; P2.y = 2 * O.y - P.P.y; Q2.x = 2 * O.x - P.Q.x; Q2.y = 2 * O.y - P.Q.y;
      const a1 = ang(P.P, O, P.Q), a2 = ang(P2, O, Q2), b1 = ang(P.P, O, Q2), b2 = ang(P2, O, P.Q);
      return { rows: [['∠١', a1], ['∠٣ (مقابلتها بالرأس)', a2, 1], ['∠٢', b1], ['∠٤ (مقابلتها بالرأس)', b2, 1]], eq: [[a1, a2], [b1, b2], [a1 + b1, 180]], O, P2, Q2 };
    },
    draw(P, d, r) { d.line(P.P, r.P2); d.line(P.Q, r.Q2); d.angle(P.P, r.O, P.Q, '١'); d.angle(r.P2, r.O, r.Q2, '٣'); d.angle(P.P, r.O, r.Q2, '٢'); d.angle(r.P2, r.O, P.Q, '٤'); },
    concl: 'كل زاويتين متقابلتين بالرأس كانتا متساويتين مهما غيّرت زاوية التقاطع.',
    proof: 'البرهان: ∠١ + ∠٢ = ١٨٠° و∠٢ + ∠٣ = ١٨٠° (زوايا مستقيمة)، إذن ∠١ = ∠٣.'
  });

  /* المستقيمان المتوازيان والقاطع */
  M.push({
    id: 'parallel', g: 'g1', lesson: 'التوازي', title: 'المتوازيان والقاطع',
    claim: 'إذا قطع مستقيم مستقيمين متوازيين فإن كل زاويتين متناظرتين متساويتان، وكل زاويتين متبادلتين متساويتان، وكل زاويتين داخلتين في جهة واحدة من القاطع متكاملتان.',
    cond: 'المستقيمان متوازيان. (حرّك «ميل المستقيم الثاني» ليتوقف التوازي وراقب النتيجة.)',
    q: 'لو قطع قاطع مستقيمين متوازيين، ما العلاقة بين الزاويتين المتناظرتين؟',
    opts: ['متساويتان', 'متكاملتان (مجموعهما ١٨٠°)', 'لا علاقة ثابتة'], a: 0,
    pts: { T1: [150, 70], T2: [210, 230] }, ctrl: [{ k: 'tilt', label: 'ميل المستقيم الثاني (٠ = متوازيان)', min: -25, max: 25, step: 1, v: 0 }],
    ok: () => true,
    sample() { return { T1: { x: rnd(60, 280), y: 70 }, T2: { x: rnd(60, 280), y: 230 }, tilt: 0 }; },
    fix(P) { P.T1.y = 70; P.T2.y = 230; if (Math.abs(P.T1.x - P.T2.x) < 25) P.T2.x = P.T1.x + 25; },
    calc(P) {
      P.T1.y = 70; P.T2.y = 230;
      const t = (P.tilt || 0) * D2R, u = sub(P.T2, P.T1);
      const R1 = { x: 1, y: 0 }, L1 = { x: -1, y: 0 }, R2 = { x: Math.cos(t), y: Math.sin(t) };
      const an = (a, b) => Math.atan2(Math.abs(cross(a, b)), a.x * b.x + a.y * b.y) / D2R;
      const cor1 = an(R1, u), cor2 = an(R2, u), alt1 = an(L1, u), alt2 = an(R2, mul(u, -1)), co1 = an(R1, u), co2 = an(R2, mul(u, -1));
      const par = Math.abs(P.tilt || 0) < 0.01;
      return { rows: [['زاويتان متناظرتان', cor1], ['', cor2], ['زاويتان متبادلتان', alt1], ['', alt2], ['داخلتان في جهة واحدة (المجموع)', co1 + co2, 1]], eq: par ? [[cor1, cor2], [alt1, alt2], [co1 + co2, 180]] : [], par, t };
    },
    draw(P, d, r) {
      const y1 = 70, y2 = 230, T1 = P.T1, T2 = P.T2;
      const R2 = { x: Math.cos(r.t), y: Math.sin(r.t) }, u = sub(T2, T1);
      d.line({ x: 10, y: y1 }, { x: 330, y: y1 });
      d.line(add(T2, mul(R2, -150)), add(T2, mul(R2, 150)));
      d.line(add(T1, mul(u, -0.3)), add(T2, mul(u, 0.3)), 1);
      d.angle({ x: T1.x + 40, y: T1.y }, T1, T2);
      d.angle(add(T2, mul(R2, 40)), T2, add(T2, u));
      d.angle({ x: T1.x - 40, y: T1.y }, T1, T2);
      d.angle(add(T2, mul(R2, 40)), T2, T1);
      d.tag(r.par ? 'المستقيمان متوازيان' : 'المستقيمان غير متوازيين: لا تنطبق العلاقات', r.par);
    },
    concl: 'مع التوازي تساوت المتناظرتان والمتبادلتان وتكاملت الداخلتان. وعند كسر التوازي لم تتحقق.',
    proof: 'البرهان يبدأ من مسلّمة التوازي (المتناظرتان) ثم تُستنتج المتبادلة والداخلتان من الزوايا المتقابلة بالرأس والمستقيمة. التجريب هنا يوضح، لكنه لا يحل محل البرهان.'
  });

  /* مجموع زوايا الشكل الرباعي */
  M.push({
    id: 'quad-sum', g: 'g1', lesson: 'الأشكال الرباعية', title: 'مجموع زوايا الشكل الرباعي',
    claim: 'مجموع قياسات الزوايا الداخلية لأي شكل رباعي محدّب = ٣٦٠°.',
    cond: 'رباعي محدّب (لا تنعكس فيه زاوية). النموذج يمنع الرباعي المقعّر.',
    q: 'ما مجموع زوايا أي شكل رباعي؟',
    opts: ['١٨٠°', '٣٦٠°', 'يتغير حسب الشكل'], a: 1,
    pts: { A: [60, 60], B: [280, 70], C: [300, 240], D: [90, 250] },
    ok: (P) => isConvex([P.A, P.B, P.C, P.D]) && polyArea([P.A, P.B, P.C, P.D]) > 2500,
    sample() { for (;;) { const P = { A: { x: rnd(20, 320), y: rnd(20, 280) }, B: { x: rnd(20, 320), y: rnd(20, 280) }, C: { x: rnd(20, 320), y: rnd(20, 280) }, D: { x: rnd(20, 320), y: rnd(20, 280) } }; if (this.ok(P)) return P; } },
    calc(P) { const v = [P.A, P.B, P.C, P.D], a = v.map((p, i) => ang(v[(i + 3) % 4], p, v[(i + 1) % 4])); const s = a[0] + a[1] + a[2] + a[3]; return { rows: [['∠أ', a[0]], ['∠ب', a[1]], ['∠ج', a[2]], ['∠د', a[3]], ['المجموع', s, 1]], eq: [[s, 360]] }; },
    draw(P, d) { const v = [P.A, P.B, P.C, P.D]; d.poly(v); d.seg(P.A, P.C, 2); v.forEach((p, i) => d.angle(v[(i + 3) % 4], p, v[(i + 1) % 4])); },
    concl: 'المجموع كان ٣٦٠° في كل رباعي محدّب جرّبته.',
    proof: 'البرهان: القطر يقسم الرباعي إلى مثلثين، ومجموع زوايا كل مثلث ١٨٠°، فالمجموع ٢ × ١٨٠° = ٣٦٠°.'
  });

  /* مجموع زوايا المضلع */
  M.push({
    id: 'poly-sum', g: 'g1', lesson: 'المضلعات', title: 'مجموع زوايا المضلع المحدّب',
    claim: 'مجموع الزوايا الداخلية لمضلع محدّب عدد أضلاعه ن = (ن − ٢) × ١٨٠°.',
    cond: 'مضلع محدّب. حرّك الرءوس على الدائرة (يبقى محدّبًا) وغيّر ن.',
    q: 'كلما زاد عدد أضلاع المضلع بضلع واحد، بكم يزيد مجموع زواياه؟',
    opts: ['٩٠°', '١٨٠°', '٣٦٠°'], a: 1,
    ctrl: [{ k: 'n', label: 'عدد الأضلاع ن', min: 3, max: 10, step: 1, v: 5 }],
    ring: true,
    ok: () => true,
    sample() { const n = 3 + Math.floor(Math.random() * 8), th = []; for (let i = 0; i < 10; i++) th.push(-Math.PI / 2 + i * 2 * Math.PI / n + (i < n ? rnd(-0.3, 0.3) * (2 * Math.PI / n) : 0)); return { n, th }; },
    calc(P) {
      const n = P.n, ps = P.th.slice(0, n).map((t) => ({ x: 170 + 110 * Math.cos(t), y: 150 + 110 * Math.sin(t) }));
      const a = ps.map((p, i) => ang(ps[(i + n - 1) % n], p, ps[(i + 1) % n]));
      const s = a.reduce((x, y) => x + y, 0);
      return { rows: [['عدد الأضلاع ن', n, 0, 0], ['عدد المثلثات (ن − ٢)', n - 2, 0, 0], ['مجموع الزوايا', s, 1]], eq: [[s, (n - 2) * 180]], ps };
    },
    draw(P, d, r) { d.poly(r.ps); for (let i = 2; i < r.ps.length - 0 && i < r.ps.length; i++) if (i < r.ps.length) d.seg(r.ps[0], r.ps[i], 2); },
    concl: 'المجموع كان (ن − ٢) × ١٨٠° لكل ن ولكل شكل محدّب.',
    proof: 'البرهان: نرسم كل الأقطار من رأس واحد فنحصل على (ن − ٢) مثلثًا، مجموع زوايا كل منها ١٨٠°.'
  });

  /* متوازي الأضلاع */
  M.push({
    id: 'parallelogram', g: 'g1', lesson: 'الأشكال الرباعية', title: 'خواص متوازي الأضلاع',
    claim: 'في متوازي الأضلاع: كل ضلعين متقابلين متساويان، وكل زاويتين متقابلتين متساويتان، والقطران ينصف كل منهما الآخر.',
    cond: 'الشكل رباعي فيه كل ضلعين متقابلين متوازيين (النموذج يبنيه هكذا دائمًا). فعّل «حرّر الرأس ج» واسحبه ليتوقف التوازي وراقب الخواص.',
    q: 'عندما تغيّر شكل متوازي الأضلاع، أي من هذه الأشياء يبقى صحيحًا؟',
    opts: ['الأضلاع المتقابلة متساوية دائمًا', 'كل أضلاعه متساوية', 'كل زواياه قوائم'], a: 0,
    pts: { A: [60, 230], B: [200, 230], D: [110, 90], C: [250, 90] },
    chk: [{ k: 'free', label: 'حرّر الرأس ج (يكسر التوازي)' }],
    ok: (P) => { const a = ang(P.B, P.A, P.D); if (!(a > 20 && a < 160 && dist(P.A, P.B) > 40 && dist(P.A, P.D) > 40)) return false; if (P.free) return isConvex([P.A, P.B, P.C, P.D]) && polyArea([P.A, P.B, P.C, P.D]) > 1500; return true; },
    fix(P) { if (!P.free) { P.C.x = P.B.x + P.D.x - P.A.x; P.C.y = P.B.y + P.D.y - P.A.y; } },
    sample() { for (;;) { const P = { A: { x: rnd(20, 150), y: rnd(150, 280) }, B: { x: rnd(120, 230), y: rnd(150, 280) }, D: { x: rnd(20, 230), y: rnd(20, 150) } }; P.C = { x: P.B.x + P.D.x - P.A.x, y: P.B.y + P.D.y - P.A.y }; if (this.ok(P)) return P; } },
    calc(P) {
      const C = P.free ? P.C : { x: P.B.x + P.D.x - P.A.x, y: P.B.y + P.D.y - P.A.y }; if (!P.free) { P.C.x = C.x; P.C.y = C.y; } const m1 = mid(P.A, C), m2 = mid(P.B, P.D);
      const prl = (u, v) => Math.abs(cross(u, v)) < 0.03 * Math.hypot(u.x, u.y) * Math.hypot(v.x, v.y);
      const par = prl(sub(P.B, P.A), sub(C, P.D)) && prl(sub(P.D, P.A), sub(C, P.B));
      return { rows: [['أب', dist(P.A, P.B)], ['جد', dist(C, P.D)], ['أد', dist(P.A, P.D)], ['بج', dist(P.B, C)], ['∠أ', ang(P.B, P.A, P.D)], ['∠ج', ang(P.B, C, P.D)], ['البعد بين منتصفي القطرين', dist(m1, m2), 1]],
        eq: par ? [[dist(P.A, P.B), dist(C, P.D)], [dist(P.A, P.D), dist(P.B, C)], [ang(P.B, P.A, P.D), ang(P.B, C, P.D)], [dist(m1, m2), 0]] : [], C, m1, par };
    },
    draw(P, d, r) { d.poly([P.A, P.B, r.C, P.D]); d.seg(P.A, r.C, 2); d.seg(P.B, P.D, 2); d.dot(r.m1); d.label(r.C, 'ج'); d.tag(r.par ? 'الشكل متوازي أضلاع: الخواص متحققة' : 'الشكل ليس متوازي أضلاع: لا تُضمن الخواص', r.par); },
    concl: 'الأضلاع المتقابلة والزوايا المتقابلة تساوت دائمًا، وتقاطع القطران عند منتصف كل منهما.',
    proof: 'البرهان يعتمد على تطابق المثلثين اللذين يكوّنهما القطر (زوايا متبادلة + ضلع مشترك).'
  });

  /* المعين */
  M.push({
    id: 'rhombus', g: 'g1', lesson: 'تابع الأشكال الرباعية الخاصة', title: 'المعين: قطراه',
    claim: 'في المعين (متوازي أضلاع أضلاعه الأربعة متساوية) القطران متعامدان، وكل قطر ينصف زاويتي الرأسين اللتين يصل بينهما.',
    cond: 'الأضلاع الأربعة متساوية. النموذج يحافظ على ذلك: الضلع أد = أب دائمًا. فعّل «حرّر الضلع أد» واسحب د ليتغير طول أد وحده.',
    q: 'القطران في المعين: كيف يتقاطعان؟',
    opts: ['متعامدان دائمًا', 'متساويان في الطول دائمًا', 'متوازيان'], a: 0,
    pts: { B: [230, 220], D: [110, 80] },
    A: { x: 90, y: 230 },
    chk: [{ k: 'free', label: 'حرّر الضلع أد (يكسر تساوي الأضلاع)' }],
    ok: (P) => { const A = { x: 90, y: 230 }, a = ang(P.B, A, P.D); if (!(a > 20 && a < 160 && dist(P.B, A) > 50)) return false; if (P.free && dist(P.D, A) < 40) return false; return true; },
    fix(P) { if (!P.free) { const A = { x: 90, y: 230 }, r = dist(P.B, A), t = Math.atan2(P.D.y - A.y, P.D.x - A.x); P.D = { x: A.x + r * Math.cos(t), y: A.y + r * Math.sin(t) }; } },
    sample() { const A = { x: 90, y: 230 }; const r = rnd(60, 160), t1 = -rnd(0.1, 0.6), t2 = t1 - rnd(0.5, 2.2); return { B: { x: A.x + r * Math.cos(t1), y: A.y + r * Math.sin(t1) }, D: { x: A.x + r * Math.cos(t2), y: A.y + r * Math.sin(t2) } }; },
    calc(P) {
      const A = { x: 90, y: 230 }, r = dist(P.B, A), t = Math.atan2(P.D.y - A.y, P.D.x - A.x);
      const D = P.free ? P.D : { x: A.x + r * Math.cos(t), y: A.y + r * Math.sin(t) };
      if (!P.free) { P.D.x = D.x; P.D.y = D.y; }
      const par = Math.abs(dist(A, D) - r) < 0.5;
      const C = { x: P.B.x + D.x - A.x, y: P.B.y + D.y - A.y }, O = mid(A, C);
      const dg = ang(A, O, D), h1 = ang(P.B, A, C), h2 = ang(C, A, D);
      return { rows: [['أب', r, 0, 1], ['أد', dist(A, D), 0, 1], ['الزاوية بين القطرين', dg, 1], ['∠ب أ ج', h1], ['∠ج أ د', h2]], eq: par ? [[dg, 90], [h1, h2], [dist(P.B, C), dist(C, D)]] : [], C, D, O, par };
    },
    draw(P, d, r) { d.poly([{ x: 90, y: 230 }, P.B, r.C, r.D]); d.seg({ x: 90, y: 230 }, r.C, 2); d.seg(P.B, r.D, 2); if (r.par) d.rightMark(r.O, r.C, r.D); d.label({ x: 90, y: 230 }, 'أ', -14, 18); d.label(r.C, 'ج'); d.label(r.D, 'د'); const A0 = { x: 90, y: 230 }; if (r.par) { d.tick(A0, P.B, 1); d.tick(P.B, r.C, 1); d.tick(r.C, r.D, 1); d.tick(r.D, A0, 1); } d.tag(r.par ? 'الأضلاع متساوية (معين): القطران متعامدان ومنصّفان للزوايا' : 'أد ≠ أب: ليس معينًا، فلا تُضمن خواص الأقطار', r.par); },
    concl: 'الزاوية بين القطرين كانت ٩٠° دائمًا، وقطر المعين نصّف الزاوية عند الرأس.',
    proof: 'البرهان: المثلثان أبج وأدج متطابقان (ثلاثة أضلاع)، فالقطر ينصف الزاوية؛ ومن مثلث متساوي الساقين يكون المنصّف عموديًا على القاعدة.'
  });

  /* المستطيل */
  M.push({
    id: 'rectangle', g: 'g1', lesson: 'تابع الأشكال الرباعية الخاصة', title: 'المستطيل: قطراه متساويان',
    claim: 'في المستطيل (متوازي أضلاع إحدى زواياه قائمة) القطران متساويان في الطول.',
    cond: 'زواياه الأربع قوائم. النموذج يحافظ عليها. فعّل «حرّر الرأس ب» واسحبه لتكسر القائمة وراقب القطرين.',
    q: 'ما العلاقة بين طولي قطري المستطيل؟',
    opts: ['القطر الأطول عند الرأس الأكبر', 'متساويان دائمًا', 'يتغيران حسب النسبة بين الطول والعرض'], a: 1,
    pts: { C: [270, 90], B: [270, 240] },
    chk: [{ k: 'free', label: 'حرّر الرأس ب (يكسر الزاوية القائمة)' }],
    ok: (P) => P.C.x > 110 && P.C.y < 200 && P.B.x > 110 && (!P.free || isConvex([{ x: 70, y: 240 }, P.B, P.C, { x: 70, y: P.C.y }])),
    fix(P) { if (!P.free) { P.B.x = P.C.x; P.B.y = 240; } },
    sample() { const C = { x: rnd(120, 320), y: rnd(20, 200) }; return { C, B: { x: C.x, y: 240 } }; },
    calc(P) { const A = { x: 70, y: 240 }, B = P.free ? P.B : { x: P.C.x, y: 240 }, D = { x: 70, y: P.C.y }; if (!P.free) { P.B.x = B.x; P.B.y = B.y; } const par = Math.abs(ang(B, A, D) - 90) < 0.5 && Math.abs(ang(A, B, P.C) - 90) < 0.5; return { rows: [['الطول', dist(A, B)], ['العرض', dist(A, D)], ['القطر أج', dist(A, P.C), 1], ['القطر بد', dist(B, D), 1]], eq: par ? [[dist(A, P.C), dist(B, D)]] : [], A, B, D, par }; },
    draw(P, d, r) { d.poly([r.A, r.B, P.C, r.D]); d.seg(r.A, P.C, 2); d.seg(r.B, r.D, 2); if (r.par) d.rightMark(r.A, r.B, r.D); d.label(r.A, 'أ'); d.label(r.B, 'ب'); d.tag(r.par ? 'الزوايا قوائم: القطران متساويان' : 'الزاوية لم تعد قائمة: لا يُضمن تساوي القطرين', r.par); },
    concl: 'القطران تساويا في كل المستطيلات، رغم اختلاف الطول والعرض.',
    proof: 'البرهان: المثلثان القائمان أبد وبأج متطابقان (ضلعان قائمان متساويان)، فالوتران (القطران) متساويان.'
  });

  /* المثلث المتساوي الساقين */
  M.push({
    id: 'isosceles', g: 'g2', lesson: 'المثلث المتساوي الساقين', title: 'زاويتا القاعدة في المثلث المتساوي الساقين',
    claim: 'إذا تساوى ضلعان في مثلث فإن الزاويتين المقابلتين لهما (زاويتي القاعدة) متساويتان.',
    cond: 'أب = أج دائمًا. النموذج يُبقي الساقين متساويتين مهما حرّكت الرأس أو طرفي القاعدة. فعّل «حرّر الرأس أ» واسحبه جانبًا ليتغير أحد الساقين.',
    q: 'الساقان أب وأج متساويتان. ماذا تتوقع عن زاويتي القاعدة ب وج؟',
    opts: ['متساويتان دائمًا', 'ب أكبر من ج', 'تتساويان فقط إذا كان المثلث متساوي الأضلاع'], a: 0,
    pts: { B: [70, 240], C: [270, 240], A: [170, 60] },
    chk: [{ k: 'free', label: 'حرّر الرأس أ (يكسر تساوي الساقين)' }],
    ok: (P) => P.C.x - P.B.x > 60 && P.B.y - P.A.y > 40 && (!P.free || Math.abs(ang(P.B, P.A, P.C)) > 15),
    sample() { const bx = rnd(40, 120), cx = bx + rnd(80, 200); return { B: { x: bx, y: 240 }, C: { x: cx, y: 240 }, A: { x: 0, y: rnd(40, 190) } }; },
    fix(P, moved) { P.C.y = P.B.y; if (!P.free) P.A.x = (P.B.x + P.C.x) / 2; if (P.A.y > P.B.y - 40) P.A.y = P.B.y - 40; },
    calc(P) { if (!P.free) P.A.x = (P.B.x + P.C.x) / 2; const par = Math.abs(dist(P.A, P.B) - dist(P.A, P.C)) < 0.5; return { rows: [['أب', dist(P.A, P.B), 0, 1], ['أج', dist(P.A, P.C), 0, 1], ['∠ب', ang(P.A, P.B, P.C), 1], ['∠ج', ang(P.A, P.C, P.B), 1], ['∠أ (الرأس)', ang(P.B, P.A, P.C)]], eq: par ? [[ang(P.A, P.B, P.C), ang(P.A, P.C, P.B)]] : [], par }; },
    draw(P, d, r) { d.poly([P.A, P.B, P.C]); d.angle(P.A, P.B, P.C); d.angle(P.A, P.C, P.B); if (r.par) { d.tick(P.A, P.B, 1); d.tick(P.A, P.C, 1); } d.angle(P.B, P.A, P.C, 'أ'); d.tag(r.par ? 'أب = أج: زاويتا القاعدة متساويتان' : 'الساقان غير متساويتين: الزاويتان غير متساويتين', r.par); },
    concl: 'زاويتا القاعدة تساويتا في كل شكل جرّبته، سواء كان الرأس عاليًا أو منخفضًا والقاعدة طويلة أو قصيرة.',
    proof: 'البرهان: ننصّف زاوية الرأس فيتكوّن مثلثان متطابقان (ضلعان وزاوية محصورة)، فتتساوى زاويتا القاعدة المتناظرتان.'
  });

  /* عكس المثلث المتساوي الساقين + الأكبر يقابل الأكبر */
  M.push({
    id: 'isosceles-conv', g: 'g2', lesson: 'المثلث المتساوي الساقين', title: 'عكس نظرية المتساوي الساقين: تساوي زاويتين يعني تساوي الضلعين المقابلين لهما',
    claim: 'إذا تساوت زاويتان في مثلث فإن الضلعين المقابلين لهما متساويان.',
    cond: 'نتحكم في الزاويتين ب وج. أبقِ الزرّ «ساوِ الزاويتين» مفعلًا ثم ألغِه.',
    q: 'لو جعلنا ∠ب = ∠ج، ماذا نتوقع عن الضلعين المقابلين لهما أج وأب؟',
    opts: ['متساويان', 'أج أطول', 'لا علاقة'], a: 0,
    ctrl: [{ k: 'b', label: '∠ب', min: 25, max: 80, step: 1, v: 55 }, { k: 'c', label: '∠ج', min: 25, max: 80, step: 1, v: 55 }],
    tie: true,
    ok: () => true,
    sample() { const b = rnd(25, 80); return { b, c: b }; },
    calc(P) {
      const a = 200, s = Math.sin((P.b + P.c) * D2R);
      const AB = a * Math.sin(P.c * D2R) / s, AC = a * Math.sin(P.b * D2R) / s;
      const par = Math.abs(P.b - P.c) < 1e-9;
      return { rows: [['∠ب', P.b, 0, 0], ['∠ج', P.c, 0, 0], ['أج (يقابل ∠ب)', AC, 1], ['أب (يقابل ∠ج)', AB, 1]], eq: par ? [[AB, AC]] : [], AB, AC, par };
    },
    draw(P, d, r) {
      const B = { x: 70, y: 250 }, C = { x: 270, y: 250 }, bb = P.b * D2R, A = { x: B.x + r.AB * Math.cos(bb) * 200 / 200, y: B.y - r.AB * Math.sin(bb) };
      d.poly([A, B, C]); d.angle(A, B, C); d.angle(A, C, B);
      if (r.par) { d.tick(A, B); d.tick(A, C); }
      d.label(A, 'أ'); d.label(B, 'ب'); d.label(C, 'ج');
      d.tag(r.par ? 'الزاويتان متساويتان، إذن الضلعان أب وأج متساويان' : 'الزاويتان غير متساويتين: الضلع الأكبر يقابل الزاوية الأكبر', r.par);
    },
    concl: 'عندما تساوت الزاويتان تساوى الضلعان المقابلان، وعندما اختلفتا كان الضلع الأطول مقابلًا للزاوية الأكبر.',
    proof: 'البرهان يتم بالتناقض أو بتطابق مثلثين بعد رسم الارتفاع من الرأس. هذه ملاحظة تجريبية موجّهة وليست برهانًا.'
  });

  /* المثلث المتساوي الأضلاع */
  M.push({
    id: 'equilateral', g: 'g2', lesson: 'المثلث المتساوي الساقين', title: 'المثلث المتساوي الأضلاع: زواياه ٦٠°',
    claim: 'كل زاوية في المثلث المتساوي الأضلاع قياسها ٦٠°.',
    cond: 'الأضلاع الثلاثة متساوية. النموذج يبني الرأس أ بحيث يتحقق ذلك. فعّل «حرّر الرأس أ» واسحبه لتكسر التساوي (جرّب ساقين فقط متساويتين).',
    q: 'مثلث أضلاعه الثلاثة متساوية. كم قياس كل زاوية؟',
    opts: ['٤٥°', '٦٠°', 'تتغير بتغير طول الضلع'], a: 1,
    pts: { B: [70, 240], C: [250, 240], A: [160, 84] },
    chk: [{ k: 'free', label: 'حرّر الرأس أ (يكسر تساوي الأضلاع)' }],
    ok: (P) => P.C.x - P.B.x > 50 && (!P.free || (Math.abs(ang(P.B, P.A, P.C)) > 10 && P.A.y < P.B.y - 20)),
    sample() { const bx = rnd(20, 100); return { B: { x: bx, y: 240 }, C: { x: bx + rnd(60, 200), y: 240 } }; },
    fix(P) { P.C.y = P.B.y; if (!P.free) { const s = dist(P.B, P.C); P.A.x = (P.B.x + P.C.x) / 2; P.A.y = P.B.y - s * Math.sqrt(3) / 2; } },
    calc(P) { P.C.y = P.B.y; const s = dist(P.B, P.C); let A; if (P.free) { A = P.A; } else { A = { x: (P.B.x + P.C.x) / 2, y: P.B.y - s * Math.sqrt(3) / 2 }; P.A.x = A.x; P.A.y = A.y; } const par = Math.abs(dist(A, P.B) - s) < 0.5 && Math.abs(dist(A, P.C) - s) < 0.5; return { rows: [['طول الضلع ب ج', s, 0, 1], ['أب', dist(A, P.B), 0, 1], ['أج', dist(A, P.C), 0, 1], ['∠أ', ang(P.B, A, P.C)], ['∠ب', ang(A, P.B, P.C)], ['∠ج', ang(A, P.C, P.B)]], eq: par ? [[ang(P.B, A, P.C), 60], [ang(A, P.B, P.C), 60], [ang(A, P.C, P.B), 60]] : [], A, par }; },
    draw(P, d, r) { d.poly([r.A, P.B, P.C]); d.angle(r.A, P.B, P.C); d.angle(P.B, r.A, P.C); d.angle(r.A, P.C, P.B); if (r.par) { d.tick(r.A, P.B, 1); d.tick(r.A, P.C, 1); d.tick(P.B, P.C, 1); } d.label(r.A, 'أ'); d.tag(r.par ? 'الأضلاع الثلاثة متساوية: كل زاوية ٦٠°' : 'الأضلاع غير متساوية: الزوايا ليست ٦٠°', r.par); },
    concl: 'كل زاوية كانت ٦٠° بغض النظر عن حجم المثلث.',
    proof: 'البرهان: المثلث متساوي الساقين بأكثر من طريقة فكل زواياه متساوية، ومجموعها ١٨٠° فكل زاوية ٦٠°.'
  });

  /* متوسطات المثلث */
  M.push({
    id: 'medians', g: 'g2', lesson: 'متوسطات المثلث', title: 'متوسطات المثلث تتقاطع في نقطة',
    claim: 'متوسطات المثلث الثلاثة تتقاطع في نقطة واحدة، وطول الجزء من الرأس إلى هذه النقطة يساوي ضعف طول الجزء منها إلى منتصف الضلع.',
    cond: 'مثلث أي شكل. المتوسط هو القطعة بين رأس ومنتصف الضلع المقابل.',
    q: 'أين تتقاطع المتوسطات الثلاثة، وبأي نسبة تقسم النقطة كل متوسط؟',
    opts: ['في نقطة واحدة، وجزء الرأس ضعف جزء المنتصف', 'في ثلاث نقاط مختلفة', 'في نقطة واحدة، وتنصّف كل متوسط'], a: 0,
    pts: { A: [170, 40], B: [50, 250], C: [290, 240] },
    ok: (P) => triOK(P.A, P.B, P.C),
    sample() { return M[0].sample(); },
    calc(P) {
      const D = mid(P.B, P.C), E = mid(P.A, P.C), F = mid(P.A, P.B);
      const p = P.A, r = sub(D, P.A), q = P.B, s = sub(E, P.B), den = cross(r, s), t = cross(sub(q, p), s) / den;
      const G = add(p, mul(r, t));
      const dd = Math.abs(cross(sub(F, P.C), sub(G, P.C))) / dist(F, P.C);
      return { rows: [['أم ÷ مد (م = نقطة التقاطع)', dist(P.A, G) / dist(G, D), 1], ['بم ÷ مهـ', dist(P.B, G) / dist(G, E), 1], ['جم ÷ مو', dist(P.C, G) / dist(G, F), 1], ['بعد م عن المتوسط الثالث', dd, 1]], eq: [[dist(P.A, G), 2 * dist(G, D)], [dist(P.B, G), 2 * dist(G, E)], [dist(P.C, G), 2 * dist(G, F)], [dd, 0]], D, E, F, G };
    },
    draw(P, d, r) { d.poly([P.A, P.B, P.C]); d.seg(P.A, r.D, 2); d.seg(P.B, r.E, 2); d.seg(P.C, r.F, 2); d.dot(r.G, 1); d.label(r.G, 'م', 8, 18); d.label(r.D, 'د', -3, 18); d.label(r.E, 'هـ', 8, 2); d.label(r.F, 'و', -18, 2); },
    concl: 'المتوسطات الثلاثة مرّت بنقطة واحدة، وثبت في كل مثلث أن جزء الرأس ضعف جزء المنتصف.',
    proof: 'البرهان: القطعة الواصلة بين منتصفي ضلعين توازي الضلع الثالث وتساوي نصفه، لأن المثلث الصغير يشابه المثلث الأصلي بمعامل تشابه مقداره النصف. فعند تقاطع متوسطين يتشابه المثلثان اللذان قاعدتاهما القطعة المتوسطة والضلع الموازي لها، فيكون طول جزء كل متوسط من الرأس إلى نقطة التقاطع ضعف طول جزئه منها إلى منتصف الضلع. والنقطة التي بعدها عن الرأس ضعف بعدها عن منتصف الضلع على متوسط بعينه وحيدة؛ وبتطبيق النتيجة نفسها على زوج آخر من المتوسطات يمر المتوسط الثالث بالنقطة نفسها، فتتلاقى المتوسطات الثلاثة في نقطة واحدة.'
  });

  /* تشابه المضلعات */
  M.push({
    id: 'sim-poly', g: 'g3', lesson: 'تشابه المضلعات', title: 'تشابه المضلعات',
    claim: 'يتشابه مضلعان إذا تساوت الزوايا المتناظرة وتناسبت أطوال الأضلاع المتناظرة. نسبة محيطيهما = نسبة التشابه، ونسبة مساحتيهما = مربع نسبة التشابه.',
    cond: 'الشرطان معًا. فعّل «شوّه المضلع الثاني» لترى ماذا يحدث عند كسر أحدهما.',
    q: 'لو كبّرنا مضلعًا بنسبة ٢ (كل ضلع ضعف)، فكم مرة تكبر مساحته؟',
    opts: ['مرتين', '٤ مرات', '٨ مرات'], a: 1,
    pts: { A: [30, 190], B: [120, 200], C: [130, 110], D: [40, 100] }, bnd: [15, 135, 90, 210],
    ctrl: [{ k: 'k', label: 'نسبة التكبير', min: 0.5, max: 1.4, step: 0.1, v: 1.2 }], chk: [{ k: 'warp', label: 'شوّه المضلع الثاني' }],
    ok: (P) => isConvex([P.A, P.B, P.C, P.D]) && polyArea([P.A, P.B, P.C, P.D]) > 1500,
    sample() { for (;;) { const P = { A: { x: rnd(15, 135), y: rnd(90, 210) }, B: { x: rnd(15, 135), y: rnd(90, 210) }, C: { x: rnd(15, 135), y: rnd(90, 210) }, D: { x: rnd(15, 135), y: rnd(90, 210) }, k: Math.round(rnd(5, 14)) / 10, warp: 0 }; if (this.ok(P)) return P; } },
    calc(P) {
      const v = [P.A, P.B, P.C, P.D], cx = v.reduce((s, p) => s + p.x, 0) / 4, cy = v.reduce((s, p) => s + p.y, 0) / 4, k = P.k;
      const w = v.map((p, i) => ({ x: 255 + (p.x - cx) * k + (P.warp && i === 3 ? 22 : 0), y: 150 + (p.y - cy) * k + (P.warp && i === 3 ? -20 : 0) }));
      const side = (q, i) => dist(q[i], q[(i + 1) % 4]), an = (q, i) => ang(q[(i + 3) % 4], q[i], q[(i + 1) % 4]);
      const rat = [0, 1, 2, 3].map((i) => side(w, i) / side(v, i)), per = w.reduce((s, p, i) => s + side(w, i), 0) / v.reduce((s, p, i) => s + side(v, i), 0), ar = polyArea(w) / polyArea(v);
      const rows = [['نسب الأضلاع المتناظرة', rat.map((x) => toAr(x, 2)).join(' ، '), 0, 0], ['فرق الزوايا المتناظرة الأكبر', Math.max(0, 1, 2, 3, ...[0, 1, 2, 3].map((i) => Math.abs(an(w, i) - an(v, i)))) - 3, 0, 0], ['نسبة المحيطين', per, 0, 1], ['نسبة المساحتين', ar, 0, 1], ['مربع نسبة التكبير', k * k, 0, 1]];
      rows[1][1] = Math.max(...[0, 1, 2, 3].map((i) => Math.abs(an(w, i) - an(v, i))));
      return { rows, eq: P.warp ? [] : [[per, k], [ar, k * k], [Math.max(...rat), Math.min(...rat)], [rows[1][1], 0]], w, warp: P.warp };
    },
    draw(P, d, r) { d.poly([P.A, P.B, P.C, P.D]); d.poly(r.w, 1); d.tag(r.warp ? 'تشوّه التناسب والزوايا: لم يعد التشابه قائمًا' : 'مضلعان متشابهان', !r.warp); },
    concl: 'مع التشابه كانت نسب الأضلاع متساوية، والزوايا متساوية، ونسبة المساحتين = مربع نسبة التشابه. وعند التشويه فُقد التشابه.',
    proof: 'تطابق الزوايا وتناسب الأضلاع شرطان معًا للتشابه في المضلعات (في المثلثات يكفي أحدهما). المساحة تتناسب مع مربع الأطوال لأن لها بُعدين.'
  });

  /* تشابه المثلثات AA */
  M.push({
    id: 'sim-tri-aa', g: 'g3', lesson: 'تشابه المثلثات', title: 'تشابه المثلثات: زاويتان متساويتان تكفي',
    claim: 'إذا تساوت زاويتان في مثلث مع زاويتين في مثلث آخر فالمثلثان متشابهان: الزاوية الثالثة متساوية وأطوال الأضلاع المتناظرة متناسبة.',
    cond: 'نبني المثلث الثاني من زاويتين فقط (ب، ج) وطول قاعدة نختاره. فعّل «حرّر الزاوية الثانية» لتبني المثلث الثاني بزاوية واحدة فقط مطابقة.',
    q: 'مثلثان فيهما زاويتان متناظرتان متساويتان. ماذا نتوقع عن أضلاعهما؟',
    opts: ['متناسبة', 'متساوية', 'لا علاقة'], a: 0,
    pts: { A: [60, 60], B: [30, 200], C: [150, 200] }, bnd: [15, 165, 30, 230],
    ctrl: [{ k: 'k', label: 'طول قاعدة المثلث الثاني', min: 40, max: 150, step: 5, v: 110 }, { k: 'dc', label: 'زاوية ج في المثلث الثاني (عند التحرير)', min: 15, max: 100, step: 1, v: 55 }], chk: [{ k: 'free', label: 'حرّر الزاوية الثانية (زاوية واحدة فقط مطابقة)' }],
    ok: (P) => triOK(P.A, P.B, P.C),
    sample() { for (;;) { const P = { A: { x: rnd(15, 165), y: rnd(30, 230) }, B: { x: rnd(15, 165), y: rnd(30, 230) }, C: { x: rnd(15, 165), y: rnd(30, 230) }, k: rnd(40, 150) }; if (this.ok(P)) { P.dc = Math.round(ang(P.A, P.C, P.B)); return P; } } },
    calc(P) {
      const b = ang(P.A, P.B, P.C), c = ang(P.A, P.C, P.B), a = 180 - b - c, s = P.k;
      const c2raw = P.free ? P.dc : c; if (!P.free) P.dc = Math.round(c);
      const c2 = Math.max(15, Math.min(c2raw, 170 - b));
      const E = { x: 190, y: 230 };
      const ED = s * Math.sin(c2 * D2R) / Math.sin((b + c2) * D2R);
      const Dx = E.x + ED * Math.cos(b * D2R), Dy = E.y - ED * Math.sin(b * D2R), Fx = 190 + s, Fy = 230;
      let ff = 1;
      [[Dx, Dy], [Fx, Fy]].forEach((p) => { const dx = p[0] - E.x, dy = p[1] - E.y; if (dx > 0) ff = Math.min(ff, 145 / dx); if (dx < 0) ff = Math.min(ff, -8 / dx); if (dy > 0) ff = Math.min(ff, 58 / dy); if (dy < 0) ff = Math.min(ff, -196 / dy); });
      ff = Math.min(1, ff);
      const D = { x: Dx, y: Dy }, F = { x: Fx, y: Fy };
      const a2 = ang(E, D, F);
      const r1 = dist(E, F) / dist(P.B, P.C), r2 = dist(D, E) / dist(P.A, P.B), r3 = dist(D, F) / dist(P.A, P.C);
      const par = Math.abs(c2 - c) < 0.5 && c2raw <= 170 - b;
      return { rows: [['∠أ', a, 0], ['∠د (لم نحدده نحن)', a2, 1], ['هـ و / ب ج', r1], ['د هـ / أ ب', r2], ['د و / أ ج', r3]], eq: par ? [[a, a2], [r1, r2], [r2, r3]] : [], D, E, F, par, ff };
    },
    draw(P, d, r) {
      d.poly([P.A, P.B, P.C]); d.angle(P.A, P.B, P.C); d.angle(P.A, P.C, P.B);
      const T = (p) => ({ x: r.E.x + (p.x - r.E.x) * r.ff, y: r.E.y + (p.y - r.E.y) * r.ff });
      const Dp = T(r.D), Fp = T(r.F);
      d.poly([Dp, r.E, Fp], 1);
      d.angle(Dp, r.E, Fp, ' '); d.angle(Dp, Fp, r.E, ' ');
      d.txt({ x: r.E.x - 14, y: r.E.y + 26 }, toAr(ang(Dp, r.E, Fp), 0) + '°');
      d.txt({ x: Fp.x + 14, y: Fp.y + 26 }, toAr(ang(Dp, Fp, r.E), 0) + '°');
      d.tag(r.par ? 'زاويتان متساويتان: المثلثان متشابهان' : 'زاوية واحدة فقط متساوية: لا يتحقق التشابه', r.par);
    },
    concl: 'الزاوية الثالثة تساوت وحدها، ونسب الأضلاع الثلاث تساوت، لكل شكل جرّبته.',
    proof: 'البرهان: الزاوية الثالثة تساوي ١٨٠° ناقص الزاويتين، ثم قانون الجيب (أو رسم مواز) يثبت تناسب الأضلاع.'
  });

  /* التناسب في المثلث (مستقيم يوازي ضلعًا) */
  M.push({
    id: 'thales', g: 'g3', lesson: 'تشابه المثلثات', title: 'مستقيم يوازي ضلعًا في مثلث',
    claim: 'إذا رُسم مستقيم يوازي أحد أضلاع مثلث ويقطع الضلعين الآخرين، فإنه يقسمهما إلى أجزاء متناسبة، ويكوّن مثلثًا مشابهًا للمثلث الأصلي.',
    cond: 'هـ و ∥ ب ج. النموذج يرسم المستقيم موازيًا دائمًا. فعّل «حرّر موضع هـ» وحرّك منزلقه ليكسر التوازي.',
    q: 'د هـ توازي ب ج. كيف تتقارن النسبتان أد : دب وأهـ : هـج؟',
    opts: ['متساويتان', 'الأولى أكبر', 'لا علاقة'], a: 0,
    pts: { A: [170, 40], B: [50, 250], C: [300, 240] }, ctrl: [{ k: 't', label: 'موضع د على أب (نسبة أد : أب)', min: 0.2, max: 0.9, step: 0.05, v: 0.5 }, { k: 't2', label: 'موضع هـ على أج (يُفعَّل عند التحرير)', min: 0.2, max: 0.9, step: 0.05, v: 0.5 }], chk: [{ k: 'free', label: 'حرّر موضع هـ (يكسر التوازي)' }],
    ok: (P) => triOK(P.A, P.B, P.C),
    sample() { const P = M[0].sample(); const t = Math.round(rnd(2, 9)) / 10; return { A: P.A, B: P.B, C: P.C, t, t2: t }; },
    calc(P) { const t2 = P.free ? (P.t2 == null ? P.t : P.t2) : P.t; if (!P.free) P.t2 = P.t; const D = add(P.A, mul(sub(P.B, P.A), P.t)), E = add(P.A, mul(sub(P.C, P.A), t2)); const r1 = dist(P.A, D) / dist(D, P.B), r2 = dist(P.A, E) / dist(E, P.C); const par = Math.abs(P.t - t2) < 1e-9; return { rows: [['أد : دب', r1], ['أهـ : هـج', r2], ['د هـ : ب ج', dist(D, E) / dist(P.B, P.C)], ['الفرق ∠أدهـ − ∠أبج', Math.abs(ang(P.A, D, E) - ang(P.A, P.B, P.C)), 1]], eq: par ? [[r1, r2], [ang(P.A, D, E), ang(P.A, P.B, P.C)]] : [], D, E, par }; },
    draw(P, d, r) { d.poly([P.A, P.B, P.C]); d.seg(r.D, r.E, 1); d.label(r.D, 'د', -18, 4); d.label(r.E, 'هـ', 14, 8); d.tag(r.par ? 'د هـ ∥ ب ج: النسبتان متساويتان' : 'د هـ غير موازٍ لـ ب ج: لا تتساوى النسب', r.par); },
    concl: 'النسبتان تساوتا دائمًا، والمثلث الصغير كان مشابهًا للكبير بنسبة أد : أب.',
    proof: 'البرهان: الزاويتان المتناظرتان متساويتان للتوازي، فالمثلثان متشابهان (زاويتان)، ومنه تناسب الأضلاع.'
  });

  /* التمدد */
  M.push({
    id: 'dilation', g: 'g3', lesson: 'التمدد', title: 'التمدد: تكبير بنسبة من مركز',
    claim: 'التمدد بنسبة ك ومركز م: كل نقطة أ تذهب إلى أ′ على الشعاع م أ بحيث م أ′ = ك × م أ. الشكل الناتج مشابه للأصلي: أطواله ك مرة، وزواياه نفسها، ومساحته ك² مرة.',
    cond: 'ك موجبة هنا (٠٫٥ إلى ٢٫٥).',
    q: 'عند التمدد بنسبة ك = ٢، ماذا يحدث لأطوال الأضلاع والزوايا؟',
    opts: ['الأطوال ×٢ والزوايا كما هي', 'الأطوال ×٢ والزوايا ×٢', 'الأطوال كما هي'], a: 0,
    pts: { O: [30, 285], A: [90, 250], B: [140, 205], C: [65, 180] }, bnd: [15, 325, 15, 285],
    ctrl: [{ k: 'k', label: 'نسبة التمدد ك', min: 0.5, max: 2.5, step: 0.1, v: 1.5 }],
    ok: (P) => triOK(P.A, P.B, P.C),
    sample() { for (;;) { const P = { O: { x: rnd(15, 325), y: rnd(15, 285) }, A: { x: rnd(15, 325), y: rnd(15, 285) }, B: { x: rnd(15, 325), y: rnd(15, 285) }, C: { x: rnd(15, 325), y: rnd(15, 285) }, k: Math.round(rnd(5, 25)) / 10 }; if (this.ok(P)) return P; } },
    calc(P) { const f = (p) => add(P.O, mul(sub(p, P.O), P.k)), A2 = f(P.A), B2 = f(P.B), C2 = f(P.C); return { rows: [['م أ′ / م أ', dist(P.O, A2) / dist(P.O, P.A)], ['أ′ب′ / أب', dist(A2, B2) / dist(P.A, P.B)], ['فرق الزاويتين عند ب', Math.abs(ang(A2, B2, C2) - ang(P.A, P.B, P.C))], ['مساحة الصورة / الأصل', area3(A2, B2, C2) / area3(P.A, P.B, P.C)]], eq: [[dist(A2, B2) / dist(P.A, P.B), P.k], [dist(B2, C2) / dist(P.B, P.C), P.k], [ang(A2, B2, C2), ang(P.A, P.B, P.C)], [area3(A2, B2, C2) / area3(P.A, P.B, P.C), P.k * P.k]], A2, B2, C2 }; },
    draw(P, d, r) { d.poly([P.A, P.B, P.C]); d.poly([r.A2, r.B2, r.C2], 1); d.seg(P.O, r.A2, 2); d.seg(P.O, r.B2, 2); d.seg(P.O, r.C2, 2); d.dot(P.O, 1); d.label(P.O, 'م'); const placed = [], occ = [P.O, P.A, P.B, P.C, r.A2, r.B2, r.C2]; [[r.A2, 'أ′'], [r.B2, 'ب′'], [r.C2, 'ج′']].forEach(([q, t]) => { let best = null, bs = -1; for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, c = { x: q.x + Math.cos(a) * 26, y: q.y + Math.sin(a) * 26 }; if (c.x < 10 || c.x > 330 || c.y < 22 || c.y > 270) continue; let sc = 1e9; occ.concat(placed).forEach((o) => { if (o !== q) sc = Math.min(sc, dist(c, o)); }); if (sc > bs) { bs = sc; best = { a, c }; } } if (!best) best = { a: 0, c: { x: q.x + 26, y: q.y } }; placed.push(best.c); d.dot(q, 1); d.seg({ x: q.x + Math.cos(best.a) * 4, y: q.y + Math.sin(best.a) * 4 }, { x: q.x + Math.cos(best.a) * 17, y: q.y + Math.sin(best.a) * 17 }); d.label(best.c, t, -5, 5, '#d9a520'); }); },
    concl: 'الأطوال تضاعفت ك مرة، والزوايا بقيت، والمساحة تضاعفت ك² مرة.',
    proof: 'تتناسب كل المسافات مع ك لأن م أ′ = ك·م أ لكل نقطة، فالمثلثان متشابهان بالتناسب الثلاثي (SSS)، والمساحة تتناسب مع مربع الأطوال.'
  });

  /* النسب المثلثية */
  M.push({
    id: 'trig', g: 'g3', lesson: 'النسب المثلثية للزاوية الحادة', title: 'النسب المثلثية تتعلق بالزاوية فقط',
    claim: 'في المثلث القائم، جا θ = المقابل ÷ الوتر، جتا θ = المجاور ÷ الوتر، ظا θ = المقابل ÷ المجاور. وقيمها تتعلق بالزاوية θ وحدها، لا بحجم المثلث.',
    cond: 'مثلث قائم الزاوية عند ج؛ θ زاوية حادة.',
    q: 'لو كبّرنا المثلث القائم مع إبقاء الزاوية θ كما هي، ماذا يحدث لقيمة جا θ؟',
    opts: ['تزيد', 'تبقى ثابتة', 'تقل'], a: 1,
    ctrl: [{ k: 'th', label: 'الزاوية θ', min: 10, max: 80, step: 1, v: 35 }, { k: 'h', label: 'طول الوتر', min: 80, max: 230, step: 5, v: 160 }],
    ok: () => true,
    sample() { return { th: rnd(10, 80), h: rnd(80, 230) }; },
    calc(P) { const t = P.th * D2R, o = P.h * Math.sin(t), a = P.h * Math.cos(t); return { rows: [['المقابل', o, 0], ['المجاور', a, 0], ['المقابل ÷ الوتر', o / P.h, 0, 1], ['المجاور ÷ الوتر', a / P.h, 0, 1], ['المقابل ÷ المجاور', o / a, 0, 1]], eq: [[o / P.h, Math.sin(t)], [a / P.h, Math.cos(t)], [o / a, Math.tan(t)], [o * o + a * a, P.h * P.h]], o, a, dec: 3 }; },
    draw(P, d, r) { const C = { x: 50, y: 260 }, B = { x: 50 + r.a * 1.1, y: 260 }, A = { x: 50 + r.a * 1.1, y: 260 - r.o * 1.1 }; d.poly([C, B, A]); d.rightMark(B, C, A); d.angle(A, C, B, 'θ'); const m1 = mid(A, B), m2 = mid(C, B), m3 = mid(C, A); d.txt({ x: m1.x + 26, y: m1.y + 4 }, 'مقابل'); d.txt({ x: m2.x, y: m2.y + 20 }, 'مجاور'); d.txt({ x: m3.x - 22, y: m3.y - 10 }, 'وتر'); },
    concl: 'غيّرتَ الحجم فتغيّر الضلعان، لكن النسب الثلاث لم تتغير. وعند تغيير θ تغيّرت.',
    proof: 'المثلثان القائمان بنفس الزاوية الحادة متشابهان (زاويتان)، فنسب أضلاعهما المتناظرة متساوية. هذه هي فكرة النسب المثلثية.'
  });

  /* الزوايا الخاصة */
  M.push({
    id: 'special', g: 'g3', lesson: 'النسب المثلثية لبعض الزوايا الخاصة', title: 'الزوايا ٣٠° و٤٥° و٦٠°',
    claim: 'جا ٣٠° = ½ ، جا ٤٥° = √٢/٢ ، جا ٦٠° = √٣/٢ ، وجتا الزاوية = جا متممتها.',
    cond: 'نبني المثلثين: نصف مثلث متساوي الأضلاع (٣٠-٦٠-٩٠) ونصف مربع (٤٥-٤٥-٩٠).',
    q: 'ما قيمة جا ٣٠°؟',
    opts: ['½', '√٣/٢', '١'], a: 0,
    ctrl: [{ k: 'sel', label: 'الزاوية', min: 0, max: 2, step: 1, v: 0, names: ['٣٠°', '٤٥°', '٦٠°'] }],
    ok: () => true,
    sample() { return { sel: Math.floor(Math.random() * 3) }; },
    calc(P) {
      const t = [30, 45, 60][P.sel], ex = [[0.5, Math.sqrt(3) / 2, 1 / Math.sqrt(3)], [Math.SQRT1_2, Math.SQRT1_2, 1], [Math.sqrt(3) / 2, 0.5, Math.sqrt(3)]][P.sel];
      const sides = [[1, Math.sqrt(3), 2], [1, 1, Math.SQRT2], [Math.sqrt(3), 1, 2]][P.sel];
      const nm = [['½', '√٣/٢', '١/√٣'], ['√٢/٢', '√٢/٢', '١'], ['√٣/٢', '½', '√٣']][P.sel];
      const s = Math.sin(t * D2R), c = Math.cos(t * D2R), tn = Math.tan(t * D2R);
      return { rows: [['جا ' + toAr(t, 0) + '°', toAr(s, 3) + '  =  ' + nm[0], 0, 0], ['جتا ' + toAr(t, 0) + '°', toAr(c, 3) + '  =  ' + nm[1], 0, 0], ['ظا ' + toAr(t, 0) + '°', toAr(tn, 3) + '  =  ' + nm[2], 0, 0]], eq: [[s, ex[0]], [c, ex[1]], [tn, ex[2]], [sides[0] / sides[2], s]], t, sides, nm, ex, s, c, tn };
    },
    draw(P, d, r) {
      const u = 80, a = r.sides, nmS = [['١', '√٣', '٢'], ['١', '١', '√٢'], ['√٣', '١', '٢']][P.sel];
      const C = { x: 70, y: 255 }, Bp = { x: 70 + a[1] * u, y: 255 }, Ap = { x: 70 + a[1] * u, y: 255 - a[0] * u };
      d.poly([C, Bp, Ap]); d.rightMark(Bp, C, Ap); d.angle(Ap, C, Bp, toAr(r.t, 0) + '°');
      d.txt({ x: Bp.x + 16, y: (Bp.y + Ap.y) / 2 + 4 }, nmS[0]);
      d.txt({ x: (C.x + Bp.x) / 2, y: 275 }, nmS[1]);
      d.txt({ x: (C.x + Ap.x) / 2 - 12, y: (C.y + Ap.y) / 2 - 8 }, nmS[2]);
      d.tag('الأضلاع بالنسبة لوحدة الطول (مقابل، مجاور، وتر)', true);
    },
    fmt(rw) { return rw; },
    concl: 'النسب الثلاث ظهرت بقيم جذرية دقيقة من أطوال المثلث نفسه، وهي تطابق ما تعطيه الآلة الحاسبة.',
    proof: 'البرهان: مثلث متساوي الأضلاع ضلعه ٢ ينقسم بالارتفاع إلى مثلثين ٣٠-٦٠-٩٠ أضلاعهما ١، √٣، ٢. ونصف مربع ضلعه ١ يعطي ٤٥-٤٥-٩٠ بأضلاع ١، ١، √٢.'
  });

  /* الميل: التوازي والتعامد */
  M.push({
    id: 'slopes', g: 'g3', lesson: 'العلاقة بين ميلي المستقيمين المتوازيين والمتعامدين', title: 'ميل المستقيمين المتوازيين والمتعامدين',
    claim: 'المستقيمان المتوازيان لهما الميل نفسه. والمستقيمان المتعامدان حاصل ضرب ميليهما = −١.',
    cond: 'اختر الوضع «متوازيان» أو «متعامدان»، وحرّك النقطتين لتغيير المستقيم الأول (النموذج يمنع الوضع الرأسي لأن ميله غير معرّف). فعّل «حرّر المستقيم الثاني» وحرّك منزلق زاويته لتكسر العلاقة — جرّب قيمًا قريبة من التعامد.',
    q: 'مستقيم ميله ٢، ومستقيم آخر عمودي عليه. كم ميل الثاني؟',
    opts: ['−٢', '−½', '½'], a: 1,
    pts: { P: [90, 220], Q: [190, 120] }, bnd: [15, 325, 15, 285],
    ctrl: [{ k: 'mode', label: 'الوضع', min: 0, max: 1, step: 1, v: 1, names: ['متوازيان', 'متعامدان'] }, { k: 'a2', label: 'زاوية المستقيم الثاني (عند التحرير)', min: -80, max: 80, step: 1, v: 30 }], chk: [{ k: 'free', label: 'حرّر المستقيم الثاني (يكسر العلاقة)' }],
    ok: (P) => Math.abs(P.P.x - P.Q.x) > 12 && Math.abs(P.P.y - P.Q.y) > 12,
    sample() { for (;;) { const P = { P: { x: rnd(40, 300), y: rnd(40, 260) }, Q: { x: rnd(40, 300), y: rnd(40, 260) }, mode: Math.round(Math.random()) }; if (this.ok(P)) return P; } },
    calc(P) {
      const dx = P.Q.x - P.P.x, dy = -(P.Q.y - P.P.y), m1 = dy / dx;
      const v2 = P.free ? { x: Math.cos(P.a2 * D2R), y: Math.sin(P.a2 * D2R) } : (P.mode ? { x: -dy, y: dx } : { x: dx, y: dy });
      const m2 = v2.y / v2.x;
      const par = P.mode ? Math.abs(m1 * m2 + 1) < 0.03 : Math.abs(m1 - m2) < 0.01;
      return { rows: [['ميل المستقيم الأول', m1, 0], ['ميل الثاني', m2, 0], ['حاصل الضرب', m1 * m2, 1]], eq: par ? [P.mode ? [m1 * m2, -1] : [m1, m2]] : [], v2, mode: P.mode, par };
    },
    draw(P, d, r) {
      const ext = (p, v) => [add(p, mul({ x: v.x, y: -v.y }, -400 / Math.hypot(v.x, v.y))), add(p, mul({ x: v.x, y: -v.y }, 400 / Math.hypot(v.x, v.y)))];
      const v1 = { x: P.Q.x - P.P.x, y: -(P.Q.y - P.P.y) }, a = ext(P.P, v1), O2 = { x: 120, y: 90 }, b = ext(O2, r.v2);
      d.clipLine(a[0], a[1]); d.clipLine(b[0], b[1], 1); d.dot(O2, 1);
      const mp = mid(P.P, P.Q), n1 = Math.hypot(v1.x, v1.y), pp1 = { x: -v1.y / n1 * 15, y: v1.x / n1 * 15 };
      d.txt({ x: mp.x + pp1.x, y: mp.y + pp1.y }, 'الأول');
      const n2 = Math.hypot(r.v2.x, r.v2.y), pp2 = { x: -r.v2.y / n2 * 15, y: r.v2.x / n2 * 15 };
      d.txt({ x: O2.x + pp2.x, y: O2.y + pp2.y }, 'الثاني', '#b8860b');
      d.tag(r.par ? (r.mode ? 'متعامدان: حاصل ضرب الميلين = −١' : 'متوازيان: الميلان متساويان') : 'العلاقة غير محفوظة: لا تساوي مضمونًا ولا تعامد مضمونًا', r.par);
    },
    concl: 'في وضع التوازي تساوى الميلان، وفي وضع التعامد كان حاصل الضرب −١ دائمًا.',
    proof: 'البرهان: متجه الاتجاه (س، ص) يدور ٩٠° إلى (−ص، س)، فيصير الميل −س/ص، وحاصل ضربه في ص/س = −١.'
  });

  /* معادلة الخط المستقيم */
  M.push({
    id: 'line-eq', g: 'g3', lesson: 'معادلة الخط المستقيم', title: 'معادلة الخط المستقيم من نقطتين',
    claim: 'المستقيم المار بنقطتين (س١، ص١) و(س٢، ص٢) ميله م = (ص٢ − ص١) ÷ (س٢ − س١)، ومعادلته ص = م س + ج حيث ج الجزء المقطوع من محور الصادات.',
    cond: 'س١ ≠ س٢ (المستقيم غير رأسي). النقاط على شبكة بخطوة واحدة.',
    q: 'نقطتان على المستقيم، إحداهما (٠، ٢). ماذا يخبرنا الرقم ٢ في المعادلة ص = م س + ٢؟',
    opts: ['الميل', 'الجزء المقطوع من محور الصادات', 'الجزء المقطوع من محور السينات'], a: 1,
    pts: { P: [130, 190], Q: [250, 70] }, grid: true,
    ok: (P) => Math.abs(P.P.x - P.Q.x) > 1,
    sample() { for (;;) { const P = { P: { x: 170 + 20 * Math.round(rnd(-6, 6)), y: 150 + 20 * Math.round(rnd(-6, 6)) }, Q: { x: 170 + 20 * Math.round(rnd(-6, 6)), y: 150 + 20 * Math.round(rnd(-6, 6)) } }; if (this.ok(P)) return P; } },
    calc(P) {
      const x1 = (P.P.x - 170) / 20, y1 = (150 - P.P.y) / 20, x2 = (P.Q.x - 170) / 20, y2 = (150 - P.Q.y) / 20, m = (y2 - y1) / (x2 - x1), c = y1 - m * x1;
      return { rows: [['(س١ ، ص١)', '(' + toAr(x1, 0) + ' ، ' + toAr(y1, 0) + ')', 0, 0], ['(س٢ ، ص٢)', '(' + toAr(x2, 0) + ' ، ' + toAr(y2, 0) + ')', 0, 0], ['الميل م', m, 0, 1], ['ج (يقطع الصادات)', c, 0, 1], ['تحقق: م × س٢ + ج', m * x2 + c, 0, 0], ['ص٢', y2, 0, 0]], eq: [[m * x1 + c, y1], [m * x2 + c, y2]], m, c };
    },
    draw(P, d, r) { d.grid(); d.clipLine({ x: 10, y: 150 - 20 * (r.m * (10 - 170) / 20 + r.c) }, { x: 330, y: 150 - 20 * (r.m * (330 - 170) / 20 + r.c) }); d.dot({ x: 170, y: 150 - 20 * r.c }, 1); },
    concl: 'الميل والجزء المقطوع حُسبا من النقطتين، وتحققت النقطتان في المعادلة الناتجة.',
    proof: 'الميل ثابت لأي نقطتين على المستقيم، ومن ثم ص − ص١ = م(س − س١) ومنها ص = م س + ج حيث ج = ص١ − م س١.'
  });

  /* قوة القوة */
  M.push({
    id: 'power-power', g: 'g3', lesson: 'قوى القوى', title: 'قانون قوة القوة',
    claim: '(أ^م)^ن = أ^(م × ن) لأي عدد حقيقي أ لا يساوي الصفر وأي عددين صحيحين م، ن.',
    cond: 'أ ≠ ٠. هنا أ ∈ {٢، ٣}، وم، ن موجبان.',
    q: '(٢³)² يساوي ٢ مرفوعة لأي أس؟',
    opts: ['٥', '٦', '٩'], a: 1,
    ctrl: [{ k: 'a', label: 'الأساس أ', min: 2, max: 3, step: 1, v: 2 }, { k: 'm', label: 'م', min: 1, max: 4, step: 1, v: 3 }, { k: 'n', label: 'ن', min: 1, max: 4, step: 1, v: 2 }],
    ok: () => true,
    sample() { return { a: 2 + Math.floor(Math.random() * 2), m: 1 + Math.floor(Math.random() * 4), n: 1 + Math.floor(Math.random() * 4) }; },
    calc(P) { const x = Math.pow(Math.pow(P.a, P.m), P.n), y = Math.pow(P.a, P.m * P.n); return { rows: [['عدد العوامل (م × ن)', P.m * P.n, 0, 0], ['(أ^م)^ن', x, 0, 0], ['أ^(م×ن)', y, 0, 1]], eq: [[x, y]], dec: 0 }; },
    draw(P, d) { d.dots(P.m, P.n); },
    concl: 'عدد العوامل المضروبة = م × ن، فالأس الجديد حاصل ضرب الأسّين (لا مجموعهما).',
    proof: '(أ^م)^ن = أ^م × أ^م × … (ن مرة) = أ^(م+م+…+م) = أ^(م×ن).'
  });

  /* ---------- محرك الرسم ---------- */
  /* حفظ الحالات ومشاركتها: لقطة حالة (أرقام + إحداثيات نقاط) لكل حالة مسجّلة، والعرض يُشتق من حساب النموذج نفسه لا من نص محفوظ. */
  const LSOBS = (id) => 'threc:' + id;
  const b64u = (s) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const b64ud = (s) => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return decodeURIComponent(escape(atob(s))); };
  const numOk = (v, b) => typeof v === 'number' && isFinite(v) && Math.abs(v) <= (b || 1e6);
  const keyOk = (k) => /^[A-Za-z0-9_]{1,16}$/.test(k);
  /* لقطة: n قيم رقمية، q إحداثيات نقاط — مفاتيح النموذج فقط */
  const snapOf = (m, P) => {
    const n = {}, q = {};
    Object.keys(P).forEach((k) => { const v = P[k]; if (typeof v === 'number' && isFinite(v)) n[k] = Math.round(v * 1000) / 1000; else if (v && typeof v === 'object' && numOk(v.x, 4000) && numOk(v.y, 4000)) q[k] = [Math.round(v.x * 10) / 10, Math.round(v.y * 10) / 10]; });
    return { n, q };
  };
  const snapShape = (sn) => {
    if (!sn || typeof sn !== 'object') return null;
    const n = {}, q = {}, jn = sn.n || {}, jq = sn.q || {};
    if (Object.keys(jn).length + Object.keys(jq).length > 40) return null;
    for (const k of Object.keys(jn)) { if (!keyOk(k) || !numOk(jn[k])) return null; n[k] = jn[k]; }
    for (const k of Object.keys(jq)) { const a = jq[k]; if (!keyOk(k) || !Array.isArray(a) || a.length !== 2 || !numOk(a[0], 4000) || !numOk(a[1], 4000)) return null; q[k] = [a[0], a[1]]; }
    return { n, q };
  };
  /* تطبيق إحداثيات على P مع قيود النموذج (حدود الرسم، قيد الدائرة، fix، ok) — يعيد false إن كانت الحالة غير صالحة */
  /* تحقّق نطاق النموذج: اللقطة المخزّنة يجب أن تطابق قيود النموذج فعليًا، وأي قيمة خارج النطاق تُرفض ولا تُطابَق بالتثبيت */
  const inModelRange = (m, sn) => {
    const EPS = 0.5;
    for (const k of Object.keys(sn.n || {})) {
      const c = (m.ctrl || []).find((x) => x.k === k);
      if (c) {
        if (sn.n[k] < c.min - EPS || sn.n[k] > c.max + EPS) return false;
        if (c.step) { const t = (sn.n[k] - c.min) / c.step; if (Math.abs(t - Math.round(t)) > 0.02) return false; }
      }
      else if ((m.chk || []).some((x) => x.k === k)) { if (sn.n[k] !== 0 && sn.n[k] !== 1) return false; }
    }
    const bnd = m.bnd || [15, 325, 15, 285];
    for (const k of Object.keys(sn.q || {})) {
      if (!m.pts || !m.pts[k]) return false;
      const a = sn.q[k];
      if (a[0] < bnd[0] - EPS || a[0] > bnd[1] + EPS || a[1] < (bnd[2] != null ? bnd[2] : 15) - EPS || a[1] > (bnd[3] != null ? bnd[3] : 285) + EPS) return false;
      /* إسقاط النقاط المقيدة بالدائرة شعاعي من المركز: يحافظ على الاتجاه والزوايا، فلا يغيّر الهندسة المشتقة؛ يُرفض فقط مركز الدائرة نفسه (اتجاه غير معرّف) */
      if (m.circ && (k === 'P' || k === 'Q')) { const dx = a[0] - m.circ.c[0], dy = a[1] - m.circ.c[1]; if (Math.hypot(dx, dy) < 2) return false; }
    }
    return true;
  };
  const applyPts = (m, P, q) => {
    const bnd = m.bnd || [15, 325, 15, 285], old = {};
    const keys = Object.keys(q || {});
    for (const k of keys) { if (!P[k] || typeof P[k] !== 'object') return false; old[k] = { x: P[k].x, y: P[k].y }; }
    for (const k of keys) {
      let x = Math.min(bnd[1], Math.max(bnd[0], q[k][0])), y = Math.min(bnd[3] != null ? bnd[3] : 285, Math.max(bnd[2] != null ? bnd[2] : 15, q[k][1]));
      if (m.circ && (k === 'P' || k === 'Q')) { const c = { x: m.circ.c[0], y: m.circ.c[1] }, vx = x - c.x, vy = y - c.y, nn = Math.hypot(vx, vy) || 1; x = c.x + vx / nn * m.circ.r; y = c.y + vy / nn * m.circ.r; }
      P[k].x = x; P[k].y = y; if (m.fix) m.fix(P, k);
    }
    if (keys.length && m.ok && !m.ok(P)) { for (const k of keys) { P[k].x = old[k].x; P[k].y = old[k].y; if (m.fix) m.fix(P, k); } return false; }
    return true;
  };
  const freshP = (m) => {
    const P = {};
    Object.keys(m.pts || {}).forEach((k) => { P[k] = { x: m.pts[k][0], y: m.pts[k][1] }; });
    (m.ctrl || []).forEach((c) => { P[c.k] = c.v; });
    (m.chk || []).forEach((c) => { P[c.k] = 0; });
    return P;
  };
  const applyNums = (m, P, n) => {
    for (const k of Object.keys(n || {})) {
      if (typeof P[k] !== 'number') continue;
      const c = (m.ctrl || []).find((x) => x.k === k); let v = n[k];
      if (c) { v = Math.min(c.max, Math.max(c.min, v)); if (c.step) v = Math.round(v / c.step) * c.step; }
      if (c && c.step && !isFinite(v)) continue;
      P[k] = v;
      if (m.tie && k === 'b') P.c = v; else if (m.tie && k === 'c') P.b = v;
    }
    if (m.ring && typeof P.n === 'number') { const t = []; for (let i = 0; i < 10; i++) t.push(-Math.PI / 2 + i * 2 * Math.PI / P.n); P.th = t; }
  };
  /* اشتقاق الحالة من حساب النموذج: يعيد null إن كانت اللقطة غير صالحة أو الشرط غير متحقق */
  const deriveCase = (m, sn) => {
    try {
      if (!inModelRange(m, sn)) return null;
      const P = freshP(m); applyNums(m, P, sn.n);
      if (!applyPts(m, P, sn.q)) return null;
      if (m.tie) P.c = P.b;
      const R = m.calc(P);
      if (!R || !R.eq || !R.eq.length) return null;
      const key = R.rows.map((r) => (typeof r[1] === 'number' ? toAr(r[1], 1) : r[1])).join('|');
      const dd = R.dec != null ? (R.dec === 0 ? 0 : 2) : 1;
      const txt = R.rows.filter((r) => r[0] !== '').map((r) => r[0] + ': ' + (typeof r[1] === 'number' ? toAr(r[1], dd) : r[1])).join(' | ');
      if (txt.length > 800) return null;
      return { key, txt, s: sn };
    } catch (e) { return null; }
  };
  const loadSnaps = (id) => { try { const a = JSON.parse(localStorage.getItem(LSOBS(id)) || '[]'); return Array.isArray(a) ? a.map((o) => snapShape(o && o.s)).filter(Boolean).slice(0, 12) : []; } catch (e) { return []; } };
  const saveObs = (id, obs) => { try { localStorage.setItem(LSOBS(id), JSON.stringify(obs.slice(0, 12).map((o) => ({ s: o.s })))); } catch (e) { /* التخزين غير متاح */ } };
  const encState = (m, P, obs) => { const cur = snapOf(m, P); return 'v2.' + b64u(JSON.stringify({ n: cur.n, q: cur.q, o: (obs || []).slice(0, 12).map((o) => o.s) })); };
  const decState = (s) => {
    try {
      if (typeof s !== 'string' || s.length > 8000 || s.indexOf('v2.') !== 0) return null;
      const j = JSON.parse(b64ud(s.slice(3))); if (!j || typeof j !== 'object') return null;
      const cur = snapShape({ n: j.n, q: j.q }); if (!cur) return null;
      const o = (Array.isArray(j.o) ? j.o : []).slice(0, 12).map(snapShape);
      if (o.some((x) => !x)) return null;
      return { snap: cur, o };
    } catch (e) { return null; }
  };
  const hashState = () => { const q = location.hash.split('?')[1] || ''; const mm = q.match(/(?:^|&)st=([^&]+)/); return mm ? decState(decodeURIComponent(mm[1])) : null; };
  function mount(host, m) {
    host.innerHTML = '';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('width', '100%'); svg.setAttribute('class', 'labsvgel th-svg');
    svg.style.touchAction = 'none';
    host.appendChild(svg);
    const gDyn = document.createElementNS(NS, 'g'), gHan = document.createElementNS(NS, 'g');
    const gPr = document.createElementNS(NS, 'g'); gPr.setAttribute('class', 'th-pl'); svg.appendChild(gDyn); svg.appendChild(gPr); svg.appendChild(gHan);
    const P = {};
    Object.keys(m.pts || {}).forEach((k) => { P[k] = { x: m.pts[k][0], y: m.pts[k][1] }; });
    (m.ctrl || []).forEach((c) => { P[c.k] = c.v; });
    (m.chk || []).forEach((c) => { P[c.k] = 0; });
    const regular = (n) => { const t = []; for (let i = 0; i < 10; i++) t.push(-Math.PI / 2 + i * 2 * Math.PI / n); return t; };
    if (m.ring) P.th = regular(P.n);
    const obs = []; const stShared0 = hashState(); const stShared = stShared0 && inModelRange(m, stShared0.snap) ? stShared0 : null; (stShared ? stShared.o : loadSnaps(m.id)).forEach((sn) => { const dc = deriveCase(m, sn); if (dc && !obs.some((o) => o.key === dc.key)) obs.push(dc); });
    let last = null; let editIdx = -1; let stepIdx = -1; let tgt = gDyn;
    const el = (t, a, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); (p || tgt).appendChild(e); return e; };
    const pts = (ps) => ps.map((p) => p.x.toFixed(1) + ',' + p.y.toFixed(1)).join(' ');
    const d = {
      poly(ps, alt) { el('polygon', { points: pts(ps), fill: alt ? 'rgba(184,134,11,.14)' : 'currentColor', 'fill-opacity': alt ? 1 : 0.12, stroke: alt ? '#b8860b' : 'currentColor', 'stroke-width': 2.4, 'stroke-linejoin': 'round' }); },
      line(a, b) { el('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: 'currentColor', 'stroke-width': 2.2 }); },
      clipLine(a, b, alt) { el('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: alt ? '#b8860b' : 'currentColor', 'stroke-width': 2.4 }); },
      seg(a, b, kind) { el('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: kind === 2 ? '#1e6fa3' : '#b8860b', 'stroke-width': kind === 2 ? 1.6 : 2.2, 'stroke-dasharray': kind === 2 ? '5 4' : '' }); },
      dot(p, big) { el('circle', { cx: p.x, cy: p.y, r: big ? 5 : 3.5, fill: '#b8860b' }); },
      label(p, t, dx, dy, col) { const e = el('text', { x: p.x + (dx == null ? 6 : dx), y: p.y + (dy == null ? -6 : dy), class: 'labtxt', 'font-size': 13, 'font-weight': 700 }); if (col) e.style.fill = col; e.textContent = t; },
      tag(t, good) { const e = el('text', { x: 170, y: 18, 'text-anchor': 'middle', 'font-size': t.length > 36 ? 10.5 : (t.length > 28 ? 12 : 13), 'font-weight': 700, class: 'thtag ' + (good ? 'ok' : 'no'), fill: good ? '#1a7f4b' : '#b3261e' }); e.textContent = t; },
      txt(p, t, col) {
        const c = col || 'currentColor';
        if (t.charAt(0) === '√') {
          const rad = t.slice(1), w = Math.max(9, rad.length * 9), xr = p.x + w / 2, xl = p.x - w / 2, top = p.y - 14;
          el('path', { d: 'M' + (xl - 1) + ',' + top + ' H' + (xr + 1) + ' L' + (xr + 6) + ',' + (p.y + 3) + ' L' + (xr + 10) + ',' + (p.y - 4), fill: 'none', stroke: c, 'stroke-width': 1.5, 'stroke-linejoin': 'round' });
          const e0 = el('text', { x: p.x, y: p.y, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, fill: c, direction: 'ltr', style: 'unicode-bidi:isolate' }); e0.textContent = rad; return;
        }
        const e = el('text', { x: p.x, y: p.y, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, fill: c, direction: 'ltr', style: 'unicode-bidi:isolate' }); e.textContent = t;
      },
      tick(a, b) { const c = mid(a, b), u = sub(b, a), n = Math.hypot(u.x, u.y), p = { x: -u.y / n * 6, y: u.x / n * 6 }; el('line', { x1: c.x - p.x, y1: c.y - p.y, x2: c.x + p.x, y2: c.y + p.y, stroke: '#b8860b', 'stroke-width': 2.4 }); },
      rightMark(v, a, b) { const u = sub(a, v), w = sub(b, v), nu = Math.hypot(u.x, u.y), nw = Math.hypot(w.x, w.y), s = 12; const p1 = { x: v.x + u.x / nu * s, y: v.y + u.y / nu * s }, p3 = { x: v.x + w.x / nw * s, y: v.y + w.y / nw * s }, p2 = { x: p1.x + p3.x - v.x, y: p1.y + p3.y - v.y }; el('polyline', { points: pts([p1, p2, p3]), fill: 'none', stroke: 'currentColor', 'stroke-width': 1.4 }); },
      angle(a, v, b, txt, rr) {
        const r = rr || 22, u = sub(a, v), w = sub(b, v), au = Math.atan2(u.y, u.x), aw = Math.atan2(w.y, w.x);
        let da = aw - au; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
        const p1 = { x: v.x + r * Math.cos(au), y: v.y + r * Math.sin(au) }, p2 = { x: v.x + r * Math.cos(aw), y: v.y + r * Math.sin(aw) };
        el('path', { d: 'M' + p1.x + ',' + p1.y + ' A' + r + ',' + r + ' 0 0 ' + (da > 0 ? 1 : 0) + ' ' + p2.x + ',' + p2.y, fill: 'rgba(184,134,11,.25)', stroke: '#b8860b', 'stroke-width': 1.6 });
        const am = au + da / 2, e = el('text', { x: v.x + (r + 20) * Math.cos(am), y: v.y + (r + 20) * Math.sin(am) + 4, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: 'currentColor', direction: 'ltr', style: 'unicode-bidi:isolate' });
        e.textContent = txt || toAr(ang(a, v, b), 0) + '°';
      },
      grid() { for (let i = -8; i <= 8; i++) { el('line', { x1: 170 + 20 * i, y1: 10, x2: 170 + 20 * i, y2: 290, stroke: i ? '#d9dee6' : 'currentColor', 'stroke-width': i ? 0.8 : 1.6 }); el('line', { x1: 10, y1: 150 + 20 * i, x2: 330, y2: 150 + 20 * i, stroke: i ? '#d9dee6' : 'currentColor', 'stroke-width': i ? 0.8 : 1.6 }); } },
      dots(mm, nn) { for (let i = 0; i < nn; i++) { el('rect', { x: 20, y: 20 + i * 62, width: 300, height: 52, rx: 8, fill: 'rgba(30,111,163,.1)', stroke: '#1e6fa3' }); const t = el('text', { x: 170, y: 20 + i * 62 + 20, 'text-anchor': 'middle', 'font-size': 12, fill: 'currentColor', 'font-weight': 700, direction: 'rtl', style: 'unicode-bidi:isolate' }); t.textContent = '(أ'; const sp = document.createElementNS(NS, 'tspan'); sp.setAttribute('dy', '-5'); sp.setAttribute('font-size', '9'); sp.textContent = toAr(mm, 0); t.appendChild(sp); const sp2 = document.createElementNS(NS, 'tspan'); sp2.setAttribute('dy', '5'); sp2.textContent = ')'; t.appendChild(sp2); for (let j = 0; j < mm; j++) el('circle', { cx: 170 - (mm - 1) * 16 + j * 32, cy: 20 + i * 62 + 36, r: 9, fill: '#b8860b' }); }
      const cap = el('text', { x: 170, y: 20 + nn * 62 + 14, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: 'currentColor' }); cap.textContent = 'كل نقطة = عامل من الأساس أ؛ عدد العوامل الكلي = م × ن'; }
    };
    const out = document.getElementById('thRows'), status = document.getElementById('thStatus');
    function animateStep(layer) {
      if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      Array.from(layer.children).forEach((el2, i) => {
        const delay = i * 0.22;
        el2.style.opacity = '0';
        const dash = el2.getAttribute && el2.getAttribute('stroke-dasharray');
        let len = 0;
        if (!dash && el2.getTotalLength) { try { len = el2.getTotalLength(); } catch (e) { len = 0; } }
        if (len > 0) { el2.style.strokeDasharray = String(len); el2.style.strokeDashoffset = String(len); }
        if (el2.getBoundingClientRect) el2.getBoundingClientRect();
        el2.style.transition = 'opacity .45s ease ' + delay + 's' + (len > 0 ? ', stroke-dashoffset .6s ease ' + delay + 's' : '');
        el2.style.opacity = '1';
        if (len > 0) el2.style.strokeDashoffset = '0';
        setTimeout(() => { el2.style.transition = ''; if (len > 0) { el2.style.strokeDasharray = ''; el2.style.strokeDashoffset = ''; } }, (delay + 0.9) * 1000);
      });
    }
    function drawProof(R) { gPr.innerHTML = ''; const st = m.steps && m.steps[stepIdx]; if (st && typeof st.draw === 'function') { tgt = gPr; try { st.draw(P, d, R); animateStep(gPr); } catch (e) {} tgt = gDyn; } }
    function compute() {
      const R = m.calc(P);
      ctrlRefs.forEach((r) => { if (typeof P[r.k] === 'number' && +r.inp.value !== P[r.k]) { r.inp.value = P[r.k]; r.val.textContent = r.c.names ? r.c.names[P[r.k]] : toAr(P[r.k], r.c.step < 1 ? 1 : 0); } });
      gDyn.innerHTML = '';
      if (m.grid) d.grid();
      m.draw(P, d, R); gDyn.querySelectorAll('.thtag').forEach((t) => { try { let fs = +t.getAttribute('font-size') || 13, w = t.getBBox().width; if (w > 322) { const tx = t.textContent, sp = []; for (let i = 0; i < tx.length; i++) if (tx[i] === ' ') sp.push(i); if (sp.length) { const mid = sp.reduce((a, b) => (Math.abs(b - tx.length / 2) < Math.abs(a - tx.length / 2) ? b : a)); t.textContent = ''; [tx.slice(0, mid), tx.slice(mid + 1)].forEach((ln, k) => { const ts = document.createElementNS(NS, 'tspan'); ts.setAttribute('x', 170); ts.setAttribute('dy', k ? 14 : 0); ts.textContent = ln; t.appendChild(ts); }); t.setAttribute('y', 14); fs = Math.min(fs, 11.5); t.setAttribute('font-size', fs); w = t.getBBox().width; } if (w > 322) { fs = Math.max(8, fs * 322 / w); t.setAttribute('font-size', fs.toFixed(2)); } } } catch (e) {} });
      drawProof(R);
      const bad = R.eq.filter((e) => Math.abs(e[0] - e[1]) > 0.06 * (Math.abs(e[1]) > 5 ? Math.abs(e[1]) / 5 : 1) && Math.abs(e[0] - e[1]) > 1e-6);
      let h = '';
      const dec = R.dec == null ? 1 : R.dec;
      R.rows.forEach((r) => { const v = typeof r[1] === 'number' ? (r[2] === 1 && dec === 1 && r[0].indexOf('∠') > -1 || /مجموع|المجموع|الخارجية|∠|أ \+ ب|بعد/.test(r[0]) ? toAr(r[1], 1) + (/∠|مجموع|المجموع|الخارجية|أ \+ ب/.test(r[0]) ? '°' : '') : toAr(r[1], dec === 0 ? 0 : 2)) : r[1]; h += '<div class="th-r' + (r[3] === 1 ? ' prem' : '') + (r[2] === 1 ? ' key' : '') + '"><span>' + esc(r[0]) + '</span><b>' + mxh(v) + '</b></div>'; });
      out.innerHTML = h;
      last = R;
      status.textContent = R.eq.length ? (bad.length ? 'العلاقة المتوقعة لا تتحقق هنا' : 'العلاقة تتحقق في هذه الحالة ✓') : 'الشرط غير متحقق، فلا علاقة مضمونة';
      status.className = 'th-st ' + (R.eq.length && !bad.length ? 'ok' : 'no');
      return R;
    }
    // مقابض
    const bnd = m.bnd || [15, 325, 15, 285];
    Object.keys(m.pts || {}).forEach((k) => {
      const handle = el('circle', { cx: P[k].x, cy: P[k].y, r: 11, fill: '#102B49', stroke: '#f2c14e', 'stroke-width': 3, 'data-h': k }, gHan);
      const t = el('text', { x: P[k].x, y: P[k].y + 4, 'text-anchor': 'middle', 'font-size': 11, fill: '#fff', 'font-weight': 800, 'pointer-events': 'none' }, gHan); t.textContent = L(k);
      handle.style.cursor = 'grab'; handle.style.touchAction = 'none';
      const pt = svg.createSVGPoint(); let drag = false;
      const loc = (ev) => { pt.x = ev.clientX; pt.y = ev.clientY; const mm = svg.getScreenCTM(); return mm ? pt.matrixTransform(mm.inverse()) : null; };
      handle.addEventListener('pointerdown', (ev) => { drag = true; handle.setPointerCapture(ev.pointerId); ev.preventDefault(); });
      const mv = (ev) => {
        if (!drag) return; const p = loc(ev); if (!p) return;
        let q = { x: clamp(p.x, bnd[0], bnd[1]), y: clamp(p.y, bnd[2] != null ? bnd[2] : 15, bnd[3] != null ? bnd[3] : 285) };
        if (m.circ && (k === 'P' || k === 'Q')) { const c = { x: m.circ.c[0], y: m.circ.c[1] }, v = sub(q, c), n = Math.hypot(v.x, v.y) || 1; q = { x: c.x + v.x / n * m.circ.r, y: c.y + v.y / n * m.circ.r }; }
        const old = { x: P[k].x, y: P[k].y }; P[k].x = q.x; P[k].y = q.y;
        if (m.fix) m.fix(P, k);
        if (!m.ok(P)) { P[k].x = old.x; P[k].y = old.y; if (m.fix) m.fix(P, k); return; }
        sync(); compute();
      };
      handle.addEventListener('pointermove', mv);
      const up = () => { drag = false; }; handle.addEventListener('pointerup', up); handle.addEventListener('pointercancel', up);
    });
    const ringH = [];
    function placeRing() { ringH.forEach((h, i) => { const on = i < P.n; h.c.style.display = on ? '' : 'none'; h.t.style.display = on ? '' : 'none'; const x = 170 + 110 * Math.cos(P.th[i]), y = 150 + 110 * Math.sin(P.th[i]); h.c.setAttribute('cx', x); h.c.setAttribute('cy', y); h.t.setAttribute('x', x); h.t.setAttribute('y', y + 4); }); }
    if (m.ring) {
      const TP = Math.PI * 2;
      for (let i = 0; i < 10; i++) {
        const c = el('circle', { cx: 0, cy: 0, r: 11, fill: '#102B49', stroke: '#f2c14e', 'stroke-width': 3 }, gHan), t = el('text', { x: 0, y: 0, 'text-anchor': 'middle', 'font-size': 10, fill: '#fff', 'font-weight': 800, 'pointer-events': 'none' }, gHan); t.textContent = toAr(i + 1, 0);
        c.style.cursor = 'grab'; c.style.touchAction = 'none'; ringH.push({ c, t });
        const pt = svg.createSVGPoint(); let drag = false;
        c.addEventListener('pointerdown', (ev) => { drag = true; c.setPointerCapture(ev.pointerId); ev.preventDefault(); });
        c.addEventListener('pointermove', (ev) => {
          if (!drag) return; pt.x = ev.clientX; pt.y = ev.clientY; const mm = svg.getScreenCTM(); if (!mm) return; const q = pt.matrixTransform(mm.inverse());
          const n = P.n; let t = Math.atan2(q.y - 150, q.x - 170); const cur = P.th[i]; while (t - cur > Math.PI) t -= TP; while (t - cur < -Math.PI) t += TP;
          const prev = i === 0 ? P.th[n - 1] - TP : P.th[i - 1], next = i === n - 1 ? P.th[0] + TP : P.th[i + 1], g = Math.PI - 0.15;
          t = clamp(t, Math.max(prev + 0.25, next - g), Math.min(next - 0.25, prev + g));
          P.th[i] = t; placeRing(); compute();
        });
        const up = () => { drag = false; }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
      }
      placeRing();
    }
    function sync() { gHan.querySelectorAll('circle').forEach((c) => { const k = c.getAttribute('data-h'); if (!k) return; c.setAttribute('cx', P[k].x); c.setAttribute('cy', P[k].y); c.nextSibling.setAttribute('x', P[k].x); c.nextSibling.setAttribute('y', P[k].y + 4); }); }
    // أدوات التحكم
    let tie = { checked: false }; const ctrlRefs = [];
    const ctrl = document.getElementById('thCtrl'); ctrl.innerHTML = '';
    (m.ctrl || []).forEach((c) => {
      const lab = document.createElement('label'); lab.className = 'rng';
      const val = document.createElement('span'); const inp = document.createElement('input'); inp.type = 'range'; inp.min = c.min; inp.max = c.max; inp.step = c.step; inp.value = c.v; inp.id = 'th_' + c.k;
      lab.appendChild(document.createTextNode(c.label + ' = ')); lab.appendChild(val); lab.appendChild(inp); ctrl.appendChild(lab); ctrlRefs.push({ k: c.k, inp, val, c });
      const upd = () => {
        P[c.k] = +inp.value; if (m.ring && c.k === 'n') { P.th = regular(P.n); if (typeof placeRing === 'function') placeRing(); } val.textContent = c.names ? c.names[P[c.k]] : toAr(P[c.k], c.step < 1 ? 1 : 0);
        if (m.tie && c.k === 'b' && tie.checked) { P.c = P.b; document.getElementById('th_c').value = P.b; }
        if (m.tie && c.k === 'c' && tie.checked) { P.b = P.c; document.getElementById('th_b').value = P.c; }
        if (m.tie) { document.querySelectorAll('#thCtrl label span').forEach((s, i) => { s.textContent = toAr([P.b, P.c][i], 0); }); }
        compute();
      };
      inp.oninput = upd; inp.addEventListener('change', upd); upd.call();
    });
    if (m.tie) { const lb = document.createElement('label'); lb.className = 'th-chk'; lb.innerHTML = '<input type="checkbox" id="thTie" checked> ساوِ الزاويتين ب وج'; ctrl.appendChild(lb); tie = lb.querySelector('input'); tie.onchange = () => { if (tie.checked) { P.c = P.b; document.getElementById('th_c').value = P.b; document.querySelectorAll('#thCtrl label span').forEach((s, i) => { s.textContent = toAr([P.b, P.c][i], 0); }); compute(); } }; }
    (m.chk || []).forEach((c) => { const lb = document.createElement('label'); lb.className = 'th-chk'; lb.innerHTML = '<input type="checkbox" id="th_chk_' + c.k + '"> ' + esc(c.label); ctrl.appendChild(lb); lb.querySelector('input').onchange = (e) => { P[c.k] = e.target.checked ? 1 : 0; compute(); }; });
    if (m.tie) { P.c = P.b; }
    if (stShared0 && !stShared) { toastMsg('بعض إحداثيات الرابط غير صالحة لهذا النموذج'); }
    if (stShared) {
      let applied = false;
      Object.keys(stShared.snap.n).forEach((k) => {
        if (typeof P[k] !== 'number') return;
        const inp = document.getElementById('th_' + k);
        if (inp) { inp.value = stShared.snap.n[k]; inp.dispatchEvent(new Event('input')); applied = true; } else { P[k] = stShared.snap.n[k]; applied = true; const cb = document.getElementById('th_chk_' + k); if (cb) cb.checked = !!stShared.snap.n[k]; }
      });
      if (m.ring && typeof P.n === 'number') { const t = []; for (let i = 0; i < 10; i++) t.push(-Math.PI / 2 + i * 2 * Math.PI / P.n); P.th = t; if (typeof placeRing === 'function') placeRing(); }
      if (Object.keys(stShared.snap.q).length) { if (applyPts(m, P, stShared.snap.q)) applied = true; else toastMsg('بعض إحداثيات الرابط غير صالحة لهذا النموذج'); }
      if (applied) toastMsg('فُتحت حالة مشارَكة من الرابط');
    }
    compute(); sync();
    // سجل الملاحظات
    const rec = document.getElementById('thRec'), tbl = document.getElementById('thObs'), concl = document.getElementById('thConcl');
    function renderObs() { tbl.innerHTML = obs.map((o, i) => '<div class="th-or" data-r="' + i + '" title="اضغط لعرض هذه الحالة على الشكل"><b>' + toAr(i + 1, 0) + '</b><span>' + mxh(o.txt) + '</span><button type="button" class="th-del" data-i="' + i + '" aria-label="حذف الحالة ' + toAr(i + 1, 0) + '">حذف</button><button type="button" class="th-del th-ed' + (editIdx === i ? ' on' : '') + '" data-e="' + i + '" aria-label="تعديل الحالة ' + toAr(i + 1, 0) + '">' + (editIdx === i ? 'إلغاء التعديل' : 'تعديل') + '</button></div>').join(''); rec.nextElementSibling && 0; document.getElementById('thCount').textContent = toAr(obs.length, 0) + ' / ٣'; document.getElementById('thGo').disabled = obs.length < 3; if (obs.length < 3) concl.hidden = true; }
    tbl.onclick = (e) => { const b = e.target.closest('.th-del'); if (!b) { const row = e.target.closest('.th-or'); if (row && row.dataset.r != null) { const cs = obs[+row.dataset.r]; if (cs && cs.s) { Object.keys(cs.s.n).forEach((k) => { if (typeof P[k] !== 'number') return; const inp = document.getElementById('th_' + k); if (inp) { inp.value = cs.s.n[k]; inp.dispatchEvent(new Event('input')); } else { P[k] = cs.s.n[k]; } }); if (m.ring && typeof P.n === 'number') { const t = []; for (let i = 0; i < 10; i++) t.push(-Math.PI / 2 + i * 2 * Math.PI / P.n); P.th = t; if (typeof placeRing === 'function') placeRing(); } if (Object.keys(cs.s.q).length && !applyPts(m, P, cs.s.q)) { toastMsg('تعذّر عرض هذه الحالة على الشكل'); return; } compute(); sync(); } } return; } if (b.dataset.e != null) { const k = +b.dataset.e; editIdx = editIdx === k ? -1 : k; if (editIdx >= 0) toastMsg('غيّر الشكل ثم اضغط «سجّل هذه الحالة» لاستبدال الحالة ' + toAr(k + 1, 0)); renderObs(); return; } const d = +b.dataset.i; obs.splice(d, 1); if (editIdx === d) editIdx = -1; else if (editIdx > d) editIdx--; renderObs(); saveObs(m.id, obs); };
    rec.onclick = () => {
      if (!last || !last.eq.length) { toastMsg('الشرط غير متحقق الآن، لا فائدة من تسجيل هذه الحالة'); return; }
      const key = last.rows.map((r) => (typeof r[1] === 'number' ? toAr(r[1], 1) : r[1])).join('|');
      const dd = last.dec != null ? (last.dec === 0 ? 0 : 2) : 1;
      const txt = last.rows.filter((r) => r[0] !== '').map((r) => r[0] + ': ' + (typeof r[1] === 'number' ? toAr(r[1], dd) : r[1])).join(' | ');
      if (obs.some((o, j) => o.key === key && j !== editIdx)) { toastMsg('غيّر الشكل أولًا لتسجّل حالة مختلفة'); return; }
      const sn = snapOf(m, P);
      if (editIdx >= 0) { obs[editIdx] = { key, txt, s: sn }; editIdx = -1; } else obs.push({ key, txt, s: sn });
      renderObs(); saveObs(m.id, obs);
    };
    renderObs();
    document.getElementById('thGo').onclick = () => { const pc = document.getElementById('thPredCmp'); if (pc) { const pi = window.__thPred; pc.textContent = pi == null ? 'لم تسجّل توقّعًا قبل التجربة.' : (pi === m.a ? 'توقّعك كان: ' + m.opts[pi] + ' وهو يتفق مع ما لاحظت.' : 'توقّعك كان: ' + m.opts[pi] + '، والملاحظات تشير إلى: ' + m.opts[m.a] + '.'); } concl.hidden = false; concl.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
    document.getElementById('thReset').onclick = () => { try { localStorage.removeItem(LSOBS(m.id)); } catch (e) { /* none */ } if (location.hash.indexOf('?') > -1) { try { history.replaceState(null, '', location.pathname + location.search + '#/theorem/' + m.id); } catch (e2) { /* none */ } } const __ni = mount(host, m); wireEngine(m, __ni); };
    return { P, compute, get last() { return last; }, get obs() { return obs; }, setStep(i) { stepIdx = i; drawProof(last || m.calc(P)); } };
  }
  function toastMsg(t) { if (window.toast) window.toast(t); }

  /* ---------- الصفحات ---------- */
  const GR = { g1: 'الصف الأول الإعدادي', g2: 'الصف الثاني الإعدادي', g3: 'الصف الثالث الإعدادي' };
  function home(ic) {
    let h = '<a class="back" href="#/">‹ الرئيسية</a><div class="section-title">اكتشف النظرية بنفسك</div>';
    h += '<p class="dim labintro">لا نحفظ النظرية، بل نختبرها: <b>توقّع</b> ← <b>جرّب</b> بتحريك الشكل ← <b>لاحظ</b> وسجّل ← <b>استنتج</b>. وفي النهاية نعرف الفرق بين ما رأيناه وما يثبته البرهان.</p>';
    h += '<p class="dim labintro"><b>نماذج مبدئية قيد المراجعة:</b> هذه نماذج تجريبية لعدد من النظريات، وليست حصرًا كاملًا للمنهج. تصنيفها بالصف والدرس حسب عنوان الدرس فقط ولم تُطابَق بعد بصفحات الكتاب. الفصل الدراسي الثاني وكثير من الدروس غير مغطّاة بعد.</p>';
    Object.keys(GR).forEach((g) => {
      const ms = M.filter((m) => m.g === g); if (!ms.length) return;
      h += '<div class="th-gh">' + GR[g] + '</div>';
      const lessons = []; ms.forEach((m) => { if (lessons.indexOf(m.lesson) < 0) lessons.push(m.lesson); });
      lessons.forEach((ls) => {
        h += '<div class="th-lh">' + esc(ls) + '</div><div class="labgrid">';
        ms.filter((m) => m.lesson === ls).forEach((m) => { h += '<a class="labitem" href="#/theorem/' + m.id + '"><span class="ic">' + (ic || '') + '</span><span class="lt">' + esc(m.title) + '</span><span class="go">ابدأ</span></a>'; });
        h += '</div>';
      });
    });
    h += '<p class="dim labmore">نظرية فيثاغورس لها نموذجها في <a href="#/lab/pythagoras">مختبر الرياضيات</a>.</p>';
    return h;
  }
  /* تصنيف المنهج (إضافة وصفية فقط): المصدر هيكل مجلدات الإنتاج المبني من كتاب المعاصر ترم ١.
     cf: 3 = الدرس والموضوع مطابقان لصفحة الكتاب، 2 = حسب هيكل الإنتاج، 1 = فيه جزء مستنتج/قيد التحقق، 0 = التصنيف قيد التحقق. */
  const CURR = {
    /* 2026-11-27 تدقيق المصدر v135: إحداثيات g1 (الصف الأول الإعدادي) محققة من كتاب المعاصر 2027 ترم ١.
       ملاحظة بيانات مشتركة: أرقام المهارات (s) تسلسل إنتاجي داخلي للتطبيق وليست ترقيمًا من الكتاب لأي نموذج؛
       الكتاب يؤكد الدرس والموضوع والصفحة فقط. كل صفحة مقروءة من تذييلها الفعلي (لا إزاحة ثابتة).
       vertical: الدرس الثاني "تابع العلاقات بين الزوايا" افتتاحية ص 170 (ناتج 1 = المتقابلتان بالرأس)
       parallel: الدرس الثالث "التوازي" افتتاحية ص 181 (الزوايا الناتجة من قاطع لمستقيمين)
       tri-sum: الدرس الرابع "المثلث" قاعدة مجموع الزوايا ١٨٠ + برهان ص 198
       tri-ext: نفس الدرس، قاعدة الزاوية الخارجية + استنتاج ص 199
       quad-sum: الدرس الخامس "الأشكال الرباعية" افتتاحية (ناتج: تستنتج مجموع قياسات الزوايا الداخلية للشكل الرباعي)
       parallelogram: نفس الدرس (نواتج: تعرف متوازي الأضلاع + متى يكون الشكل الرباعي متوازي أضلاع)
       rectangle: الدرس السادس "تابع الأشكال الرباعية الخاصة" أول موضوع المستطيل، القطران متساويان AC=DB ص 228
       rhombus: نفس الدرس، خواص المعين أضلاع متساوية والقطران متعامدان وينصفان الزوايا ص 228
       poly-sum: الدرس السابع "المضلعات" افتتاحية ص 239 + جدول مجموع الزوايا (عدد المثلثات = الأضلاع - 2) ص 243 */
    'tri-sum': { u: 3, l: 4, s: 1, sk: 'مجموع زوايا المثلث', cf: 3 },
    'tri-ext': { u: 3, l: 4, s: 2, sk: 'الزاوية الخارجة عن المثلث', cf: 3 },
    'vertical': { u: 3, l: 2, s: 1, sk: 'الزاويتان المتقابلتان بالرأس', cf: 3 },
    'parallel': { u: 3, l: 3, s: 2, sk: 'زوايا المتوازيين والقاطع', cf: 3 },
    'quad-sum': { u: 3, l: 5, s: 1, sk: 'مجموع زوايا الشكل الرباعي', cf: 3 },
    'poly-sum': { u: 3, l: 7, s: 3, sk: 'مجموع قياسات الزوايا الداخلة', cf: 3 },
    'parallelogram': { u: 3, l: 5, s: 3, sk: 'متوازي الأضلاع', cf: 3 },
    'rhombus': { u: 3, l: 6, s: 2, sk: 'المعين', cf: 3 },
    'rectangle': { u: 3, l: 6, s: 1, sk: 'المستطيل', cf: 3 },
    /* cf:3 مطابَق بصفحات الكتاب: isosceles نظرية 5-1 ص 235، isosceles-conv عكسها ص 237، equilateral نتيجة 1 ص 238، medians نظرية 4-1/4-2 ص 219-221 */
    'isosceles': { u: 3, l: 5, s: 1, sk: 'الساقان وزاويتا القاعدة', cf: 3 },
    'isosceles-conv': { u: 3, l: 5, s: 2, sk: 'عكس نظرية المتساوي الساقين', cf: 3 },
    'equilateral': { u: 3, l: 5, s: 3, sk: 'المثلث المتساوي الأضلاع', cf: 3 },
    'medians': { u: 3, l: 4, s: 1, sk: 'متوسطات المثلث ونقطة تقاطعها', cf: 3 },
    /* 2026-11-27 تدقيق المصدر v137: إحداثيات g3 (الصف الثالث الإعدادي) محققة من كتاب المعاصر 2027 ترم ١، الوحدة ٣ الهندسة.
       sim-poly: الدرس الأول تشابه المضلعات، افتتاحية ص 119 (شروط التشابه) + التحقق من التشابه ص 124-125 (مثال المستطيلان غير المتشابهين)
       sim-tri-aa: الدرس الثاني تشابه المثلثات، الحالة الأولى زاويتان (AA) ص 133-134
       thales: الدرس الثاني على مستوى الدرس فقط؛ نظرية طالس لم تُرصد مطبوعة في الوحدة ٣ (مسح الدروس ١-٣) — يبقى قيد التحقق
       dilation: الدرس الثالث التمدد، مفهوم التمدد ومعامله ص 152
       trig: الدرس الرابع النسب المثلثية للزاوية الحادة، افتتاحية ص 163 (ظا = جا/جتا)
       special: الدرس الخامس النسب المثلثية لبعض الزوايا الخاصة، افتتاحية ص 176 + محتوى ص 177
       slopes: الدرس السادس، التوازي م١=م٢ ص 197 + التعامد م١×م٢=−١ ص 198
       line-eq: الدرس السابع معادلة الخط المستقيم، ص=م س ص 210 + ص=م س+ب ص 211 + صيغة الميل ونقطة ص−ص١=م(س−س١) ص 212 */
    'sim-poly': { u: 3, l: 1, s: 3, sk: 'التأكد من التشابه', cf: 3 },
    'sim-tri-aa': { u: 3, l: 2, s: 2, sk: 'تشابه المثلثات بحالة زاويتين', cf: 3 },
    'thales': { u: 3, l: 2, s: 0, sk: '', cf: 1 },
    'dilation': { u: 3, l: 3, s: 1, sk: 'المفهوم والمعامل', cf: 3 },
    'trig': { u: 3, l: 4, s: 1, sk: 'تعريف النسب المثلثية', cf: 3 },
    'special': { u: 3, l: 5, s: 1, sk: 'النسب المثلثية للزوايا ٣٠° و٤٥° و٦٠°', cf: 3 },
    'slopes': { u: 3, l: 6, s: 2, sk: 'المستقيمان المتوازيان', s2: 3, sk2: 'المستقيمان المتعامدان', cf: 3 },
    'line-eq': { u: 3, l: 7, s: 2, sk: 'صيغة الميل ونقطة والحالات الخاصة', cf: 3 },
    'power-power': { u: 1, l: 1, s: 1, sk: 'قوة القوة', cf: 3 }
  };
  const CF_TXT = { 3: 'مطابقة في الدرس والموضوع فقط (ليس الصياغة)', 2: 'حسب هيكل الإنتاج من الكتاب', 1: 'قيد التحقق', 0: 'قيد التحقق من المصدر' };
  /* مصدر الكتاب (المعاصر، الفصل الدراسي الأول): تطابق الموضوع فقط بقراءة بصرية للصفحات المطبوعة؛ لا مقارنة لصياغة التطبيق. ثاليس (thales) لم يُعثر على نص مطابق فيه فلا مدخل له. */
  const SRC = {
    'vertical': { u: 3, l: 2, t: 'تابع العلاقات بين الزوايا', p: '171' },
    'parallel': { u: 3, l: 3, t: 'التوازي', p: '183، 188' },
    'tri-sum': { u: 3, l: 4, t: 'المثلث', p: '198' },
    'tri-ext': { u: 3, l: 4, t: 'المثلث', p: '201' },
    'quad-sum': { u: 3, l: 5, t: 'الأشكال الرباعية', p: '214' },
    'parallelogram': { u: 3, l: 5, t: 'الأشكال الرباعية', p: '217-218' },
    'rectangle': { u: 3, l: 6, t: 'تابع الأشكال الرباعية الخاصة', p: '227-228' },
    'rhombus': { u: 3, l: 6, t: 'تابع الأشكال الرباعية الخاصة', p: '228-229' },
    'poly-sum': { u: 3, l: 7, t: 'المضلعات', p: '243' },
    'medians': { u: 3, l: 4, t: 'متوسطات المثلث', p: '219-220' },
    'isosceles': { u: 3, l: 5, t: 'المثلث المتساوي الساقين', p: '235' },
    'isosceles-conv': { u: 3, l: 5, t: 'المثلث المتساوي الساقين', p: '237' },
    'equilateral': { u: 3, l: 5, t: 'المثلث المتساوي الساقين', p: '238' },
    'sim-poly': { u: 3, l: 1, t: 'تشابه المضلعات', p: '119-120' },
    'sim-tri-aa': { u: 3, l: 2, t: 'تشابه المثلثات', p: '134-137' },
    'dilation': { u: 3, l: 3, t: 'التمدد', p: '150-151' },
    'trig': { u: 3, l: 4, t: 'النسب المثلثية للزاوية الحادة', p: '163-164' },
    'special': { u: 3, l: 5, t: 'النسب المثلثية لبعض الزوايا الخاصة', p: '177-178' },
    'slopes': { u: 3, l: 6, t: 'العلاقة بين ميلي المستقيمين المتوازيين والمتعامدين', p: '196، 198' },
    'line-eq': { u: 3, l: 7, t: 'معادلة الخط المستقيم', p: '210-213' },
    'power-power': { u: 1, l: 1, t: 'قوى القوى', p: '7-8' },
  };
  function srcLine(m) {
    if (m.id === 'thales') return '<div class="th-src th-src0">مصدر الكتاب: لم يُعثر على نص مطابق في الصفحات التي رُوجعت · قيد التحقق</div>';
    const s = SRC[m.id]; if (!s) return '';
    return '<div class="th-src">مصدر الكتاب (المعاصر، الفصل الدراسي الأول): الوحدة ' + toAr(s.u, 0) + ' · الدرس ' + toAr(s.l, 0) + ' «' + esc(s.t) + '» · ص ' + esc(s.p) + ' (المطبوعة) · تطابق في الموضوع فقط، لا في الصياغة</div>';
  }
  function curLine(m) {
    const c = CURR[m.id]; if (!c) return '';
    let body;
    if (c.cf === 0) body = 'المنهج: ترم ١ · الوحدة ' + toAr(c.u, 0) + ' · الدرس والمهارة: قيد التحقق';
    else {
      body = 'المنهج: ترم ١ · الوحدة ' + toAr(c.u, 0) + ' · الدرس ' + toAr(c.l, 0);
      if (c.s > 0) {
        body += ' · المهارة ' + toAr(c.s, 0) + ': ' + esc(c.sk);
        if (c.s2) body += ' + المهارة ' + toAr(c.s2, 0) + ': ' + esc(c.sk2);
        if (c.cf === 1) body += ' (استنتاج، قيد التحقق)';
      } else body += ' · المهارة: قيد التحقق';
    }
    const note = (c.cf !== 0 && c.s > 0) ? '<div class="th-curr-note">رقم المهارة تسلسل داخلي للتطبيق؛ التحقق من الكتاب يشمل الدرس والموضوع والصفحة فقط.</div>' : '';
    return '<div class="th-curr">' + body + ' <span class="th-cf cf' + c.cf + '">' + CF_TXT[c.cf] + '</span></div>' + note;
  }
  function page(id) {
    id = String(id).split('?')[0];
    const m = M.find((x) => x.id === id); if (!m) return home();
    return '<a class="back" href="#/theorems">‹ اكتشف النظرية بنفسك</a><div class="section-title">' + esc(m.title) + '</div>' +
      '<div class="th-meta">' + GR[m.g] + ' · ' + esc(m.lesson) + '</div>' +
      curLine(m) + srcLine(m) +
      '<div class="th-media">' + (m.media && m.media.video && /^https:\/\//i.test(m.media.video) ? '<a class="btn2 ghost sm" target="_blank" rel="noopener" href="' + esc(m.media.video) + '">فيديو التجربة</a>' : '<span class="th-soon">فيديو التجربة: قريبًا</span>') + (m.media && m.media.voice && /^https:\/\//i.test(m.media.voice) ? '<a class="btn2 ghost sm" target="_blank" rel="noopener" href="' + esc(m.media.voice) + '">شرح صوتي</a>' : '<span class="th-soon">شرح صوتي: قريبًا</span>') + '</div><div class="th-bar"><button type="button" class="btn2 ghost sm" id="thTeach">وضع المعلم</button><span class="labzoom" role="group" aria-label="تكبير الرسم"><button type="button" class="btn2 ghost sm" id="thZoomOut" aria-label="تصغير الرسم">−</button><b id="thZoomPct">١٠٠٪</b><button type="button" class="btn2 ghost sm" id="thZoomIn" aria-label="تكبير الرسم">+</button></span><button type="button" class="btn2 ghost sm" id="thSheet">ورقة عمل A4</button><button type="button" class="btn2 ghost sm" id="thShare">مشاركة الرابط</button></div>' +
      '<div class="labcard th-pred"><span class="labtag">١ · توقّع</span><p>' + mxh(m.q) + '</p><div class="th-opts" id="thOpts">' + m.opts.map((o, i) => '<button type="button" class="tbtn" data-i="' + i + '">' + mxh(o) + '</button>').join('') + '</div><p id="thFb" class="th-fb" hidden></p></div>' +
      '<div class="labcard stage"><span class="labtag">٢ · جرّب</span><p class="th-cond">الشرط: ' + mxh(m.cond) + '</p><div id="thHost"></div><div id="thStatus" class="th-st"></div><div id="thCtrl" class="th-ctrl"></div><div id="thRows" class="th-rows"></div><div class="labtools"><button class="btn2 ghost sm" id="thReset" type="button">إعادة</button></div></div>' +
      '<div class="labcard obs"><span class="labtag">٣ · لاحظ</span><div class="th-rec"><button class="btn2 sm" id="thRec" type="button">سجّل هذه الحالة</button><span id="thCount">٠ / ٣</span></div><details class="th-obsd" id="thObsD"><summary>الحالات المسجّلة</summary><div id="thObs" class="th-obs"></div></details><button class="btn2 sm" id="thGo" type="button" disabled>٤ · استنتج (بعد ٣ حالات مختلفة)</button></div>' +
      '<div class="labcard concl" id="thConcl" hidden><span class="labtag">٤ · الاستنتاج</span><p id="thPredCmp" class="dim"></p><p><b>' + mxh(m.claim) + '</b></p><p>' + mxh(m.concl) + '</p><span class="labtag" style="margin-top:10px;display:inline-block">٥ · ملاحظة التجريب والبرهان</span><p>التجريب يقنعنا بحالات كثيرة لكنه لا يغطي كل الحالات الممكنة. ' + '<span id="thProof">' + m.proof.split(/(?<=[.؛])\s+/).map((t) => '<span class="th-step">' + mxh(t) + ' </span>').join('') + '</span></p><div class="th-eng" id="thEng"><span class="labtag">البرهان خطوة خطوة</span><p id="thEngSay" class="th-say" aria-live="polite"></p><div class="th-engb"><button type="button" class="btn2 ghost sm" id="thEngPrev">السابق</button><span id="thEngN"></span><button type="button" class="btn2 ghost sm" id="thEngNext">التالي</button><button type="button" class="btn2 ghost sm" id="thEngPlay">تشغيل تلقائي</button></div></div><div class="th-tbar" id="thTBar" hidden><button type="button" class="btn2 ghost sm" id="thNext">كشف الخطوة التالية</button><button type="button" class="btn2 ghost sm" id="thHideAll">إخفاء الحل</button><button type="button" class="btn2 ghost sm" id="thShowAll">كشف الكل</button></div>' + (m.app ? '<div class="th-app"><span class="labtag">٦ · طبّق</span><p>' + mxh(m.app.q) + '</p><div class="th-opts" id="thAppOpts">' + m.app.opts.map((o, i) => '<button type="button" class="tbtn" data-i="' + i + '">' + mxh(o) + '</button>').join('') + '</div><p id="thAppFb" class="th-fb" hidden></p></div>' : '') + '</div>';
  }
  function engineSteps(m) { return m.steps && m.steps.length ? m.steps : m.proof.split(/(?<=[.؛])\s+/).map((t) => ({ say: t })); }
  function wireEngine(m, inst) {
    const steps = engineSteps(m), say = document.getElementById('thEngSay'), nEl = document.getElementById('thEngN'), spans = () => [...document.querySelectorAll('#thProof .th-step')];
    let i = -1, timer = null;
    const gen = (window.__thEngGen = (window.__thEngGen || 0) + 1);
    const show = (k) => { i = Math.max(-1, Math.min(steps.length - 1, k)); say.innerHTML = i < 0 ? '' : mxh(steps[i].say); nEl.textContent = i < 0 ? 'لم تبدأ' : toAr(i + 1, 0) + ' / ' + toAr(steps.length, 0); const hi = i < 0 ? -1 : (steps[i].proofIdx != null ? steps[i].proofIdx : (m.steps && m.steps.length ? -1 : i)); spans().forEach((x, j) => x.classList.toggle('cur', j === hi)); inst.setStep(i); };
    const stop = () => { if (timer) { clearInterval(timer); timer = null; document.getElementById('thEngPlay').textContent = 'تشغيل تلقائي'; } };
    document.getElementById('thEngNext').onclick = () => { stop(); show(i + 1); };
    document.getElementById('thEngPrev').onclick = () => { stop(); show(i - 1); };
    document.getElementById('thEngPlay').onclick = () => { if (timer) { stop(); return; } if (i >= steps.length - 1) show(-1); document.getElementById('thEngPlay').textContent = 'إيقاف'; timer = setInterval(() => { if (gen !== window.__thEngGen || !document.getElementById('thEngSay')) { stop(); return; } if (i >= steps.length - 1) { stop(); return; } show(i + 1); }, 2600); };
    show(-1);
  }
  function register(m) {
    const req = ['id', 'g', 'lesson', 'title', 'claim', 'cond', 'q', 'opts', 'a', 'calc', 'draw', 'ok', 'sample', 'concl', 'proof'];
    const missing = req.filter((k) => m[k] == null);
    if (missing.length) return { ok: false, missing };
    if (!GR[m.g]) return { ok: false, error: 'صف غير معروف' };
    if (M.some((x) => x.id === m.id)) return { ok: false, error: 'المعرّف مستخدم' };
    M.push(m); return { ok: true };
  }
  function after(p) {
    if (p[0] !== 'theorem' || !p[1]) return;
    const m = M.find((x) => x.id === String(p[1]).split('?')[0]); if (!m) return;
    const host = document.getElementById('thHost'); if (!host) return;
    const inst = mount(host, m);
    window.__thPred = null;
    const od = document.getElementById('thObsD'); if (od && (window.matchMedia('(min-width: 481px)').matches || (inst && inst.obs && inst.obs.length))) od.open = true;
    wireEngine(m, inst);
    let thZ = 1;
    const thArPct = (x) => String(Math.round(x * 100)).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]) + '٪';
    const thZoomSet = (z) => {
      thZ = Math.min(2.5, Math.max(1, Math.round(z * 100) / 100));
      const svg = document.querySelector('.labcard.stage svg'), pct = document.getElementById('thZoomPct');
      if (svg) { svg.style.width = (thZ * 100) + '%'; svg.style.maxHeight = thZ > 1 ? 'none' : ''; }
      if (pct) pct.textContent = thArPct(thZ);
    };
    const zi = document.getElementById('thZoomIn'), zo = document.getElementById('thZoomOut');
    if (zi) zi.onclick = () => thZoomSet(thZ + 0.25);
    if (zo) zo.onclick = () => thZoomSet(thZ - 0.25);
    const tb = document.getElementById('thTeach');
    tb.onclick = () => { const on = document.body.classList.toggle('th-teach'); const steps = [...document.querySelectorAll('#thProof .th-step')], bar = document.getElementById('thTBar'); bar.hidden = !on; steps.forEach((x) => x.classList.toggle('h', on)); tb.textContent = on ? 'إنهاء وضع المعلم' : 'وضع المعلم'; const st = document.querySelector('.labcard.stage'); if (on && st && st.requestFullscreen) { st.requestFullscreen().catch(() => {}); } else if (!on && document.fullscreenElement) document.exitFullscreen(); };
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && document.body.classList.contains('th-teach')) { document.body.classList.remove('th-teach'); tb.textContent = 'وضع المعلم'; } }, { once: true });
    document.getElementById('thShare').onclick = () => { const u = location.origin + location.pathname + '#/theorem/' + m.id + '?st=' + encodeURIComponent(encState(m, inst.P, inst.obs)); const t = m.title; if (navigator.share) navigator.share({ title: t, url: u }).catch(() => {}); else if (navigator.clipboard) navigator.clipboard.writeText(u).then(() => toastMsg('نُسخ رابط النظرية مع حالاتها المسجّلة')); else toastMsg(u); };
    document.getElementById('thSheet').onclick = () => {
      const w = window.open('', '_blank'); if (!w) { toastMsg('اسمح بالنوافذ المنبثقة لتصدير الورقة'); return; }
      const rows = [...document.querySelectorAll('#thObs .th-or span')].map((x) => '<li>' + esc(x.textContent) + '</li>').join('');
      const blank = (n) => Array.from({ length: n }, () => '<div class="ln"></div>').join('');
      w.document.write('<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>ورقة عمل</title><style>@page{size:A4;margin:16mm}body{font-family:Tahoma,Arial,sans-serif;color:#102B49;font-size:14px}h1{font-size:20px;border-bottom:2px solid #b8860b;padding-bottom:6px}h2{font-size:15px;margin:16px 0 6px}.ln{border-bottom:1px solid #999;height:26px}.m{color:#555}li{margin:3px 0}.o{display:inline-block;margin:0 0 0 18px}</style><body><h1>' + esc(m.title) + '</h1><div class="m">' + esc(GR[m.g]) + ' · ' + esc(m.lesson) + ' · الاسم: ................ التاريخ: ........</div><h2>١ · توقّع</h2><div>' + esc(m.q) + '</div><div>' + m.opts.map((o) => '<span class="o">☐ ' + esc(o) + '</span>').join('') + '</div><h2>٢ · جرّب</h2><div class="m">' + esc(m.cond) + '</div><h2>٣ · لاحظ (الحالات المسجّلة)</h2>' + (rows ? '<ol>' + rows + '</ol>' : blank(4)) + '<h2>٤ · استنتج بكلماتك</h2>' + blank(4) + '<h2>٥ · طبّق</h2>' + blank(4) + '<script>onload=function(){setTimeout(function(){print()},300)}<\/script></body></html>');
      w.document.close();
    };
    const stepsAll = () => [...document.querySelectorAll('#thProof .th-step')];
    document.getElementById('thNext').onclick = () => { const h = stepsAll().find((x) => x.classList.contains('h')); if (h) h.classList.remove('h'); else toastMsg('كل الخطوات ظاهرة'); };
    document.getElementById('thHideAll').onclick = () => stepsAll().forEach((x) => x.classList.add('h'));
    document.getElementById('thShowAll').onclick = () => stepsAll().forEach((x) => x.classList.remove('h'));
    const ao = document.getElementById('thAppOpts');
    if (ao) ao.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i, f = document.getElementById('thAppFb'); ao.querySelectorAll('button').forEach((x) => x.classList.remove('on')); b.classList.add('on'); f.hidden = false; f.innerHTML = (i === m.app.a ? 'إجابة صحيحة. ' : 'ليست الإجابة الصحيحة. ') + mxh(m.app.why || ''); };
    const opts = document.getElementById('thOpts'), fb = document.getElementById('thFb');
    opts.onclick = (e) => {
      const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i;
      opts.querySelectorAll('button').forEach((x) => x.classList.remove('on'));
      b.classList.add('on'); fb.hidden = false;
      window.__thPred = i; fb.textContent = 'سُجّل توقّعك. جرّب الآن، وسنقارنه بالنتيجة بعد الاستنتاج.';
    };
  }
  /* 145 Phase 1: managed metadata/curriculum overrides on built-in model cores.
     Pure data only — whitelisted fields, strict validation, unknown keys or any invalid value reject the whole override.
     Geometry, points, sliders, draw/calc/ok/sample and steps are NEVER overridable. */
  let BASE = null;
  function snapBase() {
    BASE = { _curr: JSON.parse(JSON.stringify(CURR)) };
    M.forEach((m) => {
      BASE[m.id] = {
        title: m.title, claim: m.claim, cond: m.cond, q: m.q, opts: m.opts && m.opts.slice(), a: m.a,
        concl: m.concl, proof: m.proof, lesson: m.lesson, g: m.g,
        media: m.media && JSON.parse(JSON.stringify(m.media)),
        app: m.app && JSON.parse(JSON.stringify(m.app)),
      };
    });
  }
  function restoreBase() {
    M.forEach((m) => {
      const b0 = BASE[m.id]; if (!b0) return;
      Object.keys(b0).forEach((k) => {
        if (b0[k] === undefined) delete m[k];
        else m[k] = (b0[k] && typeof b0[k] === 'object') ? JSON.parse(JSON.stringify(b0[k])) : b0[k];
      });
    });
    Object.keys(CURR).forEach((k) => { if (!BASE._curr[k]) delete CURR[k]; });
    Object.keys(BASE._curr).forEach((k) => { CURR[k] = JSON.parse(JSON.stringify(BASE._curr[k])); });
  }
  function applyMeta(om) {
    const res = { applied: 0, rejected: 0 };
    if (!BASE) snapBase();
    restoreBase();
    if (!om || typeof om !== 'object') return res;
    const KEYS = ['id', 'title', 'claim', 'cond', 'q', 'opts', 'a', 'concl', 'proof', 'lesson', 'g', 'media', 'app', 'curr', 'meta'];
    const STR = (v, n) => typeof v === 'string' && v.trim().length > 0 && v.length <= n;
    const URL = (v) => typeof v === 'string' && /^https:\/\/[^ "'<>]{1,300}$/.test(v);
    const OPTS = (v) => Array.isArray(v) && v.length >= 2 && v.length <= 5 && v.every((x) => STR(x, 120));
    const INT = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
    Object.keys(om).forEach((id) => {
      const m = M.find((x) => x.id === id), o = om[id];
      if (!m || !o || typeof o !== 'object' || Array.isArray(o)) { res.rejected++; return; }
      if (Object.keys(o).some((k) => KEYS.indexOf(k) < 0)) { res.rejected++; return; }
      if (o.title !== undefined && !STR(o.title, 120)) { res.rejected++; return; }
      if (o.claim !== undefined && !STR(o.claim, 300)) { res.rejected++; return; }
      if (o.cond !== undefined && !STR(o.cond, 300)) { res.rejected++; return; }
      if (o.q !== undefined && !STR(o.q, 300)) { res.rejected++; return; }
      if (o.concl !== undefined && !STR(o.concl, 600)) { res.rejected++; return; }
      if (o.proof !== undefined && !STR(o.proof, 1200)) { res.rejected++; return; }
      if (o.lesson !== undefined && !STR(o.lesson, 120)) { res.rejected++; return; }
      if (o.g !== undefined && ['g1', 'g2', 'g3'].indexOf(o.g) < 0) { res.rejected++; return; } // own-name whitelist, parity with server (inherited names like constructor must fail)
      if (o.meta !== undefined) {
        const md = o.meta;
        const bad = !md || typeof md !== 'object' || Array.isArray(md)
          || Object.keys(md).some((k) => ['desc', 'tags', 'level', 'thumb'].indexOf(k) < 0)
          || (md.desc !== undefined && !STR(md.desc, 500))
          || (md.tags !== undefined && !(Array.isArray(md.tags) && md.tags.length >= 1 && md.tags.length <= 10 && md.tags.every((x) => typeof x === 'string' && x.trim().length > 0 && x.length <= 30)))
          || (md.level !== undefined && ['سهل', 'متوسط', 'صعب'].indexOf(md.level) < 0)
          || (md.thumb !== undefined && !URL(md.thumb));
        if (bad) { res.rejected++; return; }
        // schema parity only: item metadata is consumed at item level elsewhere, never applied to the model
      }
      if (o.opts !== undefined && !OPTS(o.opts)) { res.rejected++; return; }
      if (o.opts !== undefined && o.a === undefined) { res.rejected++; return; } // parity with server: new options require an explicit answer index
      const optLen = o.opts ? o.opts.length : (m.opts ? m.opts.length : 0);
      if (o.a !== undefined && (!Number.isInteger(o.a) || o.a < 0 || o.a >= optLen)) { res.rejected++; return; }
      if (o.media !== undefined) {
        const md = o.media;
        if (!md || typeof md !== 'object' || Array.isArray(md) || Object.keys(md).some((k) => k !== 'video' && k !== 'voice')) { res.rejected++; return; }
        if (md.video !== undefined && !URL(md.video)) { res.rejected++; return; }
        if (md.voice !== undefined && !URL(md.voice)) { res.rejected++; return; }
      }
      if (o.app !== undefined) {
        const ap = o.app;
        if (!ap || typeof ap !== 'object' || Array.isArray(ap) || Object.keys(ap).some((k) => ['q', 'opts', 'a'].indexOf(k) < 0)) { res.rejected++; return; }
        if (!STR(ap.q, 300) || !OPTS(ap.opts) || !Number.isInteger(ap.a) || ap.a < 0 || ap.a >= ap.opts.length) { res.rejected++; return; }
      }
      if (o.curr !== undefined) {
        const c = o.curr;
        if (!c || typeof c !== 'object' || Array.isArray(c) || Object.keys(c).some((k) => ['u', 'l', 's', 'sk', 'cf', 's2', 'sk2'].indexOf(k) < 0)) { res.rejected++; return; }
        if (c.u !== undefined && !INT(c.u, 1, 12)) { res.rejected++; return; }
        if (c.l !== undefined && !INT(c.l, 1, 20)) { res.rejected++; return; }
        if (c.s !== undefined && !INT(c.s, 0, 40)) { res.rejected++; return; }
        if (c.s2 !== undefined && !INT(c.s2, 0, 40)) { res.rejected++; return; }
        if (c.sk !== undefined && !(typeof c.sk === 'string' && c.sk.length <= 120)) { res.rejected++; return; }
        if (c.sk2 !== undefined && !(typeof c.sk2 === 'string' && c.sk2.length <= 120)) { res.rejected++; return; }
        if (c.cf !== undefined && !INT(c.cf, 0, 3)) { res.rejected++; return; }
      }
      ['title', 'claim', 'cond', 'q', 'concl', 'proof', 'lesson'].forEach((k) => { if (o[k] !== undefined) m[k] = o[k].trim(); });
      if (o.g !== undefined) m.g = o.g;
      if (o.opts !== undefined) m.opts = o.opts.map((x) => x.trim());
      if (o.a !== undefined) m.a = o.a;
      if (o.media !== undefined) {
        m.media = m.media || {};
        if (o.media.video !== undefined) m.media.video = o.media.video;
        if (o.media.voice !== undefined) m.media.voice = o.media.voice;
      }
      if (o.app !== undefined) m.app = { q: o.app.q.trim(), opts: o.app.opts.map((x) => x.trim()), a: o.app.a };
      if (o.curr !== undefined) CURR[id] = Object.assign({}, CURR[id] || {}, o.curr);
      res.applied++;
    });
    return res;
  }
  return { models: M, applyMeta, register, home, page, after, GR, util: { ang, dist, polyArea, isConvex } };
})();
