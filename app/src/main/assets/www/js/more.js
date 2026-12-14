/* أوقات الصلاة، القبلة، الأيام الفاضلة، الأدعية، أدعيتي، ورد القرآن، التذكيرات، الإعدادات */
(function () {
  'use strict';
  const { $, $$, esc, ICONS } = T;
  const D = window.DATA;
  const ic = (name, size) => ICONS[name].replace('<svg', '<svg width="' + (size || 18) + '" height="' + (size || 18) + '"');
  const sw = (id, on) => '<button class="switch' + (on ? ' on' : '') + '" id="' + id + '" role="switch" aria-checked="' + !!on + '"></button>';

  // ---------- أوقات الصلاة ----------
  const PRE_TEXT = 'بقي القليل على موعد الصلاة، هيّئ قلبك لذكر الله';
  const NUZUL = '«يَنْزِلُ رَبُّنَا تَبَارَكَ وَتَعَالَى كُلَّ لَيْلَةٍ إِلَى السَّمَاءِ الدُّنْيَا حِينَ يَبْقَى ثُلُثُ اللَّيْلِ الْآخِرُ، يَقُولُ: مَنْ يَدْعُونِي فَأَسْتَجِيبَ لَهُ، مَنْ يَسْأَلُنِي فَأُعْطِيَهُ، مَنْ يَسْتَغْفِرُنِي فَأَغْفِرَ لَهُ»';
  /** بطاقة الثلث الأخير من الليل */
  function thirdCard(shift) {
    const P = T.state.prayer, now = new Date();
    let n;
    if (shift === 0) n = T.currentNight(now);
    else { const b = new Date(now.getFullYear(), now.getMonth(), now.getDate() + shift); n = Object.assign({ base: b }, T.lastThird(b)); }
    // الدقائق الحالية منسوبة إلى منتصف ليل يوم بداية الليلة
    const baseMid = new Date(n.base.getFullYear(), n.base.getMonth(), n.base.getDate());
    const rel = Math.floor((now - baseMid) / 60000);
    const inside = shift === 0 && rel >= n.start && rel < n.end;
    const left = n.start - rel;
    const status = inside ? '<span class="badge third-now">الآن</span>' :
      (shift === 0 && left > 0 && left <= 360 ? '<span class="small muted">بعد ' + (left >= 60 ? Math.floor(left / 60) + ' س ' : '') + (left % 60) + ' د</span>' : '');
    return '<article class="card third-card' + (inside ? ' now' : '') + '">' +
      '<div class="row between"><b>الثلث الأخير من الليل</b>' + status + '</div>' +
      '<div class="third-times"><span>يبدأ <b>' + T.fmt12(n.start) + '</b></span><span class="muted">وينتهي بأذان الفجر ' + T.fmt12(n.end).replace(/ [صم]$/, '') + '</span></div>' +
      '<p class="third-hadith">' + NUZUL + '</p><div class="small muted">صحيح البخاري 1145، وصحيح مسلم 758</div>' +
      '<div class="native-only third-alarm">' +
        '<div class="row"><span class="grow">تنبيه بدخول الثلث الأخير</span>' + sw('ltOn', P.lastThird) + '</div>' +
        (P.lastThird ? '<div class="seg" id="ltB">' + [[0, 'عند دخوله'], [15, 'قبله بربع ساعة'], [30, 'قبله بنصف ساعة']].map(x => '<button data-n="' + x[0] + '" class="' + ((Number(P.lastThirdBefore) || 0) === x[0] ? 'on' : '') + '">' + x[1] + '</button>').join('') + '</div>' : '') +
      '</div></article>';
  }
  const SILENT_NOTE = {
    sound: 'يُرفع الأذان والتنبيه قبله والأذكار الصوتية بالصوت حتى لو كان الهاتف صامتاً.',
    notify: 'لا يخرج أي صوت من التطبيق: لا أذان ولا تنبيه قبله ولا أذكار صوتية ولا صوت تذكير، ويصلك إشعار مع اهتزاز فقط.',
    none: 'لا صوت ولا إشعار ولا اهتزاز من التطبيق ما دام الهاتف صامتاً أو على الاهتزاز أو «عدم الإزعاج».'
  };
  const silentMode = () => { const P = T.state.prayer; return P.silentMode || (P.respectSilent === false ? 'sound' : 'notify'); };
  T.register('prayer', {
    title: 'أوقات الصلاة',
    sub: () => (window.PRAYER_DATA || {}).region || '',
    render(params) {
      const P = T.state.prayer;
      const customName = T.native.call('customAdhanName') || '';
      const shift = params.shift || 0;
      const day = new Date(); day.setDate(day.getDate() + shift);
      const times = T.dayTimes(day);
      const next = T.nextPrayer();
      const nowM = T.nowMin();
      // الصلاة التي دخل وقتها قبل أقل من عشرين دقيقة تضيء ذهبياً
      let entered = -1; if (shift === 0) times.forEach((m, i) => { if (T.PRAYERS[i] !== 'sunrise' && nowM >= m && nowM - m < 20) entered = i; });
      const rows = T.PRAYERS.map((k, i) => {
        const isNext = shift === 0 && next && next.dayOffset === 0 && next.idx === i;
        const on = P.adhanEnabled && P.prayers[k];
        return '<div class="item' + (isNext ? ' next' : '') + (i === entered ? ' entered' : '') + '">' +
          '<span class="pn">' + T.PRAYER_NAMES[k] + ((P.iqama || {})[k] ? '<br><span class="tiny muted" style="font-weight:400">إقامة ' + T.fmt12(T.iqamaTime(k, times[i])).replace(/ [صم]$/, '') + '</span>' : '') + '</span><span class="pt">' + T.fmt12(times[i]) + '</span>' +
          (k !== 'sunrise' && P.preOn && P.preFor[k] ? '<span class="badge">قبلها ' + P.preMin + ' د</span>' : '') +
          '<button class="bell native-only' + (on ? ' on' : '') + '" data-bell="' + k + '" aria-label="الأذان">' + (on ? ICONS.bell : ICONS.bellOff) + '</button>' +
          '</div>';
      }).join('');
      const label = shift === 0 ? 'اليوم' : shift === 1 ? 'غداً' : shift === -1 ? 'أمس' : '';
      const five = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
      return '<div class="stack">' +
        '<div class="row between"><button class="btn sm" id="dPrev">السابق</button>' +
          '<b style="text-align:center">' + (label ? esc(label) + ' • ' : '') + esc(T.gregText(day)) + '</b>' +
          '<button class="btn sm" id="dNext">التالي</button></div>' +
        (shift !== 0 ? '<button class="btn sm soft" id="dToday" style="align-self:center">رجوع لليوم</button>' : '') +
        '<div class="card list ptable">' + rows + '</div>' +
        thirdCard(shift) +
        '<button class="btn soft" id="pMonth">' + ic('calendar') + ' جدول الشهر للطباعة أو المشاركة</button>' +
        '<button class="btn soft" id="pNahy">' + ic('clock') + ' أوقات النهي عن الصلاة اليوم</button>' +
        '<div class="native-only"><div id="health"></div>' +

        '<p class="sec-title">التنبيه قبل الصلاة</p>' +
        '<div class="card stack">' +
          '<div class="row"><span class="grow"><b>تنبيه قبل الأذان</b><br><span class="small muted">«' + PRE_TEXT + '»</span></span>' + sw('preOn', P.preOn) + '</div>' +
          (P.preOn ?
            '<div class="field"><label>قبل الأذان بـ</label><div class="seg" id="preMin">' + [5, 10, 15, 20, 30].map(n => '<button data-n="' + n + '" class="' + (P.preMin === n ? 'on' : '') + '">' + n + ' د</button>').join('') + '</div></div>' +
            '<div class="field"><label>لأي صلاة</label><div class="days" id="preFor">' + five.map(k => '<button data-k="' + k + '" class="' + (P.preFor[k] ? 'on' : '') + '">' + T.PRAYER_NAMES[k] + '</button>').join('') + '</div></div>' +
            '<div class="row"><button class="btn sm soft" id="prePlay">' + ic('play') + ' استماع للتنبيه</button><button class="btn sm" id="preStop">' + ic('stop') + ' إيقاف</button></div>'
          : '') +
        '</div>' +

        '<p class="sec-title">الأذان</p>' +
        '<div class="card list">' +
          '<div class="item"><span class="grow">تشغيل الأذان</span>' + sw('aOn', P.adhanEnabled) + '</div>' +
          five.map(k => '<button class="item vrow" data-v="' + k + '"><span class="grow">أذان ' + T.PRAYER_NAMES[k] + '</span><span class="muted small">' + esc(T.adhanVoiceName(P.voices[k])) + '</span><span class="muted" style="font-size:20px;line-height:1">‹</span></button>').join('') +
          (five.some(k => P.voices[k] === 'custom') ? '<div class="item small"><span class="grow muted">' + (customName ? 'ملفك: ' + esc(customName) : 'لم تختر ملفاً بعد') + '</span><button class="btn sm soft" id="aPick">' + (customName ? 'تغيير الملف' : 'اختيار ملف') + '</button></div>' : '') +
          '<div class="item" style="display:block"><span>إذا كان الهاتف صامتاً</span>' +
            '<div class="seg" id="aSilent" style="margin-top:8px">' + [['sound', 'بصوت دائماً'], ['notify', 'بدون صوت'], ['none', 'لا شيء']].map(o => '<button data-sm="' + o[0] + '" class="' + (silentMode() === o[0] ? 'on' : '') + '">' + o[1] + '</button>').join('') + '</div>' +
            '<span class="small muted" style="display:block;margin-top:6px" id="aSilentNote">' + SILENT_NOTE[silentMode()] + '</span></div>' +
          '<div class="item"><span class="grow small muted">التجربة بصوت أذان الصلاة القادمة</span><button class="btn sm" id="aTest">تجربة بعد 10 ثوانٍ</button></div>' +
        '</div></div>' +
        '<div class="web-only card note small">الأذان وتنبيهات الصلاة تعمل في نسخة أندرويد فقط. هنا تجد الأوقات والإقامة وجدول الشهر.</div>' +
        '<div class="card"><div class="h2" style="margin-bottom:8px">المنطقة</div><div class="seg" id="pRegion">' + T.REGIONS.map(r => '<button data-rg="' + r[0] + '" class="' + (((T.state.settings.region || 'qayyarah') === r[0]) ? 'on' : '') + '">' + esc(r[1]) + '</button>').join('') + '</div>' +
          '<p class="small muted" style="margin:8px 0 0">' + esc((window.PRAYER_DATA || {}).source || 'من تقويم المنطقة المعتمد') + '</p></div>' +
        '<details class="card"><summary class="h2" style="cursor:pointer">أوقات الإقامة</summary>' +
          '<p class="small muted">كم دقيقة بعد الأذان تُقام الصلاة في مسجدك؟ يظهر عدّاد الإقامة في الرئيسية وساعة الجامع.</p><div class="list">' +
          ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].map(k => '<div class="item"><span class="grow">' + T.PRAYER_NAMES[k] + '</span><button class="btn sm" data-iq="' + k + '" data-d="-5">−</button><b style="width:60px;text-align:center" id="iq_' + k + '">' + ((P.iqama || {})[k] || 0) + ' د</b><button class="btn sm" data-iq="' + k + '" data-d="5">+</button></div>').join('') +
        '</div></details>' +
        '<details class="card"><summary class="h2" style="cursor:pointer">تعديل الأوقات بالدقائق</summary>' +
          '<p class="small muted">إذا اختلف أذان مسجدك عن الجدول، فعدّل كل صلاة بالدقائق.</p><div class="list">' +
          T.PRAYERS.map(k => '<div class="item"><span class="grow">' + T.PRAYER_NAMES[k] + '</span><button class="btn sm" data-off="' + k + '" data-d="-1">−</button><b style="width:44px;text-align:center" id="off_' + k + '">' + (P.offsets[k] > 0 ? '+' : '') + P.offsets[k] + '</b><button class="btn sm" data-off="' + k + '" data-d="1">+</button></div>').join('') +
        '</div></details>' +
        '</div>';
    },
    mount(root, params) {
      const P = T.state.prayer;
      const shift = params.shift || 0;
      const changed = (refresh) => { T.save(); T.syncNative(); if (refresh) T.refresh(); };
      const goDay = (n) => { params.shift = n; T.refresh(); };
      $('#dPrev', root).onclick = () => goDay(shift - 1);
      $('#dNext', root).onclick = () => goDay(shift + 1);
      const today = $('#dToday', root);
      if (today) today.onclick = () => goDay(0);
      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-bell]');
        if (b) {
          const k = b.dataset.bell;
          if (!P.adhanEnabled) { P.adhanEnabled = true; P.prayers[k] = true; }
          else P.prayers[k] = !P.prayers[k];
          changed(true); return;
        }
        const rg = e.target.closest('[data-rg]');
        if (rg) {
          T.state.settings.region = rg.dataset.rg; T.applyRegion();
          T.toast('صارت الأوقات على ' + ((window.PRAYER_DATA || {}).region || ''));
          changed(true); return;
        }
        const iqb = e.target.closest('[data-iq]');
        if (iqb) {
          const k = iqb.dataset.iq;
          P.iqama = P.iqama || {};
          P.iqama[k] = Math.max(0, Math.min(60, (Number(P.iqama[k]) || 0) + (+iqb.dataset.d)));
          $('#iq_' + k, root).textContent = P.iqama[k] + ' د';
          T.save(); return;
        }
        const o = e.target.closest('[data-off]');
        if (o) {
          const k = o.dataset.off;
          P.offsets[k] = Math.max(-60, Math.min(60, (P.offsets[k] || 0) + (+o.dataset.d)));
          $('#off_' + k, root).textContent = (P.offsets[k] > 0 ? '+' : '') + P.offsets[k];
          T.save(); clearTimeout(o._t); o._t = setTimeout(() => { T.syncNative(); }, 500);
          const d = new Date(); d.setDate(d.getDate() + shift);
          const i = T.PRAYERS.indexOf(k);
          $$('.ptable .pt', root)[i].textContent = T.fmt12(T.dayTimes(d)[i]);
        }
      });
      $('#preOn', root).onclick = () => { P.preOn = !P.preOn; changed(true); if (P.preOn) T.toast('سيصلك تنبيه قبل الأذان بـ ' + P.preMin + ' دقائق'); };
      const pm = $('#preMin', root);
      if (pm) pm.onclick = (e) => { const b = e.target.closest('[data-n]'); if (b) { P.preMin = +b.dataset.n; changed(true); } };
      const pf = $('#preFor', root);
      if (pf) pf.onclick = (e) => { const b = e.target.closest('[data-k]'); if (b) { P.preFor[b.dataset.k] = !P.preFor[b.dataset.k]; changed(true); } };
      const pp = $('#prePlay', root);
      if (pp) pp.onclick = () => T.native.has ? T.native.call('preview', 'pre_adhan_baqi_qalil') : T.toast('يعمل داخل التطبيق فقط');
      const ps = $('#preStop', root);
      if (ps) ps.onclick = () => T.native.call('stopSound');
      $('#aOn', root).onclick = () => { P.adhanEnabled = !P.adhanEnabled; changed(true); };
      const lt = $('#ltOn', root);
      if (lt) lt.onclick = () => { P.lastThird = !P.lastThird; changed(true); if (P.lastThird) T.toast('سيصلك تنبيه بدخول الثلث الأخير من الليل'); };
      const ltb = $('#ltB', root);
      if (ltb) ltb.onclick = (e) => { const b = e.target.closest('[data-n]'); if (b) { P.lastThirdBefore = +b.dataset.n; changed(true); } };
      $('#aSilent', root).onclick = (e) => {
        const b = e.target.closest('[data-sm]'); if (!b) return;
        P.silentMode = b.dataset.sm; P.respectSilent = P.silentMode !== 'sound';
        $$('#aSilent button', root).forEach(x => x.classList.toggle('on', x === b));
        $('#aSilentNote', root).textContent = SILENT_NOTE[P.silentMode];
        changed(false);
      };
      const voiceSheet = (k) => {
        let pick = P.voices[k];
        const draw = () => '<div class="stack"><p class="h2">صوت أذان ' + T.PRAYER_NAMES[k] + '</p><div class="list">' +
          T.ADHAN_VOICES.filter(v => !v[2] || k === 'fajr').map(v => '<div class="item"><button class="grow vpick' + (pick === v[0] ? ' on' : '') + '" data-p="' + v[0] + '" style="text-align:right;background:none;border:0;padding:4px 0;font-weight:' + (pick === v[0] ? 700 : 400) + '">' + (pick === v[0] ? '● ' : '○ ') + esc(v[1]) + '</button>' +
            '<button class="btn sm soft" data-l="' + v[0] + '">' + ic('play') + '</button></div>').join('') +
          '</div>' + (k === 'fajr' ? '<p class="small muted" style="margin:0">أذانات الفجر الخاصة فيها «الصلاة خير من النوم».</p>' : '') + '<div class="row"><button class="btn sm" id="vStop">' + ic('stop') + ' إيقاف</button><span class="grow"></span><button class="btn sm soft" id="vAll">لكل الصلوات</button></div>' +
          '<button class="btn primary" id="vOk">حفظ</button></div>';
        const mount = (s) => {
          s.onclick = (e) => {
            const p = e.target.closest('[data-p]'), l = e.target.closest('[data-l]');
            if (p) { pick = p.dataset.p; s.innerHTML = '<div class="grab"></div>' + draw(); if (pick === 'custom' && !T.native.call('customAdhanName')) T.native.call('pickAdhan'); return; }
            if (l) {
              if (!T.native.has) return T.toast('يعمل داخل التطبيق فقط');
              if (l.dataset.l === 'custom' && !T.native.call('customAdhanName')) return T.toast('اختر ملف الصوت أولاً');
              T.native.call('preview', 'adhan_' + l.dataset.l); return;
            }
            if (e.target.closest('#vStop')) { T.native.call('stopSound'); return; }
            if (e.target.closest('#vAll') && (T.ADHAN_VOICES.find(v => v[0] === pick) || [])[2]) { T.toast('هذا الأذان للفجر فقط'); return; }
            if (e.target.closest('#vAll')) { five.forEach(x => { P.voices[x] = pick; }); P.adhanStyle = pick; T.native.call('stopSound'); T.closeSheet(); changed(true); T.toast('صار ' + T.adhanVoiceName(pick) + ' لكل الصلوات'); return; }
            if (e.target.closest('#vOk')) { P.voices[k] = pick; T.native.call('stopSound'); T.closeSheet(); changed(true); }
          };
        };
        T.sheet(draw(), mount);
      };
      $$('.vrow', root).forEach(b => { b.onclick = () => voiceSheet(b.dataset.v); });
      $('#pMonth', root).onclick = () => T.go('pmonth', {});
      $('#pNahy', root).onclick = () => T.go('nahy');
      const pk = $('#aPick', root); if (pk) pk.onclick = () => T.native.call('pickAdhan');
      $('#aTest', root).onclick = () => {
        if (!T.native.has) return T.toast('يعمل داخل التطبيق فقط');
        T.native.call('testAlarm', 10);
        T.toast('سيُرفع الأذان بعد 10 ثوانٍ. جرّب إطفاء الشاشة');
      };
      T.renderHealth($('#health', root));
    }
  });

  /** هل الجهاز من الشركات اللي تقتل التطبيقات بالخلفية وتحتاج «التشغيل التلقائي» */
  const AUTOSTART_MAKERS = /xiaomi|redmi|poco|oppo|realme|oneplus|vivo|iqoo|huawei|honor|tecno|infinix|itel/;
  T.healthState = function () {
    if (T.isWeb) return null;
    const st = T.native.status();
    if (!st) return null;
    const maker = String(st.maker || '').toLowerCase();
    const needAuto = AUTOSTART_MAKERS.test(maker);
    let autoOk = true;
    if (needAuto) { try { autoOk = localStorage.getItem('tmn_autostart_ok') === '1'; } catch (_) { autoOk = false; } }
    return { st, maker, needAuto, autoOk, allOk: st.notifications && st.exact && st.battery && autoOk };
  };

  /** بطاقة صحة التنبيهات: الإشعارات، المنبّهات الدقيقة، البطارية، التشغيل التلقائي */
  T.renderHealth = function (el, always) {
    if (!el) return;
    const h = T.healthState();
    if (!h) { el.innerHTML = always ? '<div class="note small">تظهر إعدادات الإشعارات داخل التطبيق على الهاتف.</div>' : ''; return; }
    if (h.allOk && !always) { el.innerHTML = ''; return; }
    const st = h.st;
    const row = (ok, title, hint, id, btn) => '<div class="item"><span class="ok-dot' + (ok ? ' ok' : '') + '"></span><span class="grow">' + title + '<br><span class="small muted">' + hint + '</span></span>' +
      (ok ? '<span class="small muted">مفعّل</span>' : '<button class="btn sm primary" id="' + id + '">' + (btn || 'تفعيل') + '</button>') + '</div>';
    const isXiaomi = /xiaomi|redmi|poco/.test(h.maker);
    el.innerHTML = '<p class="sec-title">ليصلك الأذان والأذكار في وقتها</p><div class="card list">' +
      row(st.notifications, 'الإشعارات', 'ليظهر إشعار الأذان', 'hN') +
      row(st.exact, 'المنبّهات الدقيقة', 'ليُرفع الأذان في وقته بالدقيقة', 'hE') +
      row(st.battery, 'استثناء من توفير البطارية', 'من دونه يؤخّر النظام التنبيهات أو يمنعها', 'hB') +
      (h.needAuto ? row(h.autoOk, 'التشغيل التلقائي', 'أهم إعداد في هذا الجهاز: من دونه لا يعمل التطبيق والشاشة مقفلة', 'hA', 'فتح') +
        (h.autoOk ? '' : '<div class="item small"><span class="grow">بعد تفعيله للتطبيق، عُد إلى هنا واضغط:</span><button class="btn sm soft" id="hAok">تم التفعيل</button></div>') : '') +
      (isXiaomi ? '<div class="item small"><span class="grow">من إعدادات التطبيق ← توفير البطارية: اختر «بلا قيود». وفي قائمة التطبيقات المفتوحة، اضغط على التطبيق مطوّلاً واختر القفل حتى لا يُغلق.</span><button class="btn sm" id="hApp" style="flex:none">الإعدادات</button></div>' : '') +
      '</div>';
    const on = (id, fn) => { const b = $('#' + id, el); if (b) b.onclick = fn; };
    on('hN', () => T.native.call('askNotifications'));
    on('hE', () => T.native.call('openExactAlarm'));
    on('hB', () => T.native.call('askBattery'));
    on('hA', () => T.native.call('openAutostart'));
    on('hAok', () => { try { localStorage.setItem('tmn_autostart_ok', '1'); } catch (_) {} T.renderHealth(el, always); });
    on('hApp', () => T.native.call('openAppSettings'));
  };

  /** سجل آخر التنبيهات من الأندرويد */
  T.renderLog = function (el) {
    if (!el) return;
    let list = [];
    try { list = JSON.parse(T.native.call('getLog') || '[]'); } catch (_) { list = []; }
    if (!T.native.has) { el.innerHTML = ''; return; }
    const tm = (ms) => { const d = new Date(ms); return T.fmt12(d.getHours() * 60 + d.getMinutes()); };
    const day = (ms) => { const d = new Date(ms); return T.dateKey(d) === T.dateKey() ? 'اليوم' : (d.getMonth() + 1) + '/' + d.getDate(); };
    el.innerHTML = '<p class="sec-title">سجل التنبيهات</p><div class="card">' +
      (list.length ? '<div class="list">' + list.slice(0, 20).map(e => {
        const late = e.sched ? Math.round((e.fired - e.sched) / 60000) : 0;
        return '<div class="item small"><span class="grow"><b>' + esc(e.label) + '</b><br><span class="muted">' + esc(day(e.fired)) + ' • وصل ' + esc(tm(e.fired)) +
          (e.sched ? (late >= 2 ? ' • متأخر ' + late + ' د' : ' • بوقته') : '') + ' • ' + esc(e.note || '') + '</span></span>' +
          '<span class="ok-dot' + (late < 2 ? ' ok' : '') + '"></span></div>';
      }).join('') + '</div><button class="btn sm" id="logClear" style="margin-top:8px">مسح السجل</button>'
        : '<div class="small muted">لم يصل أي تنبيه بعد. إذا تأخر تنبيه أو لم يصل، فعُد إلى هنا وراجع السجل.</div>') + '</div>';
    const c = $('#logClear', el);
    if (c) c.onclick = () => { T.native.call('clearLog'); T.renderLog(el); };
  };

  // ---------- القبلة ----------
  function qiblaBearing(lat, lng) {
    const r = Math.PI / 180, kLat = 21.4225 * r, kLng = 39.8262 * r;
    const la = lat * r, dl = kLng - lng * r;
    const y = Math.sin(dl), x = Math.cos(la) * Math.tan(kLat) - Math.sin(la) * Math.cos(dl);
    return (Math.atan2(y, x) / r + 360) % 360;
  }
  T.register('qibla', {
    title: 'اتجاه القبلة',
    render() {
      const pd = window.PRAYER_DATA || {};
      const b = Math.round(qiblaBearing(pd.lat || 35.8, pd.lng || 43.29));
      const ticks = Array.from({ length: 72 }, (_, i) => {
        const long = i % 18 === 0;
        return '<line x1="150" y1="' + (long ? 18 : 24) + '" x2="150" y2="34" stroke="var(--muted)" stroke-width="' + (long ? 2.5 : 1) + '" transform="rotate(' + (i * 5) + ' 150 150)"/>';
      }).join('');
      return '<div class="stack" style="text-align:center">' +
        '<div class="compass"><svg viewBox="0 0 300 300">' +
          '<g class="dial" id="qDial"><circle cx="150" cy="150" r="138" fill="var(--card)" stroke="var(--line)" stroke-width="2"/>' + ticks +
            '<text x="150" y="58" text-anchor="middle" font-size="18" font-weight="700" fill="var(--danger)">ش</text>' +
            '<g transform="rotate(' + b + ' 150 150)"><path d="M150 44l10 22h-20z" fill="var(--gold)"/><rect x="138" y="62" width="24" height="22" rx="3" fill="var(--ink)"/><rect x="138" y="68" width="24" height="3" fill="var(--gold)"/>' +
            '<line x1="150" y1="150" x2="150" y2="92" stroke="var(--gold)" stroke-width="4" stroke-linecap="round"/></g>' +
            '<circle cx="150" cy="150" r="7" fill="var(--green)"/></g>' +
          '<path d="M150 4l9 16h-18z" fill="var(--green)"/></svg></div>' +
        '<div class="h2">القبلة على زاوية ' + b + '° من الشمال</div>' +
        '<div class="qb-state" id="qState">—</div>' +
        '<p class="small muted" id="qMsg">ضع الهاتف بشكل مسطّح، ثم استدر حتى تصبح الكعبة تحت السهم الأخضر.</p>' +
        '<div class="card list" style="text-align:right"><div class="item"><span class="grow">الاهتزاز عند القبلة<br><span class="small muted">نبضات خفيفة كلما اقتربت، وهزّة واضحة حين تتجه إلى القبلة</span></span>' + sw('qHap', T.state.settings.qiblaHaptic !== false) + '</div></div>' +
        '<button class="btn soft" id="qPerm" style="display:none">تفعيل البوصلة</button>' +
        '<p class="note small">الزاوية محسوبة لمنطقة ' + esc(pd.region || '') + '. ابتعد عن الحديد والأجهزة لتكون البوصلة أدق.</p>' +
        '</div>';
    },
    mount(root) {
      const dial = $('#qDial', root), stEl = $('#qState', root), box = root.querySelector('.compass');
      const pd = window.PRAYER_DATA || {};
      const target = qiblaBearing(pd.lat || 35.8, pd.lng || 43.29);
      let got = false, aligned = false, lastStep = null, lastTick = 0;
      const hapOn = () => T.state.settings.qiblaHaptic !== false;
      const vib = (ms) => {
        if (!hapOn()) return;
        if (T.native.has) T.native.call('vibrate', ms);
        else if (navigator.vibrate) { try { navigator.vibrate(ms); } catch (_) {} }
      };
      const onO = (e) => {
        let heading = null;
        if (typeof e.webkitCompassHeading === 'number') heading = e.webkitCompassHeading;
        else if (e.absolute && typeof e.alpha === 'number') heading = 360 - e.alpha;
        if (heading == null) return;
        got = true;
        dial.style.transform = 'rotate(' + (-heading) + 'deg)';
        // الفرق بين اتجاه الهاتف والقبلة: موجب = استدر يميناً
        const diff = ((target - heading + 540) % 360) - 180, ad = Math.abs(diff);
        if (!aligned && ad <= 3) {
          aligned = true; vib(220); setTimeout(() => vib(120), 300);
        } else if (aligned && ad > 6) aligned = false;
        // نبضات تقترب كلما اقترب الاتجاه (كل 5 درجات ضمن 30 درجة)
        const step = ad <= 30 ? Math.floor(ad / 5) : null;
        const now = Date.now();
        if (!aligned && step !== null && step !== lastStep && now - lastTick > 120) { vib(14); lastTick = now; }
        lastStep = step;
        box.classList.toggle('on-qibla', aligned);
        stEl.className = 'qb-state' + (aligned ? ' ok' : '');
        stEl.textContent = aligned ? 'أنت متجه إلى القبلة ✓' : (diff > 0 ? 'استدر يميناً ' : 'استدر يساراً ') + Math.round(ad) + '°';
      };
      $('#qHap', root).onclick = () => { T.state.settings.qiblaHaptic = !hapOn(); T.save(); T.refresh(); };
      // آيفون: يلزم إذن صريح لقراءة البوصلة
      const DOE = window.DeviceOrientationEvent;
      const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      if (isIOS && DOE && typeof DOE.requestPermission === 'function') {
        const pb = $('#qPerm', root); pb.style.display = '';
        pb.onclick = () => DOE.requestPermission().then(r => { if (r === 'granted') pb.style.display = 'none'; }).catch(() => {});
      }
      const evName = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
      window.addEventListener(evName, onO);
      const t = setTimeout(() => { if (!got) $('#qMsg', root).textContent = 'تعذّرت قراءة البوصلة في هذا الجهاز. استخدم الزاوية أعلاه مع بوصلة أخرى.'; }, 3000);
      return () => { window.removeEventListener(evName, onO); clearTimeout(t); };
    }
  });

  // ---------- الأيام الفاضلة ----------
  T.register('hijri', {
    title: 'الأيام الفاضلة',
    render() {
      const h = T.hijri();
      const card = (title, lines) => '<div class="card stack" style="gap:8px"><b>' + title + '</b>' + lines.map(l => '<div class="small" style="line-height:1.8"><b style="color:var(--green)">' + l[0] + ':</b> ' + esc(l[1]) + '<br><span class="muted">' + esc(l[2]) + '</span></div>').join('') + '</div>';
      return '<div class="stack">' +
        '<div class="card"><div class="small muted">التاريخ الهجري (تقريبي)</div><div class="h2" style="font-size:22px">' + esc(h.text) + '</div>' +
        '<div class="small muted">قد يختلف يوماً بحسب رؤية الهلال، ويمكنك تعديله من الإعدادات.</div></div>' +
        card('الصيام', [
          ['أيام البيض', '13 و14 و15 من كل شهر هجري', 'رواه أبو داود (2449) وصححه الألباني'],
          ['الاثنين والخميس', '«تُعرض الأعمال يوم الاثنين والخميس، فأحب أن يُعرض عملي وأنا صائم»', 'رواه الترمذي (747) وصححه الألباني'],
          ['عاشوراء (10 محرم)', 'صيامه يكفّر السنة التي قبله', 'رواه مسلم (1162)'],
          ['عرفة (9 ذي الحجة)', 'صيامه لغير الحاج يكفّر السنة التي قبله والتي بعده', 'رواه مسلم (1162)']
        ]) +
        card('يوم الجمعة', [
          ['سورة الكهف', '«مَن قرأ سورة الكهف في يوم الجمعة أضاء له من النور ما بين الجمعتين»', 'رواه الحاكم وصححه الألباني في صحيح الجامع (6470)'],
          ['الصلاة على النبي ﷺ', '«أكثروا عليّ من الصلاة يوم الجمعة وليلة الجمعة»', 'رواه البيهقي وحسّنه الألباني في صحيح الجامع (1209)'],
          ['ساعة الإجابة', 'آخر ساعة بعد العصر', 'رواه أبو داود (1048) والنسائي (1389) وصححه الألباني']
        ]) +
        '</div>';
    }
  });

  // ---------- الأدعية المصنفة ----------
  let duaCat = null;
  T.register('duas', {
    title: 'أدعية مصنّفة',
    render() {
      const keys = Object.keys(D.CATEGORIZED_DUAS);
      if (!duaCat || !D.CATEGORIZED_DUAS[duaCat]) duaCat = keys[0];
      const cat = D.CATEGORIZED_DUAS[duaCat];
      return '<div class="stack"><button class="btn soft" data-go2="halak">' + ic('hands') + ' دعاء لحالك: اختر حالك وتظهر أدعيته</button><button class="btn soft" data-go2="istikhara">' + ic('hands') + ' صلاة الاستخارة ودعاؤها</button><div class="chips" id="dc">' + keys.map(k => '<button class="chip' + (k === duaCat ? ' on' : '') + '" data-k="' + k + '">' + esc(D.CATEGORIZED_DUAS[k].title) + '</button>').join('') + '</div>' +
        cat.items.map((it, i) => '<article class="dcard"><div class="lbl">' + esc(it.label) + '</div><div class="dhikr">' + esc(it.text) + '</div><div class="source">' + esc(it.source) + '</div>' +
          '<div class="foot"><div class="row"><button class="btn sm" data-copy="' + i + '">' + ic('copy', 16) + ' نسخ</button>' + T.starBtn('dua:' + duaCat + ':' + i) + (T.cmBtn ? T.cmBtn(i) : '') + '</div><button class="btn sm soft" data-share="' + i + '">' + ic('share', 16) + ' مشاركة</button></div></article>').join('') +
        '</div>';
    },
    mount(root) {
      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-go2]');
        if (g) { T.go(g.dataset.go2, {}); return; }
        const c = e.target.closest('[data-k]');
        if (c) { duaCat = c.dataset.k; T.refresh(); return; }
        const cat = D.CATEGORIZED_DUAS[duaCat];
        const fv = e.target.closest('[data-fav]');
        if (fv) {
          const it = cat.items[+fv.dataset.fav.split(':')[2]];
          fv.classList.toggle('on', T.toggleFav({ k: fv.dataset.fav, type: 'dua', title: it.label, text: it.text, src: it.source }));
          return;
        }
        const cp = e.target.closest('[data-copy]');
        if (cp) { const it = cat.items[+cp.dataset.copy]; T.copy(it.text + '\n\n' + it.source); return; }
        const cmb = e.target.closest('[data-cm]');
        if (cmb) { const it = cat.items[+cmb.dataset.cm]; T.postCommunity(it.text, it.source); return; }
        const sh = e.target.closest('[data-share]');
        if (sh) { const it = cat.items[+sh.dataset.share]; T.shareImage(it.text, it.source, it.label); }
      });
    }
  });

  // ---------- أدعيتي ----------
  function duaSheet(index) {
    const d = index != null ? T.state.myDuas[index] : null;
    T.sheet('<div class="stack"><p class="h2">' + (d ? 'تعديل الدعاء' : 'دعاء جديد') + '</p>' +
      '<div class="field"><label>عنوان (اختياري)</label><input class="input" id="mT" value="' + esc(d ? d.title : '') + '"></div>' +
      '<div class="field"><label>الدعاء</label><textarea class="input" id="mX">' + esc(d ? d.text : '') + '</textarea></div>' +
      '<button class="btn primary" id="mS">حفظ</button>' + (d ? '<button class="btn danger" id="mD">' + ic('trash') + ' حذف</button>' : '') + '</div>', (s) => {
      $('#mS', s).onclick = () => {
        const text = $('#mX', s).value.trim(); if (!text) return T.toast('اكتب الدعاء');
        const title = $('#mT', s).value.trim();
        if (d) { d.text = text; d.title = title; } else T.state.myDuas.push({ id: T.uid(), title, text });
        T.save(); T.closeSheet(); T.refresh();
      };
      const del = $('#mD', s);
      if (del) del.onclick = () => T.confirm('أتريد حذف هذا الدعاء؟', 'حذف', () => { T.state.myDuas.splice(index, 1); T.save(); T.refresh(); }, true);
    });
  }
  T.register('myduas', {
    title: 'أدعيتي',
    render() {
      const list = T.state.myDuas;
      return '<div class="stack"><button class="btn primary block" id="mAdd">' + ic('plus', 20) + ' دعاء جديد</button>' +
        (list.length ? list.map((d, i) => '<article class="dcard">' + (d.title ? '<div class="lbl">' + esc(d.title) + '</div>' : '') + '<div class="dhikr">' + esc(d.text) + '</div>' +
          '<div class="foot"><button class="btn sm" data-edit="' + i + '">' + ic('edit', 16) + ' تعديل</button><button class="btn sm soft" data-share="' + i + '">' + ic('share', 16) + ' مشاركة</button></div></article>').join('')
          : '<div class="empty">اكتب الأدعية التي تحب أن تدعو بها، لتكون أمامك دائماً.</div>') + '</div>';
    },
    mount(root) {
      $('#mAdd', root).onclick = () => duaSheet(null);
      root.addEventListener('click', (e) => {
        const ed = e.target.closest('[data-edit]'); if (ed) return duaSheet(+ed.dataset.edit);
        const sh = e.target.closest('[data-share]');
        if (sh) { const d = T.state.myDuas[+sh.dataset.share]; T.shareText((d.title ? d.title + '\n' : '') + d.text); }
      });
    }
  });

  // ---------- ورد القرآن ----------
  T.register('khatmah', {
    title: 'ورد القرآن',
    render() {
      const k = T.state.khatmah;
      const days = k.days || 30;
      const pct = Math.min(100, Math.round((k.done / days) * 100));
      const per = 30 / days;
      const idx = Math.min(days, k.done + 1);
      const f = (n) => (Math.round(n * 10) / 10).toString();
      const from = (idx - 1) * per + 1, to = Math.min(30, idx * per);
      const finished = k.done >= days;
      return '<div class="stack">' +
        '<div class="card stack"><div class="row between"><b>مدة الختمة</b><span class="small muted">' + f(per) + ' جزء يومياً</span></div>' +
        '<div class="seg" id="kDays">' + [7, 10, 15, 20, 30, 60].map(n => '<button data-n="' + n + '" class="' + (days === n ? 'on' : '') + '">' + n + '</button>').join('') + '</div>' +
        '<div class="small muted">يوم</div></div>' +
        '<div class="card stack"><div class="row between"><b>' + (finished ? 'أتممت الختمة بحمد الله' : 'ورد اليوم ' + idx + ' من ' + days) + '</b><span class="badge">' + pct + '%</span></div>' +
        '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
        (finished ? '' : '<div class="h2" style="font-size:20px">من الجزء ' + f(from) + ' إلى نهاية الجزء ' + f(to) + '</div>') +
        (finished ? '' : '<button class="btn soft" id="kRead">' + ic('book') + ' اقرأ ورد اليوم بالمصحف</button>') +
        '<button class="btn primary" id="kDone"' + (finished ? ' disabled' : '') + '>' + ic('check') + ' أتممت ورد اليوم</button>' +
        '<button class="btn" id="kReset">' + ic('reset') + ' ختمة جديدة</button></div>' +
        '</div>';
    },
    mount(root) {
      const k = T.state.khatmah;
      $('#kDays', root).onclick = (e) => {
        const b = e.target.closest('[data-n]'); if (!b) return;
        k.days = +b.dataset.n; k.done = Math.min(k.done, k.days); T.save(); T.refresh();
      };
      const kr = $('#kRead', root);
      if (kr) kr.onclick = () => {
        const per = 30 / (k.days || 30);
        const juz = Math.floor(Math.min(k.days, k.done + 1) * per - per + 1);
        const go = () => { const st = T.quranJuzStart(juz); T.go('surah', { s: st[0], a: st[1] }); };
        if (window.QURAN) go(); else { T.go('quran'); const w = setInterval(() => { if (window.QURAN) { clearInterval(w); go(); } }, 200); setTimeout(() => clearInterval(w), 8000); }
      };
      $('#kDone', root).onclick = () => { if (k.done < k.days) { k.done++; T.save(); T.buzz(50); T.toast('بارك الله في وردك'); T.refresh(); } };
      $('#kReset', root).onclick = () => T.confirm('أتريد بدء ختمة جديدة؟', 'نعم', () => { k.done = 0; k.start = T.dateKey(); T.save(); T.refresh(); });
    }
  });

  // ---------- التذكيرات ----------
  const DAYS = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
  const SECTION_OPTS = [['', 'الرئيسية'], ['morning', 'أذكار الصباح'], ['evening', 'أذكار المساء'], ['prayer', 'أذكار بعد الصلاة'], ['sleep', 'أذكار النوم'], ['wakeup', 'أذكار الاستيقاظ'], ['ghiras', 'غِراس الجنة'], ['tasbih', 'العداد'], ['quran', 'القرآن والختمة'], ['myadhkar', 'أذكاري']];
  function remSheet(index) {
    const r = index != null ? T.state.rem.list[index] : { title: '', body: '', time: '07:00', days: [0, 1, 2, 3, 4, 5, 6], section: '', enabled: true };
    const days = r.days.slice();
    T.sheet('<div class="stack"><p class="h2">' + (index != null ? 'تعديل التذكير' : 'تذكير جديد') + '</p>' +
      '<div class="field"><label>العنوان</label><input class="input" id="rT" value="' + esc(r.title) + '" placeholder="مثلاً: أذكار الصباح"></div>' +
      '<div class="field"><label>الوقت</label><input class="input" id="rTime" type="time" value="' + esc(r.time) + '"></div>' +
      '<div class="field"><label>الأيام</label><div class="days" id="rDays">' + DAYS.map((n, i) => '<button data-d="' + i + '" class="' + (days.includes(i) ? 'on' : '') + '">' + n + '</button>').join('') + '</div></div>' +
      '<div class="field"><label>عند الضغط على الإشعار افتح</label><select class="input" id="rSec">' + (SECTION_OPTS.some(o => o[0] === r.section) ? SECTION_OPTS : SECTION_OPTS.concat([[r.section, r.title]])).map(o => '<option value="' + o[0] + '"' + (r.section === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></div>' +
      '<div class="field"><label>نص الإشعار (اختياري)</label><input class="input" id="rB" value="' + esc(r.body || '') + '" placeholder="ألا بذكر الله تطمئن القلوب"></div>' +
      '<button class="btn primary" id="rS">حفظ</button>' + (index != null ? '<button class="btn danger" id="rDel">' + ic('trash') + ' حذف</button>' : '') + '</div>', (s) => {
      $('#rDays', s).onclick = (e) => {
        const b = e.target.closest('[data-d]'); if (!b) return;
        const d = +b.dataset.d, i = days.indexOf(d);
        if (i >= 0) days.splice(i, 1); else days.push(d);
        b.classList.toggle('on');
      };
      $('#rS', s).onclick = () => {
        const sec = $('#rSec', s).value;
        const title = $('#rT', s).value.trim() || (SECTION_OPTS.find(o => o[0] === sec) || [0, 'تذكير بالذكر'])[1];
        const item = { id: r.id || T.uid(), title, body: $('#rB', s).value.trim(), time: $('#rTime', s).value || '07:00', days: days.length ? days.sort() : [0, 1, 2, 3, 4, 5, 6], section: sec, enabled: true };
        if (index != null) T.state.rem.list[index] = item; else T.state.rem.list.push(item);
        T.save(); T.syncNative(); T.closeSheet(); T.refresh();
      };
      const del = $('#rDel', s);
      if (del) del.onclick = () => T.confirm('أتريد حذف هذا التذكير؟', 'حذف', () => { T.state.rem.list.splice(index, 1); T.save(); T.syncNative(); T.refresh(); }, true);
    });
  }
  const REM_PRESETS = [
    { id: 'preset_kahf', title: 'سورة الكهف يوم الجمعة', hint: 'تذكير صباح كل جمعة', body: '«مَن قرأ سورة الكهف في يوم الجمعة أضاء له من النور ما بين الجمعتين» • صححه الألباني', time: '09:00', days: [5], section: 'surah:18' },
    { id: 'preset_mulk', title: 'سورة الملك قبل النوم', hint: 'تذكير كل ليلة', body: '«سورة من القرآن ثلاثون آية شفعت لرجل حتى غُفر له، وهي تبارك الذي بيده الملك» • رواه الترمذي (2891)', time: '22:00', days: [0, 1, 2, 3, 4, 5, 6], section: 'surah:67' },
    { id: 'preset_baqarah', title: 'سورة البقرة في البيت', hint: 'تذكير مرة في الأسبوع', body: '«إن الشيطان ينفر من البيت الذي تُقرأ فيه سورة البقرة» • رواه مسلم (780)', time: '10:00', days: [6], section: 'surah:2' }
  ];
  T.register('reminders', {
    title: 'التذكيرات',
    render() {
      if (T.isWeb) return '<div class="stack"><div class="card note">التذكيرات (ذكر الساعة، والصلاة على النبي ﷺ، وتذكير الأذكار وسورة الكهف) تعمل في نسخة أندرويد فقط، لأن الآيفون لا يسمح لتطبيقات المتصفح بجدولة التنبيهات.</div></div>';
      const R = T.state.rem;
      const PRESETS = REM_PRESETS;
      const list = R.list.map((r, i) => r.id && String(r.id).indexOf('preset_') === 0 ? '' : '<div class="item"><button class="grow" data-edit="' + i + '" style="border:0;background:none;text-align:right;padding:0"><b>' + esc(r.title) + '</b><br><span class="small muted">' +
        esc(T.fmt12((+r.time.split(':')[0]) * 60 + (+r.time.split(':')[1]))) + ' • ' + (r.days.length === 7 ? 'كل يوم' : r.days.map(d => DAYS[d]).join('، ')) + '</span></button>' + sw('rs_' + i, r.enabled) + '</div>').join('');
      return '<div class="stack">' +
        '<p class="sec-title">أذكار صوتية خلال اليوم</p><div class="card list">' +
          '<div class="item"><span class="grow">«أستغفر الله» رأس كل ساعة</span><button class="icon-btn" id="pHour" aria-label="استماع">' + ICONS.play + '</button>' + sw('hOn', R.hourEnabled) + '</div>' +
          '<div class="item"><span class="grow">الصلاة على النبي ﷺ منتصف كل ساعة</span><button class="icon-btn" id="pHalf" aria-label="استماع">' + ICONS.play + '</button>' + sw('fOn', R.halfEnabled) + '</div>' +
          '<div class="item"><span class="grow">وقت الهدوء (من دون أذكار صوتية)</span>' + sw('qOn', R.quietEnabled) + '</div>' +
          (R.quietEnabled ? '<div class="item"><span class="small muted">من</span><input class="input" type="time" id="qS" value="' + esc(R.quietStart) + '" style="width:130px"><span class="small muted">إلى</span><input class="input" type="time" id="qE" value="' + esc(R.quietEnd) + '" style="width:130px"></div>' : '') +
        '</div>' +
        '<p class="sec-title">أذكار الصباح والمساء بوقتها</p><div class="card list">' +
          '<div class="item"><span class="grow">أذكار الصباح بعد الفجر</span>' + sw('amOn', R.adhkarMorning) + '</div>' +
          '<div class="item"><span class="grow">أذكار المساء بعد العصر</span>' + sw('pmOn', R.adhkarEvening) + '</div>' +
          '<div class="item" style="flex-wrap:wrap"><span class="grow small muted">بعد الصلاة بـ</span><div class="seg" id="amAfter" style="flex:1 1 100%">' + [10, 20, 30, 45, 60].map(n => '<button data-n="' + n + '" class="' + ((R.adhkarAfter || 20) === n ? 'on' : '') + '">' + n + ' د</button>').join('') + '</div></div>' +
        '</div>' +
        '<p class="sec-title">التذكير الذكي</p><div class="card list">' +
          '<div class="item"><span class="grow">ذكّرني بأذكار الصباح إن لم أقرأها<br><span class="small muted">لا يصلك التذكير إذا أتممتها</span></span>' + sw('fmOn', R.followMorning !== false) + '</div>' +
          (R.followMorning !== false ? '<div class="item" style="flex-wrap:wrap"><span class="grow small muted">الساعة</span><div class="seg" id="fmAt" style="flex:1 1 100%">' + ['09:00', '10:00', '11:00'].map(v => '<button data-v="' + v + '" class="' + ((R.followAt || '10:00') === v ? 'on' : '') + '">' + T.fmt12(+v.slice(0, 2) * 60) + '</button>').join('') + '</div></div>' : '') +
          '<div class="item"><span class="grow">ذكّرني بأذكار المساء إن لم أقرأها<br><span class="small muted">قبل المغرب</span></span>' + sw('feOn', R.followEvening !== false) + '</div>' +
          (R.followEvening !== false ? '<div class="item" style="flex-wrap:wrap"><span class="grow small muted">قبل المغرب بـ</span><div class="seg" id="feB" style="flex:1 1 100%">' + [15, 30, 45, 60].map(n => '<button data-n="' + n + '" class="' + ((R.followBefore || 30) === n ? 'on' : '') + '">' + n + ' د</button>').join('') + '</div></div>' : '') +
        '</div>' +
        '<p class="sec-title">سور الأيام</p><div class="card list">' +
          PRESETS.map(pr => {
            const idx = R.list.findIndex(x => x.id === pr.id);
            const it = idx >= 0 ? R.list[idx] : null;
            return '<div class="item"><button class="grow" ' + (it ? 'data-edit="' + idx + '"' : '') + ' style="border:0;background:none;text-align:right;padding:0"><b>' + esc(pr.title) + '</b><br><span class="small muted">' +
              esc(it ? T.fmt12((+it.time.split(':')[0]) * 60 + (+it.time.split(':')[1])) + ' • ' + (it.days.length === 7 ? 'كل يوم' : it.days.map(d => DAYS[d]).join('، ')) + ' • اضغط لتعديل الوقت' : pr.hint) + '</span></button>' +
              sw('pr_' + pr.id, it && it.enabled) + '</div>';
          }).join('') +
        '</div>' +
        '<p class="sec-title">تذكيراتك</p>' +
        (list.replace(/\s/g, '') ? '<div class="card list">' + list + '</div>' : '<div class="empty">لا توجد تذكيرات بعد</div>') +
        '<button class="btn primary block" id="rAdd">' + ic('plus', 20) + ' تذكير جديد</button>' +
        '</div>';
    },
    mount(root) {
      if (T.isWeb) return;
      const R = T.state.rem;
      const ch = (ref) => { T.save(); T.syncNative(); if (ref) T.refresh(); };
      $('#hOn', root).onclick = () => { R.hourEnabled = !R.hourEnabled; ch(true); };
      $('#fOn', root).onclick = () => { R.halfEnabled = !R.halfEnabled; ch(true); };
      $('#qOn', root).onclick = () => { R.quietEnabled = !R.quietEnabled; ch(true); };
      const qS = $('#qS', root), qE = $('#qE', root);
      if (qS) qS.onchange = () => { R.quietStart = qS.value || '23:00'; ch(false); };
      if (qE) qE.onchange = () => { R.quietEnd = qE.value || '06:00'; ch(false); };
      $('#pHour', root).onclick = () => T.native.has ? T.native.call('preview', 'dhikr_hour_istighfar') : T.toast('يعمل داخل التطبيق فقط');
      $('#pHalf', root).onclick = () => T.native.has ? T.native.call('preview', 'dhikr_half_salat') : T.toast('يعمل داخل التطبيق فقط');
      $('#rAdd', root).onclick = () => remSheet(null);
      $('#amOn', root).onclick = () => { R.adhkarMorning = !R.adhkarMorning; ch(true); };
      $('#pmOn', root).onclick = () => { R.adhkarEvening = !R.adhkarEvening; ch(true); };
      $('#amAfter', root).onclick = (e) => { const b = e.target.closest('[data-n]'); if (b) { R.adhkarAfter = +b.dataset.n; ch(true); } };
      $('#fmOn', root).onclick = () => { R.followMorning = R.followMorning === false; ch(true); };
      $('#feOn', root).onclick = () => { R.followEvening = R.followEvening === false; ch(true); };
      const fa = $('#fmAt', root); if (fa) fa.onclick = (e) => { const b = e.target.closest('[data-v]'); if (b) { R.followAt = b.dataset.v; ch(true); } };
      const fb = $('#feB', root); if (fb) fb.onclick = (e) => { const b = e.target.closest('[data-n]'); if (b) { R.followBefore = +b.dataset.n; ch(true); } };
      root.addEventListener('click', (e) => {
        const ed = e.target.closest('[data-edit]'); if (ed) return remSheet(+ed.dataset.edit);
        const pr = e.target.closest('[id^="pr_"]');
        if (pr) {
          const id = pr.id.slice(3), idx = R.list.findIndex(x => x.id === id);
          if (idx >= 0) R.list.splice(idx, 1);
          else { const d = REM_PRESETS.find(x => x.id === id); R.list.push({ id: d.id, title: d.title, body: d.body, time: d.time, days: d.days.slice(), section: d.section, enabled: true }); }
          ch(true); return;
        }
        const s = e.target.closest('[id^="rs_"]');
        if (s) { const i = +s.id.slice(3); R.list[i].enabled = !R.list[i].enabled; ch(true); }
      });
    }
  });

  // ---------- الإعدادات ----------
  const PALETTES = [['green', 'أخضر', '#1F5A4A'], ['lapis', 'لازوردي', '#1F3B73'], ['teal', 'فيروزي', '#17616B'], ['sand', 'نحاسي', '#8A5232'], ['plum', 'بنفسجي', '#5A3D63'], ['charcoal', 'فحمي', '#2E3436']];
  T.register('settings', {
    title: 'الإعدادات',
    render() {
      const S = T.state.settings;
      const st = T.native.status();
      const seg = (id, opts, cur) => '<div class="seg" id="' + id + '">' + opts.map(o => '<button data-v="' + o[0] + '" class="' + (String(cur) === String(o[0]) ? 'on' : '') + '">' + o[1] + '</button>').join('') + '</div>';
      return '<div class="stack">' +
        '<p class="sec-title">لون التطبيق</p><div class="card"><div class="swatches" id="sPal">' +
          PALETTES.map(pl => '<button class="swatch' + ((S.palette || 'green') === pl[0] ? ' on' : '') + '" data-p="' + pl[0] + '"><i style="background:' + pl[2] + '"></i>' + pl[1] + '</button>').join('') +
        '</div></div>' +
        '<p class="sec-title">المظهر</p><div class="card stack">' +
          '<div class="field"><label>الألوان</label>' + seg('sTheme', [['auto', 'حسب الجهاز'], ['light', 'فاتح'], ['dark', 'ليلي']], S.theme) + '</div>' +
          '<div class="field"><label>حجم خط الأذكار</label>' + seg('sFont', [[0.9, 'صغير'], [1, 'متوسط'], [1.15, 'كبير'], [1.3, 'أكبر']], S.fontScale) + '</div>' +
          '<div class="dhikr" style="text-align:center">سُبْحَانَ اللَّهِ وَبِحَمْدِهِ</div>' +
        '</div>' +
        '<div class="native-only"><p class="sec-title">بطاقة الأوقات</p><div class="card list">' +
          '<div class="item"><span class="grow">ثابتة في الإشعارات وشاشة القفل<br><span class="small muted">الصلاة القادمة والوقت المتبقي وأوقات اليوم</span></span>' + sw('sCard', S.persistentNotif !== false) + '</div>' +
        '</div>' +
        '<p class="sec-title">إيقاف الأذان والتنبيهات الصوتية</p><div class="card list">' +
          '<div class="item"><span class="grow">بزر الصوت<br><span class="small muted">رفع أو خفض، حتى والشاشة مقفلة</span></span>' + sw('sVol', S.stopByVolume !== false) + '</div>' +
          '<div class="item"><span class="grow">بهزّ الجهاز<br><span class="small muted">هزّتان قويتان متتاليتان</span></span>' + sw('sShake', S.stopByShake !== false) + '</div>' +
        '</div>' +
        '</div><p class="sec-title">أدوات</p><div class="card list">' +
          '<button class="item" data-go2="homeedit"><span class="grow">تخصيص الشاشة الرئيسية</span><span class="muted">‹</span></button>' +
          '<button class="item" data-go2="booklet"><span class="grow">كتيّب الأذكار للطباعة</span><span class="muted">‹</span></button>' +
          '<button class="item" data-go2="pmonth"><span class="grow">جدول مواقيت الشهر</span><span class="muted">‹</span></button>' +
          '<button class="item" data-go2="sira"><span class="grow">يوم من السيرة</span><span class="muted">‹</span></button>' +
          '<button class="item" data-go2="istikhara"><span class="grow">صلاة الاستخارة</span><span class="muted">‹</span></button>' +
          '<button class="item native-only" id="sUpd"><span class="grow">التحقق من التحديثات<br><span class="small muted">النسخة الحالية ' + esc((T.appVersionName && T.appVersionName()) || '') + '</span></span><span class="muted">‹</span></button>' +
          '<button class="item native-only" id="sTile"><span class="grow">زر التسبيح في الشريط العلوي<br><span class="small muted">تسبّح من الشريط بدون فتح التطبيق</span></span><span class="muted">‹</span></button>' +
        '</div>' +
        '<p class="sec-title">العدّاد</p><div class="card list">' +
          '<div class="item native-only"><span class="grow">الاهتزاز<br><span class="small muted">هزّة مع كل نقرة، وهزّتان قويتان عند اكتمال العدد</span></span>' + sw('sVib', S.vibrate) + '</div>' +
          '<div class="item native-only"><span class="grow">عدّاد شاشة القفل<br><span class="small muted">إشعار فيه زر «+1» تسبّح منه والموبايل مقفل</span></span>' + sw('sLock', T.native.has && T.native.call('lockCounter') === true) + '</div>' +
          '<div class="item"><span class="grow">صوت حبات المسبحة<br><span class="small muted">طقة حبة خشب خفيفة مع كل تسبيحة في العداد</span></span>' + sw('sBead', S.beadSound) + '</div>' +
          '<div class="item"><span class="grow">صوت قطرة الماء<br><span class="small muted">في غراس</span></span>' + sw('sDrop', S.dropSound) + '</div>' +
        '</div>' +
        '<p class="note small">عقد التسبيح بالأنامل هو السنة، والعدّاد وسيلة مساعدة.</p>' +
        '<p class="sec-title">التاريخ الهجري</p><div class="card stack"><div class="small muted">إذا اختلف التاريخ عن رؤية الهلال عندكم، عدّله:</div>' +
          seg('sHijri', [[-2, '−2'], [-1, '−1'], [0, '0'], [1, '+1'], [2, '+2']], S.hijriOffset) + '<div class="small" id="hijriNow">' + esc(T.hijri().text) + '</div></div>' +
        '<div id="health"></div>' +
        '<div id="evlog"></div>' +
        (T.native.has ? '<p class="sec-title">المصحف</p><div class="card row"><span class="grow small" id="cacheSize"></span><button class="btn sm" id="cacheClear">مسح</button></div>' : '') +
        '<p class="sec-title">النسخ الاحتياطي</p><div class="card stack">' +
          '<div class="small muted">انسخ بياناتك (أذكارك، بستانك، أدعيتك، الإعدادات) واحفظها في مكان آمن، واسترجعها في أي وقت.</div>' +
          '<div class="row"><button class="btn grow" id="bOut">' + ic('copy') + ' نسخ البيانات</button><button class="btn grow" id="bIn">استرجاع</button></div></div>' +
        '<p class="small muted" style="text-align:center;margin-top:20px">طمأنينة ' + esc(st && st.version ? st.version : '2') + '<br>' + esc((window.PRAYER_DATA || {}).region || '') + '</p>' +
        '</div>';
    },
    mount(root) {
      const S = T.state.settings;
      const segOn = (id, fn) => { $('#' + id, root).onclick = (e) => { const b = e.target.closest('[data-v]'); if (b) fn(b.dataset.v); }; };
      $('#sPal', root).onclick = (e) => { const b = e.target.closest('[data-p]'); if (b) { S.palette = b.dataset.p; T.save(); T.applyTheme(); T.syncNative(); T.refresh(); } };
      const cs = $('#cacheSize', root);
      if (cs) {
        const mb = (Number(T.native.call('cacheSize')) || 0) / 1048576;
        cs.textContent = mb < 0.1 ? 'لا يوجد تفسير محفوظ' : 'التفسير المحفوظ: ' + mb.toFixed(1) + ' ميغابايت';
        $('#cacheClear', root).onclick = () => T.confirm('أتريد مسح التفسير المحفوظ؟ سيُحمَّل من جديد عند فتحه.', 'مسح', () => { T.native.call('clearCache'); T.refresh(); }, true);
      }
      segOn('sTheme', (v) => { S.theme = v; T.save(); T.applyTheme(); T.refresh(); });
      segOn('sFont', (v) => { S.fontScale = +v; T.save(); T.applyTheme(); T.refresh(); });
      segOn('sHijri', (v) => { S.hijriOffset = +v; T.save(); T.syncNative(); T.refresh(); });
      $('#sCard', root).onclick = () => { S.persistentNotif = S.persistentNotif === false; T.save(); T.syncNative(); T.refresh(); };
      $('#sVol', root).onclick = () => { S.stopByVolume = S.stopByVolume === false; T.save(); T.syncNative(); T.refresh(); };
      root.addEventListener('click', (e) => { const g = e.target.closest('[data-go2]'); if (g) T.go(g.dataset.go2, {}); });
      $('#sUpd', root).onclick = () => T.checkUpdate(true);
      $('#sTile', root).onclick = () => {
        if (T.native.has && T.native.call('addTile') === true) return;
        T.sheet('<div class="stack"><p class="h2">إضافة زر التسبيح</p>' +
          '<ol class="small" style="line-height:2;padding-right:18px;margin:0">' +
          '<li>اسحب الشريط العلوي للأسفل مرتين حتى تظهر كل الأزرار.</li>' +
          '<li>اضغط زر التعديل (القلم) في الشريط.</li>' +
          '<li>ابحث عن زر «تسبيح» واسحبه إلى الأعلى مع الأزرار الظاهرة.</li></ol>' +
          '<p class="note small">كل ضغطة على الزر تسبيحة مع هزة خفيفة، ويُحسب العدد في مجموع اليوم. والضغط المطوّل عليه يفتح العداد.</p>' +
          '<button class="btn primary" id="tOk">تم</button></div>', (el) => { $('#tOk', el).onclick = () => T.closeSheet(); });
      };
      T.onTileResult = (r) => { if (r === 1 || r === 2) T.toast('أُضيف زر التسبيح إلى الشريط العلوي'); };
      $('#sShake', root).onclick = () => { S.stopByShake = S.stopByShake === false; T.save(); T.syncNative(); T.refresh(); };
      $('#sVib', root).onclick = () => { S.vibrate = !S.vibrate; T.save(); T.syncNative(); T.refresh(); };
      $('#sLock', root).onclick = () => {
        if (!T.native.has) return T.toast('يعمل داخل التطبيق فقط');
        const on = T.native.call('lockCounter') !== true;
        T.native.call('setLockCounter', on); T.refresh();
        if (on) T.toast('ظهر عدّاد التسبيح في الإشعارات وعلى شاشة القفل');
      };
      $('#sBead', root).onclick = () => { S.beadSound = !S.beadSound; T.save(); T.refresh(); if (S.beadSound) T.beadSound(); };
      $('#sDrop', root).onclick = () => { S.dropSound = !S.dropSound; T.save(); T.refresh(); if (S.dropSound) T.dropSound(); };
      T.renderHealth($('#health', root), true);
      T.renderLog($('#evlog', root));
      $('#bOut', root).onclick = () => T.copy(T.exportState());
      $('#bIn', root).onclick = () => T.sheet('<div class="stack"><p class="h2">استرجاع البيانات</p><p class="small muted">الصق النص الذي نسخته سابقاً. ستُستبدل البيانات الحالية.</p>' +
        '<textarea class="input" id="bTxt" style="min-height:140px;direction:ltr"></textarea><button class="btn primary" id="bGo">استرجاع</button></div>', (s) => {
        $('#bGo', s).onclick = () => {
          try { T.importState($('#bTxt', s).value.trim()); T.closeSheet(); T.applyTheme(); T.syncNative(); T.toast('تم الاسترجاع'); T.refresh(); }
          catch (_) { T.toast('النص غير صحيح'); }
        };
      });
    }
  });
})();
