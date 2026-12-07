/* جدول مواقيت الشهر: صورة بحجم A4 للطباعة أو المشاركة */
(function () {
  'use strict';
  const { $, esc, ICONS } = T;
  const ic = (name, size) => ICONS[name].replace('<svg', '<svg width="' + (size || 18) + '" height="' + (size || 18) + '"');
  const GMONTHS = ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'];
  const WDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const W = 1240, H = 1754; // A4 بدقة 150 نقطة للإنش

  const t12 = (min) => {
    min = ((min % 1440) + 1440) % 1440;
    let h = Math.floor(min / 60) % 12; if (h === 0) h = 12;
    return h + ':' + T.pad(min % 60);
  };

  async function fontsReady() {
    try { await Promise.all(['700 60px Amiri', '400 30px Amiri', '400 24px Plex', '700 24px Plex'].map(f => document.fonts.load(f, 'مواقيت 12:30'))); } catch (_) {}
  }

  /** يرسم جدول شهر (year, month: 0..11) ويرجع رابط الصورة */
  async function draw(year, month) {
    await fontsReady();
    const css = getComputedStyle(document.documentElement);
    const hero = (css.getPropertyValue('--hero') || '#1F5A4A').trim();
    const gold = '#B98B3E', ink = '#1E2A25', paper = '#FBF8F2';
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    c.direction = 'rtl';
    const text = (s, x, y, font, col, align) => { c.font = font; c.fillStyle = col; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); };

    c.fillStyle = paper; c.fillRect(0, 0, W, H);
    // الإطار
    c.strokeStyle = hero; c.lineWidth = 3; c.strokeRect(28, 28, W - 56, H - 56);
    c.strokeStyle = gold; c.lineWidth = 1.2; c.strokeRect(40, 40, W - 80, H - 80);

    // الترويسة
    const days = new Date(year, month + 1, 0).getDate();
    const h1 = T.hijri(new Date(year, month, 1)), h2 = T.hijri(new Date(year, month, days));
    const hTitle = h1.monthName === h2.monthName ? h1.monthName + ' ' + h1.year : h1.monthName + (h1.year !== h2.year ? ' ' + h1.year : '') + ' – ' + h2.monthName + ' ' + h2.year;
    c.fillStyle = hero; c.fillRect(40, 40, W - 80, 210);
    text('مواقيت الصلاة', W / 2, 108, '700 62px Amiri', '#F6F1E6');
    text(GMONTHS[month] + ' ' + year + ' م  •  ' + hTitle + ' هـ', W / 2, 172, '500 30px Plex', '#F2D9A0');
    text((window.PRAYER_DATA || {}).region || '', W / 2, 220, '400 24px Plex', 'rgba(246,241,230,.8)');

    // الأعمدة من اليمين: اليوم، الميلادي، الهجري، ثم الأوقات الستة
    const heads = ['اليوم', 'الميلادي', 'الهجري', 'الفجر', 'الشروق', 'الظهر', 'العصر', 'المغرب', 'العشاء'];
    const widths = [140, 110, 190, 113, 113, 113, 113, 113, 115];
    const left = 60, right = W - 60;
    const xs = []; let x = right;
    widths.forEach(w => { xs.push(x - w / 2); x -= w; });
    const top = 290, headH = 58, footH = 150;
    const rowH = Math.min(44, Math.floor((H - top - headH - footH - 40) / days));
    c.fillStyle = '#EFE7D4'; c.fillRect(left, top, right - left, headH);
    heads.forEach((h, i) => text(h, xs[i], top + headH / 2, '700 25px Plex', ink));
    const todayKey = T.dateKey(new Date());
    let y = top + headH;
    for (let d = 1; d <= days; d++) {
      const date = new Date(year, month, d), wd = date.getDay();
      const tm = T.dayTimes(date), hj = T.hijri(date);
      if (wd === 5) { c.fillStyle = 'rgba(185,139,62,.16)'; c.fillRect(left, y, right - left, rowH); }
      else if (d % 2 === 0) { c.fillStyle = 'rgba(30,42,37,.035)'; c.fillRect(left, y, right - left, rowH); }
      if (T.dateKey(date) === todayKey) { c.strokeStyle = hero; c.lineWidth = 2.5; c.strokeRect(left + 2, y + 2, right - left - 4, rowH - 4); }
      const cy = y + rowH / 2, f = (wd === 5 ? '700 ' : '400 ') + Math.round(rowH * .52) + 'px Plex';
      text(WDAYS[wd], xs[0], cy, f, ink);
      text(String(d), xs[1], cy, f, ink);
      text(hj.day === 1 || d === 1 ? hj.day + ' ' + hj.monthName : String(hj.day), xs[2], cy, (hj.day === 1 ? '700 ' : '400 ') + Math.round(rowH * .48) + 'px Plex', hj.day === 1 ? gold : ink);
      tm.forEach((m, i) => text(t12(m), xs[3 + i], cy, f, i === 1 ? '#66706A' : ink));
      c.strokeStyle = 'rgba(30,42,37,.1)'; c.lineWidth = 1; c.beginPath(); c.moveTo(left, y + rowH); c.lineTo(right, y + rowH); c.stroke();
      y += rowH;
    }
    // خطوط الأعمدة
    c.strokeStyle = 'rgba(30,42,37,.14)'; c.lineWidth = 1;
    x = right; widths.forEach((w, i) => { if (i) { c.beginPath(); c.moveTo(x, top); c.lineTo(x, y); c.stroke(); } x -= w; });
    c.strokeStyle = hero; c.lineWidth = 1.6; c.strokeRect(left, top, right - left, y - top);

    // التذييل
    const fy = y + 34;
    text('﴿إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَوْقُوتًا﴾', W / 2, fy + 26, '400 34px Amiri', hero);
    text('سورة النساء: 103', W / 2, fy + 70, '400 20px Plex', '#66706A');
    text('تطبيق طمأنينة', W / 2, H - 70, '500 20px Plex', '#8A918C');
    return cv.toDataURL('image/png');
  }

  T.register('pmonth', {
    title: 'جدول الشهر',
    sub: 'للطباعة أو المشاركة',
    render(params) {
      const now = new Date();
      const y = params.y != null ? params.y : now.getFullYear(), m = params.m != null ? params.m : now.getMonth();
      return '<div class="stack">' +
        '<div class="row" style="justify-content:space-between"><button class="btn sm" id="pmPrev" aria-label="الشهر السابق">→</button>' +
        '<b>' + GMONTHS[m] + ' ' + y + '</b><button class="btn sm" id="pmNext" aria-label="الشهر التالي">←</button></div>' +
        '<div class="card" style="padding:8px"><div id="pmBox" class="empty small">جاري تجهيز الجدول…</div></div>' +
        '<div class="row"><button class="btn primary grow" id="pmShare">' + ic('share') + ' مشاركة صورة</button>' +
        '<button class="btn soft grow" id="pmPrint">طباعة أو حفظ PDF</button></div>' +
        '<p class="note small">الجدول بحجم ورقة A4. أيام الجمعة مظلّلة، وبداية كل شهر هجري بلون ذهبي، والأوقات بتوقيت ١٢ ساعة.</p></div>';
    },
    async mount(root, params) {
      const now = new Date();
      const y = params.y != null ? params.y : now.getFullYear(), m = params.m != null ? params.m : now.getMonth();
      const shift = (k) => { const d = new Date(y, m + k, 1); params.y = d.getFullYear(); params.m = d.getMonth(); T.refresh(); };
      $('#pmPrev', root).onclick = () => shift(-1);
      $('#pmNext', root).onclick = () => shift(1);
      const url = await draw(y, m);
      if (!root.isConnected) return;
      $('#pmBox', root).outerHTML = '<img src="' + url + '" alt="جدول مواقيت الشهر" style="width:100%;display:block;border-radius:8px">';
      const name = 'مواقيت ' + GMONTHS[m] + ' ' + y;
      $('#pmShare', root).onclick = () => {
        if (!T.native.can('shareImage')) return T.toast('يعمل داخل التطبيق فقط');
        T.native.call('shareImage', url, name + ' • ' + ((window.PRAYER_DATA || {}).region || ''));
      };
      $('#pmPrint', root).onclick = () => {
        if (!T.native.can('printImage')) return T.toast('يعمل داخل التطبيق فقط');
        T.native.call('printImage', url, name);
      };
    }
  });
  T.drawMonthTable = draw;
})();
