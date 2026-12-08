/* اختبار السيرة: أسئلة تعليمية عن سيرة النبي ﷺ وأصحابه، مع شرح ومصدر بعد كل جواب */
(function () {
  'use strict';
  const { $, $$, esc, ICONS } = T;
  const LEVELS = [[0, 'الكل'], [1, 'سهل'], [2, 'متوسط'], [3, 'متقدم']];
  const LV_NAME = { 1: 'سهل', 2: 'متوسط', 3: 'متقدم' };
  const PER = 10;

  const S = () => (T.state.quiz = T.state.quiz || { right: {}, wrong: {}, lv: 0 });
  const byId = (id) => T.QUIZ.find(q => q.id === id);
  const chName = (ch) => (T.QUIZ_CHAPTERS.find(c => c[0] === ch) || [, ''])[1];
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const ic = (n, s) => (ICONS[n] || '').replace('<svg', '<svg width="' + (s || 20) + '" height="' + (s || 20) + '"');

  /** تسجيل الجواب: الصحيح يُحذف من الأخطاء، والخطأ يُضاف إليها */
  function record(id, ok) {
    const st = S();
    if (ok) { st.right[id] = 1; delete st.wrong[id]; }
    else { st.wrong[id] = 1; delete st.right[id]; }
    T.save();
  }

  /** اختيار أسئلة الجولة: غير المتقنة أولاً ثم الباقي */
  function pickSession(kind, ch) {
    const st = S(), lv = st.lv || 0;
    let pool;
    if (kind === 'review') pool = Object.keys(st.wrong).map(byId).filter(Boolean);
    else pool = T.QUIZ.filter(q => (kind !== 'chapter' || q.ch === ch) && (!lv || q.lv === lv));
    const fresh = shuffle(pool.filter(q => !st.right[q.id]));
    const known = shuffle(pool.filter(q => st.right[q.id]));
    const list = fresh.concat(known).slice(0, PER);
    return list.map(q => ({ id: q.id, order: shuffle([0, 1, 2, 3]), chosen: -1 }));
  }

  let sess = null; // {kind, ch, title, items, i}

  function startSession(kind, ch) {
    const items = pickSession(kind, ch);
    if (!items.length) { T.toast(kind === 'review' ? 'لا توجد أخطاء للمراجعة' : 'لا توجد أسئلة بهذا المستوى هنا'); return false; }
    sess = { kind, ch, title: kind === 'chapter' ? chName(ch) : kind === 'review' ? 'مراجعة أخطائي' : 'أسئلة متنوعة', items, i: 0 };
    return true;
  }

  // ———— الصفحة الرئيسية للاختبار ————
  function homeHtml() {
    const st = S(), total = T.QUIZ.length, right = Object.keys(st.right).filter(byId).length, wrong = Object.keys(st.wrong).filter(byId).length;
    const chRows = T.QUIZ_CHAPTERS.map(c => {
      const qs = T.QUIZ.filter(q => q.ch === c[0]), r = qs.filter(q => st.right[q.id]).length;
      const pct = qs.length ? Math.round(r / qs.length * 100) : 0;
      return '<button class="item qz-ch" data-ch="' + c[0] + '"><span class="ic">' + ic(c[2], 20) + '</span>' +
        '<span class="grow"><b>' + esc(c[1]) + '</b><span class="qz-mini"><i style="width:' + pct + '%"></i></span></span>' +
        '<span class="small muted">' + r + ' / ' + qs.length + '</span></button>';
    }).join('');
    return '<div class="stack">' +
      '<article class="card qz-sum"><div class="row between"><b>ما تعلّمته</b><span class="small muted">' + right + ' من ' + total + ' سؤالاً</span></div>' +
        '<div class="bar" style="margin-top:10px"><i style="width:' + Math.round(right / total * 100) + '%"></i></div>' +
        '<p class="small muted" style="margin:10px 0 0">أسئلة تعليمية مستندة إلى الصحيحين وكتب السيرة المعتمدة، وبعد كل جواب شرح قصير ومصدره.</p></article>' +
      '<div class="seg" id="qzLv">' + LEVELS.map(l => '<button data-lv="' + l[0] + '" class="' + ((st.lv || 0) === l[0] ? 'on' : '') + '">' + l[1] + '</button>').join('') + '</div>' +
      '<div class="row"><button class="btn primary grow" id="qzRand">' + ic('reset', 18) + ' عشرة أسئلة</button>' +
        '<button class="btn grow" id="qzRev"' + (wrong ? '' : ' disabled') + '>' + ic('undo', 18) + ' مراجعة أخطائي' + (wrong ? ' (' + wrong + ')' : '') + '</button></div>' +
      '<p class="sec-title">المراحل</p><div class="card list">' + chRows + '</div></div>';
  }

  // ———— السؤال ————
  function questionHtml() {
    const it = sess.items[sess.i], q = byId(it.id), n = sess.items.length, answered = it.chosen >= 0;
    const opts = it.order.map(k => {
      let cls = 'qz-opt';
      if (answered) { if (k === 0) cls += ' ok'; else if (k === it.chosen) cls += ' no'; }
      return '<button class="' + cls + '" data-k="' + k + '"' + (answered ? ' disabled' : '') + '>' + esc(q.o[k]) + '</button>';
    }).join('');
    const ok = it.chosen === 0;
    const ex = answered ? '<div class="qz-ex ' + (ok ? 'good' : 'bad') + '"><b>' + (ok ? 'أحسنت، جوابك صحيح' : 'الجواب الصحيح: ' + esc(q.o[0])) + '</b>' +
      '<p>' + esc(q.ex) + '</p><div class="small muted">المصدر: ' + esc(q.src) + '</div></div>' +
      '<button class="btn primary block" id="qzNext">' + (sess.i + 1 < n ? 'السؤال التالي' : 'النتيجة') + '</button>' : '';
    return '<div class="stack">' +
      '<div class="row between"><span class="small muted">' + esc(sess.title) + ' • السؤال ' + (sess.i + 1) + ' من ' + n + '</span><button class="btn sm" id="qzEnd">إنهاء</button></div>' +
      '<div class="bar"><i style="width:' + Math.round((sess.i + (answered ? 1 : 0)) / n * 100) + '%"></i></div>' +
      '<article class="card qz-q"><div class="row between"><span class="badge">' + esc(chName(q.ch)) + '</span><span class="small muted">' + LV_NAME[q.lv] + '</span></div>' +
        '<p class="qz-text">' + esc(q.q) + '</p></article>' +
      '<div class="qz-opts">' + opts + '</div>' + ex + '</div>';
  }

  function resultHtml() {
    const n = sess.items.length, r = sess.items.filter(x => x.chosen === 0).length;
    const wrongList = sess.items.filter(x => x.chosen !== 0).map(x => byId(x.id));
    return '<div class="stack">' +
      '<article class="card qz-res"><div class="qz-score">' + r + '<span> / ' + n + '</span></div>' +
        '<p>' + (r === n ? 'أحسنت، أجبت عن الأسئلة كلها إجابة صحيحة.' : r >= n * 0.7 ? 'أحسنت، وما فاتك يعود إليك في «مراجعة أخطائي».' : 'لا بأس، العلم بالتكرار، وما فاتك يعود إليك في «مراجعة أخطائي».') + '</p></article>' +
      (wrongList.length ? '<p class="sec-title">ما فاتك</p><div class="card list">' + wrongList.map(q => '<div class="item"><span class="grow"><span class="small">' + esc(q.q) + '</span><br><b class="qz-right">' + esc(q.o[0]) + '</b></span></div>').join('') + '</div>' : '') +
      '<div class="row"><button class="btn primary grow" id="qzAgain">جولة أخرى</button><button class="btn grow" id="qzBack">المراحل</button></div></div>';
  }

  T.register('quiz', {
    title: 'اختبار السيرة',
    sub: 'سيرة النبي ﷺ وأصحابه',
    render() {
      if (!sess) return homeHtml();
      return sess.i >= sess.items.length ? resultHtml() : questionHtml();
    },
    mount(root) {
      const redraw = () => { T.refresh(); const sc = document.scrollingElement; if (sc) sc.scrollTop = 0; };
      root.addEventListener('click', (e) => {
        const t = e.target;
        const ch = t.closest('[data-ch]');
        if (ch) { if (startSession('chapter', ch.dataset.ch)) redraw(); return; }
        const lv = t.closest('#qzLv [data-lv]');
        if (lv) { S().lv = +lv.dataset.lv; T.save(); T.refresh(); return; }
        if (t.closest('#qzRand')) { if (startSession('random')) redraw(); return; }
        if (t.closest('#qzRev')) { if (startSession('review')) redraw(); return; }
        if (t.closest('#qzEnd') || t.closest('#qzBack')) { sess = null; redraw(); return; }
        if (t.closest('#qzAgain')) { const k = sess.kind, c = sess.ch; sess = null; startSession(k, c); redraw(); return; }
        if (t.closest('#qzNext')) { sess.i++; redraw(); return; }
        const opt = t.closest('.qz-opt');
        if (opt && sess && !opt.disabled) {
          const it = sess.items[sess.i];
          if (it.chosen >= 0) return;
          it.chosen = +opt.dataset.k;
          record(it.id, it.chosen === 0);
          if (it.chosen === 0) T.buzzTap(); else T.buzzStrong();
          T.refresh();
        }
      });
    }
  });

  // ———— سؤال اليوم في الرئيسية ————
  function qodIndex() {
    const d = new Date(), start = new Date(2026, 0, 1);
    const days = Math.floor((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - start) / 864e5);
    return ((days * 37) % T.QUIZ.length + T.QUIZ.length) % T.QUIZ.length;
  }
  T.quizCardHtml = function () {
    const q = T.QUIZ[qodIndex()], day = T.state.day, chosen = day.qod && day.qod.id === q.id ? day.qod.k : -1;
    const order = (day.qod && day.qod.id === q.id && day.qod.order) || [0, 1, 2, 3];
    const opts = order.map(k => {
      let cls = 'qz-opt';
      if (chosen >= 0) { if (k === 0) cls += ' ok'; else if (k === chosen) cls += ' no'; }
      return '<button class="' + cls + '" data-qod="' + k + '"' + (chosen >= 0 ? ' disabled' : '') + '>' + esc(q.o[k]) + '</button>';
    }).join('');
    return '<article class="dcard qod-card"><div class="row between"><div class="lbl">سؤال اليوم</div><button class="btn sm" data-go="quiz">المزيد</button></div>' +
      '<p class="qz-text" style="margin:6px 0 10px">' + esc(q.q) + '</p><div class="qz-opts">' + opts + '</div>' +
      (chosen >= 0 ? '<p class="small" style="margin:10px 0 0">' + esc(q.ex) + '</p><div class="source">' + esc(q.src) + '</div>' : '') + '</article>';
  };
  /** يُستدعى من الرئيسية عند الضغط على خيار */
  T.quizCardAnswer = function (k) {
    const q = T.QUIZ[qodIndex()], day = T.state.day;
    if (day.qod && day.qod.id === q.id && day.qod.k >= 0) return;
    day.qod = { id: q.id, k, order: (day.qod && day.qod.id === q.id && day.qod.order) || [0, 1, 2, 3] };
    record(q.id, k === 0);
    if (k === 0) T.buzzTap(); else T.buzzStrong();
  };
  /** ترتيب ثابت للخيارات طوال اليوم */
  T.quizCardPrepare = function () {
    const q = T.QUIZ[qodIndex()], day = T.state.day;
    if (!day.qod || day.qod.id !== q.id) { day.qod = { id: q.id, k: -1, order: shuffle([0, 1, 2, 3]) }; T.save(); }
  };
})();
