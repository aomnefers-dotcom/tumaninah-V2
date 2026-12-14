/* ترديد الأذان، ساعة الجامع، المفضلة، وقت الإقامة، وضع رمضان */
(function () {
  'use strict';
  const { $, $$, esc, ICONS } = T;
  const ic = (name, size) => ICONS[name].replace('<svg', '<svg width="' + (size || 18) + '" height="' + (size || 18) + '"');
  const FIVE = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

  // ---------- وقت الإقامة ----------
  /** إذا الآن بين الأذان والإقامة: يرجّع الصلاة ووقت الإقامة */
  T.iqamaState = function (now) {
    now = now || new Date();
    const t = T.dayTimes(now), c = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
    const iq = T.state.prayer.iqama || {};
    for (const k of FIVE) {
      const i = T.PRAYERS.indexOf(k);
      const mins = Number(iq[k]) || 0;
      if (mins > 0 && c >= t[i] && c < t[i] + mins) {
        const at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, t[i] + mins, 0, 0);
        return { key: k, name: T.PRAYER_NAMES[k], at };
      }
    }
    return null;
  };
  T.iqamaTime = (k, adhanMin) => adhanMin + (Number((T.state.prayer.iqama || {})[k]) || 0);

  // ---------- رمضان ----------
  T.ramadanInfo = function (now) {
    now = now || new Date();
    const h = T.hijri(now);
    if (h.month !== 9) return null;
    const t = T.dayTimes(now), c = T.nowMin(now);
    let target, label;
    if (c < t[0]) { target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, t[0]); label = 'المتبقي على الإمساك'; }
    else if (c < t[4]) { target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, t[4]); label = 'المتبقي على الإفطار'; }
    else {
      const tm = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      target = new Date(tm.getFullYear(), tm.getMonth(), tm.getDate(), 0, T.dayTimes(tm)[0]); label = 'المتبقي على الإمساك';
    }
    // ليالي العشر الأواخر تبدأ بمغرب يوم 20
    const lastTen = h.day >= 21 || (h.day === 20 && c >= t[4]);
    return { day: h.day, target, label, lastTen };
  };

  T.ramadanCardHtml = function () {
    const r = T.ramadanInfo();
    if (!r) return '';
    return '<section class="ramadan" id="rmd"><div class="small" style="opacity:.85">رمضان • اليوم ' + r.day + '</div>' +
      '<div class="small" style="margin-top:6px">' + r.label + '</div><div class="big" id="rmdCount" style="direction:ltr">--:--</div>' +
      '<div class="dhikr" style="color:inherit;font-size:18px;line-height:1.9;margin-top:6px">ذهبَ الظمأُ، وابتلّتِ العروقُ، وثبتَ الأجرُ إن شاء الله</div>' +
      '<div class="tiny" style="opacity:.75">دعاء الإفطار • رواه أبو داود (2357) وحسّنه الألباني</div>' +
      (r.lastTen ? '<div style="margin-top:10px;padding-top:10px;border-top:1px solid rgba(255,255,255,.2)"><div class="small"><b>العشر الأواخر</b>: تحرَّ ليلة القدر بالقيام والدعاء</div>' +
        '<div class="dhikr" style="color:inherit;font-size:18px;line-height:1.9">اللهمّ إنك عفوٌّ تحبّ العفو فاعفُ عني</div><div class="tiny" style="opacity:.75">رواه الترمذي (3513) وصححه الألباني</div></div>' : '') +
      '</section>';
  };
  T.ramadanTick = function (root) {
    const el = $('#rmdCount', root);
    const r = T.ramadanInfo();
    if (el && r) el.textContent = T.countdown(r.target - new Date());
  };

  // ---------- المفضلة ----------
  T.isFav = (k) => (T.state.favs || []).some(f => f.k === k);
  /** item: {k, type: dhikr|dua|ayah, title, text, src, s, a} */
  T.toggleFav = function (item) {
    T.state.favs = T.state.favs || [];
    const i = T.state.favs.findIndex(f => f.k === item.k);
    if (i >= 0) { T.state.favs.splice(i, 1); T.save(); T.toast('أُزيل من المفضلة'); return false; }
    T.state.favs.unshift(item); T.save(); T.toast('أُضيف إلى المفضلة'); return true;
  };
  T.starBtn = (k) => '<button class="icon-btn star' + (T.isFav(k) ? ' on' : '') + '" data-fav="' + esc(k) + '" aria-label="المفضلة">' + ICONS.star + '</button>';

  T.register('favorites', {
    title: 'المفضلة',
    render(p) {
      const f = p.f || 'all';
      const list = (T.state.favs || []).filter(x => f === 'all' || x.type === f);
      const chips = [['all', 'الكل'], ['dhikr', 'الأذكار'], ['dua', 'الأدعية'], ['ayah', 'الآيات']].map(c => '<button class="chip' + (f === c[0] ? ' on' : '') + '" data-f="' + c[0] + '">' + c[1] + '</button>').join('');
      return '<div class="stack"><div class="chips" id="fChips">' + chips + '</div>' +
        (list.length ? list.map(x => '<article class="dcard" data-k="' + esc(x.k) + '"><div class="row between"><div class="lbl">' + esc(x.title || '') + '</div>' + T.starBtn(x.k) + '</div>' +
          '<div class="' + (x.type === 'ayah' ? 'quran' : 'dhikr') + '" style="font-size:calc(20px * var(--scale))">' + esc(x.text) + '</div>' +
          (x.src ? '<div class="source">' + esc(x.src) + '</div>' : '') +
          '<div class="foot">' + (x.type === 'ayah' ? '<button class="btn sm soft" data-open="' + esc(x.k) + '">' + ic('book', 16) + ' فتح في المصحف</button>' : '<span></span>') +
          '<span class="row">' + ((x.type === 'dhikr' || x.type === 'dua') && T.cmBtn ? T.cmBtn(esc(x.k)) : '') + '<button class="btn sm" data-share="' + esc(x.k) + '">' + ic('share', 16) + ' مشاركة</button></span></div></article>').join('')
          : '<div class="empty">لا توجد عناصر في المفضلة بعد.<br>اضغط النجمة بجانب أي ذكر أو دعاء أو آية لإضافته.</div>') + '</div>';
    },
    mount(root, p) {
      root.addEventListener('click', (e) => {
        const c = e.target.closest('[data-f]'); if (c) { p.f = c.dataset.f; T.refresh(); return; }
        const s = e.target.closest('[data-fav]');
        if (s) { const it = (T.state.favs || []).find(x => x.k === s.dataset.fav); if (it) { T.toggleFav(it); T.refresh(); } return; }
        const o = e.target.closest('[data-open]');
        if (o) { const it = T.state.favs.find(x => x.k === o.dataset.open); if (it) T.openAyah(it.s, it.a); return; }
        const cmb = e.target.closest('[data-cm]');
        if (cmb) { const it = T.state.favs.find(x => x.k === cmb.dataset.cm); if (it) T.postCommunity(it.text, it.src); return; }
        const sh = e.target.closest('[data-share]');
        if (sh) { const it = T.state.favs.find(x => x.k === sh.dataset.share); if (it) T.shareImage(it.type === 'ayah' ? '﴿' + it.text + '﴾' : it.text, it.src, it.title); }
      });
    }
  });

  // ---------- ترديد الأذان ----------
  const ADHAN = [
    ['اللهُ أكبرُ، اللهُ أكبرُ', 'اللهُ أكبرُ، اللهُ أكبرُ'],
    ['اللهُ أكبرُ، اللهُ أكبرُ', 'اللهُ أكبرُ، اللهُ أكبرُ'],
    ['أشهدُ أنْ لا إلهَ إلا اللهُ', 'أشهدُ أنْ لا إلهَ إلا اللهُ'],
    ['أشهدُ أنْ لا إلهَ إلا اللهُ', 'أشهدُ أنْ لا إلهَ إلا اللهُ'],
    ['أشهدُ أنَّ محمداً رسولُ اللهِ', 'أشهدُ أنَّ محمداً رسولُ اللهِ'],
    ['أشهدُ أنَّ محمداً رسولُ اللهِ', 'أشهدُ أنَّ محمداً رسولُ اللهِ'],
    ['حيَّ على الصلاةِ', 'لا حولَ ولا قوةَ إلا باللهِ'],
    ['حيَّ على الصلاةِ', 'لا حولَ ولا قوةَ إلا باللهِ'],
    ['حيَّ على الفلاحِ', 'لا حولَ ولا قوةَ إلا باللهِ'],
    ['حيَّ على الفلاحِ', 'لا حولَ ولا قوةَ إلا باللهِ'],
    ['الصلاةُ خيرٌ من النومِ (في الفجر)', 'الصلاةُ خيرٌ من النومِ'],
    ['اللهُ أكبرُ، اللهُ أكبرُ', 'اللهُ أكبرُ، اللهُ أكبرُ'],
    ['لا إلهَ إلا اللهُ', 'لا إلهَ إلا اللهُ']
  ];
  const AFTER = [
    ['بعد الشهادتين', 'وأنا أشهدُ أنْ لا إلهَ إلا اللهُ وحدَه لا شريكَ له، وأنَّ محمداً عبدُه ورسولُه، رضيتُ باللهِ ربّاً، وبمحمدٍ رسولاً، وبالإسلامِ ديناً', '«غُفر له ذنبه» • رواه مسلم (386)'],
    ['الصلاة على النبي ﷺ', 'اللهمَّ صلِّ على محمدٍ وعلى آلِ محمدٍ، كما صلّيتَ على إبراهيمَ وعلى آلِ إبراهيمَ، إنكَ حميدٌ مجيدٌ، اللهمَّ باركْ على محمدٍ وعلى آلِ محمدٍ، كما باركتَ على إبراهيمَ وعلى آلِ إبراهيمَ، إنكَ حميدٌ مجيدٌ', '«ثم صلّوا عليّ، فإنه من صلى عليّ صلاة صلى الله عليه بها عشراً» • رواه مسلم (384)'],
    ['دعاء الوسيلة', 'اللهمَّ ربَّ هذهِ الدعوةِ التامةِ، والصلاةِ القائمةِ، آتِ محمداً الوسيلةَ والفضيلةَ، وابعثْهُ مقاماً محموداً الذي وعدتَه', '«حلّت له شفاعتي يوم القيامة» • رواه البخاري (614)'],
    ['بين الأذان والإقامة', 'ادعُ بما شئت من خيري الدنيا والآخرة', '«الدعاء لا يُردّ بين الأذان والإقامة» • رواه أبو داود (521) وصححه الألباني']
  ];
  T.register('repeat', {
    title: 'ترديد الأذان',
    render() {
      return '<div class="stack">' +
        '<div class="note small">«إذا سمعتم المؤذن فقولوا مثل ما يقول» • رواه مسلم (384). وعند «حيّ على الصلاة» و«حيّ على الفلاح» تقول: لا حول ولا قوة إلا بالله • رواه مسلم (385)</div>' +
        '<div class="card list" id="rpList">' + ADHAN.map((r, i) =>
          '<button class="rp" data-i="' + i + '"><span class="who">المؤذن</span><span class="m">' + esc(r[0]) + '</span><span class="who">تقول</span><span class="y">' + esc(r[1]) + '</span></button>').join('') + '</div>' +
        '<p class="sec-title">بعد الأذان</p>' +
        AFTER.map(a => '<article class="dcard"><div class="lbl">' + esc(a[0]) + '</div><div class="dhikr">' + esc(a[1]) + '</div><div class="source">' + esc(a[2]) + '</div></article>').join('') +
        '<p class="small muted" style="text-align:center">اضغط على كل سطر بعد أن تردده، ليتظلّل ويُعرف موضعك.</p>' +
        '</div>';
    },
    mount(root) {
      $('#rpList', root).onclick = (e) => {
        const b = e.target.closest('.rp'); if (!b) return;
        b.classList.toggle('done'); T.buzzTap();
        const next = b.nextElementSibling;
        if (next && b.classList.contains('done')) next.scrollIntoView({ behavior: 'smooth', block: 'center' });
      };
    }
  });

  // ---------- ساعة الجامع ----------
  T.register('clock', {
    title: 'ساعة الجامع',
    bare: true,
    hideTabs: true,
    render() {
      return '<div class="mclock" id="mc">' +
        '<button class="icon-btn mc-x" id="mcX" aria-label="خروج">' + ICONS.back + '</button>' +
        '<div class="mc-main"><div class="mc-time" id="mcT">--:--</div><div class="mc-sec" id="mcS"></div>' +
          '<div class="mc-date" id="mcD"></div><div class="mc-next" id="mcN"></div></div>' +
        '<div class="mc-list" id="mcL"></div>' +
        '<div class="mc-foot">' + esc((window.PRAYER_DATA || {}).region || '') + '</div></div>';
    },
    mount(root) {
      T.native.call('keepAwake', true);
      T.native.call('setRotate', true);
      $('#mcX', root).onclick = () => T.back();
      const draw = () => {
        const now = new Date();
        let h = now.getHours() % 12; if (h === 0) h = 12;
        $('#mcT', root).textContent = h + ':' + T.pad(now.getMinutes());
        $('#mcS', root).textContent = T.pad(now.getSeconds()) + ' ' + (now.getHours() < 12 ? 'ص' : 'م');
        $('#mcD', root).textContent = T.gregText(now) + ' • ' + T.hijri(now).text;
        const iq = T.iqamaState(now), nx = T.nextPrayer(now);
        $('#mcN', root).innerHTML = iq
          ? '<span>إقامة ' + esc(iq.name) + ' بعد</span><b>' + T.countdown(iq.at - now) + '</b>'
          : (nx ? '<span>' + esc(nx.name) + ' بعد</span><b>' + T.countdown(nx.at - now) + '</b>' : '');
        const t = T.dayTimes(now);
        $('#mcL', root).innerHTML = T.PRAYERS.map((k, i) => {
          const isNext = nx && nx.dayOffset === 0 && nx.idx === i;
          const iqT = k !== 'sunrise' && (T.state.prayer.iqama || {})[k] ? T.fmt12(T.iqamaTime(k, t[i])).replace(/ [صم]$/, '') : '';
          return '<div class="' + (isNext ? 'on' : '') + '"><span>' + T.PRAYER_NAMES[k] + '</span><b>' + T.fmt12(t[i]).replace(/ [صم]$/, '') + '</b><i>' + (iqT ? 'إقامة ' + iqT : '&nbsp;') + '</i></div>';
        }).join('');
      };
      draw();
      const iv = setInterval(draw, 1000);
      return () => { clearInterval(iv); T.native.call('keepAwake', false); T.native.call('setRotate', false); };
    }
  });
})();
