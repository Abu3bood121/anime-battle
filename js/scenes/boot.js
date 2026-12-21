/* Boot (generate assets, load save) and Splash (unlocks audio on first interaction) */
(function (AB) {
  var W = AB.W, H = AB.H;

  class BootScene extends Phaser.Scene {
    constructor() { super('Boot'); }
    create() {
      AB.Save.load();
      AB.makeTextures(this);
      document.documentElement.lang = AB.lang();
      this.scene.start('Splash');
    }
  }

  class SplashScene extends Phaser.Scene {
    constructor() { super('Splash'); }
    create() {
      AB.UI.fadeIn(this);
      AB.UI.background(this, { colors: [0x05020c, 0x120828, 0x22082c, 0x05020c] });
      AB.UI.logo(this, W / 2, H / 2 - 60, 0.95);
      var t = this.add.text(W / 2, H - 140, AB.t('tapStart'), AB.style(28, '#ffffff')).setOrigin(0.5).setDepth(40);
      this.tweens.add({ targets: t, alpha: 0.25, duration: 650, yoyo: true, repeat: -1 });
      AB.UI.credit(this, W / 2, H - 80, 22);
      this.add.text(W - 16, H - 16, 'v' + AB.VERSION, AB.style(14, '#8080a0')).setOrigin(1, 1).setDepth(40);
      var self = this, done = false;
      function go() {
        if (done) return; done = true;
        AB.Audio.resume(); AB.Audio.applyVolumes(); AB.Audio.play('menu_select');
        AB.UI.go(self, AB.skipIntro ? 'Menu' : 'Intro');
      }
      this.input.keyboard.once('keydown', go);
      this.input.once('pointerdown', go);
      this.events.on('update', function () { if (AB.padPressedAny()) go(); });
      if (AB.autoStart) this.time.delayedCall(50, go);
    }
  }

  AB.BootScene = BootScene;
  AB.SplashScene = SplashScene;
})(window.AB);
