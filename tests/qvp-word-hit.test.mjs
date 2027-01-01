import test from "node:test";
import assert from "node:assert/strict";
import {
  getExactWordIndex,
  getWordIndexAtPoint,
  getShortTapAction,
} from "../src/qvp/word-hit.mjs";

test("returns the word reported by an exact QVP hit", () => {
  assert.equal(getExactWordIndex({ word: 37, isExact: true, distance: 0 }), 37);
});

test("rejects a nearby but non-exact word instead of selecting its neighbour", () => {
  assert.equal(getExactWordIndex({ word: 38, isExact: false, distance: 2 }), null);
  assert.equal(getExactWordIndex({ word: 38, isExact: false, distance: 15.9 }), null);
});

test("rejects missing and invalid exact hits", () => {
  assert.equal(getExactWordIndex(null), null);
  assert.equal(getExactWordIndex(undefined), null);
  assert.equal(getExactWordIndex({ word: -1, isExact: true }), null);
});

const adjacentAreas = [
  { word: 10, line: 2, x0: 0, y0: 20, x1: 48, y1: 40, inkX0: 5, inkY0: 24, inkX1: 42, inkY1: 36 },
  { word: 11, line: 2, x0: 48, y0: 20, x1: 100, y1: 40, inkX0: 55, inkY0: 24, inkX1: 94, inkY1: 36 },
];

test("resolves the word whose QVP hit-area contains the pointer", () => {
  assert.equal(getWordIndexAtPoint(adjacentAreas, 30, 30), 10);
  assert.equal(getWordIndexAtPoint(adjacentAreas, 70, 30), 11);
});

test("does not select an adjacent word outside its hit area", () => {
  assert.equal(getWordIndexAtPoint(adjacentAreas, 47, 30), 10);
  assert.equal(getWordIndexAtPoint(adjacentAreas, 49, 30), 11);
  assert.equal(getWordIndexAtPoint(adjacentAreas, 101, 30), null);
});

test("rejects ambiguous shared boundaries instead of guessing", () => {
  assert.equal(getWordIndexAtPoint(adjacentAreas, 48, 30), null);
});

test("rejects invalid hit areas and coordinates", () => {
  assert.equal(getWordIndexAtPoint(null, 10, 10), null);
  assert.equal(getWordIndexAtPoint([{ word: -1, x0: 0, y0: 0, x1: 20, y1: 20 }], 10, 10), null);
  assert.equal(getWordIndexAtPoint(adjacentAreas, Number.NaN, 10), null);
});

test("short tap on a word toggles reader controls outside memorization mode", () => {
  assert.equal(getShortTapAction({ shortTapEnabled: true, memorizationActive: false, targetKind: "word" }), "toggleControls");
});

test("short tap on an ayah marker toggles reader controls outside memorization mode", () => {
  assert.equal(getShortTapAction({ shortTapEnabled: true, memorizationActive: false, targetKind: "ayahMark" }), "toggleControls");
});

test("short tap on a word toggles memorization masking in memorization mode", () => {
  assert.equal(getShortTapAction({ shortTapEnabled: true, memorizationActive: true, targetKind: "word" }), "toggleMemorizedWord");
});

test("short tap on an ayah marker does not alter memorization masking", () => {
  assert.equal(getShortTapAction({ shortTapEnabled: true, memorizationActive: true, targetKind: "ayahMark" }), "ignore");
});

test("disabled short tap produces no action", () => {
  assert.equal(getShortTapAction({ shortTapEnabled: false, memorizationActive: false, targetKind: "word" }), "ignore");
});
