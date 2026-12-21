/* Original procedural anime character art: skeletal poses, cel shading, hair styles, portraits */
(function (AB) {
  var sin = Math.sin, cos = Math.cos, PI = Math.PI;

  // ---------- color helpers ----------
  var C = AB.col = {
    rgb: function (c) { return [(c >> 16) & 255, (c >> 8) & 255, c & 255]; },
    hex: function (r, g, b) { return ((Math.max(0, Math.min(255, r | 0)) << 16) | (Math.max(0, Math.min(255, g | 0)) << 8) | Math.max(0, Math.min(255, b | 0))); },
    darken: function (c, f) { var a = C.rgb(c); return C.hex(a[0] * f, a[1] * f, a[2] * f); },
    lighten: function (c, f) { var a = C.rgb(c); return C.hex(a[0] + (255 - a[0]) * f, a[1] + (255 - a[1]) * f, a[2] + (255 - a[2]) * f); },
    mix: function (x, y, t) { var a = C.rgb(x), b = C.rgb(y); return C.hex(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t); },
    css: function (c) { return '#' + ('000000' + c.toString(16)).slice(-6); }
  };

  var OUT = 0x0c0a14; // line art color
  var OL = 2.2;       // outline width

  // ---------- poses ----------
  // t torso lean, hd head tilt, by body drop, fl/bl front/back leg [hip,knee], fa/ba arms [shoulder,elbow], rot body rotation
  var POSES = {
    idle:      { t: .12, hd: 0, by: 4, fl: [.32, -.38], bl: [-.22, -.18], fa: [.95, 1.75], ba: [.65, 1.95] },
    crouch:    { t: .3, hd: -.1, by: 30, fl: [1.0, -1.9], bl: [-.1, -1.5], fa: [1.0, 1.8], ba: [.8, 2.0] },
    jump:      { t: .05, hd: -.1, by: 0, fl: [1.0, -1.8], bl: [.3, -1.3], fa: [2.3, .6], ba: [-.6, .8] },
    fall:      { t: .15, hd: 0, by: 0, fl: [.6, -.9], bl: [-.2, -.5], fa: [1.6, .4], ba: [-.3, .6] },
    fly:       { t: .7, hd: -.45, by: 0, fl: [-.15, -.6], bl: [-.4, -.3], fa: [.5, 1.2], ba: [-.3, .7] },
    hover:     { t: .1, hd: 0, by: 0, fl: [.25, -.7], bl: [-.1, -.4], fa: [.9, 1.7], ba: [.6, 1.9] },
    dash:      { t: .75, hd: -.45, by: 10, fl: [.8, -1.2], bl: [-.9, -.4], fa: [-.6, .4], ba: [-.9, .3] },
    p1:        { t: .25, hd: 0, by: 6, fl: [.5, -.5], bl: [-.35, -.1], fa: [1.6, .05], ba: [.6, 2.0] },
    p2:        { t: .38, hd: 0, by: 8, fl: [.6, -.6], bl: [-.45, -.1], fa: [.5, 1.9], ba: [1.65, 0] },
    p3:        { t: -.05, hd: -.2, by: -6, fl: [.4, -.9], bl: [-.3, -.2], fa: [2.75, .25], ba: [.4, 1.8] },
    k1:        { t: -.15, hd: 0, by: 2, fl: [1.45, -.1], bl: [-.08, -.1], fa: [.9, 1.8], ba: [-.3, 1.2] },
    k2:        { t: -.45, hd: .1, by: 0, fl: [2.1, 0], bl: [-.15, -.05], fa: [1.1, 1.6], ba: [-.6, 1.0] },
    k3:        { t: -.3, hd: 0, by: 4, fl: [1.75, -.15], bl: [-.25, -.2], fa: [-.2, 1.0], ba: [1.2, 1.4] },
    ap:        { t: .3, hd: 0, by: 0, fl: [.8, -1.4], bl: [.2, -1.2], fa: [1.7, 0], ba: [.3, 1.6] },
    ak:        { t: -.1, hd: 0, by: 0, fl: [1.0, 0], bl: [.1, -1.6], fa: [1.2, 1.4], ba: [-.4, .9] },
    sweep:     { t: .5, hd: 0, by: 34, fl: [1.6, -.1], bl: [-.4, -1.8], fa: [.3, .5], ba: [-.5, .6] },
    block:     { t: -.05, hd: .15, by: 8, fl: [.35, -.6], bl: [-.3, -.3], fa: [1.25, 2.45], ba: [1.0, 2.55] },
    hit:       { t: -.45, hd: -.35, by: 6, fl: [.25, -.3], bl: [-.45, -.2], fa: [.3, .8], ba: [-.5, .6] },
    hit2:      { t: .5, hd: .4, by: 14, fl: [.5, -.8], bl: [-.2, -.4], fa: [.1, .3], ba: [-.2, .4] },
    launched:  { t: -.6, hd: -.5, by: 0, fl: [.6, -.2], bl: [.2, -.6], fa: [2.4, .3], ba: [1.8, .5] },
    down:      { t: 0, hd: .2, by: 0, fl: [.1, -.1], bl: [.25, -.3], fa: [.5, .3], ba: [2.6, .2], rot: -1.5708 },
    charge:    { t: .15, hd: -.25, by: 20, fl: [.75, -1.2], bl: [-.55, -.8], fa: [.45, .35], ba: [.35, .45] },
    cast:      { t: .28, hd: 0, by: 14, fl: [.75, -.8], bl: [-.6, -.25], fa: [1.55, .05], ba: [1.45, .15] },
    castback:  { t: .05, hd: 0, by: 16, fl: [.75, -.9], bl: [-.6, -.3], fa: [-.55, 1.3], ba: [-.45, 1.4] },
    throwup:   { t: -.1, hd: -.5, by: 6, fl: [.4, -.4], bl: [-.3, -.2], fa: [2.95, .1], ba: [2.75, .25] },
    rising:    { t: -.2, hd: -.4, by: -4, fl: [.6, -1.5], bl: [-.1, -.4], fa: [3.0, 0], ba: [.3, 1.8] },
    burst:     { t: -.15, hd: -.3, by: 10, fl: [.7, -.6], bl: [-.7, -.3], fa: [2.2, -.2], ba: [-2.0, .3] },
    dodge:     { t: .4, hd: .2, by: 16, fl: [.6, -1.1], bl: [-.4, -.6], fa: [1.0, 2.2], ba: [.7, 2.3] },
    victory:   { t: -.05, hd: -.15, by: 2, fl: [.25, -.15], bl: [-.25, -.05], fa: [2.95, .15], ba: [.45, 1.95] },
    victory2:  { t: 0, hd: .05, by: 2, fl: [.2, -.1], bl: [-.3, -.1], fa: [1.3, 2.0], ba: [1.1, 2.1] },
    transform: { t: -.12, hd: -.55, by: 16, fl: [.6, -.7], bl: [-.6, -.4], fa: [.35, .6], ba: [.25, .7] },
    beamhold:  { t: .3, hd: 0, by: 16, fl: [.8, -.9], bl: [-.7, -.2], fa: [1.5, .1], ba: [1.4, .2] }
  };
  AB.POSES = POSES;

  AB.walkPose = function (ph, back) {
    var s = sin(ph), c = cos(ph);
    return {
      t: back ? .0 : .16, hd: 0, by: 5 + Math.abs(s) * 3,
      fl: [.15 + .5 * s, -.25 - .7 * Math.max(0, -c)],
      bl: [.0 - .5 * s, -.25 - .7 * Math.max(0, c)],
      fa: [.95 - .15 * s, 1.75], ba: [.65 + .15 * s, 1.95]
    };
  };

  AB.copyPose = function (p) {
    return { t: p.t, hd: p.hd || 0, by: p.by || 0, fl: p.fl.slice(), bl: p.bl.slice(), fa: p.fa.slice(), ba: p.ba.slice(), rot: p.rot || 0 };
  };
  AB.lerpPose = function (cur, tgt, a) {
    cur.t += (tgt.t - cur.t) * a; cur.hd += ((tgt.hd || 0) - cur.hd) * a; cur.by += ((tgt.by || 0) - cur.by) * a;
    cur.rot += ((tgt.rot || 0) - cur.rot) * a;
    for (var i = 0; i < 2; i++) {
      cur.fl[i] += (tgt.fl[i] - cur.fl[i]) * a; cur.bl[i] += (tgt.bl[i] - cur.bl[i]) * a;
      cur.fa[i] += (tgt.fa[i] - cur.fa[i]) * a; cur.ba[i] += (tgt.ba[i] - cur.ba[i]) * a;
    }
  };

  // ---------- drawing primitives ----------
  function poly(g, pts) {
    g.beginPath(); g.moveTo(pts[0], pts[1]);
    for (var i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.closePath(); g.fillPath();
  }
  function limb(g, x1, y1, x2, y2, w1, w2, col, shade, side) {
    var dx = x2 - x1, dy = y2 - y1, L = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / L * (side || 1), ny = dx / L * (side || 1);
    var o1 = w1 + OL, o2 = w2 + OL;
    g.fillStyle(OUT, 1);
    poly(g, [x1 + nx * o1, y1 + ny * o1, x2 + nx * o2, y2 + ny * o2, x2 - nx * o2, y2 - ny * o2, x1 - nx * o1, y1 - ny * o1]);
    g.fillCircle(x1, y1, o1); g.fillCircle(x2, y2, o2);
    g.fillStyle(col, 1);
    poly(g, [x1 + nx * w1, y1 + ny * w1, x2 + nx * w2, y2 + ny * w2, x2 - nx * w2, y2 - ny * w2, x1 - nx * w1, y1 - ny * w1]);
    g.fillCircle(x1, y1, w1); g.fillCircle(x2, y2, w2);
    if (shade !== undefined) {
      g.fillStyle(shade, 1);
      poly(g, [x1 + nx * w1 * .15, y1 + ny * w1 * .15, x2 + nx * w2 * .15, y2 + ny * w2 * .15, x2 + nx * w2, y2 + ny * w2, x1 + nx * w1, y1 + ny * w1]);
    }
  }
  function outlinedCircle(g, x, y, r, col) {
    g.fillStyle(OUT, 1); g.fillCircle(x, y, r + OL);
    g.fillStyle(col, 1); g.fillCircle(x, y, r);
  }

  // ---------- hair styles: [angleDeg, length, halfWidthDeg] ----------
  var HAIR = {
    spiky:    { back: [[-150, 30, 22], [-125, 38, 20], [-100, 42, 19], [-75, 34, 18], [-52, 24, 16], [-172, 27, 20], [172, 20, 18], [150, 12, 16]], bangs: [[10, 13, 13], [38, 15, 14], [64, 11, 11]] },
    swept:    { back: [[-172, 42, 17], [-158, 46, 16], [-143, 40, 16], [178, 32, 16], [162, 22, 14], [-122, 28, 16], [-98, 18, 15]], bangs: [[22, 13, 12], [48, 15, 10]] },
    twin:     { back: [[-150, 30, 22], [-120, 22, 22], [-90, 16, 22], [-60, 13, 20], [175, 26, 22], [150, 78, 11], [126, 84, 10], [-172, 20, 20]], bangs: [[12, 14, 15], [38, 16, 13], [64, 13, 11]] },
    longdark: { back: [[150, 44, 20], [128, 52, 18], [168, 40, 20], [-172, 26, 20], [-135, 18, 22], [-100, 14, 20], [110, 46, 15]], bangs: [[18, 20, 16], [44, 25, 14], [72, 26, 11]] },
    neat:     { back: [[-160, 14, 22], [-122, 15, 22], [-84, 13, 22], [-46, 11, 20], [170, 14, 20], [150, 12, 18]], bangs: [[8, 11, 14], [36, 13, 13], [64, 10, 10]] },
    dragon:   { back: [[-160, 32, 20], [-132, 34, 20], [-104, 29, 20], [-66, 20, 18], [170, 34, 20], [150, 32, 18], [128, 24, 16]], bangs: [[20, 12, 12], [50, 13, 10]] },
    wind:     { back: [[-176, 36, 18], [-160, 40, 16], [-145, 32, 16], [-128, 25, 14], [178, 30, 16], [163, 22, 14], [-108, 17, 14]], bangs: [[24, 13, 12], [50, 15, 10]] },
    long:     { back: [[158, 74, 26], [140, 68, 24], [176, 52, 24], [120, 52, 20], [-170, 28, 22], [-140, 20, 22], [-108, 14, 22]], bangs: [[14, 15, 16], [40, 17, 14], [66, 14, 12]] },
    crown:    { back: [[-90, 46, 15], [-111, 42, 15], [-69, 38, 15], [-132, 33, 16], [-48, 28, 14], [-152, 25, 16], [-28, 18, 13], [172, 16, 16]], bangs: [[30, 10, 10], [55, 9, 9]] }
  };

  function hairSpikes(g, hx, hy, r, list, rot, col, shade, tl, time, sway) {
    var grow = tl > 0 ? 1.25 + tl * 0.08 : 1, up = tl > 0 ? 0.25 : 0;
    var tris = [];
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      var a = s[0];
      if (up && a < 0) a = a + (-90 - a) * up;           // stand up when powered
      a = a * PI / 180 + rot + sin(time * (tl ? 18 : 2.2) + i * 1.7) * (tl ? 0.05 : 0.025) + sway;
      var hw = s[2] * PI / 180, len = s[1] * (a < 0 || a > PI ? grow : 1);
      var b1x = hx + cos(a - hw) * r * .86, b1y = hy + sin(a - hw) * r * .86;
      var b2x = hx + cos(a + hw) * r * .86, b2y = hy + sin(a + hw) * r * .86;
      var tx = hx + cos(a) * (r + len), ty = hy + sin(a) * (r + len);
      tris.push([b1x, b1y, tx, ty, b2x, b2y, a]);
    }
    g.lineStyle(OL * 2, OUT, 1);
    for (i = 0; i < tris.length; i++) { var t = tris[i]; g.strokeTriangle(t[0], t[1], t[2], t[3], t[4], t[5]); }
    g.lineStyle(0, 0, 0);
    for (i = 0; i < tris.length; i++) {
      t = tris[i];
      g.fillStyle(col, 1); g.fillTriangle(t[0], t[1], t[2], t[3], t[4], t[5]);
      g.fillStyle(shade, 1); g.fillTriangle((t[0] + t[4]) / 2, (t[1] + t[5]) / 2, t[2], t[3], t[4], t[5]);
    }
  }

  // ---------- head ----------
  function drawHead(g, ch, P, hx, hy, rot, o) {
    var r = 17, tl = o.tl || 0, time = o.time || 0;
    var hairCol = tl > 0 ? ch.tHair[Math.min(tl, 2) - 1] : P.hair;
    var hairSh = tl > 0 ? C.darken(hairCol, 0.82) : P.hair2;
    if (o.flash) { hairCol = 0xffffff; hairSh = 0xe8e8ff; }
    var style = HAIR[ch.hair] || HAIR.spiky;
    var cr = cos(rot), sr = sin(rot);
    function X(dx, dy) { return hx + dx * cr - dy * sr; }
    function Y(dx, dy) { return hy + dx * sr + dy * cr; }
    var sway = -(o.vx || 0) * 0.0002;

    // scarf / headband tails behind head
    if (ch.extra === 'scarf') {
      var sc = o.flash ? 0xffffff : P.scarf;
      for (var k = 0; k < 2; k++) {
        var bx = X(-r * .8, -r * .35 + k * 6), by = Y(-r * .8, -r * .35 + k * 6);
        var w1 = sin(time * 9 + k) * 6, w2 = sin(time * 9 + 1.4 + k) * 9;
        g.fillStyle(OUT, 1);
        poly(g, [bx, by - 4, bx - 22, by - 2 + w1, bx - 44, by + 3 + w2, bx - 42, by + 10 + w2, bx - 20, by + 6 + w1, bx, by + 5]);
        g.fillStyle(sc, 1);
        poly(g, [bx, by - 2, bx - 22, by + w1, bx - 41, by + 5 + w2, bx - 40, by + 8 + w2, bx - 20, by + 4 + w1, bx, by + 3]);
      }
    }
    // back hair
    hairSpikes(g, hx, hy, r, style.back, rot, hairCol, hairSh, tl, time, sway);

    // skull + jaw
    var skin = o.flash ? 0xffffff : P.skin, skinSh = o.flash ? 0xeeeeff : C.darken(P.skin, .8);
    outlinedCircle(g, hx, hy, r, skin);
    var jaw = [X(.95 * r, .05 * r), Y(.95 * r, .05 * r), X(.92 * r, .52 * r), Y(.92 * r, .52 * r), X(.58 * r, .98 * r), Y(.58 * r, .98 * r),
      X(.1 * r, 1.0 * r), Y(.1 * r, 1.0 * r), X(-.35 * r, .62 * r), Y(-.35 * r, .62 * r), X(-.2 * r, .1 * r), Y(-.2 * r, .1 * r)];
    g.fillStyle(OUT, 1);
    var jo = [];
    for (var j = 0; j < jaw.length; j += 2) { var dx = jaw[j] - hx, dy = jaw[j + 1] - hy, L = Math.sqrt(dx * dx + dy * dy) || 1; jo.push(jaw[j] + dx / L * OL, jaw[j + 1] + dy / L * OL); }
    poly(g, jo);
    g.fillStyle(skin, 1); poly(g, jaw);
    g.fillCircle(hx, hy, r - .5);
    // cheek shade (back side)
    g.fillStyle(skinSh, 1);
    poly(g, [X(-.95 * r, -.1 * r), Y(-.95 * r, -.1 * r), X(-.35 * r, .62 * r), Y(-.35 * r, .62 * r), X(.1 * r, 1.0 * r), Y(.1 * r, 1.0 * r), X(-.6 * r, .7 * r), Y(-.6 * r, .7 * r)]);
    // ear
    g.fillStyle(OUT, 1); g.fillEllipse(X(-.18 * r, .22 * r), Y(-.18 * r, .22 * r), 8.5, 10.5);
    g.fillStyle(skin, 1); g.fillEllipse(X(-.18 * r, .22 * r), Y(-.18 * r, .22 * r), 5.5, 7.5);

    // eyes
    var eyeCol = o.flash ? 0xffffff : (tl > 0 ? C.lighten(AB.ELEMENTS[ch.elem].color, .2) : P.eye);
    var closed = o.hurt;
    var ex = X(.46 * r, .1 * r), ey = Y(.46 * r, .1 * r);
    if (closed) {
      g.lineStyle(2.4, OUT, 1); g.lineBetween(ex - 5, ey - 2, ex + 4, ey + 1); g.lineBetween(ex - 5, ey + 3, ex + 4, ey + 1);
    } else {
      g.fillStyle(0xffffff, 1); g.fillEllipse(ex, ey, 9, 10);
      g.fillStyle(eyeCol, 1); g.fillEllipse(ex + 1.4, ey + .6, 6, 8.5);
      g.fillStyle(C.darken(eyeCol, .35), 1); g.fillEllipse(ex + 1.8, ey + 1, 3, 5);
      g.fillStyle(0xffffff, 1); g.fillCircle(ex + .3, ey - 1.8, 1.5);
      g.lineStyle(2.6, OUT, 1); g.lineBetween(X(.22 * r, -.18 * r), Y(.22 * r, -.18 * r), X(.74 * r, -.12 * r), Y(.74 * r, -.12 * r));
    }
    var fx = X(-.1 * r, .07 * r), fy = Y(-.1 * r, .07 * r);
    if (!closed) {
      g.fillStyle(0xffffff, 1); g.fillEllipse(fx, fy, 4.6, 9);
      g.fillStyle(eyeCol, 1); g.fillEllipse(fx + .6, fy + .6, 3.2, 7);
      g.lineStyle(2.2, OUT, 1); g.lineBetween(X(-.26 * r, -.2 * r), Y(-.26 * r, -.2 * r), X(.04 * r, -.18 * r), Y(.04 * r, -.18 * r));
    }
    // brows (determined)
    var bcol = o.flash ? 0xccccdd : C.darken(hairCol, .55);
    g.lineStyle(2.8, bcol, 1);
    g.lineBetween(X(.2 * r, -.42 * r), Y(.2 * r, -.42 * r), X(.78 * r, -.3 * r), Y(.78 * r, -.3 * r));
    g.lineBetween(X(-.28 * r, -.38 * r), Y(-.28 * r, -.38 * r), X(.02 * r, -.42 * r), Y(.02 * r, -.42 * r));
    // nose + mouth
    g.lineStyle(1.6, C.darken(skin, .6), 1);
    g.lineBetween(X(.92 * r, .22 * r), Y(.92 * r, .22 * r), X(1.0 * r, .36 * r), Y(1.0 * r, .36 * r));
    if (o.mouth) {
      g.lineStyle(0, 0, 0);
      g.fillStyle(OUT, 1); g.fillEllipse(X(.66 * r, .7 * r), Y(.66 * r, .7 * r), 7, 6);
      g.fillStyle(0xb02030, 1); g.fillEllipse(X(.66 * r, .74 * r), Y(.66 * r, .74 * r), 4, 2.5);
    } else {
      g.lineStyle(1.8, OUT, 1);
      g.lineBetween(X(.52 * r, .7 * r), Y(.52 * r, .7 * r), X(.8 * r, .66 * r), Y(.8 * r, .66 * r));
    }
    g.lineStyle(0, 0, 0);

    // hair cap + bangs
    var cap = [];
    for (var a = 165; a <= 330; a += 15) { var rr = (a * PI / 180); cap.push(X(cos(rr) * (r + 2.5), sin(rr) * (r + 2.5)), Y(cos(rr) * (r + 2.5), sin(rr) * (r + 2.5))); }
    cap.push(X(.3 * r, -.42 * r), Y(.3 * r, -.42 * r), X(-.3 * r, -.08 * r), Y(-.3 * r, -.08 * r), X(-.68 * r, .42 * r), Y(-.68 * r, .42 * r));
    g.fillStyle(OUT, 1);
    var co = [];
    for (j = 0; j < cap.length; j += 2) { dx = cap[j] - hx; dy = cap[j + 1] - hy; L = Math.sqrt(dx * dx + dy * dy) || 1; co.push(cap[j] + dx / L * OL, cap[j + 1] + dy / L * OL); }
    poly(g, co);
    g.fillStyle(hairCol, 1); poly(g, cap);
    g.fillStyle(hairSh, 1);
    poly(g, [X(-r, .1 * r), Y(-r, .1 * r), X(-.7 * r, -.75 * r), Y(-.7 * r, -.75 * r), X(-.3 * r, -.08 * r), Y(-.3 * r, -.08 * r), X(-.68 * r, .42 * r), Y(-.68 * r, .42 * r)]);
    // shine
    g.fillStyle(0xffffff, 0.35);
    poly(g, [X(-.2 * r, -.95 * r), Y(-.2 * r, -.95 * r), X(.25 * r, -.92 * r), Y(.25 * r, -.92 * r), X(.05 * r, -.78 * r), Y(.05 * r, -.78 * r)]);
    hairSpikes(g, hx, hy, r * .92, style.bangs.map(function (b) { return [b[0] - 75, b[1], b[2]]; }), rot + 0.0, hairCol, hairSh, 0, time, 0);

    // horns (dragon)
    if (ch.extra === 'horns') {
      var hc = o.flash ? 0xffffff : P.horn;
      for (k = 0; k < 2; k++) {
        var ox = k ? -r * .1 : r * .35;
        g.fillStyle(OUT, 1);
        poly(g, [X(ox - 5, -r * .7), Y(ox - 5, -r * .7), X(ox - 18, -r * 1.9), Y(ox - 18, -r * 1.9), X(ox - 30, -r * 2.2), Y(ox - 30, -r * 2.2), X(ox - 14, -r * 1.5), Y(ox - 14, -r * 1.5), X(ox + 5, -r * .7), Y(ox + 5, -r * .7)]);
        g.fillStyle(k ? C.darken(hc, .8) : hc, 1);
        poly(g, [X(ox - 3, -r * .75), Y(ox - 3, -r * .75), X(ox - 17, -r * 1.8), Y(ox - 17, -r * 1.8), X(ox - 27, -r * 2.05), Y(ox - 27, -r * 2.05), X(ox - 13, -r * 1.5), Y(ox - 13, -r * 1.5), X(ox + 3, -r * .75), Y(ox + 3, -r * .75)]);
      }
    }

    if (ch.extra === 'scarf') { // headband
      g.fillStyle(OUT, 1); poly(g, [X(-r, -.45 * r), Y(-r, -.45 * r), X(r * .95, -.62 * r), Y(r * .95, -.62 * r), X(r * .97, -.3 * r), Y(r * .97, -.3 * r), X(-r, -.12 * r), Y(-r, -.12 * r)]);
      g.fillStyle(o.flash ? 0xffffff : P.scarf, 1); poly(g, [X(-r * .95, -.42 * r), Y(-r * .95, -.42 * r), X(r * .92, -.58 * r), Y(r * .92, -.58 * r), X(r * .93, -.34 * r), Y(r * .93, -.34 * r), X(-r * .95, -.16 * r), Y(-r * .95, -.16 * r)]);
    }
    if (ch.id === 'rahaf') { // ribbon bow
      var bx2 = X(-.55 * r, -.85 * r), by2 = Y(-.55 * r, -.85 * r), rc = o.flash ? 0xffffff : P.trim;
      g.fillStyle(OUT, 1); g.fillTriangle(bx2, by2, bx2 - 12, by2 - 9, bx2 - 12, by2 + 9); g.fillTriangle(bx2, by2, bx2 + 12, by2 - 9, bx2 + 12, by2 + 9);
      g.fillStyle(rc, 1); g.fillTriangle(bx2, by2, bx2 - 10, by2 - 7, bx2 - 10, by2 + 7); g.fillTriangle(bx2, by2, bx2 + 10, by2 - 7, bx2 + 10, by2 + 7);
      g.fillStyle(OUT, 1); g.fillCircle(bx2, by2, 3.5); g.fillStyle(rc, 1); g.fillCircle(bx2, by2, 2.3);
    }
    if (ch.id === 'luna') { // star clip
      star(g, X(-.5 * r, -.75 * r), Y(-.5 * r, -.75 * r), 6, 2.5, P.trim);
    }
    if (ch.id === 'omega') { // forehead gem
      g.fillStyle(OUT, 1); g.fillCircle(X(.7 * r, -.45 * r), Y(.7 * r, -.45 * r), 3.6);
      g.fillStyle(P.belt, 1); g.fillCircle(X(.7 * r, -.45 * r), Y(.7 * r, -.45 * r), 2.4);
    }
  }

  function star(g, x, y, R, r, col) {
    var p = [];
    for (var i = 0; i < 10; i++) { var a = -PI / 2 + i * PI / 5, rr = i % 2 ? r : R; p.push(x + cos(a) * rr, y + sin(a) * rr); }
    g.fillStyle(OUT, 1); g.fillCircle(x, y, r + 1.5);
    g.fillStyle(col, 1); poly(g, p);
  }
  AB.drawStar = star;

  // ---------- full body ----------
  // returns key points for gameplay (hands, head)
  AB.drawFighter = function (g, ch, pose, o) {
    o = o || {};
    var P0 = ch.palettes[o.costume || 0] || ch.palettes[0];
    var P = P0;
    if (o.flash) {
      P = {};
      for (var k in P0) P[k] = 0xffffff;
      P.belt = 0xe0e0f0; P.top2 = 0xe8e8ff; P.eye = 0xffffff;
    }
    var time = o.time || 0;
    var by = pose.by || 0;
    var hipX = 0, hipY = -76 + by;

    function legFK(l) {
      var a1 = l[0], a2 = l[0] + l[1];
      var kx = hipX + sin(a1) * 38, ky = hipY + cos(a1) * 38;
      return { kx: kx, ky: ky, ax: kx + sin(a2) * 37, ay: ky + cos(a2) * 37, a2: a2 };
    }
    var FL = legFK(pose.fl), BL = legFK(pose.bl);
    var shift = 0;
    if (o.ground) {
      var low = Math.max(FL.ay, BL.ay) + 7;
      shift = -low;
      if (shift > 18) shift = 18;
    }
    hipY += shift; FL.ky += shift; FL.ay += shift; BL.ky += shift; BL.ay += shift;

    var t = pose.t;
    var ux = sin(t), uy = -cos(t);       // torso up dir
    var px = cos(t), py = sin(t);        // perpendicular (forward)
    var topX = hipX + ux * 56, topY = hipY + uy * 56;
    var headRot = t * 0.45 + (pose.hd || 0);
    var hx = topX + ux * 22 + px * 3, hy = topY + uy * 22 + py * 3;

    function armFK(a, back) {
      var sx = topX - ux * 6 + px * (back ? -3 : 3), sy = topY - uy * 6 + py * (back ? -3 : 3);
      var ex = sx + sin(a[0]) * 29, ey = sy + cos(a[0]) * 29;
      var a2 = a[0] + a[1];
      return { sx: sx, sy: sy, ex: ex, ey: ey, hx: ex + sin(a2) * 27, hy: ey + cos(a2) * 27 };
    }
    var FA = armFK(pose.fa, false), BA = armFK(pose.ba, true);

    var top = P.top, top2 = P.top2, pants = P.pants, pantsSh = C.darken(P.pants, .72);
    var boots = P.boots, glove = P.glove;
    var vx = o.vx || 0;

    // ---- cape / coat tails (behind everything) ----
    if (ch.extra === 'cape') {
      var w = sin(time * 4) * 6 - vx * 0.02;
      g.fillStyle(OUT, 1);
      poly(g, [topX - px * 14, topY - py * 14, topX + px * 8, topY + py * 8, hipX - 14 + w * .5, hipY + 62, hipX - 44 + w, hipY + 70, hipX - 50 + w, hipY + 40]);
      g.fillStyle(P.cape, 1);
      poly(g, [topX - px * 12, topY - py * 12, topX + px * 6, topY + py * 6, hipX - 15 + w * .5, hipY + 58, hipX - 42 + w, hipY + 66, hipX - 47 + w, hipY + 38]);
      g.fillStyle(P.cape2, 1);
      poly(g, [topX - px * 4, topY - py * 4, hipX - 20 + w * .5, hipY + 55, hipX - 36 + w, hipY + 60]);
    }
    if (ch.extra === 'coat' || ch.extra === 'skirt') {
      var cc = ch.extra === 'coat' ? P.coat : P.skirt, cc2 = ch.extra === 'coat' ? P.coat2 : P.skirt2;
      var lenc = ch.extra === 'coat' ? 58 : 34, wv = sin(time * 5) * 5 - vx * 0.015;
      g.fillStyle(OUT, 1);
      poly(g, [hipX - 16, hipY - 6, hipX + 6, hipY - 6, hipX - 10 + wv, hipY + lenc + 3, hipX - 34 + wv * 1.4, hipY + lenc - 4]);
      g.fillStyle(cc2, 1);
      poly(g, [hipX - 14, hipY - 4, hipX + 4, hipY - 4, hipX - 11 + wv, hipY + lenc, hipX - 31 + wv * 1.4, hipY + lenc - 6]);
    }

    // ---- back arm ----
    var armCol = (ch.extra === 'gi' || ch.extra === 'horns') ? P.skin : top;
    var armSh = C.darken(armCol, .75);
    limb(g, BA.sx, BA.sy, BA.ex, BA.ey, 6.5, 5.5, C.darken(armCol, .85), C.darken(armCol, .65));
    limb(g, BA.ex, BA.ey, BA.hx, BA.hy, 5.5, 5, C.darken(armCol, .85), C.darken(armCol, .65));
    outlinedCircle(g, BA.hx, BA.hy, 7, C.darken(glove, .85));

    // ---- back leg ----
    function drawLeg(L, dark) {
      var f = dark ? .82 : 1;
      limb(g, hipX, hipY, L.kx, L.ky, 9, 7.5, C.darken(pants, f), C.darken(pantsSh, f));
      var mx = L.kx + (L.ax - L.kx) * .45, my = L.ky + (L.ay - L.ky) * .45;
      limb(g, L.kx, L.ky, mx, my, 7.5, 7, C.darken(pants, f), C.darken(pantsSh, f));
      limb(g, mx, my, L.ax, L.ay, 7.5, 6.5, C.darken(boots, f), C.darken(boots, f * .7));
      var fx = cos(L.a2), fy = -sin(L.a2), dx = sin(L.a2), dy = cos(L.a2);
      var pts = [L.ax - fx * 7 - dx * 5, L.ay - fy * 7 - dy * 5, L.ax + fx * 6 - dx * 6, L.ay + fy * 6 - dy * 6,
        L.ax + fx * 17 + dx * 4, L.ay + fy * 17 + dy * 4, L.ax - fx * 8 + dx * 6, L.ay - fy * 8 + dy * 6];
      var po = [];
      for (var i = 0; i < pts.length; i += 2) { var ddx = pts[i] - L.ax - fx * 4, ddy = pts[i + 1] - L.ay - fy * 4, LL = Math.sqrt(ddx * ddx + ddy * ddy) || 1; po.push(pts[i] + ddx / LL * OL, pts[i + 1] + ddy / LL * OL); }
      g.fillStyle(OUT, 1); poly(g, po);
      g.fillStyle(C.darken(boots, f), 1); poly(g, pts);
      g.fillStyle(C.darken(P.trim, f), 1);
      g.fillCircle(L.ax + fx * 2 - dx * 3, L.ay + fy * 2 - dy * 3, 2.2);
    }
    drawLeg(BL, true);
    drawLeg(FL, false);

    // ---- torso ----
    var tw1 = 13, tw2 = 18;
    var torso = [hipX - px * tw1, hipY - py * tw1, hipX + px * tw1, hipY + py * tw1, topX + px * tw2, topY + py * tw2, topX - px * tw2, topY - py * tw2];
    var to = [hipX - px * (tw1 + OL) - ux * OL, hipY - py * (tw1 + OL) - uy * OL, hipX + px * (tw1 + OL) - ux * OL, hipY + py * (tw1 + OL) - uy * OL,
      topX + px * (tw2 + OL) + ux * OL, topY + py * (tw2 + OL) + uy * OL, topX - px * (tw2 + OL) + ux * OL, topY - py * (tw2 + OL) + uy * OL];
    g.fillStyle(OUT, 1); poly(g, to);
    g.fillStyle(top, 1); poly(g, torso);
    g.fillStyle(top2, 1);
    poly(g, [hipX - px * tw1, hipY - py * tw1, hipX - px * 2, hipY - py * 2, topX - px * 3, topY - py * 3, topX - px * tw2, topY - py * tw2]);
    // chest highlight
    g.fillStyle(C.lighten(top, .25), 1);
    poly(g, [topX + px * 5 - ux * 8, topY + py * 5 - uy * 8, topX + px * 15 - ux * 6, topY + py * 15 - uy * 6, topX + px * 10 - ux * 26, topY + py * 10 - uy * 26]);
    // outfit details
    var mid = function (f, side) { return [hipX + (topX - hipX) * f + px * side, hipY + (topY - hipY) * f + py * side]; };
    if (ch.extra === 'gi' || ch.extra === 'horns') {
      var a1 = mid(1, 2), a2 = mid(1, 14), a3 = mid(.45, 6);
      g.fillStyle(P.skin, 1); g.fillTriangle(a1[0], a1[1], a2[0], a2[1], a3[0], a3[1]);
      g.lineStyle(2.4, P.trim, 1); g.lineBetween(a1[0], a1[1], a3[0], a3[1]); g.lineBetween(a2[0], a2[1], a3[0], a3[1]);
      g.lineStyle(0, 0, 0);
      if (ch.id === 'akira') { var e1 = mid(.62, -6); flame(g, e1[0], e1[1], 6, P.trim); }
    } else if (ch.extra === 'jacket') {
      var z = [mid(1, 6), mid(.8, 11), mid(.62, 5), mid(.42, 10), mid(.2, 4)];
      g.lineStyle(3, P.trim, 1);
      for (var zi = 0; zi < z.length - 1; zi++) g.lineBetween(z[zi][0], z[zi][1], z[zi + 1][0], z[zi + 1][1]);
      g.lineStyle(0, 0, 0);
      var c1 = mid(1.05, -14), c2 = mid(1.05, 12), c3 = mid(.88, 6);
      g.fillStyle(P.top2, 1); g.fillTriangle(c1[0], c1[1], c2[0], c2[1], c3[0], c3[1]);
    } else if (ch.extra === 'cape' || ch.extra === 'armor') {
      var gm = mid(.7, 4);
      g.fillStyle(OUT, 1); g.fillCircle(gm[0], gm[1], 6);
      g.fillStyle(P.belt, 1); g.fillCircle(gm[0], gm[1], 4.2);
      g.fillStyle(0xffffff, .8); g.fillCircle(gm[0] - 1.2, gm[1] - 1.4, 1.4);
    } else if (ch.extra === 'coat') {
      g.lineStyle(3, P.trim, 1);
      var q1 = mid(1, 4), q2 = mid(0, 4); g.lineBetween(q1[0], q1[1], q2[0], q2[1]);
      g.lineStyle(0, 0, 0);
      var l1 = mid(1, -16), l2 = mid(1, 16), l3 = mid(.7, 4);
      g.fillStyle(P.coat, 1); g.fillTriangle(l1[0], l1[1], l3[0], l3[1], mid(.7, -12)[0], mid(.7, -12)[1]);
      g.fillTriangle(l2[0], l2[1], l3[0], l3[1], mid(.75, 16)[0], mid(.75, 16)[1]);
    } else if (ch.extra === 'scarf') {
      var s1 = mid(1.02, -16), s2 = mid(1.02, 16), s3 = mid(.86, 16), s4 = mid(.86, -16);
      g.fillStyle(OUT, 1); poly(g, [s1[0] - 2, s1[1] - 2, s2[0] + 2, s2[1] - 2, s3[0] + 2, s3[1] + 2, s4[0] - 2, s4[1] + 2]);
      g.fillStyle(P.scarf, 1); poly(g, [s1[0], s1[1], s2[0], s2[1], s3[0], s3[1], s4[0], s4[1]]);
      var tw = sin(time * 8) * 8 - vx * 0.03;
      g.fillStyle(P.scarf2, 1);
      poly(g, [s4[0], s4[1], s4[0] - 22, s4[1] + 4 + tw * .5, s4[0] - 46, s4[1] + 12 + tw, s4[0] - 44, s4[1] + 20 + tw, s4[0] - 20, s4[1] + 12 + tw * .5, s4[0] + 2, s4[1] + 8]);
    } else if (ch.extra === 'skirt') {
      var r1 = mid(1, -4), r2 = mid(.55, 8);
      star(g, r2[0], r2[1], 5, 2.2, P.trim);
      g.lineStyle(2, P.trim, 1); g.lineBetween(mid(1, -16)[0], mid(1, -16)[1], mid(1, 16)[0], mid(1, 16)[1]); g.lineStyle(0, 0, 0);
    }
    // belt
    var b1 = mid(.02, -14), b2 = mid(.02, 14), b3 = mid(.15, 15), b4 = mid(.15, -15);
    g.fillStyle(OUT, 1); poly(g, [b1[0] - 1, b1[1] + 2, b2[0] + 1, b2[1] + 2, b3[0] + 1, b3[1] - 2, b4[0] - 1, b4[1] - 2]);
    g.fillStyle(P.belt, 1); poly(g, [b1[0], b1[1], b2[0], b2[1], b3[0], b3[1], b4[0], b4[1]]);
    if (ch.extra === 'gi' || ch.extra === 'horns') {
      var kn = mid(.08, 10), wv2 = sin(time * 6) * 3;
      g.fillStyle(P.belt, 1);
      poly(g, [kn[0], kn[1], kn[0] + 4, kn[1] + 16 + wv2, kn[0] + 9, kn[1] + 15 + wv2]);
      poly(g, [kn[0], kn[1], kn[0] - 6, kn[1] + 14 - wv2, kn[0] - 1, kn[1] + 16 - wv2]);
    }
    if (ch.extra === 'skirt') {
      var cf = P.skirt, sl = 32, ww = sin(time * 5 + 1) * 3;
      g.fillStyle(OUT, 1); poly(g, [b4[0] - 3, b4[1], b3[0] + 3, b3[1], hipX + 18 + ww, hipY + sl + 2, hipX - 20 + ww, hipY + sl]);
      g.fillStyle(cf, 1); poly(g, [b4[0] - 1, b4[1] + 1, b3[0] + 1, b3[1] + 1, hipX + 16 + ww, hipY + sl, hipX - 18 + ww, hipY + sl - 2]);
      g.fillStyle(C.darken(cf, .78), 1); poly(g, [b4[0] - 1, b4[1] + 1, hipX - 2, hipY + 2, hipX - 4 + ww, hipY + sl - 1, hipX - 18 + ww, hipY + sl - 2]);
    }
    if (ch.extra === 'armor') {
      var shp = [topX - ux * 4 + px * 2, topY - uy * 4 + py * 2];
      g.fillStyle(OUT, 1); g.fillEllipse(shp[0] - px * 6, shp[1] - py * 6, 36, 22);
      g.fillStyle(C.darken(P.armor, .8), 1); g.fillEllipse(shp[0] - px * 6, shp[1] - py * 6, 32, 18);
    }

    // ---- head ----
    drawHead(g, ch, P, hx, hy, headRot, o);

    // ---- front arm ----
    limb(g, FA.sx, FA.sy, FA.ex, FA.ey, 7, 6, armCol, armSh);
    limb(g, FA.ex, FA.ey, FA.hx, FA.hy, 6, 5.5, armCol, armSh);
    // wristband
    var wbx = FA.ex + (FA.hx - FA.ex) * .78, wby = FA.ey + (FA.hy - FA.ey) * .78;
    outlinedCircle(g, wbx, wby, 6.2, P.trim);
    outlinedCircle(g, FA.hx, FA.hy, 7.8, glove);
    g.fillStyle(C.darken(glove, .75), 1); g.fillCircle(FA.hx - 2, FA.hy + 2, 4);
    g.fillStyle(0xffffff, .5); g.fillCircle(FA.hx + 2, FA.hy - 3, 2);
    if (ch.extra === 'armor') {
      g.fillStyle(OUT, 1); g.fillEllipse(FA.sx + 2, FA.sy - 2, 32, 22);
      g.fillStyle(P.armor, 1); g.fillEllipse(FA.sx + 2, FA.sy - 2, 28, 18);
      g.fillStyle(C.lighten(P.armor, .5), 1); g.fillEllipse(FA.sx + 5, FA.sy - 6, 12, 6);
    }
    if (ch.extra === 'horns') { // dragon scales on arm
      g.fillStyle(P.trim, .9);
      for (var sci = 0; sci < 3; sci++) { var ft = .3 + sci * .22; g.fillCircle(FA.sx + (FA.ex - FA.sx) * ft, FA.sy + (FA.ey - FA.sy) * ft, 2.2); }
    }

    return { hand: { x: FA.hx, y: FA.hy }, hand2: { x: BA.hx, y: BA.hy }, head: { x: hx, y: hy }, hip: { x: hipX, y: hipY }, chest: { x: topX, y: topY + 10 } };
  };

  function flame(g, x, y, s, col) {
    g.fillStyle(col, 1);
    g.fillTriangle(x - s, y + s, x + s, y + s, x, y - s * 1.6);
    g.fillTriangle(x - s * 1.1, y + s * .2, x - s * .2, y + s, x - s * 1.2, y - s * .9);
    g.fillStyle(0xffffff, .8); g.fillCircle(x, y + s * .3, s * .35);
  }

  // ---------- aura ----------
  AB.drawAura = function (g, color, time, power, crouch) {
    var layers = [[1.0, .16], [.8, .22], [.58, .3]];
    var cy = -95 + (crouch || 0) * .5;
    for (var L = 0; L < layers.length; L++) {
      var sc = layers[L][0] * (0.9 + power * 0.25), pts = [];
      for (var i = 0; i <= 28; i++) {
        var a = i / 28 * PI * 2;
        var rx = 62 * sc, ry = 108 * sc;
        var flick = 1 + 0.14 * sin(time * 23 + i * 2.1 + L) + 0.08 * sin(time * 37 + i * 4.7);
        var up = Math.max(0, -sin(a));
        var x = cos(a) * rx * flick, y = sin(a) * ry * flick - up * up * 34 * sc * (1 + 0.4 * sin(time * 19 + i));
        pts.push(x, cy + y);
      }
      g.fillStyle(L === 2 ? C.lighten(color, .5) : color, layers[L][1] * (0.7 + power * 0.3));
      poly(g, pts);
    }
  };

  // ---------- portrait (head + shoulders) ----------
  AB.drawPortrait = function (g, ch, o) {
    o = o || {};
    var P = ch.palettes[o.costume || 0] || ch.palettes[0];
    var top = P.top;
    // shoulders
    g.fillStyle(OUT, 1);
    poly(g, [-34, 62, 40, 62, 30, 26, 18, 20, -12, 20, -24, 26]);
    g.fillStyle(top, 1);
    poly(g, [-31, 60, 37, 60, 28, 28, 17, 23, -11, 23, -22, 28]);
    g.fillStyle(P.top2, 1); poly(g, [-31, 60, 0, 60, -4, 26, -11, 23, -22, 28]);
    if (ch.extra === 'gi' || ch.extra === 'horns') { g.fillStyle(P.skin, 1); g.fillTriangle(0, 23, 16, 23, 9, 44); }
    if (ch.extra === 'armor') { g.fillStyle(OUT, 1); g.fillEllipse(26, 32, 30, 20); g.fillStyle(P.armor, 1); g.fillEllipse(26, 32, 26, 16); }
    if (ch.extra === 'scarf') { g.fillStyle(P.scarf, 1); poly(g, [-20, 20, 24, 20, 24, 32, -20, 32]); }
    // neck
    g.fillStyle(OUT, 1); poly(g, [-6, 26, 10, 26, 10, 8, -6, 8]);
    g.fillStyle(P.skin, 1); poly(g, [-4, 24, 8, 24, 8, 8, -4, 8]);
    drawHead(g, ch, P, 2, -6, 0, { tl: o.tl || 0, time: o.time || 0, mouth: o.mouth });
  };
})(window.AB);
