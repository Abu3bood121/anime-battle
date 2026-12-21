/* Input: keyboard (remappable), gamepads, on-screen touch controls, merged per player */
(function (AB) {
  var ACTIONS = ['left', 'right', 'up', 'down', 'punch', 'kick', 'special', 'block', 'dash', 'charge', 'transform', 'ultimate'];
  AB.ACTIONS = ACTIONS;

  // ---- global key state (raw DOM, works with any keyCode) ----
  var keys = {}, downAt = {};
  window.addEventListener('keydown', function (e) {
    if (!keys[e.keyCode]) downAt[e.keyCode] = performance.now();
    keys[e.keyCode] = true;
    if ([32, 37, 38, 39, 40, 191, 222].indexOf(e.keyCode) >= 0 && e.target === document.body) e.preventDefault();
  });
  window.addEventListener('keyup', function (e) { keys[e.keyCode] = false; });
  window.addEventListener('blur', function () { keys = {}; });
  // a quick tap (released before the next frame) still counts as held for ~70ms
  AB.keyDown = function (code) { return !!keys[code] || (downAt[code] !== undefined && performance.now() - downAt[code] < 70); };
  var K = AB.keyDown;

  function blank() { var o = {}; ACTIONS.forEach(function (a) { o[a] = false; }); return o; }

  // Base controller with edge detection
  function Controller() { this.held = blank(); this.prev = blank(); this.pressed = blank(); this.presses = 0; }
  Controller.prototype.finish = function () {
    for (var i = 0; i < ACTIONS.length; i++) {
      var a = ACTIONS[i];
      this.pressed[a] = this.held[a] && !this.prev[a];
      if (this.pressed[a] && (a === 'punch' || a === 'kick' || a === 'special')) this.presses++;
      this.prev[a] = this.held[a];
    }
  };
  Controller.prototype.update = function () { this.finish(); };
  AB.Controller = Controller;

  // ---- Keyboard ----
  function readKeyboard(out, player) {
    var map = AB.Save.data.settings.keys[player];
    for (var a in map) if (K(map[a])) out[a] = true;
    if (player === 'p2') for (var b in AB.P2_NUMPAD) if (K(AB.P2_NUMPAD[b])) out[b] = true;
  }

  // ---- Gamepad (standard mapping) ----
  function readPad(out, index) {
    var pads = navigator.getGamepads ? navigator.getGamepads() : [];
    var p = pads && pads[index];
    if (!p || !p.connected) return false;
    var B = function (i) { return p.buttons[i] && p.buttons[i].pressed; };
    var ax = p.axes[0] || 0, ay = p.axes[1] || 0;
    if (ax < -0.4 || B(14)) out.left = true;
    if (ax > 0.4 || B(15)) out.right = true;
    if (ay < -0.5 || B(12) || B(0)) out.up = true;
    if (ay > 0.5 || B(13)) out.down = true;
    if (B(2)) out.punch = true;
    if (B(3)) out.kick = true;
    if (B(1)) out.special = true;
    if (B(4)) out.block = true;
    if (B(5)) out.dash = true;
    if (B(6)) out.charge = true;
    if (B(7)) out.ultimate = true;
    if (B(8) || B(10) || B(11)) out.transform = true;
    return true;
  }
  AB.padPressedAny = function () {
    var pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (var i = 0; i < pads.length; i++) { var p = pads[i]; if (p && p.buttons) for (var j = 0; j < p.buttons.length; j++) if (p.buttons[j].pressed) return true; }
    return false;
  };

  // ---- Human controller: keyboard + pad + touch ----
  function HumanController(player, padIndex, touch) {
    Controller.call(this);
    this.player = player; this.padIndex = padIndex; this.touch = touch || null;
  }
  HumanController.prototype = Object.create(Controller.prototype);
  HumanController.prototype.update = function () {
    var h = blank();
    readKeyboard(h, this.player);
    // single-player on a computer: arrow keys also move player 1
    if (this.arrows) { if (K(37)) h.left = true; if (K(39)) h.right = true; if (K(38)) h.up = true; if (K(40)) h.down = true; }
    readPad(h, this.padIndex);
    if (this.touch) this.touch.read(h);
    this.held = h;
    this.finish();
  };
  AB.HumanController = HumanController;

  // ---- Menu navigation helper (keyboard + all pads) ----
  function MenuInput() { this.prev = {}; this.rep = {}; }
  MenuInput.prototype.poll = function (dt) {
    var s = { up: false, down: false, left: false, right: false, ok: false, back: false, alt: false };
    if (K(38) || K(87)) s.up = true;
    if (K(40) || K(83)) s.down = true;
    if (K(37) || K(65)) s.left = true;
    if (K(39) || K(68)) s.right = true;
    if (K(13) || K(32) || K(74)) s.ok = true;
    if (K(27) || K(75)) s.back = true;
    if (K(76)) s.alt = true;
    var pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (var i = 0; i < pads.length; i++) {
      var p = pads[i]; if (!p || !p.connected) continue;
      var B = function (k) { return p.buttons[k] && p.buttons[k].pressed; };
      if ((p.axes[1] || 0) < -0.5 || B(12)) s.up = true;
      if ((p.axes[1] || 0) > 0.5 || B(13)) s.down = true;
      if ((p.axes[0] || 0) < -0.5 || B(14)) s.left = true;
      if ((p.axes[0] || 0) > 0.5 || B(15)) s.right = true;
      if (B(0) || B(9)) s.ok = true;
      if (B(1)) s.back = true;
      if (B(2) || B(3)) s.alt = true;
    }
    var out = {};
    for (var k in s) {
      var was = this.prev[k];
      out[k] = s[k] && !was;
      if (s[k] && was && (k === 'up' || k === 'down' || k === 'left' || k === 'right')) {
        this.rep[k] = (this.rep[k] || 0) + dt;
        if (this.rep[k] > 0.38) { out[k] = true; this.rep[k] = 0.3; }
      } else this.rep[k] = 0;
      this.prev[k] = s[k];
    }
    return out;
  };
  AB.MenuInput = MenuInput;

  // ---- Touch controls (virtual stick + buttons) ----
  AB.wantTouch = function () {
    var s = AB.Save.data.settings.touch;
    if (s === 'on') return true;
    if (s === 'off') return false;
    return ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  };

  function TouchControls(scene) {
    this.s = scene; this.state = blank(); this.stick = { id: null, ox: 0, oy: 0, x: 0, y: 0 };
    this.buttons = [];
    var d = 95;
    this.base = scene.add.circle(150, 590, 82, 0xffffff, 0.08).setStrokeStyle(3, 0xffffff, 0.35).setDepth(d).setScrollFactor(0);
    this.knob = scene.add.circle(150, 590, 36, 0xffffff, 0.3).setDepth(d + 1).setScrollFactor(0);
    var self = this;
    var ar = AB.lang() === 'ar';
    // [action, x, y, radius, symbol, color, Arabic name, English name]
    var defs = [
      ['punch', 1050, 610, 50, 'P', 0xff6a5a, 'لكمة', 'Punch'], ['kick', 1162, 556, 50, 'K', 0x5ab0ff, 'ركلة', 'Kick'], ['special', 1218, 664, 42, 'SP', 0xffd23a, 'خاص', 'Special'],
      ['up', 1102, 692, 36, '▲', 0xffffff, 'قفز', 'Jump'], ['block', 942, 662, 42, 'B', 0x9affd0, 'صد', 'Block'], ['dash', 954, 554, 38, 'D', 0xffffff, 'اندفاع', 'Dash'],
      ['charge', 1040, 494, 37, 'CH', 0x66e0ff, 'شحن', 'Charge'], ['transform', 1218, 438, 37, 'TR', 0xffb0ff, 'تحوّل', 'Transform'], ['ultimate', 1132, 432, 40, 'ULT', 0xff5ef0, 'نهائية', 'Ultimate']
    ];
    defs.forEach(function (b) {
      var c = scene.add.circle(b[1], b[2], b[3], b[5], 0.25).setStrokeStyle(3, b[5], 0.8).setDepth(d).setScrollFactor(0);
      var name = ar ? b[6] : b[7];
      var fs = Math.round(b[3] * (name.length > 6 ? 0.36 : name.length > 4 ? 0.42 : 0.5));
      var t = scene.add.text(b[1], b[2] - b[3] * 0.16, name, { fontFamily: AB.FONT, fontSize: fs + 'px', color: '#fff', fontStyle: 'bold', stroke: '#000', strokeThickness: 3, rtl: ar }).setOrigin(0.5).setDepth(d + 1).setScrollFactor(0);
      var sym = scene.add.text(b[1], b[2] + b[3] * 0.4, b[4], { fontFamily: AB.FONT, fontSize: Math.round(b[3] * 0.3) + 'px', color: '#ffffff', stroke: '#000', strokeThickness: 2 }).setOrigin(0.5).setDepth(d + 1).setScrollFactor(0).setAlpha(0.85);
      self.buttons.push({ a: b[0], x: b[1], y: b[2], r: b[3] + 8, c: c, t: t, sym: sym, ids: {} });
    });
    this.stickLbl = scene.add.text(150, 590, ar ? 'تحريك' : 'Move', { fontFamily: AB.FONT, fontSize: '18px', color: '#fff', fontStyle: 'bold', stroke: '#000', strokeThickness: 3, rtl: ar }).setOrigin(0.5).setDepth(d + 2).setScrollFactor(0);
    this.pause = scene.add.text(640, 124, '❚❚ ' + (ar ? 'إيقاف' : 'Pause'), { fontFamily: AB.FONT, fontSize: '22px', color: '#fff', stroke: '#000', strokeThickness: 3, rtl: ar }).setOrigin(0.5).setDepth(d + 1).setScrollFactor(0);
    var pz = scene.add.zone(640, 124, 110, 70).setInteractive().setDepth(d + 2);
    pz.on('pointerdown', function () { if (scene.fight && scene.fight.togglePause) scene.fight.togglePause(); });
    this.pauseZone = pz;
    this.pointers = {};
    scene.input.addPointer(4);
    scene.input.on('pointerdown', this.onDown, this);
    scene.input.on('pointermove', this.onMove, this);
    scene.input.on('pointerup', this.onUp, this);
    scene.input.on('pointerupoutside', this.onUp, this);
  }
  TouchControls.prototype.onDown = function (p) {
    if (p.x < 520 && p.y > 300) { this.stick.id = p.id; this.stick.ox = p.x; this.stick.oy = p.y; this.base.setPosition(p.x, p.y); this.onMove(p); return; }
    this.pointers[p.id] = { x: p.x, y: p.y };
  };
  TouchControls.prototype.onMove = function (p) {
    if (p.id === this.stick.id && p.isDown) {
      var dx = p.x - this.stick.ox, dy = p.y - this.stick.oy, L = Math.sqrt(dx * dx + dy * dy), m = 70;
      if (L > m) { dx = dx / L * m; dy = dy / L * m; }
      this.stick.x = dx; this.stick.y = dy;
      this.knob.setPosition(this.stick.ox + dx, this.stick.oy + dy);
      this.stickLbl.setPosition(this.knob.x, this.knob.y);
    } else if (this.pointers[p.id]) { this.pointers[p.id].x = p.x; this.pointers[p.id].y = p.y; }
  };
  TouchControls.prototype.onUp = function (p) {
    if (p.id === this.stick.id) { this.stick.id = null; this.stick.x = this.stick.y = 0; this.knob.setPosition(this.base.x, this.base.y); this.stickLbl.setPosition(this.base.x, this.base.y); }
    delete this.pointers[p.id];
  };
  TouchControls.prototype.read = function (out) {
    var sx = this.stick.x, sy = this.stick.y;
    if (sx < -26) out.left = true;
    if (sx > 26) out.right = true;
    this.upOn = this.upOn ? sy < -20 : sy < -46;
    if (this.upOn) out.up = true;
    if (sy > 34) out.down = true;
    for (var i = 0; i < this.buttons.length; i++) {
      var b = this.buttons[i], on = false;
      for (var id in this.pointers) { var p = this.pointers[id], dx = p.x - b.x, dy = p.y - b.y; if (dx * dx + dy * dy < b.r * b.r) on = true; }
      if (on) out[b.a] = true;
      b.c.setFillStyle(b.c.strokeColor, on ? 0.55 : 0.22);
    }
  };
  TouchControls.prototype.setVisible = function (v) {
    this.base.setVisible(v); this.knob.setVisible(v); this.pause.setVisible(v);
    this.buttons.forEach(function (b) { b.c.setVisible(v); b.t.setVisible(v); b.sym.setVisible(v); }); this.stickLbl.setVisible(v);
  };
  AB.TouchControls = TouchControls;
})(window.AB);
