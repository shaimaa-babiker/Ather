/**
 * Web mirror of the SQLite tafsir cache.
 * The web export has no native database, so passages are kept in `localStorage`
 * to preserve the offline-after-first-load behaviour of the mobile app.
 */
export type TafsirPassages = Record<number, string>;

const STORAGE_PREFIX = 'athar:tafsir';

function storageKey(surahNo: number, edition: string): string {
  return `${STORAGE_PREFIX}:${edition}:${surahNo}`;
}

function readStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    // Private mode or a blocked storage policy; the reader still works online.
    return null;
  }
}

function isPassages(value: unknown): value is TafsirPassages {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Every cached passage of one surah, or `{}` when the surah was never downloaded. */
export function readCachedSurahTafsir(surahNo: number, edition: string): TafsirPassages {
  const storage = readStorage();
  if (!storage) return {};
  try {
    const raw = storage.getItem(storageKey(surahNo, edition));
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!isPassages(parsed)) return {};
    const passages: TafsirPassages = {};
    for (const [ayah, text] of Object.entries(parsed)) {
      if (typeof text === 'string') passages[Number(ayah)] = text;
    }
    return passages;
  } catch (error) {
    console.warn('[tafsirCache] read failed', error);
    return {};
  }
}

/** Persist one surah of passages. Existing entries are replaced, so this is idempotent. */
export function writeCachedSurahTafsir(
  surahNo: number,
  edition: string,
  passages: TafsirPassages,
): void {
  const storage = readStorage();
  if (!storage || Object.keys(passages).length === 0) return;
  try {
    storage.setItem(storageKey(surahNo, edition), JSON.stringify(passages));
  } catch (error) {
    // Quota or policy failure: the surah is re-fetched next visit instead.
    console.warn('[tafsirCache] write failed', error);
  }
}
