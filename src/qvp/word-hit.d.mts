export interface QvpWordHit {
  word: number;
  isExact: boolean;
}
export function getExactWordIndex(hit: QvpWordHit | null | undefined): number | null;
