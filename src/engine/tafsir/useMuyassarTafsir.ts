import { useCallback, useEffect, useState } from 'react';
import { surah } from '../../data';
import { readCachedSurahTafsir, writeCachedSurahTafsir } from '../../db/tafsirCache';
import { MUYASSAR_CACHE_EDITION } from './tafsirConstants';
import { fetchMuyassarSurah, type MuyassarPassages } from './muyassarService';

export type TafsirStatus = 'loading' | 'success' | 'error';

export interface MuyassarSurah {
  status: TafsirStatus;
  passages: MuyassarPassages;
  retry: () => void;
}

/**
 * Cache-first Tafsir Al-Muyassar for one surah.
 * A complete local copy answers repeat visits without touching the network; a
 * missing surah is fetched once and written back. When the network fails but a
 * partial copy exists, the cached passages stay on screen.
 */
export function useMuyassarSurah(surahNo: number): MuyassarSurah {
  const [status, setStatus] = useState<TafsirStatus>('loading');
  const [passages, setPassages] = useState<MuyassarPassages>({});
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const cached = readCachedSurahTafsir(surahNo, MUYASSAR_CACHE_EDITION);
    if (hasEveryAyah(cached, surah(surahNo)?.ayat ?? 0)) {
      setPassages(cached);
      setStatus('success');
      return;
    }

    const controller = new AbortController();
    setPassages(cached);
    setStatus('loading');
    fetchMuyassarSurah(surahNo, controller.signal)
      .then((next) => {
        writeCachedSurahTafsir(surahNo, MUYASSAR_CACHE_EDITION, next);
        setPassages(next);
        setStatus('success');
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        console.warn('[muyassar] surah request failed', error);
        setStatus(Object.keys(cached).length > 0 ? 'success' : 'error');
      });
    return () => controller.abort();
  }, [surahNo, attempt]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);
  return { status, passages, retry };
}

function hasEveryAyah(passages: MuyassarPassages, expected: number): boolean {
  return expected > 0 && Object.keys(passages).length >= expected;
}
