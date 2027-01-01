import { ayahAudioUrl } from "@/src/storage/reader-store";

const AUDIO_CACHE_NAME = "momken-quran-audio-v1";

function isCacheSupported(): boolean {
  return typeof window !== "undefined" && "caches" in window;
}

export async function getCachedAudioCount(): Promise<number> {
  if (!isCacheSupported()) return 0;
  try {
    const cache = await caches.open(AUDIO_CACHE_NAME);
    const keys = await cache.keys();
    return keys.length;
  } catch {
    return 0;
  }
}

export async function getCachedAudioForReciter(
  reciterFolder: string
): Promise<number> {
  if (!isCacheSupported()) return 0;
  try {
    const cache = await caches.open(AUDIO_CACHE_NAME);
    const keys = await cache.keys();
    const token = `/data/${reciterFolder}/`;
    return keys.filter((req) => req.url.includes(token)).length;
  } catch {
    return 0;
  }
}

export async function clearCachedAudio(): Promise<void> {
  if (!isCacheSupported()) return;
  try {
    await caches.delete(AUDIO_CACHE_NAME);
  } catch {
    // Ignore deletion errors.
  }
}

export async function clearCachedAudioForReciter(
  reciterFolder: string
): Promise<number> {
  if (!isCacheSupported()) return 0;
  try {
    const cache = await caches.open(AUDIO_CACHE_NAME);
    const keys = await cache.keys();
    const token = `/data/${reciterFolder}/`;
    let removed = 0;
    for (const req of keys) {
      if (req.url.includes(token)) {
        if (await cache.delete(req)) removed++;
      }
    }
    return removed;
  } catch {
    return 0;
  }
}

export function buildSurahAyahKeys(
  surahNumber: number,
  ayahCount: number
): [number, number][] {
  const keys: [number, number][] = [];
  for (let a = 1; a <= ayahCount; a++) {
    keys.push([surahNumber, a]);
  }
  return keys;
}

export function buildPageRangeAyahKeys(
  firstPage: number,
  lastPage: number,
  getPageAyahKeys: (page: number) => [number, number][]
): [number, number][] {
  const seen = new Set<string>();
  const out: [number, number][] = [];
  for (let p = firstPage; p <= lastPage; p++) {
    for (const [s, a] of getPageAyahKeys(p)) {
      const k = `${s}:${a}`;
      if (!seen.has(k)) {
        seen.add(k);
        out.push([s, a]);
      }
    }
  }
  return out;
}

export async function downloadAyahAudioList(
  reciterFolder: string,
  ayahKeys: [number, number][],
  onProgress?: (done: number, total: number) => void,
  signal?: AbortSignal,
  concurrency = 3
): Promise<{ saved: number; failed: number }> {
  if (!isCacheSupported() || ayahKeys.length === 0) {
    return { saved: 0, failed: ayahKeys.length };
  }

  const cache = await caches.open(AUDIO_CACHE_NAME);
  let saved = 0;
  let failed = 0;
  let completed = 0;
  const total = ayahKeys.length;
  let cursor = 0;

  const worker = async () => {
    while (cursor < total) {
      if (signal?.aborted) break;
      const idx = cursor++;
      const [surah, ayah] = ayahKeys[idx];
      const url = ayahAudioUrl(reciterFolder, surah, ayah);
      try {
        const existing = await cache.match(url);
        if (existing) {
          saved++;
        } else {
          const res = await fetch(url, { mode: "cors", signal });
          if (res.ok) {
            await cache.put(url, res.clone());
            saved++;
          } else {
            failed++;
          }
        }
      } catch {
        if (!signal?.aborted) failed++;
      } finally {
        completed++;
        onProgress?.(completed, total);
      }
    }
  };

  const workers = Array.from(
    { length: Math.min(Math.max(1, concurrency), total) },
    () => worker()
  );
  await Promise.all(workers);

  return { saved, failed };
}

export async function resolvePlayableAudioUrl(url: string): Promise<{
  src: string;
  revoke: () => void;
}> {
  if (!isCacheSupported()) {
    return { src: url, revoke: () => {} };
  }
  try {
    const cache = await caches.open(AUDIO_CACHE_NAME);
    const match = await cache.match(url);
    if (match) {
      const blob = await match.blob();
      const objUrl = URL.createObjectURL(blob);
      return { src: objUrl, revoke: () => URL.revokeObjectURL(objUrl) };
    }
  } catch {
    // Fall back to streaming URL.
  }
  return { src: url, revoke: () => {} };
}
