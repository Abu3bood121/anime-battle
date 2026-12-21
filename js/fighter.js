/* Fighter: movement, flight, attacks, combos, specials, ultimates, transformations, hit reactions */
(function (AB) {
  var FL = AB.FLOOR, GRAV = 2500;

  // ---- normal moves ----
  var NORM = {
    p: [
      { name: 'p1', pose: 'p1', startup: .05, active: .07, recover: .13, dmg: 30, kb: [140, 0], stun: .27, box: [20, -152, 96, -104], power: 1, snd: 'punch' },
      { name: 'p2', pose: 'p2', startup: .06, active: .07, recover: .15, dmg: 36, kb: [170, 0], stun: .29, box: [20, -152, 100, -100], power: 1, snd: 'punch' },
      { name: 'p3', pose: 'p3', startup: .08, active: .09, recover: .24, dmg: 54, kb: [230, -760], stun: .5, box: [8, -210, 86, -110], power: 2, launch: true, snd: 'heavy' }
    ],
    k: [
      { name: 'k1', pose: 'k1', startup: .07, active: .08, recover: .16, dmg: 38, kb: [190, 0], stun: .29, box: [25, -112, 116, -58], power: 1, snd: 'kick' },
      { name: 'k2', pose: 'k2', startup: .08, active: .08, recover: .18, dmg: 44, kb: [210, -80], stun: .3, box: [25, -196, 118, -118], power: 1, snd: 'kick' },
      { name: 'k3', pose: 'k3', startup: .1, active: .1, recover: .28, dmg: 64, kb: [640, -280], stun: .55, box: [20, -168, 128, -86], power: 3, launch: true, knockdown: true, snd: 'heavy' }
    ],
    launcher: { name: 'cp', pose: 'p3', startup: .07, active: .1, recover: .26, dmg: 48, kb: [160, -860], stun: .5, box: [5, -220, 85, -90], power: 2, launch: true, snd: 'heavy' },
    sweep: { name: 'sweep', pose: 'sweep', startup: .08, active: .1, recover: .28, dmg: 42, kb: [160, -320], stun: .5, box: [20, -44, 136, 2], power: 2, launch: true, knockdown: true, snd: 'kick' },
    ap: { name: 'ap', pose: 'ap', startup: .05, active: .1, recover: .12, dmg: 34, kb: [190, -140], stun: .32, box: [18, -156, 98, -90], power: 1, air: true, snd: 'punch' },
    ak: { name: 'ak', pose: 'ak', startup: .06, active: .14, recover: .14, dmg: 44, kb: [300, 260], stun: .36, box: [18, -96, 114, -8], power: 2, air: true, snd: 'kick' },
    counter: { name: 'counter', pose: 'p2', startup: .02, active: .1, recover: .2, dmg: 80, kb: [620, -420], stun: .6, box: [10, -170, 120, -60], power: 3, launch: true, knockdown: true, snd: 'heavy', isCounter: true }
  };
  AB.NORM = NORM;

  var NEUTRAL = { idle: 1, walk: 1, crouch: 1, air: 1, fly: 1, block: 1 };

  function Fighter(scene, o) {
    this.s = scene; this.ch = AB.CHAR[o.char]; this.side = o.side; this.ctrl = o.ctrl;
    this.costume = o.costume || 0; this.cpu = !!o.cpu;
    this.diff = AB.DIFFICULTY[o.diff === undefined ? 1 : o.diff];
    this.bonus = o.bonus || { power: 1, defense: 1, ki: 1 };
    this.hpMul = o.hpMul || 1; this.tier2 = !!o.tier2; this.boss = !!o.boss;
    this.maxHp = Math.round(1000 * this.hpMul);
    this.elem = this.ch.elem; this.ecol = AB.ELEMENTS[this.elem];
    this.shadow = scene.add.ellipse(0, FL + 4, 100, 18, 0x000000, 0.38).setDepth(7);
    this.container = scene.add.container(0, FL).setDepth(20 + this.side);
    this.auraG = scene.add.graphics().setBlendMode('ADD');
    this.body = scene.add.graphics();
    this.container.add([this.auraG, this.body]);
    if (scene.stage && scene.stage.reflect) {
      this.refl = scene.add.graphics().setDepth(6).setAlpha(0.22);
    }
    this.loopKey = 'charge' + this.side + Math.random();
    this.reset(o.x || 400, this.side === 0 ? 1 : -1);
  }

  Fighter.prototype.reset = function (x, facing) {
    this.x = x; this.y = FL; this.vx = 0; this.vy = 0; this.facing = facing; this.onGround = true;
    this.hp = this.maxHp; this.dispHp = this.maxHp; this.ki = 20; this.tm = 0; this.tl = 0; this.tTimer = 0;
    this.state = 'idle'; this.stateT = 0; this.time = Math.random() * 10; this.invuln = 0; this.parryWin = 0;
    this.chain = 0; this.atk = null; this.airJumps = 1; this.comboTaken = 0; this.walkPh = 0;
    this.pose = AB.copyPose(AB.POSES.idle); this.flashT = 0; this.vanish = false; this.stun = 0;
    this.kd = false; this.beam = null; this.ultT = 0; this.recT = 0; this.mouth = false; this.dmgTaken = 0;
    this.hitPose = 'hit'; this.ultUsed = false; this.ultFired = false; this.orb = null; this.stT = 0; this.chargeGlow = 0;
    this.container.setAlpha(1);
    AB.Audio.stopLoop(this.loopKey);
  };

  // ---- stats ----
  Fighter.prototype.powerMul = function () {
    return this.ch.stats.power * this.bonus.power * (this.tl === 1 ? 1.18 : this.tl === 2 ? 1.32 : 1) * (this.cpu ? this.diff.dmg : 1);
  };
  Fighter.prototype.defMul = function () { return this.ch.stats.defense * this.bonus.defense * (this.tl ? 1.1 : 1); };
  Fighter.prototype.spd = function () { return this.ch.stats.speed * (this.tl === 1 ? 1.12 : this.tl === 2 ? 1.22 : 1); };
  Fighter.prototype.kiMul = function () { return this.ch.stats.ki * this.bonus.ki; };

  Fighter.prototype.isNeutral = function () { return !!NEUTRAL[this.state]; };
  Fighter.prototype.isAttacking = function () { return this.state === 'attack' || this.state === 'beamhold' || this.state === 'ultimate'; };
  Fighter.prototype.faceOpp = function () { if (this.opp && Math.abs(this.opp.x - this.x) > 4) this.facing = this.opp.x > this.x ? 1 : -1; };
  Fighter.prototype.setState = function (s) { if (this.state !== s) { this.state = s; this.stateT = 0; } };

  Fighter.prototype.toNeutral = function () {
    this.atk = null; this.chain = 0; this.mouth = false; this.vanish = false;
    this.setState(this.onGround ? 'idle' : 'air');
  };

  Fighter.prototype.hurtTest = function (x1, y1, x2, y2) {
    if (this.invuln > 0 || this.state === 'ko' || this.state === 'down' || this.state === 'dodge' || this.vanish) return false;
    var FS = AB.FS, top = this.state === 'crouch' ? this.y - 118 * FS : this.y - 175 * FS;
    return x2 > this.x - 27 * FS && x1 < this.x + 27 * FS && y2 > top && y1 < this.y;
  };

  // ================= main update =================
  Fighter.prototype.update = function (dt) {
    var I = this.ctrl.held, P = this.ctrl.pressed;
    this.time += dt; this.stateT += dt;
    if (this.invuln > 0) this.invuln -= dt;
    if (this.parryWin > 0) this.parryWin -= dt;
    if (this.flashT > 0) this.flashT -= dt;
    if (P.block) this.parryWin = 0.14;

    // passive regen & transform timer
    var regen = (1.6 + (this.tl ? 5 : 0)) * this.kiMul();
    this.ki = Math.min(100, this.ki + regen * dt);
    if (this.infKi) { this.ki = 100; this.tm = 100; }
    if (this.tl > 0 && this.state !== 'ultimate' && this.state !== 'transform') {
      this.tTimer -= dt;
      if (this.tTimer <= 0) this.revert();
    }

    var dir = (I.right ? 1 : 0) - (I.left ? 1 : 0);
    var fwd = dir * this.facing;
    this.upT = I.up ? (this.upT || 0) + dt : 0;

    if (this.isNeutral()) {
      this.faceOpp();
      if (this.neutralInput(I, P, dir, fwd)) { /* acted */ }
    }

    switch (this.state) {
      case 'idle': case 'walk': case 'crouch':
        if (this.state !== 'crouch' && dir !== 0) {
          this.setState('walk');
          this.vx = dir * (fwd > 0 ? 310 : 240) * this.spd();
        } else if (this.state === 'walk' && dir === 0) { this.setState('idle'); }
        if (this.state === 'idle' || this.state === 'crouch') this.vx *= Math.exp(-14 * dt);
        if (I.down && this.onGround && this.state !== 'crouch') { this.setState('crouch'); this.vx = 0; }
        if (!I.down && this.state === 'crouch') this.setState('idle');
        if (this.state === 'walk') this.walkPh += dt * 11 * this.spd();
        break;
      case 'air':
        if (dir) this.vx += (dir * 330 * this.spd() - this.vx) * Math.min(1, 6 * dt);
        break;
      case 'fly':
        var vyT = I.up ? -1 : (I.down ? 1.5 : 0.7); // release Up = glide down and land
        this.vx += (dir * 430 * this.spd() - this.vx) * Math.min(1, 7 * dt);
        this.vy += (vyT * 380 * this.spd() + Math.sin(this.time * 3) * 20 - this.vy) * Math.min(1, 7 * dt);
        if (!this.infKi) this.ki -= 4.5 * dt;
        if (this.ki <= 0) { this.ki = 0; this.setState('air'); }
        if (this.y < 150) { this.y = 150; if (this.vy < 0) this.vy = 0; }
        if (Math.random() < 0.3) this.s.fx.burst('aura', this.x - this.facing * 10, this.y - 60, 1, this.auraColor());
        break;
      case 'block':
        this.vx *= Math.exp(-14 * dt);
        if (!I.block) this.toNeutral();
        break;
      case 'blockstun': case 'hitstun':
        this.vx *= Math.exp(-7 * dt);
        this.stun -= dt;
        if (this.stun <= 0) {
          if (this.state === 'hitstun') this.comboTaken = 0;
          this.toNeutral();
        }
        break;
      case 'launched':
        this.stun -= dt;
        if (!this.kd && this.stun <= 0 && !this.onGround) { this.comboTaken = 0; this.toNeutral(); }
        break;
      case 'down':
        this.vx *= Math.exp(-6 * dt);
        if (this.stateT > 0.65) { this.setState('getup'); this.invuln = 0.4; }
        break;
      case 'getup':
        if (this.stateT > 0.3) { this.comboTaken = 0; this.toNeutral(); }
        break;
      case 'dash':
        if (this.stateT < 0.2) { this.vx = this.dashDir * 1050 * this.spd(); if (Math.random() < 0.5) this.s.fx.afterimage(this); }
        else { this.vx *= 0.6; this.toNeutral(); }
        break;
      case 'dodge':
        this.vx = -this.facing * 140;
        if (this.stateT > 0.38) { this.vx = 0; this.toNeutral(); }
        break;
      case 'charge':
        this.vx *= Math.exp(-14 * dt);
        this.ki = Math.min(100, this.ki + 42 * this.kiMul() * dt);
        if (this.tl === 0) this.tm = Math.min(100, this.tm + 3 * dt);
        if (Math.random() < 0.7) this.s.fx.burst('aura', this.x + (Math.random() - 0.5) * 70, this.y - Math.random() * 60, 1, this.auraColor());
        if (Math.random() < 0.08) this.s.fx.dust(this.x, FL, 2);
        if (!I.charge || !this.onGround) { AB.Audio.stopLoop(this.loopKey); this.toNeutral(); }
        break;
      case 'attack':
        this.updateAttack(dt, I, P);
        break;
      case 'beamhold':
        this.vx = 0; if (!this.onGround) this.vy = 0;
        break;
      case 'recover':
        this.recT -= dt; this.vx *= 0.8;
        if (this.recT <= 0) { this.invuln = 0; this.toNeutral(); }
        break;
      case 'transform':
        this.vx = 0; if (!this.onGround) this.vy = 0;
        if (Math.random() < 0.9) this.s.fx.burst('aura', this.x + (Math.random() - 0.5) * 90, this.y - Math.random() * 100, 2, this.auraColor());
        if (this.stateT > 1.0) this.finishTransform();
        break;
      case 'ultimate':
        this.updateUltimate(dt);
        break;
      case 'victory': case 'ko': case 'intro':
        this.vx *= this.onGround ? Math.exp(-5 * dt) : 1;
        break;
    }

    this.physics(dt);
  };

  Fighter.prototype.neutralInput = function (I, P, dir, fwd) {
    if (this.s.locked) return false;
    if (P.ultimate) {
      if (this.ki >= 100) { this.startUltimate(); return true; }
      if (this.human) this.s.hint('howUltimate');
    }
    if (P.transform) {
      if (this.tm >= 100 && (this.tl === 0 || (this.tl === 1 && this.tier2))) { this.startTransform(); return true; }
    }
    if (P.special) { this.doSpecial(this.specialIndex(I)); return true; }
    if (P.dash) {
      if (I.block && this.onGround) { this.startDodge(); return true; }
      if (this.onGround) { this.dashDir = dir || this.facing; this.setState('dash'); AB.Audio.play('dash'); this.s.fx.dust(this.x, FL, 4); return true; }
      if (this.ki >= 10 || this.infKi) { this.airTeleport(I, dir); return true; }
    }
    if (P.punch || P.kick) {
      var def;
      if (!this.onGround) def = P.punch ? NORM.ap : NORM.ak;
      else if (I.down) def = P.punch ? NORM.launcher : NORM.sweep;
      else def = (P.punch ? NORM.p : NORM.k)[Math.min(this.chain, 2)];
      this.startAttack(def);
      return true;
    }
    if (I.block) { if (this.state !== 'block') { this.setState('block'); } return true; }
    if (I.charge && this.onGround) { this.setState('charge'); AB.Audio.startLoop(this.loopKey, 'charge', this.elem); return true; }
    if (this.onGround && P.up) { this.jump(dir); return true; }
    if (!this.onGround && this.state === 'air') {
      if (P.up && this.airJumps > 0 && this.stateT > 0.12) {
        this.airJumps--; this.vy = -860; this.vx = dir * 330 * this.spd();
        AB.Audio.play('jump'); this.s.fx.ring(this.x, this.y, this.auraColor(), 0.5, 220); return true;
      }
      if (I.up && this.upT > 0.35 && this.airJumps === 0 && this.vy > -260 && this.ki > 4) { this.setState('fly'); AB.Audio.play('whoosh'); return true; }
    }
    return false;
  };

  Fighter.prototype.specialIndex = function (I) {
    var dir = (I.right ? 1 : 0) - (I.left ? 1 : 0);
    if (I.down) return 2;
    if (I.up) return 3;
    if (dir === this.facing) return 1;
    if (dir === -this.facing) return 4;
    return 0;
  };

  Fighter.prototype.jump = function (dir) {
    this.onGround = false; this.vy = -990; this.vx = dir * 340 * this.spd(); this.airJumps = 1;
    this.setState('air'); AB.Audio.play('jump'); this.s.fx.dust(this.x, FL, 3);
  };
  Fighter.prototype.airTeleport = function (I, dir) {
    if (!this.infKi) this.ki -= 10;
    this.s.fx.afterimage(this);
    this.s.fx.burst('star', this.x, this.y - 90, 6, this.auraColor());
    var dx = (dir || this.facing) * 250, dy = I.up ? -150 : I.down ? 150 : 0;
    this.x = Math.max(AB.LEFT, Math.min(AB.RIGHT, this.x + dx));
    this.y = Math.min(FL, Math.max(160, this.y + dy));
    this.vy = 0; this.invuln = 0.12;
    this.s.fx.burst('star', this.x, this.y - 90, 6, this.auraColor());
    AB.Audio.play('teleport');
  };
  Fighter.prototype.startDodge = function () {
    this.setState('dodge'); this.invuln = 0.34; AB.Audio.play('whoosh');
    this.s.fx.text(this.x, this.y - 210, AB.t('dodge'), '#9affd0', 26, 250);
  };

  // ================= physics =================
  Fighter.prototype.physics = function (dt) {
    var floating = this.state === 'fly' || this.state === 'beamhold' || this.state === 'transform' ||
      (this.state === 'attack' && this.atk && this.atk.def.float && this.atk.t < (this.atk.def.startup + this.atk.def.active + this.atk.def.recover)) ||
      (this.state === 'ultimate');
    if (!this.onGround && !floating) this.vy += GRAV * dt * (this.state === 'launched' || this.state === 'ko' ? 0.85 : 1);
    if (floating && this.state !== 'fly') this.vy *= 0.85;
    this.x += this.vx * dt; this.y += this.vy * dt;
    if (this.x < AB.LEFT) { this.x = AB.LEFT; if (this.state === 'launched' && Math.abs(this.vx) > 300) this.wallBounce(); else this.vx = 0; }
    if (this.x > AB.RIGHT) { this.x = AB.RIGHT; if (this.state === 'launched' && Math.abs(this.vx) > 300) this.wallBounce(); else this.vx = 0; }
    if (this.y >= FL) {
      this.y = FL;
      if (!this.onGround) { this.onGround = true; this.vy = 0; this.land(); }
    } else if (this.y < FL - 1) this.onGround = false;
  };
  Fighter.prototype.wallBounce = function () {
    this.vx = -this.vx * 0.45; this.vy = Math.min(this.vy, -420);
    this.s.fx.dust(this.x, this.y - 80, 8);
    if (this.s.stage) this.s.stage.impact(this.x, this.y - 80, 2, 0xffffff);
    this.s.shake(0.012, 160); AB.Audio.play('heavy');
  };
  Fighter.prototype.land = function () {
    this.airJumps = 1;
    if (this.state === 'launched') {
      if (this.kd || this.hp <= 0) {
        this.setState('down'); this.vx *= 0.4; this.s.fx.dust(this.x, FL, 10);
        if (this.s.stage) this.s.stage.impact(this.x, FL, 2, 0xffffff);
        AB.Audio.play('land'); this.s.shake(0.006, 120);
      } else { this.comboTaken = 0; this.toNeutral(); }
    } else if (this.state === 'ko') {
      this.vx *= 0.3; this.s.fx.dust(this.x, FL, 12); AB.Audio.play('heavy');
      if (this.s.stage) this.s.stage.impact(this.x, FL, 3, 0xffffff);
    } else if (this.state === 'air' || this.state === 'fly') {
      this.setState('idle'); AB.Audio.play('land'); this.s.fx.dust(this.x, FL, 3);
    } else if (this.state === 'attack' && this.atk) {
      var d = this.atk.def;
      if (d.onLand) d.onLand(this, this.atk);
      else if (d.air) this.toNeutral();
    }
  };

  // ================= attacks =================
  Fighter.prototype.startAttack = function (def) {
    this.setState('attack');
    this.atk = { def: def, t: 0, hit: false, hits: 0, hitT: 0, fired: false, buffer: null };
    if (!def.special) this.chain++;
    if (def.onStart) def.onStart(this, this.atk);
    if (this.onGround && !def.keepVel) this.vx *= 0.25;
    this.mouth = def.power >= 2 || def.special;
    AB.Audio.play('whoosh');
  };

  Fighter.prototype.updateAttack = function (dt, I, P) {
    var a = this.atk;
    if (!a) { this.toNeutral(); return; }
    var d = a.def;
    a.t += dt;
    if (d.move) d.move(this, a, dt);
    if (this.state !== 'attack' || this.atk !== a) return;
    var s = d.startup, e = s + d.active, end = e + d.recover;
    if (a.t >= s && !a.fired) { a.fired = true; if (d.onActive) d.onActive(this, a); if (this.state !== 'attack' || this.atk !== a) return; }
    var boxOn = d.box && a.t >= s && a.t < e && (!d.boxWhen || d.boxWhen(a));
    if (boxOn && this.opp) {
      if (d.multi) {
        a.hitT -= dt;
        if (a.hitT <= 0 && a.hits < d.multi && this.boxHit(d.box)) { a.hitT = d.interval; a.hits++; this.landHit(d, a.hits >= d.multi); }
      } else if (!a.hit && this.boxHit(d.box)) this.landHit(d, true);
      if (this.state !== 'attack' || this.atk !== a) return;
    }
    if (!d.special && (P.punch || P.kick)) a.buffer = P.punch ? 'p' : 'k';
    if (!d.special && a.hit && P.special) { this.doSpecial(this.specialIndex(I)); return; }
    if (a.buffer && a.t >= e && this.chain < 3 && !d.isCounter && (a.hit || a.t >= end - 0.05)) {
      var next = d.air ? (a.buffer === 'p' ? NORM.ap : NORM.ak) : (a.buffer === 'p' ? NORM.p : NORM.k)[Math.min(this.chain, 2)];
      if (d.air && this.onGround) next = (a.buffer === 'p' ? NORM.p : NORM.k)[0];
      this.startAttack(next);
      return;
    }
    if (a.t >= end && !d.hold) this.toNeutral();
  };

  Fighter.prototype.boxHit = function (box) {
    var f = this.facing, x1, x2, FS = AB.FS;
    if (box.sym) { x1 = this.x + box[0] * FS; x2 = this.x + box[2] * FS; }
    else if (f > 0) { x1 = this.x + box[0] * FS; x2 = this.x + box[2] * FS; } else { x1 = this.x - box[2] * FS; x2 = this.x - box[0] * FS; }
    return this.opp.hurtTest(x1, this.y + box[1] * FS, x2, this.y + box[3] * FS);
  };

  Fighter.prototype.landHit = function (d, final) {
    var o = this.opp;
    var dirSign = d.box && d.box.sym ? (o.x >= this.x ? 1 : -1) : this.facing;
    var res = o.takeHit({
      dmg: final ? d.dmg : (d.dmgMulti || d.dmg), kb: final ? d.kb : (d.kbMulti || [80, 0]), stun: d.stun, power: final ? d.power : 1,
      launch: final && d.launch, knockdown: final && d.knockdown, special: !!d.special, elem: d.special ? this.elem : null,
      x: (o.x + this.x) / 2 + dirSign * 14, y: this.y + (d.box[1] + d.box[3]) / 2 * AB.FS, dir: dirSign, snd: d.snd
    }, this);
    if (res !== 'miss' && this.atk) this.atk.hit = true;
    if (res === 'hit' && d.special && d.power >= 2 && final && this.s.stage) this.s.stage.impact(o.x, o.y - 80, d.power, this.ecol.color);
  };

  // ================= receiving hits =================
  Fighter.prototype.takeHit = function (h, atk) {
    if (this.state === 'ko' || this.invuln > 0 || this.vanish || this.state === 'dodge') return 'miss';
    var fx = this.s.fx, ecol = h.elem ? AB.ELEMENTS[h.elem].color : 0xffffff;
    var facingAttacker = this.facing === -h.dir;
    var canBlock = (this.state === 'block' || this.state === 'blockstun' || (this.ctrl.held.block && this.isNeutral())) && facingAttacker && !h.unblockable;

    if (canBlock && this.parryWin > 0 && !h.multi && !h.ult) {
      // perfect block → counter attack
      this.parryWin = 0;
      fx.ring(h.x, h.y, 0xffffff, 1.0, 260); fx.burst('star', h.x, h.y, 10, 0xffffff);
      fx.text(this.x, this.y - 220, AB.t('counter'), '#ffe14a', 34, 450);
      AB.Audio.play('parry');
      this.ki = Math.min(100, this.ki + 12);
      if (atk && Math.abs(atk.x - this.x) < 260 && atk.isAttacking() && atk.state === 'attack') {
        atk.atk = null; atk.setState('hitstun'); atk.stun = 0.5; atk.hitPose = 'hit'; atk.vx = h.dir * 120;
      }
      this.s.hitStop(0.12);
      this.counters = (this.counters || 0) + 1;
      this.startAttack(NORM.counter);
      return 'parry';
    }
    if (canBlock) {
      var chip = h.special ? h.dmg * (h.ult ? 0.25 : 0.15) * (atk ? atk.powerMul() : 1) / this.defMul() : 0;
      this.hp = Math.max(1, this.hp - chip);
      this.setState('blockstun'); this.stun = (h.stun || 0.25) * 0.6;
      this.vx = h.dir * (h.kb ? Math.abs(h.kb[0]) : 150) * 0.55;
      this.ki = Math.min(100, this.ki + 4);
      fx.block(h.x, h.y); AB.Audio.play('block');
      if (atk) atk.ki = Math.min(100, atk.ki + 2);
      this.s.hitStop(0.035);
      return 'block';
    }

    // ---- clean hit ----
    if (this.state === 'charge') AB.Audio.stopLoop(this.loopKey);
    if (this.beam && !this.beam.dead && !h.beam) { this.beam.finish(); this.beam = null; }
    var scale = Math.max(0.35, 1 - 0.075 * this.comboTaken);
    var dmg = h.dmg * (atk ? atk.powerMul() : 1) / this.defMul() * scale;
    if (this.state === 'charge') dmg *= 1.25;
    dmg = Math.max(1, dmg);
    this.hp = Math.max(0, this.hp - dmg);
    this.dmgTaken += dmg;
    this.comboTaken++;
    this.flashT = 0.07;
    if (atk) {
      atk.ki = Math.min(100, atk.ki + (h.special ? 0.04 : 0.14) * dmg);
      if (atk.tl === 0) atk.tm = Math.min(100, atk.tm + dmg * 0.06); else if (atk.tier2 && atk.tl === 1) atk.tm = Math.min(100, atk.tm + dmg * 0.03);
    }
    this.ki = Math.min(100, this.ki + dmg * 0.07);
    if (this.tl === 0) this.tm = Math.min(100, this.tm + dmg * 0.09); else if (this.tier2 && this.tl === 1) this.tm = Math.min(100, this.tm + dmg * 0.04);
    this.atk = null; this.mouth = true;
    if (this.state === 'beamhold' || this.state === 'ultimate') this.invuln = 0;

    var p = h.power || 1;
    fx.hit(h.x, h.y, h.elem ? ecol : 0xffe8a0, p);
    if (h.elem && p >= 2) fx.burst('glow', h.x, h.y, 6, ecol);
    AB.Audio.play(p >= 3 ? 'heavy' : (h.snd || (p >= 2 ? 'heavy' : 'punch')));
    if (!h.multi || p >= 2) this.s.hitStop(0.03 + p * 0.022);
    if (p >= 2) this.s.shake(0.004 + p * 0.004, 90 + p * 50);

    var dir = h.dir || 1;
    if (this.hp <= 0) {
      this.setState('ko'); this.onGround = false; this.vx = dir * 620; this.vy = -760; this.kd = true;
      this.y = Math.min(this.y, FL - 2);
      this.s.onKO(this, atk, h);
      return 'hit';
    }
    if (h.launch || !this.onGround || this.state === 'launched' || this.state === 'fly') {
      var wasLaunched = this.state === 'launched', airborne = this.y < FL - 5;
      this.setState('launched'); this.onGround = false;
      this.vx = dir * Math.abs(h.kb[0]);
      if (h.kb[1] < 0) this.vy = h.kb[1];
      else if (airborne) this.vy = h.kb[1] > 0 ? h.kb[1] * 2 : -260;
      else this.vy = -300;
      this.y = Math.min(this.y, FL - 2);
      this.kd = !!h.knockdown || (wasLaunched && this.kd);
      this.stun = h.stun || 0.4;
    } else {
      this.setState('hitstun'); this.stun = h.stun || 0.3;
      this.vx = dir * Math.abs(h.kb[0]);
      this.hitPose = this.hitPose === 'hit' ? 'hit2' : 'hit';
    }
    return 'hit';
  };

  // ================= specials =================
  Fighter.prototype.doSpecial = function (idx) {
    var sp = this.ch.specials[idx];
    if (!sp) return;
    if (this.ki < sp.cost && !this.infKi) {
      this.s.fx.text(this.x, this.y - 210, '−' + AB.t('kiStat'), '#8fb0ff', 20, 200);
      AB.Audio.play('menu_back');
      return;
    }
    if (!this.infKi) this.ki -= sp.cost;
    if (this.human) this.s.discovered(this, idx);
    this.lastSpecial = idx;
    this.startAttack(this.makeSpecial(sp, idx));
    this.chain = 0;
  };

  Fighter.prototype.handWorld = function () {
    var k = this.kp && this.kp.hand ? this.kp.hand : { x: 55, y: -128 };
    return { x: this.x + this.facing * Math.max(40, k.x) * AB.FS, y: this.y + k.y * AB.FS };
  };

  Fighter.prototype.makeSpecial = function (sp, idx) {
    var f = this, col = this.ecol, el = this.elem, S = this.s;
    var base = { special: true, name: sp.type, power: 2, stun: .45, snd: 'heavy' };
    function D(o) { for (var k in base) if (o[k] === undefined) o[k] = base[k]; return o; }
    function glowHands(fi) { var h = fi.handWorld(); S.fx.flashGlow(h.x, h.y, col.color, 1.4, 260); }
    switch (sp.type) {
      case 'ball': case 'spread':
        return D({ pose: 'cast', startup: .16, active: .05, recover: .24, float: true,
          onStart: function (fi) { AB.Audio.play('launch', { elem: el }); glowHands(fi); },
          onActive: function (fi) {
            var h = fi.handWorld();
            var angs = sp.type === 'spread' ? [-0.2, 0, 0.2] : [0];
            angs.forEach(function (an) {
              var v = sp.speed * (fi.tl ? 1.1 : 1);
              S.addObj(new AB.Projectile(S, { owner: fi, x: h.x + fi.facing * 20, y: h.y, vx: Math.cos(an) * v * fi.facing, vy: Math.sin(an) * v,
                r: sp.size * (fi.tl ? 1.2 : 1), dmg: sp.dmg, elem: el, kind: sp.arrow ? 'arrow' : (sp.type === 'spread' ? 'shard' : 'ball'), homing: sp.homing, power: 2, kb: [300, -200] }));
            });
          } });
      case 'wave':
        return D({ pose: 'burst', startup: .16, active: .05, recover: .26,
          onStart: function () { AB.Audio.play('launch', { elem: el }); },
          onActive: function (fi) {
            S.addObj(new AB.Projectile(S, { owner: fi, x: fi.x + fi.facing * 60, y: FL - 36, vx: fi.facing * 720, r: 24, dmg: sp.dmg, elem: el, kind: 'wave', power: 2, kb: [260, -620], life: 2.2 }));
            S.fx.dust(fi.x + fi.facing * 50, FL, 8, col.light);
          } });
      case 'beam':
        return D({ pose: 'castback', startup: .38, active: .05, recover: 0, hold: true, float: true,
          onStart: function (fi) { AB.Audio.play('launch', { elem: el, big: true }); fi.chargeGlow = 0.38; },
          onActive: function (fi) {
            var h = fi.handWorld();
            fi.setState('beamhold');
            fi.beam = S.addObj(new AB.Beam(S, { owner: fi, dir: fi.facing, x: h.x + fi.facing * 8, y: h.y, elem: el, dmg: sp.dmg, width: 44 * (fi.tl ? 1.2 : 1), dur: 0.95 }));
          } });
      case 'rush':
        return D({ pose: 'dash', startup: .1, active: .34, recover: .22, box: [-10, -172, 98, -10], multi: sp.hits, interval: .075, dmg: sp.dmg * 1.6, dmgMulti: sp.dmg,
          kb: [540, -380], kbMulti: [260, 0], stun: .38, launch: true, knockdown: true, keepVel: true, snd: 'punch',
          onStart: function () { AB.Audio.play('launch', { elem: el }); },
          move: function (fi, a, dt) {
            if (a.t >= .1 && a.t < .44 && !(a.hits >= sp.hits)) { fi.vx = fi.facing * 1150 * fi.spd(); if (Math.random() < 0.45) S.fx.afterimage(fi); S.fx.trail(fi.x, fi.y - 100, col.color); }
            else fi.vx *= 0.82;
          } });
      case 'rising':
        return D({ pose: 'rising', startup: .06, active: .36, recover: .2, box: [-18, -236, 78, -30], multi: 2, interval: .15, dmg: sp.dmg * 0.6, dmgMulti: sp.dmg * 0.4,
          kb: [180, -980], kbMulti: [40, -700], launch: true, knockdown: true, air: true,
          onStart: function (fi) { fi.invuln = 0.16; AB.Audio.play('launch', { elem: el }); },
          move: function (fi, a) {
            if (!a.jumped && a.t >= .06) { a.jumped = true; fi.vy = -1150; fi.onGround = false; fi.y -= 2; fi.vx = fi.facing * 170; }
            if (a.t < .42) S.fx.trail(fi.x + fi.facing * 20, fi.y - 120, col.color);
          } });
      case 'burst':
        var box = [-165, -275, 165, 40]; box.sym = true;
        return D({ pose: 'burst', startup: .2, active: .12, recover: .32, box: box, dmg: sp.dmg, kb: [620, -650], power: 3, launch: true, knockdown: true, float: true,
          onStart: function (fi) { fi.chargeGlow = 0.2; AB.Audio.play('launch', { elem: el }); },
          onActive: function (fi) {
            S.fx.explosion(fi.x, fi.y - 100, col.color, 2.2); AB.Audio.play('explosion', { elem: el });
            S.shake(0.012, 220); if (S.stage) S.stage.impact(fi.x, FL, 3, col.color);
          } });
      case 'blink':
        return D({ pose: 'k2', startup: .17, active: .1, recover: .24, box: [18, -196, 124, -56], dmg: sp.dmg, kb: [500, -400], launch: true, knockdown: true, float: true,
          onStart: function (fi) { fi.invuln = 0.22; S.fx.afterimage(fi); fi.vanish = true; AB.Audio.play('teleport'); S.fx.burst('star', fi.x, fi.y - 90, 8, col.color); },
          move: function (fi, a) {
            if (!a.tp && a.t >= .12) {
              a.tp = true; fi.vanish = false;
              var o = fi.opp, nx = o.x - o.facing * 88;
              if (nx < AB.LEFT || nx > AB.RIGHT) nx = o.x + o.facing * 88;
              fi.x = Math.max(AB.LEFT, Math.min(AB.RIGHT, nx)); fi.y = o.y;
              if (!o.onGround) { fi.onGround = false; fi.vy = 0; }
              fi.facing = o.x > fi.x ? 1 : -1; fi.vx = 0;
              S.fx.burst('star', fi.x, fi.y - 90, 8, col.color);
            }
          } });
      case 'trap':
        return D({ pose: 'cast', startup: .14, active: .05, recover: .3, float: true,
          onStart: function (fi) { glowHands(fi); },
          onActive: function (fi) {
            var o = fi.opp, tx = Math.max(AB.LEFT, Math.min(AB.RIGHT, o.x + o.vx * 0.25));
            S.addObj(new AB.Trap(S, { owner: fi, x: tx, elem: el, dmg: sp.dmg, warn: sp.fast ? 0.28 : 0.45, tornado: sp.tornado, w: sp.tornado ? 60 : 46 }));
          } });
      case 'rain':
        return D({ pose: 'throwup', startup: .22, active: .6, recover: .22, float: true,
          onStart: function (fi) { AB.Audio.play('launch', { elem: el }); S.fx.flashGlow(fi.x, fi.y - 230, col.color, 2, 300); },
          move: function (fi, a, dt) {
            if (a.t < .22) return;
            a.spawnT = (a.spawnT || 0) - dt; a.n = a.n || 0;
            if (a.spawnT <= 0 && a.n < sp.count) {
              a.spawnT = 0.1; a.n++;
              var o = fi.opp;
              S.addObj(new AB.Projectile(S, { owner: fi, x: o.x + (Math.random() - 0.5) * 180, y: -40, vx: (Math.random() - 0.5) * 80, vy: 900, r: 15, dmg: sp.dmg, elem: el, kind: el === 'light' ? 'arrow' : 'rain', power: 1, kb: [120, -260] }));
            }
          } });
      case 'dive':
        return D({ pose: 'jump', startup: .05, active: 1.3, recover: .22, box: [0, -116, 110, 0], dmg: sp.dmg, kb: [420, -420], launch: true, knockdown: true, keepVel: true,
          boxWhen: function (a) { return a.diving; },
          onStart: function () { AB.Audio.play('launch', { elem: el }); },
          move: function (fi, a) {
            if (!a.init) { a.init = true; if (fi.onGround) { fi.vy = -950; fi.onGround = false; fi.y -= 2; a.rise = true; } }
            if (a.rise && fi.vy > -180) a.rise = false;
            if (!a.rise && !a.landed) { a.diving = true; a.pose = 'ak'; fi.vx = fi.facing * 950; fi.vy = 1050; S.fx.trail(fi.x, fi.y - 60, col.color); }
          },
          onLand: function (fi, a) {
            if (a.landed) return;
            a.landed = true; a.diving = false; a.t = a.def.startup + a.def.active; fi.vx *= 0.2;
            S.fx.explosion(fi.x + fi.facing * 40, FL - 10, col.color, 1); S.shake(0.01, 160);
            if (S.stage) S.stage.impact(fi.x, FL, 2, col.color);
            AB.Audio.play('explosion', { elem: el });
          } });
    }
    return NORM.p[0];
  };

  // ================= transformation =================
  Fighter.prototype.startTransform = function () {
    this.tm = 0; this.tTarget = this.tl === 0 ? 1 : 2;
    this.setState('transform'); this.invuln = 1.1; this.vx = 0; this.mouth = true;
    AB.Audio.play('transform');
    this.s.onTransform(this, this.tTarget);
  };
  Fighter.prototype.finishTransform = function () {
    this.tl = this.tTarget; this.tTimer = 16; this.invuln = 0;
    var c = this.auraColor();
    this.s.fx.explosion(this.x, this.y - 100, c, 2.5);
    this.s.fx.ring(this.x, this.y - 100, c, 3, 500);
    this.s.shake(0.02, 300);
    var o = this.opp;
    if (o && Math.abs(o.x - this.x) < 220 && o.state !== 'ko') { o.vx = (o.x > this.x ? 1 : -1) * 500; if (o.isNeutral()) { o.setState('blockstun'); o.stun = 0.3; } }
    if (this.s.stage) this.s.stage.impact(this.x, FL, 3, c);
    this.toNeutral();
  };
  Fighter.prototype.revert = function () {
    this.tl = 0; this.tTimer = 0;
    this.s.fx.burst('smoke', this.x, this.y - 100, 8, 0xffffff);
  };
  Fighter.prototype.auraColor = function () {
    if (this.tl > 0) return AB.col.mix(this.ch.tHair[this.tl - 1], this.ecol.color, 0.35);
    return this.ecol.color;
  };

  // ================= ultimates =================
  Fighter.prototype.startUltimate = function () {
    AB.Audio.stopLoop(this.loopKey);
    this.ki = 0; this.setState('ultimate'); this.invuln = 99; this.ultPhase = 'cutin'; this.ultT = 0; this.vx = 0; this.mouth = true;
    this.ultUsed = true; this.ultFired = false; this.orb = null; this.stT = 0;
    var self = this;
    this.s.cinematic(this, function () { self.ultPhase = 'go'; self.ultT = 0; self.ultN = 0; });
  };
  Fighter.prototype.updateUltimate = function (dt) {
    if (this.ultPhase !== 'go') return;
    this.ultT += dt;
    var u = this.ch.ult, S = this.s, col = this.ecol, el = this.elem;
    if (u.type === 'megabeam') {
      if (this.ultT < 0.55) {
        this.ultPose = 'castback';
        var h = this.handWorld();
        if (Math.random() < 0.9) S.fx.burst('glow', h.x, h.y, 2, col.color);
        S.fx.burst('aura', this.x, this.y - 80, 1, col.color);
      } else if (!this.ultFired) {
        this.ultFired = true; this.ultPose = 'beamhold';
        var hw = this.handWorld();
        this.setState('beamhold');
        this.beam = S.addObj(new AB.Beam(S, { owner: this, dir: this.facing, x: hw.x, y: hw.y, elem: el, dmg: u.dmg, width: 92, dur: 1.6, mega: true, dragon: !!u.dragon, speed: 3200 }));
        S.shake(0.02, 1500);
        AB.Audio.play('bigboom');
      }
    } else if (u.type === 'storm') {
      this.ultPose = 'throwup';
      if (this.ultT > 0.25) {
        this.stT = (this.stT || 0) - dt;
        if (this.stT <= 0 && this.ultN < 12) {
          this.stT = 0.11; this.ultN++;
          var o = this.opp;
          S.addObj(new AB.Trap(S, { owner: this, x: Math.max(AB.LEFT, Math.min(AB.RIGHT, o.x + (Math.random() - 0.5) * 150)), elem: el, dmg: u.dmg / 12, warn: 0.16, active: 0.16, ult: true, w: 42, power: this.ultN === 12 ? 3 : 1 }));
          S.shake(0.006, 100);
        }
        if (this.ultN >= 12 && this.ultT > 2.0) this.endUltimate();
      }
    } else if (u.type === 'nova') {
      this.ultPose = 'throwup';
      if (!this.orb) {
        this.orb = S.addObj(new AB.Projectile(S, { owner: this, x: this.x, y: this.y - 300, vx: 0, r: 10, dmg: u.dmg, elem: el, kind: 'orb', hold: true, power: 3, knockdown: true, ult: true, kb: [700, -700], life: 4 }));
      }
      if (this.ultT < 1.0) {
        this.orb.r = 10 + this.ultT * 85; this.orb.x = this.x; this.orb.y = this.y - 300 - this.ultT * 30;
        S.fx.burst('glow', this.orb.x + (Math.random() - 0.5) * 300, this.orb.y + (Math.random() - 0.5) * 300, 1, col.color);
      } else if (this.orb.hold) {
        var oo = this.opp, dx = oo.x - this.orb.x, dy = (oo.y - 90) - this.orb.y, L = Math.sqrt(dx * dx + dy * dy) || 1;
        this.orb.hold = false; this.orb.vx = dx / L * 820; this.orb.vy = dy / L * 820; this.orb.life = 3;
        this.ultPose = 'cast'; AB.Audio.play('launch', { elem: el, big: true });
      } else if (this.ultT > 1.5) { this.orb = null; this.endUltimate(); }
    }
  };
  Fighter.prototype.endUltimate = function () {
    this.ultFired = false; this.ultPose = null; this.stT = 0; this.orb = null;
    this.invuln = 0; this.setState('recover'); this.recT = 0.25;
    this.s.endCinematicDim();
  };
  Fighter.prototype.endBeam = function () {
    this.beam = null;
    if (this.ultFired) { this.endUltimate(); return; }
    this.setState('recover'); this.recT = 0.2; this.atk = null;
  };

  // ================= pose & drawing =================
  Fighter.prototype.targetPose = function () {
    var P = AB.POSES, st = this.state;
    switch (st) {
      case 'idle': var p = AB.copyPose(P.idle); p.by += Math.sin(this.time * 3.2) * 1.6; p.fa[0] += Math.sin(this.time * 3.2) * 0.04; return p;
      case 'walk': return AB.walkPose(this.walkPh, this.vx * this.facing < 0);
      case 'crouch': return P.crouch;
      case 'air': return this.vy < 0 ? P.jump : P.fall;
      case 'fly': return Math.abs(this.vx) > 120 ? P.fly : P.hover;
      case 'dash': return P.dash;
      case 'block': case 'blockstun': return P.block;
      case 'hitstun': return P[this.hitPose] || P.hit;
      case 'launched': return P.launched;
      case 'ko': return this.onGround ? P.down : P.launched;
      case 'down': return P.down;
      case 'getup': return P.crouch;
      case 'dodge': return P.dodge;
      case 'charge': return P.charge;
      case 'transform': return P.transform;
      case 'attack': return P[(this.atk && (this.atk.pose || this.atk.def.pose)) || 'idle'] || P.idle;
      case 'beamhold': return P.beamhold;
      case 'recover': return P.cast;
      case 'ultimate': return P[this.ultPose || 'charge'] || P.charge;
      case 'victory': return (this.side + this.ch.id.length) % 2 ? P.victory : P.victory2;
      case 'intro': return P.idle;
    }
    return P.idle;
  };

  Fighter.prototype.draw = function (dt) {
    var tgt = this.targetPose();
    var fast = this.state === 'attack' || this.state === 'hitstun' || this.state === 'dash';
    AB.lerpPose(this.pose, tgt, 1 - Math.exp(-(fast ? 32 : 16) * dt));
    var c = this.container;
    var sc = this.state === 'dodge' ? 0.9 : 1;
    c.x = this.x; c.y = this.y + (this.state === 'dodge' ? -10 : 0);
    c.scaleX = this.facing * sc * AB.FS; c.scaleY = sc * AB.FS;
    c.setAlpha(this.vanish ? 0 : this.state === 'dodge' ? 0.5 : (this.invuln > 0 && this.state === 'getup' && Math.floor(this.time * 30) % 2 ? 0.6 : 1));
    var b = this.body;
    b.clear();
    var rot = this.pose.rot || 0;
    this.kp = AB.drawFighter(b, this.ch, this.pose, {
      costume: this.costume, tl: this.tl, time: this.time, flash: this.flashT > 0, ground: this.onGround && Math.abs(rot) < 0.2 && this.state !== 'dodge',
      vx: this.vx * this.facing, mouth: this.mouth, hurt: this.state === 'hitstun' || this.state === 'launched' || this.state === 'ko' || this.state === 'down'
    });
    b.rotation = rot; b.y = Math.abs(rot) > 0.3 ? -14 * Math.min(1, Math.abs(rot) / 1.5) : 0;
    // aura
    var ag = this.auraG; ag.clear();
    var auraOn = this.state === 'charge' || this.tl > 0 || this.state === 'transform' || (this.state === 'ultimate') || (this.chargeGlow > 0);
    if (this.chargeGlow > 0) this.chargeGlow -= dt;
    if (auraOn && this.state !== 'ko' && this.state !== 'down') {
      var pw = this.state === 'charge' ? 1 : this.state === 'transform' ? 1.6 : this.state === 'ultimate' ? 1.4 : 0.55 + this.tl * 0.2;
      AB.drawAura(ag, this.auraColor(), this.time, pw, this.pose.by);
      if (this.tl > 0 && Math.random() < 0.35) this.s.fx.burst('aura', this.x + (Math.random() - 0.5) * 60, this.y - Math.random() * 120, 1, this.auraColor());
      if ((this.elem === 'lightning' || this.tl === 2) && Math.random() < 0.15) this.s.fx.burst('spark', this.x + (Math.random() - 0.5) * 80, this.y - 60 - Math.random() * 110, 2, 0xffffff);
    }
    // shadow
    var hgt = Math.max(0, FL - this.y);
    this.shadow.x = this.x; this.shadow.setScale(Math.max(0.3, 1 - hgt / 500) * AB.FS, AB.FS); this.shadow.setAlpha(this.vanish ? 0 : Math.max(0.12, 0.38 - hgt / 1400));
    if (this.refl) {
      this.refl.clear(); this.refl.x = this.x; this.refl.y = FL + (FL - this.y) + 4; this.refl.scaleX = this.facing * AB.FS; this.refl.scaleY = -0.55 * AB.FS;
      if (!this.vanish) AB.drawFighter(this.refl, this.ch, this.pose, { costume: this.costume, tl: this.tl, time: this.time, ground: this.onGround });
    }
  };

  Fighter.prototype.destroy = function () {
    AB.Audio.stopLoop(this.loopKey);
    this.container.destroy(); this.shadow.destroy(); if (this.refl) this.refl.destroy();
  };

  AB.Fighter = Fighter;
})(window.AB);
