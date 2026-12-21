/* Settings: language, audio, graphics quality, shake, touch, difficulty, FPS, key remapping, fullscreen, reset */
(function (AB) {
  var W = AB.W, H = AB.H;

  class SettingsScene extends Phaser.Scene {
    constructor() { super('Settings'); }
    create() {
      var s = this, S = AB.Save.data.settings;
      AB.UI.fadeIn(this);
      AB.Audio.music('menu');
      AB.UI.background(this, { colors: [0x04040c, 0x0c1024, 0x140c24, 0x020206], ray: 0x66e0ff });
      AB.UI.title(this, AB.t('settings'), 46, 44);
      var pct = function (v) { return Math.round(v * 100) + '%'; };
      var qualities = ['low', 'medium', 'high'], touches = ['auto', 'on', 'off'];
      var rows = [
        { k: 'language', v: function () { return S.lang === 'ar' ? 'العربية' : 'English'; }, adj: function () { S.lang = S.lang === 'ar' ? 'en' : 'ar'; document.documentElement.lang = S.lang; s.save(); s.scene.restart(); } },
        { k: 'master', v: function () { return pct(S.master); }, adj: function (d) { S.master = Phaser.Math.Clamp(Math.round((S.master + d * 0.1) * 10) / 10, 0, 1); } },
        { k: 'music', v: function () { return pct(S.music); }, adj: function (d) { S.music = Phaser.Math.Clamp(Math.round((S.music + d * 0.1) * 10) / 10, 0, 1); } },
        { k: 'sfx', v: function () { return pct(S.sfx); }, adj: function (d) { S.sfx = Phaser.Math.Clamp(Math.round((S.sfx + d * 0.1) * 10) / 10, 0, 1); AB.Audio.play('punch'); } },
        { k: 'quality', v: function () { return AB.t(S.quality); }, adj: function (d) { S.quality = qualities[(qualities.indexOf(S.quality) + d + 3) % 3]; } },
        { k: 'shake', v: function () { return AB.t(S.shake ? 'on' : 'off'); }, adj: function () { S.shake = !S.shake; if (S.shake) s.cameras.main.shake(150, 0.01); } },
        { k: 'touchCtl', v: function () { return AB.t(S.touch); }, adj: function (d) { S.touch = touches[(touches.indexOf(S.touch) + d + 3) % 3]; } },
        { k: 'difficulty', v: function () { return AB.tr(AB.DIFFICULTY[S.difficulty].name); }, adj: function (d) { S.difficulty = (S.difficulty + d + 4) % 4; } },
        { k: 'showFps', v: function () { return AB.t(S.showFps ? 'on' : 'off'); }, adj: function () { S.showFps = !S.showFps; } },
        { k: 'controls', v: function () { return '▸'; }, act: function () { s.openControls(); } },
        { k: 'fullscreen', v: function () { return '▸'; }, act: function () { s.scale.isFullscreen ? s.scale.stopFullscreen() : s.scale.startFullscreen(); } },
        { k: 'resetSave', v: function () { return s.confirmReset ? AB.t('resetConfirm') : '▸'; }, act: function () {
          if (s.confirmReset) { AB.Save.reset(); s.scene.restart(); } else { s.confirmReset = true; s.refresh(); }
        } },
        { k: 'back', v: function () { return ''; }, act: function () { s.save(); AB.UI.go(s, 'Menu'); } }
      ];
      this.rows = rows;
      var btns = rows.map(function (r, i) {
        var b = AB.UI.button(s, W / 2, 112 + i * 45, 620, 38, '', function () { if (r.act) r.act(); else { r.adj(1); s.after(); } }, { size: 19 });
        b.row = r; return b;
      });
      this.btns = btns;
      this.menu = new AB.UI.Menu(this, btns, {
        onBack: function () { s.save(); AB.UI.go(s, 'Menu'); },
        onLeft: function (b) { if (b.row.adj) { b.row.adj(-1); s.after(); AB.Audio.play('menu_move'); } },
        onRight: function (b) { if (b.row.adj) { b.row.adj(1); s.after(); AB.Audio.play('menu_move'); } }
      });
      this.refresh();
    }
    after() { this.save(); AB.Audio.applyVolumes(); this.refresh(); }
    save() { AB.Save.save(); }
    refresh() {
      this.btns.forEach(function (b) {
        var r = b.row, v = r.v();
        b.setLabel(AB.t(r.k) + (v ? (r.adj ? '   ◂  ' + v + '  ▸' : '   ' + v) : ''));
      });
    }
    openControls() {
      var s = this;
      this.menu.enabled = false;
      var c = this.ctl = this.add.container(0, 0).setDepth(60);
      var bg = this.add.graphics(); bg.fillStyle(0x05040c, 0.97); bg.fillRect(0, 0, W, H); c.add(bg);
      c.add(this.add.text(W / 2, 36, AB.t('controls'), AB.style(36, '#ffd23a', { fontStyle: 'bold' })).setOrigin(0.5));
      var keys = AB.Save.data.settings.keys;
      var btns = [];
      ['p1', 'p2'].forEach(function (p, col) {
        c.add(s.add.text(W / 2 + (col ? 280 : -280), 80, AB.t(p), AB.style(24, col ? '#8ab8ff' : '#ff8a7a', { fontStyle: 'bold' })).setOrigin(0.5));
        AB.ACTIONS.forEach(function (a, i) {
          var b = AB.UI.button(s, W / 2 + (col ? 280 : -280), 122 + i * 42, 460, 36, '', function () { s.remap(p, a, b); }, { size: 17, depth: 61 });
          b.lab = function () { b.setLabel(AB.t('a_' + a) + ':   ' + AB.keyName(keys[p][a])); };
          b.lab(); c.add(b.c); btns.push(b);
        });
      });
      // interleave so up/down moves within column: build order col-major -> use cols:2 with row-major ordering
      var ordered = [];
      for (var i = 0; i < AB.ACTIONS.length; i++) { ordered.push(btns[i], btns[i + AB.ACTIONS.length]); }
      var reset = AB.UI.button(s, W / 2 - 160, H - 32, 280, 38, AB.t('resetKeys'), function () {
        AB.Save.data.settings.keys = JSON.parse(JSON.stringify(AB.DEFAULT_KEYS)); AB.Save.save(); btns.forEach(function (b) { b.lab(); });
      }, { size: 17, depth: 61 });
      var back = AB.UI.button(s, W / 2 + 160, H - 32, 280, 38, AB.t('back'), function () { s.closeControls(); }, { size: 17, depth: 61 });
      c.add(reset.c); c.add(back.c);
      ordered.push(reset, back);
      c.add(this.add.text(W / 2, H - 72, AB.lang() === 'ar' ? 'يد التحكم: X لكمة • Y ركلة • B خاص • A قفز • LB صد • RB اندفاع • LT شحن • RT ضربة نهائية • Back تحول' : 'Gamepad: X punch • Y kick • B special • A jump • LB block • RB dash • LT charge • RT ultimate • Back transform', AB.style(14, '#b0b0d0')).setOrigin(0.5));
      this.ctlMenu = new AB.UI.Menu(this, ordered, { cols: 2, onBack: function () { s.closeControls(); } });
    }
    remap(p, a, b) {
      var s = this;
      if (this.waiting) return;
      this.waiting = true; b.setLabel(AB.t('remap'));
      this.ctlMenu.enabled = false;
      var handler = function (e) {
        if (e.keyCode === 27) { b.lab(); done(); return; }
        AB.Save.data.settings.keys[p][a] = e.keyCode; AB.Save.save(); b.lab(); done();
      };
      function done() { window.removeEventListener('keydown', handler, true); s.time.delayedCall(150, function () { s.waiting = false; s.ctlMenu.enabled = true; s.ctlMenu.input.poll(0); }); }
      this.time.delayedCall(120, function () { window.addEventListener('keydown', handler, true); });
    }
    closeControls() { if (this.waiting) return; this.ctl.destroy(); this.ctlMenu = null; this.menu.enabled = true; this.menu.input.poll(0); }
    update(t, d) {
      var dt = d / 1000;
      if (this.ctlMenu) this.ctlMenu.update(dt); else this.menu.update(dt);
    }
  }
  AB.SettingsScene = SettingsScene;
})(window.AB);
