/**
 * Web twin of the native recitation cache. The service worker (`public/sw.js`) already caches
 * audio cache-first, so these are no-ops: playback always uses the network URL, which the worker
 * serves from cache when offline.
 */

const WEB_CACHE_NAME = 'athar-recitation-v1';

export async function cachedAudioUri(url: string): Promise<string | null> {
  try {
    if (typeof caches === 'undefined') return null;
    const cache = await caches.open(WEB_CACHE_NAME);
    const match = await cache.match(url);
    return match ? url : null;
  } catch {
    return null;
  }
}

export async function downloadAudioWithProgress(
  url: string,
  onProgress?: (ratio: number) => void,
): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    if (typeof caches !== 'undefined') {
      const cache = await caches.open(WEB_CACHE_NAME);
      await cache.put(url, res);
    }
    onProgress?.(1);
    return url;
  } catch {
    return null;
  }
}

export async function removeCachedAudio(url: string): Promise<boolean> {
  try {
    if (typeof caches === 'undefined') return false;
    const cache = await caches.open(WEB_CACHE_NAME);
    return await cache.delete(url);
  } catch {
    return false;
  }
}

export async function downloadAudioToCache(url: string): Promise<string | null> {
  return url;
}

export function cacheAudioInBackground(_url: string): void {}

export async function cacheJson(_name: string, _value: unknown): Promise<void> {}

export async function readJson<T>(_name: string): Promise<T | null> {
  return null;
}