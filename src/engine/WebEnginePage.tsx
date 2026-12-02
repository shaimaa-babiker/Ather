import type { WebEnginePageProps } from './webTypes';

/**
 * Native stub for the web canvas reader.
 *
 * Metro resolves `./WebEnginePage` to `WebEnginePage.web.tsx` on web and to this file everywhere
 * else. The engine screen only mounts it when `Platform.OS === 'web'`, so this never renders —
 * it exists so the module graph stays platform-safe (the web file imports the DOM-only lite
 * decoder and must never be bundled for iOS/Android).
 */
export function WebEnginePage(_props: WebEnginePageProps) {
  return null;
}
