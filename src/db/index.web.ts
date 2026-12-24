import { SURAHS, NAMES, DUAS, BUNDLED_ADHKAR, getSet, type Surah, type Name, type Dua, type ASet, type Dhikr } from '../data';
import { STAGE_DUAS, type DuaaStageRow } from '../duas_data';
import { stripT } from '../util';
import { pickDailyDua } from './dailyDua';

export { DuaaStageRow };

export const DB_NAME = 'quran_adhkar.db';

/** Web implementation never loads `expo-sqlite` WASM; Metro resolves `.web.ts` on web. */
export function getDb(): null {
  return null;
}

export function initDatabase(): boolean {
  return true;
}

export function dbGetSurahs(): Surah[] {
  return SURAHS;
}

export function dbGetSurah(surahNumber: number): Surah | null {
  return SURAHS[surahNumber - 1] || null;
}

export function dbSearchAyahs(query: string, limit = 50) {
  const cleanQ = stripT(query.trim());
  if (!cleanQ) return [];
  const results: Array<{ surahNumber: number; surahName: string; ayahNumber: number; text: string }> = [];
  for (const s of SURAHS) {
    if (!s.text) continue;
    for (let i = 0; i < s.text.length; i++) {
      if (stripT(s.text[i]).includes(cleanQ)) {
        results.push({
          surahNumber: s.n,
          surahName: s.ar,
          ayahNumber: i + 1,
          text: s.text[i],
        });
        if (results.length >= limit) return results;
      }
    }
  }
  return results;
}

export function dbGetAdhkarCategories(): ASet[] {
  return BUNDLED_ADHKAR;
}

export function dbGetAdhkarItems(categoryId: string): Dhikr[] {
  return getSet(categoryId)?.items || [];
}

export function dbGetDuas(category?: 'q' | 'm'): Dua[] {
  return category ? DUAS.filter((d) => d.cat === category) : DUAS;
}

export function dbGetDuaa(type?: 'quran' | 'prophetic' | 'general'): DuaaStageRow[] {
  return type ? STAGE_DUAS.filter((d) => d.type === type) : STAGE_DUAS;
}
export const dbGetDuaaStage = dbGetDuaa;

export function dbGetDuaaById(id: number | string): DuaaStageRow | null {
  const numId = Number(id);
  return STAGE_DUAS.find((d) => d.id === numId) || null;
}
export const dbGetDuaaStageById = dbGetDuaaById;

export function dbSearchDuaa(query: string, limit = 20): DuaaStageRow[] {
  const q = stripT(query.trim().toLowerCase());
  if (!q) return [];
  return STAGE_DUAS
    .filter((d) => stripT(d.plain || d.text).toLowerCase().includes(q))
    .sort((a, b) => (b.occurrences || 1) - (a.occurrences || 1) || a.id - b.id)
    .slice(0, limit);
}
export const dbSearchDuaaStage = dbSearchDuaa;

export function dbGetDuaOfTheDay(): DuaaStageRow {
  return pickDailyDua(STAGE_DUAS, new Date());
}

export function dbGetRandomDua(): DuaaStageRow {
  return STAGE_DUAS[Math.floor(Math.random() * STAGE_DUAS.length)];
}

export function dbGetDuasByTag(tag: string): DuaaStageRow[] {
  return STAGE_DUAS.filter((d) => {
    try {
      return (JSON.parse(d.tags || '[]') as string[]).includes(tag);
    } catch {
      return false;
    }
  });
}

export function dbGetNames(): Name[] {
  return NAMES;
}

export function dbGetFavorites(_kind?: string): Array<{ kind: string; item_id: string; created_at: number }> {
  return [];
}

export function dbAddFavorite(_kind: string, _itemId: string | number): boolean {
  return true;
}

export function dbRemoveFavorite(_kind: string, _itemId: string | number): boolean {
  return true;
}

export function dbSaveReadingProgress(_surahNumber: number, _page: number, _ayahNumber = 1, _riwayah = 'hafs') {}

export function dbGetLatestReadingProgress(): { surahNumber: number; page: number; ayahNumber: number; riwayah: string } | null {
  return null;
}

export function dbGetStats() {
  return {
    active: true,
    isSqlite: false,
    surahs: 114,
    ayahs: 6236,
    adhkar: BUNDLED_ADHKAR.length,
    duas: DUAS.length,
    names: 99,
    mode: 'Web Offline Bundle',
  };
}
