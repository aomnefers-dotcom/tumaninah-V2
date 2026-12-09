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
    const order = ['nuh1', 'nuh2', 'nuh3', 'hud', 'salih', 'ibr_sky', 'ibr_fire', 'ibr_birds', 'ibr_dhabh', 'kaaba', 'yusuf1', 'yusuf2', 'yusuf3', 'yusuf4', 'yusuf5', 'yusuf6', 'ayyub', 'musa1', 'musa2', 'musa3', 'musa4', 'musa5', 'khidr1', 'khidr2', 'dawud', 'naml1', 'naml2', 'yunus', 'zakariya', 'maryam', 'kahf1', 'kahf2', 'dhq1', 'dhq2', 'fil'];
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
        '<button data-rl="list" aria-label="الحلقات">' + ICONS.list + '<span>الحلقات</span></button>' +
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
      stage.appendChild(d);
      lkeys.set(key, d);
      return d;
    }
    // تبدأ المشهد من أول آية فيه
    const keyAt = (i) => U[i].scene;
    function sceneStart(i) { const k = keyAt(i); let j = i; while (j > 0 && keyAt(j - 1) === k) j--; return j; }
    let shownAyah = -1;
    /** يرسم الحالة عند الآية i بعد local ميلي ثانية من بدايتها */
    function render(i, local, capture) {
      const key = keyAt(i);
      const el = layer(key);
      const j = sceneStart(i);
      let since = local; for (let x = j; x < i; x++) since += R.dur[x];
      let total = 0; for (let x = j; x < n && keyAt(x) === key; x++) total += R.dur[x];
      if (R.cur !== el) {
        if (R.prev && R.prev !== el) R.prev.classList.remove('vis', 'rl-front');
        if (R.cur) { R.cur.classList.remove('rl-front'); R.prev = R.cur; }
        R.cur = el; el.classList.add('vis', 'rl-front');
      }
      el.style.opacity = Math.min(1, since / 900);
      if (since >= 900 && R.prev && R.prev !== el) { R.prev.classList.remove('vis'); R.prev.style.opacity = 0; }
      const cam = el.querySelector('.rl-cam');
      if (cam) cam.style.transform = 'scale(' + (1 + 0.07 * Math.min(1, since / Math.max(total, 1))).toFixed(4) + ')';
      if (capture) el.getAnimations({ subtree: true }).forEach(a => { try { a.currentTime = since; } catch (_) {} });
      // نص الآية
      if (shownAyah !== i) { shownAyah = i; ayEl.textContent = U[i].text; ayEl.classList.toggle('nar', !U[i].quran); numEl.textContent = U[i].num; fitText(); root.classList.toggle('last', i === n - 1); }
      const d = R.dur[i];
      const op = Math.min(1, local / 600, Math.max(0, (d - local) / 450));
      $('.rl-text', root).style.opacity = op.toFixed(3);
      let all = 0, before = 0; for (let x = 0; x < n; x++) { all += R.dur[x]; if (x < i) before += R.dur[x]; }
      bar.style.width = (Math.min(1, (before + local) / all) * 100).toFixed(2) + '%';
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
      R.i = i;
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
        audio.src = src;
        const p = audio.play(); if (p && p.catch) p.catch(() => { useClock = true; t0 = performance.now(); });
      }
      cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    }
    function next() {
      if (R.i + 1 >= n) { R.playing = false; R.done = true; root.classList.add('ended'); if (R.onEnd) R.onEnd(); return; }
      startAyah(R.i + 1);
    }
    R.play = () => {
      if (R.playing) return;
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
    R.destroy = () => {
      R.playing = false; cancelAnimationFrame(raf);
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

  // ———— شاشة المقاطع ————
  T.register('reels', {
    title: 'قصص القرآن',
    bare: true, hideTabs: true,
    render() {
      return '<div class="rl-feed" id="rlFeed">' + EPISODES.map((ep, k) => '<section class="rl-item" data-k="' + k + '"></section>').join('') + '</div>' +
        '<button class="rl-back" id="rlBack" aria-label="رجوع"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg></button>';
    },
    mount(root, p) {
      document.body.classList.add('rl-on');
      T.native.call('keepAwake', true);
      const feed = $('#rlFeed', root);
      const items = $$('.rl-item', root);
      let active = null;
      const activate = (sec) => {
        if (active && active.sec === sec) return;
        if (active) { active.reel.destroy(); active = null; }
        const go = () => {
          const ep = EPISODES[+sec.dataset.k];
          const reel = Reel(sec, ep);
          reel.onEnd = () => { const nx = sec.nextElementSibling; if (nx) setTimeout(() => nx.scrollIntoView({ behavior: 'smooth' }), 1400); };
          active = { sec, reel };
          if (!window.__reelCapture) reel.play();
        };
        if (window.QURAN) go(); else { if (T.ensureQuran) T.ensureQuran(); const w = setInterval(() => { if (window.QURAN) { clearInterval(w); go(); } }, 120); }
      };
      const io = new IntersectionObserver((ents) => { ents.forEach(e => { if (e.isIntersecting && e.intersectionRatio > 0.6) activate(e.target); }); }, { root: feed, threshold: [0.6] });
      items.forEach(s => io.observe(s));
      if (p.k) setTimeout(() => items[p.k] && items[p.k].scrollIntoView(), 0);
      feed.addEventListener('click', (e) => {
        const b = e.target.closest('[data-rl]');
        if (b && active) {
          if (b.dataset.rl === 'mushaf') { const r = active.reel; const o = (r.units[r.i].open) || (r.units.find(u => u.open) || {}).open; r.pause(); if (o) T.openAyah(o[0], o[1]); }
          else if (b.dataset.rl === 'list') listSheet(items);
          return;
        }
        if (active) { if (active.reel.playing) active.reel.pause(); else active.reel.play(); }
      });
      $('#rlBack', root).onclick = () => T.back();
      T.activeReel = () => active && active.reel;
      return () => { io.disconnect(); if (active) active.reel.destroy(); document.body.classList.remove('rl-on'); T.native.call('keepAwake', false); };
    }
  });
  function listSheet(items) {
    T.sheet('<p class="h2" style="margin:0 0 10px">قصص القرآن</p><div class="stack" style="gap:8px">' +
      EPISODES.map((ep, k) => '<button class="item card" data-k="' + k + '" style="width:100%;text-align:right"><span class="grow"><b>' + esc(ep.title) + '</b><br><span class="small muted">' + esc(ep.part) + ' • سورة ' + esc(SNAME(ep.s)) + '</span></span></button>').join('') + '</div>',
      (sh) => { sh.onclick = (e) => { const b = e.target.closest('[data-k]'); if (!b) return; T.closeSheet(); items[+b.dataset.k].scrollIntoView({ behavior: 'smooth' }); }; });
  }
})();
