/**
 * Ayah time spans inside a whole-surah recitation file.
 *
 * The app streams one audio file per surah (`src/engine/reciters.ts`), and no public timing
 * service indexes those exact files — the ones that exist (Kalamalah, Quran.com) describe a
 * different edition of the same recitation, so using them would drift. Instead the measured
 * duration is distributed over the ayahs by word count. Murattal recitation keeps a near
 * constant pace, so this lands close enough to follow the reciter, works for every reciter,
 * and never plays a different voice from the one the reader picked.
 */

export interface AyahSpan {
  ayah: number;
  /** Seconds from the start of the surah file. */
  start: number;
  /** Seconds from the start of the surah file. */
  end: number;
}

/** Every ayah is followed by a breath, so each one carries a little extra length. */
const AYAH_PAUSE_WORDS = 1.2;
/** "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ" opens every surah except at-Tawbah. */
const BASMALA_WORDS = 4;

export function estimateAyahSpans(
  surahNo: number,
  wordCounts: number[],
  durationSeconds: number,
): AyahSpan[] {
  if (!(durationSeconds > 0) || wordCounts.length === 0) return [];
  const lead = surahNo !== 1 && surahNo !== 9 ? BASMALA_WORDS + AYAH_PAUSE_WORDS : 0;
  const weights = wordCounts.map((count) => Math.max(1, count) + AYAH_PAUSE_WORDS);
  const total = lead + weights.reduce((sum, weight) => sum + weight, 0);
  if (!(total > 0)) return [];

  const spans: AyahSpan[] = [];
  let elapsed = lead;
  for (let i = 0; i < weights.length; i++) {
    const start = (elapsed / total) * durationSeconds;
    elapsed += weights[i];
    spans.push({ ayah: i + 1, start, end: (elapsed / total) * durationSeconds });
  }
  return spans;
}

/** The ayah sounding at `seconds`, or null before the first ayah and after the last. */
export function activeAyahAt(spans: AyahSpan[], seconds: number): number | null {
  if (spans.length === 0) return null;
  if (seconds < spans[0].start) return null;
  let low = 0;
  let high = spans.length - 1;
  let found = 0;
  while (low <= high) {
    const mid = (low + high) >> 1;
    if (spans[mid].start <= seconds) {
      found = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return spans[found].ayah;
}
