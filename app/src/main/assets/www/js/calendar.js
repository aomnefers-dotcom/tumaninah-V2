/* التقويم: شهر هجري مع التاريخ الميلادي، وكم باقي على رمضان */
(function () {
  'use strict';
  const { $, esc, ICONS } = T;
  const DAY = 86400000;
  const WEEK = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
  const noon = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
  const gMonth = (d) => { try { return new Intl.DateTimeFormat('ar-u-nu-latn', { month: 'long' }).format(d); } catch (_) { return ''; } };
  const gFull = (d) => { try { return new Intl.DateTimeFormat('ar-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d); } catch (_) { return T.dateKey(d); } };

  /** أول يوم ميلادي من الشهر الهجري اللي فيه التاريخ */
  function monthStart(d) {
    const h = T.hijri(d);
    return new Date(noon(d).getTime() - (h.day - 1) * DAY);
  }
  /** أيام الشهر الهجري: [{g: تاريخ ميلادي, h: هجري}] */
  function monthDays(start) {
    const first = T.hijri(start);
    const out = [];
    for (let i = 0; i < 31; i++) {
      const g = new Date(start.getTime() + i * DAY);
      const h = T.hijri(g);
      if (h.month !== first.month) break;
      out.push({ g, h });
    }
    return out;
  }
  /** أقرب يوم قادم بيه الشهر الهجري = m واليوم = 1 */
  function nextHijriStart(m, from) {
    let d = noon(from);
    for (let i = 0; i < 400; i++) {
      const h = T.hijri(d);
      if (h.month === m && h.day === 1) return { date: d, days: i };
      d = new Date(d.getTime() + DAY);
    }
    return null;
  }

  function ramadanCard() {
    const today = noon(new Date());
    const h = T.hijri(today);
    const moon = '<svg class="moon" viewBox="0 0 100 100"><path d="M62 8A44 44 0 1 0 92 70 36 36 0 0 1 62 8z" fill="currentColor"/></svg>';
    if (h.month === 9) {
      const eid = nextHijriStart(10, today);
      return '<div class="ramadan">' + moon + '<div class="small" style="opacity:.85">رمضان مبارك</div>' +
        '<div class="big">' + h.day + '</div><div class="h2" style="color:inherit">من رمضان ' + h.year + ' هـ</div>' +
        (eid ? '<div class="small" style="opacity:.85;margin-top:6px">المتبقي على العيد ' + eid.days + ' ' + (eid.days === 1 ? 'يوم' : 'أيام') + ' تقريباً</div>' : '') + '</div>';
    }
    const r = nextHijriStart(9, today);
    if (!r) return '';
    const w = Math.floor(r.days / 7), dd = r.days % 7;
    return '<div class="ramadan">' + moon +
      '<div class="small" style="opacity:.85">المتبقي على رمضان</div>' +
      '<div class="big">' + r.days + '</div><div class="h2" style="color:inherit">' + (r.days === 1 ? 'يوم' : 'يوم') + '</div>' +
      '<div class="small" style="opacity:.85;margin-top:4px">' + (w ? w + ' أسبوع' + (dd ? ' و' + dd + ' أيام' : '') : '') + '</div>' +
      '<div class="small" style="margin-top:8px">أول رمضان: ' + esc(gFull(r.date)) + '</div>' +
      '<div class="tiny" style="opacity:.7;margin-top:4px">تقريبي، ويُحدَّد بالرؤية</div></div>';
  }

  T.register('calendar', {
    title: 'التقويم',
    render(params) {
      const shift = params.shift || 0;
      // نتحرك شهراً هجرياً كاملاً بكل ضغطة
      let start = monthStart(new Date());
      if (shift > 0) for (let i = 0; i < shift; i++) start = monthStart(new Date(start.getTime() + 32 * DAY));
      if (shift < 0) for (let i = 0; i < -shift; i++) start = monthStart(new Date(start.getTime() - 2 * DAY));
      const days = monthDays(start);
      const H = days[0].h;
      const g0 = days[0].g, g1 = days[days.length - 1].g;
      const gSpan = gMonth(g0) === gMonth(g1) ? gMonth(g0) + ' ' + g0.getFullYear()
        : gMonth(g0) + (g0.getFullYear() !== g1.getFullYear() ? ' ' + g0.getFullYear() : '') + ' – ' + gMonth(g1) + ' ' + g1.getFullYear();
      const todayKey = T.dateKey();
      const lead = (g0.getDay() + 1) % 7; // السبت = 0
      let cells = WEEK.map(w => '<div class="wd">' + w.replace('ال', '') + '</div>').join('');
      for (let i = 0; i < lead; i++) cells += '<div></div>';
      cells += days.map(({ g, h }) => {
        const cls = ['d'];
        if (g.getDay() === 5) cls.push('fri');
        if (T.dateKey(g) === todayKey) cls.push('today');
        const gLabel = g.getDate() === 1 || g === g0 ? g.getDate() + ' ' + gMonth(g).slice(0, 3) : g.getDate();
        return '<div class="' + cls.join(' ') + '">' + ([13, 14, 15].includes(h.day) ? '<i class="dot"></i>' : '') +
          '<b>' + h.day + '</b><span>' + esc(String(gLabel)) + '</span></div>';
      }).join('');
      const today = new Date();
      return '<div class="stack">' +
        '<div class="card stack" style="gap:4px;text-align:center"><div class="small muted">اليوم</div>' +
          '<div class="h2" style="font-size:21px">' + esc(T.hijri(today).text) + '</div>' +
          '<div class="muted">' + esc(gFull(today)) + '</div></div>' +
        ramadanCard() +
        '<div class="card stack">' +
          '<div class="cal-head"><button class="icon-btn" id="cPrev" aria-label="الشهر السابق">' + ICONS.back + '</button>' +
          '<div class="t"><b>' + esc(H.monthName) + ' ' + H.year + ' هـ</b><span>' + esc(gSpan) + '</span></div>' +
          '<button class="icon-btn" id="cNext" aria-label="الشهر التالي" style="transform:scaleX(-1)">' + ICONS.back + '</button></div>' +
          (shift ? '<button class="btn sm soft" id="cToday" style="align-self:center">رجوع للشهر الحالي</button>' : '') +
          '<div class="cal">' + cells + '</div>' +
          '<div class="row tiny muted" style="gap:14px;flex-wrap:wrap"><span><i class="ok-dot" style="display:inline-block;width:7px;height:7px;background:var(--gold);vertical-align:middle"></i> الأيام البيض</span><span>الرقم الكبير هجري، والصغير ميلادي</span></div>' +
        '</div>' +
        '<button class="tile wide" id="cGuide"><span class="ic">' + ICONS.calendar + '</span><span class="grow"><b>الأيام الفاضلة</b><br><span class="small muted">الصيام المستحب ويوم الجمعة</span></span></button>' +
        '<p class="small muted" style="text-align:center">التاريخ الهجري تقريبي بحسب تقويم أم القرى. إذا اختلف عندكم، فعدّله من الإعدادات.</p>' +
        '</div>';
    },
    mount(root, params) {
      const shift = params.shift || 0;
      const go = (n) => { params.shift = n; T.refresh(); };
      $('#cPrev', root).onclick = () => go(shift - 1);
      $('#cNext', root).onclick = () => go(shift + 1);
      const t = $('#cToday', root); if (t) t.onclick = () => go(0);
      $('#cGuide', root).onclick = () => T.go('hijri');
    }
  });
})();
