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

  // صوت النقرة (خشب) لكل مربع على حدة، مشغّل افتراضياً ويُحفظ اختيار المستخدم
  const soundOn = (id) => { const d = T.state.settings.dualSound; return !d || d[id] !== false; };
  const setSound = (id, on) => { const S = T.state.settings; S.dualSound = S.dualSound || {}; S.dualSound[id] = !!on; T.save(); };
  const pool = []; let pi = 0;
  function click() {
    try {
      if (!pool.length) for (let i = 0; i < 6; i++) { const a = new Audio('sounds/wood' + (i % 3 + 1) + '.wav'); a.preload = 'auto'; a.volume = 0.6; pool.push(a); }
      const a = pool[pi++ % pool.length]; a.currentTime = 0; a.play().catch(() => {});
    } catch (_) {}
  }
  const SPK = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" stroke="none"/>';
  const SPK_ON = SPK + '<path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18 6.5a8 8 0 0 1 0 11"/></svg>';
  const SPK_OFF = SPK + '<path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>';
  const sndBtn = (id) => '<span class="dual-snd' + (soundOn(id) ? '' : ' mute') + '" data-snd="' + id + '" role="button" aria-label="' + (soundOn(id) ? 'كتم الصوت' : 'تشغيل الصوت') + '">' + (soundOn(id) ? SPK_ON : SPK_OFF) + '</span>';
  /** اللمسة على زر الصوت أو قربه (بحدود ١٤ بكسل) تُعدّ للزر لا للعدّ، حتى لا يختلط الكتم بالتسبيح */
  const sndHit = (e) => {
    const direct = e.target.closest('[data-snd]'); if (direct) return direct;
    const t = e.target.closest('[data-dual]'); const s = t && t.querySelector('[data-snd]'); if (!s) return null;
    const r = s.getBoundingClientRect(), m = 14;
    return (e.clientX >= r.left - m && e.clientX <= r.right + m && e.clientY >= r.top - m && e.clientY <= r.bottom + m) ? s : null;
  };
  const counts = () => (T.state.day.dual = T.state.day.dual || {});
  const get = (id) => Math.min(GOAL, counts()[id] || 0);
  const offset = (n) => (C * (1 - n / GOAL)).toFixed(2);

  function tile(it) {
    const n = get(it.id), done = n >= GOAL;
    return '<button class="dual-tile' + (done ? ' done' : '') + '" data-dual="' + it.id + '" aria-label="' + esc(it.text) + '">' + sndBtn(it.id) +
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
      if (sndHit(e)) return;
      const b = e.target.closest('[data-dual]'); if (!b) return;
      longFired = false;
      clearTimeout(timer);
      timer = setTimeout(() => { longFired = true; T.buzzTap && T.buzzTap(); showHadith(ITEMS.find(x => x.id === b.dataset.dual)); }, 550);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => box.addEventListener(ev, () => clearTimeout(timer)));
    box.addEventListener('contextmenu', (e) => e.preventDefault());
    box.addEventListener('click', (e) => {
      const sb = sndHit(e);
      if (sb) {
        e.stopPropagation();
        const id = sb.dataset.snd, on = !soundOn(id);
        setSound(id, on);
        sb.outerHTML = sndBtn(id);
        T.buzzTap && T.buzzTap();
        if (on) click();
        return;
      }
      const b = e.target.closest('[data-dual]'); if (!b) return;
      e.stopPropagation();
      if (longFired) { longFired = false; return; }
      const it = ITEMS.find(x => x.id === b.dataset.dual);
      const c = counts();
      if ((c[it.id] || 0) >= GOAL) { T.toast('أتممت المئة اليوم، تقبّل الله منك'); return; }
      c[it.id] = (c[it.id] || 0) + 1;
      T.save();
      const n = c[it.id];
      if (soundOn(it.id)) click();
      if (n >= GOAL) { T.buzzStrong(); T.toast('أتممت المئة، تقبّل الله منك'); b.outerHTML = tile(it); return; }
      T.buzzTap();
      b.querySelector('.arc').setAttribute('stroke-dashoffset', offset(n));
      b.querySelector('.dual-n b').textContent = n;
    });
  };
})();
