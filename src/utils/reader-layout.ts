/**
 * Keep the Mushaf canvas clear of the floating toolbar, but do not retain
 * that reserved space after the toolbar is dismissed and the running header
 * takes its place in normal document flow.
 */
export function getReaderPageTopPadding(
  viewportHeight: number,
  controlsVisible: boolean
): number {
  if (!controlsVisible) return 0;
  return viewportHeight >= 680 ? 54 : 20;
}

/**
 * Pages 3–604 use QVP's fill-height layout to distribute unused vertical
 * space between printed lines. Pages 1–2 retain their intentionally shorter
 * opening-page composition and printed line spacing.
 */
export function shouldFillReaderPageHeight(pageNumber: number): boolean {
  return Number.isInteger(pageNumber) && pageNumber >= 3 && pageNumber <= 604;
}
