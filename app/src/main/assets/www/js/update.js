/* التحديث من داخل التطبيق، وبطاقة «ما الجديد» بعد كل تحديث */
(function () {
  'use strict';
  const { $, esc } = T;
  const U = T.update = { info: null, waiters: {}, seq: 0, installPending: false };

  const current = () => { try { return JSON.parse(T.native.call('appVersion') || '{}'); } catch (_) { return {}; } };
  T.appVersionName = () => current().name || '';

  function fetchRelease(which, cb) {
    if (!T.native.has) return cb(null);
    const id = ++U.seq; U.waiters[id] = cb;
    T.native.call('fetchRelease', which, id);
    setTimeout(() => { if (U.waiters[id]) { delete U.waiters[id]; cb(null); } }, 20000);
  }
  T.onRelease = function (id, r) { const cb = U.waiters[id]; if (cb) { delete U.waiters[id]; cb(r); } };

  /** نص «ما الجديد» من وصف النسخة: قبل الفاصل، مقسوماً على النقاط */
  function notesList(body) {
    const main = String(body || '').split(/\n-{3,}\n?/)[0];
    return main.split(/\n|•/).map(x => x.trim()).filter(x => x && !/^نزّل ملف APK/.test(x));
  }
  const listHtml = (items) => items.length
    ? '<ul class="upd-list">' + items.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>'
    : '<p class="small muted">تحسينات عامة.</p>';

  /** التحقق من وجود نسخة أحدث */
  T.checkUpdate = function (manual) {
    if (!T.native.has) { if (manual) T.toast('يعمل داخل التطبيق فقط'); return; }
    if (manual) T.toast('جاري التحقق…');
    fetchRelease('latest', (r) => {
      try { localStorage.setItem('tmn_upd_check', String(Date.now())); } catch (_) {}
      const cur = current();
      if (r && r.code > (cur.code || 0) && r.url) {
        U.info = r; try { localStorage.setItem('tmn_upd_info', JSON.stringify(r)); } catch (_) {}
        if (manual) T.openUpdate(); else T.renderUpdateBanner();
      } else {
        U.info = null; T.renderUpdateBanner();
        if (manual) T.toast(r ? 'لديك آخر نسخة: ' + (cur.name || '') : 'تعذّر التحقق، تأكد من الإنترنت');
      }
    });
  };

  T.renderUpdateBanner = function () {
    const box = document.getElementById('updBox'); if (!box) return;
    if (!U.info) { box.innerHTML = ''; return; }
    box.innerHTML = '<button class="banner upd-banner" id="updBtn"><span class="dot"></span><span class="grow"><b>نسخة جديدة متوفرة: ' + esc(U.info.name) + '</b><br>اضغط لمعرفة الجديد والتحديث</span></button>';
    $('#updBtn', box).onclick = () => T.openUpdate();
  };

  T.openUpdate = function () {
    const r = U.info; if (!r) return;
    T.sheet('<div class="stack"><p class="h2">تحديث طمأنينة إلى ' + esc(r.name) + '</p>' +
      '<p class="sec-title" style="margin:0">ما الجديد</p>' + listHtml(notesList(r.notes)) +
      '<div id="updState"><button class="btn primary" id="updGo" style="width:100%">تحميل وتثبيت</button></div>' +
      '<p class="note small">يُثبَّت التحديث فوق النسخة الحالية، وتبقى بياناتك وإعداداتك كما هي.</p></div>', (s) => {
      $('#updGo', s).onclick = () => {
        $('#updState', s).innerHTML = '<div class="upd-bar"><div id="updFill"></div></div><p class="small muted" id="updPct" style="text-align:center;margin:6px 0 0">جاري التحميل 0%</p>';
        T.native.call('downloadUpdate', r.url);
      };
    });
  };
  T.onUpdateProgress = function (p) {
    const f = document.getElementById('updFill'), t = document.getElementById('updPct');
    if (f) f.style.width = p + '%'; if (t) t.textContent = 'جاري التحميل ' + p + '%';
  };
  T.onUpdateDone = function (state) {
    const box = document.getElementById('updState');
    if (state === 'ok') { U.installPending = false; if (box) box.innerHTML = '<p class="small" style="text-align:center">اكتمل التحميل. اضغط «تثبيت» في الشاشة التي ظهرت.</p><button class="btn soft" id="updAgain" style="width:100%">فتح شاشة التثبيت مجدداً</button>'; }
    else if (state === 'perm') {
      U.installPending = true;
      if (box) box.innerHTML = '<p class="small" style="line-height:1.8">اكتمل التحميل. يحتاج أندرويد أن تسمح لطمأنينة بتثبيت التحديثات مرة واحدة: اضغط الزر، ثم فعّل «السماح من هذا المصدر»، ثم ارجع إلى التطبيق.</p><button class="btn primary" id="updPerm" style="width:100%">السماح بالتثبيت</button>';
    } else if (box) box.innerHTML = '<p class="small" style="text-align:center">تعذّر التحميل، تأكد من الإنترنت وحاول مرة ثانية.</p><button class="btn primary" id="updRetry" style="width:100%">إعادة المحاولة</button>';
    if (!box) return;
    const a = $('#updAgain', box), p = $('#updPerm', box), r = $('#updRetry', box);
    if (a) a.onclick = () => T.native.call('installUpdate');
    if (p) p.onclick = () => T.native.call('openInstallPermission');
    if (r) r.onclick = () => { box.innerHTML = '<div class="upd-bar"><div id="updFill"></div></div><p class="small muted" id="updPct" style="text-align:center;margin:6px 0 0">جاري التحميل 0%</p>'; T.native.call('downloadUpdate', U.info.url); };
  };
  /** عند الرجوع للتطبيق بعد منح الإذن نكمل التثبيت */
  T.updateOnResume = function () {
    if (U.installPending && T.native.call('installUpdate') === 'ok') { U.installPending = false; T.onUpdateDone('ok'); }
  };

  /** بعد التحديث: بطاقة «ما الجديد» مرة واحدة */
  T.whatsNew = function () {
    if (!T.native.has) return;
    const cur = current(); if (!cur.code) return;
    let seen = 0; try { seen = +localStorage.getItem('tmn_seen_code') || 0; localStorage.setItem('tmn_seen_code', String(cur.code)); } catch (_) {}
    if (!seen || cur.code <= seen) return;
    fetchRelease('v' + cur.name, (r) => {
      if (!r) return;
      T.sheet('<div class="stack"><p class="h2">ما الجديد في ' + esc(cur.name) + '</p>' + listHtml(notesList(r.notes)) +
        '<button class="btn primary" id="wnOk">تم</button></div>', (s) => { $('#wnOk', s).onclick = () => T.closeSheet(); });
    });
  };

  /** فحص تلقائي كل ست ساعات */
  T.autoCheckUpdate = function () {
    let last = 0; try { last = +localStorage.getItem('tmn_upd_check') || 0; } catch (_) {}
    if (Date.now() - last > 6 * 3600 * 1000) return T.checkUpdate(false);
    try { const r = JSON.parse(localStorage.getItem('tmn_upd_info') || 'null'); if (r && r.code > (current().code || 0)) U.info = r; } catch (_) {}
    T.renderUpdateBanner();
  };
})();
