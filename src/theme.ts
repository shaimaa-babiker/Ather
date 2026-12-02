import { Platform } from 'react-native';
export const FONTS = { ui: 'Tajawal_400Regular', uiMed: 'Tajawal_500Medium', uiBold: 'Tajawal_700Bold', uiBlack: 'Tajawal_800ExtraBold', display: 'Amiri_700Bold', displayReg: 'Amiri_400Regular', quran: 'UthmanicHafs' };
export const QSIZES = [18, 21, 25, 30];
export const FLABELS = ['صغير', 'متوسط', 'كبير', 'أكبر'];
export type Mode = 'light' | 'dark';
export type Accent = 'royal' | 'emerald' | 'dusk';
export type MushafPaper = 'theme' | 'blue' | 'green' | 'beige' | 'gray';
export type MushafReadingMode = 'page' | 'verse';
export type MushafScrollDirection = 'horizontal' | 'vertical';
export const ACCENTS: { key: Accent; label: string }[] = [{ key: 'royal', label: 'الملكي' }, { key: 'emerald', label: 'الزمردي' }, { key: 'dusk', label: 'الشفق' }];
export interface MushafPaperTheme {
  key: MushafPaper;
  label: string;
  icon: string;
  light: string;
  dark: string;
  lightInk: string;
  darkInk: string;
  frameBorder: string;
  darkFrameBorder: string;
  frameFill: string;
  darkFrameFill: string;
  frameHairline: string;
  darkFrameHairline: string;
  ornament: string;
  darkOrnament: string;
  accent: string;
  darkAccent: string;
  swatchBg: string;
  swatchBorder: string;
  swatchFill: string;
}

export interface ResolvedMushafPalette {
  paper: string;
  ink: string;
  frameBorder: string;
  frameFill: string;
  frameHairline: string;
  ornament: string;
  accent: string;
}

export const MUSHAF_PAPERS: MushafPaperTheme[] = [
  {
    key: 'gray',
    label: 'رمادي',
    icon: 'moon-outline',
    light: '#FFFFFF',
    dark: '#15191E',
    lightInk: '#000000',
    darkInk: '#F1F3F5',
    frameBorder: '#A8ACB0',
    darkFrameBorder: '#646C75',
    frameFill: '#F0F1F2',
    darkFrameFill: '#1F252C',
    frameHairline: '#D4D7DB',
    darkFrameHairline: '#323A45',
    ornament: '#92979D',
    darkOrnament: '#858E99',
    accent: '#6E747A',
    darkAccent: '#9CA3AF',
    swatchBg: '#FFFFFF',
    swatchBorder: '#9EA3A8',
    swatchFill: '#EAECEF',
  },
  {
    key: 'beige',
    label: 'بيج',
    icon: 'cafe-outline',
    light: '#FCF7EF',
    dark: '#221B15',
    lightInk: '#000000',
    darkInk: '#F8F0E5',
    frameBorder: '#A88B6A',
    darkFrameBorder: '#8B7055',
    frameFill: '#F3E8D8',
    darkFrameFill: '#2F251D',
    frameHairline: '#D9C8B4',
    darkFrameHairline: '#45372B',
    ornament: '#9C8265',
    darkOrnament: '#9D8266',
    accent: '#7D6346',
    darkAccent: '#B69A7B',
    swatchBg: '#FAF3E8',
    swatchBorder: '#9C8265',
    swatchFill: '#EAE0D2',
  },
  {
    key: 'green',
    label: 'أخضر',
    icon: 'leaf-outline',
    light: '#FAFDF6',
    dark: '#0F1F18',
    lightInk: '#000000',
    darkInk: '#EDF6EE',
    frameBorder: '#8FA87C',
    darkFrameBorder: '#5D8062',
    frameFill: '#EDF3E3',
    darkFrameFill: '#182D23',
    frameHairline: '#C5D5B6',
    darkFrameHairline: '#2A4535',
    ornament: '#8AA572',
    darkOrnament: '#6E9674',
    accent: '#5F784E',
    darkAccent: '#86AE8B',
    swatchBg: '#F7FAF1',
    swatchBorder: '#8AA572',
    swatchFill: '#DCE6CF',
  },
  {
    key: 'blue',
    label: 'أزرق',
    icon: 'sunny-outline',
    light: '#F4F9FD',
    dark: '#0D1B2A',
    lightInk: '#000000',
    darkInk: '#ECF4FA',
    frameBorder: '#85A4C4',
    darkFrameBorder: '#53779B',
    frameFill: '#ECF4FB',
    darkFrameFill: '#15283C',
    frameHairline: '#BDD2E6',
    darkFrameHairline: '#26415E',
    ornament: '#7FA2C4',
    darkOrnament: '#668FB8',
    accent: '#5A7FA3',
    darkAccent: '#82A8CE',
    swatchBg: '#F1F7FD',
    swatchBorder: '#789BC0',
    swatchFill: '#D8E6F3',
  },
];

export function normalizeMushafPaper(value: unknown): MushafPaper {
  return value === 'blue' || value === 'green' || value === 'beige' || value === 'gray' || value === 'theme' ? value : 'theme';
}
export function normalizeMushafReadingMode(value: unknown): MushafReadingMode {
  return value === 'verse' ? 'verse' : 'page';
}
export function normalizeMushafScrollDirection(value: unknown): MushafScrollDirection {
  return value === 'vertical' ? 'vertical' : 'horizontal';
}
export function mushafPalette(mode: Mode, paper: MushafPaper): ResolvedMushafPalette {
  const key = paper === 'theme' ? 'blue' : paper;
  const selected = MUSHAF_PAPERS.find((item) => item.key === key) || MUSHAF_PAPERS[3];
  return mode === 'dark'
    ? {
        paper: selected.dark,
        ink: selected.darkInk,
        frameBorder: selected.darkFrameBorder,
        frameFill: selected.darkFrameFill,
        frameHairline: selected.darkFrameHairline,
        ornament: selected.darkOrnament,
        accent: selected.darkAccent,
      }
    : {
        paper: selected.light,
        ink: selected.lightInk,
        frameBorder: selected.frameBorder,
        frameFill: selected.frameFill,
        frameHairline: selected.frameHairline,
        ornament: selected.ornament,
        accent: selected.accent,
      };
}

// ── Siraj palette: Navy Blue (#0A1C38 / #000080) · Silver (#C0C0C0) · Clean White (#FFFFFF) ──
const NAVY        = '#0A1C38';
const NAVY_DARK   = '#051020';
const NAVY_SURF   = '#0B1E38';
const NAVY_CARD   = '#0E2342';
const NAVY_LINE   = '#1E3558';

const SILVER       = '#C0C0C0';
const SILVER_LIGHT = '#E2E8F0';
const SILVER_SOFT  = '#F1F4F9';
const SILVER_MUTED = '#5C6F89';
const SILVER_DIM   = '#94A3B8';
const WHITE        = '#FFFFFF';

const A: any = {
  royal:   { d: [NAVY, NAVY_DARK, '#12294E', '#1B3B66'], k: [NAVY_DARK, NAVY_SURF, NAVY_CARD], bg: WHITE, soft: SILVER_SOFT, ink: NAVY, inkS: SILVER_MUTED, inkF: SILVER_DIM, paper: WHITE, line: SILVER_LIGHT },
  emerald: { d: [NAVY, NAVY_DARK, '#12294E', '#1B3B66'], k: [NAVY_DARK, NAVY_SURF, NAVY_CARD], bg: WHITE, soft: SILVER_SOFT, ink: NAVY, inkS: SILVER_MUTED, inkF: SILVER_DIM, paper: WHITE, line: SILVER_LIGHT },
  dusk:    { d: [NAVY, NAVY_DARK, '#12294E', '#1B3B66'], k: [NAVY_DARK, NAVY_SURF, NAVY_CARD], bg: WHITE, soft: SILVER_SOFT, ink: NAVY, inkS: SILVER_MUTED, inkF: SILVER_DIM, paper: WHITE, line: SILVER_LIGHT },
};

export function palette(mode: Mode, acc: Accent): any {
  const a = A[acc] || A.royal;
  const base = { n0: NAVY, n1: NAVY_DARK, n2: '#12294E', n3: '#1B3B66', onDark: WHITE, onDarkS: SILVER, onDarkF: SILVER_DIM, dLine: 'rgba(192,192,192,0.25)' };
  if (mode === 'light') return Object.assign(base, {
    mode, bg: WHITE, bgSoft: SILVER_SOFT, surface: WHITE, card: WHITE,
    line: SILVER_LIGHT, ink: NAVY, inkS: SILVER_MUTED, inkF: SILVER_DIM,
    gold: NAVY, goldS: SILVER, goldD: NAVY, goldBg: SILVER_SOFT,
    paper: WHITE, paperInk: NAVY, frame: SILVER, marker: SILVER_MUTED,
    ok: '#1E7A4C', okBg: '#E3F1E9', warn: '#A8721B', bad: '#B23A32', badBg: '#F9E9E7',
    info: NAVY, infoBg: SILVER_SOFT, scrim: 'rgba(10,28,56,0.60)', tab: WHITE,
  });
  // dark mode
  return Object.assign(base, {
    mode, bg: NAVY_DARK, bgSoft: NAVY_SURF, surface: NAVY_SURF, card: NAVY_CARD,
    line: NAVY_LINE, ink: WHITE, inkS: SILVER, inkF: '#768BA7',
    gold: WHITE, goldS: SILVER, goldD: SILVER_LIGHT, goldBg: 'rgba(192,192,192,0.14)',
    paper: NAVY_SURF, paperInk: WHITE, frame: '#768BA7', marker: SILVER,
    ok: '#43A873', okBg: '#43A87322', warn: '#D19A3D', bad: '#D2685C', badBg: '#D2685C22',
    info: SILVER, infoBg: 'rgba(192,192,192,0.14)', scrim: 'rgba(5,16,32,0.75)', tab: NAVY_SURF,
  });
}

export const shadow = (c: string, l = 1): any => Platform.select({
  ios: { shadowColor: c, shadowOpacity: 0.08 + l * 0.03, shadowRadius: 4 + l * 3, shadowOffset: { width: 0, height: 1 + l * 2 } },
  android: { elevation: l + 1 },
  web: { boxShadow: '0 ' + (1 + l * 2) + 'px ' + (6 + l * 4) + 'px rgba(10,28,56,' + (0.06 + l * 0.04) + ')' },
  default: {},
});