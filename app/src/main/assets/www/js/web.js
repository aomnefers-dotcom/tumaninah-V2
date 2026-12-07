/* بدائل المتصفح لوظائف أندرويد: تُستعمل في نسخة الآيفون (تطبيق ويب على الشاشة الرئيسية) */
(function () {
  'use strict';
  if (typeof window.Native !== 'undefined') return;

  const dataUrlToFile = (url, name) => fetch(url).then(r => r.blob()).then(b => new File([b], name, { type: b.type || 'image/png' }));

  // ---------- الإذاعات ----------
  const R = { audio: null, state: 'idle', name: '', url: '', sleepAt: 0, timer: 0 };
  const emit = () => { if (window.T && T.onRadio) T.onRadio({ state: R.state, name: R.name, url: R.url, sleepAt: R.sleepAt }); };
  function radioStop() {
    if (R.audio) { try { R.audio.pause(); R.audio.src = ''; } catch (_) {} }
    clearTimeout(R.timer); R.audio = null; R.state = 'idle'; R.name = ''; R.url = ''; R.sleepAt = 0; emit();
  }

  // ---------- التعرّف على الكلام (Safari/Chrome) ----------
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null;

  // ---------- إبقاء الشاشة مضاءة ----------
  let wakeLock = null;

  window.WebNative = {
    shareText(text) {
      if (navigator.share) navigator.share({ text: String(text) }).catch(() => {});
      else if (navigator.clipboard) navigator.clipboard.writeText(String(text)).then(() => T.toast('نُسخ النص'));
    },
    copyText(text) { if (navigator.clipboard) navigator.clipboard.writeText(String(text)).then(() => T.toast('نُسخ')).catch(() => {}); return true; },
    shareImage(dataUrl, text) {
      dataUrlToFile(dataUrl, 'tumaninah.png').then(f => {
        if (navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f], text: text || '' });
        const a = document.createElement('a'); a.href = dataUrl; a.download = 'tumaninah.png'; document.body.appendChild(a); a.click(); a.remove();
      }).catch(() => {});
    },
    printImage(dataUrl, name) {
      const html = '<!doctype html><html><head><meta charset="utf-8"><title>' + name + '</title><style>@page{size:A4;margin:0}html,body{margin:0}img{width:100%;display:block}</style></head><body><img src="' + dataUrl + '" onload="setTimeout(function(){print()},300)"></body></html>';
      const w = window.open('', '_blank'); if (w) { w.document.write(html); w.document.close(); } else T.toast('اسمح بفتح النوافذ ثم أعد المحاولة');
    },
    printHtml(html, name) {
      const w = window.open('', '_blank');
      if (!w) return T.toast('اسمح بفتح النوافذ ثم أعد المحاولة');
      const base = location.href.replace(/[^/]*$/, '');
      w.document.write(html.replace('<head>', '<head><base href="' + base + '">').replace('</body>', '<script>window.onload=function(){setTimeout(function(){print()},700)}<\/script></body>'));
      w.document.close();
    },
    radioPlay(url, name) {
      radioStop();
      if (window.T && T.quranStop) T.quranStop();
      const a = new Audio(url); a.preload = 'none';
      R.audio = a; R.url = url; R.name = name; R.state = 'buffering'; emit();
      a.addEventListener('playing', () => { R.state = 'playing'; emit(); });
      a.addEventListener('waiting', () => { if (R.state !== 'idle') { R.state = 'buffering'; emit(); } });
      a.addEventListener('error', () => { if (R.audio === a) { R.state = 'error'; emit(); } });
      a.play().catch(() => { if (R.audio === a) { R.state = 'error'; emit(); } });
      if ('mediaSession' in navigator) { try { navigator.mediaSession.metadata = new MediaMetadata({ title: name, artist: 'طمأنينة • إذاعات القرآن' }); navigator.mediaSession.setActionHandler('stop', radioStop); navigator.mediaSession.setActionHandler('pause', radioStop); } catch (_) {} }
    },
    radioStop,
    radioSleep(min) {
      clearTimeout(R.timer);
      if (min > 0 && R.state !== 'idle') { R.sleepAt = Date.now() + min * 60000; R.timer = setTimeout(radioStop, min * 60000); } else R.sleepAt = 0;
      emit();
    },
    radioState() { return JSON.stringify({ state: R.state, name: R.name, url: R.url, sleepAt: R.sleepAt }); },

    micGranted() { return true; },
    askMic() {},
    srStart(lang) {
      if (!SR) { if (T.sr) T.sr.onError(-1); return; }
      try { if (rec) rec.abort(); } catch (_) {}
      rec = new SR(); rec.lang = lang || 'ar-SA'; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
      let gotFinal = false;
      rec.onstart = () => T.sr && T.sr.onReady();
      rec.onresult = (e) => {
        let txt = '', fin = false;
        for (let i = 0; i < e.results.length; i++) { txt += e.results[i][0].transcript + ' '; if (e.results[i].isFinal) fin = true; }
        txt = txt.trim(); if (!txt || !T.sr) return;
        if (fin) { gotFinal = true; T.sr.onFinal([txt]); } else T.sr.onPartial([txt]);
      };
      rec.onerror = (e) => {
        if (!T.sr || e.error === 'aborted') return;
        const code = e.error === 'no-speech' ? 6 : e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 9 : e.error === 'network' ? 2 : e.error === 'language-not-supported' ? 12 : 7;
        gotFinal = true; T.sr.onError(code);
      };
      rec.onend = () => { if (!gotFinal && T.sr) T.sr.onError(7); };
      try { rec.start(); } catch (_) { T.sr && T.sr.onError(8); }
    },
    srStop() { try { rec && rec.stop(); } catch (_) {} },
    srCancel() { try { rec && rec.abort(); } catch (_) {} rec = null; },

    keepAwake(on) {
      try {
        if (on && navigator.wakeLock) navigator.wakeLock.request('screen').then(l => { wakeLock = l; }).catch(() => {});
        else if (wakeLock) { wakeLock.release(); wakeLock = null; }
      } catch (_) {}
    },
    vibrate(ms) { try { navigator.vibrate && navigator.vibrate(ms || 30); } catch (_) {} },
    vibrateStrong() { try { navigator.vibrate && navigator.vibrate([0, 260, 110, 260]); } catch (_) {} }
  };
})();
