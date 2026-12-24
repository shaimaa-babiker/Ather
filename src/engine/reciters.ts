export type ReciterLanguage = 'ar' | 'eng';

export interface ReciterInfo {
  id: number;
  moshafId: number;
  slug: string;
  nameAr: string;
  letter: string;
  styleAr: string;
  serverUrl: string;
  suras: number[];
  kalamalahSlug?: string;
  quranComId?: number;
  everyAyahFolder?: string;
}

interface ApiMoshaf {
  id?: unknown;
  moshaf_type?: unknown;
  name?: unknown;
  Server?: unknown;
  suras?: unknown;
}

interface ApiReciter {
  id?: unknown;
  name?: unknown;
  letter?: unknown;
  moshaf?: unknown;
}

const API_TIMEOUT_MS = 10_000;
const HAFS_MURATTAL_TYPE = 11;
const MAX_SURAH = 114;
let recitersPromise: Promise<ReciterInfo[]> | null = null;

function parseSuras(raw: unknown): number[] {
  if (typeof raw !== 'string') return [];
  const suras = raw
    .split(',')
    .map((value) => Number(value.trim()))
    .filter((value) => Number.isInteger(value) && value >= 1 && value <= MAX_SURAH);
  return [...new Set(suras)].sort((a, b) => a - b);
}

function parseServer(raw: unknown): string | null {
  if (typeof raw !== 'string' || !raw) return null;
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' ? url.toString().replace(/\/+$/, '') : null;
  } catch {
    return null;
  }
}

function isMoshaf(value: unknown): value is ApiMoshaf {
  return typeof value === 'object' && value !== null;
}

function validMoshafs(raw: unknown): ApiMoshaf[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (item) => isMoshaf(item) && parseServer(item.Server) && parseSuras(item.suras).length > 0,
  );
}

function preferredMoshaf(raw: unknown): ApiMoshaf | null {
  const list = validMoshafs(raw);
  const hafs = list.find((item) => Number(item.moshaf_type) === HAFS_MURATTAL_TYPE);
  return hafs ?? list[0] ?? null;
}

function parseReciter(raw: unknown): ReciterInfo | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const item = raw as ApiReciter;
  const id = Number(item.id);
  const nameAr = typeof item.name === 'string' ? item.name.trim() : '';
  const letter = typeof item.letter === 'string' ? item.letter.trim() : '';
  const moshaf = preferredMoshaf(item.moshaf);
  const serverUrl = moshaf ? parseServer(moshaf.Server) : null;
  const suras = moshaf ? parseSuras(moshaf.suras) : [];
  if (!Number.isInteger(id) || !nameAr || !moshaf || !serverUrl || !suras.length) return null;

  const moshafId = Number(moshaf.id) || id;
  return {
    id,
    moshafId,
    slug: `mp3quran-${id}-${moshafId}`,
    nameAr,
    letter,
    styleAr: typeof moshaf.name === 'string' ? moshaf.name : '',
    serverUrl,
    suras,
  };
}

export function parseReciterResponse(payload: unknown): ReciterInfo[] {
  if (typeof payload !== 'object' || payload === null) return [];
  const reads = (payload as { reads?: unknown }).reads;
  if (!Array.isArray(reads)) return [];
  return reads
    .map(parseReciter)
    .filter((item): item is ReciterInfo => item !== null)
    .sort((a, b) => a.nameAr.localeCompare(b.nameAr, 'ar'));
}

async function requestReciters(language: ReciterLanguage): Promise<ReciterInfo[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  try {
    const response = await fetch(`https://api.mp3quran.net/api_2/reads?language=${language}`, {
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!response.ok) throw new Error('Reciter request failed');
    const reciters = parseReciterResponse(await response.json());
    if (!reciters.length) throw new Error('Reciter response was empty');
    return reciters;
  } finally {
    clearTimeout(timeout);
  }
}

export function fetchReciterList(language: ReciterLanguage = 'ar'): Promise<ReciterInfo[]> {
  if (recitersPromise) return recitersPromise;
  const request = requestReciters(language);
  recitersPromise = request;
  request.catch(() => {
    if (recitersPromise === request) recitersPromise = null;
  });
  return request;
}

export function normalizeReciterQuery(query: string): string {
  return query
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .trim();
}

export function filterReciters(reciters: ReciterInfo[], query: string): ReciterInfo[] {
  const normalized = normalizeReciterQuery(query);
  if (!normalized) return reciters;
  return reciters.filter((reciter) =>
    normalizeReciterQuery(`${reciter.nameAr} ${reciter.styleAr} ${reciter.letter}`).includes(normalized),
  );
}

export function reciterSupportsSurah(reciter: ReciterInfo, surah: number): boolean {
  return Number.isInteger(surah) && surah >= 1 && surah <= MAX_SURAH && reciter.suras.includes(surah);
}

export function buildSurahAudioUrl(reciter: ReciterInfo, surah: number, requestId?: string): string {
  if (!reciterSupportsSurah(reciter, surah)) return '';
  const filename = `${String(surah).padStart(3, '0')}.mp3`;
  const query = requestId ? `?athar=${encodeURIComponent(requestId)}` : '';
  return `${reciter.serverUrl}/${filename}${query}`;
}

const ALL_SURAS = Array.from({ length: MAX_SURAH }, (_, i) => i + 1);

export const DEFAULT_RECITERS: ReciterInfo[] = [
  {
    id: 1,
    moshafId: 1,
    slug: 'mishary-rashid-alafasy',
    kalamalahSlug: 'mishary-rashid-alafasy',
    quranComId: 7,
    nameAr: 'مشاري راشد العفاسي',
    letter: 'م',
    styleAr: 'حفص عن عاصم - مرتل',
    everyAyahFolder: 'Alafasy_128kbps',
    serverUrl: 'https://server8.mp3quran.net/afs',
    suras: ALL_SURAS,
  },
  {
    id: 2,
    moshafId: 2,
    slug: 'yasser-al-dosari',
    kalamalahSlug: 'yasser-al-dosari',
    quranComId: 11,
    nameAr: 'ياسر الدوسري',
    letter: 'ي',
    styleAr: 'حفص عن عاصم - مرتل',
    everyAyahFolder: 'Yasser_Ad-Dussary_128kbps',
    serverUrl: 'https://server11.mp3quran.net/yasser',
    suras: ALL_SURAS,
  },
  {
    id: 3,
    moshafId: 3,
    slug: 'maher-al-muaiqly',
    kalamalahSlug: 'maher-al-muaiqly',
    quranComId: 10,
    nameAr: 'ماهر المعيقلي',
    letter: 'م',
    styleAr: 'حفص عن عاصم - مرتل',
    everyAyahFolder: 'MaherAlMuaiqly128kbps',
    serverUrl: 'https://server12.mp3quran.net/maher',
    suras: ALL_SURAS,
  },
  {
    id: 4,
    moshafId: 4,
    slug: 'abdul-basit-murattal',
    kalamalahSlug: 'abdul-basit-murattal',
    quranComId: 2,
    nameAr: 'عبد الباسط عبد الصمد',
    letter: 'ع',
    styleAr: 'مرتل',
    everyAyahFolder: 'Abdul_Basit_Murattal_192kbps',
    serverUrl: 'https://server7.mp3quran.net/basit',
    suras: ALL_SURAS,
  },
  {
    id: 5,
    moshafId: 5,
    slug: 'mahmoud-khalil-al-husary',
    kalamalahSlug: 'mahmoud-khalil-al-husary',
    quranComId: 6,
    nameAr: 'محمود خليل الحصري',
    letter: 'م',
    styleAr: 'مرتل',
    everyAyahFolder: 'Husary_128kbps',
    serverUrl: 'https://server13.mp3quran.net/husr',
    suras: ALL_SURAS,
  },
  {
    id: 6,
    moshafId: 6,
    slug: 'muhammad-siddiq-al-minshawi',
    kalamalahSlug: 'muhammad-siddiq-al-minshawi',
    quranComId: 9,
    nameAr: 'محمد صديق المنشاوي',
    letter: 'م',
    styleAr: 'مرتل',
    everyAyahFolder: 'Minshawy_Murattal_128kbps',
    serverUrl: 'https://server10.mp3quran.net/minsh',
    suras: ALL_SURAS,
  },
  {
    id: 7,
    moshafId: 7,
    slug: 'saad-al-ghamdi',
    kalamalahSlug: 'saad-al-ghamdi',
    quranComId: 5,
    nameAr: 'سعد الغامدي',
    letter: 'س',
    styleAr: 'مرتل',
    everyAyahFolder: 'Ghamadi_40kbps',
    serverUrl: 'https://server7.mp3quran.net/s_gmd',
    suras: ALL_SURAS,
  },
  {
    id: 8,
    moshafId: 8,
    slug: 'abdur-rahman-as-sudais',
    kalamalahSlug: 'abdur-rahman-as-sudais',
    quranComId: 3,
    nameAr: 'عبد الرحمن السديس',
    letter: 'ع',
    styleAr: 'مرتل',
    everyAyahFolder: 'Abdurrahmaan_As-Sudais_192kbps',
    serverUrl: 'https://server11.mp3quran.net/sds',
    suras: ALL_SURAS,
  },
  {
    id: 9,
    moshafId: 9,
    slug: 'hani-ar-rifai',
    kalamalahSlug: 'hani-ar-rifai',
    quranComId: 4,
    nameAr: 'هاني الرفاعي',
    letter: 'ه',
    styleAr: 'مرتل',
    everyAyahFolder: 'Hani_Rifai_192kbps',
    serverUrl: 'https://server8.mp3quran.net/hani',
    suras: ALL_SURAS,
  },
];

export function resolveReciter(slug?: string, list: ReciterInfo[] = DEFAULT_RECITERS): ReciterInfo {
  const source = list.length > 0 ? list : DEFAULT_RECITERS;
  if (!slug) return source[0] ?? DEFAULT_RECITERS[0];
  return (
    source.find((r) => r.slug === slug || r.kalamalahSlug === slug) ??
    DEFAULT_RECITERS.find((r) => r.slug === slug || r.kalamalahSlug === slug) ??
    source[0] ??
    DEFAULT_RECITERS[0]
  );
}

export function everyAyahUri(reciter: ReciterInfo, surah: number, ayah: number): string {
  const folder = reciter.everyAyahFolder || 'Alafasy_128kbps';
  const s = String(surah).padStart(3, '0');
  const a = String(ayah).padStart(3, '0');
  return `https://everyayah.com/data/${folder}/${s}${a}.mp3`;
}

export async function fetchReciters(): Promise<ReciterInfo[]> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
    try {
      const res = await fetch('https://api.kalamalah.com/api/reciters', { signal: controller.signal });
      if (res.ok) {
        const json: unknown = await res.json();
        const rawList = Array.isArray(json)
          ? json
          : Array.isArray((json as { reciters?: unknown })?.reciters)
            ? (json as { reciters: unknown[] }).reciters
            : Array.isArray((json as { data?: unknown })?.data)
              ? (json as { data: unknown[] }).data
              : [];
        if (rawList.length > 0) {
          const merged = [...DEFAULT_RECITERS];
          const seen = new Set(merged.map((r) => r.kalamalahSlug || r.slug));
          for (let i = 0; i < rawList.length; i++) {
            const item = rawList[i] as Record<string, unknown>;
            const slug = String(item?.slug ?? item?.identifier ?? item?.id ?? '').trim();
            const nameAr = String(item?.arabic_name ?? item?.name_ar ?? item?.name ?? '').trim();
            if (!slug || !nameAr || seen.has(slug)) continue;
            seen.add(slug);
            merged.push({
              id: 1000 + i,
              moshafId: 1000 + i,
              slug,
              kalamalahSlug: slug,
              nameAr,
              letter: nameAr.charAt(0),
              styleAr: typeof item?.style === 'string' ? item.style : 'مرتل',
              serverUrl: `https://api.kalamalah.com/api/${encodeURIComponent(slug)}/murattal`,
              suras: ALL_SURAS,
            });
          }
          return merged;
        }
      }
    } finally {
      clearTimeout(timeout);
    }
  } catch {
    // Fall back to mp3quran.net or defaults
  }

  try {
    const list = await fetchReciterList('ar');
    if (list.length > 0) {
      const seen = new Set(DEFAULT_RECITERS.map((r) => r.nameAr));
      return [...DEFAULT_RECITERS, ...list.filter((r) => !seen.has(r.nameAr))];
    }
  } catch {
    // Offline fallback
  }

  return DEFAULT_RECITERS;
}
