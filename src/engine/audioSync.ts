/**
 * Synchronized recitation audio + per-ayah/per-word timestamp metadata.
 *
 * Uses Kalamalah API (`https://api.kalamalah.com/api/{reciter_slug}/murattal/{surah}` and
 * `https://api.kalamalah.com/api/timing/{reciter_slug}/murattal/{surah}`) parsing
 * `recitation_timings` (`verse`, `timestamps.start_ms`, `timestamps.end_ms`), with Quran.com v4
 * `chapter_recitations/{id}/{surah}?segments=true` as fallback.
 */

import { cacheJson, readJson } from './audioCache';
import type { ReciterInfo } from './reciters';

export interface WordSegment {
  /** 1-based word position within the ayah. */
  word: number;
  startMs: number;
  endMs: number;
}

export interface AyahTiming {
  ayah: number;
  startMs: number;
  endMs: number;
  segments: WordSegment[];
}

export interface SurahAudioTimings {
  surah: number;
  audioUrl: string;
  ayahs: AyahTiming[];
}

const cache = new Map<string, Promise<SurahAudioTimings | null>>();

export function kalamalahAudioUrl(reciterSlug: string, surah: number): string {
  return `https://api.kalamalah.com/api/${encodeURIComponent(reciterSlug)}/murattal/${surah}`;
}

export function kalamalahTimingUrl(reciterSlug: string, surah: number): string {
  return `https://api.kalamalah.com/api/timing/${encodeURIComponent(reciterSlug)}/murattal/${surah}`;
}

function parseKalamalahTimings(surah: number, reciterSlug: string, raw: any): SurahAudioTimings | null {
  const list = Array.isArray(raw?.recitation_timings)
    ? raw.recitation_timings
    : Array.isArray(raw)
      ? raw
      : [];
  if (list.length === 0) return null;

  const audioUrl =
    typeof raw?.audio_url === 'string' && raw.audio_url
      ? raw.audio_url
      : typeof raw?.audioUrl === 'string' && raw.audioUrl
        ? raw.audioUrl
        : kalamalahAudioUrl(reciterSlug, surah);

  const ayahs: AyahTiming[] = [];
  for (const item of list) {
    const verseKey = String(item?.verse || item?.verse_key || '');
    const parts = verseKey.split(':');
    const ayah = parts.length >= 2 ? parseInt(parts[1], 10) : Number(item?.ayah_number ?? item?.ayah);
    const startMs = Number(item?.timestamps?.start_ms ?? item?.start_ms);
    const endMs = Number(item?.timestamps?.end_ms ?? item?.end_ms);
    if (!Number.isFinite(ayah) || !Number.isFinite(startMs) || !Number.isFinite(endMs)) continue;

    const segments: WordSegment[] = [];
    const rawSegs = Array.isArray(item?.segments)
      ? item.segments
      : Array.isArray(item?.timestamps?.segments)
        ? item.timestamps.segments
        : [];
    for (const seg of rawSegs) {
      if (Array.isArray(seg) && seg.length >= 3) {
        const word = Number(seg[0]);
        const s = Number(seg[1]);
        const e = Number(seg[2]);
        if (Number.isFinite(word) && Number.isFinite(s) && Number.isFinite(e)) {
          segments.push({ word, startMs: s, endMs: e });
        }
      }
    }
    ayahs.push({ ayah, startMs, endMs, segments });
  }

  if (ayahs.length === 0) return null;
  ayahs.sort((a, b) => a.ayah - b.ayah);
  return { surah, audioUrl, ayahs };
}

function parseQuranComTimings(surah: number, raw: any): SurahAudioTimings | null {
  const file = raw?.audio_file;
  const audioUrl = typeof file?.audio_url === 'string' ? file.audio_url : '';
  const list = Array.isArray(file?.timestamps) ? file.timestamps : [];
  if (!audioUrl || list.length === 0) return null;

  const ayahs: AyahTiming[] = [];
  for (const item of list) {
    const key = String(item?.verse_key || '');
    const parts = key.split(':');
    const ayah = parseInt(parts[1] || '', 10);
    const startMs = Number(item?.timestamp_from);
    const endMs = Number(item?.timestamp_to);
    if (!Number.isFinite(ayah) || !Number.isFinite(startMs) || !Number.isFinite(endMs)) continue;

    const segments: WordSegment[] = [];
    if (Array.isArray(item?.segments)) {
      for (const seg of item.segments) {
        if (Array.isArray(seg) && seg.length >= 3) {
          const word = Number(seg[0]);
          const s = Number(seg[1]);
          const e = Number(seg[2]);
          if (Number.isFinite(word) && Number.isFinite(s) && Number.isFinite(e)) {
            segments.push({ word, startMs: s, endMs: e });
          }
        }
      }
    }
    ayahs.push({ ayah, startMs, endMs, segments });
  }

  if (ayahs.length === 0) return null;
  ayahs.sort((a, b) => a.ayah - b.ayah);
  return { surah, audioUrl, ayahs };
}

/**
 * Fetch full-surah audio URL + per-ayah timestamps (`start_ms`, `end_ms`) for a given reciter.
 * Checks Kalamalah timing API first, then Quran.com v4 fallback, then locally saved metadata.
 */
export function fetchSurahAudioTimings(
  surah: number,
  reciter: Pick<ReciterInfo, 'slug' | 'kalamalahSlug' | 'quranComId'>,
): Promise<SurahAudioTimings | null> {
  const slug = reciter.kalamalahSlug || reciter.slug;
  const cacheKey = `${slug}-${surah}`;
  const hit = cache.get(cacheKey);
  if (hit) return hit;

  const storageKey = `timings-${slug}-${surah}`;
  const req = (async () => {
    try {
      const res = await fetch(kalamalahTimingUrl(slug, surah));
      if (res.ok) {
        const json = await res.json();
        const parsed = parseKalamalahTimings(surah, slug, json);
        if (parsed) {
          cacheJson(storageKey, parsed);
          return parsed;
        }
      }
    } catch {
      /* Fall through to Quran.com v4 fallback. */
    }

    if (reciter.quranComId) {
      try {
        const res = await fetch(`https://api.quran.com/api/v4/chapter_recitations/${reciter.quranComId}/${surah}?segments=true`);
        if (res.ok) {
          const json = await res.json();
          const parsed = parseQuranComTimings(surah, json);
          if (parsed) {
            cacheJson(storageKey, parsed);
            return parsed;
          }
        }
      } catch {
        /* Offline: fall through to the locally saved copy. */
      }
    }

    return readJson<SurahAudioTimings>(storageKey);
  })();

  cache.set(cacheKey, req);
  req.then((val) => {
    if (!val) cache.delete(cacheKey);
  });
  return req;
}

/**
 * Binary-search the active ayah (and word, if segment metadata exists) at `timeMs`.
 */
export function findAyahAtTime(
  timings: SurahAudioTimings,
  timeMs: number,
): { ayah: number; word: number | null } | null {
  const { ayahs } = timings;
  if (!ayahs.length || timeMs < 0) return null;

  let lo = 0;
  let hi = ayahs.length - 1;
  let match: AyahTiming | null = null;

  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const item = ayahs[mid];
    if (timeMs < item.startMs) {
      hi = mid - 1;
    } else if (timeMs >= item.endMs) {
      lo = mid + 1;
    } else {
      match = item;
      break;
    }
  }

  // Between two ayahs (small silence gap): snap to the previous ayah if before the end.
  if (!match && hi >= 0 && hi < ayahs.length) {
    match = ayahs[hi];
  }
  if (!match) return null;

  let activeWord: number | null = null;
  for (const seg of match.segments) {
    if (timeMs >= seg.startMs && timeMs < seg.endMs) {
      activeWord = seg.word;
      break;
    }
  }

  return { ayah: match.ayah, word: activeWord };
}

/**
 * Return the start timestamp in seconds for seeking `expo-audio` to `ayah`.
 */
export function timestampForAyah(timings: SurahAudioTimings, ayah: number): number | null {
  const found = timings.ayahs.find((a) => a.ayah === ayah);
  return found ? found.startMs / 1000 : null;
}
