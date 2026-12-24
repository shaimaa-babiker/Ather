/* Athar offline service worker.
 *
 * Cache-first only for the immutable Quran.ws page CDN. Printed pages are verified against the
 * SHA-256 manifest (qvp-hashes.js, generated from the bundled pages) before they are cached.
 * Recitation audio is never intercepted or cached; it is stored only by an explicit Download tap.
 * Uncached pages fail with 503 while offline; the reader shows an "offline" placeholder and text
 * search keeps working from the bundled JSON. */

importScripts('/qvp-hashes.js');

const PAGE_CACHE = 'athar-qvp-v1';
const KEEP = new Set([PAGE_CACHE]);

const QVP_HOST = 'cdn.quran.ws';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((n) => !KEEP.has(n)).map((n) => caches.delete(n)));
      await self.clients.claim();
    })(),
  );
});

async function sha256hex(buf) {
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function offline() {
  return new Response('offline', { status: 503, statusText: 'Offline', headers: { 'X-Athar-Offline': '1' } });
}

/** Cache-first for a printed page / atlas / wasm, verifying page bytes against the manifest. */
async function handlePage(request, url) {
  const cache = await caches.open(PAGE_CACHE);
  const hit = await cache.match(request.url);
  if (hit) return hit;

  let res;
  try {
    res = await fetch(request.url);
  } catch {
    return offline();
  }
  if (!res.ok) return res;

  const buf = await res.arrayBuffer();
  const name = url.pathname.split('/').pop() || '';
  const expected = self.QVP_HASHES && self.QVP_HASHES[name];
  if (expected) {
    const actual = await sha256hex(buf);
    if (actual !== expected) {
      // Never cache (or show) a page whose bytes do not match the published release.
      return new Response('QVP integrity check failed', { status: 502, statusText: 'Integrity' });
    }
  }
  const headers = new Headers(res.headers);
  const stored = new Response(buf, { status: 200, statusText: 'OK', headers });
  try {
    await cache.put(request.url, stored.clone());
  } catch {
    /* Quota exceeded: still serve the bytes, just without persisting them. */
  }
  return stored;
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  if (url.hostname === QVP_HOST) {
    event.respondWith(handlePage(request, url));
  }
  // Recitation requests and everything else go straight to the network / Metro.
});