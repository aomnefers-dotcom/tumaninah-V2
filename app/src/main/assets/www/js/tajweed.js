/* «المصحف المجوَّد»: صفحات المصحف نصاً ملوّناً بأحكام التجويد، وبلمسة على أي لون يظهر الحكم وشرحه.
   مصدر التلوين: Quran.com (نص عثماني مُعلَّم بأحكام التجويد)، ويُحفظ بعد أول تحميل. */
(function () {
  'use strict';
  const { $, $$, esc } = T;
  const AR = (n) => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const TOTAL = 604;

  // المجموعات بألوان مصاحف التجويد المعروفة، مع تهدئة الدرجات
  const GROUPS = [
    { id: 'ghunna', name: 'الغنّة والإخفاء والإقلاب', cls: 'g-gh' },
    { id: 'madd', name: 'المدود', cls: 'g-md' },
    { id: 'qalq', name: 'القلقلة', cls: 'g-ql' },
    { id: 'silent', name: 'ما لا يُنطق', cls: 'g-sl' }
  ];
  const RULES = {
    ham_wasl: { g: 'silent', c: 'sl', name: 'همزة الوصل', d: 'تُنطق إذا ابتدأتَ بها، وتسقط في وصل الكلام فلا تُنطق.' },
    laam_shamsiyah: { g: 'silent', c: 'sl', name: 'اللام الشمسية', d: 'لام «ال» إذا جاء بعدها حرفٌ شمسي لا تُنطق، ويُشدَّد الحرف الذي بعدها، مثل: ٱلشَّمۡس.' },
    slnt: { g: 'silent', c: 'sl', name: 'حرفٌ لا يُنطق', d: 'يُكتب في رسم المصحف ولا يُقرأ.' },
    idgham_mutajanisayn: { g: 'silent', c: 'sl', name: 'إدغام المتجانسين', d: 'حرفان اتّحدا مخرجاً واختلفا صفةً، والأول ساكن، فيُدغم الأول في الثاني، مثل: قَد تَّبَيَّنَ.' },
    idgham_mutaqaribayn: { g: 'silent', c: 'sl', name: 'إدغام المتقاربين', d: 'حرفان تقاربا مخرجاً وصفةً، والأول ساكن، فيُدغم الأول في الثاني، مثل: أَلَمۡ نَخۡلُقكُّم.' },
    idgham_wo_ghunnah: { g: 'silent', c: 'sl', name: 'الإدغام بلا غنّة', d: 'النون الساكنة أو التنوين إذا جاء بعدها لامٌ أو راء، تُدغم فيهما بلا غنّة، فلا تُنطق النون.' },
    madda_normal: { g: 'madd', c: 'm2', name: 'المدّ الطبيعي', d: 'حرف المدّ ليس بعده همزٌ ولا سكون، يُمدّ بمقدار حركتين.' },
    madda_permissible: { g: 'madd', c: 'm4', name: 'المدّ الجائز', d: 'كالمدّ المنفصل والعارض للسكون، يجوز فيه القصر والتوسّط والإشباع بحسب نوعه.' },
    madda_obligatory: { g: 'madd', c: 'm5', name: 'المدّ الواجب المتصل', d: 'حرف مدّ بعده همزة في كلمة واحدة، يُمدّ أربع أو خمس حركات، مثل: جَآءَ.' },
    madda_necessary: { g: 'madd', c: 'm6', name: 'المدّ اللازم', d: 'حرف مدّ بعده سكونٌ أصلي، يُمدّ ستّ حركات، مثل: ٱلضَّآلِّينَ.' },
    qalaqah: { g: 'qalq', c: 'ql', name: 'القلقلة', d: 'اضطرابٌ في الصوت عند النطق بأحد حروف «قُطْبُ جَدٍ» ساكناً، حتى يُسمع له نبرةٌ قوية.' },
    ghunnah: { g: 'ghunna', c: 'gh', name: 'الغنّة', d: 'صوتٌ يخرج من الخيشوم بمقدار حركتين، في النون والميم المشدّدتين.' },
    ikhafa: { g: 'ghunna', c: 'gh', name: 'الإخفاء', d: 'النون الساكنة أو التنوين قبل أحد حروف الإخفاء الخمسة عشر، تُنطق بين الإظهار والإدغام مع غنّة.' },
    ikhafa_shafawi: { g: 'ghunna', c: 'gh', name: 'الإخفاء الشفوي', d: 'الميم الساكنة إذا جاء بعدها باء، تُخفى مع غنّة.' },
    idgham_ghunnah: { g: 'ghunna', c: 'gh', name: 'الإدغام بغنّة', d: 'النون الساكنة أو التنوين إذا جاء بعدها أحد حروف «ينمو»، تُدغم فيه مع غنّة.' },
    idgham_shafawi: { g: 'ghunna', c: 'gh', name: 'الإدغام الشفوي', d: 'الميم الساكنة إذا جاء بعدها ميم، تُدغم فيها مع غنّة.' },
    iqlab: { g: 'ghunna', c: 'gh', name: 'الإقلاب', d: 'النون الساكنة أو التنوين إذا جاء بعدها باء، تُقلب ميماً مخفاةً مع غنّة.' }
  };

  const S = () => { const q = T.state.quran = T.state.quran || {}; return q; };
  let FILTER = null;

  const url = (p) => 'https://api.quran.com/api/v4/quran/verses/uthmani_tajweed?page_number=' + p;
  const cache = {};
  function load(p) {
    if (cache[p]) return Promise.resolve(cache[p]);
    return T.net([url(p)], 'tajweed_p' + p + '.json').then(t => { const j = JSON.parse(t); if (!j || !Array.isArray(j.verses) || !j.verses.length) throw new Error('bad'); cache[p] = j.verses; return j.verses; });
  }

  /** يحوّل نص Quran.com المعلَّم إلى HTML آمن: لا يُسمح إلا بوسوم التلوين */
  function toHtml(src) {
    let out = '', depth = 0, inEnd = false;
    String(src).split(/(<[^>]*>)/).forEach(tok => {
      if (!tok) return;
      if (tok[0] === '<') {
        const m = tok.match(/^<tajweed\s+class=["']?([a-z_]+)/i);
        if (m) { const r = RULES[m[1]] ? m[1] : ''; out += '<span class="tj' + (r ? ' tj-' + RULES[r].c : '') + '"' + (r ? ' data-r="' + r + '" data-g="' + RULES[r].g + '"' : '') + '>'; depth++; return; }
        if (/^<\/tajweed/i.test(tok)) { if (depth) { out += '</span>'; depth--; } return; }
        if (/^<span\s+class=["']?end/i.test(tok)) { inEnd = true; return; }
        if (/^<\/span/i.test(tok)) { inEnd = false; return; }
        return;
      }
      if (inEnd) return; // رقم الآية نضعه بأنفسنا
      out += esc(tok);
    });
    while (depth-- > 0) out += '</span>';
    return out.trim();
  }

  const BASMALA = 'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ';
  function pageHtml(verses) {
    let h = '';
    verses.forEach(v => {
      const [s, a] = String(v.verse_key).split(':').map(Number);
      if (a === 1) {
        const name = window.QURAN && T.quranMeta ? T.quranMeta(s)[0] : '';
        h += '</div><div class="tj-sura"><span>سورة ' + esc(name) + '</span></div>' + (s !== 1 && s !== 9 ? '<div class="tj-basm">' + BASMALA + '</div>' : '') + '<div class="tj-text">';
      }
      h += toHtml(v.text_uthmani_tajweed) + ' <span class="tj-num">۝' + AR(a) + '</span> ';
    });
    return ('<div class="tj-text">' + h + '</div>').replace(/<div class="tj-text">\s*<\/div>/g, '');
  }

  T.register('tajweed', {
    title: 'المصحف المجوَّد',
    render(p) {
      const page = Math.max(1, Math.min(TOTAL, +(p.page || S().tjPage || 1)));
      S().tjPage = page;
      return '<div class="stack tj-wrap">' +
        '<div class="tj-legend" id="tjL">' + GROUPS.map(g => '<button class="tj-lg ' + g.cls + (FILTER === g.id ? ' on' : '') + '" data-f="' + g.id + '"><i></i>' + g.name + '</button>').join('') + '</div>' +
        '<div class="tj-page' + (FILTER ? ' filt f-' + FILTER : '') + '" id="tjP"><div class="tj-load"><div class="skel"></div><div class="skel"></div><div class="skel"></div></div></div>' +
        '<div class="tj-nav"><button class="btn" id="tjNext"' + (page >= TOTAL ? ' disabled' : '') + '>الصفحة التالية</button><button class="tj-pg" id="tjGo">صفحة ' + AR(page) + '</button><button class="btn" id="tjPrev"' + (page <= 1 ? ' disabled' : '') + '>السابقة</button></div>' +
        '<p class="small muted" style="text-align:center;margin:0">اضغط على أي كلمة ملوّنة يظهر لك حكمها • التلوين من Quran.com</p>' +
        '</div>';
    },
    mount(root, p) {
      const page = S().tjPage;
      const box = $('#tjP', root);
      if (!window.QURAN && T.ensureQuran) T.ensureQuran(); // لأسماء السور
      let alive = true;
      load(page).then(vs => {
        if (!alive) return;
        box.innerHTML = pageHtml(vs);
        T.save();
        // جهّز الصفحة التالية بصمت
        if (page < TOTAL) load(page + 1).catch(() => {});
      }).catch(() => {
        if (alive) box.innerHTML = '<div class="empty">تعذّر تحميل الصفحة. المصحف المجوَّد يحتاج الإنترنت أول مرة لكل صفحة، وبعدها يعمل بدونه.<br><button class="btn sm" id="tjRetry" style="margin-top:10px">إعادة المحاولة</button></div>';
      });
      const go = (n) => { if (n < 1 || n > TOTAL) return; S().tjPage = n; T.save(); p.page = n; T.refresh(); };
      $('#tjNext', root).onclick = () => go(page + 1);
      $('#tjPrev', root).onclick = () => go(page - 1);
      $('#tjGo', root).onclick = () => {
        T.sheet('<p class="h2" style="margin:0 0 10px">اذهب إلى صفحة</p><div class="row"><input class="input grow" id="tjIn" type="number" inputmode="numeric" min="1" max="604" placeholder="1 - 604"><button class="btn primary" id="tjOk">اذهب</button></div>' +
          (T.quranPageOf ? '<button class="btn block" id="tjMus" style="margin-top:10px">نفس صفحة المصحف التي وصلتَ إليها</button>' : ''), (sh) => {
          $('#tjOk', sh).onclick = () => { const n = parseInt($('#tjIn', sh).value, 10); if (n >= 1 && n <= TOTAL) { T.closeSheet(); go(n); } };
          const m = $('#tjMus', sh); if (m) m.onclick = () => { T.closeSheet(); go(S().page || 1); };
        });
      };
      // السحب لتقليب الصفحات (يمين = التالية كما في المصحف)
      let sx = 0, sy = 0;
      box.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
      box.addEventListener('touchend', (e) => { const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) go(page + (dx > 0 ? 1 : -1)); }, { passive: true });
      root.addEventListener('click', (e) => {
        if (e.target.id === 'tjRetry') { T.refresh(); return; }
        const f = e.target.closest('[data-f]');
        if (f) { FILTER = FILTER === f.dataset.f ? null : f.dataset.f; T.refresh(); return; }
        const w = e.target.closest('[data-r]');
        if (w) {
          const R = RULES[w.dataset.r]; if (!R) return;
          // الكلمة كاملة مع تلوين موضع الحكم فيها
          const cont = w.closest('.tj-text'); let pre = '', post = '';
          try {
            const rg = document.createRange(); rg.setStart(cont, 0); rg.setEndBefore(w);
            const before = rg.toString(), all = cont.textContent, at = before.length, end = at + w.textContent.length;
            const ws = before.lastIndexOf(' ') + 1; let we = all.indexOf(' ', end); if (we < 0) we = all.length;
            pre = all.slice(ws, at); post = all.slice(end, we);
          } catch (_) {}
          T.sheet('<div class="tj-rule"><span class="tj-dot tj-' + R.c + '"></span><p class="h2" style="margin:0">' + esc(R.name) + '</p></div>' +
            '<div class="tj-ex">' + esc(pre) + '<span class="tj-' + R.c + '">' + esc(w.textContent) + '</span>' + esc(post) + '</div>' +
            '<p style="line-height:2;margin:10px 0 0">' + esc(R.d) + '</p>');
        }
      });
      return () => { alive = false; };
    }
  });
})();
