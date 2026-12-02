import {
  getDownloadedAudioUri,
  releaseAudioUri,
} from './audioDownloads';
import { buildSurahAudioUrl, reciterSupportsSurah, type ReciterInfo } from './reciters';

export interface PlaybackSource {
  uri: string;
  isLocal: boolean;
}

let requestSequence = 0;

function freshRequestId(): string {
  requestSequence += 1;
  return `${Date.now()}-${requestSequence}`;
}

export async function resolvePlaybackSource(
  reciter: ReciterInfo,
  surah: number,
): Promise<PlaybackSource> {
  if (!reciterSupportsSurah(reciter, surah)) {
    throw new Error('This Surah is unavailable for the selected reciter');
  }
  let localUri: string | null = null;
  try {
    localUri = await getDownloadedAudioUri(reciter, surah);
  } catch {
    // A storage lookup failure must not prevent network streaming.
  }
  if (localUri) return { uri: localUri, isLocal: true };
  const requestId = freshRequestId();
  return { uri: buildSurahAudioUrl(reciter, surah, requestId), isLocal: false };
}

export function discardPlaybackSource(uri: string | null): void {
  if (uri) releaseAudioUri(uri);
}
