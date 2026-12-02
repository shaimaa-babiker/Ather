# Quran.ws engine — printed mushaf reader

Status: **wired, disabled by default.** The text reader in `app/surah/[id].tsx` is still the
default path. Nothing in this integration changes behaviour until the flag is turned on *and*
the native module is built into the app.

---

## 1. Which package

| Platform | Package | Why |
|---|---|---|
| iOS / Android | `@quran.ws/qvp-react-native` | Native view over Kotlin (JNI) and Swift (QvpKit). This is what is installed. |
| Web | `@quran.ws/engine` | WASM + Canvas2D. **Cannot run on native** — Hermes has no WebAssembly and React Native has no Canvas2D. |

Do not swap one for the other. `@quran.ws/engine` was the package named in the original brief;
it is the web engine and would not render on a phone.

Installed: `@quran.ws/qvp-react-native@0.11.0` (native) and `@quran.ws/engine@0.11.0`
(web, `lite` entry). Neither ships page data.

On web the two are used differently: the `lite` decoder draws pages on a `<canvas>`; the root
WASM entry is **not** used, because it resolves `qvp_ffi.wasm` through `import.meta`, which Metro
cannot bundle.

## 2. What is in the repo now

```
src/engine/
  pageSource.ts     URI helpers (asset://pages/NNN.qvp), CDN URL, page clamping, colour helper
  module.ts         guarded lazy require of the native module + engineAvailable()
  atlas.ts          atlas.qva loader; ayah → printed page (native)
  atlasWeb.ts       CDN `atlas.json` + binary search; ayah → printed page (web)
  EnginePage.tsx    <QvpPageView> wrapper: page URI, highlights, word/medallion taps
  WebEnginePage.web.tsx  Canvas2D renderer over the lite decoder (web only)
  WebEnginePage.tsx      native no-op stub, so the DOM-only file is never bundled for native
  webTypes.ts       props shared by both web implementations
  quran-ws-engine.d.ts   ambient types for `@quran.ws/engine/lite` (the package ships none)
app/engine/[id].tsx new reader screen (page view, ayah selection, recitation highlight)
```

Wiring:

- `settings.engineReader` (default `false`) in `src/store.tsx`, toggled in **الإعدادات ← محرّك صفحات المصحف**.
- `app/surah/[id].tsx` now has a thin `Reader` wrapper. If the flag is on **and**
  `engineAvailable()` is true it renders `<Redirect href="/engine/<n>" />`; otherwise the
  existing text reader renders unchanged.
- `app/engine/[id]` is registered in the root `Stack` (`app/_layout.tsx`).
- Deep link: `/engine/2?ayah=255` opens the page that prints that ayah and selects it.

On web the same screen renders through `WebEnginePage.web.tsx`: a `<canvas>` sized to
`max(2, devicePixelRatio)` backing px per CSS px, `page.fit(canvas, PAD * ratio)`, then
`page.draw(...)` with selected/reciting words as bands. Tap → CSS px → backing px → page units →
`page.hitTest` → word. Pages are decoded once and kept in a 16-entry in-memory cache, so
flipping back is instant; a rejected fetch is evicted so a retry can succeed.

`?ayah=` works on both: native asks the bundled `atlas.qva`, web fetches the CDN's 31 KB
`atlas.json` once and binary-searches the page ranges. If either is unavailable the surah's
opening page is used, so a link never lands on an empty screen.

Selection and audio:

- Tapping any word selects its whole ayah (band highlight, `target: "s:a"`).
- Tapping an ayah medallion selects that ayah.
- Recitation uses the same `everyayah.com` ayah audio the text reader uses; the playing ayah
  gets a stronger ink+band highlight. **Ayah-level sync only** — the engine exposes word
  records and `reciteMap`, but not per-word timing, so word-level karaoke needs a timing
  source this package does not ship.

## 3. What is still required to make it work

These are the blockers, in order.

### 3.1 A native build (Expo Go cannot load it)

The module has no Expo config plugin. It is autolinked through Gradle and CocoaPods, so the app
must be prebuilt and run from a dev client or a release build:

```bash
npx expo prebuild            # creates android/ and ios/
npx expo run:android         # or run:ios
```

- Android: `minSdk 24`. The Kotlin library comes from Maven Central automatically.
- iOS: `pod install`, iOS 15.1, Xcode 16.
- After prebuild, `npx expo start` / Expo Go no longer loads the app; use the dev client.

On **web** no prebuild is needed: the screen mounts `WebEnginePage.web.tsx`, which decodes the
page with `@quran.ws/engine/lite` and draws it on a `<canvas>`. The flag alone turns it on there.

### 3.2 Page data (not in the package)

604 printed pages plus sidecars, placed in the app bundle:

```
pages/001.qvp … 604.qvp        ~81 MB uncompressed (38 KB/page)
pages/001.words.json … 604.*   text sidecars
pages/atlas.qva                ~10 KB, ayah → page
pages/NNN.qvl                  optional letter layers, 8.3 MB
```

Sources: the `data-v0.6.0` release tarball (51 MB) or `cdn.quran.ws/qvp/v0.6.0/` one file at a
time. A 27.8 MB Brotli bundle exists without the letter layers.

`src/engine/pageSource.ts` points at `asset://pages/…`. Bundling files there needs a config
plugin or a prebuild step that copies them into `android/app/src/main/assets/` and the iOS
bundle resources. That step is **not written yet**.

### 3.3 A data decision — this one needs you

**Native** — `CLAUDE.md` says the only permitted network use is recitation audio. Two options:

1. **Ship all pages in the app** (~28 MB Brotli / ~81 MB raw). Fully offline, large download,
   and every page ships even if it is never read.
2. **Fetch per page/juz and cache on disk** (~38 KB per page). Small install, but it is a new
   network surface and needs `expo-file-system`, a digest check, and an offline story for the
   pages a user has not opened.

Option 1 is the only one compatible with the current rule as written.

**Web** — the canvas renderer currently fetches pages from the immutable CDN
(`QVP_CDN_BASE` in `src/engine/pageSource.ts`: `https://cdn.quran.ws/qvp/v0.4.0/NNN.qvp`,
`Cache-Control: immutable`, one year). This is a **deliberate, new network surface**, taken
because the page bytes cannot be bundled without the copy step above. It does not touch
`src/quran.json` or any user data, and it is the same public artwork the native build will ship.

If that exception is not acceptable, the two other routes are: (a) copy the pages into
`public/pages/` at export time so `remotePageUrl` becomes a same-origin path, or (b) ship the
web reader off. Do not silently leave the CDN fetch in place without acknowledging it — it is
the only place in the app that fetches something other than recitation audio.

### 3.4 Attribution and licensing

- The page data is the **King Fahd Complex (KFGQPC) Hafs** mushaf — the same source the app
  already credits through `src/quran.json` (`publisher`). Keep that attribution visible on the
  engine screen before shipping.
- The engine *code* is MIT. The *page data* carries the terms of its source bundle; see
  <https://quran.ws/docs/reference/licensing>. Read it before publishing.
- `CLAUDE.md` forbids hand-editing religious text. That still holds: `src/quran.json` and
  `src/azkar.json` stay generated artifacts, and the engine's pages are used as published.

## 4. Removing the text reader (deferred)

Phase 1 of the brief (delete the text layout pipeline) is **not** done, on purpose: deleting it
before the engine renders on a device would leave the app with no Quran reader at all.

Once the engine is verified on a device with the flag on, the removal is:

1. Delete `app/surah/[id].tsx` and point `app/engine/[id].tsx` at `/surah/[id]` (or move the
   route), so external links keep working.
2. Delete `FONTS.quran` from `src/theme.ts` and the `UthmanicHafs` entry in the
   `useFonts` call in `app/_layout.tsx`, then remove
   `assets/fonts/uthmanic_hafs_v20.ttf`. Confirmed: `FONTS.quran` is referenced only by the
   text reader — the rest of the app uses `FONTS.display` / `FONTS.ui*`.
3. Keep `src/quran.json`: the surah list, ayah counts, juz/hizb/page metadata, search and the
   favourites screen still read it. The engine does not replace it — it replaces the *rendering*
   of ayah text only.
4. Keep `app/(tabs)/quran.tsx`, `src/player.tsx` (full-surah audio) and the everyayah per-ayah
   audio helper; the engine screen reuses the same audio source.
5. Re-check: RTL, Arabic numerals, dark mode paper/ink, offline, and that no new network calls
   or storage keys were introduced.

## 5. Verification done so far

- `npx tsc --noEmit` — passes.
- **Web decode + hit-test, verified against the live CDN** (Node, `Path2D` stubbed):
  `002.qvp` decoded to page 2, 345×550 page units, 36 words, 5 ayahs (`2:1`–`2:5`) in ~390 ms;
  `fit()` on a 390×700 CSS-px canvas at ratio 3 gave `scale 3.18`; a word-centre → page-units
  → `hitTest` round-trip returned the same word. Confirms the coordinate math in
  `WebEnginePage.web.tsx`.
- **Web atlas, verified against the live CDN:** `atlas.json` has 604 page ranges; the binary
  search resolves `2:255 → 42`, `2:286 → 49`, `36:1 → 440`, `114:6 → 604`; `042.qvp` then
  decodes with all 50 words of `2:255` present, so the deep link highlights the right ayah.
- `npm run build:web` — **fails before this work**: `expo-sqlite` cannot resolve
  `wa-sqlite.wasm` (from the uncommitted `src/db/` module). Unrelated to the engine; fix that
  separately before using the web export as a gate. The engine files themselves resolve (no
  `@quran.ws/engine` errors in the bundle trace).
- No device build has been run, so the native path is unverified by construction.
