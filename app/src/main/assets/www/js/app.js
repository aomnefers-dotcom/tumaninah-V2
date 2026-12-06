/* التشغيل والربط مع الأندرويد */
(function () {
  'use strict';
  const D = window.DATA;

  function openSection(sec) {
    if (!sec) return;
    if (D.SECTIONS[sec]) { T.go('home'); T.go('reader', { id: sec }); return; }
    if (sec.indexOf('surah:') === 0) {
      const n = +sec.split(':')[1];
      T.go('quran');
      const open = () => { T.go('mushaf', { page: window.QURAN.meta[n - 1][3] }); };
      if (window.QURAN) open(); else { T.ensureQuran(); const w = setInterval(() => { if (window.QURAN) { clearInterval(w); open(); } }, 150); setTimeout(() => clearInterval(w), 8000); }
      return;
    }
    if (sec === 'repeat') { T.go('home'); T.go('repeat'); return; }
    if (sec === 'prayer' || sec === 'prayer_times') { T.go('prayer'); return; }
    if (sec === 'ghiras') { T.go('ghiras'); return; }
    if (T.screens[sec]) { T.go('home'); T.go(sec); }
  }

  window.App = {
    back: () => T.back(),
    onResume() {
      const before = T.state.day.date;
      T.ensureToday();
      const cur = T.current().name;
      if (before !== T.state.day.date || cur === 'prayer' || cur === 'settings' || cur === 'home') T.refresh();
    },
    onAdhanPicked(ok, name) {
      if (ok) { T.state.prayer.adhanStyle = 'custom'; T.save(); T.syncNative(); T.toast('تم: ' + name); }
      else if (name) T.toast(name);
      if (T.current().name === 'prayer') T.refresh();
    },
    openFromNative() {
      const sec = T.native.call('takeSection');
      if (sec) openSection(sec);
    }
  };

  // شريط التبويب
  const tabs = [['home', 'الرئيسية', 'home'], ['prayer', 'الصلاة', 'clock'], ['calendar', 'التقويم', 'calendar'], ['quran', 'القرآن', 'book'], ['ghiras', 'غِراس', 'sprout'], ['settings', 'الإعدادات', 'gear']];
  const bar = document.getElementById('tabbar');
  bar.innerHTML = tabs.map(t => '<button data-tab="' + t[0] + '">' + T.ICONS[t[2]] + '<span>' + t[1] + '</span></button>').join('');
  bar.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]');
    if (b) { T.closeSheet(); T.go(b.dataset.tab); }
  });

  // المظهر
  T.applyTheme();
  if (window.matchMedia) {
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => { if (T.state.settings.theme === 'auto') T.applyTheme(); };
    if (mq.addEventListener) mq.addEventListener('change', onChange); else if (mq.addListener) mq.addListener(onChange);
  }

  T.ensureToday();
  T.syncNative();
  T.go('home');
  window.App.openFromNative();

  // أول تشغيل: نطلب إذن الإشعارات مرة وحدة حتى يوصل الأذان
  try {
    const st = T.native.status();
    if (st && !st.notifications && !localStorage.getItem('tmn_asked_notif')) {
      localStorage.setItem('tmn_asked_notif', '1');
      setTimeout(() => T.native.call('askNotifications'), 600);
    }
  } catch (_) {}

  // تحديث عند منتصف الليل إذا التطبيق مفتوح
  setInterval(() => {
    if (T.state.day.date !== T.dateKey()) { T.ensureToday(); T.refresh(); }
  }, 60000);
})();
