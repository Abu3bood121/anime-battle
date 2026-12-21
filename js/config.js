/* Anime Battle: قوة الأساطير — game data & constants */
window.AB = window.AB || {};
(function (AB) {
  AB.VERSION = '1.0.0';
  AB.DEVELOPER = 'Abu3bood';
  AB.W = 1280;
  AB.H = 720;
  AB.FLOOR = 650;
  AB.FS = 1.22; // fighter display & hitbox scale
  AB.LEFT = 70;
  AB.RIGHT = 1210;
  AB.FONT = '"Segoe UI", Tahoma, "Noto Sans Arabic", "Geeza Pro", Arial, sans-serif';

  AB.ELEMENTS = {
    fire:      { color: 0xff6a1a, light: 0xffe08a, dark: 0xa01800 },
    lightning: { color: 0x66e0ff, light: 0xffffff, dark: 0x1f4fd0 },
    dark:      { color: 0xa040ff, light: 0xe0b0ff, dark: 0x2a0050 },
    ice:       { color: 0x8fe3ff, light: 0xf0fdff, dark: 0x1f6fa8 },
    dragon:    { color: 0x34f5a0, light: 0xd2ffe8, dark: 0x0b6a46 },
    wind:      { color: 0xa8ffe0, light: 0xffffff, dark: 0x2a9c84 },
    light:     { color: 0xfff0a0, light: 0xffffff, dark: 0xc8981e },
    cosmic:    { color: 0xff5ef0, light: 0xffd6fb, dark: 0x5a18b0 },
    water:     { color: 0x2fa8ff, light: 0xd2f4ff, dark: 0x0a3a8a }
  };

  // Difficulty profiles for the AI (index 0..3)
  AB.DIFFICULTY = [
    { id: 'easy',   name: { ar: 'سهل', en: 'Easy' },      react: 0.42, aggr: 0.32, block: 0.15, special: 0.10, combo: 1, mash: 3.5, parry: 0.0,  dmg: 0.8,  ult: 0.25 },
    { id: 'normal', name: { ar: 'عادي', en: 'Normal' },   react: 0.27, aggr: 0.50, block: 0.38, special: 0.22, combo: 2, mash: 6,   parry: 0.05, dmg: 1.0,  ult: 0.5 },
    { id: 'hard',   name: { ar: 'صعب', en: 'Hard' },      react: 0.16, aggr: 0.65, block: 0.62, special: 0.36, combo: 3, mash: 9,   parry: 0.15, dmg: 1.1,  ult: 0.8 },
    { id: 'legend', name: { ar: 'أسطوري', en: 'Legend' }, react: 0.08, aggr: 0.80, block: 0.82, special: 0.50, combo: 3, mash: 12,  parry: 0.32, dmg: 1.25, ult: 1.0 }
  ];

  // ---------- Characters ----------
  // special inputs: 0 neutral, 1 forward, 2 down, 3 up, 4 back
  AB.CHARS = [
    {
      id: 'akira', elem: 'fire', hair: 'spiky', extra: 'gi',
      name: { ar: 'أحمد', en: 'Ahmed' }, title: { ar: 'قوة النار', en: 'Power of Fire' },
      bio: { ar: 'محارب شاب تشتعل روحه بنار لا تنطفئ.', en: 'A young warrior whose spirit burns with an undying flame.' },
      stats: { power: 1.12, speed: 1.0, defense: 1.0, ki: 1.0 },
      palettes: [
        { skin: 0xf7cba6, hair: 0xd8261b, hair2: 0xff8a2a, top: 0xff7a1a, top2: 0xb83a08, pants: 0x262a48, belt: 0x141414, boots: 0x3a2622, glove: 0xf2f2f2, eye: 0xff8a1a, trim: 0xffd166 },
        { skin: 0xf7cba6, hair: 0x1a1a1a, hair2: 0x5a1a10, top: 0xffffff, top2: 0xc8c8d8, pants: 0x9c1a1a, belt: 0x111111, boots: 0x222222, glove: 0xd02020, eye: 0xff5a1a, trim: 0xd02020 },
        { skin: 0xd9a17c, hair: 0xff4fa0, hair2: 0xffb0d0, top: 0x1c1c2c, top2: 0x0c0c14, pants: 0xff6a1a, belt: 0xffd166, boots: 0x1c1c2c, glove: 0xffd166, eye: 0xffd166, trim: 0xff6a1a }
      ],
      tHair: [0xffd23a, 0xfff7d0],
      tNames: [{ ar: 'الشعلة المتوهجة', en: 'Blazing Form' }, { ar: 'إله الشمس', en: 'Solar God' }],
      specials: [
        { type: 'ball',   name: { ar: 'كرة اللهب', en: 'Fireball' },          cost: 12, dmg: 70, speed: 720, size: 22 },
        { type: 'rush',   name: { ar: 'اندفاع اللهب', en: 'Flame Rush' },     cost: 18, dmg: 26, hits: 4 },
        { type: 'trap',   name: { ar: 'عمود النار', en: 'Fire Pillar' },      cost: 20, dmg: 95 },
        { type: 'rising', name: { ar: 'صعود العنقاء', en: 'Rising Phoenix' }, cost: 16, dmg: 90 },
        { type: 'burst',  name: { ar: 'انفجار الجحيم', en: 'Inferno Burst' }, cost: 25, dmg: 110 }
      ],
      ult: { type: 'megabeam', name: { ar: 'مدفع تنين الشمس', en: 'Sun Dragon Cannon' }, dmg: 300 }
    },
    {
      id: 'raiden', elem: 'lightning', hair: 'swept', extra: 'jacket',
      name: { ar: 'عبدالله', en: 'Abdullah' }, title: { ar: 'قوة البرق', en: 'Power of Lightning' },
      bio: { ar: 'أسرع مقاتل في العالم، يتحرك كوميض البرق.', en: 'The fastest fighter alive, moving like a flash of lightning.' },
      stats: { power: 0.95, speed: 1.22, defense: 0.92, ki: 1.08 },
      palettes: [
        { skin: 0xf3c9a5, hair: 0xffe14a, hair2: 0xfff6b0, top: 0x2a4fd0, top2: 0x16246e, pants: 0x1a1d2b, belt: 0xffe14a, boots: 0x101320, glove: 0x1a1d2b, eye: 0x66e0ff, trim: 0x66e0ff },
        { skin: 0xf3c9a5, hair: 0xf0f0ff, hair2: 0x9fdcff, top: 0x101010, top2: 0x050505, pants: 0x3a3a46, belt: 0x66e0ff, boots: 0x1a1a1a, glove: 0x66e0ff, eye: 0xffe14a, trim: 0xffe14a },
        { skin: 0xc68e6a, hair: 0x6a3cff, hair2: 0xb8a0ff, top: 0xffe14a, top2: 0xc8a000, pants: 0x2a2060, belt: 0x111111, boots: 0x2a2060, glove: 0xffffff, eye: 0xb8a0ff, trim: 0xffffff }
      ],
      tHair: [0x9ff2ff, 0xffffff],
      tNames: [{ ar: 'العاصفة الرعدية', en: 'Thunderstorm Form' }, { ar: 'ملك الرعد', en: 'Thunder King' }],
      specials: [
        { type: 'ball',   name: { ar: 'طلقة الرعد', en: 'Thunder Shot' },   cost: 10, dmg: 55, speed: 1100, size: 16 },
        { type: 'blink',  name: { ar: 'خطوة الوميض', en: 'Flash Step' },    cost: 15, dmg: 75 },
        { type: 'trap',   name: { ar: 'عمود البرق', en: 'Lightning Pillar' }, cost: 18, dmg: 85, fast: true },
        { type: 'rising', name: { ar: 'صعود الفولت', en: 'Volt Rising' },   cost: 15, dmg: 80 },
        { type: 'beam',   name: { ar: 'شعاع السلسلة', en: 'Chain Beam' },   cost: 30, dmg: 150 }
      ],
      ult: { type: 'storm', name: { ar: 'ألف صاعقة', en: 'Thousand Thunders' }, dmg: 290 }
    },
    {
      id: 'kairo', elem: 'dark', hair: 'longdark', extra: 'cape',
      name: { ar: 'يوسف', en: 'Yousef' }, title: { ar: 'قوة الظلام', en: 'Power of Darkness' },
      bio: { ar: 'سيد الظلال الذي اختار القوة على الرحمة.', en: 'Lord of shadows who chose power over mercy.' },
      stats: { power: 1.2, speed: 0.92, defense: 1.05, ki: 0.95 },
      palettes: [
        { skin: 0xe8c3a8, hair: 0x15121f, hair2: 0x6a2cb0, top: 0x2b1640, top2: 0x140a20, pants: 0x0f0c18, belt: 0xa040ff, boots: 0x0b0a10, glove: 0x2b1640, eye: 0xc060ff, trim: 0xa040ff, cape: 0x1a0d2a, cape2: 0x7a1a3a },
        { skin: 0xe8c3a8, hair: 0xe8e8f0, hair2: 0x8080a0, top: 0x5a0c18, top2: 0x2a050a, pants: 0x141414, belt: 0xffffff, boots: 0x111111, glove: 0x141414, eye: 0xff3040, trim: 0xff3040, cape: 0x120808, cape2: 0xff3040 },
        { skin: 0xb8866a, hair: 0x0a2a2a, hair2: 0x20b0a0, top: 0x0e2a30, top2: 0x061418, pants: 0x081014, belt: 0x20e0c0, boots: 0x081014, glove: 0x0e2a30, eye: 0x20e0c0, trim: 0x20e0c0, cape: 0x061418, cape2: 0x20e0c0 }
      ],
      tHair: [0xb04aff, 0xffffff],
      tNames: [{ ar: 'الظل المطلق', en: 'Absolute Shadow' }, { ar: 'ملك الهاوية', en: 'Abyss King' }],
      specials: [
        { type: 'ball',  name: { ar: 'كرة الظل', en: 'Shadow Orb' },      cost: 12, dmg: 80, speed: 460, size: 26, homing: true },
        { type: 'beam',  name: { ar: 'شعاع العدم', en: 'Void Beam' },     cost: 30, dmg: 165 },
        { type: 'trap',  name: { ar: 'حفرة الهاوية', en: 'Abyss Pit' },   cost: 20, dmg: 100 },
        { type: 'blink', name: { ar: 'خطوة الظل', en: 'Shade Step' },     cost: 15, dmg: 80 },
        { type: 'burst', name: { ar: 'انفجار مظلم', en: 'Dark Burst' },   cost: 25, dmg: 120 }
      ],
      ult: { type: 'nova', name: { ar: 'فناء الكسوف', en: 'Eclipse Annihilation' }, dmg: 320 }
    },
    {
      id: 'zero', elem: 'ice', hair: 'neat', extra: 'coat',
      name: { ar: 'محمد', en: 'Mohammed' }, title: { ar: 'قوة الجليد', en: 'Power of Ice' },
      bio: { ar: 'هادئ كالثلج، يجمّد خصومه قبل أن يرمشوا.', en: 'Calm as snow, he freezes foes before they blink.' },
      stats: { power: 1.0, speed: 0.98, defense: 1.15, ki: 1.0 },
      palettes: [
        { skin: 0xf6d8c4, hair: 0xe9f6ff, hair2: 0x8fd6ff, top: 0x2a6fb8, top2: 0x163c6a, pants: 0xe6eef6, belt: 0x8fe3ff, boots: 0x1a2a40, glove: 0xe6eef6, eye: 0x8fe3ff, trim: 0xe9f6ff, coat: 0xdde9f4, coat2: 0x8fb0d0 },
        { skin: 0xf6d8c4, hair: 0x2a3a6a, hair2: 0x5a8aff, top: 0xffffff, top2: 0xc0d0e0, pants: 0x1a2a40, belt: 0x5a8aff, boots: 0x0f1828, glove: 0x5a8aff, eye: 0x5a8aff, trim: 0x5a8aff, coat: 0x1a2a40, coat2: 0x0b1424 },
        { skin: 0xcfa082, hair: 0xd0f0ff, hair2: 0xffffff, top: 0x6a1a6a, top2: 0x3a0a3a, pants: 0xd0f0ff, belt: 0xff9ae8, boots: 0x3a0a3a, glove: 0xffffff, eye: 0xff9ae8, trim: 0xff9ae8, coat: 0xf6e6ff, coat2: 0xb090c0 }
      ],
      tHair: [0x9fefff, 0xffffff],
      tNames: [{ ar: 'الصقيع الأبدي', en: 'Eternal Frost' }, { ar: 'إمبراطور الجليد', en: 'Ice Emperor' }],
      specials: [
        { type: 'spread', name: { ar: 'شظايا الجليد', en: 'Ice Shards' },        cost: 14, dmg: 40, speed: 780, size: 13 },
        { type: 'wave',   name: { ar: 'موجة الصقيع', en: 'Frost Wave' },          cost: 14, dmg: 75 },
        { type: 'trap',   name: { ar: 'رمح الجليد', en: 'Glacier Spike' },        cost: 20, dmg: 95 },
        { type: 'rising', name: { ar: 'لكمة التجمد', en: 'Frozen Uppercut' },     cost: 15, dmg: 80 },
        { type: 'beam',   name: { ar: 'الشعاع المطلق', en: 'Absolute Beam' },     cost: 30, dmg: 155 }
      ],
      ult: { type: 'storm', name: { ar: 'الصفر المطلق', en: 'Absolute Zero' }, dmg: 290 }
    },
    {
      id: 'ryu', elem: 'dragon', hair: 'dragon', extra: 'horns',
      name: { ar: 'علي', en: 'Ali' }, title: { ar: 'قوة التنين', en: 'Power of the Dragon' },
      bio: { ar: 'وريث روح التنين القديم وحارس المعبد.', en: 'Heir of the ancient dragon spirit and temple guardian.' },
      stats: { power: 1.15, speed: 1.0, defense: 1.1, ki: 0.92 },
      palettes: [
        { skin: 0xeec09a, hair: 0x0f6b52, hair2: 0x34f5a0, top: 0xf2e8d0, top2: 0xb8a888, pants: 0x0f3a30, belt: 0xd4a017, boots: 0x1a1410, glove: 0xd4a017, eye: 0xffd23a, trim: 0x34f5a0, horn: 0xf4ecd8 },
        { skin: 0xeec09a, hair: 0x8a1a1a, hair2: 0xff6040, top: 0x1a1a1a, top2: 0x050505, pants: 0x8a1a1a, belt: 0xd4a017, boots: 0x111111, glove: 0xd4a017, eye: 0xff6040, trim: 0xff6040, horn: 0x2a2a2a },
        { skin: 0xb07a58, hair: 0xe0b020, hair2: 0xfff0a0, top: 0x103060, top2: 0x081830, pants: 0xe0b020, belt: 0xffffff, boots: 0x081830, glove: 0xffffff, eye: 0x60c0ff, trim: 0xe0b020, horn: 0xffffff }
      ],
      tHair: [0x9effd2, 0xffe680],
      tNames: [{ ar: 'روح التنين', en: 'Dragon Spirit' }, { ar: 'التنين السماوي', en: 'Celestial Dragon' }],
      specials: [
        { type: 'ball',   name: { ar: 'قبضة التنين', en: 'Dragon Fist' },     cost: 14, dmg: 85, speed: 640, size: 28 },
        { type: 'rush',   name: { ar: 'اندفاع التنين', en: 'Dragon Rush' },   cost: 18, dmg: 28, hits: 4 },
        { type: 'dive',   name: { ar: 'انقضاض التنين', en: 'Dragon Dive' },   cost: 15, dmg: 90 },
        { type: 'rising', name: { ar: 'صعود التنين', en: 'Dragon Ascension' }, cost: 16, dmg: 95 },
        { type: 'beam',   name: { ar: 'زئير التنين', en: 'Dragon Roar' },     cost: 30, dmg: 160 }
      ],
      ult: { type: 'megabeam', name: { ar: 'التنين السماوي', en: 'Heavenly Dragon' }, dmg: 310, dragon: true }
    },
    {
      id: 'sora', elem: 'wind', hair: 'wind', extra: 'scarf',
      name: { ar: 'سلطان', en: 'Sultan' }, title: { ar: 'قوة الرياح', en: 'Power of Wind' },
      bio: { ar: 'روح حرة تركب العواصف وتقاتل بخفة الريشة.', en: 'A free spirit who rides storms and fights light as a feather.' },
      stats: { power: 0.92, speed: 1.18, defense: 0.95, ki: 1.12 },
      palettes: [
        { skin: 0xf6d0b0, hair: 0x4ad0b0, hair2: 0xb0fff0, top: 0xf4f4f4, top2: 0xb8c8c8, pants: 0x2a6a70, belt: 0x2a6a70, boots: 0x6a4a30, glove: 0x6a4a30, eye: 0x4ad0b0, trim: 0xff8a5a, scarf: 0xff8a5a, scarf2: 0xc0502a },
        { skin: 0xf6d0b0, hair: 0x6a4a30, hair2: 0xc09060, top: 0x2a6a70, top2: 0x143a40, pants: 0xe0d8c0, belt: 0xffffff, boots: 0x3a2a20, glove: 0xffffff, eye: 0x7affd0, trim: 0x7affd0, scarf: 0x7affd0, scarf2: 0x2aa080 },
        { skin: 0xc89070, hair: 0xffffff, hair2: 0xa0e0ff, top: 0x3a2a70, top2: 0x1c1440, pants: 0x1c1440, belt: 0xffd060, boots: 0x111111, glove: 0xffd060, eye: 0xffd060, trim: 0xffd060, scarf: 0xffd060, scarf2: 0xc09020 }
      ],
      tHair: [0xd0fff4, 0xffffff],
      tNames: [{ ar: 'روح الإعصار', en: 'Cyclone Spirit' }, { ar: 'سيد السماء', en: 'Sky Sovereign' }],
      specials: [
        { type: 'spread', name: { ar: 'نصل الريح', en: 'Wind Blade' },       cost: 12, dmg: 38, speed: 900, size: 14 },
        { type: 'rush',   name: { ar: 'اندفاع العاصفة', en: 'Gale Rush' },   cost: 16, dmg: 22, hits: 5 },
        { type: 'trap',   name: { ar: 'الإعصار', en: 'Tornado' },            cost: 20, dmg: 90, tornado: true },
        { type: 'rising', name: { ar: 'لكمة السماء', en: 'Sky Uppercut' },   cost: 14, dmg: 75 },
        { type: 'burst',  name: { ar: 'انفجار الزوبعة', en: 'Cyclone Burst' }, cost: 24, dmg: 105 }
      ],
      ult: { type: 'storm', name: { ar: 'عاصفة السماء', en: "Heaven's Storm" }, dmg: 280 }
    },
    {
      id: 'luna', elem: 'light', hair: 'long', extra: 'skirt',
      name: { ar: 'زينب', en: 'Zainab' }, title: { ar: 'قوة الضوء', en: 'Power of Light' },
      bio: { ar: 'حارسة النور، يشفي ضوؤها الحلفاء ويحرق الظلام.', en: 'Guardian of light whose radiance burns away darkness.' },
      stats: { power: 1.0, speed: 1.08, defense: 0.98, ki: 1.15 },
      palettes: [
        { skin: 0xfadcc8, hair: 0xfff0b0, hair2: 0xffffff, top: 0xffffff, top2: 0xd8d0e8, pants: 0x3a4ab0, belt: 0xf0c040, boots: 0xffffff, glove: 0xffffff, eye: 0x5a8aff, trim: 0xf0c040, skirt: 0x3a4ab0, skirt2: 0x1c2670 },
        { skin: 0xfadcc8, hair: 0xff8ac0, hair2: 0xffd0e8, top: 0x2a1a40, top2: 0x140a24, pants: 0xffffff, belt: 0xff8ac0, boots: 0x2a1a40, glove: 0xff8ac0, eye: 0xff8ac0, trim: 0xff8ac0, skirt: 0x2a1a40, skirt2: 0x140a24 },
        { skin: 0xc89478, hair: 0x2a1a10, hair2: 0x8a5a30, top: 0xf0c040, top2: 0xb08020, pants: 0xffffff, belt: 0xffffff, boots: 0xb08020, glove: 0xffffff, eye: 0xf0c040, trim: 0xffffff, skirt: 0xffffff, skirt2: 0xd0c8b0 }
      ],
      tHair: [0xfff8e0, 0xffffff],
      tNames: [{ ar: 'النور المقدس', en: 'Holy Radiance' }, { ar: 'إلهة الفجر', en: 'Dawn Goddess' }],
      specials: [
        { type: 'ball',  name: { ar: 'سهم الضوء', en: 'Light Arrow' },       cost: 10, dmg: 55, speed: 1200, size: 14, arrow: true },
        { type: 'rain',  name: { ar: 'المطر المقدس', en: 'Holy Rain' },      cost: 22, dmg: 30, count: 6 },
        { type: 'beam',  name: { ar: 'الشعاع المشع', en: 'Radiant Beam' },   cost: 30, dmg: 150 },
        { type: 'blink', name: { ar: 'خطوة النور', en: 'Light Step' },       cost: 15, dmg: 70 },
        { type: 'burst', name: { ar: 'ملاذ الضوء', en: 'Sanctuary Burst' },  cost: 24, dmg: 100 }
      ],
      ult: { type: 'storm', name: { ar: 'حكم النور', en: 'Judgment of Light' }, dmg: 290 }
    },
    {
      id: 'omega', elem: 'cosmic', hair: 'crown', extra: 'armor',
      name: { ar: 'هيثم', en: 'Haitham' }, title: { ar: 'قوة الطاقة الإيجابية', en: 'Power of Positive Energy' },
      bio: { ar: 'سيد الطاقة الإيجابية، يحوّل كل شعور بالأمل إلى قوة لا تُقهر.', en: 'Master of positive energy, he turns every spark of hope into unstoppable power.' },
      stats: { power: 1.22, speed: 1.05, defense: 1.12, ki: 1.1 },
      palettes: [
        { skin: 0xd8c0f0, hair: 0x8a3cff, hair2: 0xff8af0, top: 0x1a1040, top2: 0x0a0620, pants: 0x241650, belt: 0xff5ef0, boots: 0x0a0620, glove: 0xff5ef0, eye: 0xffffff, trim: 0xffd0ff, armor: 0xb0a0e0, armor2: 0x5a4a90 },
        { skin: 0xd8c0f0, hair: 0xffffff, hair2: 0x9ad0ff, top: 0x0a2040, top2: 0x041020, pants: 0x0a2040, belt: 0x9ad0ff, boots: 0x041020, glove: 0x9ad0ff, eye: 0x9ad0ff, trim: 0x9ad0ff, armor: 0xd0e0f0, armor2: 0x6080a0 },
        { skin: 0xa080c0, hair: 0xff3a3a, hair2: 0xffb04a, top: 0x200808, top2: 0x100404, pants: 0x401010, belt: 0xffb04a, boots: 0x100404, glove: 0xffb04a, eye: 0xffb04a, trim: 0xffb04a, armor: 0xe0c070, armor2: 0x907020 }
      ],
      tHair: [0xff9af8, 0xffffff],
      tNames: [{ ar: 'النجم المستعر', en: 'Nova Form' }, { ar: 'كيان الطاقة الإيجابية', en: 'Positive Entity' }],
      specials: [
        { type: 'ball',  name: { ar: 'كرة النجوم', en: 'Star Ball' },        cost: 14, dmg: 90, speed: 600, size: 30 },
        { type: 'rain',  name: { ar: 'مطر الطاقة الإيجابية', en: 'Positive Rain' },    cost: 22, dmg: 32, count: 6 },
        { type: 'beam',  name: { ar: 'شعاع المجرة', en: 'Galaxy Beam' },     cost: 30, dmg: 170 },
        { type: 'blink', name: { ar: 'الالتواء', en: 'Warp' },               cost: 15, dmg: 85 },
        { type: 'burst', name: { ar: 'المستعر الأعظم', en: 'Supernova' },    cost: 26, dmg: 125 }
      ],
      ult: { type: 'nova', name: { ar: 'الانفجار العظيم', en: 'Big Bang' }, dmg: 330 }
    }
    ,{
      id: 'rahaf', elem: 'water', hair: 'twin', extra: 'skirt',
      name: { ar: 'رهف', en: 'Rahaf' }, title: { ar: 'قوة الماء', en: 'Power of Water' },
      bio: { ar: 'فتاة هادئة كالبحر وقوية كأمواجه، تحمي أصدقاءها بقوة المحيط.', en: 'Calm as the sea and strong as its waves, she protects her friends with the power of the ocean.' },
      stats: { power: 0.98, speed: 1.14, defense: 1.0, ki: 1.12 },
      palettes: [
        { skin: 0xfadcc8, hair: 0x1e2a6a, hair2: 0x3a7ad0, top: 0x1fa3c8, top2: 0x0f5f80, pants: 0xf4f4ff, belt: 0xffffff, boots: 0x1a5a9a, glove: 0xffffff, eye: 0x40d0ff, trim: 0xffffff, skirt: 0x1a5a9a, skirt2: 0x0c3a6a },
        { skin: 0xfadcc8, hair: 0x6a3a20, hair2: 0xb07040, top: 0xffffff, top2: 0xc8d8e8, pants: 0x1fa3c8, belt: 0x1fa3c8, boots: 0xffffff, glove: 0x1fa3c8, eye: 0x1fa3c8, trim: 0x1fa3c8, skirt: 0x1fa3c8, skirt2: 0x0f5f80 },
        { skin: 0xc89478, hair: 0x101018, hair2: 0x3a3a5a, top: 0x7a3ad0, top2: 0x4a1a90, pants: 0x101018, belt: 0x7fe8ff, boots: 0x101018, glove: 0x7fe8ff, eye: 0x7fe8ff, trim: 0x7fe8ff, skirt: 0x101018, skirt2: 0x05050a }
      ],
      tHair: [0x7fe8ff, 0xffffff],
      tNames: [{ ar: 'روح المحيط', en: 'Ocean Spirit' }, { ar: 'ملكة البحار', en: 'Queen of the Seas' }],
      specials: [
        { type: 'ball',   name: { ar: 'كرة الماء', en: 'Water Orb' },          cost: 11, dmg: 62, speed: 820, size: 22 },
        { type: 'wave',   name: { ar: 'موجة المد', en: 'Tidal Wave' },          cost: 14, dmg: 78 },
        { type: 'trap',   name: { ar: 'النافورة', en: 'Geyser' },               cost: 18, dmg: 90 },
        { type: 'rising', name: { ar: 'الدوامة الصاعدة', en: 'Rising Whirlpool' }, cost: 15, dmg: 80 },
        { type: 'beam',   name: { ar: 'شعاع المحيط', en: 'Ocean Beam' },        cost: 30, dmg: 155 }
      ],
      ult: { type: 'storm', name: { ar: 'الطوفان العظيم', en: 'Great Flood' }, dmg: 290 }
    }
  ];
  AB.CHAR = {};
  AB.CHARS.forEach(function (c) { AB.CHAR[c.id] = c; });

  AB.SPECIAL_INPUTS = [
    { ar: 'خاص', en: 'SP' },
    { ar: '→ + خاص', en: '→ + SP' },
    { ar: '↓ + خاص', en: '↓ + SP' },
    { ar: '↑ + خاص', en: '↑ + SP' },
    { ar: '← + خاص', en: '← + SP' }
  ];

  // ---------- Stages ----------
  AB.STAGES = [
    { id: 'city',    name: { ar: 'المدينة المستقبلية المحطمة', en: 'Ruined Future City' }, music: 'city',    weather: 'rain' },
    { id: 'temple',  name: { ar: 'معبد التنين', en: 'Dragon Temple' },                      music: 'temple',  weather: 'petals' },
    { id: 'volcano', name: { ar: 'الكوكب البركاني', en: 'Volcanic Planet' },                music: 'volcano', weather: 'embers' },
    { id: 'ice',     name: { ar: 'الجبال الجليدية', en: 'Glacier Mountains' },             music: 'ice',     weather: 'snow' },
    { id: 'forest',  name: { ar: 'الغابة السحرية', en: 'Enchanted Forest' },               music: 'forest',  weather: 'fireflies' },
    { id: 'space',   name: { ar: 'عالم الفضاء', en: 'Deep Space' },                        music: 'space',   weather: 'stardust' },
    { id: 'castle',  name: { ar: 'قلعة الظلام', en: 'Castle of Darkness' },                music: 'castle',  weather: 'storm' },
    { id: 'arena',   name: { ar: 'ساحة البطولة الأسطورية', en: 'Legendary Arena' },        music: 'arena',   weather: 'confetti' }
  ];
  AB.STAGE = {};
  AB.STAGES.forEach(function (s) { AB.STAGE[s.id] = s; });

  // ---------- Unlocks ----------
  AB.START_CHARS = ['akira', 'raiden', 'zero', 'sora', 'rahaf'];
  AB.START_STAGES = ['city', 'temple', 'ice', 'forest'];
  AB.CHAR_PRICE = { kairo: 800, ryu: 900, luna: 1000, omega: 1500 };
  AB.STAGE_PRICE = 500;
  AB.COSTUME_PRICE = [0, 300, 600];
  AB.MAX_LEVEL = 10;
  AB.TIER2_LEVEL = 5;

  // ---------- Story ----------
  AB.STORY = [
    { opp: 'zero', stage: 'city', diff: -1, hp: 1.0,
      lines: [
        { s: 'opp', ar: 'البطولة الأسطورية تقترب... لن تتجاوزني بسهولة.', en: 'The Legendary Tournament is near... you will not pass me easily.' },
        { s: 'me',  ar: 'أنا هنا لأثبت قوتي. استعد!', en: 'I am here to prove my power. Get ready!' }
      ] },
    { opp: 'kairo', stage: 'forest', diff: -1, hp: 1.0, unlock: { char: 'kairo' },
      lines: [
        { s: 'opp', ar: 'الغابة تهمس باسمك... وتهمس بهزيمتك.', en: 'The forest whispers your name... and your defeat.' },
        { s: 'me',  ar: 'الظلال لا تخيفني يا يوسف.', en: 'Shadows do not scare me, Yousef.' }
      ] },
    { opp: 'raiden', stage: 'volcano', diff: 0, hp: 1.05, unlock: { stage: 'volcano' },
      lines: [
        { s: 'opp', ar: 'هل تستطيع مجاراة سرعة البرق فوق الحمم؟', en: 'Can you keep up with lightning above the lava?' },
        { s: 'me',  ar: 'السرعة وحدها لا تكفي للفوز!', en: 'Speed alone will not win!' }
      ] },
    { opp: 'ryu', stage: 'temple', diff: 0, hp: 1.3, boss: true, unlock: { char: 'ryu' },
      lines: [
        { s: 'opp', ar: 'أنا حارس معبد التنين. أثبت أنك جدير بالعبور.', en: 'I guard the Dragon Temple. Prove you are worthy.' },
        { s: 'me',  ar: 'سأعبر... حتى لو واجهت التنين نفسه!', en: 'I will pass... even if I must face the dragon itself!' }
      ] },
    { opp: 'sora', stage: 'ice', diff: 1, hp: 1.1,
      lines: [
        { s: 'opp', ar: 'الرياح هنا باردة، لكن قتالي أشد برودة.', en: 'The wind is cold here, but my fighting is colder.' },
        { s: 'me',  ar: 'سأذيب هذا الجليد بإرادتي!', en: 'My will shall melt this ice!' }
      ] },
    { opp: 'luna', stage: 'space', diff: 1, hp: 1.35, boss: true, unlock: { char: 'luna', stage: 'space' },
      lines: [
        { s: 'opp', ar: 'هيثم يستيقظ... إن لم تكن قوياً بما يكفي فسينتهي كل شيء.', en: 'Haitham is awakening... if you are not strong enough, all ends.' },
        { s: 'me',  ar: 'إذن اختبريني يا زينب!', en: 'Then test me, Zainab!' }
      ] },
    { opp: 'kairo', stage: 'castle', diff: 1, hp: 1.4, boss: true, costume: 1, unlock: { stage: 'castle' },
      lines: [
        { s: 'opp', ar: 'لقد تحررت من قيودي. هذه قوتي الحقيقية!', en: 'I have broken my chains. This is my true power!' },
        { s: 'me',  ar: 'لن أسمح للظلام بابتلاع العالم!', en: 'I will not let darkness swallow the world!' }
      ] },
    { opp: 'omega', stage: 'arena', diff: 2, hp: 1.7, boss: true, final: true, unlock: { char: 'omega', stage: 'arena' },
      lines: [
        { s: 'opp', ar: 'أنا البداية والنهاية. أنا هيثم.', en: 'I am the beginning and the end. I am Haitham.' },
        { s: 'me',  ar: 'كل الأساطير تنتهي... وأسطورتك تنتهي اليوم!', en: 'Every legend ends... and yours ends today!' }
      ] }
  ];

  AB.ACHIEVEMENTS = [
    { id: 'first_win',  name: { ar: 'الانتصار الأول', en: 'First Victory' },     desc: { ar: 'اربح أول مباراة', en: 'Win your first match' } },
    { id: 'combo10',    name: { ar: 'سلسلة نارية', en: 'Combo Starter' },        desc: { ar: 'نفّذ 10 ضربات متتالية', en: 'Land a 10-hit combo' } },
    { id: 'combo20',    name: { ar: 'سيد السلاسل', en: 'Combo Master' },         desc: { ar: 'نفّذ 20 ضربة متتالية', en: 'Land a 20-hit combo' } },
    { id: 'ult_ko',     name: { ar: 'نهاية سينمائية', en: 'Cinematic Finish' },  desc: { ar: 'اهزم خصماً بضربة نهائية', en: 'KO with an ultimate' } },
    { id: 'perfect',    name: { ar: 'جولة مثالية', en: 'Perfect' },              desc: { ar: 'اربح جولة دون أن تُصاب', en: 'Win a round without damage' } },
    { id: 'transform',  name: { ar: 'التحول الأول', en: 'Awakening' },           desc: { ar: 'تحوّل لأول مرة', en: 'Transform for the first time' } },
    { id: 'tier2',      name: { ar: 'ما وراء الحدود', en: 'Beyond Limits' },      desc: { ar: 'بلغ التحول الثاني', en: 'Reach transformation level 2' } },
    { id: 'clash',      name: { ar: 'تصادم الأشعة', en: 'Beam Struggle' },        desc: { ar: 'اربح تصادم أشعة', en: 'Win a beam clash' } },
    { id: 'story',      name: { ar: 'الأسطورة', en: 'The Legend' },              desc: { ar: 'أكمل طور القصة', en: 'Complete story mode' } },
    { id: 'tournament', name: { ar: 'البطل', en: 'Champion' },                   desc: { ar: 'اربح بطولة', en: 'Win a tournament' } },
    { id: 'survival5',  name: { ar: 'الصامد', en: 'Survivor' },                  desc: { ar: 'اصمد 5 موجات', en: 'Survive 5 waves' } },
    { id: 'survival10', name: { ar: 'لا يُقهر', en: 'Unbreakable' },             desc: { ar: 'اصمد 10 موجات', en: 'Survive 10 waves' } },
    { id: 'all_chars',  name: { ar: 'جامع الأساطير', en: 'Collector' },          desc: { ar: 'افتح كل الشخصيات', en: 'Unlock every fighter' } },
    { id: 'level10',    name: { ar: 'القمة', en: 'Peak Power' },                 desc: { ar: 'ارفع شخصية للمستوى 10', en: 'Raise a fighter to level 10' } }
  ];
})(window.AB);
