import React, { createElement, useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Text, View } from 'react-native';
import { FONTS, type MushafScrollDirection } from '../theme';
import { engineModule } from './module';
import { pageUri, wordsUri } from './pageSource';
import { SURAH_HEADER_STYLE } from './surahHeaderFrame';
import type { Dress, Highlight, Ornament, PageInfo, QvpOrnaments, QvpPageViewProps, SelectionInfo, Word } from '@quran.ws/qvp-react-native';

type EngineModule = NonNullable<ReturnType<typeof engineModule>>;

const ORNAMENTS_URI = 'asset://pages/ornaments.qvo';

// The ornament set is loaded once for the whole app and shared by every page view. Only the
// surah-name band is dressed (mumtaza, matching the web header), with its palette repainted to
// match the reader's selected paper theme while keeping the surah name text in page ink (black
// in day mode, light in night mode); ayahMark/pageFrame stay null so the printed ayah medallions
// and page border are left as the source mushaf draws them.
interface LoadedSurahHeaderOrnament {
  set: QvpOrnaments;
  header: Ornament;
}

let ornamentPromise: Promise<LoadedSurahHeaderOrnament | null> | null = null;

function loadSurahHeaderOrnament(mod: EngineModule): Promise<LoadedSurahHeaderOrnament | null> {
  if (!ornamentPromise) {
    ornamentPromise = (async () => {
      try {
        const set = await mod.QvpOrnaments.load(ORNAMENTS_URI);
        const header = await set.find('surah_header', SURAH_HEADER_STYLE);
        // Read the asset licence before publishing a dressed page: only redraw a redistributable ornament.
        if (!header || !header.licence.redistributable) return null;
        return { set, header };
      } catch {
        return null;
      }
    })();
  }
  return ornamentPromise;
}

function useSurahHeaderDress(
  mod: EngineModule | null,
  ornamentColor: string,
  frameFill: string,
  frameHairline: string,
): Dress | null {
  const [loaded, setLoaded] = useState<LoadedSurahHeaderOrnament | null>(null);
  useEffect(() => {
    if (!mod) return;
    let alive = true;
    loadSurahHeaderOrnament(mod).then((res) => {
      if (alive) setLoaded(res);
    });
    return () => {
      alive = false;
    };
  }, [mod]);

  return useMemo(() => {
    if (!loaded) return null;
    const { set, header } = loaded;
    const transparent = '#00000000';
    const colors: [number, number, string][] = [];
    for (const part of header.parts) {
      if (part.name === 'slot') continue;
      if (part.stroke || part.name === 'line') {
        colors.push([header.index, part.index, ornamentColor]);
      } else if (part.name === 'c1' || part.name === 'c2') {
        colors.push([header.index, part.index, frameFill]);
      } else if (part.name === 'c5' || part.name === 'c7') {
        colors.push([header.index, part.index, frameHairline]);
      } else {
        // Hide heavy solid floral blobs so the banner stays refined and theme-coloured.
        colors.push([header.index, part.index, transparent]);
      }
    }
    return {
      ornaments: set,
      surahHeader: header.index,
      ayahMark: null,
      pageFrame: null,
      colors,
    };
  }, [loaded, ornamentColor, frameFill, frameHairline]);
}

/**
 * One printed muṣḥaf page, drawn by the Quran.ws engine.
 *
 * The native view owns gestures, layout and hit-testing; this wrapper only passes the page URI,
 * the highlight list and the ink/paper colours, and lifts the native records into plain
 * callbacks the screen can use.
 */
export interface EnginePageProps {
  page: number;
  ink: string;
  paper: string;
  muted: string;
  ornamentColor?: string;
  frameFill?: string;
  frameHairline?: string;
  highlights: Highlight[];
  onWordTap: (word: Word) => void;
  /** An ayah medallion was tapped: jump the selection to that ayah. */
  onAyahMarkTap: (surah: number, ayah: number) => void;
  /** The printed surah-name heading was tapped. */
  onSurahHeaderTap?: (surah: number) => void;
  onPageLoad: (info: PageInfo) => void;
  /** A long-press-drag selection: the words the reader picked, with their text and citation. */
  onSelectionChanged: (info: SelectionInfo) => void;
  /** RTL page turn: +1 advances when the finger moves right to left. */
  onSwipe: (pages: number) => void;
  scrollDirection?: MushafScrollDirection;
  onError: (message: string) => void;
}

export function EnginePage(props: EnginePageProps) {
  const mod = engineModule();
  const ornamentTint = props.ornamentColor || props.ink;
  const dress = useSurahHeaderDress(
    mod,
    ornamentTint,
    props.frameFill || props.paper,
    props.frameHairline || ornamentTint,
  );
  const vertical = useRef(false); vertical.current = props.scrollDirection === 'vertical';
  const turn = useRef(props.onSwipe); turn.current = props.onSwipe;
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponder: (_event, gesture) => vertical.current && Math.abs(gesture.dy) > 14 && Math.abs(gesture.dy) > Math.abs(gesture.dx) * 1.4,
    onMoveShouldSetPanResponderCapture: (_event, gesture) => vertical.current && Math.abs(gesture.dy) > 14 && Math.abs(gesture.dy) > Math.abs(gesture.dx) * 1.4,
    onPanResponderRelease: (_event, gesture) => {
      if (vertical.current && Math.abs(gesture.dy) >= 56) turn.current(gesture.dy < 0 ? 1 : -1);
    },
  })).current;

  if (!mod) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 }}>
        <Text style={{ fontFamily: FONTS.uiBold, fontSize: 15, color: props.ink, textAlign: 'center' }}>
          محرّك صفحات المصحف غير متاح
        </Text>
        <Text style={{ fontFamily: FONTS.ui, fontSize: 12.5, color: props.muted, textAlign: 'center', marginTop: 8, lineHeight: 20 }}>
          يحتاج إلى بناء أصلي (expo prebuild) مع بيانات الصفحات.
        </Text>
      </View>
    );
  }

  const PageView = mod.QvpPageView;

  const engineProps: QvpPageViewProps = {
    style: { flex: 1 },
    pageUri: pageUri(props.page),
    wordsUri: wordsUri(props.page),
    paperColor: props.paper,
    defaultInk: props.ink,
    theme: {
      ink: props.ink,
      headers: props.ink,
      ayahMark: ornamentTint,
      numeral: props.ink,
    },
    highlights: props.highlights,
    dress,
    selectionEnabled: true,
    zoomEnabled: true,
    onWordTap: ({ word }) => {
      props.onWordTap(word);
    },
    onDecorationTap: ({ decoration }) => {
      if (decoration.decoration === mod.DECORATION.AYAH_MARK && decoration.surah > 0 && decoration.ayah > 0) {
        props.onAyahMarkTap(decoration.surah, decoration.ayah);
      } else if (decoration.decoration === mod.DECORATION.SURAH_NAME && decoration.surah > 0) {
        props.onSurahHeaderTap?.(decoration.surah);
      }
    },
    onPageLoad: (info) => props.onPageLoad(info),
    onSelectionChanged: (info) => props.onSelectionChanged(info),
    // Forward the engine's swipe delta directly so right-to-left advances to the next page.
    onSwipe: props.scrollDirection === 'vertical' ? undefined : ({ pages }) => props.onSwipe(pages),
    onError: ({ message }) => props.onError(message),
  };

  const page = createElement(PageView, engineProps);
  return props.scrollDirection === 'vertical'
    ? <View {...pan.panHandlers} style={{ flex: 1 }}>{page}</View>
    : page;
}
