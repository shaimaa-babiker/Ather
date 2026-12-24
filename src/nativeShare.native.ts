/**
 * Native implementation – uses expo-sharing (available in Expo Go & dev builds).
 * Metro resolves .native.ts for iOS/Android automatically.
 */
import * as Sharing from 'expo-sharing';

export async function isShareAvailable(): Promise<boolean> {
  return Sharing.isAvailableAsync();
}

export async function shareFile(uri: string, mimeType: string, title: string): Promise<void> {
  await Sharing.shareAsync(uri, { mimeType, dialogTitle: title });
}
