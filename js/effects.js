/* Visual effects: generated textures, particles, sparks, explosions, shockwaves, screen shake, slow motion */
(function (AB) {
  // ---------- textures generated at boot (no external images) ----------
  AB.makeTextures = function (scene) {
    var T = scene.textures;
    function canvas(key, w, h, fn) {
      if (T.exists(key)) return;
      var c = T.createCanvas(key, w, h), ctx = c.getContext();
      fn(ctx, w, h); c.refresh();
    }
    canvas('glow', 64, 64, function (c, w, h) {
      var g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.75)');
      g.addColorStop(0.6, 'rgba(255,255,255,0.18)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    });
    canvas('smoke', 64, 64, function (c, w, h) {
      var g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(0.7, 'rgba(255,255,255,0.2)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    });
    canvas('dot', 8, 8, function (c) { c.fillStyle = '#fff'; c.beginPath(); c.arc(4, 4, 4, 0, 7); c.fill(); });
    canvas('spark', 40, 8, function (c, w, h) {
      var g = c.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.7, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0.2)');
      c.fillStyle = g; c.beginPath(); c.moveTo(0, 4); c.lineTo(30, 0); c.lineTo(40, 4); c.lineTo(30, 8); c.closePath(); c.fill();
    });
    canvas('star4', 32, 32, function (c) {
      c.fillStyle = '#fff'; c.beginPath();
      c.moveTo(16, 0); c.lineTo(19, 13); c.lineTo(32, 16); c.lineTo(19, 19); c.lineTo(16, 32); c.lineTo(13, 19); c.lineTo(0, 16); c.lineTo(13, 13); c.closePath(); c.fill();
    });
    canvas('ring', 128, 128, function (c) {
      c.strokeStyle = 'rgba(255,255,255,1)'; c.lineWidth = 7; c.beginPath(); c.arc(64, 64, 58, 0, 7); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 14; c.beginPath(); c.arc(64, 64, 52, 0, 7); c.stroke();
    });
    canvas('flake', 14, 14, function (c) {
      c.strokeStyle = '#fff'; c.lineWidth = 1.6;
      for (var i = 0; i < 3; i++) { var a = i * Math.PI / 3; c.beginPath(); c.moveTo(7 + Math.cos(a) * 6, 7 + Math.sin(a) * 6); c.lineTo(7 - Math.cos(a) * 6, 7 - Math.sin(a) * 6); c.stroke(); }
    });
    canvas('petal', 12, 8, function (c) { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(6, 4, 6, 3, 0, 0, 7); c.fill(); });
    canvas('rain', 3, 22, function (c) { var g = c.createLinearGradient(0, 0, 0, 22); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,0.9)'); c.fillStyle = g; c.fillRect(0, 0, 3, 22); });
    canvas('confetti', 10, 5, function (c) { c.fillStyle = '#fff'; c.fillRect(0, 0, 10, 5); });
    canvas('shard', 26, 10, function (c) { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, 5); c.lineTo(8, 0); c.lineTo(26, 5); c.lineTo(8, 10); c.closePath(); c.fill(); });
    canvas('rock', 10, 10, function (c) { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(2, 0); c.lineTo(10, 3); c.lineTo(8, 10); c.lineTo(0, 7); c.closePath(); c.fill(); });
    canvas('bat', 34, 16, function (c) {
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(17, 6); c.quadraticCurveTo(10, -2, 0, 4); c.quadraticCurveTo(6, 6, 5, 11);
      c.quadraticCurveTo(11, 8, 14, 12); c.lineTo(17, 9); c.lineTo(20, 12); c.quadraticCurveTo(23, 8, 29, 11); c.quadraticCurveTo(28, 6, 34, 4); c.quadraticCurveTo(24, -2, 17, 6); c.fill();
    });
  };

  // ---------- FX manager ----------
  function FX(scene) {
    this.s = scene;
    var q = AB.Save.data.settings.quality;
    this.q = q === 'low' ? 0.35 : q === 'medium' ? 0.65 : 1;
    this.em = {};
    this.depth = 50;
  }
  FX.prototype.emitter = function (key, tex, cfg) {
    if (this.em[key]) return this.em[key];
    var self = this;
    cfg.emitting = false;
    if (cfg.tint === 'dyn') { cfg.tint = { onEmit: function () { return self.em[key]._tint || 0xffffff; } }; }
    var e = this.s.add.particles(0, 0, tex, cfg);
    e.setDepth(cfg.depth || this.depth);
    this.em[key] = e;
    return e;
  };
  FX.prototype.burst = function (key, x, y, n, tint) {
    var e = this.em[key]; if (!e) return;
    e._tint = tint;
    n = Math.max(1, Math.round(n * this.q));
    e.explode(n, x, y);
  };
  FX.prototype.init = function () {
    this.emitter('spark', 'spark', { speed: { min: 260, max: 760 }, lifespan: { min: 160, max: 340 }, scale: { start: 0.9, end: 0.1 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD', tint: 'dyn', angle: { min: 0, max: 360 }, depth: 60,
      rotate: { onEmit: function (p) { return Math.atan2(p.velocityY, p.velocityX) * 57.2958; } } });
    this.emitter('glow', 'glow', { speed: { min: 60, max: 380 }, lifespan: { min: 300, max: 700 }, scale: { start: 0.9, end: 0 }, alpha: { start: 0.9, end: 0 }, blendMode: 'ADD', tint: 'dyn', depth: 58 });
    this.emitter('bigglow', 'glow', { speed: { min: 120, max: 620 }, lifespan: { min: 400, max: 1000 }, scale: { start: 2.0, end: 0 }, alpha: { start: 0.9, end: 0 }, blendMode: 'ADD', tint: 'dyn', depth: 58 });
    this.emitter('smoke', 'smoke', { speed: { min: 20, max: 140 }, lifespan: { min: 600, max: 1300 }, scale: { start: 0.8, end: 2.2 }, alpha: { start: 0.45, end: 0 }, tint: 'dyn', gravityY: -40, depth: 45 });
    this.emitter('dust', 'smoke', { speedX: { min: -160, max: 160 }, speedY: { min: -60, max: -5 }, lifespan: { min: 300, max: 700 }, scale: { start: 0.4, end: 1.3 }, alpha: { start: 0.5, end: 0 }, tint: 'dyn', depth: 46 });
    this.emitter('debris', 'rock', { speedX: { min: -320, max: 320 }, speedY: { min: -520, max: -160 }, gravityY: 1300, lifespan: { min: 600, max: 1100 }, scale: { start: 1.2, end: 0.6 }, rotate: { min: 0, max: 360 }, tint: 'dyn', depth: 47 });
    this.emitter('star', 'star4', { speed: { min: 40, max: 260 }, lifespan: { min: 300, max: 700 }, scale: { start: 0.8, end: 0 }, rotate: { min: 0, max: 90 }, blendMode: 'ADD', tint: 'dyn', depth: 61 });
    this.emitter('shard', 'shard', { speed: { min: 200, max: 600 }, angle: { min: 0, max: 360 }, gravityY: 900, lifespan: { min: 400, max: 800 }, scale: { start: 1, end: 0.4 }, rotate: { min: 0, max: 360 }, tint: 'dyn', depth: 59 });
    this.emitter('aura', 'glow', { speedY: { min: -280, max: -90 }, speedX: { min: -35, max: 35 }, lifespan: { min: 300, max: 600 }, scale: { start: 0.65, end: 0 }, alpha: { start: 0.75, end: 0 }, blendMode: 'ADD', tint: 'dyn', depth: 19 });
    this.emitter('trail', 'glow', { speed: { min: 0, max: 40 }, lifespan: { min: 180, max: 380 }, scale: { start: 0.7, end: 0 }, alpha: { start: 0.8, end: 0 }, blendMode: 'ADD', tint: 'dyn', depth: 40 });
  };

  FX.prototype.ring = function (x, y, color, scale, dur, depth) {
    var r = this.s.add.image(x, y, 'ring').setBlendMode('ADD').setTint(color).setScale(0.1).setDepth(depth || 57);
    this.s.tweens.add({ targets: r, scale: scale || 1.2, alpha: 0, duration: dur || 320, ease: 'Cubic.out', onComplete: function () { r.destroy(); } });
  };
  FX.prototype.flashGlow = function (x, y, color, scale, dur) {
    var r = this.s.add.image(x, y, 'glow').setBlendMode('ADD').setTint(color).setScale(scale * 0.5).setDepth(56);
    this.s.tweens.add({ targets: r, scale: scale, alpha: 0, duration: dur || 260, ease: 'Quad.out', onComplete: function () { r.destroy(); } });
  };
  FX.prototype.starburst = function (x, y, color, size) {
    var g = this.s.add.graphics().setDepth(62).setBlendMode('ADD');
    g.fillStyle(color, 1);
    var n = 10, pts = [];
    for (var i = 0; i < n * 2; i++) { var a = i / (n * 2) * Math.PI * 2 + Math.random() * .2, r = i % 2 ? size * 0.28 : size * (0.75 + Math.random() * 0.5); pts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r }); }
    g.fillPoints(pts, true);
    g.fillStyle(0xffffff, 1); g.fillCircle(0, 0, size * 0.22);
    g.x = x; g.y = y; g.rotation = Math.random() * 3;
    this.s.tweens.add({ targets: g, scale: 1.5, alpha: 0, duration: 180, onComplete: function () { g.destroy(); } });
  };

  FX.prototype.hit = function (x, y, color, power) {
    power = power || 1;
    this.starburst(x, y, AB.col.lighten(color, 0.4), 26 + power * 14);
    this.burst('spark', x, y, 6 + power * 6, color);
    this.burst('glow', x, y, 3 + power * 3, color);
    if (power >= 2) this.ring(x, y, color, 0.6 + power * 0.25, 280);
  };
  FX.prototype.block = function (x, y) {
    this.ring(x, y, 0x9fd8ff, 0.55, 200);
    this.burst('spark', x, y, 6, 0xbfe8ff);
  };
  FX.prototype.explosion = function (x, y, color, size) {
    size = size || 1;
    this.flashGlow(x, y, AB.col.lighten(color, 0.5), 3 + size * 3, 380);
    this.ring(x, y, color, 1 + size * 1.2, 420);
    this.burst('bigglow', x, y, 10 + size * 10, color);
    this.burst('spark', x, y, 14 + size * 10, AB.col.lighten(color, 0.3));
    this.burst('smoke', x, y, 4 + size * 5, AB.col.darken(color, 0.4));
    if (this.s.stage) this.s.stage.light(x, y, color, size);
  };
  FX.prototype.dust = function (x, y, n, tint) { this.burst('dust', x, y, n || 6, tint || 0xc8b8a8); };
  FX.prototype.trail = function (x, y, color) { this.burst('trail', x, y, 1, color); };

  // Ghost copy of a fighter (dash / teleport after-images)
  FX.prototype.afterimage = function (f, color) {
    if (this.q < 0.5) return;
    var g = this.s.add.graphics().setDepth(f.container.depth - 1).setAlpha(0.45);
    g.x = f.container.x; g.y = f.container.y; g.scaleX = f.container.scaleX; g.scaleY = f.container.scaleY; g.rotation = f.body.rotation;
    AB.drawFighter(g, f.ch, f.pose, { costume: f.costume, tl: f.tlevel, time: f.time, flash: true, ground: f.onGround });
    g.setBlendMode('ADD');
    this.s.tweens.add({ targets: g, alpha: 0, duration: 260, onComplete: function () { g.destroy(); } });
  };

  FX.prototype.text = function (x, y, str, color, size, dur) {
    var t = this.s.add.text(x, y, str, AB.style(size || 34, color || '#fff', { fontStyle: 'bold' })).setOrigin(0.5).setDepth(90);
    t.setScale(0.4);
    this.s.tweens.add({ targets: t, scale: 1, duration: 140, ease: 'Back.out' });
    this.s.tweens.add({ targets: t, y: y - 50, alpha: 0, delay: dur || 500, duration: 400, onComplete: function () { t.destroy(); } });
    return t;
  };

  AB.FX = FX;
})(window.AB);
