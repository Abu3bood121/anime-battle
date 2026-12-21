/* Fight scene: rounds, timer, collisions, hit-stop, slow motion, dynamic 2.5D camera, cinematics, beam clashes */
(function (AB) {
  var W = AB.W, H = AB.H, FL = AB.FLOOR;

  class FightScene extends Phaser.Scene {
    constructor() { super('Fight'); }

    create() {
      var F = this.F = AB.Flow, s = this;
      this.mode = F.mode; this.training = F.mode === 'training';
      this.cameras.main.setBounds(0, 0, W, H);
      AB.UI.fadeIn(this);
      this.fx = new AB.FX(this); this.fx.init();
      this.stage = new AB.Stage(this, F.stage || 'city', false).build();
      AB.Audio.music(F.p2 && F.p2.boss ? 'boss' : (AB.STAGE[F.stage] || AB.STAGES[0]).music);
      this.objects = [];

      var c1 = new AB.HumanController('p1', 0, null);
      var p2human = !!(F.p2 && F.p2.human);
      var diff2 = F.p2 && F.p2.diff !== undefined ? F.p2.diff : F.diff;
      var c2 = p2human ? new AB.HumanController('p2', 1, null) : new AB.AIController(diff2, this.training ? 'stand' : 'cpu');
      if (AB.autoTest) { c1 = new AB.AIController(3, 'cpu'); }

      this.f1 = new AB.Fighter(this, { char: F.p1.char, costume: F.p1.costume, side: 0, ctrl: c1, x: 430, bonus: AB.Save.bonus(F.p1.char), tier2: AB.Save.tier2(F.p1.char) });
      this.f2 = new AB.Fighter(this, {
        char: F.p2.char, costume: F.p2.costume || 0, side: 1, ctrl: c2, x: 850, cpu: !p2human, diff: diff2, hpMul: F.p2.hp || 1, boss: F.p2.boss,
        bonus: p2human ? AB.Save.bonus(F.p2.char) : { power: 1 + diff2 * 0.03, defense: 1 + diff2 * 0.03, ki: 1 + diff2 * 0.05 },
        tier2: p2human ? AB.Save.tier2(F.p2.char) : (diff2 >= 2 || !!F.p2.boss)
      });
      this.f1.human = !AB.autoTest; this.f2.human = p2human;
      if (!p2human) c1.arrows = true;
      this.f1.opp = this.f2; this.f2.opp = this.f1;
      [c1, c2].forEach(function (c, i) { if (c instanceof AB.AIController) { c.me = i ? s.f2 : s.f1; c.opp = i ? s.f1 : s.f2; } });
      if (this.training) { this.f1.infKi = true; }

      this.wins = [0, 0]; this.roundNo = 0;
      this.roundsToWin = F.mode === 'survival' ? 1 : 2;
      this.stopT = 0; this.slow = 1; this.slowT = 0; this.locked = true; this.roundOver = false; this.clash = null; this.paused = false; this.cine = null;
      this.zoom = 1; this.stats = { maxCombo: 0, perfect: 0, ultKO: false, clash: false, ultimates: 0, transforms: 0, counters: 0 };
      this.clashG = this.add.graphics().setDepth(57).setBlendMode('ADD');

      this.scene.launch('HUD', { fight: this });
      this.hud = this.scene.get('HUD');
      this.events.once('shutdown', function () {
        AB.Audio.stopAllLoops();
        s.scene.stop('HUD');
      });
      this.time.delayedCall(60, function () { s.startRound(); });
    }

    // ---------- rounds ----------
    startRound() {
      var s = this;
      this.roundNo++;
      this.objects.forEach(function (o) { if (!o.dead) (o.die ? o.die() : (o.dead = true)); });
      this.objects = [];
      this.clash = null; this.clashG.clear();
      var keepHp = this.mode === 'survival' && this.roundNo === 1 && this.F.surv && this.F.surv.hp;
      var kiCarry = this.mode === 'survival' && this.F.surv && this.F.surv.ki;
      this.f1.reset(430, 1); this.f2.reset(850, -1);
      if (keepHp) this.f1.hp = Math.min(this.f1.maxHp, this.F.surv.hp);
      if (kiCarry) this.f1.ki = this.F.surv.ki;
      if (this.training) { this.f1.infKi = !!this.trainInfKi || this.trainInfKi === undefined; }
      this.f1.setState('intro'); this.f2.setState('intro');
      this.timer = 99; this.locked = true; this.roundOver = false; this.slow = 1; this.slowT = 0;
      this.stage.dim(0, 100);
      if (this.training) { this.locked = false; this.f1.toNeutral(); this.f2.toNeutral(); this.hud.announce(AB.t('training'), '#9affd0', 60, 700); return; }
      var final = this.wins[0] === this.roundsToWin - 1 && this.wins[1] === this.roundsToWin - 1 && this.roundsToWin > 1;
      var label = this.mode === 'survival' ? AB.t('wave') + ' ' + this.F.surv.wave : (final ? AB.t('finalRound') : AB.t('round') + ' ' + this.roundNo);
      if (this.F.p2.boss && this.roundNo === 1) this.time.delayedCall(100, function () { s.hud.announce(AB.t('boss'), '#ff5a5a', 40, 700, 200); });
      this.time.delayedCall(450, function () { s.hud.announce(label, '#ffffff', 72, 900); AB.Audio.play('gong'); });
      this.time.delayedCall(1700, function () {
        s.hud.announce(AB.t('fight'), '#ffd23a', 110, 600); AB.Audio.play('heavy'); s.shake(0.01, 200);
        s.locked = false; s.f1.toNeutral(); s.f2.toNeutral();
      });
    }

    onKO(loser, winner, h) {
      if (this.roundOver || this.training) {
        if (this.training) { var s0 = this; loser.hp = 1; this.time.delayedCall(900, function () { loser.hp = loser.maxHp; }); }
        return;
      }
      var s = this;
      this.roundOver = true; this.locked = true;
      this.slow = 0.2; this.slowT = 1.5;
      this.cameras.main.flash(200, 255, 255, 255);
      AB.Audio.play('ko');
      this.hud.announce(AB.t('ko'), '#ff4a3a', 130, 1400);
      this.koFocus = loser;
      this.stage.impact(loser.x, FL, 3, 0xffffff);
      if (winner === this.f1 && (winner.state === 'ultimate' || winner.state === 'beamhold' || h.ult)) this.stats.ultKO = true;
      this.time.delayedCall(2300, function () { s.endRound(winner); });
    }

    timeUp() {
      if (this.roundOver) return;
      var s = this;
      this.roundOver = true; this.locked = true;
      this.hud.announce(AB.t('timeUp'), '#ffd23a', 90, 1200);
      var r1 = this.f1.hp / this.f1.maxHp, r2 = this.f2.hp / this.f2.maxHp;
      var winner = Math.abs(r1 - r2) < 0.001 ? null : (r1 > r2 ? this.f1 : this.f2);
      this.time.delayedCall(1600, function () { s.endRound(winner); });
    }

    endRound(winner) {
      var s = this;
      this.koFocus = null;
      this.objects.forEach(function (o) { if (!o.dead) (o.die ? o.die() : (o.dead = true)); });
      this.objects = []; this.clash = null; this.clashG.clear(); AB.Audio.stopAllLoops();
      this.hud.clashOff();
      if (!winner) {
        this.hud.announce(AB.t('draw'), '#ffffff', 80, 1000);
        if (this.roundNo >= 5) winner = this.f1;
        else { this.time.delayedCall(1600, function () { s.startRound(); }); return; }
      }
      var wi = winner === this.f1 ? 0 : 1;
      this.wins[wi]++;
      winner.atk = null; winner.invuln = 0;
      if (winner.onGround) winner.setState('victory'); else winner.toNeutral();
      winner.mouth = false;
      if (winner.dmgTaken < 1) {
        this.hud.announce(AB.t('perfect'), '#9affd0', 80, 1000, 300);
        if (winner === this.f1) { this.stats.perfect++; if (winner.human) AB.Save.achieve('perfect'); }
      }
      if (this.wins[wi] >= this.roundsToWin) {
        this.time.delayedCall(700, function () {
          if (winner.onGround) winner.setState('victory');
          var nm = AB.tr(winner.ch.name) + ' ' + AB.t('wins');
          s.hud.announce(nm, '#ffd23a', 70, 1600);
          AB.Audio.play(winner === s.f1 || s.f2.human ? 'victory' : 'defeat');
        });
        this.time.delayedCall(2900, function () { s.endMatch(wi); });
      } else {
        this.time.delayedCall(1700, function () { s.startRound(); });
      }
    }

    endMatch(wi) {
      var data = {
        winner: wi, mode: this.mode, p1: this.F.p1, p2: this.F.p2, stats: this.stats,
        hp: this.f1.hp, ki: this.f1.ki, maxHp: this.f1.maxHp, rounds: this.wins.slice()
      };
      AB.UI.go(this, 'Result', data);
    }

    // ---------- systems used by fighters ----------
    addObj(o) { this.objects.push(o); return o; }
    hitStop(t) { this.stopT = Math.max(this.stopT, t); }
    shake(intensity, dur) { if (AB.Save.data.settings.shake) this.cameras.main.shake(dur, intensity); }
    hint(key) { if (this.hud) this.hud.hint(AB.t(key)); }
    discovered(f, idx) {
      if (AB.Save.discover(f.ch.id, idx) && this.hud) this.hud.hint(AB.t('discovered') + ': ' + AB.tr(f.ch.specials[idx].name), true);
    }
    onTransform(f, lvl) {
      var s = this;
      this.hud.banner(AB.tr(f.ch.tNames[lvl - 1]), f);
      this.cameras.main.flash(250, 255, 255, 255);
      this.stage.light(f.x, f.y, f.auraColor(), 3);
      if (f === this.f1) { this.stats.transforms++; if (f.human) { AB.Save.achieve('transform'); if (lvl === 2) AB.Save.achieve('tier2'); } }
      this.camTarget = { f: f, t: 1.0 };
    }
    cinematic(f, cb) {
      this.cine = { f: f, t: 0, cb: cb };
      this.locked = true;
      this.stage.dim(0.7, 150);
      this.hud.cutin(f);
      AB.Audio.play('ultimate');
      if (f === this.f1) this.stats.ultimates++;
    }
    endCinematicDim() { this.stage.dim(0, 400); }

    startClash(b1, b2) {
      if (this.clash) return;
      this.clash = { a: b1, b: b2, x: (b1.front() + b2.front()) / 2, t: 0, pa: b1.owner.ctrl.presses, pb: b2.owner.ctrl.presses };
      b1.state = 'clash'; b2.state = 'clash';
      this.hud.clashOn();
      AB.Audio.play('bigboom');
      this.shake(0.012, 300);
    }
    updateClash(dt) {
      var c = this.clash, A = c.a.owner, B = c.b.owner;
      if (c.a.dead || c.b.dead || c.a.state !== 'clash' || c.b.state !== 'clash') {
        var survivor = (c.a.dead || c.a.state !== 'clash') ? c.b : c.a;
        this.resolveClash(survivor, survivor === c.a ? c.b : c.a); return;
      }
      c.t += dt;
      var ma = A.ctrl.presses - c.pa, mb = B.ctrl.presses - c.pb;
      c.pa = A.ctrl.presses; c.pb = B.ctrl.presses;
      var push = (ma - mb) * 24 + ((A.powerMul() - B.powerMul()) * 40 + (A.tl - B.tl) * 30 + (c.a.mega ? 70 : 0) - (c.b.mega ? 70 : 0)) * dt;
      c.x += c.a.dir * push;
      c.a.len = Math.max(0, (c.x - c.a.x0) * c.a.dir); c.b.len = Math.max(0, (c.x - c.b.x0) * c.b.dir);
      var g = this.clashG; g.clear();
      var r = 54 + Math.sin(c.t * 40) * 10 + Math.min(40, c.t * 8), y = (c.a.y + c.b.y) / 2;
      g.fillStyle(c.a.col.color, 0.5); g.fillCircle(c.x - c.a.dir * 10, y, r * 1.3);
      g.fillStyle(c.b.col.color, 0.5); g.fillCircle(c.x - c.b.dir * 10, y, r * 1.3);
      g.fillStyle(0xffffff, 0.95); g.fillCircle(c.x, y, r * 0.7);
      g.lineStyle(3, 0xffffff, 0.8);
      for (var i = 0; i < 4; i++) { var an = Math.random() * 6.28, rr = r * (1.4 + Math.random()); g.lineBetween(c.x, y, c.x + Math.cos(an) * rr, y + Math.sin(an) * rr); }
      if (Math.random() < 0.7) this.fx.burst('spark', c.x, y, 3, Math.random() < 0.5 ? c.a.col.light : c.b.col.light);
      if (Math.random() < 0.25) this.shake(0.004, 60);
      this.hud.clashMeter((c.x - Math.min(A.x, B.x)) / Math.max(1, Math.abs(A.x - B.x)), A.x < B.x ? A : B, c.t);
      var dA = Math.abs(A.x - c.x), dB = Math.abs(B.x - c.x);
      if (dB < 95) return this.resolveClash(c.a, c.b);
      if (dA < 95) return this.resolveClash(c.b, c.a);
      if (c.t > 5.5) { var mid = (A.x + B.x) / 2; return (c.x - mid) * c.a.dir > 0 ? this.resolveClash(c.a, c.b) : this.resolveClash(c.b, c.a); }
    }
    resolveClash(win, lose) {
      var c = this.clash; this.clash = null; this.clashG.clear(); this.hud.clashOff();
      this.fx.explosion(c ? c.x : lose.front(), lose.y, 0xffffff, 3);
      AB.Audio.play('bigboom'); this.shake(0.025, 400);
      if (!lose.dead) { lose.state = 'fade'; AB.Audio.stopLoop(lose.loopKey); if (lose.owner.state === 'beamhold') lose.owner.endBeam(); }
      if (!win.dead) { win.state = 'grow'; win.t = Math.max(0, win.dur - 0.7); win.dmg *= 1.35; win.ticks = 0; }
      if (win.owner === this.f1 && this.f1.human) { this.stats.clash = true; AB.Save.achieve('clash'); }
      this.hud.announce(AB.tr(win.owner.ch.name) + '!', AB.col.css(win.col.light), 54, 600);
    }

    togglePause() {
      if (this.roundOver && !this.training) return;
      var now = performance.now();
      if (this._lastPause && now - this._lastPause < 350) return;
      this._lastPause = now;
      this.paused = !this.paused;
      this.hud.showPause(this.paused);
      if (this.paused) this.tweens.pauseAll(); else this.tweens.resumeAll();
    }

    // ---------- main loop ----------
    update(time, delta) {
      var rdt = Math.min(delta / 1000, 1 / 20);
      if (this.paused) return;
      var f1 = this.f1, f2 = this.f2;
      var dt = rdt;
      if (this.cine) {
        this.cine.t += rdt;
        if (this.cine.t > 1.35) {
          var cb = this.cine.cb; this.cine = null; this.locked = false; this.stage.dim(0.45, 200); cb();
        }
        dt = 0;
      }
      if (this.slowT > 0) { this.slowT -= rdt; if (this.slowT <= 0) this.slow = 1; }
      dt *= this.slow;
      if (this.stopT > 0) { this.stopT -= rdt; dt = 0; }

      if (dt > 0) {
        f1.ctrl.update(dt); f2.ctrl.update(dt);
        if (this.clash) {
          this.updateClash(dt);
        }
        f1.update(dt); f2.update(dt);
        this.separate();
        for (var i = 0; i < this.objects.length; i++) { var o = this.objects[i]; if (!o.dead) o.update(dt); }
        this.objects = this.objects.filter(function (o) { return !o.dead; });
        if (!this.locked && !this.roundOver && !this.training) {
          this.timer -= dt;
          if (this.timer <= 0) { this.timer = 0; this.timeUp(); }
        }
        if (this.training) this.trainingTick(dt);
      }
      f1.draw(dt || 0.0001); f2.draw(dt || 0.0001);
      this.updateCamera(rdt);
      this.stage.update(rdt, this.camMidX || W / 2);
    }

    separate() {
      var a = this.f1, b = this.f2;
      var skip = function (f) { return f.state === 'down' || f.state === 'ko' || f.vanish || f.state === 'dodge'; };
      if (skip(a) || skip(b)) return;
      var dx = b.x - a.x, ad = Math.abs(dx), minD = 54 * AB.FS;
      if (ad < minD && Math.abs(a.y - b.y) < 150) {
        var sgn = dx > 0 ? 1 : dx < 0 ? -1 : a.facing, push = (minD - ad) / 2;
        a.x -= sgn * push; b.x += sgn * push;
        if (a.x < AB.LEFT) { b.x += AB.LEFT - a.x; a.x = AB.LEFT; }
        if (a.x > AB.RIGHT) { b.x -= a.x - AB.RIGHT; a.x = AB.RIGHT; }
        if (b.x < AB.LEFT) { a.x += AB.LEFT - b.x; b.x = AB.LEFT; }
        if (b.x > AB.RIGHT) { a.x -= b.x - AB.RIGHT; b.x = AB.RIGHT; }
      }
    }

    updateCamera(dt) {
      var cam = this.cameras.main, a = this.f1, b = this.f2;
      var midX = (a.x + b.x) / 2, dist = Math.abs(a.x - b.x), high = Math.min(a.y, b.y);
      var z = Phaser.Math.Clamp(1.17 - dist / 1700, 1, 1.12);
      if (high < 330) z = 1 + (z - 1) * Math.max(0, (high - 180) / 150);
      var focusX = midX;
      if (this.koFocus) { z = 1.3; focusX = this.koFocus.x; }
      if (this.cine) { z = 1.22; focusX = this.cine.f.x; }
      if (this.camTarget) { this.camTarget.t -= dt; z = Math.max(z, 1.18); focusX = this.camTarget.f.x; if (this.camTarget.t <= 0) this.camTarget = null; }
      this.zoom += (z - this.zoom) * Math.min(1, dt * 4);
      cam.setZoom(this.zoom);
      var vh = H / this.zoom;
      this.camMidX = this.camMidX === undefined ? midX : this.camMidX + (focusX - this.camMidX) * Math.min(1, dt * 5);
      cam.centerOn(this.camMidX, H - vh / 2 - (this.koFocus || this.cine ? 30 : 0));
    }

    // ---------- training ----------
    trainingTick(dt) {
      var f1 = this.f1, f2 = this.f2;
      [f1, f2].forEach(function (f) {
        if (f.state === 'idle' || f.state === 'walk' || f.state === 'block' || f.state === 'crouch') {
          f.regenT = (f.regenT || 0) + dt;
          if (f.regenT > 1.2) f.hp = Math.min(f.maxHp, f.hp + f.maxHp * dt * 0.8);
        } else f.regenT = 0;
      });
      f1.infKi = this.trainInfKi !== false;
    }
    setDummy(mode) { if (this.f2.ctrl instanceof AB.AIController) { this.f2.ctrl.mode = mode; this.f2.ctrl.clear(); } }
    resetPositions() {
      this.objects.forEach(function (o) { if (!o.dead) (o.die ? o.die() : (o.dead = true)); }); this.objects = [];
      this.clash = null; this.clashG.clear(); this.hud.clashOff();
      var inf = this.f1.infKi;
      this.f1.reset(430, 1); this.f2.reset(850, -1); this.f1.infKi = inf;
    }
  }

  AB.FightScene = FightScene;
})(window.AB);
