/* Character select (1P / 2P / opponent pick) and Stage select */
(function (AB) {
  var W = AB.W, H = AB.H;
  var COLS = 5;
  var STAT_COLS = { power: 0xff6a5a, speed: 0x66e0ff, defense: 0x9affd0, ki: 0xffd23a };

  class SelectScene extends Phaser.Scene {
    constructor() { super('Select'); }
    init(data) { this.data2 = data || { mode: 'cpu', players: 1 }; }
    create() {
      var s = this, d = this.data2;
      AB.UI.fadeIn(this);
      AB.Audio.music('select');
      AB.UI.background(this, { colors: [0x06040e, 0x150a2c, 0x0c1a34, 0x04020a], ray: 0x66e0ff });
      this.title = AB.UI.title(this, AB.t('chooseFighter'), 44, 40);
      this.modeTxt = this.add.text(W / 2, 84, AB.t(d.mode === 'cpu' ? 'vsCpu' : d.mode), AB.style(20, '#ffd23a')).setOrigin(0.5).setDepth(30);
      this.t = 0;

      // grid
      this.cards = [];
      var cw = 118, ch = 122;
      AB.CHARS.forEach(function (c, i) {
        var col = i % COLS, row = Math.floor(i / COLS);
        var x = W / 2 + (col - (COLS - 1) / 2) * 128, y = 196 + row * 134;
        var g = s.add.graphics().setDepth(10);
        var unlocked = AB.Save.isCharUnlocked(c.id);
        g.fillStyle(unlocked ? AB.col.darken(AB.ELEMENTS[c.elem].dark, 0.7) : 0x101018, 1);
        AB.UI.para(g, x, y, cw, ch, 8); g.fillPath();
        g.fillStyle(AB.ELEMENTS[c.elem].color, unlocked ? 0.25 : 0.05);
        AB.UI.para(g, x, y + 30, cw, ch - 60, 8); g.fillPath();
        var pg = s.add.graphics().setDepth(11);
        pg.x = x; pg.y = y - 6; pg.setScale(1.15);
        AB.drawPortrait(pg, c, { costume: AB.Save.char(c.id).costume });
        var m = s.make.graphics(); m.fillStyle(0xffffff); AB.UI.para(m, x, y, cw - 4, ch - 4, 8); m.fillPath();
        pg.setMask(m.createGeometryMask());
        if (!unlocked) { pg.setAlpha(0.18); }
        var nm = s.add.text(x, y + ch / 2 - 14, unlocked ? AB.tr(c.name) : AB.t('locked'), AB.style(17, unlocked ? '#ffffff' : '#8888a0', { fontStyle: 'bold' })).setOrigin(0.5).setDepth(12);
        var fr = s.add.graphics().setDepth(13);
        var zone = s.add.zone(x, y, cw, ch).setInteractive({ useHandCursor: true }).setDepth(14);
        zone.on('pointerdown', function () { s.clickCard(i); });
        s.cards.push({ x: x, y: y, ch: c, fr: fr, unlocked: unlocked });
      });

      // players
      this.P = [];
      var p1 = { idx: 0, done: false, ctrl: new AB.HumanController('p1', 0), color: 0xff5a4a, side: 0, costume: 0 };
      this.P.push(p1);
      if (d.players === 2) this.P.push({ idx: 1, done: false, ctrl: new AB.HumanController('p2', 1), color: 0x4aa0ff, side: 1, costume: 0 });
      this.phase = 0; // for pickOpp: 0 own, 1 opponent
      this.oppIdx = 1; this.diff = AB.Flow.diff === undefined ? AB.Save.data.settings.difficulty : AB.Flow.diff;
      this.menuIn = new AB.MenuInput(); this.menuIn.poll(0);
      this.P.forEach(function (p) { p.costume = AB.Save.char(AB.CHARS[p.idx].id).costume; p.ctrl.update(); });

      // previews
      this.prev = [this.mkPreview(170, 0), this.mkPreview(W - 170, 1)];
      this.info = [this.mkInfo(170, 0), this.mkInfo(W - 170, 1)];
      this.movesTxt = this.add.text(W / 2, 438, '', AB.style(16, '#e8e8ff', { align: AB.isRTL() ? 'right' : 'left', lineSpacing: 5, strokeThickness: 3 })).setOrigin(0.5, 0).setDepth(30);
      this.movesG = this.add.graphics().setDepth(29);

      // touch buttons
      var bc = AB.UI.button(this, W / 2 + 120, H - 34, 200, 44, AB.t('confirm'), function () { s.confirm(s.activeP()); }, { size: 20 });
      var bb = AB.UI.button(this, W / 2 - 120, H - 34, 200, 44, AB.t('back'), function () { s.back(s.activeP()); }, { size: 20 });
      this.diffBtn = null;
      if (d.pickOpp && d.mode === 'cpu') {
        this.diffBtn = AB.UI.button(this, W / 2, 84, 260, 34, '', function () { s.cycleDiff(); }, { size: 17, depth: 31 });
        this.modeTxt.setVisible(false);
        this.updDiff();
      }
      this.helpTxt = this.add.text(W / 2, 406, '', AB.style(15, '#b8b8d8')).setOrigin(0.5).setDepth(30);
      this.refresh();
    }
    activeP() { return this.P[0]; }
    cycleDiff() { this.diff = (this.diff + 1) % 4; this.updDiff(); AB.Audio.play('menu_move'); }
    updDiff() { if (this.diffBtn) this.diffBtn.setLabel(AB.t('difficulty') + ': ' + AB.tr(AB.DIFFICULTY[this.diff].name)); }

    mkPreview(x, side) {
      var c = this.add.container(x, H - 36).setDepth(20).setScale((side ? -1 : 1) * 1.5, 1.5);
      var au = this.add.graphics().setBlendMode('ADD'), g = this.add.graphics();
      c.add([au, g]); c.g = g; c.au = au;
      var sh = this.add.ellipse(x, H - 32, 150, 26, 0x000000, 0.45).setDepth(19);
      c.sh = sh;
      return c;
    }
    mkInfo(x, side) {
      var o = {};
      o.name = this.add.text(x, 118, '', AB.style(36, '#ffffff', { fontStyle: 'bold' })).setOrigin(0.5).setDepth(30);
      o.title = this.add.text(x, 156, '', AB.style(18, '#ffd23a')).setOrigin(0.5).setDepth(30);
      o.g = this.add.graphics().setDepth(30);
      o.stat = [];
      var self = this;
      ['power', 'speed', 'defense', 'kiStat'].forEach(function (k, i) {
        o.stat.push(self.add.text(x + (AB.isRTL() ? 120 : -120), 186 + i * 20, AB.t(k), AB.style(14, '#d0d0e8')).setOrigin(AB.isRTL() ? 1 : 0, 0.5).setDepth(30));
      });
      o.lvl = this.add.text(x, 272, '', AB.style(16, '#9affd0')).setOrigin(0.5).setDepth(30);
      o.tag = this.add.text(x, 300, '', AB.style(22, '#ffffff', { fontStyle: 'bold' })).setOrigin(0.5).setDepth(30);
      o.x = x;
      return o;
    }

    clickCard(i) {
      var p = this.activeP();
      if (this.data2.pickOpp && this.phase === 1) { if (this.oppIdx === i) this.confirm(p); else { this.oppIdx = i; AB.Audio.play('menu_move'); this.refresh(); } return; }
      if (p.done) return;
      if (p.idx === i) this.confirm(p);
      else { p.idx = i; p.costume = AB.Save.char(AB.CHARS[i].id).costume; AB.Audio.play('menu_move'); this.refresh(); }
    }
    move(p, dx, dy) {
      var cur = (this.data2.pickOpp && this.phase === 1) ? this.oppIdx : p.idx;
      var N = AB.CHARS.length, rows = Math.ceil(N / COLS);
      var col = cur % COLS, row = Math.floor(cur / COLS);
      col = (col + dx + COLS) % COLS; row = (row + dy + rows) % rows;
      var n = row * COLS + col;
      if (n >= N) n = dx ? (dx > 0 ? row * COLS : N - 1) : N - 1;
      if (this.data2.pickOpp && this.phase === 1) this.oppIdx = n;
      else { p.idx = n; p.costume = AB.Save.char(AB.CHARS[n].id).costume; }
      AB.Audio.play('menu_move'); this.refresh();
    }
    cycleCostume(p) {
      var c = AB.CHARS[p.idx], owned = AB.Save.char(c.id).owned;
      var k = owned.indexOf(p.costume); p.costume = owned[(k + 1) % owned.length];
      AB.Audio.play('menu_move'); this.refresh();
    }
    confirm(p) {
      var d = this.data2;
      if (d.pickOpp && this.phase === 1) {
        AB.Audio.play('menu_select'); this.finish(); return;
      }
      if (p.done) return;
      if (!this.cards[p.idx].unlocked) { AB.Audio.play('menu_back'); return; }
      p.done = true; AB.Audio.play('menu_select');
      var c = AB.CHARS[p.idx];
      this.fxBurst(p.side === 0 ? 170 : W - 170, c);
      if (d.pickOpp) { this.phase = 1; this.oppIdx = (p.idx + 1) % AB.CHARS.length; this.refresh(); return; }
      if (this.P.every(function (q) { return q.done; })) this.finish();
      this.refresh();
    }
    back(p) {
      var d = this.data2;
      AB.Audio.play('menu_back');
      if (d.pickOpp && this.phase === 1) { this.phase = 0; this.P[0].done = false; this.refresh(); return; }
      if (p.done) { p.done = false; this.refresh(); return; }
      AB.UI.go(this, 'Menu');
    }
    fxBurst(x, c) {
      var e = this.add.particles(x, H - 260, 'glow', { speed: { min: 100, max: 400 }, lifespan: 600, scale: { start: 1, end: 0 }, blendMode: 'ADD', tint: AB.ELEMENTS[c.elem].color, emitting: false }).setDepth(25);
      e.explode(30);
      this.time.delayedCall(900, function () { e.destroy(); });
      this.cameras.main.flash(120, 255, 255, 255, false);
    }
    finish() {
      var d = this.data2, F = AB.Flow, P = this.P;
      F.p1 = { char: AB.CHARS[P[0].idx].id, costume: P[0].costume };
      if (d.players === 2) F.p2 = { char: AB.CHARS[P[1].idx].id, costume: P[1].costume, human: true };
      else if (d.pickOpp) F.p2 = { char: AB.CHARS[this.oppIdx].id, costume: this.oppIdx === P[0].idx ? (P[0].costume + 1) % 3 : 0, cpu: true };
      F.diff = this.diff;
      var self = this;
      this.time.delayedCall(350, function () {
        if (d.mode === 'story') {
          AB.Save.data.story = { char: F.p1.char, chapter: 0, completed: false };
          AB.Save.save();
          AB.UI.go(self, 'Story');
        } else if (d.mode === 'tournament') { AB.Tour.create(F.p1.char); AB.UI.go(self, 'Tournament'); }
        else if (d.mode === 'survival') { F.surv = { wave: 1, hp: null, score: 0 }; AB.nextSurvival(self); }
        else AB.UI.go(self, 'StageSelect');
      });
    }

    refresh() {
      var s = this, d = this.data2;
      this.cards.forEach(function (c, i) {
        c.fr.clear();
        s.P.forEach(function (p, k) {
          var on = (d.pickOpp && s.phase === 1) ? false : p.idx === i;
          if (on) { c.fr.lineStyle(5, p.color, 1); AB.UI.para(c.fr, c.x, c.y, 122 + k * 8, 126 + k * 8, 8); c.fr.strokePath(); }
        });
        if (d.pickOpp && s.phase === 1) {
          if (s.oppIdx === i) { c.fr.lineStyle(5, 0x4aa0ff, 1); AB.UI.para(c.fr, c.x, c.y, 122, 126, 8); c.fr.strokePath(); }
          if (s.P[0].idx === i) { c.fr.lineStyle(3, 0xff5a4a, 0.8); AB.UI.para(c.fr, c.x, c.y, 112, 116, 8); c.fr.strokePath(); }
        }
      });
      var left = AB.CHARS[this.P[0].idx];
      var right = d.players === 2 ? AB.CHARS[this.P[1].idx] : (d.pickOpp && this.phase === 1 ? AB.CHARS[this.oppIdx] : null);
      this.fillInfo(this.info[0], left, this.P[0].costume, this.P[0].done ? AB.t('ready') : AB.t('p1'), this.cards[this.P[0].idx].unlocked);
      if (right) this.fillInfo(this.info[1], right, d.players === 2 ? this.P[1].costume : 0, d.players === 2 ? (this.P[1].done ? AB.t('ready') : AB.t('p2')) : AB.t('cpu'), true);
      else this.fillInfo(this.info[1], null);
      this.prev[1].setVisible(!!right); this.prev[1].sh.setVisible(!!right);
      // move list for focused char
      var focus = (d.pickOpp && this.phase === 1) ? AB.CHARS[this.oppIdx] : left;
      var cIdx = (d.pickOpp && this.phase === 1) ? this.oppIdx : this.P[0].idx;
      if (!this.cards[cIdx].unlocked && !(d.pickOpp && this.phase === 1)) {
        var price = AB.CHAR_PRICE[focus.id];
        var how = AB.STORY.filter(function (c) { return c.unlock && c.unlock.char === focus.id; })[0];
        this.movesTxt.setText(AB.t('locked') + '\n' + (how ? AB.t('story') + ' — ' + AB.t('chapter') + ' ' + (AB.STORY.indexOf(how) + 1) : '') + (price ? '\n' + AB.t('progress') + ': ◆ ' + price : ''));
      } else {
        var lines = [AB.t('specials') + ':'];
        focus.specials.forEach(function (sp, i) { lines.push(AB.tr(AB.SPECIAL_INPUTS[i]) + '   ' + AB.tr(sp.name)); });
        lines.push(AB.t('ultimate') + ':  ' + AB.tr(focus.ult.name));
        lines.push(AB.t('transformation') + ':  ' + AB.tr(focus.tNames[0]) + ' / ' + AB.tr(focus.tNames[1]));
        this.movesTxt.setText(lines.join('\n'));
      }
      this.movesG.clear(); this.movesG.fillStyle(0x000000, 0.45); this.movesG.fillRoundedRect(W / 2 - 250, 428, 500, this.movesTxt.height + 20, 10);
      var help = AB.lang() === 'ar' ? 'تحريك: الأسهم/WASD  •  تأكيد: J / Enter  •  زي: L  •  رجوع: K / Esc' : 'Move: Arrows/WASD • Confirm: J / Enter • Costume: L • Back: K / Esc';
      if (d.players === 2) help = AB.lang() === 'ar' ? 'اللاعب 1: WASD + J/K/L  •  اللاعب 2: الأسهم + , . /' : 'P1: WASD + J/K/L  •  P2: Arrows + , . /';
      if (d.pickOpp) help = (this.phase === 0 ? (AB.lang() === 'ar' ? 'اختر مقاتلك' : 'Pick your fighter') : (AB.lang() === 'ar' ? 'اختر خصمك' : 'Pick your opponent')) + '  •  ' + help;
      this.helpTxt.setText(help);
    }
    fillInfo(o, c, costume, tag, unlocked) {
      o.g.clear();
      if (!c) { o.name.setText(''); o.title.setText(''); o.lvl.setText(''); o.tag.setText(''); o.stat.forEach(function (t) { t.setVisible(false); }); return; }
      o.stat.forEach(function (t) { t.setVisible(unlocked); });
      o.name.setText(unlocked ? AB.tr(c.name) : '???'); o.title.setText(unlocked ? AB.tr(c.title) : AB.t('locked'));
      o.name.setShadow(0, 0, AB.col.css(AB.ELEMENTS[c.elem].color), 14, true, true);
      if (unlocked) {
        var st = c.stats, vals = [st.power, st.speed, st.defense, st.ki], cols = [STAT_COLS.power, STAT_COLS.speed, STAT_COLS.defense, STAT_COLS.ki];
        for (var i = 0; i < 4; i++) AB.UI.statBar(o.g, o.x - (AB.isRTL() ? 120 : -10), 181 + i * 20, 110, (vals[i] - 0.7) / 0.6, cols[i]);
        var cs = AB.Save.char(c.id);
        o.lvl.setText(AB.t('level') + ' ' + cs.level + '   •   ' + AB.t('costumes') + ' ' + (cs.owned.indexOf(costume) + 1) + '/' + cs.owned.length);
      } else o.lvl.setText('');
      o.tag.setText(tag || '');
    }

    update(time, delta) {
      var dt = delta / 1000, s = this, d = this.data2;
      this.t += dt;
      var mi = this.menuIn.poll(dt);
      this.P.forEach(function (p, k) {
        p.ctrl.update();
        var pr = p.ctrl.pressed;
        var useMenu = k === 0 && d.players === 1;
        var L = useMenu ? mi.left : pr.left, R = useMenu ? mi.right : pr.right, U = useMenu ? mi.up : pr.up, D = useMenu ? mi.down : pr.down;
        var ok, bk;
        if (useMenu) { ok = pr.punch || mi.ok; bk = pr.kick || mi.back; }
        else if (k === 0) { ok = pr.punch; bk = pr.kick || (mi.back && AB.keyDown(27)); }
        else { ok = pr.punch || pr.ultimate; bk = pr.kick; }
        var locked = p.done && !(d.pickOpp && s.phase === 1);
        if (!locked) {
          if (L) s.move(p, -1, 0); if (R) s.move(p, 1, 0); if (U) s.move(p, 0, -1); if (D) s.move(p, 0, 1);
          if (pr.special && !(d.pickOpp && s.phase === 1)) s.cycleCostume(p);
          if (pr.special && d.pickOpp && s.phase === 1 && s.diffBtn) s.cycleDiff();
        }
        if (ok) s.confirm(p);
        if (bk) s.back(p);
      });
      // previews
      var left = AB.CHARS[this.P[0].idx];
      var right = d.players === 2 ? AB.CHARS[this.P[1].idx] : (d.pickOpp && this.phase === 1 ? AB.CHARS[this.oppIdx] : null);
      this.drawPrev(this.prev[0], left, this.P[0].costume, this.P[0].done, this.cards[this.P[0].idx].unlocked);
      if (right) this.drawPrev(this.prev[1], right, d.players === 2 ? this.P[1].costume : (this.oppIdx === this.P[0].idx ? (this.P[0].costume + 1) % 3 : 0), d.players === 2 && this.P[1].done, true);
    }
    drawPrev(c, ch, costume, ready, unlocked) {
      c.g.clear(); c.au.clear();
      var pose = ready ? AB.POSES.victory : AB.copyPose(AB.POSES.idle);
      if (!ready) pose.by += Math.sin(this.t * 3) * 2;
      if (ready) AB.drawAura(c.au, AB.ELEMENTS[ch.elem].color, this.t, 0.8, 4);
      AB.drawFighter(c.g, ch, pose, { time: this.t, ground: true, costume: costume });
      c.setAlpha(unlocked ? 1 : 0.15);
    }
  }

  // ---------------- Stage select ----------------
  class StageSelectScene extends Phaser.Scene {
    constructor() { super('StageSelect'); }
    create() {
      var s = this;
      AB.UI.fadeIn(this);
      AB.UI.background(this, { colors: [0x04060e, 0x0a1a2c, 0x1a0a2c, 0x04020a], ray: 0xffd23a });
      AB.UI.title(this, AB.t('chooseStage'), 48, 40);
      this.cards = [];
      var btns = [];
      AB.STAGES.forEach(function (st, i) {
        var col = i % 4, row = Math.floor(i / 4);
        var x = W / 2 + (col - 1.5) * 300, y = 210 + row * 230;
        var unlocked = AB.Save.isStageUnlocked(st.id);
        var stg = new AB.Stage(s, st.id, true).build();
        var sc = 270 / W;
        stg.root.setScale(sc).setPosition(x - 135, y - 76).setDepth(10);
        var m = s.make.graphics(); m.fillStyle(0xffffff); m.fillRect(x - 135, y - 76, 270, 152);
        stg.root.setMask(m.createGeometryMask());
        if (!unlocked) stg.root.setAlpha(0.2);
        var b = AB.UI.button(s, x, y + 100, 280, 40, unlocked ? AB.tr(st.name) : AB.t('locked'), function () { s.pick(i); }, { size: 17, disabled: !unlocked });
        var fr = s.add.graphics().setDepth(12);
        var z = s.add.zone(x, y, 270, 152).setInteractive({ useHandCursor: true }); z.on('pointerdown', function () { s.menu.focus(i); s.pick(i); });
        b.c.y = y + 100;
        b.orig = b.setFocus;
        b.setFocus = function (v) { b.orig(v); fr.clear(); if (v) { fr.lineStyle(4, 0xffd23a, 1); fr.strokeRect(x - 137, y - 78, 274, 156); } };
        btns.push(b);
      });
      var rnd = AB.UI.button(this, W / 2, H - 36, 240, 40, AB.t('random'), function () { s.pick(-1); }, { size: 18 });
      btns.push(rnd);
      this.menu = new AB.UI.Menu(this, btns, { cols: 4, onBack: function () { AB.UI.go(s, 'Select', { mode: AB.Flow.mode, players: AB.Flow.mode === 'versus' ? 2 : 1, pickOpp: AB.Flow.mode !== 'versus' }); } });
    }
    pick(i) {
      var list = AB.STAGES.filter(function (st) { return AB.Save.isStageUnlocked(st.id); });
      var st = i < 0 ? list[Math.floor(Math.random() * list.length)] : AB.STAGES[i];
      if (!AB.Save.isStageUnlocked(st.id)) { AB.Audio.play('menu_back'); return; }
      AB.Flow.stage = st.id;
      AB.UI.go(this, 'Fight');
    }
    update(t, d) { this.menu.update(d / 1000); }
  }

  AB.SelectScene = SelectScene;
  AB.StageSelectScene = StageSelectScene;
})(window.AB);
