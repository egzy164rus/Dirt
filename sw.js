// Service worker: network-first documents, cache-first app assets.
// The app is 100% self-contained (no CDN) — safe to cache everything.
const CACHE = 'dirt-town-v5';
const SHELL = [
  './index.html',
  './app.css',
  './manifest.webmanifest',
  './src/audio/audio.js',
  './src/core/renderer/camera.js',
  './src/core/renderer/gl.js',
  './src/core/renderer/mesh.js',
  './src/core/renderer/renderer.js',
  './src/core/renderer/rhi.js',
  './src/core/renderer/shader.js',
  './src/core/world.js',
  './src/engine/log.js',
  './src/engine/math.js',
  './src/engine/rng.js',
  './src/game/contracts.js',
  './src/game/economy.js',
  './src/game/game.js',
  './src/game/scene.js',
  './src/main.js',
  './src/save/saver.js',
  './src/ui/controls.js',
  './src/ui/hud.js',
  './src/ui/joystick.js',
  './src/ui/minimap.js',
  './src/ui/screens.js',
  './src/ui/icons.js',
  './src/ui/machine-art.js',
  './src/ui/toast.js',
  './src/vehicles/bulldozer.js',
  './src/vehicles/excavator.js',
  './src/vehicles/factory.js',
  './src/vehicles/vehiclebase.js',
  './src/world/heightfield.js',
  './src/world/materials.js',
  './src/world/terrainmesh.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  if (!e.request.url.startsWith(self.location.origin)) return;
  // Navigations: network-first so deploys land immediately; fall back to cache offline.
  const isNav = e.request.mode === 'navigate' || e.request.destination === 'document';
  if (isNav) {
    e.respondWith(
      fetch(e.request).then(resp => {
        if (resp && resp.status === 200) {
          const clone = resp.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone));
        }
        return resp;
      }).catch(() => caches.match(e.request).then(c => c || caches.match('./index.html')))
    );
    return;
  }
  // Assets: stale-while-revalidate. Serve the cached copy instantly, but always
  // refresh it in the background so the next launch has the current build.
  e.respondWith(
    caches.match(e.request).then(cached => {
      const network = fetch(e.request).then(resp => {
        if (resp && resp.status === 200 && resp.type === 'basic') {
          const clone = resp.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone));
        }
        return resp;
      }).catch(() => cached);
      return cached || network;
    })
  );
});
