import { useCallback, useEffect, useRef, useState } from 'react';
import { listDownloadedAudio } from './audioDownloads';
import { DEFAULT_RECITERS, fetchReciterList, type ReciterInfo } from './reciters';

const DEFAULT_RECITER_ID = 123;

export function useReciterDirectory() {
  const [reciters, setReciters] = useState<ReciterInfo[]>(DEFAULT_RECITERS);
  const [reciter, setReciter] = useState<ReciterInfo | null>(DEFAULT_RECITERS[0] ?? null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchReciterList('ar');
      if (!mounted.current) return;
      const merged = mergeReciters(DEFAULT_RECITERS, list);
      setReciters(merged);
      setReciter((current) => {
        if (current) return merged.find((item) => item.slug === current.slug) ?? current;
        return merged.find((item) => item.id === DEFAULT_RECITER_ID) ?? merged[0] ?? null;
      });
    } catch {
      if (!mounted.current) return;
      setError(null);
      try {
        const downloads = await listDownloadedAudio();
        if (!mounted.current) return;
        const downloadedReciters = downloads.map((d) => d.reciter);
        const merged = mergeReciters(DEFAULT_RECITERS, downloadedReciters);
        setReciters(merged);
        if (downloads.length > 0) {
          const latest = [...downloads].sort((a, b) => b.downloadedAt.localeCompare(a.downloadedAt))[0];
          setReciter((current) => current ?? latest.reciter);
        }
      } catch {
        setReciters((prev) => (prev.length > 0 ? prev : DEFAULT_RECITERS));
        setReciter((current) => current ?? DEFAULT_RECITERS[0] ?? null);
      }
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    void reload();
    return () => {
      mounted.current = false;
    };
  }, [reload]);

  const selectReciter = useCallback((next: ReciterInfo) => {
    setReciter(next);
  }, []);

  return { reciters, reciter, loading, error, reload, selectReciter };
}

function mergeReciters(base: ReciterInfo[], extra: ReciterInfo[]): ReciterInfo[] {
  const seen = new Set(base.map((r) => r.slug));
  const out = [...base];
  for (const item of extra) {
    if (!seen.has(item.slug)) {
      seen.add(item.slug);
      out.push(item);
    }
  }
  return out;
}
