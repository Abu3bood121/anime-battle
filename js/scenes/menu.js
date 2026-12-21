/* Animated main menu */
(function (AB) {
  var W = AB.W, H = AB.H;

  class MenuScene extends Phaser.Scene {
    constructor() { super('Menu'); }
    create() {
      var s = this;
      AB.UI.fadeIn(this);
      AB.Audio.music('menu');
      AB.UI.background(this);
      AB.UI.logo(this, W / 2, 112, 0.72);

      // two showcase fighters with auras
      var un = AB.Save.data.unlockedChars;
      var a = AB.CHAR[un[Math.floor(Math.random() * un.length)]], b = AB.CHAR[un[Math.floor(Math.random() * un.length)]];
      if (a === b) b = AB.CHAR[un[(un.indexOf(a.id) + 1) % un.length]];
      this.show = [this.mkFighter(a, 210, 1), this.mkFighter(b, W - 210, -1)];
      this.t = 0;

      var items = [
        ['story', function () { AB.startMode(s, 'story'); }],
        ['vsCpu', function () { AB.startMode(s, 'cpu'); }],
        ['versus', function () { AB.startMode(s, 'versus'); }],
        ['tournament', function () { AB.startMode(s, 'tournament'); }],
        ['survival', function () { AB.startMode(s, 'survival'); }],
        ['training', function () { AB.startMode(s, 'training'); }],
        ['progress', function () { AB.UI.go(s, 'Progress'); }],
        ['settings', function () { AB.UI.go(s, 'Settings'); }]
      ];
      var btns = items.map(function (it, i) {
        return AB.UI.button(s, W / 2, 262 + i * 54, 360, 44, AB.t(it[0]), it[1], { size: 24 });
      });
      this.menu = new AB.UI.Menu(this, btns, { start: AB.lastMenuIdx || 0 });
      this.menu.onFocus = function (i) { AB.lastMenuIdx = i; };

      AB.UI.coins(this, W - 24, 30);
      var lang = AB.UI.button(this, 70, 30, 110, 36, AB.lang() === 'ar' ? 'English' : 'العربية', function () {
        AB.Save.data.settings.lang = AB.lang() === 'ar' ? 'en' : 'ar'; AB.Save.save();
        document.documentElement.lang = AB.lang();
        s.scene.restart();
      }, { size: 18, depth: 41 });
      var fs = AB.UI.button(this, 70, 76, 110, 32, AB.t('fullscreen'), function () { if (AB.mobile) AB.goFullscreen(); else s.scale.isFullscreen ? s.scale.stopFullscreen() : s.scale.startFullscreen(); }, { size: 15, depth: 41 });
      AB.UI.credit(this, W - 20, H - 22, 16, 1);
      var st = AB.Save.data.stats;
      this.add.text(W / 2, H - 14, (AB.lang() === 'ar' ? 'انتصارات: ' : 'Wins: ') + st.wins + '   •   ' + AB.t('achievements') + ': ' + Object.keys(AB.Save.data.achievements).length + '/' + AB.ACHIEVEMENTS.length,
        AB.style(15, '#a8a8c8')).setOrigin(0.5, 1).setDepth(40);
    }
    mkFighter(ch, x, face) {
      var c = this.add.container(x, H - 40).setDepth(5).setScale(face * 1.75, 1.75);
      var au = this.add.graphics().setBlendMode('ADD'), g = this.add.graphics();
      c.add([au, g]); c.ch = ch; c.g = g; c.au = au;
      c.costume = AB.Save.char(ch.id).costume;
      return c;
    }
    update(time, delta) {
      var dt = delta / 1000; this.t += dt;
      var s = this;
      this.show.forEach(function (c, i) {
        c.g.clear(); c.au.clear();
        var p = AB.copyPose(AB.POSES.idle); p.by += Math.sin(s.t * 3 + i) * 2;
        AB.drawAura(c.au, AB.ELEMENTS[c.ch.elem].color, s.t, 0.6, 4);
        AB.drawFighter(c.g, c.ch, p, { time: s.t, ground: true, costume: c.costume });
      });
      this.menu.update(dt);
    }
  }

  // ----- mode router -----
  AB.Flow = {};
  AB.startMode = function (scene, mode) {
    var F = AB.Flow = { mode: mode, diff: AB.Save.data.settings.difficulty };
    if (mode === 'story') {
      var st = AB.Save.data.story;
      if (st.char && !st.completed && st.chapter > 0) { F.p1 = { char: st.char, costume: AB.Save.char(st.char).costume }; AB.UI.go(scene, 'Story'); return; }
      AB.UI.go(scene, 'Select', { mode: 'story', players: 1 });
    } else if (mode === 'cpu') AB.UI.go(scene, 'Select', { mode: 'cpu', players: 1, pickOpp: true });
    else if (mode === 'versus') AB.UI.go(scene, 'Select', { mode: 'versus', players: 2 });
    else if (mode === 'tournament') AB.UI.go(scene, 'Select', { mode: 'tournament', players: 1 });
    else if (mode === 'survival') AB.UI.go(scene, 'Select', { mode: 'survival', players: 1 });
    else if (mode === 'training') AB.UI.go(scene, 'Select', { mode: 'training', players: 1, pickOpp: true });
  };

  AB.MenuScene = MenuScene;
})(window.AB);
