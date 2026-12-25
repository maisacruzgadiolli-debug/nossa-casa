/* Guarda o app no aparelho para abrir sem internet. Os dados do banco não passam por aqui. */
const CACHE = 'nossa-casa-v2';
const SDK = ['app', 'auth', 'firestore'].map(n => `https://www.gstatic.com/firebasejs/10.12.2/firebase-${n}.js`);
const PAGINA = './';
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then(c => c.addAll([PAGINA, 'manifest.json', 'icone-192.png']).then(() => c.addAll(SDK).catch(() => {}))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then(n => Promise.all(n.filter(x => x.startsWith('nossa-casa-') && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const req = e.request; if (req.method !== 'GET') return;
  const u = new URL(req.url);
  const fixo = (u.host === 'www.gstatic.com' && u.pathname.startsWith('/firebasejs/')) || u.host === 'fonts.googleapis.com' || u.host === 'fonts.gstatic.com';
  if (fixo) { /* arquivos que não mudam: usa o guardado */
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(n => { const copia = n.clone(); caches.open(CACHE).then(c => c.put(req, copia)); return n; })));
  } else if (u.origin === self.location.origin) { /* o app: tenta a versão nova; sem sinal, usa a guardada */
    const chave = req.mode === 'navigate' ? PAGINA : req;
    const rede = fetch(req.url, {cache: 'no-cache'}).then(async n => { if (n.ok) await (await caches.open(CACHE)).put(chave, n.clone()); return n; });
    e.waitUntil(rede.catch(() => {}));
    const espera = new Promise((_, falha) => setTimeout(falha, 3500));
    e.respondWith(Promise.race([rede, espera]).catch(() => caches.match(chave).then(r => r || rede)));
  }
});
