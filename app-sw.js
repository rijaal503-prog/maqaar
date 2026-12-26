// Maqaar app worker: makes the site installable ("Add to home screen"). It caches nothing, so pages are always fresh.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
