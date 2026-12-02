/**
 * Ambient types for the dependency-free QVP lite decoder.
 *
 * The npm package ships `web/lite.mjs` without a `.d.ts`; these declarations cover the surface
 * we use. They mirror `node_modules/@quran.ws/engine/web/lite.mjs` at version 0.11.0.
 */
declare module '@quran.ws/engine/lite' {
  /** One decoded word. `box` is `[x0, y0, x1, y1]` in page units. */
  export interface LiteWord {
    surah: number;
    ayah: number;
    word: number;
    box: [number, number, number, number];
    firstPath: number;
    nPaths: number;
    text?: string;
    wordKey?: string;
    [key: string]: unknown;
  }

  /** The transform that fits a page into a canvas: page units → canvas backing px. */
  export interface LiteFit {
    scale: number;
    x: number;
    y: number;
  }

  export interface LiteDrawOptions {
    scale?: number;
    x?: number;
    y?: number;
    ink?: string;
    /** Word indices that get a `band` box under their ink. */
    highlight?: number[];
    band?: string;
  }

  export interface LitePage {
    width: number;
    height: number;
    number: number;
    words: LiteWord[];
    fit(canvas: HTMLCanvasElement, padding?: number): LiteFit;
    draw(ctx: CanvasRenderingContext2D, options?: LiteDrawOptions): void;
    drawWords(ctx: CanvasRenderingContext2D, wordIndices: number[], options?: LiteDrawOptions): void;
    drawDecorations(ctx: CanvasRenderingContext2D, options?: LiteDrawOptions): void;
    /** The first word whose box holds the point, in page units, or null. */
    hitTest(x: number, y: number): LiteWord | null;
  }

  export function loadPage(url: string, options?: RequestInit): Promise<LitePage>;
  /** One decoded ornament: `decoration` is 0 (ayah mark), 1 (surah header) or 2 (basmalah). */
  export interface LiteDecoration {
    index: number;
    firstPath: number;
    nPaths: number;
    decoration: number;
    surah: number;
    ayah: number;
    lineIndex: number;
    text?: string;
    box: [number, number, number, number];
  }

  /** Plain decoded records, before Path2D shapes are built. Feed straight to `QvpLitePage`. */
  export interface LiteGeometry {
    width: number;
    height: number;
    number: number;
    paths: unknown[];
    words: LiteWord[];
    lines: unknown[];
    ayahs: unknown[];
    decorations: LiteDecoration[];
  }

  export function decodePage(buffer: ArrayBuffer): LitePage;
  export function decodeGeometry(buffer: ArrayBuffer): LiteGeometry;
  export class QvpLitePage implements LitePage {
    constructor(geometry: LiteGeometry);
    width: number;
    height: number;
    number: number;
    words: LiteWord[];
    fit(canvas: HTMLCanvasElement, padding?: number): LiteFit;
    draw(ctx: CanvasRenderingContext2D, options?: LiteDrawOptions): void;
    drawWords(ctx: CanvasRenderingContext2D, wordIndices: number[], options?: LiteDrawOptions): void;
    drawDecorations(ctx: CanvasRenderingContext2D, options?: LiteDrawOptions): void;
    hitTest(x: number, y: number): LiteWord | null;
  }
}
