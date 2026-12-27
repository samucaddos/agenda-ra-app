/* Service worker da Agenda RA Dourados.
   Guarda só a "casca" do aplicativo (ícones, tela de abertura e tela sem conexão)
   e mostra os lembretes das reuniões com a notificação do próprio celular.
   A agenda em si vem sempre ao vivo do Google, então as reuniões nunca ficam desatualizadas. */
const VERSAO = 'agenda-ra-v12';
const ESTADO = 'lembretes-estado'; // preferências e lembretes já mostrados (não é apagado nas atualizações)
const AGENDA = 'https://script.google.com/macros/s/AKfycbzfvQeNNnQNIkzHGkSXYrzidkPoAON3SomVIr8iwSEHNIpHBuiR0zGsUUyKGc6k2vo/exec';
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
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(CASCA.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n !== VERSAO && n !== ESTADO).map((n) => caches.delete(n))))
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
      fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }) // confere sempre se há versão nova
        .then((r) => { const copia = r.clone(); caches.open(VERSAO).then((c) => c.put('./index.html', copia)); return r; })
        .catch(() => caches.match('./index.html').then((r) => r || caches.match('./offline.html')))
    );
    return;
  }
  // Ícones e arquivos fixos: cópia guardada primeiro
  e.respondWith(caches.match(req).then((r) => r || fetch(req)));
});

/* ================= Lembretes das reuniões ================= */
async function lerEstado(nome, padrao) {
  try { const c = await caches.open(ESTADO); const r = await c.match('./_' + nome); return r ? await r.json() : padrao; } catch (e) { return padrao; }
}
async function gravarEstado(nome, valor) {
  try { const c = await caches.open(ESTADO); await c.put('./_' + nome, new Response(JSON.stringify(valor), { headers: { 'Content-Type': 'application/json' } })); } catch (e) {}
}
async function idDe(endpoint) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint));
  return Array.from(new Uint8Array(h)).map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
}
function opcoes(m) {
  return {
    body: m.b || '',
    tag: m.tag || 'agenda-ra',
    icon: 'icones/icone-192.png',
    lang: 'pt-BR',
    vibrate: [200, 100, 200],
    data: { url: './?origem=lembrete' }
    // sem "silent": toca o som de notificação escolhido nas configurações do celular
  };
}
async function mostrarLembretes() {
  let msgs = null;
  try {
    const sub = await self.registration.pushManager.getSubscription();
    if (sub) {
      const id = await idDe(sub.endpoint);
      const r = await fetch(AGENDA + '?formato=push_msgs&s=' + id, { cache: 'no-store' });
      const j = await r.json();
      if (j && j.ok) msgs = j.msgs || [];
    }
  } catch (e) { msgs = null; }

  if (msgs === null) {
    // Sem internet para buscar o texto: avisa mesmo assim
    return self.registration.showNotification('Agenda RA', opcoes({ b: 'Você tem um lembrete de reunião. Toque para abrir a agenda.', tag: 'agenda-ra' }));
  }
  const agora = Date.now();
  const vistos = await lerEstado('vistos', {});
  const novas = msgs.filter((m) => m && !vistos[m.tag + '|' + m.ts] && agora - m.ts < 12 * 3600 * 1000).slice(-4);
  for (const m of novas) {
    await self.registration.showNotification(m.t || 'Agenda RA', opcoes(m));
    vistos[m.tag + '|' + m.ts] = agora;
  }
  Object.keys(vistos).forEach((k) => { if (agora - vistos[k] > 36 * 3600 * 1000) delete vistos[k]; });
  await gravarEstado('vistos', vistos);
}

self.addEventListener('push', (e) => { e.waitUntil(mostrarLembretes()); });

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const alvo = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((lista) => {
      for (const c of lista) { if ('focus' in c) return c.focus(); }
      return self.clients.openWindow ? self.clients.openWindow(alvo) : null;
    })
  );
});

// O navegador às vezes troca o endereço de entrega: inscreve de novo com as mesmas preferências
self.addEventListener('pushsubscriptionchange', (e) => {
  e.waitUntil((async () => {
    const cfg = await lerEstado('cfg', null);
    if (!cfg || !cfg.ativo || !cfg.chave) return;
    const b64 = cfg.chave.replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(b64 + '='.repeat((4 - b64.length % 4) % 4));
    const chave = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const sub = e.newSubscription || await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chave });
    const dados = JSON.stringify({ endpoint: sub.endpoint, keys: sub.toJSON().keys, prefs: cfg.prefs });
    await fetch(AGENDA + '?formato=push_inscrever&s=' + (cfg.id || '') + '&d=' + encodeURIComponent(dados), { cache: 'no-store' });
  })());
});
