/* مشاهد العداد الإضافية: الموصل ليلاً، قارب في دجلة، ساعة رملية من النجوم، قبة زجاجية.
   كل مشهد يُرسم في كل إطار: draw(c, W, H, s)
   s = { lit: عدد ما أضيء من 33، M: 33، hero: لون التطبيق، t: الزمن بالثواني، age: ثوانٍ منذ آخر إضاءة، pv: تقدّم ناعم، burst: وهج الاكتمال 0..1 } */
(function () {
  'use strict';
  const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const LAMP = '#F7D48E', GOLD = '#F2D9A0', CREAM = '#E4E0D3';
  const ease = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

  function glow(c, x, y, r, a) {
    if (r <= 0 || a <= 0) return;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(247,212,142,' + a + ')'); g.addColorStop(1, 'rgba(247,212,142,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  }
  function sky(c, W, H, s, top) {
    c.fillStyle = s.hero; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) {
      const a = .2 + .3 * (0.5 + 0.5 * Math.sin(s.t * 1.4 + i * 2.3));
      c.fillStyle = 'rgba(246,241,230,' + a + ')'; c.fillRect(rnd(i) * W, rnd(i + 70) * H * (top || .55), 1.4, 1.4);
    }
  }
  function crescent(c, x, y, r, s) {
    c.fillStyle = '#F6EBCF'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    c.fillStyle = s.hero; c.beginPath(); c.arc(x + r * .45, y - r * .25, r * .88, 0, 7); c.fill();
    c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.arc(x + r * .45, y - r * .25, r * .88, 0, 7); c.fill();
  }

  /* ١) الموصل ليلاً: نافذة تضيء مع كل تسبيحة، ومنارة مائلة يضيء فانوسها عند الاكتمال */
  function city(c, W, H, s) {
    sky(c, W, H, s);
    crescent(c, W * .78, H * .3, 16, s);
    const base = H - 30, sx = W / 390;
    c.fillStyle = 'rgba(10,25,21,.55)';
    [[0, 70, 60], [55, 52, 50], [100, 84, 46], [140, 60, 70], [205, 76, 58], [258, 58, 50], [300, 88, 90]].forEach(([x, h, w]) => c.fillRect(x * sx, base - h - 40, w * sx, h + 40));
    const B = [[8, 96, 70, 1], [74, 120, 54, 0], [124, 92, 64, 1], [244, 104, 58, 0], [298, 128, 60, 1]];
    c.fillStyle = '#0E211C';
    B.forEach(([x, h, w, dome]) => {
      x *= sx; w *= sx;
      c.fillRect(x, base - h, w, h + 40);
      if (dome) { c.beginPath(); c.ellipse(x + w / 2, base - h, w * .36, w * .3, 0, Math.PI, 0); c.fill(); c.fillRect(x + w / 2 - 1, base - h - w * .42, 2, 8); }
    });
    // المنارة المائلة
    c.save(); c.translate(205 * sx, base); c.rotate(.07);
    c.fillStyle = '#0E211C'; c.fillRect(-15, -40, 30, 40); c.fillRect(-11, -178, 22, 140);
    c.fillRect(-14, -186, 28, 9); c.fillRect(-8, -208, 16, 22); c.beginPath(); c.arc(0, -208, 8, Math.PI, 0); c.fill();
    c.strokeStyle = 'rgba(243,230,200,.16)'; c.lineWidth = 1;
    for (let y = -170; y < -45; y += 14) { c.beginPath(); c.moveTo(-11, y); c.lineTo(11, y); c.stroke(); }
    if (s.lit >= s.M) {
      glow(c, 0, -198, 46 + 6 * Math.sin(s.t * 2) + s.burst * 60, .65 + s.burst * .3);
      c.fillStyle = LAMP; c.fillRect(-4, -204, 8, 12);
    }
    c.restore();
    // ثلاث وثلاثون نافذة
    const wins = [];
    B.forEach(([x, h, w]) => { x *= sx; w *= sx; for (let r = 0; r < 4; r++) for (let k = 0; k < 2; k++) { const wy = base - h + 22 + r * 24; if (wy < base - 8) wins.push([x + w * (.28 + k * .34), wy]); } });
    while (wins.length > s.M) wins.pop();
    wins.forEach(([x, y], i) => {
      const on = i < s.lit, fresh = on && i === s.lit - 1 && s.age < .8;
      if (on) glow(c, x, y + 6, 14 + (fresh ? 16 * (1 - s.age / .8) : 0), .38 + .04 * Math.sin(s.t * 3 + i));
      c.fillStyle = on ? LAMP : 'rgba(243,230,200,.1)';
      c.beginPath(); c.moveTo(x - 4.5, y + 12); c.lineTo(x - 4.5, y + 4); c.arc(x, y + 4, 4.5, Math.PI, 0); c.lineTo(x + 4.5, y + 12); c.fill();
    });
    c.fillStyle = 'rgba(8,20,17,.9)'; c.fillRect(0, base, W, H - base);
  }

  /* ٢) قارب في دجلة: يتقدّم ويترك خلفه قناديل طافية، ويصل إلى بيت مضيء */
  function boat(c, W, H, s) {
    sky(c, W, H, s);
    const wl = H * .62;
    c.fillStyle = '#0E211C'; c.beginPath(); c.moveTo(0, wl);
    for (let x = 0; x <= W; x += 10) c.lineTo(x, wl - 10 - 8 * Math.sin(x / 40) - (x < 70 ? 22 : 0));
    c.lineTo(W, wl); c.fill();
    c.fillRect(26, wl - 58, 34, 30); c.beginPath(); c.arc(43, wl - 58, 12, Math.PI, 0); c.fill();
    const full = s.lit >= s.M;
    if (full) glow(c, 43, wl - 40, 60 + s.burst * 50, .5 + s.burst * .3);
    c.fillStyle = full ? LAMP : 'rgba(243,230,200,.15)'; c.fillRect(39, wl - 46, 8, 11);
    const wg = c.createLinearGradient(0, wl, 0, H); wg.addColorStop(0, '#0F2722'); wg.addColorStop(1, '#0A1A16');
    c.fillStyle = wg; c.fillRect(0, wl, W, H - wl);
    for (let i = 0; i < 14; i++) {
      const y = wl + 14 + i * 10, x0 = ((rnd(i) * W * .6 - s.t * (6 + i)) % (W + 140) + W + 140) % (W + 140) - 140;
      c.strokeStyle = 'rgba(243,230,200,.06)'; c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + 60 + rnd(i + 5) * 80, y); c.stroke();
    }
    const P = i => { const t = i / (s.M - 1); return [W - 30 - t * (W - 110), wl + 46 + Math.sin(t * 5) * 14 + t * 30]; };
    for (let i = 0; i < s.M; i++) {
      const [x, y0] = P(i), on = i < s.lit, y = y0 + (on ? Math.sin(s.t * 1.6 + i) * 1.5 : 0);
      if (on) {
        const fresh = i === s.lit - 1 && s.age < .8 ? 1 - s.age / .8 : 0;
        glow(c, x, y, 13 + fresh * 12, .45); c.fillStyle = LAMP; c.beginPath(); c.arc(x, y, 2.6, 0, 7); c.fill();
        c.fillStyle = 'rgba(247,212,142,.22)'; c.fillRect(x - 1.5, y + 5, 3, 8);
      } else { c.fillStyle = 'rgba(243,230,200,.14)'; c.beginPath(); c.arc(x, y0, 1.6, 0, 7); c.fill(); }
    }
    // القارب: موضعه ينساب بنعومة
    const f = Math.max(0, s.pv - 1), i0 = Math.floor(f), fr = f - i0;
    const a = P(Math.min(s.M - 1, i0)), b = P(Math.min(s.M - 1, i0 + 1));
    const bx = a[0] + (b[0] - a[0]) * fr, by = a[1] + (b[1] - a[1]) * fr + Math.sin(s.t * 1.8) * 1.6;
    c.save(); c.translate(bx - 8, by - 6); c.rotate(Math.sin(s.t * 1.3) * .03);
    c.fillStyle = CREAM; c.beginPath(); c.moveTo(-28, 0); c.quadraticCurveTo(0, 14, 30, 0); c.lineTo(24, -3); c.lineTo(-22, -3); c.closePath(); c.fill();
    c.strokeStyle = CREAM; c.lineWidth = 1.6; c.beginPath(); c.moveTo(10, -3); c.lineTo(10, -30); c.stroke();
    glow(c, 10, -32, 22 + 2 * Math.sin(s.t * 7), .6); c.fillStyle = LAMP; c.fillRect(7, -36, 6, 7);
    c.fillStyle = 'rgba(247,212,142,.2)'; c.fillRect(6, 10, 8, 26);
    c.restore();
  }

  /* ٣) ساعة رملية من النجوم: تسقط نجمة مع كل تسبيحة وتستقر في الأسفل */
  function hourglass(c, W, H, s) {
    sky(c, W, H, s, .9);
    const cx = W / 2, top = H * .3, mid = H * .57, bot = H * .85, hw = Math.min(74, W * .2);
    if (s.lit >= s.M) glow(c, cx, mid, 150 + s.burst * 60, .22 + s.burst * .25);
    c.strokeStyle = GOLD; c.lineWidth = 2;
    c.beginPath(); c.moveTo(cx - hw - 10, top - 10); c.lineTo(cx + hw + 10, top - 10); c.moveTo(cx - hw - 10, bot + 10); c.lineTo(cx + hw + 10, bot + 10); c.stroke();
    c.lineWidth = 1.6; c.beginPath();
    c.moveTo(cx - hw, top); c.bezierCurveTo(cx - hw, mid - 40, cx - 6, mid - 14, cx - 5, mid); c.bezierCurveTo(cx - 6, mid + 14, cx - hw, mid + 40, cx - hw, bot);
    c.moveTo(cx + hw, top); c.bezierCurveTo(cx + hw, mid - 40, cx + 6, mid - 14, cx + 5, mid); c.bezierCurveTo(cx + 6, mid + 14, cx + hw, mid + 40, cx + hw, bot);
    c.stroke();
    const star = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, rr = k % 2 ? r * .45 : r; c.lineTo(x + rr * Math.cos(a - Math.PI / 2), y + rr * Math.sin(a - Math.PI / 2)); } c.closePath(); c.fill(); };
    // مواضع الأسفل ثابتة لكل رقم
    const slot = (i) => { let k = 0; for (let row = 0; ; row++) { const wRow = hw - 8 - row * 7, cnt = Math.max(1, Math.floor(wRow * 2 / 13)); if (i < k + cnt) { const j = i - k; return [cx - wRow + j * (wRow * 2) / Math.max(1, cnt - 1), bot - 8 - row * 13]; } k += cnt; } };
    const falling = s.lit > 0 && s.lit <= s.M && s.age < .6;
    const settled = falling ? s.lit - 1 : s.lit;
    // الباقية في الأعلى
    const left = s.M - s.lit; let k = 0;
    for (let row = 0; k < left; row++) {
      const y = mid - 34 - row * 13, wRow = Math.min(hw - 6, 10 + row * 11), cnt = Math.max(1, Math.floor(wRow * 2 / 13));
      for (let j = 0; j < cnt && k < left; j++, k++) { const x = cnt === 1 ? cx : cx - wRow + 6 + j * (wRow * 2 - 12) / (cnt - 1); star(x, y, 4.2, 'rgba(243,230,200,' + (.45 + .1 * Math.sin(s.t * 2 + k)) + ')'); }
    }
    for (let i = 0; i < settled; i++) { const [x, y] = slot(i); glow(c, x, y, 9, .22 + .06 * Math.sin(s.t * 2.2 + i)); star(x, y, 4.6, LAMP); }
    if (falling) {
      const [tx, ty] = slot(s.lit - 1), p = ease(s.age / .6);
      const x = cx + (tx - cx) * p, y = mid + (ty - mid) * p;
      glow(c, x, y, 16, .7); star(x, y, 5, LAMP);
    } else if (s.lit < s.M) { glow(c, cx, mid + 2, 10, .35); }
  }

  /* ٤) قبة زجاجية فيها جامع صغير: تنزل ذرّة نور مع كل تسبيحة وتستقر */
  function globe(c, W, H, s) {
    sky(c, W, H, s);
    const cx = W / 2, cy = H * .55, R = Math.min(W * .33, 118);
    c.fillStyle = '#6E5434'; c.beginPath(); c.moveTo(cx - R * .8, cy + R * .82); c.lineTo(cx + R * .8, cy + R * .82); c.lineTo(cx + R * .95, cy + R * 1.05); c.lineTo(cx - R * .95, cy + R * 1.05); c.fill();
    c.fillStyle = '#B98B3E'; c.fillRect(cx - R * .82, cy + R * .78, R * 1.64, 6);
    c.save(); c.beginPath(); c.arc(cx, cy, R, 0, 7); c.clip();
    const ig = c.createRadialGradient(cx, cy - R * .3, 10, cx, cy, R); ig.addColorStop(0, 'rgba(60,110,95,.55)'); ig.addColorStop(1, 'rgba(20,50,42,.8)');
    c.fillStyle = ig; c.fillRect(cx - R, cy - R, R * 2, R * 2);
    c.fillStyle = CREAM; c.beginPath(); c.ellipse(cx, cy + R * .7, R * .95, R * .28, 0, 0, 7); c.fill();
    c.fillStyle = '#F3EFE6'; c.fillRect(cx - 34, cy + 6, 68, 44); c.beginPath(); c.arc(cx, cy + 6, 26, Math.PI, 0); c.fill();
    c.fillRect(cx + 40, cy - 46, 10, 96); c.beginPath(); c.arc(cx + 45, cy - 46, 7, Math.PI, 0); c.fill(); c.fillRect(cx + 37, cy - 18, 16, 5);
    c.fillStyle = s.hero; c.beginPath(); c.moveTo(cx - 7, cy + 50); c.lineTo(cx - 7, cy + 32); c.arc(cx, cy + 32, 7, Math.PI, 0); c.lineTo(cx + 7, cy + 50); c.fill();
    const full = s.lit >= s.M;
    c.fillStyle = full ? LAMP : 'rgba(31,90,74,.6)';
    [-22, 22].forEach(d => { c.beginPath(); c.moveTo(cx + d - 4, cy + 30); c.lineTo(cx + d - 4, cy + 22); c.arc(cx + d, cy + 22, 4, Math.PI, 0); c.lineTo(cx + d + 4, cy + 30); c.fill(); });
    const spot = i => { const side = rnd(i + 8) > .5 ? 1 : -1; return [cx + side * (R * .2 + rnd(i + 3) * R * .68), cy + R * .62 + rnd(i + 5) * R * .18]; };
    const falling = s.lit > 0 && s.age < .9;
    const settled = falling ? s.lit - 1 : s.lit;
    for (let i = 0; i < settled; i++) { const [x, y] = spot(i); glow(c, x, y, 8, .38 + .08 * Math.sin(s.t * 2 + i)); c.fillStyle = LAMP; c.beginPath(); c.arc(x, y, 2, 0, 7); c.fill(); }
    if (falling) {
      const [tx, ty] = spot(s.lit - 1), p = ease(s.age / .9), sx0 = tx + (rnd(s.lit) - .5) * 30, sy0 = cy - R * .85;
      const x = sx0 + (tx - sx0) * p + Math.sin(p * 6) * 4, y = sy0 + (ty - sy0) * p;
      glow(c, x, y, 14, .7); c.fillStyle = '#FFF4D6'; c.beginPath(); c.arc(x, y, 2.6, 0, 7); c.fill();
    } else if (!full) {
      const x = cx - R * .35 + Math.sin(s.t * .7) * 10, y = cy - R * .45 + Math.cos(s.t * .9) * 8;
      glow(c, x, y, 12, .5); c.fillStyle = '#FFF4D6'; c.beginPath(); c.arc(x, y, 2.2, 0, 7); c.fill();
    }
    if (full) glow(c, cx, cy, R * (1 + s.burst * .3), .3 + s.burst * .3);
    c.restore();
    c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.arc(cx, cy, R - 12, Math.PI * 1.1, Math.PI * 1.35); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.5; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.stroke();
  }

  T.COUNTER_SCENES = {
    city: { name: 'الموصل ليلاً', draw: city },
    boat: { name: 'قارب في دجلة', draw: boat },
    hourglass: { name: 'ساعة النجوم', draw: hourglass },
    globe: { name: 'القبة الزجاجية', draw: globe }
  };
})();
