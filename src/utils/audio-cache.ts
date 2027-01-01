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

export async function clearCachedAudio(): Promise<void> {
  if (!isCacheSupported()) return;
  try {
    await caches.delete(AUDIO_CACHE_NAME);
  } catch {
    // Ignore deletion errors.
  }
}

export async function downloadAyahAudioList(
  reciterFolder: string,
  ayahKeys: [number, number][],
  onProgress?: (done: number, total: number) => void,
  signal?: AbortSignal
): Promise<{ saved: number; failed: number }> {
  if (!isCacheSupported() || ayahKeys.length === 0) {
    return { saved: 0, failed: ayahKeys.length };
  }

  const cache = await caches.open(AUDIO_CACHE_NAME);
  let saved = 0;
  let failed = 0;
  const total = ayahKeys.length;

  for (let i = 0; i < total; i++) {
    if (signal?.aborted) break;
    const [surah, ayah] = ayahKeys[i];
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
      failed++;
    }
    onProgress?.(i + 1, total);
  }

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
