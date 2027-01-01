import { NextRequest, NextResponse } from "next/server";

export interface LibraryEntry {
  id: string;
  name: string;
  kind: "tafsir" | "translation";
  language: "ar" | "en" | "fr" | "id" | "ur" | "tr";
  text: string;
}

function cleanText(raw: string): string {
  return raw
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const surah = Number(searchParams.get("surah"));
  const ayah = Number(searchParams.get("ayah"));

  if (
    !Number.isInteger(surah) ||
    surah < 1 ||
    surah > 114 ||
    !Number.isInteger(ayah) ||
    ayah < 1 ||
    ayah > 286
  ) {
    return NextResponse.json(
      { error: "Invalid surah or ayah parameter." },
      { status: 400 }
    );
  }

  const sources: LibraryEntry[] = [];

  const [
    mukhtasarRes,
    alquranTafsirRes,
    saddiRes,
    kathirRes,
    translationsRes,
  ] = await Promise.allSettled([
    fetch(
      `https://quranenc.com/api/v1/translation/aya/arabic_mokhtasar/${surah}/${ayah}`,
      { next: { revalidate: 86400 },
        signal: AbortSignal.timeout(8_000) }
    ),
    fetch(
      `https://api.alquran.cloud/v1/ayah/${surah}:${ayah}/editions/ar.muyassar,ar.jalalayn`,
      { next: { revalidate: 86400 },
        signal: AbortSignal.timeout(8_000) }
    ),
    fetch(
      `https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/ar-tafseer-al-saddi/${surah}/${ayah}.json`,
      { next: { revalidate: 86400 },
        signal: AbortSignal.timeout(8_000) }
    ),
    fetch(
      `https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/ar-tafsir-ibn-kathir/${surah}/${ayah}.json`,
      { next: { revalidate: 86400 },
        signal: AbortSignal.timeout(8_000) }
    ),
    fetch(
      `https://api.alquran.cloud/v1/ayah/${surah}:${ayah}/editions/en.sahih,fr.hamidullah,id.indonesian,ur.jalandhry,tr.diyanet`,
      { next: { revalidate: 86400 },
        signal: AbortSignal.timeout(8_000) }
    ),
  ]);

  if (mukhtasarRes.status === "fulfilled" && mukhtasarRes.value.ok) {
    try {
      const json = (await mukhtasarRes.value.json()) as {
        result?: { translation?: string };
      };
      const text = json.result?.translation
        ? cleanText(json.result.translation)
        : "";
      if (text) {
        sources.push({
          id: "mukhtasar",
          name: "المختصر في تفسير القرآن الكريم",
          kind: "tafsir",
          language: "ar",
          text,
        });
      }
    } catch {
      // Ignore malformed payload.
    }
  }

  if (alquranTafsirRes.status === "fulfilled" && alquranTafsirRes.value.ok) {
    try {
      const json = (await alquranTafsirRes.value.json()) as {
        data?: Array<{ edition?: { identifier?: string }; text?: string }>;
      };
      for (const item of json.data ?? []) {
        const id = item.edition?.identifier;
        const text = item.text ? cleanText(item.text) : "";
        if (!text) continue;
        if (id === "ar.muyassar") {
          sources.push({
            id: "muyassar",
            name: "التفسير الميسر (العربية)",
            kind: "tafsir",
            language: "ar",
            text,
          });
        } else if (id === "ar.jalalayn") {
          sources.push({
            id: "jalalayn",
            name: "تفسير الجلالين (العربية)",
            kind: "tafsir",
            language: "ar",
            text,
          });
        }
      }
    } catch {
      // Ignore malformed payload.
    }
  }

  if (saddiRes.status === "fulfilled" && saddiRes.value.ok) {
    try {
      const json = (await saddiRes.value.json()) as { text?: string };
      const text = json.text ? cleanText(json.text) : "";
      if (text) {
        sources.push({
          id: "saddi",
          name: "تفسير السعدي (العربية)",
          kind: "tafsir",
          language: "ar",
          text,
        });
      }
    } catch {
      // Ignore malformed payload.
    }
  }

  if (kathirRes.status === "fulfilled" && kathirRes.value.ok) {
    try {
      const json = (await kathirRes.value.json()) as { text?: string };
      const text = json.text ? cleanText(json.text) : "";
      if (text) {
        sources.push({
          id: "ibn_kathir",
          name: "تفسير ابن كثير (العربية)",
          kind: "tafsir",
          language: "ar",
          text,
        });
      }
    } catch {
      // Ignore malformed payload.
    }
  }

  if (translationsRes.status === "fulfilled" && translationsRes.value.ok) {
    try {
      const json = (await translationsRes.value.json()) as {
        data?: Array<{ edition?: { identifier?: string }; text?: string }>;
      };
      const map: Record<
        string,
        { id: string; name: string; language: LibraryEntry["language"] }
      > = {
        "en.sahih": {
          id: "en_sahih",
          name: "English — Sahih International",
          language: "en",
        },
        "fr.hamidullah": {
          id: "fr_hamidullah",
          name: "Français — Muhammad Hamidullah",
          language: "fr",
        },
        "id.indonesian": {
          id: "id_indonesian",
          name: "Bahasa Indonesia — Kemenag",
          language: "id",
        },
        "ur.jalandhry": {
          id: "ur_jalandhry",
          name: "اردو — فتح محمد جالندھری",
          language: "ur",
        },
        "tr.diyanet": {
          id: "tr_diyanet",
          name: "Türkçe — Diyanet İşleri",
          language: "tr",
        },
      };
      for (const item of json.data ?? []) {
        const key = item.edition?.identifier ?? "";
        const meta = map[key];
        const text = item.text ? cleanText(item.text) : "";
        if (!meta || !text) continue;
        sources.push({
          id: meta.id,
          name: meta.name,
          kind: "translation",
          language: meta.language,
          text,
        });
      }
    } catch {
      // Ignore malformed payload.
    }
  }

  return NextResponse.json(
    { surah, ayah, sources },
    {
      headers: {
        "Cache-Control": "public, max-age=86400",
      },
    }
  );
}
