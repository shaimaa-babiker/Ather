// Generates a soft, luxurious bell chime used when the compass aligns with the
// qibla. Pure synthesis (no external samples), 44.1 kHz mono 16-bit WAV.
//
//   node scripts/gen-qibla-chime.mjs
//
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SR = 44100;
const DUR = 1.8;
const OUT = resolve(dirname(fileURLToPath(import.meta.url)), '../assets/sounds/qibla-align.wav');

const notes = [
  { f: 1046.5, t: 0.0, a: 0.9 }, // C6
  { f: 1318.5, t: 0.10, a: 0.85 }, // E6
  { f: 1568.0, t: 0.20, a: 0.8 }, // G6
  { f: 2093.0, t: 0.32, a: 0.45 }, // C7 (airy sparkle)
];

const n = Math.floor(SR * DUR);
const buf = new Float32Array(n);

for (const note of notes) {
  const start = Math.floor(note.t * SR);
  for (let i = start; i < n; i++) {
    const t = (i - start) / SR;
    // soft 6 ms attack, exponential bell decay
    const attack = Math.min(1, t / 0.006);
    const env = attack * Math.exp(-t / 0.5);
    const w = 2 * Math.PI * note.f * t;
    const s =
      Math.sin(w) +
      0.34 * Math.sin(2 * w) * Math.exp(-t / 0.3) +
      0.13 * Math.sin(3.01 * w) * Math.exp(-t / 0.2);
    buf[i] += note.a * env * s;
  }
}

// gentle low-pass smoothing to remove the harshest harmonics
let prev = 0;
for (let i = 0; i < n; i++) {
  prev = prev + 0.35 * (buf[i] - prev);
  buf[i] = prev;
}

// short fade-out tail so the file never clicks
const fade = Math.floor(SR * 0.15);
for (let i = 0; i < fade; i++) buf[n - 1 - i] *= i / fade;

let peak = 0;
for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(buf[i]));
const gain = peak > 0 ? 0.32 / peak : 1;

const data = Buffer.alloc(n * 2);
for (let i = 0; i < n; i++) {
  const v = Math.max(-1, Math.min(1, buf[i] * gain));
  data.writeInt16LE(Math.round(v * 32767), i * 2);
}

const header = Buffer.alloc(44);
header.write('RIFF', 0);
header.writeUInt32LE(36 + data.length, 4);
header.write('WAVE', 8);
header.write('fmt ', 12);
header.writeUInt32LE(16, 16);
header.writeUInt16LE(1, 20); // PCM
header.writeUInt16LE(1, 22); // mono
header.writeUInt32LE(SR, 24);
header.writeUInt32LE(SR * 2, 28);
header.writeUInt16LE(2, 32);
header.writeUInt16LE(16, 34);
header.write('data', 36);
header.writeUInt32LE(data.length, 40);

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, Buffer.concat([header, data]));
console.log('wrote', OUT, (header.length + data.length) + ' bytes');
