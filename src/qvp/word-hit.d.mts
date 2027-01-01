export interface QvpWordHit {
  word: number;
  isExact: boolean;
}

export interface QvpWordHitArea {
  word: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export function getExactWordIndex(hit: QvpWordHit | null | undefined): number | null;
export function getWordIndexAtPoint(
  areas: QvpWordHitArea[] | null | undefined,
  x: number,
  y: number
): number | null;

export type ShortTapAction = "ignore" | "toggleControls" | "toggleMemorizedWord";
export function getShortTapAction(input: {
  shortTapEnabled: boolean;
  memorizationActive: boolean;
  targetKind: "word" | "ayahMark";
}): ShortTapAction;
