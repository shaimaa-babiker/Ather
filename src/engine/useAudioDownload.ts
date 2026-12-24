import { useCallback, useEffect, useRef, useState } from 'react';
import { useToast } from '../store';
import {
  downloadAudioWithProgress,
  getDownloadedAudioUri,
  removeDownloadedAudio,
} from './audioDownloads';
import { reciterSupportsSurah, type ReciterInfo } from './reciters';

export function useAudioDownload(reciter: ReciterInfo | null, surah: number) {
  const { show } = useToast();
  const [isDownloaded, setIsDownloaded] = useState(false);
  const [checking, setChecking] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setProgress(null);
    if (!reciter || !reciterSupportsSurah(reciter, surah)) {
      setIsDownloaded(false);
      setChecking(false);
      return;
    }
    setChecking(true);
    getDownloadedAudioUri(reciter, surah)
      .then((uri) => {
        if (active) setIsDownloaded(Boolean(uri));
      })
      .catch(() => {
        if (active) setIsDownloaded(false);
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [reciter, surah]);

  const download = useCallback(async () => {
    if (!reciter || !reciterSupportsSurah(reciter, surah) || progress != null) return;
    setProgress(0);
    try {
      const uri = await downloadAudioWithProgress(reciter, surah, (ratio) => {
        if (mounted.current) setProgress(ratio);
      });
      if (!mounted.current) return;
      setIsDownloaded(Boolean(uri));
      show('تم تنزيل التلاوة للاستماع دون إنترنت', 'success');
    } catch {
      if (mounted.current) show('تعذّر تنزيل التلاوة. يرجى الاتصال بالإنترنت.', 'error');
    } finally {
      if (mounted.current) setProgress(null);
    }
  }, [reciter, surah, progress, show]);

  const remove = useCallback(async () => {
    if (!reciter || progress != null) return;
    try {
      await removeDownloadedAudio(reciter, surah);
      if (mounted.current) setIsDownloaded(false);
      if (mounted.current) show('تم حذف التلاوة المنزّلة', 'success');
    } catch {
      if (mounted.current) show('تعذّر حذف التلاوة', 'error');
    }
  }, [reciter, surah, progress, show]);

  const toggle = useCallback(() => {
    if (isDownloaded) {
      void remove();
      return;
    }
    void download();
  }, [isDownloaded, remove, download]);

  return { isDownloaded, checking, progress, download, remove, toggle };
}
