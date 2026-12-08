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
      '<button class="item card qz-comp-btn" id="qzComp"><span class="ic">' + ic('users', 22) + '</span><span class="grow"><b>مسابقة</b><span class="small muted">يتناوب الأهل والأصدقاء على الهاتف نفسه، ومن يجمع أكثر يفز</span></span><span class="small muted">‹</span></button>' +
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


  // ———— المسابقة: عدة متسابقين على هاتف واحد بالتناوب ————
  // لا تُحسب إجاباتها في تقدّم صاحب الهاتف
  let comp = null; // {phase, names, n, per, lv, items, t, score}
  const CP = () => (S().comp = S().comp || { names: [], n: 2, per: 5 });
  const defName = (i) => 'المتسابق ' + (i + 1);
  const pName = (i) => (comp.names[i] || '').trim() || defName(i);

  function compSetupHtml() {
    const c = comp;
    const segN = [2, 3, 4, 5, 6].map(v => '<button data-cn="' + v + '" class="' + (c.n === v ? 'on' : '') + '">' + v + '</button>').join('');
    const segP = [3, 5, 10].map(v => '<button data-cp="' + v + '" class="' + (c.per === v ? 'on' : '') + '">' + v + '</button>').join('');
    const segL = LEVELS.map(l => '<button data-cl="' + l[0] + '" class="' + (c.lv === l[0] ? 'on' : '') + '">' + l[1] + '</button>').join('');
    const inputs = Array.from({ length: c.n }, (_, i) => '<div class="cp-name"><span class="cp-num">' + (i + 1) + '</span><input class="input" data-ni="' + i + '" placeholder="' + defName(i) + '" value="' + esc(c.names[i] || '') + '" maxlength="18" autocomplete="off"></div>').join('');
    return '<div class="stack">' +
      '<article class="card cp-intro"><div class="cp-ico">' + ic('trophy', 30) + '</div><p class="h2" style="margin:6px 0 4px">مسابقة</p>' +
        '<p class="small muted" style="margin:0">يأخذ كل متسابق الهاتف في دوره ويجيب عن سؤال، ثم يعطيه للذي بعده. لكل جواب صحيح نقطة، ومن يجمع أكثر يفز.</p></article>' +
      '<p class="sec-title">عدد المتسابقين</p><div class="seg">' + segN + '</div>' +
      '<p class="sec-title">أسماء المتسابقين</p><div class="stack" style="gap:8px">' + inputs + '</div>' +
      '<p class="sec-title">عدد الأسئلة لكل متسابق</p><div class="seg">' + segP + '</div>' +
      '<p class="sec-title">المستوى</p><div class="seg">' + segL + '</div>' +
      '<div class="row"><button class="btn primary grow" id="cpGo">ابدأ المسابقة</button><button class="btn grow" id="cpOut">رجوع</button></div></div>';
  }

  function compStart() {
    const c = comp, need = c.n * c.per;
    let pool = T.QUIZ.filter(q => !c.lv || q.lv === c.lv);
    if (pool.length < need) pool = T.QUIZ.slice();
    c.items = shuffle(pool).slice(0, need).map(q => ({ id: q.id, order: shuffle([0, 1, 2, 3]), chosen: -1 }));
    c.t = 0; c.score = Array(c.n).fill(0); c.phase = 'pass';
    const st = CP(); st.names = c.names.slice(0, 6); st.n = c.n; st.per = c.per; T.save();
  }

  function scoresHtml(cur) {
    return '<div class="cp-scores">' + comp.score.map((v, i) => '<span class="cp-chip' + (i === cur ? ' on' : '') + '"><b>' + esc(pName(i)) + '</b><i>' + v + '</i></span>').join('') + '</div>';
  }

  function compPassHtml() {
    const c = comp, who = c.t % c.n, round = Math.floor(c.t / c.n) + 1;
    return '<div class="stack">' + scoresHtml(who) +
      '<article class="card cp-pass"><span class="small muted">الجولة ' + round + ' من ' + c.per + '</span>' +
        '<p class="cp-turn">دور</p><p class="cp-who">' + esc(pName(who)) + '</p>' +
        '<p class="small muted" style="margin:0">' + (c.t ? 'أعطِ الهاتف إلى ' + esc(pName(who)) + '، ثم اضغط «جاهز».' : 'يبدأ ' + esc(pName(who)) + '، اضغط «جاهز» حين تستعد.') + '</p></article>' +
      '<button class="btn primary block" id="cpReady">جاهز</button>' +
      '<button class="btn block" id="cpStop">إنهاء المسابقة</button></div>';
  }

  function compQHtml() {
    const c = comp, who = c.t % c.n, it = c.items[c.t], q = byId(it.id), answered = it.chosen >= 0, last = c.t + 1 >= c.items.length;
    const opts = it.order.map(k => {
      let cls = 'qz-opt';
      if (answered) { if (k === 0) cls += ' ok'; else if (k === it.chosen) cls += ' no'; }
      return '<button class="' + cls + '" data-ck="' + k + '"' + (answered ? ' disabled' : '') + '>' + esc(q.o[k]) + '</button>';
    }).join('');
    const ok = it.chosen === 0;
    const ex = answered ? '<div class="qz-ex ' + (ok ? 'good' : 'bad') + '"><b>' + (ok ? 'أحسنت يا ' + esc(pName(who)) + '، نقطة لك' : 'الجواب الصحيح: ' + esc(q.o[0])) + '</b>' +
      '<p>' + esc(q.ex) + '</p><div class="small muted">المصدر: ' + esc(q.src) + '</div></div>' +
      '<button class="btn primary block" id="cpNext">' + (last ? 'النتيجة' : 'الدور التالي: ' + esc(pName((c.t + 1) % c.n))) + '</button>' : '';
    return '<div class="stack">' + scoresHtml(who) +
      '<div class="row between"><span class="small muted">سؤال ' + esc(pName(who)) + ' • الجولة ' + (Math.floor(c.t / c.n) + 1) + ' من ' + c.per + '</span><button class="btn sm" id="cpStop">إنهاء</button></div>' +
      '<div class="bar"><i style="width:' + Math.round((c.t + (answered ? 1 : 0)) / c.items.length * 100) + '%"></i></div>' +
      '<article class="card qz-q"><div class="row between"><span class="badge">' + esc(chName(q.ch)) + '</span><span class="small muted">' + LV_NAME[q.lv] + '</span></div>' +
        '<p class="qz-text">' + esc(q.q) + '</p></article>' +
      '<div class="qz-opts">' + opts + '</div>' + ex + '</div>';
  }

  function compEndHtml() {
    const c = comp;
    const asked = Array(c.n).fill(0);
    c.items.forEach((it, t) => { if (it.chosen >= 0) asked[t % c.n]++; });
    const rank = c.score.map((v, i) => ({ i, v, a: asked[i] })).sort((a, b) => b.v - a.v || a.i - b.i);
    const top = rank[0].v, winners = rank.filter(r => r.v === top);
    let head;
    if (!c.items.some(x => x.chosen >= 0)) head = '<p class="cp-who" style="font-size:22px">انتهت المسابقة قبل أن تبدأ</p>';
    else if (winners.length === c.n) head = '<p class="cp-turn">تعادل</p><p class="cp-who">الجميع متساوون</p>';
    else if (winners.length > 1) head = '<p class="cp-turn">تعادل في المركز الأول</p><p class="cp-who">' + winners.map(w => esc(pName(w.i))).join(' و') + '</p>';
    else head = '<p class="cp-turn">الفائز</p><p class="cp-who">' + esc(pName(winners[0].i)) + '</p>';
    let place = 0, prev = null;
    const rows = rank.map((r, k) => { if (r.v !== prev) { place = k + 1; prev = r.v; } return '<div class="item cp-row' + (r.v === top && top > 0 ? ' win' : '') + '"><span class="cp-num">' + place + '</span><span class="grow"><b>' + esc(pName(r.i)) + '</b></span><span class="cp-pts">' + r.v + '<span class="small muted"> من ' + r.a + '</span></span></div>'; }).join('');
    return '<div class="stack">' +
      '<article class="card cp-pass cp-end"><div class="cp-ico">' + ic('trophy', 34) + '</div>' + head + '</article>' +
      '<p class="sec-title">الترتيب</p><div class="card list">' + rows + '</div>' +
      '<p class="small muted" style="text-align:center;margin:0">جزاكم الله خيراً، وبارك في مجلسكم.</p>' +
      '<div class="row"><button class="btn primary grow" id="cpAgain">مسابقة جديدة</button><button class="btn grow" id="cpOut">رجوع</button></div></div>';
  }

  function compHtml() {
    if (comp.phase === 'setup') return compSetupHtml();
    if (comp.phase === 'pass') return compPassHtml();
    if (comp.phase === 'q') return compQHtml();
    return compEndHtml();
  }
  function compOpen() {
    const st = CP();
    comp = { phase: 'setup', names: (st.names || []).slice(), n: st.n || 2, per: st.per || 5, lv: S().lv || 0 };
  }

  T.register('quiz', {
    title: 'اختبار السيرة',
    sub: 'سيرة النبي ﷺ وأصحابه',
    render() {
      if (comp) return compHtml();
      if (!sess) return homeHtml();
      return sess.i >= sess.items.length ? resultHtml() : questionHtml();
    },
    mount(root) {
      const redraw = () => { T.refresh(); const sc = document.scrollingElement; if (sc) sc.scrollTop = 0; };
      root.addEventListener('input', (e) => {
        const inp = e.target.closest('[data-ni]'); if (inp && comp) comp.names[+inp.dataset.ni] = inp.value;
      });
      root.addEventListener('click', (e) => {
        const t = e.target;
        if (comp) {
          const b = (sel) => t.closest(sel);
          let x;
          if ((x = b('[data-cn]'))) { comp.n = +x.dataset.cn; T.refresh(); return; }
          if ((x = b('[data-cp]'))) { comp.per = +x.dataset.cp; T.refresh(); return; }
          if ((x = b('[data-cl]'))) { comp.lv = +x.dataset.cl; T.refresh(); return; }
          if (b('#cpGo')) { compStart(); redraw(); return; }
          if (b('#cpOut')) { comp = null; redraw(); return; }
          if (b('#cpReady')) { comp.phase = 'q'; redraw(); return; }
          if (b('#cpStop')) { comp.phase = 'end'; redraw(); return; }
          if (b('#cpAgain')) { comp.phase = 'setup'; redraw(); return; }
          if (b('#cpNext')) { comp.t++; comp.phase = comp.t >= comp.items.length ? 'end' : 'pass'; redraw(); return; }
          if ((x = b('[data-ck]')) && comp.phase === 'q' && !x.disabled) {
            const it = comp.items[comp.t]; if (it.chosen >= 0) return;
            it.chosen = +x.dataset.ck;
            if (it.chosen === 0) { comp.score[comp.t % comp.n]++; T.buzzTap(); } else T.buzzStrong();
            T.refresh();
          }
          return;
        }
        if (t.closest('#qzComp')) { compOpen(); redraw(); return; }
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
