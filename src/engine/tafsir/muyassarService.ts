import { surah } from '../../data';
import {
  FIRST_SURAH_NUMBER,
  LAST_SURAH_NUMBER,
  MUYASSAR_EDITION_SLUG,
  TAFSIR_BODY_MARKER,
  TAFSIR_CDN_BASE,
  TAFSIR_REQUEST_TIMEOUT_MS,
} from './tafsirConstants';
import { TafsirRequestError, linkTimeout } from './tafsirRequest';

/** One surah of Tafsir Al-Muyassar, keyed by ayah number. */
export type MuyassarPassages = Record<number, string>;

/** CDN URL holding every ayah of one surah for the Muyassar edition. */
export function muyassarSurahUrl(surahNo: number): string {
  return `${TAFSIR_CDN_BASE}/${MUYASSAR_EDITION_SLUG}/${surahNo}.json`;
}

/**
 * One request per surah, not per ayah: the reader annotates every ayah, and the
 * edition publishes a whole surah per file. Persisting is the caller's job.
 */
export async function fetchMuyassarSurah(
  surahNo: number,
  callerSignal: AbortSignal,
): Promise<MuyassarPassages> {
  assertSurahRef(surahNo);
  const timed = linkTimeout(callerSignal, TAFSIR_REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(muyassarSurahUrl(surahNo), {
      signal: timed.signal,
      cache: 'no-store',
    });
    if (!response.ok) throw new TafsirRequestError('status');
    return parseMuyassarSurah(await response.json());
  } catch (error) {
    if (callerSignal.aborted) throw error;
    if (error instanceof TafsirRequestError) throw error;
    throw new TafsirRequestError('network');
  } finally {
    timed.cancel();
  }
}

/** Map ayah number to commentary. Entries without usable text are omitted. */
export function parseMuyassarSurah(payload: unknown): MuyassarPassages {
  if (!Array.isArray(payload)) throw new TafsirRequestError('shape');
  const passages: MuyassarPassages = {};
  for (const item of payload) {
    const passage = readPassage(item);
    if (passage) passages[passage.ayah] = passage.text;
  }
  if (Object.keys(passages).length === 0) throw new TafsirRequestError('shape');
  return passages;
}

/**
 * Drop the editorial front matter printed before `[التفسير]` on a surah's first
 * ayah so an inline card never shows the surah naming/objectives block.
 */
export function tafsirBody(text: string): string {
  const trimmed = text.trim();
  const markerAt = trimmed.indexOf(TAFSIR_BODY_MARKER);
  if (markerAt === -1) return trimmed;
  return trimmed.slice(markerAt + TAFSIR_BODY_MARKER.length).trim();
}

function readPassage(item: unknown): { ayah: number; text: string } | null {
  if (!isRecord(item) || typeof item.ayah !== 'number' || typeof item.text !== 'string') return null;
  const text = tafsirBody(item.text);
  return text ? { ayah: item.ayah, text } : null;
}

function assertSurahRef(surahNo: number): void {
  const meta = surah(surahNo);
  if (surahNo < FIRST_SURAH_NUMBER || surahNo > LAST_SURAH_NUMBER || !meta) {
    throw new TafsirRequestError('ref');
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
