/* Energy balls, beams (with beam-clash), ground traps, ultimate strikes */
(function (AB) {
  var FL = AB.FLOOR, C = AB.col;

  function elemCol(e) { return AB.ELEMENTS[e] || AB.ELEMENTS.fire; }

  // ================= Projectile =================
  function Projectile(scene, o) {
    this.s = scene; this.owner = o.owner; this.x = o.x; this.y = o.y; this.vx = o.vx; this.vy = o.vy || 0;
    this.r = o.r || 20; this.dmg = o.dmg; this.elem = o.elem; this.kind = o.kind || 'ball';
    this.homing = !!o.homing; this.life = o.life || 2.4; this.t = 0; this.dead = false;
    this.kb = o.kb || [260, -120]; this.power = o.power || 2; this.knockdown = !!o.knockdown; this.grow = o.grow || 0;
    this.ult = !!o.ult; this.hold = !!o.hold;
    this.col = elemCol(this.elem);
    this.glow = scene.add.image(this.x, this.y, 'glow').setBlendMode('ADD').setTint(this.col.color).setDepth(55);
    this.g = scene.add.graphics().setDepth(56).setBlendMode('ADD');
    this.prio = this.kind === 'orb' ? 3 : (this.kind === 'wave' ? 2 : 1);
  }
  Projectile.prototype.update = function (dt) {
    this.t += dt;
    if (this.hold) { this.draw(); return; }
    var opp = this.owner.opp;
    if (this.homing && opp && this.t > 0.1) {
      var ty = opp.y - 100, dy = ty - this.y;
      this.vy += Math.max(-1, Math.min(1, dy / 120)) * 900 * dt;
      this.vy *= 0.97;
    }
    if (this.kind === 'rain') this.vy += 600 * dt;
    this.x += this.vx * dt; this.y += this.vy * dt;
    if (this.kind === 'wave') this.y = FL - 36;
    if (this.kind === 'rain' && this.y > FL - 10) { this.explode(0.6); return; }
    if (this.t > this.life || this.x < -150 || this.x > AB.W + 150 || this.y > FL + 40) { this.die(); return; }
    // trail
    if (this.s.fx && Math.random() < 0.8) this.s.fx.trail(this.x - Math.sign(this.vx || 1) * this.r * 0.5, this.y, this.col.color);
    // collide with enemy projectiles
    var list = this.s.objects;
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      if (p === this || p.dead || !(p instanceof Projectile) || p.owner === this.owner || p.hold) continue;
      var dx = p.x - this.x, dy2 = p.y - this.y, rr = p.r + this.r;
      if (dx * dx + dy2 * dy2 < rr * rr) {
        if (p.prio > this.prio) { this.explode(0.7); return; }
        if (p.prio < this.prio) { p.explode(0.7); continue; }
        p.explode(0.8); this.explode(0.8); return;
      }
    }
    // hit opponent
    if (opp && opp.hurtTest(this.x - this.r, this.y - this.r, this.x + this.r, this.y + this.r)) {
      var res = opp.takeHit({
        dmg: this.dmg, kb: this.kb, stun: 0.45, power: this.power, launch: this.power >= 3 || this.knockdown, knockdown: this.knockdown,
        special: true, ult: this.ult, elem: this.elem, x: this.x, y: this.y, dir: Math.sign(this.vx) || this.owner.facing
      }, this.owner);
      if (res !== 'miss') { this.explode(this.ult ? 2.5 : 1); return; }
    }
    this.draw();
  };
  Projectile.prototype.draw = function () {
    var g = this.g, c = this.col, r = this.r * (1 + 0.08 * Math.sin(this.t * 40));
    g.clear();
    this.glow.setPosition(this.x, this.y).setScale(r / 12);
    var dir = Math.sign(this.vx) || 1;
    if (this.kind === 'arrow' || this.kind === 'shard') {
      var len = this.kind === 'arrow' ? r * 3.2 : r * 2.2;
      g.fillStyle(c.color, 0.6);
      g.fillTriangle(this.x + dir * len * 0.6, this.y, this.x - dir * len, this.y - r * 0.55, this.x - dir * len, this.y + r * 0.55);
      g.fillStyle(c.light, 1);
      g.fillTriangle(this.x + dir * len * 0.6, this.y, this.x - dir * len * 0.5, this.y - r * 0.25, this.x - dir * len * 0.5, this.y + r * 0.25);
    } else if (this.kind === 'wave') {
      g.fillStyle(c.color, 0.55);
      g.fillEllipse(this.x, this.y + 10, r * 2.2, r * 3.4);
      g.fillStyle(c.light, 0.9);
      g.fillEllipse(this.x + dir * 6, this.y + 10, r * 1.0, r * 2.6);
      g.fillStyle(c.color, 0.4);
      for (var k = 1; k < 4; k++) g.fillEllipse(this.x - dir * k * 22, this.y + 18, r * 1.2, r * (2.4 - k * 0.45));
    } else {
      g.fillStyle(c.dark, 0.45); g.fillCircle(this.x, this.y, r * 1.25);
      g.fillStyle(c.color, 0.85); g.fillCircle(this.x, this.y, r);
      g.fillStyle(c.light, 1); g.fillCircle(this.x + dir * r * 0.15, this.y, r * 0.55);
      if (this.kind === 'orb' || this.elem === 'cosmic' || this.elem === 'dark') {
        g.lineStyle(3, c.light, 0.7);
        var a = this.t * 8;
        g.beginPath(); g.arc(this.x, this.y, r * 0.8, a, a + 2.2); g.strokePath();
        g.beginPath(); g.arc(this.x, this.y, r * 0.95, a + 3.1, a + 4.6); g.strokePath();
      }
      if (this.elem === 'lightning') {
        g.lineStyle(2, 0xffffff, 0.9);
        for (var j = 0; j < 3; j++) { var an = Math.random() * 6.28; g.lineBetween(this.x, this.y, this.x + Math.cos(an) * r * 1.6, this.y + Math.sin(an) * r * 1.6); }
      }
      if (this.elem === 'fire') {
        g.fillStyle(c.color, 0.5);
        g.fillTriangle(this.x - dir * r * 0.4, this.y - r * 0.8, this.x - dir * r * 2.4, this.y - r * 0.2 + Math.sin(this.t * 30) * 5, this.x - dir * r * 0.4, this.y + r * 0.8);
      }
    }
  };
  Projectile.prototype.explode = function (size) {
    if (this.dead) return;
    if (this.s.fx) this.s.fx.explosion(this.x, this.y, this.col.color, size * (this.r / 22));
    AB.Audio.play('explosion');
    if (this.s.stage) this.s.stage.impact(this.x, this.y, size > 1.5 ? 3 : 1, this.col.color);
    this.die();
  };
  Projectile.prototype.die = function () { this.dead = true; this.glow.destroy(); this.g.destroy(); };

  // ================= Beam =================
  function Beam(scene, o) {
    this.s = scene; this.owner = o.owner; this.dir = o.dir; this.x0 = o.x; this.y = o.y;
    this.elem = o.elem; this.col = elemCol(o.elem); this.dmg = o.dmg; this.width = o.width || 46;
    this.mega = !!o.mega; this.dragon = !!o.dragon;
    this.dur = o.dur || 1.0; this.t = 0; this.len = 0; this.speed = o.speed || 2400;
    this.state = 'grow'; this.dead = false; this.ticks = 0; this.maxTicks = this.mega ? 16 : 11; this.tickT = 0;
    this.g = scene.add.graphics().setDepth(54).setBlendMode('ADD');
    this.head = scene.add.image(this.x0, this.y, 'glow').setBlendMode('ADD').setTint(this.col.color).setDepth(55);
    this.loopKey = 'beam' + Math.random();
    AB.Audio.startLoop(this.loopKey, 'beam', this.elem);
  }
  Beam.prototype.front = function () { return this.x0 + this.dir * this.len; };
  Beam.prototype.update = function (dt) {
    if (this.dead) return;
    this.t += dt;
    var maxLen = this.dir > 0 ? AB.W + 100 - this.x0 : this.x0 + 100;
    if (this.state === 'grow') {
      this.len = Math.min(maxLen, this.len + this.speed * dt);
      // clash detection
      var list = this.s.objects;
      for (var i = 0; i < list.length; i++) {
        var b = list[i];
        if (b === this || b.dead || !(b instanceof Beam) || b.owner === this.owner || b.state !== 'grow' || b.dir === this.dir) continue;
        if (Math.abs(b.y - this.y) > 90) continue;
        var crossed = this.dir > 0 ? this.front() >= b.front() && this.x0 < b.x0 : this.front() <= b.front() && this.x0 > b.x0;
        if (crossed) { this.s.startClash(this, b); return; }
      }
      // destroy projectiles in path
      for (i = 0; i < list.length; i++) {
        var p = list[i];
        if (!(p instanceof Projectile) || p.dead || p.owner === this.owner || p.hold) continue;
        var inX = this.dir > 0 ? (p.x > this.x0 && p.x < this.front()) : (p.x < this.x0 && p.x > this.front());
        if (inX && Math.abs(p.y - this.y) < this.width * 0.6 + p.r) p.explode(0.8);
      }
      this.hitTest(dt);
      if (this.t > this.dur) this.finish();
    } else if (this.state === 'clash') {
      // length controlled by scene clash
    } else if (this.state === 'fade') {
      this.width *= 0.82;
      if (this.width < 2) this.die();
    }
    this.draw();
  };
  Beam.prototype.hitTest = function (dt) {
    var opp = this.owner.opp; if (!opp) return;
    var x1 = Math.min(this.x0, this.front()), x2 = Math.max(this.x0, this.front());
    if (!opp.hurtTest(x1, this.y - this.width * 0.55, x2, this.y + this.width * 0.55)) return;
    this.tickT -= dt;
    if (this.tickT > 0 || this.ticks >= this.maxTicks) return;
    this.tickT = 0.07;
    this.ticks++;
    var last = this.ticks >= this.maxTicks;
    var per = this.dmg / this.maxTicks;
    opp.takeHit({
      dmg: per, kb: last ? [700, -520] : [90, 0], stun: 0.3, power: last ? 3 : 1, launch: last, knockdown: last,
      special: true, ult: this.mega, elem: this.elem, x: opp.x - this.dir * 20, y: this.y, dir: this.dir, multi: !last, beam: true
    }, this.owner);
  };
  Beam.prototype.finish = function () {
    if (this.state === 'fade' || this.dead) return;
    this.state = 'fade';
    AB.Audio.stopLoop(this.loopKey);
    if (this.owner.state === 'beamhold') this.owner.endBeam();
  };
  Beam.prototype.draw = function () {
    var g = this.g, c = this.col, w = this.width * (1 + 0.1 * Math.sin(this.t * 50)), fx = this.front();
    g.clear();
    var x1 = Math.min(this.x0, fx), x2 = Math.max(this.x0, fx);
    g.fillStyle(c.dark, 0.35); g.fillRect(x1, this.y - w * 0.85, x2 - x1, w * 1.7);
    g.fillStyle(c.color, 0.85); g.fillRect(x1, this.y - w * 0.5, x2 - x1, w);
    g.fillStyle(c.light, 1); g.fillRect(x1, this.y - w * 0.2, x2 - x1, w * 0.4);
    // spiral bands
    g.lineStyle(3, c.light, 0.6);
    for (var k = 0; k < (x2 - x1) / 70; k++) {
      var xx = x1 + ((k * 70 + this.t * 900 * this.dir) % (x2 - x1 + 1) + (x2 - x1)) % (x2 - x1 + 1);
      g.strokeEllipse(xx, this.y, 18, w * 1.2);
    }
    g.fillStyle(c.color, 0.9); g.fillCircle(this.x0, this.y, w * 0.8);
    g.fillStyle(0xffffff, 1); g.fillCircle(this.x0, this.y, w * 0.4);
    g.fillStyle(c.color, 0.9); g.fillCircle(fx, this.y, w * 0.75);
    g.fillStyle(c.light, 1); g.fillCircle(fx, this.y, w * 0.45);
    if (this.dragon && this.state !== 'fade') {
      var d = this.dir, hx = fx, hy = this.y;
      g.fillStyle(c.color, 0.9);
      g.fillTriangle(hx + d * w * 1.8, hy, hx - d * w * 0.4, hy - w * 1.3, hx - d * w * 0.4, hy + w * 1.1);
      g.fillTriangle(hx - d * w * 0.2, hy - w * 1.0, hx - d * w * 1.4, hy - w * 2.2, hx - d * w * 0.9, hy - w * 0.6);
      g.fillStyle(0xffffff, 1); g.fillCircle(hx + d * w * 0.5, hy - w * 0.45, w * 0.16);
      g.fillStyle(c.light, 1); g.fillTriangle(hx + d * w * 1.7, hy + w * 0.15, hx + d * w * 0.5, hy + w * 0.25, hx + d * w * 0.6, hy + w * 0.8);
    }
    this.head.setPosition(fx, this.y).setScale(w / 9);
    if (this.s.fx && Math.random() < 0.6) this.s.fx.burst('spark', fx, this.y, 2, c.light);
  };
  Beam.prototype.die = function () {
    if (this.dead) return;
    this.dead = true; AB.Audio.stopLoop(this.loopKey);
    this.g.destroy(); this.head.destroy();
  };

  // ================= Trap / Strike (ground eruptions & ultimate strikes) =================
  function Trap(scene, o) {
    this.s = scene; this.owner = o.owner; this.x = o.x; this.elem = o.elem; this.col = elemCol(o.elem);
    this.warn = o.warn === undefined ? 0.45 : o.warn; this.activeT = o.active || 0.35; this.t = 0; this.dmg = o.dmg;
    this.hits = 0; this.maxHits = o.tornado ? 4 : 1; this.tornado = !!o.tornado; this.ult = !!o.ult; this.w = o.w || 46;
    this.power = o.power || 2; this.dead = false;
    this.g = scene.add.graphics().setDepth(53).setBlendMode('ADD');
    this.hitT = 0;
    AB.Audio.play('trapwarn');
  }
  Trap.prototype.update = function (dt) {
    this.t += dt;
    var c = this.col, g = this.g; g.clear();
    if (this.t < this.warn) {
      var p = this.t / this.warn;
      g.fillStyle(c.color, 0.25 + 0.3 * p); g.fillEllipse(this.x, FL + 6, this.w * 2.6, 22);
      g.lineStyle(3, c.light, 0.5 + 0.5 * Math.sin(this.t * 40)); g.strokeEllipse(this.x, FL + 6, this.w * 2.6 * p, 22 * p);
      return;
    }
    var at = this.t - this.warn;
    if (!this.started) {
      this.started = true;
      AB.Audio.play(this.elem === 'lightning' ? 'thunder' : 'explosion', { elem: this.elem });
      if (this.s.fx) this.s.fx.explosion(this.x, FL - 30, c.color, this.ult ? 0.8 : 1);
      if (this.s.stage) this.s.stage.impact(this.x, FL, 2, c.color);
      if (this.s.shake) this.s.shake(0.01, 180);
    }
    if (at > this.activeT + 0.25) { this.dead = true; g.destroy(); return; }
    var fade = at > this.activeT ? 1 - (at - this.activeT) / 0.25 : 1;
    var h = Math.min(1, at / 0.08) * 300, w = this.w, x = this.x, t = this.t;
    switch (this.elem) {
      case 'lightning':
        g.lineStyle(14, c.color, 0.5 * fade); this.bolt(g, x, h);
        g.lineStyle(5, 0xffffff, fade); this.bolt(g, x, h);
        break;
      case 'ice':
        for (var k = -2; k <= 2; k++) {
          var sh = h * (1 - Math.abs(k) * 0.28), sx = x + k * 18;
          g.fillStyle(c.color, 0.7 * fade); g.fillTriangle(sx - 16, FL, sx + 16, FL, sx + k * 4, FL - sh);
          g.fillStyle(0xffffff, 0.8 * fade); g.fillTriangle(sx - 4, FL, sx + 8, FL, sx + k * 4, FL - sh);
        }
        break;
      case 'dark':
        g.fillStyle(c.dark, 0.8 * fade); g.fillEllipse(x, FL, w * 3.2, 34);
        for (k = 0; k < 7; k++) { var a = t * 7 + k, rx = Math.cos(a) * w, hh = h * (0.5 + 0.5 * Math.sin(k * 3)); g.fillStyle(c.color, 0.6 * fade); g.fillTriangle(x + rx - 7, FL, x + rx + 7, FL, x + rx * 0.6, FL - hh); }
        g.fillStyle(c.light, 0.35 * fade); g.fillRect(x - w * 0.5, FL - h, w, h);
        break;
      case 'wind':
        for (k = 0; k < 9; k++) {
          var yy = FL - k * (h / 9), rw = 20 + k * 9, ph = t * 18 + k;
          g.lineStyle(4, k % 2 ? c.light : c.color, 0.7 * fade);
          g.strokeEllipse(x + Math.sin(ph) * 10, yy, rw * 2, 14);
        }
        break;
      case 'light':
        g.fillStyle(c.color, 0.45 * fade); g.fillRect(x - w, FL - 760, w * 2, 760);
        g.fillStyle(0xffffff, 0.9 * fade); g.fillRect(x - w * 0.35, FL - 760, w * 0.7, 760);
        break;
      case 'water':
        g.fillStyle(c.dark, 0.55 * fade); g.fillEllipse(x, FL, w * 2.8, 26);
        g.fillStyle(c.color, 0.75 * fade); g.fillRect(x - w * 0.55, FL - h, w * 1.1, h);
        g.fillStyle(c.light, 0.9 * fade); g.fillRect(x - w * 0.18, FL - h, w * 0.36, h);
        g.fillStyle(c.color, 0.8 * fade);
        for (k = 0; k < 6; k++) { var ang = k / 6 * Math.PI + t * 4; g.fillCircle(x + Math.cos(ang) * w * 1.1, FL - h + Math.sin(ang) * 18 - 10, 9); }
        g.fillStyle(c.light, 0.8 * fade);
        for (k = 0; k < 5; k++) g.fillCircle(x + Math.sin(t * 11 + k * 2) * w * 0.8, FL - ((t * 500 + k * 70) % h), 5);
        break;
      case 'cosmic':
        g.fillStyle(c.color, 0.5 * fade); g.fillRect(x - w * 0.8, FL - 760, w * 1.6, 760);
        g.fillStyle(0xffffff, 0.8 * fade); g.fillRect(x - w * 0.25, FL - 760, w * 0.5, 760);
        g.fillStyle(c.light, 0.7 * fade); for (k = 0; k < 5; k++) g.fillCircle(x + Math.sin(t * 9 + k * 2) * w, FL - ((t * 600 + k * 150) % 700), 6);
        break;
      default: // fire / dragon
        g.fillStyle(c.dark, 0.6 * fade); g.fillEllipse(x, FL - h * 0.5, w * 2.4, h * 1.1);
        g.fillStyle(c.color, 0.8 * fade);
        g.fillTriangle(x - w, FL, x + w, FL, x + Math.sin(t * 30) * 12, FL - h);
        g.fillTriangle(x - w * 0.8, FL, x, FL, x - w * 0.6 + Math.sin(t * 24) * 10, FL - h * 0.7);
        g.fillTriangle(x, FL, x + w * 0.8, FL, x + w * 0.6 + Math.sin(t * 27) * 10, FL - h * 0.75);
        g.fillStyle(c.light, 0.9 * fade); g.fillTriangle(x - w * 0.4, FL, x + w * 0.4, FL, x + Math.sin(t * 33) * 6, FL - h * 0.6);
    }
    // hit
    if (at <= this.activeT && this.hits < this.maxHits) {
      this.hitT -= dt;
      var opp = this.owner.opp;
      var top = (this.elem === 'light' || this.elem === 'cosmic' || this.elem === 'lightning') ? -400 : FL - h;
      if (this.hitT <= 0 && opp && opp.hurtTest(x - w, top, x + w, FL)) {
        this.hits++; this.hitT = 0.09;
        var last = this.hits >= this.maxHits;
        if (this.tornado && !last) opp.x += (x - opp.x) * 0.3;
        opp.takeHit({ dmg: this.dmg / this.maxHits, kb: last ? [220, -820] : [0, -300], stun: 0.5, power: last ? this.power : 1, launch: true, knockdown: last,
          special: true, ult: this.ult, elem: this.elem, x: opp.x, y: opp.y - 90, dir: opp.x < this.owner.x ? -1 : 1 }, this.owner);
      }
    }
  };
  Trap.prototype.bolt = function (g, x, h) {
    var y = FL - 760, px = x; g.beginPath(); g.moveTo(px, y);
    var seed = Math.floor(this.t * 30);
    for (var k = 1; k <= 10; k++) { px = x + Math.sin(seed * 7.3 + k * 2.1) * 26; g.lineTo(px, y + k * 76); }
    g.strokePath();
  };
  Trap.prototype.die = function () { if (!this.dead) { this.dead = true; this.g.destroy(); } };

  AB.Projectile = Projectile; AB.Beam = Beam; AB.Trap = Trap;
})(window.AB);
