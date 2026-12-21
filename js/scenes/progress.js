/* Progress & rewards: levels, skill upgrades, costumes, transformation tiers, unlock shop, achievements */
(function (AB) {
  var W = AB.W, H = AB.H;

  class ProgressScene extends Phaser.Scene {
    constructor() { super('Progress'); }
    init(d) { this.tab = (d && d.tab) || 0; this.sel = (d && d.sel) || 0; }
    create() {
      var s = this;
      AB.UI.fadeIn(this);
      AB.Audio.music('menu');
      AB.UI.background(this, { colors: [0x06040e, 0x1a0c30, 0x10203a, 0x04020a], ray: 0x9affd0 });
      this.coinTxt = AB.UI.coins(this, W - 24, 30);
      this.t = 0;
      this.build();
    }
    build() {
      var s = this;
      if (this.root) this.root.destroy();
      var root = this.root = this.add.container(0, 0).setDepth(20);
      this.coinTxt.setText('◆ ' + AB.Save.data.coins);
      var items = [];
      var tabs = [AB.t('progress'), AB.t('unlocks'), AB.t('achievements')];
      tabs.forEach(function (tn, i) {
        var b = AB.UI.button(s, W / 2 + (i - 1) * 300, 42, 280, 44, tn, function () { s.tab = i; s.sel = 0; s.build(); }, { size: 20, accent: s.tab === i ? 0x9affd0 : 0xffb02a });
        if (s.tab === i) b.t.setColor('#9affd0');
        root.add(b.c); items.push(b);
      });
      var startIdx = this.tab;
      if (this.tab === 0) startIdx = this.buildFighters(root, items);
      else if (this.tab === 1) this.buildShop(root, items);
      else this.buildAch(root);
      var back = AB.UI.button(s, 110, H - 34, 180, 42, AB.t('back'), function () { AB.UI.go(s, 'Menu'); }, { size: 18 });
      root.add(back.c); items.push(back);
      this.menu = new AB.UI.Menu(this, items, { start: this.focusIdx !== undefined ? Math.min(this.focusIdx, items.length - 1) : startIdx, onBack: function () { AB.UI.go(s, 'Menu'); } });
      this.menu.onFocus = function (i) { s.focusIdx = i; };
    }
    buildFighters(root, items) {
      var s = this, S = AB.Save;
      var ch = AB.CHARS[this.sel], cs = S.char(ch.id), unlocked = S.isCharUnlocked(ch.id);
      AB.CHARS.forEach(function (c, i) {
        var ul = S.isCharUnlocked(c.id);
        var b = AB.UI.button(s, 150, 112 + i * 62, 230, 50, ul ? AB.tr(c.name) + '  •  ' + AB.t('level') + ' ' + S.char(c.id).level : AB.t('locked'), function () { s.sel = i; s.focusIdx = 3 + i; s.build(); }, { size: 18, accent: s.sel === i ? 0x9affd0 : 0xffb02a });
        if (s.sel === i) b.t.setColor('#9affd0');
        root.add(b.c); items.push(b);
      });
      // preview
      var pv = this.add.container(470, H - 150).setScale(1.6); var au = this.add.graphics().setBlendMode('ADD'), pg = this.add.graphics();
      pv.add([au, pg]); root.add(pv); this.pv = { c: pv, g: pg, au: au, ch: ch, cos: cs.costume, ul: unlocked };
      var x = 860;
      root.add(this.add.text(x, 100, AB.tr(ch.name) + ' — ' + AB.tr(ch.title), AB.style(30, '#ffffff', { fontStyle: 'bold' })).setOrigin(0.5));
      if (!unlocked) {
        root.add(this.add.text(x, 200, AB.t('locked') + '\n' + AB.t('unlocks') + ' ▸', AB.style(24, '#a0a0c0')).setOrigin(0.5));
        return 3 + this.sel;
      }
      var need = S.xpForLevel(cs.level);
      root.add(this.add.text(x, 146, AB.t('level') + ' ' + cs.level + '/' + AB.MAX_LEVEL + '   •   XP ' + (cs.level >= AB.MAX_LEVEL ? 'MAX' : cs.xp + '/' + need) + '   •   ' + AB.t('skillPoints') + ': ' + cs.points, AB.style(19, '#9affd0')).setOrigin(0.5));
      var g = this.add.graphics(); root.add(g);
      g.fillStyle(0x222233, 1); g.fillRoundedRect(x - 230, 172, 460, 12, 6);
      g.fillStyle(0x9affd0, 1); g.fillRoundedRect(x - 230, 172, Math.max(8, 460 * (cs.level >= AB.MAX_LEVEL ? 1 : cs.xp / need)), 12, 6);
      var ups = [['power', 'power'], ['defense', 'defense'], ['ki', 'kiStat']];
      ups.forEach(function (u, i) {
        var lvl = cs[u[0]];
        var b = AB.UI.button(s, x, 222 + i * 54, 460, 44, AB.t(u[1]) + '  ' + '■'.repeat(lvl) + '□'.repeat(5 - lvl) + '   ' + (lvl < 5 ? '+ ' + AB.t('upgrade') : 'MAX'),
          function () {
            if (cs.points > 0 && cs[u[0]] < 5) { cs[u[0]]++; cs.points--; S.save(); AB.Audio.play('levelup'); s.build(); }
            else AB.Audio.play('menu_back');
          }, { size: 18, disabled: cs.points <= 0 || lvl >= 5 });
        root.add(b.c); items.push(b);
      });
      root.add(this.add.text(x, 392, AB.t('costumes'), AB.style(22, '#ffd23a', { fontStyle: 'bold' })).setOrigin(0.5));
      [0, 1, 2].forEach(function (k) {
        var owned = cs.owned.indexOf(k) >= 0, eq = cs.costume === k;
        var label = eq ? AB.t('equipped') : owned ? AB.t('equip') : AB.t('buy') + ' ◆' + AB.COSTUME_PRICE[k];
        var b = AB.UI.button(s, x + (k - 1) * 160, 438, 150, 44, (k + 1) + ': ' + label, function () {
          if (owned) { cs.costume = k; S.save(); s.build(); return; }
          if (AB.Save.data.coins >= AB.COSTUME_PRICE[k]) { AB.Save.data.coins -= AB.COSTUME_PRICE[k]; cs.owned.push(k); cs.costume = k; S.save(); AB.Audio.play('coin'); s.build(); }
          else AB.Audio.play('menu_back');
        }, { size: 15, accent: eq ? 0x9affd0 : 0xffb02a });
        b.c.on && null;
        root.add(b.c); items.push(b);
        // swatch
        var sw = s.add.graphics(); var P = ch.palettes[k];
        [P.hair, P.top, P.pants, P.trim].forEach(function (col, j) { sw.fillStyle(col, 1); sw.fillRect(x + (k - 1) * 160 - 40 + j * 20, 466, 18, 10); });
        root.add(sw);
      });
      var t2 = S.tier2(ch.id);
      root.add(this.add.text(x, 506, AB.t('transformation') + ': ' + AB.tr(ch.tNames[0]) + (t2 ? '  +  ' + AB.tr(ch.tNames[1]) : ''), AB.style(18, '#ffffff')).setOrigin(0.5));
      root.add(this.add.text(x, 534, t2 ? AB.t('tier2Open') : AB.t('tier2Locked'), AB.style(16, t2 ? '#9affd0' : '#ffb0a0')).setOrigin(0.5));
      var lines = ch.specials.map(function (sp, i) { return (S.isDiscovered(ch.id, i) ? '✓ ' : '• ') + AB.tr(AB.SPECIAL_INPUTS[i]) + '  ' + AB.tr(sp.name); });
      root.add(this.add.text(x, 560, lines.join('\n'), AB.style(14, '#d8d8f0', { lineSpacing: 2, strokeThickness: 2 })).setOrigin(0.5, 0));
      return 3 + this.sel;
    }
    buildShop(root, items) {
      var s = this, S = AB.Save;
      root.add(this.add.text(W / 2, 96, AB.lang() === 'ar' ? 'افتح الشخصيات والساحات بالعملات أو عبر طور القصة' : 'Unlock fighters and arenas with coins or through Story Mode', AB.style(18, '#c8c8e8')).setOrigin(0.5));
      var i = 0;
      AB.CHARS.forEach(function (c) {
        if (S.isCharUnlocked(c.id)) return;
        var price = AB.CHAR_PRICE[c.id] || 800;
        var b = AB.UI.button(s, W / 2 - 300, 150 + i * 56, 520, 46, AB.tr(c.name) + ' — ' + AB.tr(c.title) + '   ◆ ' + price, function () {
          if (S.data.coins >= price) { S.data.coins -= price; S.unlockChar(c.id); S.save(); AB.Audio.play('coin'); AB.UI.toast(AB.t('unlocked'), AB.tr(c.name)); s.build(); } else AB.Audio.play('menu_back');
        }, { size: 18, disabled: S.data.coins < price });
        root.add(b.c); items.push(b); i++;
      });
      var j = 0;
      AB.STAGES.forEach(function (st) {
        if (S.isStageUnlocked(st.id)) return;
        var b = AB.UI.button(s, W / 2 + 300, 150 + j * 56, 520, 46, AB.tr(st.name) + '   ◆ ' + AB.STAGE_PRICE, function () {
          if (S.data.coins >= AB.STAGE_PRICE) { S.data.coins -= AB.STAGE_PRICE; S.unlockStage(st.id); S.save(); AB.Audio.play('coin'); AB.UI.toast(AB.t('unlocked'), AB.tr(st.name)); s.build(); } else AB.Audio.play('menu_back');
        }, { size: 18, disabled: S.data.coins < AB.STAGE_PRICE });
        root.add(b.c); items.push(b); j++;
      });
      if (!i && !j) root.add(this.add.text(W / 2, 300, AB.lang() === 'ar' ? 'لقد فتحت كل شيء!' : 'Everything is unlocked!', AB.style(32, '#9affd0')).setOrigin(0.5));
      var st = S.data.stats;
      root.add(this.add.text(W / 2, H - 90, (AB.lang() === 'ar' ? 'انتصارات ' : 'Wins ') + st.wins + '  •  ' + (AB.lang() === 'ar' ? 'هزائم ' : 'Losses ') + st.losses + '  •  ' + AB.t('hits') + ' max ' + st.maxCombo + '  •  ' + AB.t('survival') + ' ' + st.survivalBest + '  •  ' + AB.t('tournament') + ' ' + st.tournaments, AB.style(17, '#b0b0d0')).setOrigin(0.5));
    }
    buildAch(root) {
      var s = this, A = AB.Save.data.achievements;
      AB.ACHIEVEMENTS.forEach(function (a, i) {
        var col = i % 2, row = Math.floor(i / 2), x = W / 2 + (col ? 300 : -300), y = 120 + row * 74;
        var got = !!A[a.id];
        var g = s.add.graphics();
        g.fillStyle(got ? 0x2a2010 : 0x101018, 0.9); g.fillRoundedRect(x - 280, y - 30, 560, 62, 10);
        g.lineStyle(2, got ? 0xffd23a : 0x3a3a50, 1); g.strokeRoundedRect(x - 280, y - 30, 560, 62, 10);
        AB.drawStar(g, x + (AB.isRTL() ? 250 : -250), y, 14, 6, got ? 0xffd23a : 0x3a3a50);
        root.add(g);
        root.add(s.add.text(x, y - 10, AB.tr(a.name), AB.style(20, got ? '#ffd23a' : '#8a8aa0', { fontStyle: 'bold' })).setOrigin(0.5));
        root.add(s.add.text(x, y + 14, AB.tr(a.desc), AB.style(15, got ? '#ffffff' : '#6a6a80')).setOrigin(0.5));
      });
    }
    update(t, d) {
      var dt = d / 1000; this.t += dt;
      if (this.tab === 0 && this.pv && this.pv.c.active) {
        var p = this.pv; p.g.clear(); p.au.clear();
        var pose = AB.copyPose(AB.POSES.idle); pose.by += Math.sin(this.t * 3) * 2;
        if (p.ul) AB.drawAura(p.au, AB.ELEMENTS[p.ch.elem].color, this.t, 0.5, 4);
        AB.drawFighter(p.g, p.ch, pose, { time: this.t, ground: true, costume: p.cos });
        p.c.setAlpha(p.ul ? 1 : 0.15);
      }
      this.menu.update(dt);
    }
  }
  AB.ProgressScene = ProgressScene;
})(window.AB);
