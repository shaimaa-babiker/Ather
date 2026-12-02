import { Platform } from 'react-native';

/**
 * Quran.ws engine — page source helpers (side-by-side with the text reader).
 *
 * The engine draws printed muṣḥaf pages from QVP page data. That data is **not** part of the
 * npm package: 604 pages (`NNN.qvp` + `NNN.words.json`) plus `atlas.qva` have to be shipped in
 * the app bundle under `assets/quran-pages/`. Until they are, the engine reader reports that it
 * is unavailable and the app keeps using `app/surah/[id].tsx`.
 *
 * The URIs below are the ones the native view understands (`asset://…` names a file in the app
 * bundle). Wiring that bundle path needs `expo prebuild` — see `QURAN_ENGINE.md`.
 */

/** Folder inside the app bundle that holds the page data. */
export const ENGINE_PAGES_DIR = 'pages';

/** The engine ships native views for Android and iOS only; web uses the canvas renderer. */
export const ENGINE_SUPPORTED = Platform.OS === 'ios' || Platform.OS === 'android';

/** A printed muṣḥaf is 604 pages; the engine addresses them 1-based. */
export const TOTAL_MUSHAF_PAGES = 604;

/** `7` → `007`, the naming the data release uses. */
export const pad3 = (n: number): string => String(n).padStart(3, '0');

/** Clamp a page number into the printed muṣḥaf. */
export const clampPage = (p: number): number => {
  const n = Math.round(p);
  if (!Number.isFinite(n)) return 1;
  return Math.max(1, Math.min(TOTAL_MUSHAF_PAGES, n));
};

/** `asset://pages/042.qvp` */
export const pageUri = (page: number): string => `asset://${ENGINE_PAGES_DIR}/${pad3(clampPage(page))}.qvp`;

/** `asset://pages/042.words.json` — the optional text sidecar (rasm/qpc/search forms). */
export const wordsUri = (page: number): string => `asset://${ENGINE_PAGES_DIR}/${pad3(clampPage(page))}.words.json`;

/** `asset://pages/atlas.qva` — ayah → page lookup, 10 KB. */
export const atlasUri = (): string => `asset://${ENGINE_PAGES_DIR}/atlas.qva`;

/**
 * Immutable CDN copy of the page data, used by the web canvas renderer.
 *
 * The URL is versioned and cached `immutable` for a year, so a printed page never changes under
 * a reader. `v0.4.0` is pinned deliberately (it is the line the lite decoder is tested against);
 * `https://cdn.quran.ws/qvp/latest.json` names the current release if this is ever bumped.
 */
export const QVP_CDN_BASE = 'https://cdn.quran.ws/qvp/v0.4.0';

/** `https://cdn.quran.ws/qvp/v0.4.0/042.qvp` */
export const remotePageUrl = (page: number): string => `${QVP_CDN_BASE}/${pad3(clampPage(page))}.qvp`;

/** `#rrggbb` + alpha → `#rrggbbaa`, the colour form the engine accepts. */
export function withAlpha(hex: string, alpha: number): string {
  const h = hex.replace('#', '');
  const rgb = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.slice(0, 6);
  const a = Math.round(Math.max(0, Math.min(1, alpha)) * 255)
    .toString(16)
    .padStart(2, '0');
  return `#${rgb.toLowerCase()}${a}`;
}
