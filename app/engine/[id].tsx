import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Modal, Platform, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { FONTS, mushafPalette } from '../../src/theme';
import { useData, useSettings, useTheme, useToast, type Data } from '../../src/store';
import { Search, Sheet, Slider } from '../../src/ui';
import { usePlayer } from '../../src/player';
import { ar, ayahWord, clock, copyText, shareText } from '../../src/util';
import { surah } from '../../src/data';
import { BookIcon, SurahCartouche } from '../../src/art';
import { MushafHeaderFrame, MushafPageBadgeFrame, MushafSquircleButton } from '../../src/engine/MushafHeaderFrame';
import { EnginePage } from '../../src/engine/EnginePage';
import { ShareImageModal } from '../../src/ShareImageModal';
import { WebEnginePage } from '../../src/engine/WebEnginePage';
import { MushafSettingsSheet } from '../../src/engine/MushafSettingsSheet';
import { VerseReader } from '../../src/engine/VerseReader';
import { MuyassarTafsirModal } from '../../src/engine/tafsir/MuyassarTafsirModal';
import { AyahActionMenu } from '../../src/engine/AyahActionMenu';
import { pageOfAyah, pageOfSurah } from '../../src/engine/atlas';
import { pageOfAyahWeb } from '../../src/engine/atlasWeb';
import { printedPageLocation } from '../../src/engine/pageLocation';
import { filterReciters, type ReciterInfo } from '../../src/engine/reciters';
import { useAudioDownload } from '../../src/engine/useAudioDownload';
import { useDebouncedValue } from '../../src/engine/useDebouncedValue';
import { useSurahRecitation } from '../../src/engine/useSurahRecitation';
import { engineAvailable } from '../../src/engine/module';
import { TOTAL_MUSHAF_PAGES, clampPage, withAlpha } from '../../src/engine/pageSource';
import type { Highlight, SelectionInfo, Word } from '@quran.ws/qvp-react-native';

const JUZ_ORDINALS = [
  'الأوّل', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر',
  'الحادي عشر', 'الثاني عشر', 'الثالث عشر', 'الرابع عشر', 'الخامس عشر', 'السادس عشر',
  'السابع عشر', 'الثامن عشر', 'التاسع عشر', 'العشرون', 'الحادي والعشرون', 'الثاني والعشرون',
  'الثالث والعشرون', 'الرابع والعشرون', 'الخامس والعشرون', 'السادس والعشرون',
  'السابع والعشرون', 'الثامن والعشرون', 'التاسع والعشرون', 'الثلاثون',
];

/* ─── Ayah audio fallback uses the selected reciter's EveryAyah directory ─ */

/**
 * Quran.ws engine reader — printed muṣḥaf pages with ayah selection and recitation highlighting.
 *
 * This is the only Quran reader. `/surah/<n>` redirects here, and `/engine/<surah>` can be opened
 * directly (optionally with `?ayah=` to deep-link a verse).
 */
export default function EngineReader() {
  const par = useLocalSearchParams<any>();
  const router = useRouter();
  const ins = useSafeAreaInsets();
  const { dark, p } = useTheme();
  const { settings, setSettings } = useSettings();
  const { upd } = useData();
  const { show } = useToast();
  const pl = usePlayer();
  const { width: winWidth } = useWindowDimensions();

  const surahNo = Math.max(1, Math.min(114, parseInt(String(par.id), 10) || 1));
  const pageMeta = surah(surahNo);

  const readerColors = mushafPalette(dark ? 'dark' : 'light', settings.mushafPaper);
  const PAPER = readerColors.paper;
  const BG = readerColors.paper;
  const READER_INK = readerColors.ink;
  const PILL = readerColors.frameFill;
  const INK = p.ink;
  const MUTED = p.inkS;
  const BORDER = p.line;
  const ACCENT = readerColors.accent;
  const readingMode = settings.mushafReadingMode;
  const scrollDirection = settings.mushafScrollDirection;
  const continuousPlay = settings.continuousPlay !== false;

  // Harmonized Islamic frame & ornament colors driven by the chosen Mushaf paper theme
  const FRAME_COLOR = readerColors.frameBorder;
  const FRAME_FILL = readerColors.frameFill;
  const FRAME_HAIRLINE = readerColors.frameHairline;
  const ORNAMENT_COLOR = readerColors.ornament;
  const HEADER_INK = readerColors.ink;
  const HEADER_MUTED = readerColors.ink;

  const readerTopInset = ins.top + 60;

  const deepLinkAyah = par.ayah != null ? parseInt(String(par.ayah), 10) : NaN;
  const deepLinkPage = par.page != null ? parseInt(String(par.page), 10) : (par.p != null ? parseInt(String(par.p), 10) : NaN);
  const hasDeepLinkAyah = Number.isFinite(deepLinkAyah) && deepLinkAyah >= 1;
  const hasDeepLinkPage = Number.isFinite(deepLinkPage) && deepLinkPage >= 1 && deepLinkPage <= TOTAL_MUSHAF_PAGES;
  const initialPage = hasDeepLinkPage ? deepLinkPage : (pageMeta.page || 1);

  const [page, setPage] = useState<number>(clampPage(initialPage));
  const location = useMemo(() => printedPageLocation(page), [page]);
  const division = page === pageMeta.page ? pageMeta : location;
  const displayMeta = page === pageMeta.page ? pageMeta : surah(location.surah);
  const [readerOptionsOpen, setReaderOptionsOpen] = useState(false);
  const [mushafSettingsOpen, setMushafSettingsOpen] = useState(false);
  const [sel, setSel] = useState<number | null>(null);
  /** The ayah action menu is open for the selected ayah. */
  const [menuOpen, setMenuOpen] = useState(false);
  /** Ayah whose King Fahd Muyassar tafsir modal is open. */
  const [tafsirAyah, setTafsirAyah] = useState<number | null>(null);
  const [loadedPage, setLoadedPage] = useState<number | null>(null);

  // Persist real reading progress so Home and Quran tabs show the actual last reading.
  const activePage = loadedPage ?? page;
  const activeLocation = useMemo(() => printedPageLocation(activePage), [activePage]);
  const activeSurah = activePage === pageMeta.page ? surahNo : activeLocation.surah;
  const updRef = useRef(upd);
  updRef.current = upd;
  useEffect(() => {
    // Wait for deep-link ayah lookup before persisting so we don't flash-save the surah's first page.
    if (hasDeepLinkAyah && !hasDeepLinkPage && loadedPage == null) return;
    if (!activeSurah || !activePage) return;
    const zeroPage = Math.max(0, activePage - 1);
    updRef.current((d: Data) => {
      if (d.last?.s === activeSurah && d.last?.page === zeroPage) return d;
      return { ...d, last: { s: activeSurah, page: zeroPage, riwayah: 'hafs' } };
    });
  }, [activeSurah, activePage, hasDeepLinkAyah, hasDeepLinkPage, loadedPage]);
  const [error, setError] = useState<string | null>(null);
  /** Long-press-drag selection from the engine (arbitrary word range). */
  const [range, setRange] = useState<SelectionInfo | null>(null);
  const [shareOpen, setShareOpen] = useState(false);

  const [reciterSheetOpen, setReciterSheetOpen] = useState(false);
  const [scrubSec, setScrubSec] = useState<number | null>(null);
  const [reciterQuery, setReciterQuery] = useState('');
  const debouncedReciterQuery = useDebouncedValue(reciterQuery);
  const filteredReciters = useMemo(
    () => filterReciters(pl.reciters, debouncedReciterQuery),
    [pl.reciters, debouncedReciterQuery],
  );
  const pageRef = useRef(page);
  pageRef.current = page;

  /* ── Opening page: the surah's first page, `?page=`, or the page of `?ayah=` ──── */
  const autoPlayParam = par.autoplay === '1';
  const lastAutoplayedKeyRef = useRef<string | null>(null);
  const navigateNextSurah = useCallback((autoPlay = false) => {
    if (surahNo >= 114) return;
    lastAutoplayedKeyRef.current = null;
    router.replace(`/engine/${surahNo + 1}${autoPlay ? '?autoplay=1' : ''}`);
  }, [router, surahNo]);
  const wordCounts = useMemo(
    () => pageMeta.text.map((text) => Math.max(1, text.trim().split(/\s+/).length)),
    [pageMeta.text],
  );
  const recitation = useSurahRecitation({
    reciter: pl.reciter,
    surahNo,
    continuousPlay,
    onNavigateNext: navigateNextSurah,
    wordCounts,
  });
  const download = useAudioDownload(pl.reciter, surahNo);
  const {
    hasSession: hasAudioSession,
    isPlaying,
    loading,
    status,
    currentTime,
    duration,
    playingAyah,
    playAyahOnly,
    playFromAyah,
  } = recitation;
  const readerBottomInset = ins.bottom + (hasAudioSession ? 160 : 58);
  const playSurah = useCallback(() => {
    setMenuOpen(false);
    setSel(null);
    if (pl.n) pl.stop();
    recitation.playSurah();
  }, [pl.n, pl.stop, recitation.playSurah]);
  /** Listen to the selected ayah only. */
  const listenAyah = useCallback((ayah: number) => {
    setMenuOpen(false);
    setSel(null);
    if (pl.n) pl.stop();
    playAyahOnly(ayah);
  }, [pl.n, pl.stop, playAyahOnly]);
  /** Recite from the selected ayah to the end of the surah. */
  const reciteFromAyah = useCallback((ayah: number) => {
    setMenuOpen(false);
    setSel(null);
    if (pl.n) pl.stop();
    playFromAyah(ayah);
  }, [pl.n, pl.stop, playFromAyah]);
  const toggleAudio = useCallback(() => {
    if (isPlaying) {
      recitation.pause();
      return;
    }
    if (hasAudioSession) {
      recitation.toggle();
      return;
    }
    playSurah();
  }, [hasAudioSession, isPlaying, playSurah, recitation]);
  const stopAudio = useCallback(() => {
    recitation.stop();
    setScrubSec(null);
  }, [recitation]);
  const seekToSeconds = useCallback((seconds: number) => {
    setScrubSec(null);
    if (Number.isFinite(seconds) && seconds >= 0) recitation.seek(seconds);
  }, [recitation]);
  const skipAudio = useCallback((seconds: number) => {
    setScrubSec(null);
    recitation.seekBy(seconds);
  }, [recitation]);

  useEffect(() => {
    const initialPage = Number.isFinite(deepLinkPage) && deepLinkPage >= 1 ? deepLinkPage : (surah(surahNo).page || 1);
    setPage(clampPage(initialPage));
    setSel(null);
    setMenuOpen(false);
    setTafsirAyah(null);
    setRange(null);
    setLoadedPage(null);
    setError(null);
    setReaderOptionsOpen(false);
  }, [surahNo, deepLinkPage]);

  useEffect(() => {
    let alive = true;
    const hasDeepLink = Number.isFinite(deepLinkAyah) && deepLinkAyah >= 1;
    const hasDeepLinkPage = Number.isFinite(deepLinkPage) && deepLinkPage >= 1 && deepLinkPage <= TOTAL_MUSHAF_PAGES;
    const fallbackPage = surah(surahNo).page || 1;

    if (hasDeepLinkPage) {
      const resolved = clampPage(deepLinkPage);
      setPage(resolved);
      setLoadedPage(resolved);
      return;
    }

    // Fetch the page number from quran.ws (atlas.qva on native, atlas.json on web).
    const locate =
      Platform.OS === 'web'
        ? pageOfAyahWeb(surahNo, hasDeepLink ? deepLinkAyah : 1)
        : hasDeepLink
          ? pageOfAyah(surahNo, deepLinkAyah, fallbackPage)
          : pageOfSurah(surahNo, fallbackPage);

    Promise.resolve(locate)
      .catch(() => null)
      .then((found) => {
        if (!alive) return;
        const resolved = clampPage(found ?? fallbackPage);
        setPage(resolved);
        setLoadedPage(resolved);
        if (hasDeepLink) setSel(deepLinkAyah);
      });

    return () => {
      alive = false;
    };
  }, [surahNo, deepLinkAyah, deepLinkPage]);

  // In verse mode, keep the displayed page number synced with quran.ws for the active ayah.
  useEffect(() => {
    if (readingMode !== 'verse') return;
    const activeAyah = sel;
    if (!activeAyah || activeAyah < 1) return;
    let alive = true;
    const fallbackPage = pageRef.current || 1;
    const locate =
      Platform.OS === 'web'
        ? pageOfAyahWeb(surahNo, activeAyah)
        : pageOfAyah(surahNo, activeAyah, fallbackPage);
    Promise.resolve(locate)
      .catch(() => null)
      .then((found) => {
        if (!alive || !found) return;
        const resolved = clampPage(found);
        setPage(resolved);
        setLoadedPage(resolved);
      });
    return () => {
      alive = false;
    };
  }, [readingMode, surahNo, sel]);

  // While reciting, follow the recited ayah onto whichever printed page it falls on.
  useEffect(() => {
    if (readingMode !== 'page' || playingAyah == null) return;
    let alive = true;
    const locate =
      Platform.OS === 'web'
        ? pageOfAyahWeb(surahNo, playingAyah)
        : pageOfAyah(surahNo, playingAyah, pageRef.current || 1);
    Promise.resolve(locate)
      .catch(() => null)
      .then((found) => {
        if (!alive || !found) return;
        const resolved = clampPage(found);
        if (resolved === pageRef.current) return;
        setPage(resolved);
        setLoadedPage(null);
      });
    return () => {
      alive = false;
    };
  }, [readingMode, surahNo, playingAyah]);

  // Auto-start playback when arriving via continuous playback or cross-surah tap.
  useEffect(() => {
    if (!autoPlayParam || !pl.reciter) return;
    const key = `${surahNo}:${pl.reciter.slug}`;
    if (lastAutoplayedKeyRef.current === key) return;
    lastAutoplayedKeyRef.current = key;
    playSurah();
  }, [autoPlayParam, playSurah, pl.reciter, surahNo]);

  const selectReciter = useCallback((item: ReciterInfo) => {
    setReciterSheetOpen(false);
    setReciterQuery('');
    if (item.slug !== pl.reciter?.slug) pl.selectReciter(item);
  }, [pl.reciter?.slug, pl.selectReciter]);

  /* ── Page navigation ────────────────────────────────────────────────── */
  const goToPage = useCallback((next: number) => {
    const clamped = clampPage(next);
    setPage(clamped);
    setLoadedPage(null);
    setSel(null);
    setMenuOpen(false);
    setTafsirAyah(null);
    setRange(null);
    setError(null);
  }, []);

  const goToMainIndex = useCallback(() => {
    router.navigate('/(tabs)/quran');
  }, [router]);

  const openMushafSettings = useCallback(() => {
    setReaderOptionsOpen(false);
    setMushafSettingsOpen(true);
  }, []);

  const selectSurah = useCallback((n: number) => {
    setReaderOptionsOpen(false);
    goToPage(surah(n).page || 1);
    stopAudio();
    setLoadedPage(null);
    if (n !== surahNo) router.replace(`/engine/${n}`);
  }, [goToPage, router, stopAudio, surahNo]);

  const turn = useCallback((delta: number) => {
    setPage((p) => clampPage(p + delta));
    setLoadedPage(null);
    setSel(null);
    setMenuOpen(false);
    setTafsirAyah(null);
    setRange(null);
  }, []);

  const selectAyah = useCallback(
    (ayah: number) => {
      setSel(ayah);
      setMenuOpen(true);
      setRange(null);
    },
    [],
  );

  const onWordTap = useCallback(
    (word: Word) => {
      if (word.surah === surahNo) {
        selectAyah(word.ayah);
        return;
      }
      // A word from a neighbouring surah on the same page: follow it, and keep the ayah (and audio if active).
      router.replace(`/engine/${word.surah}?ayah=${word.ayah}${hasAudioSession ? '&autoplay=1' : ''}`);
    },
    [surahNo, selectAyah, router, hasAudioSession],
  );

  /* ── Highlights: the selected ayah gets a soft grey band, the recited one a green one ── */
  const highlights = useMemo<Highlight[]>(() => {
    const out: Highlight[] = [];
    const selectBand = dark ? withAlpha('#FFFFFF', 0.1) : withAlpha('#000000', 0.07);
    const showSelection = sel != null && (playingAyah == null || menuOpen);
    if (showSelection) {
      out.push({
        id: 'sel',
        target: `${surahNo}:${sel}`,
        style: {
          mode: 'band',
          band: selectBand,
          radius: 1.5,
          ms: 160,
          layer: 50,
        },
      });
    }
    if (playingAyah != null && (!showSelection || playingAyah !== sel)) {
      out.push({
        id: 'play',
        target: `${surahNo}:${playingAyah}`,
        style: {
          mode: 'both',
          band: withAlpha(p.ok, 0.16),
          ink: p.ok,
          radius: 1.5,
          ms: 160,
          layer: 45,
        },
      });
    }
    return out;
  }, [dark, menuOpen, playingAyah, p.ok, sel, surahNo]);

  const selText = sel != null ? pageMeta.text[sel - 1] ?? null : null;
  const citation = sel != null ? `﴿${pageMeta.ar} · الآية ${ar(sel)}﴾` : '';

  // A drag-selection (arbitrary words) wins over the ayah selection in the footer.
  const bodyText = range?.text ?? selText;
  const bodyCitation = range?.textWithCitation ?? citation;
  const bodyLabel = range ? 'تحديد من الصفحة' : sel != null ? `${pageMeta.ar} · الآية ${ar(sel)}` : '';

  const onCopy = async () => {
    if (!bodyText) return;
    const ok = await copyText(`${bodyText}\n\n${bodyCitation}\n— تطبيق أثر`);
    if (ok) show('تم نسخ النص ✓');
  };

  const onShare = async () => {
    if (!bodyText) return;
    setShareOpen(true);
  };

  // If the engine cannot run here (web, or Expo Go with no prebuild) say so plainly.
  const available = engineAvailable();
  const verseInitialAyah = Math.max(1, Math.min(pageMeta.ayat,
    Number.isFinite(deepLinkAyah) && deepLinkAyah > 0 ? deepLinkAyah : sel ?? (location.surah === surahNo ? location.ayah : 1)));
  const footerBadgeLabel = `صفحة ${ar(loadedPage ?? page)}`;

  return (
    <View style={{ flex: 1, backgroundColor: BG }}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* Top Header Bar: Clean ornamental classical frame matching Al-Mushaf holding selected theme colors */}
      <View
        pointerEvents="box-none"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 20,
          paddingTop: ins.top + 6,
          paddingHorizontal: 16,
        }}
      >
        <Pressable
          onPress={goToMainIndex}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`سورة ${displayMeta.ar}، العودة إلى فهرس السور`}
          testID="open-surah-index"
          style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
        >
          <MushafHeaderFrame
            height={46}
            color={FRAME_COLOR}
            fill={FRAME_FILL}
            hairlineColor={FRAME_HAIRLINE}
          >
            {/* Right side: Juz & Hizb */}
            <View style={{ flex: 1, justifyContent: 'center' }}>
              <Text
                numberOfLines={1}
                style={{
                  fontFamily: FONTS.displayReg,
                  fontSize: winWidth < 360 ? 11 : 12.5,
                  lineHeight: 23,
                  color: HEADER_MUTED,
                  textAlign: 'right',
                  includeFontPadding: false,
                  textAlignVertical: 'center',
                }}
              >
                {`الجُزْءُ ${JUZ_ORDINALS[division.juz - 1]} | الحِزْبُ ${ar(division.hizb)}`}
              </Text>
            </View>

            {/* Left side: Surah Title */}
            <View style={{ alignItems: 'center', justifyContent: 'center' }}>
              <Text
                numberOfLines={1}
                style={{
                  fontFamily: FONTS.display,
                  fontSize: winWidth < 360 ? 14 : 15.5,
                  lineHeight: 28,
                  color: HEADER_INK,
                  includeFontPadding: false,
                  textAlignVertical: 'center',
                }}
              >
                {`سُورَةُ ${displayMeta.ar}`}
              </Text>
            </View>
          </MushafHeaderFrame>
        </Pressable>
      </View>

      {/* Printed page */}
      <View style={{ flex: 1, backgroundColor: BG, paddingTop: readerTopInset, paddingBottom: readerBottomInset }}>
        {readingMode === 'verse' ? (
          <VerseReader
            key={surahNo}
            surahNo={surahNo}
            initialAyah={verseInitialAyah}
            selectedAyah={sel}
            playingAyah={playingAyah}
            paper={PAPER}
            ink={READER_INK}
            accent={ORNAMENT_COLOR}
            ornamentColor={FRAME_COLOR}
            frameFill={FRAME_FILL}
            frameHairline={FRAME_HAIRLINE}
            onSelectAyah={selectAyah}
            onSurahHeaderTap={goToMainIndex}
          />
        ) : Platform.OS === 'web' ? (
          <WebEnginePage
            page={page}
            surah={surahNo}
            selectedAyah={sel}
            playingAyah={playingAyah}
            playingWord={null}
            ink={READER_INK}
            paper={PAPER}
            ornamentColor={FRAME_COLOR}
            frameFill={FRAME_FILL}
            frameHairline={FRAME_HAIRLINE}
            band={withAlpha(p.gold, 0.18)}
            selectInk={p.goldD}
            accent={p.ok}
            onSurahHeaderTap={goToMainIndex}
            onWordTap={(w) => {
              if (w.surah === surahNo) selectAyah(w.ayah);
              else router.replace(`/engine/${w.surah}?ayah=${w.ayah}${hasAudioSession ? '&autoplay=1' : ''}`);
            }}
            onSwipe={(pages) => turn(pages)}
            scrollDirection={scrollDirection}
            onPageLoad={(i) => {
              setLoadedPage(i.page);
              setError(null);
            }}
            onError={(message) => setError(message)}
          />
        ) : available ? (
          <EnginePage
            page={page}
            ink={READER_INK}
            paper={PAPER}
            muted={MUTED}
            ornamentColor={FRAME_COLOR}
            frameFill={FRAME_FILL}
            frameHairline={FRAME_HAIRLINE}
            highlights={highlights}
            onWordTap={onWordTap}
            onAyahMarkTap={(ayahSurah, ayah) => {
              if (ayahSurah === surahNo) selectAyah(ayah);
              else router.replace(`/engine/${ayahSurah}?ayah=${ayah}${hasAudioSession ? '&autoplay=1' : ''}`);
            }}
            onSurahHeaderTap={goToMainIndex}
            onPageLoad={(pi) => {
              setLoadedPage(pi.page);
              setError(null);
            }}
            onSwipe={(pages) => turn(pages)}
            scrollDirection={scrollDirection}
            onError={(message) => setError(message)}
            onSelectionChanged={(s) => setRange(s.text ? s : null)}
          />
        ) : (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 }}>
            <Ionicons name="book-outline" size={34} color={MUTED} />
            <Text style={{ fontFamily: FONTS.uiBold, fontSize: 15, color: INK, textAlign: 'center', marginTop: 12 }}>
              محرّك صفحات المصحف غير متاح
            </Text>
            <Text style={{ fontFamily: FONTS.ui, fontSize: 12.5, color: MUTED, textAlign: 'center', marginTop: 8, lineHeight: 20 }}>
              يحتاج إلى بناء أصلي (expo prebuild) مع بيانات الصفحات.
            </Text>
          </View>
        )}

        {error && readingMode === 'page' ? (
          <View style={{ position: 'absolute', left: 16, right: 16, bottom: ins.bottom + 122, padding: 12, borderRadius: 12, backgroundColor: p.bad }}>
            <Text style={{ fontFamily: FONTS.ui, fontSize: 11.5, color: p.onDark, textAlign: 'right' }} numberOfLines={3}>
              {error}
            </Text>
          </View>
        ) : null}

        {loading ? (
          <View style={{ position: 'absolute', top: readerTopInset + 6, left: 16, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: withAlpha(p.gold, 0.9), flexDirection: 'row-reverse', alignItems: 'center', gap: 6 }}>
            <ActivityIndicator size="small" color={p.bg} />
            <Text style={{ fontFamily: FONTS.uiMed, fontSize: 10.5, color: p.bg }}>جارٍ التحميل…</Text>
          </View>
        ) : null}
      </View>

      {sel != null && menuOpen && !range && bodyText ? (
        <AyahActionMenu
          backgroundColor={PAPER}
          borderColor={BORDER}
          onListenAyah={() => { setMenuOpen(false); listenAyah(sel); }}
          onPlayTilawa={() => { setMenuOpen(false); reciteFromAyah(sel); }}
          onTafsir={() => { setMenuOpen(false); setTafsirAyah(sel); }}
          onCopy={() => { setMenuOpen(false); setSel(null); void onCopy(); }}
          onShare={() => { setMenuOpen(false); void onShare(); }}
          onClose={() => { setMenuOpen(false); setSel(null); setRange(null); }}
        />
      ) : null}

      {/* Bottom Floating Bar: Clean matching design from Al-Mushaf */}
      <View
        pointerEvents="box-none"
        style={{
          position: 'absolute',
          zIndex: 20,
          left: 20,
          right: 20,
          bottom: ins.bottom + 10,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        {/* Left button: Reader options menu */}
        <Pressable
          onPress={() => setReaderOptionsOpen(true)}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="خيارات القراءة"
          testID="reader-menu"
          style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
        >
          <MushafSquircleButton
            size={40}
            borderRadius={11}
            borderColor={FRAME_HAIRLINE}
            backgroundColor={PAPER}
          >
            <Ionicons
              name="menu-outline"
              size={20}
              color={ACCENT}
            />
          </MushafSquircleButton>
        </Pressable>

        {/* Center: Ornate Page Badge matching the top header frame */}
        <View
          accessibilityLabel={footerBadgeLabel}
          testID="page-badge"
        >
          <MushafPageBadgeFrame
            width={108}
            height={36}
            color={FRAME_COLOR}
            fill={FRAME_FILL}
          >
            <Text
              style={{
                fontFamily: FONTS.uiBold,
                fontSize: 15,
                lineHeight: 17,
                marginTop: 2,
                color: HEADER_INK,
                includeFontPadding: false,
                textAlignVertical: 'center',
              }}
            >
              {ar(loadedPage ?? page)}
            </Text>
            <BookIcon size={15} color={ACCENT} />
          </MushafPageBadgeFrame>
        </View>

        {/* Right button: Audio / Tilawah (Tap opens player & plays recitation) */}
        <Pressable
          onPress={toggleAudio}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={isPlaying ? 'إيقاف التلاوة' : 'تشغيل التلاوة'}
          testID="toggle-recitation"
          style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
        >
          <MushafSquircleButton
            size={40}
            borderRadius={11}
            borderColor={isPlaying ? p.ok : FRAME_HAIRLINE}
            backgroundColor={PAPER}
          >
            <Ionicons
              name={isPlaying ? 'pause' : 'headset-outline'}
              size={19}
              color={isPlaying ? p.ok : ACCENT}
            />
          </MushafSquircleButton>
        </Pressable>
      </View>

      {/* ── Mini Audio Player — shown only when a session is active ───── */}
      {hasAudioSession ? (
        <View
          style={{
            position: 'absolute',
            zIndex: 19,
            left: 16,
            right: 16,
            bottom: ins.bottom + 62,
            borderRadius: 16,
            backgroundColor: PAPER,
            borderWidth: 1,
            borderColor: FRAME_HAIRLINE,
            overflow: 'hidden',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: dark ? 6 : 2 },
            shadowOpacity: dark ? 0.4 : 0.12,
            shadowRadius: dark ? 20 : 8,
            elevation: 8,
          }}
        >
          {/* ── Reciter row (always visible, prominent change button) ─── */}
          <Pressable
            onPress={() => setReciterSheetOpen(true)}
            style={({ pressed }) => ({
              flexDirection: 'row-reverse',
              alignItems: 'center',
              gap: 10,
              paddingHorizontal: 14,
              paddingTop: 10,
              paddingBottom: 8,
              borderBottomWidth: 1,
              borderBottomColor: FRAME_HAIRLINE,
              backgroundColor: pressed ? withAlpha(ACCENT, 0.05) : 'transparent',
            })}
            accessibilityRole="button"
            accessibilityLabel="تغيير القارئ"
          >
            <Ionicons name="mic-outline" size={16} color={ACCENT} />
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={{ fontFamily: FONTS.uiBold, fontSize: 13, color: INK, textAlign: 'right' }}>
                {pl.reciter?.nameAr ?? 'جارٍ تحميل القراء…'}
              </Text>
              {pl.reciter?.styleAr ? (
                <Text style={{ fontFamily: FONTS.ui, fontSize: 10, color: MUTED, textAlign: 'right' }}>{pl.reciter.styleAr}</Text>
              ) : null}
            </View>
            {/* Clear "تغيير القارئ" badge */}
            <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: withAlpha(ACCENT, 0.1) }}>
              <Text style={{ fontFamily: FONTS.uiMed, fontSize: 11, color: ACCENT }}>تغيير القارئ</Text>
            </View>
          </Pressable>

          {/* ── Seek bar + timestamps ─────────────────────────────────── */}
          <View style={{ paddingHorizontal: 14, paddingTop: 8 }}>
            {duration > 0 ? (
              <>
                <Slider
                  value={scrubSec ?? currentTime}
                  max={duration}
                  onChange={(v: number) => setScrubSec(v)}
                  onCommit={(v: number) => seekToSeconds(v)}
                  dark={dark}
                />
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 2, marginBottom: 4 }}>
                  <Text style={{ fontFamily: FONTS.ui, fontSize: 10, color: MUTED }}>
                    {clock(scrubSec ?? currentTime)}
                  </Text>
                  <Text style={{ fontFamily: FONTS.ui, fontSize: 10, color: MUTED }}>
                    {clock(duration)}
                  </Text>
                </View>
              </>
            ) : (
              <View style={{ height: 8 }} />
            )}
          </View>

          {/* ── Controls row ─────────────────────────────────────────── */}
          <View style={{ flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 24, paddingHorizontal: 14, paddingBottom: 10 }}>
            {/* Stop */}
            <Pressable onPress={stopAudio} hitSlop={8} style={{ position: 'absolute', left: 14 }}>
              <Ionicons name="close-circle-outline" size={22} color={MUTED} />
            </Pressable>

            {/* Rewind 10s */}
            <Pressable onPress={() => skipAudio(-10)} hitSlop={8}>
              <Ionicons name="play-skip-forward" size={22} color={ACCENT} />
            </Pressable>

            {/* Play / Pause */}
            <Pressable
              onPress={toggleAudio}
              style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: ACCENT, alignItems: 'center', justifyContent: 'center' }}
              accessibilityRole="button"
              accessibilityLabel={isPlaying ? 'إيقاف التلاوة' : 'تشغيل التلاوة'}
            >
              {loading ? (
                <ActivityIndicator size="small" color={PAPER} />
              ) : (
                <Ionicons name={isPlaying ? 'pause' : 'play'} size={22} color={PAPER} />
              )}
            </Pressable>

            {/* Forward 10s */}
            <Pressable onPress={() => skipAudio(10)} hitSlop={8}>
              <Ionicons name="play-skip-back" size={22} color={ACCENT} />
            </Pressable>

            {/* Download */}
            <Pressable
              onPress={download.toggle}
              disabled={download.checking || download.progress != null}
              hitSlop={8}
              style={{ position: 'absolute', right: 14 }}
              accessibilityRole="button"
              accessibilityLabel={download.progress != null ? 'جارٍ تحميل السورة' : download.isDownloaded ? 'السورة محملة — اضغط للحذف' : 'تحميل السورة'}
            >
              {download.progress != null ? (
                <ActivityIndicator size="small" color={ACCENT} />
              ) : download.isDownloaded ? (
                <Ionicons name="checkmark-circle" size={22} color={p.ok} />
              ) : (
                <Ionicons name="cloud-download-outline" size={22} color={MUTED} />
              )}
            </Pressable>
          </View>
        </View>
      ) : null}

      {/* ── Full-Screen Reciter Selector ─────────────────────────────── */}
      < Modal
        visible={reciterSheetOpen}
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => { setReciterSheetOpen(false); setReciterQuery(''); }}
      >
        <View style={{ flex: 1, backgroundColor: PAPER }}>
          {/* Header */}
          <View
            style={{
              flexDirection: 'row-reverse',
              alignItems: 'center',
              paddingTop: ins.top + 12,
              paddingHorizontal: 16,
              paddingBottom: 12,
              borderBottomWidth: 1,
              borderBottomColor: BORDER,
            }}
          >
            <Text style={{ flex: 1, fontFamily: FONTS.display, fontSize: 20, color: INK, textAlign: 'right' }}>
              اختر القارئ
            </Text>
            <Pressable
              onPress={() => { setReciterSheetOpen(false); setReciterQuery(''); }}
              hitSlop={8}
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: withAlpha(MUTED, 0.1),
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="close" size={20} color={INK} />
            </Pressable>
          </View>

          {/* Search bar */}
          <View style={{ paddingHorizontal: 16, paddingVertical: 10 }}>
            <Search value={reciterQuery} onChange={setReciterQuery} placeholder="ابحث باسم القارئ…" />
          </View>

          {/* Reciter list */}
          <FlatList
            data={filteredReciters}
            keyExtractor={(item) => item.slug}
            initialNumToRender={20}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <Pressable
                onPress={() => { selectReciter(item); setReciterQuery(''); }}
                style={({ pressed }) => ({
                  flexDirection: 'row-reverse',
                  alignItems: 'center',
                  paddingVertical: 14,
                  paddingHorizontal: 20,
                  borderBottomWidth: 1,
                  borderBottomColor: BORDER,
                  backgroundColor: pressed ? withAlpha(ACCENT, 0.06) : 'transparent',
                })}
              >
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      fontFamily: item.slug === pl.reciter?.slug ? FONTS.uiBold : FONTS.uiMed,
                      fontSize: 17,
                      color: INK,
                      textAlign: 'right',
                    }}
                  >
                    {item.nameAr}
                  </Text>
                  {item.styleAr ? (
                    <Text style={{ fontFamily: FONTS.ui, fontSize: 11, color: MUTED, textAlign: 'right', marginTop: 2 }}>
                      {item.styleAr}
                    </Text>
                  ) : null}
                </View>
                {item.slug === pl.reciter?.slug ? (
                  <Ionicons name="checkmark-circle" size={22} color={ACCENT} style={{ marginLeft: 12 }} />
                ) : (
                  <Ionicons name="chevron-back" size={18} color={MUTED} style={{ marginLeft: 12 }} />
                )}
              </Pressable>
            )}
            ListEmptyComponent={
              <Text style={{ fontFamily: FONTS.ui, fontSize: 13, color: MUTED, textAlign: 'center', paddingVertical: 40 }}>
                لم نجد قارئاً مطابقاً
              </Text>
            }
          />
        </View>
      </Modal >

      <Sheet visible={readerOptionsOpen} onClose={() => setReaderOptionsOpen(false)} title="خيارات القراءة">
        <View style={{ marginBottom: 12, paddingHorizontal: 4 }}>
          <Text style={{ fontFamily: FONTS.display, fontSize: 21, color: INK, textAlign: 'right' }}>سورة {displayMeta.ar}</Text>
          <Text style={{ fontFamily: FONTS.ui, fontSize: 12, color: MUTED, textAlign: 'right', marginTop: 3 }}>
            {readingMode === 'verse'
              ? `${ar(displayMeta.ayat)} ${ayahWord(displayMeta.ayat)} · قراءة بالآية`
              : `صفحة ${ar(loadedPage ?? page)} من ${ar(TOTAL_MUSHAF_PAGES)} · ${ar(displayMeta.ayat)} ${ayahWord(displayMeta.ayat)}`}
          </Text>
        </View>
        <ReaderOptionRow icon="book-outline" label="فهرس القرآن (السور والأجزاء والصفحات)" onPress={() => { setReaderOptionsOpen(false); router.navigate('/(tabs)/quran'); }} ink={INK} accent={ACCENT} border={BORDER} />
        <ReaderOptionRow icon="settings-outline" label="إعدادات المصحف" onPress={openMushafSettings} ink={INK} accent={ACCENT} border={BORDER} />
        <ReaderOptionRow icon="home-outline" label="الرئيسية" onPress={() => { setReaderOptionsOpen(false); router.navigate('/'); }} ink={INK} accent={ACCENT} border={BORDER} />
        <ReaderOptionRow icon="folder-outline" label="ملفاتي والمفضلة" onPress={() => { setReaderOptionsOpen(false); router.push('/favorites'); }} ink={INK} accent={ACCENT} border={BORDER} />
        <ReaderOptionRow
          icon={isPlaying ? 'pause' : 'play'}
          label={isPlaying ? 'إيقاف التلاوة' : 'تشغيل تلاوة السورة'}
          onPress={toggleAudio}
          active={isPlaying}
          ink={INK}
          accent={ACCENT}
          border={BORDER}
        />
        <ReaderOptionRow
          icon="musical-notes-outline"
          label={`القارئ: ${pl.reciter?.nameAr ?? 'اختر القارئ'}`}
          onPress={() => {
            setReaderOptionsOpen(false);
            setReciterSheetOpen(true);
          }}
          ink={INK}
          accent={ACCENT}
          border={BORDER}
        />
        <ReaderOptionRow
          icon="repeat"
          label={continuousPlay ? 'التشغيل المتواصل: مفعّل' : 'التشغيل المتواصل: متوقف'}
          onPress={() => setSettings({ continuousPlay: !continuousPlay })}
          active={continuousPlay}
          ink={INK}
          accent={ACCENT}
          border={BORDER}
        />
        {readingMode === 'verse' ? (
          <>
            <ReaderOptionRow icon="chevron-forward" label="السورة السابقة" onPress={() => selectSurah(Math.max(1, surahNo - 1))} disabled={surahNo <= 1} ink={INK} accent={ACCENT} border={BORDER} />
            <ReaderOptionRow icon="chevron-back" label="السورة التالية" onPress={() => selectSurah(Math.min(114, surahNo + 1))} disabled={surahNo >= 114} ink={INK} accent={ACCENT} border={BORDER} />
          </>
        ) : (
          <>
            <ReaderOptionRow icon="chevron-forward" label="الصفحة السابقة" onPress={() => goToPage(page - 1)} disabled={page <= 1} ink={INK} accent={ACCENT} border={BORDER} />
            <ReaderOptionRow icon="chevron-back" label="الصفحة التالية" onPress={() => goToPage(page + 1)} disabled={page >= TOTAL_MUSHAF_PAGES} ink={INK} accent={ACCENT} border={BORDER} />
          </>
        )}
        {bodyText ? (
          <>
            <ReaderOptionRow icon="copy-outline" label="نسخ النص المحدد" onPress={onCopy} ink={INK} accent={ACCENT} border={BORDER} />
            <ReaderOptionRow icon="share-outline" label="مشاركة النص المحدد" onPress={onShare} ink={INK} accent={ACCENT} border={BORDER} />
          </>
        ) : null}
      </Sheet>

      <MushafSettingsSheet visible={mushafSettingsOpen} onClose={() => setMushafSettingsOpen(false)} />

      <MuyassarTafsirModal
        surahNo={surahNo}
        ayahNo={tafsirAyah}
        onClose={() => setTafsirAyah(null)}
        paper={PAPER}
        ink={READER_INK}
        accent={ORNAMENT_COLOR}
        muted={MUTED}
        border={BORDER}
        tafsirBg={FRAME_FILL}
      />



      {bodyText ? (
        <ShareImageModal
          visible={shareOpen}
          onClose={() => setShareOpen(false)}
          kind="ayah"
          title={`سورة ${pageMeta.ar}`}
          text={bodyText}
          reference={bodyCitation}
          initialDark={dark}
          onToast={(m, t) => show(m, t)}
        />
      ) : null}
    </View >
  );
}

function ReaderPillFloral({ color, flip, style }: { color: string; flip?: boolean; style?: any }) {
  return (
    <Svg width={28} height={28} viewBox="0 0 30 30" style={style} pointerEvents="none">
      <Path
        d="M4 26 C4 13 13 4 26 4 M8 26 C8 16 16 8 26 8 M14 26 C14 21 19 16 24 16 C29 16 30 20 27 22 C24 24 20 22 21 19"
        transform={flip ? 'translate(30 0) scale(-1 1)' : undefined}
        stroke={color}
        strokeWidth={1}
        fill="none"
      />
      <Circle cx={8} cy={8} r={1.5} fill={color} />
      <Path d="M8 4 L10 8 L8 12 L6 8 Z" transform={flip ? 'translate(30 0) scale(-1 1)' : undefined} stroke={color} strokeWidth={0.8} fill="none" />
    </Svg>
  );
}

function ReaderOptionRow({
  icon,
  label,
  onPress,
  active,
  disabled,
  ink,
  accent,
  border,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  active?: boolean;
  disabled?: boolean;
  ink: string;
  accent: string;
  border: string;
}) {
  const tint = active ? accent : ink;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => ({
        minHeight: 52,
        paddingHorizontal: 12,
        flexDirection: 'row-reverse',
        alignItems: 'center',
        gap: 12,
        borderBottomWidth: 1,
        borderBottomColor: border,
        backgroundColor: pressed ? withAlpha(accent, 0.08) : 'transparent',
        opacity: disabled ? 0.35 : 1,
      })}
    >
      <Ionicons name={icon} size={20} color={tint} />
      <Text style={{ flex: 1, fontFamily: FONTS.uiMed, fontSize: 13.5, color: tint, textAlign: 'right' }}>{label}</Text>
      {active ? <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: accent }} /> : null}
    </Pressable>
  );
}
