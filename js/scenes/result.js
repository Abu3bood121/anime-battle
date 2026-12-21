/* Victory / defeat screen with XP, coins, level-ups, unlocks and mode flow */
(function (AB) {
  var W = AB.W, H = AB.H;

  class ResultScene extends Phaser.Scene {
    constructor() { super('Result'); }
    init(d) { this.d = d; }
    create() {
      var s = this, d = this.d, F = AB.Flow, S = AB.Save, SD = S.data;
      AB.UI.fadeIn(this);
      var p1Won = d.winner === 0;
      var versus = d.mode === 'versus';
      var good = p1Won || versus;
      AB.UI.background(this, { colors: good ? [0x0a0820, 0x2a1450, 0x5a2a20, 0x0a0410] : [0x020206, 0x0a0a18, 0x14101e, 0x000000], ray: good ? 0xffd23a : 0x4a4a6a });
      AB.Audio.stopMusic();
      AB.Audio.play(good ? 'victory' : 'defeat');
      this.t = 0;

      // ---- rewards ----
      var unlocks = [], xp = 0, coins = 0, lv = 0, diff = F.diff || 0;
      var boss = F.p2 && F.p2.boss;
      if (d.mode !== 'training') {
        if (versus) { xp = 45; coins = 15; S.addXP(F.p2.char, d.winner === 1 ? 45 : 25); }
        else if (p1Won) {
          xp = 90 + 25 * diff + (d.stats.perfect ? 30 : 0) + (d.stats.ultKO ? 20 : 0) + (boss ? 60 : 0);
          coins = 50 + 25 * diff + (boss ? 100 : 0);
          if (d.mode === 'survival') { xp = 40 + F.surv.wave * 12; coins = 20 + F.surv.wave * 8; }
        } else { xp = 30; coins = 10; }
        lv = S.addXP(F.p1.char, xp);
        SD.coins += coins;
        if (!versus) {
          if (p1Won) { SD.stats.wins++; S.achieve('first_win'); } else SD.stats.losses++;
          if (p1Won && d.stats.ultKO) S.achieve('ult_ko');
          SD.stats.maxCombo = Math.max(SD.stats.maxCombo, d.stats.maxCombo);
        }
      }
      // ---- mode flow ----
      var next = [];
      if (d.mode === 'story') {
        var st = SD.story, ch = AB.STORY[st.chapter];
        if (p1Won && ch) {
          if (ch.unlock) {
            if (ch.unlock.char && S.unlockChar(ch.unlock.char)) unlocks.push(AB.tr(AB.CHAR[ch.unlock.char].name));
            if (ch.unlock.stage && S.unlockStage(ch.unlock.stage)) unlocks.push(AB.tr(AB.STAGE[ch.unlock.stage].name));
          }
          st.chapter++;
          if (st.chapter >= AB.STORY.length) { st.completed = true; S.achieve('story'); SD.coins += 500; coins += 500; }
          next.push([st.completed ? AB.t('continueTxt') : AB.t('nextFight'), function () { AB.UI.go(s, 'Story'); }]);
        } else next.push([AB.t('retry'), function () { AB.UI.go(s, 'Fight'); }]);
        next.push([AB.t('quit'), function () { AB.UI.go(s, 'Menu'); }]);
      } else if (d.mode === 'tournament') {
        var res = AB.Tour.result(p1Won);
        if (res === 'champion') { SD.stats.tournaments++; S.achieve('tournament'); SD.coins += 300; coins += 300; }
        if (p1Won) next.push([AB.t('continueTxt'), function () { AB.UI.go(s, 'Tournament'); }]);
        else { next.push([AB.t('retry'), function () { AB.Tour.retry(); AB.UI.go(s, 'Fight'); }]); }
        next.push([AB.t('quit'), function () { AB.UI.go(s, 'Menu'); }]);
      } else if (d.mode === 'survival') {
        var sv = F.surv;
        if (p1Won) {
          SD.stats.survivalBest = Math.max(SD.stats.survivalBest, sv.wave);
          if (sv.wave >= 5) S.achieve('survival5');
          if (sv.wave >= 10) S.achieve('survival10');
          sv.hp = Math.min(d.maxHp, d.hp + d.maxHp * 0.3); sv.ki = d.ki; sv.wave++;
          next.push([AB.t('wave') + ' ' + sv.wave + ' ▸', function () { AB.nextSurvival(s); }]);
        } else {
          var cleared = sv.wave - 1;
          if (cleared > SD.stats.survivalBest) unlocks.push(AB.t('newRecord') + ' ' + cleared);
          SD.stats.survivalBest = Math.max(SD.stats.survivalBest, cleared);
          next.push([AB.t('retry'), function () { F.surv = { wave: 1, hp: null }; AB.nextSurvival(s); }]);
        }
        next.push([AB.t('quit'), function () { AB.UI.go(s, 'Menu'); }]);
      } else {
        next.push([AB.t('rematch'), function () { AB.UI.go(s, 'Fight'); }]);
        next.push([AB.t('changeChars'), function () { AB.startMode(s, d.mode); }]);
        next.push([AB.t('quit'), function () { AB.UI.go(s, 'Menu'); }]);
      }
      S.checkAll();
      S.save();

      // ---- visuals ----
      var winCh = AB.CHAR[d.winner === 0 ? F.p1.char : F.p2.char];
      var winCos = d.winner === 0 ? F.p1.costume : (F.p2.costume || 0);
      var loseCh = AB.CHAR[d.winner === 0 ? F.p2.char : F.p1.char];
      this.hero = this.add.container(330, H - 70).setDepth(10).setScale(2.3);
      this.heroAura = this.add.graphics().setBlendMode('ADD'); this.heroG = this.add.graphics();
      this.hero.add([this.heroAura, this.heroG]);
      this.heroCh = good ? winCh : AB.CHAR[F.p1.char];
      this.heroCos = good ? winCos : F.p1.costume;
      this.heroPose = good ? AB.POSES.victory : AB.POSES.hit2;
      var title = versus ? (d.winner === 0 ? AB.t('p1') : AB.t('p2')) + ' ' + AB.t('wins') : (p1Won ? AB.t('victory') : AB.t('defeat'));
      var tt = this.add.text(W * 0.68, 110, title, AB.style(84, good ? '#ffd23a' : '#8a8aa8', { fontStyle: 'bold', strokeThickness: 12 })).setOrigin(0.5).setDepth(20);
      tt.setShadow(0, 0, good ? '#ff7a2a' : '#000', 26, true, true);
      tt.setScale(2.5).setAlpha(0); this.tweens.add({ targets: tt, scale: 1, alpha: 1, duration: 400, ease: 'Back.out' });
      this.add.text(W * 0.68, 180, AB.tr(winCh.name) + '  vs  ' + AB.tr(loseCh.name), AB.style(24, '#e0e0ff')).setOrigin(0.5).setDepth(20);

      var px = W * 0.68, py = 240, panel = this.add.graphics().setDepth(15);
      panel.fillStyle(0x000000, 0.55); panel.fillRoundedRect(px - 280, py, 560, 250, 14);
      panel.lineStyle(2, 0xffb02a, 0.8); panel.strokeRoundedRect(px - 280, py, 560, 250, 14);
      if (d.mode !== 'training') {
        var cs = S.char(F.p1.char);
        var lines = [
          AB.t('xpGained') + ':  +' + xp + '   (' + AB.tr(AB.CHAR[F.p1.char].name) + ' — ' + AB.t('level') + ' ' + cs.level + ')',
          AB.t('coinsGained') + ':  +' + coins + '   ◆ ' + SD.coins
        ];
        if (d.mode === 'survival') lines.push(AB.t('wave') + ': ' + (p1Won ? F.surv.wave - 1 : F.surv.wave) + '   •   ' + AB.t('best') + ': ' + SD.stats.survivalBest);
        if (d.stats.maxCombo >= 2) lines.push(AB.t('hits') + ' max: ' + d.stats.maxCombo);
        this.add.text(px, py + 20, lines.join('\n'), AB.style(22, '#ffffff', { lineSpacing: 10 })).setOrigin(0.5, 0).setDepth(20);
        // xp bar
        var g = this.add.graphics().setDepth(20);
        var need = S.xpForLevel(cs.level), ratio = cs.level >= AB.MAX_LEVEL ? 1 : cs.xp / need;
        g.fillStyle(0x222233, 1); g.fillRoundedRect(px - 220, py + 150, 440, 16, 8);
        this.xpBar = { g: g, x: px - 220, y: py + 150, w: 440, r: 0, target: ratio };
        if (lv > 0) {
          var lu = this.add.text(px, py + 196, AB.t('levelUp') + '  ' + AB.t('level') + ' ' + cs.level + (cs.level >= AB.TIER2_LEVEL ? '  •  ' + AB.t('tier2Open') : ''), AB.style(26, '#9affd0', { fontStyle: 'bold' })).setOrigin(0.5).setDepth(20);
          this.tweens.add({ targets: lu, scale: 1.12, yoyo: true, repeat: 3, duration: 250 });
          AB.Audio.play('levelup');
        }
        if (unlocks.length) {
          var ut = this.add.text(px, py + 228, AB.t('unlocked') + ': ' + unlocks.join('، '), AB.style(22, '#ffd23a', { fontStyle: 'bold' })).setOrigin(0.5).setDepth(20);
          AB.UI.toast(AB.t('unlocked'), unlocks.join(' • '), '#9affd0');
        }
        if (coins > 0) AB.Audio.play('coin');
      }
      var btns = next.map(function (n, i) { return AB.UI.button(s, px, 540 + i * 58, 360, 48, n[0], n[1], { size: 22 }); });
      this.menu = new AB.UI.Menu(this, btns, {});
      this.time.delayedCall(400, function () { s.ready = true; });
    }
    update(time, delta) {
      var dt = delta / 1000; this.t += dt;
      this.heroG.clear(); this.heroAura.clear();
      var p = AB.copyPose(this.heroPose); p.by += Math.sin(this.t * 3) * 2;
      AB.drawAura(this.heroAura, AB.ELEMENTS[this.heroCh.elem].color, this.t, 0.7, 4);
      AB.drawFighter(this.heroG, this.heroCh, p, { time: this.t, ground: true, costume: this.heroCos, mouth: true });
      if (this.xpBar) {
        var b = this.xpBar; b.r += (b.target - b.r) * Math.min(1, dt * 3);
        b.g.fillStyle(0x9affd0, 1); b.g.fillRoundedRect(b.x, b.y, Math.max(8, b.w * b.r), 16, 8);
      }
      if (this.ready) this.menu.update(dt);
    }
  }

  // survival wave setup
  AB.nextSurvival = function (scene) {
    var F = AB.Flow, wave = F.surv.wave;
    var pool = AB.CHARS.filter(function (c) { return c.id !== F.p1.char || wave % 4 === 0; });
    var opp = pool[Math.floor(Math.random() * pool.length)];
    var base = F.diff === undefined ? 1 : F.diff;
    var diff = Math.min(3, Math.max(0, base - 1) + Math.floor((wave - 1) / 3));
    F.p2 = { char: opp.id, costume: Math.floor(Math.random() * 3), cpu: true, diff: diff, hp: Math.min(1.4, 0.55 + wave * 0.06), boss: wave % 5 === 0 };
    var st = AB.Save.data.unlockedStages;
    F.stage = st[Math.floor(Math.random() * st.length)];
    AB.UI.go(scene, 'Fight');
  };

  AB.ResultScene = ResultScene;
})(window.AB);
