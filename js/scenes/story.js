/* Story mode: chapter intros with dialogue, bosses, and ending */
(function (AB) {
  var W = AB.W, H = AB.H;

  class StoryScene extends Phaser.Scene {
    constructor() { super('Story'); }
    create() {
      var s = this, F = AB.Flow, st = AB.Save.data.story;
      AB.UI.fadeIn(this);
      F.mode = 'story';
      if (F.diff === undefined) F.diff = AB.Save.data.settings.difficulty;
      F.p1 = { char: st.char, costume: AB.Save.char(st.char).costume };
      this.t = 0; this.menuIn = new AB.MenuInput(); this.menuIn.poll(0);
      if (st.completed || st.chapter >= AB.STORY.length) { this.ending(); return; }
      var ch = this.ch = AB.STORY[st.chapter];
      AB.Audio.music(ch.boss ? 'boss' : 'select');
      var stg = new AB.Stage(this, ch.stage, true).build();
      stg.root.setDepth(0);
      this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.45).setDepth(1);
      var mirror = ch.opp === st.char;
      var oppCh = AB.CHAR[ch.opp];
      F.p2 = { char: ch.opp, costume: mirror ? (F.p1.costume + 1) % 3 : (ch.costume || 0), cpu: true, diff: Math.max(0, Math.min(3, F.diff + ch.diff)), hp: ch.hp, boss: !!ch.boss };
      F.stage = ch.stage;
      var tt = this.add.text(W / 2, 54, AB.t('chapter') + ' ' + (st.chapter + 1) + ' / ' + AB.STORY.length, AB.style(40, '#ffd23a', { fontStyle: 'bold' })).setOrigin(0.5).setDepth(10);
      this.add.text(W / 2, 98, AB.tr(AB.STAGE[ch.stage].name) + (ch.boss ? '   •   ' + AB.t('boss') : ''), AB.style(22, ch.boss ? '#ff7a6a' : '#e0e0ff')).setOrigin(0.5).setDepth(10);
      this.me = this.mkChar(AB.CHAR[st.char], F.p1.costume, 270, 1);
      this.op = this.mkChar(oppCh, F.p2.costume, W - 270, -1);
      this.add.text(270, 150, AB.tr(AB.CHAR[st.char].name), AB.style(30, '#ffffff', { fontStyle: 'bold' })).setOrigin(0.5).setDepth(10);
      this.add.text(W - 270, 150, (mirror ? AB.t('shadow') + ' ' : '') + AB.tr(oppCh.name), AB.style(30, '#ffffff', { fontStyle: 'bold' })).setOrigin(0.5).setDepth(10);
      // dialogue box
      var bx = this.add.graphics().setDepth(20);
      bx.fillStyle(0x05040c, 0.88); bx.fillRoundedRect(140, H - 200, W - 280, 160, 16);
      bx.lineStyle(3, 0xffb02a, 1); bx.strokeRoundedRect(140, H - 200, W - 280, 160, 16);
      this.spk = this.add.text(AB.isRTL() ? W - 170 : 170, H - 182, '', AB.style(24, '#ffd23a', { fontStyle: 'bold' })).setOrigin(AB.isRTL() ? 1 : 0, 0).setDepth(21);
      this.txt = this.add.text(W / 2, H - 140, '', AB.style(26, '#ffffff', { wordWrap: { width: W - 340 }, strokeThickness: 3 })).setOrigin(0.5, 0).setDepth(21);
      this.next = this.add.text(W - 170, H - 56, '▸', AB.style(28, '#ffffff')).setOrigin(0.5).setDepth(21);
      this.tweens.add({ targets: this.next, alpha: 0.2, yoyo: true, repeat: -1, duration: 400 });
      this.li = -1; this.typing = false;
      this.input.on('pointerdown', function () { s.advance(); });
      AB.UI.button(this, 120, 40, 150, 40, AB.t('skip'), function () { s.startFight(); }, { size: 18, depth: 30 });
      this.advance();
    }
    mkChar(ch, cos, x, face) {
      var c = this.add.container(x, H - 210).setDepth(5).setScale(face * 1.6, 1.6);
      var au = this.add.graphics().setBlendMode('ADD'), g = this.add.graphics();
      c.add([au, g]); c.ch = ch; c.g = g; c.au = au; c.cos = cos; return c;
    }
    advance() {
      if (this.typing) { this.typing = false; this.txt.setText(this.full); return; }
      this.li++;
      var L = this.ch && this.ch.lines[this.li];
      if (!L) { this.startFight(); return; }
      var who = L.s === 'me' ? AB.CHAR[AB.Save.data.story.char] : AB.CHAR[this.ch.opp];
      this.speaker = L.s;
      this.spk.setText(AB.tr(who.name));
      this.full = AB.tr(L); this.shown = 0; this.typing = true;
      AB.Audio.play('menu_move');
    }
    startFight() {
      if (this.going) return; this.going = true;
      AB.Audio.play('gong');
      AB.UI.go(this, 'Fight');
    }
    ending() {
      var s = this;
      AB.Audio.music('menu');
      AB.UI.background(this, { colors: [0x100820, 0x3a1a50, 0x8a4a30, 0x100410], ray: 0xffd23a });
      var hero = AB.CHAR[AB.Save.data.story.char];
      this.me = this.mkChar(hero, AB.Save.char(hero.id).costume, W / 2, 1);
      this.me.y = H - 60; this.me.setScale(2.2);
      this.endPose = true;
      var t = this.add.text(W / 2, 150, AB.t('storyComplete'), AB.style(46, '#ffd23a', { fontStyle: 'bold', wordWrap: { width: 1000 } })).setOrigin(0.5).setDepth(10);
      t.setShadow(0, 0, '#ff7a2a', 20, true, true);
      var credits = AB.lang() === 'ar' ? 'Anime Battle: قوة الأساطير\nتطوير: Abu3bood\nشكراً لك على اللعب!\nجميع الرسومات والأصوات أصلية ومولّدة برمجياً' : 'Anime Battle: Power of Legends\nDeveloped by Abu3bood\nThank you for playing!\nAll art and audio are original, generated in code';
      this.add.text(W / 2, 250, credits, AB.style(22, '#ffffff', { lineSpacing: 8 })).setOrigin(0.5, 0).setDepth(10);
      var b = AB.UI.button(this, W / 2, H - 40, 300, 48, AB.t('quit'), function () {
        var st = AB.Save.data.story; st.chapter = 0; st.completed = false; st.char = null; AB.Save.save();
        AB.UI.go(s, 'Menu');
      }, { size: 22, depth: 30 });
      this.menu = new AB.UI.Menu(this, [b], {});
    }
    update(time, delta) {
      var dt = delta / 1000; this.t += dt;
      var s = this;
      [this.me, this.op].forEach(function (c, i) {
        if (!c) return;
        c.g.clear(); c.au.clear();
        var talking = !s.endPose && ((i === 0 && s.speaker === 'me') || (i === 1 && s.speaker === 'opp'));
        var p = AB.copyPose(s.endPose ? AB.POSES.victory : (talking ? AB.POSES.idle : AB.POSES.idle)); p.by += Math.sin(s.t * 3 + i) * 2;
        if (talking || s.endPose) AB.drawAura(c.au, AB.ELEMENTS[c.ch.elem].color, s.t, 0.6, 4);
        AB.drawFighter(c.g, c.ch, p, { time: s.t, ground: true, costume: c.cos, mouth: talking && Math.floor(s.t * 8) % 2 === 0 && s.typing });
        c.setAlpha(s.endPose || talking ? 1 : 0.75);
      });
      if (this.typing) {
        this.shown += dt * 38;
        var n = Math.floor(this.shown);
        this.txt.setText(this.full.slice(0, n));
        if (n >= this.full.length) this.typing = false;
      }
      var mi = this.menuIn.poll(dt);
      if (this.menu) { this.menu.update(dt); return; }
      if (mi.ok) this.advance();
      if (mi.back) AB.UI.go(this, 'Menu');
    }
  }
  AB.StoryScene = StoryScene;
})(window.AB);
