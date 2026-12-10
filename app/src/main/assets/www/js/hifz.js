/* «مشغّل الحفظ»: تختار مقطعاً من سورة، فتتكرر كل آية عدداً تختاره، ثم يتكرر المقطع كاملاً، بمهلة بين التكرارات وبالقارئ الذي تختاره */
(function () {
  'use strict';
  const { $, esc, ICONS } = T;
  const AR = (n) => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const ic = (name, size) => ICONS[name].replace('<svg', '<svg width="' + (size || 18) + '" height="' + (size || 18) + '"');
  const REPS = [1, 2, 3, 5, 7, 10, 20];
  const ROUNDS = [1, 2, 3, 5, 10, 0]; // 0 = بلا توقف
  const GAPS = [0, 1, 2, 3, 5, 10];
  const S = () => {
    const st = (T.state.hifz = T.state.hifz || {});
    if (!st.s) Object.assign(st, { s: 67, a1: 1, a2: 5, rep: 3, round: 5, gap: 3, rec: '' });
    return st;
  };
  const meta = (s) => window.QURAN.meta[s - 1];
  const recs = () => T.AYAH_RECITERS || [['Husary_128kbps', 'محمود خليل الحصري']];
  const rec = () => { const r = S().rec || (T.quranReciterId ? T.quranReciterId() : ''); return recs().find(x => x[0] === r) || recs()[0]; };
  const roundTxt = (n) => n ? AR(n) + (n === 1 ? ' مرة' : n <= 10 ? ' مرات' : ' مرة') : 'بلا توقف';
  const repTxt = (n) => AR(n) + (n === 1 ? ' مرة' : n <= 10 ? ' مرات' : ' مرة');
  const gapTxt = (n) => n ? AR(n) + (n === 1 ? ' ثانية' : n <= 10 ? ' ثوانٍ' : ' ثانية') : 'بلا مهلة';

  // ———— المشغّل ————
  const P = { audio: null, on: false, paused: false, a: 0, rep: 1, round: 1, timer: null };
  function stop() {
    clearTimeout(P.timer); P.timer = null;
    if (P.audio) { try { P.audio.pause(); P.audio.removeAttribute('src'); P.audio.load(); } catch (_) {} }
    P.on = false; P.paused = false;
  }
  T.hifzStop = stop;
  function playCur() {
    const st = S();
    clearTimeout(P.timer); P.timer = null;
    if (!P.audio) {
      P.audio = new Audio();
      P.audio.addEventListener('ended', next);
      P.audio.addEventListener('error', () => { if (P.on) { T.toast('تعذّر تشغيل التلاوة، تأكد من الاتصال بالإنترنت'); stop(); paint(); } });
    }
    P.audio.src = T.ayahUrlFor(rec()[0], st.s, P.a);
    P.audio.play().catch(() => {});
    paint();
  }
  function next() {
    if (!P.on) return;
    const st = S();
    if (P.rep < st.rep) P.rep++;
    else {
      P.rep = 1;
      if (P.a < st.a2) P.a++;
      else if (!st.round || P.round < st.round) { P.round++; P.a = st.a1; }
      else { stop(); paint(); T.toast('أتممت تكرار المقطع، بارك الله فيك'); return; }
    }
    paint();
    const g = (st.gap || 0) * 1000;
    if (g) P.timer = setTimeout(() => { if (P.on && !P.paused) playCur(); }, g); else playCur();
  }
  function start() {
    const st = S();
    if (T.quranStop) T.quranStop();
    P.on = true; P.paused = false; P.rep = 1; P.round = 1;
    if (!(P.a >= st.a1 && P.a <= st.a2)) P.a = st.a1;
    playCur();
  }
  function toggle() {
    if (!P.on) return start();
    if (P.paused) { P.paused = false; if (P.audio && P.audio.src && !P.timer) P.audio.play().catch(() => {}); else playCur(); }
    else { P.paused = true; clearTimeout(P.timer); P.timer = null; if (P.audio) P.audio.pause(); }
    paint();
  }
  function jump(d) {
    const st = S();
    P.a = Math.max(st.a1, Math.min(st.a2, (P.a || st.a1) + d)); P.rep = 1;
    if (P.on && !P.paused) playCur(); else paint();
  }

  // ———— الرسم ————
  function progress() {
    const st = S(), n = st.a2 - st.a1 + 1, per = n * st.rep;
    if (!P.on && !P.paused) return 0;
    const done = ((P.round - 1) % (st.round || 1)) * per + (P.a - st.a1) * st.rep + (P.rep - 1);
    return Math.min(100, done / (per * (st.round || 1)) * 100);
  }
  function paint() {
    const root = $('#hzRoot'); if (!root) return;
    const st = S(), a = P.a >= st.a1 && P.a <= st.a2 ? P.a : st.a1;
    const txt = (window.QURAN.s[st.s - 1] || [])[a - 1] || '';
    $('#hzAyah', root).textContent = txt;
    $('#hzAyah', root).classList.toggle('hid', !!st.hide);
    $('#hzStat', root).textContent = 'الآية ' + AR(a) + ' • التكرار ' + AR(P.on ? P.rep : 1) + ' من ' + AR(st.rep) + ' • المقطع ' + AR(P.on ? P.round : 1) + (st.round ? ' من ' + AR(st.round) : '');
    $('#hzBar', root).style.width = progress().toFixed(1) + '%';
    $('#hzPlay', root).innerHTML = (P.on && !P.paused) ? ic('pause', 26) : ic('play', 26);
    $('#hzHide', root).classList.toggle('on', !!st.hide);
  }

  function pickSheet(title, opts, cur, cb) {
    T.sheet('<h3 style="margin:0 0 10px">' + esc(title) + '</h3><div class="chips">' +
      opts.map(o => '<button class="chip' + (String(o[0]) === String(cur) ? ' on' : '') + '" data-v="' + esc(String(o[0])) + '">' + esc(o[1]) + '</button>').join('') + '</div>',
    (sh) => { sh.onclick = (e) => { const b = e.target.closest('[data-v]'); if (!b) return; T.closeSheet(); cb(b.dataset.v); }; });
  }
  function rangeSheet() {
    const st = S();
    const surahOpts = window.QURAN.meta.map((m, i) => '<option value="' + (i + 1) + '"' + (i + 1 === st.s ? ' selected' : '') + '>' + (i + 1) + ' • ' + esc(m[0]) + '</option>').join('');
    const ayOpts = (n, sel) => Array.from({ length: n }, (_, i) => '<option value="' + (i + 1) + '"' + (i + 1 === sel ? ' selected' : '') + '>' + AR(i + 1) + '</option>').join('');
    T.sheet('<h3 style="margin:0 0 12px">المقطع</h3>' +
      '<label class="small muted">السورة</label><select class="input" id="hzS">' + surahOpts + '</select>' +
      '<div class="row" style="gap:10px;margin-top:10px"><div class="grow"><label class="small muted">من الآية</label><select class="input" id="hzA1"></select></div>' +
      '<div class="grow"><label class="small muted">إلى الآية</label><select class="input" id="hzA2"></select></div></div>' +
      '<button class="btn primary block" id="hzOk" style="margin-top:14px">تم</button>',
    (sh) => {
      const fill = (keep) => {
        const n = meta(+$('#hzS', sh).value)[1];
        const a1 = keep ? Math.min(st.a1, n) : 1, a2 = keep ? Math.min(st.a2, n) : Math.min(5, n);
        $('#hzA1', sh).innerHTML = ayOpts(n, a1); $('#hzA2', sh).innerHTML = ayOpts(n, a2);
      };
      fill(true);
      $('#hzS', sh).onchange = () => fill(false);
      $('#hzA1', sh).onchange = () => { if (+$('#hzA2', sh).value < +$('#hzA1', sh).value) $('#hzA2', sh).value = $('#hzA1', sh).value; };
      $('#hzA2', sh).onchange = () => { if (+$('#hzA2', sh).value < +$('#hzA1', sh).value) $('#hzA1', sh).value = $('#hzA2', sh).value; };
      $('#hzOk', sh).onclick = () => {
        stop();
        st.s = +$('#hzS', sh).value; st.a1 = +$('#hzA1', sh).value; st.a2 = Math.max(st.a1, +$('#hzA2', sh).value); P.a = st.a1;
        T.save(); T.closeSheet(); T.refresh(true);
      };
    });
  }

  T.register('hifz', {
    title: 'مشغّل الحفظ',
    sub: 'كرّر حتى تحفظ',
    render() {
      if (!window.QURAN) { T.ensureQuran(); return '<div class="stack"><div class="skel" style="height:220px"></div></div>'; }
      const st = S(), m = meta(st.s);
      return '<div class="stack hz" id="hzRoot">' +
        '<button class="hz-card hz-rng" id="hzRange"><div class="row between"><span>من</span><b>' + esc(m[0]) + ' ' + AR(st.a1) + '</b></div><div class="row between"><span>إلى</span><b>' + esc(m[0]) + ' ' + AR(st.a2) + '</b></div></button>' +
        '<div class="hz-card">' +
          '<button class="hz-li" id="hzRep"><span>تكرار كل آية</span><b>' + repTxt(st.rep) + '</b></button>' +
          '<button class="hz-li" id="hzRound"><span>تكرار المقطع كاملاً</span><b>' + roundTxt(st.round) + '</b></button>' +
          '<button class="hz-li" id="hzGap"><span>مهلة بين التكرارات</span><b>' + gapTxt(st.gap) + '</b></button>' +
          '<button class="hz-li" id="hzRec"><span>القارئ</span><b class="w">' + esc(rec()[1]) + '</b></button>' +
        '</div>' +
        '<div class="hz-card hz-now"><div class="hz-ayah" id="hzAyah"></div><div class="hz-stat" id="hzStat"></div><div class="hz-bar"><i id="hzBar"></i></div>' +
          '<button class="hz-hide" id="hzHide">' + ic('eye', 15) + ' إخفاء النص لاختبار حفظك</button></div>' +
        '<div class="hz-ctl"><button class="hz-sk" id="hzPrev" aria-label="الآية السابقة">⏭</button><button class="hz-play" id="hzPlay" aria-label="تشغيل"></button><button class="hz-sk" id="hzNext" aria-label="الآية التالية">⏮</button></div>' +
        '<p class="hz-note">التلاوة تحتاج اتصالاً بالإنترنت، إلا إذا حمّلت تلاوة القارئ من صفحة القرآن</p>' +
        '</div>';
    },
    mount(root) {
      if (!window.QURAN) return;
      document.body.classList.add('hzb');
      const st = S();
      if (!(P.a >= st.a1 && P.a <= st.a2)) P.a = st.a1;
      paint();
      $('#hzRange', root).onclick = rangeSheet;
      $('#hzRep', root).onclick = () => pickSheet('تكرار كل آية', REPS.map(n => [n, repTxt(n)]), st.rep, v => { st.rep = +v; P.rep = 1; T.save(); T.refresh(true); });
      $('#hzRound', root).onclick = () => pickSheet('تكرار المقطع كاملاً', ROUNDS.map(n => [n, roundTxt(n)]), st.round, v => { st.round = +v; P.round = 1; T.save(); T.refresh(true); });
      $('#hzGap', root).onclick = () => pickSheet('مهلة بين التكرارات', GAPS.map(n => [n, gapTxt(n)]), st.gap, v => { st.gap = +v; T.save(); T.refresh(true); });
      $('#hzRec', root).onclick = () => pickSheet('القارئ', recs().map(r => [r[0], r[1]]), rec()[0], v => { st.rec = v; T.save(); if (P.on && !P.paused) playCur(); T.refresh(true); });
      $('#hzPlay', root).onclick = toggle;
      $('#hzPrev', root).onclick = () => jump(-1);
      $('#hzNext', root).onclick = () => jump(1);
      $('#hzHide', root).onclick = () => { st.hide = !st.hide; T.save(); paint(); };
      $('#hzAyah', root).onclick = () => { if (st.hide) { st.hide = false; T.save(); paint(); } };
      return () => { document.body.classList.remove('hzb'); if (T.current().name !== 'hifz') stop(); };
    }
  });
})();
