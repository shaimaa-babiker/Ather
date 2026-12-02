import React, { memo, useCallback, useEffect, useMemo, useRef } from 'react';
import { FlatList, Pressable, Text, View, type ListRenderItem } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { BASMALA, surah } from '../data';
import { useTheme } from '../store';
import { FONTS } from '../theme';
import { ar } from '../util';
import { SURAH_HEADER_ASPECT } from './surahHeaderFrame';
import { InlineTafsirView } from './tafsir/InlineTafsirView';
import { MUYASSAR_COPY } from './tafsir/tafsirConstants';
import { useMuyassarSurah } from './tafsir/useMuyassarTafsir';

interface VerseReaderProps {
  surahNo: number;
  initialAyah: number;
  selectedAyah: number | null;
  playingAyah: number | null;
  paper: string;
  ink: string;
  accent: string;
  ornamentColor?: string;
  frameFill?: string;
  frameHairline?: string;
  onSelectAyah: (ayah: number) => void;
  onSurahHeaderTap?: () => void;
}

const CARD_GAP = 10;
const INITIAL_RENDER_COUNT = 6;
const LIST_WINDOW_SIZE = 7;
/** Deep links land on a fixed ayah; each delay is one correction pass. */
const SCROLL_RETRY_DELAYS_MS = [40, 240, 640] as const;

const verseKey = (ayah: number) => String(ayah);

/**
 * Scroll the virtualized list to a deep-linked ayah. Cards have variable height,
 * so the jump is retried while the list measures itself.
 */
function useInitialAyahJump(
  list: React.RefObject<FlatList<number> | null>,
  ayah: number,
  count: number,
) {
  useEffect(() => {
    if (ayah <= 1 || count === 0) return;
    const target = Math.min(ayah, count) - 1;
    const timers = SCROLL_RETRY_DELAYS_MS.map((delay) =>
      setTimeout(() => list.current?.scrollToIndex({ index: target, animated: false, viewPosition: 0 }), delay),
    );
    return () => timers.forEach((timer) => clearTimeout(timer));
  }, [list, ayah, count]);
}

/** Ayah-by-ayah reading. Tafsir Al-Muyassar is shown under every ayah of the surah. */
export function VerseReader(props: VerseReaderProps) {
  const {
    surahNo,
    initialAyah,
    selectedAyah,
    playingAyah,
    paper,
    ink,
    accent,
    ornamentColor,
    frameFill,
    frameHairline,
    onSelectAyah,
    onSurahHeaderTap,
  } = props;
  const { qs, qlh } = useTheme();
  const meta = surah(surahNo);
  const tafsir = useMuyassarSurah(surahNo);
  const list = useRef<FlatList<number>>(null);
  const ayahs = useMemo(() => (meta ? meta.text.map((_, index) => index + 1) : []), [meta]);
  const tafsirBg = frameFill ?? accent + '14';

  useInitialAyahJump(list, initialAyah, ayahs.length);

  // Nothing is measured on the first attempt for far ayahs; land nearby, then retry.
  const handleScrollToIndexFailed = useCallback((info: { index: number; averageItemLength: number }) => {
    list.current?.scrollToOffset({ offset: info.averageItemLength * info.index, animated: false });
  }, []);

  const renderVerse = useCallback<ListRenderItem<number>>(
    ({ item }) => (
      <VerseCard
        ayah={item}
        text={meta?.text[item - 1] ?? ''}
        selected={selectedAyah === item}
        playing={playingAyah === item}
        paper={paper}
        ink={ink}
        accent={accent}
        tafsirBg={tafsirBg}
        qs={qs}
        qlh={qlh}
        tafsirText={tafsir.passages[item] ?? null}
        tafsirLoading={tafsir.status === 'loading'}
        tafsirFailed={tafsir.status === 'error'}
        onRetryTafsir={tafsir.retry}
        onPress={onSelectAyah}
      />
    ),
    [meta, selectedAyah, playingAyah, paper, ink, accent, tafsirBg, qs, qlh, tafsir.passages, tafsir.status, tafsir.retry, onSelectAyah],
  );

  if (!meta) return null;

  return (
    <FlatList
      ref={list}
      testID="verse-reader"
      data={ayahs}
      keyExtractor={verseKey}
      renderItem={renderVerse}
      ListHeaderComponent={
        <View>
          <Pressable onPress={onSurahHeaderTap} disabled={!onSurahHeaderTap} accessibilityRole="button" accessibilityLabel="العودة إلى فهرس السور">
            <SurahBanner
              name={meta.ar}
              basmala={surahNo !== 1 && surahNo !== 9 ? BASMALA : null}
              ink={ink}
              paper={paper}
              border={ornamentColor ?? accent}
              fill={frameFill ?? paper}
              hairline={frameHairline ?? ornamentColor ?? accent}
              qs={qs}
              qlh={qlh}
            />
          </Pressable>
          <Text
            style={{
              fontFamily: FONTS.ui,
              fontSize: 11,
              lineHeight: 20,
              color: ink + '80',
              textAlign: 'center',
              writingDirection: 'rtl',
              marginBottom: CARD_GAP,
            }}
          >
            {MUYASSAR_COPY.source}
          </Text>
        </View>
      }
      contentContainerStyle={{ padding: 14, paddingBottom: 120 }}
      showsVerticalScrollIndicator={false}
      initialNumToRender={INITIAL_RENDER_COUNT}
      maxToRenderPerBatch={INITIAL_RENDER_COUNT}
      windowSize={LIST_WINDOW_SIZE}
      onScrollToIndexFailed={handleScrollToIndexFailed}
    />
  );
}

function SurahBannerWing({ border, fill, hairline, paper, flip }: { border: string; fill: string; hairline: string; paper: string; flip?: boolean }) {
  return (
    <G transform={flip ? 'translate(854.688, 0) scale(-1, 1)' : undefined}>
      {/* Left end-cap mihrab arch + half rosette */}
      <Path
        d="M10 14 H36 C48 14 56 26 68 38 C76 46 76 54 68 62 C56 74 48 86 36 86 H10 Z"
        fill={hairline}
        fillOpacity={0.28}
        stroke={border}
        strokeWidth={1.15}
        strokeLinejoin="round"
      />
      <Path
        d="M13 18 H34 C44 18 51 28 62 39 C68 46 68 54 62 61 C51 72 44 82 34 82 H13 Z"
        fill="none"
        stroke={border}
        strokeWidth={0.65}
        strokeOpacity={0.7}
      />
      <Path d="M12 50 C20 42 32 42 40 50 C32 58 20 58 12 50 Z" fill={fill} stroke={border} strokeWidth={0.95} />
      <Path d="M12 50 C16 36 25 30 34 33 C30 41 22 47 12 50 Z" fill={hairline} fillOpacity={0.45} stroke={border} strokeWidth={0.85} />
      <Path d="M12 50 C16 64 25 70 34 67 C30 59 22 53 12 50 Z" fill={hairline} fillOpacity={0.45} stroke={border} strokeWidth={0.85} />
      <Circle cx={22} cy={50} r={3.2} fill={border} fillOpacity={0.85} />
      <Circle cx={48} cy={50} r={2} fill={border} fillOpacity={0.75} />

      {/* Arabesque scrolls bridging left arch and diamond */}
      <Path d="M52 24 C64 16 82 16 94 26 C84 26 74 29 66 35" fill="none" stroke={border} strokeWidth={0.9} strokeLinecap="round" />
      <Path d="M52 76 C64 84 82 84 94 74 C84 74 74 71 66 65" fill="none" stroke={border} strokeWidth={0.9} strokeLinecap="round" />
      <Path d="M74 50 C82 43 92 43 98 50 C92 57 82 57 74 50 Z" fill={hairline} fillOpacity={0.5} stroke={border} strokeWidth={0.8} />

      {/* Central Islamic diamond medallion */}
      <Path d="M150 11 L192 50 L150 89 L108 50 Z" fill={paper} fillOpacity={0.72} stroke={border} strokeWidth={1.3} strokeLinejoin="round" />
      <Path d="M150 16 L186 50 L150 84 L114 50 Z" fill={fill} fillOpacity={0.65} stroke={border} strokeWidth={0.7} strokeOpacity={0.75} strokeLinejoin="round" />

      {/* 8-pointed Islamic star (Rub el Hizb) inside diamond */}
      <Rect x={133} y={33} width={34} height={34} rx={1.5} fill={hairline} fillOpacity={0.32} stroke={border} strokeWidth={0.95} />
      <Rect x={133} y={33} width={34} height={34} rx={1.5} rotation={45} origin="150, 50" fill={hairline} fillOpacity={0.32} stroke={border} strokeWidth={0.95} />
      <Circle cx={150} cy={50} r={4.2} fill={hairline} stroke={border} strokeWidth={1} />
      <Circle cx={150} cy={50} r={1.6} fill={border} />

      {/* Corner arabesque spandrels */}
      <Path d="M104 14 C118 14 128 20 136 28 C126 24 114 23 102 27 C100 22 101 17 104 14 Z" fill={hairline} fillOpacity={0.35} stroke={border} strokeWidth={0.8} />
      <Path d="M104 86 C118 86 128 80 136 72 C126 76 114 77 102 73 C100 78 101 83 104 86 Z" fill={hairline} fillOpacity={0.35} stroke={border} strokeWidth={0.8} />
      <Path d="M196 14 C182 14 172 20 164 28 C174 24 186 23 198 27 C200 22 199 17 196 14 Z" fill={hairline} fillOpacity={0.35} stroke={border} strokeWidth={0.8} />
      <Path d="M196 86 C182 86 172 80 164 72 C174 76 186 77 198 73 C200 78 199 83 196 86 Z" fill={hairline} fillOpacity={0.35} stroke={border} strokeWidth={0.8} />

      {/* Spandrel floral finials */}
      <Path d="M192 50 C202 42 214 42 224 50 C214 58 202 58 192 50 Z" fill={hairline} fillOpacity={0.45} stroke={border} strokeWidth={0.85} />
      <Path d="M206 20 C220 16 236 18 248 26 C236 25 224 28 214 35" fill="none" stroke={border} strokeWidth={0.9} strokeLinecap="round" />
      <Path d="M206 80 C220 84 236 82 248 74 C236 75 224 72 214 65" fill="none" stroke={border} strokeWidth={0.9} strokeLinecap="round" />
      <Circle cx={208} cy={50} r={2.2} fill={border} fillOpacity={0.8} />
    </G>
  );
}

function SurahBanner(props: {
  name: string;
  basmala: string | null;
  ink: string;
  paper: string;
  border: string;
  fill: string;
  hairline: string;
  qs: number;
  qlh: number;
}) {
  const fullTitle = `سُورَةُ ${props.name}`;
  const titleFontSize = props.name.length > 10 ? 13.5 : props.name.length > 7 ? 16 : 18.5;
  return (
    <View style={{ alignItems: 'center', marginBottom: 12 }}>
      <View style={{ width: '100%', aspectRatio: SURAH_HEADER_ASPECT, justifyContent: 'center', alignItems: 'center' }}>
        <Svg width="100%" height="100%" viewBox="0 0 854.688 100" style={{ position: 'absolute', top: 0, left: 0 }} pointerEvents="none">
          <Rect x={4} y={5} width={846.688} height={90} rx={6} fill={props.fill} stroke={props.border} strokeWidth={1.6} />
          <Rect x={8.5} y={9.5} width={837.688} height={81} rx={4} fill="none" stroke={props.border} strokeWidth={0.75} strokeOpacity={0.65} />
          <SurahBannerWing border={props.border} fill={props.fill} hairline={props.hairline} paper={props.paper} />
          <SurahBannerWing border={props.border} fill={props.fill} hairline={props.hairline} paper={props.paper} flip />
          <Path d="M226 50 L254 12 H600.688 L628.688 50 L600.688 88 H254 Z" fill={props.paper} fillOpacity={0.9} stroke={props.border} strokeWidth={1.5} strokeLinejoin="round" />
          <Path d="M232 50 L257 16 H597.688 L622.688 50 L597.688 84 H257 Z" fill="none" stroke={props.border} strokeWidth={0.7} strokeOpacity={0.7} strokeLinejoin="round" />
        </Svg>
        <Text
          adjustsFontSizeToFit
          minimumFontScale={0.65}
          style={{
            fontFamily: FONTS.display,
            fontSize: titleFontSize,
            lineHeight: titleFontSize + 9,
            color: props.ink,
            textAlign: 'center',
            maxWidth: '45%',
            includeFontPadding: false,
            textAlignVertical: 'center',
          }}
        >
          {fullTitle}
        </Text>
      </View>
      {props.basmala ? (
        <Text style={{ fontFamily: FONTS.quran, fontSize: props.qs + 3, lineHeight: props.qlh + 6, color: props.ink, textAlign: 'center', marginTop: 10 }}>
          {props.basmala}
        </Text>
      ) : null}
    </View>
  );
}

interface VerseCardProps {
  ayah: number;
  text: string;
  selected: boolean;
  playing: boolean;
  paper: string;
  ink: string;
  accent: string;
  tafsirBg: string;
  qs: number;
  qlh: number;
  tafsirText: string | null;
  tafsirLoading: boolean;
  tafsirFailed: boolean;
  onRetryTafsir: () => void;
  onPress: (ayah: number) => void;
}

const VerseCard = memo(function VerseCard(props: VerseCardProps) {
  const marked = props.selected || props.playing;
  return (
    <Pressable onPress={() => props.onPress(props.ayah)} accessibilityRole="button" accessibilityLabel={`الآية ${ar(props.ayah)}`} accessibilityState={{ selected: props.selected }} testID={`verse-${props.ayah}`}>
      <View style={{ backgroundColor: props.paper, borderRadius: 16, borderWidth: marked ? 2 : 1, borderColor: marked ? props.accent : props.ink + '18', paddingHorizontal: 16, paddingVertical: 14, marginBottom: CARD_GAP }}>
        <View style={{ flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
          <Text style={{ fontFamily: FONTS.uiBold, fontSize: 12, color: marked ? props.accent : props.ink + '99' }}>الآية {ar(props.ayah)}</Text>
          {props.playing ? <Ionicons name="volume-high" size={17} color={props.accent} /> : null}
        </View>
        <Text style={{ fontFamily: FONTS.quran, fontSize: props.qs, lineHeight: props.qlh, color: props.ink, textAlign: 'right', writingDirection: 'rtl' }}>
          {props.text}
          <Text style={{ color: props.accent }}>{` ${ar(props.ayah)}`}</Text>
        </Text>
        <InlineTafsirView
          text={props.tafsirText}
          loading={props.tafsirLoading}
          failed={props.tafsirFailed}
          onRetry={props.onRetryTafsir}
          ink={props.ink}
          muted={props.ink + '99'}
          accent={props.accent}
          background={props.tafsirBg}
        />
      </View>
    </Pressable>
  );
});
