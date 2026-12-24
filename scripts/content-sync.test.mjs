import assert from 'node:assert/strict';
import test from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { CREATE_TABLES_SQL } from '../src/db/schema.ts';
import { syncBundledContent, CONTENT_FP_KEY } from '../src/db/contentSync.ts';
import { contentFingerprint } from '../src/db/contentFingerprint.ts';

function openDb() {
  const raw = new DatabaseSync(':memory:');
  raw.exec(CREATE_TABLES_SQL);
  return {
    raw,
    execSync: (sql) => raw.exec(sql),
    runSync: (sql, params = []) => raw.prepare(sql).run(...params),
    getFirstSync: (sql, params = []) => raw.prepare(sql).get(...params) ?? null,
    prepareSync: (sql) => {
      const st = raw.prepare(sql);
      return { executeSync: (p = []) => st.run(...p), finalizeSync: () => {} };
    },
    withTransactionSync: (fn) => {
      raw.exec('BEGIN');
      try { fn(); raw.exec('COMMIT'); } catch (e) { raw.exec('ROLLBACK'); throw e; }
    },
  };
}

const content = () => ({
  duas: [{ id: 'd1', cat: 'q', title: 'عنوان', text: 'نَصّ', plain: 'نص', sub: '' }],
  stageDuas: [{ id: 1, text: 'دُعَاء', plain: 'دعاء', type: 'quran', tags: '["a"]', occurrences: 2 }],
  adhkar: [{ id: 'morning', title: 'الصباح', icon: 'sunny', desc: '', items: [{ text: 'ذِكْر', count: 3, virtue: '' }] }],
});

const rows = (db, sql) => db.raw.prepare(sql).all();
const fpOf = (db) => db.getFirstSync('SELECT value FROM db_meta WHERE key = ?;', [CONTENT_FP_KEY])?.value;

test('first sync seeds all three content groups and records the fingerprint', () => {
  const db = openDb();
  assert.equal(syncBundledContent(db, content()), true);
  assert.equal(rows(db, 'SELECT * FROM duas').length, 1);
  assert.equal(rows(db, 'SELECT * FROM duaa').length, 1);
  assert.equal(rows(db, 'SELECT * FROM adhkar_categories').length, 1);
  assert.equal(rows(db, 'SELECT * FROM adhkar_items').length, 1);
  assert.equal(fpOf(db), contentFingerprint([content().duas, content().stageDuas, content().adhkar]));
});

test('unchanged content skips the reseed entirely', () => {
  const db = openDb();
  syncBundledContent(db, content());
  db.runSync('UPDATE duas SET text = ? WHERE id = ?', ['يدوي', 'd1']);
  assert.equal(syncBundledContent(db, content()), false);
  assert.equal(rows(db, 'SELECT text FROM duas')[0].text, 'يدوي');
});

test('edited text, counts and occurrences reach an already-seeded install', () => {
  const db = openDb();
  syncBundledContent(db, content());
  const next = content();
  next.duas[0].text = 'نَصّ محدّث';
  next.duas[0].plain = 'نص محدث';
  next.stageDuas[0].occurrences = 9;
  next.adhkar[0].items[0].count = 7;
  assert.equal(syncBundledContent(db, next), true);
  assert.equal(rows(db, 'SELECT text, plain FROM duas')[0].text, 'نَصّ محدّث');
  assert.equal(rows(db, 'SELECT plain FROM duas')[0].plain, 'نص محدث');
  assert.equal(rows(db, 'SELECT occurrences FROM duaa')[0].occurrences, 9);
  assert.equal(rows(db, 'SELECT count FROM adhkar_items')[0].count, 7);
});

test('removed rows disappear while favorites on stable ids survive', () => {
  const db = openDb();
  syncBundledContent(db, content());
  db.runSync('INSERT INTO favorites (kind, item_id, created_at) VALUES (?, ?, ?)', ['dua', 'd1', 1]);
  db.runSync('INSERT INTO favorites (kind, item_id, created_at) VALUES (?, ?, ?)', ['duaa', '1', 2]);
  const next = content();
  next.duas = [];
  assert.equal(syncBundledContent(db, next), true);
  assert.equal(rows(db, 'SELECT * FROM duas').length, 0);
  assert.equal(rows(db, 'SELECT * FROM duaa').length, 1);
  assert.equal(rows(db, 'SELECT * FROM favorites').length, 2);
});

test('adhkar categories and items are replaced without duplicates', () => {
  const db = openDb();
  syncBundledContent(db, content());
  const next = content();
  next.adhkar = [{
    id: 'evening', title: 'المساء', icon: 'moon', desc: '',
    items: [{ text: 'ثانٍ', count: 1, virtue: 'فضل' }, { text: 'أول', count: 2, virtue: '' }],
  }];
  assert.equal(syncBundledContent(db, next), true);
  assert.equal(rows(db, 'SELECT * FROM adhkar_categories').length, 1);
  assert.equal(rows(db, 'SELECT * FROM adhkar_categories')[0].id, 'evening');
  const items = rows(db, 'SELECT item_index, text, reward FROM adhkar_items ORDER BY item_index');
  assert.deepEqual(items.map((i) => i.text), ['ثانٍ', 'أول']);
  assert.equal(items[0].reward, 'فضل');
});

test('a failing row rolls back the whole reseed and keeps the old fingerprint', () => {
  const db = openDb();
  syncBundledContent(db, content());
  const before = fpOf(db);
  const bad = content();
  bad.duas[0].text = 'يجب أن يبقى القديم';
  bad.stageDuas[0].type = 'bogus';
  assert.throws(() => syncBundledContent(db, bad));
  assert.equal(rows(db, 'SELECT text FROM duas')[0].text, 'نَصّ');
  assert.equal(rows(db, 'SELECT type FROM duaa')[0].type, 'quran');
  assert.equal(fpOf(db), before);
});