import type { DownloadedAudio } from './audioDownloadTypes';
import { buildSurahAudioUrl, reciterSupportsSurah, type ReciterInfo } from './reciters';

interface StoredDownload extends DownloadedAudio {
  blob: Blob;
}

const DATABASE_NAME = 'athar-audio-downloads';
const STORE_NAME = 'files';
const objectUrls = new Map<string, string>();

function downloadKey(reciter: ReciterInfo, surah: number): string {
  return `${reciter.id}-${reciter.moshafId}-${String(surah).padStart(3, '0')}`;
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Download storage failed'));
  });
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) {
        request.result.createObjectStore(STORE_NAME, { keyPath: 'key' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Download storage is unavailable'));
  });
}

async function readDownload(key: string): Promise<StoredDownload | undefined> {
  const database = await openDatabase();
  try {
    const transaction = database.transaction(STORE_NAME, 'readonly');
    return await requestResult(transaction.objectStore(STORE_NAME).get(key));
  } finally {
    database.close();
  }
}

async function writeDownload(download: StoredDownload): Promise<void> {
  const database = await openDatabase();
  try {
    const transaction = database.transaction(STORE_NAME, 'readwrite');
    transaction.objectStore(STORE_NAME).put(download);
    await new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error ?? new Error('Download save failed'));
      transaction.onabort = () => reject(transaction.error ?? new Error('Download save was cancelled'));
    });
  } finally {
    database.close();
  }
}

async function deleteDownload(key: string): Promise<void> {
  const database = await openDatabase();
  try {
    const transaction = database.transaction(STORE_NAME, 'readwrite');
    transaction.objectStore(STORE_NAME).delete(key);
    await new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error ?? new Error('Download deletion failed'));
    });
  } finally {
    database.close();
  }
}

function objectUrlFor(key: string, blob: Blob): string {
  const existing = objectUrls.get(key);
  if (existing) return existing;
  const uri = URL.createObjectURL(blob);
  objectUrls.set(key, uri);
  return uri;
}

async function readBlobWithProgress(
  response: Response,
  onProgress: (ratio: number) => void,
): Promise<Blob> {
  const total = Number(response.headers.get('content-length')) || 0;
  if (!response.body || !total) return response.blob();
  const reader = response.body.getReader();
  const chunks: BlobPart[] = [];
  let received = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.byteLength;
    onProgress(Math.min(1, received / total));
  }
  return new Blob(chunks, { type: response.headers.get('content-type') ?? 'audio/mpeg' });
}

export async function getDownloadedAudioUri(
  reciter: ReciterInfo,
  surah: number,
): Promise<string | null> {
  if (!reciterSupportsSurah(reciter, surah)) return null;
  const key = downloadKey(reciter, surah);
  const download = await readDownload(key);
  return download ? objectUrlFor(key, download.blob) : null;
}

export async function downloadAudioWithProgress(
  reciter: ReciterInfo,
  surah: number,
  onProgress: (ratio: number) => void = () => undefined,
): Promise<string> {
  const key = downloadKey(reciter, surah);
  const response = await fetch(buildSurahAudioUrl(reciter, surah), { cache: 'no-store' });
  if (!response.ok) throw new Error('Download failed');
  const blob = await readBlobWithProgress(response, onProgress);
  const download: StoredDownload = {
    key,
    reciter,
    surah,
    uri: '',
    size: blob.size,
    downloadedAt: new Date().toISOString(),
    blob,
  };
  await writeDownload(download);
  onProgress(1);
  return objectUrlFor(key, blob);
}

export async function removeDownloadedAudio(reciter: ReciterInfo, surah: number): Promise<void> {
  const key = downloadKey(reciter, surah);
  const uri = objectUrls.get(key);
  if (uri) URL.revokeObjectURL(uri);
  objectUrls.delete(key);
  await deleteDownload(key);
}

export async function listDownloadedAudio(): Promise<DownloadedAudio[]> {
  const database = await openDatabase();
  try {
    const transaction = database.transaction(STORE_NAME, 'readonly');
    const items = await requestResult(transaction.objectStore(STORE_NAME).getAll());
    return (items as StoredDownload[]).map(({ blob: _blob, ...item }) => item);
  } finally {
    database.close();
  }
}

export async function clearLegacyAudioCache(): Promise<void> {
  // Legacy browser audio caches are removed by the service worker activation.
}

export function releaseAudioUri(uri: string): void {
  for (const [key, objectUrl] of objectUrls) {
    if (objectUrl !== uri) continue;
    URL.revokeObjectURL(objectUrl);
    objectUrls.delete(key);
  }
}
