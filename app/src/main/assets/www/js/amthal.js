/* «أمثال القرآن»: أمثال ضربها الله في كتابه، لكل مثل رسمة هادئة من الطبيعة (بلا أشخاص)، ونص الآية من المصحف،
   ومعناها من التفسير الميسّر (مضمّن في التطبيق). */
(function () {
  'use strict';
  const { $ } = T;
  const AR = (n) => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const G = '#E7C989', G2 = '#F6E1A6', GR = '#3F7A5F', DK = '#0F2620', BR = '#6B5A3B';
  const ground = (y) => '<line x1="0" y1="' + (y || 112) + '" x2="220" y2="' + (y || 112) + '" stroke="' + BR + '" stroke-width="3"/>';
  const rain = (n, x0, x1, y0, y1) => { let s = ''; for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * ((i * 37) % n) / n; s += '<line x1="' + x.toFixed(0) + '" y1="' + (y0 + (i % 3) * 6) + '" x2="' + (x - 4).toFixed(0) + '" y2="' + (y1 + (i % 3) * 6) + '" stroke="#9EC1C8" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>'; } return '<g class="am-rain">' + s + '</g>'; };
  const cloud = (x, y, s, c) => '<g fill="' + (c || '#5E7A72') + '"><ellipse cx="' + x + '" cy="' + y + '" rx="' + 26 * s + '" ry="' + 11 * s + '"/><ellipse cx="' + (x - 14 * s) + '" cy="' + (y - 7 * s) + '" rx="' + 14 * s + '" ry="' + 11 * s + '"/><ellipse cx="' + (x + 10 * s) + '" cy="' + (y - 9 * s) + '" rx="' + 16 * s + '" ry="' + 12 * s + '"/></g>';
  const palm = (x, y, h) => '<path d="M' + x + ' ' + y + ' Q' + (x + 4) + ' ' + (y - h / 2) + ' ' + (x + 2) + ' ' + (y - h) + '" stroke="' + BR + '" stroke-width="4" fill="none"/>' +
    [[-24, -6], [-18, 8], [22, -6], [18, 8], [0, -16]].map(d => '<path d="M' + (x + 2) + ' ' + (y - h) + ' Q' + (x + 2 + d[0] / 2) + ' ' + (y - h + d[1] - 10) + ' ' + (x + 2 + d[0]) + ' ' + (y - h + d[1] + 4) + '" stroke="' + GR + '" stroke-width="4" fill="none" stroke-linecap="round"/>').join('');
  const tree = (x, y, h, r) => '<line x1="' + x + '" y1="' + y + '" x2="' + x + '" y2="' + (y - h) + '" stroke="' + BR + '" stroke-width="3"/><circle cx="' + x + '" cy="' + (y - h - r * .5) + '" r="' + r + '" fill="' + GR + '"/>';
  const SC = {
    '2:261': () => ground() + '<g class="am-sway">' + Array.from({ length: 7 }, (_, i) => '<path d="M' + (20 + i * 30) + ' 112 Q' + (22 + i * 30) + ' 70 ' + (30 + i * 30) + ' ' + (30 + (i % 2) * 10) + '" stroke="' + G + '" stroke-width="2.5" fill="none"/><ellipse cx="' + (30 + i * 30) + '" cy="' + (28 + (i % 2) * 10) + '" rx="5" ry="11" fill="' + G + '"/>').join('') + '</g>',
    '2:264': () => cloud(110, 22, 1.1) + rain(16, 70, 160, 36, 46) + '<ellipse cx="110" cy="100" rx="60" ry="16" fill="#8E9A96"/><ellipse cx="104" cy="94" rx="40" ry="6" fill="#A9B4B0"/>' + Array.from({ length: 9 }, (_, i) => '<circle class="am-dust" style="animation-delay:' + (i * .3) + 's" cx="' + (78 + i * 8) + '" cy="' + (86 - (i % 2) * 2) + '" r="2" fill="' + BR + '"/>').join('') + ground(116),
    '2:265': () => cloud(160, 20, .9) + rain(10, 130, 190, 32, 40) + '<path d="M0 116 Q110 30 220 116Z" fill="#1F4A3E"/>' + tree(85, 80, 14, 12) + tree(110, 66, 16, 13) + tree(135, 80, 14, 12) + [[80, 64], [106, 50], [114, 54], [131, 64], [90, 68]].map(p => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="2.6" fill="' + G + '"/>').join(''),
    '2:266': () => ground() + palm(50, 112, 60) + palm(90, 112, 70) + '<path d="M60 112 Q90 106 130 112" stroke="#9EC1C8" stroke-width="3" fill="none" opacity=".7"/>' + '<g class="am-spin" style="transform-origin:170px 70px"><path d="M170 30 Q200 40 172 50 Q150 58 174 66 Q192 74 172 82 Q160 90 170 104" stroke="' + G + '" stroke-width="3" fill="none" stroke-linecap="round" opacity=".85"/></g><path d="M166 104 Q170 92 174 104 Q178 96 180 106Z" fill="' + G2 + '" opacity=".8"/>',
    '2:17': () => '<circle class="am-glow" cx="110" cy="84" r="46" fill="' + G + '" opacity=".12"/>' + ground() + '<g class="am-flame" style="transform-origin:110px 108px"><path d="M110 60 Q124 84 118 104 Q110 112 102 104 Q96 84 110 60Z" fill="' + G + '"/><path d="M110 78 Q118 92 114 104 Q110 108 106 104 Q102 92 110 78Z" fill="' + G2 + '"/></g><path d="M92 112 L128 104 M92 104 L128 112" stroke="' + BR + '" stroke-width="4" stroke-linecap="round"/>',
    '2:19': () => cloud(70, 26, 1.2, '#46605A') + cloud(150, 22, 1.1, '#3A524C') + rain(22, 30, 200, 40, 50) + '<path class="am-flash" d="M118 34 L104 62 L116 62 L100 94 L128 56 L116 56 L126 34Z" fill="' + G2 + '"/>' + ground(),
    '14:24': () => ground(76) + '<g stroke="' + BR + '" stroke-width="2" fill="none" opacity=".8"><path d="M110 76 Q100 96 86 116"/><path d="M110 76 Q112 100 108 120"/><path d="M110 76 Q124 94 138 116"/><path d="M110 76 Q90 88 70 96"/><path d="M110 76 Q132 86 152 94"/></g>' + palm(108, 76, 58).replace(/stroke-width="4"/g, 'stroke-width="4.5"'),
    '14:26': () => ground(100) + '<g transform="rotate(-70 120 96)"><line x1="120" y1="96" x2="120" y2="60" stroke="' + BR + '" stroke-width="3"/><circle cx="120" cy="56" r="11" fill="#7C8B5A"/><path d="M120 96 l-6 8 M120 96 l5 7 M120 96 l0 9" stroke="' + BR + '" stroke-width="1.6"/></g>' + '<path d="M150 100 Q160 96 170 100" stroke="' + BR + '" stroke-width="2" fill="none"/>',
    '14:18': () => '<g stroke="#9FB0A9" stroke-width="1.6" fill="none" opacity=".6" stroke-linecap="round"><path d="M10 40 Q60 30 110 42 T210 38"/><path d="M0 70 Q50 60 100 72 T200 66"/></g>' + Array.from({ length: 26 }, (_, i) => '<circle class="am-ash" style="animation-delay:' + (i * .18).toFixed(2) + 's" cx="' + (40 + (i * 29) % 160) + '" cy="' + (40 + (i * 17) % 60) + '" r="' + (1.2 + (i % 3) * .6) + '" fill="#9FB0A9"/>').join('') + '<path d="M20 112 Q40 98 60 112Z" fill="#7F8C88"/>' + ground(),
    '24:35': () => '<path d="M70 116 V54 Q70 22 110 22 Q150 22 150 54 V116Z" fill="#0A1C17" stroke="#2C4A40" stroke-width="2"/><circle class="am-glow" cx="110" cy="70" r="34" fill="' + G + '" opacity=".16"/><path d="M98 64 Q110 48 122 64 Q122 84 110 88 Q98 84 98 64Z" fill="#DDEBE5" opacity=".35" stroke="' + G2 + '" stroke-width="1.2"/><path d="M110 56 Q116 66 113 74 Q110 78 107 74 Q104 66 110 56Z" fill="' + G + '"/><path d="M104 88 H116 L114 96 H106Z" fill="' + BR + '"/><path d="M160 108 Q180 90 200 80" stroke="#7C8B5A" stroke-width="2" fill="none"/>' + [[170, 94, -30], [182, 88, 20], [192, 82, -20], [178, 98, 30]].map(o => '<ellipse cx="' + o[0] + '" cy="' + o[1] + '" rx="7" ry="3" fill="#7C8B5A" transform="rotate(' + o[2] + ' ' + o[0] + ' ' + o[1] + ')"/>').join('') + '<circle cx="186" cy="94" r="3" fill="#2C3A1E"/>',
    '24:39': () => '<circle cx="170" cy="26" r="12" fill="' + G + '"/><path d="M0 100 Q110 92 220 100 V120 H0Z" fill="#C9B48A" opacity=".55"/><g class="am-mirage" stroke="#BFD7DA" stroke-width="2" stroke-linecap="round" opacity=".7"><line x1="60" y1="92" x2="120" y2="92"/><line x1="80" y1="86" x2="150" y2="86"/><line x1="70" y1="80" x2="110" y2="80"/></g>' + ground(104),
    '24:40': () => cloud(110, 16, 1.3, '#2C3E3A') + '<g class="am-wave" fill="none" stroke-linecap="round"><path d="M0 50 Q28 40 55 50 T110 50 T165 50 T220 50" stroke="#2F5A55" stroke-width="5"/><path d="M0 72 Q28 62 55 72 T110 72 T165 72 T220 72" stroke="#234743" stroke-width="5"/></g><rect x="0" y="84" width="220" height="36" fill="#081512"/>',
    '29:41': () => { let s = '<g stroke="#C7D3CE" stroke-width="1" fill="none" opacity=".8">'; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; s += '<line x1="110" y1="60" x2="' + (110 + Math.cos(a) * 56).toFixed(1) + '" y2="' + (60 + Math.sin(a) * 56).toFixed(1) + '"/>'; } for (let r = 10; r <= 50; r += 10) { let d = ''; for (let i = 0; i <= 8; i++) { const a = i * Math.PI / 4; d += (i ? 'L' : 'M') + (110 + Math.cos(a) * r).toFixed(1) + ' ' + (60 + Math.sin(a) * r).toFixed(1); } s += '<path d="' + d + '"/>'; } return s + '</g><g transform="translate(128 44)"><circle r="4" fill="' + G + '"/><circle cx="0" cy="6" r="5" fill="' + G + '"/><path d="M-4 3 l-6 -4 M-4 6 l-7 1 M-4 9 l-6 5 M4 3 l6 -4 M4 6 l7 1 M4 9 l6 5" stroke="' + G + '" stroke-width="1.2"/></g>'; },
    '13:17': () => cloud(60, 18, .9) + rain(8, 40, 90, 30, 38) + '<path d="M0 60 Q60 70 100 90 T220 108 V120 H0Z" fill="#26473F"/><path class="am-flow" d="M0 70 Q60 80 100 98 T220 114" stroke="#9EC1C8" stroke-width="7" fill="none" opacity=".75"/>' + Array.from({ length: 12 }, (_, i) => '<circle class="am-foam" style="animation-delay:' + (i * .25) + 's" cx="' + (14 + i * 17) + '" cy="' + (72 + i * 3.4).toFixed(1) + '" r="2.4" fill="#F6F1E6" opacity=".85"/>').join(''),
    '18:45': () => cloud(40, 18, .7) + rain(6, 22, 58, 28, 34) + ground() + [['#4F9A6E', 0], ['#7FAE5B', 1], ['#C9B45A', 2], ['#B08A4E', 3]].map((c, i) => { const x = 40 + i * 48; return '<path d="M' + x + ' 112 Q' + (x - 2) + ' 88 ' + (x + (i === 3 ? 10 : 0)) + ' ' + (70 + i * 6) + '" stroke="' + c[0] + '" stroke-width="3" fill="none"/><path d="M' + x + ' 96 Q' + (x - 12) + ' 88 ' + (x - 16) + ' ' + (80 + i * 6) + ' M' + x + ' 90 Q' + (x + 12) + ' 82 ' + (x + 14) + ' ' + (74 + i * 6) + '" stroke="' + c[0] + '" stroke-width="2.5" fill="none"/>'; }).join('') + '<g stroke="#9FB0A9" stroke-width="1.4" opacity=".6"><path d="M178 60 h24 M184 68 h26"/></g>' + [[196, 80], [204, 74], [210, 86]].map(p => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="1.6" fill="#B08A4E"/>').join(''),
    '48:29': () => ground() + [[30, 14], [70, 34], [110, 56], [150, 76], [190, 90]].map((p, i) => { const x = p[0], h = p[1]; let s = '<path d="M' + x + ' 112 V' + (112 - h) + '" stroke="' + (i > 2 ? G : '#7FAE5B') + '" stroke-width="' + (2 + i * .5) + '"/>'; if (i > 0) s += '<path d="M' + x + ' ' + (112 - h * .5) + ' Q' + (x - 10) + ' ' + (112 - h * .7) + ' ' + (x - 12) + ' ' + (112 - h * .9) + '" stroke="' + (i > 2 ? G : '#7FAE5B') + '" stroke-width="1.8" fill="none"/>'; if (i > 1) s += '<path d="M' + x + ' ' + (112 - h * .6) + ' Q' + (x + 10) + ' ' + (112 - h * .8) + ' ' + (x + 12) + ' ' + (112 - h) + '" stroke="' + G + '" stroke-width="1.8" fill="none"/>'; if (i > 2) s += '<ellipse cx="' + x + '" cy="' + (106 - h) + '" rx="3.5" ry="8" fill="' + G + '"/>'; return s; }).join('')
  };
  // [سورة، آية، عنوان قصير]
  const L = [[2, 261, 'الحبة والسنابل السبع'], [2, 264, 'الحجر الأملس والمطر'], [2, 265, 'الجنة على الربوة'], [2, 266, 'البستان والإعصار'], [2, 17, 'النار التي انطفأت'], [2, 19, 'المطر والظلمات والبرق'],
    [14, 24, 'الشجرة الطيبة'], [14, 26, 'الشجرة الخبيثة'], [14, 18, 'الرماد في يوم عاصف'], [24, 35, 'المشكاة والمصباح'], [24, 39, 'السراب'], [24, 40, 'ظلمات البحر'],
    [29, 41, 'بيت العنكبوت'], [13, 17, 'السيل والزبد'], [18, 45, 'الماء والنبات والهشيم'], [48, 29, 'الزرع الذي استوى على سوقه']];

  let idx = 0;
  function body() {
    const m = L[idx], k = m[0] + ':' + m[1];
    const ay = (window.QURAN.s[m[0] - 1] || [])[m[1] - 1] || '';
    return '<div class="am-card am-art"><svg viewBox="0 0 220 120" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">' + SC[k]() + '</svg></div>' +
      '<div class="am-card"><div class="am-tt">' + m[2] + '</div><div class="am-q">' + ay + '</div><div class="am-src">' + window.QURAN.meta[m[0] - 1][0] + ' • ' + AR(m[1]) + '</div></div>' +
      '<div class="am-card"><b class="am-gold">المعنى</b><div class="am-tx">' + ((window.AMTHAL_TAFSIR || {})[k] || '') + '</div><div class="am-src">من التفسير الميسّر</div></div>';
  }
  function nav() {
    return '<div class="am-nav"><button class="am-b" id="amPrev" aria-label="السابق"' + (idx === 0 ? ' disabled' : '') + '>‹ السابق</button><button class="am-cnt" id="amList">' + AR(idx + 1) + ' من ' + AR(L.length) + '</button><button class="am-b" id="amNext" aria-label="التالي"' + (idx === L.length - 1 ? ' disabled' : '') + '>التالي ›</button></div>';
  }

  T.register('amthal', {
    title: 'أمثال القرآن',
    sub: AR(L.length) + ' مثلاً ضربها الله في كتابه',
    render() {
      if (!window.QURAN) { T.ensureQuran(); return '<div class="stack"><div class="skel" style="height:220px"></div></div>'; }
      return '<div class="stack am" id="amRoot"><div id="amBody" class="am-body">' + body() + '</div>' + nav() + '</div>';
    },
    mount(root) {
      if (!window.QURAN) return;
      document.body.classList.add('hzb');
      const st = (T.state.amthal = T.state.amthal || {});
      if (st.i != null && st.i !== idx && st.i < L.length) { idx = st.i; $('#amBody', root).innerHTML = body(); root.querySelector('.am-nav').outerHTML = nav(); }
      const go = (d) => {
        const n = idx + d; if (n < 0 || n >= L.length) return;
        idx = n; st.i = n; T.save();
        const b = $('#amBody', root); b.classList.add('fade');
        setTimeout(() => { b.innerHTML = body(); root.querySelector('.am-nav').outerHTML = nav(); bind(); b.classList.remove('fade'); window.scrollTo(0, 0); }, 180);
      };
      const bind = () => {
        $('#amPrev', root).onclick = () => go(-1);
        $('#amNext', root).onclick = () => go(1);
        $('#amList', root).onclick = () => T.sheet('<h3 style="margin:0 0 10px">الأمثال</h3>' + L.map((m, i) => '<button class="li am-li" data-i="' + i + '" style="width:100%;background:none;border:0;border-bottom:1px solid var(--line);text-align:right;color:inherit"><span>' + AR(i + 1) + '. ' + m[2] + '</span><span class="small muted">' + window.QURAN.meta[m[0] - 1][0] + ' ' + AR(m[1]) + '</span></button>').join(''),
          (sh) => { sh.onclick = (e) => { const b = e.target.closest('[data-i]'); if (!b) return; T.closeSheet(); go(+b.dataset.i - idx); }; });
      };
      bind();
      let sx = null, sy = 0;
      const b = $('#amBody', root);
      b.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
      b.addEventListener('touchend', (e) => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx > 0 ? 1 : -1); }, { passive: true });
      return () => document.body.classList.remove('hzb');
    }
  });
})();
