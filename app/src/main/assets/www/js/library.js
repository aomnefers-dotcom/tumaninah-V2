/* «مكتبة طمأنينة»: كتب موثوقة تُقرأ بدون نت.
   كتب الحديث (من الصحيحين فقط) مضمّنة في التطبيق، وتفسير السعدي يُنزَّل مرة واحدة ثم يبقى محفوظاً.
   المصادر: عمدة الأحكام (مستودع okabe-r/Umdat-al-Ahkam)، التجريد الصريح ومختصر مسلم للمنذري (مشروع OpenITI)،
   تفسير السعدي (spa5k/tafsir_api). */
(function () {
  'use strict';
  const { $, $$, esc, ICONS } = T;
  const AR = (n) => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const ic = (name, size) => ICONS[name].replace('<svg', '<svg width="' + (size || 16) + '" height="' + (size || 16) + '"');
  const BOOKS = [
    { id: 'umdah', t: 'عمدة الأحكام', d: 'أحاديث الأحكام من الصحيحين', a: 'للحافظ عبد الغني المقدسي (ت ٦٠٠ هـ)', c: '#1F5A4A' },
    { id: 'bukhari', t: 'مختصر صحيح البخاري', d: 'التجريد الصريح', a: 'للإمام الزَّبيدي (ت ٨٩٣ هـ)، بلا تكرار ولا أسانيد', c: '#8C6A4C' },
    { id: 'saadi', t: 'تفسير السعدي', d: 'تيسير الكريم الرحمن', a: 'للشيخ عبد الرحمن السعدي (ت ١٣٧٦ هـ)', c: '#3B4E6B' },
    { id: 'muslim', t: 'مختصر صحيح مسلم', d: 'للحافظ المنذري', a: 'للحافظ عبد العظيم المنذري (ت ٦٥٦ هـ)', c: '#6B3B3B' }
  ];
  const book = (id) => BOOKS.find(b => b.id === id) || BOOKS[0];
  const S = () => (T.state.lib = T.state.lib || { pos: {}, sd: {} });
  const SAADI = (s) => ['https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/ar-tafseer-al-saddi/' + s + '.json',
    'https://raw.githubusercontent.com/spa5k/tafsir_api/main/tafsir/ar-tafseer-al-saddi/' + s + '.json'];
  const norm = (t) => String(t).replace(/[ً-ْٰـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
  const plain = (t) => String(t).replace(/[ً-ْٰـ]/g, '');

  // ———— تحميل الكتب عند الحاجة ————
  const loading = {};
  function load(id) {
    window.BOOKS = window.BOOKS || {};
    if (window.BOOKS[id]) return Promise.resolve(prep(window.BOOKS[id]));
    if (!loading[id]) loading[id] = new Promise((res, rej) => {
      const sc = document.createElement('script');
      sc.src = 'data/books/' + id + '.js';
      sc.onload = () => res(prep(window.BOOKS[id]));
      sc.onerror = () => { delete loading[id]; rej(new Error('load')); };
      document.body.appendChild(sc);
    });
    return loading[id];
  }
  /** يحسب ترقيم الأحاديث المتسلسل في الكتاب كله */
  function prep(b) {
    if (b.total) return b;
    let n = 0; b.off = [];
    b.chs.forEach(c => { b.off.push(n); c[1].forEach(x => { if (typeof x !== 'string') n++; }); });
    b.total = n; return b;
  }
  const ready = (id) => window.BOOKS && window.BOOKS[id] && window.BOOKS[id].total;
  const whenLoaded = (id, name) => { load(id).then(() => { if (T.current().name === name) T.refresh(); }).catch(() => T.toast('تعذّر فتح الكتاب')); };

  // ———— حفظ موضع القراءة ————
  function savePos(b, c, i) {
    const st = S(); let pct = 0;
    if (b === 'saadi') pct = (c - 1) / 114 * 100;
    else if (ready(b)) { const B = window.BOOKS[b]; pct = (B.off[c] + i) / B.total * 100; }
    st.pos[b] = { c, i, pct };
    st.last = b; T.save();
  }

  // ———— شاشة المكتبة ————
  T.register('library', {
    title: 'المكتبة',
    sub: 'كتب موثوقة تقرأها بدون نت',
    render() {
      const st = S(), last = st.last && st.pos[st.last] ? st.last : null;
      const lp = last ? st.pos[last] : null;
      return '<div class="stack">' +
        '<div class="lib-grid">' + BOOKS.map(b =>
          '<button class="lib-book" data-b="' + b.id + '"><span class="lib-cover" style="background:' + b.c + '"><span>' + esc(b.t) + '</span></span><span class="lib-d">' + esc(b.d) + '</span></button>').join('') +
        '</div>' +
        (last ? '<button class="card lib-cont" id="libCont"><div class="row between"><b>أكمل القراءة</b><span class="lib-gold">' + esc(book(last).t) + ' • ٪' + AR(Math.round(lp.pct)) + '</span></div><div class="ab-bar"><i style="width:' + lp.pct.toFixed(1) + '%"></i></div></button>' : '') +
        '<p class="small muted" style="margin:0 4px;line-height:1.9">كتب الحديث هنا من الصحيحين فقط (البخاري ومسلم)، وهي داخل التطبيق تُقرأ بدون نت. تفسير السعدي يُنزَّل مرة واحدة ثم يبقى محفوظاً على جهازك.<br>مصادر النصوص: مشروع OpenITI المفتوح، ومستودعات مفتوحة على GitHub.</p>' +
        '</div>';
    },
    mount(root) {
      root.onclick = (e) => { const b = e.target.closest('[data-b]'); if (b) T.go('book', { b: b.dataset.b }); };
      const c = $('#libCont', root);
      if (c) c.onclick = () => { const st = S(), p = st.pos[st.last]; T.go('bookch', { b: st.last, c: p.c, i: p.i }); };
    }
  });

  // ———— فهرس الكتاب ————
  T.register('book', {
    title: (p) => book(p.b).t,
    sub: (p) => book(p.b).d,
    render(p) {
      const b = book(p.b), st = S(), pos = st.pos[b.id];
      const head = '<div class="card lib-head" style="--bc:' + b.c + '"><b>' + esc(b.t) + '</b><span class="small muted">' + esc(b.a) + '</span>' +
        (pos ? '<button class="btn primary sm" id="bkCont" style="margin-top:8px">' + ic('book') + ' أكمل من حيث توقفت</button>' : '') + '</div>';
      if (b.id === 'saadi') {
        if (!window.QURAN) { T.ensureQuran(); return '<div class="stack">' + head + '<div class="skel"></div></div>'; }
        const done = Object.keys(st.sd || {}).length;
        return '<div class="stack">' + head +
          '<div class="card native-only"><div class="row between"><b>التنزيل للقراءة بدون نت</b><span class="small muted" id="sdN">' + AR(done) + ' من ١١٤</span></div><div class="ab-bar"><i id="sdBar" style="width:' + (done / 114 * 100).toFixed(1) + '%"></i></div>' +
          (done < 114 ? '<button class="btn soft sm" id="sdAll" style="margin-top:10px">' + ic('down') + ' تنزيل التفسير كاملاً (نحو ٦ م.ب)</button>' : '<p class="small" style="margin:8px 0 0;color:var(--green)">التفسير كله محفوظ على جهازك</p>') + '</div>' +
          '<input class="input" id="bkQ" placeholder="ابحث عن سورة" autocomplete="off">' +
          '<div class="card" style="padding:4px 14px" id="bkList">' + window.QURAN.meta.map((m, i) =>
            '<button class="surah-row" data-c="' + (i + 1) + '" data-name="' + esc(m[0]) + '"><span class="n">' + (i + 1) + '</span><span class="grow"><b>' + esc(m[0]) + '</b><br><span class="small muted">' + AR(m[1]) + ' آية</span></span>' + (st.sd && st.sd[i + 1] ? '<span class="lib-ok">' + ic('check', 14) + '</span>' : '') + '</button>').join('') + '</div></div>';
      }
      if (!ready(b.id)) { whenLoaded(b.id, 'book'); return '<div class="stack">' + head + '<div class="skel"></div><div class="skel"></div></div>'; }
      const B = window.BOOKS[b.id];
      return '<div class="stack">' + head.replace('</span>', '</span><span class="small muted">' + AR(B.total) + ' حديثاً في ' + AR(B.chs.length) + ' كتاباً</span>') +
        '<input class="input" id="bkQ" placeholder="ابحث في نصوص الأحاديث" autocomplete="off">' +
        '<div id="bkRes"></div>' +
        '<div class="card" style="padding:4px 14px" id="bkList">' + B.chs.map((c, i) => {
          const n = c[1].filter(x => typeof x !== 'string').length;
          return '<button class="surah-row" data-c="' + i + '"><span class="n">' + AR(i + 1) + '</span><span class="grow"><b>' + esc(plain(c[0])) + '</b><br><span class="small muted">' + AR(n) + ' حديثاً</span></span></button>';
        }).join('') + '</div></div>';
    },
    mount(root, p) {
      const b = book(p.b), st = S();
      const cont = $('#bkCont', root);
      if (cont) cont.onclick = () => { const q = st.pos[b.id]; T.go('bookch', { b: b.id, c: q.c, i: q.i }); };
      const list = $('#bkList', root);
      if (list) list.onclick = (e) => { const r = e.target.closest('[data-c]'); if (r) T.go('bookch', { b: b.id, c: +r.dataset.c }); };
      const q = $('#bkQ', root);
      if (b.id === 'saadi') {
        if (q) q.oninput = () => { const v = norm(q.value.trim()); $$('#bkList .surah-row', root).forEach(r => { r.hidden = v && norm(r.dataset.name).indexOf(v) < 0 && r.dataset.c !== q.value.trim(); }); };
        let stopDl = false;
        const all = $('#sdAll', root);
        if (all) all.onclick = () => {
          all.disabled = true; all.textContent = 'جاري التنزيل…';
          const go = (s) => {
            if (stopDl) return;
            if (s > 114) { T.toast('تم تنزيل تفسير السعدي كاملاً'); if (T.current().name === 'book') T.refresh(); return; }
            if (st.sd[s]) return go(s + 1);
            T.net(SAADI(s), 'saadi_' + s + '.json').then(() => { st.sd[s] = 1; T.save(); }).catch(() => {}).then(() => {
              const n = Object.keys(st.sd).length, nEl = $('#sdN'), bar = $('#sdBar');
              if (nEl) nEl.textContent = AR(n) + ' من ١١٤'; if (bar) bar.style.width = (n / 114 * 100).toFixed(1) + '%';
              go(s + 1);
            });
          };
          go(1);
        };
        return () => { stopDl = true; };
      }
      if (!ready(b.id) || !q) return;
      const B = window.BOOKS[b.id];
      let tm = null;
      q.oninput = () => {
        clearTimeout(tm);
        tm = setTimeout(() => {
          const v = norm(q.value.trim()), res = $('#bkRes', root);
          list.hidden = !!v;
          if (v.length < 2) { res.innerHTML = ''; return; }
          const out = [];
          B.chs.forEach((c, ci) => { let k = 0; c[1].forEach(x => { if (typeof x === 'string') return; if (out.length < 40 && norm(x[0]).indexOf(v) >= 0) out.push([ci, k, x]); k++; }); });
          res.innerHTML = out.length ? '<div class="small muted" style="margin:0 4px 8px">' + (out.length >= 40 ? 'أول ٤٠ نتيجة' : AR(out.length) + ' نتيجة') + '</div>' + out.map(o =>
            '<button class="card lib-hit" data-c="' + o[0] + '" data-i="' + o[1] + '"><span class="small muted">' + esc(plain(B.chs[o[0]][0])) + ' • الحديث ' + AR(B.off[o[0]] + o[1] + 1) + '</span><span class="lib-hit-t">' + esc(plain(o[2][0]).slice(0, 170)) + '…</span></button>').join('')
            : '<div class="empty">لا توجد نتائج</div>';
        }, 250);
      };
      $('#bkRes', root).onclick = (e) => { const r = e.target.closest('[data-c]'); if (r) T.go('bookch', { b: b.id, c: +r.dataset.c, i: +r.dataset.i }); };
    }
  });

  // ———— القراءة ————
  const saadiCache = {};
  function saadiHtml(s, arr) {
    const ay = window.QURAN.s[s - 1];
    return arr.map(x => {
      const t = esc(String(x.text || '').replace(/,/g, '،').replace(/\s+،/g, '،')).replace(/\{([^}]*)\}/g, '<span class="lib-q">﴿$1﴾</span>');
      return '<article class="card lib-h" data-i="' + x.ayah + '"><div class="lib-ay"><span>' + esc(ay[x.ayah - 1] || '') + '</span><span class="lib-an">﴿' + AR(x.ayah) + '﴾</span></div>' +
        (t ? '<div class="lib-tx">' + t + '</div>' : '') + '</article>';
    }).join('');
  }
  T.register('bookch', {
    title: (p) => p.b === 'saadi' ? (window.QURAN ? 'سورة ' + window.QURAN.meta[p.c - 1][0] : 'تفسير السعدي') : (ready(p.b) ? plain(window.BOOKS[p.b].chs[p.c][0]) : book(p.b).t),
    sub: (p) => book(p.b).t,
    render(p) {
      const b = book(p.b);
      if (b.id === 'saadi') {
        if (!window.QURAN) { T.ensureQuran(); return '<div class="stack"><div class="skel"></div></div>'; }
        const s = +p.c, next = s < 114 ? '<button class="btn soft block" id="bkNext">التالي: سورة ' + esc(window.QURAN.meta[s][0]) + ' ‹</button>' : '';
        return '<div class="stack" id="bkBody">' + (saadiCache[s] ? saadiHtml(s, saadiCache[s]) + next : '<div class="skel" style="height:140px"></div><div class="skel"></div><div class="small muted" style="text-align:center">جاري جلب التفسير…</div>') + '</div>';
      }
      if (!ready(b.id)) { whenLoaded(b.id, 'bookch'); return '<div class="stack"><div class="skel"></div><div class="skel"></div></div>'; }
      const B = window.BOOKS[b.id], ch = B.chs[p.c];
      let k = 0;
      const body = ch[1].map(x => {
        if (typeof x === 'string') return '<h3 class="lib-bab">' + esc(x) + '</h3>';
        const i = k++;
        return '<article class="card lib-h" data-i="' + i + '"><div class="row between"><span class="ab-tag">' + AR(B.off[p.c] + i + 1) + '</span><button class="icon-btn lib-cp" data-cp="' + i + '" aria-label="نسخ">' + ic('copy') + '</button></div>' +
          '<div class="lib-tx lib-hd">' + esc(x[0]) + '</div>' + (x[1] ? '<div class="lib-ref">' + esc(x[1]) + '</div>' : '') + '</article>';
      }).join('');
      const next = p.c + 1 < B.chs.length ? '<button class="btn soft block" id="bkNext">التالي: ' + esc(plain(B.chs[p.c + 1][0])) + ' ‹</button>' : '<div class="empty">تمّ الكتاب، والحمد لله</div>';
      return '<div class="stack" id="bkBody">' + body + next + '</div>';
    },
    mount(root, p) {
      const b = book(p.b);
      let gone = false;
      const goTo = (i) => { if (i == null) return; setTimeout(() => { const el = $('.lib-h[data-i="' + i + '"]', root); if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 70); }, 30); };
      const bindNext = () => { const n = $('#bkNext', root); if (n) n.onclick = () => { T.current().params = { b: b.id, c: +p.c + 1 }; window.scrollTo(0, 0); T.refresh(); }; };
      if (b.id === 'saadi') {
        if (!window.QURAN) return;
        const s = +p.c;
        if (!saadiCache[s]) {
          T.net(SAADI(s), 'saadi_' + s + '.json').then(t => {
            const arr = JSON.parse(t); saadiCache[s] = arr; const st = S(); st.sd[s] = 1; T.save();
            if (!gone) T.refresh();
          }).catch(() => { const bd = $('#bkBody', root); if (bd && !gone) bd.innerHTML = '<div class="empty">تعذّر جلب التفسير، تأكد من الاتصال بالإنترنت أول مرة، وبعدها يبقى محفوظاً</div>'; });
        } else goTo(p.i);
        savePos('saadi', s, p.i || 1);
      } else {
        if (!ready(b.id)) return;
        const ch = window.BOOKS[b.id].chs[p.c], hs = ch[1].filter(x => typeof x !== 'string');
        root.onclick = (e) => { const c = e.target.closest('[data-cp]'); if (c) { const h = hs[+c.dataset.cp]; T.copy(plain(h[0]) + (h[1] ? '\n' + h[1] : '')); } };
        savePos(b.id, +p.c, p.i || 0);
        goTo(p.i);
      }
      bindNext();
      let tm = null;
      const onScroll = () => {
        clearTimeout(tm);
        tm = setTimeout(() => {
          const els = $$('.lib-h', root); let cur = null;
          for (const el of els) { if (el.getBoundingClientRect().bottom > 90) { cur = el; break; } }
          if (cur) savePos(b.id, +p.c, +cur.dataset.i);
        }, 300);
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      return () => { gone = true; window.removeEventListener('scroll', onScroll); clearTimeout(tm); };
    }
  });
})();
