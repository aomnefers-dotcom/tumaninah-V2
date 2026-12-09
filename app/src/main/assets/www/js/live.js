/* البث المباشر للحرمين: قناة القرآن الكريم (المسجد الحرام) وقناة السنة النبوية (المسجد النبوي)
   روابط البث الرسمية كما تنشرها هيئة الإذاعة والتلفزيون السعودية عبر منصة «هلول» */
(function () {
  'use strict';
  const { $, $$, esc, ICONS } = T;
  const CH = [
    { id: 'makkah', name: 'المسجد الحرام', sub: 'قناة القرآن الكريم', url: 'https://win.holol.com/live/quran/playlist.m3u8' },
    { id: 'madinah', name: 'المسجد النبوي', sub: 'قناة السنة النبوية', url: 'https://win.holol.com/live/sunnah/playlist.m3u8' }
  ];
  // رسم بسيط لكل حرم بخط ذهبي
  const ART = {
    makkah: '<svg viewBox="0 0 120 70" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M44 62V30l16-8 16 8v32z" fill="currentColor" fill-opacity=".14"/><path d="M44 30l16 8 16-8M60 38v24M44 38h32"/><path d="M14 62V40M106 62V40M14 40l-3-6h6zM106 40l-3-6h6z"/><path d="M8 62h104"/></svg>',
    madinah: '<svg viewBox="0 0 120 70" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M42 62V44h36v18" fill="currentColor" fill-opacity=".14"/><path d="M46 44c0-10 6-16 14-18 8 2 14 8 14 18"/><path d="M60 26v-6M58 20h4"/><path d="M20 62V30M100 62V30M17 30h6l-3-8zM97 30h6l-3-8z"/><path d="M8 62h104"/></svg>'
  };

  T.register('live', {
    title: 'البث المباشر للحرمين',
    render(p) {
      const native = T.native.can('playLive');
      const cur = CH.find(c => c.id === p.ch) || CH[0];
      const cards = CH.map(c =>
        '<button class="live-card' + (!native && c.id === cur.id ? ' on' : '') + '" data-ch="' + c.id + '">' +
          '<span class="live-art">' + ART[c.id] + '</span>' +
          '<span class="grow"><b>' + c.name + '</b><span class="small">' + c.sub + '</span></span>' +
          '<span class="live-badge"><i></i>مباشر</span></button>').join('');
      const player = native ? '' :
        '<div class="live-player"><video id="lv" playsinline controls preload="none" poster=""></video>' +
          '<button class="live-play" id="lvPlay">' + ICONS.play.replace('<svg', '<svg width="34" height="34"') + '</button>' +
          '<div class="live-msg" id="lvMsg" hidden></div></div>' +
        '<p class="small muted" style="text-align:center;margin:0">' + esc(cur.name) + ' • ' + esc(cur.sub) + '</p>';
      return '<div class="stack">' + player + cards +
        '<p class="small muted" style="text-align:center;margin:4px 0 0">البث بالفيديو يستهلك من باقة الإنترنت، فيُفضَّل مشاهدته على شبكة واي فاي.</p></div>';
    },
    mount(root, p) {
      const native = T.native.can('playLive');
      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-ch]'); if (!b) return;
        const c = CH.find(x => x.id === b.dataset.ch);
        if (native) { T.native.call('playLive', c.url, c.name); return; }
        if (p.ch !== c.id) { p.ch = c.id; T.refresh(); setTimeout(() => { const pl = document.getElementById('lvPlay'); if (pl) pl.click(); }, 50); }
      });
      if (native) return;
      const v = $('#lv', root), btn = $('#lvPlay', root), msg = $('#lvMsg', root);
      const cur = CH.find(c => c.id === p.ch) || CH[0];
      let tm = 0;
      const fail = () => { msg.hidden = false; msg.textContent = 'تعذّر تشغيل البث هنا. تأكّد من الاتصال ثم أعد المحاولة.'; btn.hidden = false; };
      btn.onclick = () => {
        btn.hidden = true; msg.hidden = true;
        v.src = cur.url;
        const pr = v.play(); if (pr && pr.catch) pr.catch(() => {});
        clearTimeout(tm); tm = setTimeout(() => { if (v.readyState < 2) fail(); }, 15000);
      };
      v.addEventListener('playing', () => { clearTimeout(tm); msg.hidden = true; });
      v.addEventListener('error', () => { clearTimeout(tm); fail(); });
      return () => { clearTimeout(tm); try { v.pause(); v.removeAttribute('src'); v.load(); } catch (_) {} };
    }
  });
})();
