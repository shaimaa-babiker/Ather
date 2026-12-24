/**
 * Quran PNG API client (`https://png.quran.ws/api/v1/image/{surah}/{range}.{png|svg|pdf}`).
 *
 * Returns transparent-background vector/raster ayah artwork tinted to any hex ink color,
 * ideal for share cards and non-interactive static fallbacks composited over app themes.
 */

export type QuranImageFormat = 'png' | 'svg' | 'pdf';
export type QuranImageLayout = 'fit' | 'mushaf';
export type QuranImageAspect = 'wide' | 'square' | 'tall';

export interface QuranImageOptions {
  format?: QuranImageFormat;
  layout?: QuranImageLayout;
  aspect?: QuranImageAspect;
  width?: number;
  /** Hex ink color (e.g. `#15705D` or `#F5ECD7`). */
  color?: string;
}

export const PNG_API_BASE = 'https://png.quran.ws/api/v1/image';

/** Format a single ayah or inclusive ayah range (`255` or `255-257`). */
export function quranRangeString(startAyah: number, endAyah?: number): string {
  const start = Math.max(1, Math.floor(startAyah));
  if (endAyah == null || endAyah <= start) return String(start);
  return `${start}-${Math.floor(endAyah)}`;
}

/**
 * Build the Quran PNG API URL for a surah and ayah/range.
 *
 * Example output:
 * `https://png.quran.ws/api/v1/image/2/255.png?layout=fit&aspect=wide&width=1400&color=%2315705D`
 */
export function quranImageUrl(
  surah: number,
  range: string | number,
  options: QuranImageOptions = {},
): string {
  const s = Math.max(1, Math.min(114, Math.floor(surah)));
  const r = typeof range === 'number' ? quranRangeString(range) : range.trim() || '1';
  const format = options.format ?? 'png';
  const layout = options.layout ?? 'fit';
  const aspect = options.aspect ?? 'wide';
  const width = Math.max(200, Math.min(2800, Math.round(options.width ?? 1400)));
  const color = options.color ?? '#0A1C38';

  const params = new URLSearchParams({
    layout,
    aspect,
    width: String(width),
    color,
  });

  return `${PNG_API_BASE}/${s}/${r}.${format}?${params.toString()}`;
}
