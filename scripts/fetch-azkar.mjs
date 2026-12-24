/**
 * fetch-azkar.mjs — يجلب أذكار «حصن المسلم» من مصدر واحد فقط:
 *
 *   https://www.hisnmuslim.com/api/ar/ — الموقع الرسمي لكتاب «حصن المسلم»
 *   ١٣٢ باباً · النص مشكول + ملفات صوتية لكل ذكر.
 *   الكتاب: «حصن المسلم من أذكار الكتاب والسنة»
 *   المؤلف: سعيد بن علي بن وهف القحطاني — موقعه الرسمي: https://binwahaf.com
 *
 * لا يوجد مصدر ثانٍ: النص والعدد من الموقع الرسمي حرفياً. لا تُضاف أرقام أحاديث
 * من عندنا، ولا تُنسخ نصوص من مستودعات أخرى.
 *
 * المجموعات الأساسية (الصباح، المساء، الاستيقاظ، بعد الصلاة، النوم) نصوص مختارة
 * في src/data.ts مع عزوها، فتُستبعد أبواب الاستيقاظ/بعد الصلاة/النوم من هذا الملف
 * لتفادي التكرار. باب «أذكار الصباح والمساء» (27) يُجلب كاملاً كما ينشره الموقع.
 *
 * المخرجات: src/azkar.json
 */
import { writeFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dir = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dir, '..', 'src', 'azkar.json');

const OFFICIAL_INDEX = 'https://www.hisnmuslim.com/api/ar/husn_ar.json';
const OFFICIAL_CAT   = 'https://www.hisnmuslim.com/api/ar';

// أبواب تغطيها المجموعات الأساسية المحلية في src/data.ts (لتفادي التكرار)
// 1 = الاستيقاظ · 25 = بعد السلام من الصلاة · 28 = النوم
const SKIP_CHAPTERS = new Set([1, 25, 28]);

function clean(t) {
  if (!t) return '';
  return String(t)
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

async function getJSON(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'quran-and-adhkar/1.0' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} — ${res.statusText}`);
  return res.json();
}

/** يستخرج مصفوفة الأذكار من ملف الباب الرسمي: { "اسم الباب": [ ... ] } */
function chapterItems(json) {
  if (Array.isArray(json)) return json;
  const first = Object.values(json)[0];
  return Array.isArray(first) ? first : [];
}

async function main() {
  console.log('⬇  تحميل فهرس الأبواب من الموقع الرسمي…');
  console.log('   ', OFFICIAL_INDEX);

  const index = await getJSON(OFFICIAL_INDEX);
  const chapters = index['العربية'] || [];
  if (!chapters.length) throw new Error('لم يُعثر على قائمة الأبواب في الفهرس');
  console.log(`✓ ${chapters.length} باباً\n`);

  const categories = [];
  let total = 0;
  let failed = 0;

  for (const ch of chapters) {
    const id = Number(ch.ID);
    const title = clean(ch.TITLE);
    if (!id || !title) continue;
    if (SKIP_CHAPTERS.has(id)) {
      console.log(`  ↷ تخطّي «${title}» (تغطيه مجموعة محلية في data.ts)`);
      continue;
    }

    try {
      const json = await getJSON(`${OFFICIAL_CAT}/${id}.json`);
      const items = chapterItems(json)
        .map((x) => ({
          text:  clean(x.ARABIC_TEXT),
          count: Math.max(1, Number(x.REPEAT) || 1),
          ref:   'حصن المسلم',
        }))
        .filter((x) => x.text.length > 3);

      if (!items.length) continue;
      categories.push({ id: String(id), title, items });
      total += items.length;
      console.log(`  · ${title} — ${items.length} ذكر`);
    } catch (err) {
      failed++;
      console.warn(`  ✗ ${title}: ${err.message}`);
    }
  }

  const output = {
    source: 'حصن المسلم من أذكار الكتاب والسنة — سعيد بن علي بن وهف القحطاني',
    sourceUrl: 'https://binwahaf.com',
    textApi: OFFICIAL_INDEX,
    note:
      'مصدر واحد: الموقع الرسمي للكتاب. النص والعدد منقولان حرفياً؛ والمجموعات الأساسية الخمس نصوص مختارة محلية في src/data.ts.',
    fetchedAt: new Date().toISOString(),
    categories,
  };

  await writeFile(OUT, JSON.stringify(output, null, 2), 'utf8');

  console.log(`\n✅ تم الحفظ في src/azkar.json`);
  console.log(`   الأبواب: ${categories.length} · الأذكار: ${total}`);
  if (failed) console.warn(`   أبواب فشل تحميلها: ${failed}`);
}

main().catch((err) => {
  console.error('✗ فشل التوليد:', err.message);
  process.exit(1);
});
