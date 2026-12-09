/* «قصص القرآن»: مقاطع طولية تُقلَّب كالريلز. كل مقطع آيات قصة من القرآن تُتلى بصوت القارئ،
   ومع كل آية مشهد مرسوم يتحرك بهدوء ونصّ الآية. لا راوي ولا موسيقى ولا تُرسم صورة نبي ولا إنسان. */
(function () {
  'use strict';
  const { $, $$, esc, ICONS } = T;
  const AR = (n) => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);

  // الحلقات: s سورة، a1-a2 الآيات، sc: من أي آية يبدأ كل مشهد
  const EPISODES = [
    { id: 'yunus', title: 'يونس عليه السلام', part: 'في بطن الحوت', s: 37, a1: 139, a2: 148,
      sc: { 139: 'shipDusk', 141: 'storm', 142: 'whale', 143: 'darkness', 145: 'shore', 146: 'gourd', 147: 'city' } }
  ];
  // ترتيب الحلقات حسب تسلسل الأنبياء
  (function () {
    const more = T.REEL_EPISODES_MORE || [];
    const order = ['nuh1', 'nuh2', 'nuh3', 'hud', 'salih', 'ibr_sky', 'ibr_fire', 'ibr_birds', 'ibr_dhabh', 'kaaba', 'lut', 'yusuf1', 'yusuf2', 'yusuf3', 'yusuf4', 'yusuf5', 'yusuf6', 'ayyub', 'shuayb1', 'shuayb2', 'musa1', 'musa2', 'musa3', 'musa4', 'musa5', 'qarun', 'khidr1', 'khidr2', 'sabt', 'talut', 'dawud', 'naml1', 'naml2', 'sarh', 'yunus', 'zakariya', 'maryam', 'kahf1', 'kahf2', 'jannah1', 'jannah2', 'dhq1', 'dhq2', 'luqman1', 'luqman2', 'fil'];
    const all = EPISODES.concat(more);
    EPISODES.length = 0;
    order.forEach(k => { const e = all.find(x => x.id === k); if (e) EPISODES.push(e); });
    all.forEach(e => { if (!EPISODES.includes(e)) EPISODES.push(e); });
  })();
  T.REEL_EPISODES = EPISODES;
  const SNAME = (s) => (window.QURAN ? window.QURAN.meta[s - 1][0] : '');
  const sceneAt = (ep, a) => { let k = null; for (let x = ep.a1; x <= a; x++) if (ep.sc[x]) k = ep.sc[x]; return k; };
  const estDur = (txt) => 2500 + (txt || '').length * 95;
  /** وحدات الحلقة: لكل وحدة مشهد ونص وصوت */
  function unitsOf(ep) {
    const Qt = (s, a) => (window.QURAN ? window.QURAN.s[s - 1][a - 1] : '');
    if (!ep.segs) {
      const u = [];
      for (let a = ep.a1; a <= ep.a2; a++) u.push({ scene: sceneAt(ep, a), text: Qt(ep.s, a), quran: true, num: '﴿' + AR(a) + '﴾', audio: () => T.ayahAudioSrc && T.ayahAudioSrc(ep.s, a), open: [ep.s, a] });
      return u;
    }
    return ep.segs.map((g) => ({ scene: g.scene, text: Qt(g.quran[0], g.quran[1]), quran: true, num: 'سورة ' + SNAME(g.quran[0]) + ' ' + AR(g.quran[1]), audio: () => T.ayahAudioSrc && T.ayahAudioSrc(g.quran[0], g.quran[1]), open: g.quran }));
  }

  // ———— تخفيف الرسم ————
  // الحركات الكبيرة داخل الـSVG تُعيد رسم المشهد كله في كل إطار وتُثقل الأجهزة المتوسطة،
  // فنحوّل المطر والعاصفة إلى طبقات HTML يحرّكها المعالج الرسومي، ونثبّت التوهجات الكبيرة.
  const FX_RAIN = (() => { let l = ''; for (let i = 0; i < 9; i++) { const x = (i * 37 + (i % 3) * 11) % 180, y = (i * 71) % 280; l += '<line x1="' + x + '" y1="' + y + '" x2="' + (x - 9) + '" y2="' + (y + 34) + '"/>'; } return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="180" height="280"><g stroke="#C3D0D8" stroke-width="1.4" stroke-linecap="round">' + l + '</g></svg>') + '")'; })();
  const FX_SAND = (() => { let l = ''; for (let i = 0; i < 8; i++) { const x = (i * 53) % 300, y = (i * 97) % 400; l += '<line x1="' + x + '" y1="' + y + '" x2="' + (x + 40) + '" y2="' + (y + 3) + '"/>'; } return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400"><g stroke="#E3C08E" stroke-width="2" stroke-linecap="round">' + l + '</g></svg>') + '")'; })();
  const SVGNS = 'http://www.w3.org/2000/svg';
  /** يفصل العناصر المتحركة إلى طبقات SVG مستقلة: فحركة عنصر صغير لا تُعيد رسم المشهد كله،
      وأمواج البحر يحرّكها المعالج الرسومي مباشرة. يُحفظ ترتيب العناصر كما هو. */
  const isAnim = (el) => el.nodeType === 1 && (/\brl-/.test(el.getAttribute('class') || '') || !!el.querySelector('[class*="rl-"]'));
  function splitLayers(d, w, h) {
    const svg = d.querySelector('svg'), cam = svg && svg.querySelector('.rl-cam');
    if (!cam) return;
    const vb = svg.getAttribute('viewBox'), par = svg.getAttribute('preserveAspectRatio');
    const sc = Math.max(w / 1080, h / 1920) || 0.36;
    const groups = []; let cur = null;
    [...cam.childNodes].forEach(k => {
      const c = k.nodeType === 1 ? (k.getAttribute('class') || '') : '';
      const m = c.match(/rl-drift-([smf])/);
      const kind = m ? 'drift' : (k.nodeType === 1 && k.tagName.toLowerCase() !== 'defs' && isAnim(k) ? 'anim' : 'static');
      if (m) k.setAttribute('class', c.replace(/rl-drift-[smf]/, '').trim());
      if (!cur || kind === 'drift' || cur.kind !== kind) { cur = { kind, els: [], sp: m && m[1] }; groups.push(cur); }
      cur.els.push(k);
    });
    if (groups.length < 2) return;
    cam.textContent = '';
    groups.forEach((G, gi) => {
      let host, hcam;
      if (gi === 0) { host = svg; hcam = cam; }
      else { host = document.createElementNS(SVGNS, 'svg'); host.setAttribute('viewBox', vb); host.setAttribute('preserveAspectRatio', par); hcam = document.createElementNS(SVGNS, 'g'); host.appendChild(hcam); d.appendChild(host); }
      G.els.forEach(e => hcam.appendChild(e));
      if (G.kind === 'drift') { host.setAttribute('class', 'rl-fxd rl-fxd-' + G.sp); host.style.setProperty('--dx', (-1296 * sc).toFixed(1) + 'px'); }
      else if (G.kind === 'anim') host.setAttribute('class', 'rl-fxa');
    });
  }
  function lighten(d, w, h) {
    if (window.__reelCapture) return;
    d.querySelectorAll('.rl-flash').forEach(el => { el.remove(); const f = document.createElement('div'); f.className = 'rl-fx-flash'; d.appendChild(f); });

    d.querySelectorAll('.rl-rain').forEach(g => { const op = g.getAttribute('opacity') || '.3'; g.remove(); const f = document.createElement('div'); f.className = 'rl-fx rl-fx-rain'; f.style.backgroundImage = FX_RAIN; f.style.opacity = Math.min(1, +op * 2.4); d.appendChild(f); });
    d.querySelectorAll('.rl-sandstorm').forEach(g => { g.remove(); const f = document.createElement('div'); f.className = 'rl-fx rl-fx-sand'; f.style.backgroundImage = FX_SAND; d.appendChild(f); });
    d.querySelectorAll('.rl-glow,.rl-pulse').forEach(el => { const r = +(el.getAttribute('r') || 0); if (r >= 150) el.classList.remove('rl-glow', 'rl-pulse'); });
    d.querySelectorAll('.rl-ray,.rl-mist,.rl-clouds,.rl-flicker2').forEach(el => el.classList.remove('rl-ray', 'rl-mist', 'rl-clouds', 'rl-flicker2'));
    try { splitLayers(d, w, h); } catch (_) {}
  }

  /** مشغّل حلقة واحدة، تحكمه دالة الزمن render(i, local) */
  function Reel(root, ep) {
    const R = { ep, i: 0, dur: [], playing: false, done: false, layers: {}, cur: null, prev: null };
    const U = unitsOf(ep), n = U.length;
    for (let i = 0; i < n; i++) R.dur[i] = estDur(U[i].text);
    R.units = U;

    root.innerHTML =
      '<div class="rl-stage"></div><div class="rl-shade"></div>' +
      '<div class="rl-top"><b>' + esc(ep.title) + '</b><span>' + esc(ep.segs ? ep.part : ep.part + ' • سورة ' + SNAME(ep.s) + ' ' + AR(ep.a1) + '–' + AR(ep.a2)) + '</span></div>' +
      (ep.source ? '<div class="rl-src">' + esc(ep.source) + '</div>' : '') +
      '<div class="rl-text"><div class="rl-ayah"></div><div class="rl-num"></div></div>' +
      '<div class="rl-side">' +
        (ep.segs && !ep.segs.some(g => g.quran) ? '' : '<button data-rl="mushaf" aria-label="المصحف">' + ICONS.book + '<span>المصحف</span></button>') +
      '</div>' +
      '<div class="rl-bar"><i></i></div>' +
      '<div class="rl-pause">' + ICONS.play.replace('<svg', '<svg width="54" height="54"') + '</div>';
    const stage = $('.rl-stage', root), ayEl = $('.rl-ayah', root), numEl = $('.rl-num', root), bar = $('.rl-bar i', root);

    const lkeys = new Map();
    function layer(key) {
      if (lkeys.has(key)) return lkeys.get(key);
      const d = document.createElement('div');
      d.className = 'rl-layer';
      d.innerHTML = typeof key === 'string' ? T.REEL_SCENES[key]() : T.composeScene(key);
      lighten(d, root.clientWidth, root.clientHeight);
      stage.appendChild(d);
      lkeys.set(key, d);
      return d;
    }
    // تبدأ المشهد من أول آية فيه
    const keyAt = (i) => U[i].scene;
    function sceneStart(i) { const k = keyAt(i); let j = i; while (j > 0 && keyAt(j - 1) === k) j--; return j; }
    let shownAyah = -1;
    /** يرسم الحالة عند الآية i بعد local ميلي ثانية من بدايتها */
    const txtEl = $('.rl-text', root);
    const last = { op: -1, z: -1, bar: -1, lop: new Map() };
    const setOp = (el, v) => { v = Math.round(v * 50) / 50; if (last.lop.get(el) !== v) { last.lop.set(el, v); el.style.opacity = v; } };
    function render(i, local, capture) {
      const key = keyAt(i);
      const el = layer(key);
      const j = sceneStart(i);
      let since = local; for (let x = j; x < i; x++) since += R.dur[x];
      let total = 0; for (let x = j; x < n && keyAt(x) === key; x++) total += R.dur[x];
      if (R.cur !== el) {
        if (R.prev && R.prev !== el) R.prev.classList.remove('vis', 'rl-front');
        if (R.cur) { R.cur.classList.remove('rl-front'); R.prev = R.cur; }
        R.cur = el; el.classList.add('vis', 'rl-front'); last.z = -1;
      }
      setOp(el, (R.previewed && !R.prev) ? 1 : Math.min(1, since / 900));
      if (since >= 900 && R.prev && R.prev !== el) { R.prev.classList.remove('vis'); setOp(R.prev, 0); }
      // تقريب الكاميرا على طبقة HTML (تُركَّب بالمعالج الرسومي دون إعادة رسم المشهد)
      const z = Math.round((1 + 0.07 * Math.min(1, since / Math.max(total, 1))) * 2000) / 2000;
      if (z !== last.z) { last.z = z; el.style.transform = 'scale(' + z + ')'; }
      if (capture) el.getAnimations({ subtree: true }).forEach(a => { try { a.currentTime = since; } catch (_) {} });
      // نص الآية
      if (shownAyah !== i) { shownAyah = i; ayEl.textContent = U[i].text; ayEl.classList.toggle('nar', !U[i].quran); numEl.textContent = U[i].num; fitText(); root.classList.toggle('last', i === n - 1); }
      const d = R.dur[i];
      setOp(txtEl, Math.min(1, (R.previewed && i === 0) ? 1 : local / 600, Math.max(0, (d - local) / 450)));
      let all = 0, before = 0; for (let x = 0; x < n; x++) { all += R.dur[x]; if (x < i) before += R.dur[x]; }
      const bf = Math.round(Math.min(1, (before + local) / all) * 400) / 400;
      if (bf !== last.bar) { last.bar = bf; bar.style.transform = 'scaleX(' + bf + ')'; }
    }
    function fitText() {
      const len = ayEl.textContent.length, nar = ayEl.classList.contains('nar');
      ayEl.style.fontSize = (nar ? (len > 160 ? 5 : len > 100 ? 5.6 : 6.4) : (len > 400 ? 4.4 : len > 260 ? 5.2 : len > 170 ? 6.2 : len > 100 ? 7.2 : 8.4)) + 'vw';
    }

    // ———— التشغيل بالتلاوة ————
    let audio = null, raf = 0, t0 = 0, useClock = false;
    function loop() {
      if (!R.playing) return;
      let local;
      if (!useClock && audio && audio.duration) { local = audio.currentTime * 1000; R.dur[R.i] = audio.duration * 1000; }
      else local = performance.now() - t0;
      if (useClock && local >= R.dur[R.i]) { next(); return; }
      render(R.i, Math.min(local, R.dur[R.i]));
      raf = requestAnimationFrame(loop);
    }
    function startAyah(i) {
      if (R.dead) return;
      R.i = i;
      if (R.onUnit) R.onUnit(i);
      useClock = false;
      t0 = performance.now();
      if (!useClock) {
        if (!audio) {
          audio = new Audio();
          audio.addEventListener('ended', () => { if (R.playing) next(); });
          audio.addEventListener('error', () => { if (R.playing && audio.getAttribute('src')) { useClock = true; t0 = performance.now(); } });
        }
        const src = U[i].audio();
        if (!src) { useClock = true; t0 = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); return; }
        audio.src = src; if (R.vol != null) audio.volume = R.vol;
        const p = audio.play(); if (p && p.catch) p.catch(() => { useClock = true; t0 = performance.now(); });
      }
      cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    }
    function next() {
      if (R.i + 1 >= n) { R.playing = false; R.done = true; root.classList.add('ended'); if (R.onEnd) R.onEnd(); return; }
      startAyah(R.i + 1);
    }
    R.play = () => {
      if (R.playing || R.dead) return;
      if (T.quranStop) T.quranStop();
      T.native.call('radioStop');
      R.playing = true; root.classList.remove('paused', 'ended');
      if (R.done) { R.done = false; R.i = 0; }
      if (audio && audio.getAttribute('src') && !useClock && audio.currentTime > 0 && !audio.ended) {
        audio.play().catch(() => {}); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
      } else startAyah(R.i);
      root.querySelectorAll('.rl-layer').forEach(l => l.getAnimations({ subtree: true }).forEach(a => a.play()));
    };
    R.pause = () => {
      if (!R.playing) return;
      R.playing = false; root.classList.add('paused');
      cancelAnimationFrame(raf);
      if (audio) audio.pause();
      if (useClock) { R.clockLeft = performance.now() - t0; }
      root.querySelectorAll('.rl-layer').forEach(l => l.getAnimations({ subtree: true }).forEach(a => a.pause()));
    };
    R.volume = (v) => { R.vol = v; if (audio) audio.volume = Math.max(0, Math.min(1, v)); };
    R.preview = () => { R.previewed = true; render(0, 900); };
    R.startAt = (i) => { R.i = Math.max(0, Math.min(n - 1, i)); render(R.i, 0); };
    R.destroy = () => {
      R.dead = true; R.playing = false; cancelAnimationFrame(raf);
      if (audio) { try { audio.pause(); audio.removeAttribute('src'); audio.load(); } catch (_) {} }
      root.innerHTML = '';
    };
    // لعيّنة الفيديو: رسم بزمن محدد من دون صوت
    R.seek = (ms, durs) => {
      if (durs) R.dur = durs.slice();
      let i = 0, t = ms;
      while (i < n - 1 && t >= R.dur[i]) { t -= R.dur[i]; i++; }
      render(i, Math.min(t, R.dur[i]), true);
    };
    render(0, 0);
    return R;
  }
  T.Reel = Reel;

  // ———— الإعجاب ————
  const RS = () => (T.state.reels = T.state.reels || { likes: {} });
  const liked = (id) => !!(RS().likes || {})[id];
  function setLike(sec, ep, on, burst) {
    const st = RS(); st.likes = st.likes || {};
    if (on) st.likes[ep.id] = Date.now(); else delete st.likes[ep.id];
    T.save();
    const b = sec.querySelector('[data-rl="like"]');
    if (b) { b.classList.toggle('on', on); b.classList.remove('pop'); void b.offsetWidth; if (on) b.classList.add('pop'); }
    if (on) { T.buzzTap(); if (burst) likeBurst(sec, burst); }
  }
  /** إعجاب مميز: هلال ذهبي ينبض وتتطاير حوله نجوم صغيرة */
  function likeBurst(sec, pt) {
    const d = document.createElement('div');
    d.className = 'rl-burst';
    d.style.left = pt[0] + 'px'; d.style.top = pt[1] + 'px';
    let stars = '';
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; stars += '<i style="--dx:' + (Math.cos(a) * 110).toFixed(0) + 'px;--dy:' + (Math.sin(a) * 110).toFixed(0) + 'px;animation-delay:' + (i % 3) * 40 + 'ms"></i>'; }
    d.innerHTML = '<svg viewBox="0 0 100 100"><path d="M62 12 A40 40 0 1 0 88 66 A32 32 0 1 1 62 12Z" fill="#E9C77A"/><path d="M50 40 l3.5 8 8.5 .8 -6.5 5.6 2 8.4 -7.5 -4.5 -7.5 4.5 2 -8.4 -6.5 -5.6 8.5 -.8Z" fill="#FFF3D6"/></svg>' + stars;
    sec.appendChild(d);
    setTimeout(() => d.remove(), 1100);
  }
  const LIKE_ICON = '<svg viewBox="0 0 24 24" width="30" height="30"><path class="lk-moon" d="M15 3.2A9 9 0 1 0 20.8 15 7.2 7.2 0 1 1 15 3.2Z"/><path class="lk-star" d="M12 8.6l.9 2 2.1.2-1.6 1.4.5 2.1L12 13.2l-1.9 1.1.5-2.1L9 10.8l2.1-.2Z"/></svg>';
  const DL_ICON = '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>';

  // ———— تصدير الحلقة فيديو ————
  const EXP = { busy: false, cancel: false };
  function audioUrlFor(s, a) {
    const r = (T.ayahReciter && T.ayahReciter()) || 'Alafasy_128kbps';
    const pad = (n) => String(n).padStart(3, '0');
    return T.native.has ? 'https://audio.tumaninah.app/' + r + '/' + pad(s) + pad(a) + '.mp3' : 'https://everyayah.com/data/' + r + '/' + pad(s) + pad(a) + '.mp3';
  }
  function sceneImage(key) {
    let svg = typeof key === 'string' ? T.REEL_SCENES[key]() : T.composeScene(key);
    svg = svg.replace(/<[a-z]+ class="rl-(flash|bolt)"[^>]*\/>/g, '').replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" ');
    return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
  }
  function wrapLines(ctx, text, maxW) {
    const words = text.split(/\s+/), lines = []; let cur = '';
    words.forEach(w => { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; });
    if (cur) lines.push(cur); return lines;
  }
  async function exportReel(ep, ui) {
    if (EXP.busy) return; EXP.busy = true; EXP.cancel = false;
    const U = unitsOf(ep), n = U.length;
    try {
      ui('تجهيز التلاوة…', 0);
      const AC = window.AudioContext || window.webkitAudioContext;
      const ac = new AC();
      const bufs = [];
      for (let i = 0; i < n; i++) {
        if (EXP.cancel) throw new Error('cancel');
        const o = U[i].open; const r = await fetch(audioUrlFor(o[0], o[1]));
        if (!r.ok) throw new Error('audio');
        bufs.push(await ac.decodeAudioData(await r.arrayBuffer()));
        ui('تجهيز التلاوة…', (i + 1) / n * 0.15);
      }
      const keys = []; U.forEach(u => { if (!keys.includes(u.scene)) keys.push(u.scene); });
      const imgs = new Map();
      for (const k of keys) imgs.set(k, await sceneImage(k));
      await document.fonts.load('48px AmiriQuran'); await document.fonts.load('bold 30px Plex');
      const Wd = 720, Ht = 1280, cv = document.createElement('canvas'); cv.width = Wd; cv.height = Ht;
      const cx = cv.getContext('2d');
      const starts = []; let tot = 0; bufs.forEach(b => { starts.push(tot); tot += b.duration; }); tot += 1.2;
      const sceneStartT = (i) => { let j = i; while (j > 0 && U[j - 1].scene === U[i].scene) j--; return starts[j]; };
      const sceneEndT = (i) => { let j = i; while (j < n - 1 && U[j + 1].scene === U[i].scene) j++; return starts[j] + bufs[j].duration; };
      const draw = (t) => {
        let i = 0; while (i < n - 1 && t >= starts[i + 1]) i++;
        const st = sceneStartT(i), since = t - st, span = Math.max(1, sceneEndT(i) - st);
        const paint = (k, alpha, z) => { const im = imgs.get(k); cx.globalAlpha = alpha; const w = Wd * z, h = Ht * z; cx.drawImage(im, (Wd - w) / 2, (Ht - h) * 0.55, w, h); cx.globalAlpha = 1; };
        const z = 1 + 0.07 * Math.min(1, since / span);
        if (since < 0.9 && i > 0 && U[i - 1].scene !== U[i].scene) { paint(U[i - 1].scene, 1, 1.07); paint(U[i].scene, since / 0.9, z); } else paint(U[i].scene, 1, z);
        const g1 = cx.createLinearGradient(0, Ht * 0.48, 0, Ht); g1.addColorStop(0, 'rgba(4,6,10,0)'); g1.addColorStop(0.45, 'rgba(4,6,10,.55)'); g1.addColorStop(1, 'rgba(4,6,10,.8)');
        cx.fillStyle = g1; cx.fillRect(0, Ht * 0.48, Wd, Ht * 0.52);
        const g2 = cx.createLinearGradient(0, 0, 0, Ht * 0.2); g2.addColorStop(0, 'rgba(4,6,10,.5)'); g2.addColorStop(1, 'rgba(4,6,10,0)');
        cx.fillStyle = g2; cx.fillRect(0, 0, Wd, Ht * 0.2);
        cx.direction = 'rtl'; cx.textAlign = 'center'; cx.fillStyle = '#F6F1E6';
        cx.font = 'bold 30px Plex, sans-serif'; cx.fillText(ep.title, Wd / 2, 70);
        cx.font = '22px Plex, sans-serif'; cx.globalAlpha = .8; cx.fillText(ep.part + ' • سورة ' + SNAME(ep.s || U[0].open[0]), Wd / 2, 106); cx.globalAlpha = 1;
        const local = t - starts[i], d = bufs[i].duration;
        const op = Math.max(0, Math.min(1, local / 0.6, (d - local) / 0.45));
        const len = U[i].text.length, fs = len > 260 ? 34 : len > 170 ? 40 : len > 100 ? 46 : 54;
        cx.font = fs + 'px AmiriQuran'; cx.globalAlpha = op;
        cx.shadowColor = 'rgba(0,0,0,.55)'; cx.shadowBlur = 14;
        const lines = wrapLines(cx, U[i].text, Wd - 70), lh = fs * 1.95, by = Ht - 150 - lines.length * lh;
        lines.forEach((l, k) => cx.fillText(l, Wd / 2, by + (k + 1) * lh));
        cx.shadowBlur = 0; cx.font = '20px Plex, sans-serif'; cx.globalAlpha = op * .75;
        cx.fillText(U[i].num, Wd / 2, by + lines.length * lh + 40); cx.globalAlpha = 1;
        cx.font = '18px Plex, sans-serif'; cx.globalAlpha = .55; cx.fillText('طمأنينة', Wd / 2, Ht - 30); cx.globalAlpha = 1;
        cx.fillStyle = 'rgba(246,241,230,.18)'; cx.fillRect(0, Ht - 6, Wd, 6); cx.fillStyle = '#E9D3A6'; cx.fillRect(Wd - Wd * Math.min(1, t / tot), Ht - 6, Wd * Math.min(1, t / tot), 6);
      };
      draw(0);
      const dest = ac.createMediaStreamDestination();
      const vs = cv.captureStream(30);
      const stream = new MediaStream([...vs.getVideoTracks(), ...dest.stream.getAudioTracks()]);
      const types = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
      const mime = types.find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || '';
      if (!mime) throw new Error('rec');
      const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 3500000, audioBitsPerSecond: 128000 });
      const chunks = []; rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
      const stopped = new Promise(r => { rec.onstop = r; });
      if (ac.state === 'suspended') await ac.resume();
      const t0 = ac.currentTime + 0.25;
      bufs.forEach((b, i) => { const src = ac.createBufferSource(); src.buffer = b; src.connect(dest); src.start(t0 + starts[i]); });
      rec.start(500);
      await new Promise((resolve) => {
        const step = () => {
          if (EXP.cancel) { resolve(); return; }
          const t = Math.max(0, ac.currentTime - t0);
          draw(Math.min(t, tot - 0.01));
          ui('تسجيل الفيديو…', 0.15 + 0.8 * Math.min(1, t / tot));
          if (t >= tot) resolve(); else requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
      rec.stop(); await stopped; ac.close();
      if (EXP.cancel) throw new Error('cancel');
      const blob = new Blob(chunks, { type: mime.split(';')[0] });
      ui('الحفظ في المعرض…', 0.97);
      const name = 'طمأنينة - ' + ep.title + ' - ' + ep.part;
      if (T.native.can('videoStart')) {
        const id = T.native.call('videoStart', name, blob.type);
        const bufAll = new Uint8Array(await blob.arrayBuffer());
        const CH = 384 * 1024;
        for (let o = 0; o < bufAll.length; o += CH) {
          let bin = ''; const part = bufAll.subarray(o, o + CH);
          for (let k = 0; k < part.length; k += 8192) bin += String.fromCharCode.apply(null, part.subarray(k, k + 8192));
          if (!T.native.call('videoChunk', id, btoa(bin))) throw new Error('save');
        }
        const r = String(T.native.call('videoEnd', id) || '');
        if (r.split('|')[0] !== 'ok') throw new Error('save:' + r);
        const uri = r.split('|').slice(1).join('|');
        ui(null);
        T.sheet('<div style="text-align:center;padding:6px 0"><p class="h2" style="margin:0 0 6px">حُفظ الفيديو في المعرض</p><p class="small muted" style="margin:0 0 14px">في مجلد Tumaninah بقياس ٩:١٦ الجاهز للستوري والريلز</p>' +
          (uri && T.native.can('videoShare') ? '<button class="btn primary" id="rlShare" style="width:100%;margin-bottom:8px">مشاركة</button>' : '') + '<button class="btn" id="rlDone" style="width:100%">تم</button></div>', (sh) => {
          const b = $('#rlShare', sh); if (b) b.onclick = () => { T.closeSheet(); T.native.call('videoShare', uri); };
          $('#rlDone', sh).onclick = () => T.closeSheet();
        });
      } else {
        const file = new File([blob], name + (blob.type.includes('mp4') ? '.mp4' : '.webm'), { type: blob.type });
        if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file], title: name });
        else { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); }
      }
      ui(null);
    } catch (e) {
      ui(null);
      const m = String(e && e.message || e);
      if (m !== 'cancel') T.toast(m === 'audio' ? 'تعذّر جلب التلاوة، تأكد من الاتصال بالإنترنت' : m === 'rec' ? 'هذا الجهاز لا يدعم تسجيل الفيديو' : 'تعذّر حفظ الفيديو');
    } finally { EXP.busy = false; }
  }

  // ———— التقدم والمتابعة ————
  const groupName = (ep) => ep.title.replace(/ عليه السلام| عليها السلام/g, '');
  const GROUPS = []; EPISODES.forEach((ep, k) => { const g = groupName(ep); let G = GROUPS.find(x => x.name === g); if (!G) GROUPS.push(G = { name: g, ks: [] }); G.ks.push(k); });
  const seen = (id) => !!(RS().seen || {})[id];
  function markSeen(ep) { const st = RS(); st.seen = st.seen || {}; if (!st.seen[ep.id]) { st.seen[ep.id] = Date.now(); T.save(); } }
  const NOTES = () => T.REEL_NOTES || {};

  // ———— المؤقت (وضع المتابعة الهادئ) ————
  const SLEEP = { end: 0, total: 0, t: 0 };
  const TIMER_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/><path d="M15 3.5h3l-3 3.5h3"/></svg>';
  const TAF_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 11h7M9 15h7M9 19h4"/></svg>';

  // ———— شاشة الريلز ————
  let ACTIVE = null; // مشغّل واحد فقط في كل التطبيق
  let FILTER = 'all', JUMP = null;
  const listFor = () => FILTER === 'likes' ? EPISODES.map((e, k) => k).filter(k => liked(EPISODES[k].id)) : EPISODES.map((e, k) => k);
  function stripHtml() {
    const nl = Object.keys(RS().likes || {}).length;
    let h = '<button class="rl-chip ic" data-st="search" aria-label="بحث">' + ICONS.search + '</button>' +
      '<button class="rl-chip' + (FILTER === 'likes' ? ' on' : '') + '" data-st="likes"><span class="lk">' + LIKE_ICON + '</span>أعجبتني' + (nl ? ' ' + AR(nl) : '') + '</button>' +
      '<button class="rl-chip' + (FILTER === 'all' ? ' on' : '') + '" data-st="all">الكل</button>';
    GROUPS.forEach((G, gi) => {
      const done = G.ks.filter(k => seen(EPISODES[k].id)).length, all = G.ks.length;
      h += '<button class="rl-chip" data-g="' + gi + '">' + esc(G.name) + (all > 1 ? ' <small>' + AR(done) + ' من ' + AR(all) + '</small>' : '') + (done === all ? ' <i class="ok">✓</i>' : '') + '</button>';
    });
    return h;
  }
  T.register('reels', {
    title: 'ريلز',
    bare: true,
    render() {
      if (!window.QURAN) { if (T.ensureQuran) T.ensureQuran(); return '<div class="rl-feed"><div class="rl-loading">جاري التحميل…</div></div>'; }
      const ks = listFor();
      return '<div class="rl-strip" id="rlStrip">' + stripHtml() + '</div>' +
        '<div class="rl-feed" id="rlFeed">' + (ks.length ? ks.map(k => '<section class="rl-item" data-k="' + k + '"></section>').join('') : '<div class="rl-empty"><span class="lk">' + LIKE_ICON + '</span><b>لا توجد حلقات أعجبتك بعد</b><span>انقر نقرتين على أي حلقة لتضيفها هنا</span></div>') + '</div>' +
        '<div class="rl-dim" id="rlDim"></div>' +
        '<div class="rl-exp" id="rlExp" hidden><div class="rl-exp-card"><b id="rlExpT">تجهيز…</b><div class="rl-exp-bar"><i id="rlExpB"></i></div><span class="small" style="opacity:.75">يُسجَّل الفيديو بالسرعة الطبيعية، فيستغرق مدة الحلقة نفسها</span><button class="rl-exp-c" id="rlExpC">إلغاء</button></div></div>';
    },
    mount(root, p) {
      document.body.classList.add('rl-on');
      if (ACTIVE) { try { ACTIVE.reel.destroy(); } catch (_) {} ACTIVE = null; }
      const feed = $('#rlFeed', root);
      if (!feed) return () => document.body.classList.remove('rl-on');
      T.native.call('keepAwake', true);
      const tb = document.getElementById('tabbar');
      if (tb) root.style.setProperty('--tbh', tb.offsetHeight + 'px');
      const items = $$('.rl-item', root);
      const strip = $('#rlStrip', root), dim = $('#rlDim', root);
      const secOf = (k) => items.find(x => +x.dataset.k === k);
      let resumeAt = null;
      const timerLabel = () => SLEEP.end ? AR(Math.max(1, Math.ceil((SLEEP.end - Date.now()) / 60000))) + ' د' : 'مؤقت';

      // الحلقة الحالية وجاراتها تُجهَّز مسبقاً، فيظهر المشهد فور التقليب بدل شاشة سوداء
      const BUILT = new Map();
      const build = (sec) => {
        if (BUILT.has(sec)) return BUILT.get(sec);
        const ep = EPISODES[+sec.dataset.k];
        const reel = Reel(sec, ep);
        const side = sec.querySelector('.rl-side');
        if (side) {
          side.insertAdjacentHTML('afterbegin', '<button data-rl="like" class="rl-like' + (liked(ep.id) ? ' on' : '') + '" aria-label="إعجاب">' + LIKE_ICON + '<span>أعجبني</span></button><button data-rl="tafsir" aria-label="التفسير">' + TAF_ICON + '<span>التفسير</span></button>');
          side.insertAdjacentHTML('beforeend', '<button data-rl="dl" aria-label="تنزيل">' + DL_ICON + '<span>تنزيل</span></button><button data-rl="timer" class="rl-timer' + (SLEEP.end ? ' on' : '') + '" aria-label="مؤقت">' + TIMER_ICON + '<span>' + timerLabel() + '</span></button>');
        }
        sec.classList.add('rl-idle');
        reel.preview();
        BUILT.set(sec, reel);
        return reel;
      };
      const drop = (sec) => { const r = BUILT.get(sec); if (r) { r.destroy(); BUILT.delete(sec); } sec.classList.remove('rl-idle'); };
      let prepT = 0;
      const prepareAround = (sec) => {
        clearTimeout(prepT);
        prepT = setTimeout(() => {
          if (!ACTIVE || ACTIVE.sec !== sec) return;
          const keep = [sec.previousElementSibling, sec, sec.nextElementSibling].filter(x => x && x.classList.contains('rl-item'));
          [...BUILT.keys()].forEach(x => { if (!keep.includes(x)) drop(x); });
          keep.forEach(x => { if (x !== sec) build(x); });
        }, 450);
      };
      const activate = (sec) => {
        if (ACTIVE && ACTIVE.sec === sec) return;
        if (ACTIVE) {
          // الحلقة السابقة تعود لبدايتها ساكنة
          const old = ACTIVE.sec; ACTIVE = null; drop(old);
        }
        const k = +sec.dataset.k, ep = EPISODES[k];
        const reel = build(sec);
        sec.classList.remove('rl-idle');
        reel.onUnit = (i) => {
          const st = RS(); st.last = { id: ep.id, i }; T.save();
          if (i === reel.units.length - 1) markSeen(ep);
        };
        reel.onEnd = () => { markSeen(ep); refreshStrip(); tadabbur(sec, ep, reel); };
        ACTIVE = { sec, reel };
        if (SLEEP.end) reel.volume(volNow());
        if (resumeAt && resumeAt.k === k) { reel.startAt(resumeAt.i); resumeAt = null; }
        if (!window.__reelCapture && !EXP.busy) reel.play();
        prepareAround(sec);
        const chip = strip.querySelector('[data-g="' + GROUPS.findIndex(G => G.ks.includes(k)) + '"]');
        strip.querySelectorAll('[data-g].cur').forEach(c => c.classList.remove('cur'));
        if (chip) { chip.classList.add('cur'); if (FILTER === 'all') chip.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); }
      };
      const goNext = (sec) => { const nx = sec.nextElementSibling; if (nx && nx.classList.contains('rl-item')) nx.scrollIntoView({ behavior: 'smooth' }); };

      // «وقفة تدبّر» في نهاية الحلقة
      function tadabbur(sec, ep, reel) {
        const N = NOTES()[ep.id];
        const hasNext = sec.nextElementSibling && sec.nextElementSibling.classList.contains('rl-item');
        if (!N) { if (hasNext) setTimeout(() => { if (ACTIVE && ACTIVE.reel === reel) goNext(sec); }, 1400); return; }
        const c = document.createElement('div');
        c.className = 'rl-tad';
        c.innerHTML = '<div class="rl-tad-card"><b class="rl-tad-h">وقفة تدبّر</b>' + N.tad.map(t => '<p>' + esc(t) + '</p>').join('') + '<span class="rl-tad-src">' + esc(N.src) + '</span>' +
          '<div class="rl-tad-row">' + (hasNext ? '<button class="rl-tad-next" data-tad="next"><span>الحلقة التالية</span><i></i></button>' : '') + '<button class="rl-tad-again" data-tad="again">إعادة الحلقة</button></div></div>';
        sec.appendChild(c);
        requestAnimationFrame(() => c.classList.add('in'));
        let left = 12, tm = 0;
        const bar = c.querySelector('.rl-tad-next i');
        if (hasNext) {
          if (bar) { bar.style.transition = 'width ' + left + 's linear'; requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.width = '100%'; })); }
          tm = setTimeout(() => { if (ACTIVE && ACTIVE.reel === reel && c.isConnected) goNext(sec); }, left * 1000);
        }
        c.onclick = (e) => {
          e.stopPropagation();
          const b = e.target.closest('[data-tad]');
          if (!b) { clearTimeout(tm); if (bar) { bar.style.transition = 'none'; bar.style.width = '0'; } return; } // لمسة على البطاقة توقف العدّ
          clearTimeout(tm);
          if (b.dataset.tad === 'next') goNext(sec);
          else { c.remove(); reel.play(); }
        };
      }

      const io = new IntersectionObserver((ents) => { ents.forEach(e => { if (e.isIntersecting && e.intersectionRatio > 0.6) activate(e.target); }); }, { root: feed, threshold: [0.6] });
      items.forEach(x => io.observe(x));
      // أين نبدأ: قفزة مطلوبة، أو حلقة محددة، أو من حيث توقف
      let startK = null;
      if (JUMP != null) { startK = JUMP; JUMP = null; }
      else if (p.k != null && FILTER === 'all') startK = +p.k;
      else if (FILTER === 'all' && RS().last) {
        const L = RS().last, k = EPISODES.findIndex(e => e.id === L.id);
        if (k >= 0) { startK = k; if (L.i > 0) { resumeAt = { k, i: L.i }; T.toast('نكمل من حيث توقفت'); } }
      }
      if (startK != null && secOf(startK)) { const sec = secOf(startK); feed.style.scrollBehavior = 'auto'; feed.scrollTop = sec.offsetTop; }

      function refreshStrip() { const x = strip.scrollLeft; strip.innerHTML = stripHtml(); strip.scrollLeft = x; if (ACTIVE) { const gi = GROUPS.findIndex(G => G.ks.includes(+ACTIVE.sec.dataset.k)); const c = strip.querySelector('[data-g="' + gi + '"]'); if (c) c.classList.add('cur'); } }
      strip.onclick = (e) => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.st === 'search') { if (ACTIVE) ACTIVE.reel.pause(); searchSheet(); return; }
        if (b.dataset.st === 'likes' || b.dataset.st === 'all') { if (FILTER !== b.dataset.st) { FILTER = b.dataset.st; T.refresh(); } return; }
        if (b.dataset.g != null) {
          const G = GROUPS[+b.dataset.g];
          const k = G.ks.find(k => !seen(EPISODES[k].id)); const target = k != null ? k : G.ks[0];
          if (FILTER !== 'all') { FILTER = 'all'; JUMP = target; T.refresh(); return; }
          const sec = secOf(target); if (sec) sec.scrollIntoView({ behavior: 'smooth' });
        }
      };
      function searchSheet() {
        const N = NOTES();
        const row = (k) => { const ep = EPISODES[k]; return '<button class="item card" data-k="' + k + '" style="width:100%;text-align:right"><span class="grow"><b>' + esc(ep.title) + '</b><br><span class="small muted">' + esc(ep.part) + ' • سورة ' + esc(SNAME(ep.s)) + '</span></span>' + (liked(ep.id) ? '<span class="rl-likedot">' + LIKE_ICON + '</span>' : '') + (seen(ep.id) ? '<span class="rl-seen">✓</span>' : '') + '</button>'; };
        const norm = (t) => (t || '').replace(/[ً-ٰٟۖ-ۭ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
        const match = (k, q) => { if (!q) return true; const ep = EPISODES[k], n = N[ep.id] || {}; const hay = norm([ep.title, ep.part, SNAME(ep.s), n.tags, (n.tad || []).join(' ')].join(' ')); return norm(q).split(/\s+/).filter(Boolean).every(w => hay.includes(w)); };
        T.sheet('<p class="h2" style="margin:0 0 10px">قصص القرآن</p>' +
          '<input class="input" id="rlQ" type="search" placeholder="ابحث باسم نبي أو موضوع: الصبر، التوكل…" style="width:100%;margin-bottom:8px">' +
          '<div class="rl-topics">' + (T.REEL_TOPICS || []).map(t => '<button class="chip" data-q="' + esc(t) + '">' + esc(t) + '</button>').join('') + '</div>' +
          '<div class="stack" id="rlRes" style="gap:8px;margin-top:10px"></div>', (sh) => {
          const inp = $('#rlQ', sh), res = $('#rlRes', sh);
          const draw = () => { const q = inp.value.trim(); const ks = EPISODES.map((e, k) => k).filter(k => match(k, q)); res.innerHTML = ks.length ? ks.map(row).join('') : '<div class="empty">لا توجد نتائج</div>'; sh.querySelectorAll('[data-q]').forEach(c => c.classList.toggle('on', c.dataset.q === q)); };
          inp.oninput = draw; draw();
          sh.onclick = (e) => {
            const t = e.target.closest('[data-q]'); if (t) { inp.value = inp.value.trim() === t.dataset.q ? '' : t.dataset.q; draw(); return; }
            const b = e.target.closest('[data-k]'); if (!b) return;
            const k = +b.dataset.k; T.closeSheet();
            if (FILTER !== 'all' && !secOf(k)) { FILTER = 'all'; JUMP = k; T.refresh(); return; }
            const sec = secOf(k); if (sec) { if (ACTIVE && ACTIVE.sec === sec) { ACTIVE.reel.play(); } else sec.scrollIntoView({ behavior: 'smooth' }); }
          };
        });
      }
      function tafsirSheet() {
        const r = ACTIVE.reel, o = r.units[r.i].open; if (!o) return;
        r.pause();
        T.sheet('<p class="h2" style="margin:0 0 4px">التفسير الميسّر</p><p class="small muted" style="margin:0 0 12px">سورة ' + esc(SNAME(o[0])) + ' • الآية ' + AR(o[1]) + '</p>' +
          '<div class="rl-taf-ayah">' + esc(r.units[r.i].text) + '</div><div class="rl-taf-body" id="rlTaf"><div class="skel"></div><div class="skel"></div></div>', (sh) => {
          const body = $('#rlTaf', sh);
          if (!T.tafsirMuyassar) { body.textContent = 'التفسير غير متاح'; return; }
          T.tafsirMuyassar(o[0], o[1]).then(t => { body.textContent = t || 'لا يوجد نص لهذه الآية'; }).catch(() => { body.innerHTML = '<div class="empty">تعذّر تحميل التفسير، تأكد من الاتصال بالإنترنت</div>'; });
        });
      }
      // المؤقت
      const volNow = () => { if (!SLEEP.end) return 1; const left = SLEEP.end - Date.now(); return left > 60000 ? 1 : Math.max(0, left / 60000); };
      function tick() {
        if (!SLEEP.end) { dim.style.opacity = 0; return; }
        const left = SLEEP.end - Date.now(), f = 1 - left / SLEEP.total;
        dim.style.opacity = (Math.max(0, Math.min(1, f)) * 0.6).toFixed(3);
        if (ACTIVE) ACTIVE.reel.volume(volNow());
        $$('.rl-timer span', root).forEach(s => { s.textContent = timerLabel(); });
        if (left <= 0) {
          SLEEP.end = 0; clearInterval(SLEEP.t); SLEEP.t = 0;
          if (ACTIVE) { ACTIVE.reel.pause(); ACTIVE.reel.volume(1); }
          $$('.rl-timer', root).forEach(b => b.classList.remove('on')); $$('.rl-timer span', root).forEach(s => { s.textContent = 'مؤقت'; });
          T.native.call('keepAwake', false);
        }
      }
      function timerSheet() {
        const opts = [[15, '١٥ دقيقة'], [30, '٣٠ دقيقة'], [45, '٤٥ دقيقة'], [60, 'ساعة']];
        T.sheet('<p class="h2" style="margin:0 0 6px">المتابعة الهادئة</p><p class="small muted" style="margin:0 0 12px">تتوالى الحلقات تلقائياً، وتخفت الشاشة تدريجياً، ويخفت الصوت في الدقيقة الأخيرة ثم يتوقف.</p><div class="stack" style="gap:8px">' +
          opts.map(o => '<button class="item card" data-m="' + o[0] + '" style="width:100%"><span class="grow">' + o[1] + '</span></button>').join('') +
          (SLEEP.end ? '<button class="item card" data-m="0" style="width:100%"><span class="grow" style="color:var(--red,#B4533F)">إيقاف المؤقت</span></button>' : '') + '</div>', (sh) => {
          sh.onclick = (e) => {
            const b = e.target.closest('[data-m]'); if (!b) return;
            const m = +b.dataset.m; T.closeSheet();
            clearInterval(SLEEP.t); SLEEP.t = 0;
            if (!m) { SLEEP.end = 0; tick(); if (ACTIVE) ACTIVE.reel.volume(1); $$('.rl-timer', root).forEach(x => x.classList.remove('on')); $$('.rl-timer span', root).forEach(s => { s.textContent = 'مؤقت'; }); T.native.call('keepAwake', true); return; }
            SLEEP.total = m * 60000; SLEEP.end = Date.now() + SLEEP.total; SLEEP.t = setInterval(tick, 1000); tick();
            $$('.rl-timer', root).forEach(x => x.classList.add('on'));
            T.toast('ستتوقف التلاوة بعد ' + b.textContent.trim());
            if (ACTIVE && !ACTIVE.reel.playing) ACTIVE.reel.play();
          };
        });
      }
      if (SLEEP.end && !SLEEP.t) SLEEP.t = setInterval(tick, 1000);
      tick();

      const expBox = $('#rlExp', root), expT = $('#rlExpT', root), expB = $('#rlExpB', root);
      const ui = (txt, f) => { if (txt == null) { expBox.hidden = true; return; } expBox.hidden = false; expT.textContent = txt + ' ' + Math.round(f * 100) + '%'; expB.style.width = (f * 100) + '%'; };
      $('#rlExpC', root).onclick = () => { EXP.cancel = true; };
      let tapT = 0, lastTap = 0;
      feed.addEventListener('click', (e) => {
        if (!SLEEP.end) dim.style.opacity = 0;
        if (!ACTIVE) return;
        const b = e.target.closest('[data-rl]');
        if (b) {
          const r = ACTIVE.reel, a = b.dataset.rl;
          if (a === 'mushaf') { const o = (r.units[r.i].open) || (r.units.find(u => u.open) || {}).open; r.pause(); if (o) T.openAyah(o[0], o[1]); }
          else if (a === 'like') { setLike(ACTIVE.sec, r.ep, !liked(r.ep.id), null); refreshStrip(); }
          else if (a === 'tafsir') tafsirSheet();
          else if (a === 'timer') timerSheet();
          else if (a === 'dl') { r.pause(); exportReel(r.ep, ui); }
          return;
        }
        if (e.target.closest('.rl-tad')) return;
        // لمستان سريعتان = إعجاب، ولمسة واحدة = إيقاف/تشغيل
        const now = Date.now();
        if (now - lastTap < 300) {
          clearTimeout(tapT); lastTap = 0;
          const rc = ACTIVE.sec.getBoundingClientRect();
          setLike(ACTIVE.sec, ACTIVE.reel.ep, true, [e.clientX - rc.left, e.clientY - rc.top]); refreshStrip();
          return;
        }
        lastTap = now;
        tapT = setTimeout(() => { if (ACTIVE) { if (ACTIVE.reel.playing) ACTIVE.reel.pause(); else ACTIVE.reel.play(); } }, 300);
      });
      T.activeReel = () => ACTIVE && ACTIVE.reel;
      return () => {
        io.disconnect(); EXP.cancel = true; clearTimeout(prepT);
        if (ACTIVE) { ACTIVE.reel.destroy(); ACTIVE = null; }
        [...BUILT.keys()].forEach(drop);
        clearInterval(SLEEP.t); SLEEP.t = 0;
        document.body.classList.remove('rl-on'); T.native.call('keepAwake', false);
      };
    }
  });
})();
