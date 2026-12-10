/* «محوّل التاريخ»: هجري ⇄ ميلادي بتقويم أم القرى (مع تعديل اليوم الهجري من الإعدادات)، والمدة بين التاريخ واليوم، وقائمة تواريخ محفوظة بعدّ تنازلي */
(function () {
  'use strict';
  const { $, esc } = T;
  const AR = (n) => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const GM = ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'];
  const HM = ['محرّم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوّال', 'ذو القعدة', 'ذو الحجة'];
  const WD = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const DAY = 86400000;
  const mid = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
  const key = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const fromKey = (k) => { const p = k.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2], 12); };
  const gText = (d) => AR(d.getDate()) + ' ' + GM[d.getMonth()] + ' ' + AR(d.getFullYear());
  const hOf = (d) => T.hijri(d);
  const hText = (h) => AR(h.day) + ' ' + HM[h.month - 1] + ' ' + AR(h.year) + ' هـ';
  const S = () => (T.state.dconv = T.state.dconv || { dir: 'g2h', saved: [] });

  /** التاريخ الميلادي المقابل ليوم هجري، أو null إن لم يكن الشهر ثلاثين يوماً */
  function h2g(y, m, d) {
    const now = mid(new Date()), h = hOf(now);
    const est = Math.round((y - h.year) * 354.36667 + (m - h.month) * 29.5306 + (d - h.day));
    const base = new Date(now.getTime() + est * DAY);
    for (let k = 0; k <= 45; k++) {
      for (const s of k ? [k, -k] : [0]) {
        const t = mid(new Date(base.getTime() + s * DAY)), x = hOf(t);
        if (x.year === y && x.month === m && x.day === d) return t;
      }
    }
    return null;
  }
  const daysBetween = (a, b) => Math.round((mid(b) - mid(a)) / DAY);
  const hMonthLen = (d) => { const h = hOf(d); return hOf(new Date(d.getTime() - h.day * DAY)).day; };
  /** المدة بين تاريخين: سنوات وأشهر وأيام (هجرية أو ميلادية) */
  function span(a, b, hijri) {
    if (b < a) { const t = a; a = b; b = t; }
    let y, m, d;
    if (hijri) {
      const A = hOf(a), B = hOf(b);
      y = B.year - A.year; m = B.month - A.month; d = B.day - A.day;
      if (d < 0) { m--; d += hMonthLen(b); }
    } else {
      y = b.getFullYear() - a.getFullYear(); m = b.getMonth() - a.getMonth(); d = b.getDate() - a.getDate();
      if (d < 0) { m--; d += new Date(b.getFullYear(), b.getMonth(), 0).getDate(); }
    }
    if (m < 0) { y--; m += 12; }
    const parts = [];
    const w = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : n <= 10 ? AR(n) + ' ' + few : AR(n) + ' ' + many;
    if (y) parts.push(w(y, 'سنة', 'سنتان', 'سنوات', 'سنة'));
    if (m) parts.push(w(m, 'شهر', 'شهران', 'أشهر', 'شهراً'));
    if (d) parts.push(w(d, 'يوم', 'يومان', 'أيام', 'يوماً'));
    return parts.join(' و') || 'اليوم نفسه';
  }
  const rel = (n) => n === 0 ? 'اليوم' : n === 1 ? 'غداً' : n === -1 ? 'أمس' : n > 0 ? 'بعد ' + AR(n) + (n <= 10 ? ' أيام' : ' يوماً') : 'قبل ' + AR(-n) + (-n <= 10 ? ' أيام' : ' يوماً');

  let cur = null; // التاريخ المختار (ميلادي، منتصف النهار)
  T.register('dateconv', {
    title: 'محوّل التاريخ',
    sub: 'هجري ⇄ ميلادي',
    render() {
      const st = S();
      if (!cur) cur = mid(new Date());
      const h = hOf(cur), n = daysBetween(new Date(), cur), g2h = st.dir === 'g2h';
      const inTxt = g2h ? gText(cur) : hText(h), outTxt = g2h ? hText(h) : gText(cur);
      const saved = st.saved.map((s, i) => {
        const d = fromKey(s.g), k = daysBetween(new Date(), d);
        return '<div class="li dc-sv"><span class="grow"><b>' + esc(s.n || hText(hOf(d))) + '</b><br><span class="small muted">' + gText(d) + ' • ' + hText(hOf(d)) + '</span></span>' +
          '<span class="dc-rel' + (k < 0 ? ' past' : '') + '">' + rel(k) + '</span><button class="icon-btn" data-del="' + i + '" aria-label="حذف">' + T.ICONS.trash.replace('<svg', '<svg width="16" height="16"') + '</button></div>';
      }).join('');
      return '<div class="stack dc">' +
        '<div class="card"><div class="small muted">' + (g2h ? 'ميلادي' : 'هجري (أم القرى)') + '</div><div class="row between" style="margin-top:4px"><b class="dc-in">' + inTxt + '</b><button class="chip" id="dcEdit">تغيير</button></div></div>' +
        '<button class="dc-swap" id="dcSwap" aria-label="عكس الاتجاه">⇅</button>' +
        '<div class="dc-out"><div class="dc-lb">' + (g2h ? 'هجري (أم القرى)' : 'ميلادي') + '</div><b>' + outTxt + '</b><div class="dc-lb">' + WD[cur.getDay()] + ' • ' + rel(n) + '</div></div>' +
        (n ? '<div class="card" style="padding:4px 16px"><div class="li"><span>المدة بالهجري</span><b>' + span(mid(new Date()), cur, true) + '</b></div><div class="li"><span>المدة بالميلادي</span><b>' + span(mid(new Date()), cur, false) + '</b></div></div>' : '') +
        '<div class="row" style="gap:10px"><button class="btn soft grow" id="dcSave">' + T.ICONS.plus.replace('<svg', '<svg width="16" height="16"') + ' احفظه في تواريخي</button><button class="btn soft" id="dcToday">اليوم</button><button class="btn soft" id="dcCopy">' + T.ICONS.copy.replace('<svg', '<svg width="16" height="16"') + '</button></div>' +
        (saved ? '<div class="card" style="padding:4px 16px"><div class="li"><b>تواريخي</b><span class="small muted">عدّ تنازلي</span></div>' + saved + '</div>' : '') +
        '<p class="small muted" style="margin:0 4px">التاريخ الهجري بتقويم أم القرى، ويتبع تعديل اليوم الهجري الذي اخترته في الإعدادات.</p>' +
        '</div>';
    },
    mount(root) {
      const st = S();
      $('#dcSwap', root).onclick = () => { st.dir = st.dir === 'g2h' ? 'h2g' : 'g2h'; T.save(); T.refresh(); };
      $('#dcToday', root).onclick = () => { cur = mid(new Date()); T.refresh(); };
      $('#dcCopy', root).onclick = () => T.copy(gText(cur) + ' م = ' + hText(hOf(cur)) + ' (' + WD[cur.getDay()] + ')');
      $('#dcSave', root).onclick = () => {
        T.sheet('<h3 style="margin:0 0 10px">احفظ التاريخ</h3><div class="small muted">' + gText(cur) + ' • ' + hText(hOf(cur)) + '</div>' +
          '<input class="input" id="dcN" placeholder="اسم المناسبة (اختياري)" style="margin-top:10px" maxlength="40"><button class="btn primary block" id="dcOk" style="margin-top:12px">حفظ</button>', (sh) => {
          $('#dcOk', sh).onclick = () => {
            st.saved.push({ g: key(cur), n: $('#dcN', sh).value.trim() });
            st.saved.sort((a, b) => a.g < b.g ? -1 : 1); T.save(); T.closeSheet(); T.refresh(); T.toast('حُفظ في تواريخي');
          };
        });
      };
      root.addEventListener('click', (e) => { const d = e.target.closest('[data-del]'); if (d) { st.saved.splice(+d.dataset.del, 1); T.save(); T.refresh(); } });
      $('#dcEdit', root).onclick = () => {
        const g2h = st.dir === 'g2h', h = hOf(cur);
        const opt = (from, to, sel, lab) => { let o = ''; for (let i = from; i <= to; i++) o += '<option value="' + i + '"' + (i === sel ? ' selected' : '') + '>' + (lab ? lab(i) : AR(i)) + '</option>'; return o; };
        const D = g2h ? cur.getDate() : h.day, M = g2h ? cur.getMonth() + 1 : h.month, Y = g2h ? cur.getFullYear() : h.year;
        T.sheet('<h3 style="margin:0 0 12px">' + (g2h ? 'التاريخ الميلادي' : 'التاريخ الهجري') + '</h3>' +
          '<div class="row" style="gap:8px"><select class="input" id="dD" style="flex:.8">' + opt(1, g2h ? 31 : 30, D) + '</select>' +
          '<select class="input grow" id="dM">' + opt(1, 12, M, i => (g2h ? GM : HM)[i - 1]) + '</select>' +
          '<select class="input" id="dY" style="flex:1">' + (g2h ? opt(1900, 2100, Y) : opt(1318, 1525, Y)) + '</select></div>' +
          '<button class="btn primary block" id="dOk" style="margin-top:14px">تحويل</button>', (sh) => {
          $('#dOk', sh).onclick = () => {
            const d = +$('#dD', sh).value, m = +$('#dM', sh).value, y = +$('#dY', sh).value;
            if (g2h) {
              const t = new Date(y, m - 1, d, 12);
              if (t.getMonth() !== m - 1) { T.toast('هذا الشهر لا يبلغ ' + AR(d) + ' يوماً'); return; }
              cur = t;
            } else {
              const t = h2g(y, m, d);
              if (!t) { T.toast('شهر ' + HM[m - 1] + ' في تلك السنة تسعة وعشرون يوماً'); return; }
              cur = t;
            }
            T.closeSheet(); T.refresh();
          };
        });
      };
    }
  });
})();
