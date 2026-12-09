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
      if (R.dead) return;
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
        const r = T.native.call('videoEnd', id);
        if (r !== 'ok') throw new Error('save:' + r);
        T.toast('حُفظ الفيديو في المعرض (مجلد Tumaninah)');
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

  // ———— شاشة الريلز ————
  let ACTIVE = null; // مشغّل واحد فقط في كل التطبيق
  T.register('reels', {
    title: 'ريلز',
    bare: true,
    render() {
      if (!window.QURAN) { if (T.ensureQuran) T.ensureQuran(); return '<div class="rl-feed"><div class="rl-loading">جاري التحميل…</div></div>'; }
      return '<div class="rl-feed" id="rlFeed">' + EPISODES.map((ep, k) => '<section class="rl-item" data-k="' + k + '"></section>').join('') + '</div>' +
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
      const activate = (sec) => {
        if (ACTIVE && ACTIVE.sec === sec) return;
        if (ACTIVE) { ACTIVE.reel.destroy(); ACTIVE = null; }
        const ep = EPISODES[+sec.dataset.k];
        const reel = Reel(sec, ep);
        const side = sec.querySelector('.rl-side');
        if (side) side.insertAdjacentHTML('afterbegin', '<button data-rl="like" class="rl-like' + (liked(ep.id) ? ' on' : '') + '" aria-label="إعجاب">' + LIKE_ICON + '<span>أعجبني</span></button><button data-rl="dl" aria-label="تنزيل">' + DL_ICON + '<span>تنزيل</span></button>');
        reel.onEnd = () => { const nx = sec.nextElementSibling; if (nx) setTimeout(() => { if (ACTIVE && ACTIVE.reel === reel) nx.scrollIntoView({ behavior: 'smooth' }); }, 1400); };
        ACTIVE = { sec, reel };
        if (!window.__reelCapture && !EXP.busy) reel.play();
      };
      const io = new IntersectionObserver((ents) => { ents.forEach(e => { if (e.isIntersecting && e.intersectionRatio > 0.6) activate(e.target); }); }, { root: feed, threshold: [0.6] });
      items.forEach(s => io.observe(s));
      if (p.k) setTimeout(() => items[p.k] && items[p.k].scrollIntoView(), 0);
      const expBox = $('#rlExp', root), expT = $('#rlExpT', root), expB = $('#rlExpB', root);
      const ui = (txt, f) => { if (txt == null) { expBox.hidden = true; return; } expBox.hidden = false; expT.textContent = txt + ' ' + Math.round(f * 100) + '%'; expB.style.width = (f * 100) + '%'; };
      $('#rlExpC', root).onclick = () => { EXP.cancel = true; };
      let tapT = 0, lastTap = 0;
      feed.addEventListener('click', (e) => {
        if (!ACTIVE) return;
        const b = e.target.closest('[data-rl]');
        if (b) {
          const r = ACTIVE.reel, a = b.dataset.rl;
          if (a === 'mushaf') { const o = (r.units[r.i].open) || (r.units.find(u => u.open) || {}).open; r.pause(); if (o) T.openAyah(o[0], o[1]); }
          else if (a === 'list') listSheet(items);
          else if (a === 'like') setLike(ACTIVE.sec, r.ep, !liked(r.ep.id), null);
          else if (a === 'dl') { r.pause(); exportReel(r.ep, ui); }
          return;
        }
        // لمستان سريعتان = إعجاب، ولمسة واحدة = إيقاف/تشغيل
        const now = Date.now();
        if (now - lastTap < 300) {
          clearTimeout(tapT); lastTap = 0;
          const rc = ACTIVE.sec.getBoundingClientRect();
          setLike(ACTIVE.sec, ACTIVE.reel.ep, true, [e.clientX - rc.left, e.clientY - rc.top]);
          return;
        }
        lastTap = now;
        tapT = setTimeout(() => { if (ACTIVE) { if (ACTIVE.reel.playing) ACTIVE.reel.pause(); else ACTIVE.reel.play(); } }, 300);
      });
      T.activeReel = () => ACTIVE && ACTIVE.reel;
      return () => { io.disconnect(); EXP.cancel = true; if (ACTIVE) { ACTIVE.reel.destroy(); ACTIVE = null; } document.body.classList.remove('rl-on'); T.native.call('keepAwake', false); };
    }
  });
  function listSheet(items) {
    T.sheet('<p class="h2" style="margin:0 0 10px">قصص القرآن</p><div class="stack" style="gap:8px">' +
      EPISODES.map((ep, k) => '<button class="item card" data-k="' + k + '" style="width:100%;text-align:right"><span class="grow"><b>' + esc(ep.title) + '</b><br><span class="small muted">' + esc(ep.part) + ' • سورة ' + esc(SNAME(ep.s)) + '</span></span>' + (liked(ep.id) ? '<span class="rl-likedot">' + LIKE_ICON + '</span>' : '') + '</button>').join('') + '</div>',
      (sh) => { sh.onclick = (e) => { const b = e.target.closest('[data-k]'); if (!b) return; T.closeSheet(); items[+b.dataset.k].scrollIntoView({ behavior: 'smooth' }); }; });
  }
})();
