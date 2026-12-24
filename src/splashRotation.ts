export const SPLASH_IMAGE_INDEX_KEY = 'athar:splash-image-index';

export function nextSplashIndex(storedIndex: string | null, imageCount: number): number {
  if (storedIndex === null) return 0;
  const previousIndex = Number(storedIndex);
  if (!Number.isSafeInteger(previousIndex) || previousIndex < 0) return 0;
  return (previousIndex + 1) % imageCount;
}
