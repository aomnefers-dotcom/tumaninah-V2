/* «وضع السفر»: يقيس بُعدك عن القيارة بموقعك الدقيق، فإذا تجاوزت مسافة القصر نبّهك بأحكام المسافر وأدلتها.
   تنبيه فقط: أوقات الصلاة في التطبيق تبقى من تقويم القيارة كما هي. */
(function () {
  'use strict';
  const { $, esc } = T;
  const AR = (n) => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const HOME = { lat: 35.80, lon: 43.29 };
  const LIMIT = 80; // كم، تقريب مسافة القصر عند الجمهور
  const S = () => (T.state.travel = T.state.travel || {});
  function km(a, b) {
    const R = 6371, r = Math.PI / 180;
    const dl = (b.lat - a.lat) * r, dn = (b.lon - a.lon) * r;
    const h = Math.sin(dl / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dn / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  /** آخر موقع معروف: من وضع السفر أو من موقع الطقس، أيهما أحدث */
  function lastPos() {
    const t = S().pos, w = (T.state.weather || {}).gps ? (T.state.weather || {}).loc : null;
    if (t && w) return (w.at || 0) > (t.at || 0) ? w : t;
    return t || w || null;
  }
  const FRESH = 12 * 3600 * 1000;
  /** هل أنت مسافر الآن؟ (بحسب آخر موقع خلال ١٢ ساعة) */
  T.isTraveling = () => { const p = lastPos(); return !!(p && Date.now() - (p.at || 0) < FRESH && km(HOME, p) > LIMIT); };
  function check(quiet) {
    return T.locate().then(p => {
      const st = S(); st.pos = { lat: p.lat, lon: p.lon, acc: Math.round(p.acc || 0), at: Date.now() };
      T.save();
      if (T.placeName) T.placeName(p.lat, p.lon).then(n => { st.pos.name = n; T.save(); if (['travel', 'home'].includes(T.current().name)) T.refresh(); }).catch(() => {});
      return st.pos;
    }).catch(e => { if (!quiet) T.toast(T.locErrText ? T.locErrText(e) : 'تعذّر تحديد الموقع'); throw e; });
  }
  T.travelCheck = check;
  /** فحص تلقائي هادئ عند فتح التطبيق، مرة كل ٣ ساعات لمن فعّله */
  T.travelAuto = function () {
    const st = S();
    if (!st.auto || Date.now() - ((lastPos() || {}).at || 0) < 3 * 3600 * 1000) return;
    check(true).then(() => { if (T.current().name === 'home') T.refresh(); }).catch(() => {});
  };

  T.travelCardHtml = function () {
    if (!T.isTraveling()) return '';
    const p = lastPos();
    return '<button class="card tv-card" data-go="travel"><span class="tv-ic">' + T.ICONS.compass.replace('<svg', '<svg width="22" height="22"') + '</span><span class="grow"><b>أنت مسافر</b><span class="small">' + AR(Math.round(km(HOME, p))) + ' كم عن القيارة • القصر والجمع وأحكام السفر</span></span></button>';
  };

  const R = [
    ['القصر', 'الظهر والعصر والعشاء ركعتين ركعتين، والفجر والمغرب كما هما', '«الصلاة أولَ ما فُرضت ركعتين، فأُقرّت صلاة السفر، وأُتمّت صلاة الحضر»', 'متفق عليه، واللفظ للبخاري، من حديث عائشة رضي الله عنها'],
    ['متى يبدأ', 'إذا خرجت من عمران بلدك، لا قبل ذلك', '«صلّيت الظهر مع النبي ﷺ بالمدينة أربعاً، وبذي الحُليفة ركعتين»', 'متفق عليه، واللفظ للبخاري، من حديث أنس رضي الله عنه'],
    ['الجمع', 'الظهر مع العصر، والمغرب مع العشاء، تقديماً أو تأخيراً عند الحاجة', '«كان النبي ﷺ إذا ارتحل قبل أن تزيغ الشمس أخّر الظهر إلى وقت العصر، ثم يجمع بينهما»', 'متفق عليه، من حديث أنس رضي الله عنه'],
    ['المسح على الخفين', 'ثلاثة أيام بلياليهن للمسافر، ويوم وليلة للمقيم', '«جعل رسول الله ﷺ ثلاثة أيام ولياليهن للمسافر، ويوماً وليلة للمقيم»', 'رواه مسلم، من حديث علي رضي الله عنه'],
    ['الصيام', 'لك أن تفطر في سفرك وتقضي، ولك أن تصوم', '«إن شئت فصُم، وإن شئت فأفطر»', 'متفق عليه، من حديث عائشة رضي الله عنها'],
    ['النافلة على الراحلة', 'تصلّي النافلة في السيارة إلى أي جهة، وتومئ إيماءً، إلا الفريضة', '«كان النبي ﷺ يصلي في السفر على راحلته حيث توجّهت به، يومئ إيماءً صلاة الليل إلا الفرائض، ويوتر على راحلته»', 'رواه البخاري، من حديث ابن عمر رضي الله عنهما']
  ];
  const DUA = 'الله أكبر، الله أكبر، الله أكبر، سبحان الذي سخّر لنا هذا وما كنا له مقرنين، وإنا إلى ربنا لمنقلبون، اللهم إنا نسألك في سفرنا هذا البرّ والتقوى، ومن العمل ما ترضى، اللهم هوّن علينا سفرنا هذا، واطوِ عنا بُعده، اللهم أنت الصاحب في السفر، والخليفة في الأهل، اللهم إني أعوذ بك من وعثاء السفر، وكآبة المنظر، وسوء المنقلَب في المال والأهل';

  setTimeout(() => { try { T.travelAuto(); } catch (_) {} }, 4000);
  T.register('travel', {
    title: 'وضع السفر',
    sub: 'بحسب موقعك الدقيق',
    render() {
      const st = S(), p = lastPos(), d = p ? km(HOME, p) : null, away = d != null && d > LIMIT;
      const age = p ? Math.round((Date.now() - (p.at || 0)) / 60000) : 0;
      const ageTxt = !p ? '' : age < 2 ? 'الآن' : age < 60 ? 'قبل ' + AR(age) + ' دقيقة' : age < 1440 ? 'قبل ' + AR(Math.round(age / 60)) + ' ساعة' : 'قبل ' + AR(Math.round(age / 1440)) + ' يوم';
      return '<div class="stack tv">' +
        '<div class="tv-hero' + (away ? ' away' : '') + '">' +
          '<div class="tv-k">' + (p ? (away ? 'أنت مسافر' : 'أنت في بلدك أو قريب منه') : 'لم يُحدَّد موقعك بعد') + '</div>' +
          (p ? '<div class="row between" style="margin-top:6px"><span>المسافة عن القيارة</span><b class="tv-d">' + AR(Math.round(d)) + ' كم</b></div>' +
            '<div class="tv-s">' + (away ? 'أكثر' : 'أقل') + ' من مسافة القصر (نحو ٨٠ كم عند الجمهور، وفي المسألة خلاف)</div>' +
            '<div class="tv-s">' + esc(p.name || 'موقعك') + ' • ' + ageTxt + (p.acc ? ' • دقة ' + AR(p.acc) + ' م' : '') + '</div>' : '<div class="tv-s">اضغط «تحديد موقعي» ليُقاس بُعدك عن القيارة</div>') +
          '<button class="btn tv-btn" id="tvLoc">' + T.ICONS.compass.replace('<svg', '<svg width="16" height="16"') + ' ' + (p ? 'تحديث الموقع' : 'تحديد موقعي') + '</button>' +
        '</div>' +
        '<div class="card" style="padding:4px 16px"><div class="li"><span class="grow">نبّهني تلقائياً إذا سافرت<br><span class="small muted">يفحص موقعك عند فتح التطبيق مرة كل ٣ ساعات، وتظهر بطاقة في الرئيسية</span></span><button class="switch' + (st.auto ? ' on' : '') + '" id="tvAuto" aria-label="تفعيل"></button></div></div>' +
        '<h3 class="lib-bab">أحكام المسافر وأدلتها</h3>' +
        R.map(r => '<article class="card tv-r"><div class="row between" style="align-items:flex-start;gap:12px"><b class="tv-t">' + r[0] + '</b><span class="tv-v">' + r[1] + '</span></div><div class="tv-q">' + r[2] + '</div><div class="lib-ref">' + r[3] + '</div></article>').join('') +
        '<article class="card tv-r"><b class="tv-t">دعاء السفر</b><div class="tv-q">' + DUA + '</div><div class="small muted" style="margin-top:6px">وإذا رجع قالهنّ وزاد فيهنّ: «آيبون تائبون عابدون لربنا حامدون»</div><div class="lib-ref">رواه مسلم، من حديث ابن عمر رضي الله عنهما</div></article>' +
        '<article class="card tv-r"><b class="tv-t">إذا نزلت منزلاً</b><div class="tv-q">«من نزل منزلاً ثم قال: أعوذ بكلمات الله التامّات من شر ما خلق، لم يضرّه شيء حتى يرتحل من منزله ذلك»</div><div class="lib-ref">رواه مسلم، من حديث خولة بنت حكيم رضي الله عنها</div></article>' +
        '<p class="small muted" style="margin:0 4px;text-align:center">تنبيه فقط، وأوقات الصلاة في التطبيق تبقى من تقويم القيارة كما هي</p>' +
        '</div>';
    },
    mount(root) {
      const st = S();
      $('#tvLoc', root).onclick = (e) => {
        const b = e.currentTarget; b.disabled = true; b.textContent = 'جاري تحديد موقعك…';
        check(false).then(() => T.refresh()).catch(() => { b.disabled = false; b.textContent = 'حاول مرة أخرى'; });
      };
      $('#tvAuto', root).onclick = () => {
        st.auto = !st.auto; T.save();
        if (st.auto && !lastPos()) check(true).then(() => T.refresh()).catch(() => T.refresh()); else T.refresh();
      };
    }
  });
})();
