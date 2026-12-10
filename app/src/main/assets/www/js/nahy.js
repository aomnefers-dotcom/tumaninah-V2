/* «أوقات النهي»: أوقات النهي عن صلاة النافلة اليوم، على شريط اليوم، مع تنبيه إن كان الوقت الحالي منها.
   الأوقات محسوبة من تقويم أوقات الصلاة في التطبيق، والمقادير اليسيرة (ربع ساعة، عشر دقائق) تقريبية. */
(function () {
  'use strict';
  const { $, esc } = T;
  const AR = (n) => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const f12 = (m) => AR(T.fmt12(m).replace(/ [صم]$/, ''));

  /** فترات النهي لليوم بالدقائق من منتصف الليل */
  function periods(date) {
    const t = T.dayTimes(date); // [فجر، شروق، ظهر، عصر، مغرب، عشاء]
    return [
      { from: t[0], to: t[1], name: 'بعد صلاة الفجر حتى تطلع الشمس', note: 'يبدأ بعد أن تصلّي الفجر' },
      { from: t[1], to: t[1] + 15, name: 'من طلوع الشمس حتى ترتفع قيد رمح', note: 'قرابة ربع ساعة بعد الشروق', strict: true },
      { from: t[2] - 10, to: t[2], name: 'قُبيل الزوال حين تتوسط الشمس السماء', note: 'دقائق يسيرة قبل أذان الظهر', strict: true },
      { from: t[3], to: t[4] - 15, name: 'بعد صلاة العصر حتى تغرب الشمس', note: 'يبدأ بعد أن تصلّي العصر' },
      { from: t[4] - 15, to: t[4], name: 'حين تميل الشمس للغروب حتى تغرب', note: 'قرابة ربع ساعة قبل المغرب', strict: true }
    ];
  }

  T.register('nahy', {
    title: 'أوقات النهي',
    render() {
      const now = new Date(), c = T.nowMin(now), t = T.dayTimes(now), P = periods(now);
      const cur = P.find(p => c >= p.from && c < p.to);
      // الشريط من الفجر إلى المغرب
      const a = t[0], b = t[4] + 5, span = b - a;
      const pos = (m) => Math.max(0, Math.min(100, (m - a) / span * 100));
      const segs = P.map(p => '<i class="nh-seg' + (p.strict ? ' st' : '') + (p === cur ? ' now' : '') + '" style="right:' + pos(p.from).toFixed(2) + '%;width:' + (pos(p.to) - pos(p.from)).toFixed(2) + '%"></i>').join('');
      const marks = [[0, 'الفجر'], [1, 'الشروق'], [2, 'الظهر'], [3, 'العصر'], [4, 'المغرب']].map(([i, n]) => '<span style="right:' + pos(t[i]).toFixed(2) + '%">' + n + '</span>').join('');
      const nowMark = c >= a && c <= b ? '<b class="nh-now" style="right:' + pos(c).toFixed(2) + '%"></b>' : '';
      return '<div class="stack">' +
        (cur ? '<div class="card nh-alert"><div class="row"><span class="nh-dot">!</span><b>الآن وقت نهي</b></div><p>' + esc(cur.name) + '، وينتهي بعد ' + AR(cur.to - c) + ' دقيقة (' + f12(cur.to) + ').</p></div>'
          : '<div class="card nh-ok"><div class="row"><span class="nh-dot ok">✓</span><b>ليس الآن وقت نهي</b></div>' + (() => { const nx = P.find(p => p.from > c); return nx ? '<p>أقرب وقت نهي: ' + esc(nx.name) + '، الساعة ' + f12(nx.from) + '.</p>' : '<p>انتهت أوقات النهي لهذا اليوم.</p>'; })() + '</div>') +
        '<div class="card"><div class="nh-bar">' + segs + nowMark + '</div><div class="nh-marks">' + marks + '</div></div>' +
        '<div class="card" style="padding:4px 16px">' + P.map(p => '<div class="nh-li' + (p === cur ? ' on' : '') + '"><span><b>' + esc(p.name) + '</b><small>' + esc(p.note) + '</small></span><span class="nh-t">' + f12(p.from) + ' – ' + f12(p.to) + '</span></div>').join('') + '</div>' +
        '<div class="card"><div class="dhikr" style="font-size:18px">«لا صلاةَ بعد الصبح حتى ترتفع الشمس، ولا صلاةَ بعد العصر حتى تغيب الشمس»</div><div class="source">متفق عليه</div>' +
        '<div class="dhikr" style="font-size:18px;margin-top:12px">«ثلاثُ ساعاتٍ كان رسول الله ﷺ ينهانا أن نصلّي فيهن، أو أن نقبر فيهن موتانا: حين تطلع الشمس بازغةً حتى ترتفع، وحين يقوم قائم الظهيرة حتى تميل الشمس، وحين تَضيَّف الشمس للغروب حتى تغرب»</div><div class="source">رواه مسلم</div></div>' +
        '<p class="small muted" style="margin:0;line-height:1.9">النهي عن النافلة المطلقة. أما الفريضة الفائتة فتُقضى في أي وقت، وفي ذوات الأسباب كتحية المسجد خلافٌ بين أهل العلم. المقادير اليسيرة تقريبية.</p>' +
        '</div>';
    },
    mount() {
      const tm = setInterval(() => { if (T.current().name === 'nahy') T.refresh(); }, 60000);
      return () => clearInterval(tm);
    }
  });
})();
