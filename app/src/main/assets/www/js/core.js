/* طمأنينة 2 — الأساس: الحالة، الجسر مع الأندرويد، الوقت، التنقل، النوافذ */
(function () {
  'use strict';
  const T = {};
  window.T = T;

  // ---------- أدوات ----------
  T.$ = (sel, root) => (root || document).querySelector(sel);
  T.$$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  T.esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  T.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  T.pad = (n) => String(n).padStart(2, '0');
  T.dateKey = (d) => { d = d || new Date(); return d.getFullYear() + '-' + T.pad(d.getMonth() + 1) + '-' + T.pad(d.getDate()); };
  T.clone = (o) => JSON.parse(JSON.stringify(o));

  // ---------- الجسر مع الأندرويد ----------
  const hasNative = typeof window.Native !== 'undefined';
  /** نسخة المتصفح (الآيفون أو غيره) بلا جسر أندرويد */
  T.isWeb = !hasNative;
  if (T.isWeb) document.documentElement.classList.add('web');
  T.native = {
    has: hasNative,
    call(name, ...args) {
      try {
        if (hasNative && typeof window.Native[name] === 'function') return window.Native[name](...args);
        // نسخة المتصفح (الآيفون): بدائل ويب لبعض الوظائف
        if (!hasNative && window.WebNative && typeof window.WebNative[name] === 'function') return window.WebNative[name](...args);
      } catch (e) { console.warn('native', name, e); }
      return null;
    },
    /** هل الوظيفة متاحة هنا (في التطبيق، أو لها بديل في المتصفح)؟ */
    can(name) { return hasNative || !!(window.WebNative && typeof window.WebNative[name] === 'function'); },
    status() {
      const raw = this.call('status');
      try { return raw ? JSON.parse(raw) : null; } catch (_) { return null; }
    }
  };

  // ---------- الحالة ----------
  const KEY = 'tumaninah_v2_state';
  const PRAYERS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
  T.PRAYERS = PRAYERS;
  T.PRAYER_NAMES = { fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' };

  function defaults() {
    const zero = {}; PRAYERS.forEach(k => zero[k] = 0);
    return {
      v: 1,
      settings: { theme: 'auto', fontScale: 1, vibrate: true, dropSound: false, beadSound: false, hijriOffset: 0, stopByVolume: true, stopByShake: true, persistentNotif: true, palette: 'green' },
      prayer: {
        adhanEnabled: true, adhanStyle: 'madinah', respectSilent: true,
        voices: { fajr: 'madinah', dhuhr: 'madinah', asr: 'madinah', maghrib: 'madinah', isha: 'madinah' },
        prayers: { fajr: true, sunrise: false, dhuhr: true, asr: true, maghrib: true, isha: true },
        pre: T.clone(zero), offsets: T.clone(zero),
        preOn: false, preMin: 10, preFor: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true },
        iqama: { fajr: 20, dhuhr: 15, asr: 15, maghrib: 5, isha: 15 },
        lastThird: false, lastThirdBefore: 0
      },
      rem: { hourEnabled: false, halfEnabled: false, quietEnabled: true, quietStart: '23:00', quietEnd: '06:00', list: [], adhkarMorning: false, adhkarEvening: false, adhkarAfter: 20, followMorning: true, followEvening: true, followAt: '10:00', followBefore: 30 },
      favs: [],
      day: { date: T.dateKey(), counts: {}, tasbih: 0 },
      doneDays: [],
      tasbih: { id: 'rd1', custom: '', target: 33, count: 0 },
      ghiras: { activeId: 'g_palm', target: 33, customTarget: 33, count: 0, palmsByDay: {}, trees: [] },
      myAdhkar: [], myAdhkarLog: [],
      myDuas: [],
      khatmah: { days: 30, done: 0, start: T.dateKey() },
      quran: { mark: null, tafsir: 'ibnkathir', view: 'surah', reciter: 'Alafasy_128kbps', memo: false }
    };
  }

  function merge(base, saved) {
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return base;
    Object.keys(saved).forEach(k => {
      const b = base[k], s = saved[k];
      if (b && typeof b === 'object' && !Array.isArray(b) && s && typeof s === 'object' && !Array.isArray(s)) {
        base[k] = merge(b, s);
      } else if (s !== undefined) {
        base[k] = s;
      }
    });
    return base;
  }

  function load() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) { saved = null; }
    return merge(defaults(), saved);
  }

  T.state = load();
  /** المنطقة المختارة لأوقات الصلاة (الافتراضي: القيارة والحاج علي) */
  T.REGIONS = [['qayyarah', 'القيارة - الحاج علي'], ['mosul', 'مركز الموصل']];
  T.applyRegion = function () {
    const R = window.PRAYER_REGIONS || {};
    const k = (T.state.settings && T.state.settings.region) || 'qayyarah';
    if (R[k]) window.PRAYER_DATA = R[k];
  };
  T.applyRegion();
  if (T.state.settings && 'ambient' in T.state.settings) delete T.state.settings.ambient;
  (function migrate() {
    const p = T.state.prayer;
    const vals = PRAYERS.map(k => Number((p.pre || {})[k]) || 0).filter(v => v > 0);
    if (vals.length && !p._preMigrated) {
      p.preOn = true; p.preMin = vals[0];
      PRAYERS.forEach(k => { if (k !== 'sunrise') p.preFor[k] = (Number(p.pre[k]) || 0) > 0; });
    }
    p._preMigrated = true;
    if (!p._voicesMigrated) {
      ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].forEach(k => { p.voices[k] = p.adhanStyle || 'qattami'; });
      p._voicesMigrated = true;
    }
    // أذان المدينة صار الافتراضي: من لم يغيّر الصوت (بقي على القطامي في كل الصلوات) ينتقل إليه
    if (!p._madinahDefault) {
      const five = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
      if (five.every(k => p.voices[k] === 'qattami')) { five.forEach(k => { p.voices[k] = 'madinah'; }); p.adhanStyle = 'madinah'; }
      p._madinahDefault = true;
    }
    // ساعة النجوم صارت مشهد العداد الافتراضي
    const ts = T.state.tasbih;
    if (ts && !ts._sceneDefault) { ts.scene = 'hourglass'; ts._sceneDefault = true; }
  })();
  /** أصوات الأذان المتاحة */
  T.ADHAN_VOICES = [['qattami', 'ناصر القطامي'], ['makkah', 'أذان مكة (علي ملا)'], ['madinah', 'أذان المدينة'], ['dosari', 'ياسر الدوسري'], ['daghriri', 'حمد الدغريري'], ['surehi', 'عبد المجيد السريحي'], ['madani2', 'أذان الحرم المدني (تسجيل ثانٍ)'],
    ['fajr_makki', 'أذان الفجر من الحرم المكي', 1], ['fajr_madani', 'أذان الفجر من الحرم المدني', 1], ['aassaf', 'ياسين العساف: أذان الفجر', 1], ['custom', 'ملف من جهازي']];
  T.adhanVoiceName = (v) => (T.ADHAN_VOICES.find(x => x[0] === v) || T.ADHAN_VOICES[0])[1];
  T.save = function () {
    try { localStorage.setItem(KEY, JSON.stringify(T.state)); } catch (_) {}
  };
  T.resetAll = function () { T.state = defaults(); T.save(); };
  T.exportState = () => JSON.stringify(T.state);
  T.importState = function (text) {
    const obj = JSON.parse(text);
    if (!obj || typeof obj !== 'object' || !obj.settings) throw new Error('bad');
    T.state = merge(defaults(), obj);
    T.save();
  };

  /** تصفير عدّادات اليوم عند بداية يوم جديد */
  T.ensureToday = function () {
    const today = T.dateKey();
    if (T.state.day.date !== today) {
      T.state.day = { date: today, counts: {}, tasbih: 0 };
      T.save();
    }
  };

  /** إرسال إعدادات الأذان والتذكيرات للأندرويد (يعيد جدولة المنبّهات) */
  /** دقائق التنبيه قبل كل صلاة (0 = بدون) */
  function preMap() {
    const p = T.state.prayer, out = {};
    PRAYERS.forEach(k => { out[k] = (p.preOn && k !== 'sunrise' && p.preFor[k]) ? (Number(p.preMin) || 10) : 0; });
    return out;
  }
  T.syncNative = function () {
    const p = T.state.prayer, r = T.state.rem;
    const cfg = {
      adhanEnabled: p.adhanEnabled, adhanStyle: p.adhanStyle, adhanVoices: p.voices, respectSilent: p.silentMode ? p.silentMode !== 'sound' : p.respectSilent !== false, silentNone: p.silentMode === 'none',
      prayers: p.prayers, pre: preMap(), offsets: p.offsets, vibrate: T.state.settings.vibrate,
      stopByVolume: T.state.settings.stopByVolume !== false, stopByShake: T.state.settings.stopByShake !== false,
      persistentNotif: T.state.settings.persistentNotif !== false,
      palette: T.state.settings.palette || 'green', region: T.state.settings.region || 'qayyarah', hijriOffset: Number(T.state.settings.hijriOffset) || 0,
      adhkarMorning: !!r.adhkarMorning, adhkarEvening: !!r.adhkarEvening, adhkarAfter: Number(r.adhkarAfter) || 20,
      followMorning: r.followMorning !== false, followEvening: r.followEvening !== false, followAt: r.followAt || '10:00', followBefore: Number(r.followBefore) || 30,
      lastThird: !!p.lastThird, lastThirdBefore: Number(p.lastThirdBefore) || 0,
      hourEnabled: r.hourEnabled, halfEnabled: r.halfEnabled,
      quietEnabled: r.quietEnabled, quietStart: r.quietStart, quietEnd: r.quietEnd,
      reminders: r.list.map(x => ({ id: x.id, title: x.title, body: x.body || '', section: x.section || '', time: x.time, days: x.days, enabled: !!x.enabled }))
    };
    T.native.call('saveConfig', JSON.stringify(cfg));
  };

  // ---------- تحميل من النت مع حفظ (التفسير) ----------
  const netWaiting = {};
  let netSeq = 1;
  T.netDone = function (id, ok, text) {
    const cb = netWaiting[id]; delete netWaiting[id];
    if (cb) cb(ok, text);
  };
  /** يرجّع Promise بالنص. داخل التطبيق: الأندرويد يحمّل ويحفظ. بالمتصفح: fetch عادي */
  T.net = function (urls, key, fresh) {
    return new Promise((resolve, reject) => {
      if (T.native.has) {
        const id = netSeq++;
        netWaiting[id] = (ok, text) => ok ? resolve(text) : reject(new Error('net'));
        T.native.call(fresh && T.native.can('fetchFresh') ? 'fetchFresh' : 'fetchCached', JSON.stringify(urls), key, id);
        return;
      }
      const tryAt = (i) => {
        if (i >= urls.length) return reject(new Error('net'));
        fetch(urls[i]).then(r => r.ok ? r.text() : Promise.reject()).then(resolve).catch(() => tryAt(i + 1));
      };
      tryAt(0);
    });
  };

  // ---------- اهتزاز وصوت ----------
  T.buzz = function (ms) {
    if (!T.state.settings.vibrate) return;
    if (T.native.has) T.native.call('vibrate', ms || 30);
    else if (navigator.vibrate) { try { navigator.vibrate(ms || 30); } catch (_) {} }
  };
  /** هزّة خفيفة لكن محسوسة مع كل نقرة */
  T.buzzTap = () => T.buzz(32);
  /** رقم يتدحرج إلى قيمته الجديدة (مثل عدّاد العجلات) */
  T.rollNumber = function (el, value) {
    if (!el) return;
    const str = String(value);
    if (!/^\d+$/.test(str)) { el.textContent = str; delete el.dataset.roll; return; }
    if (el.dataset.roll !== String(str.length)) {
      el.innerHTML = '<span class="roll">' + str.split('').map(() => '<span class="rd"><span class="rs">' + '0123456789'.split('').map(d => '<span>' + d + '</span>').join('') + '</span></span>').join('') + '</span>';
      el.dataset.roll = String(str.length);
      const strips = el.querySelectorAll('.rs');
      str.split('').forEach((d, i) => { strips[i].style.transition = 'none'; strips[i].style.transform = 'translateY(' + (-1.1 * (+d)) + 'em)'; void strips[i].offsetHeight; strips[i].style.transition = ''; });
      return;
    }
    const strips = el.querySelectorAll('.rs');
    str.split('').forEach((d, i) => { strips[i].style.transform = 'translateY(' + (-1.1 * (+d)) + 'em)'; });
  };
  /** هزّتان قويتان عند اكتمال العدد */
  T.buzzStrong = function () {
    if (!T.state.settings.vibrate) return;
    if (T.native.has) T.native.call('vibrateStrong');
    else if (navigator.vibrate) { try { navigator.vibrate([260, 110, 260]); } catch (_) {} }
  };
  /** صوت طقة حبة المسبحة (اختياري) */
  const beadPool = [];
  let beadIdx = 0;
  T.beadSound = function () {
    if (!T.state.settings.beadSound) return;
    try {
      if (!beadPool.length) for (let i = 0; i < 6; i++) { const a = new Audio('sounds/bead' + (i % 3 + 1) + '.wav'); a.preload = 'auto'; a.volume = 0.55; beadPool.push(a); }
      const a = beadPool[beadIdx++ % beadPool.length];
      a.currentTime = 0; a.play().catch(() => {});
    } catch (_) {}
  };
  let dropAudio = null;
  T.dropSound = function () {
    if (!T.state.settings.dropSound) return;
    try {
      if (!dropAudio) { dropAudio = new Audio('sounds/drop.wav'); dropAudio.volume = 0.35; }
      const a = dropAudio.cloneNode();
      a.volume = 0.35;
      a.play().catch(() => {});
    } catch (_) {}
  };

  // ---------- أوقات الصلاة ----------
  const toMin = (s) => { const p = String(s).split(':'); return (+p[0]) * 60 + (+p[1]); };
  /** دقائق اليوم لكل صلاة بعد التعديل */
  T.dayTimes = function (date) {
    date = date || new Date();
    const PD = window.PRAYER_DATA || {};
    const months = (PD.years && PD.years[String(date.getFullYear())]) || PD.months || {};
    const m = months[String(date.getMonth() + 1)] || {};
    let d = date.getDate();
    let arr = m[String(d)];
    while (!arr && d > 1) { d--; arr = m[String(d)]; }
    const fallback = ['05:15', '06:40', '12:10', '15:00', '17:30', '18:50'];
    const off = T.state.prayer.offsets || {};
    return PRAYERS.map((k, i) => toMin((arr && arr[i]) || fallback[i]) + (Number(off[k]) || 0));
  };
  T.fmt12 = function (min) {
    min = ((min % 1440) + 1440) % 1440;
    const h24 = Math.floor(min / 60), m = min % 60;
    let h = h24 % 12; if (h === 0) h = 12;
    return h + ':' + T.pad(m) + ' ' + (h24 < 12 ? 'ص' : 'م');
  };
  /** الثلث الأخير من الليلة التي تبدأ بمغرب اليوم المعطى وتنتهي بفجر الغد (بالدقائق من منتصف ليل ذلك اليوم) */
  T.lastThird = function (date) {
    date = date || new Date();
    const next = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
    const maghrib = T.dayTimes(date)[4], fajr = T.dayTimes(next)[0] + 1440;
    return { start: Math.round(fajr - (fajr - maghrib) / 3), end: fajr, maghrib };
  };
  /** الليلة الحالية أو القادمة: قبل فجر اليوم تكون ليلة الأمس */
  T.currentNight = function (now) {
    now = now || new Date();
    const fajrToday = T.dayTimes(now)[0];
    const base = T.nowMin(now) < fajrToday ? new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1) : new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Object.assign({ base }, T.lastThird(base));
  };
  T.nowMin = (d) => { d = d || new Date(); return d.getHours() * 60 + d.getMinutes(); };

  /** الصلاة القادمة مع الوقت المتبقي */
  T.nextPrayer = function (now) {
    now = now || new Date();
    for (let off = 0; off < 3; off++) {
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + off);
      const times = T.dayTimes(day);
      for (let i = 0; i < 6; i++) {
        const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, times[i], 0, 0);
        if (at > now) return { key: PRAYERS[i], idx: i, name: T.PRAYER_NAMES[PRAYERS[i]], at, min: times[i], dayOffset: off };
      }
    }
    return null;
  };
  T.countdown = function (ms) {
    const s = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return (h > 0 ? h + ':' : '') + T.pad(m) + ':' + T.pad(sec);
  };

  /** أوقات النهي عن النافلة (تقريبية) */
  T.makruh = function (now) {
    now = now || new Date();
    const t = T.dayTimes(now), c = T.nowMin(now);
    if (c >= t[1] && c <= t[1] + 15) return 'وقت نهي: بعد الشروق حتى ترتفع الشمس قيد رمح (قرابة ربع ساعة)';
    if (c >= t[2] - 10 && c < t[2]) return 'وقت نهي: قُبيل الظهر عند استواء الشمس';
    if (c >= t[4] - 15 && c < t[4]) return 'وقت نهي: قُبيل غروب الشمس';
    return '';
  };

  // ---------- التاريخ الهجري ----------
  let fmtH = null, fmtHParts = null, fmtHMonth = null;
  /** التاريخ الهجري (أم القرى + تعديل المستخدم): نص، يوم، شهر، سنة، اسم الشهر */
  T.hijri = function (date) {
    date = new Date((date || new Date()).getTime() + (Number(T.state.settings.hijriOffset) || 0) * 86400000);
    try {
      const cal = 'islamic-umalqura';
      if (!fmtH) {
        fmtH = new Intl.DateTimeFormat('ar-u-ca-' + cal + '-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' });
        fmtHParts = new Intl.DateTimeFormat('en-u-ca-' + cal, { day: 'numeric', month: 'numeric', year: 'numeric' });
        fmtHMonth = new Intl.DateTimeFormat('ar-u-ca-' + cal + '-nu-latn', { month: 'long' });
      }
      const parts = fmtHParts.formatToParts(date);
      const get = (t) => +(((parts.find(p => p.type === t) || {}).value || '0').replace(/\D/g, '')) || 0;
      return {
        text: fmtH.format(date).replace(' هـ', '') + ' هـ',
        day: get('day'), month: get('month'), year: get('year'),
        monthName: fmtHMonth.format(date)
      };
    } catch (_) {
      return { text: '', day: 0, month: 0, year: 0, monthName: '' };
    }
  };
  T.gregText = (d) => {
    try { return new Intl.DateTimeFormat('ar-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' }).format(d || new Date()); }
    catch (_) { return T.dateKey(d); }
  };

  // ---------- التنقل ----------
  const screens = {};
  T.screens = screens;
  T.register = (name, def) => { screens[name] = def; };
  const ROOTS = ['home', 'prayer', 'calendar', 'quran', 'reels', 'quiz', 'ghiras', 'community', 'settings'];
  let stack = [{ name: 'home', params: {} }];
  let cleanup = null;

  T.current = () => stack[stack.length - 1];
  T.go = function (name, params, opts) {
    if (!screens[name]) return;
    T.current().y = window.scrollY;   // نتذكّر موضع التمرير لنرجع إليه عند الرجوع
    if (ROOTS.includes(name) && !(opts && opts.push)) stack = [{ name, params: params || {} }];
    else stack.push({ name, params: params || {} });
    render();
  };
  T.back = function () {
    if (closeSheet()) return true;
    if (stack.length > 1) { stack.pop(); render(false, T.current().y || 0); return true; }
    if (T.current().name !== 'home') { stack = [{ name: 'home', params: {} }]; render(); return true; }
    return false;
  };
  T.refresh = () => render(true);

  const ICONS = {
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>'
  };
  T.ICONS = ICONS;

  function render(keepScroll, restoreY) {
    // نحفظ موضع التمرير قبل تفريغ الشاشة، وإلا يصير صفراً فيرجع المستخدم لأعلى الصفحة
    const y = window.scrollY;
    T.ensureToday();
    if (cleanup) { try { cleanup(); } catch (_) {} cleanup = null; }
    const cur = T.current();
    const def = screens[cur.name];
    const top = T.$('#top'), tabbar = T.$('#tabbar');
    // عنصر جديد لكل عرض: حتى ما تتراكم مستمعات النقر من المرات السابقة
    // (كان هذا سبب نزول العداد 2 أو 3 مرات بالنقرة الوحدة)
    const oldScreen = T.$('#screen');
    const screen = oldScreen.cloneNode(false);
    oldScreen.replaceWith(screen);
    const isRoot = stack.length === 1 && ROOTS.includes(cur.name);
    const title = typeof def.title === 'function' ? def.title(cur.params) : def.title;
    const sub = def.sub ? (typeof def.sub === 'function' ? def.sub(cur.params) : def.sub) : '';
    top.style.display = def.bare ? 'none' : '';
    top.innerHTML =
      (isRoot ? '' : '<button class="icon-btn" id="backBtn" aria-label="رجوع">' + ICONS.back + '</button>') +
      '<h1>' + T.esc(title) + (sub ? '<span class="sub">' + T.esc(sub) + '</span>' : '') + '</h1>' +
      '<div id="topActions" class="row"></div>';
    if (!isRoot) T.$('#backBtn').onclick = () => T.back();
    screen.innerHTML = def.render(cur.params);
    tabbar.classList.toggle('hide', !!def.hideTabs);
    document.body.classList.toggle('notabs', !!def.hideTabs);
    T.$$('#tabbar button').forEach(b => b.classList.toggle('on', b.dataset.tab === stack[0].name));
    const ret = def.mount ? def.mount(screen, cur.params) : null;
    if (typeof ret === 'function') cleanup = ret;
    const ty = restoreY != null ? restoreY : (keepScroll ? y : 0);
    window.scrollTo(0, ty);
    if (ty) {
      requestAnimationFrame(() => { if (Math.abs(window.scrollY - ty) > 2) window.scrollTo(0, ty); });
      setTimeout(() => { if (Math.abs(window.scrollY - ty) > 2) window.scrollTo(0, ty); }, 150);   // لو اكتمل المحتوى متأخراً
    }
  }

  // ---------- نوافذ منبثقة ----------
  let sheetEl = null;
  function closeSheet() {
    if (!sheetEl) return false;
    sheetEl.remove(); sheetEl = null;
    return true;
  }
  T.closeSheet = closeSheet;
  /** نافذة من الأسفل. body = HTML، و mount تربط الأحداث */
  T.sheet = function (html, mount) {
    closeSheet();
    sheetEl = document.createElement('div');
    sheetEl.className = 'sheet-back';
    sheetEl.innerHTML = '<div class="sheet" role="dialog"><div class="grab"></div>' + html + '</div>';
    sheetEl.addEventListener('click', (e) => { if (e.target === sheetEl) closeSheet(); });
    document.body.appendChild(sheetEl);
    if (mount) mount(sheetEl.querySelector('.sheet'));
  };
  /** سؤال تأكيد بدل confirm() */
  T.confirm = function (text, okText, onOk, danger) {
    T.sheet(
      '<div class="stack"><p class="h2" style="line-height:1.6">' + T.esc(text) + '</p>' +
      '<div class="row"><button class="btn grow ' + (danger ? 'danger' : 'primary') + '" id="cOk">' + T.esc(okText || 'نعم') + '</button>' +
      '<button class="btn grow" id="cNo">إلغاء</button></div></div>',
      (s) => {
        T.$('#cOk', s).onclick = () => { closeSheet(); onOk && onOk(); };
        T.$('#cNo', s).onclick = closeSheet;
      }
    );
  };

  let toastTimer = null;
  T.toast = function (text) {
    let el = T.$('.toast');
    if (el) el.remove();
    el = document.createElement('div');
    el.className = 'toast';
    el.textContent = text;
    document.body.appendChild(el);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.remove(), 2400);
  };

  // ---------- المظهر ----------

  T.applyTheme = function () {
    const s = T.state.settings;
    const dark = s.theme === 'dark' || (s.theme === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.documentElement.dataset.palette = s.palette || 'green';
    document.documentElement.style.setProperty('--scale', String(s.fontScale || 1));
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || (dark ? '#101614' : '#F3EFE6');
    T.native.call('setBars', bg, !dark);
  };

  // ---------- مشاركة ----------
  T.shareText = function (text) {
    if (T.native.can('shareText')) { T.native.call('shareText', text); return; }
    if (navigator.share) { navigator.share({ text }).catch(() => {}); return; }
    T.copy(text);
  };
  T.copy = function (text) {
    if (T.native.has) T.native.call('copyText', text);
    else if (navigator.clipboard) navigator.clipboard.writeText(text).catch(() => {});
    T.toast('تم النسخ');
  };

  /** صورة للمشاركة: نص الذكر ومصدره بخط أميري */
  T.shareImage = async function (text, source, title) {
    const plain = [title, text, source, 'تطبيق طمأنينة'].filter(Boolean).join('\n\n');
    try {
      await Promise.all([document.fonts.load('400 40px Amiri'), document.fonts.load('700 30px Plex')]);
    } catch (_) {}
    const W = 1080, pad = 90;
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d');
    const wrap = (str, font, maxW) => {
      ctx.font = font;
      const out = [];
      String(str).split('\n').forEach(par => {
        let line = '';
        par.split(' ').forEach(w => {
          const t = line ? line + ' ' + w : w;
          if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t;
        });
        out.push(line);
      });
      return out;
    };
    const fBody = '400 52px Amiri', fSrc = '400 30px Plex', fTitle = '700 34px Plex';
    const bodyLines = wrap(text, fBody, W - pad * 2);
    const srcLines = source ? wrap(source, fSrc, W - pad * 2) : [];
    const H = Math.max(1080, 260 + bodyLines.length * 98 + srcLines.length * 50 + 200);
    c.width = W; c.height = H;
    ctx.fillStyle = '#F3EFE6'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#C9A15A'; ctx.lineWidth = 3;
    ctx.strokeRect(40, 40, W - 80, H - 80);
    ctx.direction = 'rtl'; ctx.textAlign = 'center';
    let y = 150;
    if (title) { ctx.font = fTitle; ctx.fillStyle = '#1F5A4A'; ctx.fillText(title, W / 2, y); y += 90; }
    ctx.font = fBody; ctx.fillStyle = '#1E2A25';
    bodyLines.forEach(l => { ctx.fillText(l, W / 2, y); y += 98; });
    y += 20;
    ctx.font = fSrc; ctx.fillStyle = '#66706A';
    srcLines.forEach(l => { ctx.fillText(l, W / 2, y); y += 50; });
    ctx.font = '700 30px Plex'; ctx.fillStyle = '#1F5A4A';
    ctx.fillText('طمأنينة', W / 2, H - 90);
    const data = c.toDataURL('image/png');
    if (T.native.can('shareImage')) T.native.call('shareImage', data, plain);
    else T.shareText(plain);
  };
})();
