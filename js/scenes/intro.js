/* Cinematic intro: lightning, fighter reveals, beam clash, title slam */
(function (AB) {
  var W = AB.W, H = AB.H;

  class IntroScene extends Phaser.Scene {
    constructor() { super('Intro'); }
    create() {
      var s = this;
      this.cameras.main.setBackgroundColor('#000000');
      AB.Audio.music('menu');
      this.t = 0; this.done = false;
      this.fx = new AB.FX(this); this.fx.init();
      var bg = this.add.graphics().setDepth(0);
      AB.stageGrad(bg, 0, 0, W, H, [0x000000, 0x0a0418, 0x1a0628, 0x000000], 24);
      bg.setAlpha(0);
      this.tweens.add({ targets: bg, alpha: 1, duration: 800 });
      this.lines = this.add.graphics().setDepth(1).setBlendMode('ADD');

      // lightning flash
      this.time.delayedCall(250, function () { s.cameras.main.flash(250, 200, 200, 255); AB.Audio.play('thunder'); });

      // fighter reveals (pairs)
      var order = ['akira', 'kairo', 'raiden', 'zero', 'ryu', 'sora', 'luna', 'omega'];
      this.reveal = [];
      for (var i = 0; i < 4; i++) (function (k) {
        s.time.delayedCall(700 + k * 820, function () { s.revealPair(AB.CHAR[order[k * 2]], AB.CHAR[order[k * 2 + 1]]); });
      })(i);
      this.time.delayedCall(700 + 4 * 820, function () { s.clashShot(); });
      this.time.delayedCall(700 + 4 * 820 + 1800, function () { s.titleSlam(); });

      var skip = this.add.text(W - 20, H - 20, AB.t('skip') + ' ▸', AB.style(20, '#ffffff')).setOrigin(1, 1).setDepth(100).setInteractive({ useHandCursor: true });
      skip.on('pointerdown', function () { s.finish(); });
      this.input.keyboard.on('keydown', function () { s.finish(); });
      this.input.on('pointerdown', function () { if (s.t > 0.4) s.finish(); });
    }

    revealPair(a, b) {
      var s = this;
      [[a, -1], [b, 1]].forEach(function (p) {
        var ch = p[0], side = p[1];
        var c = s.add.container(side < 0 ? -200 : W + 200, H * 0.9).setDepth(10);
        var g = s.add.graphics(); c.add(g);
        var aura = s.add.graphics().setBlendMode('ADD'); c.add(aura);
        c.setScale(-side * 1.9, 1.9);
        c.ch = ch; c.g = g; c.aura = aura; c.t0 = s.t;
        s.reveal.push(c);
        s.tweens.add({ targets: c, x: W / 2 + side * 260, duration: 420, ease: 'Cubic.out' });
        var name = s.add.text(W / 2 + side * 260, H * 0.22, AB.tr(ch.name), AB.style(54, '#ffffff', { fontStyle: 'bold', strokeThickness: 9 })).setOrigin(0.5).setDepth(20).setAlpha(0);
        name.setShadow(0, 0, AB.col.css(AB.ELEMENTS[ch.elem].color), 18, true, true);
        var tt = s.add.text(W / 2 + side * 260, H * 0.22 + 46, AB.tr(ch.title), AB.style(24, AB.col.css(AB.ELEMENTS[ch.elem].light))).setOrigin(0.5).setDepth(20).setAlpha(0);
        s.tweens.add({ targets: [name, tt], alpha: 1, duration: 200, delay: 150 });
        s.tweens.add({ targets: [c, name, tt], alpha: 0, duration: 200, delay: 700, onComplete: function () { c.destroy(); name.destroy(); tt.destroy(); s.reveal.splice(s.reveal.indexOf(c), 1); } });
        s.fx.burst('bigglow', W / 2 + side * 260, H * 0.55, 10, AB.ELEMENTS[ch.elem].color);
      });
      AB.Audio.play('whoosh'); AB.Audio.play('heavy');
      this.cameras.main.shake(120, 0.006);
    }

    clashShot() {
      var s = this;
      var A = AB.CHAR.akira, B = AB.CHAR.kairo;
      this.clash = { t: 0 };
      var mk = function (ch, x, face) {
        var c = s.add.container(x, H * 0.86).setDepth(10).setScale(face * 1.3, 1.3);
        var g = s.add.graphics(); var au = s.add.graphics().setBlendMode('ADD');
        c.add([au, g]); c.ch = ch; c.g = g; c.au = au; c.face = face; return c;
      };
      this.cA = mk(A, 190, 1); this.cB = mk(B, W - 190, -1);
      this.beamG = this.add.graphics().setDepth(12).setBlendMode('ADD');
      AB.Audio.startLoop('introbeam', 'beam', 'fire');
      AB.Audio.play('launch', { elem: 'fire', big: true }); AB.Audio.play('launch', { elem: 'dark', big: true });
      this.time.delayedCall(1700, function () {
        AB.Audio.stopLoop('introbeam');
        s.cameras.main.flash(300, 255, 255, 255);
        s.fx.explosion(W / 2, H * 0.62, 0xffffff, 3);
        AB.Audio.play('bigboom');
        [s.cA, s.cB, s.beamG].forEach(function (o) { s.tweens.add({ targets: o, alpha: 0, duration: 200, onComplete: function () { o.destroy(); } }); });
        s.clash = null;
      });
    }

    titleSlam() {
      var s = this;
      var logo = AB.UI.logo(this, W / 2, H / 2 - 30, 3);
      logo.setAlpha(0);
      this.tweens.add({ targets: logo, scale: 1, alpha: 1, duration: 380, ease: 'Back.out', onComplete: function () {
        s.cameras.main.shake(300, 0.018); AB.Audio.play('gong');
        s.fx.burst('bigglow', W / 2, H / 2, 30, 0xff7a2a); s.fx.burst('star', W / 2, H / 2, 20, 0xffd23a);
      } });
      var cr = AB.UI.credit(this, W / 2, H / 2 + 110, 26); cr.setAlpha(0);
      this.tweens.add({ targets: cr, alpha: 1, delay: 450, duration: 400 });
      var t = this.add.text(W / 2, H - 110, AB.t('tapStart'), AB.style(26, '#ffffff')).setOrigin(0.5).setDepth(40).setAlpha(0);
      this.tweens.add({ targets: t, alpha: 1, delay: 700, duration: 300, onComplete: function () { s.tweens.add({ targets: t, alpha: 0.3, yoyo: true, repeat: -1, duration: 600 }); } });
      this.time.delayedCall(3800, function () { s.finish(); });
    }

    finish() {
      if (this.done) return;
      this.done = true;
      AB.Audio.stopLoop('introbeam');
      AB.UI.go(this, 'Menu');
    }

    update(time, delta) {
      var dt = delta / 1000; this.t += dt;
      if (AB.padPressedAny() && this.t > 0.5) this.finish();
      // speed lines
      var L = this.lines; L.clear();
      for (var i = 0; i < 12; i++) {
        var y = (i * 67 + this.t * 900) % H;
        L.lineStyle(2, 0x7a4aff, 0.12); L.lineBetween(0, y, W, y + 40);
      }
      var s = this;
      this.reveal.forEach(function (c) {
        if (!c.active) return;
        c.g.clear(); c.aura.clear();
        AB.drawAura(c.aura, AB.ELEMENTS[c.ch.elem].color, s.t, 1, 20);
        AB.drawFighter(c.g, c.ch, AB.POSES.charge, { time: s.t, ground: true, mouth: true });
      });
      if (this.clash && this.cA && this.cA.active) {
        this.clash.t += dt;
        [this.cA, this.cB].forEach(function (c) {
          c.g.clear(); c.au.clear();
          AB.drawAura(c.au, AB.ELEMENTS[c.ch.elem].color, s.t, 1.2, 16);
          AB.drawFighter(c.g, c.ch, AB.POSES.beamhold, { time: s.t, ground: true, mouth: true });
        });
        var g = this.beamG; g.clear();
        var mid = W / 2 + Math.sin(this.t * 5) * 40, y = H * 0.86 - 1.3 * 122;
        var len = Math.min(1, this.clash.t * 3);
        var ax = 190 + 75, bx = W - 190 - 75;
        var ea = ax + (mid - ax) * len, eb = bx - (bx - mid) * len;
        var fa = AB.ELEMENTS.fire, da = AB.ELEMENTS.dark, w = 40 + Math.sin(this.t * 50) * 5;
        g.fillStyle(fa.color, 0.85); g.fillRect(ax, y - w / 2, ea - ax, w); g.fillStyle(fa.light, 1); g.fillRect(ax, y - w / 5, ea - ax, w / 2.5);
        g.fillStyle(da.color, 0.85); g.fillRect(eb, y - w / 2, bx - eb, w); g.fillStyle(da.light, 1); g.fillRect(eb, y - w / 5, bx - eb, w / 2.5);
        if (len >= 1) {
          var r = 60 + Math.sin(this.t * 30) * 10 + this.clash.t * 20;
          g.fillStyle(0xffffff, 0.5); g.fillCircle(mid, y, r * 1.4); g.fillStyle(0xffffff, 1); g.fillCircle(mid, y, r * 0.7);
          this.fx.burst('spark', mid, y, 3, Math.random() < 0.5 ? fa.color : da.color);
          if (Math.random() < 0.2) this.cameras.main.shake(60, 0.004);
        }
      }
    }
  }
  AB.IntroScene = IntroScene;
})(window.AB);
