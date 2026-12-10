/* «القمر الليلة»: طور القمر الآن ونسبة إضاءته (حساب فلكي تقريبي على الجهاز بلا نت)،
   ومتى يُرى، والأيام البيض، والبدر والمحاق القادمان. بداية الشهر تبقى بالرؤية. */
(function () {
  'use strict';
  const { esc } = T;
  const AR = (n) => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const GM = ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'];
  const HM = ['محرّم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوّال', 'ذو القعدة', 'ذو الحجة'];
  const WD = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const rad = Math.PI / 180, DAY = 86400000;
  const n360 = (x) => ((x % 360) + 360) % 360;

  /** الاستطالة بين القمر والشمس بالدرجات (٠ محاق، ١٨٠ بدر) — حدود ميوس الرئيسية */
  function elong(t) {
    const d = t / DAY - 10957.5; // أيام منذ J2000
    const M = n360(357.5291 + 0.98560028 * d), L = n360(280.459 + 0.98564736 * d);
    const sun = L + 1.915 * Math.sin(M * rad) + 0.020 * Math.sin(2 * M * rad);
    const Lp = 218.3165 + 13.17639648 * d, D = 297.8502 + 12.19074912 * d, Mp = 134.9634 + 13.06499295 * d, F = 93.2721 + 13.22935024 * d;
    const moon = Lp + 6.289 * Math.sin(Mp * rad) + 1.274 * Math.sin((2 * D - Mp) * rad) + 0.658 * Math.sin(2 * D * rad)
      + 0.214 * Math.sin(2 * Mp * rad) - 0.186 * Math.sin(M * rad) - 0.114 * Math.sin(2 * F * rad);
    return n360(moon - sun);
  }
  const illum = (e) => (1 - Math.cos(e * rad)) / 2;
  /** أول لحظة بعد t تبلغ فيها الاستطالة الزاوية المطلوبة */
  function next(t, target) {
    let prev = n360(elong(t) - target);
    for (let h = 1; h < 24 * 32; h++) {
      const tt = t + h * 3600000, cur = n360(elong(tt) - target);
      if (cur < prev) { // عبرت الصفر: تضييق بالدقائق
        let a = tt - 3600000, b = tt;
        for (let i = 0; i < 20; i++) { const m = (a + b) / 2; if (n360(elong(m) - target) > 180) a = m; else b = m; }
        return new Date(b);
      }
      prev = cur;
    }
    return null;
  }
  function phase(e) {
    if (e < 6 || e > 354) return ['محاق', 'لا يُرى؛ القمر بين الأرض والشمس'];
    if (e < 80) return ['هلال', 'يُرى بعد المغرب جهة الغرب'];
    if (e < 100) return ['تربيع أول', 'يُرى عند المغرب في كبد السماء، ويغيب منتصف الليل'];
    if (e < 170) return ['أحدب متزايد', 'يطلع عصراً، ويغيب في آخر الليل'];
    if (e < 190) return ['بدر', 'يطلع مع المغرب، ويغيب مع الفجر'];
    if (e < 260) return ['أحدب متناقص', 'يطلع بعد المغرب، ويبقى إلى الصباح'];
    if (e < 280) return ['تربيع ثانٍ', 'يطلع منتصف الليل، ويُرى صباحاً'];
    return ['هلال آخر الشهر', 'يُرى قبل الفجر جهة الشرق'];
  }
  const gTxt = (d) => AR(d.getDate()) + ' ' + GM[d.getMonth()];
  const tTxt = (d) => T.fmt12 ? T.fmt12(d.getHours() * 60 + d.getMinutes()) : AR(d.getHours()) + ':' + AR(String(d.getMinutes()).padStart(2, '0'));
  /** أيام ١٣ و١٤ و١٥ من الشهر الهجري الحالي بالتقويم الميلادي */
  function whiteDays(now) {
    const h = T.hijri(now), base = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
    const ds = [13, 14, 15].map(k => new Date(base.getTime() + (k - h.day) * DAY));
    return { h, ds };
  }
  function moonSvg(e) {
    const r = 60, c = 75, k = illum(e), wax = e < 180, rx = Math.abs(1 - 2 * k) * r;
    let lit = '';
    if (k > 0.004) {
      const half = wax ? 'A' + r + ' ' + r + ' 0 0 1 ' + c + ' ' + (c + r) : 'A' + r + ' ' + r + ' 0 0 0 ' + c + ' ' + (c + r);
      const sw = wax ? (k < 0.5 ? 0 : 1) : (k < 0.5 ? 1 : 0);
      lit = 'M' + c + ' ' + (c - r) + ' ' + half + ' A' + rx.toFixed(2) + ' ' + r + ' 0 0 ' + sw + ' ' + c + ' ' + (c - r) + 'Z';
    }
    return '<svg width="170" height="170" viewBox="0 0 150 150" class="mn-svg"><defs><radialGradient id="mnG"><stop offset="0" stop-color="#F6E1A6" stop-opacity=".16"/><stop offset="1" stop-color="#F6E1A6" stop-opacity="0"/></radialGradient>' +
      '<clipPath id="mnC"><path d="' + lit + '"/></clipPath></defs>' +
      '<circle cx="75" cy="75" r="75" fill="url(#mnG)" opacity="' + (0.35 + k * 0.65).toFixed(2) + '"/>' +
      '<circle cx="75" cy="75" r="60" fill="#232D2A"/>' +
      (lit ? '<path d="' + lit + '" fill="#F6E1A6"/><g clip-path="url(#mnC)" fill="#E4CC8C" opacity=".55"><circle cx="58" cy="58" r="11"/><circle cx="88" cy="50" r="7"/><circle cx="92" cy="86" r="13"/><circle cx="62" cy="96" r="6"/><circle cx="104" cy="66" r="4"/></g>' : '') + '</svg>';
  }

  T.register('moon', {
    title: 'القمر الليلة',
    sub: 'صوموا لرؤيته وأفطروا لرؤيته',
    render() {
      const now = new Date(), e = elong(now.getTime()), k = illum(e), ph = phase(e), h = T.hijri(now);
      const full = next(now.getTime(), 180), nw = next(now.getTime(), 0), wd = whiteDays(now);
      const wdTxt = AR(13) + '–' + AR(15) + ' ' + HM[wd.h.month - 1] + ' • ' + (wd.ds[0].getMonth() === wd.ds[2].getMonth() ? AR(wd.ds[0].getDate()) + '–' + gTxt(wd.ds[2]) : gTxt(wd.ds[0]) + ' – ' + gTxt(wd.ds[2]));
      const row = (a, b) => '<div class="li"><span>' + a + '</span>' + b + '</div>';
      return '<div class="stack mn">' +
        '<div class="mn-hero">' + moonSvg(e) + '<div class="mn-ph">' + ph[0] + '</div></div>' +
        '<div class="mn-card">' +
          row('اليوم الهجري', '<b>' + AR(h.day) + ' ' + HM[h.month - 1] + ' ' + AR(h.year) + '</b>') +
          row('نسبة الإضاءة', '<b class="mn-gold">٪' + AR(Math.round(k * 100)) + '</b>') +
          row('متى يُرى', '<span class="mn-v">' + ph[1] + '</span>') +
          row('الأيام البيض', '<span class="mn-v">' + wdTxt + '</span>') +
          (full ? row('البدر القادم', '<span class="mn-v">' + WD[full.getDay()] + ' ' + gTxt(full) + '</span>') : '') +
          (nw ? row('المحاق القادم', '<span class="mn-v">' + WD[nw.getDay()] + ' ' + gTxt(nw) + ' • ' + tTxt(nw) + '</span>') : '') +
        '</div>' +
        '<div class="mn-card"><div class="mn-a">«صوموا لرؤيته، وأفطروا لرؤيته…»</div><div class="mn-src">متفق عليه</div></div>' +
        '<p class="mn-note">حساب فلكي تقريبي على جهازك. المحاق ولادة الشهر فلكياً، وبداية الشهر الهجري تثبت برؤية الهلال.</p>' +
        '</div>';
    },
    mount() {
      document.body.classList.add('mnb');
      return () => document.body.classList.remove('mnb');
    }
  });
  T.moonElong = elong; // للاختبار
})();
