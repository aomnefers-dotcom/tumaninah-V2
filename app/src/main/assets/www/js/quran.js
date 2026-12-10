/* القرآن: مصحف بصفحات المصحف المدني (604)، الختمة بعلامة «وصلت هنا»، والتفسير */
(function () {
  'use strict';
  const { $, $$, esc, ICONS } = T;
  const ic = (name, size) => ICONS[name].replace('<svg', '<svg width="' + (size || 18) + '" height="' + (size || 18) + '"');
  const TOTAL = 604;
  const AR = (n) => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);

  const TAFSIRS = [
    { id: 'ibnkathir', slug: 'ar-tafsir-ibn-kathir', name: 'ابن كثير', sub: 'ت 774 هـ' },
    { id: 'tabari', slug: 'ar-tafsir-al-tabari', name: 'الطبري', sub: 'ت 310 هـ' },
    { id: 'baghawi', slug: 'ar-tafsir-al-baghawi', name: 'البغوي', sub: 'ت 516 هـ' },
    { id: 'muyassar', slug: 'ar-tafsir-muyassar', name: 'الميسّر', sub: 'مختصر' }
  ];
  const tafsirUrls = (slug, s, a) => [
    'https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/' + slug + '/' + s + '/' + a + '.json',
    'https://raw.githubusercontent.com/spa5k/tafsir_api/main/tafsir/' + slug + '/' + s + '/' + a + '.json'
  ];

  /** حالة القرآن: الصفحة اللي وصلها، خطة الختمة، التفسير المختار */
  const Q = () => {
    const q = T.state.quran || (T.state.quran = {});
    if (q.page == null) q.page = 0;
    if (!q.days) q.days = 30;
    if (!q.start) q.start = T.dateKey();
    if (q.done == null) q.done = 0;
    if (!q.tafsir) q.tafsir = 'ibnkathir';
    if (!q.tScale) q.tScale = 1;
    if (q.notes == null) q.notes = false;
    return q;
  };

  // ---------- تحميل نص القرآن عند الحاجة ----------
  let loading = false;
  function ensureQuran() {
    if (window.QURAN) return true;
    if (!loading) {
      loading = true;
      const sc = document.createElement('script');
      sc.src = 'js/quran-data.js';
      sc.onload = () => { loading = false; T.refresh(); };
      sc.onerror = () => { loading = false; T.toast('تعذّر فتح المصحف'); };
      document.body.appendChild(sc);
    }
    return false;
  }
  T.ensureQuran = ensureQuran;
  const LOADING = '<div class="empty">جاري فتح المصحف…</div>';
  const meta = (s) => window.QURAN.meta[s - 1]; // [الاسم، عدد الآيات، م/د، الصفحة، الجزء]
  const ayahText = (s, a) => window.QURAN.s[s - 1][a - 1];
  const cmp = (s1, a1, s2, a2) => (s1 - s2) || (a1 - a2);
  /** رقم صفحة آية */
  function pageOf(s, a) {
    const P = window.QURAN.pg;
    let lo = 0, hi = P.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (cmp(P[mid][0], P[mid][1], s, a) <= 0) lo = mid; else hi = mid - 1;
    }
    return lo + 1;
  }
  T.quranPageOf = pageOf;
  T.quranMeta = (s) => meta(s);
  function juzOf(s, a) {
    const J = window.QURAN.juz; let j = 1;
    for (let i = 0; i < J.length; i++) if (cmp(J[i][0], J[i][1], s, a) <= 0) j = i + 1;
    return j;
  }
  /** آيات الصفحة: [[سورة، آية], ...] */
  function pageAyahs(p) {
    const P = window.QURAN.pg;
    const [s0, a0] = P[p - 1];
    const end = p < TOTAL ? P[p] : [115, 1];
    const out = [];
    let s = s0, a = a0;
    while (cmp(s, a, end[0], end[1]) < 0) {
      out.push([s, a]);
      a++;
      if (a > meta(s)[1]) { s++; a = 1; }
    }
    return out;
  }

  // ---------- التلاوة الصوتية (من everyayah.com، تحتاج إنترنت) ----------
  const RECITERS = [['Alafasy_128kbps', 'مشاري العفاسي'], ['Husary_128kbps', 'محمود خليل الحصري'], ['Minshawy_Murattal_128kbps', 'محمد صديق المنشاوي'], ['Abdul_Basit_Murattal_192kbps', 'عبد الباسط عبد الصمد'], ['Yasser_Ad-Dussary_128kbps', 'ياسر الدوسري'], ['Muhammad_Ayyoub_128kbps', 'محمد أيوب'], ['MaherAlMuaiqly128kbps', 'ماهر المعيقلي'],
    ['Saood_ash-Shuraym_128kbps', 'سعود الشريم'], ['Hudhaify_128kbps', 'علي الحذيفي'], ['Abdullaah_3awwaad_Al-Juhaynee_128kbps', 'عبد الله الجهني'],
    ['Ali_Jaber_64kbps', 'علي جابر'], ['Nasser_Alqatami_128kbps', 'ناصر القطامي'], ['Abu_Bakr_Ash-Shaatree_128kbps', 'أبو بكر الشاطري'],
    // قرّاء متاحون بالسورة كاملة فقط (من mp3quran.net): تبدأ التلاوة من أول السورة
    ['mp3q_idrees_abkar', 'إدريس أبكر', 'https://cdn.mp3quran.net/audio/idrees-abkar/r1/'], ['mp3q_luhaidan', 'محمد اللحيدان', 'https://cdn.mp3quran.net/audio/muhammad-luhaidan/r1/']];
  const wholeSurah = () => !!reciter()[2];
  const surahUrl = (s) => reciter()[2] + pad3(s) + '.mp3';
  const pad3 = (n) => String(n).padStart(3, '0');
  const audioUrl = (rec, s, a) => 'https://everyayah.com/data/' + rec + '/' + pad3(s) + pad3(a) + '.mp3';
  const P = { audio: null, on: false, paused: false, s: 0, a: 0, turning: false };
  function reciter() { const q = Q(); return RECITERS.find(r => r[0] === q.reciter) || RECITERS[0]; }
  function hl() {
    $$('.mbody .ay.playing').forEach(x => x.classList.remove('playing'));
    if (P.on && !P.whole) $$('.mbody .ay[data-s="' + P.s + '"][data-a="' + P.a + '"]').forEach(x => x.classList.add('playing'));
    const bar = $('#pbar');
    if (bar) {
      bar.hidden = !P.on;
      if (P.on) {
        $('#pbT', bar).textContent = 'سورة ' + meta(P.s)[0] + (P.whole ? ' كاملة' : '، الآية ' + P.a) + ' • ' + reciter()[1] + sleepLabel();
        const sb = $('#pbZ', bar); if (sb) sb.classList.toggle('on', !!P.sleepEnd);
        $('#pbP', bar).innerHTML = P.paused ? ICONS.play : ICONS.pause;
      }
    }
    const lb = $('#mListen');
    if (lb) { lb.classList.toggle('on', P.on && !P.paused); lb.innerHTML = (P.on && !P.paused) ? ICONS.pause : ICONS.headphones; }
  }
  let sleepTimer = null;
  function setSleep(mins) {
    clearInterval(sleepTimer); P.sleepEnd = null;
    if (mins === 'surah') { P.sleepEnd = 'surah'; hl(); return; }
    if (!mins) { hl(); return; }
    P.sleepEnd = Date.now() + mins * 60000;
    sleepTimer = setInterval(() => {
      if (typeof P.sleepEnd === 'number' && Date.now() >= P.sleepEnd) { clearInterval(sleepTimer); P.sleepEnd = null; stopAudio(); }
      else hl();
    }, 15000);
    hl();
  }
  function sleepLabel() {
    if (!P.sleepEnd) return '';
    if (P.sleepEnd === 'surah') return ' • تتوقف بنهاية السورة';
    return ' • تتوقف بعد ' + Math.max(1, Math.ceil((P.sleepEnd - Date.now()) / 60000)) + ' د';
  }
  T.quranStop = () => { try { stopAudio(); } catch (_) {} };
  /** رابط تلاوة آية واحدة بصوت القارئ المختار (أو العفاسي إن كان المختار بالسورة كاملة فقط) */
  T.tafsirMuyassar = (s, a) => T.net(tafsirUrls('ar-tafsir-muyassar', s, a), 'ar-tafsir-muyassar_' + s + '_' + a + '.json').then(t => { try { return JSON.parse(t).text || ''; } catch (_) { return ''; } });
  /** للحفظ: القرّاء بالآية، ورابط آية بقارئ محدّد (من الجهاز إن كانت محمّلة) */
  T.AYAH_RECITERS = RECITERS.filter(r => !r[2]);
  T.ayahUrlFor = (rec, s, a) => { const local = T.native.call('audioPath', rec, s, a); return local ? 'file://' + local : audioUrl(rec, s, a); };
  T.quranReciterId = () => reciter()[0];
  T.ayahReciter = () => (wholeSurah() ? RECITERS[0][0] : reciter()[0]);
  T.ayahAudioSrc = (s, a) => {
    const rec = wholeSurah() ? RECITERS[0][0] : reciter()[0];
    const local = T.native.call('audioPath', rec, s, a);
    return local ? 'file://' + local : audioUrl(rec, s, a);
  };
  function stopAudio() {
    clearInterval(sleepTimer); P.sleepEnd = null;
    if (P.audio) { try { P.audio.pause(); P.audio.removeAttribute('src'); P.audio.load(); } catch (_) {} }
    P.on = false; P.paused = false; hl();
  }
  function playFrom(s, a) {
    T.native.call('radioStop');
    if (!P.audio) {
      P.audio = new Audio();
      P.audio.addEventListener('ended', () => {
        if (P.sleepEnd && P.sleepEnd === 'surah' && (P.whole || P.a >= meta(P.s)[1])) { P.sleepEnd = null; stopAudio(); T.toast('انتهت السورة، أُوقفت التلاوة'); return; }
        let s2 = P.s, a2 = P.a + 1;
        if (P.whole || a2 > meta(s2)[1]) { s2++; a2 = 1; }
        if (s2 > 114) { stopAudio(); return; }
        const cur = T.current();
        const pg = pageOf(s2, a2);
        if ((cur.name === 'mushaf' || cur.name === 'quran') && cur.params.page !== pg) { if (MUSHAF.turn) MUSHAF.turn(pg, 1); else { P.turning = true; cur.params.page = pg; T.refresh(); } }
        playFrom(s2, a2);
      });
      P.audio.addEventListener('error', () => { if (P.on) { T.toast('تعذّر تشغيل التلاوة، تأكد من الاتصال بالإنترنت'); stopAudio(); } });
    }
    P.whole = wholeSurah();
    if (P.whole) {
      if (a > 1 && !(P.on && P.s === s)) T.toast('تلاوة ' + reciter()[1] + ' متاحة بالسورة كاملة، فتبدأ من أول السورة');
      a = 1;
    }
    P.s = s; P.a = a; P.on = true; P.paused = false;
    const local = T.native.call('audioPath', reciter()[0], s, P.whole ? 0 : a);
    P.audio.src = local ? 'file://' + local : (P.whole ? surahUrl(s) : audioUrl(reciter()[0], s, a));
    P.audio.play().catch(() => {});
    hl();
  }
  function togglePause() {
    if (!P.on) return;
    if (P.paused) { P.audio.play().catch(() => {}); P.paused = false; } else { P.audio.pause(); P.paused = true; }
    hl();
  }

  /** فتح آية في صفحتها مع تظليلها */
  T.openAyah = function (s, a) {
    const go = () => T.go('quran', { page: pageOf(s, a), hl: [s, a] });
    if (window.QURAN) go(); else { ensureQuran(); const w = setInterval(() => { if (window.QURAN) { clearInterval(w); go(); } }, 150); setTimeout(() => clearInterval(w), 8000); }
  };

  T.quranPageAyahs = (p) => pageAyahs(p);

  // ---------- الختمة ----------
  function khatmahInfo() {
    const q = Q();
    const perDay = Math.ceil(TOTAL / q.days);
    const from = Math.min(TOTAL, q.page + 1), to = Math.min(TOTAL, q.page + perDay);
    return { perDay, from, to, pct: Math.round((q.page / TOTAL) * 100), finished: q.page >= TOTAL };
  }
  function markPage(p) {
    const q = Q();
    q.page = p; T.save(); T.buzz(40);
    if (p >= TOTAL) {
      T.confirm('ما شاء الله، أتممت الختمة. أتريد بدء ختمة جديدة؟', 'ختمة جديدة', () => {
        q.done = (q.done || 0) + 1; q.page = 0; q.start = T.dateKey(); T.save(); T.refresh();
      });
    } else T.toast('حُفظ: وصلت صفحة ' + p);
  }

  // ---------- تبويب القرآن ----------
  T.register('qhub', {
    title: 'الختمة والإعدادات',
    sub: 'القرآن الكريم',
    render(params) {
      if (!ensureQuran()) return LOADING;
      const q = Q();
      if (q.mark && !q.page) { q.page = pageOf(q.mark.s, q.mark.a); delete q.mark; T.save(); }
      const k = khatmahInfo();
      const view = params.view || 'surah';
      const lastName = q.page ? meta(window.QURAN.pg[q.page - 1][0])[0] : '';
      const khatmah = '<section class="ramadan" style="text-align:right">' +
        '<div class="row between"><div><div class="small" style="opacity:.85">ختمتي' + (q.done ? ' • أتممت ' + q.done + ' ختمة' : '') + '</div>' +
        '<div class="h2" style="color:inherit;font-size:22px">' + (q.page ? 'وصلت صفحة ' + q.page : 'لم تبدأ بعد') + '</div>' +
        (q.page ? '<div class="small" style="opacity:.85">سورة ' + esc(lastName) + ' • الجزء ' + juzOf(...window.QURAN.pg[q.page - 1]) + '</div>' : '') + '</div>' +
        '<div class="big" style="font-size:40px">' + k.pct + '%</div></div>' +
        '<div class="bar" style="margin:12px 0;background:rgba(255,255,255,.18)"><i style="width:' + k.pct + '%;background:#E7C989"></i></div>' +
        (k.finished ? '' : '<div class="small" style="opacity:.9">ورد اليوم: من صفحة ' + k.from + ' إلى ' + k.to + ' (' + (k.to - k.from + 1) + ' صفحة)</div>') +
        '<button class="btn block" id="kGo" style="margin-top:12px;background:#E7C989;border-color:#E7C989;color:#1B2B24;font-weight:700">' + ic('book') + (q.page ? ' متابعة من صفحة ' + q.page : ' ابدأ القراءة') + '</button>' +
        '</section>';
      let list;
      if (view === 'juz') {
        list = window.QURAN.juz.map((st, i) =>
          '<button class="surah-row" data-p="' + pageOf(st[0], st[1]) + '"><span class="n">' + (i + 1) + '</span><span class="grow"><b>الجزء ' + (i + 1) + '</b><br><span class="small muted">سورة ' + esc(meta(st[0])[0]) + '، الآية ' + st[1] + '</span></span><span class="small muted">ص ' + pageOf(st[0], st[1]) + '</span></button>').join('');
      } else {
        list = window.QURAN.meta.map((m, i) =>
          '<button class="surah-row" data-p="' + m[3] + '" data-name="' + esc(m[0]) + '" data-n="' + (i + 1) + '"><span class="n">' + (i + 1) + '</span><span class="grow"><b>' + esc(m[0]) + '</b><br><span class="small muted">' + (m[2] === 'م' ? 'مكية' : 'مدنية') + ' • ' + m[1] + ' آية</span></span><span class="small muted">ص ' + m[3] + '</span></button>').join('');
      }
      return '<div class="stack">' + khatmah +
        '<button class="btn block" id="qFind" style="justify-content:flex-start;color:var(--muted)">' + ic('search') + ' ابحث في القرآن الكريم</button>' +
        '<button class="tile wide" id="qTasmee" style="background:var(--green-soft);border-color:transparent"><span class="ic" style="background:var(--card)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" width="20" height="20"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg></span><span class="grow"><b>التسميع</b><br><span class="small muted">اقرأ من حفظك بصوتك، وتظهر الكلمات الصحيحة</span></span></button>' +
        '<button class="tile wide" id="qTajweed" style="background:var(--gold-soft);border-color:transparent"><span class="ic" style="background:var(--card)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" width="20" height="20"><path d="M4 19V6a2 2 0 0 1 2-2h12v15H6a2 2 0 0 0-2 2z"/><circle cx="10" cy="10" r="1.6" fill="#C23F3A" stroke="none"/><circle cx="14" cy="10" r="1.6" fill="#1E8B57" stroke="none"/><circle cx="12" cy="14" r="1.6" fill="#2C6FB0" stroke="none"/></svg></span><span class="grow"><b>المصحف المجوَّد</b><br><span class="small muted">أحكام التجويد ملوّنة، وبلمسة يظهر الحكم وشرحه</span></span></button>' +
        '<button class="tile wide" id="qHifz" style="background:var(--hero);color:#F6F1E6;border-color:transparent"><span class="ic" style="background:rgba(246,241,230,.12);color:#E7C989">' + ic('headphones', 20) + '</span><span class="grow"><b>مشغّل الحفظ</b><br><span class="small" style="opacity:.75">كرّر الآية والمقطع بالعدد الذي تريد حتى تحفظ</span></span></button>' +
        '<div class="row" style="gap:10px"><button class="tile grow" id="qAmthal"><span class="ic">' + ic('sprout', 20) + '</span><span><b>أمثال القرآن</b></span></button><button class="tile grow" id="qPlaces"><span class="ic">' + ic('compass', 20) + '</span><span><b>أماكن في القرآن</b></span></button></div>' +
        '<button class="tile wide" id="qMutash" style="background:var(--card2);border-color:transparent"><span class="ic" style="background:var(--card)">' + ic('copy', 20) + '</span><span class="grow"><b>المتشابهات للحفّاظ</b><br><span class="small muted">آيات يتشابه لفظها، والفروق ملوّنة، مع اختبار</span></span></button>' +
        '<div class="card stack" style="gap:8px"><div class="row between"><b>' + ic('headphones') + ' القارئ</b><span class="small muted">التلاوة تحتاج اتصالاً بالإنترنت</span></div>' +
          '<div class="chips" id="qRec">' + RECITERS.map(r => '<button class="chip' + (r[0] === reciter()[0] ? ' on' : '') + '" data-r="' + r[0] + '">' + r[1] + '</button>').join('') + '</div>' +
          (wholeSurah() ? '<p class="small muted" style="margin:6px 0 0">تلاوة ' + esc(reciter()[1]) + ' متاحة بالسورة كاملة: تبدأ من أول السورة، ولا تُظلَّل الآية أثناء القراءة.</p>' : '') +
          '<div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn sm soft native-only" id="qDl">' + ic('down', 16) + ' تحميل التلاوة للاستماع بدون إنترنت</button>' +
          '<button class="btn sm soft" id="qRadio">' + ic('play', 16) + ' إذاعات القرآن</button></div></div>' +
        '<div class="card stack" style="gap:10px"><div class="row between"><b>مدة الختمة بالأيام</b><span class="small muted">' + k.perDay + ' صفحة يومياً</span></div>' +
          '<div class="seg" id="kDays">' + [7, 10, 15, 20, 30, 60].map(n => '<button data-n="' + n + '" class="' + (q.days === n ? 'on' : '') + '">' + n + '</button>').join('') + '</div>' +
          '<div class="row"><input class="input grow" id="pgIn" type="number" inputmode="numeric" min="1" max="604" placeholder="اذهب إلى صفحة (1 - 604)"><button class="btn primary" id="pgGo">اذهب</button></div>' +
        '</div>' +
        '<div class="card stack" style="gap:10px"><b>شكل المصحف</b>' +
          '<div class="seg" id="qStyle"><button data-st="print" class="' + (q.style !== 'simple' ? 'on' : '') + '">كالمطبوع (مصحف المدينة)</button><button data-st="simple" class="' + (q.style === 'simple' ? 'on' : '') + '">مبسّط</button></div>' +
          '<p class="small muted" style="margin:0">«كالمطبوع» يعرض الصفحة بخط مجمع الملك فهد وبنفس مواضع الكلمات، ويُنزّل خط كل صفحة عند فتحها أول مرة.</p>' +
          '<div class="native-only row between" style="gap:8px"><span class="small" id="qpcSt">…</span><button class="btn sm soft" id="qpcAll">' + ic('down', 16) + ' تحميل المصحف كاملاً (48 م.ب)</button></div>' +
        '</div>' +
        '<div class="seg" id="qView"><button data-v="surah" class="' + (view === 'surah' ? 'on' : '') + '">السور</button><button data-v="juz" class="' + (view === 'juz' ? 'on' : '') + '">الأجزاء</button></div>' +
        (view === 'surah' ? '<input class="input" id="qSearch" placeholder="ابحث عن سورة" autocomplete="off">' : '') +
        '<div class="card" style="padding:4px 14px" id="qList">' + list + '</div>' +
        (q.page ? '<button class="btn danger" id="kReset">' + ic('reset') + ' ختمة جديدة من البداية</button>' : '') +
        '</div>';
    },
    mount(root, params) {
      if (!window.QURAN) return;
      const q = Q();
      $('#kGo', root).onclick = () => T.go('quran', { page: Math.max(1, Math.min(TOTAL, q.page || 1)) });
      $('#qFind', root).onclick = () => T.go('qsearch');
      $('#qTasmee', root).onclick = () => T.go('tasmee', { page: q.page || 1 });
      $('#qTajweed', root).onclick = () => T.go('tajweed', { page: q.tjPage || q.page || 1 });
      $('#qMutash', root).onclick = () => T.go('mutash');
      $('#qHifz', root).onclick = () => T.go('hifz');
      $('#qAmthal', root).onclick = () => T.go('amthal');
      $('#qPlaces', root).onclick = () => T.go('qplaces');
      $('#qDl', root).onclick = () => T.go('qdl');
      $('#qRadio', root).onclick = () => T.go('radio');
      $('#qRec', root).onclick = (e) => { const b = e.target.closest('[data-r]'); if (b) { q.reciter = b.dataset.r; T.save(); T.refresh(); } };
      $('#kDays', root).onclick = (e) => { const b = e.target.closest('[data-n]'); if (b) { q.days = +b.dataset.n; T.save(); T.refresh(); } };
      $('#pgGo', root).onclick = () => {
        const n = parseInt($('#pgIn', root).value, 10);
        if (n >= 1 && n <= TOTAL) T.go('quran', { page: n }); else T.toast('اكتب رقماً من 1 إلى 604');
      };
      $('#qStyle', root).onclick = (e) => { const b = e.target.closest('[data-st]'); if (b) { q.style = b.dataset.st; T.save(); T.refresh(); } };
      const qst = $('#qpcSt', root), qall = $('#qpcAll', root);
      const showSt = () => {
        if (!T.native.can('qpcStatus') || !qst) return;
        try { const st = JSON.parse(T.native.call('qpcStatus') || '{}'); qst.textContent = 'محفوظ بدون إنترنت: ' + (st.have || 0) + ' من 604 صفحة'; if (st.have >= 604) qall.style.display = 'none'; if (st.running) qall.disabled = true; } catch (_) {}
      };
      showSt();
      if (qall) qall.onclick = () => { qall.disabled = true; T.native.call('qpcDownloadAll'); T.toast('بدأ تحميل خط المصحف'); };
      T.onQpcAll = (done, total, ok) => {
        if (done < 0) { T.toast(ok ? 'اكتمل تحميل المصحف، صار يعمل بدون إنترنت' : 'توقف التحميل، تأكد من الاتصال وأعد المحاولة'); if (T.current().name === 'qhub') T.refresh(); return; }
        const el = $('#qpcSt'); if (el) el.textContent = 'جاري التحميل: ' + done + ' من ' + total + ' صفحة';
      };
      $('#qView', root).onclick = (e) => { const b = e.target.closest('[data-v]'); if (b) { params.view = b.dataset.v; T.refresh(); } };
      $('#qList', root).onclick = (e) => { const b = e.target.closest('[data-p]'); if (b) T.go('quran', { page: +b.dataset.p }); };
      const sIn = $('#qSearch', root);
      if (sIn) sIn.oninput = () => {
        const norm = (t) => t.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/^ال/, '');
        const raw = sIn.value.trim(), v = norm(raw);
        $$('.surah-row', root).forEach(r => { r.style.display = !v || norm(r.dataset.name).includes(v) || r.dataset.n === raw ? '' : 'none'; });
      };
      const rs = $('#kReset', root);
      if (rs) rs.onclick = () => T.confirm('أتريد بدء ختمة جديدة من الصفحة الأولى؟', 'نعم', () => { q.page = 0; q.start = T.dateKey(); T.save(); T.refresh(); });
    }
  });
  // الشاشة القديمة تحوّل للتبويب الجديد
  T.register('khatmah', { title: 'القرآن الكريم', render: () => '', mount() { setTimeout(() => T.go('qhub'), 0); } });

  // ---------- صفحة المصحف ----------
  function pageHtml(p) {
    const ay = pageAyahs(p);
    const [fs, fa] = ay[0];
    const q = Q();
    let html = '', open = false;
    const closeP = () => { if (open) { html += '</div>'; open = false; } };
    ay.forEach(([s, a]) => {
      if (a === 1) {
        closeP();
        html += '<div class="sh"><span>سورة ' + esc(meta(s)[0]) + '</span></div>';
        if (s !== 1 && s !== 9) html += '<div class="bs">' + esc(window.QURAN.s[0][0]) + '</div>';
      }
      if (!open) { html += '<div class="mt">'; open = true; }
      html += '<span class="ay" data-s="' + s + '" data-a="' + a + '">' + esc(ayahText(s, a)) + '</span><span class="end">۝' + AR(a) + '</span> ';
    });
    closeP();
    const reached = q.page === p;
    return '<div class="mhead"><span>' + esc(meta(fs)[0]) + '</span><span>الجزء ' + AR(juzOf(fs, fa)) + '</span></div>' +
      '<div class="mbody">' + html + '</div>' +
      '<div class="mfoot">' + (reached ? '<span class="reached">' + ic('star', 13) + ' وصلت هنا</span>' : '') + '<span>' + AR(p) + '</span></div>';
  }

  /** نكبّر الخط لأقصى حد يخلي الصفحة تملأ الإطار بدون ما تطلع منه */
  function fit(pageEl) {
    const body = pageEl.querySelector('.mbody');
    if (!body) return;
    let lo = 12, hi = 28;
    for (let i = 0; i < 9; i++) {
      const mid = (lo + hi) / 2;
      body.style.fontSize = mid + 'px';
      if (body.scrollHeight <= body.clientHeight + 1) lo = mid; else hi = mid;
    }
    body.style.fontSize = Math.floor(lo * 10) / 10 + 'px';
  }

  // ---------- مصحف المدينة كما في المطبوع (خطوط مجمع الملك فهد، الإصدار الأول) ----------
  let qpcLoading = false;
  function ensureQpc() {
    if (window.QPC) return true;
    if (!qpcLoading) {
      qpcLoading = true;
      const sc = document.createElement('script');
      sc.src = 'js/qpc-data.js';
      sc.onload = () => { qpcLoading = false; if (T.current().name === 'quran' || T.current().name === 'mushaf') { P.turning = true; T.refresh(); } };
      sc.onerror = () => { qpcLoading = false; };
      document.body.appendChild(sc);
    }
    return false;
  }
  const QF = { loaded: new Set(), pending: new Set(), wait: {}, base: false, face: {} };
  /** نُبقي خطوط الصفحات القريبة فقط في الذاكرة حتى يبقى التطبيق خفيفاً */
  function qpcTrim(cur) {
    if (QF.loaded.size <= 14) return;
    [...QF.loaded].forEach(k => {
      if (Math.abs(k - cur) > 5 && QF.face[k]) { try { document.fonts.delete(QF.face[k]); } catch (_) {} delete QF.face[k]; QF.loaded.delete(k); }
    });
  }
  const qpcUrls = (p) => {
    const n = 'p' + String(p).padStart(3, '0') + '.woff2';
    return ['https://raw.githubusercontent.com/aomnefers-dotcom/tumaninah-V2/main/qpc1/' + n,
      'https://raw.githubusercontent.com/zonetecde/mushaf-layout/refs/heads/v2/fonts/QPC1/' + n];
  };
  function qpcBaseFonts() {
    if (QF.base) return; QF.base = true;
    [['QpcBsml', 'fonts/qpc-bsml.woff2'], ['QpcSurah', 'fonts/qpc-surahs.woff2']].forEach(([n, u]) => {
      try { const f = new FontFace(n, 'url(' + u + ')'); f.load().then(x => document.fonts.add(x)).catch(() => {}); } catch (_) {}
    });
  }
  function b64buf(b64) { const bin = atob(b64); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; }
  /** تحميل خط صفحة واحدة؛ cb(true/false) */
  function loadQpcFont(p, cb) {
    if (p < 1 || p > TOTAL) return;
    if (QF.loaded.has(p)) { if (cb) cb(true); return; }
    if (cb) (QF.wait[p] = QF.wait[p] || []).push(cb);
    if (QF.pending.has(p)) return;
    QF.pending.add(p);
    const finish = (ok) => { QF.pending.delete(p); const w = QF.wait[p] || []; delete QF.wait[p]; w.forEach(f => f(ok)); };
    const n = 'p' + String(p).padStart(3, '0') + '.woff2';
    const src = T.native.has ? 'url(https://qpc.tumaninah.app/' + n + ')' : qpcUrls(p).map(u => 'url(' + u + ')').join(', ');
    try {
      const f = new FontFace('qpc' + p, src);
      f.load().then(ff => { document.fonts.add(ff); QF.face[p] = ff; QF.loaded.add(p); finish(true); }).catch(() => finish(false));
    } catch (_) { finish(false); }
  }
  T.onQpcFont = (p, ok) => {
    if (!ok) { QF.pending.delete(p); const w = QF.wait[p] || []; delete QF.wait[p]; w.forEach(f => f(false)); return; }
    const b64 = T.native.call('qpcFont', p);
    QF.pending.delete(p);
    if (b64) {
      QF.pending.add(p);
      try {
        const f = new FontFace('qpc' + p, b64buf(b64));
        f.load().then(ff => { document.fonts.add(ff); QF.loaded.add(p); QF.pending.delete(p); const w = QF.wait[p] || []; delete QF.wait[p]; w.forEach(x => x(true)); })
          .catch(() => { QF.pending.delete(p); const w = QF.wait[p] || []; delete QF.wait[p]; w.forEach(x => x(false)); });
      } catch (_) { QF.pending.delete(p); }
    }
  };
  // أسماء الربط في خط أسماء السور (تُرسم اسم السورة المزخرف)
  const SURAH_LIG = ["alfatiha", "albaqarah", "alimran", "annisa", "almaidah", "alanam", "alaraf", "alanfal", "attawbah", "yunus", "hud", "yusuf", "arrad", "ibrahim", "alhijr", "annahl", "alisra", "alkahf", "maryam", "taha", "alanbiya", "alhajj", "almuminun", "annur", "alfurqan", "ashshuara", "annaml", "alqasas", "alankabut", "arrum", "luqmaan", "assajda", "alahzaab", "saba", "faatir", "yaseen", "assaaffaat", "saad", "azzumar", "ghafir", "fussilat", "ashshooraa", "azzukhruf", "addukhaan", "aljaathiyah", "alahqaaf", "muhammad", "alfath", "alhujuraat", "qaaf", "adhdhaariyaat", "attoor", "annajm", "alqamar", "arrahman", "alwaqia", "alhadeed", "almujadila", "alhashr", "almumtahanah", "assaff", "aljumuah", "almunafiqoon", "attaghabun", "attalaq", "attahreem", "almulk", "alqalam", "alhaaqqa", "almaaarij", "nooh", "aljinn", "almuzzammil", "almuddaththir", "alqiyamah", "alinsaan", "almursalaat", "annaba", "annaaziaat", "abasa", "attakweer", "alinfitar", "almutaffifeen", "alinshiqaaq", "alburooj", "attaariq", "alalaa", "alghaashiyah", "alfajr", "albalad", "ashshams", "allayl", "addhuha", "ashsharh", "atteen", "alalaq", "alqadr", "albayyinahh", "azzalzalah", "alaadiyaat", "alqaariah", "attakaathur", "alasr", "alhumazah", "alfeel", "quraysh", "almaaoon", "alkawthar", "alkaafiroon", "annasr", "almasad", "alikhlaas", "alfalaq", "alnaas"];
  const usePrint = () => Q().style !== 'simple';

  function qpcPageHtml(p) {
    const L = window.QPC[p - 1];
    const [fs, fa] = window.QURAN.pg[p - 1];
    const q = Q();
    let html = '';
    L.forEach(l => {
      if (l[0] === 'h') html += '<div class="ql qsh"><span dir="ltr" aria-label="سورة ' + esc(meta(l[1])[0]) + '">' + SURAH_LIG[l[1] - 1] + '</span></div>';
      else if (l[0] === 'b') html += '<div class="ql qbs" dir="ltr">' + esc(l[1]) + '</div>';
      else html += '<div class="ql qt">' + l.map(g => g[2].map(w => '<span class="ay" data-s="' + g[0] + '" data-a="' + g[1] + '">' + esc(w) + '</span>').join('')).join('') + '</div>';
    });
    for (let i = L.length; i < 15; i++) html += '<div class="ql"></div>';
    const reached = q.page === p;
    return '<div class="mhead"><span>' + esc(meta(fs)[0]) + '</span><span>الجزء ' + AR(juzOf(fs, fa)) + '</span></div>' +
      '<div class="mbody qbody" style="font-family:qpc' + p + '">' + html + '</div>' +
      '<div class="mfoot">' + (reached ? '<span class="reached">' + ic('star', 13) + ' وصلت هنا</span>' : '') + '<span class="qpn">' + AR(p) + '</span></div>';
  }
  /** حجم الخط بحيث يملأ أطول سطر عرض الصفحة، وتتوزع الكلمات على السطر كالمطبوع */
  const FITC = {};
  function fitQ(pageEl, p) {
    const body = pageEl.querySelector('.qbody'); if (!body || !QF.loaded.has(p)) return;
    const lines = [...body.querySelectorAll('.qt')];
    const W = body.clientWidth - 4, H = body.clientHeight;
    const lh = H / 15;
    const key = p + '|' + W + 'x' + H, c = FITC[key];
    if (c) {
      lines.forEach((x, i) => { x.style.fontSize = c.F + 'px'; x.classList.toggle('c', c.cen[i]); });
      body.querySelectorAll('.qsh').forEach(x => { x.style.fontSize = Math.min(c.F * 1.9, lh * 0.9) + 'px'; });
      body.querySelectorAll('.qbs').forEach(x => { x.style.fontSize = (c.F * 0.95) + 'px'; });
      return;
    }
    const REF = 40;
    lines.forEach(x => { x.style.fontSize = REF + 'px'; x.classList.add('measure'); x.classList.remove('c'); });
    const nat = lines.map(x => x.scrollWidth);
    const mx = Math.max(1, ...nat);
    let F = Math.min(REF * (p <= 2 ? W * 0.8 : W) / mx * 0.985, lh / 1.42);
    const cen = nat.map(w => p <= 2 || w / mx < 0.8);
    lines.forEach((x, i) => { x.style.fontSize = F + 'px'; x.classList.remove('measure'); if (cen[i]) x.classList.add('c'); });
    if (W > 50 && H > 50) FITC[key] = { F, cen };
    body.querySelectorAll('.qsh').forEach(x => { x.style.fontSize = Math.min(F * 1.9, lh * 0.9) + 'px'; });
    body.querySelectorAll('.qbs').forEach(x => { x.style.fontSize = (F * 0.95) + 'px'; });
  }

  // ---------- المصحف بملء الشاشة ----------
  /** قائمة السور والأجزاء ثم اختيار الآية */
  function openSurahPicker(goPage) {
    const curS = window.QURAN.pg[(Q().last || 1) - 1][0];
    const norm = (t) => t.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/^ال/, '');
    let view = 'surah';
    const listHtml = () => view === 'juz'
      ? window.QURAN.juz.map((st, i) => '<button class="surah-row" data-jp="' + pageOf(st[0], st[1]) + '"><span class="n">' + (i + 1) + '</span><span class="grow"><b>الجزء ' + (i + 1) + '</b><br><span class="small muted">يبدأ من سورة ' + esc(meta(st[0])[0]) + '، الآية ' + st[1] + '</span></span><span class="small muted">ص ' + pageOf(st[0], st[1]) + '</span></button>').join('')
      : window.QURAN.meta.map((m, i) => '<button class="surah-row' + (i + 1 === curS ? ' cur' : '') + '" data-ps="' + (i + 1) + '" data-name="' + esc(m[0]) + '"><span class="n">' + (i + 1) + '</span><span class="grow"><b>' + esc(m[0]) + '</b><br><span class="small muted">' + m[1] + ' آية</span></span><span class="small muted">ص ' + m[3] + '</span></button>').join('');
    T.sheet('<div class="stack qpick"><p class="h2">انتقل إلى</p>' +
      '<input class="input" id="psIn" placeholder="ابحث عن سورة باسمها أو رقمها" autocomplete="off">' +
      '<div class="seg" id="psV"><button data-v="surah" class="on">السور</button><button data-v="juz">الأجزاء</button></div>' +
      '<div class="qpick-list" id="psL">' + listHtml() + '</div></div>', (sh) => {
      const L = $('#psL', sh), inp = $('#psIn', sh);
      const cur = $('.surah-row.cur', L); if (cur) setTimeout(() => cur.scrollIntoView({ block: 'center' }), 30);
      $('#psV', sh).onclick = (e) => {
        const b = e.target.closest('[data-v]'); if (!b) return;
        view = b.dataset.v; $$('#psV button', sh).forEach(x => x.classList.toggle('on', x === b));
        inp.style.display = view === 'surah' ? '' : 'none'; L.innerHTML = listHtml(); L.scrollTop = 0;
      };
      inp.oninput = () => {
        const raw = inp.value.trim(), v = norm(raw);
        $$('.surah-row', L).forEach(r => { r.style.display = !v || norm(r.dataset.name || '').includes(v) || r.dataset.ps === raw ? '' : 'none'; });
      };
      L.onclick = (e) => {
        const j = e.target.closest('[data-jp]'); if (j) { T.closeSheet(); goPage(+j.dataset.jp); return; }
        const b = e.target.closest('[data-ps]'); if (!b) return;
        const sn = +b.dataset.ps, n = meta(sn)[1];
        T.closeSheet();
        T.sheet('<div class="stack"><p class="h2">سورة ' + esc(meta(sn)[0]) + '</p><p class="small muted" style="margin:0">' + n + ' آية • اضغط رقم الآية لتنتقل إليها</p>' +
          '<button class="btn primary" data-aa="1">من أول السورة</button>' +
          '<div class="qayah-grid">' + Array.from({ length: n }, (_, i) => '<button data-aa="' + (i + 1) + '">' + (i + 1) + '</button>').join('') + '</div></div>', (s2) => {
          s2.onclick = (ev) => { const a = ev.target.closest('[data-aa]'); if (!a) return; T.closeSheet(); goPage(pageOf(sn, +a.dataset.aa), [sn, +a.dataset.aa]); };
        });
      };
    });
  }

  function openReciters() {
    const q = Q();
    T.sheet('<div class="stack"><p class="h2">القارئ</p><p class="small muted" style="margin:0">التلاوة تحتاج اتصالاً بالإنترنت ما لم تُحمّل.</p>' +
      '<div class="qpick-list">' + RECITERS.map(r => '<button class="surah-row' + (r[0] === reciter()[0] ? ' cur' : '') + '" data-r="' + r[0] + '"><span class="grow"><b>' + esc(r[1]) + '</b></span>' + (r[0] === reciter()[0] ? '<span class="small" style="color:var(--green)">✓</span>' : '') + '</button>').join('') + '</div></div>', (sh) => {
      sh.onclick = (e) => { const b = e.target.closest('[data-r]'); if (!b) return; q.reciter = b.dataset.r; T.save(); T.closeSheet(); T.toast('القارئ: ' + reciter()[1]); if (P.on) stopAudio(); };
    });
  }

  const OPTS = [
    ['listen', 'headphones', 'استماع'], ['rec', 'user', 'القارئ'], ['radio', 'play', 'الإذاعات'], ['khatmah', 'star', 'الختمة'],
    ['mark', 'check', 'وصلت هنا'], ['search', 'search', 'بحث'], ['memo', 'eye', 'الحفظ'], ['tasmee', 'mic', 'التسميع'], ['words', 'list', 'معاني الكلمات'], ['mutash', 'copy', 'المتشابهات'], ['tajweed', 'book', 'التجويد'], ['dl', 'down', 'تحميل']
  ];

  const MUSHAF = {
    title: 'المصحف',
    bare: true,
    hideTabs: true,
    render(p) {
      if (!ensureQuran()) return LOADING;
      const q = Q();
      p.page = Math.max(1, Math.min(TOTAL, p.page || q.last || q.page || 1));
      if (q.last !== p.page) { q.last = p.page; T.save(); }
      const [fs, fa] = window.QURAN.pg[p.page - 1];
      const isRoot = T.current().name === 'quran';
      const printMode = usePrint() && ensureQpc();
      if (printMode) qpcBaseFonts();
      MUSHAF.print = printMode;
      return '<div class="mwrap" id="mw"><div class="mtrack" id="mt"><div class="mpage' + (printMode ? ' qpage' + (QF.loaded.has(p.page) ? '' : ' qwait') : '') + '" id="mp" data-pos="0" data-n="' + p.page + '">' + (printMode ? qpcPageHtml(p.page) : pageHtml(p.page)) + '</div></div></div>' +
        '<div class="pbar" id="pbar" hidden><button class="icon-btn" id="pbS" aria-label="إيقاف">' + ICONS.stop + '</button><button class="icon-btn" id="pbP" aria-label="إيقاف مؤقت">' + ICONS.pause + '</button><span class="t" id="pbT"></span><button class="icon-btn" id="pbZ" aria-label="مؤقت النوم">' + ICONS.moon + '</button></div>' +
        '<div class="mov-top" id="ovT">' +
          '<div class="mov-row">' +
            (isRoot ? '<span class="mov-sp"></span>' : '<button class="mov-btn ico" id="ovBack" aria-label="رجوع">' + ICONS.back + '</button>') +
            '<div class="mov-name"><b>سورة ' + esc(meta(fs)[0]) + '</b><span>الجزء ' + AR(juzOf(fs, fa)) + ' • صفحة ' + AR(p.page) + '</span></div>' +
            '<button class="mov-btn" id="ovSurah">' + ic('book', 18) + ' السور</button>' +
          '</div>' +
          '<div class="mov-opts">' + OPTS.map(o => '<button data-o="' + o[0] + '" class="' + (o[0] === 'dl' ? 'native-only ' : '') + (o[0] === 'memo' && q.memo ? 'on' : '') + (o[0] === 'words' && q.words ? 'on' : '') + (o[0] === 'mark' && q.page === p.page ? 'on' : '') + '">' + ic(o[1], 21) + '<span>' + o[2] + '</span></button>').join('') + '</div>' +
        '</div>' +
        '<div class="mov-bot" id="ovB">' +
          '<button class="mov-btn ico" id="mPrev" aria-label="الصفحة السابقة"' + (p.page <= 1 ? ' disabled' : '') + '>›</button>' +
          '<button class="mov-play" id="mListen" aria-label="استماع">' + ICONS.headphones + '</button>' +
          '<button class="mov-btn ico" id="mNext" aria-label="الصفحة التالية"' + (p.page >= TOTAL ? ' disabled' : '') + '>‹</button>' +
        '</div>';
    },
    mount(root, p) {
      if (!window.QURAN) return;
      const wrap = $('#mw', root), page = $('#mp', root);
      const q = Q();
      const body = $('.mbody', page);
      document.body.classList.add('mfull');
      document.body.classList.toggle('mroot', T.current().name === 'quran');
      document.body.classList.toggle('mov', !!MUSHAF.ov);
      const tabbar = $('#tabbar'), isRoot = T.current().name === 'quran';
      const showOv = (on) => {
        MUSHAF.ov = on;
        document.body.classList.toggle('mov', on);
        if (isRoot) { tabbar.classList.toggle('hide', !on); }
      };
      showOv(!!MUSHAF.ov);
      T.native.call('keepAwake', true);
      body.classList.toggle('memo', !!q.memo);
      P.turning = false;
      hl();
      if (p.hl) {
        const [hs, ha] = p.hl; delete p.hl;
        setTimeout(() => { $$('.ay[data-s="' + hs + '"][data-a="' + ha + '"]', root).forEach(x => x.classList.add('sel', 'rev')); }, 80);
        setTimeout(() => { $$('.ay.sel', root).forEach(x => x.classList.remove('sel')); }, 3500);
      }
      if (!q.fullHint) {
        q.fullHint = 1; T.save();
        setTimeout(() => T.toast('اضغط على الصفحة لإظهار الخيارات، واضغط مطوّلاً على الآية لخياراتها'), 500);
      }
      // ---------- تقليب الصفحات: ثلاث صفحات جاهزة (السابقة والحالية والتالية) والتقليب مجرد انزلاق ----------
      const track = $('#mt', root);
      const GAP = 16;
      const slots = { 0: page };
      const mkSlot = (pos) => { const d = document.createElement('div'); d.className = 'mpage mblank'; d.dataset.pos = pos; track.appendChild(d); return d; };
      slots[1] = mkSlot(1); slots[-1] = mkSlot(-1);
      const prep = (el) => { const mb = $('.mbody', el); if (mb) mb.classList.toggle('memo', !!Q().memo); };
      /** يملأ خانة بصفحة: بالخط المطبوع إن كان جاهزاً، وإلا ينتظره، وإن تعذّر فالشكل المبسّط */
      const fill = (el, n, urgent) => {
        const tok = el._tok = (el._tok || 0) + 1;
        el.dataset.n = n;
        if (n < 1 || n > TOTAL) { el.className = 'mpage mblank'; el.innerHTML = ''; return; }
        const simple = () => { el.className = 'mpage'; el.innerHTML = pageHtml(n); prep(el); fit(el); hl(); };
        if (!(MUSHAF.print && window.QPC)) { simple(); return; }
        const put = () => {
          if (el.classList.contains('qwait')) el.classList.remove('qwait');
          else { el.className = 'mpage qpage'; el.innerHTML = qpcPageHtml(n); prep(el); }
          fitQ(el, n); hl();
        };
        if (QF.loaded.has(n)) { el.classList.remove('qwait'); el.className = 'mpage qpage'; el.innerHTML = qpcPageHtml(n); prep(el); fitQ(el, n); hl(); return; }
        el.className = 'mpage qpage qwait'; el.innerHTML = qpcPageHtml(n); prep(el);
        let settled = false;
        const fb = setTimeout(() => { if (settled || el._tok !== tok) return; settled = true; simple(); }, urgent ? (urgent === true ? 1500 : urgent) : 9000);
        el._fb = () => { if (settled || el._tok !== tok) return; clearTimeout(fb); setTimeout(() => { if (settled || el._tok !== tok) return; settled = true; simple(); }, 1500); };
        loadQpcFont(n, (ok) => { if (settled || el._tok !== tok) return; settled = true; clearTimeout(fb); ok ? put() : simple(); });
      };
      const cur = () => +slots[0].dataset.n;
      let nbTimer = 0;
      const fillNeighbors = (now) => {
        clearTimeout(nbTimer);
        const go = () => {
          const n = cur();
          if (+slots[1].dataset.n !== n + 1 || slots[1].classList.contains('mblank') && n < TOTAL) fill(slots[1], n + 1);
          if (+slots[-1].dataset.n !== n - 1 || slots[-1].classList.contains('mblank') && n > 1) fill(slots[-1], n - 1);
          if (MUSHAF.print) { loadQpcFont(n + 2); loadQpcFont(n - 2); qpcTrim(n); }
        };
        if (now) go(); else nbTimer = setTimeout(go, 60);
      };
      const setPos = () => { [-1, 0, 1].forEach(k => { slots[k].dataset.pos = k; }); };
      const setTrack = (x, ms) => {
        track.style.transition = ms ? 'transform ' + ms + 'ms cubic-bezier(.22,.75,.3,1)' : 'none';
        track.style.transform = x ? 'translateX(' + x + 'px)' : '';
      };
      let saveT = 0;
      const saveLater = () => { clearTimeout(saveT); saveT = setTimeout(() => T.save(), 700); };
      const afterTurn = (hlA) => {
        const n = cur();
        p.page = n; if (Q().last !== n) { Q().last = n; saveLater(); }
        updateChrome();
        if (slots[0].classList.contains('qwait') && slots[0]._fb) slots[0]._fb();
        if (hlA) {
          $$('.ay[data-s="' + hlA[0] + '"][data-a="' + hlA[1] + '"]', slots[0]).forEach(x => x.classList.add('sel', 'rev'));
          setTimeout(() => { $$('.ay.sel', root).forEach(x => x.classList.remove('sel')); }, 3500);
        }
      };
      let anim = null;
      /** ينهي الانزلاق الجاري فوراً ويرتّب الخانات */
      const settle = () => {
        if (!anim) return;
        const { d, t } = anim; anim = null; clearTimeout(t);
        const old0 = slots[0];
        if (d > 0) { slots[0] = slots[1]; slots[1] = slots[-1]; slots[-1] = old0; }
        else { slots[0] = slots[-1]; slots[-1] = slots[1]; slots[1] = old0; }
        setTrack(0, 0); setPos();
        fillNeighbors(false);
      };
      const slide = (d, fromX, hlA) => {
        settle();
        const W = track.clientWidth + GAP;
        const target = d > 0 ? W : -W;
        const ms = Math.max(140, Math.min(260, 260 * Math.abs(target - (fromX || 0)) / W));
        // تحديث الرقم والعنوان فوراً
        p.page = cur() + d; updateChrome();
        if (fromX == null) setTrack(0, 0);
        requestAnimationFrame(() => {
          setTrack(target, ms);
          anim = { d, t: setTimeout(() => { settle(); afterTurn(hlA); }, ms + 30) };
        });
      };
      const turnTo = (n, dir, hlA) => {
        if (n < 1 || n > TOTAL) return;
        settle();
        const c = cur();
        if (n === c) { afterTurn(hlA); return; }
        if (Math.abs(n - c) === 1) {
          const d = n - c;
          if (slots[d].classList.contains('mblank') || +slots[d].dataset.n !== n) fill(slots[d], n, true);
          slide(d, null, hlA); return;
        }
        // قفزة بعيدة (من قائمة السور أو البحث): نعرض الصفحة مباشرة بظهور هادئ
        fill(slots[0], n, true);
        slots[0].animate && slots[0].animate([{ opacity: 0.3, transform: 'translateX(' + (dir > 0 ? -24 : 24) + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 200, easing: 'ease-out' });
        afterTurn(hlA);
        fillNeighbors(false);
      };
      const updateChrome = () => {
        const [fs2, fa2] = window.QURAN.pg[p.page - 1];
        const nm = $('.mov-name', root);
        if (nm) nm.innerHTML = '<b>سورة ' + esc(meta(fs2)[0]) + '</b><span>الجزء ' + AR(juzOf(fs2, fa2)) + ' • صفحة ' + AR(p.page) + '</span>';
        $('#mPrev', root).disabled = p.page <= 1;
        $('#mNext', root).disabled = p.page >= TOTAL;
        const mk = $('[data-o="mark"]', root); if (mk) mk.classList.toggle('on', Q().page === p.page);
      };
      MUSHAF.turn = turnTo;
      // الصفحتان المجاورتان تُجهَّزان بعد ظهور الصفحة الحالية
      if (MUSHAF.print && window.QPC) { if (QF.loaded.has(p.page)) requestAnimationFrame(() => fitQ(page, p.page)); else fill(page, p.page, 4000); }
      else requestAnimationFrame(() => fit(page));
      setTimeout(() => fillNeighbors(true), 250);
      const goPage = (n, hlA) => turnTo(n, n >= p.page ? 1 : -1, hlA);
      const listen = () => {
        if (P.on) { togglePause(); return; }
        const first = pageAyahs(p.page)[0];
        playFrom(first[0], first[1]);
      };
      $('#mListen', root).onclick = listen;
      $('#pbS', root).onclick = stopAudio;
      $('#pbP', root).onclick = togglePause;
      $('#pbZ', root).onclick = () => T.sheet('<div class="stack"><p class="h2">مؤقت النوم</p><p class="small muted">تتوقف التلاوة تلقائياً بعد المدة التي تختارها.</p>' +
        '<div class="list">' + [[15, 'بعد 15 دقيقة'], [30, 'بعد 30 دقيقة'], [60, 'بعد ساعة'], ['surah', 'بنهاية السورة'], [0, 'إلغاء المؤقت']].map(o => '<button class="surah-row" data-z="' + o[0] + '"><span class="grow">' + o[1] + '</span></button>').join('') + '</div></div>', (sh) => {
          sh.onclick = (e) => { const b = e.target.closest('[data-z]'); if (!b) return; const v = b.dataset.z; setSleep(v === 'surah' ? 'surah' : +v); T.closeSheet(); if (v !== '0') T.toast('ضُبط مؤقت النوم'); };
        });
      const back = $('#ovBack', root); if (back) back.onclick = () => T.back();
      $('#ovSurah', root).onclick = () => openSurahPicker(goPage);
      $('#ovT', root).querySelector('.mov-opts').onclick = (e) => {
        const b = e.target.closest('[data-o]'); if (!b) return;
        const o = b.dataset.o;
        if (o === 'listen') listen();
        else if (o === 'rec') openReciters();
        else if (o === 'radio') T.go('radio');
        else if (o === 'khatmah') T.go('qhub');
        else if (o === 'mark') { markPage(p.page); updateChrome(); $$('.mpage .reached', root).forEach(x => x.remove()); const f = $('.mfoot', slots[0]); if (f) f.insertAdjacentHTML('afterbegin', '<span class="reached">' + ic('star', 13) + ' وصلت هنا</span>'); }
        else if (o === 'search') T.go('qsearch');
        else if (o === 'tasmee') T.go('tasmee', { page: p.page });
        else if (o === 'tajweed') T.go('tajweed', { page: p.page });
        else if (o === 'dl') T.go('qdl');
        else if (o === 'mutash') T.go('mutash');
        else if (o === 'words') {
          q.words = !q.words; T.save(); b.classList.toggle('on', q.words);
          if (q.words) { T.loadGharib(); T.toast('اضغط على أي كلمة يظهر معناها'); showOv(false); } else T.toast('أُوقفت معاني الكلمات');
        }
        else if (o === 'memo') {
          q.memo = !q.memo; T.save();
          $$('.mbody', root).forEach(mb => mb.classList.toggle('memo', q.memo));
          $$('.ay.rev', root).forEach(x => x.classList.remove('rev'));
          b.classList.toggle('on', q.memo);
          T.toast(q.memo ? 'وضع الحفظ: اضغط على الآية لإظهارها' : 'أُلغي وضع الحفظ');
        }
      };
      $('#mPrev', root).onclick = () => turnTo(p.page - 1, -1);
      $('#mNext', root).onclick = () => turnTo(p.page + 1, 1);

      // السحب: الصفحة تتبع الإصبع، والتالية تظهر من اليسار كالمصحف الورقي
      let x0 = null, y0 = 0, dx = 0, t0 = 0, lock = 0, moved = false;
      wrap.addEventListener('touchstart', (e) => {
        if (e.touches.length > 1) { x0 = null; return; }
        settle();
        x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dx = 0; t0 = Date.now(); lock = 0; moved = false;
        // إن لم تكن المجاورة جاهزة بعد، نجهّزها الآن
        const n = cur();
        if (n < TOTAL && (+slots[1].dataset.n !== n + 1 || slots[1].classList.contains('mblank'))) fill(slots[1], n + 1, true);
        if (n > 1 && (+slots[-1].dataset.n !== n - 1 || slots[-1].classList.contains('mblank'))) fill(slots[-1], n - 1, true);
      }, { passive: true });
      wrap.addEventListener('touchmove', (e) => {
        if (x0 == null) return;
        const mx = e.touches[0].clientX - x0, my = e.touches[0].clientY - y0;
        if (!lock) { if (Math.abs(mx) < 8 && Math.abs(my) < 8) return; lock = Math.abs(mx) > Math.abs(my) ? 1 : 2; }
        if (lock !== 1) return;
        moved = true; clearTimeout(lpTimer);
        dx = mx;
        const n = cur();
        if ((dx > 0 && n >= TOTAL) || (dx < 0 && n <= 1)) dx = dx * 0.25;
        setTrack(dx, 0);
      }, { passive: true });
      const endDrag = () => {
        if (x0 == null) return;
        x0 = null;
        if (lock !== 1) { if (dx) setTrack(0, 180); return; }
        const W = track.clientWidth;
        const v = dx / Math.max(1, Date.now() - t0);
        const n = cur();
        if ((dx > W * 0.18 || (v > 0.35 && dx > 24)) && n < TOTAL) { slide(1, dx); }
        else if ((dx < -W * 0.18 || (v < -0.35 && dx < -24)) && n > 1) { slide(-1, dx); }
        else setTrack(0, 180);
      };
      wrap.addEventListener('touchend', endDrag);
      wrap.addEventListener('touchcancel', endDrag);

      // خيارات الآية: بالضغط المطوّل عليها
      const ayahSheet = (el) => {
        const s = +el.dataset.s, a = +el.dataset.a;
        $$('.ay.sel', root).forEach(x => x.classList.remove('sel'));
        $$('.ay[data-s="' + s + '"][data-a="' + a + '"]', root).forEach(x => x.classList.add('sel'));
        T.buzzTap();
        const text = ayahText(s, a);
        T.sheet('<div class="stack"><div class="small muted">سورة ' + esc(meta(s)[0]) + '، الآية ' + a + ' • صفحة ' + p.page + '</div>' +
          '<div class="quran" style="font-size:22px;line-height:2;text-align:center">' + esc(text) + '</div>' +
          '<button class="btn primary" id="aTaf">' + ic('book') + ' التفسير</button>' +
          '<button class="btn soft" id="aWords">' + ic('list') + ' معاني الكلمات</button>' +
          '<button class="btn soft" id="aPlay">' + ic('headphones') + ' استماع من هذه الآية</button>' +
          '<button class="btn soft" id="aMark">' + ic('star') + ' وصلت هنا (صفحة ' + p.page + ')</button>' +
          '<button class="btn" id="aFav">' + ic('star') + (T.isFav('ayah:' + s + ':' + a) ? ' إزالة من المفضلة' : ' إضافة إلى المفضلة') + '</button>' +
          '<div class="row"><button class="btn grow" id="aCopy">' + ic('copy') + ' نسخ</button><button class="btn grow" id="aShare">' + ic('share') + ' مشاركة</button></div></div>', (sh) => {
          $('#aTaf', sh).onclick = () => { T.closeSheet(); T.go('tafsir', { s, a }); };
          $('#aWords', sh).onclick = () => { T.closeSheet(); setTimeout(() => T.showWordMeaning(s, a, ''), 250); };
          $('#aMark', sh).onclick = () => { T.closeSheet(); markPage(p.page); T.refresh(); };
          $('#aPlay', sh).onclick = () => { T.closeSheet(); playFrom(s, a); };
          $('#aFav', sh).onclick = () => { T.closeSheet(); T.toggleFav({ k: 'ayah:' + s + ':' + a, type: 'ayah', title: 'سورة ' + meta(s)[0] + '، الآية ' + a, text, src: '', s, a }); };
          $('#aCopy', sh).onclick = () => { T.copy('﴿' + text + '﴾ [' + meta(s)[0] + ': ' + a + ']'); T.closeSheet(); };
          $('#aShare', sh).onclick = () => { T.closeSheet(); T.shareImage('﴿' + text + '﴾', 'سورة ' + meta(s)[0] + '، الآية ' + a, ''); };
        });
      };
      let lpTimer = 0, lpFired = false, px = 0, py = 0;
      wrap.addEventListener('pointerdown', (e) => {
        lpFired = false; px = e.clientX; py = e.clientY;
        const el = e.target.closest('.ay'); clearTimeout(lpTimer);
        if (el) lpTimer = setTimeout(() => { lpFired = true; ayahSheet(el); }, 520);
      });
      wrap.addEventListener('pointermove', (e) => { if (Math.abs(e.clientX - px) > 8 || Math.abs(e.clientY - py) > 8) clearTimeout(lpTimer); });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => wrap.addEventListener(ev, () => clearTimeout(lpTimer)));
      wrap.addEventListener('contextmenu', (e) => e.preventDefault());
      wrap.addEventListener('click', (e) => {
        if (lpFired) { lpFired = false; return; }
        if (moved) { moved = false; return; }
        const el = e.target.closest('.ay');
        // معاني الكلمات: الضغطة على كلمة تُظهر معناها
        if (el && Q().words && !Q().memo) {
          const s = +el.dataset.s, a = +el.dataset.a;
          let word = '';
          if (el.closest('.qpage')) {
            const same = $$('.ay[data-s="' + s + '"][data-a="' + a + '"]', el.closest('.qpage'));
            const words = ayahText(s, a).split(/\s+/);
            const i = same.indexOf(el);
            if (i >= 0 && i < words.length) word = words[i];
          }
          $$('.ay.wsel', root).forEach(x => x.classList.remove('wsel')); el.classList.add('wsel');
          T.buzzTap(); T.showWordMeaning(s, a, word); return;
        }
        // وضع الحفظ: الضغطة تُظهر الآية المخفية
        if (el && Q().memo && !el.classList.contains('rev')) {
          $$('.ay[data-s="' + el.dataset.s + '"][data-a="' + el.dataset.a + '"]', root).forEach(x => x.classList.add('rev'));
          T.buzzTap(); return;
        }
        showOv(!MUSHAF.ov);
      });
      const onResize = () => { [-1, 0, 1].forEach(k => { const el = slots[k]; if (el.classList.contains('mblank')) return; if (el.classList.contains('qpage')) fitQ(el, +el.dataset.n); else fit(el); }); };
      window.addEventListener('resize', onResize);
      return () => {
        window.removeEventListener('resize', onResize);
        document.body.classList.remove('mfull', 'mov', 'mroot');
        T.native.call('keepAwake', false);
        if (!P.turning) stopAudio();
        MUSHAF.turn = null;
        clearTimeout(nbTimer); if (anim) clearTimeout(anim.t);
        if (saveT) { clearTimeout(saveT); T.save(); }
      };
    }
  };
  T.register('mushaf', MUSHAF);
  T.register('quran', MUSHAF);

  // ---------- تحميل التلاوة ----------
  const DL = { id: 0, s: 0, done: 0, total: 0, active: false };
  T.dlProg = (id, done, total) => {
    if (id !== DL.id) return;
    DL.done = done; DL.total = total;
    const el = $('#dl_' + DL.s); if (el) el.textContent = wholeSurah() ? 'جاري التحميل ' + done + '%' : 'جاري التحميل ' + done + ' من ' + total;
    const bar = $('#dlb_' + DL.s); if (bar) bar.style.width = Math.round(done / total * 100) + '%';
  };
  T.dlDone = (id, ok) => {
    if (id !== DL.id) return;
    DL.active = false;
    T.toast(ok ? 'اكتمل تحميل سورة ' + meta(DL.s)[0] : 'توقف التحميل، تأكد من الاتصال وأعد المحاولة');
    if (T.current().name === 'qdl') T.refresh();
  };
  T.register('qdl', {
    title: 'التلاوة بدون إنترنت',
    sub: () => reciter()[1],
    render() {
      if (!ensureQuran()) return LOADING;
      if (!T.native.has) return '<div class="empty">التحميل يعمل داخل التطبيق على الهاتف فقط.</div>';
      let st = {};
      try { st = JSON.parse(T.native.call('dlStatus', reciter()[0]) || '{}'); } catch (_) { st = {}; }
      const mb = (Number(T.native.call('dlSize')) || 0) / 1048576;
      return '<div class="stack"><div class="note small">تُحفظ التلاوة داخل الهاتف بصوت <b>' + esc(reciter()[1]) + '</b>، وتعمل بعدها من دون إنترنت. السورة الطويلة قد تأخذ عشرات الميغابايت. المساحة المستخدمة الآن: ' + mb.toFixed(1) + ' ميغابايت.</div>' +
        (DL.active ? '<button class="btn danger" id="dlStop">إيقاف التحميل الجاري</button>' : '') +
        '<div class="card" style="padding:4px 14px">' + window.QURAN.meta.map((m, i) => {
          const s = i + 1, have = st[String(s)] || 0, full = wholeSurah() ? have >= 1 : have >= m[1];
          const busy = DL.active && DL.s === s;
          return '<div class="surah-row" style="flex-wrap:wrap"><span class="n">' + s + '</span><span class="grow"><b>' + esc(m[0]) + '</b><br><span class="small muted" id="dl_' + s + '">' +
            (busy ? (wholeSurah() ? 'جاري التحميل ' + DL.done + '%' : 'جاري التحميل ' + DL.done + ' من ' + DL.total) : full ? 'محمّلة بالكامل' : have ? 'محمّل ' + have + ' من ' + m[1] + ' آية' : m[1] + ' آية') + '</span></span>' +
            (full ? '<button class="btn sm" data-del="' + s + '">' + ic('trash', 16) + '</button>' : '<button class="btn sm ' + (busy ? '' : 'soft') + '" data-get="' + s + '"' + (DL.active ? ' disabled' : '') + '>' + ic('down', 16) + (have ? ' إكمال' : ' تحميل') + '</button>') +
            (busy ? '<div class="bar" style="flex:1 1 100%;margin-top:6px"><i id="dlb_' + s + '" style="width:' + (DL.total ? Math.round(DL.done / DL.total * 100) : 0) + '%"></i></div>' : '') +
            '</div>';
        }).join('') + '</div></div>';
    },
    mount(root) {
      if (!window.QURAN || !T.native.has) return;
      const stop = $('#dlStop', root); if (stop) stop.onclick = () => { T.native.call('dlCancel'); };
      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-get]');
        if (g) {
          const s = +g.dataset.get;
          DL.id++; DL.s = s; DL.done = 0; DL.active = true;
          if (wholeSurah()) { DL.total = 100; T.native.call('dlSurahFile', reciter()[0], s, surahUrl(s), DL.id); }
          else { DL.total = meta(s)[1]; T.native.call('dlSurah', reciter()[0], s, meta(s)[1], DL.id); }
          T.refresh(); return;
        }
        const d = e.target.closest('[data-del]');
        if (d) T.confirm('أتريد حذف تلاوة سورة ' + meta(+d.dataset.del)[0] + ' من الهاتف؟', 'حذف', () => { T.native.call('dlDelete', reciter()[0], +d.dataset.del); T.refresh(); }, true);
      });
    }
  });

  // ---------- البحث في القرآن ----------
  let searchLoading = false;
  function ensureSearch() {
    if (window.QURAN_SEARCH) return true;
    if (!searchLoading) {
      searchLoading = true;
      const sc = document.createElement('script');
      sc.src = 'js/quran-search.js';
      sc.onload = () => { searchLoading = false; const i = $('#qsIn'); if (i) i.dispatchEvent(new Event('input')); };
      document.body.appendChild(sc);
    }
    return false;
  }
  const normAr = (t) => String(t)
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF\u0640]/g, '')
    .replace(/[إأآٱا]/g, 'ا').replace(/[ىی]/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ').trim();

  T.register('qsearch', {
    title: 'البحث في القرآن',
    render(p) {
      ensureQuran(); ensureSearch();
      return '<div class="stack"><input class="input" id="qsIn" placeholder="اكتب كلمة أو جزءاً من آية" autocomplete="off" value="' + esc(p.q || '') + '">' +
        '<div class="small muted" id="qsInfo">اكتب حرفين على الأقل</div><div class="card" style="padding:2px 14px" id="qsRes" hidden></div></div>';
    },
    mount(root, p) {
      const inp = $('#qsIn', root), info = $('#qsInfo', root), res = $('#qsRes', root);
      let tmr = null;
      const run = () => {
        const raw = inp.value.trim(); p.q = raw;
        const v = normAr(raw);
        if (v.length < 2) { info.textContent = 'اكتب حرفين على الأقل'; res.hidden = true; return; }
        if (!window.QURAN_SEARCH || !window.QURAN) { info.textContent = 'جاري تجهيز البحث…'; setTimeout(run, 300); return; }
        const out = []; let count = 0;
        window.QURAN_SEARCH.forEach((sura, si) => sura.forEach((t, ai) => {
          if (t.indexOf(v) >= 0) { count++; if (out.length < 150) out.push([si + 1, ai + 1]); }
        }));
        info.textContent = count ? 'عدد النتائج: ' + count + (count > 150 ? ' (تظهر أول 150)' : '') : 'لا توجد نتائج';
        res.hidden = !count;
        res.innerHTML = out.map(([s, a]) => '<button class="sres" data-s="' + s + '" data-a="' + a + '"><b>' + esc(meta(s)[0]) + '، الآية ' + a + ' • صفحة ' + pageOf(s, a) + '</b><div class="quran">' + esc(ayahText(s, a)) + '</div></button>').join('');
      };
      inp.oninput = () => { clearTimeout(tmr); tmr = setTimeout(run, 250); };
      res.onclick = (e) => { const b = e.target.closest('.sres'); if (b) T.openAyah(+b.dataset.s, +b.dataset.a); };
      if (inp.value) run();
      setTimeout(() => inp.focus(), 100);
    }
  });

  // ---------- التفسير ----------
  function formatTafsir(raw, notes) {
    const paras = String(raw).trim().split(/\n\s*\n|\n/).map(s => s.trim()).filter(Boolean);
    return paras.map(par => {
      let h = esc(par);
      h = h.replace(/\[\[([\s\S]*?)\]\]/g, notes ? '<span class="fn">($1)</span>' : '');
      h = h.replace(/﴿([^﴾]{1,800})﴾/g, '<span class="q">﴿$1﴾</span>');
      if (!h.trim()) return '';
      return '<p>' + h + '</p>';
    }).join('');
  }

  T.register('tafsir', {
    title: (p) => window.QURAN ? 'تفسير سورة ' + meta(p.s)[0] : 'التفسير',
    sub: (p) => 'الآية ' + p.a,
    render(p) {
      if (!ensureQuran()) return LOADING;
      const q = Q();
      const cur = TAFSIRS.find(t => t.id === q.tafsir) || TAFSIRS[0];
      const total = meta(p.s)[1];
      const skel = '<div class="skel"></div><div class="skel"></div><div class="skel" style="width:70%"></div><div class="skel"></div><div class="skel" style="width:85%"></div>';
      return '<div class="stack">' +
        '<div class="aframe"><div class="abadge">' + esc(meta(p.s)[0]) + ' • ' + AR(p.a) + '</div>' +
          '<div class="quran" style="font-size:calc(23px * var(--scale));line-height:2.1;text-align:center">' + esc(ayahText(p.s, p.a)) + '</div></div>' +
        '<div class="tsel" id="tSel">' + TAFSIRS.map(t => '<button data-t="' + t.id + '" class="' + (t.id === cur.id ? 'on' : '') + '"><b>' + t.name + '</b><span>' + t.sub + '</span></button>').join('') + '</div>' +
        '<div class="ttools"><button class="btn sm" id="tSmall" aria-label="تصغير الخط">أ−</button><button class="btn sm" id="tBig" aria-label="تكبير الخط">أ+</button>' +
          '<button class="btn sm' + (q.notes ? ' soft' : '') + '" id="tNotes">' + (q.notes ? 'إخفاء الحواشي' : 'إظهار الحواشي') + '</button>' +
          '<span class="grow"></span><button class="btn sm" id="tCopy">' + ic('copy', 16) + '</button></div>' +
        '<article class="tbody" id="tBody" style="--ts:' + q.tScale + '">' + skel + '</article>' +
        '<div class="tnav">' +
          (p.a > 1 ? '<button class="btn sm" id="tPrev">الآية ' + (p.a - 1) + '</button>' : '<span></span>') +
          '<button class="btn sm soft" id="tPage">' + ic('book', 16) + ' المصحف</button>' +
          (p.a < total ? '<button class="btn sm" id="tNext">الآية ' + (p.a + 1) + '</button>' : '<span></span>') +
        '</div>' +
        '<p class="small muted" style="text-align:center">يُحمَّل من الإنترنت في المرة الأولى، ثم يبقى محفوظاً ويُفتح من دون إنترنت.</p>' +
        '</div>';
    },
    mount(root, p) {
      if (!window.QURAN) return;
      const q = Q();
      const cur = TAFSIRS.find(t => t.id === q.tafsir) || TAFSIRS[0];
      let alive = true, rawText = '';
      const body = $('#tBody', root);
      const show = () => { body.innerHTML = rawText ? formatTafsir(rawText, q.notes) : '<div class="empty">لا يوجد نص لهذه الآية</div>'; };
      const load = () => {
        T.net(tafsirUrls(cur.slug, p.s, p.a), cur.slug + '_' + p.s + '_' + p.a + '.json').then(txt => {
          if (!alive) return;
          try { rawText = JSON.parse(txt).text || ''; } catch (_) { rawText = ''; }
          show();
        }).catch(() => {
          if (!alive) return;
          body.innerHTML = '<div class="empty">تعذّر تحميل التفسير.<br>تأكد من الاتصال بالإنترنت. وقد يأتي تفسير الآية ضمن الآيات التي قبلها.</div>' +
            '<div class="row" style="justify-content:center"><button class="btn sm primary" id="tRetry">إعادة المحاولة</button>' +
            (p.a > 1 ? '<button class="btn sm" id="tBack">تفسير الآية السابقة</button>' : '') + '</div>';
          const r = $('#tRetry', root); if (r) r.onclick = () => { body.innerHTML = '<div class="skel"></div><div class="skel"></div>'; load(); };
          const b = $('#tBack', root); if (b) b.onclick = () => { p.a--; T.refresh(); };
        });
      };
      load();
      $('#tSel', root).onclick = (e) => { const b = e.target.closest('[data-t]'); if (b) { q.tafsir = b.dataset.t; T.save(); T.refresh(); } };
      const size = (d) => { q.tScale = Math.max(0.8, Math.min(1.6, Math.round((q.tScale + d) * 10) / 10)); T.save(); body.style.setProperty('--ts', q.tScale); };
      $('#tSmall', root).onclick = () => size(-0.1);
      $('#tBig', root).onclick = () => size(0.1);
      $('#tNotes', root).onclick = (e) => { q.notes = !q.notes; T.save(); e.currentTarget.textContent = q.notes ? 'إخفاء الحواشي' : 'إظهار الحواشي'; e.currentTarget.classList.toggle('soft', q.notes); if (rawText) show(); };
      $('#tCopy', root).onclick = () => { if (rawText) T.copy(rawText.replace(/\[\[[\s\S]*?\]\]/g, '') + '\n\n— تفسير ' + cur.name); };
      const pv = $('#tPrev', root), nx = $('#tNext', root);
      if (pv) pv.onclick = () => { p.a--; T.refresh(); };
      if (nx) nx.onclick = () => { p.a++; T.refresh(); };
      $('#tPage', root).onclick = () => T.go('mushaf', { page: pageOf(p.s, p.a) });
      return () => { alive = false; };
    }
  });
})();
