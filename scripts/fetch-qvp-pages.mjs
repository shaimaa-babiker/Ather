import fs from 'node:fs';
import path from 'node:path';

const BASE = process.env.QVP_BASE || 'https://cdn.quran.ws/qvp/v0.4.0';
const OUT_DIR = path.resolve(process.cwd(), 'assets', 'quran-pages');
const TOTAL_PAGES = 604;
const CONCURRENCY = 16;

const pad3 = (n) => String(n).padStart(3, '0');

async function downloadFile(relName) {
  const dest = path.join(OUT_DIR, relName);
  if (fs.existsSync(dest) && fs.statSync(dest).size > 0) {
    return { name: relName, skipped: true, bytes: fs.statSync(dest).size };
  }
  const url = `${BASE}/${relName}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed ${url}: HTTP ${res.status}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(dest, buf);
  return { name: relName, skipped: false, bytes: buf.length };
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const files = ['atlas.qva'];
  for (let p = 1; p <= TOTAL_PAGES; p++) {
    files.push(`${pad3(p)}.qvp`);
  }

  let index = 0;
  let downloaded = 0;
  let skipped = 0;
  let totalBytes = 0;

  async function worker() {
    while (index < files.length) {
      const i = index++;
      const res = await downloadFile(files[i]);
      totalBytes += res.bytes;
      if (res.skipped) skipped++;
      else downloaded++;
      if ((downloaded + skipped) % 100 === 0 || downloaded + skipped === files.length) {
        process.stdout.write(`\r[fetch-qvp-pages] ${downloaded + skipped}/${files.length} files`);
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
  console.log(
    `\nDone! Downloaded: ${downloaded}, Skipped: ${skipped}, Total size: ${(totalBytes / 1024 / 1024).toFixed(2)} MB in ${OUT_DIR}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
