/* Service worker do Cine Piauí: só existe pra o site poder ser instalado na tela inicial.
   Não guarda nada em cache: tudo vem sempre da internet, como no navegador. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || e.request.mode !== 'navigate') return;
  e.respondWith(fetch(e.request).catch(() => new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body style="font-family:sans-serif;padding:24px;background:#f7f2e9;color:#1b1411"><h1 style="color:#c8102e">Sem internet</h1><p>O Cine Piauí precisa de internet. Confere a conexão e tenta de novo.</p>', { headers: { 'content-type': 'text/html; charset=utf-8' } })));
});
