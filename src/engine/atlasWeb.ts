import { clampPage } from './pageSource';

/**
 * Ayah → printed page on web, from the bundled `atlas.json` (32 KB).
 *
 * The native path reads `atlas.qva` through the native module; the lite decoder has no atlas
 * reader, so web uses the JSON twin of the same table, bundled with the app so page lookup works
 * with no network at all. One entry per page:
 * `[page, "firstSurah:firstAyah", "lastSurah:lastAyah", wordCount]`, ordered by page.
 */

type AtlasEntry = [number, string, string, number];

const data = require('./atlas.json') as { pages?: AtlasEntry[] };
const entries: AtlasEntry[] = Array.isArray(data.pages) ? data.pages : [];

/** `"2:255"` → comparable integer, so ranges can be tested without string parsing per call. */
const key = (surah: number, ayah: number): number => surah * 10000 + ayah;

const parse = (ref: string): number => {
  const i = ref.indexOf(':');
  if (i < 0) return -1;
  return key(parseInt(ref.slice(0, i), 10) || 0, parseInt(ref.slice(i + 1), 10) || 0);
};

/** The page that prints `surah:ayah`, or `null` when the ayah is absent from the atlas. */
export async function pageOfAyahWeb(surah: number, ayah: number): Promise<number | null> {
  if (entries.length === 0) return null;
  const target = key(surah, ayah);
  // Pages are ordered, and so are the ayahs inside them, so a binary search is exact.
  let lo = 0;
  let hi = entries.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const [, first, last] = entries[mid];
    if (target < parse(first)) hi = mid - 1;
    else if (target > parse(last)) lo = mid + 1;
    else return clampPage(entries[mid][0]);
  }
  return null;
}