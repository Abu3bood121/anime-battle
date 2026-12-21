/* Shared UI: anime-style buttons, keyboard/gamepad/touch menus, animated backgrounds, toasts */
(function (AB) {
  var UI = {};
  var W = AB.W, H = AB.H;

  function para(g, x, y, w, h, sk) {
    g.beginPath(); g.moveTo(x - w / 2 + sk, y - h / 2); g.lineTo(x + w / 2 + sk, y - h / 2); g.lineTo(x + w / 2 - sk, y + h / 2); g.lineTo(x - w / 2 - sk, y + h / 2); g.closePath();
  }
  UI.para = para;

  UI.button = function (scene, x, y, w, h, label, cb, opts) {
    opts = opts || {};
    var c = scene.add.container(x, y).setDepth(opts.depth || 40);
    var g = scene.add.graphics();
    var t = scene.add.text(0, 0, label, AB.style(opts.size || 26, '#ffffff', { fontStyle: 'bold' })).setOrigin(0.5);
    c.add([g, t]);
    var b = { c: c, g: g, t: t, w: w, h: h, cb: cb, focused: false, disabled: !!opts.disabled, accent: opts.accent || 0xffb02a, sub: null };
    if (opts.sub) { b.sub = scene.add.text(0, h / 2 - 12, opts.sub, AB.style(14, '#c8c8e0')).setOrigin(0.5); c.add(b.sub); t.y = -6; }
    b.draw = function () {
      g.clear();
      var f = b.focused, a = b.accent;
      if (f) { g.fillStyle(a, 0.25); para(g, 0, 0, w + 16, h + 10, 12); g.fillPath(); }
      g.fillStyle(b.disabled ? 0x1a1a24 : (f ? 0x2a1840 : 0x12121e), 0.88); para(g, 0, 0, w, h, 10); g.fillPath();
      g.lineStyle(f ? 3 : 2, b.disabled ? 0x44445a : (f ? a : 0x6a6a9a), 1); para(g, 0, 0, w, h, 10); g.strokePath();
      if (f) { g.fillStyle(a, 1); para(g, -w / 2 + 6, 0, 8, h - 8, 6); g.fillPath(); para(g, w / 2 - 6, 0, 8, h - 8, 6); g.fillPath(); }
      t.setColor(b.disabled ? '#77778a' : (f ? '#ffffff' : '#dcdcf0'));
      c.setScale(f ? 1.05 : 1);
    };
    b.setFocus = function (v) { b.focused = v; b.draw(); };
    b.setLabel = function (s) { t.setText(s); };
    b.destroy = function () { c.destroy(); };
    var zone = scene.add.zone(0, 0, w + 20, h + 6).setInteractive({ useHandCursor: true });
    c.add(zone);
    zone.on('pointerover', function () { if (b.menu) b.menu.focus(b.menu.items.indexOf(b)); else b.setFocus(true); });
    zone.on('pointerout', function () { if (!b.menu) b.setFocus(false); });
    zone.on('pointerdown', function () { if (b.disabled) { AB.Audio.play('menu_back'); return; } AB.Audio.resume(); AB.Audio.play('menu_select'); if (b.cb) b.cb(b); });
    b.draw();
    return b;
  };

  // Keyboard / gamepad navigable list or grid of buttons
  function Menu(scene, items, opts) {
    opts = opts || {};
    this.s = scene; this.items = items; this.cols = opts.cols || 1; this.idx = opts.start || 0; this.onBack = opts.onBack;
    this.onLeft = opts.onLeft; this.onRight = opts.onRight; this.onFocus = opts.onFocus;
    this.input = new AB.MenuInput(); this.enabled = true;
    var self = this;
    items.forEach(function (b) { b.menu = self; });
    this.input.poll(0);
    this.focus(this.idx, true);
  }
  Menu.prototype.focus = function (i, silent) {
    if (i < 0 || i >= this.items.length) return;
    if (this.items[this.idx]) this.items[this.idx].setFocus(false);
    this.idx = i; this.items[i].setFocus(true);
    if (!silent) AB.Audio.play('menu_move');
    if (this.onFocus) this.onFocus(i, this.items[i]);
  };
  Menu.prototype.update = function (dt) {
    if (!this.enabled) return;
    var i = this.input.poll(dt), n = this.items.length, c = this.cols;
    if (i.up) this.focus((this.idx - c + n) % n);
    if (i.down) this.focus((this.idx + c) % n);
    if (i.left) { if (this.onLeft) this.onLeft(this.items[this.idx], this.idx); else if (c > 1) this.focus((this.idx - 1 + n) % n); }
    if (i.right) { if (this.onRight) this.onRight(this.items[this.idx], this.idx); else if (c > 1) this.focus((this.idx + 1) % n); }
    if (i.ok) {
      var b = this.items[this.idx];
      if (b.disabled) AB.Audio.play('menu_back');
      else { AB.Audio.play('menu_select'); if (b.cb) b.cb(b); }
    }
    if (i.back && this.onBack) { AB.Audio.play('menu_back'); this.onBack(); }
    return i;
  };
  UI.Menu = Menu;

  // Animated background used by menus
  UI.background = function (scene, opts) {
    opts = opts || {};
    var g = scene.add.graphics().setDepth(0);
    AB.stageGrad(g, 0, 0, W, H, opts.colors || [0x080414, 0x1a0c38, 0x3a1048, 0x0a0414], 30);
    var rays = scene.add.graphics().setDepth(1).setBlendMode('ADD');
    rays.x = opts.cx || W / 2; rays.y = opts.cy || H * 0.42;
    var col = opts.ray || 0xff7a2a;
    for (var i = 0; i < 18; i++) {
      var a = i / 18 * Math.PI * 2;
      rays.fillStyle(i % 2 ? col : 0x7a4aff, 0.05);
      rays.fillTriangle(0, 0, Math.cos(a) * 1400, Math.sin(a) * 1400, Math.cos(a + 0.12) * 1400, Math.sin(a + 0.12) * 1400);
    }
    scene.tweens.add({ targets: rays, rotation: Math.PI * 2, duration: 60000, repeat: -1 });
    var em = scene.add.particles(0, 0, 'glow', {
      x: { min: 0, max: W }, y: H + 20, speedY: { min: -120, max: -40 }, speedX: { min: -20, max: 20 }, lifespan: 7000,
      scale: { start: 0.35, end: 0 }, alpha: { start: 0.8, end: 0 }, frequency: 90, blendMode: 'ADD', tint: [0xff7a2a, 0x7a4aff, 0x66e0ff, 0xff5ef0]
    }).setDepth(2);
    // speed streaks
    var st = scene.add.graphics().setDepth(2).setBlendMode('ADD');
    var streaks = [];
    for (i = 0; i < 14; i++) streaks.push({ x: Math.random() * W, y: Math.random() * H, l: 80 + Math.random() * 200, v: 500 + Math.random() * 900 });
    scene.events.on('update', function (t, d) {
      if (!st.active) return;
      st.clear(); st.lineStyle(2, 0xffffff, 0.07);
      streaks.forEach(function (s) { s.x -= s.v * d / 1000; if (s.x < -300) { s.x = W + 50; s.y = Math.random() * H; } st.lineBetween(s.x, s.y, s.x + s.l, s.y); });
    });
    return { g: g, rays: rays, em: em };
  };

  UI.title = function (scene, text, y, size) {
    var t = scene.add.text(W / 2, y || 60, text, AB.style(size || 46, '#ffffff', { fontStyle: 'bold', strokeThickness: 8 })).setOrigin(0.5).setDepth(30);
    t.setShadow(0, 4, '#ff6a1a', 12, true, true);
    return t;
  };

  UI.logo = function (scene, x, y, scale) {
    var c = scene.add.container(x, y).setDepth(30).setScale(scale || 1);
    var t1 = scene.add.text(0, -36, 'ANIME BATTLE', { fontFamily: 'Impact, "Arial Black", ' + AB.FONT, fontSize: '92px', color: '#ffffff', stroke: '#1a0a2a', strokeThickness: 12, fontStyle: 'italic' }).setOrigin(0.5);
    t1.setShadow(4, 6, '#ff5a10', 0, true, true);
    var t2 = scene.add.text(0, 48, 'قوة الأساطير', { fontFamily: AB.FONT, fontSize: '50px', color: '#ffd23a', stroke: '#2a0a10', strokeThickness: 10, fontStyle: 'bold', rtl: true }).setOrigin(0.5);
    t2.setShadow(0, 0, '#ff7a2a', 18, true, true);
    var t3 = scene.add.text(0, 92, 'POWER OF LEGENDS', { fontFamily: AB.FONT, fontSize: '18px', color: '#c8b0ff', letterSpacing: 8 }).setOrigin(0.5);
    c.add([t1, t2, t3]);
    return c;
  };

  // Draws a mini stat bar
  UI.statBar = function (g, x, y, w, v, col) {
    g.fillStyle(0x000000, 0.5); g.fillRect(x, y, w, 10);
    g.fillStyle(col, 1); g.fillRect(x, y, w * Math.min(1, v), 10);
    g.lineStyle(1, 0xffffff, 0.4); g.strokeRect(x, y, w, 10);
  };

  // DOM toast (works across scenes)
  UI.toast = function (text, sub, color) {
    var el = document.getElementById('toast');
    if (!el) return;
    var d = document.createElement('div');
    d.className = 'toast-item';
    d.style.borderColor = color || '#ffd23a';
    d.innerHTML = '<b>' + text + '</b>' + (sub ? '<span>' + sub + '</span>' : '');
    d.dir = AB.isRTL() ? 'rtl' : 'ltr';
    el.appendChild(d);
    setTimeout(function () { d.classList.add('out'); }, 2800);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 3400);
  };
  AB.onAchievement = function (id) {
    var a = AB.ACHIEVEMENTS.filter(function (x) { return x.id === id; })[0];
    if (!a) return;
    AB.Audio.play('achievement');
    UI.toast('★ ' + AB.tr(a.name), AB.tr(a.desc));
  };

  // Fade transition helper
  UI.go = function (scene, key, data) {
    if (scene._leaving) return;
    scene._leaving = true;
    scene.cameras.main.fadeOut(220, 0, 0, 0);
    scene.time.delayedCall(230, function () { scene.scene.start(key, data); });
  };
  UI.fadeIn = function (scene) { scene._leaving = false; scene.cameras.main.fadeIn(260, 0, 0, 0); };

  UI.credit = function (scene, x, y, size, ox) {
    var t = scene.add.text(x, y, AB.t('developer') + ': ' + AB.DEVELOPER, AB.style(size || 16, '#ffd23a', { fontStyle: 'bold' })).setOrigin(ox === undefined ? 0.5 : ox, 0.5).setDepth(45);
    t.setShadow(0, 0, '#ff7a2a', 8, true, true);
    return t;
  };

  UI.coins = function (scene, x, y) {
    var t = scene.add.text(x, y, '◆ ' + AB.Save.data.coins, AB.style(24, '#ffd23a', { fontStyle: 'bold' })).setOrigin(1, 0.5).setDepth(40);
    return t;
  };

  AB.UI = UI;
})(window.AB);
