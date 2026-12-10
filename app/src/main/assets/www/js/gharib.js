/* «معنى الكلمة»: معاني غريب القرآن من كتاب «تدبّر وعمل»، مفهرسة بالآية (data/gharib.js).
   تظهر بلمسة على الكلمة في المصحف عند تفعيل «معاني الكلمات»، وفي خيارات الآية. */
(function () {
  'use strict';
  const { esc } = T;
  const AR = (n) => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  let loading = false;
  T.loadGharib = function (cb) {
    if (T.GHARIB) { if (cb) cb(); return; }
    if (!loading) { loading = true; const sc = document.createElement('script'); sc.src = 'data/gharib.js'; document.body.appendChild(sc); }
    if (!cb) return;
    let n = 0; const w = setInterval(() => { if (T.GHARIB || ++n > 60) { clearInterval(w); cb(); } }, 100);
  };
  const plain = (t) => String(t).replace(/[ؐ-ًؚ-ٰٟۖ-ۭـࣰ-ࣿ]/g, '').replace(/[ٱأإآ]/g, 'ا').replace(/[ىی]/g, 'ي');
  // هيكل الكلمة بلا حروف المد والهمز، حتى يتطابق الرسم العثماني مع الإملائي (الصلوة/الصلاة)
  const skel = (w) => plain(w).replace(/[اويءئؤ]/g, '').replace(/^(وال|فال|بال|كال|ال|و|ف)/, '');
  T.gharibOf = (s, a) => (T.GHARIB && T.GHARIB[s + ':' + a]) || [];

  /** يبحث عن معنى كلمة بعينها في الآية */
  T.gharibWord = function (s, a, word) {
    const list = T.gharibOf(s, a), k = skel(word);
    if (!k) return null;
    return list.find(([ph]) => plain(ph).split(/\s+/).some(w => { const x = skel(w); return x && (x === k || (k.length > 2 && (x.endsWith(k) || k.endsWith(x)) && Math.abs(x.length - k.length) <= 2)); })) || null;
  };

  /** نافذة معنى الكلمة */
  T.showWordMeaning = function (s, a, word) {
    T.loadGharib(() => {
      const hit = word ? T.gharibWord(s, a, word) : null;
      const all = T.gharibOf(s, a);
      const meta = T.quranMeta ? T.quranMeta(s) : [''];
      const rows = all.filter(x => x !== hit).map(([w, m]) => '<div class="gh-row"><b class="quran">' + esc(w) + '</b><span>' + esc(m) + '</span></div>').join('');
      T.sheet('<div class="stack">' +
        (hit ? '<div class="gh-hit"><div class="quran gh-w">' + esc(hit[0]) + '</div><p>' + esc(hit[1]) + '</p></div>'
          : word ? '<div class="gh-hit none"><div class="quran gh-w">' + esc(word) + '</div><p class="small muted">هذه الكلمة ليست من الغريب الذي يحتاج إلى بيان، ويمكنك قراءة تفسير الآية كاملاً.</p></div>' : '') +
        (rows ? '<div class="small muted">' + (hit || word ? 'كلمات أخرى في هذه الآية' : 'معاني الكلمات في الآية') + '</div><div class="card" style="padding:4px 14px">' + rows + '</div>' : (!hit && !word ? '<div class="empty">لا توجد كلمات غريبة في هذه الآية</div>' : '')) +
        '<button class="btn primary" id="ghTaf">التفسير الكامل للآية</button>' +
        '<p class="small muted" style="margin:0;text-align:center">سورة ' + esc(meta[0]) + ' • الآية ' + AR(a) + ' • المعاني من كتاب «تدبّر وعمل»</p></div>', (sh) => {
        sh.querySelector('#ghTaf').onclick = () => { T.closeSheet(); T.go('tafsir', { s, a }); };
      });
    });
  };
})();
