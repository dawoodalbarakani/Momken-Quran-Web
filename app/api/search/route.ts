import { NextRequest, NextResponse } from "next/server";

export interface RemoteSearchMatch {
  surah: number;
  ayah: number;
  surahArabic: string;
  text: string;
}

function normalizeSearchQuery(raw: string): string {
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, " ")
    .trim();
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const rawQuery = searchParams.get("q") ?? "";
  const cleaned = normalizeSearchQuery(rawQuery);

  if (cleaned.length < 2 || cleaned.length > 100) {
    return NextResponse.json(
      { matches: [] },
      { status: cleaned.length === 0 ? 400 : 200 }
    );
  }

  try {
    const upstreamUrl = `https://api.alquran.cloud/v1/search/${encodeURIComponent(
      cleaned
    )}/all/quran-simple-clean`;
    const res = await fetch(upstreamUrl, {
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(8_000),
    });

    if (!res.ok) {
      return NextResponse.json({ matches: [] }, { status: 200 });
    }

    const payload = (await res.json()) as {
      data?: {
        count?: number;
        matches?: Array<{
          text?: string;
          numberInSurah?: number;
          surah?: { number?: number; name?: string };
        }>;
      };
    };

    const matches: RemoteSearchMatch[] = [];
    const seen = new Set<string>();
    for (const item of payload.data?.matches ?? []) {
      const surah = item.surah?.number;
      const ayah = item.numberInSurah;
      const text = item.text?.replace(/^\uFEFF/, "").trim() ?? "";
      if (
        typeof surah !== "number" ||
        typeof ayah !== "number" ||
        surah < 1 ||
        surah > 114 ||
        ayah < 1 ||
        !text
      ) {
        continue;
      }
      const key = `${surah}:${ayah}`;
      if (seen.has(key)) continue;
      seen.add(key);
      matches.push({
        surah,
        ayah,
        surahArabic: item.surah?.name ?? "",
        text,
      });
      if (matches.length >= 60) break;
    }

    return NextResponse.json(
      { matches, total: payload.data?.count ?? matches.length },
      {
        headers: {
          "Cache-Control": "public, max-age=86400",
        },
      }
    );
  } catch {
    return NextResponse.json({ matches: [] }, { status: 200 });
  }
}
