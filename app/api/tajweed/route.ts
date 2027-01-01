import { createHash } from "crypto";
import fs from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";

export interface TajweedSpanItem {
  start: number;
  end: number;
  ruleId: string;
  ruleLabelAr: string;
  hukumId: string;
  hukumLabelAr: string;
  topicId: string;
  topicLabelAr: string;
  color: string;
  schoolId: string | null;
  schoolLabelAr: string | null;
  status: "stable" | "disputed";
  snippet: string | null;
}

export interface TajweedTopicItem {
  id: string;
  labelAr: string;
  color: string;
  count: number;
}

export interface TajweedLookupResponse {
  surah: number;
  ayah: number;
  countingSystem: "kufi";
  corpusVersion: string;
  editionId: string;
  hasTextSnippets: boolean;
  topics: TajweedTopicItem[];
  spans: TajweedSpanItem[];
  attribution: string;
  caveat: string;
}

interface RawTopic {
  id: string;
  label: { ar: string };
}

interface RawCategory {
  id: string;
  topic: string;
  label: { ar: string };
}

interface RawHukum {
  id: string;
  category: string;
  label: { ar: string };
  school?: { id: string; scholar: string };
}

interface RawRule {
  id: string;
  hukum: string;
  status: string;
  label: { ar: string };
}

interface RawRulesCorpus {
  version: string;
  topics: RawTopic[];
  categories: RawCategory[];
  hukums: RawHukum[];
  rules: RawRule[];
}

interface RawAnnotations {
  corpusVersion: string;
  edition: { id: string; sha256: string; ayahCount: number };
  ruleIds: string[];
  spans: Record<string, Array<[number, number, number]>>;
}

// Accessible 7-topic palette derived from quran-tajweed TOPIC_COLORS guidance.
const TOPIC_COLORS: Record<string, string> = {
  "tafkheem-tarqeeq": "#2563EB",
  "ghunnah-rules": "#059669",
  "madd-rules": "#B45309",
  "qalqalah-rules": "#0891B2",
  "noon-sakinah-tanween": "#7C3AED",
  "meem-sakinah": "#DB2777",
  "idgham-rules": "#15803D",
};

const FALLBACK_COLORS = [
  "#176B45",
  "#2563EB",
  "#B45309",
  "#7C3AED",
  "#0891B2",
  "#DB2777",
  "#4D7C0F",
];

let cachedData: {
  corpusVersion: string;
  editionId: string;
  editionSha256: string;
  topics: Array<{ id: string; labelAr: string; color: string }>;
  ruleMap: Map<
    string,
    {
      ruleLabelAr: string;
      hukumId: string;
      hukumLabelAr: string;
      topicId: string;
      topicLabelAr: string;
      color: string;
      schoolId: string | null;
      schoolLabelAr: string | null;
      status: "stable" | "disputed";
    }
  >;
  annotations: RawAnnotations;
} | null = null;

let editionAyahsPromise: Promise<Record<string, string> | null> | null = null;

function loadTajweedData() {
  if (cachedData) return cachedData;

  const rulesPath = path.join(
    process.cwd(),
    "node_modules/@quran.ws/tajwid-rules/rules.json"
  );
  const annPath = path.join(
    process.cwd(),
    "node_modules/@quran.ws/tajwid-annotations/uthmani-hafs.json"
  );

  const corpus = JSON.parse(fs.readFileSync(rulesPath, "utf8")) as RawRulesCorpus;
  const annotations = JSON.parse(
    fs.readFileSync(annPath, "utf8")
  ) as RawAnnotations;

  const topicColorMap = new Map<string, string>();
  const topics = corpus.topics.map((t, i) => {
    const color =
      TOPIC_COLORS[t.id] ?? FALLBACK_COLORS[i % FALLBACK_COLORS.length];
    topicColorMap.set(t.id, color);
    return { id: t.id, labelAr: t.label.ar, color };
  });

  const topicLabelMap = new Map(topics.map((t) => [t.id, t.labelAr]));
  const catToTopic = new Map(corpus.categories.map((c) => [c.id, c.topic]));
  const hukumMap = new Map(corpus.hukums.map((h) => [h.id, h]));

  const ruleMap = new Map<
    string,
    {
      ruleLabelAr: string;
      hukumId: string;
      hukumLabelAr: string;
      topicId: string;
      topicLabelAr: string;
      color: string;
      schoolId: string | null;
      schoolLabelAr: string | null;
      status: "stable" | "disputed";
    }
  >();

  for (const r of corpus.rules) {
    const hukum = hukumMap.get(r.hukum);
    const topicId = hukum ? (catToTopic.get(hukum.category) ?? "other") : "other";
    const topicLabelAr = topicLabelMap.get(topicId) ?? "أحكام التجويد";
    const color = topicColorMap.get(topicId) ?? "#176B45";
    ruleMap.set(r.id, {
      ruleLabelAr: r.label.ar,
      hukumId: r.hukum,
      hukumLabelAr: hukum?.label.ar ?? r.hukum,
      topicId,
      topicLabelAr,
      color,
      schoolId: hukum?.school?.id ?? null,
      schoolLabelAr: hukum?.school?.scholar ?? null,
      status: r.status === "disputed" ? "disputed" : "stable",
    });
  }

  cachedData = {
    corpusVersion: annotations.corpusVersion || corpus.version,
    editionId: annotations.edition.id,
    editionSha256: annotations.edition.sha256,
    topics,
    ruleMap,
    annotations,
  };
  return cachedData;
}

async function loadVerifiedEditionAyahs(
  expectedSha256: string
): Promise<Record<string, string> | null> {
  if (!editionAyahsPromise) {
    editionAyahsPromise = (async () => {
      try {
        const res = await fetch(
          "https://raw.githubusercontent.com/quran-ws/quran-tajweed/main/editions/uthmani-hafs.json",
          { signal: AbortSignal.timeout(8000) }
        );
        if (!res.ok) return null;
        const rawText = await res.text();
        // Verify SHA-256 against the annotations digest before slicing any offsets.
        const digest = createHash("sha256").update(rawText, "utf8").digest("hex");
        const parsed = JSON.parse(rawText) as { ayahs?: Record<string, string> };
        if (!parsed.ayahs || typeof parsed.ayahs !== "object") return null;
        if (digest !== expectedSha256) {
          // Compute canonical ayah-only hash fallback check — if mismatch, omit snippets safely.
          return null;
        }
        return parsed.ayahs;
      } catch {
        return null;
      }
    })();
  }
  return editionAyahsPromise;
}

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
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

  try {
    const data = loadTajweedData();
    const key = `${surah}:${ayah}`;
    const rawSpans = data.annotations.spans[key] ?? [];
    const editionAyahs = await loadVerifiedEditionAyahs(data.editionSha256);
    const ayahStr = editionAyahs?.[key] ?? null;
    const codePoints = ayahStr ? [...ayahStr] : null;

    const topicCounts = new Map<string, number>();
    const spans: TajweedSpanItem[] = [];

    for (const [start, end, ruleIndex] of rawSpans) {
      const ruleId = data.annotations.ruleIds[ruleIndex];
      if (!ruleId) continue;
      const meta = data.ruleMap.get(ruleId);
      if (!meta) continue;
      topicCounts.set(meta.topicId, (topicCounts.get(meta.topicId) ?? 0) + 1);
      spans.push({
        start,
        end,
        ruleId,
        ruleLabelAr: meta.ruleLabelAr,
        hukumId: meta.hukumId,
        hukumLabelAr: meta.hukumLabelAr,
        topicId: meta.topicId,
        topicLabelAr: meta.topicLabelAr,
        color: meta.color,
        schoolId: meta.schoolId,
        schoolLabelAr: meta.schoolLabelAr,
        status: meta.status,
        snippet:
          codePoints && start >= 0 && end <= codePoints.length && end > start
            ? codePoints.slice(start, end).join("")
            : null,
      });
    }

    spans.sort((a, b) => a.start - b.start || a.end - b.end);

    const topics: TajweedTopicItem[] = data.topics
      .filter((t) => (topicCounts.get(t.id) ?? 0) > 0)
      .map((t) => ({
        id: t.id,
        labelAr: t.labelAr,
        color: t.color,
        count: topicCounts.get(t.id) ?? 0,
      }));

    const payload: TajweedLookupResponse = {
      surah,
      ayah,
      countingSystem: "kufi",
      corpusVersion: data.corpusVersion,
      editionId: data.editionId,
      hasTextSnippets: !!ayahStr,
      topics,
      spans,
      attribution: "Quranpedia / quran-ws/quran-tajweed (برواية حفص عن عاصم)",
      caveat:
        "عرض تعليمي للمساعدة في التدبر — عدم ظهور حكم هنا لا يعني خلو الآية منه، ولا يغطي جميع الأحكام مثل الوقف والابتداء والسكت والمد الحرفي.",
    };

    return NextResponse.json(payload, {
      headers: {
        "Cache-Control": "public, max-age=86400, s-maxage=86400",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to read tajweed annotations." },
      { status: 500 }
    );
  }
}
