import { NextRequest, NextResponse } from "next/server";

interface TafsirResultItem {
  id: string;
  name: string;
  text: string;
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

  const results: TafsirResultItem[] = [];

  const [alquranRes, saddiRes, kathirRes] = await Promise.allSettled([
    fetch(
      `https://api.alquran.cloud/v1/ayah/${surah}:${ayah}/editions/ar.muyassar,ar.jalalayn`,
      { next: { revalidate: 86400 } }
    ),
    fetch(
      `https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/ar-tafseer-al-saddi/${surah}/${ayah}.json`,
      { next: { revalidate: 86400 } }
    ),
    fetch(
      `https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/ar-tafsir-ibn-kathir/${surah}/${ayah}.json`,
      { next: { revalidate: 86400 } }
    ),
  ]);

  if (alquranRes.status === "fulfilled" && alquranRes.value.ok) {
    try {
      const json = (await alquranRes.value.json()) as {
        data?: Array<{ edition?: { identifier?: string }; text?: string }>;
      };
      for (const item of json.data ?? []) {
        const id = item.edition?.identifier;
        const text = item.text?.trim();
        if (!text) continue;
        if (id === "ar.muyassar") {
          results.push({
            id: "muyassar",
            name: "التفسير الميسر (العربية)",
            text,
          });
        } else if (id === "ar.jalalayn") {
          results.push({
            id: "jalalayn",
            name: "تفسير الجلالين (العربية)",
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
      if (json.text?.trim()) {
        results.push({
          id: "saddi",
          name: "تفسير السعدي (العربية)",
          text: json.text.trim(),
        });
      }
    } catch {
      // Ignore.
    }
  }

  if (kathirRes.status === "fulfilled" && kathirRes.value.ok) {
    try {
      const json = (await kathirRes.value.json()) as { text?: string };
      if (json.text?.trim()) {
        results.push({
          id: "ibn_kathir",
          name: "تفسير ابن كثير (العربية)",
          text: json.text.trim(),
        });
      }
    } catch {
      // Ignore.
    }
  }

  return NextResponse.json(
    { surah, ayah, sources: results },
    {
      headers: {
        "Cache-Control": "public, max-age=86400",
      },
    }
  );
}
