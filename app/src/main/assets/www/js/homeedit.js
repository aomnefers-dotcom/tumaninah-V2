/* تخصيص الشاشة الرئيسية: إظهار وإخفاء البطاقات والمربعات وترتيبها بالسحب */
(function () {
  'use strict';
  const { $, $$, esc, ICONS } = T;
  const D = window.DATA || {};
  const SI = T.SECTION_ICONS || {};
  const secTitle = (id, fb) => ((D.SECTIONS || {})[id] || {}).title || fb;

  // [المعرّف، الاسم، الأيقونة]
  T.HOME_CARDS = [
    ['c_weather', 'طقس المنطقة', 'sun'],
    ['c_travel', 'تنبيه السفر', 'compass'],
    ['c_story', 'ستوري اليوم', 'compass'],
    ['c_hadith', 'حديث اليوم', 'book'],
    ['c_sira', 'يوم من السيرة', 'mosque'],
    ['c_dual', 'الاستغفار والتسبيح (مئة)', 'heart'],
    ['c_ghiras', 'غِراس الجنة', 'sprout'],
    ['c_quiz', 'سؤال اليوم', 'quiz']
  ];
  T.HOME_TILES = [
    ['reader:morning', secTitle('morning', 'أذكار الصباح'), SI.morning || 'sun'],
    ['reader:evening', secTitle('evening', 'أذكار المساء'), SI.evening || 'moon'],
    ['reader:prayer', secTitle('prayer', 'أذكار الصلاة'), SI.prayer || 'mosque'],
    ['reader:sleep', secTitle('sleep', 'أذكار النوم'), SI.sleep || 'moon'],
    ['reader:wakeup', secTitle('wakeup', 'أذكار الاستيقاظ'), SI.wakeup || 'sun'],
    ['tasbih', 'العداد', 'beads'],
    ['reader:jawami', secTitle('jawami', 'جوامع الدعاء'), 'hands'],
    ['reader:ruqyah', secTitle('ruqyah', 'الرقية'), 'shield'],
    ['duas', 'أدعية مصنّفة', 'list'],
    ['halak', 'دعاء لحالك', 'hands'],
    ['lahza', 'ذكر اللحظة', 'hands'],
    ['myadhkar', 'أذكاري', 'pitcher'],
    ['myduas', 'أدعيتي', 'heart'],
    ['qibla', 'القبلة', 'compass'],
    ['hijri', 'الأيام الفاضلة', 'calendar'],
    ['reminders', 'التذكيرات', 'bell'],
    ['favorites', 'المفضلة', 'star'],
    ['repeat', 'ترديد الأذان', 'mosque'],
    ['clock', 'ساعة الجامع', 'clock'],
    ['istikhara', 'صلاة الاستخارة', 'hands'],
    ['sira', 'يوم من السيرة', 'book'],
    ['booklet', 'كتيّب الأذكار', 'list'],
    ['pmonth', 'جدول الشهر', 'calendar'],
    ['radio', 'إذاعات القرآن', 'play'],
    ['tajweed', 'المصحف المجوَّد', 'book'],
    ['mutash', 'المتشابهات للحفّاظ', 'copy'],
    ['arbaoon', 'أربعون من الصحيحين', 'book'],
    ['asma', 'من أسماء الله الحسنى', 'star'],
    ['sifa', 'صفة الطهارة والصلاة', 'pitcher'],
    ['nahy', 'أوقات النهي', 'clock'],
    ['weather', 'طقس المنطقة', 'sun'],
    ['hifz', 'مشغّل الحفظ', 'headphones'],
    ['library', 'المكتبة', 'book'],
    ['dateconv', 'محوّل التاريخ', 'calendar'],
    ['travel', 'وضع السفر', 'compass'],
    ['mosques', 'المساجد القريبة', 'mosque'],
    ['qplaces', 'أماكن في القرآن', 'compass'],
    ['amthal', 'أمثال القرآن', 'sprout'],
    ['moon', 'القمر الليلة', 'moon'],
    ['live', 'البث المباشر للحرمين', 'mosque'],
    ['reels', 'قصص القرآن', 'play']
  ];
  const HIDDEN_BY_DEFAULT = ['sira', 'booklet', 'pmonth', 'radio'];
  // بطاقة جديدة تُوضع قبل بطاقة معيّنة حتى لمن رتّب رئيسيته سابقاً
  const INSERT_BEFORE = { c_dual: 'c_ghiras', c_story: 'c_hadith', c_weather: 'c_story', c_travel: 'c_weather' };
  function insertNew(seq, id) {
    const before = INSERT_BEFORE[id], at = before ? seq.indexOf(before) : -1;
    if (at >= 0) seq.splice(at, 0, id); else seq.push(id);
  }
  // نقل مربعي المئة فوق غِراس لمن حُفظ ترتيبه وهما تحتها
  (function moveDual() {
    const H = T.state.settings.home;
    if (!H || H._dualAbove || !Array.isArray(H.cards)) return;
    const d = H.cards.indexOf('c_dual'), g = H.cards.indexOf('c_ghiras');
    if (d > g && g >= 0) { H.cards.splice(d, 1); H.cards.splice(g, 0, 'c_dual'); }
    H._dualAbove = true; T.save();
  })();
  // بطاقات جديدة تبقى مخفية حتى يفعّلها المستخدم، حتى لمن خصّص رئيسيته سابقاً
  const NEW_CARDS_HIDDEN = ['c_quiz'];
  const hiddenCards = (H) => {
    const h = (H.hiddenCards || []).slice();
    NEW_CARDS_HIDDEN.forEach(id => { if (!(H.cards || []).includes(id) && !h.includes(id)) h.push(id); });
    return h;
  };

  /** ترتيب الرئيسية الحالي: {cards:[ids ظاهرة], tiles:[ids ظاهرة]} */
  T.homeLayout = function () {
    const H = T.state.settings.home || {};
    const pick = (all, order, hidden) => {
      const ids = all.map(x => x[0]);
      const seq = (order || []).filter(id => ids.includes(id));
      ids.forEach(id => { if (!seq.includes(id)) insertNew(seq, id); });
      return seq.filter(id => !(hidden || []).includes(id));
    };
    return {
      cards: pick(T.HOME_CARDS, H.cards, hiddenCards(H)),
      tiles: pick(T.HOME_TILES, H.tiles, H.hiddenTiles || HIDDEN_BY_DEFAULT).filter(id => !(T.isWeb && id === 'reminders'))
    };
  };

  function full(kind) {
    const H = T.state.settings.home || {};
    const all = kind === 'cards' ? T.HOME_CARDS : T.HOME_TILES;
    const hidden = kind === 'cards' ? hiddenCards(H) : (H.hiddenTiles || HIDDEN_BY_DEFAULT);
    const ids = all.map(x => x[0]);
    const seq = (H[kind] || []).filter(id => ids.includes(id));
    ids.forEach(id => { if (!seq.includes(id)) insertNew(seq, id); });
    return seq.map(id => ({ id, def: all.find(x => x[0] === id), on: !hidden.includes(id) }));
  }

  function save(root) {
    const H = T.state.settings.home = T.state.settings.home || {};
    ['cards', 'tiles'].forEach(kind => {
      const rows = $$('#he_' + kind + ' .he-row', root);
      H[kind] = rows.map(r => r.dataset.id);
      H[kind === 'cards' ? 'hiddenCards' : 'hiddenTiles'] = rows.filter(r => !r.querySelector('.switch').classList.contains('on')).map(r => r.dataset.id);
    });
    T.save();
  }

  const row = (x) => '<div class="he-row item" data-id="' + esc(x.id) + '">' +
    '<span class="he-grip" aria-label="اسحب للترتيب">' + '⋮⋮' + '</span>' +
    '<span class="ic">' + ICONS[x.def[2]].replace('<svg', '<svg width="20" height="20"') + '</span>' +
    '<span class="grow">' + esc(x.def[1]) + '</span>' +
    '<button class="switch' + (x.on ? ' on' : '') + '" role="switch" aria-checked="' + x.on + '"></button></div>';

  T.register('homeedit', {
    title: 'تخصيص الرئيسية',
    sub: 'اسحب من ⋮⋮ للترتيب',
    render() {
      return '<div class="stack">' +
        '<p class="sec-title">البطاقات</p><div class="card list he-list" id="he_cards">' + full('cards').map(row).join('') + '</div>' +
        '<p class="sec-title">المربعات</p><div class="card list he-list" id="he_tiles">' + full('tiles').map(row).join('') + '</div>' +
        '<button class="btn soft" id="heReset">استعادة الترتيب الأصلي</button></div>';
    },
    mount(root) {
      root.addEventListener('click', (e) => {
        const s = e.target.closest('.he-row .switch');
        if (s) { s.classList.toggle('on'); s.setAttribute('aria-checked', s.classList.contains('on')); T.buzzTap && T.buzzTap(); save(root); }
      });
      $('#heReset', root).onclick = () => { delete T.state.settings.home; T.save(); T.refresh(); T.toast('رجع الترتيب الأصلي'); };
      // السحب لإعادة الترتيب
      $$('.he-list', root).forEach(list => {
        let drag = null, startY = 0, ghostOff = 0;
        list.addEventListener('pointerdown', (e) => {
          const g = e.target.closest('.he-grip'); if (!g) return;
          drag = g.closest('.he-row'); startY = e.clientY; ghostOff = 0;
          drag.classList.add('dragging'); list.setPointerCapture(e.pointerId); e.preventDefault();
        });
        list.addEventListener('pointermove', (e) => {
          if (!drag) return;
          const dy = e.clientY - startY; drag.style.transform = 'translateY(' + (dy - ghostOff) + 'px)';
          const rows = $$('.he-row', list).filter(r => r !== drag);
          const r = drag.getBoundingClientRect(), mid = r.top + r.height / 2;
          const prev = drag.previousElementSibling, next = drag.nextElementSibling;
          if (prev && mid < prev.getBoundingClientRect().top + prev.offsetHeight / 2) { list.insertBefore(drag, prev); ghostOff -= prev.offsetHeight; drag.style.transform = 'translateY(' + (dy - ghostOff) + 'px)'; T.buzzTap && T.buzzTap(); }
          else if (next && mid > next.getBoundingClientRect().top + next.offsetHeight / 2) { list.insertBefore(next, drag); ghostOff += next.offsetHeight; drag.style.transform = 'translateY(' + (dy - ghostOff) + 'px)'; T.buzzTap && T.buzzTap(); }
          void rows;
        });
        const end = () => { if (!drag) return; drag.classList.remove('dragging'); drag.style.transform = ''; drag = null; save(root); };
        list.addEventListener('pointerup', end); list.addEventListener('pointercancel', end);
      });
    }
  });
})();
