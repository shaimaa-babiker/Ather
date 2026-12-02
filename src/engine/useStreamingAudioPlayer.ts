import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { useAudioPlayer, useAudioPlayerStatus, type AudioStatus } from 'expo-audio';
import { discardPlaybackSource, resolvePlaybackSource } from './playbackSource';
import type { ReciterInfo } from './reciters';

const LOAD_TIMEOUT_MS = 10_000;
const OFFLINE_AUDIO_MESSAGE = 'يرجى الاتصال بالإنترنت لتشغيل التلاوة.';

async function isAudioReachable(uri: string): Promise<boolean> {
  if (!uri.startsWith('http://') && !uri.startsWith('https://')) {
    return true;
  }
  if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.onLine === false) {
    return false;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3_500);
  try {
    await fetch(uri, { method: 'HEAD', signal: controller.signal });
    return true;
  } catch (error) {
    // Only a network failure means offline; if the probe timed out, let the native player try.
    return error instanceof Error && error.name === 'AbortError';
  } finally {
    clearTimeout(timer);
  }
}

interface StreamingPlayerOptions {
  updateInterval?: number;
  onFinished?: () => void;
  onError?: (message: string) => void;
}

export function useStreamingAudioPlayer(
  reciter: ReciterInfo | null,
  options: StreamingPlayerOptions = {},
) {
  const player = useAudioPlayer(null, { updateInterval: options.updateInterval ?? 250 });
  const status = useAudioPlayerStatus(player);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSession, setHasSession] = useState(false);
  const requestRef = useRef(0);
  const sourceRef = useRef<string | null>(null);
  const directUriRef = useRef<string | null>(null);
  const surahRef = useRef<number | null>(null);
  const pendingPlayRef = useRef(false);
  const pendingSeekRef = useRef<number | null>(null);
  const resumePositionRef = useRef(0);
  const mountedRef = useRef(true);
  const callbacksRef = useRef(options);
  callbacksRef.current = options;

  const clearSource = useCallback(() => {
    try {
      player.pause();
      player.replace(null);
    } catch {
      // The native player may already be released during route teardown.
    }
    discardPlaybackSource(sourceRef.current);
    sourceRef.current = null;
    pendingPlayRef.current = false;
    pendingSeekRef.current = null;
  }, [player]);

  const fail = useCallback((message: string) => {
    setLoading(false);
    setError(message);
    callbacksRef.current.onError?.(message);
  }, []);

  const startWhenLoaded = useCallback(() => {
    if (!pendingPlayRef.current || !player.isLoaded) return;
    pendingPlayRef.current = false;
    const seek = pendingSeekRef.current;
    pendingSeekRef.current = null;
    setLoading(false);
    setError(null);
    if (seek != null && seek > 0) {
      void player.seekTo(seek).catch(() => {
        // Playback can still start from the beginning if the seek is rejected.
      });
    }
    player.play();
  }, [player]);

  const load = useCallback(async (surah: number, startAt = 0, directUri?: string) => {
    requestRef.current += 1;
    const requestId = requestRef.current;
    clearSource();
    setError(null);
    if (!reciter && !directUri) {
      setHasSession(false);
      fail('قائمة القراء غير متاحة بعد. حاول مرة أخرى.');
      return;
    }
    setLoading(true);
    setHasSession(true);
    surahRef.current = surah;
    directUriRef.current = directUri ?? null;
    resumePositionRef.current = startAt;
    try {
      const uri = directUri ?? (await resolvePlaybackSource(reciter!, surah)).uri;
      if (!mountedRef.current || requestRef.current !== requestId) return;
      const reachable = await isAudioReachable(uri);
      if (!mountedRef.current || requestRef.current !== requestId) return;
      if (!reachable) {
        clearSource();
        setHasSession(false);
        fail(OFFLINE_AUDIO_MESSAGE);
        return;
      }
      sourceRef.current = uri;
      pendingSeekRef.current = startAt > 0 ? startAt : null;
      pendingPlayRef.current = true;
      player.replace({ uri });
      if (player.isLoaded) startWhenLoaded();
    } catch {
      if (!mountedRef.current || requestRef.current !== requestId) return;
      clearSource();
      setHasSession(false);
      fail(OFFLINE_AUDIO_MESSAGE);
    }
  }, [clearSource, fail, player, reciter, startWhenLoaded]);

  const pause = useCallback(() => {
    requestRef.current += 1;
    resumePositionRef.current = player.currentTime;
    setLoading(false);
    clearSource();
  }, [clearSource, player]);

  const stop = useCallback(() => {
    requestRef.current += 1;
    clearSource();
    surahRef.current = null;
    directUriRef.current = null;
    resumePositionRef.current = 0;
    setHasSession(false);
    setLoading(false);
    setError(null);
  }, [clearSource]);

  const toggle = useCallback(() => {
    if (loading) return;
    const isPlaying = Boolean(status?.playing || player.playing);
    if (isPlaying) {
      pause();
      return;
    }
    if (surahRef.current) void load(surahRef.current, resumePositionRef.current, directUriRef.current ?? undefined);
  }, [load, loading, pause, player, status]);

  const seek = useCallback((seconds: number) => {
    if (!sourceRef.current || !player.isLoaded) return;
    void player.seekTo(Math.max(0, seconds)).catch(() => {
      // Keep the current position when the platform rejects a seek.
    });
  }, [player]);

  const seekBy = useCallback((seconds: number) => {
    const duration = status?.duration ?? player.duration;
    const target = (status?.currentTime ?? player.currentTime) + seconds;
    seek(Math.max(0, Math.min(target, duration || target)));
  }, [player, seek, status]);

  useEffect(() => {
    if (status?.isLoaded) startWhenLoaded();
  }, [status?.isLoaded, startWhenLoaded]);

  useEffect(() => {
    if (!status?.error) return;
    clearSource();
    setHasSession(false);
    fail(OFFLINE_AUDIO_MESSAGE);
  }, [status?.error, clearSource, fail]);

  useEffect(() => {
    if (!loading) return;
    const timeout = setTimeout(() => {
      requestRef.current += 1;
      clearSource();
      setHasSession(false);
      fail(OFFLINE_AUDIO_MESSAGE);
    }, LOAD_TIMEOUT_MS);
    return () => clearTimeout(timeout);
  }, [loading, clearSource, fail]);

  useEffect(() => {
    if (!status?.didJustFinish || !sourceRef.current) return;
    stop();
    callbacksRef.current.onFinished?.();
  }, [status?.didJustFinish, stop]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      requestRef.current += 1;
      clearSource();
    };
  }, [clearSource]);

  return {
    player,
    status: status as AudioStatus | null,
    loading,
    error,
    hasSession,
    isPlaying: hasSession && Boolean(status?.playing || player.playing),
    currentTime: status?.currentTime ?? player.currentTime,
    duration: status?.duration ?? player.duration,
    load,
    pause,
    stop,
    toggle,
    seek,
    seekBy,
  };
}
