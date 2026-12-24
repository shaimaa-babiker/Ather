import { clampPage } from './pageSource';

type PageEntry = [number, string, string, number];
type QuarterEntry = [number, string, number];

export interface PrintedPageLocation {
  page: number;
  surah: number;
  ayah: number;
  juz: number;
  hizb: number;
  rubuAlHizb: number;
}

const atlas = require('./atlas.json') as {
  pages: PageEntry[];
  rubu_al_hizbs: QuarterEntry[];
};

const pages = new Map(atlas.pages.map((entry) => [entry[0], entry]));
const ayahKey = (ref: string): number => {
  const [surah, ayah] = ref.split(':');
  return Number(surah) * 10000 + Number(ayah);
};

export function printedPageLocation(input: number): PrintedPageLocation {
  const page = clampPage(input);
  const range = pages.get(page)!;
  const first = ayahKey(range[1]);
  const [surah, ayah] = range[1].split(':').map(Number);

  let lo = 0;
  let hi = atlas.rubu_al_hizbs.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (ayahKey(atlas.rubu_al_hizbs[mid][1]) <= first) lo = mid + 1;
    else hi = mid - 1;
  }

  const rubuAlHizb = atlas.rubu_al_hizbs[Math.max(0, hi)][0];
  return {
    page,
    surah,
    ayah,
    juz: Math.ceil(rubuAlHizb / 8),
    hizb: Math.ceil(rubuAlHizb / 4),
    rubuAlHizb,
  };
}
