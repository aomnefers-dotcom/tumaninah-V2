/* حلقات «قصص القرآن»: لكل حلقة سورة وآيات، ولكل مقطع من الآيات مشهد.
   sc: { رقم الآية التي يبدأ عندها المشهد: وصف المشهد أو اسم مشهد جاهز } */
(function () {
  'use strict';
  const s = (sky, g, ...p) => ({ sky, g, p });
  T.REEL_EPISODES_MORE = [
    // ———— نوح ————
    { id: 'nuh1', title: 'نوح عليه السلام', part: 'صناعة الفلك', s: 11, a1: 36, a2: 39,
      sc: { 36: s('dusk', 'plain', 'mist'), 37: s('gold', 'plain', 'arkFrame'), 39: s('storm', 'plain', 'arkFrame') } },
    { id: 'nuh2', title: 'نوح عليه السلام', part: 'الطوفان', s: 11, a1: 40, a2: 44,
      sc: { 40: s('storm', 'sea', 'rain', { t: 'ark', s: 0.8 }), 41: s('storm', 'sea', { t: 'ark', s: 0.9 }), 42: s('storm', 'bigsea', 'rain', { t: 'ark', s: 0.6, y: 900 }), 43: s('storm', 'bigsea', 'mountainTop', 'rain'), 44: s('dawn', 'sea', 'mountainTop', { t: 'ark', s: 0.45, y: 700, still: true }, 'beams') } },
    { id: 'nuh3', title: 'نوح عليه السلام', part: 'اهبط بسلام', s: 11, a1: 45, a2: 48,
      sc: { 45: s('dusk', 'sea', 'mountainTop', { t: 'ark', s: 0.45, y: 700, still: true }), 48: s('green', 'hills', 'sunrise', 'sprouts', 'birds') } },
    // ———— هود ————
    { id: 'hud', title: 'هود عليه السلام', part: 'الريح العقيم', s: 46, a1: 21, a2: 25,
      sc: { 21: s('gold', 'dunes', 'sun'), 22: s('dusk', 'dunes', 'ruins'), 24: s('dusk', 'dunes', 'cloudFront'), 25: s('dusk', 'dunes', 'ruins', 'sand') } },
    // ———— صالح ————
    { id: 'salih', title: 'صالح عليه السلام', part: 'ناقة الله', s: 54, a1: 23, a2: 31,
      sc: { 23: s('gold', 'plain', 'rockCity'), 27: s('dawn', 'plain', 'rockCity', { t: 'camels', n: 1, x: 520, s: 1.3 }), 28: s('day', 'plain', 'well'), 29: s('dusk', 'plain', 'rockCity'), 31: s('storm', 'plain', 'rockCity', 'chaff') } },
    // ———— إبراهيم ————
    { id: 'ibr_sky', title: 'إبراهيم عليه السلام', part: 'ملكوت السماوات', s: 6, a1: 75, a2: 79,
      sc: { 75: s('night', 'hills'), 76: s('holy', 'hills', { t: 'star', x: 760, y: 700 }), 77: s('night', 'hills', 'moonrise'), 78: s('dawn', 'hills', 'sunrise'), 79: s('gold', 'hills', 'sun', 'birds') } },
    { id: 'ibr_fire', title: 'إبراهيم عليه السلام', part: 'يا نار كوني برداً وسلاماً', s: 21, a1: 68, a2: 71,
      sc: { 68: s('dusk', 'plain', 'fire'), 69: s('holy', 'plain', { t: 'fire', cool: true }), 71: s('green', 'hills', 'olives', 'birds') } },
    { id: 'ibr_birds', title: 'إبراهيم عليه السلام', part: 'كيف تحيي الموتى', s: 2, a1: 260, a2: 260,
      sc: { 260: s('dawn', 'mountains', 'birdsMany') } },
    { id: 'ibr_dhabh', title: 'إبراهيم عليه السلام', part: 'وفديناه بذبح عظيم', s: 37, a1: 99, a2: 111,
      sc: { 99: s('dawn', 'dunes', 'sunrise'), 102: s('dusk', 'rocks'), 104: s('holy', 'rocks', 'light'), 107: s('holy', 'rocks', 'light', 'ram'), 108: s('gold', 'hills', 'sun', 'birds') } },
    { id: 'kaaba', title: 'إبراهيم وإسماعيل', part: 'رفع القواعد من البيت', s: 2, a1: 127, a2: 129,
      sc: { 127: s('gold', 'mountains', { t: 'kaaba', stage: 4 }), 128: s('dusk', 'mountains', { t: 'kaaba', full: true }), 129: s('night', 'mountains', { t: 'kaaba', full: true }, 'light') } },
    // ———— يوسف ————
    { id: 'yusuf1', title: 'يوسف عليه السلام', part: 'الرؤيا', s: 12, a1: 4, a2: 6,
      sc: { 4: s('night', 'hills', 'elevenStars'), 5: s('night', 'hills', { t: 'tent', lamp: true }) } },
    { id: 'yusuf2', title: 'يوسف عليه السلام', part: 'غيابة الجب', s: 12, a1: 8, a2: 18,
      sc: { 8: s('day', 'hills', 'sheep'), 11: s('gold', 'hills', { t: 'tent' }), 15: s('night', 'plain', 'wellDeep'), 16: s('night', 'hills', { t: 'tent', lamp: true }), 18: s('holy', 'hills', 'shirt') } },
    { id: 'yusuf3', title: 'يوسف عليه السلام', part: 'السيّارة', s: 12, a1: 19, a2: 21,
      sc: { 19: s('day', 'dunes', 'well', { t: 'camels', n: 3, x: 140 }), 20: s('gold', 'dunes', { t: 'camels', n: 4, x: 100 }), 21: s('gold', 'river', 'palms', 'city') } },
    { id: 'yusuf4', title: 'يوسف عليه السلام', part: 'رؤيا الملك', s: 12, a1: 43, a2: 49,
      sc: { 43: s('green', 'field', 'cows'), 44: s('night', 'plain', 'palace'), 46: s('gold', 'field', { t: 'wheat', mixed: true }), 47: s('gold', 'field', 'wheat'), 48: s('dusk', 'plain', { t: 'wheat', dry: true }), 49: s('green', 'field', 'vines') } },
    { id: 'yusuf5', title: 'يوسف عليه السلام', part: 'إني لأجد ريح يوسف', s: 12, a1: 93, a2: 98,
      sc: { 93: s('holy', 'plain', 'shirt'), 94: s('dusk', 'dunes', { t: 'camels', n: 4, x: 100 }, 'sand'), 95: s('night', 'hills', { t: 'tent', lamp: true }), 96: s('dawn', 'hills', 'sunrise', 'beams'), 97: s('gold', 'hills', { t: 'tent' }) } },
    { id: 'yusuf6', title: 'يوسف عليه السلام', part: 'هذا تأويل رؤياي', s: 12, a1: 99, a2: 101,
      sc: { 99: s('gold', 'river', 'palms', 'city'), 100: s('night', 'plain', 'columns'), 101: s('dusk', 'river', 'sunset', 'palms') } },
    // ———— موسى ————
    { id: 'musa1', title: 'موسى عليه السلام', part: 'في اليم', s: 28, a1: 7, a2: 13,
      sc: { 7: s('night', 'river', 'basket'), 8: s('dawn', 'river', 'palace', 'basket'), 10: s('dusk', 'river', 'palms'), 12: s('night', 'plain', 'lantern'), 13: s('dawn', 'plain', { t: 'tent', lamp: true }, 'sunrise') } },
    { id: 'musa2', title: 'موسى عليه السلام', part: 'إني آنست ناراً', s: 20, a1: 9, a2: 16,
      sc: { 9: s('night', 'mountains', 'valleyFire'), 11: s('holy', 'mountains', 'light'), 14: s('holy', 'mountains', 'light', 'beams') } },
    { id: 'musa3', title: 'موسى عليه السلام', part: 'العصا', s: 20, a1: 17, a2: 23,
      sc: { 17: s('dusk', 'hills', 'staff', 'sheep'), 19: s('dusk', 'hills', { t: 'staff', snake: true }), 21: s('dusk', 'hills', 'staff'), 22: s('holy', 'hills', 'light') } },
    { id: 'musa4', title: 'موسى عليه السلام', part: 'فانفلق البحر', s: 26, a1: 60, a2: 67,
      sc: { 60: s('dawn', 'shore', 'sunrise'), 61: s('dawn', 'shore', 'dust'), 63: s('dawn', 'plain', 'seaSplit'), 66: s('storm', 'bigsea'), 67: s('dawn', 'sea', 'sunrise') } },
    { id: 'musa5', title: 'موسى عليه السلام', part: 'ماء مدين', s: 28, a1: 22, a2: 24,
      sc: { 22: s('gold', 'dunes', 'footprints'), 23: s('day', 'plain', 'well', 'sheep'), 24: s('gold', 'plain', { t: 'tree', shade: true }) } },
    { id: 'khidr1', title: 'موسى والخضر', part: 'مجمع البحرين', s: 18, a1: 60, a2: 65,
      sc: { 60: s('dawn', 'plain', 'twoSeas'), 61: s('dawn', 'plain', 'twoSeas', 'fishJump'), 62: s('gold', 'shore', 'rock'), 64: s('gold', 'dunes', 'footprints'), 65: s('holy', 'shore', 'rock', 'light') } },
    { id: 'khidr2', title: 'موسى والخضر', part: 'تأويل ما لم تستطع عليه صبراً', s: 18, a1: 79, a2: 82,
      sc: { 79: s('dawn', 'sea', { t: 'boat', broken: true }), 80: s('green', 'hills', 'olives'), 82: s('dusk', 'plain', { t: 'wall', treasure: true }, 'city') } },
    // ———— الكهف وذو القرنين ————
    { id: 'kahf1', title: 'أصحاب الكهف', part: 'إذ أوى الفتية إلى الكهف', s: 18, a1: 9, a2: 16,
      sc: { 9: s('night', 'mountains', 'cave'), 10: s('night', 'plain', 'caveInside'), 11: s('holy', 'plain', 'caveInside', 'light'), 13: s('dawn', 'mountains', 'cave', 'sunrise'), 15: s('dusk', 'hills', 'city') } },
    { id: 'kahf2', title: 'أصحاب الكهف', part: 'وكلبهم باسط ذراعيه', s: 18, a1: 17, a2: 19,
      sc: { 17: s('dawn', 'plain', { t: 'caveInside', sun: true }), 18: s('night', 'plain', { t: 'caveInside', dog: true }), 19: s('dawn', 'hills', 'city') } },
    { id: 'dhq1', title: 'ذو القرنين', part: 'مغرب الشمس ومطلعها', s: 18, a1: 83, a2: 91,
      sc: { 83: s('gold', 'plain', 'footprints'), 86: s('dusk', 'sea', 'sunset'), 89: s('dawn', 'plain', 'sunrise') } },
    { id: 'dhq2', title: 'ذو القرنين', part: 'السدّ', s: 18, a1: 92, a2: 98,
      sc: { 92: s('dusk', 'plain', { t: 'ironWall', stage: 0 }), 95: s('dusk', 'plain', 'ironWall'), 96: s('night', 'plain', { t: 'ironWall', molten: true }), 97: s('dawn', 'plain', 'ironWall', 'sunrise') } },
    // ———— داود وسليمان ————
    { id: 'naml1', title: 'سليمان عليه السلام', part: 'وادي النمل', s: 27, a1: 17, a2: 19,
      sc: { 17: s('gold', 'hills', 'birdsMany', 'dust'), 18: s('day', 'plain', 'ants'), 19: s('gold', 'plain', 'ants', 'sun') } },
    { id: 'naml2', title: 'سليمان عليه السلام', part: 'الهدهد', s: 27, a1: 20, a2: 28,
      sc: { 20: s('day', 'hills', 'birdsMany'), 22: s('gold', 'plain', 'hoopoe'), 23: s('dawn', 'plain', 'city', 'sunrise'), 25: s('night', 'hills'), 27: s('day', 'hills', { t: 'hoopoe', letter: true }) } },
    { id: 'dawud', title: 'داود وسليمان', part: 'يا جبال أوّبي معه', s: 34, a1: 10, a2: 13,
      sc: { 10: s('dawn', 'mountains', 'birdsMany'), 11: s('night', 'plain', 'chain', 'light'), 12: s('dusk', 'plain', 'sand', 'spring'), 13: s('gold', 'plain', 'bowls', 'palace') } },
    // ———— أيوب وزكريا ومريم ————
    { id: 'ayyub', title: 'أيوب عليه السلام', part: 'إنا وجدناه صابراً', s: 38, a1: 41, a2: 44,
      sc: { 41: s('night', 'plain', 'mist'), 42: s('dawn', 'plain', 'spring'), 43: s('green', 'hills', 'olives', 'sun') } },
    { id: 'zakariya', title: 'زكريا عليه السلام', part: 'نداءً خفياً', s: 19, a1: 2, a2: 11,
      sc: { 2: s('night', 'plain', 'mihrab'), 7: s('night', 'plain', { t: 'mihrab', bright: true }), 10: s('dawn', 'hills', 'sunrise', 'birds') } },
    { id: 'maryam', title: 'مريم عليها السلام', part: 'جذع النخلة', s: 19, a1: 22, a2: 26,
      sc: { 22: s('dusk', 'dunes'), 23: s('dusk', 'dunes', 'bigPalm'), 24: s('dawn', 'dunes', 'bigPalm', 'stream'), 25: s('dawn', 'dunes', { t: 'bigPalm', dates: true }, 'stream'), 26: s('gold', 'dunes', 'bigPalm', 'stream') } },
    // ———— أصحاب الفيل ————
    { id: 'fil', title: 'أصحاب الفيل', part: 'طيراً أبابيل', s: 105, a1: 1, a2: 5,
      sc: { 1: s('gold', 'mountains', 'elephants'), 2: s('dusk', 'mountains', 'elephants'), 3: s('dusk', 'mountains', 'birdsMany'), 4: s('dusk', 'mountains', 'birdsMany', 'stones'), 5: s('gold', 'plain', 'chaff') } },
    // ———— لوط ————
    { id: 'lut', title: 'لوط عليه السلام', part: 'أليس الصبح بقريب', s: 11, a1: 81, a2: 83,
      sc: { 81: s('night', 'plain', 'moon', { t: 'city', lights: true }, 'footprints'), 82: s('storm', 'plain', 'ruins', 'stones'), 83: s('dawn', 'plain', 'ruins', 'sunrise') } },
    // ———— شعيب ————
    { id: 'shuayb1', title: 'شعيب عليه السلام', part: 'أوفوا المكيال والميزان', s: 11, a1: 84, a2: 90,
      sc: { 84: s('gold', 'dunes', 'city', 'palms'), 85: s('gold', 'plain', 'scales'), 87: s('dusk', 'plain', 'city'), 88: s('dawn', 'hills', 'sunrise', 'light'), 90: s('holy', 'hills', 'light', 'birds') } },
    { id: 'shuayb2', title: 'شعيب عليه السلام', part: 'كأن لم يغنوا فيها', s: 11, a1: 91, a2: 95,
      sc: { 91: s('dusk', 'plain', 'city'), 93: s('dusk', 'plain', 'city', 'cloudFront'), 94: s('storm', 'plain', 'ruins', 'chaff'), 95: s('dusk', 'dunes', 'ruins', 'sand') } },
    // ———— قارون ————
    { id: 'qarun', title: 'قارون', part: 'فخسفنا به وبداره الأرض', s: 28, a1: 76, a2: 82,
      sc: { 76: s('gold', 'plain', 'treasure'), 77: s('dawn', 'hills', 'sunrise', 'sprouts'), 78: s('gold', 'plain', 'palace', 'treasure'), 79: s('gold', 'plain', 'palace', 'camels'), 80: s('holy', 'hills', 'light'), 81: s('storm', 'plain', 'sink'), 82: s('dusk', 'plain', 'ruins', 'sand') } },
    // ———— طالوت وجالوت ————
    { id: 'talut', title: 'طالوت وجالوت', part: 'كم من فئة قليلة', s: 2, a1: 249, a2: 251,
      sc: { 249: s('day', 'river', 'banners'), 250: s('dusk', 'hills', { t: 'banners', col: '#9C7A4C' }, 'light'), 251: s('dawn', 'hills', 'sunrise', 'banners', 'birds') } },
    // ———— سليمان: الصرح ————
    { id: 'sarh', title: 'سليمان عليه السلام', part: 'الصرح الممرّد', s: 27, a1: 38, a2: 44,
      sc: { 38: s('gold', 'plain', 'palace'), 39: s('night', 'plain', 'moon', 'palace'), 40: s('holy', 'plain', 'throne'), 41: s('gold', 'plain', 'throne'), 43: s('dawn', 'plain', 'palace', 'sunrise'), 44: s('day', 'plain', 'glass') } },
    // ———— صاحب الجنتين ————
    { id: 'jannah1', title: 'صاحب الجنتين', part: 'كلتا الجنتين آتت أكلها', s: 18, a1: 32, a2: 36,
      sc: { 32: s('green', 'hills', 'vines', 'palms'), 33: s('green', 'river', 'palms', 'stream'), 34: s('gold', 'hills', 'vines', 'wheat'), 35: s('dusk', 'hills', 'vines', 'palms'), 36: s('dusk', 'hills', 'mist') } },
    { id: 'jannah2', title: 'صاحب الجنتين', part: 'فأصبح يقلّب كفيه', s: 18, a1: 37, a2: 44,
      sc: { 37: s('dawn', 'hills', 'sprouts', 'sunrise'), 39: s('green', 'hills', 'vines', 'palms', 'light'), 40: s('storm', 'hills', 'vines', 'rain'), 42: s('dusk', 'hills', 'withered'), 44: s('holy', 'hills', 'light', 'birds') } },
    // ———— أصحاب السبت ————
    { id: 'sabt', title: 'أصحاب السبت', part: 'القرية التي كانت حاضرة البحر', s: 7, a1: 163, a2: 166,
      sc: { 163: s('day', 'shore', 'city', 'fishJump'), 164: s('dusk', 'shore', 'city'), 165: s('storm', 'sea', 'rain', 'ruins'), 166: s('dusk', 'shore', 'ruins', 'mist') } },
    // ———— لقمان ————
    { id: 'luqman1', title: 'وصايا لقمان', part: 'لا تشرك بالله', s: 31, a1: 12, a2: 15,
      sc: { 12: s('gold', 'hills', 'tree', 'birds'), 13: s('night', 'hills', { t: 'star', x: 540, y: 600 }), 14: s('dawn', 'hills', 'olives', 'sunrise'), 15: s('green', 'hills', 'footprints', 'light') } },
    { id: 'luqman2', title: 'وصايا لقمان', part: 'مثقال حبة من خردل', s: 31, a1: 16, a2: 19,
      sc: { 16: s('night', 'mountains', 'seed'), 17: s('dawn', 'hills', 'sunrise', 'light'), 18: s('gold', 'plain', 'footprints'), 19: s('dusk', 'hills', 'tree', 'birds') } }
  ];
})();
