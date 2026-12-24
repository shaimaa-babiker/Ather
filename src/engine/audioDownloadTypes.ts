import type { ReciterInfo } from './reciters';

export interface DownloadedAudio {
  key: string;
  reciter: ReciterInfo;
  surah: number;
  uri: string;
  size: number;
  downloadedAt: string;
}
