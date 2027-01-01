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
