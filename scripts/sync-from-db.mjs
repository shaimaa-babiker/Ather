import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const dbPath = join(root, 'quran_adhkar.db');
const duasDataPath = join(root, 'src', 'duas_data.ts');
const dataPath = join(root, 'src', 'data.ts');
const azkarJsonPath = join(root, 'src', 'azkar.json');

function clean(t) {
  return t
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[«»؛،\.\-\[\]:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function runSqlite(sql) {
  const result = spawnSync('sqlite3', ['-json', dbPath, sql], {
    encoding: 'utf8',
    maxBuffer: 1024 * 1024 * 64,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(result.stderr || 'sqlite3 failed');
  return JSON.parse(result.stdout.trim() || '[]');
}

function tsString(value) {
  return `'${String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n')}'`;
}


console.log('Reading from quran_adhkar.db...');

// 1. Sync duaa -> src/duas_data.ts
const duaaRows = runSqlite('SELECT id, text, plain, type, tags, occurrences FROM duaa ORDER BY id ASC;');
if (duaaRows.length > 0) {
  console.log(`Found ${duaaRows.length} duas in duaa table.`);

  let outputCode = `export interface DuaaStageRow {
  id: number;
  text: string;
  plain: string;
  type: 'quran' | 'prophetic' | 'general';
  tags: string;
  occurrences: number;
}

export type DuaaRow = DuaaStageRow;

export const STAGE_DUAS: DuaaStageRow[] = [
`;

  for (const d of duaaRows) {
    const plainText = d.plain ? d.plain : clean(d.text);
    outputCode += `  {
    id: ${d.id},
    text: ${JSON.stringify(d.text)},
    plain: ${JSON.stringify(plainText)},
    type: ${JSON.stringify(d.type)},
    tags: ${JSON.stringify(d.tags || '[]')},
    occurrences: ${Number(d.occurrences) || 1},
  },
`;
  }

  outputCode += `];\n\nexport const DUAS_DATA = STAGE_DUAS;\n`;

  writeFileSync(duasDataPath, outputCode, 'utf8');
  console.log(`✓ Updated src/duas_data.ts with ${duaaRows.length} rows from quran_adhkar.db`);
}

// 2. Sync duas -> src/data.ts (icons live only in the app, so keep existing ones)
const duasRows = runSqlite('SELECT id, category, title, text, sub FROM duas ORDER BY rowid ASC;');
if (duasRows.length > 0) {
  console.log(`Found ${duasRows.length} duas in duas table.`);

  const dataSource = readFileSync(dataPath, 'utf8');
  const icons = new Map();
  const iconPattern = /\{\s*id:\s*'([^']+)',[\s\S]*?icon:\s*'([^']+)'/g;
  for (const m of dataSource.matchAll(iconPattern)) icons.set(m[1], m[2]);

  const entries = duasRows.map((d) => {
    const icon = icons.get(d.id) || (d.category === 'q' ? 'book-outline' : 'sparkles-outline');
    return `  { id: ${tsString(d.id)}, title: ${tsString(d.title)}, sub: ${tsString(d.sub || '')}, icon: ${tsString(icon)}, cat: ${tsString(d.category)}, text: ${tsString(d.text)} },`;
  });

  const block = `export const DUAS: Dua[] = [\n${entries.join('\n')}\n];`;
  const marker = /export const DUAS: Dua\[\] = \[[\s\S]*?\n\];/;
  if (!marker.test(dataSource)) {
    throw new Error('Could not find the DUAS array in src/data.ts');
  }

  writeFileSync(dataPath, dataSource.replace(marker, block), 'utf8');
  console.log(`✓ Updated src/data.ts with ${duasRows.length} rows from quran_adhkar.db`);
}

// 3. Sync non-core adhkar_categories & adhkar_items -> src/azkar.json
const CORE_IDS = new Set(['morning', 'evening', 'waking', 'prayer', 'sleep']);
const azkarCats = runSqlite('SELECT id, title FROM adhkar_categories ORDER BY rowid ASC;')
  .filter((c) => !CORE_IDS.has(c.id));
const azkarItems = runSqlite('SELECT category_id, item_index, text, count, reward FROM adhkar_items ORDER BY category_id, item_index ASC;');
if (azkarCats.length > 0) {
  const itemsByCat = new Map();
  for (const item of azkarItems) {
    if (!itemsByCat.has(item.category_id)) itemsByCat.set(item.category_id, []);
    const entry = { text: item.text, count: Number(item.count) || 1 };
    if (item.reward) entry.virtue = item.reward;
    itemsByCat.get(item.category_id).push(entry);
  }
  const existingAz = JSON.parse(readFileSync(azkarJsonPath, 'utf8'));
  existingAz.categories = azkarCats.map((c) => ({
    id: c.id,
    title: c.title,
    items: itemsByCat.get(c.id) || [],
  }));
  writeFileSync(azkarJsonPath, JSON.stringify(existingAz, null, 2) + '\n', 'utf8');
  console.log(`✓ Updated src/azkar.json with ${azkarCats.length} categories from quran_adhkar.db`);
}

console.log('Sync from .db database completed successfully! ✓');