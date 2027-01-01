import test from "node:test";
import assert from "node:assert/strict";
import { getExactWordIndex } from "../src/qvp/word-hit.mjs";

test("returns the word reported by an exact QVP hit", () => {
  assert.equal(getExactWordIndex({ word: 37, isExact: true, distance: 0 }), 37);
});

test("rejects a nearby but non-exact word instead of selecting its neighbour", () => {
  assert.equal(getExactWordIndex({ word: 38, isExact: false, distance: 2 }), null);
  assert.equal(getExactWordIndex({ word: 38, isExact: false, distance: 15.9 }), null);
});

test("rejects missing and invalid word hits", () => {
  assert.equal(getExactWordIndex(null), null);
  assert.equal(getExactWordIndex(undefined), null);
  assert.equal(getExactWordIndex({ word: -1, isExact: true }), null);
});
