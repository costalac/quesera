// Guarda la app en el celular para que abra rápido y aunque se caiga la señal.
// Al construir la app (npm run build) se llenan ARCHIVOS y la versión de CACHE.
const CACHE = 'quesera-03cd0ef4f5';
const ARCHIVOS = ["./","./assets/cormorant-garamond-latin-700-normal-DajfzrDU.woff2","./assets/index-BaUCEl8Y.js","./assets/index-CY90X0ns.css","./assets/inter-latin-wght-normal-B-_oQOMI.woff2","./assets/jspdf.es.min-_XgU9EDA.js","./icon.svg","./logo-comprobante.png","./manifest.webmanifest"];
const ESPERA_RED = 4000; // con señal mala, a los 4 s abre lo guardado
const IGUAL = { ignoreVary: true }; // la página pide los archivos con otros encabezados que al guardarlos

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((nombres) => Promise.all(nombres.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

function guardar(llave, res) {
  if (res && res.ok) {
    const copia = res.clone();
    caches.open(CACHE).then((c) => c.put(llave, copia));
  }
  return res;
}

function conLimite(promesa, ms) {
  return new Promise((ok, falla) => {
    const t = setTimeout(() => falla(new Error('lento')), ms);
    promesa.then((r) => { clearTimeout(t); ok(r); }, (e) => { clearTimeout(t); falla(e); });
  });
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.location.origin)) return;

  // La página: primero la red (para tener la última versión), pero sin esperar de más.
  if (req.mode === 'navigate') {
    const red = fetch(req).then((res) => guardar('./', res));
    e.respondWith(conLimite(red, ESPERA_RED).catch(() => caches.match('./', IGUAL).then((r) => r || red)));
    return;
  }

  // Archivos con huella en el nombre (assets/…): nunca cambian, se sirven de lo guardado.
  if (new URL(req.url).pathname.includes('/assets/')) {
    e.respondWith(caches.match(req, IGUAL).then((r) => r || fetch(req).then((res) => guardar(req, res))));
    return;
  }

  // Lo demás (ícono, manifiesto): red y, si no hay, lo guardado.
  e.respondWith(fetch(req).then((res) => guardar(req, res)).catch(() => caches.match(req, IGUAL)));
});
