/* Offline support: caches the whole game so it runs without internet once opened */
const CACHE = 'anime-battle-v4';
const FILES = ["./", "index.html", "maintenance.js", "manifest.webmanifest", "css/style.css", "js/lib/phaser.min.js", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "icons/apple-touch-icon.png", "js/ai.js", "js/art.js", "js/audio.js", "js/config.js", "js/effects.js", "js/fighter.js", "js/i18n.js", "js/input.js", "js/main.js", "js/projectiles.js", "js/stages.js", "js/storage.js", "js/ui.js", "js/scenes/boot.js", "js/scenes/fight.js", "js/scenes/hud.js", "js/scenes/intro.js", "js/scenes/menu.js", "js/scenes/progress.js", "js/scenes/result.js", "js/scenes/select.js", "js/scenes/settings.js", "js/scenes/story.js", "js/scenes/tournament.js"];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
