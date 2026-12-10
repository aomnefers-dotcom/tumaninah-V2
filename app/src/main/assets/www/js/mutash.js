/* «المتشابهات للحفّاظ»: مجموعات الآيات المتشابهة لفظاً، والفروق بينها ملوّنة، مع اختبار يميّز بينها.
   المجموعات مستخرجة بمقارنة نصوص الآيات كلمةً كلمة (data/mutash.js). */
(function () {
  'use strict';
  const { $, esc } = T;
  const AR = (n) => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const norm = (t) => String(t).replace(/[ؐ-ًؚ-ٰٟۖ-ۭـࣰ-ࣿ]/g, '').replace(/[ٱأإآ]/g, 'ا').replace(/[ىی]/g, 'ي').replace(/ک/g, 'ك');
  T.qnorm = norm;

  let loading = false;
  function need(cb) {
    if (!window.QURAN && T.ensureQuran) T.ensureQuran();
    const ready = () => window.QURAN && T.MUTASH;
    if (ready()) return cb();
    if (!T.MUTASH && !loading) { loading = true; const sc = document.createElement('script'); sc.src = 'data/mutash.js'; document.body.appendChild(sc); }
    let n = 0; const w = setInterval(() => { if (ready() || ++n > 80) { clearInterval(w); cb(); } }, 120);
  }
  const text = (s, a) => window.QURAN.s[s - 1][a - 1];
  const sname = (s) => T.quranMeta ? T.quranMeta(s)[0] : '';
  const ref = (s, a) => sname(s) + ' ' + AR(a);

  /** كلمات الآية مع تعليم ما يخالف الآية المرجعية (أطول تطابق مشترك) */
  function diffWords(words, other) {
    const A = words.map(norm), B = other.map(norm), m = A.length, n = B.length;
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = m - 1; i >= 0; i--) for (let j = n - 1; j >= 0; j--) dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    const keep = new Array(m).fill(false); let i = 0, j = 0;
    while (i < m && j < n) { if (A[i] === B[j]) { keep[i] = true; i++; j++; } else if (dp[i + 1][j] >= dp[i][j + 1]) i++; else j++; }
    return words.map((w, k) => keep[k] ? esc(w) : '<b class="mt-d">' + esc(w) + '</b>').join(' ');
  }
  function groupHtml(g, gi) {
    const W = g.map(([s, a]) => text(s, a).split(/\s+/));
    return '<article class="card mt-g" data-g="' + gi + '"><div class="mt-h"><b>' + AR(g.length) + ' آيات متشابهة</b><button class="btn sm soft" data-quiz="' + gi + '">اختبرني</button></div>' +
      g.map(([s, a], k) => '<div class="mt-a"><div class="mt-r"><span>' + esc(ref(s, a)) + '</span><button class="mt-open" data-s="' + s + '" data-a="' + a + '">في المصحف</button></div><div class="quran mt-q">' + diffWords(W[k], W[k === 0 ? 1 : 0]) + '</div></div>').join('') + '</article>';
  }
  const st = () => (T.state.mutash = T.state.mutash || { surah: 0 });

  T.register('mutash', {
    title: 'المتشابهات للحفّاظ',
    render() {
      if (!window.QURAN || !T.MUTASH) return '<div class="stack"><div class="skel"></div><div class="skel"></div><div class="skel"></div></div>';
      const sel = st().surah;
      const G = T.MUTASH.map((g, i) => [g, i]).filter(([g]) => !sel || g.some(([s]) => s === sel));
      const surahs = [...new Set(T.MUTASH.flat().map(x => x[0]))].sort((a, b) => a - b);
      return '<div class="stack">' +
        '<p class="small muted" style="margin:0;line-height:1.9">آياتٌ يتشابه لفظها فيلتبس على الحافظ، والكلمات المختلفة ملوّنة. المجموع ' + AR(T.MUTASH.length) + ' مجموعة.</p>' +
        '<div class="row" style="gap:8px"><select class="input grow" id="mtS"><option value="0">كل السور</option>' + surahs.map(s => '<option value="' + s + '"' + (s === sel ? ' selected' : '') + '>سورة ' + esc(sname(s)) + '</option>').join('') + '</select><button class="btn primary" id="mtRand">اختبار عشوائي</button></div>' +
        (G.length ? G.slice(0, 60).map(([g, i]) => groupHtml(g, i)).join('') : '<div class="empty">لا توجد متشابهات في هذه السورة</div>') +
        (G.length > 60 ? '<p class="small muted" style="text-align:center">اختر سورة لعرض متشابهاتها</p>' : '') +
        '</div>';
    },
    mount(root) {
      if (!window.QURAN || !T.MUTASH) { need(() => { if (T.current().name === 'mutash') T.refresh(); }); return; }
      $('#mtS', root).onchange = (e) => { st().surah = +e.target.value; T.save(); T.refresh(); };
      $('#mtRand', root).onclick = () => quiz(Math.floor(Math.random() * T.MUTASH.length));
      root.addEventListener('click', (e) => {
        const q = e.target.closest('[data-quiz]'); if (q) { quiz(+q.dataset.quiz); return; }
        const o = e.target.closest('.mt-open'); if (o) T.openAyah(+o.dataset.s, +o.dataset.a);
      });
    }
  });

  /** اختبار: تُعرض آية من المجموعة، وتختار موضعها الصحيح */
  function quiz(gi) {
    const g = T.MUTASH[gi]; if (!g) return;
    const k = Math.floor(Math.random() * g.length), [s, a] = g[k];
    const opts = g.map(([s2, a2], i) => ({ s: s2, a: a2, ok: i === k })).sort(() => Math.random() - 0.5);
    T.sheet('<p class="h2" style="margin:0 0 6px">أين وردت هذه الآية؟</p><div class="quran" style="font-size:21px;line-height:2.1;text-align:center">' + esc(text(s, a)) + '</div>' +
      '<div class="stack" style="gap:8px;margin-top:12px" id="mtO">' + opts.map((o, i) => '<button class="btn block ab-opt" data-i="' + i + '">سورة ' + esc(sname(o.s)) + '، الآية ' + AR(o.a) + '</button>').join('') + '</div><div id="mtR"></div>', (sh) => {
      $('#mtO', sh).onclick = (e) => {
        const b = e.target.closest('[data-i]'); if (!b) return;
        const ok = opts[+b.dataset.i].ok;
        sh.querySelectorAll('.ab-opt').forEach((x, i) => { x.disabled = true; if (opts[i].ok) x.classList.add('right'); });
        if (!ok) b.classList.add('wrong');
        T.buzzTap();
        $('#mtR', sh).innerHTML = '<p style="margin:12px 0 0;font-weight:700;color:' + (ok ? 'var(--green)' : 'var(--red,#B4533F)') + '">' + (ok ? 'أحسنت' : 'انتبه للكلمات الملوّنة في المقارنة') + '</p><button class="btn block" id="mtN" style="margin-top:10px">سؤال آخر</button>';
        $('#mtN', sh).onclick = () => { T.closeSheet(); setTimeout(() => quiz(Math.floor(Math.random() * T.MUTASH.length)), 250); };
      };
    });
  }
  T.mutashQuiz = () => need(() => quiz(Math.floor(Math.random() * (T.MUTASH || []).length)));
})();
