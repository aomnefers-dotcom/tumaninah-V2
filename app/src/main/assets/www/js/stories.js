/* ستوري اليوم: كل يوم قصة قصيرة بشرائح تتقلّب، يتناوب نوعها: سيرة، تفسير، تدبّر، عمل.
   المصادر: أسئلة السيرة الموثّقة في التطبيق، والتفسير الميسّر (مجمع الملك فهد)،
   وكتاب «تدبّر وعمل» (مركز تدبّر) بوقفاته المنقولة عن كتب التفسير مع مواضعها.
   استُبعد من وقفات التدبّر والعمل كل ما فيه رواية أو أثر لا نستطيع التحقق من صحته. */
(function () {
  'use strict';
  const { $, esc, ICONS } = T;
  const TYPES = ['sira', 'taf', 'tad', 'amal'];
  const INFO = {
    sira: { name: 'من السيرة', icon: 'mosque' },
    taf: { name: 'تفسير', icon: 'book' },
    tad: { name: 'تدبّر', icon: 'compass' },
    amal: { name: 'عمل اليوم', icon: 'sprout' }
  };
  const COUNT = { taf: 6236, tad: 3996, amal: 1605 };
  const SURAHS = 'الفاتحة البقرة آل_عمران النساء المائدة الأنعام الأعراف الأنفال التوبة يونس هود يوسف الرعد إبراهيم الحجر النحل الإسراء الكهف مريم طه الأنبياء الحج المؤمنون النور الفرقان الشعراء النمل القصص العنكبوت الروم لقمان السجدة الأحزاب سبأ فاطر يس الصافات ص الزمر غافر فصلت الشورى الزخرف الدخان الجاثية الأحقاف محمد الفتح الحجرات ق الذاريات الطور النجم القمر الرحمن الواقعة الحديد المجادلة الحشر الممتحنة الصف الجمعة المنافقون التغابن الطلاق التحريم الملك القلم الحاقة المعارج نوح الجن المزمل المدثر القيامة الإنسان المرسلات النبأ النازعات عبس التكوير الانفطار المطففين الانشقاق البروج الطارق الأعلى الغاشية الفجر البلد الشمس الليل الضحى الشرح التين العلق القدر البينة الزلزلة العاديات القارعة التكاثر العصر الهمزة الفيل قريش الماعون الكوثر الكافرون النصر المسد الإخلاص الفلق الناس'.split(' ').map(s => s.replace('_', ' '));
  const AR = (n) => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);

  // اليوم الأول للستوري؛ كل الأصدقاء يرون قصة اليوم نفسها
  const EPOCH = new Date(2026, 11, 3);
  const dayNo = (d) => { d = d || new Date(); return Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - EPOCH) / 864e5); };
  const ST = () => (T.state.stories = T.state.stories || { seen: {} });

  // ———— تحميل البيانات على دفعات ————
  const CACHE = {}, WAIT = {};
  T.storyChunk = (key, n, arr) => { CACHE[key + n] = arr; (WAIT[key + n] || []).forEach(f => f(arr)); delete WAIT[key + n]; };
  function loadChunk(key, n, cb) {
    const id = key + n;
    if (CACHE[id]) return cb(CACHE[id]);
    if (WAIT[id]) { WAIT[id].push(cb); return; }
    WAIT[id] = [cb];
    const sc = document.createElement('script');
    sc.src = 'stories/' + key + '-' + n + '.js';
    sc.onerror = () => { const w = WAIT[id] || []; delete WAIT[id]; w.forEach(f => f(null)); };
    document.body.appendChild(sc);
  }
  function needQuran(cb) {
    if (window.QURAN) return cb();
    if (T.ensureQuran) T.ensureQuran();
    let n = 0; const w = setInterval(() => { if (window.QURAN || ++n > 60) { clearInterval(w); cb(); } }, 150);
  }

  // ترتيب ثابت لأسئلة السيرة (خلط بمفتاح ثابت)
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

  function typeOf(n) { return TYPES[((n % 4) + 4) % 4]; }
  function idxOf(n) { return Math.floor(n / 4); }

  /** يقسّم نصاً طويلاً إلى شرائح على حدود الجمل */
  function paginate(text, max) {
    const out = []; let cur = '';
    text.split(/(?<=[.؛!؟])\s+/).forEach(s => {
      if (cur && (cur + ' ' + s).length > max) { out.push(cur); cur = s; } else cur = cur ? cur + ' ' + s : s;
    });
    if (cur) out.push(cur);
    // جملة أطول من الحد تُقسم على الفواصل
    return out.flatMap(p => {
      if (p.length <= max * 1.35) return [p];
      const parts = []; let c = '';
      p.split(/(?<=،)\s+/).forEach(s => { if (c && (c + ' ' + s).length > max) { parts.push(c); c = s; } else c = c ? c + ' ' + s : s; });
      if (c) parts.push(c);
      return parts;
    });
  }

  const ref = (s, a) => 'سورة ' + SURAHS[s - 1] + ' • الآية ' + AR(a);
  const quoteHtml = (t) => '<div class="sty-q">' + esc(t) + '</div>';

  /** يبني القصة: {type, title, ref, slides:[html], open:[s,a]|null} */
  function build(n, cb) {
    const type = typeOf(n), k = idxOf(n);
    if (type === 'sira') {
      const L = siraList();
      if (!L.length) return cb(null);
      const q = L[k % L.length];
      return cb({
        type, ref: chName(q.ch),
        slides: [
          '<div class="sty-kicker">هل تعلم؟</div><div class="sty-big">' + esc(q.q) + '</div><div class="sty-hint">المس الشاشة لترى الجواب</div>',
          '<div class="sty-kicker">الجواب</div><div class="sty-big gold">' + esc(q.o[0]) + '</div>',
          '<div class="sty-text">' + esc(q.ex) + '</div><div class="sty-src">' + esc(q.src) + '</div>'
        ],
        open: null
      });
    }
    const cnt = COUNT[type], i = k % cnt;
    loadChunk(type, Math.floor(i / 100), (arr) => {
      if (!arr) return cb(null);
      const e = arr[i % 100];
      if (type === 'taf') {
        const [s, a, txt, intro] = e;
        needQuran(() => {
          const ayah = window.QURAN ? window.QURAN.s[s - 1][a - 1] : '';
          const slides = [];
          if (intro) slides.push('<div class="sty-kicker">سورة ' + esc(SURAHS[s - 1]) + '</div><div class="sty-text">' + esc(intro.n) + '</div>' +
            (intro.m && intro.m.length ? '<div class="sty-kicker" style="margin-top:18px">من مقاصدها</div>' + intro.m.map(m => '<div class="sty-text sm">• ' + esc(m) + '</div>').join('') : ''));
          if (ayah) slides.push('<div class="sty-ayah">﴿' + esc(ayah) + '﴾</div>');
          paginate(txt, 340).forEach(p => slides.push('<div class="sty-text">' + esc(p) + '</div>'));
          slides[slides.length - 1] += '<div class="sty-src">التفسير الميسّر</div>';
          cb({ type, ref: ref(s, a), slides, open: [s, a] });
        });
        return;
      }
      if (type === 'tad') {
        const [s, a, q, body, src, ask] = e;
        const slides = [quoteHtml(q)];
        const pages = paginate(body, 360);
        pages.forEach((p, j) => slides.push('<div class="sty-text">' + esc(p) + '</div>' + (j === pages.length - 1 && src ? '<div class="sty-src">' + esc(src) + '</div>' : '')));
        if (ask) slides.push('<div class="sty-kicker">تأمّل</div><div class="sty-big">' + esc(ask) + '</div>');
        return cb({ type, ref: 'سورة ' + SURAHS[s - 1], slides, open: [s, a], book: 'من كتاب «تدبّر وعمل»' });
      }
      // عمل
      const [s, a, q, body] = e;
      const slides = [];
      if (q) slides.push(quoteHtml(q));
      slides.push('<div class="sty-kicker">طبّق اليوم</div><div class="sty-big">' + esc(body) + '</div>');
      cb({ type, ref: 'سورة ' + SURAHS[s - 1], slides, open: [s, a], book: 'من كتاب «تدبّر وعمل»' });
    });
  }

  // ———— العارض ————
  let V = null;
  function close() {
    if (!V) return;
    clearTimeout(V.timer); cancelAnimationFrame(V.raf);
    const el = V.el; V = null;
    el.classList.add('out');
    setTimeout(() => el.remove(), 220);
    document.removeEventListener('keydown', onKey);
    if (T.current().name === 'home') T.refresh();
  }
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  function durFor(html) {
    const n = html.replace(/<[^>]+>/g, '').length;
    return Math.max(6000, Math.min(22000, 2500 + n * 60));
  }
  function show(i) {
    if (!V) return;
    const st = V.story;
    if (i < 0) { if (V.n > dayNo() - 60) { openDay(V.n - 1, true); } return; }
    if (i >= st.slides.length) { if (V.n < dayNo()) openDay(V.n + 1); else close(); return; }
    V.i = i;
    const body = $('.sty-body', V.el);
    body.innerHTML = '<div class="sty-slide">' + st.slides[i] + '</div>';
    const last = i === st.slides.length - 1;
    $('.sty-foot', V.el).innerHTML = last ?
      ((st.open ? '<button class="sty-btn" data-sa="open">' + ICONS.book.replace('<svg', '<svg width="17" height="17"') + ' افتح في المصحف</button>' : '') +
        (V.n > dayNo() - 60 ? '<button class="sty-btn ghost" data-sa="prev">قصة الأمس</button>' : '')) : '';
    const bars = V.el.querySelectorAll('.sty-bars i');
    bars.forEach((b, j) => { b.firstChild.style.transition = 'none'; b.firstChild.style.width = j < i ? '100%' : '0%'; });
    V.dur = durFor(st.slides[i]); V.left = V.dur; V.t0 = performance.now(); V.paused = false;
    tick();
  }
  function tick() {
    if (!V) return;
    clearTimeout(V.timer);
    const bar = V.el.querySelectorAll('.sty-bars i')[V.i].firstChild;
    const done = (V.dur - V.left) / V.dur * 100;
    bar.style.transition = 'none'; bar.style.width = done + '%';
    void bar.offsetWidth;
    bar.style.transition = 'width ' + V.left + 'ms linear'; bar.style.width = '100%';
    V.t0 = performance.now();
    V.timer = setTimeout(() => show(V.i + 1), V.left);
  }
  function pause() {
    if (!V || V.paused) return;
    V.paused = true; clearTimeout(V.timer);
    V.left = Math.max(300, V.left - (performance.now() - V.t0));
    const bar = V.el.querySelectorAll('.sty-bars i')[V.i].firstChild;
    const w = getComputedStyle(bar).width; bar.style.transition = 'none'; bar.style.width = w;
    V.el.classList.add('paused');
  }
  function resume() { if (!V || !V.paused) return; V.paused = false; V.el.classList.remove('paused'); tick(); }

  function frame(n, story) {
    const inf = INFO[story.type];
    const day = n === dayNo() ? 'اليوم' : n === dayNo() - 1 ? 'أمس' : dayLabel(n);
    return '<div class="sty-bars">' + story.slides.map(() => '<i><b></b></i>').join('') + '</div>' +
      '<div class="sty-head"><span class="sty-av t-' + story.type + '">' + ICONS[inf.icon] + '</span><span class="grow"><b>' + inf.name + '</b><span>' + esc(story.ref || '') + ' • ' + day + '</span></span>' +
      '<button class="sty-x" aria-label="إغلاق"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
      '<div class="sty-body"></div>' +
      (story.book ? '<div class="sty-book">' + esc(story.book) + '</div>' : '') +
      '<div class="sty-foot"></div>';
  }
  function dayLabel(n) {
    const d = new Date(EPOCH); d.setDate(d.getDate() + n);
    return d.toLocaleDateString('ar', { weekday: 'long' }) + ' ' + AR(d.getDate()) + '/' + AR(d.getMonth() + 1);
  }

  function openDay(n, fromEnd) {
    build(n, (story) => {
      if (!story) { T.toast('تعذّر فتح القصة'); return; }
      ST().seen[n] = 1; T.save();
      let el = V && V.el;
      if (!el) {
        el = document.createElement('div');
        el.className = 'sty';
        document.body.appendChild(el);
        bind(el);
        document.addEventListener('keydown', onKey);
      } else { clearTimeout(V.timer); }
      el.className = 'sty t-' + story.type;
      el.innerHTML = frame(n, story);
      V = { el, story, n, i: 0, timer: 0 };
      show(fromEnd ? story.slides.length - 1 : 0);
    });
  }
  T.openStory = (n) => openDay(n == null ? dayNo() : n);

  function bind(el) {
    let x0 = 0, y0 = 0, t0 = 0, held = false, hold = 0;
    el.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      x0 = e.clientX; y0 = e.clientY; t0 = Date.now(); held = false;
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
      // اللمس على اليسار للتالي (اتجاه عربي)، وعلى اليمين للسابق
      if (e.clientX < window.innerWidth * 0.62) show(V.i + 1); else show(V.i - 1);
    });
    el.addEventListener('pointercancel', () => { clearTimeout(hold); if (held) resume(); });
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b || !V) return;
      if (b.classList.contains('sty-x')) { close(); return; }
      const a = b.dataset.sa;
      if (a === 'open') { const [s, ay] = V.story.open; close(); T.openAyah(s, ay); }
      else if (a === 'prev') openDay(V.n - 1);
    });
  }

  // ———— بطاقة الرئيسية ————
  T.storyCardHtml = function () {
    const today = dayNo(), seen = ST().seen;
    let h = '';
    for (let n = today; n > today - 7 && n >= 0; n--) {
      const t = typeOf(n), inf = INFO[t];
      const lbl = n === today ? 'اليوم' : n === today - 1 ? 'أمس' : new Date(EPOCH.getTime() + n * 864e5).toLocaleDateString('ar', { weekday: 'long' });
      h += '<button class="sty-ring' + (seen[n] ? ' seen' : '') + (n === today ? ' today' : '') + '" data-story="' + n + '"><span class="sty-av t-' + t + '">' + ICONS[inf.icon] + '</span><b>' + inf.name + '</b><small>' + lbl + '</small></button>';
    }
    return '<section class="card sty-card"><div class="lbl">ستوري اليوم</div><div class="sty-row">' + h + '</div></section>';
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-story]'); if (!b) return;
    openDay(+b.dataset.story);
  });
})();
