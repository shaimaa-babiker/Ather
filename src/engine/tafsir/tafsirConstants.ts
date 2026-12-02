/** Pinned CDN revision. */
export const TAFSIR_CDN_BASE =
  'https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@v1.2.3/tafsir';

/** Network budget before the reader shows a retryable error. */
export const TAFSIR_REQUEST_TIMEOUT_MS = 10_000;

export const FIRST_SURAH_NUMBER = 1;
export const LAST_SURAH_NUMBER = 114;

/**
 * Tafsir Al-Muyassar as published by the King Fahd Complex and mirrored as static
 * JSON on the pinned CDN above. One file per surah.
 */
export const MUYASSAR_EDITION_SLUG = 'ar-tafsir-muyassar';

/** Local cache namespace for the Muyassar rows. Bump it if the edition changes. */
export const MUYASSAR_CACHE_EDITION = 'muyassar-v1';

/**
 * The printed edition prefixes each surah's first ayah with editorial front matter
 * (سورة naming, objectives) ahead of this marker. The reader shows only the
 * commentary that follows it.
 */
export const TAFSIR_BODY_MARKER = '[التفسير]';

/** Inline reader copy. */
export const MUYASSAR_COPY = {
  source: 'تفسير الميسر · المجمع الملك فهد لطباعة المصحف الشريف',
  loading: 'جارٍ تحميل التفسير…',
  error: 'تعذر تحميل التفسير. يرجى التحقق من اتصالك بالإنترنت',
  empty: 'لا يتوفر تفسير لهذه الآية.',
  retry: 'إعادة المحاولة',
} as const;

export const TAFSIR_INLINE_LAYOUT = {
  radius: 12,
  gap: 12,
  padding: 12,
  fontSize: 16,
  lineHeight: 30,
  skeletonLines: 2,
  skeletonHeight: 12,
} as const;
