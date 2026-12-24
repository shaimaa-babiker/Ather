import * as FileSystem from 'expo-file-system/legacy';
import type { DownloadedAudio } from './audioDownloadTypes';
import { buildSurahAudioUrl, reciterSupportsSurah, type ReciterInfo } from './reciters';

const DOWNLOAD_DIR = `${FileSystem.documentDirectory ?? ''}recitation-downloads/`;
const MANIFEST_FILE = `${DOWNLOAD_DIR}manifest.json`;
const LEGACY_CACHE_DIR = `${FileSystem.cacheDirectory ?? ''}recitation/`;
const inflight = new Map<string, Promise<string>>();

function downloadKey(reciter: ReciterInfo, surah: number): string {
  return `${reciter.id}-${reciter.moshafId}-${String(surah).padStart(3, '0')}`;
}

function downloadPath(reciter: ReciterInfo, surah: number): string {
  return `${DOWNLOAD_DIR}${downloadKey(reciter, surah)}.mp3`;
}

async function ensureDirectory(): Promise<void> {
  if (!DOWNLOAD_DIR) throw new Error('Persistent storage is unavailable');
  const info = await FileSystem.getInfoAsync(DOWNLOAD_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(DOWNLOAD_DIR, { intermediates: true });
  }
}

async function readManifest(): Promise<DownloadedAudio[]> {
  const info = await FileSystem.getInfoAsync(MANIFEST_FILE);
  if (!info.exists) return [];
  const parsed: unknown = JSON.parse(await FileSystem.readAsStringAsync(MANIFEST_FILE));
  return Array.isArray(parsed) ? (parsed as DownloadedAudio[]) : [];
}

async function writeManifest(items: DownloadedAudio[]): Promise<void> {
  const temporary = `${MANIFEST_FILE}.tmp`;
  await FileSystem.writeAsStringAsync(temporary, JSON.stringify(items));
  await FileSystem.deleteAsync(MANIFEST_FILE, { idempotent: true });
  await FileSystem.moveAsync({ from: temporary, to: MANIFEST_FILE });
}

async function downloadFile(
  reciter: ReciterInfo,
  surah: number,
  onProgress: (ratio: number) => void,
): Promise<number> {
  await ensureDirectory();
  const destination = downloadPath(reciter, surah);
  const temporary = `${destination}.part`;
  const url = buildSurahAudioUrl(reciter, surah);
  const task = FileSystem.createDownloadResumable(url, temporary, {}, (data) => {
    if (data.totalBytesExpectedToWrite > 0) {
      onProgress(Math.min(1, data.totalBytesWritten / data.totalBytesExpectedToWrite));
    }
  });
  const result = await task.downloadAsync();
  if (!result || result.status !== 200) throw new Error('Download failed');
  await FileSystem.deleteAsync(destination, { idempotent: true });
  await FileSystem.moveAsync({ from: temporary, to: destination });
  onProgress(1);
  return Number(result.headers['content-length']) || 0;
}

async function recordDownload(
  reciter: ReciterInfo,
  surah: number,
  size: number,
): Promise<void> {
  const key = downloadKey(reciter, surah);
  const entry: DownloadedAudio = {
    key,
    reciter,
    surah,
    uri: downloadPath(reciter, surah),
    size,
    downloadedAt: new Date().toISOString(),
  };
  const items = await readManifest();
  await writeManifest([...items.filter((item) => item.key !== key), entry]);
}

async function createDownload(
  reciter: ReciterInfo,
  surah: number,
  onProgress: (ratio: number) => void,
): Promise<string> {
  const destination = downloadPath(reciter, surah);
  const temporary = `${destination}.part`;
  try {
    const size = await downloadFile(reciter, surah, onProgress);
    await recordDownload(reciter, surah, size);
    return destination;
  } catch (error) {
    await FileSystem.deleteAsync(temporary, { idempotent: true }).catch(() => undefined);
    throw error;
  }
}

export async function getDownloadedAudioUri(
  reciter: ReciterInfo,
  surah: number,
): Promise<string | null> {
  if (!reciterSupportsSurah(reciter, surah)) return null;
  const path = downloadPath(reciter, surah);
  const info = await FileSystem.getInfoAsync(path);
  return info.exists ? path : null;
}

export function downloadAudioWithProgress(
  reciter: ReciterInfo,
  surah: number,
  onProgress: (ratio: number) => void = () => undefined,
): Promise<string> {
  const key = downloadKey(reciter, surah);
  const existing = inflight.get(key);
  if (existing) return existing;
  const request = createDownload(reciter, surah, onProgress).finally(() => inflight.delete(key));
  inflight.set(key, request);
  return request;
}

export async function removeDownloadedAudio(reciter: ReciterInfo, surah: number): Promise<void> {
  const key = downloadKey(reciter, surah);
  await FileSystem.deleteAsync(downloadPath(reciter, surah), { idempotent: true });
  const items = await readManifest();
  await writeManifest(items.filter((item) => item.key !== key));
}

export async function listDownloadedAudio(): Promise<DownloadedAudio[]> {
  return readManifest();
}

export async function clearLegacyAudioCache(): Promise<void> {
  const info = await FileSystem.getInfoAsync(LEGACY_CACHE_DIR);
  if (info.exists) await FileSystem.deleteAsync(LEGACY_CACHE_DIR, { idempotent: true });
}

export function releaseAudioUri(_uri: string): void {
  // Native file URIs remain managed by explicit downloads and deletion.
}
