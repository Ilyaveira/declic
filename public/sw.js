// Service worker de Déclic : rend l'app installable et jouable hors ligne (sauf les parties à plusieurs).
// Pages et paquet de cartes : réseau d'abord (pour recevoir les mises à jour), cache en secours.
// Fichiers statiques (noms versionnés par Vite) : cache d'abord.
const CACHE = "declic-v7";
const RESEAU_D_ABORD = ["cartes.enc.json"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(["./", "./manifest.webmanifest", "./icon-192.png", "./cartes.enc.json"])));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((cles) => Promise.all(cles.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});

const mettreEnCache = (req, rep) => { if (rep.ok) { const copie = rep.clone(); caches.open(CACHE).then((c) => c.put(req, copie)); } return rep; };

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then((rep) => mettreEnCache("./", rep)).catch(() => caches.match("./")));
    return;
  }
  if (RESEAU_D_ABORD.some((f) => url.pathname.endsWith(f))) {
    e.respondWith(fetch(req).then((rep) => mettreEnCache(url.pathname.split("/").pop(), rep)).catch(() => caches.match("./cartes.enc.json")));
    return;
  }
  e.respondWith(caches.match(req).then((c) => c || fetch(req).then((rep) => mettreEnCache(req, rep))));
});
