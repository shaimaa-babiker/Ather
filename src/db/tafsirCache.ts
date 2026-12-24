import { getDb } from './index';

/**
 * Offline store for downloaded tafsir passages.
 * Rows are keyed by edition so a second edition can be cached side by side.
 */
export type TafsirPassages = Record<number, string>;

/** Every cached passage of one surah, or `{}` when the surah was never downloaded. */
export function readCachedSurahTafsir(surahNo: number, edition: string): TafsirPassages {
  const database = getDb();
  if (!database) return {};
  try {
    const rows = database.getAllSync<{ ayah_number: number; text: string }>(
      'SELECT ayah_number, text FROM tafsir_cache WHERE surah_number = ? AND edition = ?;',
      [surahNo, edition],
    );
    const passages: TafsirPassages = {};
    for (const row of rows) passages[row.ayah_number] = row.text;
    return passages;
  } catch (error) {
    // Cache failures must never block reading; the screen falls back to the network.
    console.warn('[tafsirCache] read failed', error);
    return {};
  }
}

/** Persist one surah of passages. Existing rows are replaced, so this is idempotent. */
export function writeCachedSurahTafsir(
  surahNo: number,
  edition: string,
  passages: TafsirPassages,
): void {
  const database = getDb();
  const entries = Object.entries(passages);
  if (!database || entries.length === 0) return;
  try {
    database.withTransactionSync(() => {
      const statement = database.prepareSync(
        'INSERT OR REPLACE INTO tafsir_cache (surah_number, ayah_number, edition, text, cached_at) VALUES (?, ?, ?, ?, ?);',
      );
      try {
        const cachedAt = Date.now();
        for (const [ayah, text] of entries) {
          statement.executeSync([surahNo, Number(ayah), edition, text, cachedAt]);
        }
      } finally {
        statement.finalizeSync();
      }
    });
  } catch (error) {
    // A failed write only costs a re-download next visit.
    console.warn('[tafsirCache] write failed', error);
  }
}
