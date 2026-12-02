/**
 * Web fallback – expo-sharing has no web support.
 * Metro/webpack resolves this file for web builds.
 */
export async function isShareAvailable(): Promise<boolean> {
  return false;
}

export async function shareFile(
  _uri: string,
  _mimeType: string,
  _title: string,
): Promise<void> {
  // No-op on web; callers should fall back to text sharing.
}
