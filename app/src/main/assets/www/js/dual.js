/* مربعا الرئيسية: الاستغفار مئة مرة، وسبحان الله وبحمده مئة مرة — حلقة تتعبّى، ويُصفَّر العدد كل يوم */
(function () {
  'use strict';
  const { esc } = T;
  const GOAL = 100, R = 40, C = 2 * Math.PI * R;

  const ITEMS = [
    {
      id: 'istighfar', text: 'أستغفر الله', color: 'var(--green)', cls: 'g',
      hadith: '«إنه ليُغان على قلبي، وإني لأستغفر الله في اليوم مائة مرة»',
      src: 'صحيح مسلم (2702)'
    },
    {
      id: 'subhan', text: 'سبحان الله وبحمده', color: 'var(--gold)', cls: 'o',
      hadith: '«من قال: سبحان الله وبحمده، في يوم مائة مرة، حُطّت خطاياه وإن كانت مثل زبد البحر»',
      src: 'صحيح البخاري (6405)، وصحيح مسلم (2691)'
    }
  ];

  const counts = () => (T.state.day.dual = T.state.day.dual || {});
  const get = (id) => Math.min(GOAL, counts()[id] || 0);
  const offset = (n) => (C * (1 - n / GOAL)).toFixed(2);

  function tile(it) {
    const n = get(it.id), done = n >= GOAL;
    return '<button class="dual-tile' + (done ? ' done' : '') + '" data-dual="' + it.id + '" aria-label="' + esc(it.text) + '">' +
      '<span class="dual-ring"><svg viewBox="0 0 100 100" aria-hidden="true">' +
        '<circle cx="50" cy="50" r="' + R + '" fill="none" stroke="var(--line)" stroke-width="7"/>' +
        '<circle class="arc" cx="50" cy="50" r="' + R + '" fill="none" stroke="' + it.color + '" stroke-width="7" stroke-linecap="round" stroke-dasharray="' + C.toFixed(2) + '" stroke-dashoffset="' + offset(n) + '"/></svg>' +
        '<span class="dual-n ' + it.cls + '"><b>' + n + '</b><small>من ' + GOAL + '</small></span></span>' +
      '<span class="dual-t">' + esc(it.text) + '</span>' +
      '<span class="dual-s">' + (done ? '<span class="dual-done">تمّت المئة ✓</span>' : 'اضغط للعدّ') + '</span>' +
    '</button>';
  }

  T.dualCardHtml = function () {
    return '<div class="dual" id="dualBox">' + ITEMS.map(tile).join('') + '</div>';
  };

  function showHadith(it) {
    T.sheet('<div class="stack"><p class="h2">' + esc(it.text) + ' مئة مرة</p>' +
      '<div class="dhikr" style="font-size:calc(20px * var(--scale))">' + esc(it.hadith) + '</div>' +
      '<div class="source">' + esc(it.src) + '</div>' +
      '<p class="small muted">يُصفَّر العدّ تلقائياً كل يوم، ويمكنك تصفيره الآن.</p>' +
      '<button class="btn" id="dualReset">تصفير عدّ اليوم</button></div>', (s) => {
      s.querySelector('#dualReset').onclick = () => { counts()[it.id] = 0; T.save(); T.closeSheet(); T.refresh(); };
    });
  }

  /** يُستدعى من الرئيسية: العدّ بالضغط، وعرض الحديث بالضغط المطوّل */
  T.dualMount = function (root) {
    const box = root.querySelector('#dualBox');
    if (!box) return;
    let timer = 0, longFired = false;
    box.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('[data-dual]'); if (!b) return;
      longFired = false;
      clearTimeout(timer);
      timer = setTimeout(() => { longFired = true; T.buzzTap && T.buzzTap(); showHadith(ITEMS.find(x => x.id === b.dataset.dual)); }, 550);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => box.addEventListener(ev, () => clearTimeout(timer)));
    box.addEventListener('contextmenu', (e) => e.preventDefault());
    box.addEventListener('click', (e) => {
      const b = e.target.closest('[data-dual]'); if (!b) return;
      e.stopPropagation();
      if (longFired) { longFired = false; return; }
      const it = ITEMS.find(x => x.id === b.dataset.dual);
      const c = counts();
      if ((c[it.id] || 0) >= GOAL) { T.toast('أتممت المئة اليوم، تقبّل الله منك'); return; }
      c[it.id] = (c[it.id] || 0) + 1;
      T.save();
      const n = c[it.id];
      if (n >= GOAL) { T.buzzStrong(); T.toast('أتممت المئة، تقبّل الله منك'); b.outerHTML = tile(it); return; }
      T.buzzTap();
      T.beadSound && T.beadSound();
      b.querySelector('.arc').setAttribute('stroke-dashoffset', offset(n));
      b.querySelector('.dual-n b').textContent = n;
    });
  };
})();
