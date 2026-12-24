import { NativeModules, Platform } from 'react-native';
import { ENGINE_SUPPORTED } from './pageSource';

/**
 * Lazily load the native engine module.
 *
 * `@quran.ws/qvp-react-native` calls `requireNativeComponent('QvpPageView')` at import time, and
 * `react-native-web` has no such export — importing it on web would throw while the bundle is
 * evaluated. So the require is deferred and guarded: on web (or when the native module is absent,
 * e.g. Expo Go without a prebuild) this resolves to `null` and the caller falls back.
 */

type EngineModule = typeof import('@quran.ws/qvp-react-native');

let cached: EngineModule | null | undefined;

export function engineModule(): EngineModule | null {
  if (cached !== undefined) return cached;
  if (!ENGINE_SUPPORTED) {
    cached = null;
    return cached;
  }
  try {
    cached = require('@quran.ws/qvp-react-native') as EngineModule;
  } catch {
    cached = null;
  }
  return cached;
}

/**
 * True when a reader can actually be mounted on this platform.
 *
 * Web always can: the lite decoder needs no native module. On iOS/Android the JS module must
 * have loaded *and* its native side must be linked (i.e. the app was prebuilt).
 */
export const engineAvailable = (): boolean => {
  if (Platform.OS === 'web') return true;
  return engineModule() != null && NativeModules?.QvpModule != null;
};
