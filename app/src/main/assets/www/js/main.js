/* الرئيسية، قارئ الأذكار، العداد */
(function () {
  'use strict';
  const { $, $$, esc, ICONS } = T;
  const D = window.DATA;
  const SECTION_ICONS = { morning: 'sun', evening: 'moon', prayer: 'mosque', sleep: 'sleep', wakeup: 'sunrise', jawami: 'hands', ruqyah: 'shield' };
  T.SECTION_ICONS = SECTION_ICONS;

  // ---------- تقدّم الأقسام ----------
  function secProgress(id) {
    const sec = D.SECTIONS[id];
    const counts = T.state.day.counts[id] || {};
    let done = 0;
    sec.items.forEach(it => { if ((counts[it.id] || 0) >= it.count) done++; });
    return { done, total: sec.items.length, complete: done === sec.items.length };
  }
  T.secProgress = secProgress;

  function streak() {
    const set = new Set(T.state.doneDays);
    let n = 0;
    const d = new Date();
    if (!set.has(T.dateKey(d))) d.setDate(d.getDate() - 1);
    while (set.has(T.dateKey(d))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  /** اقتراح حسب الوقت */
  function suggestion() {
    const t = T.dayTimes(), c = T.nowMin();
    let id = null, why = '';
    if (c >= t[0] && c < t[2]) { id = 'morning'; why = 'وقت أذكار الصباح'; }
    else if (c >= t[3] && c < t[5] + 60) { id = 'evening'; why = 'وقت أذكار المساء'; }
    else if (c >= t[5] + 60 || c < t[0]) { id = 'sleep'; why = 'قبل النوم'; }
    if (!id) return null;
    const p = secProgress(id);
    if (p.complete) return null;
    return { id, why, p };
  }

  function banners() {
    const out = [];
    const now = new Date();
    const mk = T.makruh(now);
    if (mk) out.push({ warn: true, text: mk });
    const h = T.hijri(now);
    if ([13, 14, 15].includes(h.day)) out.push({ text: 'اليوم من الأيام البيض، يُستحب صيامها. رواه أبو داود (2449) وصححه الألباني' });
    if (h.month === 1 && h.day === 10) out.push({ text: 'يوم عاشوراء: صيامه يكفّر السنة التي قبله. رواه مسلم (1162)' });
    if (h.month === 12 && h.day === 9) out.push({ text: 'يوم عرفة: صيامه لغير الحاج يكفّر سنتين. رواه مسلم (1162)' });
    const dow = now.getDay();
    if (dow === 5) {
      const t = T.dayTimes(now), c = T.nowMin(now);
      out.push({ text: 'يوم الجمعة: سورة الكهف، والإكثار من الصلاة على النبي ﷺ' });
      if (c >= t[3] && c < t[4]) out.push({ text: 'آخر ساعة من يوم الجمعة بعد العصر تُرجى فيها الإجابة. رواه أبو داود (1048)' });
    }
    if ((dow === 0 || dow === 3) && T.nowMin(now) >= T.dayTimes(now)[4]) {
      out.push({ text: 'غداً ' + (dow === 0 ? 'الاثنين' : 'الخميس') + '، يُستحب صيامه. رواه الترمذي (747)' });
    }
    return out;
  }

  const ARCH = '<svg class="arch" viewBox="0 0 200 240" fill="none" stroke="currentColor" stroke-width="3"><path d="M20 240V110C20 55 60 20 100 8c40 12 80 47 80 102v130"/><path d="M50 240V120c0-36 22-62 50-74 28 12 50 38 50 74v120"/><path d="M80 240v-90c0-16 9-28 20-34 11 6 20 18 20 34v90"/></svg>';

  T.register('home', {
    title: 'طمأنينة',
    sub: () => (window.PRAYER_DATA || {}).region || '',
    render() {
      const sug = suggestion();
      const st = streak();
      const tile = (id, label, icon, extra) =>
        '<button class="tile" data-go="' + id + '"><span class="ic">' + ICONS[icon] + '</span><b>' + esc(label) + '</b>' + (extra || '') + '</button>';
      const L = T.homeLayout();
      const tiles = L.tiles.map(id => {
        const d = T.HOME_TILES.find(x => x[0] === id); if (!d) return '';
        let extra = '';
        if (id.indexOf('reader:') === 0) {
          const p = secProgress(id.slice(7));
          extra = p.complete ? '<span class="done">' + ICONS.check + '</span>' : (p.done ? '<span class="prog">' + p.done + ' من ' + p.total + '</span>' : '');
        }
        return tile(id, d[1], d[2], extra);
      }).join('');
      const CARD_HTML = {
        c_hadith: () => { const h = T.hadithToday(); return '<article class="dcard hadith-card"><div class="row between"><div class="lbl">حديث اليوم</div>' + T.starBtn('hadith:' + h[0].slice(0, 30)) + '</div><div class="dhikr" style="font-size:calc(19px * var(--scale));line-height:1.9">«' + esc(h[0]) + '»</div><div class="source">' + esc(h[1]) + '</div></article>'; },
        c_sira: () => T.siraCardHtml ? T.siraCardHtml() : '',
        c_ghiras: () => '<button class="tile wide" data-go="ghiras" style="background:var(--green-soft);border-color:transparent"><span class="ic" style="background:var(--card)">' + ICONS.sprout + '</span><span class="grow"><b>غِراس الجنة</b><br><span class="small muted">اسقِ غرستك بالتسبيح والتحميد والتهليل والتكبير</span></span></button>'
      };
      const cards = L.cards.map(id => (CARD_HTML[id] ? CARD_HTML[id]() : '')).join('');

      return '<div class="stack">' +
        '<section class="hero" id="hero">' + ARCH +
          '<div class="row between" style="align-items:flex-start">' +
            '<div><div class="lbl" id="hLbl">الصلاة القادمة</div><div class="pname" id="hName">—</div><div class="ptime" id="hTime"></div></div>' +
            '<div><div class="lbl" style="text-align:left">بعد</div><div class="count" id="hCount">--:--</div></div>' +
          '</div>' +
          '<div class="strip" id="hStrip"></div>' +
          '<div class="dates"><span>' + esc(T.gregText()) + '</span><span>' + esc(T.hijri().text) + '</span></div>' +
        '</section>' +
        T.ramadanCardHtml() +
        '<div id="setup"></div>' +
        '<div id="banners" class="stack"></div>' +
        (sug ? '<button class="suggest" data-go="reader:' + sug.id + '"><span class="ic" style="color:var(--gold)">' + ICONS[SECTION_ICONS[sug.id]].replace('<svg', '<svg width="30" height="30"') + '</span><span class="grow"><b>' + esc(D.SECTIONS[sug.id].title) + '</b><span>' + esc(sug.why) + (sug.p.done ? ' • أنجزت ' + sug.p.done + ' من ' + sug.p.total : '') + '</span></span></button>' : '') +
        (st > 1 ? '<div class="banner"><span class="dot"></span><span>أتممت أذكارك ' + st + ' أيام متتالية، ثبّتك الله.</span></div>' : '') +
        cards +
        (tiles ? '<div class="tiles">' + tiles + '</div>' : '') +
        '<button class="btn soft sm" data-go="homeedit" style="align-self:center">' + ICONS.gear.replace('<svg', '<svg width="16" height="16"') + ' تخصيص الرئيسية</button>' +
      '</div>';
    },
    mount(root) {
      root.addEventListener('click', (e) => {
        const fv = e.target.closest('[data-fav]');
        if (fv) { const h = T.hadithToday(); fv.classList.toggle('on', T.toggleFav({ k: fv.dataset.fav, type: 'dua', title: 'حديث', text: '«' + h[0] + '»', src: h[1] })); return; }
        const b = e.target.closest('[data-go]');
        if (!b) return;
        const [name, arg] = b.dataset.go.split(':');
        if (name === 'reader') T.go('reader', { id: arg });
        else T.go(name, {}, { push: name === 'ghiras' });
      });
      const h = T.healthState && T.healthState();
      if (h && !h.allOk) {
        $('#setup', root).innerHTML = '<button class="banner warn" id="setupBtn" style="width:100%;text-align:right"><span class="dot"></span><span class="grow"><b>إعدادات ناقصة</b><br>قد يتأخر الأذان أو لا يصل والشاشة مقفلة من دونها. اضغط هنا لإكمالها.</span></button>';
        $('#setupBtn', root).onclick = () => T.go('settings');
      }
      const bEl = $('#banners', root);
      bEl.innerHTML = banners().map(b => '<div class="banner' + (b.warn ? ' warn' : '') + '"><span class="dot"></span><span>' + esc(b.text) + '</span></div>').join('');
      const tick = () => {
        const n = T.nextPrayer();
        if (!n) return;
        const iq = T.iqamaState();
        if (iq) {
          $('#hLbl', root).textContent = 'رُفع الأذان';
          $('#hName', root).textContent = 'إقامة ' + iq.name;
          $('#hTime', root).textContent = T.fmt12(iq.at.getHours() * 60 + iq.at.getMinutes());
          $('#hCount', root).textContent = T.countdown(iq.at - new Date());
        } else {
          $('#hLbl', root).textContent = 'الصلاة القادمة';
          $('#hName', root).textContent = n.name;
          $('#hTime', root).textContent = T.fmt12(n.min) + (n.dayOffset ? ' (غداً)' : '');
          $('#hCount', root).textContent = T.countdown(n.at - new Date());
        }
        T.ramadanTick(root);
        const times = T.dayTimes();
        $('#hStrip', root).innerHTML = T.PRAYERS.map((k, i) =>
          '<div class="' + (n.dayOffset === 0 && n.idx === i ? 'now' : '') + '">' + T.PRAYER_NAMES[k] + '<b>' + T.fmt12(times[i]).replace(/ [صم]$/, '') + '</b></div>'
        ).join('');
      };
      tick();
      const iv = setInterval(tick, 1000);
      return () => clearInterval(iv);
    }
  });

  // ---------- قارئ الأذكار ----------
  T.register('reader', {
    title: (p) => (D.SECTIONS[p.id] || {}).title || 'الأذكار',
    render(p) {
      const sec = D.SECTIONS[p.id];
      if (!sec) return '<div class="empty">غير موجود</div>';
      const counts = T.state.day.counts[p.id] || {};
      const pr = secProgress(p.id);
      const cards = sec.items.map((it) => {
        const c = counts[it.id] || 0;
        const done = c >= it.count;
        return '<article class="dcard' + (done ? ' done' : '') + '" data-id="' + it.id + '">' +
          '<div class="lbl">' + esc(it.label) + '</div>' +
          '<div class="dhikr">' + esc(it.text) + '</div>' +
          (it.virtue ? '<div class="source">' + esc(it.virtue) + '</div>' : '') +
          '<div class="foot">' +
            '<div class="row"><button class="icon-btn" data-share="' + it.id + '" aria-label="مشاركة">' + ICONS.share + '</button>' + T.starBtn('dhikr:' + p.id + ':' + it.id) + '</div>' +
            '<button class="counter-pill" data-tap="' + it.id + '">' + (done ? '✓' : (it.count - c) + '') + '</button>' +
          '</div></article>';
      }).join('');
      return '<div class="reader-head"><div class="row between small muted"><span id="rProg">أنجزت ' + pr.done + ' من ' + pr.total + '</span>' +
        '<button class="btn sm" id="rReset">' + ICONS.reset.replace('<svg', '<svg width="16" height="16"') + ' من جديد</button></div>' +
        '<div class="bar" style="margin-top:8px"><i id="rBar" style="width:' + Math.round(pr.done / pr.total * 100) + '%"></i></div></div>' +
        '<div class="stack">' + cards + '</div>' +
        '<p class="small muted" style="text-align:center;margin-top:18px">اضغط على البطاقة أو الزر للعدّ</p>';
    },
    mount(root, p) {
      const sec = D.SECTIONS[p.id];
      if (!sec) return;
      const counts = (T.state.day.counts[p.id] = T.state.day.counts[p.id] || {});
      const update = () => {
        const pr = secProgress(p.id);
        $('#rProg', root).textContent = 'أنجزت ' + pr.done + ' من ' + pr.total;
        $('#rBar', root).style.width = Math.round(pr.done / pr.total * 100) + '%';
        return pr;
      };
      const tap = (id, card) => {
        const it = sec.items.find(x => x.id === id);
        if (!it) return;
        const c = counts[id] || 0;
        if (c >= it.count) return;
        counts[id] = c + 1;
        const done = counts[id] >= it.count;
        T.save();
        const pill = $('.counter-pill', card);
        pill.textContent = done ? '✓' : String(it.count - counts[id]);
        card.classList.remove('flash'); void card.offsetWidth; card.classList.add('flash');
        if (done) {
          card.classList.add('done');
          const pr = update();
          if (pr.complete) T.buzzStrong(); else T.buzz(70);
          if (pr.complete) {
            if (sec.daily && !T.state.doneDays.includes(T.state.day.date)) {
              T.state.doneDays.push(T.state.day.date);
              T.state.doneDays = T.state.doneDays.slice(-400);
              T.save();
            }
            T.toast('تقبّل الله منك');
          } else {
            const next = $$('.dcard:not(.done)', root)[0];
            if (next) setTimeout(() => next.scrollIntoView({ behavior: 'smooth', block: 'center' }), 250);
          }
        } else {
          T.buzzTap();
        }
      };
      root.addEventListener('click', (e) => {
        const fv = e.target.closest('[data-fav]');
        if (fv) {
          const id = fv.dataset.fav.split(':')[2];
          const it = sec.items.find(x => x.id === id);
          const on = T.toggleFav({ k: fv.dataset.fav, type: 'dhikr', title: sec.title + ' • ' + it.label, text: it.text, src: it.virtue || '' });
          fv.classList.toggle('on', on);
          return;
        }
        const sh = e.target.closest('[data-share]');
        if (sh) {
          const it = sec.items.find(x => x.id === sh.dataset.share);
          T.shareImage(it.text, it.virtue, it.label);
          return;
        }
        const card = e.target.closest('.dcard');
        if (card) tap(card.dataset.id, card);
      });
      $('#rReset', root).onclick = () => T.confirm('أتريد بدء هذا القسم من جديد؟', 'نعم', () => {
        T.state.day.counts[p.id] = {}; T.save(); T.refresh();
      });
    }
  });

  // ---------- العداد ----------
  /* الكوكب الصغير: كوكب يدور قليلاً مع كل تسبيحة ويضيء قنديلاً جديداً على سطحه */
  const LAMPS = 33;
  function planetScene(root, getState) {
    const cv = $('#tCan', root), box = $('#tTap', root);
    const c = cv.getContext('2d');
    const css = getComputedStyle(document.documentElement);
    const hero = (css.getPropertyValue('--hero') || '#1F5A4A').trim();
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    let W = 0, H = 0;
    const size = () => { W = box.clientWidth; H = box.clientHeight; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; };
    size();
    const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
    let angle = null, lastLit = -1, flashAt = 0, flashIdx = -1, burstAt = 0, raf = 0;
    const start = performance.now();
    function frame(now) {
      if (!root.isConnected) return;
      if (box.clientWidth !== W) size();
      const st = getState(), t = (now - start) / 1000;
      const per = st.target || LAMPS;
      const want = (st.count % per) * (2 * Math.PI / per);
      if (angle === null) angle = want;
      let d = want - angle; if (d < -Math.PI) d += 2 * Math.PI;
      angle += d * 0.16;
      const lit = st.target ? (st.count > 0 && st.count % st.target === 0 ? LAMPS : Math.floor((st.count % st.target) / st.target * LAMPS)) : st.count % LAMPS;
      if (lit !== lastLit) { if (lit > lastLit && lastLit >= 0) { flashIdx = lit - 1; flashAt = now; } lastLit = lit; }
      if (st.burst) { burstAt = now; st.burst = false; }
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.fillStyle = hero; c.fillRect(0, 0, W, H);
      c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 46; i++) { const a = .25 + .25 * Math.sin(t * 1.6 + i * 2.1); c.fillStyle = 'rgba(246,241,230,' + a + ')'; c.fillRect(rnd(i) * W, rnd(i + 70) * H * .72, 1.4, 1.4); }
      const R = Math.min(W * .3, H * .27), cx = W / 2, cy = H - R - 66;
      const full = lit >= LAMPS, b = burstAt ? Math.max(0, 1 - (now - burstAt) / 1600) : 0;
      const gr = R * 1.75 + b * 60;
      const g = c.createRadialGradient(cx, cy, R * .8, cx, cy, gr);
      g.addColorStop(0, 'rgba(242,217,160,' + (.1 + lit / LAMPS * .18 + b * .35) + ')'); g.addColorStop(1, 'rgba(242,217,160,0)');
      c.fillStyle = g; c.beginPath(); c.arc(cx, cy, gr, 0, 7); c.fill();
      c.save(); c.translate(cx, cy); c.rotate(-angle);
      const pg = c.createRadialGradient(-R * .3, -R * .4, R * .1, 0, 0, R);
      pg.addColorStop(0, '#F4F1E8'); pg.addColorStop(1, '#C9CFC4');
      c.fillStyle = pg; c.beginPath(); c.arc(0, 0, R, 0, 7); c.fill();
      for (let i = 0; i < LAMPS; i++) {
        c.save(); c.rotate(i * 2 * Math.PI / LAMPS); c.translate(0, -R);
        c.fillStyle = '#E4E0D3';
        if (i % 11 === 0) { c.fillRect(-11, -15, 22, 15); c.beginPath(); c.arc(0, -15, 11, Math.PI, 0); c.fill(); c.fillRect(13, -33, 4, 33); c.beginPath(); c.arc(15, -34, 3.2, 0, 7); c.fill(); }
        else if (i % 4 === 2) { c.fillRect(-8, -13, 16, 13); c.beginPath(); c.moveTo(-9.5, -13); c.lineTo(0, -21); c.lineTo(9.5, -13); c.fill(); }
        else if (i % 3 === 0) { c.beginPath(); c.moveTo(0, -28); c.lineTo(7.5, 0); c.lineTo(-7.5, 0); c.fill(); }
        const on = i < lit;
        c.strokeStyle = 'rgba(228,224,211,.8)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -7); c.stroke();
        if (on) {
          const f = i === flashIdx ? Math.max(0, 1 - (now - flashAt) / 700) : 0;
          const lr = 12 + f * 14;
          const lg = c.createRadialGradient(0, -9, 0, 0, -9, lr); lg.addColorStop(0, 'rgba(247,212,142,' + (.55 + f * .4) + ')'); lg.addColorStop(1, 'rgba(247,212,142,0)');
          c.fillStyle = lg; c.beginPath(); c.arc(0, -9, lr, 0, 7); c.fill();
          c.fillStyle = '#F7D48E'; c.beginPath(); c.arc(0, -9, 3, 0, 7); c.fill();
        } else { c.fillStyle = 'rgba(228,224,211,.45)'; c.beginPath(); c.arc(0, -9, 2.2, 0, 7); c.fill(); }
        c.restore();
      }
      c.restore();
      if (full && b > 0) { c.strokeStyle = 'rgba(242,217,160,' + b + ')'; c.lineWidth = 1.5; c.beginPath(); c.arc(cx, cy, R + (1 - b) * 90, 0, 7); c.stroke(); }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
  }
  function tasbihText() {
    const t = T.state.tasbih;
    if (t.id === 'custom') return t.custom || 'ذكر مخصص';
    const it = D.READY_ADHKAR.find(x => x.id === t.id) || D.READY_ADHKAR[0];
    return it.text;
  }

  /* التسبيح بالأنامل: رسمة يد يمنى (بطن الكف) تُضاء عُقَدها مع كل تسبيحة */
  const FINGERS = [ // [x المركز، أعلى، أسفل، العرض] من الخنصر إلى السبابة
    [88, 130, 222, 34], [126, 84, 216, 37], [165, 64, 214, 39], [204, 86, 220, 37]
  ];
  function handSvg(id, mirror) {
    const ln = 'stroke="#F3E6C8" stroke-opacity=".9" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';
    const soft = 'stroke="#F3E6C8" stroke-opacity=".35" stroke-width="1.6" fill="none" stroke-linecap="round"';
    const cap = (x, top, w, bot) => { const r = w / 2; return 'M' + x + ' ' + bot + ' V' + (top + r) + ' A' + r + ' ' + r + ' 0 0 1 ' + (x + w) + ' ' + (top + r) + ' V' + bot + ' Z'; };
    let out = '<g' + (mirror ? ' transform="translate(310,0) scale(-1,1)"' : '') + '>';
    // الإبهام: مائل إلى الخارج
    const tc = cap(-19, -104, 38, 0);
    out += '<g data-f="' + id + '4" transform="translate(238,292) rotate(38)"><path d="' + tc + '" fill="currentColor" ' + ln + '/>' +
      '<path class="seg" d="' + tc + '" fill="transparent"/><path d="M-13 -52 Q0 -48 13 -52" ' + soft + '/></g>';
    // الكف
    out += '<path d="M72 210 L222 210 C230 238 238 262 242 280 C236 306 222 322 208 328 L208 362 L102 362 L100 326 C76 300 66 256 72 210 Z" fill="currentColor"/>' +
      '<path d="M208 362 L208 328 C222 322 236 306 242 280 C238 262 230 238 222 214 M72 214 C66 256 76 300 100 326 L102 362" fill="none" ' + ln + '/>';
    out += '<path d="M84 262 C120 250 160 252 214 268" ' + soft + '/><path d="M92 296 C126 282 168 286 206 300" ' + soft + '/>';
    FINGERS.forEach((f, i) => {
      const [cx, top, bot, w] = f, x = cx - w / 2, h = bot - top, seg = h / 3, c = cap(x, top, w, bot);
      out += '<g data-f="' + id + i + '"><clipPath id="cp' + id + i + '"><path d="' + c + '"/></clipPath>' +
        '<path d="' + c + '" fill="currentColor"/><g clip-path="url(#cp' + id + i + ')">';
      for (let k = 0; k < 3; k++) out += '<rect class="seg" data-k="' + id + i + '_' + k + '" x="' + x + '" y="' + (top + k * seg) + '" width="' + w + '" height="' + (seg + .5) + '" fill="transparent"/>';
      out += '</g><path d="' + c.replace(' Z', '') + '" fill="none" ' + ln + '/>';
      for (let k = 1; k < 3; k++) out += '<path d="M' + (x + 7) + ' ' + (top + k * seg) + ' Q' + cx + ' ' + (top + k * seg + 4) + ' ' + (x + w - 7) + ' ' + (top + k * seg) + '" ' + soft.replace('.35', '.55') + '/>';
      out += '</g>';
    });
    return out + '</g>';
  }
  /** ترتيب مواضع العدّ: كل عنصر قائمة بمعرّفات القطع التي تُضاء معاً */
  function fingerOrder(mode) {
    if (mode === 'tips') {
      // من إبهام اليمنى إلى خنصرها، ثم من خنصر اليسرى إلى إبهامها
      const r = ['R4', 'R3', 'R2', 'R1', 'R0'], l = ['L0', 'L1', 'L2', 'L3', 'L4'];
      return r.concat(l).map(f => [f]);
    }
    // العُقَد: السبابة ثم الوسطى ثم البنصر ثم الخنصر، من رأس الإصبع إلى أصله
    const o = [];
    [3, 2, 1, 0].forEach(i => { for (let k = 0; k < 3; k++) o.push(['R' + i + '_' + k]); });
    return o;
  }
  function handsHtml(mode) {
    if (mode === 'tips') return '<svg class="hand" viewBox="-10 40 640 330" aria-hidden="true">' + handSvg('L', true) + '<g transform="translate(310,0)">' + handSvg('R', false) + '</g></svg>';
    return '<svg class="hand one" viewBox="40 40 290 330" aria-hidden="true">' + handSvg('R', false) + '</svg>';
  }
  function paintHands(root, mode, count) {
    const order = fingerOrder(mode), per = order.length;
    const box = $('.hand', root); if (!box) return;
    box.querySelectorAll('.seg').forEach(e => { e.setAttribute('fill', 'transparent'); e.removeAttribute('filter'); });
    box.querySelectorAll('[data-f]').forEach(g => g.classList.remove('cur'));
    const pos = count > 0 ? (count - 1) % per : -1;
    const paint = (key, col) => {
      if (key.indexOf('_') > 0) { const e = box.querySelector('[data-k="' + key + '"]'); if (e) e.setAttribute('fill', col); }
      else {
        const g = box.querySelector('[data-f="' + key + '"]'); if (!g) return;
        g.querySelectorAll('.seg').forEach(e => e.setAttribute('fill', col));
      }
    };
    for (let i = 0; i < pos; i++) order[i].forEach(k => paint(k, 'rgba(233,201,135,.32)'));
    if (pos >= 0) order[pos].forEach(k => { paint(k, '#E9C987'); const g = box.querySelector('[data-f="' + k.split('_')[0] + '"]'); if (g) g.classList.add('cur'); });
    return { pos, per, round: count > 0 ? Math.floor((count - 1) / per) + 1 : 1 };
  }

  T.register('tasbih', {
    title: 'العداد',
    render() {
      const t = T.state.tasbih;
      const chips = D.READY_ADHKAR.filter(x => !x.isCustom).map(x =>
        '<button class="chip' + (t.id === x.id ? ' on' : '') + '" data-id="' + x.id + '">' + esc(x.short) + '</button>').join('') +
        '<button class="chip' + (t.id === 'custom' ? ' on' : '') + '" data-id="custom">ذكر مخصص</button>';
      const targets = [33, 100, 1000];
      return '<div class="stack">' +
        '<div class="chips" id="tChips">' + chips + '</div>' +
        '<div class="dhikr" style="text-align:center;min-height:2em" id="tText">' + esc(tasbihText()) + '</div>' +
        '<div class="seg sm" id="tMode"><button data-m="planet" class="' + (t.mode !== 'fingers' ? 'on' : '') + '">الكوكب</button><button data-m="fingers" class="' + (t.mode === 'fingers' ? 'on' : '') + '">الأنامل</button></div>' +
        (t.mode === 'fingers'
          ? '<div class="planet hands-stage" id="tTap" role="button" aria-label="اضغط للعدّ">' +
            '<div class="pl-top"><div class="num" id="tNum">0</div><div class="pl-of" id="tOf"></div></div>' +
            handsHtml(t.fmethod === 'tips' ? 'tips' : 'joints') +
            '<div class="pl-hint" id="tToday"></div></div>' +
            '<div class="seg sm" id="tMethod"><button data-x="joints" class="' + (t.fmethod !== 'tips' ? 'on' : '') + '">عُقَد الأصابع</button><button data-x="tips" class="' + (t.fmethod === 'tips' ? 'on' : '') + '">رؤوس الأصابع</button><button data-x="help">طريقة العدّ</button></div>'
          : '<div class="planet" id="tTap" role="button" aria-label="اضغط للعدّ"><canvas id="tCan"></canvas>' +
            '<div class="pl-top"><div class="num" id="tNum">0</div><div class="pl-of" id="tOf"></div></div>' +
            '<div class="pl-hint" id="tToday"></div></div>') +
        '<div class="seg" id="tTarget">' + targets.map(n => '<button data-n="' + n + '" class="' + (t.target === n ? 'on' : '') + '">' + n + '</button>').join('') +
        '<button data-n="0" class="' + (targets.includes(t.target) ? '' : 'on') + '">∞</button></div>' +
        '<div class="row"><button class="btn grow" id="tUndo">' + ICONS.undo.replace('<svg', '<svg width="18" height="18"') + ' تراجع</button>' +
        '<button class="btn grow danger" id="tReset">' + ICONS.reset.replace('<svg', '<svg width="18" height="18"') + ' تصفير</button></div>' +
        '<p class="note small">عقد التسبيح بالأنامل هو السنة، والعدّاد وسيلة مساعدة.</p>' +
        '</div>';
    },
    mount(root) {
      const t = T.state.tasbih;
      const fingers = t.mode === 'fingers', fm = t.fmethod === 'tips' ? 'tips' : 'joints';
      const draw = () => {
        $('#tNum', root).textContent = t.count;
        const target = t.target || 0;
        $('#tOf', root).textContent = target ? 'من ' + target : 'بلا حد';
        if (fingers) {
          const st = paintHands(root, fm, t.count);
          const unit = fm === 'tips' ? 'الإصبع' : 'العقدة';
          $('#tToday', root).textContent = (t.count ? unit + ' ' + (st.pos + 1) + ' من ' + st.per + ' • الجولة ' + st.round + ' • ' : 'سبّح على أصابعك واضغط هنا • ') + 'مجموع اليوم: ' + (T.state.day.tasbih || 0);
        } else {
          $('#tToday', root).textContent = 'اضغط على الكوكب للعدّ • مجموع اليوم: ' + (T.state.day.tasbih || 0);
        }
      };
      draw();
      const fx = { burst: false };
      if (!fingers) planetScene(root, () => ({ count: t.count, target: t.target || 0, get burst() { return fx.burst; }, set burst(v) { fx.burst = v; } }));
      const help = () => T.sheet('<div class="stack"><p class="h2">التسبيح بالأنامل</p>' +
        '<div class="dcard" style="padding:12px 14px"><div class="dhikr" style="font-size:17px;line-height:1.9">«واعقدن بالأنامل، فإنهن مسؤولات مستنطقات»</div><div class="source">أبو داود 1501، والترمذي 3583، وحسّنه الألباني</div></div>' +
        '<p class="small" style="line-height:1.9;margin:0">ومعنى «مستنطقات» أن الأصابع تشهد لصاحبها يوم القيامة. وقال عبد الله بن عمرو: رأيت رسول الله ﷺ يعقد التسبيح (أبو داود 1502، والترمذي 3486)، وفي رواية: «بيمينه».</p>' +
        '<p class="sec-title" style="margin:4px 0 0">طريقتان للعدّ</p>' +
        '<p class="small" style="line-height:1.9;margin:0"><b>عُقَد الأصابع:</b> يلمس الإبهام عُقَد الأصابع الأربعة، من رأس السبابة إلى أصل الخنصر، فهي اثنتا عشرة عقدة في الجولة. وتكتمل الثلاث والثلاثون بجولتين وتسع عقد.</p>' +
        '<p class="small" style="line-height:1.9;margin:0"><b>رؤوس الأصابع:</b> تثني الأصابع واحداً بعد واحد، من إبهام اليمنى إلى إبهام اليسرى، فهي عشرة في الجولة.</p>' +
        '<p class="note small">سبّح على أصابعك، واضغط على الرسمة مع كل تسبيحة لتعرف أين وصلت. مع كل إصبع تكتمل هزة أوضح.</p>' +
        '<button class="btn primary" id="hOk">ابدأ</button></div>', (el) => { $('#hOk', el).onclick = () => T.closeSheet(); });
      $('#tMode', root).onclick = (e) => {
        const b = e.target.closest('[data-m]'); if (!b || b.dataset.m === (t.mode || 'planet')) return;
        t.mode = b.dataset.m; T.save(); T.refresh();
        if (t.mode === 'fingers' && !t.fhelpSeen) { t.fhelpSeen = true; T.save(); help(); }
      };
      const mt = $('#tMethod', root);
      if (mt) mt.onclick = (e) => {
        const b = e.target.closest('[data-x]'); if (!b) return;
        if (b.dataset.x === 'help') return help();
        if (b.dataset.x === fm) return;
        t.fmethod = b.dataset.x; T.save(); T.refresh();
      };
      $('#tChips', root).onclick = (e) => {
        const b = e.target.closest('[data-id]'); if (!b) return;
        if (b.dataset.id === 'custom') {
          T.sheet('<div class="stack"><p class="h2">ذكر مخصص</p><div class="field"><label>نص الذكر</label><textarea class="input" id="cTxt">' + esc(t.custom) + '</textarea></div>' +
            '<p class="small muted">الأفضل الالتزام بالأذكار الثابتة عن النبي ﷺ.</p><button class="btn primary" id="cSave">حفظ</button></div>', (s) => {
            $('#cSave', s).onclick = () => {
              const v = $('#cTxt', s).value.trim();
              if (!v) return;
              t.custom = v; t.id = 'custom'; t.count = 0; T.save(); T.closeSheet(); T.refresh();
            };
          });
          return;
        }
        t.id = b.dataset.id; t.count = 0; T.save(); T.refresh();
      };
      $('#tTarget', root).onclick = (e) => {
        const b = e.target.closest('[data-n]'); if (!b) return;
        t.target = +b.dataset.n; t.count = 0; T.save(); T.refresh();
      };
      $('#tTap', root).onclick = () => {
        t.count++; T.state.day.tasbih = (T.state.day.tasbih || 0) + 1;
        const hit = t.target && t.count % t.target === 0;
        let endFinger = false;
        if (fingers) { const per = fm === 'tips' ? 10 : 12; const pos = (t.count - 1) % per; endFinger = fm === 'tips' ? (pos === 4 || pos === 9) : (pos % 3 === 2); }
        if (hit) T.buzzStrong(); else if (endFinger) T.buzz(75); else T.buzzTap();
        if (hit) { T.toast('أتممت ' + t.target); fx.burst = true; }
        T.save(); draw();
      };
      $('#tUndo', root).onclick = () => {
        if (t.count > 0) { t.count--; T.state.day.tasbih = Math.max(0, (T.state.day.tasbih || 0) - 1); T.save(); draw(); }
      };
      $('#tReset', root).onclick = () => T.confirm('تصفير العدّاد؟', 'تصفير', () => { t.count = 0; T.save(); draw(); }, true);
    }
  });
})();
