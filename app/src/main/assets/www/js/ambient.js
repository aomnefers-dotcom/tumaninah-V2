/* الخلفية الحيّة: حركة هادئة دائمة خلف التطبيق وفوقه بشفافية خفيفة جداً.
   لا تعترض اللمس، وتتوقف داخل المصحف والعداد وحين يكون التطبيق في الخلفية. */
(function () {
  'use strict';
  const SCENES = [
    ['time', 'حسب الوقت'], ['palm', 'ظل النخلة'], ['tigris', 'ماء دجلة'], ['motes', 'ذرّات النور'],
    ['star', 'الزخرفة'], ['clouds', 'ظلال الغيم'], ['dunes', 'الكثبان'], ['lantern', 'الفانوس'],
    ['daily', 'تتبدّل كل يوم'], ['off', 'إيقاف']
  ];
  T.AMB_SCENES = SCENES;
  const ROTATE = ['time', 'palm', 'tigris', 'motes', 'star', 'clouds', 'dunes', 'lantern'];
  const HIDE_ON = ['tasbih', 'mushaf', 'quran', 'tasmee'];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const NS = 'http://www.w3.org/2000/svg';

  let layer = null, curKey = '', phaseTimer = 0, birdTimer = 0;

  function pick() {
    const v = (T.state.settings.ambient) || 'time';
    if (v !== 'daily') return v;
    const d = new Date();
    const n = Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
    return ROTATE[((n % ROTATE.length) + ROTATE.length) % ROTATE.length];
  }

  // ———— المشاهد ————
  function palmSvg() {
    // سعفتان تُرسمان من منحنى ووريقات على جانبيه
    const frond = (x0, y0, cx, cy, x1, y1, len) => {
      let d = 'M' + x0 + ' ' + y0 + ' Q' + cx + ' ' + cy + ' ' + x1 + ' ' + y1;
      let leaves = '';
      for (let t = 0.06; t < 0.97; t += 0.045) {
        const u = 1 - t;
        const px = u * u * x0 + 2 * u * t * cx + t * t * x1, py = u * u * y0 + 2 * u * t * cy + t * t * y1;
        const tx = 2 * u * (cx - x0) + 2 * t * (x1 - cx), ty = 2 * u * (cy - y0) + 2 * t * (y1 - cy);
        const a = Math.atan2(ty, tx), L = len * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, t * 1.15)));
        [1, -1].forEach(s => {
          const b = a + s * 0.95 + 0.18; // تتدلّى قليلاً
          const ex = px + Math.cos(b) * L, ey = py + Math.sin(b) * L;
          const mx = px + Math.cos(b - s * 0.12) * L * 0.55, my = py + Math.sin(b - s * 0.12) * L * 0.55;
          const w = 4.2;
          leaves += '<path d="M' + px.toFixed(1) + ' ' + py.toFixed(1) + ' Q' + (mx + Math.cos(b + Math.PI / 2) * w).toFixed(1) + ' ' + (my + Math.sin(b + Math.PI / 2) * w).toFixed(1) + ' ' + ex.toFixed(1) + ' ' + ey.toFixed(1) +
            ' Q' + (mx - Math.cos(b + Math.PI / 2) * w).toFixed(1) + ' ' + (my - Math.sin(b + Math.PI / 2) * w).toFixed(1) + ' ' + px.toFixed(1) + ' ' + py.toFixed(1) + 'Z"/>';
        });
      }
      return '<path d="' + d + '" fill="none" stroke-width="3"/>' + leaves;
    };
    return '<div class="amb-palm">' +
      '<svg class="f1" viewBox="0 0 360 420"><g>' + frond(-10, -10, 120, 60, 300, 330, 78) + '</g></svg>' +
      '<svg class="f2" viewBox="0 0 360 420"><g>' + frond(-10, -10, 200, 20, 340, 170, 66) + '</g></svg>' +
      '<svg class="f3" viewBox="0 0 360 420"><g>' + frond(-10, -10, 40, 150, 120, 380, 60) + '</g></svg></div>';
  }
  function tigrisHtml() {
    const wave = (amp, len, y) => { let d = 'M0 ' + y; for (let x = 0; x <= 1600; x += len) d += ' q' + len / 4 + ' ' + (-amp) + ' ' + len / 2 + ' 0 t' + len / 2 + ' 0'; return d + ' V60 H0Z'; };
    let gl = '';
    for (let i = 0; i < 7; i++) gl += '<i style="left:' + rnd(4, 92).toFixed(0) + '%;top:' + rnd(18, 44).toFixed(0) + 'px;animation-delay:' + (-rnd(0, 7)).toFixed(1) + 's;animation-duration:' + rnd(5, 8).toFixed(1) + 's"></i>';
    return '<div class="amb-ground amb-water">' +
      '<svg class="w1" viewBox="0 0 1600 60" preserveAspectRatio="none"><path d="' + wave(4, 80, 20) + '"/></svg>' +
      '<svg class="w2" viewBox="0 0 1600 60" preserveAspectRatio="none"><path d="' + wave(3, 110, 30) + '"/></svg>' +
      '<svg class="w3" viewBox="0 0 1600 60" preserveAspectRatio="none"><path d="' + wave(2, 60, 40) + '"/></svg>' +
      '<div class="glints">' + gl + '</div></div>';
  }
  function motesHtml() {
    let h = '';
    for (let i = 0; i < 16; i++) {
      const s = rnd(2.5, 6), dur = rnd(26, 46);
      h += '<i style="left:' + rnd(2, 96).toFixed(1) + '%;width:' + s.toFixed(1) + 'px;height:' + s.toFixed(1) + 'px;animation-duration:' + dur.toFixed(1) + 's;animation-delay:' + (-rnd(0, dur)).toFixed(1) + 's"><b style="animation-duration:' + rnd(5, 9).toFixed(1) + 's"></b></i>';
    }
    return '<div class="amb-motes">' + h + '</div>';
  }
  function starSvg(cls) {
    // نجمة ثمانية مع حلقات ونجمة داخلية
    const pts = (r1, r2, n, rot) => { let p = []; for (let i = 0; i < n * 2; i++) { const r = i % 2 ? r2 : r1, a = rot + i * Math.PI / n; p.push((Math.cos(a) * r).toFixed(1) + ',' + (Math.sin(a) * r).toFixed(1)); } return p.join(' '); };
    const sq = (r, rot) => { let p = []; for (let i = 0; i < 4; i++) { const a = rot + i * Math.PI / 2; p.push((Math.cos(a) * r).toFixed(1) + ',' + (Math.sin(a) * r).toFixed(1)); } return p.join(' '); };
    let petals = '';
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; petals += '<ellipse cx="' + (Math.cos(a) * 205).toFixed(1) + '" cy="' + (Math.sin(a) * 205).toFixed(1) + '" rx="26" ry="11" transform="rotate(' + (i * 22.5) + ' ' + (Math.cos(a) * 205).toFixed(1) + ' ' + (Math.sin(a) * 205).toFixed(1) + ')"/>'; }
    return '<div class="amb-star ' + cls + '"><svg viewBox="-250 -250 500 500"><g>' +
      '<circle r="240"/><circle r="232"/>' + petals +
      '<polygon points="' + sq(175, 0) + '"/><polygon points="' + sq(175, Math.PI / 4) + '"/>' +
      '<circle r="124"/><polygon points="' + pts(118, 70, 8, Math.PI / 8) + '"/>' +
      '<polygon points="' + sq(62, 0) + '"/><polygon points="' + sq(62, Math.PI / 4) + '"/><circle r="22"/></g></svg></div>';
  }
  function starHtml() { return starSvg('big') + starSvg('small'); }
  function cloudsHtml() {
    let h = '';
    [[0, 220, 120, 78], [1, 300, 170, 96], [2, 180, 110, 64], [3, 260, 140, 112]].forEach(([i, w, hh, dur]) => {
      h += '<i class="c' + i + '" style="width:' + w + 'px;height:' + hh + 'px;top:' + [40, 210, 420, 600][i] + 'px;animation-duration:' + dur + 's;animation-delay:' + (-dur * [0.15, 0.6, 0.35, 0.85][i]).toFixed(1) + 's"></i>';
    });
    return '<div class="amb-clouds">' + h + '</div>';
  }
  function dunesHtml() {
    let s = '';
    for (let i = 0; i < 12; i++) s += '<i style="left:' + rnd(8, 96).toFixed(0) + '%;bottom:' + rnd(18, 40).toFixed(0) + 'px;animation-delay:' + (-rnd(0, 6)).toFixed(1) + 's;animation-duration:' + rnd(3.5, 6.5).toFixed(1) + 's"></i>';
    return '<div class="amb-ground amb-dunes">' +
      '<svg class="d1" viewBox="0 0 800 70" preserveAspectRatio="none"><path d="M0 38 C90 18 170 20 250 34 S420 52 520 30 S700 14 800 32 V70 H0Z"/></svg>' +
      '<svg class="d2" viewBox="0 0 800 70" preserveAspectRatio="none"><path d="M0 50 C120 30 210 34 320 46 S520 58 610 42 S740 34 800 44 V70 H0Z"/></svg>' +
      '<svg class="d3" viewBox="0 0 800 70" preserveAspectRatio="none"><path d="M0 60 C140 50 260 52 380 58 S600 64 800 56 V70 H0Z"/></svg>' +
      '<div class="sand">' + s + '</div></div>';
  }
  function lanternHtml() {
    return '<div class="amb-lantern"><div class="sw">' +
      '<i class="glow"></i>' +
      '<svg viewBox="0 0 60 130"><line x1="30" y1="0" x2="30" y2="40"/>' +
      '<path d="M24 40 h12 M30 40 v4"/><path d="M18 52 Q30 38 42 52 Z" class="cap"/>' +
      '<path d="M16 52 h28 l-3 40 h-22 Z" class="body"/>' +
      '<path d="M23 54 v36 M30 54 v36 M37 54 v36" class="bars"/>' +
      '<path d="M19 92 h22 l-5 8 h-12 Z" class="cap"/><path d="M30 100 v8" /><circle cx="30" cy="111" r="2.4" class="cap"/>' +
      '<ellipse cx="30" cy="76" rx="5" ry="8" class="flame"/></svg></div></div>';
  }
  // ———— حسب الوقت ————
  function phase() {
    const now = new Date(), m = T.nowMin(now);
    let t; try { t = T.dayTimes(now); } catch (_) { t = null; }
    if (!t) return m > 360 && m < 1080 ? 'day' : 'night';
    const [fajr, sunrise, , , maghrib, isha] = t;
    if (m >= fajr && m < sunrise + 40) return 'dawn';
    if (m >= sunrise + 40 && m < maghrib - 25) return 'day';
    if (m >= maghrib - 25 && m < isha + 25) return 'dusk';
    return 'night';
  }
  function starsHtml(n) {
    let h = '';
    for (let i = 0; i < n; i++) h += '<i style="left:' + rnd(2, 98).toFixed(1) + '%;top:' + rnd(1, 46).toFixed(1) + '%;animation-duration:' + rnd(3, 7).toFixed(1) + 's;animation-delay:' + (-rnd(0, 7)).toFixed(1) + 's;--s:' + rnd(1.5, 3.2).toFixed(1) + 'px"></i>';
    return '<div class="amb-stars">' + h + '<b class="shoot"></b></div>';
  }
  function timeHtml(ph) {
    if (ph === 'dawn') return '<div class="amb-glow dawn"></div>' + cloudsHtml() + '<div class="amb-birds"></div>';
    if (ph === 'day') return cloudsHtml() + '<div class="amb-birds"></div>';
    if (ph === 'dusk') return '<div class="amb-glow dusk"></div>' + starsHtml(10);
    return starsHtml(28);
  }
  function flyBirds() {
    const box = layer && layer.querySelector('.amb-birds'); if (!box) return;
    const f = document.createElement('div');
    f.className = 'flock';
    f.style.top = rnd(70, 220).toFixed(0) + 'px';
    let h = '';
    const n = 3 + Math.floor(rnd(0, 3));
    for (let i = 0; i < n; i++) h += '<svg viewBox="0 0 20 8" style="--x:' + (i * rnd(14, 22)).toFixed(0) + 'px;--y:' + (Math.abs(i - n / 2) * 6 + rnd(-3, 3)).toFixed(0) + 'px;animation-delay:' + (-rnd(0, 1)).toFixed(2) + 's"><path d="M0 6 Q5 0 10 5 Q15 0 20 6"/></svg>';
    f.innerHTML = h;
    box.appendChild(f);
    setTimeout(() => f.remove(), 26000);
  }

  function build() {
    const key = pick();
    const ph = key === 'time' ? phase() : '';
    const k2 = key + ':' + ph;
    if (k2 === curKey && layer) return;
    curKey = k2;
    clearInterval(birdTimer);
    if (!layer) { layer = document.createElement('div'); layer.id = 'amb'; layer.setAttribute('aria-hidden', 'true'); document.body.appendChild(layer); }
    layer.className = 'sc-' + key + (ph ? ' ph-' + ph : '');
    const map = { palm: palmSvg, tigris: tigrisHtml, motes: motesHtml, star: starHtml, clouds: cloudsHtml, dunes: dunesHtml, lantern: lanternHtml };
    layer.innerHTML = key === 'off' ? '' : key === 'time' ? timeHtml(ph) : map[key]();
    document.body.classList.toggle('amb-ground-on', key === 'tigris' || key === 'dunes');
    if (key === 'time' && (ph === 'day' || ph === 'dawn')) { setTimeout(flyBirds, 4000); birdTimer = setInterval(flyBirds, 32000); }
    measure();
    update();
  }
  function measure() {
    const tb = document.getElementById('tabbar');
    if (layer && tb) layer.style.setProperty('--tbh', (tb.classList.contains('hide') ? 0 : tb.offsetHeight) + 'px');
  }
  function update() {
    if (!layer) return;
    let name = '';
    try { name = T.current().name; } catch (_) {}
    const hide = pick() === 'off' || document.body.classList.contains('mfull') || HIDE_ON.includes(name);
    layer.hidden = hide;
    layer.classList.toggle('paused', hide || document.hidden);
    measure();
  }
  T.ambient = { rebuild: () => { curKey = ''; build(); }, update };

  function init() {
    build();
    const app = document.getElementById('app');
    if (app) new MutationObserver(update).observe(app, { childList: true });
    new MutationObserver(update).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('visibilitychange', update);
    window.addEventListener('resize', measure);
    phaseTimer = setInterval(() => { if (pick() === 'time' || T.state.settings.ambient === 'daily') build(); }, 60000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else setTimeout(init, 0);
})();
