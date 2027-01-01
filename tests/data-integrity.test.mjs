import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { Module } from "node:module";
import path from "node:path";
import { test } from "node:test";
import ts from "typescript";

const root = process.cwd();

async function loadTypeScriptModule(relativePath) {
  const filename = path.join(root, relativePath);
  const source = await readFile(filename, "utf8");
  const compiled = ts.transpile(source, {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
    esModuleInterop: true,
  });
  const loaded = new Module(filename);
  loaded.filename = filename;
  loaded.paths = Module._nodeModulePaths(path.dirname(filename));
  loaded._compile(compiled, filename);
  return loaded.exports;
}

function digest(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

function validManifest(files = {}) {
  return {
    version: "0.9.0",
    format_version: 1,
    pages: 604,
    files,
  };
}

test("QVP manifest accepts the pinned release contract", async () => {
  const { QvpDataManifest } = await loadTypeScriptModule("src/qvp/qvp-data-repository.ts");
  const manifest = QvpDataManifest.fromJson(validManifest({
    "atlas.qva": "a".repeat(64),
    "001.qvp": "b".repeat(64),
  }));

  assert.equal(manifest.version, "0.9.0");
  assert.equal(manifest.formatVersion, 1);
  assert.equal(manifest.pages, 604);
  assert.equal(manifest.expectedSha256("atlas.qva"), "a".repeat(64));
});

test("QVP manifest rejects unsupported release metadata and malformed digests", async () => {
  const { QvpDataManifest, QvpFormatError } = await loadTypeScriptModule("src/qvp/qvp-data-repository.ts");

  assert.throws(() => QvpDataManifest.fromJson(null), QvpFormatError);
  assert.throws(() => QvpDataManifest.fromJson(validManifest({ version: "1.0.0" })), QvpFormatError);
  assert.throws(() => QvpDataManifest.fromJson({ ...validManifest(), format_version: 2 }), QvpFormatError);
  assert.throws(() => QvpDataManifest.fromJson({ ...validManifest(), pages: 603 }), QvpFormatError);
  assert.throws(() => QvpDataManifest.fromJson(validManifest({ "001.qvp": "not-a-digest" })), QvpFormatError);
  assert.throws(() => QvpDataManifest.fromJson(validManifest({ "001.qvp": 42 })), QvpFormatError);
});

test("QVP manifest refuses assets not declared by the pinned release", async () => {
  const { QvpDataManifest, QvpFormatError } = await loadTypeScriptModule("src/qvp/qvp-data-repository.ts");
  const manifest = QvpDataManifest.fromJson(validManifest({ "atlas.qva": "a".repeat(64) }));

  assert.throws(() => manifest.expectedSha256("../VERSION.json"), QvpFormatError);
  assert.throws(() => manifest.expectedSha256("002.qvp"), QvpFormatError);
});

test("QVP asset verification accepts exact bytes and rejects digest mismatch", async () => {
  const { QvpDataManifest, QvpFormatError } = await loadTypeScriptModule("src/qvp/qvp-data-repository.ts");
  const bytes = new TextEncoder().encode("verified qvp fixture");
  const manifest = QvpDataManifest.fromJson(validManifest({ "atlas.qva": digest(bytes) }));

  await assert.doesNotReject(() => manifest.verifyAsset("atlas.qva", bytes));
  await assert.rejects(
    () => manifest.verifyAsset("atlas.qva", new TextEncoder().encode("corrupted qvp fixture")),
    QvpFormatError,
  );
});

test("Hifz scheduling produces deterministic first-review intervals", async () => {
  const { computeNextHifzReview } = await loadTypeScriptModule("src/utils/hifz.ts");
  const now = Date.UTC(2027, 0, 1);
  const cases = [
    ["hard", 1, 1],
    ["good", 2, 1],
    ["easy", 4, 1],
  ];

  for (const [rating, expectedDays, expectedReps] of cases) {
    const result = computeNextHifzReview(undefined, 2, "البقرة", rating, now);
    assert.equal(result.intervalDays, expectedDays);
    assert.equal(result.reps, expectedReps);
    assert.equal(result.lastReviewedAt, now);
    assert.equal(result.nextReviewAt, now + expectedDays * 24 * 60 * 60 * 1000);
    assert.equal(result.lastRating, rating);
  }
});

test("Hifz scheduling advances intervals and hard ratings reset the interval", async () => {
  const { computeNextHifzReview } = await loadTypeScriptModule("src/utils/hifz.ts");
  const now = Date.UTC(2027, 0, 1);
  const existing = {
    page: 2,
    surahName: "البقرة",
    intervalDays: 5,
    reps: 3,
    lastReviewedAt: now - 86400000,
    nextReviewAt: now,
    lastRating: "good",
  };

  const good = computeNextHifzReview(existing, 2, "البقرة", "good", now);
  assert.equal(good.intervalDays, 8);
  assert.equal(good.reps, 4);

  const easy = computeNextHifzReview(existing, 2, "البقرة", "easy", now);
  assert.equal(easy.intervalDays, 11);
  assert.equal(easy.reps, 4);

  const hard = computeNextHifzReview(existing, 2, "البقرة", "hard", now);
  assert.equal(hard.intervalDays, 1);
  assert.equal(hard.reps, 3);
});

test("due Hifz reviews are filtered and sorted without mutating stored order", async () => {
  const { getDueHifzReviews } = await loadTypeScriptModule("src/utils/hifz.ts");
  const now = Date.UTC(2027, 0, 10);
  const reviews = [
    { page: 3, nextReviewAt: now - 1000 },
    { page: 1, nextReviewAt: now + 1000 },
    { page: 2, nextReviewAt: now - 5000 },
  ];
  const due = getDueHifzReviews(reviews, now);

  assert.deepEqual(due.map((entry) => entry.page), [2, 3]);
  assert.deepEqual(reviews.map((entry) => entry.page), [3, 1, 2]);
});

test("reader-state migration reads v1 data and sanitizes invalid persisted values", async () => {
  const { loadReaderState } = await loadTypeScriptModule("src/storage/reader-store.ts");
  const legacy = {
    lastPage: 321,
    theme: "dark",
    reciterId: "not-a-reciter",
    audioSpeed: 9,
    bookmarks: [
      { id: "valid", page: 12, surahName: "يوسف", label: "موضع" },
      { page: 999 },
    ],
    khatmah: {
      active: true,
      targetDays: 20,
      completedPages: [1, 604, 605, 0],
      startedAt: 123,
      dailyLog: { "2027-01-01": 3, invalid: 8, "2027-01-02": -1 },
    },
  };
  const values = new Map([["momken_quran_reader_state_v1", JSON.stringify(legacy)]]);
  globalThis.window = {
    localStorage: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
    },
  };

  try {
    const state = loadReaderState();
    assert.equal(state.lastPage, 321);
    assert.equal(state.theme, "dark");
    assert.equal(state.reciterId, "ali_jaber");
    assert.equal(state.audioSpeed, 1);
    assert.deepEqual(state.bookmarks.map((entry) => entry.id), ["valid"]);
    assert.deepEqual(state.khatmah.completedPages, [1, 604]);
    assert.deepEqual(state.khatmah.dailyLog, { "2027-01-01": 3 });
  } finally {
    delete globalThis.window;
  }
});

test("reader-state v2 takes precedence over legacy data and corrupted JSON falls back safely", async () => {
  const { loadReaderState, DEFAULT_STATE } = await loadTypeScriptModule("src/storage/reader-store.ts");
  const values = new Map([
    ["momken_quran_reader_state_v2", JSON.stringify({ lastPage: 42, locale: "en" })],
    ["momken_quran_reader_state_v1", JSON.stringify({ lastPage: 7 })],
  ]);
  globalThis.window = {
    localStorage: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
    },
  };

  try {
    assert.equal(loadReaderState().lastPage, 42);
    values.set("momken_quran_reader_state_v2", "{broken");
    values.set("momken_quran_reader_state_v1", "{also-broken");
    assert.deepEqual(loadReaderState(), DEFAULT_STATE);
  } finally {
    delete globalThis.window;
  }
});

test("reader page top padding is reserved only while the floating toolbar is visible", async () => {
  const { getReaderPageTopPadding } = await loadTypeScriptModule("src/utils/reader-layout.ts");

  assert.equal(getReaderPageTopPadding(720, true), 54);
  assert.equal(getReaderPageTopPadding(600, true), 20);
  assert.equal(getReaderPageTopPadding(720, false), 0);
  assert.equal(getReaderPageTopPadding(600, false), 0);
});
