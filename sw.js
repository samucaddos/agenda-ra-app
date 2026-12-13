/* Service worker da Agenda RA Dourados.
   Guarda só a "casca" do aplicativo (ícones, tela de abertura e tela sem conexão).
   A agenda em si vem sempre ao vivo do Google, então as reuniões nunca ficam desatualizadas. */
const VERSAO = 'agenda-ra-v1';
const CASCA = [
  './',
  './index.html',
  './offline.html',
  './manifest.webmanifest',
  './icones/logo.jpg',
  './icones/icone-192.png',
  './icones/icone-512.png',
  './icones/apple-touch-icon.png',
  './icones/favicon-32.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(CASCA)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n !== VERSAO).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // a agenda do Google passa direto, sem cache

  if (req.mode === 'navigate') {
    // Página: tenta a rede primeiro (pega a versão nova); sem internet, usa a cópia ou a tela "sem conexão"
    e.respondWith(
      fetch(req)
        .then((r) => { const copia = r.clone(); caches.open(VERSAO).then((c) => c.put('./index.html', copia)); return r; })
        .catch(() => caches.match('./index.html').then((r) => r || caches.match('./offline.html')))
    );
    return;
  }
  // Ícones e arquivos fixos: cópia guardada primeiro
  e.respondWith(caches.match(req).then((r) => r || fetch(req)));
});
