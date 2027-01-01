import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const layoutSource = await readFile(
  new URL("../src/utils/reader-layout.ts", import.meta.url),
  "utf8"
);
const readerSource = await readFile(
  new URL("../components/MushafReader.tsx", import.meta.url),
  "utf8"
);

test("vertical fill is enabled only for Mushaf pages 3 through 604", () => {
  const match = layoutSource.match(
    /export function shouldFillReaderPageHeight\\(pageNumber: number\\): boolean \\{([\\s\\S]*?)\\n\\}/
  );
  assert.ok(match, "page-height policy must be exported");

  const shouldFill = new Function("pageNumber", match[1]);
  assert.equal(shouldFill(1), false);
  assert.equal(shouldFill(2), false);
  assert.equal(shouldFill(3), true);
  assert.equal(shouldFill(4), true);
  assert.equal(shouldFill(604), true);
  assert.equal(shouldFill(605), false);
  assert.equal(shouldFill(0), false);
  assert.equal(shouldFill(3.5), false);
});

test("both reader canvases apply page-specific fill-height layout", () => {
  assert.match(
    readerSource,
    /fillHeight: shouldFillReaderPageHeight\\(page\\.page\\)/
  );
  assert.match(
    readerSource,
    /fillHeight: shouldFillReaderPageHeight\\(comp\\.page\\)/
  );
});
