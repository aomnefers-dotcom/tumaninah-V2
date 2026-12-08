/* صلاة الاستخارة: خطواتها ودعاؤها من صحيح البخاري (1162)، مع موضع لكتابة الحاجة داخل الدعاء */
(function () {
  'use strict';
  const { $, esc } = T;

  const SOURCE = 'صحيح البخاري 1162، عن جابر بن عبد الله رضي الله عنهما';
  const INTRO = 'كان رسول الله ﷺ يعلّمنا الاستخارة في الأمور كلها كما يعلّمنا السورة من القرآن، يقول: «إذا همّ أحدكم بالأمر فليركع ركعتين من غير الفريضة، ثم ليقل…»';
  const STEPS = [
    ['إذا هممت بأمر', 'الاستخارة تكون في الأمر المباح الذي تهمّ به وتتردد فيه، كالسفر والعمل والزواج والشراء.'],
    ['صلِّ ركعتين', 'توضأ وصلِّ ركعتين من غير الفريضة، واقرأ فيهما بعد الفاتحة ما تيسّر لك.'],
    ['ادعُ بدعاء الاستخارة', 'بعد الركعتين ادعُ بالدعاء الوارد، وسمِّ حاجتك عند قولك «هذا الأمر».'],
    ['امضِ متوكلاً على الله', 'ثم امضِ فيما عزمت عليه، فإن كان خيراً يسّره الله لك، وإن كان شراً صرفه عنك. ولم يرد في الحديث اشتراط رؤيا في المنام.']
  ];
  const P1 = 'اللَّهُمَّ إِنِّي أَسْتَخِيرُكَ بِعِلْمِكَ، وَأَسْتَقْدِرُكَ بِقُدْرَتِكَ، وَأَسْأَلُكَ مِنْ فَضْلِكَ الْعَظِيمِ، فَإِنَّكَ تَقْدِرُ وَلَا أَقْدِرُ، وَتَعْلَمُ وَلَا أَعْلَمُ، وَأَنْتَ عَلَّامُ الْغُيُوبِ. اللَّهُمَّ إِنْ كُنْتَ تَعْلَمُ أَنَّ هَذَا الْأَمْرَ';
  const P2 = 'خَيْرٌ لِي فِي دِينِي وَمَعَاشِي وَعَاقِبَةِ أَمْرِي، فَاقْدُرْهُ لِي، وَيَسِّرْهُ لِي، ثُمَّ بَارِكْ لِي فِيهِ. وَإِنْ كُنْتَ تَعْلَمُ أَنَّ هَذَا الْأَمْرَ';
  const P3 = 'شَرٌّ لِي فِي دِينِي وَمَعَاشِي وَعَاقِبَةِ أَمْرِي، فَاصْرِفْهُ عَنِّي، وَاصْرِفْنِي عَنْهُ، وَاقْدُرْ لِيَ الْخَيْرَ حَيْثُ كَانَ، ثُمَّ أَرْضِنِي بِهِ.';
  const NOTE = 'وفي رواية: «عاجل أمري وآجله» بدل «ديني ومعاشي وعاقبة أمري».';

  const need = () => (T.state.istikhara || {}).need || '';
  const needHtml = () => {
    const n = need().trim();
    return n ? ' <span class="ist-need">' + esc(n) + '</span> ' : ' <span class="ist-need empty">وتسمّي حاجتك هنا</span> ';
  };
  const plain = () => {
    const n = need().trim(), ins = n ? ' ' + n + ' ' : ' ';
    return P1 + ins + P2 + ins + P3 + '\n\n' + SOURCE;
  };

  T.register('istikhara', {
    title: 'صلاة الاستخارة',
    sub: 'من صحيح البخاري',
    render() {
      return '<div class="stack">' +
        '<article class="card ist-intro"><p>' + esc(INTRO) + '</p><div class="small muted">' + esc(SOURCE) + '</div></article>' +
        '<div class="card list ist-steps">' + STEPS.map((s, i) =>
          '<div class="item"><span class="ist-num">' + (i + 1).toLocaleString('ar-EG') + '</span><span class="grow"><b>' + esc(s[0]) + '</b><br><span class="small muted">' + esc(s[1]) + '</span></span></div>').join('') + '</div>' +
        '<div class="field"><label for="istNeed">حاجتك (اختياري)</label>' +
          '<input class="input" id="istNeed" type="text" maxlength="80" placeholder="مثال: السفر إلى بغداد للعمل" value="' + esc(need()) + '"></div>' +
        '<article class="dcard ist-dua"><div class="lbl">دعاء الاستخارة</div>' +
          '<div class="dhikr ink" id="istDua">' + esc(P1) + needHtml() + esc(P2) + needHtml() + esc(P3) + '</div>' +
          '<div class="source">' + esc(SOURCE) + '</div>' +
          '<div class="small muted" style="margin-top:6px">' + esc(NOTE) + '</div>' +
          '<div class="foot"><div class="row"><button class="btn sm" id="istCopy">' + T.ICONS.copy.replace('<svg', '<svg width="16" height="16"') + ' نسخ</button></div></div>' +
        '</article></div>';
    },
    mount(root) {
      const inp = $('#istNeed', root), dua = $('#istDua', root);
      inp.addEventListener('input', () => {
        T.state.istikhara = { need: inp.value };
        T.save();
        dua.innerHTML = esc(P1) + needHtml() + esc(P2) + needHtml() + esc(P3);
      });
      $('#istCopy', root).addEventListener('click', () => {
        T.copy(plain());
      });
    }
  });
})();
