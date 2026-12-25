/* 인터넷이 끊겼을 때 안내 화면만 보여 줘요. 집이나 개인 정보는 저장하지 않아요. */
const C = 'jip-1';
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.add('/offline.html')).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.mode === 'navigate' && e.request.method === 'GET') e.respondWith(fetch(e.request).catch(() => caches.match('/offline.html'))); });
