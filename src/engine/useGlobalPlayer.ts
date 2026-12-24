import { useCallback, useEffect, useRef, useState } from 'react';
import { setAudioModeAsync } from 'expo-audio';
import { useSettings, useToast } from '../store';
import { clearLegacyAudioCache } from './audioDownloads';
import { useAudioDownload } from './useAudioDownload';
import { useStreamingAudioPlayer } from './useStreamingAudioPlayer';
import type { useReciterDirectory } from './useReciterDirectory';

const SURAH_COUNT = 114;

type ReciterDirectory = ReturnType<typeof useReciterDirectory>;

export function useGlobalPlayer(directory: ReciterDirectory) {
  const { settings, setSettings } = useSettings();
  const { show } = useToast();
  const [n, setN] = useState<number | null>(null);
  const nRef = useRef<number | null>(null);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const loadRef = useRef<(surah: number) => void>(() => undefined);
  const audio = useStreamingAudioPlayer(directory.reciter, {
    onFinished: () => {
      if (settingsRef.current.autoNext && !settingsRef.current.loop && nRef.current) {
        loadRef.current(nRef.current + 1);
      }
    },
    onError: (message) => show(message, 'error'),
  });
  const download = useAudioDownload(directory.reciter, n ?? 0);

  const load = useCallback((surahNumber: number) => {
    const next = ((surahNumber - 1 + SURAH_COUNT) % SURAH_COUNT) + 1;
    nRef.current = next;
    setN(next);
    void audio.load(next, 0);
  }, [audio.load]);
  loadRef.current = load;

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'duckOthers' }).catch(() => {
      // Playback still works when the audio-session mode cannot be updated.
    });
    void clearLegacyAudioCache().catch(() => {
      // Old cache cleanup must not block startup or explicit downloads.
    });
  }, []);

  useEffect(() => {
    applyPlayerSettings(audio.player, settings);
  }, [audio.player, settings.loop, settings.muted, settings.rate]);

  const audioRef = useRef(audio);
  audioRef.current = audio;
  const previousReciter = useRef(directory.reciter?.slug ?? null);
  useEffect(() => {
    const previous = previousReciter.current;
    previousReciter.current = directory.reciter?.slug ?? null;
    if (!previous || previous === directory.reciter?.slug || !audioRef.current.hasSession || !nRef.current) return;
    void audioRef.current.load(nRef.current, audioRef.current.currentTime);
  }, [directory.reciter?.slug]);

  const toggle = useCallback(() => {
    if (nRef.current) audio.toggle();
  }, [audio.toggle]);
  const stop = useCallback(() => {
    nRef.current = null;
    setN(null);
    audio.stop();
  }, [audio.stop]);
  const next = useCallback(() => {
    const value = ((nRef.current ?? 1) % SURAH_COUNT) + 1;
    load(value);
    return value;
  }, [load]);
  const prev = useCallback(() => {
    const value = (((nRef.current ?? 1) - 2 + SURAH_COUNT) % SURAH_COUNT) + 1;
    load(value);
    return value;
  }, [load]);

  return {
    n,
    status: audio.status,
    playing: audio.isPlaying,
    loading: Boolean(n) && audio.loading,
    load,
    toggle,
    stop,
    seek: audio.seek,
    next,
    prev,
    rate: settings.rate,
    cycleRate: () => {
      const rates = [1, 1.25, 1.5, 0.75];
      setSettings({ rate: rates[(rates.indexOf(settings.rate) + 1) % rates.length] });
    },
    loop: settings.loop,
    setLoop: (value: boolean) => setSettings({ loop: value }),
    muted: settings.muted,
    setMuted: (value: boolean) => setSettings({ muted: value }),
    reciters: directory.reciters,
    reciter: directory.reciter,
    recitersLoading: directory.loading,
    recitersError: directory.error,
    reloadReciters: directory.reload,
    selectReciter: directory.selectReciter,
    download,
  };
}

function applyPlayerSettings(
  player: ReturnType<typeof useStreamingAudioPlayer>['player'],
  settings: { loop: boolean; muted: boolean; rate: number },
): void {
  try {
    player.loop = settings.loop;
    player.muted = settings.muted;
    player.setPlaybackRate(settings.rate);
  } catch {
    // Player may not be ready yet on initial mount.
  }
}
