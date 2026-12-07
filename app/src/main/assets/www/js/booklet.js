/* كتيّب الأذكار للطباعة: يُبنى صفحة HTML وتُطبع أو تُحفظ PDF من نافذة الطباعة في أندرويد */
(function () {
  'use strict';
  const { $, $$, esc } = T;
  const D = window.DATA || {};
  const OPTIONS = [['morning', true], ['evening', true], ['prayer', false], ['sleep', false], ['wakeup', false]];

  const times = (n) => ({ 1: 'مرة واحدة', 2: 'مرتان', 3: 'ثلاث مرات', 4: 'أربع مرات', 7: 'سبع مرات', 10: 'عشر مرات', 33: 'ثلاثاً وثلاثين', 34: 'أربعاً وثلاثين', 100: 'مائة مرة' })[n] || (n + ' مرات');

  /** صفحة الكتيّب كاملة */
  T.bookletHtml = function (ids, opt) {
    opt = opt || {};
    const size = opt.size === 'A4' ? 'A4' : 'A5';
    const big = size === 'A4';
    const secs = ids.map(id => D.SECTIONS[id]).filter(Boolean);
    const title = secs.length === 2 && ids.includes('morning') && ids.includes('evening') ? 'أذكار الصباح والمساء' : secs.length === 1 ? secs[0].title : 'الأذكار';
    const body = secs.map(sec =>
      '<section class="sec"><h2>' + esc(sec.title) + '</h2>' +
      (sec.items || []).map(it =>
        '<div class="it"><div class="hd"><span class="lb">' + esc(it.label || '') + '</span><span class="ct">' + times(it.count || 1) + '</span></div>' +
        '<p class="tx">' + esc(it.text) + '</p>' +
        (opt.virtue !== false && it.virtue ? '<p class="vt">' + esc(it.virtue) + '</p>' : '') + '</div>').join('') +
      '</section>').join('');
    return '<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>' + esc(title) + '</title><style>' +
      '@font-face{font-family:Amiri;src:url(fonts/amiri-400.woff2);font-weight:400}' +
      '@font-face{font-family:Amiri;src:url(fonts/amiri-700.woff2);font-weight:700}' +
      '@font-face{font-family:Plex;src:url(fonts/plex-ar-400.woff2);font-weight:400}' +
      '@font-face{font-family:Plex;src:url(fonts/plex-ar-700.woff2);font-weight:700}' +
      '@page{size:' + size + ';margin:' + (big ? '16mm 18mm' : '11mm 12mm') + '}' +
      '*{box-sizing:border-box}html,body{margin:0;padding:0;background:#fff;color:#1E2A25;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
      'body{font-family:Plex,sans-serif}' +
      '.cover{height:' + (big ? '262mm' : '186mm') + ';display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;border:2px solid #1F5A4A;outline:1px solid #B98B3E;outline-offset:-7px;page-break-after:always}' +
      '.cover h1{font-family:Amiri,serif;font-weight:700;font-size:' + (big ? 54 : 40) + 'px;color:#1F5A4A;margin:0 0 6px}' +
      '.orn{color:#B98B3E;font-size:20px;letter-spacing:6px}' +
      '.cover p{color:#66706A;font-size:' + (big ? 15 : 12) + 'px;margin:4px 0}' +
      '.sec{page-break-before:always}.sec:first-of-type{page-break-before:auto}' +
      'h2{font-family:Amiri,serif;font-size:' + (big ? 30 : 24) + 'px;color:#1F5A4A;text-align:center;margin:0 0 10px;padding-bottom:6px;border-bottom:1px solid #B98B3E}' +
      '.it{page-break-inside:avoid;break-inside:avoid;padding:' + (big ? '10px 0' : '7px 0') + ';border-bottom:1px dashed #D9CFBC}' +
      '.hd{display:flex;justify-content:space-between;align-items:center;font-size:' + (big ? 12 : 10) + 'px}' +
      '.lb{color:#B98B3E;font-weight:700}.ct{background:#EAF1EC;color:#1F5A4A;border-radius:10px;padding:1px 8px;font-weight:700}' +
      '.tx{font-family:Amiri,serif;font-size:' + (big ? 19 : 15.5) + 'px;line-height:1.95;margin:4px 0 2px;text-align:justify}' +
      '.vt{font-size:' + (big ? 11 : 9) + 'px;color:#66706A;margin:2px 0 0;line-height:1.6}' +
      '.end{text-align:center;color:#8A918C;font-size:10px;margin-top:14px}' +
      '</style></head><body>' +
      '<div class="cover"><div class="orn">۞</div><h1>' + esc(title) + '</h1><div class="orn">◆ ◆ ◆</div>' +
      '<p>من الكتاب والسنة الصحيحة</p><p style="margin-top:30px">تطبيق طمأنينة</p></div>' +
      body + '<p class="end">تطبيق طمأنينة</p></body></html>';
  };

  T.register('booklet', {
    title: 'كتيّب الأذكار',
    sub: 'للطباعة أو الحفظ PDF',
    render() {
      const B = T.state.settings.booklet || (T.state.settings.booklet = { ids: ['morning', 'evening'], size: 'A5', virtue: true });
      return '<div class="stack">' +
        '<p class="sec-title">الأذكار</p><div class="card list">' +
        OPTIONS.map(o => '<div class="item"><span class="grow">' + esc((D.SECTIONS[o[0]] || {}).title || o[0]) + '</span>' +
          '<button class="switch' + (B.ids.includes(o[0]) ? ' on' : '') + '" data-sec="' + o[0] + '" role="switch"></button></div>').join('') + '</div>' +
        '<p class="sec-title">الحجم</p><div class="seg" id="bkSize"><button data-s="A5" class="' + (B.size !== 'A4' ? 'on' : '') + '">كتيّب صغير A5</button><button data-s="A4" class="' + (B.size === 'A4' ? 'on' : '') + '">ورقة كاملة A4</button></div>' +
        '<div class="card list"><div class="item"><span class="grow">إظهار الفضل والمصدر تحت كل ذكر</span><button class="switch' + (B.virtue !== false ? ' on' : '') + '" id="bkVirt" role="switch"></button></div></div>' +
        '<button class="btn primary" id="bkPrint">طباعة أو حفظ PDF</button>' +
        '<p class="note small">من نافذة الطباعة اختر «حفظ بتنسيق PDF» لتحصل على ملف ترسله أو تطبعه في مكتبة. الكتيّب يبدأ بغلاف، وكل قسم يبدأ بصفحة جديدة.</p>' +
        '<p class="sec-title">معاينة</p><div class="card" style="padding:0;overflow:hidden"><iframe id="bkPrev" title="معاينة الكتيّب" style="width:100%;height:520px;border:0;background:#fff"></iframe></div>' +
        '</div>';
    },
    mount(root) {
      const B = T.state.settings.booklet;
      const preview = () => {
        const html = T.bookletHtml(B.ids, B).replace('<head>', '<head><style>body{padding:14px}.cover{height:auto;min-height:340px}.sec{margin-top:26px}</style>');
        $('#bkPrev', root).srcdoc = html;
      };
      preview();
      root.addEventListener('click', (e) => {
        const s = e.target.closest('[data-sec]');
        if (s) {
          const id = s.dataset.sec, on = !s.classList.contains('on');
          if (!on && B.ids.length === 1) return T.toast('اختر قسماً واحداً على الأقل');
          s.classList.toggle('on', on);
          B.ids = OPTIONS.map(o => o[0]).filter(x => x === id ? on : B.ids.includes(x));
          T.save(); preview(); return;
        }
        const z = e.target.closest('[data-s]');
        if (z) { B.size = z.dataset.s; $$('#bkSize button', root).forEach(b => b.classList.toggle('on', b === z)); T.save(); return; }
        if (e.target.closest('#bkVirt')) { B.virtue = B.virtue === false; e.target.closest('#bkVirt').classList.toggle('on', B.virtue); T.save(); preview(); return; }
        if (e.target.closest('#bkPrint')) {
          if (!T.native.can('printHtml')) return T.toast('يعمل داخل التطبيق فقط');
          const title = B.ids.length === 2 && B.ids.includes('morning') && B.ids.includes('evening') ? 'أذكار الصباح والمساء' : 'كتيب الأذكار';
          T.native.call('printHtml', T.bookletHtml(B.ids, B), title, B.size === 'A4' ? 'A4' : 'A5');
        }
      });
    }
  });
})();
