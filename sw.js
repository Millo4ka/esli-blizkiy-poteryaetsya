// Работа без интернета. Этот файл кэширует только файлы самого сайта.
// То, что человек вводит в форму, сюда не попадает: страница не делает запросов с данными.
// Стратегия «сначала сеть» с проверкой свежести: онлайн всегда последняя версия, офлайн — сохранённая.
const CACHE = 'komplekt-v1';
const FILES = [
  './',
  'css/print.css',
  'css/site.css',
  'favicon.svg',
  'index.html',
  'js/app.js',
  'js/core/contrast.js',
  'js/core/lockscreen.js',
  'js/core/notes.js',
  'js/core/phone.js',
  'js/core/profile.js',
  'js/core/qr.js',
  'js/core/readiness.js',
  'js/core/reminder.js',
  'js/core/route.js',
  'js/core/sheet.js',
  'js/core/stats.js',
  'js/core/text.js',
  'js/core/tour.js',
  'js/data/content.js',
  'js/data/facts.js',
  'js/data/tokens.js',
  'js/dom.js',
  'js/views/home.js',
  'js/views/kit.js',
  'js/views/pages.js',
  'js/views/sheets.js',
  'vendor/qrcode.mjs',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  // Только чтение своих файлов. Всё остальное сервис-воркер не трогает.
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('index.html'))),
  );
});
