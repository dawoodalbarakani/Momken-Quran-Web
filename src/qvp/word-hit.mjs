/** Return a word only when QVP reports an exact hit-area match. */
export function getExactWordIndex(hit) {
  if (!hit || !Number.isInteger(hit.word) || hit.word < 0 || hit.isExact !== true) {
    return null;
  }
  return hit.word;
}
