/* «طقس المنطقة»: طقس القيارة والحاج علي الآن، وساعات اليوم، وسبعة أيام قادمة.
   المصدر: Open-Meteo (مجاني بلا مفتاح)، ويُحدَّث كل نصف ساعة، وتبقى آخر نسخة محفوظة عند انقطاع النت. */
(function () {
  'use strict';
  const { $, esc } = T;
  const AR = (n) => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]).replace('-', '−');
  const PLACE = 'القيارة - الحاج علي';
  const URL = 'https://api.open-meteo.com/v1/forecast?latitude=35.80&longitude=43.29' +
    '&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m' +
    '&hourly=temperature_2m,weather_code,precipitation_probability,is_day' +
    '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max' +
    '&timezone=Asia%2FBaghdad&forecast_days=7';
  const FRESH = 30 * 60 * 1000;

  // ———— الوصف والأيقونات ————
  function desc(c) {
    if (c === 0) return 'صحو';
    if (c === 1) return 'صحو غالباً';
    if (c === 2) return 'غائم جزئياً';
    if (c === 3) return 'غائم';
    if (c === 45 || c === 48) return 'ضباب';
    if (c >= 51 && c <= 57) return 'رذاذ';
    if (c === 61 || c === 80) return 'مطر خفيف';
    if (c === 63 || c === 81) return 'مطر';
    if (c === 65 || c === 82) return 'مطر غزير';
    if (c === 66 || c === 67) return 'مطر متجمّد';
    if ((c >= 71 && c <= 77) || c === 85 || c === 86) return 'ثلج';
    if (c === 95) return 'عاصفة رعدية';
    if (c === 96 || c === 99) return 'عاصفة رعدية مع برَد';
    return '—';
  }
  const kind = (c) => c === 0 || c === 1 ? 'clear' : c === 2 ? 'part' : c === 3 ? 'cloud' : c === 45 || c === 48 ? 'fog' : (c >= 51 && c <= 67) || (c >= 80 && c <= 82) ? 'rain' : (c >= 71 && c <= 77) || c === 85 || c === 86 ? 'snow' : c >= 95 ? 'storm' : 'cloud';
  const SUN = '<circle cx="12" cy="12" r="4.2" fill="#E7B54A" stroke="none"/><g stroke="#E7B54A" stroke-width="1.7" stroke-linecap="round"><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/></g>';
  const MOON = '<path d="M15.5 3.5a8.5 8.5 0 1 0 5 13.5A7 7 0 1 1 15.5 3.5z" fill="#C9D3E0" stroke="none"/>';
  const CLOUD = (y, c) => '<path d="M7 ' + (18 + y) + 'h10.5a4 4 0 0 0 .4-8 5.5 5.5 0 0 0-10.6 1.2A3.4 3.4 0 0 0 7 ' + (18 + y) + 'z" fill="' + (c || '#B9C3C8') + '" stroke="none"/>';
  function icon(c, day, size) {
    const k = kind(c); let h = '';
    if (k === 'clear') h = day ? SUN : MOON;
    else if (k === 'part') h = '<g transform="translate(-3 -3) scale(.8)">' + (day ? SUN : MOON) + '</g>' + CLOUD(1, '#C7D0D4');
    else if (k === 'cloud') h = CLOUD(-1, '#A9B4BA') + '<g opacity=".75">' + CLOUD(2, '#C7D0D4') + '</g>';
    else if (k === 'fog') h = '<g stroke="#A9B4BA" stroke-width="1.8" stroke-linecap="round"><path d="M4 9h16M3 13h18M5 17h14"/></g>';
    else if (k === 'rain') h = CLOUD(-3, '#9FAEB6') + '<g stroke="#5E9AC4" stroke-width="1.7" stroke-linecap="round"><path d="M8.5 18l-1 2.5M12.5 18l-1 2.5M16.5 18l-1 2.5"/></g>';
    else if (k === 'snow') h = CLOUD(-3, '#B9C3C8') + '<g fill="#8FB4D0"><circle cx="8.5" cy="19.5" r="1.1"/><circle cx="12.5" cy="20.5" r="1.1"/><circle cx="16.5" cy="19.5" r="1.1"/></g>';
    else h = CLOUD(-3, '#8E9AA2') + '<path d="M12.5 16l-2.5 4h3l-1.5 3.5" fill="none" stroke="#E7B54A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>';
    return '<svg width="' + (size || 28) + '" height="' + (size || 28) + '" viewBox="0 0 24 24" fill="none">' + h + '</svg>';
  }
  const deg = (v) => '\u2066' + AR(Math.round(v)) + '°\u2069'; // عزل الاتجاه حتى تبقى الدرجة يمين الرقم
  const WD = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

  // ———— البيانات ————
  const S = () => (T.state.weather = T.state.weather || {});
  let busy = null;
  T.weatherData = () => S().data || null;
  T.loadWeather = function (force) {
    const st = S();
    if (!force && st.data && Date.now() - (st.at || 0) < FRESH) return Promise.resolve(st.data);
    if (busy) return busy;
    busy = T.net([URL], 'weather.json', true).then(t => {
      const j = JSON.parse(t); if (!j || !j.current) throw new Error('bad');
      st.data = j; st.at = Date.now(); T.save(); return j;
    }).finally(() => { busy = null; });
    return busy;
  };
  /** الساعات القادمة من الآن */
  function nextHours(j, n) {
    const H = j.hourly, now = new Date(), out = [];
    for (let i = 0; i < H.time.length && out.length < n; i++) {
      const t = new Date(H.time[i]);
      if (t.getTime() + 3600e3 <= now.getTime()) continue;
      out.push({ t, temp: H.temperature_2m[i], code: H.weather_code[i], p: H.precipitation_probability ? H.precipitation_probability[i] : null, day: H.is_day ? H.is_day[i] : 1 });
    }
    return out;
  }
  const hourLabel = (t, first) => first ? 'الآن' : AR(((t.getHours() + 11) % 12) + 1) + (t.getHours() < 12 ? ' ص' : ' م');

  // ———— بطاقة الرئيسية ————
  T.weatherCardHtml = function () {
    const j = T.weatherData();
    if (!j) { T.loadWeather().then(() => { if (T.current().name === 'home') T.refresh(); }).catch(() => {}); return '<button class="card wx-card" data-go="weather"><span class="wx-place">طقس ' + PLACE + '</span><span class="small muted">جاري جلب الطقس…</span></button>'; }
    if (Date.now() - (S().at || 0) > FRESH) T.loadWeather().then(() => { if (T.current().name === 'home') T.refresh(); }).catch(() => {});
    const c = j.current, d = j.daily;
    const hrs = nextHours(j, 6);
    return '<button class="card wx-card" data-go="weather">' +
      '<div class="wx-top"><span class="wx-ic">' + icon(c.weather_code, c.is_day, 46) + '</span>' +
      '<span class="wx-now"><b>' + deg(c.temperature_2m) + '</b><span>' + desc(c.weather_code) + '</span></span>' +
      '<span class="wx-side"><span class="wx-place">' + PLACE + '</span><span>العظمى ' + deg(d.temperature_2m_max[0]) + ' • الصغرى ' + deg(d.temperature_2m_min[0]) + '</span>' + (d.precipitation_probability_max && d.precipitation_probability_max[0] >= 30 ? '<span class="wx-rain">احتمال مطر ' + AR(d.precipitation_probability_max[0]) + '٪</span>' : '') + '</span></div>' +
      '<div class="wx-hrs">' + hrs.map((h, i) => '<span><small>' + hourLabel(h.t, i === 0) + '</small>' + icon(h.code, h.day, 22) + '<b>' + deg(h.temp) + '</b></span>').join('') + '</div>' +
      '</button>';
  };

  // ———— شاشة الطقس ————
  T.register('weather', {
    title: 'طقس المنطقة',
    render() {
      const j = T.weatherData();
      if (!j) return '<div class="stack"><div class="skel" style="height:180px"></div><div class="skel"></div><div class="skel"></div></div>';
      const c = j.current, d = j.daily, hrs = nextHours(j, 24);
      const k = kind(c.weather_code), windy = c.wind_speed_10m >= 30;
      const age = Math.round((Date.now() - (S().at || 0)) / 60000);
      // ذكر مناسب للحال، من السنة الصحيحة
      const dua = k === 'rain' ? ['اللَّهُمَّ صَيِّبًا نَافِعًا', 'إذا رأى المطر • رواه البخاري'] : k === 'storm' ? ['اللَّهُمَّ صَيِّبًا نَافِعًا', 'عند المطر • رواه البخاري'] : windy ? ['اللَّهُمَّ إِنِّي أَسْأَلُكَ خَيْرَهَا، وَخَيْرَ مَا فِيهَا، وَخَيْرَ مَا أُرْسِلَتْ بِهِ، وَأَعُوذُ بِكَ مِنْ شَرِّهَا، وَشَرِّ مَا فِيهَا، وَشَرِّ مَا أُرْسِلَتْ بِهِ', 'عند هبوب الريح • رواه مسلم'] : null;
      return '<div class="stack">' +
        '<section class="wx-hero' + (c.is_day ? '' : ' night') + '"><div class="wx-place">' + PLACE + '</div>' +
          '<div class="wx-big">' + icon(c.weather_code, c.is_day, 84) + '<b>' + deg(c.temperature_2m) + '</b></div>' +
          '<div class="wx-desc">' + desc(c.weather_code) + '</div>' +
          '<div class="wx-mm">العظمى ' + deg(d.temperature_2m_max[0]) + ' • الصغرى ' + deg(d.temperature_2m_min[0]) + '</div>' +
          '<div class="wx-stats"><span><small>المحسوسة</small><b>' + deg(c.apparent_temperature) + '</b></span><span><small>الرطوبة</small><b>' + AR(c.relative_humidity_2m) + '٪</b></span><span><small>الرياح</small><b>' + AR(Math.round(c.wind_speed_10m)) + ' كم/س</b></span>' + (d.uv_index_max ? '<span><small>الأشعة</small><b>' + AR(Math.round(d.uv_index_max[0])) + '</b></span>' : '') + '</div>' +
        '</section>' +
        (dua ? '<div class="card wx-dua"><div class="dhikr" style="font-size:19px">' + esc(dua[0]) + '</div><div class="source">' + esc(dua[1]) + '</div></div>' : '') +
        '<div class="card"><b>الساعات القادمة</b><div class="wx-hrs big">' + hrs.map((h, i) => '<span><small>' + hourLabel(h.t, i === 0) + '</small>' + icon(h.code, h.day, 28) + '<b>' + deg(h.temp) + '</b>' + (h.p != null && h.p >= 20 ? '<em>' + AR(h.p) + '٪</em>' : '<em></em>') + '</span>').join('') + '</div></div>' +
        '<div class="card" style="padding:4px 16px">' + d.time.map((t, i) => { const dt = new Date(t + 'T12:00:00'); return '<div class="wx-day"><span class="wx-dn">' + (i === 0 ? 'اليوم' : i === 1 ? 'غداً' : WD[dt.getDay()]) + '</span>' + icon(d.weather_code[i], 1, 26) + '<span class="wx-dd">' + desc(d.weather_code[i]) + (d.precipitation_probability_max && d.precipitation_probability_max[i] >= 20 ? ' • <span class="wx-rain">' + AR(d.precipitation_probability_max[i]) + '٪</span>' : '') + '</span><span class="wx-dt"><b>' + deg(d.temperature_2m_max[i]) + '</b> ' + deg(d.temperature_2m_min[i]) + '</span></div>'; }).join('') + '</div>' +
        '<p class="small muted" style="text-align:center;margin:0">آخر تحديث ' + (age < 1 ? 'الآن' : 'قبل ' + AR(age) + ' دقيقة') + ' • البيانات من Open-Meteo</p>' +
        '</div>';
    },
    mount(root) {
      const j = T.weatherData();
      if (!j || Date.now() - (S().at || 0) > FRESH) T.loadWeather(!j ? false : true).then(() => { if (T.current().name === 'weather') T.refresh(); }).catch(() => {
        if (!T.weatherData() && T.current().name === 'weather') root.querySelector('.stack').innerHTML = '<div class="empty">تعذّر جلب الطقس، تأكد من الاتصال بالإنترنت<br><button class="btn sm" id="wxR" style="margin-top:10px">إعادة المحاولة</button></div>';
      });
      root.addEventListener('click', (e) => { if (e.target.id === 'wxR') T.refresh(); });
    }
  });
})();
