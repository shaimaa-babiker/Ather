import * as SQLite from 'expo-sqlite';
import { Platform } from 'react-native';
import { CREATE_TABLES_SQL, DUAA_FTS_SQL } from './schema';
import { SURAHS, NAMES, DUAS, ADHKAR, ALL_ADHKAR, BUNDLED_ADHKAR, getSet, type Surah, type Name, type Dua, type ASet, type Dhikr } from '../data';
import { STAGE_DUAS, type DuaaStageRow, type DuaaRow } from '../duas_data';
import { stripT } from '../util';
import { pickDailyDua } from './dailyDua';
import { syncBundledContent } from './contentSync';

export { DuaaStageRow, DuaaRow };

export const DB_NAME = 'quran_adhkar.db';
let db: SQLite.SQLiteDatabase | null = null;
let isInitialized = false;

/**
 * Open and initialize the SQLite database
 */
export function getDb(): SQLite.SQLiteDatabase | null {
  if (db) return db;
  try {
    db = SQLite.openDatabaseSync(DB_NAME);
    return db;
  } catch (err) {
    console.warn('[SQLite] Native database open failed (expected on web preview):', err);
    return null;
  }
}

/**
 * Initializes tables and seeds all Quran, Adhkar, Duas, and Names offline
 */
export function initDatabase(): boolean {
  if (isInitialized) return true;
  const database = getDb();
  if (!database) {
    isInitialized = true;
    return false;
  }

  try {
    database.execSync('PRAGMA journal_mode = WAL;');
    database.execSync('PRAGMA synchronous = NORMAL;');
    database.execSync(CREATE_TABLES_SQL);

    // Older installs created reading_history without a riwayah column; add it once so bookmarks
    // carry the recitation identifier (Hafs today, Warsh later) and never misalign across editions.
    const cols = database.getAllSync<{ name: string }>('PRAGMA table_info(reading_history);');
    if (!cols.some((c) => c.name === 'riwayah')) {
      database.execSync("ALTER TABLE reading_history ADD COLUMN riwayah TEXT NOT NULL DEFAULT 'hafs';");
    }

    // Migration: remove source column from adhkar_items if present
    const itemCols = database.getAllSync<{ name: string }>('PRAGMA table_info(adhkar_items);');
    if (itemCols.some((c) => c.name === 'source')) {
      console.log('[SQLite] Migrating adhkar_items to remove source column...');
      database.execSync('DROP TABLE IF EXISTS adhkar_items;');
      database.execSync(CREATE_TABLES_SQL);
      database.runSync('DELETE FROM db_meta WHERE key IN (?, ?);', ['seeded_v1', 'seeded_v2']);
      console.log('[SQLite] adhkar_items recreated without source column.');
    }

    // Ensure duas has plain column for unified view
    const duasCols = database.getAllSync<{ name: string }>('PRAGMA table_info(duas);');
    if (duasCols.length > 0 && !duasCols.some((c) => c.name === 'plain')) {
      try {
        database.execSync('ALTER TABLE duas ADD COLUMN plain TEXT;');
        for (const d of DUAS) {
          database.runSync('UPDATE duas SET plain = ? WHERE id = ?;', [stripT(d.text), d.id]);
        }
      } catch {}
    }

    // Migration: remove reference/note source columns from duas if present
    const duasSourceCols = database.getAllSync<{ name: string }>('PRAGMA table_info(duas);');
    if (duasSourceCols.some((c) => c.name === 'reference' || c.name === 'note')) {
      console.log('[SQLite] Migrating duas to remove reference/note columns...');
      database.execSync('DROP TABLE IF EXISTS duas;');
      database.execSync(CREATE_TABLES_SQL);
      database.runSync('DELETE FROM db_meta WHERE key IN (?, ?);', ['seeded_v1', 'seeded_v2']);
      console.log('[SQLite] duas recreated without reference/note columns.');
    }

    // Check if initial seeding already performed
    const meta = database.getFirstSync<{ value: string }>(
      'SELECT value FROM db_meta WHERE key = ?;',
      ['seeded_v2']
    );

    if (!meta) {
      console.log('[SQLite] Starting initial database seeding (Quran, Adhkar, Duas, Names)...');

      database.withTransactionSync(() => {
        // 1. Seed Surahs & Ayahs
        const stmtSurah = database.prepareSync(
          'INSERT OR REPLACE INTO surahs (number, name_ar, name_en, ayat_count, revelation_type, juz, hizb, page) VALUES (?, ?, ?, ?, ?, ?, ?, ?);'
        );
        const stmtAyah = database.prepareSync(
          'INSERT INTO ayahs (surah_number, ayah_number, text, text_clean, page, juz, hizb) VALUES (?, ?, ?, ?, ?, ?, ?);'
        );

        for (const s of SURAHS) {
          stmtSurah.executeSync([
            s.n,
            s.ar,
            s.en,
            s.ayat,
            s.place,
            s.juz,
            s.hizb,
            s.page,
          ]);

          if (s.text && Array.isArray(s.text)) {
            for (let i = 0; i < s.text.length; i++) {
              const ayahTxt = s.text[i];
              stmtAyah.executeSync([
                s.n,
                i + 1,
                ayahTxt,
                stripT(ayahTxt),
                s.page,
                s.juz,
                s.hizb,
              ]);
            }
          }
        }
        stmtSurah.finalizeSync();
        stmtAyah.finalizeSync();

        // 2. Seed Adhkar Categories & Items
        const stmtAdhkarCat = database.prepareSync(
          'INSERT INTO adhkar_categories (id, title, icon, time_hint, count) VALUES (?, ?, ?, ?, ?);'
        );
        const stmtAdhkarItem = database.prepareSync(
          'INSERT INTO adhkar_items (category_id, item_index, text, count, reward) VALUES (?, ?, ?, ?, ?);'
        );

        for (const cat of BUNDLED_ADHKAR) {
          const itemCount = cat.items?.length || 0;
          stmtAdhkarCat.executeSync([
            cat.id,
            cat.title,
            cat.icon || 'leaf-outline',
            cat.desc || '',
            itemCount,
          ]);

          if (cat.items) {
            cat.items.forEach((item: Dhikr, idx: number) => {
              stmtAdhkarItem.executeSync([
                cat.id,
                idx + 1,
                item.text,
                item.count || 1,
                item.virtue || '',
              ]);
            });
          }
        }
        stmtAdhkarCat.finalizeSync();
        stmtAdhkarItem.finalizeSync();

        // 3. Seed Duas
        const stmtDua = database.prepareSync(
          'INSERT OR REPLACE INTO duas (id, category, title, text, plain, sub, count) VALUES (?, ?, ?, ?, ?, ?, ?);'
        );
        for (const d of DUAS) {
          stmtDua.executeSync([
            d.id,
            d.cat,
            d.title,
            d.text,
            stripT(d.text),
            d.sub || '',
            1,
          ]);
        }
        stmtDua.finalizeSync();

        // 4. Seed 99 Names of Allah
        const stmtName = database.prepareSync(
          'INSERT OR REPLACE INTO names (id, name_ar, transliteration, meaning) VALUES (?, ?, ?, ?);'
        );
        for (const n of NAMES) {
          stmtName.executeSync([n.id, n.ar, n.tr, n.mean]);
        }
        stmtName.finalizeSync();

        // Mark as seeded
        database.runSync(
          'INSERT OR REPLACE INTO db_meta (key, value) VALUES (?, ?);',
          ['seeded_v2', new Date().toISOString()]
        );
        database.runSync(
          'INSERT OR REPLACE INTO db_meta (key, value) VALUES (?, ?);',
          ['seeded_adhkar_v4', new Date().toISOString()]
        );
      });

      console.log('[SQLite] Offline database seeding completed successfully! ✓');
    }

    // Migration: refresh adhkar when the bundled content changes (v4).
    // This also cleans duplicate/old rows left by earlier seed versions.
    const adhkarSeeded = database.getFirstSync<{ value: string }>(
      'SELECT value FROM db_meta WHERE key = ?;',
      ['seeded_adhkar_v4']
    );

    if (!adhkarSeeded && ALL_ADHKAR.length > 0) {
      console.log('[SQLite] Reseeding adhkar from bundled content (v4)...');
      database.withTransactionSync(() => {
        database.runSync('DELETE FROM adhkar_items;');
        database.runSync('DELETE FROM adhkar_categories;');

        const stmtCat = database.prepareSync(
          'INSERT INTO adhkar_categories (id, title, icon, time_hint, count) VALUES (?, ?, ?, ?, ?);'
        );
        const stmtItem = database.prepareSync(
          'INSERT INTO adhkar_items (category_id, item_index, text, count, reward) VALUES (?, ?, ?, ?, ?);'
        );

        for (const cat of BUNDLED_ADHKAR) {
          stmtCat.executeSync([
            cat.id,
            cat.title,
            cat.icon || 'leaf-outline',
            cat.desc || '',
            cat.items?.length || 0,
          ]);
          (cat.items || []).forEach((item: Dhikr, idx: number) => {
            stmtItem.executeSync([
              cat.id,
              idx + 1,
              item.text,
              item.count || 1,
              item.virtue || '',
            ]);
          });
        }

        stmtCat.finalizeSync();
        stmtItem.finalizeSync();
        database.runSync(
          'INSERT OR REPLACE INTO db_meta (key, value) VALUES (?, ?);',
          ['seeded_adhkar_v4', new Date().toISOString()]
        );
      });
      console.log('[SQLite] Adhkar reseeded ✓');
    }

    // ── Migration: If duaa_stage exists, rename to duaa ──
    try {
      const stageTable = database.getFirstSync<{ name: string }>(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='duaa_stage';"
      );
      const prodTable = database.getFirstSync<{ name: string }>(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='duaa';"
      );

      if (stageTable && !prodTable) {
        console.log('[SQLite] Renaming duaa_stage to duaa...');
        database.execSync(`
          DROP TRIGGER IF EXISTS duaa_ai;
          DROP TRIGGER IF EXISTS duaa_ad;
          DROP TRIGGER IF EXISTS duaa_au;
          DROP TABLE IF EXISTS duaa_fts;
          ALTER TABLE duaa_stage RENAME TO duaa;
        `);
        console.log('[SQLite] Table duaa_stage renamed to duaa ✓');
      }
    } catch (migErr) {
      console.warn('[SQLite] duaa migration check:', migErr);
    }

    // ── Seed duaa (separate from main seed so it can be updated independently) ──
    const duaaSeeded = database.getFirstSync<{ value: string }>(
      'SELECT value FROM db_meta WHERE key = ?;',
      ['seeded_duaa_v4']
    );

    if (!duaaSeeded) {
      console.log('[SQLite] Seeding / updating duaa (batch v3)...');
      try {
        database.execSync(`
          CREATE TABLE IF NOT EXISTS duaa (
            id                 INTEGER PRIMARY KEY,
            text               TEXT NOT NULL,
            plain              TEXT,
            type               TEXT NOT NULL CHECK(type IN ('quran','prophetic','general')),
            tags               TEXT,
            occurrences        INTEGER DEFAULT 1
          );
        `);
        database.withTransactionSync(() => {
          const stmt = database.prepareSync(
            'INSERT OR REPLACE INTO duaa (id, text, plain, type, tags, occurrences) VALUES (?,?,?,?,?,?);'
          );
          for (const d of STAGE_DUAS) {
            stmt.executeSync([
              d.id,
              d.text,
              d.plain,
              d.type,
              d.tags,
              d.occurrences,
            ]);
          }
          stmt.finalizeSync();
          database.runSync(
            'INSERT OR REPLACE INTO db_meta (key, value) VALUES (?, ?);',
            ['seeded_duaa_v4', new Date().toISOString()]
          );
        });
        console.log('[SQLite] duaa updated ✓ (167 duas)');
      } catch (stageErr) {
        console.error('[SQLite] Error seeding duaa:', stageErr);
      }
    }

    // Content migration: a db:sync changes the bundled content, so existing installs
    // reseed the three content groups when their fingerprint differs (ids stay stable).
    try {
      const reseeded = syncBundledContent(database, {
        duas: DUAS.map((d) => ({ ...d, plain: stripT(d.text) })),
        stageDuas: STAGE_DUAS,
        adhkar: BUNDLED_ADHKAR,
      });
      if (reseeded) console.log('[SQLite] Bundled content changed — duas/duaa/adhkar reseeded ✓');
    } catch (syncErr) {
      console.error('[SQLite] Content reseed failed (keeping previous content):', syncErr);
    }

    // ── duaa Indexes & FTS5 Full-Text Search ──
    try {
      database.execSync(`
        CREATE INDEX IF NOT EXISTS idx_duaa_type ON duaa(type);
        CREATE INDEX IF NOT EXISTS idx_duaa_plain ON duaa(plain);
        CREATE INDEX IF NOT EXISTS idx_duaa_occ  ON duaa(occurrences DESC);
      `);
      database.execSync(DUAA_FTS_SQL);
      console.log('[SQLite] duaa indexes and FTS5 search initialized ✓');
    } catch (ftsErr) {
      console.warn('[SQLite] FTS5 initialization note (will use standard search):', ftsErr);
    }

    // ── Unified View across old duas and new duaa ──
    try {
      database.execSync(`
        CREATE VIEW IF NOT EXISTS v_duas_all AS
        SELECT 'old' AS src, id, text, COALESCE(plain, text) AS plain FROM duas
        UNION ALL
        SELECT 'new' AS src, CAST(id AS TEXT) AS id, text, plain FROM duaa;
      `);
    } catch {}

    isInitialized = true;
    return true;
  } catch (error) {
    console.error('[SQLite] Error during database initialization:', error);
    isInitialized = true;
    return false;
  }
}

/* ─────────────────────────────────────────────────────────────
   Offline Database Queries & Operations
   ───────────────────────────────────────────────────────────── */

/** Get all duaa rows (for testing / browsing) */
export function dbGetDuaa(type?: 'quran' | 'prophetic' | 'general'): DuaaStageRow[] {
  const database = getDb();
  if (!database) {
    return type ? STAGE_DUAS.filter((d) => d.type === type) : STAGE_DUAS;
  }
  try {
    const q = type
      ? 'SELECT id, text, plain, type, tags, occurrences FROM duaa WHERE type = ? ORDER BY id ASC;'
      : 'SELECT id, text, plain, type, tags, occurrences FROM duaa ORDER BY id ASC;';
    const params = type ? [type] : [];
    const rows = database.getAllSync<DuaaStageRow>(q, params);
    if (!rows || rows.length === 0) {
      return type ? STAGE_DUAS.filter((d) => d.type === type) : STAGE_DUAS;
    }
    return rows;
  } catch (e) {
    return type ? STAGE_DUAS.filter((d) => d.type === type) : STAGE_DUAS;
  }
}
export const dbGetDuaaStage = dbGetDuaa;

/** Get a single duaa row by id */
export function dbGetDuaaById(id: number | string): DuaaStageRow | null {
  const numId = Number(id);
  const database = getDb();
  if (!database) {
    return STAGE_DUAS.find((d) => d.id === numId) || null;
  }
  try {
    const row = database.getFirstSync<DuaaStageRow>(
      'SELECT id, text, plain, type, tags, occurrences FROM duaa WHERE id = ?;',
      [numId]
    );
    return row || STAGE_DUAS.find((d) => d.id === numId) || null;
  } catch (e) {
    return STAGE_DUAS.find((d) => d.id === numId) || null;
  }
}
export const dbGetDuaaStageById = dbGetDuaaById;

/** Search duaa by plain text (diacritic-insensitive, FTS5-accelerated with fallback) */
export function dbSearchDuaa(query: string, limit = 20): DuaaStageRow[] {
  const qClean = stripT(query.trim().toLowerCase());
  if (!qClean) return [];
  const database = getDb();
  if (!database) {
    return STAGE_DUAS.filter((d) => stripT(d.plain || d.text).toLowerCase().includes(qClean)).slice(0, limit);
  }

  // 1. Attempt FTS5 search if available
  try {
    const ftsTerms = qClean
      .split(/\s+/)
      .filter((t) => t.length > 0)
      .map((t) => `"${t.replace(/"/g, '""')}"*`)
      .join(' ');

    if (ftsTerms) {
      const ftsRows = database.getAllSync<DuaaStageRow>(
        `SELECT s.id, s.text, s.plain, s.type, s.tags, s.occurrences
         FROM duaa s
         JOIN duaa_fts f ON f.rowid = s.id
         WHERE duaa_fts MATCH ?
         ORDER BY bm25(duaa_fts), s.occurrences DESC, s.id ASC
         LIMIT ?;`,
        [ftsTerms, limit]
      );
      if (ftsRows && ftsRows.length > 0) {
        return ftsRows;
      }
    }
  } catch {
    // FTS not supported or table missing; continue to standard LIKE search
  }

  // 2. Standard LIKE search (accelerated by idx_duaa_plain & idx_duaa_occ)
  try {
    const rows = database.getAllSync<DuaaStageRow>(
      'SELECT id, text, plain, type, tags, occurrences FROM duaa WHERE plain LIKE ? ORDER BY occurrences DESC, id ASC LIMIT ?;',
      [`%${qClean}%`, limit]
    );
    if (!rows || rows.length === 0) {
      return STAGE_DUAS.filter((d) => stripT(d.plain || d.text).toLowerCase().includes(qClean)).slice(0, limit);
    }
    return rows;
  } catch (e) {
    return STAGE_DUAS.filter((d) => stripT(d.plain || d.text).toLowerCase().includes(qClean)).slice(0, limit);
  }
}
export const dbSearchDuaaStage = dbSearchDuaa;

/** Get a single stable "Dua of the Day", rotating every local day */
export function dbGetDuaOfTheDay(): DuaaStageRow {
  return pickDailyDua(dbGetDuaa(), new Date());
}

/** Get a random Dua from the collection */
export function dbGetRandomDua(): DuaaStageRow {
  const database = getDb();
  if (database) {
    try {
      const row = database.getFirstSync<DuaaStageRow>(`
        SELECT id, text, plain, type, tags, occurrences 
        FROM duaa 
        ORDER BY RANDOM() LIMIT 1;
      `);
      if (row) return row;
    } catch {}
  }
  return STAGE_DUAS[Math.floor(Math.random() * STAGE_DUAS.length)];
}

/** Filter duas by tag (JSON tags matching) */
export function dbGetDuasByTag(tag: string): DuaaStageRow[] {
  const database = getDb();
  if (database) {
    try {
      const rows = database.getAllSync<DuaaStageRow>(`
        SELECT id, text, plain, type, tags, occurrences 
        FROM duaa 
        WHERE EXISTS (SELECT 1 FROM json_each(duaa.tags) WHERE value = ?)
        ORDER BY id ASC;
      `, [tag]);
      if (rows && rows.length > 0) return rows;
    } catch {}
  }
  return STAGE_DUAS.filter((d) => {
    try {
      return (JSON.parse(d.tags || '[]') as string[]).includes(tag);
    } catch {
      return false;
    }
  });
}

/** Get all 114 Surahs */
export function dbGetSurahs(): Surah[] {
  const database = getDb();
  if (!database) return SURAHS;

  try {
    const rows = database.getAllSync<any>(
      'SELECT number as n, name_ar as ar, name_en as en, ayat_count as ayat, revelation_type as place, juz, hizb, page FROM surahs ORDER BY number ASC;'
    );
    if (!rows || rows.length === 0) return SURAHS;
    return rows.map((r) => ({
      n: r.n,
      ar: r.ar,
      en: r.en,
      ayat: r.ayat,
      place: r.place,
      juz: r.juz,
      hizb: r.hizb,
      page: r.page,
      text: [],
    }));
  } catch (e) {
    return SURAHS;
  }
}

/** Get a specific Surah with all its Ayahs */
export function dbGetSurah(surahNumber: number): Surah | null {
  const database = getDb();
  if (!database) {
    return SURAHS[surahNumber - 1] || null;
  }

  try {
    const s = database.getFirstSync<any>(
      'SELECT number as n, name_ar as ar, name_en as en, ayat_count as ayat, revelation_type as place, juz, hizb, page FROM surahs WHERE number = ?;',
      [surahNumber]
    );
    if (!s) return SURAHS[surahNumber - 1] || null;

    const ayahs = database.getAllSync<{ text: string }>(
      'SELECT text FROM ayahs WHERE surah_number = ? ORDER BY ayah_number ASC;',
      [surahNumber]
    );

    return {
      n: s.n,
      ar: s.ar,
      en: s.en,
      ayat: s.ayat,
      place: s.place,
      juz: s.juz,
      hizb: s.hizb,
      page: s.page,
      text: ayahs.map((a) => a.text),
    };
  } catch (e) {
    return SURAHS[surahNumber - 1] || null;
  }
}

/** Full-text search for Ayahs */
export function dbSearchAyahs(query: string, limit = 50) {
  const database = getDb();
  const cleanQ = stripT(query.trim());
  if (!cleanQ) return [];

  if (!database) {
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

  try {
    return database.getAllSync<{
      surahNumber: number;
      surahName: string;
      ayahNumber: number;
      text: string;
    }>(
      `SELECT a.surah_number as surahNumber, s.name_ar as surahName, a.ayah_number as ayahNumber, a.text as text
       FROM ayahs a
       JOIN surahs s ON s.number = a.surah_number
       WHERE a.text_clean LIKE ?
       LIMIT ?;`,
      [`%${cleanQ}%`, limit]
    );
  } catch (e) {
    return [];
  }
}

/** Get Adhkar categories */
export function dbGetAdhkarCategories(): ASet[] {
  const database = getDb();
  if (!database) return BUNDLED_ADHKAR;
  try {
    const rows = database.getAllSync<any>(
      'SELECT id, title, icon, time_hint as desc, count FROM adhkar_categories;'
    );
    if (!rows || rows.length === 0) return BUNDLED_ADHKAR;
    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      tag: r.title,
      desc: r.desc || '',
      icon: r.icon,
      min: Math.max(1, Math.round((r.count || 1) / 5)),
      items: [],
    }));
  } catch (e) {
    return BUNDLED_ADHKAR;
  }
}

/** Get Adhkar items for category */
export function dbGetAdhkarItems(categoryId: string): Dhikr[] {
  const database = getDb();
  if (!database) {
    const s = getSet(categoryId);
    return s?.items || [];
  }
  try {
    const rows = database.getAllSync<{
      item_index: number;
      text: string;
      count: number;
      reward: string;
    }>(
      'SELECT item_index, text, count, reward FROM adhkar_items WHERE category_id = ? ORDER BY item_index ASC;',
      [categoryId]
    );
    return rows.map((r) => ({
      text: r.text,
      count: r.count,
      virtue: r.reward,
      ref: '',
    }));
  } catch (e) {
    const s = getSet(categoryId);
    return s?.items || [];
  }
}

/** Get Duas */
export function dbGetDuas(category?: 'q' | 'm'): Dua[] {
  const database = getDb();
  if (!database) {
    return category ? DUAS.filter((d) => d.cat === category) : DUAS;
  }
  try {
    const query = category
      ? 'SELECT id, category as cat, title, text, sub FROM duas WHERE category = ?;'
      : 'SELECT id, category as cat, title, text, sub FROM duas;';
    const params = category ? [category] : [];
    const rows = database.getAllSync<any>(query, params);
    return rows && rows.length ? rows.map(r => ({ ...r, icon: 'sparkles-outline' })) : DUAS;
  } catch (e) {
    return category ? DUAS.filter((d) => d.cat === category) : DUAS;
  }
}

/** Get 99 Names of Allah */
export function dbGetNames(): Name[] {
  const database = getDb();
  if (!database) return NAMES;
  try {
    const rows = database.getAllSync<any>(
      'SELECT id, name_ar as ar, transliteration as tr, meaning as mean FROM names ORDER BY id ASC;'
    );
    return rows && rows.length ? rows : NAMES;
  } catch (e) {
    return NAMES;
  }
}

/** Favorites */
export function dbGetFavorites(kind?: string): Array<{ kind: string; item_id: string; created_at: number }> {
  const database = getDb();
  if (!database) return [];
  try {
    const q = kind
      ? 'SELECT kind, item_id, created_at FROM favorites WHERE kind = ? ORDER BY created_at DESC;'
      : 'SELECT kind, item_id, created_at FROM favorites ORDER BY created_at DESC;';
    const params = kind ? [kind] : [];
    return database.getAllSync<any>(q, params);
  } catch (e) {
    return [];
  }
}

export function dbAddFavorite(kind: string, itemId: string | number): boolean {
  const database = getDb();
  if (!database) return false;
  try {
    database.runSync(
      'INSERT OR IGNORE INTO favorites (kind, item_id, created_at) VALUES (?, ?, ?);',
      [kind, String(itemId), Date.now()]
    );
    return true;
  } catch (e) {
    return false;
  }
}

export function dbRemoveFavorite(kind: string, itemId: string | number): boolean {
  const database = getDb();
  if (!database) return false;
  try {
    database.runSync('DELETE FROM favorites WHERE kind = ? AND item_id = ?;', [kind, String(itemId)]);
    return true;
  } catch (e) {
    return false;
  }
}

/** Reading Progress */
export function dbSaveReadingProgress(surahNumber: number, page: number, ayahNumber = 1, riwayah = 'hafs') {
  const database = getDb();
  if (!database) return;
  try {
    database.runSync(
      'INSERT INTO reading_history (surah_number, page, ayah_number, riwayah, updated_at) VALUES (?, ?, ?, ?, ?);',
      [surahNumber, page, ayahNumber, riwayah, Date.now()]
    );
  } catch (e) { }
}

export function dbGetLatestReadingProgress(): { surahNumber: number; page: number; ayahNumber: number; riwayah: string } | null {
  const database = getDb();
  if (!database) return null;
  try {
    const row = database.getFirstSync<{ surah_number: number; page: number; ayah_number: number; riwayah: string }>(
      'SELECT surah_number, page, ayah_number, riwayah FROM reading_history ORDER BY updated_at DESC LIMIT 1;'
    );
    return row ? { surahNumber: row.surah_number, page: row.page, ayahNumber: row.ayah_number, riwayah: row.riwayah || 'hafs' } : null;
  } catch (e) {
    return null;
  }
}

/** Database Stats (for info screen) */
export function dbGetStats() {
  const database = getDb();
  if (!database) {
    return {
      active: false,
      isSqlite: false,
      surahs: 114,
      ayahs: 6236,
      adhkar: ALL_ADHKAR.length,
      duas: DUAS.length,
      names: 99,
      mode: 'Memory/Bundled Offline',
    };
  }
  try {
    const surahCount = database.getFirstSync<{ c: number }>('SELECT COUNT(*) as c FROM surahs;')?.c || 114;
    const ayahCount = database.getFirstSync<{ c: number }>('SELECT COUNT(*) as c FROM ayahs;')?.c || 6236;
    const adhkarCount = database.getFirstSync<{ c: number }>('SELECT COUNT(*) as c FROM adhkar_categories;')?.c || ALL_ADHKAR.length;
    const duasCount = database.getFirstSync<{ c: number }>('SELECT COUNT(*) as c FROM duas;')?.c || DUAS.length;
    return {
      active: true,
      isSqlite: true,
      surahs: surahCount,
      ayahs: ayahCount,
      adhkar: adhkarCount,
      duas: duasCount,
      names: 99,
      mode: 'Expo SQLite (Native Offline WAL)',
    };
  } catch (e) {
    return {
      active: false,
      isSqlite: false,
      surahs: 114,
      ayahs: 6236,
      adhkar: ALL_ADHKAR.length,
      duas: DUAS.length,
      names: 99,
      mode: 'Offline Storage',
    };
  }
}

