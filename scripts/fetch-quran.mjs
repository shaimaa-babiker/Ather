/**
 * يجلب نص القرآن الكريم من مصدر واحد فقط:
 *   مجمع الملك فهد لطباعة المصحف الشريف — منصة مطوري برمجيات القرآن الكريم.
 *
 * المصدر الوحيد:
 *  • UthmanicHafs_v2-0.zip  (الإصدار 13.0 — خط الرسم العثماني، رواية حفص)
 *    داخله: hafsData_v2-0.json  (6236 آية، مع الجزء والصفحة وبداية السطر ونهايته)
 *    https://qurancomplex.gov.sa/quran-dev/
 *  • النص يونيكود مطابق لمصحف المدينة النبوية، والحزمة موقّعة ببصمة SHA-256 منشورة:
 *    a7b0e5591945712ec5e4d6142938ae4d1e9b49bdc89dff06222789bfebdfd72c
 *
 * لا يوجد مصدر ثانٍ:
 *  • أسماء السور والجزء والصفحة من ملف المجمع نفسه.
 *  • الحزب (عند أول آية) ومكية/مدنية: تصنيفان ثابتان مضمّنان أدناه، لا يُجلبان
 *    من أي مصدر شبكي. (الحزمة الرسمية لا تحتوي هذين العمودين.)
 *
 * ملاحظة على الرابط:
 *  بعد إعادة إطلاق موقع المجمع (2026) صار رابط التنزيل القديم يعيد 404.
 *  لذلك يُنزَّل الملف من أرشيف مطابق بايت ببايت (quran-ws/kfgqpc-resources)،
 *  ويُتحقق من البصمة المنشورة نفسها قبل القراءة. الملف الأصلي لم يُعدَّل.
 *
 * المخرجات: src/quran.json
 */
import { writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { inflateRawSync } from 'node:zlib';

// ── مصدر واحد: الحزمة الرسمية (أرشيف مطابق بالبصمة) ─────────────────
const SOURCE_PAGE = 'https://qurancomplex.gov.sa/quran-dev/';
const DOWNLOAD_URL =
  'https://cdn.quran.ws/KFGQPC/resources/quran-dev/uthmanic-hafs/UthmanicHafs_v2-0.zip';
const EXPECTED_SHA = 'a7b0e5591945712ec5e4d6142938ae4d1e9b49bdc89dff06222789bfebdfd72c';

// ── تصنيفان ثابتان (الحزمة الرسمية لا تصدّرهما) ─────────────────────
// الحزب عند أول آية — ١١٤ سورة. تحققت مطابقتها ١١٤/١١٤ قبل تثبيتها.
const HIZB = [
  1,1,5,8,11,13,16,18,19,21,22,24,25,26,27,27,29,30,31,32,33,34,35,35,36,37,38,39,40,41,
  41,42,42,43,44,44,45,46,46,47,48,49,49,50,50,51,51,51,52,52,52,53,53,53,54,54,54,55,55,55,
  55,56,56,56,56,56,57,57,57,57,57,58,58,58,58,58,58,59,59,59,59,59,59,59,59,59,60,60,60,60,
  60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,
];
// 'M' مكية · 'D' مدنية — ١١٤ سورة، بترتيب المصحف
const PLACE =
  'MDDDDMMDDMMMDMMMMMMMMDMDMMMMMMMMDMMMMMMMMMMMMMDDDMMMMMDMDDDDDDDDDD' +
  'MMMMMMMMMDMMMMMMMMMMMMMMMMMMMMMDDMMMMMMMMMMDMMMM';

// ── أدوات مساعدة ────────────────────────────────────────────────────
// أسماء تُعرض باصطلاح الإملاء الحديث (الرسم في ملف المجمع واحد، وهذا للعرض فقط)
const DISPLAY_NAMES = { 'الشوري': 'الشورى' };

const stripDiacritics = (s) =>
  s
    .replace(/\u0671/g, 'ا')
    .replace(/[\u064B-\u065F\u0670\u0653\u06D6-\u06ED\u0640]/g, '')
    .trim();

const fail = (msg) => {
  console.error(`✗ ${msg}`);
  process.exit(1);
};

async function fetchBuffer(url, timeout = 180_000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { 'User-Agent': 'quran-and-adhkar/1.0' },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
  } finally {
    clearTimeout(timer);
  }
}

// ── قارئ ZIP مصغّر (بدون تبعيات): يقرأ أول مدخل يطابق اسمه ──────────
function findEocd(buf) {
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 66_000); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) return i;
  }
  throw new Error('ملف ZIP غير صالح (EOCD)');
}

function extractZipEntry(buf, match) {
  const eocd = findEocd(buf);
  const count = buf.readUInt16LE(eocd + 10);
  const cdOff = buf.readUInt32LE(eocd + 16);
  let p = cdOff;

  for (let i = 0; i < count; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('فهرس ZIP تالف');
    const method     = buf.readUInt16LE(p + 10);
    const compSize   = buf.readUInt32LE(p + 20);
    const nameLen    = buf.readUInt16LE(p + 28);
    const extraLen   = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const localOff   = buf.readUInt32LE(p + 42);
    const name       = buf.toString('utf8', p + 46, p + 46 + nameLen);

    if (match(name)) {
      if (buf.readUInt32LE(localOff) !== 0x04034b50) throw new Error('ترويسة ZIP تالفة');
      const lNameLen  = buf.readUInt16LE(localOff + 26);
      const lExtraLen = buf.readUInt16LE(localOff + 28);
      const start     = localOff + 30 + lNameLen + lExtraLen;
      const data      = buf.subarray(start, start + compSize);
      return method === 0 ? data : inflateRawSync(data);
    }
    p += 46 + nameLen + extraLen + commentLen;
  }
  throw new Error('لم يُعثر على الملف داخل ZIP: ' + match.toString());
}

// ── التنزيل والتحقق ─────────────────────────────────────────────────
if (HIZB.length !== 114) fail(`جدول الحزب ${HIZB.length} ≠ 114`);
if (PLACE.length !== 114) fail(`جدول مكية/مدنية ${PLACE.length} ≠ 114`);
if (!/^[MD]{114}$/.test(PLACE)) fail('جدول مكية/مدنية يحتوي رمزاً غير M/D');
if (HIZB.some((h) => !Number.isInteger(h) || h < 1 || h > 60)) fail('قيمة حزب خارج 1..60');

console.log('⬇  جلب ملف مجمع الملك فهد (خط الرسم العثماني — حفص)…');
let zip;
try {
  zip = await fetchBuffer(DOWNLOAD_URL);
} catch (e) {
  fail(`تعذّر جلب الملف: ${e.message}`);
}

const sha = createHash('sha256').update(zip).digest('hex');
if (sha !== EXPECTED_SHA) {
  fail(`بصمة الملف غير مطابقة!\n  المتوقع: ${EXPECTED_SHA}\n  المحسوب: ${sha}`);
}
console.log('✓ البصمة مطابقة (SHA-256) — المصدر الرسمي (أرشيف مطابق)');

// ── استخراج JSON الرسمي ─────────────────────────────────────────────
const jsonBuf = extractZipEntry(zip, (n) => n.endsWith('hafsData_v2-0.json'));
let rows;
try {
  rows = JSON.parse(jsonBuf.toString('utf8'));
} catch (e) {
  fail('تعذّر قراءة JSON الرسمي: ' + e.message);
}

if (!Array.isArray(rows) || rows.length !== 6236) {
  fail(`عدد الآيات غير متوقع: ${Array.isArray(rows) ? rows.length : '—'} (المتوقع 6236)`);
}

// ── إزالة علامة رقم الآية من نهاية النص (التطبيق يرسم علامة ﴿﴾ بنفسه)
// كل صف ينتهي بمسافة ثم رمز من Arabic Presentation Forms-A (U+FB50–U+FDFF)
const cleanText = (s) => s.replace(/[\s\u00A0]+[\uFB50-\uFDFF]$/u, '').trim();

const bySura = new Map();
for (const row of rows) {
  const n = +row.sura_no;
  if (!bySura.has(n)) bySura.set(n, []);
  bySura.get(n).push(row);
}

// ── بناء السور ──────────────────────────────────────────────────────
const surahs = [];
let globalPos = 0;

for (let n = 1; n <= 114; n++) {
  const arr = (bySura.get(n) || []).sort((a, b) => a.aya_no - b.aya_no);
  if (!arr.length) fail(`السورة ${n} بلا آيات`);

  arr.forEach((r, i) => {
    if (+r.aya_no !== i + 1) fail(`ترقيم آيات السورة ${n} غير متصل`);
  });

  const text = arr.map((r) => {
    const t = cleanText(r.aya_text || '');
    if (!t) fail(`آية فارغة في السورة ${n}`);
    if (/<[^>]+>/.test(t)) fail(`وسم HTML في السورة ${n}`);
    return t;
  });

  const first = arr[0];
  const rawName = stripDiacritics(String(first.sura_name_ar || ''));
  if (!rawName) fail(`السورة ${n} بلا اسم عربي`);

  surahs.push({
    n,
    // اسم السورة من ملف المجمع نفسه (بدون تشكيل للعرض في القوائم)
    ar: DISPLAY_NAMES[rawName] || rawName,
    en: String(first.sura_name_en || '').trim(),
    ayat: arr.length,
    place: PLACE[n - 1] === 'M' ? 'مكية' : 'مدنية',
    juz: +first.jozz,
    hizb: HIZB[n - 1],
    page: +first.page,
    text,
  });

  globalPos += arr.length;
}

if (globalPos !== 6236) fail(`مجموع الآيات ${globalPos} ≠ 6236`);

// ── كتابة الملف ─────────────────────────────────────────────────────
const totalAyat = surahs.reduce((sum, s) => sum + s.ayat, 0);

await mkdir('src', { recursive: true });
await writeFile(
  'src/quran.json',
  JSON.stringify(
    {
      source:          'مجمع الملك فهد لطباعة المصحف الشريف — منصة مطوري برمجيات القرآن الكريم',
      sourceUrl:       SOURCE_PAGE,
      publisher:       'مجمع الملك فهد لطباعة المصحف الشريف — المدينة المنورة',
      textSource:      'مجمع الملك فهد لطباعة المصحف الشريف — خط الرسم العثماني (رواية حفص)',
      edition:         'KFGQPC Uthmanic Script HAFS — hafsData v13.0',
      version:         '13.0',
      archive:         'UthmanicHafs_v2-0.zip',
      downloadUrl:     DOWNLOAD_URL,
      downloadNote:
        'رابط التنزيل الرسمي القديم صار 404 بعد إعادة إطلاق موقع المجمع (2026)؛ هذا أرشيف مطابق بايت ببايت، ويُتحقق من بصمة المجمع المنشورة نفسها قبل القراءة.',
      sha256:          EXPECTED_SHA,
      license:
        'منصة مطوري برمجيات القرآن الكريم — المجمع: «يمكن استخدامه في تطوير التطبيقات والبرمجيات». النص لا يُعدَّل.',
      // الحزب ومكية/مدنية غير موجودين في الحزمة الرسمية؛ قيم ثابتة في السكربت
      // (لا تُجلب من مصدر آخر) لتبقى الحزمة الرسمية المصدر الوحيد.
      metaSource:      'قيم ثابتة داخل scripts/fetch-quran.mjs — لا جلب شبكي',
      rasm:            'مصحف المدينة النبوية',
      riwaya:          'حفص عن عاصم',
      fetchedAt:       new Date().toISOString(),
      surahs,
    },
    null,
    0,
  ),
  'utf8',
);

console.log('✓ تم الحفظ: src/quran.json');
console.log(`  ${surahs.length} سورة · ${totalAyat} آية · رسم عثماني (حفص)`);
console.log('  المصدر: مجمع الملك فهد — الإصدار 13.0 (SHA-256 موثّق)');
console.log('  الجزء/الصفحة/الأسماء: من ملف المجمع · الحزب ومكية/مدنية: جدولان ثابتان');
