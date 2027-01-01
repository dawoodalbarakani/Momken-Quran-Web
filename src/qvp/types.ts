export interface QvpView {
  scale: number;
  offsetX: number;
  offsetY: number;
}

export interface QvpLayout {
  scale: number;
  offsetX: number;
  offsetY: number;
  contentW: number;
  contentH: number;
  lineSpacing: number;
  fitScale: number;
  fitX: number;
  fitY: number;
  reflowed: boolean;
  rows: number;
}

export interface QvpLayoutSpec {
  viewportW: number;
  viewportH: number;
  padTop?: number;
  padBottom?: number;
  padLeft?: number;
  padRight?: number;
  lineSpacing?: number;
  fillHeight?: boolean;
  gridLines?: number;
}

export interface QvpHitAreaView {
  word: number;
  line: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  inkX0: number;
  inkY0: number;
  inkX1: number;
  inkY1: number;
}

export interface QvpHit {
  word: number;
  path: number;
  decoration: number;
  line: number;
  distance: number;
  isExact: boolean;
  wordKey?: string;
  ayahKey?: string;
}

export interface QvpHighlightStyle {
  mode?: "ink" | "band" | "both";
  height?: "lineSpacing" | "ink";
  ink?: string | number;
  band?: string | number;
  padX?: number;
  padY?: number;
  radius?: number;
  seam?: number;
  ms?: number;
  layer?: number;
}

export interface QvpTarget {
  target: number;
  a?: number;
  b?: number;
  c?: number;
  words?: number[];
}

export interface QvpSurahInfo {
  number: number;
  page: number;
  ayahCount: number;
  place: string;
  arabic: string;
  latin: string;
  english: string;
}

export interface QvpDivisionInfo {
  rubuAlHizb: number;
  surah: number;
  ayah: number;
  page: number;
  ayahKey: string;
}

export interface QvpSearchMatch {
  word: number;
  index: number;
  isLooseMatch: boolean;
  wordKey: string;
  text: string;
}

export interface QvpAtlas {
  free(): void;
  pageCount(): number;
  pageOf(surah: number, ayah: number): number | null;
  pageOfSurah(n: number): number | null;
  pageRange(page: number): { first: [number, number]; last: [number, number] } | null;
  surah(n: number): QvpSurahInfo | null;
  surahs(): QvpSurahInfo[];
  juz(n: number): QvpDivisionInfo | null;
  hizb(n: number): QvpDivisionInfo | null;
  rubuAlHizb(n: number): QvpDivisionInfo | null;
  juzOf(surah: number, ayah: number): number | null;
  searchSurahs(text: string): QvpSurahInfo[];
}

export interface QvpPage {
  readonly page: number;
  readonly width: number;
  readonly height: number;
  readonly nLines: number;
  readonly nAyahs: number;
  readonly nWords: number;
  readonly currentLayout: QvpLayout | null;
  free(): void;
  attachWords(sidecar: string | Uint8Array | Record<string, unknown>): number;
  hasForm(
    form: "rasm_uthmani" | "rasm_imlai" | "qpc" | "rasm" | "search"
  ): boolean;
  ayahKeys(): [number, number][];
  text(
    target?: QvpTarget | string,
    opts?: { form?: string; wordSep?: string; lineSep?: string }
  ): string;
  search(
    query: string,
    opts?: {
      form?: string;
      mode?: "includes" | "exact" | "prefix";
      normalize?: boolean;
      looseMatch?: boolean;
      limit?: number;
    }
  ): QvpSearchMatch[];
  wordKey(i: number): string;
  citation(words: number[]): string;
  layout(spec: QvpLayoutSpec): QvpLayout;
  surahs(): Array<{
    number: number;
    ayahCount: number;
    hasBanner: boolean;
    hasBasmalah: boolean;
    place: string;
    arabic: string;
    latin: string;
    english: string;
  }>;
  divisions(): Array<{
    division: string;
    line: number;
    number: number;
    surah: number;
    ayah: number;
    ayahIndex: number;
  }>;
  surahHeadersView(): Array<{
    decoration: number;
    surah: number;
    line: number;
    x0: number;
    y0: number;
    x1: number;
    y1: number;
    titleX0: number;
    titleY0: number;
    titleX1: number;
    titleY1: number;
  }>;
  ayahMarks(): Array<{
    decoration: number;
    surah: number;
    ayah: number;
    line: number;
    cx: number;
    cy: number;
    r: number;
    ornamentPath: number;
    numeralPath: number;
  }>;
  sajdahs(): Array<{
    decoration: number;
    surah: number;
    ayah: number;
    signPath: number;
  }>;
  wordLabel(i: number): string;
  theme(spec: {
    ink?: string | number;
    diacritics?: string | number;
    dots?: string | number;
    waqf?: string | number;
    sifr?: string | number;
    ayahMark?: string | number;
    numeral?: string | number;
    headers?: string | number;
    marks?: Record<string, string | number>;
    ms?: number;
  }): number;
  clearStyles(): void;
  setDefaultColor(color: string | number): void;
  viewToLayout(view: QvpView, vx: number, vy: number): { x: number; y: number };
  hitTest(x: number, y: number): QvpHit | null;
  hitTestView(
    viewX: number,
    viewY: number,
    options?: { maxDistance?: number; gapBias?: number; preferExact?: boolean }
  ): QvpHit | null;
  hitAreasView(gapBias?: number): QvpHitAreaView[];
  highlight(target: QvpTarget | string, style?: QvpHighlightStyle): number;
  removeHighlight(handle: number): boolean;
  clearHighlights(): void;
  mask(target: QvpTarget | string, mode?: "hide" | "block" | "blur"): void;
  maskOptions(opts: {
    blockColor?: string | number;
    padX?: number;
    padY?: number;
    radius?: number;
    reverse?: boolean;
  }): void;
  unmaskNext(n?: number): number;
  maskBack(n?: number): number;
  unmaskWord(i: number): boolean;
  maskWord(i: number): boolean;
  unmaskAll(): void;
  maskAll(): void;
  unmask(): void;
  maskHidden(): number[];
  tick(nowMs: number): boolean;
}

export interface QvpEngine {
  free(): void;
  version(): string;
  formatVersion(): number;
  strip(s: string): string;
  loadAtlas(bytes: Uint8Array): QvpAtlas;
  loadPage(bytes: Uint8Array): QvpPage;
  viewZoomAbout(
    view: QvpView,
    focalX: number,
    focalY: number,
    factor: number,
    opts?: { min?: number; max?: number }
  ): QvpView;
  viewPan(view: QvpView, dx: number, dy: number): QvpView;
  viewClamp(
    view: QvpView,
    contentW: number,
    contentH: number,
    viewportW: number,
    viewportH: number
  ): QvpView;
  swipePages(dx: number, dy: number, vx?: number, vy?: number): number;
}

export interface QvpCanvasRenderer {
  draw(page: QvpPage, view: QvpView, dpr: number): void;
}

export interface QvpGlobalNamespace {
  QvpEngine: {
    init(wasmBytes: ArrayBuffer | Uint8Array): Promise<QvpEngine>;
  };
  CanvasRenderer: new (canvas: HTMLCanvasElement) => QvpCanvasRenderer;
  T: {
    page(): QvpTarget;
    word(i: number): QvpTarget;
    words(ws: number[]): QvpTarget;
    ayah(s: number, a: number): QvpTarget;
    ayahRange(s: number, a: number, b: number): QvpTarget;
    line(n: number): QvpTarget;
    surah(s: number): QvpTarget;
    range(a: number, b: number): QvpTarget;
  };
  LAYER: {
    BASE: number;
    THEME: number;
    HIGHLIGHT: number;
    SELECTION: number;
    TOP: number;
  };
}
