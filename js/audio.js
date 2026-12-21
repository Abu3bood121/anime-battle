/* Original procedural audio: every sound effect and music track is synthesized live with the Web Audio API */
(function (AB) {
  var A = {
    ctx: null, master: null, musicBus: null, sfxBus: null, noiseBuf: null, reverb: null, delay: null,
    loops: {}, track: null, timer: null
  };

  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  // Builds the mixing graph on any AudioContext (live or offline)
  A._graph = function (ctx) {
    var n = {};
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 5;
    n.master = ctx.createGain();
    n.master.connect(comp); comp.connect(ctx.destination);
    n.musicBus = ctx.createGain(); n.musicBus.connect(n.master);
    n.sfxBus = ctx.createGain(); n.sfxBus.connect(n.master);
    var len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    n.noiseBuf = buf;
    var rl = Math.floor(ctx.sampleRate * 1.6), rb = ctx.createBuffer(2, rl, ctx.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var rd = rb.getChannelData(ch);
      for (var j = 0; j < rl; j++) rd[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / rl, 3);
    }
    n.reverb = ctx.createConvolver(); n.reverb.buffer = rb;
    var rg = ctx.createGain(); rg.gain.value = 0.28;
    n.reverb.connect(rg); rg.connect(n.master);
    n.delay = ctx.createDelay(1.0); n.delay.delayTime.value = 0.3;
    var fb = ctx.createGain(); fb.gain.value = 0.3;
    var dg = ctx.createGain(); dg.gain.value = 0.35;
    n.delay.connect(fb); fb.connect(n.delay); n.delay.connect(dg); dg.connect(n.musicBus);
    return n;
  };
  var NODE_KEYS = ['master', 'musicBus', 'sfxBus', 'noiseBuf', 'reverb', 'delay'];

  A.init = function () {
    if (this.ctx) return;
    var C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    try { this.ctx = new C(); } catch (e) { return; }
    var n = this._graph(this.ctx);
    for (var k in n) this[k] = n[k];
    this.applyVolumes();
  };

  // ---- offline rendering (used by tools/export-assets.html to save the original sounds as files) ----
  A.renderOffline = function (seconds, schedule, rate, channels) {
    var OC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    rate = rate || 44100; channels = channels || 1;
    var off = new OC(channels, Math.ceil(rate * seconds), rate);
    var saved = { ctx: this.ctx, track: this.track, timer: this.timer };
    NODE_KEYS.forEach(function (k) { saved[k] = A[k]; });
    this.ctx = off;
    var n = this._graph(off);
    for (var k in n) this[k] = n[k];
    this.master.gain.value = 0.9; this.musicBus.gain.value = 0.6; this.sfxBus.gain.value = 1;
    try { schedule(off); } finally {
      this.ctx = saved.ctx; this.track = saved.track; this.timer = saved.timer;
      NODE_KEYS.forEach(function (k) { A[k] = saved[k]; });
    }
    return off.startRendering();
  };
  A.renderSfx = function (name, opt, seconds) {
    return this.renderOffline(seconds || 2.5, function () { A.play(name, opt); });
  };
  A.renderTrack = function (name, bars) {
    var cfg = TRACKS[name] || TRACKS.menu, spb = 60 / cfg.bpm / 4;
    bars = bars || 8;
    return this.renderOffline(bars * 16 * spb + 1.5, function (off) {
      var tr = buildTrack(cfg); tr.out = off.createGain(); tr.out.connect(A.musicBus);
      for (var b = 0; b < bars; b++) { tr.bar = b + 2; for (var st = 0; st < 16; st++) A._step(tr, st, 0.05 + (b * 16 + st) * spb, spb); }
    }, 32000, 1);
  };
  A.trackNames = function () { return Object.keys(TRACKS); };
  A.toWav = function (buf) {
    var nc = buf.numberOfChannels, len = buf.length, sr = buf.sampleRate;
    var out = new DataView(new ArrayBuffer(44 + len * nc * 2));
    function str(o, s) { for (var i = 0; i < s.length; i++) out.setUint8(o + i, s.charCodeAt(i)); }
    str(0, 'RIFF'); out.setUint32(4, 36 + len * nc * 2, true); str(8, 'WAVE'); str(12, 'fmt ');
    out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, nc, true); out.setUint32(24, sr, true);
    out.setUint32(28, sr * nc * 2, true); out.setUint16(32, nc * 2, true); out.setUint16(34, 16, true); str(36, 'data'); out.setUint32(40, len * nc * 2, true);
    var chans = []; for (var c = 0; c < nc; c++) chans.push(buf.getChannelData(c));
    var o = 44;
    for (var i = 0; i < len; i++) for (c = 0; c < nc; c++) { var v = Math.max(-1, Math.min(1, chans[c][i])); out.setInt16(o, v < 0 ? v * 0x8000 : v * 0x7fff, true); o += 2; }
    return new Blob([out], { type: 'audio/wav' });
  };

  A.resume = function () {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  };

  A.applyVolumes = function () {
    if (!this.ctx) return;
    var s = AB.Save.data.settings;
    this.master.gain.value = s.master;
    this.musicBus.gain.value = s.music * 0.55;
    this.sfxBus.gain.value = s.sfx;
  };

  // ---- primitives ----
  A.tone = function (o) {
    var ctx = this.ctx; if (!ctx) return null;
    var t = o.at || (ctx.currentTime + (o.delay || 0));
    var osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(Math.max(1, o.f0), t);
    if (o.f1) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.f1), t + (o.slide || o.dur));
    if (o.detune) osc.detune.value = o.detune;
    var vol = o.vol === undefined ? 0.3 : o.vol, att = o.attack || 0.005, dur = o.dur || 0.2;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + att);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    var node = osc;
    if (o.filter) {
      var f = ctx.createBiquadFilter(); f.type = o.filter; f.frequency.value = o.ff || 1200; f.Q.value = o.q || 1;
      if (o.ff1) f.frequency.exponentialRampToValueAtTime(o.ff1, t + dur);
      osc.connect(f); node = f;
    }
    if (o.vib) {
      var l = ctx.createOscillator(), lg = ctx.createGain();
      l.frequency.value = o.vib; lg.gain.value = o.vibAmt || 8;
      l.connect(lg); lg.connect(osc.frequency); l.start(t); l.stop(t + dur + 0.05);
    }
    node.connect(g);
    g.connect(o.dest || this.sfxBus);
    if (o.verb) g.connect(this.reverb);
    if (o.echo) g.connect(this.delay);
    osc.start(t); osc.stop(t + dur + 0.05);
    return osc;
  };

  A.noise = function (o) {
    var ctx = this.ctx; if (!ctx) return;
    var t = o.at || (ctx.currentTime + (o.delay || 0));
    var src = ctx.createBufferSource(); src.buffer = this.noiseBuf;
    var f = ctx.createBiquadFilter(); f.type = o.filter || 'lowpass';
    f.frequency.setValueAtTime(o.f0 || 2000, t); f.Q.value = o.q || 0.8;
    var dur = o.dur || 0.2;
    if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t + dur);
    var g = ctx.createGain(), vol = o.vol === undefined ? 0.3 : o.vol;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + (o.attack || 0.004));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(o.dest || this.sfxBus);
    if (o.verb) g.connect(this.reverb);
    src.start(t, Math.random() * 1.5); src.stop(t + dur + 0.05);
  };

  // ---- element flavoured launch sound ----
  A.elemLaunch = function (elem, big) {
    var v = big ? 1.3 : 1;
    switch (elem) {
      case 'fire':
        this.noise({ filter: 'lowpass', f0: 3500, f1: 500, dur: 0.38 * v, vol: 0.45 });
        this.tone({ type: 'sawtooth', f0: 220, f1: 70, dur: 0.3 * v, vol: 0.18, filter: 'lowpass', ff: 900 });
        break;
      case 'lightning':
        for (var i = 0; i < 4; i++) this.tone({ type: 'square', f0: 2400 - i * 300, f1: 150, dur: 0.07, vol: 0.12, delay: i * 0.035 });
        this.noise({ filter: 'highpass', f0: 2500, dur: 0.25, vol: 0.35 });
        break;
      case 'dark':
        this.tone({ type: 'sawtooth', f0: 120, f1: 40, dur: 0.5 * v, vol: 0.25, filter: 'lowpass', ff: 700, detune: 15 });
        this.tone({ type: 'sine', f0: 240, f1: 60, dur: 0.45 * v, vol: 0.25 });
        this.noise({ filter: 'bandpass', f0: 300, f1: 120, dur: 0.4, vol: 0.2 });
        break;
      case 'ice':
        this.tone({ type: 'sine', f0: 2600, f1: 1900, dur: 0.22, vol: 0.18, verb: true });
        this.tone({ type: 'triangle', f0: 3300, dur: 0.18, vol: 0.12, delay: 0.05, verb: true });
        this.noise({ filter: 'highpass', f0: 6000, dur: 0.22, vol: 0.25 });
        break;
      case 'dragon':
        this.tone({ type: 'sawtooth', f0: 95, f1: 62, dur: 0.6 * v, vol: 0.3, vib: 18, vibAmt: 14, filter: 'lowpass', ff: 1100 });
        this.noise({ filter: 'lowpass', f0: 1200, f1: 300, dur: 0.5, vol: 0.35 });
        break;
      case 'wind':
        this.noise({ filter: 'bandpass', f0: 300, f1: 3200, dur: 0.42 * v, vol: 0.45, q: 2 });
        break;
      case 'light':
        [880, 1320, 1760].forEach(function (f, k) { A.tone({ type: 'sine', f0: f, dur: 0.5, vol: 0.12, delay: k * 0.03, verb: true }); });
        this.noise({ filter: 'highpass', f0: 5000, dur: 0.2, vol: 0.15 });
        break;
      case 'water':
        this.noise({ filter: 'bandpass', f0: 1800, f1: 400, dur: 0.4 * v, vol: 0.4, q: 3 });
        for (var w = 0; w < 4; w++) this.tone({ type: 'sine', f0: 500 + w * 180, f1: 1400 + w * 200, dur: 0.08, vol: 0.12, delay: w * 0.05 });
        this.tone({ type: 'sine', f0: 180, f1: 90, dur: 0.35, vol: 0.2 });
        break;
      case 'cosmic':
        this.tone({ type: 'sine', f0: 600, f1: 1400, dur: 0.45, vol: 0.2, vib: 30, vibAmt: 60, verb: true });
        this.tone({ type: 'triangle', f0: 2400, f1: 3600, dur: 0.3, vol: 0.08, verb: true });
        this.tone({ type: 'sawtooth', f0: 80, f1: 50, dur: 0.4, vol: 0.15, filter: 'lowpass', ff: 600 });
        break;
    }
  };

  A.play = function (name, opt) {
    if (!this.ctx || AB.Save.data.settings.sfx <= 0) return;
    opt = opt || {};
    var e = opt.elem;
    switch (name) {
      case 'punch':
        this.noise({ filter: 'lowpass', f0: 1800, f1: 400, dur: 0.08, vol: 0.45 });
        this.tone({ f0: 170, f1: 60, dur: 0.1, vol: 0.55 }); break;
      case 'kick':
        this.noise({ filter: 'lowpass', f0: 1300, f1: 250, dur: 0.12, vol: 0.5 });
        this.tone({ f0: 130, f1: 45, dur: 0.15, vol: 0.7 }); break;
      case 'heavy':
        this.noise({ filter: 'lowpass', f0: 2200, f1: 120, dur: 0.3, vol: 0.7 });
        this.tone({ f0: 110, f1: 32, dur: 0.32, vol: 0.85 });
        this.tone({ type: 'square', f0: 1400, f1: 300, dur: 0.06, vol: 0.08 }); break;
      case 'whoosh':
        this.noise({ filter: 'bandpass', f0: 500, f1: 2400, dur: 0.15, vol: 0.2, q: 1.5 }); break;
      case 'block':
        this.tone({ type: 'square', f0: 950, f1: 700, dur: 0.06, vol: 0.12 });
        this.noise({ filter: 'highpass', f0: 3000, dur: 0.07, vol: 0.25 }); break;
      case 'parry':
        this.tone({ type: 'triangle', f0: 1200, f1: 2200, dur: 0.18, vol: 0.25, verb: true });
        this.tone({ type: 'sine', f0: 2400, dur: 0.3, vol: 0.15, delay: 0.04, verb: true }); break;
      case 'jump':
        this.tone({ f0: 280, f1: 620, dur: 0.09, vol: 0.12 }); break;
      case 'land':
        this.noise({ filter: 'lowpass', f0: 500, dur: 0.07, vol: 0.25 }); break;
      case 'dash':
        this.noise({ filter: 'bandpass', f0: 700, f1: 3000, dur: 0.18, vol: 0.3, q: 1.2 }); break;
      case 'teleport':
        this.tone({ f0: 1900, f1: 200, dur: 0.12, vol: 0.15 });
        this.tone({ f0: 300, f1: 2400, dur: 0.12, vol: 0.15, delay: 0.09 }); break;
      case 'launch':
        this.elemLaunch(e || 'fire', opt.big); break;
      case 'explosion':
        this.noise({ filter: 'lowpass', f0: 2400, f1: 70, dur: 0.85, vol: 0.9 });
        this.tone({ f0: 90, f1: 28, dur: 0.7, vol: 0.85 });
        if (e) this.elemLaunch(e); break;
      case 'bigboom':
        this.noise({ filter: 'lowpass', f0: 3000, f1: 50, dur: 1.6, vol: 1.0, verb: true });
        this.tone({ f0: 70, f1: 22, dur: 1.4, vol: 1.0 });
        this.tone({ type: 'sawtooth', f0: 55, f1: 30, dur: 1.2, vol: 0.3, filter: 'lowpass', ff: 300 }); break;
      case 'trapwarn':
        this.tone({ type: 'triangle', f0: 400, f1: 900, dur: 0.3, vol: 0.12 }); break;
      case 'transform':
        this.tone({ type: 'sawtooth', f0: 90, f1: 900, dur: 1.1, vol: 0.25, filter: 'lowpass', ff: 600, ff1: 5000 });
        this.noise({ filter: 'bandpass', f0: 200, f1: 4000, dur: 1.1, vol: 0.4 });
        [0, 4, 7, 12].forEach(function (n, k) { A.tone({ type: 'square', f0: mtof(64 + n), dur: 0.9, vol: 0.07, delay: 0.85 + k * 0.02, verb: true }); });
        this.play('bigboom'); break;
      case 'ultimate':
        [0, 3, 7].forEach(function (n) { A.tone({ type: 'sawtooth', f0: mtof(50 + n), dur: 1.2, vol: 0.12, filter: 'lowpass', ff: 2000, verb: true }); });
        this.noise({ filter: 'bandpass', f0: 4000, f1: 300, dur: 0.7, vol: 0.4 });
        this.tone({ type: 'square', f0: 1760, f1: 880, dur: 0.25, vol: 0.08 }); break;
      case 'ko':
        this.play('bigboom');
        this.tone({ type: 'sine', f0: 220, dur: 2.2, vol: 0.3, verb: true, delay: 0.1 });
        this.tone({ type: 'sine', f0: 329.6, dur: 2.2, vol: 0.2, verb: true, delay: 0.1 }); break;
      case 'gong':
        this.noise({ filter: 'bandpass', f0: 600, dur: 0.5, vol: 0.3 });
        [110, 165, 220, 277].forEach(function (f) { A.tone({ type: 'sine', f0: f, dur: 1.6, vol: 0.18, verb: true }); }); break;
      case 'thunder':
        this.noise({ filter: 'lowpass', f0: 1200, f1: 60, dur: 1.8, vol: 0.7, verb: true });
        for (var c = 0; c < 5; c++) this.noise({ filter: 'highpass', f0: 2000, dur: 0.05, vol: 0.3, delay: c * 0.06 }); break;
      case 'menu_move':
        this.tone({ type: 'square', f0: 660, dur: 0.05, vol: 0.06 }); break;
      case 'menu_select':
        this.tone({ type: 'square', f0: 880, f1: 1320, dur: 0.12, vol: 0.1 });
        this.tone({ type: 'sine', f0: 1760, dur: 0.15, vol: 0.08, delay: 0.05 }); break;
      case 'menu_back':
        this.tone({ type: 'square', f0: 600, f1: 380, dur: 0.1, vol: 0.08 }); break;
      case 'coin':
        this.tone({ type: 'square', f0: 988, dur: 0.08, vol: 0.08 });
        this.tone({ type: 'square', f0: 1319, dur: 0.25, vol: 0.08, delay: 0.08 }); break;
      case 'levelup':
        [0, 4, 7, 12, 16].forEach(function (n, k) { A.tone({ type: 'square', f0: mtof(72 + n), dur: 0.18, vol: 0.08, delay: k * 0.07, verb: true }); }); break;
      case 'victory':
        [[0, 0], [4, 0.15], [7, 0.3], [12, 0.45], [7, 0.62], [12, 0.78], [16, 0.95], [19, 1.1]].forEach(function (p) {
          A.tone({ type: 'square', f0: mtof(60 + p[0]), dur: 0.35, vol: 0.09, delay: p[1], verb: true });
          A.tone({ type: 'sawtooth', f0: mtof(48 + p[0]), dur: 0.35, vol: 0.05, delay: p[1], filter: 'lowpass', ff: 1200 });
        }); break;
      case 'defeat':
        [[7, 0], [3, 0.3], [0, 0.6], [-5, 0.9]].forEach(function (p) {
          A.tone({ type: 'triangle', f0: mtof(57 + p[0]), dur: 0.6, vol: 0.14, delay: p[1], verb: true });
        }); break;
      case 'achievement':
        [0, 7, 12, 19].forEach(function (n, k) { A.tone({ type: 'triangle', f0: mtof(76 + n), dur: 0.3, vol: 0.1, delay: k * 0.06, verb: true }); }); break;
      case 'counter':
        this.play('parry'); this.play('heavy'); break;
    }
  };

  // ---- sustained loops (charge, beams, clash) ----
  A.startLoop = function (key, kind, elem) {
    if (!this.ctx || this.loops[key]) return;
    var ctx = this.ctx, t = ctx.currentTime;
    var g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(kind === 'charge' ? 0.18 : 0.28, t + 0.15);
    var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = kind === 'charge' ? 500 : 1100;
    var base = { fire: 82, lightning: 110, dark: 55, ice: 147, dragon: 65, wind: 98, light: 131, cosmic: 73, water: 92 }[elem || 'fire'] || 80;
    var o1 = ctx.createOscillator(), o2 = ctx.createOscillator();
    o1.type = 'sawtooth'; o2.type = 'sawtooth';
    o1.frequency.value = base; o2.frequency.value = base * 1.012;
    var lfo = ctx.createOscillator(), lg = ctx.createGain();
    lfo.frequency.value = kind === 'charge' ? 7 : 13; lg.gain.value = kind === 'charge' ? 120 : 300;
    lfo.connect(lg); lg.connect(f.frequency);
    var src = ctx.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
    var nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = kind === 'charge' ? 900 : 2200; nf.Q.value = 1.2;
    var ng = ctx.createGain(); ng.gain.value = kind === 'charge' ? 0.5 : 0.7;
    if (kind === 'charge') nf.frequency.linearRampToValueAtTime(2400, t + 2.5);
    o1.connect(f); o2.connect(f); f.connect(g); src.connect(nf); nf.connect(ng); ng.connect(g);
    g.connect(this.sfxBus);
    o1.start(); o2.start(); lfo.start(); src.start();
    this.loops[key] = { g: g, nodes: [o1, o2, lfo, src] };
  };
  A.stopLoop = function (key) {
    var l = this.loops[key]; if (!l || !this.ctx) return;
    var t = this.ctx.currentTime;
    l.g.gain.cancelScheduledValues(t);
    l.g.gain.setValueAtTime(Math.max(0.0001, l.g.gain.value), t);
    l.g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    l.nodes.forEach(function (n) { try { n.stop(t + 0.25); } catch (e) {} });
    delete this.loops[key];
  };
  A.stopAllLoops = function () { for (var k in this.loops) this.stopLoop(k); };

  // ---------------- Procedural music sequencer ----------------
  var SCALES = {
    minor: [0, 2, 3, 5, 7, 8, 10], harm: [0, 2, 3, 5, 7, 8, 11], phryg: [0, 1, 3, 5, 7, 8, 10],
    dorian: [0, 2, 3, 5, 7, 9, 10], major: [0, 2, 4, 5, 7, 9, 11], lydian: [0, 2, 4, 6, 7, 9, 11]
  };
  var TRACKS = {
    menu:    { bpm: 118, root: 45, scale: 'minor',  prog: [0, 5, 2, 6], seed: 11, drums: 'half', arp: true, lead: 'square' },
    select:  { bpm: 134, root: 50, scale: 'dorian', prog: [0, 3, 6, 4], seed: 23, drums: 'drive', arp: true, lead: 'square' },
    city:    { bpm: 152, root: 40, scale: 'minor',  prog: [0, 5, 3, 4], seed: 31, drums: 'drive', arp: true, lead: 'saw' },
    temple:  { bpm: 140, root: 50, scale: 'phryg',  prog: [0, 1, 0, 6], seed: 41, drums: 'taiko', arp: false, lead: 'triangle', penta: true },
    volcano: { bpm: 164, root: 40, scale: 'phryg',  prog: [0, 1, 5, 1], seed: 53, drums: 'metal', arp: false, lead: 'saw' },
    ice:     { bpm: 136, root: 47, scale: 'dorian', prog: [0, 6, 5, 4], seed: 61, drums: 'drive', arp: true, lead: 'triangle' },
    forest:  { bpm: 126, root: 43, scale: 'dorian', prog: [0, 3, 4, 3], seed: 71, drums: 'half', arp: true, lead: 'triangle', penta: true },
    space:   { bpm: 144, root: 41, scale: 'lydian', prog: [0, 1, 5, 4], seed: 83, drums: 'drive', arp: true, lead: 'square' },
    castle:  { bpm: 158, root: 42, scale: 'harm',   prog: [0, 5, 3, 4], seed: 97, drums: 'metal', arp: false, lead: 'saw' },
    arena:   { bpm: 166, root: 45, scale: 'minor',  prog: [0, 5, 6, 4], seed: 103, drums: 'drive', arp: true, lead: 'saw' },
    boss:    { bpm: 172, root: 38, scale: 'harm',   prog: [0, 1, 4, 5], seed: 109, drums: 'metal', arp: true, lead: 'saw' }
  };

  function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  function buildTrack(cfg) {
    var sc = SCALES[cfg.scale], r = rng(cfg.seed);
    function deg(d) { var o = Math.floor(d / 7); var i = ((d % 7) + 7) % 7; return sc[i] + 12 * o; }
    var melody = []; // 4 bars * 16 steps (motif A, A', B, A'')
    function phrase() {
      var p = [], step = 0;
      while (step < 16) {
        var len = [1, 2, 2, 2, 3, 4][Math.floor(r() * 6)];
        if (step + len > 16) len = 16 - step;
        var rest = r() < 0.22;
        var d = Math.floor(r() * 9) - 1;
        if (cfg.penta) d = [0, 2, 3, 4, 6, 7, 9][Math.floor(r() * 7)];
        p.push({ s: step, len: len, d: rest ? null : d });
        step += len;
      }
      return p;
    }
    var A1 = phrase(), B1 = phrase();
    var A2 = A1.map(function (n) { return { s: n.s, len: n.len, d: n.d === null ? null : (r() < 0.3 ? n.d + 1 : n.d) }; });
    melody = [A1, A2, B1, A2];
    return { cfg: cfg, deg: deg, melody: melody };
  }

  A.music = function (name) {
    if (!this.ctx) return;
    if (this.track && this.track.name === name) return;
    this.stopMusic();
    var cfg = TRACKS[name] || TRACKS.menu;
    var tr = buildTrack(cfg);
    tr.name = name; tr.step = 0; tr.bar = 0; tr.next = this.ctx.currentTime + 0.08;
    tr.out = this.ctx.createGain(); tr.out.gain.value = 1; tr.out.connect(this.musicBus);
    this.track = tr;
    var self = this;
    this.timer = setInterval(function () { self._schedule(); }, 25);
  };

  A.stopMusic = function () {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    if (this.track && this.ctx) {
      var g = this.track.out, t = this.ctx.currentTime;
      g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + 0.4);
      setTimeout(function () { try { g.disconnect(); } catch (e) {} }, 600);
    }
    this.track = null;
  };

  A._schedule = function () {
    var tr = this.track, ctx = this.ctx; if (!tr || !ctx) return;
    var spb = 60 / tr.cfg.bpm / 4;
    while (tr.next < ctx.currentTime + 0.14) {
      this._step(tr, tr.step, tr.next, spb);
      tr.next += spb;
      tr.step++;
      if (tr.step >= 16) { tr.step = 0; tr.bar++; }
    }
  };

  A._step = function (tr, s, t, spb) {
    var c = tr.cfg, out = tr.out, deg = tr.deg;
    var chordDeg = c.prog[tr.bar % c.prog.length];
    var root = c.root + deg(chordDeg);
    var intro = tr.bar < 1;
    // ---- drums ----
    var kick = false, snare = false, hat = (s % 2 === 0), ohat = false;
    if (c.drums === 'drive') { kick = s === 0 || s === 6 || s === 8 || s === 11; snare = s === 4 || s === 12; ohat = s === 14; }
    else if (c.drums === 'half') { kick = s === 0 || s === 10; snare = s === 8; hat = s % 4 === 2 || s % 4 === 0; }
    else if (c.drums === 'metal') { kick = s % 2 === 0 && s !== 4 && s !== 12; snare = s === 4 || s === 12; hat = true; }
    else if (c.drums === 'taiko') { kick = s === 0 || s === 3 || s === 8 || s === 10 || s === 11; snare = s === 12; hat = s % 4 === 2; }
    if (intro && s < 8) { snare = false; }
    if (kick) this.tone({ at: t, f0: 140, f1: 42, dur: 0.18, slide: 0.12, vol: 0.7, dest: out });
    if (snare) {
      this.noise({ at: t, filter: 'highpass', f0: 1200, dur: 0.16, vol: 0.35, dest: out });
      this.tone({ at: t, type: 'triangle', f0: 220, f1: 160, dur: 0.1, vol: 0.25, dest: out });
    }
    if (hat) this.noise({ at: t, filter: 'highpass', f0: 7000, dur: ohat ? 0.18 : 0.04, vol: 0.12, dest: out });
    if (c.drums === 'taiko' && (s === 0 || s === 8)) this.tone({ at: t, f0: 90, f1: 60, dur: 0.5, vol: 0.4, dest: out });
    // ---- bass (8ths with octave pops) ----
    if (s % 2 === 0) {
      var oct = (s === 6 || s === 14) ? 12 : 0;
      this.tone({ at: t, type: 'sawtooth', f0: mtof(root - 12 + oct), dur: spb * 1.8, vol: 0.2, filter: 'lowpass', ff: 520, q: 4, dest: out });
    }
    // ---- pad ----
    if (s === 0) {
      [0, 2, 4].forEach(function (k) {
        var n = c.root + 12 + deg(chordDeg + k);
        A.tone({ at: t, type: 'sawtooth', f0: mtof(n), dur: spb * 16, attack: 0.25, vol: 0.035, filter: 'lowpass', ff: 1400, detune: k * 4 - 4, dest: out });
      });
    }
    // ---- arpeggio ----
    if (c.arp && !intro) {
      var k2 = [0, 2, 4, 7][s % 4];
      var an = c.root + 24 + deg(chordDeg + (k2 === 7 ? 0 : k2)) + (k2 === 7 ? 12 : 0);
      this.tone({ at: t, type: 'square', f0: mtof(an), dur: spb * 0.9, vol: 0.025, filter: 'lowpass', ff: 3000, dest: out });
    }
    // ---- lead melody ----
    if (tr.bar >= 2) {
      var ph = tr.melody[tr.bar % 4];
      for (var i = 0; i < ph.length; i++) {
        var nt = ph[i];
        if (nt.s === s && nt.d !== null) {
          var m = c.root + 24 + deg(chordDeg + nt.d);
          var type = c.lead === 'saw' ? 'sawtooth' : c.lead;
          var o = this.tone({ at: t, type: type, f0: mtof(m), dur: spb * nt.len * 0.95, attack: 0.01, vol: c.lead === 'triangle' ? 0.1 : 0.055, filter: 'lowpass', ff: 2600, dest: out, echo: true, vib: 5.5, vibAmt: 4 });
        }
      }
    }
  };

  AB.Audio = A;
})(window.AB);
