/* Game bootstrap */
(function (AB) {
  var params = new URLSearchParams(location.search);
  AB.autoTest = params.has('autotest');
  AB.skipIntro = params.has('skipintro') || AB.autoTest;
  AB.autoStart = params.has('autostart') || AB.autoTest;

  // pre-load settings so quality can shape the renderer
  AB.Save.load();
  var q = AB.Save.data.settings.quality;

  var config = {
    type: params.has('canvas') ? Phaser.CANVAS : Phaser.AUTO,
    parent: 'game',
    width: AB.W,
    height: AB.H,
    backgroundColor: '#000000',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    fps: { target: 60, smoothStep: true },
    render: { antialias: q !== 'low', powerPreference: 'high-performance', roundPixels: false },
    input: { activePointers: 5 },
    disableContextMenu: true,
    scene: [AB.BootScene, AB.SplashScene, AB.IntroScene, AB.MenuScene, AB.SelectScene, AB.StageSelectScene,
      AB.FightScene, AB.HUDScene, AB.ResultScene, AB.StoryScene, AB.TournamentScene, AB.SettingsScene, AB.ProgressScene]
  };
  if (q === 'low') config.resolution = 1;

  // Phones: on the first touch go fullscreen and lock to landscape (where the browser allows it)
  AB.mobile = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  AB.goFullscreen = function () {
    try {
      var el = document.documentElement, rq = el.requestFullscreen || el.webkitRequestFullscreen;
      var after = function () { try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function () {}); } catch (e) {} };
      if (!document.fullscreenElement && !document.webkitFullscreenElement && rq) { var r = rq.call(el); if (r && r.then) r.then(after).catch(function () {}); else after(); }
      else after();
    } catch (e) {}
  };
  if (AB.mobile) {
    var once = function () { AB.goFullscreen(); window.removeEventListener('touchend', once); };
    window.addEventListener('touchend', once);
  }
  // Offline / install support (PWA)
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol) && window.self === window.top) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }

  window.addEventListener('load', function () {
    if (window.AB_MAINTENANCE && !params.has('dev')) {
      var m = document.getElementById('maint'), msg = window.AB_MAINTENANCE_MSG || {};
      document.getElementById('maint-ar').textContent = msg.ar || 'اللعبة تحت الصيانة، نعود قريباً';
      document.getElementById('maint-en').textContent = msg.en || 'Under maintenance, back soon';
      m.hidden = false;
      var rot = document.getElementById('rotate'); if (rot) rot.remove();
      return;
    }
    AB.game = new Phaser.Game(config);
    var rot = document.getElementById('rotate');
    if (rot) rot.querySelector('span').textContent = AB.t('rotate');
  });
})(window.AB);
