/* «أماكن ذُكرت في القرآن»: خريطة هادئة مرسومة (من بيانات Natural Earth) بمواضع ورد ذكرها في القرآن،
   تلمس المكان فتظهر آيته من المصحف مع تعريف مختصر. */
(function () {
  'use strict';
  const { $, esc } = T;
  const AR = (n) => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  // [المعرّف، الاسم، خط العرض، خط الطول، اتجاه الاسم، [سورة، آية، كلمة البحث]، تعريف، [آية ثانية]]
  const P = [
    ['makkah', 'مكة • بكّة', 21.42, 39.83, 'r', [3, 96, 'بكه'], 'من أسماء مكة، وفيها أول بيت وُضع للناس', [48, 24, 'مكه']],
    ['yathrib', 'يثرب', 24.47, 39.61, 'r', [33, 13, 'يثرب'], 'الاسم القديم للمدينة النبوية، وورد في القرآن على لسان المنافقين'],
    ['badr', 'بدر', 23.73, 38.79, 'l', [3, 123, 'بدر'], 'موضع الغزوة الكبرى في السنة الثانية للهجرة'],
    ['hijr', 'الحِجر', 26.79, 37.95, 'r', [15, 80, 'الحجر'], 'ديار ثمود قوم صالح عليه السلام، في شمال غرب الجزيرة'],
    ['madyan', 'مدين', 28.40, 35.00, 'r', [28, 22, 'مدين'], 'ديار قوم شعيب عليه السلام، وإليها توجّه موسى عليه السلام'],
    ['tur', 'طور سيناء', 28.54, 33.97, 'l', [23, 20, 'سينا'], 'الجبل الذي كلّم الله عنده موسى عليه السلام'],
    ['aqsa', 'المسجد الأقصى', 31.78, 35.24, 'l', [17, 1, 'اقصا'], 'منتهى الإسراء بالنبي ﷺ من المسجد الحرام'],
    ['misr', 'مصر', 30.04, 31.24, 'r', [12, 99, 'مصر'], 'دخلها يعقوب وأهله على يوسف عليهما السلام'],
    ['babil', 'بابل', 32.54, 44.42, 'r', [2, 102, 'بابل'], 'في العراق، قرب الحلّة، وذُكرت في خبر هاروت وماروت'],
    ['judi', 'الجودي', 37.40, 42.30, 'r', [11, 44, 'جودي'], 'الجبل الذي استوت عليه سفينة نوح عليه السلام، والمشهور أنه قرب جزيرة ابن عمر شمال الموصل'],
    ['saba', 'سبأ', 15.43, 45.32, 'r', [34, 15, 'سبا'], 'مملكة في اليمن، كانت لهم جنتان عن يمين وشمال'],
    ['ahqaf', 'الأحقاف', 17.6, 48.6, 'l', [46, 21, 'احقاف'], 'مساكن قوم عاد، في جنوب الجزيرة على المشهور']
  ];
  const norm = (t) => String(t).replace(/[ؐ-ًؚ-ٰٟۖ-ࣰۭ-ࣿـ]/g, '')
    .replace(/[ٱأإآ]/g, 'ا').replace(/[یى]/g, 'ي').replace(/ة/g, 'ه');
  /** الآية كاملة إن كانت قصيرة، وإلا مقطع حول الكلمة */
  function excerpt(s, a, kw) {
    const w = (window.QURAN.s[s - 1][a - 1] || '').split(/\s+/);
    if (w.length <= 16) return w.join(' ');
    let i = w.findIndex(x => norm(x).indexOf(kw) >= 0); if (i < 0) i = 0;
    const from = Math.max(0, i - 6), to = Math.min(w.length, i + 9);
    return (from > 0 ? '… ' : '') + w.slice(from, to).join(' ') + (to < w.length ? ' …' : '');
  }
  const ref = (s, a) => window.QURAN.meta[s - 1][0] + ' • ' + AR(a);

  let sel = 'makkah';
  function mapSvg() {
    const M = window.QPLACES_MAP, px = (lat, lon) => [(lon - M.B.w) * M.K * M.C, (M.B.n - lat) * M.K];
    const pin = (p) => {
      const [x, y] = px(p[2], p[3]), on = p[0] === sel, r = p[4] === 'r';
      return '<g class="qp-pin' + (on ? ' on' : '') + '" data-p="' + p[0] + '"><circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="16" fill="transparent"/>' +
        (on ? '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="10" fill="none" stroke="#E7C989" stroke-width="3"/>' : '') +
        '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="6" fill="#1F5A4A"/>' +
        '<text x="' + (x + (r ? 10 : -10)).toFixed(1) + '" y="' + (y + 4.5).toFixed(1) + '" text-anchor="' + (r ? 'start' : 'end') + '">' + esc(p[1]) + '</text></g>';
    };
    const [hx, hy] = px(35.80, 43.29);
    return '<svg viewBox="0 0 ' + M.W + ' ' + M.H + '" class="qp-svg" role="img" aria-label="خريطة الأماكن">' +
      '<rect width="' + M.W + '" height="' + M.H + '" fill="#EFE6D2"/>' +
      '<path d="' + M.land + '" fill="#E3D3B4" fill-rule="evenodd" stroke="#D6C29C" stroke-width="1"/>' +
      M.riv.map(d => '<path d="' + d + '" fill="none" stroke="#9EC1C8" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" opacity=".75"/>').join('') +
      '<circle cx="' + hx.toFixed(1) + '" cy="' + hy.toFixed(1) + '" r="3.5" fill="#B98B3E" opacity=".8"/><text class="qp-home" x="' + (hx + 7).toFixed(1) + '" y="' + (hy + 4).toFixed(1) + '" text-anchor="start">القيارة</text>' +
      P.map(pin).join('') + '</svg>';
  }
  function detail() {
    const p = P.find(x => x[0] === sel) || P[0], q = p[5], q2 = p[7];
    return '<b class="qp-n">' + esc(p[1].split(' • ').pop()) + '</b>' +
      '<div class="q qp-q">' + esc(excerpt(q[0], q[1], q[2])) + '</div>' +
      '<div class="lib-ref">' + ref(q[0], q[1]) + '</div>' +
      (q2 ? '<div class="q qp-q" style="margin-top:10px">' + esc(excerpt(q2[0], q2[1], q2[2])) + '</div><div class="lib-ref">' + ref(q2[0], q2[1]) + '</div>' : '') +
      '<div class="qp-note">' + esc(p[6]) + '</div>' +
      '<button class="chip qp-open" data-s="' + q[0] + '" data-a="' + q[1] + '">افتح الآية في المصحف</button>';
  }

  T.register('qplaces', {
    title: 'أماكن في القرآن',
    sub: 'على الخريطة',
    render() {
      if (!window.QURAN) { T.ensureQuran(); return '<div class="stack"><div class="skel" style="height:300px"></div></div>'; }
      return '<div class="stack qp">' +
        '<div class="card qp-map" id="qpMap">' + mapSvg() + '</div>' +
        '<div class="small muted" style="margin:-4px 4px 0;text-align:center">المس أي مكان على الخريطة</div>' +
        '<div class="card" id="qpDet">' + detail() + '</div>' +
        '<div class="chips qp-chips">' + P.map(p => '<button class="chip' + (p[0] === sel ? ' on' : '') + '" data-p="' + p[0] + '">' + esc(p[1].split(' • ').pop()) + '</button>').join('') + '</div>' +
        '<p class="small muted" style="margin:0 4px;text-align:center">المواضع تقريبية لبيان المكان، وبعضها على المشهور عند أهل العلم</p>' +
        '</div>';
    },
    mount(root) {
      if (!window.QURAN) return;
      const pick = (id) => {
        sel = id;
        $('#qpMap', root).innerHTML = mapSvg();
        $('#qpDet', root).innerHTML = detail();
        root.querySelectorAll('.qp-chips .chip').forEach(c => c.classList.toggle('on', c.dataset.p === id));
      };
      root.onclick = (e) => {
        const o = e.target.closest('.qp-open'); if (o) { T.openAyah(+o.dataset.s, +o.dataset.a); return; }
        const p = e.target.closest('[data-p]'); if (!p) return;
        pick(p.dataset.p);
        if (p.closest('.qp-chips') || p.closest('svg')) { const d = $('#qpDet', root); if (p.closest('.qp-chips')) d.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      };
    }
  });
})();
