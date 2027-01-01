import { NextRequest, NextResponse } from "next/server";

interface MorphSegment {
  form: string;
  pos: string;
  root: string | null;
  lemma: string | null;
  features: string[];
}

export interface WordLookupResponse {
  surah: number;
  ayah: number;
  word: number;
  meaningEn: string | null;
  transliteration: string | null;
  audioUrl: string | null;
  root: string | null;
  lemma: string | null;
  posArabic: string | null;
  grammarArabic: string[];
  segments: Array<{
    form: string;
    role: string;
    pos: string;
  }>;
}

const POS_AR: Record<string, string> = {
  N: "اسم",
  V: "فعل",
  P: "حرف",
};

const FEAT_AR: Record<string, string> = {
  NOM: "مرفوع",
  ACC: "منصوب",
  GEN: "مجرور",
  M: "مذكر",
  F: "مؤنث",
  S: "مفرد",
  D: "مثنى",
  P: "جمع",
  MS: "مفرد مذكر",
  FS: "مفرد مؤنث",
  MP: "جمع مذكر",
  FP: "جمع مؤنث",
  MD: "مثنى مذكر",
  FD: "مثنى مؤنث",
  ADJ: "صفة",
  PN: "علم",
  PRON: "ضمير",
  REL: "اسم موصول",
  DEM: "اسم إشارة",
  PERF: "فعل ماضٍ",
  IMPF: "فعل مضارع",
  IMPV: "فعل أمر",
  PASS: "مبني للمجهول",
  ACT: "معلوم",
  INDEF: "نكرة",
  DEF: "معرفة",
  DET: "أل التعريف",
  PREF: "سابقة",
  SUFF: "لاحقة",
  CONJ: "عطف",
  NEG: "نفي",
  INTG: "استفهام",
  COND: "شرط",
  EMPH: "توكيد",
  VOC: "نداء",
  PCPL: "اسم فاعل/مفعول",
  VN: "مصدر",
};

let morphologyCachePromise: Promise<Map<string, MorphSegment[]>> | null = null;

function parseMorphologyText(raw: string): Map<string, MorphSegment[]> {
  const map = new Map<string, MorphSegment[]>();
  const lines = raw.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;
    const cols = line.split("\t");
    if (cols.length < 4) continue;
    const locParts = cols[0].split(":");
    if (locParts.length < 4) continue;
    const wordKey = `${locParts[0]}:${locParts[1]}:${locParts[2]}`;
    const form = cols[1];
    const pos = cols[2];
    const tags = cols[3].split("|");
    let root: string | null = null;
    let lemma: string | null = null;
    const features: string[] = [];

    for (const tag of tags) {
      if (tag.startsWith("ROOT:")) {
        root = tag.slice(5);
      } else if (tag.startsWith("LEM:")) {
        lemma = tag.slice(4);
      } else if (tag) {
        features.push(tag);
      }
    }

    const seg: MorphSegment = { form, pos, root, lemma, features };
    const existing = map.get(wordKey);
    if (existing) {
      existing.push(seg);
    } else {
      map.set(wordKey, [seg]);
    }
  }
  return map;
}

function getMorphologyMap(): Promise<Map<string, MorphSegment[]>> {
  if (!morphologyCachePromise) {
    morphologyCachePromise = (async () => {
      try {
        const res = await fetch(
          "https://raw.githubusercontent.com/mustafa0x/quran-morphology/master/quran-morphology.txt",
          { next: { revalidate: 604800 },
          signal: AbortSignal.timeout(8_000) }
        );
        if (!res.ok) return new Map();
        const text = await res.text();
        return parseMorphologyText(text);
      } catch {
        morphologyCachePromise = null;
        return new Map();
      }
    })();
  }
  return morphologyCachePromise;
}

function buildGrammarLabels(segments: MorphSegment[]): {
  root: string | null;
  lemma: string | null;
  posArabic: string | null;
  grammarArabic: string[];
  formattedSegments: Array<{ form: string; role: string; pos: string }>;
} {
  let root: string | null = null;
  let lemma: string | null = null;
  let mainPos: string | null = null;
  const grammarSet = new Set<string>();
  const formattedSegments: Array<{ form: string; role: string; pos: string }> =
    [];

  for (const seg of segments) {
    if (!root && seg.root) root = seg.root;
    if (!lemma && seg.lemma) lemma = seg.lemma;
    const posLabel = POS_AR[seg.pos] ?? seg.pos;
    if (seg.root || (!mainPos && !seg.features.includes("PREF"))) {
      mainPos = posLabel;
    }

    const segRoles: string[] = [];
    for (const f of seg.features) {
      const ar = FEAT_AR[f];
      if (ar) {
        segRoles.push(ar);
        if (f !== "PREF" && f !== "SUFF") {
          grammarSet.add(ar);
        }
      }
    }

    formattedSegments.push({
      form: seg.form,
      pos: posLabel,
      role: segRoles.slice(0, 3).join(" • ") || posLabel,
    });
  }

  return {
    root,
    lemma,
    posArabic: mainPos,
    grammarArabic: Array.from(grammarSet).slice(0, 6),
    formattedSegments,
  };
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const surah = Number(searchParams.get("surah"));
  const ayah = Number(searchParams.get("ayah"));
  const word = Number(searchParams.get("word"));

  if (
    !Number.isInteger(surah) ||
    surah < 1 ||
    surah > 114 ||
    !Number.isInteger(ayah) ||
    ayah < 1 ||
    ayah > 286 ||
    !Number.isInteger(word) ||
    word < 1 ||
    word > 150
  ) {
    return NextResponse.json(
      { error: "Invalid surah, ayah, or word parameter." },
      { status: 400 }
    );
  }

  const key = `${surah}:${ayah}:${word}`;

  const [morphRes, quranComRes] = await Promise.allSettled([
    getMorphologyMap(),
    fetch(
      `https://api.quran.com/api/v4/verses/by_key/${surah}:${ayah}?words=true&word_fields=text_uthmani,audio_url,translation,transliteration`,
      { next: { revalidate: 86400 },
        signal: AbortSignal.timeout(8_000) }
    ),
  ]);

  let root: string | null = null;
  let lemma: string | null = null;
  let posArabic: string | null = null;
  let grammarArabic: string[] = [];
  let segments: Array<{ form: string; role: string; pos: string }> = [];

  if (morphRes.status === "fulfilled") {
    const segs = morphRes.value.get(key);
    if (segs && segs.length > 0) {
      const built = buildGrammarLabels(segs);
      root = built.root;
      lemma = built.lemma;
      posArabic = built.posArabic;
      grammarArabic = built.grammarArabic;
      segments = built.formattedSegments;
    }
  }

  let meaningEn: string | null = null;
  let transliteration: string | null = null;
  let audioUrl: string | null = null;

  if (quranComRes.status === "fulfilled" && quranComRes.value.ok) {
    try {
      const data = (await quranComRes.value.json()) as {
        verse?: {
          words?: Array<{
            position?: number;
            char_type_name?: string;
            audio_url?: string | null;
            translation?: { text?: string | null } | null;
            transliteration?: { text?: string | null } | null;
          }>;
        };
      };
      const match = data.verse?.words?.find(
        (w) => w.char_type_name === "word" && w.position === word
      );
      if (match) {
        meaningEn = match.translation?.text?.trim() || null;
        transliteration = match.transliteration?.text?.trim() || null;
        if (
          typeof match.audio_url === "string" &&
          /^wbw\/\d{3}_\d{3}_\d{3}\.mp3$/.test(match.audio_url)
        ) {
          audioUrl = `https://audio.qurancdn.com/${match.audio_url}`;
        }
      }
    } catch {
      // Ignore malformed payload.
    }
  }

  // Fallback verified WBW audio URL format on audio.qurancdn.com
  if (!audioUrl) {
    const s = String(surah).padStart(3, "0");
    const a = String(ayah).padStart(3, "0");
    const w = String(word).padStart(3, "0");
    audioUrl = `https://audio.qurancdn.com/wbw/${s}_${a}_${w}.mp3`;
  }

  const response: WordLookupResponse = {
    surah,
    ayah,
    word,
    meaningEn,
    transliteration,
    audioUrl,
    root,
    lemma,
    posArabic,
    grammarArabic,
    segments,
  };

  return NextResponse.json(response, {
    headers: {
      "Cache-Control": "public, max-age=86400",
    },
  });
}
