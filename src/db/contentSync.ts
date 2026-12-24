import type { SQLiteDatabase } from 'expo-sqlite';
import { contentFingerprint } from './contentFingerprint.ts';

export type SyncDatabase = Pick<SQLiteDatabase, 'execSync' | 'runSync' | 'getFirstSync' | 'prepareSync' | 'withTransactionSync'>;

export interface DuaSeed { id: string; cat: string; title: string; text: string; plain: string; sub?: string }
export interface DuaaSeed { id: number; text: string; plain: string; type: string; tags: string; occurrences: number }
export interface DhikrSeed { text: string; count?: number; virtue?: string }
export interface AdhkarSeed { id: string; title: string; icon?: string; desc?: string; items?: DhikrSeed[] }
export interface BundledContent { duas: DuaSeed[]; stageDuas: DuaaSeed[]; adhkar: AdhkarSeed[] }

export const CONTENT_FP_KEY = 'content_fp';

function reseedAdhkar(db: SyncDatabase, adhkar: AdhkarSeed[]): void {
  db.runSync('DELETE FROM adhkar_items;');
  db.runSync('DELETE FROM adhkar_categories;');
  const stmtCat = db.prepareSync('INSERT INTO adhkar_categories (id, title, icon, time_hint, count) VALUES (?, ?, ?, ?, ?);');
  const stmtItem = db.prepareSync('INSERT INTO adhkar_items (category_id, item_index, text, count, reward) VALUES (?, ?, ?, ?, ?);');
  for (const cat of adhkar) {
    stmtCat.executeSync([cat.id, cat.title, cat.icon || 'leaf-outline', cat.desc || '', cat.items?.length || 0]);
    (cat.items || []).forEach((item, idx) => {
      stmtItem.executeSync([cat.id, idx + 1, item.text, item.count || 1, item.virtue || '']);
    });
  }
  stmtCat.finalizeSync();
  stmtItem.finalizeSync();
}

function reseedDuas(db: SyncDatabase, duas: DuaSeed[]): void {
  db.runSync('DELETE FROM duas;');
  const stmt = db.prepareSync('INSERT INTO duas (id, category, title, text, plain, sub, count) VALUES (?, ?, ?, ?, ?, ?, ?);');
  for (const d of duas) stmt.executeSync([d.id, d.cat, d.title, d.text, d.plain, d.sub || '', 1]);
  stmt.finalizeSync();
}

function reseedDuaa(db: SyncDatabase, stageDuas: DuaaSeed[]): void {
  db.runSync('DELETE FROM duaa;');
  const stmt = db.prepareSync('INSERT INTO duaa (id, text, plain, type, tags, occurrences) VALUES (?, ?, ?, ?, ?, ?);');
  for (const d of stageDuas) stmt.executeSync([d.id, d.text, d.plain, d.type, d.tags, d.occurrences]);
  stmt.finalizeSync();
}

/** Reseed the three bundled content groups when their fingerprint differs; ids stay stable so favorites survive. */
export function syncBundledContent(db: SyncDatabase, content: BundledContent): boolean {
  const fp = contentFingerprint([content.duas, content.stageDuas, content.adhkar]);
  const stored = db.getFirstSync<{ value: string }>('SELECT value FROM db_meta WHERE key = ?;', [CONTENT_FP_KEY]);
  if (stored?.value === fp) return false;
  db.withTransactionSync(() => {
    reseedAdhkar(db, content.adhkar);
    reseedDuas(db, content.duas);
    reseedDuaa(db, content.stageDuas);
    db.runSync('INSERT OR REPLACE INTO db_meta (key, value) VALUES (?, ?);', [CONTENT_FP_KEY, fp]);
  });
  return true;
}