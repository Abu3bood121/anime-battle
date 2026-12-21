/* Save system (LocalStorage): settings, progress, unlocks, achievements */
(function (AB) {
  var KEY = 'anime_battle_legends_save_v1';

  AB.DEFAULT_KEYS = {
    p1: { left: 65, right: 68, up: 87, down: 83, punch: 74, kick: 75, special: 76, block: 85, dash: 73, charge: 79, transform: 80, ultimate: 32 },
    // arrows, , . / ; ' [ ] Enter
    p2: { left: 37, right: 39, up: 38, down: 40, punch: 188, kick: 190, special: 191, block: 186, dash: 222, charge: 219, transform: 221, ultimate: 13 }
  };
  // Extra fixed numpad aliases for P2 (always active)
  AB.P2_NUMPAD = { punch: 97, kick: 98, special: 99, block: 96, dash: 100, charge: 101, transform: 102, ultimate: 103 };

  function defaults() {
    var chars = {};
    AB.CHARS.forEach(function (c) {
      chars[c.id] = { xp: 0, level: 1, points: 0, power: 0, defense: 0, ki: 0, costume: 0, owned: [0] };
    });
    return {
      v: 1,
      settings: {
        lang: (navigator.language || 'ar').toLowerCase().indexOf('ar') === 0 ? 'ar' : 'ar',
        master: 0.8, music: 0.55, sfx: 0.85,
        quality: (('ontouchstart' in window) || navigator.maxTouchPoints > 0) ? 'medium' : 'high', shake: true, touch: 'auto', difficulty: 1, showFps: false,
        keys: JSON.parse(JSON.stringify(AB.DEFAULT_KEYS))
      },
      coins: 0,
      chars: chars,
      unlockedChars: AB.START_CHARS.slice(),
      unlockedStages: AB.START_STAGES.slice(),
      story: { chapter: 0, completed: false, char: null },
      stats: { wins: 0, losses: 0, kos: 0, ultimates: 0, perfects: 0, maxCombo: 0, survivalBest: 0, tournaments: 0 },
      achievements: {},
      discovered: {}
    };
  }

  function merge(base, saved) {
    if (saved === null || typeof saved !== 'object' || Array.isArray(saved)) return saved === undefined ? base : saved;
    var out = Array.isArray(base) ? base.slice() : Object.assign({}, base);
    for (var k in saved) {
      if (base && typeof base[k] === 'object' && base[k] !== null && !Array.isArray(base[k])) out[k] = merge(base[k], saved[k]);
      else out[k] = saved[k];
    }
    return out;
  }

  var Save = {
    data: null,
    load: function () {
      var d = defaults();
      try {
        var raw = localStorage.getItem(KEY);
        if (raw) d = merge(d, JSON.parse(raw));
      } catch (e) { console.warn('save load failed', e); }
      if (d.unlockedChars.indexOf('rahaf') < 0) d.unlockedChars.push('rahaf');
      this.data = d;
      return d;
    },
    save: function () {
      try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { console.warn('save failed', e); }
    },
    reset: function () {
      var lang = this.data ? this.data.settings.lang : 'ar';
      this.data = defaults();
      this.data.settings.lang = lang;
      this.save();
    },
    char: function (id) { return this.data.chars[id]; },
    isCharUnlocked: function (id) { return this.data.unlockedChars.indexOf(id) >= 0; },
    isStageUnlocked: function (id) { return this.data.unlockedStages.indexOf(id) >= 0; },
    unlockChar: function (id) {
      if (!this.isCharUnlocked(id)) { this.data.unlockedChars.push(id); this.checkAll(); return true; }
      return false;
    },
    unlockStage: function (id) {
      if (!this.isStageUnlocked(id)) { this.data.unlockedStages.push(id); return true; }
      return false;
    },
    xpForLevel: function (lvl) { return 120 + lvl * 80; },
    // Adds XP; returns number of levels gained
    addXP: function (id, xp) {
      var c = this.char(id), gained = 0;
      if (c.level >= AB.MAX_LEVEL) return 0;
      c.xp += xp;
      while (c.level < AB.MAX_LEVEL && c.xp >= this.xpForLevel(c.level)) {
        c.xp -= this.xpForLevel(c.level);
        c.level++; c.points++; gained++;
      }
      if (c.level >= AB.MAX_LEVEL) c.xp = 0;
      if (c.level >= AB.MAX_LEVEL) this.achieve('level10');
      return gained;
    },
    tier2: function (id) { return this.char(id).level >= AB.TIER2_LEVEL; },
    // Combat multipliers from upgrades
    bonus: function (id) {
      var c = this.char(id);
      return { power: 1 + c.power * 0.04, defense: 1 + c.defense * 0.04, ki: 1 + c.ki * 0.06 };
    },
    achieve: function (id) {
      if (this.data.achievements[id]) return false;
      this.data.achievements[id] = Date.now();
      this.save();
      if (AB.onAchievement) AB.onAchievement(id);
      return true;
    },
    discover: function (charId, idx) {
      var k = charId + ':' + idx;
      if (this.data.discovered[k]) return false;
      this.data.discovered[k] = 1;
      this.save();
      return true;
    },
    isDiscovered: function (charId, idx) { return !!this.data.discovered[charId + ':' + idx]; },
    checkAll: function () {
      if (AB.CHARS.every(function (c) { return Save.isCharUnlocked(c.id); })) this.achieve('all_chars');
    }
  };
  AB.Save = Save;
})(window.AB);
