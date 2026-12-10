/* ستوري اليوم: كل يوم خمس قصص جديدة بشرائح تتقلّب، واحدة من كل نوع: سيرة، تفسير، تدبّر، عمل، معنى كلمة.
   وفي المواسم تُضاف قصة سادسة في أولها: الجمعة من سورة الكهف، ورمضان من آيات الصيام، والعشر من ذي الحجة من آيات الحج.
   المصادر: أسئلة السيرة الموثّقة في التطبيق، والتفسير الميسّر (مجمع الملك فهد)،
   وكتاب «تدبّر وعمل» (مركز تدبّر) بوقفاته المنقولة عن كتب التفسير مع مواضعها ومعاني كلماته.
   استُبعد من وقفات التدبّر والعمل كل ما فيه رواية أو أثر لا نستطيع التحقق من صحته. */
(function () {
  'use strict';
  const { $, esc, ICONS } = T;
  const TYPES = ['sira', 'taf', 'tad', 'amal', 'word'];
  const INFO = {
    sira: { name: 'من السيرة', icon: 'mosque' },
    taf: { name: 'تفسير', icon: 'book' },
    tad: { name: 'تدبّر', icon: 'compass' },
    amal: { name: 'عمل اليوم', icon: 'sprout' },
    word: { name: 'معنى كلمة', icon: 'search' }
  };
  const SEASON_NAME = { fri: 'قصة الجمعة • من سورة الكهف', ram: 'من نفحات رمضان', dhj: 'من أيام العشر' };
  const SURAHS = 'الفاتحة البقرة آل_عمران النساء المائدة الأنعام الأعراف الأنفال التوبة يونس هود يوسف الرعد إبراهيم الحجر النحل الإسراء الكهف مريم طه الأنبياء الحج المؤمنون النور الفرقان الشعراء النمل القصص العنكبوت الروم لقمان السجدة الأحزاب سبأ فاطر يس الصافات ص الزمر غافر فصلت الشورى الزخرف الدخان الجاثية الأحقاف محمد الفتح الحجرات ق الذاريات الطور النجم القمر الرحمن الواقعة الحديد المجادلة الحشر الممتحنة الصف الجمعة المنافقون التغابن الطلاق التحريم الملك القلم الحاقة المعارج نوح الجن المزمل المدثر القيامة الإنسان المرسلات النبأ النازعات عبس التكوير الانفطار المطففين الانشقاق البروج الطارق الأعلى الغاشية الفجر البلد الشمس الليل الضحى الشرح التين العلق القدر البينة الزلزلة العاديات القارعة التكاثر العصر الهمزة الفيل قريش الماعون الكوثر الكافرون النصر المسد الإخلاص الفلق الناس'.split(' ').map(s => s.replace('_', ' '));
  const AR = (n) => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);

  // اليوم الأول للستوري؛ كل الأصدقاء يرون قصة اليوم نفسها
  const EPOCH = new Date(2026, 11, 3);
  const dateOf = (n) => { const d = new Date(EPOCH); d.setDate(d.getDate() + n); return d; };
  const dayNo = (d) => { d = d || new Date(); return Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - EPOCH) / 864e5); };
  const ST = () => (T.state.stories = T.state.stories || { seen: {} });

  // ———— تحميل البيانات ————
  const CACHE = {}, WAIT = {};
  T.storyChunk = (key, n, arr) => { CACHE[key + n] = arr; (WAIT[key + n] || []).forEach(f => f(arr)); delete WAIT[key + n]; };
  function addScript(src, onerr) {
    const sc = document.createElement('script'); sc.src = src; if (onerr) sc.onerror = onerr; document.body.appendChild(sc);
  }
  function loadChunk(key, n, cb) {
    const id = key + n;
    if (CACHE[id]) return cb(CACHE[id]);
    if (WAIT[id]) { WAIT[id].push(cb); return; }
    WAIT[id] = [cb];
    addScript('stories/' + key + '-' + n + '.js', () => { const w = WAIT[id] || []; delete WAIT[id]; w.forEach(f => f(null)); });
  }
  // المواسم وأعداد القصص (ملف صغير يُحمّل مع التطبيق)
  (function () {
    const sc = document.createElement('script'); sc.src = 'stories/season.js';
    sc.onload = () => { try { if (T.current().name === 'home') T.refresh(); } catch (_) {} };
    document.body.appendChild(sc);
  })();
  const COUNT = (k) => (T.STORY_COUNT || { taf: 6236, tad: 3985, amal: 1570, word: 2794 })[k];
  function needQuran(cb) {
    if (window.QURAN) return cb();
    if (T.ensureQuran) T.ensureQuran();
    let n = 0; const w = setInterval(() => { if (window.QURAN || ++n > 60) { clearInterval(w); cb(); } }, 150);
  }

  let siraOrder = null;
  function siraList() {
    if (siraOrder) return siraOrder;
    const a = (T.QUIZ || []).slice();
    let s = 1447;
    const r = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return (siraOrder = a);
  }
  const chName = (ch) => ((T.QUIZ_CHAPTERS || []).find(c => c[0] === ch) || [, ''])[1];

  /** معرّف القصة: «اليوم:النوع»، مثل 7:taf، و7:season لقصة الموسم */
  const sid = (n, slot) => n + ':' + slot;
  const dayOf = (id) => parseInt(String(id), 10);
  /** موسم اليوم n إن وُجد */
  function seasonOf(n) {
    const S = T.STORY_SEASON; if (!S) return null;
    const d = dateOf(n), h = T.hijri(d);
    if (d.getDay() === 5 && S.fri.length) { const it = S.fri[Math.floor((n + 7000) / 7) % S.fri.length]; return { type: it[0], idx: it[1], season: 'fri' }; }
    if (h.month === 9 && S.ram.length) { const it = S.ram[(h.day - 1 + h.year) % S.ram.length]; return { type: it[0], idx: it[1], season: 'ram' }; }
    if (h.month === 12 && h.day <= 13 && S.dhj.length) { const it = S.dhj[(h.day - 1 + h.year * 13) % S.dhj.length]; return { type: it[0], idx: it[1], season: 'dhj' }; }
    return null;
  }
  /** قصص اليوم n بالترتيب: قصة الموسم (إن وُجدت) ثم واحدة من كل نوع، وكلها تتجدّد كل يوم */
  function dayIds(n) { return (seasonOf(n) ? [sid(n, 'season')] : []).concat(TYPES.map(t => sid(n, t))); }
  /** ماذا تعرض القصة: النوع والفهرس والموسم */
  function plan(id) {
    const n = dayOf(id), slot = String(id).split(':')[1];
    if (slot === 'season') return seasonOf(n) || { type: 'taf', idx: Math.max(0, n) % COUNT('taf') };
    const type = TYPES.includes(slot) ? slot : 'taf';
    // كل نوع يتقدّم قصةً كل يوم، بإزاحة مختلفة حتى لا تتشابه الأيام
    const k = Math.max(0, n) + 30;
    return { type, idx: type === 'sira' ? k : k % COUNT(type) };
  }

  function paginate(text, max) {
    const out = []; let cur = '';
    text.split(/(?<=[.؛!؟])\s+/).forEach(s => {
      if (cur && (cur + ' ' + s).length > max) { out.push(cur); cur = s; } else cur = cur ? cur + ' ' + s : s;
    });
    if (cur) out.push(cur);
    return out.flatMap(p => {
      if (p.length <= max * 1.35) return [p];
      const parts = []; let c = '';
      p.split(/(?<=،)\s+/).forEach(s => { if (c && (c + ' ' + s).length > max) { parts.push(c); c = s; } else c = c ? c + ' ' + s : s; });
      if (c) parts.push(c);
      return parts;
    });
  }
  const ayRef = (s, a1, a2) => 'سورة ' + SURAHS[s - 1] + ' • ' + (a2 && a2 !== a1 ? 'الآيات ' + AR(a1) + '–' + AR(a2) : 'الآية ' + AR(a1));
  // رقم الآية داخل الاقتباس يُرسم بعلامة نهاية الآية في خط المصحف
  const qfix = (q) => esc(q).replace(/\s*\(\s*([٠-٩0-9]+)\s*\)\s*/g, (m, d) => ' \u06DD' + d + ' ');
  const range = (s, a1, a2) => { const r = []; for (let a = a1; a <= (a2 || a1); a++) r.push([s, a]); return r; };

  /** يبني القصة: {type, ref, slides:[{html, audio?, quiz?}], open} */
  function build(n, cb) {
    const P = plan(n), type = P.type;
    const done = (st) => { if (st) { st.type = type; st.season = P.season; } cb(st); };
    if (type === 'sira') {
      const L = siraList();
      if (!L.length) return done(null);
      const q = L[P.idx % L.length];
      const order = [0, 1, 2, 3].sort((x, y) => ((x * 7 + P.idx) % 4) - ((y * 7 + P.idx) % 4));
      return done({
        ref: chName(q.ch),
        slides: [
          { html: '<div class="sty-kicker">هل تعلم؟</div><div class="sty-big sm">' + esc(q.q) + '</div><div class="sty-opts">' + order.map(k => '<button class="sty-opt" data-k="' + k + '">' + esc(q.o[k]) + '</button>').join('') + '</div>', quiz: true },
          { html: '<div class="sty-kicker">الجواب: ' + esc(q.o[0]) + '</div><div class="sty-text">' + esc(q.ex) + '</div><div class="sty-src">' + esc(q.src) + '</div>' }
        ],
        open: null
      });
    }
    const i = P.idx;
    loadChunk(type, Math.floor(i / 100), (arr) => {
      if (!arr) return done(null);
      const e = arr[i % 100];
      if (type === 'taf') {
        const [s, a, txt, intro] = e;
        needQuran(() => {
          const ayah = window.QURAN ? window.QURAN.s[s - 1][a - 1] : '';
          const slides = [];
          if (intro) slides.push({ html: '<div class="sty-kicker">سورة ' + esc(SURAHS[s - 1]) + '</div><div class="sty-text">' + esc(intro.n) + '</div>' +
            (intro.m && intro.m.length ? '<div class="sty-kicker" style="margin-top:18px">من مقاصدها</div>' + intro.m.map(m => '<div class="sty-text sm">• ' + esc(m) + '</div>').join('') : '') });
          if (ayah) slides.push({ html: '<div class="sty-ayah">﴿' + esc(ayah) + '﴾</div>', audio: [[s, a]] });
          const pages = paginate(txt, 340);
          pages.forEach((p, j) => slides.push({ html: '<div class="sty-text">' + esc(p) + '</div>' + (j === pages.length - 1 ? '<div class="sty-src">التفسير الميسّر</div>' : '') }));
          done({ ref: ayRef(s, a), slides, open: [s, a] });
        });
        return;
      }
      if (type === 'tad') {
        const [s, a1, a2, q, body, src, ask] = e;
        const slides = [{ html: '<div class="sty-q">' + qfix(q) + '</div>', audio: range(s, a1, a2) }];
        const pages = paginate(body, 360);
        pages.forEach((p, j) => slides.push({ html: '<div class="sty-text">' + esc(p) + '</div>' + (j === pages.length - 1 && src ? '<div class="sty-src">' + esc(src) + '</div>' : '') }));
        if (ask) slides.push({ html: '<div class="sty-kicker">تأمّل</div><div class="sty-big">' + esc(ask) + '</div>' });
        return done({ ref: ayRef(s, a1, a2), slides, open: [s, a1], book: 'من كتاب «تدبّر وعمل»' });
      }
      if (type === 'amal') {
        const [s, a1, a2, q, body] = e;
        return done({
          ref: ayRef(s, a1, a2),
          slides: [{ html: '<div class="sty-q">' + qfix(q) + '</div>', audio: range(s, a1, a2) },
            { html: '<div class="sty-kicker">طبّق اليوم</div><div class="sty-big">' + esc(body) + '</div>' }],
          open: [s, a1], book: 'من كتاب «تدبّر وعمل»'
        });
      }
      // معنى كلمة
      const [s, a, w, mean] = e;
      needQuran(() => {
        const ayah = window.QURAN ? window.QURAN.s[s - 1][a - 1] : '';
        done({
          ref: ayRef(s, a),
          slides: [{ html: '<div class="sty-word">' + esc(w) + '</div>' + (ayah ? '<div class="sty-ayah sm">﴿' + esc(ayah) + '﴾</div>' : ''), audio: [[s, a]] },
            { html: '<div class="sty-word sm">' + esc(w) + '</div><div class="sty-kicker">معناها</div><div class="sty-big">' + esc(mean) + '</div>' }],
          open: [s, a], book: 'من كتاب «تدبّر وعمل»'
        });
      });
    });
  }

  // ———— التلاوة ————
  const AU = { el: null, list: [], i: 0, onEnd: null, fail: null };
  const muted = () => !!ST().mute;
  function audioStop() {
    AU.onEnd = null; AU.fail = null;
    if (AU.el) { try { AU.el.pause(); AU.el.removeAttribute('src'); AU.el.load(); } catch (_) {} }
  }
  function failNow() { if (AU.fail) { const f = AU.fail; AU.fail = null; AU.onEnd = null; f(); } }
  function audioPlay(list, onEnd, onFail) {
    if (!T.ayahAudioSrc) return onFail();
    if (!AU.el) {
      AU.el = new Audio();
      AU.el.addEventListener('ended', () => {
        if (!AU.onEnd) return;
        AU.i++;
        if (AU.i < AU.list.length) { AU.el.src = T.ayahAudioSrc(...AU.list[AU.i]); AU.el.play().catch(() => {}); }
        else { const f = AU.onEnd; AU.onEnd = null; AU.fail = null; f(); }
      });
      AU.el.addEventListener('error', () => { if (AU.el.getAttribute('src')) failNow(); });
      AU.el.addEventListener('timeupdate', () => { if (V && V.audioOn) audioBar(); });
    }
    if (T.quranStop) T.quranStop();
    T.native.call('radioStop');
    AU.list = list; AU.i = 0; AU.onEnd = onEnd; AU.fail = onFail;
    AU.el.src = T.ayahAudioSrc(...list[0]);
    const pr = AU.el.play(); if (pr && pr.catch) pr.catch(failNow);
    // إن لم تبدأ التلاوة خلال ثماني ثوانٍ (اتصال ضعيف) نكمل بالمؤقت العادي
    clearTimeout(AU.guard);
    AU.guard = setTimeout(() => { if (AU.fail && AU.el.currentTime < 0.2) { audioStop(); onFail(); } }, 8000);
  }
  function audioBar() {
    const bar = V.el.querySelectorAll('.sty-bars i')[V.i].firstChild;
    const d = AU.el.duration || 0, t = AU.el.currentTime || 0;
    const frac = (AU.i + (d ? t / d : 0)) / AU.list.length;
    bar.style.transition = 'none'; bar.style.width = Math.min(100, frac * 100) + '%';
  }

  // ———— العارض ————
  let V = null;
  function close() {
    if (!V) return;
    clearTimeout(V.timer); clearTimeout(AU.guard); audioStop();
    const el = V.el; V = null;
    el.classList.add('out');
    setTimeout(() => el.remove(), 220);
    document.removeEventListener('keydown', onKey);
    if (T.current().name === 'home') T.refresh();
  }
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  const durFor = (html) => { const n = html.replace(/<[^>]+>/g, '').length; return Math.max(6000, Math.min(22000, 2500 + n * 60)); };

  function show(i) {
    if (!V) return;
    const st = V.story;
    clearTimeout(V.timer); clearTimeout(AU.guard); audioStop(); V.audioOn = false; V.dur = 0;
    if (i < 0) { const L = dayIds(dayOf(V.n)), j = L.indexOf(V.n); if (j > 0) openDay(L[j - 1], true); return; }
    if (i >= st.slides.length) { const L = dayIds(dayOf(V.n)), j = L.indexOf(V.n); if (j >= 0 && j < L.length - 1) openDay(L[j + 1]); else close(); return; }
    V.i = i;
    const sl = st.slides[i];
    $('.sty-body', V.el).innerHTML = '<div class="sty-slide">' + sl.html + '</div>';
    const last = i === st.slides.length - 1;
    $('.sty-foot', V.el).innerHTML = last ?
      ((st.open ? '<button class="sty-btn" data-sa="open">' + ICONS.book.replace('<svg', '<svg width="17" height="17"') + ' افتح في المصحف</button>' : '') +
        (dayOf(V.n) > dayNo() - 60 && dayOf(V.n) > 0 ? '<button class="sty-btn ghost" data-sa="prev">قصص الأمس</button>' : '')) : '';
    V.el.querySelectorAll('.sty-bars i').forEach((b, j) => { b.firstChild.style.transition = 'none'; b.firstChild.style.width = j < i ? '100%' : '0%'; });
    V.paused = false; V.el.classList.remove('paused');
    V.waitQuiz = !!sl.quiz;
    if (sl.quiz) return; // ينتظر اختيار الجواب
    if (sl.audio && !muted()) {
      V.audioOn = true;
      audioPlay(sl.audio,
        () => { if (V && V.i === i) { V.audioOn = false; V.timer = setTimeout(() => show(i + 1), 700); } },
        () => { if (V && V.i === i) { V.audioOn = false; startTimer(sl.html); } });
      return;
    }
    startTimer(sl.html);
  }
  function startTimer(html) { V.dur = durFor(html); V.left = V.dur; tick(); }
  function tick() {
    if (!V) return;
    clearTimeout(V.timer);
    const bar = V.el.querySelectorAll('.sty-bars i')[V.i].firstChild;
    bar.style.transition = 'none'; bar.style.width = ((V.dur - V.left) / V.dur * 100) + '%';
    void bar.offsetWidth;
    bar.style.transition = 'width ' + V.left + 'ms linear'; bar.style.width = '100%';
    V.t0 = performance.now();
    V.timer = setTimeout(() => show(V.i + 1), V.left);
  }
  function pause() {
    if (!V || V.paused) return;
    V.paused = true; V.el.classList.add('paused');
    if (V.audioOn) { if (AU.el) AU.el.pause(); return; }
    if (!V.dur) return;
    clearTimeout(V.timer);
    V.left = Math.max(300, V.left - (performance.now() - V.t0));
    const bar = V.el.querySelectorAll('.sty-bars i')[V.i].firstChild;
    const w = getComputedStyle(bar).width; bar.style.transition = 'none'; bar.style.width = w;
  }
  function resume() {
    if (!V || !V.paused) return;
    V.paused = false; V.el.classList.remove('paused');
    if (V.audioOn) { if (AU.el) AU.el.play().catch(() => {}); return; }
    if (!V.dur) return;
    tick();
  }
  function answer(btn) {
    if (!V || !V.waitQuiz) return;
    const k = +btn.dataset.k;
    V.el.querySelectorAll('.sty-opt').forEach(b => { b.disabled = true; if (+b.dataset.k === 0) b.classList.add('ok'); });
    if (k !== 0) { btn.classList.add('no'); T.buzzStrong(); } else T.buzzTap();
    V.waitQuiz = false;
    V.dur = 2600; V.left = 2600; tick();
  }

  function frame(n, story) {
    const inf = INFO[story.type];
    const dn = dayOf(n), day = dn === dayNo() ? 'اليوم' : dn === dayNo() - 1 ? 'أمس' : dayLabel(dn);
    const hasAudio = story.slides.some(s => s.audio);
    return '<div class="sty-bars">' + story.slides.map(() => '<i><b></b></i>').join('') + '</div>' +
      '<div class="sty-head"><span class="sty-av t-' + story.type + '">' + ICONS[inf.icon] + '</span><span class="grow"><b>' + inf.name + '</b><span>' + esc(story.ref || '') + ' • ' + day + '</span></span>' +
      (hasAudio ? '<button class="sty-mute' + (muted() ? ' off' : '') + '" aria-label="التلاوة">' + ICONS.headphones.replace('<svg', '<svg width="20" height="20"') + '</button>' : '') +
      '<button class="sty-x" aria-label="إغلاق"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
      (story.season ? '<div class="sty-season">' + SEASON_NAME[story.season] + '</div>' : '') +
      '<div class="sty-body"></div>' +
      (story.book ? '<div class="sty-book">' + esc(story.book) + '</div>' : '') +
      '<div class="sty-foot"></div>';
  }
  function dayLabel(n) {
    const d = dateOf(n);
    return d.toLocaleDateString('ar', { weekday: 'long' }) + ' ' + AR(d.getDate()) + '/' + AR(d.getMonth() + 1);
  }

  function openDay(n, fromEnd) {
    build(n, (story) => {
      if (!story) { T.toast('تعذّر فتح القصة'); return; }
      ST().seen[n] = 1; T.save();
      let el = V && V.el;
      if (!el) {
        el = document.createElement('div');
        document.body.appendChild(el);
        bind(el);
        document.addEventListener('keydown', onKey);
      } else { clearTimeout(V.timer); audioStop(); }
      el.className = 'sty t-' + story.type;
      el.innerHTML = frame(n, story);
      V = { el, story, n, i: 0, timer: 0 };
      show(fromEnd ? story.slides.length - 1 : 0);
    });
  }
  T.openStory = (id) => openDay(id == null ? dayIds(dayNo())[0] : id);

  function bind(el) {
    let x0 = 0, y0 = 0, held = false, hold = 0;
    el.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      x0 = e.clientX; y0 = e.clientY; held = false;
      hold = setTimeout(() => { held = true; pause(); }, 260);
    });
    el.addEventListener('pointerup', (e) => {
      clearTimeout(hold);
      if (e.target.closest('button')) return;
      if (held) { resume(); return; }
      if (!V) return;
      const dy = e.clientY - y0, dx = e.clientX - x0;
      if (dy > 90 && Math.abs(dx) < 80) { close(); return; }
      if (Math.abs(dx) > 70) { if (dx > 0) show(V.i + 1); else show(V.i - 1); return; }
      const next = e.clientX < window.innerWidth * 0.62;
      if (next && V.waitQuiz) return; // يختار الجواب أولاً
      if (next) show(V.i + 1); else show(V.i - 1);
    });
    el.addEventListener('pointercancel', () => { clearTimeout(hold); if (held) resume(); });
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b || !V) return;
      if (b.classList.contains('sty-x')) { close(); return; }
      if (b.classList.contains('sty-opt')) { answer(b); return; }
      if (b.classList.contains('sty-mute')) {
        ST().mute = !ST().mute; T.save(); b.classList.toggle('off', muted());
        T.toast(muted() ? 'أُوقفت التلاوة في القصص' : 'تُقرأ الآيات بصوت القارئ');
        if (V.story.slides[V.i].audio) show(V.i);
        return;
      }
      const a = b.dataset.sa;
      if (a === 'open') { const [s, ay] = V.story.open; close(); T.openAyah(s, ay); }
      else if (a === 'prev') openDay(dayIds(dayOf(V.n) - 1)[0]);
    });
  }

  // ———— بطاقة الرئيسية ————
  T.storyCardHtml = function () {
    const today = dayNo(), seen = ST().seen;
    // قصص اليوم، وغير المشاهدة أولاً كما في الستوري المعتاد
    const ids = dayIds(today), order = ids.filter(id => !seen[id]).concat(ids.filter(id => seen[id]));
    let h = '';
    order.forEach(id => {
      const p = plan(id), inf = INFO[p.type];
      const name = p.season === 'fri' ? 'الجمعة' : p.season === 'ram' ? 'رمضان' : p.season === 'dhj' ? 'العشر' : inf.name;
      h += '<button class="sty-ring' + (seen[id] ? ' seen' : ' today') + '" data-story="' + id + '"><span class="sty-av t-' + p.type + '">' + ICONS[inf.icon] + '</span><b>' + name + '</b></button>';
    });
    if (today > 0) h += '<button class="sty-ring seen sty-past" data-story="' + dayIds(today - 1)[0] + '"><span class="sty-av">' + ICONS.calendar + '</span><b>قصص الأمس</b></button>';
    const left = ids.filter(id => !seen[id]).length;
    return '<section class="card sty-card"><div class="lbl">ستوري اليوم' + (left ? ' <span class="sty-left">' + AR(left) + ' جديدة</span>' : '') + '</div><div class="sty-row">' + h + '</div></section>';
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-story]'); if (!b) return;
    openDay(b.dataset.story);
  });
})();
