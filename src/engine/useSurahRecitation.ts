import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useIsFocused } from 'expo-router';
import { useToast } from '../store';
import { activeAyahAt, estimateAyahSpans, type AyahSpan } from './ayahSpans';
import { everyAyahUri, type ReciterInfo } from './reciters';
import { useStreamingAudioPlayer } from './useStreamingAudioPlayer';

interface SurahRecitationOptions {
  reciter: ReciterInfo | null;
  surahNo: number;
  continuousPlay: boolean;
  onNavigateNext: (autoPlay?: boolean) => void;
  /** Word count of each ayah, in order. Drives the ayah time spans. */
  wordCounts?: number[];
}

/** Native player `currentTime` leads speaker output slightly; delay highlight/stop by 350ms so the previous ayah finishes cleanly. */
const AUDIO_SYNC_LAG_SECONDS = 0.35;

/**
 * Whole-surah recitation with ayah awareness: the surah streams from one file (so playback is
 * continuous), and ayah positions are derived from its duration so the reader can highlight the
 * ayah being recited, start at a given ayah, or play a single ayah and stop at its end.
 */
export function useSurahRecitation({
  reciter,
  surahNo,
  continuousPlay,
  onNavigateNext,
  wordCounts,
}: SurahRecitationOptions) {
  const { show } = useToast();
  const focused = useIsFocused();
  const stopRef = useRef<() => void>(() => undefined);
  /** Non-null while playing a single ayah via everyayah.com; prevents surah span estimation and next-surah navigation. */
  const [singleAyah, setSingleAyah] = useState<number | null>(null);
  const singleAyahRef = useRef<number | null>(null);
  singleAyahRef.current = singleAyah;
  const onFinished = useCallback(() => {
    if (singleAyahRef.current != null) {
      singleAyahRef.current = null;
      setSingleAyah(null);
      stopRef.current();
      return;
    }
    if (continuousPlay && surahNo < 114) onNavigateNext(true);
    else stopRef.current();
  }, [continuousPlay, surahNo, onNavigateNext]);

  const audio = useStreamingAudioPlayer(reciter, {
    updateInterval: 100,
    onFinished,
    onError: (message) => show(message, 'error'),
  });
  const audioRef = useRef(audio);
  audioRef.current = audio;
  const { load, stop, seek, pause } = audio;
  stopRef.current = stop;

  const [spans, setSpans] = useState<AyahSpan[]>([]);
  const spansRef = useRef<AyahSpan[]>([]);
  spansRef.current = spans;
  /**
   * Window of a single-ayah request. `inside` only becomes true once playback has actually
   * reached the ayah, so a seek from a later ayah is not mistaken for reaching its end.
   */
  const stopWindowRef = useRef<{ start: number; end: number; inside: boolean } | null>(null);
  /** An ayah asked for before the audio duration (and therefore the spans) were known. */
  const pendingRef = useRef<{ ayah: number; only: boolean } | null>(null);

  const { duration, currentTime, isPlaying } = audio;

  useEffect(() => {
    if (singleAyah != null || !(duration > 0) || !wordCounts || wordCounts.length === 0) {
      setSpans([]);
      return;
    }
    setSpans(estimateAyahSpans(surahNo, wordCounts, duration));
  }, [duration, singleAyah, surahNo, wordCounts]);

  // Resolve an ayah requested before the duration was measured.
  useEffect(() => {
    const pending = pendingRef.current;
    if (!pending || spans.length === 0) return;
    pendingRef.current = null;
    const span = spans[pending.ayah - 1];
    if (!span) return;
    if (pending.only) stopWindowRef.current = { start: span.start, end: span.end, inside: false };
    seek(span.start);
  }, [spans, seek]);

  // A single-ayah request stops itself at the end of that ayah.
  useEffect(() => {
    const win = stopWindowRef.current;
    if (!win || !isPlaying) return;
    if (currentTime >= win.start - 0.4 && currentTime < win.end) {
      win.inside = true;
      return;
    }
    if (win.inside && currentTime >= win.end + AUDIO_SYNC_LAG_SECONDS) {
      stopWindowRef.current = null;
      pause();
    }
  }, [currentTime, isPlaying, pause]);

  const playingAyah = useMemo(() => {
    if (!isPlaying) return null;
    if (singleAyah != null) return singleAyah;
    if (spans.length === 0) return null;
    return activeAyahAt(spans, Math.max(0, currentTime - AUDIO_SYNC_LAG_SECONDS));
  }, [currentTime, isPlaying, singleAyah, spans]);
  const playingAyahRef = useRef<number | null>(null);
  playingAyahRef.current = playingAyah;

  const playSurah = useCallback(() => {
    stopWindowRef.current = null;
    pendingRef.current = null;
    singleAyahRef.current = null;
    setSingleAyah(null);
    void load(surahNo, 0);
  }, [load, surahNo]);

  /** Play from `ayah` to the end of the surah (or across surahs when continuous play is on). */
  const playFromAyah = useCallback(
    (ayah: number) => {
      stopWindowRef.current = null;
      const wasSingleAyah = singleAyahRef.current != null;
      singleAyahRef.current = null;
      setSingleAyah(null);
      const span = wasSingleAyah ? undefined : spansRef.current[ayah - 1];
      if (!span) {
        pendingRef.current = { ayah, only: false };
        void load(surahNo, 0);
        return;
      }
      pendingRef.current = null;
      if (audioRef.current.isPlaying) seek(span.start);
      else void load(surahNo, span.start);
    },
    [load, seek, surahNo],
  );

  /** Play this ayah only via its individual MP3, then stop. */
  const playAyahOnly = useCallback(
    (ayah: number) => {
      stopWindowRef.current = null;
      pendingRef.current = null;
      if (!reciter) return;
      singleAyahRef.current = ayah;
      setSingleAyah(ayah);
      const uri = everyAyahUri(reciter, surahNo, ayah);
      void load(surahNo, 0, uri);
    },
    [load, reciter, surahNo],
  );

  /** Jump to the start of `ayah` and keep playing from there. */
  const seekToAyah = useCallback(
    (ayah: number) => {
      singleAyahRef.current = null;
      setSingleAyah(null);
      const span = spansRef.current[ayah - 1];
      if (!span) return;
      stopWindowRef.current = null;
      if (audioRef.current.isPlaying) seek(span.start);
      else void load(surahNo, span.start);
    },
    [load, seek, surahNo],
  );

  /** Step one ayah forward or back while reciting. */
  const stepAyah = useCallback(
    (delta: number) => {
      if (!spansRef.current.length) return;
      const current = playingAyahRef.current ?? 1;
      const next = Math.max(1, Math.min(spansRef.current.length, current + delta));
      seekToAyah(next);
    },
    [seekToAyah],
  );

  useEffect(() => {
    stopWindowRef.current = null;
    pendingRef.current = null;
    singleAyahRef.current = null;
    setSingleAyah(null);
    setSpans([]);
    stop();
  }, [surahNo, stop]);

  useEffect(() => {
    if (!focused && audioRef.current.hasSession) audioRef.current.pause();
  }, [focused]);

  const reciterSlugRef = useRef(reciter?.slug ?? null);
  useEffect(() => {
    const previous = reciterSlugRef.current;
    reciterSlugRef.current = reciter?.slug ?? null;
    if (!previous || previous === reciter?.slug || !audioRef.current.hasSession) return;
    if (singleAyahRef.current != null && reciter) {
      const uri = everyAyahUri(reciter, surahNo, singleAyahRef.current);
      void audioRef.current.load(surahNo, 0, uri);
      return;
    }
    void audioRef.current.load(surahNo, audioRef.current.currentTime);
  }, [reciter, surahNo]);

  return {
    ...audio,
    spans,
    playingAyah,
    playSurah,
    playFromAyah,
    playAyahOnly,
    seekToAyah,
    stepAyah,
  };
}
