import * as FileSystem from 'expo-file-system/legacy';

/**
 * Offline recitation cache for the native app (Android / iOS).
 *
 * Played recitation files are downloaded once into the cache directory and replayed from disk
 * afterwards, so a surah or ayah that has been listened to keeps working with no network. Only
 * what the reader actually plays is cached — never the whole audio catalogue.
 *
 * The web twin (`audioCache.web.ts`) is a no-op: the service worker already caches audio there.
 */

const BASE = FileSystem.cacheDirectory ?? FileSystem.documentDirectory ?? '';
const DIR = `${BASE}recitation/`;

/** Deduplicate concurrent downloads of the same URL. */
const inflight = new Map<string, Promise<string | null>>();

/** Stable short filename for a URL (FNV-1a → base36), so different hosts never collide. */
function fileNameFor(url: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < url.length; i++) {
    h ^= url.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return `${(h >>> 0).toString(36)}.mp3`;
}

async function ensureDir(): Promise<void> {
  const info = await FileSystem.getInfoAsync(DIR);
  if (!info.exists) await FileSystem.makeDirectoryAsync(DIR, { intermediates: true });
}

async function downloadToCache(url: string): Promise<string | null> {
  try {
    await ensureDir();
    const dest = DIR + fileNameFor(url);
    const existing = await FileSystem.getInfoAsync(dest);
    if (existing.exists) return dest;

    // Download to a temp file, then move into place, so a partial download is never cached.
    const tmp = `${dest}.part`;
    try {
      const res = await FileSystem.downloadAsync(url, tmp);
      if (res.status === 200) {
        await FileSystem.moveAsync({ from: tmp, to: dest });
        return dest;
      }
      await FileSystem.deleteAsync(tmp, { idempotent: true });
      return null;
    } catch {
      await FileSystem.deleteAsync(tmp, { idempotent: true }).catch(() => {});
      return null;
    }
  } catch {
    return null;
  }
}

function sharedDownload(url: string): Promise<string | null> {
  const hit = inflight.get(url);
  if (hit) return hit;
  const req = downloadToCache(url).finally(() => inflight.delete(url));
  inflight.set(url, req);
  return req;
}

/** The local cached file for a recitation URL, or `null` when it has not been cached yet. */
export async function cachedAudioUri(url: string): Promise<string | null> {
  try {
    const dest = DIR + fileNameFor(url);
    const info = await FileSystem.getInfoAsync(dest);
    return info.exists ? dest : null;
  } catch {
    return null;
  }
}

/** Download a full-surah MP3 manually with progress callbacks (0..1) and return its local URI. */
export async function downloadAudioWithProgress(
  url: string,
  onProgress?: (ratio: number) => void,
): Promise<string | null> {
  try {
    await ensureDir();
    const dest = DIR + fileNameFor(url);
    const existing = await FileSystem.getInfoAsync(dest);
    if (existing.exists) {
      onProgress?.(1);
      return dest;
    }

    const tmp = `${dest}.part`;
    try {
      const resumable = FileSystem.createDownloadResumable(url, tmp, {}, (data) => {
        if (data.totalBytesExpectedToWrite > 0) {
          onProgress?.(Math.min(1, Math.max(0, data.totalBytesWritten / data.totalBytesExpectedToWrite)));
        }
      });
      const res = await resumable.downloadAsync();
      if (res && res.status === 200) {
        await FileSystem.moveAsync({ from: tmp, to: dest });
        onProgress?.(1);
        return dest;
      }
      await FileSystem.deleteAsync(tmp, { idempotent: true });
      return null;
    } catch {
      await FileSystem.deleteAsync(tmp, { idempotent: true }).catch(() => {});
      return null;
    }
  } catch {
    return null;
  }
}

/** Delete a previously downloaded recitation file from local storage. */
export async function removeCachedAudio(url: string): Promise<boolean> {
  try {
    const dest = DIR + fileNameFor(url);
    await FileSystem.deleteAsync(dest, { idempotent: true });
    return true;
  } catch {
    return false;
  }
}

/**
 * Download a small recitation file (a single ayah) to cache and return its local URI.
 * Returns `null` on failure (e.g. offline and not cached), so the caller can fall back.
 */
export function downloadAudioToCache(url: string): Promise<string | null> {
  return sharedDownload(url);
}

/** Cache a full-surah stream in the background for offline replay; never blocks playback. */
export function cacheAudioInBackground(url: string): void {
  sharedDownload(url).catch(() => {});
}

/** Persist a small JSON document (e.g. recitation timestamps) for offline use. */
export async function cacheJson(name: string, value: unknown): Promise<void> {
  try {
    await ensureDir();
    await FileSystem.writeAsStringAsync(DIR + `${name}.json`, JSON.stringify(value));
  } catch {
    /* Best-effort: playback still works online without the cached metadata. */
  }
}

/** Read a previously cached JSON document, or `null` when absent/unreadable. */
export async function readJson<T>(name: string): Promise<T | null> {
  try {
    const file = DIR + `${name}.json`;
    const info = await FileSystem.getInfoAsync(file);
    if (!info.exists) return null;
    return JSON.parse(await FileSystem.readAsStringAsync(file)) as T;
  } catch {
    return null;
  }
}