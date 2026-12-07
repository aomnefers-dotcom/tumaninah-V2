/* إذاعات القرآن المباشرة (من mp3quran.net): قائمة وبحث ومفضلة، والتشغيل في الخلفية عبر خدمة أندرويد */
(function () {
  'use strict';
  const { $, $$, esc } = T;
  const API = 'https://www.mp3quran.net/api/v3/radios?language=ar';
  // قائمة احتياطية إن تعذّر جلب القائمة الكاملة
  const FALLBACK = [
    ['إذاعة القرآن الكريم - السعودية', 'https://stream.radiojar.com/0tpy1h0kxtzuv'],
    ['تفسير القرآن الكريم', 'https://backup.qurango.net/radio/tafseer'],
    ['الرقية الشرعية', 'https://backup.qurango.net/radio/roqiah'],
    ['مشاري العفاسي', 'https://backup.qurango.net/radio/mishary_alafasi'],
    ['محمد صديق المنشاوي', 'https://backup.qurango.net/radio/mohammed_siddiq_alminshawi'],
    ['محمود خليل الحصري', 'https://backup.qurango.net/radio/mahmoud_khalil_alhussary'],
    ['عبدالباسط عبدالصمد (مجود)', 'https://backup.qurango.net/radio/abdulbasit_abdulsamad_mojawwad'],
    ['ماهر المعيقلي', 'https://backup.qurango.net/radio/maher'],
    ['سعد الغامدي', 'https://backup.qurango.net/radio/saad_alghamdi'],
    ['ياسر الدوسري', 'https://backup.qurango.net/radio/yasser_aldosari'],
    ['أبو بكر الشاطري', 'https://backup.qurango.net/radio/shaik_abu_bakr_al_shatri'],
    ['أحمد العجمي', 'https://backup.qurango.net/radio/ahmad_alajmy'],
    ['بندر بليلة', 'https://backup.qurango.net/radio/bandar_balilah']
  ].map(x => ({ name: x[0], url: x[1] }));
  const TOPIC = /إذاعة|تفسير|رقية|الرقية|أذكار|سيرة|فتاوى|فتاوي|حديث|السنة|مختصر|تلاوات|متنوع|ترجمة/;

  let LIST = null;
  let ST = { state: 'idle', name: '', url: '', sleepAt: 0 };
  const favs = () => (T.state.settings.radioFav = T.state.settings.radioFav || []);

  function load() {
    if (LIST) return Promise.resolve(LIST);
    const d = new Date(), key = 'radios_ar_' + d.getFullYear() + '_' + (d.getMonth() + 1);
    return T.net([API], key).then(txt => {
      const j = JSON.parse(txt);
      const arr = (j.radios || []).map(r => ({ name: String(r.name || '').trim(), url: String(r.url || '').replace(/^http:/, 'https:') })).filter(r => r.name && /^https:\/\//.test(r.url));
      LIST = arr.length ? arr : FALLBACK;
      return LIST;
    }).catch(() => { LIST = FALLBACK; return LIST; });
  }

  function stateText() {
    if (ST.state === 'buffering') return 'جاري الاتصال…';
    if (ST.state === 'paused') return 'متوقفة مؤقتاً أثناء الأذان';
    if (ST.state === 'error') return 'تعذّر التشغيل، تأكد من الإنترنت أو جرّب إذاعة أخرى';
    if (ST.state === 'playing') return ST.sleepAt ? 'تتوقف بعد ' + Math.max(1, Math.ceil((ST.sleepAt - Date.now()) / 60000)) + ' دقيقة' : 'بث مباشر';
    return '';
  }
  const active = () => ST.state !== 'idle';

  function nowHtml() {
    if (!active()) return '';
    return '<div class="card radio-now"><div class="row"><span class="rdot ' + esc(ST.state) + '"></span><div class="grow"><b>' + esc(ST.name) + '</b><div class="small muted" id="rStateTxt">' + esc(stateText()) + '</div></div>' +
      '<button class="btn sm" id="rStop">' + T.ICONS.stop.replace('<svg', '<svg width="16" height="16"') + ' إيقاف</button></div>' +
      '<div class="row small" style="gap:6px;margin-top:10px;flex-wrap:wrap"><span class="muted">مؤقت النوم:</span>' +
      [[15, '15 د'], [30, '30 د'], [60, 'ساعة'], [0, 'بلا']].map(x => '<button class="chip' + ((x[0] === 0 && !ST.sleepAt) ? ' on' : '') + '" data-sleep="' + x[0] + '">' + x[1] + '</button>').join('') + '</div></div>';
  }

  function rowHtml(r) {
    const on = active() && ST.url === r.url, fav = favs().includes(r.url);
    return '<div class="item radio-row' + (on ? ' on' : '') + '" data-url="' + esc(r.url) + '" data-name="' + esc(r.name) + '">' +
      '<button class="rplay" aria-label="تشغيل">' + (on ? T.ICONS.stop : T.ICONS.play).replace('<svg', '<svg width="18" height="18"') + '</button>' +
      '<span class="grow">' + esc(r.name) + '</span>' +
      '<button class="rfav' + (fav ? ' on' : '') + '" aria-label="مفضلة">' + T.ICONS.star.replace('<svg', '<svg width="18" height="18"') + '</button></div>';
  }

  function listHtml(q) {
    const all = LIST || [];
    const f = all.filter(r => !q || r.name.indexOf(q) >= 0);
    const fv = f.filter(r => favs().includes(r.url));
    const topics = f.filter(r => TOPIC.test(r.name) && !favs().includes(r.url));
    const reciters = f.filter(r => !TOPIC.test(r.name) && !favs().includes(r.url));
    const sec = (t, arr) => arr.length ? '<p class="sec-title">' + t + '</p><div class="card list">' + arr.map(rowHtml).join('') + '</div>' : '';
    return (f.length ? '' : '<p class="empty small">لا توجد إذاعة بهذا الاسم</p>') +
      sec('المفضلة', fv) + sec('إذاعات عامة', topics) + sec('القرّاء', reciters);
  }

  T.register('radio', {
    title: 'إذاعات القرآن',
    sub: 'بث مباشر على مدار الساعة',
    render() {
      return '<div class="stack"><div id="rNow">' + nowHtml() + '</div>' +
        '<input class="input" id="rQ" placeholder="ابحث عن قارئ أو إذاعة" autocomplete="off">' +
        '<div id="rList"><p class="empty small">جاري تحميل القائمة…</p></div>' +
        '<p class="note small">الإذاعات من موقع mp3quran.net، وتحتاج إلى إنترنت (نحو 30 إلى 60 ميغابايت في الساعة). تتوقف الإذاعة مؤقتاً عند الأذان ثم تعود.</p></div>';
    },
    mount(root) {
      if (T.native.can('radioState')) { try { ST = JSON.parse(T.native.call('radioState') || '{}'); } catch (_) {} }
      const q = () => $('#rQ', root).value.trim();
      const drawList = () => { const l = $('#rList', root); if (l) l.innerHTML = listHtml(q()); };
      const drawNow = () => { const n = $('#rNow', root); if (n) n.innerHTML = nowHtml(); };
      load().then(() => { if (root.isConnected) drawList(); });
      $('#rQ', root).oninput = drawList;
      T.onRadio = (st) => { ST = st || ST; if (!root.isConnected) return; drawNow(); drawList(); };
      root.addEventListener('click', (e) => {
        const row = e.target.closest('.radio-row');
        if (row && e.target.closest('.rfav')) {
          const u = row.dataset.url, f = favs(), i = f.indexOf(u);
          if (i >= 0) f.splice(i, 1); else f.push(u);
          T.save(); drawList(); T.buzzTap(); return;
        }
        if (row) {
          if (!T.native.can('radioPlay')) return T.toast('يعمل داخل التطبيق فقط');
          if (active() && ST.url === row.dataset.url) { T.native.call('radioStop'); return; }
          if (T.quranStop) T.quranStop();
          ST = { state: 'buffering', name: row.dataset.name, url: row.dataset.url, sleepAt: 0 };
          T.native.call('radioPlay', row.dataset.url, row.dataset.name);
          drawNow(); drawList(); return;
        }
        if (e.target.closest('#rStop')) { T.native.call('radioStop'); return; }
        const sl = e.target.closest('[data-sleep]');
        if (sl) { T.native.call('radioSleep', +sl.dataset.sleep); T.toast(+sl.dataset.sleep ? 'تتوقف الإذاعة بعد ' + sl.textContent : 'أُلغي مؤقت النوم'); }
      });
      // تحديث نص المؤقت كل دقيقة
      const tick = setInterval(() => { if (!root.isConnected) return clearInterval(tick); const s = $('#rStateTxt', root); if (s) s.textContent = stateText(); }, 30000);
    }
  });
})();
