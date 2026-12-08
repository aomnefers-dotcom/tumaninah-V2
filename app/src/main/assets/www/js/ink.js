/* الذكر يُكتب بالحبر: يتكشّف النص سطراً سطراً من اليمين بستار ناعم (الحروف تبقى متصلة والتشكيل سليماً)
   مع نقطة ضوء كسنّ القلم، ويبدأ الحبر أغمق قليلاً ثم يهدأ. يعمل مرة واحدة حين يظهر الذكر على الشاشة. */
(function () {
  'use strict';
  const SOFT = 26;            // عرض حافة الحبر الناعمة
  const PER_LINE = 430;       // زمن السطر الكامل تقريباً
  const MAX = 1700, MIN = 550;

  const enabled = () => T.state.settings.inkWrite !== false &&
    !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  /** أسطر النص الفعلية داخل العنصر (بعد الالتفاف) */
  function lines(el) {
    const box = el.getBoundingClientRect();
    const r = document.createRange();
    r.selectNodeContents(el);
    const rects = [...r.getClientRects()].filter(x => x.width > 1 && x.height > 1);
    const out = [];
    rects.forEach(x => {
      const mid = (x.top + x.bottom) / 2;
      const ln = out.find(l => mid > l.top && mid < l.bottom);
      if (ln) { ln.left = Math.min(ln.left, x.left); ln.right = Math.max(ln.right, x.right); ln.top = Math.min(ln.top, x.top); ln.bottom = Math.max(ln.bottom, x.bottom); }
      else out.push({ top: x.top, bottom: x.bottom, left: x.left, right: x.right });
    });
    out.sort((a, b) => a.top - b.top);
    return out.map(l => ({ top: l.top - box.top, bottom: l.bottom - box.top, left: l.left - box.left, right: l.right - box.left }));
  }

  function setMask(el, v) { el.style.webkitMaskImage = v; el.style.maskImage = v; }
  function setMaskGeo(el, size, pos) {
    el.style.webkitMaskSize = size; el.style.maskSize = size;
    el.style.webkitMaskPosition = pos; el.style.maskPosition = pos;
    el.style.webkitMaskRepeat = 'no-repeat'; el.style.maskRepeat = 'no-repeat';
  }
  function clear(el) {
    ['webkitMaskImage', 'maskImage', 'webkitMaskSize', 'maskSize', 'webkitMaskPosition', 'maskPosition', 'webkitMaskRepeat', 'maskRepeat']
      .forEach(k => { el.style[k] = ''; });
  }

  function write(el) {
    const W = el.clientWidth, H = el.clientHeight;
    const L = lines(el);
    el.classList.remove('ink-wait');
    if (!L.length || !W) return;
    // حدود الشرائط: من منتصف الفراغ بين كل سطرين
    const bands = L.map((l, i) => ({
      top: i === 0 ? 0 : (L[i - 1].bottom + l.top) / 2,
      bottom: i === L.length - 1 ? H : (l.bottom + L[i + 1].top) / 2,
      from: W - l.right - SOFT, to: W - l.left + 2, mid: (l.top + l.bottom) / 2
    }));
    const widths = bands.map(b => b.to - b.from), total = widths.reduce((a, b) => a + b, 0);
    const dur = Math.max(MIN, Math.min(MAX, total / W * PER_LINE));
    // نقطة القلم خارج النص المقنّع حتى لا يخفيها الستار
    const host = el.parentElement;
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    const ox = el.offsetLeft, oy = el.offsetTop;
    const nib = document.createElement('span');
    nib.className = 'ink-nib';
    host.appendChild(nib);
    el.classList.add('inking');
    let t0 = 0, done = false, raf = 0;

    const finish = () => {
      if (done) return;
      done = true; cancelAnimationFrame(raf);
      clear(el); nib.remove();
      el.classList.remove('inking');
      el.removeEventListener('click', skip, true);
    };
    // الضغط على الذكر أثناء الكتابة يكملها فوراً، ولا تُحسب تلك الضغطة عدّاً
    const skip = (e) => { if (!done) { e.stopPropagation(); e.preventDefault(); finish(); } };
    el.addEventListener('click', skip, true);

    const frame = (now) => {
      if (!t0) t0 = now;
      const p = Math.min(1, (now - t0) / dur);
      let dist = p * total, i = 0;
      while (i < bands.length - 1 && dist > widths[i]) { dist -= widths[i]; i++; }
      const b = bands[i], D = b.from + Math.min(dist, widths[i]);
      // طبقة للأسطر المكتملة، وطبقة للسطر الجاري يتكشف من اليمين
      setMask(el, 'linear-gradient(#000,#000), linear-gradient(to left, #000 0, #000 ' + Math.max(0, D) + 'px, transparent ' + (D + SOFT) + 'px)');
      setMaskGeo(el, '100% ' + b.top + 'px, 100% ' + (b.bottom - b.top) + 'px', '0 0, 0 ' + b.top + 'px');
      nib.style.transform = 'translate(' + (ox + W - D - SOFT * 0.35) + 'px,' + (oy + b.mid - 3) + 'px)';
      nib.style.opacity = p > 0.96 ? String((1 - p) * 25) : '1';
      if (p < 1) raf = requestAnimationFrame(frame); else finish();
    };
    raf = requestAnimationFrame(frame);
  }

  let io = null;
  T.inkify = function (root) {
    if (!root || !enabled() || !('IntersectionObserver' in window)) return;
    const els = [...root.querySelectorAll('.dhikr.ink')];
    if (!els.length) return;
    if (io) io.disconnect();
    io = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        write(en.target);
      });
    }, { threshold: 0.35 });
    els.forEach(el => { el.classList.add('ink-wait'); io.observe(el); });
  };
})();
