/* التسميع: تقرأ من حفظك، وكل كلمة تنطقها صحيحة تظهر، والخطأ يُنبَّه عليه */
(function () {
  'use strict';
  const { $, $$, esc, ICONS } = T;
  const ic = (name, size) => ICONS[name].replace('<svg', '<svg width="' + (size || 18) + '" height="' + (size || 18) + '"');
  const MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>';
  const AR = (n) => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);

  // ---------- تحميل النص الإملائي ----------
  let loading = false;
  function ensureSimple() {
    if (window.QURAN_SIMPLE) return true;
    if (!loading) {
      loading = true;
      const sc = document.createElement('script');
      sc.src = 'js/quran-simple.js';
      sc.onload = () => { loading = false; if (T.current().name === 'tasmee') T.refresh(); };
      document.body.appendChild(sc);
    }
    return false;
  }

  // ---------- المقارنة المرنة ----------
  const norm = (t) => String(t)
    .replace(/[ؐ-ًؚ-ٰٟۖ-ۭ࣓-ࣿـ]/g, '')
    .replace(/[إأآٱ]/g, 'ا').replace(/[ىی]/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ء/g, '')
    .replace(/[^ء-ي\s]/g, '').replace(/\s+/g, ' ').trim();
  // هيكل الكلمة بدون حروف المد (لاختلاف الإملاء مثل: الرحمان/الرحمن، الصلوة/الصلاة)
  const skel = (w) => w.replace(/[اوي]/g, '');
  function lev(a, b) {
    if (a === b) return 0;
    const m = a.length, n = b.length;
    if (!m) return n; if (!n) return m;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[n];
  }
  /** هل الكلمة المسموعة تطابق المتوقعة؟ نتجاهل التشكيل والهمزات وحروف المد */
  function same(heard, expected) {
    if (!heard || !expected) return false;
    if (heard === expected || skel(heard) === skel(expected)) return true;
    // تسامح بحرف واحد فقط للكلمات الطويلة، حتى لا تُقبل كلمة مختلفة (الرحيم ≠ الرحمن)
    return expected.length >= 8 && lev(heard, expected) <= 1;
  }

  // ---------- حالة الجلسة ----------
  const S = { page: 0, words: [], cur: 0, active: false, consumed: 0, lastHeard: '', errors: 0, helped: 0, firstTry: 0, wrongAt: -1, timer: null };

  function build(page) {
    const ay = T.quranPageAyahs(page);
    const words = [];
    ay.forEach(([s, a]) => {
      const text = window.QURAN_SIMPLE[s - 1][a - 1];
      if (a === 1) words.push({ head: s });
      text.split(' ').forEach(w => {
        const n = norm(w);
        if (n) words.push({ t: w, n, s, a, state: 0 });
        else if (words.length && words[words.length - 1].t) words[words.length - 1].t += ' ' + w; // علامات الوقف تلتصق بالكلمة
      });
      words.push({ end: a });
    });
    S.page = page; S.words = words; S.cur = nextIdx(-1); S.consumed = 0; S.errors = 0; S.helped = 0; S.firstTry = 0; S.wrongAt = -1; S.lastHeard = '';
  }
  const isWord = (w) => w && w.n;
  function nextIdx(i) { i++; while (i < S.words.length && !isWord(S.words[i])) i++; return i; }
  const done = () => S.cur >= S.words.length;

  function reveal(i, how) {
    const w = S.words[i];
    if (!w || w.state) return;
    w.state = how; // 1 صحيح من أول مرة، 2 بعد خطأ، 3 بالمساعدة
    if (how === 1) S.firstTry++;
    if (how === 3) S.helped++;
    const el = $('#tw' + i); if (el) el.className = 'tw ' + (how === 3 ? 'help' : how === 2 ? 'fixed' : 'ok');
  }

  function markCurrent() {
    $$('.tw.now').forEach(x => x.classList.remove('now'));
    const el = $('#tw' + S.cur);
    if (el) { el.classList.add('now'); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    const prog = $('#tsProg');
    const total = S.words.filter(isWord).length, got = S.words.filter(w => isWord(w) && w.state).length;
    if (prog) prog.style.width = Math.round(got / total * 100) + '%';
    if (done()) finish();
  }

  function showError(heard) {
    S.errors++;
    const w = S.words[S.cur];
    if (w) w.miss = (w.miss || 0) + 1;
    S.wrongAt = S.cur;
    const box = $('#tsErr');
    if (box) {
      box.hidden = false;
      box.innerHTML = '<b>خطأ</b> • سُمعت: «' + esc(heard) + '». أعد قراءة الكلمة الصحيحة.';
      box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake');
    }
    const el = $('#tw' + S.cur); if (el) { el.classList.remove('bad'); void el.offsetWidth; el.classList.add('bad'); }
    T.buzz(120);
  }
  function clearError() { const box = $('#tsErr'); if (box) box.hidden = true; }

  /** نعالج الكلمات المسموعة. stable=true للنتيجة النهائية (نحكم على كل الكلمات) */
  function process(text, stable) {
    const heard = norm(text).split(' ').filter(Boolean);
    S.lastHeard = text;
    const lh = $('#tsHeard'); if (lh) lh.textContent = text ? 'سُمع: ' + text : '';
    const upto = stable ? heard.length : heard.length - 1; // آخر كلمة جزئية قد تتغير
    while (S.consumed < upto && !done()) {
      const h = heard[S.consumed];
      const exp = S.words[S.cur];
      const n2 = nextIdx(S.cur);
      const exp2 = S.words[n2];
      if (same(h, exp.n)) {
        reveal(S.cur, S.wrongAt === S.cur ? 2 : 1); S.cur = n2; S.consumed++; clearError();
      } else if (exp2 && same(h, exp.n + exp2.n)) { // كلمتان التصقتا (يا أيها ← ياايها)
        reveal(S.cur, 1); reveal(n2, 1); S.cur = nextIdx(n2); S.consumed++; clearError();
      } else if (S.consumed + 1 < heard.length && same(h + heard[S.consumed + 1], exp.n)) { // كلمة انقسمت
        reveal(S.cur, 1); S.cur = n2; S.consumed += 2; clearError();
      } else {
        S.consumed++;
        showError(text.split(/\s+/)[S.consumed - 1] || h);
      }
      markCurrent();
    }
  }

  // ---------- الاتصال بخدمة الكلام ----------
  T.sr = {
    onReady() { const s = $('#tsState'); if (s) s.textContent = 'يستمع… اقرأ من حفظك'; },
    onPartial(list) { if (S.active && list && list[0]) process(list[0], false); },
    onFinal(list) {
      if (!S.active) return;
      if (list && list[0]) process(list[0], true);
      S.consumed = 0; restart();
    },
    onError(code) {
      if (!S.active) return;
      if (code === 6 || code === 7) { S.consumed = 0; restart(); return; }          // سكوت أو لم يُفهم: نعيد الاستماع
      if (code === 8 || code === 5) { setTimeout(restart, 600); return; }            // مشغول
      const msg = code === -1 ? 'خدمة تحويل الكلام غير متوفرة في هذا الهاتف. ثبّت تطبيق Google أو «خدمات التعرف على الكلام».'
        : code === 9 ? 'يحتاج التطبيق إذن الميكروفون.'
        : (code === 2 || code === 1) ? 'تعذّر الاتصال بخدمة التعرف على الكلام، تأكد من الإنترنت.'
        : code === 12 || code === 13 ? 'اللغة العربية غير متوفرة في خدمة الكلام على هذا الهاتف.'
        : 'توقف الاستماع (رمز ' + code + ').';
      stop(); T.toast(msg);
    },
    onPerm(ok) { if (ok) start(); else T.toast('لا يعمل التسميع من دون إذن الميكروفون'); },
    onPaused() { if (S.active) stop(); }
  };
  function restart() { if (S.active && !done()) setTimeout(() => { if (S.active) T.native.call('srStart', 'ar-SA'); }, 150); }
  function start() {
    if (!T.native.has) { T.toast('التسميع يعمل داخل التطبيق على الهاتف'); return; }
    if (!T.native.call('micGranted')) { T.native.call('askMic'); return; }
    S.active = true; S.consumed = 0;
    T.native.call('srStart', 'ar-SA');
    updateMic();
  }
  function stop() {
    S.active = false;
    T.native.call('srCancel');
    updateMic();
  }
  function updateMic() {
    const b = $('#tsMic'); if (b) { b.classList.toggle('on', S.active); b.querySelector('span').textContent = S.active ? 'إيقاف الاستماع' : 'ابدأ التسميع'; }
    const s = $('#tsState'); if (s) s.textContent = S.active ? 'جاري التشغيل…' : 'متوقف';
  }

  function finish() {
    stop();
    const total = S.words.filter(isWord).length;
    const box = $('#tsSum');
    if (!box) return;
    const misses = S.words.filter(w => isWord(w) && w.miss);
    box.hidden = false;
    box.innerHTML = '<div class="h2">' + (S.errors === 0 && S.helped === 0 ? 'ما شاء الله، تسميع بلا أخطاء' : 'انتهت الصفحة') + '</div>' +
      '<div class="row" style="margin-top:10px"><div class="stat"><b>' + S.firstTry + '</b><span>صحيحة من أول مرة</span></div><div class="stat"><b>' + S.errors + '</b><span>أخطاء</span></div><div class="stat"><b>' + S.helped + '</b><span>بالمساعدة</span></div></div>' +
      (misses.length ? '<div class="small" style="margin-top:10px">راجع: ' + misses.map(w => '<b>' + esc(w.t) + '</b> (' + esc(T.quranMeta(w.s)[0]) + ' ' + w.a + ')').join('، ') + '</div>' : '') +
      '<div class="row" style="margin-top:12px">' + (S.page < 604 ? '<button class="btn primary grow" id="tsNextPage">الصفحة التالية</button>' : '') + '<button class="btn grow" id="tsAgain">إعادة الصفحة</button></div>';
    $('#tsNextPage', box) && ($('#tsNextPage', box).onclick = () => { T.current().params.page = S.page + 1; T.refresh(); });
    $('#tsAgain', box).onclick = () => { T.refresh(); };
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  T.register('tasmee', {
    title: 'التسميع',
    sub: (p) => 'صفحة ' + (p.page || 1),
    render(p) {
      if (!T.ensureQuran() || !ensureSimple()) return '<div class="empty">جاري التجهيز…</div>';
      p.page = Math.max(1, Math.min(604, p.page || 1));
      build(p.page);
      const body = S.words.map((w, i) => {
        if (w.head) return '<div class="sh tsh">سورة ' + esc(T.quranMeta(w.head)[0]) + '</div>';
        if (w.end) return '<span class="end">۝' + AR(w.end) + '</span> ';
        return '<span class="tw" id="tw' + i + '">' + esc(w.t) + '</span> ';
      }).join('');
      return '<div class="stack">' +
        '<div class="row between"><button class="btn sm" id="tsPrev"' + (p.page <= 1 ? ' disabled' : '') + '>السابقة</button><b>صفحة ' + p.page + ' • سورة ' + esc(T.quranMeta(T.quranPageAyahs(p.page)[0][0])[0]) + '</b><button class="btn sm" id="tsNext"' + (p.page >= 604 ? ' disabled' : '') + '>التالية</button></div>' +
        '<div class="bar"><i id="tsProg" style="width:0%"></i></div>' +
        '<div class="tsbox" id="tsBox">' + body + '</div>' +
        '<div class="tserr" id="tsErr" hidden></div>' +
        '<div class="card" id="tsSum" hidden></div>' +
        '<div class="small muted" id="tsHeard" style="min-height:1.6em"></div>' +
        '<div class="tsbar">' +
          '<button class="btn sm" id="tsHint">' + ic('eye', 16) + ' تلميح</button>' +
          '<button class="btn mic" id="tsMic">' + MIC + '<span>ابدأ التسميع</span></button>' +
          '<button class="btn sm" id="tsSkip">تخطٍّ</button>' +
        '</div>' +
        '<div class="small muted" style="text-align:center" id="tsState">متوقف</div>' +
        '<p class="note small">اقرأ بصوت واضح وبتأنٍّ. التعرف على الكلام من خدمة Google، وقد يخطئ أحياناً في التلاوة المجوّدة؛ إذا ظهر «خطأ» وأنت متأكد، فاستخدم «تخطٍّ».</p>' +
        '</div>';
    },
    mount(root, p) {
      if (!window.QURAN || !window.QURAN_SIMPLE) return;
      markCurrent();
      const go = (n) => { stop(); p.page = n; T.refresh(); };
      $('#tsPrev', root).onclick = () => go(p.page - 1);
      $('#tsNext', root).onclick = () => go(p.page + 1);
      $('#tsMic', root).onclick = () => S.active ? stop() : start();
      $('#tsHint', root).onclick = () => {
        const w = S.words[S.cur]; if (!w) return;
        const el = $('#tw' + S.cur);
        if (el) { el.dataset.hint = w.t.slice(0, w.t.length > 2 ? 2 : 1); el.classList.add('hint'); }
      };
      $('#tsSkip', root).onclick = () => {
        if (done()) return;
        reveal(S.cur, 3); S.cur = nextIdx(S.cur); clearError(); markCurrent();
      };
      return () => { stop(); };
    }
  });
})();
