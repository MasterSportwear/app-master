// Guarda o app no aparelho para abrir sem internet. Ao publicar mudanças, troque a versão.
const V = 'app-master-3';
const ARQ = ['./', 'index.html', 'app.css', 'config.js', 'manifest.webmanifest', 'js/track.js', 'js/dados.js', 'js/app.js', 'vendor/leaflet.js', 'vendor/leaflet.css', 'vendor/supabase.js',
  'img/escudo.png', 'img/logo.png', 'img/simbolo.png', 'img/simbolo-preto.png', 'img/icone-192.png',
  'fonts/saira-latin-400-normal.woff2', 'fonts/saira-latin-600-normal.woff2', 'fonts/saira-condensed-latin-700-normal.woff2', 'fonts/saira-condensed-latin-800-normal.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(ARQ)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('app-master-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // mapa e banco vão direto à rede
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const c = r.clone(); caches.open(V).then(k => k.put(u.origin + u.pathname, c)); }
    return r;
  }).catch(async () => (await caches.match(u.origin + u.pathname)) || caches.match('index.html')));
});
