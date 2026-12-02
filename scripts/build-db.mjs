import { existsSync, renameSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { CREATE_TABLES_SQL } from '../src/db/schema.ts';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const outputPath = join(root, 'quran_adhkar.db');
const temporaryPath = join(root, 'quran_adhkar.db.tmp');
const force = process.argv.includes('--force');

globalThis.require = createRequire(join(root, 'src', 'data.ts'));
const { SURAHS, ADHKAR, ALL_ADHKAR, DUAS, NAMES } = await import('../src/data.ts');
const { STAGE_DUAS } = await import('../src/duas_data.ts');

function stripTashkeel(text) {
  return text
    .replace(/\u0671/g, 'ا')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '');
}

function sqlValue(value) {
  if (value == null) return 'NULL';
  if (typeof value === 'number') return String(value);
  return `'${String(value).replace(/'/g, "''")}'`;
}

function insertRows(table, columns, rows) {
  if (!rows.length) return '';
  const prefix = `INSERT INTO ${table} (${columns.join(', ')}) VALUES `;
  const statements = [];
  for (let index = 0; index < rows.length; index += 200) {
    const chunk = rows.slice(index, index + 200);
    const values = chunk.map((row) => `(${row.map(sqlValue).join(', ')})`).join(', ');
    statements.push(`${prefix}${values};`);
  }
  return statements.join('\n');
}

function seedSurahs() {
  return insertRows(
    'surahs',
    ['number', 'name_ar', 'name_en', 'ayat_count', 'revelation_type', 'juz', 'hizb', 'page'],
    SURAHS.map((item) => [item.n, item.ar, item.en, item.ayat, item.place, item.juz, item.hizb, item.page]),
  );
}

function seedAyahs() {
  const rows = SURAHS.flatMap((surah) => surah.text.map((text, index) => [
    surah.n,
    index + 1,
    text,
    stripTashkeel(text),
    surah.page,
    surah.juz,
    surah.hizb,
  ]));
  return insertRows(
    'ayahs',
    ['surah_number', 'ayah_number', 'text', 'text_clean', 'page', 'juz', 'hizb'],
    rows,
  );
}

function seedAdhkar() {
  const categoryMap = new Map();
  for (const cat of [...ADHKAR, ...ALL_ADHKAR]) {
    if (!categoryMap.has(cat.id)) {
      categoryMap.set(cat.id, cat);
    }
  }
  const allCategories = Array.from(categoryMap.values());
  const categories = allCategories.map((category) => [
    category.id,
    category.title,
    category.icon || 'leaf-outline',
    category.desc || '',
    category.items?.length || 0,
  ]);
  const items = allCategories.flatMap((category) => (category.items || []).map((item, index) => [
    category.id,
    index + 1,
    item.text,
    item.count || 1,
    item.virtue || '',
  ]));
  return [
    insertRows('adhkar_categories', ['id', 'title', 'icon', 'time_hint', 'count'], categories),
    insertRows('adhkar_items', ['category_id', 'item_index', 'text', 'count', 'reward'], items),
  ].join('\n');
}

function seedDuas() {
  return insertRows(
    'duas',
    ['id', 'category', 'title', 'text', 'plain', 'sub', 'count'],
    DUAS.map((item) => [item.id, item.cat, item.title, item.text, stripTashkeel(item.text), item.sub || '', 1]),
  );
}

function seedDuaa() {
  return insertRows(
    'duaa',
    ['id', 'text', 'plain', 'type', 'tags', 'occurrences'],
    STAGE_DUAS.map((item) => [
      item.id,
      item.text,
      item.plain,
      item.type,
      item.tags,
      item.occurrences,
    ]),
  );
}

function seedNames() {
  return insertRows(
    'names',
    ['id', 'name_ar', 'transliteration', 'meaning'],
    NAMES.map((item) => [item.id, item.ar, item.tr, item.mean]),
  );
}

function buildSql() {
  const timestamp = new Date().toISOString();
  return [
    'PRAGMA foreign_keys = ON;',
    'BEGIN TRANSACTION;',
    CREATE_TABLES_SQL,
    `INSERT OR REPLACE INTO db_meta (key, value) VALUES ('seeded_v1', ${sqlValue(timestamp)});`,
    `INSERT OR REPLACE INTO db_meta (key, value) VALUES ('seeded_v2', ${sqlValue(timestamp)});`,
    `INSERT OR REPLACE INTO db_meta (key, value) VALUES ('seeded_adhkar_v4', ${sqlValue(timestamp)});`,
    `INSERT OR REPLACE INTO db_meta (key, value) VALUES ('seeded_duaa_v3', ${sqlValue(timestamp)});`,
    `INSERT OR REPLACE INTO db_meta (key, value) VALUES ('source', 'bundled-app-data');`,
    seedSurahs(),
    seedAyahs(),
    seedAdhkar(),
    seedDuas(),
    seedDuaa(),
    seedNames(),
    'COMMIT;',
  ].join('\n');
}

function runSqlite(args, input) {
  const result = spawnSync('sqlite3', args, { input, encoding: 'utf8' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(result.stderr || 'sqlite3 failed');
  return result.stdout.trim();
}

if (existsSync(outputPath) && !force) {
  throw new Error(`${outputPath} already exists. Re-run with --force to replace it.`);
}
rmSync(temporaryPath, { force: true });
runSqlite([temporaryPath], buildSql());
rmSync(outputPath, { force: true });
renameSync(temporaryPath, outputPath);

const summary = runSqlite([
  '-header',
  '-column',
  outputPath,
  "SELECT 'surahs' AS table_name, COUNT(*) AS rows FROM surahs UNION ALL SELECT 'ayahs', COUNT(*) FROM ayahs UNION ALL SELECT 'adhkar_categories', COUNT(*) FROM adhkar_categories UNION ALL SELECT 'adhkar_items', COUNT(*) FROM adhkar_items UNION ALL SELECT 'duas', COUNT(*) FROM duas UNION ALL SELECT 'duaa', COUNT(*) FROM duaa UNION ALL SELECT 'names', COUNT(*) FROM names;",
]);
console.log(summary);
console.log(`Created ${outputPath}`);
