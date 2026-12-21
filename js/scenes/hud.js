/* HUD overlay: health/energy/transform gauges, timer, combos, announcements, ultimate cut-ins, pause & training menus, touch controls */
(function (AB) {
  var W = AB.W, H = AB.H;

  class HUDScene extends Phaser.Scene {
    constructor() { super('HUD'); }
    init(d) { this.fight = d.fight; }
    create() {
      var s = this, F = this.fight;
      this.g = this.add.graphics().setDepth(10);
      this.t = 0;
      this.portraits = [this.mkPortrait(F.f1, 66, 64, 1), this.mkPortrait(F.f2, W - 66, 64, -1)];
      this.names = [
        this.add.text(126, 16, AB.tr(F.f1.ch.name), AB.style(20, '#ffffff', { fontStyle: 'bold', rtl: false })).setOrigin(0, 0.5).setDepth(12),
        this.add.text(W - 126, 16, AB.tr(F.f2.ch.name), AB.style(20, '#ffffff', { fontStyle: 'bold', rtl: false })).setOrigin(1, 0.5).setDepth(12)
      ];
      this.tag = [
        this.add.text(126, 112, F.f1.human || F.f2.human ? 'P1' : '', AB.style(14, '#ff8a7a')).setOrigin(0, 0.5).setDepth(12),
        this.add.text(W - 126, 112, F.f2.human ? 'P2' : AB.t('cpu') + ' • ' + AB.tr(F.f2.diff.name), AB.style(14, '#8ab8ff')).setOrigin(1, 0.5).setDepth(12)
      ];
      this.timerTxt = this.add.text(W / 2, 50, '99', { fontFamily: 'Impact, "Arial Black", sans-serif', fontSize: '50px', color: '#ffffff', stroke: '#000', strokeThickness: 7 }).setOrigin(0.5).setDepth(12);
      this.kiTxt = [this.add.text(126, 82, '', AB.style(13, '#fff', { rtl: false })).setOrigin(0, 0.5).setDepth(12), this.add.text(W - 126, 82, '', AB.style(13, '#fff', { rtl: false })).setOrigin(1, 0.5).setDepth(12)];
      this.combo = [this.mkCombo(170, 0), this.mkCombo(W - 170, 1)];
      this.msg = this.add.text(W / 2, H * 0.4, '', AB.style(90, '#ffffff', { fontStyle: 'bold', strokeThickness: 12 })).setOrigin(0.5).setDepth(50).setAlpha(0);
      this.msg2 = this.add.text(W / 2, H * 0.4 + 80, '', AB.style(40, '#ffffff', { fontStyle: 'bold', strokeThickness: 8 })).setOrigin(0.5).setDepth(50).setAlpha(0);
      this.hintTxt = this.add.text(W / 2, 150, '', AB.style(20, '#ffe08a')).setOrigin(0.5).setDepth(40).setAlpha(0);
      this.clashTxt = this.add.text(W / 2, 168, AB.t('clash'), AB.style(30, '#ffffff', { fontStyle: 'bold' })).setOrigin(0.5).setDepth(40).setVisible(false);
      this.clashBar = this.add.graphics().setDepth(40);
      this.fps = this.add.text(8, H - 8, '', AB.style(13, '#9affd0')).setOrigin(0, 1).setDepth(60).setVisible(AB.Save.data.settings.showFps);
      this.cut = this.add.container(0, 0).setDepth(70).setVisible(false);
      this.menuIn = new AB.MenuInput(); this.menuIn.poll(0);
      this.escPrev = false;

      // touch controls
      if (AB.wantTouch()) {
        this.touch = new AB.TouchControls(this);
        F.f1.ctrl.touch = this.touch;
      }
      if (F.training) this.buildTraining();
    }

    mkPortrait(f, x, y, face) {
      var c = this.add.container(x, y).setDepth(11);
      var bg = this.add.graphics();
      bg.fillStyle(0x000000, 0.6); bg.fillCircle(0, 0, 48);
      bg.fillStyle(AB.ELEMENTS[f.elem].dark, 1); bg.fillCircle(0, 0, 44);
      var pg = this.add.graphics(); pg.setScale(face * 0.95, 0.95); pg.y = 4;
      AB.drawPortrait(pg, f.ch, { costume: f.costume });
      var m = this.make.graphics(); m.fillStyle(0xffffff); m.fillCircle(x, y, 44);
      pg.setMask(m.createGeometryMask());
      var ring = this.add.graphics(); ring.lineStyle(4, AB.ELEMENTS[f.elem].color, 1); ring.strokeCircle(0, 0, 46);
      c.add([bg, pg, ring]); c.pg = pg; c.f = f; c.tl = 0; c.face = face;
      return c;
    }
    mkCombo(x, side) {
      var n = this.add.text(x, 260, '', { fontFamily: 'Impact, "Arial Black", sans-serif', fontSize: '76px', color: '#ffd23a', stroke: '#3a0a00', strokeThickness: 9, fontStyle: 'italic' }).setOrigin(0.5).setDepth(30).setAlpha(0);
      var l = this.add.text(x, 312, AB.t('hits'), AB.style(26, '#ffffff', { fontStyle: 'bold' })).setOrigin(0.5).setDepth(30).setAlpha(0);
      return { n: n, l: l, last: 0, fade: 0 };
    }

    // ---------- API used by Fight ----------
    announce(text, color, size, dur, delay) {
      var t = this.msg;
      if (delay) t = this.msg2;
      t.setText(text).setColor(color || '#fff').setFontSize(size || 90).setScale(2.2).setAlpha(0);
      t.setShadow(0, 0, color || '#ff7a2a', 24, true, true);
      this.tweens.killTweensOf(t);
      this.tweens.add({ targets: t, scale: 1, alpha: 1, duration: 220, ease: 'Back.out', delay: delay || 0 });
      this.tweens.add({ targets: t, alpha: 0, scale: 1.2, duration: 300, delay: (delay || 0) + (dur || 800) });
    }
    hint(text, important) {
      var now = this.t;
      if (!important && this.lastHint && now - this.lastHint < 4) return;
      this.lastHint = now;
      var t = this.hintTxt; this.tweens.killTweensOf(t);
      t.setText(text).setAlpha(1).setColor(important ? '#9affd0' : '#ffe08a');
      this.tweens.add({ targets: t, alpha: 0, delay: 1600, duration: 400 });
    }
    banner(text, f) {
      var col = AB.col.css(f.auraColor());
      var t = this.add.text(f.side === 0 ? 300 : W - 300, 210, AB.t('transformTxt') + '\n' + text, AB.style(40, '#ffffff', { fontStyle: 'bold', strokeThickness: 8 })).setOrigin(0.5).setDepth(45);
      t.setShadow(0, 0, col, 24, true, true); t.setScale(0.3);
      this.tweens.add({ targets: t, scale: 1, duration: 250, ease: 'Back.out' });
      this.tweens.add({ targets: t, alpha: 0, y: 170, delay: 1300, duration: 400, onComplete: function () { t.destroy(); } });
    }
    cutin(f) {
      var s = this, c = this.cut;
      c.removeAll(true); c.setVisible(true).setAlpha(1);
      var col = AB.ELEMENTS[f.elem], dir = f.side === 0 ? 1 : -1;
      var band = this.add.graphics();
      band.fillStyle(0x000000, 0.55); band.fillRect(0, 0, W, H);
      band.fillStyle(col.dark, 1); band.beginPath(); band.moveTo(0, 230); band.lineTo(W, 170); band.lineTo(W, 470); band.lineTo(0, 530); band.closePath(); band.fillPath();
      band.fillStyle(col.color, 1); band.beginPath(); band.moveTo(0, 222); band.lineTo(W, 162); band.lineTo(W, 176); band.lineTo(0, 236); band.closePath(); band.fillPath();
      band.beginPath(); band.moveTo(0, 524); band.lineTo(W, 464); band.lineTo(W, 478); band.lineTo(0, 538); band.closePath(); band.fillPath();
      var lines = this.add.graphics().setBlendMode('ADD');
      var m = this.make.graphics(); m.fillStyle(0xffffff); m.beginPath(); m.moveTo(0, 236); m.lineTo(W, 176); m.lineTo(W, 464); m.lineTo(0, 524); m.closePath(); m.fillPath();
      var mask = m.createGeometryMask();
      var pg = this.add.graphics(); pg.setScale(dir * 4.6, 4.6); pg.x = dir > 0 ? -300 : W + 300; pg.y = 380;
      AB.drawPortrait(pg, f.ch, { costume: f.costume, tl: f.tl, mouth: true });
      pg.setMask(mask); lines.setMask(mask);
      var name = this.add.text(dir > 0 ? W - 60 : 60, 300, AB.tr(f.ch.ult.name), AB.style(64, '#ffffff', { fontStyle: 'bold', strokeThickness: 10 })).setOrigin(dir > 0 ? 1 : 0, 0.5);
      name.setShadow(0, 0, AB.col.css(col.color), 26, true, true);
      var sub = this.add.text(dir > 0 ? W - 60 : 60, 370, AB.t('ultimate') + ' — ' + AB.tr(f.ch.name), AB.style(26, AB.col.css(col.light))).setOrigin(dir > 0 ? 1 : 0, 0.5);
      c.add([band, lines, pg, name, sub]);
      this.cutLines = lines; this.cutT = 0; this.cutDir = dir; this.cutCol = col;
      this.tweens.add({ targets: pg, x: dir > 0 ? 330 : W - 330, duration: 260, ease: 'Cubic.out' });
      this.tweens.add({ targets: pg, x: dir > 0 ? 380 : W - 380, duration: 1000, delay: 260 });
      name.setScale(1.8).setAlpha(0);
      this.tweens.add({ targets: name, scale: 1, alpha: 1, duration: 220, delay: 180, ease: 'Back.out' });
      this.cameras.main.flash(120, 255, 255, 255);
      this.time.delayedCall(1250, function () { s.tweens.add({ targets: c, alpha: 0, duration: 150, onComplete: function () { c.setVisible(false); c.removeAll(true); s.cutLines = null; } }); });
    }
    clashOn() { this.clashTxt.setVisible(true); }
    clashOff() { this.clashTxt.setVisible(false); this.clashBar.clear(); }
    clashMeter(ratio, leftF, t) {
      var g = this.clashBar; g.clear();
      var x = W / 2 - 250, y = 200, w = 500;
      g.fillStyle(0x000000, 0.6); g.fillRect(x - 4, y - 4, w + 8, 26);
      var other = leftF.opp;
      g.fillStyle(AB.ELEMENTS[leftF.elem].color, 1); g.fillRect(x, y, w * ratio, 18);
      g.fillStyle(AB.ELEMENTS[other.elem].color, 1); g.fillRect(x + w * ratio, y, w * (1 - ratio), 18);
      g.fillStyle(0xffffff, 1); g.fillRect(x + w * ratio - 3, y - 6, 6, 30);
      this.clashTxt.setScale(1 + Math.sin(t * 20) * 0.06);
    }
    showPause(on) {
      var s = this;
      if (this.pauseC) { this.pauseC.destroy(); this.pauseC = null; this.pauseMenu = null; }
      if (!on) return;
      var c = this.pauseC = this.add.container(0, 0).setDepth(80);
      var bg = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.65);
      c.add(bg);
      var tt = this.add.text(W / 2, 140, AB.t('pause'), AB.style(56, '#ffffff', { fontStyle: 'bold' })).setOrigin(0.5); c.add(tt);
      var F = this.fight;
      var items = [
        [AB.t('resume'), function () { F.togglePause(); }],
        [AB.t('moveList'), function () { s.showMoves(); }],
        [AB.t('restart'), function () { F.paused = false; AB.Audio.stopAllLoops(); F.scene.restart(); }],
        [AB.t('quit'), function () { F.paused = false; AB.UI.go(F, 'Menu'); }]
      ];
      var btns = items.map(function (it, i) { var b = AB.UI.button(s, W / 2, 250 + i * 66, 340, 50, it[0], it[1], { depth: 81 }); c.add(b.c); return b; });
      this.pauseMenu = new AB.UI.Menu(this, btns, { onBack: function () { if (s.movesC) { s.movesC.destroy(); s.movesC = null; } else F.togglePause(); } });
    }
    showMoves() {
      var s = this, F = this.fight;
      if (this.movesC) { this.movesC.destroy(); this.movesC = null; return; }
      var c = this.movesC = this.add.container(0, 0).setDepth(85);
      var bg = this.add.graphics(); bg.fillStyle(0x0a0818, 0.96); bg.fillRoundedRect(110, 40, W - 220, H - 80, 16); bg.lineStyle(3, 0xffb02a, 1); bg.strokeRoundedRect(110, 40, W - 220, H - 80, 16);
      c.add(bg);
      c.add(this.add.text(W / 2, 80, AB.t('moveList') + ' — ' + AB.tr(F.f1.ch.name), AB.style(32, '#ffd23a', { fontStyle: 'bold' })).setOrigin(0.5));
      c.add(this.add.text(W / 2, H / 2 + 20, AB.moveListText(F.f1.ch), AB.style(19, '#ffffff', { align: 'center', lineSpacing: 6, strokeThickness: 3 })).setOrigin(0.5));
      var close = this.add.zone(W / 2, H / 2, W, H).setInteractive(); close.on('pointerdown', function () { s.showMoves(); }); c.add(close);
    }

    buildTraining() {
      var s = this, F = this.fight;
      var modes = ['stand', 'block', 'jump', 'cpu'], names = ['dStand', 'dBlock', 'dJump', 'dCpu'];
      this.dIdx = 0; F.trainInfKi = true;
      var y = 140;
      this.tb1 = AB.UI.button(this, 150, y, 250, 36, '', function () { s.dIdx = (s.dIdx + 1) % 4; F.setDummy(modes[s.dIdx]); upd(); }, { size: 16, depth: 41 });
      this.tb2 = AB.UI.button(this, 150, y + 44, 250, 36, '', function () { F.trainInfKi = !F.trainInfKi; upd(); }, { size: 16, depth: 41 });
      this.tb3 = AB.UI.button(this, 150, y + 88, 250, 36, AB.t('resetPos') + ' [3]', function () { F.resetPositions(); }, { size: 16, depth: 41 });
      this.tb4 = AB.UI.button(this, 150, y + 132, 250, 36, AB.t('moveList') + ' [4]', function () { s.toggleTrainMoves(); }, { size: 16, depth: 41 });
      function upd() {
        s.tb1.setLabel(AB.t('dummy') + ': ' + AB.t(names[s.dIdx]) + ' [1]');
        s.tb2.setLabel(AB.t('infKi') + ': ' + AB.t(F.trainInfKi ? 'on' : 'off') + ' [2]');
      }
      upd();
      this.trainKeys = {};
      this.tmoves = this.add.text(W - 30, 150, '', AB.style(15, '#ffffff', { align: AB.isRTL() ? 'right' : 'left', lineSpacing: 4, strokeThickness: 3 })).setOrigin(1, 0).setDepth(40);
      this.toggleTrainMoves(true);
    }
    toggleTrainMoves(force) {
      this.tmShow = force === true ? true : !this.tmShow;
      this.tmoves.setVisible(this.tmShow);
    }

    update(time, delta) {
      var dt = delta / 1000, F = this.fight, s = this;
      if (!F || !F.f1) return;
      this.t += dt;
      // pause key
      var esc = AB.keyDown(27) || this.padStart();
      if (esc && !this.escPrev) { if (this.movesC) this.showMoves(); else F.togglePause(); }
      this.escPrev = esc;
      if (this.pauseMenu && !this.movesC) this.pauseMenu.update(dt);
      if (F.training) {
        [49, 50, 51, 52].forEach(function (k, i) {
          var d = AB.keyDown(k);
          if (d && !s.trainKeys[k]) [s.tb1, s.tb2, s.tb3, s.tb4][i].cb();
          s.trainKeys[k] = d;
        });
        if (this.tmShow) {
          var ch = F.f1.ch, lines = [AB.t('specials')];
          ch.specials.forEach(function (sp, i) { lines.push((AB.Save.isDiscovered(ch.id, i) ? '✓ ' : '• ') + AB.tr(AB.SPECIAL_INPUTS[i]) + '  ' + AB.tr(sp.name) + '  (' + sp.cost + ')'); });
          lines.push(AB.t('ultimate') + ': ' + AB.tr(ch.ult.name));
          this.tmoves.setText(lines.join('\n'));
        }
      }
      this.drawBars(dt);
      this.timerTxt.setText(F.training ? '∞' : String(Math.ceil(F.timer)));
      if (F.timer < 10 && !F.training) this.timerTxt.setColor(Math.floor(this.t * 4) % 2 ? '#ff5a4a' : '#ffffff'); else this.timerTxt.setColor('#ffffff');
      // combo counters: defender's comboTaken shown on attacker's side
      [[F.f2, 0], [F.f1, 1]].forEach(function (p) {
        var def = p[0], cm = s.combo[p[1]], n = def.comboTaken;
        if (n >= 2) {
          if (n !== cm.last) {
            cm.n.setText(n).setAlpha(1).setScale(1.5); cm.l.setAlpha(1);
            s.tweens.add({ targets: cm.n, scale: 1, duration: 120 });
            cm.last = n; cm.fade = 1.0;
            if (p[1] === 0 && F.f1.human) {
              F.stats.maxCombo = Math.max(F.stats.maxCombo, n);
              if (n >= 10) AB.Save.achieve('combo10');
              if (n >= 20) AB.Save.achieve('combo20');
            }
          }
        } else if (cm.last) {
          cm.fade -= dt;
          if (cm.fade <= 0) { cm.n.setAlpha(0); cm.l.setAlpha(0); cm.last = 0; }
          else { cm.n.setAlpha(Math.min(1, cm.fade * 2)); cm.l.setAlpha(Math.min(1, cm.fade * 2)); }
        }
      });
      // portraits refresh when transform level changes
      this.portraits.forEach(function (c) {
        if (c.tl !== c.f.tl) { c.tl = c.f.tl; c.pg.clear(); AB.drawPortrait(c.pg, c.f.ch, { costume: c.f.costume, tl: c.f.tl }); }
      });
      // cut-in speed lines
      if (this.cutLines) {
        var L = this.cutLines; L.clear(); this.cutT += dt;
        for (var i = 0; i < 26; i++) {
          var y = 160 + (i * 53) % 380, x = ((i * 197 + this.cutT * 2600 * this.cutDir) % (W + 400) + W + 400) % (W + 400) - 200;
          L.lineStyle(3 + (i % 3), i % 2 ? 0xffffff : this.cutCol.light, 0.35); L.lineBetween(x, y, x - this.cutDir * (120 + i * 7), y + 4);
        }
      }
      if (this.fps.visible) this.fps.setText(Math.round(this.game.loop.actualFps) + ' FPS');
    }
    padStart() {
      var pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (var i = 0; i < pads.length; i++) { var p = pads[i]; if (p && p.buttons[9] && p.buttons[9].pressed) return true; }
      return false;
    }

    drawBars(dt) {
      var F = this.fight, g = this.g; g.clear();
      var self = this;
      [F.f1, F.f2].forEach(function (f, i) {
        var dir = i === 0 ? 1 : -1, x0 = i === 0 ? 122 : W - 122, w = 440, y = 32, h = 28;
        f.dispHp += (f.hp - f.dispHp) * Math.min(1, dt * (f.dispHp > f.hp ? 2.2 : 10));
        var r = f.hp / f.maxHp, rd = f.dispHp / f.maxHp;
        // frame
        g.fillStyle(0x000000, 0.7); bar(g, x0, y - 4, w + 8, h + 8, dir, 1, 12);
        g.fillStyle(0x3a0a0a, 1); bar(g, x0 + dir * 4, y, w, h, dir, 1, 10);
        g.fillStyle(0xffffff, 0.9); bar(g, x0 + dir * 4, y, w, h, dir, rd, 10);
        var col = r > 0.5 ? AB.col.mix(0xffd23a, 0x40e070, (r - 0.5) * 2) : AB.col.mix(0xff3a2a, 0xffd23a, r * 2);
        if (r < 0.25 && Math.floor(self.t * 6) % 2) col = 0xff7a6a;
        g.fillStyle(col, 1); bar(g, x0 + dir * 4, y, w, h, dir, r, 10);
        g.fillStyle(0xffffff, 0.25); bar(g, x0 + dir * 4, y, w, h * 0.35, dir, r, 10);
        // ki bar
        var ky = y + h + 10, kw = 320, kc = AB.ELEMENTS[f.elem].color, full = f.ki >= 100;
        g.fillStyle(0x000000, 0.7); bar(g, x0, ky - 3, kw + 6, 16, dir, 1, 6);
        g.fillStyle(full ? (Math.floor(self.t * 8) % 2 ? 0xffffff : kc) : kc, 1); bar(g, x0 + dir * 3, ky, kw, 10, dir, f.ki / 100, 5);
        g.lineStyle(2, 0x000000, 0.8);
        for (var k = 1; k < 4; k++) { var sx = x0 + dir * (3 + kw * k / 4); g.lineBetween(sx, ky, sx, ky + 10); }
        // transform bar
        var ty = ky + 18, tw = 220;
        g.fillStyle(0x000000, 0.7); bar(g, x0, ty - 2, tw + 4, 12, dir, 1, 4);
        var tcol = f.tl > 0 ? f.auraColor() : 0xffb02a;
        var tval = f.tl > 0 && f.tm < 1 ? f.tTimer / 16 : f.tm / 100;
        if (f.tl > 0 && f.tm >= 1) tval = f.tm / 100;
        g.fillStyle(f.tm >= 100 && Math.floor(self.t * 6) % 2 ? 0xffffff : tcol, 1); bar(g, x0 + dir * 2, ty, tw, 8, dir, tval, 4);
        for (var lv = 0; lv < 2; lv++) {
          var stx = x0 + dir * (tw + 18 + lv * 18);
          g.fillStyle(f.tl > lv ? 0xffd23a : 0x333344, 1); AB.drawStar(g, stx, ty + 4, 7, 3, f.tl > lv ? 0xffd23a : 0x444458);
        }
        // round wins
        for (var rw = 0; rw < F.roundsToWin && !F.training; rw++) {
          var cx = W / 2 - dir * (60 + rw * 22);
          g.fillStyle(0x000000, 0.7); g.fillCircle(cx, 96, 9);
          g.fillStyle(F.wins[i] > rw ? 0xffd23a : 0x333344, 1); g.fillCircle(cx, 96, 6);
        }
        self.kiTxt[i].setText(full ? 'ULTIMATE!' : (f.tm >= 100 && (f.tl === 0 || (f.tl === 1 && f.tier2)) ? 'TRANSFORM!' : ''));
        self.kiTxt[i].x = x0 + dir * (kw + 14); self.kiTxt[i].y = ky + 5;
        self.kiTxt[i].setColor(full ? '#ff9af8' : '#ffd23a');
      });
      // timer plate
      g.fillStyle(0x000000, 0.75); g.fillRoundedRect(W / 2 - 46, 16, 92, 70, 12);
      g.lineStyle(3, 0xffb02a, 1); g.strokeRoundedRect(W / 2 - 46, 16, 92, 70, 12);
      function bar(gg, x, y, w, h, dir, ratio, sk) {
        ratio = Math.max(0, Math.min(1, ratio));
        var x1 = x, x2 = x + dir * w * ratio;
        if (dir < 0) { var tmp = x1; x1 = x2; x2 = tmp; }
        if (x2 - x1 < 0.5) return;
        gg.beginPath(); gg.moveTo(x1 + (dir > 0 ? sk : 0), y); gg.lineTo(x2 + (dir < 0 ? -0 : 0), y); gg.lineTo(x2 - (dir < 0 ? sk : 0), y + h); gg.lineTo(x1, y + h); gg.closePath(); gg.fillPath();
      }
    }
  }

  AB.moveListText = function (ch) {
    var ar = AB.lang() === 'ar';
    var L = [];
    L.push(ar ? 'لكمة / ركلة (حتى 3 ضربات متتالية) — ↓+لكمة: ضربة رافعة — ↓+ركلة: كنس' : 'Punch / Kick (chains up to 3 hits) — ↓+Punch: launcher — ↓+Kick: sweep');
    L.push(ar ? 'القفز مرتان ثم إمساك القفز = طيران  •  اندفاع  •  اندفاع في الهواء = انتقال خاطف' : 'Double-jump then hold Up = flight • Dash • Air dash = instant teleport');
    L.push(ar ? 'صد (اضغطه لحظة الضربة = هجوم مضاد)  •  صد + اندفاع = مراوغة  •  شحن الطاقة' : 'Block (tap on impact = counter) • Block + Dash = dodge • Charge energy');
    L.push('');
    ch.specials.forEach(function (sp, i) { L.push(AB.tr(AB.SPECIAL_INPUTS[i]) + '  —  ' + AB.tr(sp.name) + '   [' + sp.cost + ']'); });
    L.push('');
    L.push(AB.t('ultimate') + ' (100%): ' + AB.tr(ch.ult.name));
    L.push(AB.t('transformation') + ': ' + AB.tr(ch.tNames[0]) + '  →  ' + AB.tr(ch.tNames[1]) + (ar ? ' (المستوى 5)' : ' (Lv 5)'));
    L.push('');
    var k = AB.Save.data.settings.keys.p1, n = AB.keyName;
    L.push((ar ? 'المفاتيح: ' : 'Keys: ') + n(k.left) + n(k.right) + n(k.up) + n(k.down) + (ar ? ' أو الأسهم' : ' or arrows') + ' • ' + AB.t('a_punch') + ' ' + n(k.punch) + ' • ' + AB.t('a_kick') + ' ' + n(k.kick) + ' • ' + AB.t('a_special') + ' ' + n(k.special) +
      ' • ' + AB.t('a_block') + ' ' + n(k.block) + ' • ' + AB.t('a_dash') + ' ' + n(k.dash) + ' • ' + AB.t('a_charge') + ' ' + n(k.charge) + ' • ' + AB.t('a_transform') + ' ' + n(k.transform) + ' • ' + AB.t('a_ultimate') + ' ' + n(k.ultimate));
    return L.join('\n');
  };
  AB.keyName = function (code) {
    var map = { 32: 'Space', 13: 'Enter', 37: '←', 38: '↑', 39: '→', 40: '↓', 186: ';', 188: ',', 190: '.', 191: '/', 219: '[', 221: ']', 222: "'", 16: 'Shift', 17: 'Ctrl', 18: 'Alt', 9: 'Tab', 220: '\\', 189: '-', 187: '=' };
    if (map[code]) return map[code];
    if (code >= 96 && code <= 105) return 'Num' + (code - 96);
    if (code >= 112 && code <= 123) return 'F' + (code - 111);
    return String.fromCharCode(code);
  };

  AB.HUDScene = HUDScene;
})(window.AB);
