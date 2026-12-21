/* Opponent AI: spacing, zoning, combos, anti-air, blocking/parry, ultimates, transformation and beam-clash mashing */
(function (AB) {
  var FL = AB.FLOOR;

  function AIController(diff, mode) {
    AB.Controller.call(this);
    this.d = AB.DIFFICULTY[diff === undefined ? 1 : diff];
    this.mode = mode || 'cpu';
    this.holdT = {}; this.queue = []; this.qWait = 0; this.timer = 0.6; this.mashT = 0; this.jumpT = 1;
  }
  AIController.prototype = Object.create(AB.Controller.prototype);

  AIController.prototype.dirKeys = function () {
    var me = this.me, op = this.opp;
    var tw = op.x > me.x ? 'right' : 'left';
    return { tw: tw, aw: tw === 'right' ? 'left' : 'right' };
  };
  AIController.prototype.q = function (keys, dur, gap) { this.queue.push({ keys: keys, dur: dur || 0.05, gap: gap === undefined ? 0.07 : gap }); };
  AIController.prototype.hold = function (k, t) { this.holdT[k] = Math.max(this.holdT[k] || 0, t); };
  AIController.prototype.clear = function () { this.queue.length = 0; this.holdT = {}; };

  AIController.prototype.update = function (dt) {
    var h = {}; AB.ACTIONS.forEach(function (a) { h[a] = false; });
    var me = this.me, op = this.opp;
    if (!me || !op || me.s.locked || me.s.roundOver) { this.held = h; this.finish(); return; }

    // beam clash: mash
    var cl = me.s.clash;
    if (cl && (cl.a.owner === me || cl.b.owner === me)) {
      this.mashT -= dt;
      if (this.mashT <= 0) { this.mashT = 1 / (this.d.mash * (0.8 + Math.random() * 0.4)); this.mashAlt = !this.mashAlt; h[this.mashAlt ? 'punch' : 'kick'] = true; }
      this.held = h; this.finish(); return;
    }

    // training dummy behaviours
    if (this.mode === 'stand') { this.held = h; this.finish(); return; }
    if (this.mode === 'block') { h.block = true; this.held = h; this.finish(); return; }
    if (this.mode === 'jump') {
      this.jumpT -= dt;
      if (this.jumpT <= 0) { this.jumpT = 1.3; h.up = true; }
      this.held = h; this.finish(); return;
    }

    // process holds & queue
    for (var k in this.holdT) if (this.holdT[k] > 0) { h[k] = true; this.holdT[k] -= dt; }
    if (this.qWait > 0) this.qWait -= dt;
    else if (this.queue.length) {
      var it = this.queue.shift();
      for (var kk in it.keys) if (it.keys[kk]) { this.holdT[kk] = it.dur; h[kk] = true; }
      this.qWait = it.dur + it.gap;
    }

    // reactive defence
    if (me.isNeutral() && this.threat() && Math.random() < dt / this.d.react) {
      if (Math.random() < this.d.block) {
        this.clear();
        var dk = this.dirKeys();
        if (Math.random() < this.d.parry) { h.block = true; this.hold('block', 0.25); }
        else if (Math.random() < 0.18 && me.onGround) { this.q({ block: true, dash: true }, 0.06); }
        else this.hold('block', 0.3 + Math.random() * 0.3);
        h.block = true;
      }
    }

    // think
    this.timer -= dt;
    if (this.timer <= 0 && this.queue.length === 0 && !(this.holdT.block > 0)) {
      this.timer = this.d.react * (0.6 + Math.random() * 0.9);
      if (me.isNeutral() || me.state === 'charge') this.think();
    }
    this.held = h;
    this.finish();
  };

  AIController.prototype.threat = function () {
    var me = this.me, op = this.opp, dist = Math.abs(op.x - me.x);
    if (op.state === 'attack' && dist < 190 && op.atk && op.atk.t < op.atk.def.startup + op.atk.def.active) return true;
    if (op.state === 'ultimate') return true;
    var list = me.s.objects;
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      if (p.dead || p.owner !== op) continue;
      if (p instanceof AB.Projectile && !p.hold) {
        var dx = me.x - p.x;
        if (Math.abs(dx) < 380 && Math.sign(dx) === Math.sign(p.vx || dx) && Math.abs(p.y - (me.y - 90)) < 140) return true;
      } else if (p instanceof AB.Beam && p.state === 'grow') return true;
      else if (p instanceof AB.Trap && Math.abs(p.x - me.x) < 90 && p.t < p.warn) return 'trap';
    }
    return false;
  };

  AIController.prototype.findSpecial = function (types) {
    var sps = this.me.ch.specials;
    var cand = [];
    for (var i = 0; i < sps.length; i++) if (types.indexOf(sps[i].type) >= 0 && (this.me.ki >= sps[i].cost || this.me.infKi)) cand.push(i);
    return cand.length ? cand[Math.floor(Math.random() * cand.length)] : -1;
  };
  AIController.prototype.useSpecial = function (idx) {
    var dk = this.dirKeys(), keys = { special: true };
    if (idx === 1) keys[dk.tw] = true; else if (idx === 2) keys.down = true; else if (idx === 3) keys.up = true; else if (idx === 4) keys[dk.aw] = true;
    this.q(keys, 0.06);
  };

  AIController.prototype.think = function () {
    var me = this.me, op = this.opp, d = this.d, r = Math.random();
    var dist = Math.abs(op.x - me.x), dk = this.dirKeys();
    var tw = {}; tw[dk.tw] = true;

    if (me.state === 'charge') { if (me.ki > 85 || dist < 260 || Math.random() < 0.3) this.holdT.charge = 0; else this.hold('charge', 0.4); return; }
    if (me.ki >= 100 && r < d.ult * 0.7 && op.state !== 'down' && op.state !== 'ko') { this.q({ ultimate: true }); return; }
    if (me.tm >= 100 && (me.tl === 0 || (me.tl === 1 && me.tier2)) && Math.random() < 0.7) { this.q({ transform: true }); return; }
    if (this.threat() === 'trap') { var aw = {}; aw[dk.aw] = true; aw.dash = true; this.q(aw, 0.06); return; }

    if (me.state === 'fly' || !me.onGround) {
      if (dist < 140) this.q({ kick: true }); else { var f = {}; f[dk.tw] = true; if (op.y > me.y + 60) f.down = true; this.hold(dk.tw, 0.25); if (op.y > me.y + 60) this.hold('down', 0.25); }
      return;
    }
    if (op.state === 'down' || op.state === 'getup') {
      if (me.ki < 70 && dist > 260) this.hold('charge', 0.5); else this.hold(dk.tw, 0.2);
      return;
    }
    // anti-air
    if (op.y < FL - 110 && dist < 230 && r < d.aggr + 0.15) {
      var ri = this.findSpecial(['rising']);
      if (ri >= 0 && Math.random() < d.special * 2) { this.useSpecial(ri); return; }
      this.q({ down: true, punch: true }); return;
    }
    if (dist > 430) {
      var ranged = this.findSpecial(['ball', 'beam', 'spread', 'wave', 'trap', 'rain']);
      if (me.ki < 45 && r < 0.45) { this.hold('charge', 0.6 + Math.random() * 0.8); return; }
      if (ranged >= 0 && r < d.special * 1.8) { this.useSpecial(ranged); return; }
      if (r < 0.6) { var dsh = {}; dsh[dk.tw] = true; dsh.dash = true; this.q(dsh, 0.06); return; }
      if (r < 0.75) { var j = { up: true }; j[dk.tw] = true; this.q(j, 0.08); return; }
      this.hold(dk.tw, 0.4); return;
    }
    if (dist > 150) {
      var gap = this.findSpecial(['rush', 'blink', 'dive']);
      if (gap >= 0 && r < d.special) { this.useSpecial(gap); return; }
      if (r < 0.35) { var ds = {}; ds[dk.tw] = true; ds.dash = true; this.q(ds, 0.06); return; }
      if (r < 0.5) { var jj = { up: true }; jj[dk.tw] = true; this.q(jj, 0.08, 0.28); this.q({ kick: true }); return; }
      this.hold(dk.tw, 0.22 + Math.random() * 0.2); return;
    }
    // close range
    if (r < d.aggr) {
      var n = 1 + Math.floor(Math.random() * (d.combo + 1));
      for (var i = 0; i < Math.min(3, n); i++) this.q(Math.random() < 0.55 ? { punch: true } : { kick: true }, 0.05, 0.1);
      if (n >= 3 && Math.random() < d.special * 1.4) {
        var fin = this.findSpecial(['burst', 'rush', 'rising', 'blink']);
        if (fin >= 0) this.useSpecial(fin);
      }
      return;
    }
    if (r < d.aggr + 0.12) { this.q({ down: true, kick: true }); return; }
    if (r < d.aggr + 0.22) { this.hold('block', 0.4); return; }
    this.hold(dk.aw, 0.2);
  };

  AB.AIController = AIController;
})(window.AB);
