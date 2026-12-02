import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { QvpLitePage, decodeGeometry, type LitePage } from '@quran.ws/engine/lite';
import { FONTS } from '../theme';
import { remotePageUrl } from './pageSource';
import { buildLuxurySurahHeaderSvg, surahHeaderStyle } from './surahHeaderFrame';
import type { WebEnginePageProps } from './webTypes';

/**
 * Web renderer: printed muṣḥaf pages drawn on a `<canvas>` with the QVP **lite** decoder.
 *
 * Why lite: the root `@quran.ws/engine` entry instantiates `qvp_ffi.wasm` and resolves its URL
 * through `import.meta`, neither of which survives Metro. `@quran.ws/engine/lite` is
 * dependency-free, decodes the same `NNN.qvp` files and gives us page drawing, word bands and
 * box hit-testing — enough for page rendering, ayah selection and recitation highlighting.
 *
 * The page bytes come from the immutable CDN (`QVP_CDN_BASE`), so a printed page never changes
 * under a reader. Switching to bundled pages means changing only `remotePageUrl`.
 */

/** Air around the page, in CSS px. */
const PAD = 12;
/** Native QVP swipe thresholds: sideways dominance, distance, and speed in CSS px. */
const SWIPE_AXIS_RATIO = 1.5;
const SWIPE_DISTANCE = 40;
const SWIPE_VELOCITY = 500;
/** The docs' floor is 2 backing px per CSS px; above that, supersampling softens strokes. */
const MIN_RATIO = 2;
const MAX_RATIO = 3;
/** Pages kept decoded in memory, so flipping back and forth is instant. */
const CACHE_LIMIT = 16;

/** QVP decoration kind for the surah-name banner (0 = ayah mark, 2 = basmalah). */
const SURAH_HEADER_DECORATION = 1;
/** QVP path kind for the ornamental rosette/shape around each ayah number. */
const AYAH_MARK_ORNAMENT_KIND = 3;
/** The banner spans the justified text block, ~95% of the page width in the mumtaza muṣḥaf. */
const BANNER_WIDTH_FRACTION = 0.95;

type HeaderBox = [number, number, number, number];
interface HeaderDecoration {
  box: HeaderBox;
  surah: number;
}

interface AyahMarkPath {
  path: Path2D;
  rule: CanvasFillRule;
}

/** A decoded page plus its printed surah-name headings and ayah-mark ornament paths, in page units. */
interface CachedPage {
  page: LitePage;
  headers: HeaderDecoration[];
  ayahMarkPaths: AyahMarkPath[];
}

function buildPath2D(ops: Uint8Array, pts: Float32Array): Path2D {
  const path = new Path2D();
  let point = 0;
  for (const op of ops) {
    switch (op) {
      case 0: path.moveTo(pts[point++], pts[point++]); break;
      case 1: path.lineTo(pts[point++], pts[point++]); break;
      case 2: path.quadraticCurveTo(pts[point++], pts[point++], pts[point++], pts[point++]); break;
      case 3: path.bezierCurveTo(pts[point++], pts[point++], pts[point++], pts[point++], pts[point++], pts[point++]); break;
      case 4: path.closePath(); break;
    }
  }
  return path;
}

const cache = new Map<number, Promise<CachedPage>>();

function getPage(pageNo: number): Promise<CachedPage> {
  const hit = cache.get(pageNo);
  if (hit) return hit;
  const req = fetch(remotePageUrl(pageNo))
    .then((res) => {
      if (!res.ok) {
        if (res.headers.get('X-Athar-Offline')) {
          const e = new Error('offline') as Error & { offline?: boolean };
          e.offline = true;
          throw e;
        }
        throw new Error(`Could not load QVP page: HTTP ${res.status}`);
      }
      return res.arrayBuffer();
    })
    .then((buf) => {
      // One parse: the geometry gives the header box, the drawable page wraps the same records.
      const geo = decodeGeometry(buf);
      const headers = geo.decorations
        .filter((d) => d.decoration === SURAH_HEADER_DECORATION && d.box)
        .map((d) => ({ box: d.box as HeaderBox, surah: d.surah }));
      const rawPaths = (geo as unknown as { paths?: Array<{ kind?: number; ops: Uint8Array; pts: Float32Array; rule?: CanvasFillRule }> }).paths ?? [];
      const ayahMarkPaths = typeof Path2D !== 'undefined'
        ? rawPaths
          .filter((p) => p.kind === AYAH_MARK_ORNAMENT_KIND)
          .map((p) => ({ path: buildPath2D(p.ops, p.pts), rule: p.rule ?? 'nonzero' }))
        : [];
      return { page: new QvpLitePage(geo), headers, ayahMarkPaths };
    })
    .catch((err) => {
      cache.delete(pageNo); // never keep a rejected page
      throw err;
    });
  cache.set(pageNo, req);
  if (cache.size > CACHE_LIMIT) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  return req;
}

/* The ornamental surah banner, vendored locally (see surahHeaderFrame.ts). Rendered through the
 * browser's SVG engine — which honours the ornament's <use> symmetry — then drawn as an image
 * behind the page ink. Only the outline is drawn, in the page ink, with a transparent name slot;
 * this matches the native line-art dress and re-tints with the reader theme. */
const frameCache = new Map<string, Promise<HTMLImageElement>>();

function loadFrameImage(svg: string): Promise<HTMLImageElement> {
  const hit = frameCache.get(svg);
  if (hit) return hit;
  const req = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => {
      frameCache.delete(svg);
      reject(new Error('Surah header ornament failed to load'));
    };
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
  frameCache.set(svg, req);
  return req;
}

/** Theme-tinted luxury Islamic surah banner matching the reader's selected paper palette. */
function frameSvgFor(
  ornamentColor: string,
  frameFill: string,
  frameHairline: string,
  paper: string,
): string {
  return buildLuxurySurahHeaderSvg({
    border: ornamentColor,
    fill: frameFill,
    hairline: frameHairline,
    paper,
  });
}

function pixelRatio(): number {
  if (typeof window === 'undefined') return MIN_RATIO;
  return Math.max(MIN_RATIO, Math.min(MAX_RATIO, window.devicePixelRatio || 1));
}

/** Indices of the words that print `surah:ayah` on this page. */
function wordsOfAyah(page: LitePage, surah: number, ayah: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < page.words.length; i++) {
    const w = page.words[i];
    if (w.surah === surah && w.ayah === ayah) out.push(i);
  }
  return out;
}

/** Hit-test page coordinates using `hitTestExact` when present, or exact box containment. */
function hitTestExact(page: LitePage, x: number, y: number) {
  const fn = (page as unknown as { hitTestExact?: (px: number, py: number) => ReturnType<LitePage['hitTest']> }).hitTestExact;
  return typeof fn === 'function' ? fn.call(page, x, y) : page.hitTest(x, y);
}

export function WebEnginePage(props: WebEnginePageProps) {
  const { page: pageNo, surah, selectedAyah, playingAyah, playingWord, ink, paper, ornamentColor, frameFill, frameHairline, band, selectInk, accent, headerStyle, scrollDirection } = props;
  const style = surahHeaderStyle(headerStyle);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pageRef = useRef<LitePage | null>(null);
  const headerRef = useRef<HeaderDecoration[]>([]);
  const ayahMarkRef = useRef<AyahMarkPath[]>([]);
  const swipeRef = useRef<{ id: number; x: number; y: number; at: number } | null>(null);
  const suppressClickRef = useRef(false);
  const [frame, setFrame] = useState<HTMLImageElement | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [message, setMessage] = useState('');
  const [offline, setOffline] = useState(false);
  const [retry, setRetry] = useState(0);

  // Keep callbacks out of the effect dependencies so a re-render never reloads the page.
  const tapRef = useRef(props.onWordTap);
  const headerTapRef = useRef(props.onSurahHeaderTap);
  const onSwipeRef = useRef(props.onSwipe);
  const directionRef = useRef(scrollDirection);
  const loadRef = useRef(props.onPageLoad);
  const errorRef = useRef(props.onError);
  tapRef.current = props.onWordTap;
  headerTapRef.current = props.onSurahHeaderTap;
  onSwipeRef.current = props.onSwipe;
  directionRef.current = scrollDirection;
  loadRef.current = props.onPageLoad;
  errorRef.current = props.onError;

  /* ── Load the ornamental banner (per theme; cached across pages) ────── */
  const frameSvg = frameSvgFor(
    ornamentColor || ink,
    frameFill || paper,
    frameHairline || ornamentColor || ink,
    paper,
  );
  useEffect(() => {
    let alive = true;
    loadFrameImage(frameSvg)
      .then((img) => {
        if (alive) setFrame(img);
      })
      .catch(() => {
        /* The banner is decorative; the page still reads without it. */
      });
    return () => {
      alive = false;
    };
  }, [frameSvg]);

  /* ── Load the page ──────────────────────────────────────────────────── */
  useEffect(() => {
    let alive = true;
    pageRef.current = null;
    headerRef.current = [];
    ayahMarkRef.current = [];
    setStatus('loading');
    setMessage('');
    setOffline(false);
    getPage(pageNo)
      .then(({ page: p, headers, ayahMarkPaths }) => {
        if (!alive) return;
        pageRef.current = p;
        headerRef.current = headers;
        ayahMarkRef.current = ayahMarkPaths;
        setStatus('ready');
        const firstWord = p.words[0];
        loadRef.current({
          page: p.number || pageNo,
          firstSurah: firstWord?.surah,
          firstAyah: firstWord?.ayah,
        });
      })
      .catch((err: unknown) => {
        if (!alive) return;
        const msg = err instanceof Error ? err.message : String(err);
        const isOffline =
          (err as { offline?: boolean })?.offline === true ||
          (typeof navigator !== 'undefined' && navigator.onLine === false);
        setOffline(isOffline);
        setStatus('error');
        setMessage(msg);
        errorRef.current(msg);
      });
    return () => {
      alive = false;
    };
  }, [pageNo, retry]);

  /* ── Draw ───────────────────────────────────────────────────────────── */
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const page = pageRef.current;
    if (!canvas || !page) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;

    // At least two backing pixels per CSS pixel, then the device ratio, capped.
    const ratio = pixelRatio();
    const width = Math.max(1, Math.round(rect.width * ratio));
    const height = Math.max(1, Math.round(rect.height * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, width, height);

    const fit = page.fit(canvas, PAD * ratio);
    const selected = selectedAyah != null ? wordsOfAyah(page, surah, selectedAyah) : [];
    const playing = playingAyah != null ? wordsOfAyah(page, surah, playingAyah) : [];

    // Ornamental surah banners, behind the ink: sized to the text block, centred on each name box.
    if (frame) {
      for (const { box } of headerRef.current) {
        const [hx0, hy0, hx1, hy1] = box;
        const bannerW = page.width * BANNER_WIDTH_FRACTION;
        const bannerH = bannerW / style.aspect;
        const bx = (hx0 + hx1) / 2 - bannerW / 2;
        const by = (hy0 + hy1) / 2 - bannerH / 2;
        ctx.drawImage(frame, fit.x + bx * fit.scale, fit.y + by * fit.scale, bannerW * fit.scale, bannerH * fit.scale);
      }
    }

    // Band the selected ayah under its ink so the selection reads at a glance.
    page.draw(ctx, { ...fit, ink, highlight: selected, band });

    // Colour the ornamental shapes around each ayah number with the selected theme colour,
    // leaving the ayah numeral itself in `ink` (black in day mode, light in night mode).
    if (ornamentColor && ayahMarkRef.current.length > 0) {
      ctx.save();
      ctx.setTransform(fit.scale, 0, 0, fit.scale, fit.x, fit.y);
      ctx.fillStyle = ornamentColor;
      for (const { path, rule } of ayahMarkRef.current) {
        ctx.fill(path, rule);
      }
      ctx.restore();
    }

    // Highlight only the words of the selected ayah via the engine's ink option.
    if (selected.length > 0) page.drawWords(ctx, selected, { ...fit, ink: selectInk || accent });

    // Highlight the recited ayah (and active word, if available) via the engine's ink option.
    if (playing.length > 0) page.drawWords(ctx, playing, { ...fit, ink: accent });
    if (playingAyah != null && playingWord != null) {
      const activeIdx = page.words.findIndex(
        (w) => w.surah === surah && w.ayah === playingAyah && w.word === playingWord,
      );
      if (activeIdx >= 0) page.drawWords(ctx, [activeIdx], { ...fit, ink: accent });
    }
  }, [surah, selectedAyah, playingAyah, playingWord, ink, paper, ornamentColor, band, selectInk, accent, frame, style]);

  useEffect(() => {
    if (status === 'ready') draw();
  }, [status, draw]);

  // Canvas backing size follows the CSS box; redraw whenever it changes.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let frame = 0;
    const schedule = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        draw();
      });
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(canvas);
    window.addEventListener('resize', schedule);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', schedule);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [draw]);

  /* ── RTL swipe and tap → page turn / word ───────────────────────────── */
  const onPointerDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
    swipeRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp };
    e.currentTarget.setPointerCapture(e.pointerId);
  }, []);

  const onPointerUp = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const start = swipeRef.current;
    swipeRef.current = null;
    if (!start || start.id !== e.pointerId) return;

    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const vertical = directionRef.current === 'vertical';
    const primary = vertical ? dy : dx;
    const secondary = vertical ? dx : dy;
    const elapsed = Math.max(1, e.timeStamp - start.at);
    const speed = (Math.abs(primary) * 1000) / elapsed;
    if (Math.abs(primary) < Math.abs(secondary) * SWIPE_AXIS_RATIO) return;
    if (Math.abs(primary) < SWIPE_DISTANCE && speed < SWIPE_VELOCITY) return;

    suppressClickRef.current = true;
    window.setTimeout(() => {
      suppressClickRef.current = false;
    }, 250);
    onSwipeRef.current(primary < 0 ? 1 : -1);
  }, []);

  const onPointerCancel = useCallback(() => {
    swipeRef.current = null;
  }, []);

  const onClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (suppressClickRef.current) return;
    const canvas = canvasRef.current;
    const page = pageRef.current;
    if (!canvas || !page) return;

    const rect = canvas.getBoundingClientRect();
    const ratio = pixelRatio();
    const backingX = (e.clientX - rect.left) * ratio;
    const backingY = (e.clientY - rect.top) * ratio;
    const fit = page.fit(canvas, PAD * ratio);
    const x = (backingX - fit.x) / fit.scale;
    const y = (backingY - fit.y) / fit.scale;
    const header = headerRef.current.find(({ box }) =>
      x >= box[0] - 8 && x <= box[2] + 8 && y >= box[1] - 8 && y <= box[3] + 8,
    );
    if (header) {
      headerTapRef.current?.(header.surah);
      return;
    }
    const word = hitTestExact(page, x, y);
    if (word) tapRef.current(word);
  }, []);

  return (
    <View style={{ flex: 1, position: 'relative' }}>
      <canvas
        ref={canvasRef}
        onClick={onClick}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          display: 'block',
          cursor: 'pointer',
          touchAction: scrollDirection === 'vertical' ? 'pan-x' : 'pan-y',
        }}
      />

      {status === 'loading' ? (
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            backgroundColor: paper,
          }}
        >
          <ActivityIndicator size="small" color={accent} />
          <Text style={{ fontFamily: FONTS.uiMed, fontSize: 12, color: ink, opacity: 0.6 }}>جارٍ تحميل الصفحة…</Text>
        </View>
      ) : null}

      {status === 'error' ? (
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            alignItems: 'center',
            justifyContent: 'center',
            paddingHorizontal: 28,
            gap: 8,
            backgroundColor: paper,
          }}
        >
          <Text style={{ fontFamily: FONTS.uiBold, fontSize: 14, color: ink, textAlign: 'center' }}>
            {offline ? 'أنت غير متصل بالإنترنت' : 'تعذّر تحميل الصفحة'}
          </Text>
          <Text style={{ fontFamily: FONTS.ui, fontSize: 11.5, color: ink, opacity: 0.6, textAlign: 'center', lineHeight: 19 }}>
            {offline
              ? 'هذه الصفحة غير محفوظة للقراءة دون اتصال. افتحها مرة واحدة أثناء الاتصال لتُحفظ، ويبقى البحث في النص متاحًا دائمًا.'
              : message}
          </Text>
          <Pressable
            onPress={() => setRetry((r) => r + 1)}
            style={{ marginTop: 6, borderWidth: 1, borderColor: accent, borderRadius: 999, paddingHorizontal: 18, paddingVertical: 7 }}
          >
            <Text style={{ fontFamily: FONTS.uiMed, fontSize: 12, color: accent }}>إعادة المحاولة</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}
