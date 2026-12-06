/* المصحف: السور والأجزاء، القراءة، وتفسير ابن كثير والطبري والبغوي */
(function () {
  'use strict';
  const { $, $$, esc, ICONS } = T;
  const ic = (name, size) => ICONS[name].replace('<svg', '<svg width="' + (size || 18) + '" height="' + (size || 18) + '"');

  const TAFSIRS = [
    { id: 'ibnkathir', slug: 'ar-tafsir-ibn-kathir', name: 'ابن كثير' },
    { id: 'tabari', slug: 'ar-tafsir-al-tabari', name: 'الطبري' },
    { id: 'baghawi', slug: 'ar-tafsir-al-baghawi', name: 'البغوي' }
  ];
  const tafsirUrls = (slug, s, a) => [
    'https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/' + slug + '/' + s + '/' + a + '.json',
    'https://raw.githubusercontent.com/spa5k/tafsir_api/main/tafsir/' + slug + '/' + s + '/' + a + '.json'
  ];

  const Q = () => T.state.quran || (T.state.quran = { mark: null, tafsir: 'ibnkathir', view: 'surah' });

  // ---------- تحميل نص القرآن عند الحاجة فقط (حتى يبقى التطبيق سريع) ----------
  let loading = false;
  function ensureQuran() {
    if (window.QURAN) return true;
    if (!loading) {
      loading = true;
      const sc = document.createElement('script');
      sc.src = 'js/quran-data.js';
      sc.onload = () => { loading = false; T.refresh(); };
      sc.onerror = () => { loading = false; T.toast('ما گدرنا نفتح المصحف'); };
      document.body.appendChild(sc);
    }
    return false;
  }
  const LOADING = '<div class="empty">جاري فتح المصحف…</div>';
  const meta = (s) => window.QURAN.meta[s - 1]; // [الاسم، عدد الآيات، م/د، الصفحة، الجزء]
  const ayahText = (s, a) => window.QURAN.s[s - 1][a - 1];
  const juzOf = (s, a) => {
    const J = window.QURAN.juz; let j = 1;
    for (let i = 0; i < J.length; i++) { if (J[i][0] < s || (J[i][0] === s && J[i][1] <= a)) j = i + 1; }
    return j;
  };
  T.quranJuzStart = (j) => window.QURAN ? window.QURAN.juz[Math.max(0, Math.min(29, j - 1))] : [1, 1];

  // ---------- قائمة السور والأجزاء ----------
  T.register('quran', {
    title: 'المصحف',
    render(params) {
      if (!ensureQuran()) return LOADING;
      const q = Q();
      const view = params.view || q.view || 'surah';
      const mark = q.mark;
      const cont = mark ? '<button class="suggest" id="qCont"><span class="ic" style="color:var(--gold)">' + ic('book', 28) + '</span><span class="grow"><b>متابعة القراءة</b><span>سورة ' + esc(meta(mark.s)[0]) + '، الآية ' + mark.a + '</span></span></button>' : '';
      let list;
      if (view === 'juz') {
        list = window.QURAN.juz.map((st, i) =>
          '<button class="surah-row" data-s="' + st[0] + '" data-a="' + st[1] + '"><span class="n">' + (i + 1) + '</span><span class="grow"><b>الجزء ' + (i + 1) + '</b><br><span class="small muted">من سورة ' + esc(meta(st[0])[0]) + '، الآية ' + st[1] + '</span></span></button>').join('');
      } else {
        list = window.QURAN.meta.map((m, i) =>
          '<button class="surah-row" data-s="' + (i + 1) + '" data-name="' + esc(m[0]) + '"><span class="n">' + (i + 1) + '</span><span class="grow"><b>' + esc(m[0]) + '</b><br><span class="small muted">' + (m[2] === 'م' ? 'مكية' : 'مدنية') + ' • ' + m[1] + ' آية • الجزء ' + m[4] + '</span></span></button>').join('');
      }
      return '<div class="stack">' + cont +
        '<div class="seg" id="qView"><button data-v="surah" class="' + (view === 'surah' ? 'on' : '') + '">السور</button><button data-v="juz" class="' + (view === 'juz' ? 'on' : '') + '">الأجزاء</button></div>' +
        (view === 'surah' ? '<input class="input" id="qSearch" placeholder="ابحث عن سورة" autocomplete="off">' : '') +
        '<div class="card" style="padding:4px 14px" id="qList">' + list + '</div></div>';
    },
    mount(root, params) {
      if (!window.QURAN) return;
      const q = Q();
      const c = $('#qCont', root);
      if (c) c.onclick = () => T.go('surah', { s: q.mark.s, a: q.mark.a });
      $('#qView', root).onclick = (e) => { const b = e.target.closest('[data-v]'); if (b) { params.view = q.view = b.dataset.v; T.save(); T.refresh(); } };
      $('#qList', root).onclick = (e) => { const b = e.target.closest('[data-s]'); if (b) T.go('surah', { s: +b.dataset.s, a: +(b.dataset.a || 0) }); };
      const sIn = $('#qSearch', root);
      if (sIn) sIn.oninput = () => {
        const norm = (t) => t.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/^ال/, '');
        const v = norm(sIn.value.trim());
        $$('.surah-row', root).forEach(r => { r.style.display = !v || norm(r.dataset.name).includes(v) || r.dataset.s === sIn.value.trim() ? '' : 'none'; });
      };
    }
  });

  // ---------- قراءة سورة ----------
  T.register('surah', {
    title: (p) => window.QURAN ? 'سورة ' + meta(p.s)[0] : 'المصحف',
    sub: (p) => window.QURAN ? (meta(p.s)[2] === 'م' ? 'مكية' : 'مدنية') + ' • ' + meta(p.s)[1] + ' آية' : '',
    render(p) {
      if (!ensureQuran()) return LOADING;
      const s = p.s, m = meta(s), q = Q();
      const ayahs = window.QURAN.s[s - 1].map((t, i) => {
        const a = i + 1;
        const isMark = q.mark && q.mark.s === s && q.mark.a === a;
        return '<span class="ay' + (isMark ? ' mark' : '') + '" data-a="' + a + '">' + esc(t) + ' <span class="num">' + a + '</span></span> ';
      }).join('');
      return '<div class="stack">' +
        '<div class="surah-head"><b>سورة ' + esc(m[0]) + '</b><span class="small muted">الجزء ' + m[4] + ' • الصفحة ' + m[3] + '</span></div>' +
        (s !== 1 && s !== 9 ? '<div class="basmala">بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ</div>' : '') +
        '<div class="quran" id="qText">' + ayahs + '</div>' +
        '<p class="small muted" style="text-align:center">اضغط على أي آية للتفسير أو لحفظ مكان القراءة</p>' +
        '<div class="row">' +
          (s > 1 ? '<button class="btn grow" id="sPrev">سورة ' + esc(meta(s - 1)[0]) + '</button>' : '') +
          (s < 114 ? '<button class="btn grow soft" id="sNext">سورة ' + esc(meta(s + 1)[0]) + '</button>' : '') +
        '</div></div>';
    },
    mount(root, p) {
      if (!window.QURAN) return;
      const s = p.s;
      const target = p.a ? $('.ay[data-a="' + p.a + '"]', root) : null;
      if (target) setTimeout(() => {
        target.scrollIntoView({ block: 'center' });
        target.classList.add('sel'); setTimeout(() => target.classList.remove('sel'), 1800);
      }, 60);
      p.a = 0; // بعد أول عرض ما نرجع نقفز
      const pv = $('#sPrev', root), nx = $('#sNext', root);
      if (pv) pv.onclick = () => T.go('surah', { s: s - 1 });
      if (nx) nx.onclick = () => T.go('surah', { s: s + 1 });
      $('#qText', root).onclick = (e) => {
        const el = e.target.closest('.ay'); if (!el) return;
        const a = +el.dataset.a;
        $$('.ay.sel', root).forEach(x => x.classList.remove('sel'));
        el.classList.add('sel');
        const text = ayahText(s, a);
        T.sheet('<div class="stack"><div class="small muted">سورة ' + esc(meta(s)[0]) + '، الآية ' + a + '</div>' +
          '<div class="quran" style="font-size:22px;line-height:2;text-align:center">' + esc(text) + '</div>' +
          '<button class="btn primary" id="aTaf">' + ic('book') + ' التفسير</button>' +
          '<button class="btn soft" id="aMark">' + ic('star') + ' حفظ مكان القراءة هنا</button>' +
          '<div class="row"><button class="btn grow" id="aCopy">' + ic('copy') + ' نسخ</button><button class="btn grow" id="aShare">' + ic('share') + ' مشاركة</button></div></div>', (sh) => {
          const ref = '﴿' + text + '﴾ [' + meta(s)[0] + ': ' + a + ']';
          $('#aTaf', sh).onclick = () => { T.closeSheet(); T.go('tafsir', { s, a }); };
          $('#aMark', sh).onclick = () => {
            Q().mark = { s, a }; T.save(); T.closeSheet();
            $$('.ay.mark', root).forEach(x => x.classList.remove('mark')); el.classList.add('mark');
            T.toast('حُفظ مكان القراءة');
          };
          $('#aCopy', sh).onclick = () => { T.copy(ref); T.closeSheet(); };
          $('#aShare', sh).onclick = () => { T.closeSheet(); T.shareImage('﴿' + text + '﴾', 'سورة ' + meta(s)[0] + '، الآية ' + a, ''); };
        });
      };
    }
  });

  // ---------- التفسير ----------
  function formatTafsir(raw) {
    let h = esc(raw);
    h = h.replace(/\[\[([\s\S]*?)\]\]/g, '<span class="fn">[$1]</span>');
    h = h.replace(/﴿([^﴾]{1,600})﴾/g, '<span class="q">﴿$1﴾</span>');
    return h;
  }

  T.register('tafsir', {
    title: (p) => window.QURAN ? 'تفسير سورة ' + meta(p.s)[0] : 'التفسير',
    sub: (p) => 'الآية ' + p.a,
    render(p) {
      if (!ensureQuran()) return LOADING;
      const q = Q();
      const cur = TAFSIRS.find(t => t.id === q.tafsir) || TAFSIRS[0];
      const total = meta(p.s)[1];
      return '<div class="stack">' +
        '<div class="card"><div class="quran" style="font-size:22px;line-height:2.1;text-align:center">' + esc(ayahText(p.s, p.a)) + ' <span class="num">' + p.a + '</span></div></div>' +
        '<div class="seg" id="tSel">' + TAFSIRS.map(t => '<button data-t="' + t.id + '" class="' + (t.id === cur.id ? 'on' : '') + '">' + t.name + '</button>').join('') + '</div>' +
        '<div class="card"><div class="tafsir" id="tBody"><div class="empty">جاري تحميل تفسير ' + cur.name + '…</div></div></div>' +
        '<div class="row">' +
          (p.a > 1 ? '<button class="btn grow" id="tPrev">الآية ' + (p.a - 1) + '</button>' : '') +
          (p.a < total ? '<button class="btn grow soft" id="tNext">الآية ' + (p.a + 1) + '</button>' : '') +
        '</div>' +
        '<p class="small muted" style="text-align:center">التفسير يتحمّل من النت أول مرة، وبعدها يبقى محفوظ ويفتح بدون نت.</p>' +
        '</div>';
    },
    mount(root, p) {
      if (!window.QURAN) return;
      const q = Q();
      const cur = TAFSIRS.find(t => t.id === q.tafsir) || TAFSIRS[0];
      let alive = true;
      const body = $('#tBody', root);
      const load = () => {
        body.innerHTML = '<div class="empty">جاري تحميل تفسير ' + cur.name + '…</div>';
        T.net(tafsirUrls(cur.slug, p.s, p.a), cur.slug + '_' + p.s + '_' + p.a + '.json').then(txt => {
          if (!alive) return;
          let t = '';
          try { t = JSON.parse(txt).text || ''; } catch (_) { t = ''; }
          body.innerHTML = t ? formatTafsir(t.trim()) : '<div class="empty">ما في نص لهذه الآية</div>';
        }).catch(() => {
          if (!alive) return;
          body.innerHTML = '<div class="empty">ما گدرنا نحمّل التفسير.<br>تأكد من النت. وأحياناً تفسير الآية يجي ضمن الآيات اللي قبلها.</div>' +
            '<div class="row" style="justify-content:center"><button class="btn sm primary" id="tRetry">إعادة المحاولة</button>' +
            (p.a > 1 ? '<button class="btn sm" id="tBack">تفسير الآية السابقة</button>' : '') + '</div>';
          const r = $('#tRetry', root); if (r) r.onclick = load;
          const b = $('#tBack', root); if (b) b.onclick = () => T.go('tafsir', { s: p.s, a: p.a - 1 });
        });
      };
      load();
      $('#tSel', root).onclick = (e) => { const b = e.target.closest('[data-t]'); if (b) { q.tafsir = b.dataset.t; T.save(); T.refresh(); } };
      const pv = $('#tPrev', root), nx = $('#tNext', root);
      if (pv) pv.onclick = () => { p.a--; T.refresh(); };
      if (nx) nx.onclick = () => { p.a++; T.refresh(); };
      return () => { alive = false; };
    }
  });
})();
