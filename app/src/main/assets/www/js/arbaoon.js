/* «أربعون من الصحيحين»: مسار تعلّم، حديث كل يوم من صحيحي البخاري ومسلم فقط، مع فائدته واختبار حفظه */
(function () {
  'use strict';
  const { $, esc, ICONS } = T;
  const AR = (n) => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const ic = (name, size) => ICONS[name].replace('<svg', '<svg width="' + (size || 16) + '" height="' + (size || 16) + '"');
  const MT = 'متفق عليه', BK = 'رواه البخاري', MS = 'رواه مسلم';
  // [النص، المصدر، الفائدة]
  const H = [
    ['إنما الأعمال بالنيات، وإنما لكل امرئٍ ما نوى', MT, 'قبول العمل وثوابه بحسب النية، فأصلح نيتك في كل عمل.'],
    ['بُني الإسلام على خمس: شهادة أن لا إله إلا الله وأن محمداً رسول الله، وإقام الصلاة، وإيتاء الزكاة، والحج، وصوم رمضان', MT, 'أركان الإسلام خمسة، عليها يقوم البناء كله.'],
    ['لا يؤمن أحدكم حتى يحبّ لأخيه ما يحبّ لنفسه', MT, 'كمال الإيمان أن تتمنى لأخيك من الخير ما تتمناه لنفسك.'],
    ['من كان يؤمن بالله واليوم الآخر فليقل خيراً أو ليصمت', MT, 'اللسان أمانة، فإما كلمة خير وإما صمت.'],
    ['من أحدث في أمرنا هذا ما ليس منه فهو ردّ', MT, 'العبادة على ما شرع الله ورسوله، وما أُحدث فيها مردود.'],
    ['الدين النصيحة', MS, 'النصح لله ولكتابه ولرسوله ولأئمة المسلمين وعامتهم من صميم الدين.'],
    ['إن الحلال بيّن، وإن الحرام بيّن، وبينهما أمورٌ مشتبهات لا يعلمهن كثيرٌ من الناس، فمن اتقى الشبهات فقد استبرأ لدينه وعرضه', MT, 'ترك المشتبه حمايةٌ للدين والعِرض.'],
    ['لا تغضب', BK, 'وصية قصيرة جامعة، فكثيرٌ من الشر يأتي من الغضب.'],
    ['إن الله كتب الإحسان على كل شيء', MS, 'أتقن كل عمل تعمله، وأحسن إلى كل من تتعامل معه.'],
    ['ما نهيتكم عنه فاجتنبوه، وما أمرتكم به فأتوا منه ما استطعتم', MT, 'المنهي عنه يُترك كله، والمأمور به يُفعل بقدر الاستطاعة.'],
    ['إن الله طيبٌ لا يقبل إلا طيباً', MS, 'تحرَّ الحلال في كسبك وطعامك، فهو سبب لقبول العمل والدعاء.'],
    ['من رأى منكم منكراً فليغيّره بيده، فإن لم يستطع فبلسانه، فإن لم يستطع فبقلبه، وذلك أضعف الإيمان', MS, 'إنكار المنكر واجب بحسب القدرة، وأقله كراهته بالقلب.'],
    ['الطُّهور شطر الإيمان، والحمد لله تملأ الميزان', MS, 'للطهارة والذكر منزلة عظيمة، فلا تستهن بهما.'],
    ['يا عبادي، إني حرّمت الظلم على نفسي، وجعلته بينكم محرّماً، فلا تظالموا', MS, 'الظلم محرّمٌ بكل صوره، صغيرها وكبيرها.'],
    ['كلّ سُلامى من الناس عليه صدقة، كل يوم تطلع فيه الشمس', MT, 'أبواب الصدقة واسعة: الكلمة الطيبة، والإعانة، وإماطة الأذى.'],
    ['البرّ حُسن الخلق، والإثم ما حاك في صدرك وكرهت أن يطّلع عليه الناس', MS, 'حسن الخلق جماع البر، والقلب السليم ينفر من الإثم.'],
    ['لا تحاسدوا، ولا تناجشوا، ولا تباغضوا، ولا تدابروا، وكونوا عباد الله إخواناً', MS, 'سلامة الصدر بين المسلمين أساس الأخوّة.'],
    ['من نفّس عن مؤمنٍ كربةً من كُرب الدنيا، نفّس الله عنه كربةً من كُرب يوم القيامة', MS, 'الجزاء من جنس العمل، فكن عوناً لأخيك.'],
    ['كن في الدنيا كأنك غريبٌ أو عابر سبيل', BK, 'لا تتعلّق بالدنيا تعلّق المقيم، فأنت فيها مسافر.'],
    ['قل: آمنت بالله، ثم استقم', MS, 'الإيمان والثبات عليه هما جماع الدين.'],
    ['المسلم من سلم المسلمون من لسانه ويده', MT, 'علامة الإسلام الصادق أن يأمن الناس أذاك.'],
    ['الكلمة الطيبة صدقة', MT, 'كلمة حسنة تقولها لأخيك تُكتب لك صدقة.'],
    ['من دلّ على خيرٍ فله مثل أجر فاعله', MS, 'انشر الخير ودُلّ عليه، فلك مثل أجر من عمل به.'],
    ['أحبّ الأعمال إلى الله أدومها وإن قلّ', MT, 'القليل الدائم خيرٌ من الكثير المنقطع.'],
    ['خيركم من تعلّم القرآن وعلّمه', BK, 'تعلُّم القرآن وتعليمه من أفضل الأعمال.'],
    ['ليس الشديد بالصُّرَعة، إنما الشديد الذي يملك نفسه عند الغضب', MT, 'القوة الحقيقية ضبط النفس لا غلبة الناس.'],
    ['إياكم والظن، فإن الظن أكذب الحديث', MT, 'لا تبنِ أحكامك على الظنون، واحمل الناس على أحسن الوجوه.'],
    ['لا يدخل الجنة نمّام', MS, 'النميمة من الكبائر، فهي تفسد بين الناس.'],
    ['من يُرد الله به خيراً يفقّهه في الدين', MT, 'طلب العلم الشرعي علامة على إرادة الله الخير بعبده.'],
    ['لا تحقرنّ من المعروف شيئاً، ولو أن تلقى أخاك بوجهٍ طلق', MS, 'حتى البشاشة في وجه أخيك معروفٌ تؤجر عليه.'],
    ['اتقوا النار ولو بشقّ تمرة', MT, 'لا تستقلّ الصدقة اليسيرة، فقد تكون سبب نجاتك.'],
    ['إذا مات الإنسان انقطع عنه عمله إلا من ثلاث: صدقةٍ جارية، أو علمٍ يُنتفع به، أو ولدٍ صالحٍ يدعو له', MS, 'اترك أثراً يبقى أجره بعدك.'],
    ['الدنيا سجن المؤمن، وجنة الكافر', MS, 'المؤمن يصبر في الدنيا على الطاعة، وراحته الحقيقية في الآخرة.'],
    ['كلمتان خفيفتان على اللسان، ثقيلتان في الميزان، حبيبتان إلى الرحمن: سبحان الله وبحمده، سبحان الله العظيم', MT, 'ذكر يسير بأجر عظيم، فلا تغفل عنه.'],
    ['من صام رمضان إيماناً واحتساباً غُفر له ما تقدّم من ذنبه', MT, 'الإيمان والاحتساب يجعلان العبادة سبباً للمغفرة.'],
    ['عجباً لأمر المؤمن، إن أمره كلّه خير… إن أصابته سرّاء شكر فكان خيراً له، وإن أصابته ضرّاء صبر فكان خيراً له', MS, 'المؤمن رابح في كل حال: شاكرٌ في النعمة، صابرٌ في البلاء.'],
    ['إن الله لا ينظر إلى صوركم وأموالكم، ولكن ينظر إلى قلوبكم وأعمالكم', MS, 'العبرة بصلاح القلب والعمل، لا بالمظاهر.'],
    ['المؤمن القوي خيرٌ وأحبّ إلى الله من المؤمن الضعيف، وفي كلٍّ خير', MS, 'خذ بأسباب القوة في دينك ودنياك، واستعن بالله.'],
    ['يسّروا ولا تعسّروا، وبشّروا ولا تنفّروا', MT, 'التيسير والتبشير منهج الدعوة إلى الله.'],
    ['الحياء شعبةٌ من الإيمان', MT, 'الحياء خلقٌ يمنع صاحبه من القبيح، وهو من الإيمان.']
  ];
  T.ARBAOON = H;
  const st = () => (T.state.arbaoon = T.state.arbaoon || { learned: {}, start: T.dateKey() });
  /** حديث اليوم: أول حديث لم يُحفظ بعد */
  const todayIdx = () => { const s = st(); const i = H.findIndex((_, k) => !s.learned[k]); return i < 0 ? 0 : i; };

  /** اختبار الإكمال: بداية الحديث وثلاث تكملات */
  function quiz(k) {
    const words = H[k][0].split(' ');
    const cut = Math.max(2, Math.min(words.length - 2, Math.ceil(words.length / 2)));
    const head = words.slice(0, cut).join(' '), tail = words.slice(cut).join(' ');
    const others = [];
    for (let j = 1; others.length < 2 && j < H.length; j++) {
      const o = H[(k + j * 7) % H.length][0].split(' '); if (o.length < 4) continue;
      const t = o.slice(Math.ceil(o.length / 2)).join(' '); if (t !== tail) others.push(t);
    }
    const opts = [tail].concat(others).map((t, i) => ({ t, ok: i === 0 })).sort((a, b) => (a.t.length % 3) - (b.t.length % 3) || a.t.localeCompare(b.t));
    return { head, opts };
  }

  T.register('arbaoon', {
    title: 'أربعون من الصحيحين',
    render(p) {
      const s = st(), learned = Object.keys(s.learned).length;
      const k = p.k != null ? +p.k : todayIdx();
      const h = H[k];
      const done = !!s.learned[k];
      return '<div class="stack">' +
        '<div class="card"><div class="row between"><b>تقدّمك</b><b class="ab-n">' + AR(learned) + ' من ' + AR(H.length) + '</b></div><div class="ab-bar"><i style="width:' + (learned / H.length * 100).toFixed(1) + '%"></i></div></div>' +
        '<article class="dcard"><div class="row between"><span class="ab-tag">الحديث ' + AR(k + 1) + '</span><span class="small muted">' + esc(h[1]) + '</span></div>' +
        '<div class="dhikr" style="margin-top:8px">«' + esc(h[0]) + '»</div>' +
        '<div class="ab-fa"><b>الفائدة:</b> ' + esc(h[2]) + '</div>' +
        '<div class="foot"><div class="row"><button class="btn sm" id="abCopy">' + ic('copy') + ' نسخ</button>' + T.starBtn('arbaoon:' + k) + '</div><button class="btn sm soft" id="abShare">' + ic('share') + ' مشاركة</button></div></article>' +
        '<div class="row" style="gap:8px"><button class="btn grow" id="abPrev"' + (k <= 0 ? ' disabled' : '') + '>السابق</button><button class="btn primary grow" id="abQuiz">' + (done ? 'حفظتُه ✓ • اختبرني مجدداً' : 'اختبرني فيه') + '</button><button class="btn grow" id="abNext"' + (k >= H.length - 1 ? ' disabled' : '') + '>التالي</button></div>' +
        '<div class="card" style="padding:6px 14px"><div class="ab-list">' + H.map((x, i) => '<button class="ab-it' + (i === k ? ' on' : '') + (s.learned[i] ? ' ok' : '') + '" data-k="' + i + '">' + AR(i + 1) + '</button>').join('') + '</div></div>' +
        '<p class="small muted" style="margin:0;text-align:center">أحاديث من صحيحي البخاري ومسلم فقط • تعلّم حديثاً كل يوم</p>' +
        '</div>';
    },
    mount(root, p) {
      const k = p.k != null ? +p.k : todayIdx(), h = H[k];
      const go = (n) => { p.k = n; T.refresh(); window.scrollTo(0, 0); };
      $('#abPrev', root).onclick = () => go(k - 1);
      $('#abNext', root).onclick = () => go(k + 1);
      $('#abCopy', root).onclick = () => T.copy('«' + h[0] + '»\n' + h[1]);
      $('#abShare', root).onclick = () => T.shareImage('«' + h[0] + '»', h[1], 'أربعون من الصحيحين');
      root.addEventListener('click', (e) => {
        const it = e.target.closest('[data-k]'); if (it) { go(+it.dataset.k); return; }
        const fv = e.target.closest('[data-fav]'); if (fv) fv.classList.toggle('on', T.toggleFav({ k: fv.dataset.fav, type: 'hadith', title: 'أربعون من الصحيحين: ' + (k + 1), text: h[0], src: h[1] }));
      });
      $('#abQuiz', root).onclick = () => {
        const q = quiz(k);
        T.sheet('<p class="h2" style="margin:0 0 6px">أكمل الحديث</p><div class="dhikr" style="font-size:19px">«' + esc(q.head) + ' …»</div><div class="stack" style="gap:8px;margin-top:12px" id="abO">' +
          q.opts.map((o, i) => '<button class="btn block ab-opt" data-i="' + i + '" style="justify-content:flex-start;text-align:right;height:auto;padding:12px 14px;line-height:1.8">' + esc(o.t) + '</button>').join('') + '</div><div id="abR"></div>', (sh) => {
          $('#abO', sh).onclick = (e) => {
            const b = e.target.closest('[data-i]'); if (!b) return;
            const ok = q.opts[+b.dataset.i].ok;
            sh.querySelectorAll('.ab-opt').forEach((x, i) => { x.disabled = true; if (q.opts[i].ok) x.classList.add('right'); });
            if (!ok) b.classList.add('wrong');
            T.buzzTap();
            if (ok) { st().learned[k] = T.dateKey(); T.save(); }
            $('#abR', sh).innerHTML = '<p style="margin:12px 0 0;font-weight:700;color:' + (ok ? 'var(--green)' : 'var(--red,#B4533F)') + '">' + (ok ? 'أحسنت، حُفظ في تقدّمك' : 'راجعه وحاول مرة أخرى') + '</p>' +
              (ok && k < H.length - 1 ? '<button class="btn primary block" id="abGoN" style="margin-top:10px">الحديث التالي</button>' : '');
            const n = $('#abGoN', sh); if (n) n.onclick = () => { T.closeSheet(); go(k + 1); };
            if (ok) setTimeout(() => { if (T.current().name === 'arbaoon') { const c = document.querySelector('#abQuiz'); if (c) c.textContent = 'حفظتُه ✓ • اختبرني مجدداً'; } }, 50);
          };
        });
      };
    }
  });
})();
