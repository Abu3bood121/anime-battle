/* Tournament: 8-fighter bracket (quarter-final, semi-final, final) */
(function (AB) {
  var W = AB.W, H = AB.H;

  var Tour = {
    create: function (pchar) {
      var others = AB.CHARS.map(function (c) { return c.id; }).filter(function (id) { return id !== pchar; });
      for (var i = others.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = others[i]; others[i] = others[j]; others[j] = t; }
      var slots = [pchar].concat(others.slice(0, 7));
      var pos = Math.floor(Math.random() * 8), tmp = slots[pos]; slots[pos] = slots[0]; slots[0] = tmp;
      AB.Flow.tour = { rounds: [slots], round: 0, player: pchar, alive: true, champion: false };
    },
    // current opponent of the player
    opponent: function () {
      var T = AB.Flow.tour, r = T.rounds[T.round], i = r.indexOf(T.player);
      return r[i % 2 ? i - 1 : i + 1];
    },
    setupFight: function () {
      var T = AB.Flow.tour, F = AB.Flow;
      var opp = this.opponent();
      F.mode = 'tournament';
      F.p2 = { char: opp, costume: Math.floor(Math.random() * 3), cpu: true, diff: Math.min(3, (F.diff || 0) + (T.round === 2 ? 1 : 0)), hp: T.round === 2 ? 1.25 : 1, boss: T.round === 2 };
      if (T.round === 2) F.stage = 'arena';
      else { var st = AB.Save.data.unlockedStages; F.stage = st[Math.floor(Math.random() * st.length)]; }
    },
    result: function (won) {
      var T = AB.Flow.tour;
      if (!won) { T.alive = false; return 'out'; }
      var r = T.rounds[T.round], next = [];
      for (var i = 0; i < r.length; i += 2) {
        if (r[i] === T.player || r[i + 1] === T.player) next.push(T.player);
        else next.push(Math.random() < 0.5 ? r[i] : r[i + 1]);
      }
      T.rounds.push(next); T.round++;
      if (next.length === 1) { T.champion = true; return 'champion'; }
      return 'next';
    },
    retry: function () { AB.Flow.tour.alive = true; this.setupFight(); }
  };
  AB.Tour = Tour;

  class TournamentScene extends Phaser.Scene {
    constructor() { super('Tournament'); }
    create() {
      var s = this, T = AB.Flow.tour;
      AB.UI.fadeIn(this);
      AB.Audio.music(T.champion ? 'menu' : 'select');
      AB.UI.background(this, { colors: [0x0a0614, 0x1c1040, 0x3a1a20, 0x060208], ray: 0xffd23a });
      AB.UI.title(this, AB.t('tournament'), 46, 44);
      this.t = 0;
      var g = this.add.graphics().setDepth(5);
      var colX = [150, 430, 850, 1130];
      var labels = [AB.t('quarter'), AB.t('semi'), AB.t('final'), AB.t('champion')];
      // draw bracket: rounds[0] (8) on two halves
      var rounds = T.rounds;
      function slotPos(r, i, n) {
        // left half / right half layout
        var half = n / 2, left = i < half, k = left ? i : i - half;
        var x = r === 3 ? W / 2 : (left ? [140, 330, 520][r] : [W - 140, W - 330, W - 520][r]);
        var span = 430, top = 130;
        var y = top + (k + 0.5) * span / Math.max(1, half);
        if (n === 1) { x = W / 2; y = 330; }
        return { x: x, y: y };
      }
      for (var r = 0; r < rounds.length; r++) {
        var list = rounds[r], n = list.length;
        for (var i = 0; i < n; i++) {
          var p = slotPos(r, i, n), id = list[i];
          var isP = id === T.player;
          if (r + 1 < rounds.length || (r < 3 && n > 1)) {
            var q = slotPos(r + 1, Math.floor(i / 2), n / 2);
            var won = rounds[r + 1] && rounds[r + 1][Math.floor(i / 2)] === id;
            g.lineStyle(won ? 4 : 2, won ? 0xffd23a : 0x4a4a6a, 1);
            g.lineBetween(p.x, p.y, (p.x + q.x) / 2, p.y); g.lineBetween((p.x + q.x) / 2, p.y, (p.x + q.x) / 2, q.y); g.lineBetween((p.x + q.x) / 2, q.y, q.x, q.y);
          }
          this.slot(p.x, p.y, AB.CHAR[id], isP, r === rounds.length - 1 && n === 1, r < rounds.length - 1 && rounds[r + 1].indexOf(id) < 0);
        }
      }
      var st = T.champion ? AB.t('champion') : (!T.alive ? AB.t('eliminated') : labels[T.round]);
      var stt = this.add.text(W / 2, H - 120, st, AB.style(T.champion ? 60 : 34, T.champion ? '#ffd23a' : '#ffffff', { fontStyle: 'bold' })).setOrigin(0.5).setDepth(20);
      if (T.champion) { stt.setShadow(0, 0, '#ff7a2a', 24, true, true); AB.Audio.play('victory'); }
      var btns = [];
      if (!T.champion && T.alive) {
        var opp = Tour.opponent();
        this.add.text(W / 2, H - 80, AB.tr(AB.CHAR[T.player].name) + '  VS  ' + AB.tr(AB.CHAR[opp].name), AB.style(24, '#ffd23a')).setOrigin(0.5).setDepth(20);
        btns.push(AB.UI.button(this, W / 2 + 170, H - 32, 300, 46, AB.t('nextFight'), function () { Tour.setupFight(); AB.UI.go(s, 'Fight'); }, { size: 20 }));
      }
      btns.push(AB.UI.button(this, T.champion || !T.alive ? W / 2 : W / 2 - 170, H - 32, 300, 46, AB.t('quit'), function () { AB.UI.go(s, 'Menu'); }, { size: 20 }));
      this.menu = new AB.UI.Menu(this, btns, { cols: 2, onBack: function () { AB.UI.go(s, 'Menu'); } });
    }
    slot(x, y, ch, isP, champ, out) {
      var g = this.add.graphics().setDepth(10);
      var r = champ ? 56 : 34;
      g.fillStyle(isP ? 0xff5a4a : 0x2a2a44, 1); g.fillCircle(x, y, r + 4);
      g.fillStyle(AB.ELEMENTS[ch.elem].dark, 1); g.fillCircle(x, y, r);
      var pg = this.add.graphics().setDepth(11); pg.x = x; pg.y = y + 4; pg.setScale(r / 50);
      AB.drawPortrait(pg, ch, { costume: isP ? AB.Flow.p1.costume : 0 });
      var m = this.make.graphics(); m.fillStyle(0xffffff); m.fillCircle(x, y, r); pg.setMask(m.createGeometryMask());
      if (out) { pg.setAlpha(0.3); g.lineStyle(4, 0xff3a3a, 0.8); g.lineBetween(x - r * 0.7, y - r * 0.7, x + r * 0.7, y + r * 0.7); }
      this.add.text(x, y + r + 14, AB.tr(ch.name), AB.style(champ ? 24 : 15, isP ? '#ffb0a0' : '#ffffff')).setOrigin(0.5).setDepth(12);
      if (champ) { var e = this.add.particles(x, y, 'star4', { speed: { min: 60, max: 200 }, lifespan: 1200, scale: { start: 0.6, end: 0 }, tint: 0xffd23a, frequency: 60, blendMode: 'ADD' }).setDepth(9); }
    }
    update(t, d) { this.menu.update(d / 1000); }
  }
  AB.TournamentScene = TournamentScene;
})(window.AB);
