/* Eight original animated arenas: parallax layers, weather, lighting and visual reactions to the fight */
(function (AB) {
  var W = AB.W, H = AB.H, FL = AB.FLOOR, C = AB.col;
  var FLOOR_TOP = 585;

  function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function grad(g, x, y, w, h, stops, bands) {
    bands = bands || 40;
    for (var i = 0; i < bands; i++) {
      var t = i / (bands - 1), seg = t * (stops.length - 1), k = Math.min(stops.length - 2, Math.floor(seg));
      g.fillStyle(C.mix(stops[k], stops[k + 1], seg - k), 1);
      g.fillRect(x, y + h * i / bands, w, h / bands + 1);
    }
  }
  function poly(g, pts) { g.beginPath(); g.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fillPath(); }

  function Stage(scene, id, preview) {
    this.s = scene; this.id = id; this.preview = !!preview;
    this.layers = {}; this.anims = []; this.time = 0; this.decals = [];
    var q = AB.Save.data.settings.quality;
    this.q = q === 'low' ? 0.35 : q === 'medium' ? 0.65 : 1;
    if (preview) this.root = scene.add.container(0, 0);
    this.par = { sky: 0, far: 0.06, mid: 0.16, near: 0.32, floor: 0, front: 0.5 };
    this.depths = { sky: 0, far: 1, mid: 2, near: 3, floor: 4, front: 70 };
  }
  Stage.prototype.layer = function (name) {
    if (this.layers[name]) return this.layers[name];
    var c = this.s.add.container(0, 0);
    if (this.preview) this.root.add(c); else c.setDepth(name in this.depths ? this.depths[name] : 5);
    this.layers[name] = c;
    return c;
  };
  Stage.prototype.g = function (layer) { var g = this.s.add.graphics(); this.layer(layer).add(g); return g; };
  Stage.prototype.img = function (layer, x, y, key, tint, alpha, scale, add) {
    var im = this.s.add.image(x, y, key); if (tint !== undefined) im.setTint(tint);
    im.setAlpha(alpha === undefined ? 1 : alpha); im.setScale(scale || 1); if (add) im.setBlendMode('ADD');
    this.layer(layer).add(im); return im;
  };
  Stage.prototype.anim = function (fn) { if (!this.preview) this.anims.push(fn); };
  Stage.prototype.particles = function (tex, cfg, depth) {
    if (this.preview) return null;
    if (cfg.quantity) cfg.quantity = Math.max(1, Math.round(cfg.quantity * this.q));
    if (cfg.frequency) cfg.frequency = cfg.frequency / Math.max(0.3, this.q);
    var e = this.s.add.particles(0, 0, tex, cfg);
    e.setDepth(depth || 72);
    this.weather = this.weather || [];
    this.weather.push(e);
    return e;
  };

  Stage.prototype.build = function () {
    var B = BUILD[this.id] || BUILD.city;
    B(this, rng(this.id.length * 7919 + this.id.charCodeAt(0) * 31));
    if (!this.preview) {
      // dynamic lighting overlay & floor light
      this.flashRect = this.s.add.rectangle(W / 2, H / 2, W + 200, H + 200, 0xffffff, 0).setDepth(6).setBlendMode('ADD');
      this.dimRect = this.s.add.rectangle(W / 2, H / 2, W + 400, H + 400, 0x000000, 0).setDepth(5);
      this.decalG = this.s.add.graphics().setDepth(4.5);
    }
    return this;
  };

  Stage.prototype.update = function (dt, midX) {
    this.time += dt;
    var off = (midX === undefined ? W / 2 : midX) - W / 2;
    for (var k in this.layers) {
      var p = this.par[k] || 0;
      this.layers[k].x = -off * p + (this.layers[k]._shx || 0);
    }
    for (var i = 0; i < this.anims.length; i++) this.anims[i](this.time, dt);
    // decals fade
    if (this.decalG && this.decals.length) {
      this.decalG.clear();
      for (i = this.decals.length - 1; i >= 0; i--) {
        var d = this.decals[i]; d.life -= dt;
        if (d.life <= 0) { this.decals.splice(i, 1); continue; }
        var a = Math.min(1, d.life / 1.5) * 0.75;
        this.decalG.lineStyle(3, d.col, a);
        for (var j = 0; j < d.lines.length; j++) { var l = d.lines[j]; this.decalG.lineBetween(l[0], l[1], l[2], l[3]); }
        if (d.glow) { this.decalG.lineStyle(2, d.glow, a * 0.8); for (j = 0; j < d.lines.length; j++) { l = d.lines[j]; this.decalG.lineBetween(l[0], l[1] - 1, l[2], l[3] - 1); } }
      }
    }
  };

  Stage.prototype.light = function (x, y, color, size) {
    if (this.preview || !this.flashRect) return;
    var s = this.s;
    this.flashRect.fillColor = color;
    this.flashRect.setAlpha(Math.min(0.32, 0.06 + size * 0.07));
    s.tweens.add({ targets: this.flashRect, alpha: 0, duration: 260 + size * 120 });
    var gl = s.add.image(x, FL + 6, 'glow').setTint(color).setBlendMode('ADD').setDepth(4.6).setScale(3 + size * 3, 0.7 + size * 0.5).setAlpha(0.9);
    s.tweens.add({ targets: gl, alpha: 0, duration: 500 + size * 200, onComplete: function () { gl.destroy(); } });
  };
  Stage.prototype.dim = function (a, dur) {
    if (!this.dimRect) return;
    this.s.tweens.add({ targets: this.dimRect, alpha: a, duration: dur || 200 });
  };
  Stage.prototype.impact = function (x, y, power, color) {
    if (this.preview) return;
    var fx = this.s.fx;
    var onFloor = y > FL - 40;
    if (onFloor && fx) fx.dust(x, FL, 4 + power * 4, this.dustTint || 0xc8b8a8);
    if (power >= 2 && onFloor && fx) fx.burst('debris', x, FL - 4, 4 + power * 3, this.debrisTint || 0x6a5a50);
    if (power >= 2 && onFloor && this.decals.length < 10) {
      var lines = [], n = 3 + power * 2, r = rng((x * 13) | 0);
      for (var i = 0; i < n; i++) {
        var a = Math.PI + r() * Math.PI, len = 16 + r() * 22 * power, x0 = x, y0 = FL + 4;
        var x1 = x0 + Math.cos(a) * len * 1.6, y1 = y0 + Math.abs(Math.sin(a)) * len * 0.35 + 2;
        lines.push([x0, y0, x1, y1]);
        lines.push([x1, y1, x1 + Math.cos(a + 0.6) * len * 0.6, y1 + 3]);
      }
      this.decals.push({ lines: lines, life: 6, col: this.crackCol || 0x111111, glow: this.crackGlow });
    }
    if (power >= 3) {
      var self = this;
      ['near', 'mid'].forEach(function (k) {
        var L = self.layers[k]; if (!L) return;
        self.s.tweens.add({ targets: L, _shx: { from: -8 * power, to: 0 }, duration: 380, ease: 'Elastic.out' });
      });
    }
    if (this.onImpact) this.onImpact(x, y, power, color);
  };
  Stage.prototype.destroy = function () {
    for (var k in this.layers) this.layers[k].destroy();
    if (this.weather) this.weather.forEach(function (e) { e.destroy(); });
    if (this.root) this.root.destroy();
    if (this.flashRect) this.flashRect.destroy();
    if (this.dimRect) this.dimRect.destroy();
    if (this.decalG) this.decalG.destroy();
  };

  // ---------- shared floor ----------
  function floor(S, top, bottom, line, opts) {
    opts = opts || {};
    var g = S.g('floor');
    grad(g, -100, FLOOR_TOP, W + 200, H - FLOOR_TOP, [top, bottom], 16);
    var vx = W / 2, vy = 300;
    g.lineStyle(2, line, opts.lineAlpha || 0.35);
    for (var i = -14; i <= 14; i++) {
      var xb = vx + i * 120, t = (FLOOR_TOP - vy) / (H - vy), xt = vx + (xb - vx) * t;
      g.lineBetween(xt, FLOOR_TOP, xb, H);
    }
    var ys = [0, 0.1, 0.24, 0.42, 0.66, 1];
    for (i = 0; i < ys.length; i++) { var y = FLOOR_TOP + (H - FLOOR_TOP) * ys[i]; g.lineBetween(-100, y, W + 100, y); }
    g.lineStyle(3, C.lighten(top, 0.35), 0.6); g.lineBetween(-100, FLOOR_TOP, W + 100, FLOOR_TOP);
    S.dustTint = opts.dust || C.lighten(top, 0.3);
    S.debrisTint = opts.debris || C.darken(top, 0.8);
    S.crackCol = opts.crack || C.darken(bottom, 0.4);
    S.crackGlow = opts.crackGlow;
    return g;
  }
  function silhouetteMountains(g, r, base, height, color, peaks, snow) {
    var pts = [-120, base];
    var n = peaks, x = -120;
    for (var i = 0; i <= n; i++) {
      var px = -120 + (W + 240) * i / n + (r() - 0.5) * 60;
      var py = base - height * (0.45 + r() * 0.55);
      pts.push(px - 50, base - height * (0.2 + r() * 0.2), px, py);
    }
    pts.push(W + 120, base);
    g.fillStyle(color, 1); poly(g, pts);
    if (snow) {
      g.fillStyle(snow, 1);
      for (i = 4; i < pts.length - 2; i += 4) {
        var tx = pts[i], ty = pts[i + 1];
        poly(g, [tx, ty, tx - 26, ty + 34, tx - 8, ty + 26, tx + 4, ty + 40, tx + 22, ty + 30]);
      }
    }
  }

  var BUILD = {};

  // 1. Ruined future city
  BUILD.city = function (S, r) {
    var g = S.g('sky');
    grad(g, -100, 0, W + 200, FLOOR_TOP, [0x070a1c, 0x161236, 0x3e1a3c, 0x7a2a2a]);
    g.fillStyle(0xff7a30, 0.12); g.fillEllipse(W * 0.3, FLOOR_TOP - 40, 900, 220);
    // moon behind smog
    g.fillStyle(0xd0d8ff, 0.18); g.fillCircle(1000, 120, 70); g.fillStyle(0xe8ecff, 0.55); g.fillCircle(1000, 120, 42);
    var far = S.g('far'), wins = S.g('far');
    var winList = [];
    for (var i = 0; i < 26; i++) {
      var bx = -140 + i * 62 + r() * 20, bw = 40 + r() * 46, bh = 140 + r() * 260, by = FLOOR_TOP - 40 - bh;
      far.fillStyle(C.mix(0x141834, 0x221c40, r()), 1);
      if (r() < 0.35) poly(far, [bx, FLOOR_TOP, bx, by + 30, bx + bw * 0.3, by, bx + bw * 0.55, by + 40 + r() * 30, bx + bw * 0.8, by + 10, bx + bw, by + 50, bx + bw, FLOOR_TOP]);
      else far.fillRect(bx, by, bw, FLOOR_TOP - by);
      for (var wy = by + 14; wy < FLOOR_TOP - 60; wy += 16) for (var wx = bx + 6; wx < bx + bw - 8; wx += 12) if (r() < 0.35) winList.push([wx, wy, r() < 0.7 ? 0xffd27a : 0x66e0ff, r()]);
    }
    S.anim(function (t) {
      if (Math.floor(t * 10) === wins._f) return; wins._f = Math.floor(t * 10);
      wins.clear();
      for (var k = 0; k < winList.length; k++) { var w = winList[k]; var on = Math.sin(t * (0.5 + w[3] * 2) + k) > -0.7; if (on) { wins.fillStyle(w[2], 0.55); wins.fillRect(w[0], w[1], 5, 7); } }
    });
    if (S.preview) { for (var k2 = 0; k2 < winList.length; k2++) { wins.fillStyle(winList[k2][2], 0.5); wins.fillRect(winList[k2][0], winList[k2][1], 5, 7); } }
    // holo billboard
    var holo = S.g('mid');
    var mid = S.g('mid');
    for (i = 0; i < 9; i++) {
      var mx = -120 + i * 175 + r() * 50, mw = 90 + r() * 60, mh = 200 + r() * 160;
      mid.fillStyle(0x0b0c18, 1);
      poly(mid, [mx, FLOOR_TOP, mx, FLOOR_TOP - mh, mx + mw * 0.4, FLOOR_TOP - mh - 20 + r() * 40, mx + mw * 0.7, FLOOR_TOP - mh + 30, mx + mw, FLOOR_TOP - mh + 10, mx + mw, FLOOR_TOP]);
      mid.fillStyle(0x1a1c2c, 1); mid.fillRect(mx + 8, FLOOR_TOP - mh + 40, 6, mh - 60);
    }
    S.anim(function (t) {
      holo.clear();
      var glitch = Math.sin(t * 13) > 0.92 ? 6 : 0;
      holo.fillStyle(0x30e0ff, 0.22 + 0.08 * Math.sin(t * 5)); holo.fillRect(840 + glitch, 210, 150, 80);
      holo.lineStyle(2, 0x80f0ff, 0.7); holo.strokeRect(840 + glitch, 210, 150, 80);
      holo.fillStyle(0xff4fa0, 0.7); holo.fillTriangle(890 + glitch, 230, 890 + glitch, 270, 930 + glitch, 250);
    });
    // fires in ruins
    var fires = [[180, FLOOR_TOP - 120], [1080, FLOOR_TOP - 90], [620, FLOOR_TOP - 210]];
    fires.forEach(function (f) {
      var gl = S.img('mid', f[0], f[1], 'glow', 0xff6a1a, 0.7, 2.4, true);
      S.anim(function (t) { gl.setAlpha(0.5 + 0.25 * Math.sin(t * 17 + f[0])); gl.setScale(2.2 + 0.3 * Math.sin(t * 11 + f[1])); });
    });
    // near: overpass + cars
    var near = S.g('near');
    near.fillStyle(0x07070e, 1);
    poly(near, [-140, 180, 420, 210, 470, 250, 430, 262, -140, 232]);
    near.fillRect(300, 250, 34, FLOOR_TOP - 250);
    poly(near, [W + 140, 160, 900, 200, 870, 236, W + 140, 206]);
    near.lineStyle(2, 0x07070e, 1); near.lineBetween(440, 255, 470, 380); near.lineBetween(452, 255, 500, 340);
    near.fillStyle(0x0c0c16, 1); near.fillRoundedRect(-60, FLOOR_TOP - 46, 170, 46, 10); near.fillRoundedRect(1150, FLOOR_TOP - 40, 160, 40, 10);
    near.fillStyle(0xff3030, 0.5); near.fillRect(100, FLOOR_TOP - 34, 8, 6);
    floor(S, 0x2a2a3a, 0x12121c, 0x5a5a7a, { dust: 0x8a8a9a, debris: 0x3a3a48, crack: 0x08080c });
    var fl = S.g('floor');
    fl.fillStyle(0xffd23a, 0.55);
    for (i = 0; i < 9; i++) fl.fillRect(-60 + i * 170, 655, 90, 6);
    fl.fillStyle(0x66e0ff, 0.12); fl.fillEllipse(260, 690, 220, 24); fl.fillEllipse(990, 676, 180, 18);
    // rain
    S.particles('rain', { x: { min: -100, max: W + 200 }, y: -30, speedY: { min: 900, max: 1200 }, speedX: -160, lifespan: 900, quantity: 3, frequency: 16, alpha: { start: 0.45, end: 0.3 }, tint: 0x9ab0ff, rotate: 9 });
    S.particles('dot', { x: { min: 0, max: W }, y: { min: FL - 10, max: H - 10 }, speedY: { min: -60, max: -20 }, speedX: { min: -30, max: 30 }, lifespan: 220, quantity: 1, frequency: 40, scale: { start: 0.5, end: 0 }, alpha: 0.6, tint: 0xb0c8ff }, 71);
    S.particles('glow', { x: { min: 0, max: W }, y: FLOOR_TOP - 60, speedY: { min: -60, max: -20 }, lifespan: 3000, quantity: 1, frequency: 300, scale: { start: 0.25, end: 0 }, alpha: 0.7, tint: 0xff8a3a, blendMode: 'ADD' }, 3);
  };

  // 2. Dragon temple
  BUILD.temple = function (S, r) {
    var g = S.g('sky');
    grad(g, -100, 0, W + 200, FLOOR_TOP, [0x24123c, 0x7a2a5a, 0xd8526a, 0xffaa6a]);
    g.fillStyle(0xffd080, 0.25); g.fillCircle(640, 330, 190);
    g.fillStyle(0xffc070, 1); g.fillCircle(640, 330, 120);
    g.fillStyle(0xffe0a0, 1); g.fillCircle(640, 330, 100);
    g.fillStyle(0x3a1430, 0.5);
    for (var i = 0; i < 5; i++) g.fillRect(0, 300 + i * 24 + (i % 2) * 6, W, 5);
    var far = S.g('far');
    silhouetteMountains(far, r, FLOOR_TOP - 60, 240, 0x5a2050, 7);
    silhouetteMountains(far, r, FLOOR_TOP - 20, 170, 0x3e1638, 9);
    var mid = S.g('mid');
    function pagoda(x, base, s, col) {
      mid.fillStyle(col, 1);
      for (var k = 0; k < 4; k++) {
        var w = (150 - k * 26) * s, y = base - k * 62 * s;
        mid.fillRect(x - w * 0.32, y - 40 * s, w * 0.64, 40 * s);
        poly(mid, [x - w * 0.62, y - 36 * s, x - w * 0.45, y - 56 * s, x + w * 0.45, y - 56 * s, x + w * 0.62, y - 36 * s, x + w * 0.4, y - 44 * s, x - w * 0.4, y - 44 * s]);
      }
      mid.fillRect(x - 3 * s, base - 4 * 62 * s - 40 * s, 6 * s, 40 * s);
      mid.fillStyle(0xff5040, 0.55);
      for (k = 0; k < 4; k++) mid.fillRect(x - 6 * s, base - k * 62 * s - 30 * s, 12 * s, 14 * s);
    }
    pagoda(150, FLOOR_TOP, 1.15, 0x24101e); pagoda(1130, FLOOR_TOP, 1.0, 0x24101e);
    // dragon statue coiling around a pillar
    mid.fillStyle(0x2a0f1c, 1); mid.fillRect(610, 150, 60, FLOOR_TOP - 150);
    mid.lineStyle(26, 0x3a1424, 1);
    mid.beginPath(); mid.moveTo(560, FLOOR_TOP - 30);
    for (var a = 0; a <= 1; a += 0.05) mid.lineTo(640 + Math.sin(a * 12) * 80, FLOOR_TOP - 30 - a * 380);
    mid.strokePath();
    mid.fillStyle(0x3a1424, 1); poly(mid, [640 + Math.sin(12) * 80, FLOOR_TOP - 410, 700, 160, 740, 170, 712, 186, 745, 196, 690, 205]);
    mid.fillStyle(0xffd23a, 1); mid.fillCircle(705, 178, 4);
    var eyeGlow = S.img('mid', 705, 178, 'glow', 0xffa030, 0.8, 0.5, true);
    S.anim(function (t) { eyeGlow.setAlpha(0.5 + 0.4 * Math.sin(t * 3)); });
    // torii gate
    var near = S.g('near');
    near.fillStyle(0xa01e1e, 1);
    near.fillRect(330, 250, 26, FLOOR_TOP - 250); near.fillRect(924, 250, 26, FLOOR_TOP - 250);
    poly(near, [270, 236, 1010, 236, 1030, 214, 250, 214]); near.fillRect(300, 282, 680, 16);
    near.fillStyle(0x1a0a0a, 1); poly(near, [250, 214, 1030, 214, 1040, 204, 240, 204]);
    // stone lanterns
    [90, 1190].forEach(function (x) {
      near.fillStyle(0x5a4a48, 1); near.fillRect(x - 10, FLOOR_TOP - 90, 20, 90); near.fillRect(x - 24, FLOOR_TOP - 120, 48, 30); poly(near, [x - 34, FLOOR_TOP - 120, x, FLOOR_TOP - 146, x + 34, FLOOR_TOP - 120]);
      near.fillStyle(0xffc060, 1); near.fillRect(x - 12, FLOOR_TOP - 114, 24, 18);
      var gl = S.img('near', x, FLOOR_TOP - 105, 'glow', 0xffa040, 0.8, 1.6, true);
      S.anim(function (t) { gl.setAlpha(0.55 + 0.25 * Math.sin(t * 9 + x)); });
    });
    // hanging paper lanterns that swing
    S.lanterns = [];
    [420, 560, 720, 860].forEach(function (x, i) {
      var c = S.s.add.container(x, 298); S.layer('near').add(c);
      var lg = S.s.add.graphics();
      lg.lineStyle(2, 0x1a0a0a, 1); lg.lineBetween(0, 0, 0, 30);
      lg.fillStyle(0xd02a2a, 1); lg.fillEllipse(0, 50, 30, 40); lg.fillStyle(0xffd060, 1); lg.fillRect(-9, 28, 18, 5); lg.fillRect(-9, 68, 18, 5);
      lg.fillStyle(0xff8a5a, 0.6); lg.fillEllipse(4, 48, 12, 26);
      c.add(lg); c.add(S.s.add.image(0, 50, 'glow').setTint(0xff6a3a).setBlendMode('ADD').setScale(1.1).setAlpha(0.6));
      c.swing = 0; c.vel = 0; S.lanterns.push(c);
    });
    S.anim(function (t, dt) {
      S.lanterns.forEach(function (c, i) { c.vel += (-c.swing * 18 - c.vel * 1.2) * dt; c.swing += c.vel * dt; c.rotation = c.swing + Math.sin(t * 1.4 + i) * 0.05; });
    });
    S.onImpact = function (x, y, p) { S.lanterns.forEach(function (c) { c.vel += (Math.random() - 0.5) * p * 2.5; }); };
    floor(S, 0x7a6460, 0x3a2a2a, 0x2a1a1a, { dust: 0xc8a8a0, debris: 0x6a5450 });
    var fl = S.g('floor');
    fl.fillStyle(0x8a1a1a, 0.6); poly(fl, [500, FLOOR_TOP, 780, FLOOR_TOP, 900, H, 380, H]);
    fl.lineStyle(3, 0xffd060, 0.5); fl.lineBetween(500, FLOOR_TOP, 380, H); fl.lineBetween(780, FLOOR_TOP, 900, H);
    S.particles('petal', { x: { min: -50, max: W + 300 }, y: -20, speedY: { min: 40, max: 110 }, speedX: { min: -120, max: -30 }, lifespan: 9000, quantity: 1, frequency: 130, rotate: { start: 0, end: 720 }, scale: { min: 0.6, max: 1.2 }, tint: [0xffb0d0, 0xffd0e8, 0xff90c0], alpha: 0.9 });
  };

  // 3. Volcanic planet
  BUILD.volcano = function (S, r) {
    var g = S.g('sky');
    grad(g, -100, 0, W + 200, FLOOR_TOP, [0x0c0204, 0x2a0606, 0x6a1408, 0xc83a0c]);
    g.fillStyle(0x200404, 0.6); for (var i = 0; i < 7; i++) g.fillEllipse(r() * W, 60 + r() * 200, 300 + r() * 300, 50 + r() * 40);
    g.fillStyle(0xffb080, 0.3); g.fillCircle(220, 110, 40); g.fillStyle(0xff9060, 0.6); g.fillCircle(220, 110, 26);
    var far = S.g('far');
    far.fillStyle(0x1e0808, 1);
    poly(far, [-120, FLOOR_TOP, 380, 170, 470, 150, 560, 168, 1100, FLOOR_TOP]);
    far.fillStyle(0xff5a10, 0.9); poly(far, [380, 170, 470, 158, 560, 168, 520, 180, 430, 182]);
    var lava = S.g('far');
    S.anim(function (t) {
      lava.clear();
      for (var k = 0; k < 3; k++) {
        lava.lineStyle(5 - k, k === 0 ? 0xff7a1a : 0xffc040, 0.8);
        lava.beginPath(); var sx = 430 + k * 40; lava.moveTo(sx, 180);
        for (var j = 1; j <= 12; j++) lava.lineTo(sx - j * 18 + Math.sin(j + k) * 10 + k * j * 3, 180 + j * 34 + Math.sin(t * 2 + j) * 2);
        lava.strokePath();
      }
    });
    if (S.preview) S.anims = [];
    S.img('far', 470, 170, 'glow', 0xff6a10, 0.9, 5, true);
    // erupting lava blobs
    S.particles('glow', { x: { min: 440, max: 500 }, y: 165, speedY: { min: -420, max: -250 }, speedX: { min: -140, max: 140 }, gravityY: 420, lifespan: 1800, quantity: 1, frequency: 90, scale: { start: 0.5, end: 0.1 }, tint: [0xff6a10, 0xffb040], blendMode: 'ADD' }, 1.5);
    var mid = S.g('mid');
    for (i = 0; i < 8; i++) {
      var x = -100 + i * 200 + r() * 60, h = 90 + r() * 150;
      mid.fillStyle(0x140606, 1);
      poly(mid, [x - 70, FLOOR_TOP, x - 30, FLOOR_TOP - h, x + 10, FLOOR_TOP - h * 0.7, x + 40, FLOOR_TOP - h - 20, x + 80, FLOOR_TOP]);
      mid.lineStyle(3, 0xff5a10, 0.8); mid.lineBetween(x - 20, FLOOR_TOP - h * 0.6, x + 10, FLOOR_TOP - h * 0.3); mid.lineBetween(x + 10, FLOOR_TOP - h * 0.3, x - 6, FLOOR_TOP);
    }
    floor(S, 0x2a1a18, 0x0e0606, 0x4a1a10, { dust: 0x5a3a30, debris: 0x2a1814, crack: 0x200000, crackGlow: 0xff5a10 });
    var cracks = S.g('floor');
    var crackList = [];
    for (i = 0; i < 14; i++) { var cx = r() * W, cy = FLOOR_TOP + 10 + r() * 120; crackList.push([cx, cy, cx + (r() - 0.5) * 140, cy + (r() - 0.5) * 20]); }
    S.anim(function (t) {
      cracks.clear();
      crackList.forEach(function (c, k) { cracks.lineStyle(3, 0xff6a10, 0.45 + 0.35 * Math.sin(t * 2 + k)); cracks.lineBetween(c[0], c[1], c[2], c[3]); });
    });
    if (S.preview) crackList.forEach(function (c) { cracks.lineStyle(3, 0xff6a10, 0.7); cracks.lineBetween(c[0], c[1], c[2], c[3]); });
    var front = S.g('front');
    S.anim(function (t) {
      front.clear(); front.fillStyle(0xff5a10, 0.85);
      var pts = [-120, H];
      for (var x2 = -120; x2 <= W + 120; x2 += 40) pts.push(x2, H - 18 + Math.sin(x2 * 0.03 + t * 3) * 6);
      pts.push(W + 120, H); poly(front, pts);
      front.fillStyle(0xffc040, 0.7);
      for (x2 = -120; x2 <= W + 120; x2 += 90) front.fillEllipse(x2 + (t * 30 % 90), H - 10, 40, 6);
    });
    S.particles('dot', { x: { min: 0, max: W }, y: H, speedY: { min: -140, max: -40 }, speedX: { min: -30, max: 30 }, lifespan: 4500, quantity: 1, frequency: 70, scale: { start: 0.8, end: 0 }, tint: [0xff6a10, 0xffc040], blendMode: 'ADD' });
  };

  // 4. Glacier mountains
  BUILD.ice = function (S, r) {
    var g = S.g('sky');
    grad(g, -100, 0, W + 200, FLOOR_TOP, [0x061430, 0x163c6a, 0x4a86b8, 0xbfe4f6]);
    var aur = S.g('sky');
    function drawAurora(t) {
      aur.clear();
      for (var k = 0; k < 3; k++) {
        for (var x = -100; x < W + 100; x += 16) {
          var y = 90 + k * 34 + Math.sin(x * 0.006 + t * 0.6 + k) * 30 + Math.sin(x * 0.017 + t * 1.3) * 10;
          aur.fillStyle(k === 1 ? 0x80ffd0 : 0x40e0a0, 0.06 + 0.04 * Math.sin(x * 0.02 + t + k));
          aur.fillRect(x, y, 16, 110 - k * 20);
        }
      }
    }
    drawAurora(0); S.anim(drawAurora);
    var far = S.g('far');
    silhouetteMountains(far, r, FLOOR_TOP - 40, 330, 0x5a86b0, 6, 0xf0f8ff);
    silhouetteMountains(far, r, FLOOR_TOP, 220, 0x7aa6cc, 8, 0xffffff);
    var mid = S.g('mid');
    for (var i = 0; i < 7; i++) {
      var x = -80 + i * 230 + r() * 60, h = 130 + r() * 170, w = 30 + r() * 30;
      mid.fillStyle(0xa8e4ff, 0.75); poly(mid, [x - w, FLOOR_TOP, x - w * 0.2, FLOOR_TOP - h, x + w, FLOOR_TOP]);
      mid.fillStyle(0xe8faff, 0.85); poly(mid, [x - w * 0.2, FLOOR_TOP - h, x + w, FLOOR_TOP, x + w * 0.2, FLOOR_TOP]);
      mid.fillStyle(0x6ab8e0, 0.7); poly(mid, [x - w * 1.6, FLOOR_TOP, x - w * 1.0, FLOOR_TOP - h * 0.5, x - w * 0.5, FLOOR_TOP]);
    }
    floor(S, 0xcfeefa, 0x7ab4d8, 0xffffff, { dust: 0xffffff, debris: 0xd8f4ff, crack: 0x5a9ac0, lineAlpha: 0.45 });
    var fl = S.g('floor');
    fl.fillStyle(0xffffff, 0.35);
    for (i = 0; i < 12; i++) poly(fl, [r() * W, FLOOR_TOP + 10 + r() * 110, r() * W, FLOOR_TOP + 10 + r() * 110, r() * W, FLOOR_TOP + 20 + r() * 110]);
    S.reflect = true;
    S.particles('flake', { x: { min: -100, max: W + 200 }, y: -20, speedY: { min: 50, max: 140 }, speedX: { min: -90, max: -10 }, lifespan: 9000, quantity: 2, frequency: 70, rotate: { start: 0, end: 360 }, scale: { min: 0.5, max: 1.3 }, alpha: 0.9 });
    S.onImpact = function (x, y, p) { if (S.s.fx) S.s.fx.burst('shard', x, FL - 5, 3 + p * 2, 0xd8f6ff); };
  };

  // 5. Enchanted forest
  BUILD.forest = function (S, r) {
    var g = S.g('sky');
    grad(g, -100, 0, W + 200, FLOOR_TOP, [0x020a12, 0x07202a, 0x0e3a36, 0x1e5a40]);
    g.fillStyle(0xd0ffe8, 0.15); g.fillCircle(880, 120, 90); g.fillStyle(0xf0fff8, 0.8); g.fillCircle(880, 120, 46);
    var far = S.g('far');
    for (var L = 0; L < 2; L++) {
      far.fillStyle(L ? 0x0a2a24 : 0x082018, 1);
      for (var i = 0; i < 18; i++) {
        var x = -120 + i * 85 + r() * 30, h = 220 + r() * 160 - L * 60;
        poly(far, [x - 50, FLOOR_TOP, x, FLOOR_TOP - h, x + 50, FLOOR_TOP]);
        poly(far, [x - 40, FLOOR_TOP - h * 0.4, x, FLOOR_TOP - h * 1.05, x + 40, FLOOR_TOP - h * 0.4]);
      }
    }
    var mid = S.g('mid');
    [[110, 70], [420, 46], [880, 54], [1170, 80]].forEach(function (t) {
      mid.fillStyle(0x0c1a14, 1); poly(mid, [t[0] - t[1], FLOOR_TOP, t[0] - t[1] * 0.6, -20, t[0] + t[1] * 0.6, -20, t[0] + t[1], FLOOR_TOP]);
      mid.fillStyle(0x16281e, 1); poly(mid, [t[0] + t[1] * 0.1, FLOOR_TOP, t[0] + t[1] * 0.2, -20, t[0] + t[1] * 0.6, -20, t[0] + t[1], FLOOR_TOP]);
      mid.lineStyle(3, 0x40ffc0, 0.6);
      for (var k = 0; k < 3; k++) { var yy = 200 + k * 110 + r() * 40; mid.strokeCircle(t[0], yy, 8); mid.lineBetween(t[0] - 12, yy + 16, t[0] + 12, yy + 16); }
      mid.lineStyle(4, 0x1e4a2a, 1);
      for (k = 0; k < 4; k++) { var vx = t[0] - t[1] + r() * t[1] * 2; mid.lineBetween(vx, -10, vx + 6, 80 + r() * 140); }
    });
    // light shafts
    var shafts = S.g('mid'); shafts.setBlendMode('ADD');
    S.anim(function (t) {
      shafts.clear();
      for (var k = 0; k < 4; k++) { shafts.fillStyle(0xc8ffe0, 0.05 + 0.03 * Math.sin(t * 0.7 + k * 2)); var sx = 250 + k * 260 + Math.sin(t * 0.3 + k) * 20; poly(shafts, [sx, -10, sx + 70, -10, sx + 210, FLOOR_TOP, sx + 90, FLOOR_TOP]); }
    });
    var near = S.g('near');
    var shrooms = [];
    [[60, 1], [180, 0.7], [1120, 0.9], [1230, 1.2], [960, 0.6]].forEach(function (m, k) {
      var x = m[0], s = m[1];
      near.fillStyle(0xd0e8e0, 1); near.fillRect(x - 5 * s, FLOOR_TOP - 40 * s, 10 * s, 40 * s);
      var col = k % 2 ? 0xff5ef0 : 0x40f0ff;
      near.fillStyle(col, 1); near.fillEllipse(x, FLOOR_TOP - 42 * s, 60 * s, 30 * s);
      near.fillStyle(0xffffff, 0.7); near.fillCircle(x - 10 * s, FLOOR_TOP - 48 * s, 4 * s); near.fillCircle(x + 12 * s, FLOOR_TOP - 44 * s, 3 * s);
      shrooms.push(S.img('near', x, FLOOR_TOP - 40 * s, 'glow', col, 0.6, 2 * s, true));
    });
    S.anim(function (t) { shrooms.forEach(function (m, k) { m.setAlpha(0.35 + 0.3 * Math.sin(t * 2 + k)); }); });
    floor(S, 0x1e4a2a, 0x0a1e12, 0x0a2a14, { dust: 0x5a8a5a, debris: 0x3a5a2a, lineAlpha: 0.25 });
    var fl = S.g('floor');
    fl.fillStyle(0x3a7a3a, 0.8);
    for (i = 0; i < 60; i++) { var gx = r() * W, gy = FLOOR_TOP + 4 + r() * 130; poly(fl, [gx - 4, gy, gx, gy - 8 - r() * 8, gx + 4, gy]); }
    S.particles('glow', { x: { min: 0, max: W }, y: { min: 200, max: FL }, speedX: { min: -20, max: 20 }, speedY: { min: -20, max: 20 }, lifespan: 4000, quantity: 1, frequency: 160, scale: { start: 0.18, end: 0 }, alpha: { start: 1, end: 0 }, tint: [0xd8ff60, 0x80ffb0], blendMode: 'ADD' });
    S.onImpact = function (x, y, p) { if (S.s.fx) S.s.fx.burst('debris', x, FL - 10, 3 + p * 2, 0x4ac060); };
  };

  // 6. Deep space
  BUILD.space = function (S, r) {
    var g = S.g('sky');
    grad(g, -100, 0, W + 200, H, [0x020108, 0x0a0420, 0x14062a, 0x06020e]);
    [[300, 200, 0xff40c0], [900, 300, 0x4060ff], [640, 120, 0x9040ff]].forEach(function (n) {
      S.img('sky', n[0], n[1], 'glow', n[2], 0.28, 9, true);
    });
    for (var i = 0; i < 220; i++) { g.fillStyle(0xffffff, 0.3 + r() * 0.7); g.fillCircle(r() * (W + 200) - 100, r() * H, r() < 0.9 ? 1 : 2); }
    var tw = [];
    for (i = 0; i < 14; i++) tw.push(S.img('sky', r() * W, r() * 500, 'star4', 0xffffff, 0.8, 0.3 + r() * 0.4, true));
    S.anim(function (t) { tw.forEach(function (s, k) { s.setAlpha(0.3 + 0.7 * Math.abs(Math.sin(t * (0.8 + k * 0.13) + k))); }); });
    var far = S.g('far');
    far.fillStyle(0x2a1a5a, 1); far.fillCircle(1000, 200, 110);
    far.fillStyle(0x4a2a8a, 1); far.fillCircle(985, 185, 96);
    far.fillStyle(0x6a4ab0, 0.7); far.fillEllipse(970, 160, 120, 30); far.fillEllipse(1010, 220, 140, 24);
    far.lineStyle(6, 0xd8b0ff, 0.6); far.strokeEllipse(1000, 200, 330, 60);
    far.lineStyle(3, 0xffd0ff, 0.4); far.strokeEllipse(1000, 200, 370, 72);
    far.fillStyle(0x6080c0, 1); far.fillCircle(240, 140, 30); far.fillStyle(0x90b0e0, 1); far.fillCircle(232, 132, 22);
    var mid = S.g('mid');
    var rocks = [];
    for (i = 0; i < 7; i++) {
      var c = S.s.add.container(r() * W, 120 + r() * 360); S.layer('mid').add(c);
      var rg = S.s.add.graphics(), s = 10 + r() * 26, pts = [];
      for (var k = 0; k < 8; k++) { var a = k / 8 * Math.PI * 2, rr = s * (0.7 + r() * 0.4); pts.push({ x: Math.cos(a) * rr, y: Math.sin(a) * rr }); }
      rg.fillStyle(0x3a3046, 1); rg.fillPoints(pts, true); rg.fillStyle(0x5a4a6a, 1); rg.fillCircle(-s * 0.2, -s * 0.2, s * 0.35);
      c.add(rg); c.vx = (r() - 0.5) * 14; c.vr = (r() - 0.5) * 0.6; rocks.push(c);
    }
    S.anim(function (t, dt) { rocks.forEach(function (c) { c.x += c.vx * dt; c.rotation += c.vr * dt; if (c.x < -150) c.x = W + 150; if (c.x > W + 150) c.x = -150; }); });
    floor(S, 0x2a2844, 0x0c0a18, 0x60e0ff, { dust: 0x8080c0, debris: 0x40405a, crack: 0x60e0ff, lineAlpha: 0.5 });
    var edge = S.g('floor');
    S.anim(function (t) {
      edge.clear(); edge.lineStyle(4, 0x60e0ff, 0.55 + 0.35 * Math.sin(t * 3)); edge.lineBetween(-100, FLOOR_TOP, W + 100, FLOOR_TOP);
      edge.fillStyle(0x60e0ff, 0.25 + 0.15 * Math.sin(t * 2)); edge.fillEllipse(W / 2, 660, 420, 60);
      edge.lineStyle(2, 0xb0f4ff, 0.6); edge.strokeEllipse(W / 2, 660, 420, 60);
    });
    var shoot = S.g('sky');
    S.anim(function (t) {
      shoot.clear(); var p = (t * 0.35) % 1;
      if (p < 0.25) { var sx = 1300 - p * 4 * 1500, sy = 40 + p * 4 * 300; shoot.lineStyle(2, 0xffffff, 1 - p * 4); shoot.lineBetween(sx, sy, sx + 90, sy - 18); }
    });
    S.particles('dot', { x: { min: 0, max: W }, y: { min: 0, max: H }, speedX: { min: -40, max: -10 }, lifespan: 6000, quantity: 1, frequency: 120, scale: { start: 0.4, end: 0 }, alpha: 0.8, tint: [0xffffff, 0xd0b0ff, 0x90e0ff], blendMode: 'ADD' });
  };

  // 7. Castle of darkness
  BUILD.castle = function (S, r) {
    var g = S.g('sky');
    grad(g, -100, 0, W + 200, FLOOR_TOP, [0x030108, 0x12061e, 0x2a0a34, 0x3a1030]);
    g.fillStyle(0xff8080, 0.12); g.fillCircle(640, 170, 130); g.fillStyle(0xffd0c0, 0.85); g.fillCircle(640, 170, 80);
    g.fillStyle(0xe0a0a0, 0.5); g.fillCircle(615, 150, 14); g.fillCircle(670, 195, 10);
    var far = S.g('far');
    far.fillStyle(0x0a0410, 1);
    far.fillRect(380, 260, 520, FLOOR_TOP - 260);
    [[380, 160], [470, 110], [580, 60], [700, 70], [810, 120], [900, 170]].forEach(function (t) {
      far.fillRect(t[0] - 30, t[1], 60, FLOOR_TOP - t[1]);
      poly(far, [t[0] - 40, t[1], t[0], t[1] - 90, t[0] + 40, t[1]]);
    });
    var winds = [];
    for (var i = 0; i < 28; i++) winds.push([400 + r() * 480, 120 + r() * 400]);
    var wg = S.g('far');
    S.anim(function (t) { wg.clear(); winds.forEach(function (w, k) { wg.fillStyle(k % 3 ? 0xa040ff : 0xff9040, 0.4 + 0.4 * Math.abs(Math.sin(t * 0.7 + k))); wg.fillRect(w[0], w[1], 6, 10); }); });
    if (S.preview) winds.forEach(function (w) { wg.fillStyle(0xa040ff, 0.7); wg.fillRect(w[0], w[1], 6, 10); });
    var mid = S.g('mid');
    mid.fillStyle(0x1a0e22, 1);
    [60, 260, 1020, 1220].forEach(function (x) {
      mid.fillRect(x - 30, 120, 60, FLOOR_TOP - 120); mid.fillRect(x - 40, 110, 80, 20); mid.fillRect(x - 40, FLOOR_TOP - 30, 80, 30);
    });
    mid.lineStyle(26, 0x1a0e22, 1); mid.beginPath(); mid.arc(160, 140, 100, Math.PI, 0); mid.strokePath(); mid.beginPath(); mid.arc(1120, 140, 100, Math.PI, 0); mid.strokePath();
    var near = S.g('near');
    [150, 1130].forEach(function (x) {
      near.fillStyle(0x2a1a14, 1); near.fillRect(x - 5, FLOOR_TOP - 220, 10, 40); near.fillRect(x - 14, FLOOR_TOP - 226, 28, 8);
      var gl = S.img('near', x, FLOOR_TOP - 238, 'glow', 0xff7a20, 0.9, 1.4, true);
      var core = S.img('near', x, FLOOR_TOP - 236, 'glow', 0xffe080, 1, 0.45, true);
      S.anim(function (t) { gl.setScale(1.2 + 0.25 * Math.sin(t * 19 + x)); core.y = FLOOR_TOP - 238 + Math.sin(t * 23 + x) * 2; });
    });
    floor(S, 0x2a2232, 0x0c0812, 0x0a060e, { dust: 0x5a4a6a, debris: 0x2a2232, lineAlpha: 0.6 });
    var rune = S.g('floor');
    S.anim(function (t) {
      rune.clear(); var a = 0.35 + 0.2 * Math.sin(t * 2);
      rune.lineStyle(3, 0xa040ff, a); rune.strokeEllipse(W / 2, 668, 520, 76); rune.strokeEllipse(W / 2, 668, 420, 58);
      for (var k = 0; k < 8; k++) { var an = k / 8 * Math.PI * 2 + t * 0.3; rune.fillStyle(0xd080ff, a); rune.fillCircle(W / 2 + Math.cos(an) * 236, 668 + Math.sin(an) * 34, 4); }
    });
    if (S.preview) { rune.lineStyle(3, 0xa040ff, 0.5); rune.strokeEllipse(W / 2, 668, 520, 76); }
    // storm: lightning + bats
    var bolt = S.g('sky');
    S.nextBolt = 3;
    S.anim(function (t) {
      bolt.clear();
      if (t > S.nextBolt) {
        S.nextBolt = t + 4 + Math.random() * 6; S.boltT = t;
        if (S.flashRect) { S.flashRect.fillColor = 0xd0c0ff; S.flashRect.setAlpha(0.35); S.s.tweens.add({ targets: S.flashRect, alpha: 0, duration: 400 }); }
        AB.Audio.play('thunder');
        S.boltX = 200 + Math.random() * 900;
      }
      if (S.boltT && t - S.boltT < 0.25) {
        bolt.lineStyle(3, 0xffffff, 1 - (t - S.boltT) * 4);
        var bx = S.boltX, by = 0; bolt.beginPath(); bolt.moveTo(bx, by);
        for (var k = 0; k < 9; k++) { bx += (Math.random() - 0.5) * 60; by += 40; bolt.lineTo(bx, by); }
        bolt.strokePath();
      }
    });
    S.particles('rain', { x: { min: -100, max: W + 200 }, y: -30, speedY: { min: 900, max: 1200 }, speedX: -200, lifespan: 900, quantity: 2, frequency: 22, alpha: 0.35, tint: 0xb0a0ff, rotate: 11 });
    S.particles('bat', { x: W + 40, y: { min: 60, max: 300 }, speedX: { min: -260, max: -140 }, speedY: { min: -30, max: 30 }, lifespan: 9000, quantity: 1, frequency: 1600, scale: { min: 0.6, max: 1.1 }, tint: 0x0a0410 }, 2.5);
  };

  // 8. Legendary arena
  BUILD.arena = function (S, r) {
    var g = S.g('sky');
    grad(g, -100, 0, W + 200, FLOOR_TOP, [0x080c26, 0x1c2660, 0x4a3a8a, 0xa0609a]);
    var spots = S.g('sky'); spots.setBlendMode('ADD');
    var far = S.g('far');
    // colosseum stands
    far.fillStyle(0x2a2440, 1); far.fillRect(-120, 200, W + 240, FLOOR_TOP - 200);
    for (var t2 = 0; t2 < 6; t2++) { far.fillStyle(t2 % 2 ? 0x342c50 : 0x2a2444, 1); far.fillRect(-120, 230 + t2 * 58, W + 240, 30); }
    far.fillStyle(0x1a1630, 1);
    for (var i = 0; i < 16; i++) { var ax = -100 + i * 96; far.fillRect(ax, 170, 14, 60); far.beginPath(); far.arc(ax + 48, 200, 34, Math.PI, 0); far.lineStyle(10, 0x1a1630, 1); far.strokePath(); }
    var crowd = S.g('far'), people = [];
    var crowdN = Math.round(340 * S.q);
    for (i = 0; i < crowdN; i++) people.push([r() * (W + 240) - 120, 240 + Math.floor(r() * 6) * 58 + r() * 14, [0xff5a5a, 0x5ab0ff, 0xffd23a, 0xffffff, 0x9a5aff, 0x5aff9a][Math.floor(r() * 6)], r() * 6]);
    function drawCrowd(t) {
      crowd.clear();
      for (var k = 0; k < people.length; k++) {
        var p = people[k], b = Math.max(0, Math.sin(t * 6 + p[3])) * 4 * (S.hype || 1);
        crowd.fillStyle(p[2], 0.75); crowd.fillCircle(p[0], p[1] - b, 4); crowd.fillRect(p[0] - 4, p[1] - b + 3, 8, 8);
      }
    }
    drawCrowd(0);
    var fr = 0; S.anim(function (t) { fr++; if (fr % (S.q < 0.5 ? 4 : 2) === 0) drawCrowd(t); S.hype = Math.max(1, (S.hype || 1) - 0.01); });
    S.anim(function (t) {
      spots.clear();
      for (var k = 0; k < 4; k++) {
        var base = 120 + k * 340, ang = Math.sin(t * 0.5 + k * 1.7) * 0.5;
        spots.fillStyle(k % 2 ? 0xffe0a0 : 0xa0d0ff, 0.09);
        var tx = base + Math.sin(ang) * 700, ty = 720;
        poly(spots, [base, -20, tx - 120, ty, tx + 120, ty]);
      }
    });
    var mid = S.g('mid');
    var banners = [];
    [150, 420, 860, 1130].forEach(function (x, k) {
      var c = S.s.add.container(x, 150); S.layer('mid').add(c);
      var bg = S.s.add.graphics();
      var col = [0xc81e3a, 0x1e5ac8, 0xd4a017, 0x7a1ec8][k];
      bg.fillStyle(0x111111, 1); bg.fillRect(-40, -4, 80, 6);
      bg.fillStyle(col, 1); poly(bg, [-34, 0, 34, 0, 34, 120, 0, 140, -34, 120]);
      bg.fillStyle(0xffd23a, 1); AB.drawStar(bg, 0, 56, 18, 8, 0xffd23a);
      c.add(bg); banners.push(c);
    });
    S.anim(function (t) { banners.forEach(function (b, k) { b.rotation = Math.sin(t * 1.3 + k) * 0.03; b.scaleX = 1 + Math.sin(t * 2.1 + k) * 0.04; }); });
    floor(S, 0xd8c8a8, 0x9a8460, 0x6a5430, { dust: 0xe8d8b8, debris: 0xb8a078, lineAlpha: 0.3 });
    var fl = S.g('floor');
    fl.lineStyle(5, 0xd4a017, 0.8); fl.strokeEllipse(W / 2, 664, 560, 80);
    fl.lineStyle(3, 0x8a6a10, 0.7); fl.strokeEllipse(W / 2, 664, 460, 62);
    fl.fillStyle(0xd4a017, 0.5); AB.drawStar(fl, W / 2, 664, 36, 14, 0xe8b830);
    S.particles('confetti', { x: { min: 0, max: W }, y: -20, speedY: { min: 60, max: 160 }, speedX: { min: -40, max: 40 }, lifespan: 7000, quantity: 1, frequency: 220, rotate: { start: 0, end: 900 }, tint: [0xff5a5a, 0x5ab0ff, 0xffd23a, 0x5aff9a, 0xff5af0] });
    S.onImpact = function (x, y, p) { S.hype = Math.min(3, (S.hype || 1) + p * 0.4); };
  };

  AB.Stage = Stage;
  AB.stageGrad = grad;
})(window.AB);
