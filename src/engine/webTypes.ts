import type { LiteWord } from '@quran.ws/engine/lite';
import type { MushafScrollDirection } from '../theme';

/**
 * Props shared by the two implementations of the web canvas reader:
 * `WebEnginePage.web.tsx` (real Canvas2D renderer) and `WebEnginePage.tsx` (native no-op).
 *
 * Metro picks the `.web.tsx` file on web; TypeScript resolves the plain `.tsx` one, so the two
 * must keep this exact shape.
 */
export interface WebEnginePageProps {
  /** Printed page number, 1–604. */
  page: number;
  /** Surah whose ayah selection applies to this page. */
  surah: number;
  selectedAyah: number | null;
  playingAyah: number | null;
  /** Optional 1-based word index within `playingAyah` for word-level emphasis. */
  playingWord?: number | null;
  ink: string;
  paper: string;
  /** Ornament colour for surah banner & ayah dress. */
  ornamentColor?: string;
  /** Soft fill colour inside the surah banner frame. */
  frameFill?: string;
  /** Secondary hairline/accent colour inside the surah banner frame. */
  frameHairline?: string;
  /** Fill behind selected words. */
  band: string;
  /** Highlight ink color for selected ayah words (`drawWords`). */
  selectInk?: string;
  /** Ink for the ayah being recited. */
  accent: string;
  /** Mushaf style key for the surah-header ornament (defaults to Hafs Madinah mumtaza). */
  headerStyle?: string;
  onWordTap: (word: LiteWord) => void;
  /** The printed surah-name heading was tapped. */
  onSurahHeaderTap?: (surah: number) => void;
  /** RTL page turn: +1 advances when the pointer moves right to left. */
  onSwipe: (pages: number) => void;
  scrollDirection?: MushafScrollDirection;
  onPageLoad: (info: { page: number; firstSurah?: number; firstAyah?: number }) => void;
  onError: (message: string) => void;
}
