import { engineModule } from './module';
import { atlasUri } from './pageSource';

/**
 * Ayah → printed page, via `atlas.qva` (10 KB, ships with the page data).
 *
 * The atlas is the only reliable source for this: `src/quran.json` carries the page a *surah*
 * starts on, but an ayah can sit on any page of a long surah. When the atlas is missing we fall
 * back to the surah's opening page, which is always a page of that surah.
 */

interface AtlasLike {
  pageOf(surah: number, ayah: number): Promise<number>;
  pageOfSurah(surah: number): Promise<number>;
  free(): void;
}

let atlasPromise: Promise<AtlasLike | null> | null = null;

export function loadAtlas(): Promise<AtlasLike | null> {
  if (atlasPromise) return atlasPromise;
  atlasPromise = (async () => {
    const mod = engineModule();
    if (!mod) return null;
    try {
      return (await mod.QvpAtlas.load(atlasUri())) as unknown as AtlasLike;
    } catch {
      return null;
    }
  })();
  return atlasPromise;
}

/** The page that prints `surah:ayah`, or `fallback` when the atlas is unavailable. */
export async function pageOfAyah(surah: number, ayah: number, fallback: number): Promise<number> {
  const atlas = await loadAtlas();
  if (!atlas) return fallback;
  try {
    const page = await atlas.pageOf(surah, ayah);
    return page > 0 ? page : fallback;
  } catch {
    return fallback;
  }
}

/** The opening page of `surah` from quran.ws `atlas.qva`, or `fallback` when unavailable. */
export async function pageOfSurah(surah: number, fallback: number): Promise<number> {
  const atlas = await loadAtlas();
  if (!atlas) return fallback;
  try {
    const page = await atlas.pageOfSurah(surah);
    return page > 0 ? page : fallback;
  } catch {
    return fallback;
  }
}
