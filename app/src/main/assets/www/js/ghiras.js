/* غِراس الجنة، بستاني، أذكاري (الإبريق) */
(function () {
  'use strict';
  const { $, esc, ICONS } = T;
  const D = window.DATA;
  const NOTE = 'الرسم للتقريب، والأجر عند الله';

  // ---------- رسوم النبات بخمس مراحل ----------
  const SOIL = '<ellipse cx="100" cy="214" rx="70" ry="9" fill="var(--soil)" opacity=".35"/>';
  const leaf = (x, y, rot, s, op) =>
    '<path transform="translate(' + x + ' ' + y + ') rotate(' + rot + ') scale(' + s + ')" d="M0 0C10-12 30-14 44-6 30 6 12 8 0 0Z" fill="var(--leaf)" opacity="' + (op || 1) + '"/>';
  const STAGES = [
    // بذرة في تراب
    SOIL + '<path d="M60 214c10-14 70-14 80 0z" fill="var(--soil)" opacity=".55"/><ellipse cx="100" cy="203" rx="9" ry="6" fill="var(--soil)"/>',
    // برعم
    SOIL + '<path d="M60 214c10-14 70-14 80 0z" fill="var(--soil)" opacity=".55"/><path d="M100 206V178" stroke="var(--leaf)" stroke-width="4" stroke-linecap="round"/>' + leaf(100, 180, -150, .45) + leaf(100, 180, -30, .45),
    // شتلة بورقتين
    SOIL + '<path d="M60 214c10-14 70-14 80 0z" fill="var(--soil)" opacity=".55"/><path d="M100 208V140" stroke="var(--leaf)" stroke-width="5" stroke-linecap="round"/>' +
      leaf(100, 168, -160, .8) + leaf(100, 160, -20, .8) + leaf(100, 142, -120, .55) + leaf(100, 140, -60, .55),
    // شجرة صغيرة
    SOIL + '<path d="M96 210V128h8v82z" fill="var(--soil)"/><path d="M100 160l-22-18M100 150l20-16" stroke="var(--soil)" stroke-width="5" stroke-linecap="round"/>' +
      '<circle cx="100" cy="112" r="34" fill="var(--leaf)" opacity=".9"/><circle cx="74" cy="130" r="22" fill="var(--leaf)" opacity=".75"/><circle cx="126" cy="128" r="22" fill="var(--leaf)" opacity=".75"/>' +
      '<circle cx="92" cy="102" r="12" fill="#fff" opacity=".08"/>',
    // شجرة كاملة مورقة
    SOIL + '<path d="M93 212c3-30 2-60 0-96h14c-2 36-3 66 0 96z" fill="var(--soil)"/><path d="M100 150l-34-26M100 138l32-24M100 120l-16-22" stroke="var(--soil)" stroke-width="6" stroke-linecap="round"/>' +
      '<circle cx="100" cy="76" r="46" fill="var(--leaf)"/><circle cx="58" cy="108" r="32" fill="var(--leaf)" opacity=".85"/><circle cx="142" cy="106" r="32" fill="var(--leaf)" opacity=".85"/>' +
      '<circle cx="80" cy="54" r="24" fill="var(--leaf)" opacity=".9"/><circle cx="124" cy="58" r="22" fill="var(--leaf)" opacity=".9"/><circle cx="86" cy="64" r="16" fill="#fff" opacity=".08"/>'
  ];
  const STAGE_NAMES = ['بذرة في التراب', 'برعم', 'شتلة', 'شجرة صغيرة', 'شجرة مورقة'];
  const plantSvg = (i, cls) => '<svg viewBox="0 0 200 220" class="' + (cls || '') + '" data-stage="' + i + '">' + STAGES[i] + '</svg>';

  const PALM = '<svg viewBox="0 0 40 52"><path d="M19 50c1-12 1-22-1-32h4c-1 10-1 20 0 32z" fill="var(--soil)"/>' +
    '<path d="M20 18C14 10 6 10 1 14c6-1 11 0 19 4zM20 18C26 10 34 10 39 14c-6-1-11 0-19 4zM20 18C16 9 10 5 5 5c5 2 10 6 15 13zM20 18C24 9 30 5 35 5c-5 2-10 6-15 13zM20 18C19 10 20 4 22 1c0 5 0 10-2 17z" fill="var(--leaf)"/>' +
    '<circle cx="18" cy="20" r="1.8" fill="var(--gold)"/><circle cx="22" cy="20.5" r="1.8" fill="var(--gold)"/></svg>';
  const TREE_MINI = '<svg viewBox="0 0 40 52"><path d="M18 50V30h4v20z" fill="var(--soil)"/><circle cx="20" cy="22" r="13" fill="var(--leaf)"/><circle cx="11" cy="29" r="8" fill="var(--leaf)" opacity=".8"/><circle cx="29" cy="29" r="8" fill="var(--leaf)" opacity=".8"/></svg>';
  const DROP = '<svg viewBox="0 0 14 20"><path d="M7 0C9 5 14 9 14 13a7 7 0 0 1-14 0C0 9 5 5 7 0z" fill="var(--water)"/></svg>';
  T.PALM = PALM; T.TREE_MINI = TREE_MINI;

  const g = () => T.state.ghiras;
  /** مرحلة اليوم حسب أوقات الصلاة: فجر، نهار، عصر، ليل */
  function phase() {
    const t = T.dayTimes(), c = T.nowMin();
    if (c >= t[0] && c < t[1] + 40) return 'dawn';
    if (c >= t[1] + 40 && c < t[3]) return 'day';
    if (c >= t[3] && c < t[4] + 15) return 'dusk';
    return 'night';
  }
  T.ghirasPhase = phase;
  const SKY = '<svg class="sky" viewBox="0 0 400 290" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
    '<g class="stars">' + Array.from({ length: 26 }, (_, i) => '<circle cx="' + ((i * 97) % 390 + 5) + '" cy="' + ((i * 53) % 150 + 8) + '" r="' + (i % 3 === 0 ? 1.6 : 1) + '"/>').join('') + '</g>' +
    '<g class="moon"><circle cx="330" cy="54" r="18"/><circle cx="339" cy="48" r="16" class="cut"/></g>' +
    '<circle class="sun" cx="70" cy="70" r="22"/></svg>';
  const activeItem = () => D.GHIRAS_FIXED_ITEMS.find(x => x.id === g().activeId) || D.GHIRAS_FIXED_ITEMS[0];
  const target = () => Math.max(1, Number(g().target) || 33);
  const palmsToday = () => g().palmsByDay[T.dateKey()] || 0;
  const stageOf = (count) => Math.min(4, Math.floor((count / target()) * 5));

  // ---------- شاشة غِراس الجنة ----------
  let justDone = false;
  T.register('ghiras', {
    title: 'غِراس الجنة',
    render() {
      const it = activeItem();
      const isPalm = it.kind === 'palm';
      const chips = D.GHIRAS_FIXED_ITEMS.map(x => '<button class="chip' + (x.id === it.id ? ' on' : '') + '" data-id="' + x.id + '">' + esc(x.short) + '</button>').join('');
      const tgt = target();
      const seg = isPalm ? '' :
        '<div class="seg" id="gTarget">' + [33, 100].map(n => '<button data-n="' + n + '" class="' + (tgt === n ? 'on' : '') + '">' + n + '</button>').join('') +
        '<button data-n="custom" class="' + ([33, 100].includes(tgt) ? '' : 'on') + '">' + ([33, 100].includes(tgt) ? 'رقم آخر' : tgt) + '</button></div>';
      const scene = isPalm
        ? '<div class="scene ph-' + phase() + '" id="gScene">' + SKY + '<div class="ground"></div><div class="palms" id="gPalms"></div><div class="stage-lbl">بستان اليوم</div></div>'
        : '<div class="scene ph-' + phase() + '" id="gScene">' + SKY + '<div class="ground"></div><div class="glow"></div><div class="plant" id="gPlant"></div><div class="stage-lbl" id="gStage"></div><div class="pct" id="gPct"></div></div>';
      return '<div class="stack">' +
        '<div class="chips" id="gChips">' + chips + '</div>' + seg + scene +
        '<div class="dhikr" style="text-align:center">' + esc(it.text) + '</div>' +
        '<button class="tapzone" id="gTap"><span id="gCount">0</span><small id="gHint"></small></button>' +
        '<div class="row"><button class="btn grow" id="gUndo">' + ICONS.undo.replace('<svg', '<svg width="18" height="18"') + ' تراجع</button>' +
        (isPalm ? '' : '<button class="btn grow danger" id="gReset">' + ICONS.reset.replace('<svg', '<svg width="18" height="18"') + ' تصفير</button>') +
        '<button class="btn grow soft" id="gGarden">' + ICONS.tree.replace('<svg', '<svg width="18" height="18"') + ' بستاني</button></div>' +
        '<div class="card stack" style="gap:6px"><div class="hadith">' + esc(it.hadith) + '</div><div class="small muted">' + NOTE + '</div></div>' +
        '</div>';
    },
    mount(root) {
      const it = activeItem();
      const isPalm = it.kind === 'palm';
      const S = g();
      let shown = -1;

      const drawPlant = () => {
        const count = S.count;
        const st = justDone ? 4 : stageOf(count);
        const plant = $('#gPlant', root);
        if (st !== shown) {
          const old = plant.querySelector('svg');
          plant.insertAdjacentHTML('beforeend', plantSvg(st, 'off'));
          const fresh = plant.lastElementChild;
          requestAnimationFrame(() => requestAnimationFrame(() => fresh.classList.remove('off')));
          if (old) { old.classList.add('off'); setTimeout(() => old.remove(), 650); }
          shown = st;
        }
        $('#gScene', root).classList.toggle('complete', justDone);
        $('#gStage', root).textContent = justDone ? 'اكتملت الشجرة، وأُضيفت إلى بستانك' : STAGE_NAMES[st];
        $('#gPct', root).textContent = justDone ? '' : Math.round((count / target()) * 100) + '%';
        $('#gCount', root).textContent = (justDone ? target() : count) + ' من ' + target();
        $('#gHint', root).textContent = justDone ? 'اضغط لبدء غرسة جديدة' : 'كل ذكر قطرة ماء';
      };

      const drawPalms = (animateLast) => {
        const n = palmsToday();
        const box = $('#gPalms', root);
        const show = Math.min(n, 60);
        let html = '';
        for (let i = 0; i < show; i++) html += PALM.replace('<svg', '<svg class="' + (animateLast && i === show - 1 ? 'new' : '') + '"');
        box.innerHTML = html || '<div class="muted small" style="grid-column:1/-1;text-align:center;align-self:center">كل ذكر يغرس نخلة</div>';
        $('#gCount', root).textContent = n;
        $('#gHint', root).textContent = 'غرستَ اليوم ' + n + ' نخلة' + (n > 60 ? ' (تظهر آخر 60)' : '');
      };

      const dropAnim = () => {
        const sc = $('#gScene', root);
        const d = document.createElement('div');
        d.className = 'drop';
        d.style.marginLeft = (-7 + (Math.random() * 16 - 8)) + 'px';
        d.innerHTML = DROP;
        sc.appendChild(d);
        d.addEventListener('animationend', () => d.remove());
        setTimeout(() => d.remove(), 900);
      };

      if (isPalm) drawPalms(false); else drawPlant();

      $('#gChips', root).onclick = (e) => {
        const b = e.target.closest('[data-id]'); if (!b) return;
        if (S.activeId !== b.dataset.id) { S.activeId = b.dataset.id; justDone = false; T.save(); T.refresh(); }
      };
      const seg = $('#gTarget', root);
      if (seg) seg.onclick = (e) => {
        const b = e.target.closest('[data-n]'); if (!b) return;
        const setT = (n) => { S.target = n; S.count = Math.min(S.count, n - 1); justDone = false; T.save(); T.refresh(); };
        if (b.dataset.n === 'custom') {
          T.sheet('<div class="stack"><p class="h2">عدد الذكر لكل شجرة</p><input class="input" id="nT" type="number" inputmode="numeric" min="1" max="10000" value="' + target() + '"><button class="btn primary" id="nS">حفظ</button></div>', (s) => {
            $('#nS', s).onclick = () => { const n = Math.max(1, Math.min(10000, parseInt($('#nT', s).value, 10) || 33)); T.closeSheet(); setT(n); };
          });
        } else setT(+b.dataset.n);
      };

      $('#gTap', root).onclick = () => {
        T.dropSound();
        if (isPalm) {
          const k = T.dateKey();
          S.palmsByDay[k] = (S.palmsByDay[k] || 0) + 1;
          T.buzzTap(); T.save(); drawPalms(true);
          return;
        }
        if (justDone) { justDone = false; S.count = 0; }
        dropAnim();
        S.count++;
        if (S.count >= target()) {
          S.trees.push({ d: T.dateKey(), id: it.id });
          S.trees = S.trees.slice(-3000);
          S.count = 0; justDone = true;
          T.buzzStrong();
        } else {
          T.buzzTap();
        }
        T.save();
        setTimeout(drawPlant, 180);
      };
      $('#gUndo', root).onclick = () => {
        if (isPalm) {
          const k = T.dateKey();
          if ((S.palmsByDay[k] || 0) > 0) { S.palmsByDay[k]--; T.save(); drawPalms(false); }
          return;
        }
        if (justDone) return;
        if (S.count > 0) { S.count--; T.save(); drawPlant(); }
      };
      const rs = $('#gReset', root);
      if (rs) rs.onclick = () => T.confirm('أتريد بدء الغرسة من جديد؟', 'تصفير', () => { S.count = 0; justDone = false; T.save(); drawPlant(); }, true);
      $('#gGarden', root).onclick = () => T.go('garden');
      return () => { justDone = false; };
    }
  });

  // ---------- بستاني ----------
  T.register('garden', {
    title: 'بستاني',
    render() {
      const S = g();
      const today = T.dateKey();
      const weekKeys = [];
      for (let i = 0; i < 7; i++) { const d = new Date(); d.setDate(d.getDate() - i); weekKeys.push(T.dateKey(d)); }
      const palmsAll = Object.values(S.palmsByDay).reduce((a, b) => a + (b || 0), 0);
      const palmsWeek = weekKeys.reduce((a, k) => a + (S.palmsByDay[k] || 0), 0);
      const treesToday = S.trees.filter(t => t.d === today).length;
      const treesWeek = S.trees.filter(t => weekKeys.includes(t.d)).length;
      const name = (id) => (D.GHIRAS_FIXED_ITEMS.find(x => x.id === id) || {}).short || '';
      const byDay = {};
      S.trees.slice().reverse().forEach(t => { (byDay[t.d] = byDay[t.d] || []).push(t); });
      const days = Object.keys(byDay).slice(0, 14);
      const recent = S.trees.slice(-24);
      return '<div class="stack">' +
        '<div class="card stack"><div class="row between"><b>النخيل</b><span class="muted small">سبحان الله العظيم وبحمده</span></div>' +
          '<div class="row"><div class="stat"><b>' + palmsToday() + '</b><span>اليوم</span></div><div class="stat"><b>' + palmsWeek + '</b><span>هذا الأسبوع</span></div><div class="stat"><b>' + palmsAll + '</b><span>الكل</span></div></div></div>' +
        '<div class="card stack"><div class="row between"><b>الأشجار</b><span class="muted small">الباقيات الصالحات</span></div>' +
          '<div class="row"><div class="stat"><b>' + treesToday + '</b><span>اليوم</span></div><div class="stat"><b>' + treesWeek + '</b><span>هذا الأسبوع</span></div><div class="stat"><b>' + S.trees.length + '</b><span>الكل</span></div></div>' +
          (recent.length ? '<div class="garden-row">' + recent.map(() => TREE_MINI).join('') + '</div>' : '') + '</div>' +
        (days.length ? '<p class="sec-title">آخر ما غرست</p><div class="card list">' + days.map(d => {
          const counts = {};
          byDay[d].forEach(t => { counts[t.id] = (counts[t.id] || 0) + 1; });
          return '<div class="item"><span class="grow"><b>' + esc(d === today ? 'اليوم' : d) + '</b><br><span class="small muted">' +
            Object.keys(counts).map(id => esc(name(id)) + ' × ' + counts[id]).join('، ') + '</span></span><span class="badge">' + byDay[d].length + ' شجرة</span></div>';
        }).join('') + '</div>' : '<div class="empty">بستانك ينتظر أول غرسة</div>') +
        '<p class="small muted" style="text-align:center">' + NOTE + '. بستانك خاص بك، ولا يُشارك مع أحد.</p>' +
        '</div>';
    }
  });

  // ---------- أذكاري: الإبريق ----------
  const pitcher = (pct, big) => {
    const h = 64 * Math.max(0, Math.min(1, pct));
    return '<svg class="' + (big ? 'pitcher-big' : 'pitcher') + '" viewBox="0 0 60 80"><defs><clipPath id="pc' + (big ? 'b' : 's') + '"><path d="M12 12h30l5 58a4 4 0 0 1-4 4H11a4 4 0 0 1-4-4z"/></clipPath></defs>' +
      '<g clip-path="url(#pc' + (big ? 'b' : 's') + ')"><rect class="water" x="0" y="' + (74 - h) + '" width="60" height="' + h + '"/></g>' +
      '<path d="M12 12h30l5 58a4 4 0 0 1-4 4H11a4 4 0 0 1-4-4z" fill="none" stroke="var(--soil)" stroke-width="2.4"/>' +
      '<path d="M43 22c9 0 12 4 12 11s-5 12-11 12" fill="none" stroke="var(--soil)" stroke-width="2.4"/>' +
      '<path d="M10 7h34" stroke="var(--soil)" stroke-width="2.4" stroke-linecap="round"/></svg>';
  };

  T.register('myadhkar', {
    title: 'أذكاري',
    render() {
      const list = T.state.myAdhkar;
      const items = list.map((a, i) => {
        const pct = (a.count || 0) / Math.max(1, a.target);
        return '<div class="item" data-i="' + i + '">' + pitcher(pct) +
          '<button class="grow" data-open="' + i + '" style="border:0;background:none;text-align:right;padding:0"><span class="dhikr" style="font-size:calc(18px * var(--scale));line-height:1.7;display:block">' + esc(a.text) + '</span>' +
          '<span class="small muted">' + (a.count || 0) + ' من ' + a.target + ' • ' + esc(a.source || 'ذكر مُضاف') + '</span></button>' +
          '<div class="stack" style="gap:2px">' +
            (i > 0 ? '<button class="icon-btn" data-up="' + i + '" aria-label="أعلى">' + ICONS.up + '</button>' : '') +
            (i < list.length - 1 ? '<button class="icon-btn" data-down="' + i + '" aria-label="أسفل">' + ICONS.down + '</button>' : '') +
          '</div></div>';
      }).join('');
      const doneToday = T.state.myAdhkarLog.filter(x => x.d === T.dateKey()).length;
      return '<div class="stack">' +
        '<button class="btn primary block" id="aAdd">' + ICONS.plus.replace('<svg', '<svg width="20" height="20"') + ' أضف ذكراً</button>' +
        (list.length ? '<div class="card list">' + items + '</div>' : '<div class="empty">لم تُضف أذكاراً بعد.<br>اختر من الأذكار الثابتة أو اكتب ذكراً خاصاً.</div>') +
        (doneToday ? '<p class="small muted" style="text-align:center">أتممت اليوم ' + doneToday + ' إبريق</p>' : '') +
        '<p class="note small">الأذكار المضافة تملأ إبريقاً، ولا تُزرع شجرة؛ لأن الغرس في الحديث مخصوص بأذكار معيّنة.</p>' +
        '</div>';
    },
    mount(root) {
      const list = T.state.myAdhkar;
      $('#aAdd', root).onclick = () => editSheet(null);
      root.addEventListener('click', (e) => {
        const o = e.target.closest('[data-open]');
        if (o) { T.go('myadhkarCount', { i: +o.dataset.open }); return; }
        const up = e.target.closest('[data-up]'), dn = e.target.closest('[data-down]');
        if (up || dn) {
          const i = +(up ? up.dataset.up : dn.dataset.down), j = up ? i - 1 : i + 1;
          [list[i], list[j]] = [list[j], list[i]]; T.save(); T.refresh();
        }
      });
    }
  });

  /** نافذة الإضافة/التعديل: من الأذكار الثابتة أو كتابة حرة */
  function editSheet(index) {
    const editing = index != null ? T.state.myAdhkar[index] : null;
    let tab = editing ? 'custom' : 'lib';
    const libItems = D.SUNNAH_LIBRARY_ADDITIONS;
    const draw = () => {
      const libHtml = libItems.map((x, i) => '<div class="item"><span class="grow"><span class="dhikr" style="font-size:18px;line-height:1.7;display:block">' + esc(x.text) + '</span>' +
        '<span class="small muted">' + esc(x.source) + ' • ' + (x.lockedCount ? 'العدد الثابت ' : 'افتراضياً ') + x.count + '</span></span>' +
        '<button class="btn sm soft" data-lib="' + i + '">إضافة</button></div>').join('');
      const customHtml = '<div class="stack">' +
        '<p class="note small">الأفضل الالتزام بالأذكار الثابتة عن النبي ﷺ.</p>' +
        '<div class="field"><label>نص الذكر</label><textarea class="input" id="eTxt"' + (editing && editing.lib ? ' disabled' : '') + '>' + esc(editing ? editing.text : '') + '</textarea></div>' +
        '<div class="field"><label>العدد المطلوب</label><input class="input" id="eTarget" type="number" inputmode="numeric" min="1" value="' + (editing ? editing.target : 33) + '"' + (editing && editing.locked ? ' disabled' : '') + '></div>' +
        '<div class="field"><label>المصدر (اختياري)</label><input class="input" id="eSrc" value="' + esc(editing ? (editing.source || '') : '') + '"' + (editing && editing.lib ? ' disabled' : '') + '></div>' +
        '<button class="btn primary" id="eSave">حفظ</button>' +
        (editing ? '<button class="btn danger" id="eDel">' + ICONS.trash.replace('<svg', '<svg width="18" height="18"') + ' حذف الذكر</button>' : '') +
        '</div>';
      T.sheet('<div class="stack">' +
        (editing ? '<p class="h2">تعديل الذكر</p>' : '<p class="h2">أضف ذكراً</p><div class="seg" id="eTabs"><button data-t="lib" class="' + (tab === 'lib' ? 'on' : '') + '">من الأذكار الثابتة</button><button data-t="custom" class="' + (tab === 'custom' ? 'on' : '') + '">ذكر خاص</button></div>') +
        (tab === 'lib' && !editing ? '<div class="list">' + libHtml + '</div>' : customHtml) + '</div>', (s) => {
        const tabs = $('#eTabs', s);
        if (tabs) tabs.onclick = (e) => { const b = e.target.closest('[data-t]'); if (b) { tab = b.dataset.t; draw(); } };
        s.addEventListener('click', (e) => {
          const b = e.target.closest('[data-lib]'); if (!b) return;
          const x = libItems[+b.dataset.lib];
          T.state.myAdhkar.push({ id: T.uid(), text: x.text, target: x.count, count: 0, source: x.source, lib: true, locked: !!x.lockedCount });
          T.save(); T.closeSheet(); T.refresh(); T.toast('أُضيف إلى أذكاري');
        });
        const save = $('#eSave', s);
        if (save) save.onclick = () => {
          const text = $('#eTxt', s).value.trim();
          if (!text) { T.toast('اكتب نص الذكر'); return; }
          const norm = (t) => t.replace(/[ً-ْٰـ]/g, '').replace(/[.،,]/g, '').trim();
          if (!editing) {
            const dup = libItems.find(x => norm(x.text) === norm(text));
            if (dup) {
              T.state.myAdhkar.push({ id: T.uid(), text: dup.text, target: dup.count, count: 0, source: dup.source, lib: true, locked: !!dup.lockedCount });
              T.save(); T.closeSheet(); T.refresh(); T.toast('هذا الذكر موجود بالأذكار الثابتة، فأُضيف مع مصدره');
              return;
            }
          }
          const target = Math.max(1, Math.min(100000, parseInt($('#eTarget', s).value, 10) || 33));
          const src = $('#eSrc', s).value.trim();
          if (editing) {
            editing.text = text;
            if (!editing.locked) editing.target = target;
            if (!editing.lib) editing.source = src;
            editing.count = Math.min(editing.count || 0, editing.target - 1);
          } else {
            T.state.myAdhkar.push({ id: T.uid(), text, target, count: 0, source: src, lib: false });
          }
          T.save(); T.closeSheet(); T.refresh();
        };
        const del = $('#eDel', s);
        if (del) del.onclick = () => {
          T.confirm('أتريد حذف هذا الذكر؟', 'حذف', () => {
            T.state.myAdhkar.splice(index, 1); T.save(); T.back();
          }, true);
        };
      });
    };
    draw();
  }

  T.register('myadhkarCount', {
    title: 'أذكاري',
    render(p) {
      const a = T.state.myAdhkar[p.i];
      if (!a) return '<div class="empty">غير موجود</div>';
      return '<div class="stack">' +
        '<div class="dhikr" style="text-align:center">' + esc(a.text) + '</div>' +
        '<div class="small muted" style="text-align:center">' + esc(a.source || 'ذكر مُضاف') + '</div>' +
        '<div id="pBox">' + pitcher((a.count || 0) / a.target, true) + '</div>' +
        '<button class="tapzone" id="pTap"><span id="pNum"></span><small>كل ذكر قطرة في الإبريق</small></button>' +
        '<div class="row"><button class="btn grow" id="pUndo">' + ICONS.undo.replace('<svg', '<svg width="18" height="18"') + ' تراجع</button>' +
        '<button class="btn grow" id="pEdit">' + ICONS.edit.replace('<svg', '<svg width="18" height="18"') + ' تعديل</button>' +
        '<button class="btn grow danger" id="pReset">' + ICONS.reset.replace('<svg', '<svg width="18" height="18"') + ' تصفير</button></div>' +
        '</div>';
    },
    mount(root, p) {
      const a = T.state.myAdhkar[p.i];
      if (!a) return;
      const draw = () => {
        $('#pBox', root).innerHTML = pitcher((a.count || 0) / a.target, true);
        $('#pNum', root).textContent = (a.count || 0) + ' من ' + a.target;
      };
      draw();
      $('#pTap', root).onclick = () => {
        T.dropSound();
        a.count = (a.count || 0) + 1;
        if (a.count >= a.target) {
          T.state.myAdhkarLog.push({ d: T.dateKey(), text: a.text, n: a.target });
          T.state.myAdhkarLog = T.state.myAdhkarLog.slice(-1000);
          a.count = 0; T.buzzStrong(); T.toast('امتلأ الإبريق، تقبّل الله');
          draw();
          const box = $('#pBox svg .water', root);
          if (box) { box.setAttribute('y', '10'); box.setAttribute('height', '64'); setTimeout(draw, 700); }
        } else { T.buzzTap(); draw(); }
        T.save();
      };
      $('#pUndo', root).onclick = () => { if (a.count > 0) { a.count--; T.save(); draw(); } };
      $('#pReset', root).onclick = () => T.confirm('تصفير العدّاد؟', 'تصفير', () => { a.count = 0; T.save(); draw(); }, true);
      $('#pEdit', root).onclick = () => editSheet(p.i);
    }
  });
})();
