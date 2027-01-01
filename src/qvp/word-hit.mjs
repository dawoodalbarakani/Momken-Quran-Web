/** Return a word only when QVP reports an exact outline hit. */
export function getExactWordIndex(hit) {
  if (!hit || !Number.isInteger(hit.word) || hit.word < 0 || hit.isExact !== true) {
    return null;
  }
  return hit.word;
}

/** Resolve a viewport point only when it is inside one QVP word hit-area box. */
export function getWordIndexAtPoint(areas, x, y) {
  if (!Array.isArray(areas) || !Number.isFinite(x) || !Number.isFinite(y)) {
    return null;
  }

  const matches = areas.filter((area) =>
    area &&
    Number.isInteger(area.word) &&
    area.word >= 0 &&
    Number.isFinite(area.x0) &&
    Number.isFinite(area.y0) &&
    Number.isFinite(area.x1) &&
    Number.isFinite(area.y1) &&
    x >= area.x0 &&
    x <= area.x1 &&
    y >= area.y0 &&
    y <= area.y1
  );

  if (matches.length === 1) return matches[0].word;
  if (matches.length === 0) return null;

  // Adjacent hit areas may share an edge. Accept only a unique strict interior;
  // never guess between two words when the pointer lies exactly on a boundary.
  const interiors = matches.filter(
    (area) => x > area.x0 && x < area.x1 && y > area.y0 && y < area.y1
  );
  return interiors.length === 1 ? interiors[0].word : null;
}

/** Decide the effect of a short tap on a resolved reader target. */
export function getShortTapAction({ shortTapEnabled, memorizationActive, targetKind }) {
  if (shortTapEnabled !== true) return "ignore";
  if (memorizationActive) {
    return targetKind === "word" ? "toggleMemorizedWord" : "ignore";
  }
  return targetKind === "word" || targetKind === "ayahMark"
    ? "toggleControls"
    : "ignore";
}
