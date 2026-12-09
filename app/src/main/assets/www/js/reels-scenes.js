/* مشاهد «قصص القرآن»: لوحات مرسومة بالكود (SVG) تتحرك بهدوء.
   لا تُرسم فيها صورة نبي ولا أي إنسان؛ المشاهد طبيعة وأماكن ورموز فقط. */
(function () {
  'use strict';
  const W = 1080, H = 1920;
  let uid = 0;
  const id = (p) => 'rl' + p + (++uid);
  /** موجة تملأ ما تحتها */
  function wave(y, amp, len, w) {
    w = w || W * 2.4;
    let d = 'M0 ' + y;
    for (let x = 0; x < w; x += len) d += ' q' + len / 4 + ' ' + (-amp) + ' ' + len / 2 + ' 0 t' + len / 2 + ' 0';
    return d + ' V' + H + ' H0Z';
  }
  const grad = (gid, stops, x2, y2) => '<linearGradient id="' + gid + '" x1="0" y1="0" x2="' + (x2 || 0) + '" y2="' + (y2 == null ? 1 : y2) + '">' + stops.map(s => '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s[2] != null ? ' stop-opacity="' + s[2] + '"' : '') + '/>').join('') + '</linearGradient>';
  const radial = (gid, stops) => '<radialGradient id="' + gid + '">' + stops.map(s => '<stop offset="' + s[0] + '" stop-color="' + s[1] + '" stop-opacity="' + (s[2] == null ? 1 : s[2]) + '"/>').join('') + '</radialGradient>';
  const svg = (defs, body) => '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid slice"><defs>' + defs + '</defs><g class="rl-cam">' + body + '</g></svg>';
  const rnd = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();

  // سفينة بلا بشر: هيكل وصاري وشراع وحمولة
  function ship(fill, loaded) {
    let boxes = '';
    if (loaded) for (let i = 0; i < 6; i++) boxes += '<rect x="' + (-150 + i * 46) + '" y="' + (-58 - (i % 2) * 22) + '" width="40" height="' + (34 + (i % 2) * 22) + '" rx="3"/>';
    return '<g fill="' + fill + '">' +
      '<path d="M-260 -30 L260 -30 Q230 40 170 60 L-170 60 Q-230 40 -260 -30Z"/>' +
      '<rect x="-6" y="-420" width="12" height="400"/>' +
      '<path d="M10 -400 Q170 -260 150 -60 L10 -60Z" opacity=".92"/>' +
      '<path d="M-10 -360 Q-120 -230 -110 -80 L-10 -80Z" opacity=".85"/>' +
      boxes + '</g>';
  }

  const S = {};

  // الفلك المشحون عند الغروب
  S.shipDusk = () => {
    const g = id('g'), sea = id('s'), sun = id('u');
    let shimmer = '';
    for (let i = 0; i < 14; i++) shimmer += '<rect class="rl-blink" x="' + (640 + rnd() * 120 - 60) + '" y="' + (1130 + i * 34) + '" width="' + (40 + rnd() * 90) + '" height="5" rx="2" fill="#F2C38B" style="animation-delay:-' + (rnd() * 3).toFixed(2) + 's"/>';
    return svg(grad(g, [[0, '#1B2340'], [0.45, '#38405F'], [0.78, '#B9845A'], [1, '#E2A66B']]) + grad(sea, [[0, '#2A3352'], [1, '#0E1426']]) + radial(sun, [[0, '#F6D2A0', .95], [0.35, '#F2C38B', .45], [1, '#F2C38B', 0]]),
      '<rect width="' + W + '" height="1130" fill="url(#' + g + ')"/>' +
      '<circle cx="700" cy="1070" r="320" fill="url(#' + sun + ')"/><circle cx="700" cy="1075" r="74" fill="#F6D2A0"/>' +
      '<rect y="1110" width="' + W + '" height="' + (H - 1110) + '" fill="url(#' + sea + ')"/>' + shimmer +
      '<g class="rl-drift-s"><path d="' + wave(1150, 10, 160) + '" fill="#1E2643" opacity=".9"/></g>' +
      '<g class="rl-rock" style="transform-origin:540px 1150px"><g transform="translate(470 1150) scale(.8)">' + ship('#0B1020', true) + '</g></g>' +
      '<g class="rl-drift-m"><path d="' + wave(1210, 16, 220) + '" fill="#141B33"/></g>' +
      '<g class="rl-drift-f"><path d="' + wave(1320, 22, 300) + '" fill="#0C1226"/></g>');
  };

  // العاصفة والقرعة
  S.storm = () => {
    const g = id('g');
    let rain = '';
    for (let i = 0; i < 70; i++) { const x = rnd() * 1400 - 200, y = rnd() * 1900; rain += '<line x1="' + x.toFixed(0) + '" y1="' + y.toFixed(0) + '" x2="' + (x - 40).toFixed(0) + '" y2="' + (y + 110).toFixed(0) + '"/>'; }
    let clouds = '';
    [[200, 260, 420, 120], [760, 200, 520, 150], [480, 430, 600, 140], [-60, 520, 380, 110], [980, 520, 420, 120]].forEach(c => { clouds += '<ellipse cx="' + c[0] + '" cy="' + c[1] + '" rx="' + c[2] + '" ry="' + c[3] + '"/>'; });
    return svg(grad(g, [[0, '#151A21'], [0.6, '#29333E'], [1, '#3A4651']]),
      '<rect width="' + W + '" height="' + H + '" fill="url(#' + g + ')"/>' +
      '<g class="rl-clouds" fill="#0F141A" opacity=".85">' + clouds + '</g>' +
      '<polyline class="rl-bolt" points="640,300 600,520 660,520 590,820" fill="none" stroke="#E8EEF2" stroke-width="7" stroke-linejoin="round"/>' +
      '<rect class="rl-flash" width="' + W + '" height="' + H + '" fill="#DDE6EC"/>' +
      '<g class="rl-drift-s"><path d="' + wave(1080, 40, 260) + '" fill="#1B242D"/></g>' +
      '<g class="rl-toss" style="transform-origin:540px 1120px"><g transform="translate(540 1110) scale(.72)">' + ship('#080B0F', true) + '</g></g>' +
      '<g class="rl-drift-m"><path d="' + wave(1160, 60, 340) + '" fill="#121920"/></g>' +
      '<g class="rl-drift-f"><path d="' + wave(1290, 80, 420) + '" fill="#0A0F14"/></g>' +
      '<g class="rl-rain" stroke="#B8C6D0" stroke-width="2.5" opacity=".28">' + rain + '</g>');
  };

  // في بطن الحوت: تحت الماء
  S.whale = () => {
    const g = id('g');
    let rays = '', bub = '';
    for (let i = 0; i < 6; i++) { const x = 80 + i * 180; rays += '<path class="rl-ray" style="animation-delay:-' + (i * 1.3).toFixed(1) + 's;transform-origin:' + x + 'px 0" d="M' + x + ' 0 L' + (x + 70) + ' 0 L' + (x + 260) + ' 1500 L' + (x + 40) + ' 1500Z" fill="#BFE3E8" opacity=".05"/>'; }
    for (let i = 0; i < 26; i++) { const r = 4 + rnd() * 10; bub += '<circle class="rl-bubble" style="animation-delay:-' + (rnd() * 9).toFixed(1) + 's;animation-duration:' + (7 + rnd() * 6).toFixed(1) + 's" cx="' + (rnd() * W).toFixed(0) + '" cy="' + (1500 + rnd() * 400).toFixed(0) + '" r="' + r.toFixed(1) + '" fill="none" stroke="#9FD0D8" stroke-width="2" opacity=".35"/>'; }
    const fish = '<g class="rl-swim" style="animation-delay:-5s"><g class="rl-fish" fill="#03141A">' +
      '<path d="M0 0 C120 -170 520 -200 760 -60 C820 -24 860 -8 900 0 C860 8 820 24 760 60 C520 200 120 170 0 0Z"/>' +
      '<path class="rl-tail" style="transform-origin:880px 0" d="M880 0 L1060 -130 Q1010 0 1060 130Z"/>' +
      '<path d="M380 70 Q430 190 520 150 Q470 110 450 60Z" opacity=".9"/>' +
      '<circle cx="150" cy="-38" r="10" fill="#0E3B47"/></g></g>';
    return svg(grad(g, [[0, '#0F4554'], [0.5, '#0A2C38'], [1, '#03121A']]),
      '<rect width="' + W + '" height="' + H + '" fill="url(#' + g + ')"/>' + rays +
      '<g transform="translate(0 900)">' + fish + '</g>' + bub);
  };

  // الظلمات والتسبيح
  S.darkness = () => {
    const g = id('g'), gl = id('l');
    return svg(grad(g, [[0, '#04060C'], [1, '#0A0F1C']]) + radial(gl, [[0, '#F4CF96', .9], [0.25, '#F2C38B', .35], [1, '#F2C38B', 0]]),
      '<rect width="' + W + '" height="' + H + '" fill="url(#' + g + ')"/>' +
      '<g class="rl-drift-s" opacity=".5"><path d="' + wave(500, 30, 420) + '" fill="#0B1222"/></g>' +
      '<g class="rl-drift-m" opacity=".6"><path d="' + wave(760, 34, 380) + '" fill="#080D1A"/></g>' +
      '<g class="rl-drift-f" opacity=".8"><path d="' + wave(1020, 40, 460) + '" fill="#05080F"/></g>' +
      '<circle class="rl-ring" cx="540" cy="820" r="60" fill="none" stroke="#F2C38B" stroke-width="2"/>' +
      '<circle class="rl-ring" style="animation-delay:-1.6s" cx="540" cy="820" r="60" fill="none" stroke="#F2C38B" stroke-width="2"/>' +
      '<circle class="rl-ring" style="animation-delay:-3.2s" cx="540" cy="820" r="60" fill="none" stroke="#F2C38B" stroke-width="2"/>' +
      '<circle class="rl-glow" cx="540" cy="820" r="260" fill="url(#' + gl + ')"/>' +
      '<circle cx="540" cy="820" r="14" fill="#FBE3B8"/>');
  };

  // الشاطئ الخالي
  function shoreBase(extra) {
    const g = id('g'), sea = id('s');
    return svg(grad(g, [[0, '#DCE3E4'], [0.7, '#F1E2CB'], [1, '#F3D3AA']]) + grad(sea, [[0, '#93ACB3'], [1, '#6F8E97']]),
      '<rect width="' + W + '" height="1000" fill="url(#' + g + ')"/>' +
      '<circle cx="300" cy="930" r="60" fill="#FAEBD2" opacity=".9"/>' +
      '<rect y="980" width="' + W + '" height="420" fill="url(#' + sea + ')"/>' +
      '<g class="rl-drift-s"><path d="' + wave(1010, 6, 150) + '" fill="#86A1A9" opacity=".7"/></g>' +
      '<g class="rl-foam"><path d="M0 1330 Q140 1300 300 1330 T600 1320 T900 1334 T1200 1322 V1460 H0Z" fill="#F4EDE2" opacity=".85"/></g>' +
      '<path d="M0 1380 Q300 1330 620 1370 T1080 1350 V' + H + ' H0Z" fill="#E6D3B2"/>' +
      '<path d="M0 1560 Q380 1500 760 1560 T1080 1540 V' + H + ' H0Z" fill="#DCC6A2"/>' + (extra || ''));
  }
  S.shore = () => shoreBase('');

  // شجرة اليقطين تنبت على الشاطئ
  S.gourd = () => {
    let leaves = '';
    const L = [[420, 1420, 1.2, -18], [610, 1380, 1.35, 12], [520, 1300, 1.05, -4], [700, 1470, 1.1, 30], [330, 1500, .95, -36], [560, 1500, 1.25, 8]];
    L.forEach((l, i) => {
      leaves += '<g class="rl-leaf" style="animation-delay:' + (1 + i * 0.5).toFixed(1) + 's;transform-origin:' + l[0] + 'px ' + l[1] + 'px"><g transform="translate(' + l[0] + ' ' + l[1] + ') rotate(' + l[3] + ') scale(' + l[2] + ')">' +
        '<path d="M0 0 C-70 -20 -110 -110 -60 -170 C-30 -150 -10 -190 0 -200 C10 -190 30 -150 60 -170 C110 -110 70 -20 0 0Z" fill="#6E8F57"/>' +
        '<path d="M0 0 L0 -180 M0 -60 L-40 -110 M0 -60 L40 -110 M0 -110 L-28 -150 M0 -110 L28 -150" stroke="#4F6B3E" stroke-width="5" fill="none" stroke-linecap="round"/></g></g>';
    });
    const vine = '<path class="rl-grow" d="M300 1600 C380 1520 440 1560 500 1480 C560 1400 640 1440 700 1500 C760 1560 820 1500 860 1440" fill="none" stroke="#56733F" stroke-width="12" stroke-linecap="round"/>';
    const shade = '<ellipse class="rl-shadow" cx="560" cy="1640" rx="360" ry="60" fill="#B89C72" opacity=".35"/>';
    return shoreBase(shade + vine + leaves);
  };

  // المدينة القديمة: مئة ألف أو يزيدون (بيوت طينية واطئة ونخيل)
  S.city = () => {
    const g = id('g');
    const row = (y0, hMin, hMax, fill, winP, delay0) => {
      let h = '', w2 = '', x = -30, k = 0;
      while (x < W + 30) {
        const w = 90 + rnd() * 120, hh = hMin + rnd() * (hMax - hMin), y = y0 - hh;
        h += '<rect x="' + x.toFixed(0) + '" y="' + y.toFixed(0) + '" width="' + w.toFixed(0) + '" height="' + (hh + 400).toFixed(0) + '" rx="4"/>';
        if (rnd() < 0.5) h += '<rect x="' + (x + 8).toFixed(0) + '" y="' + (y - 14).toFixed(0) + '" width="' + (w - 16).toFixed(0) + '" height="16"/>';
        if (winP) {
          const nw = 1 + Math.floor(rnd() * 2);
          for (let q = 0; q < nw; q++) {
            const wx = x + 18 + q * (w / 2.2) + rnd() * 10, wy = y + 26 + rnd() * Math.max(10, hh - 70);
            if (rnd() < winP) w2 += '<path class="rl-win" style="animation-delay:' + (delay0 + (k++ % 30) * 0.22).toFixed(2) + 's" d="M' + wx.toFixed(0) + ' ' + (wy + 30).toFixed(0) + ' v-18 a9 9 0 0 1 18 0 v18z"/>';
          }
        }
        x += w + 2 + rnd() * 14;
      }
      return '<g fill="' + fill + '">' + h + '</g><g fill="#FFE1A0">' + w2 + '</g>';
    };
    const palm = (x, y, s) => {
      let f = '';
      for (let i = 0; i < 7; i++) { const a = -160 + i * 23; f += '<path transform="rotate(' + a + ')" d="M0 0 Q60 -14 120 12 Q60 2 0 6Z"/>'; }
      return '<g class="rl-palm" style="transform-origin:' + x + 'px ' + y + 'px" fill="#5C4330"><path d="M' + (x - 5) + ' ' + (y + 330) + ' Q' + (x + 6) + ' ' + (y + 160) + ' ' + x + ' ' + y + ' L' + (x + 8) + ' ' + y + ' Q' + (x + 16) + ' ' + (y + 160) + ' ' + (x + 7) + ' ' + (y + 330) + 'Z"/><g transform="translate(' + (x + 4) + ' ' + y + ') scale(' + s + ')">' + f + '</g></g>';
    };
    let birds = '';
    for (let i = 0; i < 5; i++) birds += '<path transform="translate(' + (i * 46) + ' ' + (Math.abs(i - 2) * 18) + ')" d="M0 0 Q14 -14 28 0 Q42 -14 56 0" fill="none" stroke="#7A5A3E" stroke-width="4" stroke-linecap="round"/>';
    return svg(grad(g, [[0, '#F3E6CB'], [0.62, '#EDC994'], [1, '#E2AE6E']]),
      '<rect width="' + W + '" height="' + H + '" fill="url(#' + g + ')"/>' +
      '<circle cx="740" cy="1100" r="120" fill="#FBEFD6" opacity=".85"/>' +
      '<path d="M0 1240 Q260 1150 520 1220 T1080 1180 V1500 H0Z" fill="#D9A974" opacity=".6"/>' +
      row(1330, 50, 110, '#C2925F', 0, 0) +
      palm(180, 1060, 1.1) + palm(930, 1090, 1) +
      row(1450, 70, 150, '#9C6E46', 0.7, 0.4) +
      row(1580, 80, 160, '#7E5536', 0.8, 1.6) +
      '<rect y="1570" width="' + W + '" height="' + (H - 1570) + '" fill="#6B4630"/>' +
      '<g class="rl-fly"><g transform="translate(1100 700)">' + birds + '</g></g>');
  };


  // ———— مشاهد السيرة ————
  const stars = (n, yMax, cls) => { let h = ''; for (let i = 0; i < n; i++) { const r = 1.2 + rnd() * 2.6; h += '<circle class="' + (cls || 'rl-twinkle') + '" style="animation-delay:-' + (rnd() * 5).toFixed(2) + 's;animation-duration:' + (3 + rnd() * 4).toFixed(1) + 's" cx="' + (rnd() * W).toFixed(0) + '" cy="' + (rnd() * yMax).toFixed(0) + '" r="' + r.toFixed(1) + '" fill="#F4EBD8"/>'; } return h; };
  const moon = (x, y, r, sky) => '<circle cx="' + x + '" cy="' + y + '" r="' + (r * 3.2) + '" fill="#E9E2CF" opacity=".06"/><circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#EFE7D2"/><circle cx="' + (x + r * 0.42) + '" cy="' + (y - r * 0.18) + '" r="' + r + '" fill="' + sky + '"/>';
  function mudRow(y0, hMin, hMax, fill, lights) {
    let h = '', w2 = '', x = -30, k = 0;
    while (x < W + 30) {
      const w = 90 + rnd() * 130, hh = hMin + rnd() * (hMax - hMin), y = y0 - hh;
      h += '<rect x="' + x.toFixed(0) + '" y="' + y.toFixed(0) + '" width="' + w.toFixed(0) + '" height="' + (hh + 500).toFixed(0) + '" rx="3"/>';
      if (rnd() < 0.45) h += '<rect x="' + (x + 10).toFixed(0) + '" y="' + (y - 12).toFixed(0) + '" width="' + (w - 20).toFixed(0) + '" height="14"/>';
      if (lights && rnd() < lights) w2 += '<rect class="rl-lamp" style="animation-delay:-' + (rnd() * 4).toFixed(2) + 's" x="' + (x + 20 + rnd() * (w - 50)).toFixed(0) + '" y="' + (y + 30 + rnd() * Math.max(10, hh - 80)).toFixed(0) + '" width="14" height="20" rx="3"/>';
      x += w + 2 + rnd() * 10; k++;
    }
    return '<g fill="' + fill + '">' + h + '</g><g fill="#F0C27A">' + w2 + '</g>';
  }
  // مكة ليلاً: بيوت طينية وجبال حولها
  S.nightTown = () => {
    const g = id('g'), sky = '#141B2E';
    return svg(grad(g, [[0, '#0C1120'], [0.7, sky], [1, '#232B40']]),
      '<rect width="' + W + '" height="' + H + '" fill="url(#' + g + ')"/>' + stars(70, 1000) + moon(800, 420, 46, '#121a2c') +
      '<path d="M0 1150 L180 930 L330 1060 L520 860 L700 1040 L860 900 L1080 1100 V1500 H0Z" fill="#1A2133"/>' +
      mudRow(1360, 60, 150, '#151B2B', 0.35) + mudRow(1520, 80, 170, '#0E1320', 0.45) +
      '<rect y="1510" width="' + W + '" height="' + (H - 1510) + '" fill="#0A0E18"/>');
  };
  // جبل ثور وفيه الغار
  S.mountain = () => {
    const g = id('g'), sky = '#18203A';
    return svg(grad(g, [[0, '#0D1326'], [0.75, sky], [1, '#2B3150']]),
      '<rect width="' + W + '" height="' + H + '" fill="url(#' + g + ')"/>' + stars(90, 1100) + moon(240, 380, 40, '#111833') +
      '<path d="M-60 1500 L200 900 L380 760 L520 640 L640 720 L760 840 L900 980 L1140 1500Z" fill="#232A3F"/>' +
      '<path d="M380 760 L520 640 L640 720 L560 730 L470 800Z" fill="#2E3650"/>' +
      '<path d="M470 1010 Q520 960 580 1000 Q600 1050 560 1070 Q510 1080 480 1060Z" fill="#06080F"/>' +
      '<path class="rl-mist" d="M-100 1280 Q200 1230 500 1270 T1200 1250 V1350 H-100Z" fill="#9AA4BF" opacity=".07"/>' +
      '<path d="M0 1460 Q300 1380 640 1440 T1080 1410 V' + H + ' H0Z" fill="#141A2B"/>');
  };
  // الغنم ترعى ليلاً
  S.flock = () => {
    const g = id('g');
    let sheep = '';
    for (let i = 0; i < 9; i++) {
      const x = 120 + i * 105 + rnd() * 30, y = 1360 + (i % 3) * 34 + rnd() * 16, sc = 0.8 + rnd() * 0.3;
      sheep += '<g class="rl-graze" style="animation-delay:-' + (rnd() * 5).toFixed(2) + 's;transform-origin:' + x + 'px ' + y + 'px"><g transform="translate(' + x.toFixed(0) + ' ' + y.toFixed(0) + ') scale(' + (i % 2 ? -sc : sc).toFixed(2) + ' ' + sc.toFixed(2) + ')">' +
        '<ellipse cx="0" cy="0" rx="46" ry="28"/><ellipse cx="44" cy="-8" rx="16" ry="12"/><rect x="-30" y="18" width="7" height="30" rx="3"/><rect x="20" y="18" width="7" height="30" rx="3"/></g></g>';
    }
    return svg(grad(g, [[0, '#0E1428'], [0.7, '#1D2440'], [1, '#2C2F48']]),
      '<rect width="' + W + '" height="' + H + '" fill="url(#' + g + ')"/>' + stars(80, 1000) + moon(820, 330, 42, '#10162b') +
      '<path d="M0 1200 Q260 1080 560 1150 T1080 1120 V1500 H0Z" fill="#20263B"/>' +
      '<path d="M0 1330 Q300 1260 620 1310 T1080 1290 V' + H + ' H0Z" fill="#171C2D"/>' +
      '<g fill="#2A3048">' + sheep + '</g>');
  };
  // الطلب عند الغار: ظلال تتحرك على الرمل خارج فتحة الغار
  // جدران الغار من الداخل وفتحته على الليل
  const OPEN = 'M250 700 L300 540 L410 450 L560 420 L700 470 L800 560 L850 700 L860 860 L830 1010 L760 1130 L560 1170 L360 1140 L270 1030 L235 870Z';
  function caveFrame() {
    const r = id('r');
    let rocks = '';
    [[60, 300, 260, 200, '#241F1B'], [820, 260, 300, 220, '#211C18'], [120, 1240, 380, 200, '#1C1815'], [760, 1260, 360, 210, '#1E1916'], [480, 240, 300, 120, '#28221D'], [960, 820, 200, 300, '#1F1A17'], [30, 820, 220, 320, '#221D19']].forEach(q => {
      let d = '';
      for (let k = 0; k < 11; k++) { const a = k / 11 * Math.PI * 2, j = 0.78 + rnd() * 0.32; d += (k ? 'L' : 'M') + (q[0] + Math.cos(a) * q[2] * j).toFixed(0) + ' ' + (q[1] + Math.sin(a) * q[3] * j).toFixed(0) + ' '; }
      rocks += '<path d="' + d + 'Z" fill="' + q[4] + '" stroke="#3A3029" stroke-width="3" stroke-linejoin="round" stroke-opacity=".5"/>';
    });
    return '<defs>' + radial(r, [[0, '#2B2520', 1], [0.6, '#16120F', 1], [1, '#080706', 1]]) + '<mask id="' + r + 'm"><rect width="' + W + '" height="' + H + '" fill="#fff"/><path d="' + OPEN + '" fill="#000"/></mask></defs>' +
      '<g mask="url(#' + r + 'm)"><rect width="' + W + '" height="' + H + '" fill="url(#' + r + ')"/>' + rocks +
      '<path d="M0 1500 Q300 1420 560 1460 T1080 1440 V' + H + ' H0Z" fill="#120F0D"/></g>' +
      '<path d="' + OPEN + '" fill="none" stroke="#5B4C3F" stroke-width="10" stroke-linejoin="round" opacity=".55"/>';
  }
  S.caveSearch = () => {
    const g = id('g');
    return svg(grad(g, [[0, '#1A2140'], [0.6, '#2B3356'], [1, '#3A3F5E']]),
      '<rect width="' + W + '" height="' + H + '" fill="url(#' + g + ')"/>' + stars(40, 700) +
      '<rect y="1060" width="' + W + '" height="400" fill="#5A5873"/>' +
      '<g class="rl-shadows" fill="#1B1D2B" opacity=".6"><path d="M300 1100 L330 1100 L240 1060 L210 1060Z"/><path d="M470 1110 L505 1110 L400 1062 L366 1062Z"/><path d="M640 1105 L672 1105 L570 1060 L540 1060Z"/></g>' +
      '<g class="rl-dust" fill="#C9C3D6" opacity=".35"><circle cx="420" cy="1080" r="3"/><circle cx="560" cy="1070" r="2.5"/><circle cx="640" cy="1090" r="3"/><circle cx="500" cy="1095" r="2"/></g>' +
      caveFrame());
  };
  S.caveInside = () => {
    const g = id('g');
    return svg(grad(g, [[0, '#1A2140'], [0.6, '#262D4C'], [1, '#353A57']]),
      '<rect width="' + W + '" height="' + H + '" fill="url(#' + g + ')"/>' + stars(50, 900) + moon(700, 560, 34, '#1d2442') +
      '<rect y="1080" width="' + W + '" height="400" fill="#4B4A63"/>' + caveFrame());
  };
  S.caveLight = () => {
    const g = id('g'), gl = id('l');
    return svg(grad(g, [[0, '#1A2140'], [0.6, '#262D4C'], [1, '#353A57']]) + radial(gl, [[0, '#F2C38B', .55], [0.4, '#F2C38B', .18], [1, '#F2C38B', 0]]),
      '<rect width="' + W + '" height="' + H + '" fill="url(#' + g + ')"/>' + stars(50, 900) + moon(700, 560, 34, '#1d2442') +
      '<rect y="1080" width="' + W + '" height="400" fill="#4B4A63"/>' + caveFrame() +
      '<circle class="rl-glow2" cx="540" cy="1500" r="520" fill="url(#' + gl + ')"/>');
  };
  // سماء ساكنة بالنجوم
  S.stars = () => {
    const g = id('g');
    return svg(grad(g, [[0, '#070A16'], [0.7, '#111833'], [1, '#1E2440']]),
      '<rect width="' + W + '" height="' + H + '" fill="url(#' + g + ')"/>' + stars(180, 1500) +
      '<path class="rl-shoot" d="M900 300 L760 360" stroke="#F4EBD8" stroke-width="3" stroke-linecap="round" opacity="0"/>' +
      '<path d="M0 1600 Q300 1520 620 1580 T1080 1560 V' + H + ' H0Z" fill="#0B0F1F"/>');
  };
  // الطريق إلى المدينة عند الفجر
  S.dawnRoad = () => {
    const g = id('g');
    const palm = (x, y, s) => { let f = ''; for (let i = 0; i < 7; i++) f += '<path transform="rotate(' + (-160 + i * 23) + ')" d="M0 0 Q60 -14 120 12 Q60 2 0 6Z"/>'; return '<g class="rl-palm" style="transform-origin:' + x + 'px ' + y + 'px" fill="#5C4A3C"><path d="M' + (x - 4) + ' ' + (y + 260) + ' Q' + (x + 5) + ' ' + (y + 130) + ' ' + x + ' ' + y + ' L' + (x + 7) + ' ' + y + ' Q' + (x + 13) + ' ' + (y + 130) + ' ' + (x + 6) + ' ' + (y + 260) + 'Z"/><g transform="translate(' + (x + 3) + ' ' + y + ') scale(' + s + ')">' + f + '</g></g>'; };
    return svg(grad(g, [[0, '#C9CFD8'], [0.55, '#EBD9BC'], [1, '#F1C892']]),
      '<rect width="' + W + '" height="' + H + '" fill="url(#' + g + ')"/>' +
      '<circle class="rl-rise" cx="540" cy="1160" r="110" fill="#FBEBCF"/>' +
      '<path d="M0 1180 Q300 1120 560 1170 T1080 1150 V1500 H0Z" fill="#D9B385"/>' +
      palm(760, 1000, .8) + palm(840, 1030, .7) + palm(300, 1040, .65) +
      '<path d="M0 1300 Q320 1240 640 1290 T1080 1270 V' + H + ' H0Z" fill="#C79C6B"/>' +
      '<path d="M470 1920 Q520 1600 540 1300 Q560 1600 700 1920Z" fill="#E2C49A" opacity=".75"/>');
  };

  T.REEL_SCENES = S;
})();
