import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { after, before, test } from "node:test";
import process from "node:process";
import { setTimeout as delay } from "node:timers/promises";

const baseUrl = process.env.WEB_BASE_URL ?? "http://127.0.0.1:3000";
let server;

async function get(path) {
  return fetch(new URL(path, baseUrl));
}

before(async () => {
  server = spawn("bun", ["run", "start"], {
    cwd: process.cwd(),
    detached: process.platform !== "win32",
    stdio: "ignore",
  });

  const deadline = Date.now() + 60_000;
  let lastError;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) {
      throw new Error(`Next.js server exited before becoming ready (code ${server.exitCode}).`);
    }
    try {
      const response = await get("/");
      if (response.ok) return;
      lastError = new Error(`Homepage returned HTTP ${response.status}`);
    } catch (error) {
      lastError = error;
    }
    await delay(500);
  }
  throw new Error(`Next.js server did not become ready: ${String(lastError)}`);
});

after(() => {
  if (!server || server.exitCode !== null) return;
  try {
    if (process.platform === "win32") server.kill("SIGTERM");
    else process.kill(-server.pid, "SIGTERM");
  } catch {
    server.kill("SIGTERM");
  }
});

test("homepage serves the Arabic RTL reader shell", async () => {
  const response = await get("/");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /<html[^>]*lang="ar"[^>]*dir="rtl"/);
  assert.match(html, /مصحف ممكن — Momken Quran/);
});

test("PWA manifest exposes the Arabic standalone app metadata and icons", async () => {
  const response = await get("/manifest.webmanifest");
  assert.equal(response.status, 200);
  const manifest = await response.json();
  assert.equal(manifest.lang, "ar");
  assert.equal(manifest.dir, "rtl");
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.start_url, "/");
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 2);

  for (const icon of manifest.icons) {
    const iconResponse = await get(icon.src);
    assert.equal(iconResponse.status, 200, `PWA icon failed: ${icon.src}`);
  }
});

test("service worker precaches the shipped QVP WASM asset", async () => {
  const response = await get("/sw.js");
  assert.equal(response.status, 200);
  const source = await response.text();
  assert.match(source, /\/qvp\/qvp_ffi\.wasm/);
  assert.doesNotMatch(source, /\/qvp\/qvp_bg\.wasm/);
});

test("QVP API serves the version, atlas, and first Mushaf page", async () => {
  const versionResponse = await get("/api/qvp/VERSION.json");
  assert.equal(versionResponse.status, 200);
  const version = await versionResponse.json();
  assert.equal(version.version, "0.9.0");

  for (const asset of ["atlas.qva", "001.qvp"]) {
    const response = await get(`/api/qvp/${asset}`);
    assert.equal(response.status, 200, `QVP asset failed: ${asset}`);
    assert.ok(Number(response.headers.get("content-length") ?? 0) > 0 || (await response.arrayBuffer()).byteLength > 0);
  }
});

test("QVP asset proxy rejects files outside the pinned asset allowlist", async () => {
  const response = await get("/api/qvp/not-a-qvp-asset.bin");
  assert.equal(response.status, 400);
  const payload = await response.json();
  assert.match(payload.error, /Invalid QVP asset path/);
});

test("qiraat lookup returns mapped systems for Al-Fatiha 1:1", async () => {
  const response = await get("/api/qiraat?surah=1&ayah=1");
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.equal(result.surah, 1);
  assert.equal(result.ayah, 1);
  assert.equal(result.sourceSystem, "kufi");
  assert.ok(Array.isArray(result.systems) && result.systems.length >= 1);
});

test("tajweed lookup returns structured rule spans for Al-Fatiha 1:1", async () => {
  const response = await get("/api/tajweed?surah=1&ayah=1");
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.equal(result.surah, 1);
  assert.equal(result.ayah, 1);
  assert.ok(Array.isArray(result.topics));
  assert.ok(Array.isArray(result.spans));
  assert.equal(typeof result.hasTextSnippets, "boolean");
});

test("qiraat and tajweed reject invalid ayah coordinates", async () => {
  for (const endpoint of ["/api/qiraat", "/api/tajweed"]) {
    for (const query of ["surah=0&ayah=1", "surah=115&ayah=1", "surah=1&ayah=0", "surah=1&ayah=287"]) {
      const response = await get(`${endpoint}?${query}`);
      assert.equal(response.status, 400, `${endpoint} should reject ${query}`);
    }
  }
});

test("search rejects an empty query without calling an upstream service", async () => {
  const response = await get("/api/search");
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { matches: [] });
});

test("search safely returns no matches for too-short or oversized queries", async () => {
  const shortResponse = await get("/api/search?q=a");
  assert.equal(shortResponse.status, 200);
  assert.deepEqual(await shortResponse.json(), { matches: [] });

  const oversizedResponse = await get(`/api/search?q=${"x".repeat(101)}`);
  assert.equal(oversizedResponse.status, 200);
  assert.deepEqual(await oversizedResponse.json(), { matches: [] });
});

test("word lookup rejects invalid surah, ayah and word coordinates", async () => {
  for (const query of [
    "surah=0&ayah=1&word=1",
    "surah=115&ayah=1&word=1",
    "surah=1&ayah=0&word=1",
    "surah=1&ayah=287&word=1",
    "surah=1&ayah=1&word=0",
    "surah=1&ayah=1&word=151",
  ]) {
    const response = await get(`/api/word?${query}`);
    assert.equal(response.status, 400, `word API should reject ${query}`);
  }
});

test("tafsir lookup rejects invalid coordinates", async () => {
  for (const query of ["surah=0&ayah=1", "surah=115&ayah=1", "surah=1&ayah=0", "surah=1&ayah=287"]) {
    const response = await get(`/api/tafsir?${query}`);
    assert.equal(response.status, 400, `tafsir API should reject ${query}`);
  }
});
