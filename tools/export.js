/* Renders the game's procedural art and audio to downloadable files */
(function (AB) {
  AB.Save.load();
  var out = document.getElementById('out'), status = document.getElementById('status');
  window.__assets = [];
  function add(path, blob) {
    window.__assets.push({ path: path, blob: blob });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = path.split('/').pop(); a.textContent = path;
    out.appendChild(a);
  }
  function dataUrlToBlob(u) { var b = atob(u.split(',')[1]), arr = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) arr[i] = b.charCodeAt(i); return new Blob([arr], { type: 'image/png' }); }

  var scene;
  class ExportScene extends Phaser.Scene {
    constructor() { super('Export'); }
    create() { AB.makeTextures(this); scene = this; }
  }
  var game = new Phaser.Game({ type: Phaser.CANVAS, parent: 'game', width: 1280, height: 720, transparent: true, scale: { mode: Phaser.Scale.FIT }, scene: [ExportScene] });

  function frame() { return new Promise(function (r) { setTimeout(r, 60); }); }
  function snap(x, y, w, h) { return new Promise(function (res) { game.renderer.snapshotArea(x, y, w, h, function (img) { res(img.src); }); }); }
  function clearAll() { scene.children.removeAll(true); }

  async function exportImages() {
    status.textContent = '...';
    var poses = [['idle', 0], ['victory', 0], ['charge', 1], ['victory', 2], ['beamhold', 0]];
    for (var i = 0; i < AB.CHARS.length; i++) {
      var ch = AB.CHARS[i];
      for (var c = 0; c < 3; c++) {
        for (var p = 0; p < (c === 0 ? poses.length : 1); p++) {
          clearAll();
          var pose = poses[p], tl = pose[1];
          var con = scene.add.container(320, 600).setScale(2.4);
          if (tl) { var au = scene.add.graphics(); AB.drawAura(au, AB.col.mix(ch.tHair[tl - 1], AB.ELEMENTS[ch.elem].color, 0.35), 1.3, 1.2, 16); con.add(au); }
          var g = scene.add.graphics(); con.add(g);
          AB.drawFighter(g, ch, AB.POSES[pose[0]], { costume: c, tl: tl, time: 1.3, ground: true, mouth: pose[0] !== 'idle' });
          await frame();
          var name = c === 0 ? ch.id + '_' + pose[0] + (tl ? '_t' + tl : '') : ch.id + '_costume' + (c + 1);
          add('assets/characters/' + name + '.png', dataUrlToBlob(await snap(0, 0, 640, 640)));
        }
      }
      clearAll();
      var pg = scene.add.graphics(); pg.x = 256; pg.y = 270; pg.setScale(4);
      AB.drawPortrait(pg, ch, {});
      await frame();
      add('assets/portraits/' + ch.id + '.png', dataUrlToBlob(await snap(0, 0, 512, 512)));
    }
    for (var s = 0; s < AB.STAGES.length; s++) {
      clearAll();
      var st = new AB.Stage(scene, AB.STAGES[s].id, true).build();
      await frame();
      add('assets/stages/' + AB.STAGES[s].id + '.png', dataUrlToBlob(await snap(0, 0, 1280, 720)));
    }
    clearAll();
    status.textContent = 'images done';
    window.__imagesDone = true;
  }

  async function exportSounds() {
    status.textContent = '...';
    var sfx = ['punch', 'kick', 'heavy', 'whoosh', 'block', 'parry', 'jump', 'land', 'dash', 'teleport', 'explosion', 'bigboom', 'transform', 'ultimate', 'ko', 'gong', 'thunder',
      'trapwarn', 'menu_move', 'menu_select', 'menu_back', 'coin', 'levelup', 'victory', 'defeat', 'achievement'];
    var long = { bigboom: 2.2, transform: 2.6, ko: 3, gong: 2, thunder: 2.2, victory: 2, defeat: 2 };
    for (var i = 0; i < sfx.length; i++) {
      var buf = await AB.Audio.renderSfx(sfx[i], {}, long[sfx[i]] || 1.2);
      add('assets/audio/sfx/' + sfx[i] + '.wav', AB.Audio.toWav(buf));
    }
    var els = Object.keys(AB.ELEMENTS);
    for (i = 0; i < els.length; i++) {
      var b2 = await AB.Audio.renderSfx('launch', { elem: els[i], big: true }, 1.2);
      add('assets/audio/sfx/power_' + els[i] + '.wav', AB.Audio.toWav(b2));
    }
    var tracks = AB.Audio.trackNames();
    for (i = 0; i < tracks.length; i++) {
      var b3 = await AB.Audio.renderTrack(tracks[i], 8);
      add('assets/audio/music/' + tracks[i] + '.wav', AB.Audio.toWav(b3));
    }
    status.textContent = 'sounds done';
    window.__soundsDone = true;
  }
  document.getElementById('img').onclick = exportImages;
  document.getElementById('snd').onclick = exportSounds;
  window.__exportImages = exportImages; window.__exportSounds = exportSounds;
  window.__blobB64 = function (i) {
    return new Promise(function (res) { var r = new FileReader(); r.onload = function () { res(r.result.split(',')[1]); }; r.readAsDataURL(window.__assets[i].blob); });
  };
})(window.AB);
