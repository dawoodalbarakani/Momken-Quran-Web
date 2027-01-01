import type { QvpAtlas, QvpEngine, QvpPage } from "./types";

const SHA256_REGEX = /^[a-fA-F0-9]{64}$/;
const IDB_NAME = "momken_quran_qvp_v090";
const IDB_STORE = "assets";
const IDB_VERSION = 1;

export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  if (typeof globalThis.crypto?.subtle !== "undefined") {
    const buffer = bytes.buffer.slice(
      bytes.byteOffset,
      bytes.byteOffset + bytes.byteLength
    ) as ArrayBuffer;
    const digest = await globalThis.crypto.subtle.digest("SHA-256", buffer);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  const { createHash } = await import("crypto");
  return createHash("sha256").update(bytes).digest("hex");
}

class QvpIndexedDbCache {
  private _dbPromise: Promise<IDBDatabase | null> | null = null;

  private _open(): Promise<IDBDatabase | null> {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      return Promise.resolve(null);
    }
    if (!this._dbPromise) {
      this._dbPromise = new Promise<IDBDatabase | null>((resolve) => {
        try {
          const req = window.indexedDB.open(IDB_NAME, IDB_VERSION);
          req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains(IDB_STORE)) {
              db.createObjectStore(IDB_STORE);
            }
          };
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => resolve(null);
        } catch {
          resolve(null);
        }
      });
    }
    return this._dbPromise;
  }

  async get(key: string): Promise<Uint8Array | null> {
    const db = await this._open();
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, "readonly");
        const req = tx.objectStore(IDB_STORE).get(key);
        req.onsuccess = () => {
          const val = req.result;
          if (val instanceof Uint8Array) resolve(val);
          else if (val instanceof ArrayBuffer) resolve(new Uint8Array(val));
          else resolve(null);
        };
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }

  async put(key: string, value: Uint8Array): Promise<void> {
    const db = await this._open();
    if (!db) return;
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, "readwrite");
        tx.objectStore(IDB_STORE).put(value, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  async remove(key: string): Promise<void> {
    const db = await this._open();
    if (!db) return;
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, "readwrite");
        tx.objectStore(IDB_STORE).delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  async clear(): Promise<void> {
    const db = await this._open();
    if (!db) return;
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, "readwrite");
        tx.objectStore(IDB_STORE).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  async keys(): Promise<string[]> {
    const db = await this._open();
    if (!db) return [];
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, "readonly");
        const req = tx.objectStore(IDB_STORE).getAllKeys();
        req.onsuccess = () =>
          resolve(
            Array.isArray(req.result)
              ? req.result.filter((k): k is string => typeof k === "string")
              : []
          );
        req.onerror = () => resolve([]);
      } catch {
        resolve([]);
      }
    });
  }
}

export class QvpFormatError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "QvpFormatError";
  }
}

export class QvpDataManifest {
  static readonly expectedVersion = "0.9.0";
  static readonly expectedFormatVersion = 1;
  static readonly expectedPageCount = 604;

  readonly version: string;
  readonly formatVersion: number;
  readonly pages: number;
  private readonly _files: ReadonlyMap<string, string>;

  private constructor(params: {
    version: string;
    formatVersion: number;
    pages: number;
    files: Map<string, string>;
  }) {
    this.version = params.version;
    this.formatVersion = params.formatVersion;
    this.pages = params.pages;
    this._files = params.files;
  }

  static fromJson(json: unknown): QvpDataManifest {
    if (!json || typeof json !== "object" || Array.isArray(json)) {
      throw new QvpFormatError("Invalid QVP VERSION.json document.");
    }

    const record = json as Record<string, unknown>;
    const version = record["version"];
    const formatVersion = record["format_version"];
    const pages = record["pages"];
    const rawFiles = record["files"];

    if (version !== QvpDataManifest.expectedVersion) {
      throw new QvpFormatError(
        `Expected QVP data ${QvpDataManifest.expectedVersion}, received ${String(version)}.`
      );
    }
    if (formatVersion !== QvpDataManifest.expectedFormatVersion) {
      throw new QvpFormatError(
        `Unsupported QVP page format: ${String(formatVersion)}.`
      );
    }
    if (pages !== QvpDataManifest.expectedPageCount) {
      throw new QvpFormatError(
        `Expected 604 Mushaf pages, received ${String(pages)}.`
      );
    }
    if (!rawFiles || typeof rawFiles !== "object" || Array.isArray(rawFiles)) {
      throw new QvpFormatError("QVP VERSION.json has no files map.");
    }

    const files = new Map<string, string>();
    for (const [path, digest] of Object.entries(
      rawFiles as Record<string, unknown>
    )) {
      if (typeof path !== "string" || typeof digest !== "string") {
        throw new QvpFormatError("Invalid QVP file digest entry.");
      }
      if (!SHA256_REGEX.test(digest)) {
        throw new QvpFormatError(`Invalid SHA-256 digest for ${path}.`);
      }
      files.set(path, digest.toLowerCase());
    }

    return new QvpDataManifest({
      version,
      formatVersion,
      pages,
      files,
    });
  }

  expectedSha256(path: string): string {
    const digest = this._files.get(path);
    if (!digest) {
      throw new QvpFormatError(
        `${path} is not listed in QVP data ${this.version}.`
      );
    }
    return digest;
  }

  async verifyAsset(path: string, bytes: Uint8Array): Promise<void> {
    const expected = this.expectedSha256(path);
    const actual = await sha256Hex(bytes);
    if (actual !== expected) {
      throw new QvpFormatError(
        `Integrity check failed for ${path} in QVP data ${this.version}.`
      );
    }
  }
}

export class QvpDataRepository {
  static readonly dataVersion = QvpDataManifest.expectedVersion;
  static readonly baseUrl = "/api/qvp";

  private readonly _verifiedAssets = new Map<string, Uint8Array>();
  private readonly _idb = new QvpIndexedDbCache();
  private _manifestPromise: Promise<QvpDataManifest> | null = null;
  private readonly _fetcher: typeof fetch;

  constructor(fetcher?: typeof fetch) {
    this._fetcher = fetcher ?? ((...args) => fetch(...args));
  }

  loadManifest(): Promise<QvpDataManifest> {
    if (!this._manifestPromise) {
      this._manifestPromise = this._fetchManifest().catch((error: unknown) => {
        this._manifestPromise = null;
        throw error;
      });
    }
    return this._manifestPromise;
  }

  private async _fetchManifest(): Promise<QvpDataManifest> {
    try {
      const response = await this._fetcher(
        `${QvpDataRepository.baseUrl}/VERSION.json`
      );
      if (response.ok) {
        const bytes = new Uint8Array(await response.arrayBuffer());
        const decoded: unknown = JSON.parse(new TextDecoder().decode(bytes));
        const manifest = QvpDataManifest.fromJson(decoded);
        await this._idb.put("VERSION.json", bytes);
        return manifest;
      }
      throw new Error(
        `Could not load QVP release metadata (HTTP ${response.status}).`
      );
    } catch (networkError) {
      const cachedBytes = await this._idb.get("VERSION.json");
      if (cachedBytes) {
        const decoded: unknown = JSON.parse(
          new TextDecoder().decode(cachedBytes)
        );
        return QvpDataManifest.fromJson(decoded);
      }
      throw networkError;
    }
  }

  async loadVerifiedAsset(path: string): Promise<Uint8Array> {
    const cachedMem = this._verifiedAssets.get(path);
    if (cachedMem) return cachedMem;

    const manifest = await this.loadManifest();
    manifest.expectedSha256(path);

    const cachedIdb = await this._idb.get(path);
    if (cachedIdb) {
      try {
        await manifest.verifyAsset(path, cachedIdb);
        this._verifiedAssets.set(path, cachedIdb);
        return cachedIdb;
      } catch {
        await this._idb.remove(path);
      }
    }

    const response = await this._fetcher(`${QvpDataRepository.baseUrl}/${path}`);
    if (!response.ok) {
      throw new Error(
        `Could not download ${path} (HTTP ${response.status}).`
      );
    }

    const bytes = new Uint8Array(await response.arrayBuffer());
    await manifest.verifyAsset(path, bytes);
    this._verifiedAssets.set(path, bytes);
    await this._idb.put(path, bytes);
    return bytes;
  }

  async loadAtlas(engine: QvpEngine): Promise<QvpAtlas> {
    if (engine.formatVersion() !== QvpDataManifest.expectedFormatVersion) {
      throw new QvpFormatError(
        `QVP engine format ${engine.formatVersion()} does not match data format 1.`
      );
    }
    const atlasBytes = await this.loadVerifiedAsset("atlas.qva");
    const atlas = engine.loadAtlas(atlasBytes);
    if (atlas.pageCount() !== QvpDataManifest.expectedPageCount) {
      atlas.free();
      throw new QvpFormatError("QVP atlas page count mismatch.");
    }
    return atlas;
  }

  async loadPage(engine: QvpEngine, pageNumber: number): Promise<QvpPage> {
    if (!Number.isInteger(pageNumber) || pageNumber < 1 || pageNumber > 604) {
      throw new RangeError(
        `pageNumber must be between 1 and 604, received ${pageNumber}.`
      );
    }

    const name = String(pageNumber).padStart(3, "0");
    const [qvpBytes, wordsBytes] = await Promise.all([
      this.loadVerifiedAsset(`${name}.qvp`),
      this.loadVerifiedAsset(`${name}.words.json`),
    ]);

    const page = engine.loadPage(qvpBytes);
    try {
      if (page.page !== pageNumber) {
        throw new QvpFormatError(
          `Requested page ${pageNumber} but decoded page ${page.page}.`
        );
      }
      const wordsJson = new TextDecoder().decode(wordsBytes);
      page.attachWords(wordsJson);
      if (!page.hasForm("rasm_uthmani")) {
        throw new QvpFormatError(
          `Page ${pageNumber} has no verified Uthmani word form.`
        );
      }
      return page;
    } catch (error) {
      page.free();
      throw error;
    }
  }

  async getCachedPageNumbers(): Promise<number[]> {
    const keys = await this._idb.keys();
    const qvpSet = new Set<number>();
    const wordsSet = new Set<number>();
    for (const key of keys) {
      const qvpMatch = /^(\d{3})\.qvp$/.exec(key);
      if (qvpMatch) qvpSet.add(Number(qvpMatch[1]));
      const wordsMatch = /^(\d{3})\.words\.json$/.exec(key);
      if (wordsMatch) wordsSet.add(Number(wordsMatch[1]));
    }
    const complete: number[] = [];
    for (const p of qvpSet) {
      if (wordsSet.has(p) && p >= 1 && p <= 604) {
        complete.push(p);
      }
    }
    complete.sort((a, b) => a - b);
    return complete;
  }

  async prefetchPages(
    pages: number[],
    onProgress?: (completed: number, total: number) => void,
    signal?: AbortSignal
  ): Promise<number> {
    let done = 0;
    const total = pages.length;
    for (const pageNum of pages) {
      if (signal?.aborted) break;
      const name = String(pageNum).padStart(3, "0");
      await Promise.all([
        this.loadVerifiedAsset(`${name}.qvp`),
        this.loadVerifiedAsset(`${name}.words.json`),
      ]);
      done += 1;
      onProgress?.(done, total);
    }
    return done;
  }

  async clearOfflineCache(): Promise<void> {
    this._verifiedAssets.clear();
    await this._idb.clear();
  }

  dispose(): void {
    this._verifiedAssets.clear();
  }
}
