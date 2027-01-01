import fs from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";

export interface QiraatSystemMapping {
  systemId: string;
  labelAr: string;
  recitersAr: string;
  ayahs: number[];
  status: "mapped" | "merged" | "split";
  mergesWithNext: boolean;
  differsFromKufi: boolean;
}

export interface QiraatAyahLookupResponse {
  surah: number;
  ayah: number;
  sourceSystem: "kufi";
  anyDifference: boolean;
  systems: QiraatSystemMapping[];
  attribution: string;
}

interface RawForwardEntry {
  target_ayah: number;
  status: "mapped" | "merged" | "split";
  splits_into?: number[];
  merges_with_next?: boolean;
}

interface RawForwardFile {
  surahs: Record<string, { ayahs: Record<string, RawForwardEntry> }>;
}

const TARGET_SYSTEMS: Array<{
  id: string;
  file: string;
  labelAr: string;
  recitersAr: string;
}> = [
  {
    id: "madani-last",
    file: "kufi-to-madani-last.json",
    labelAr: "المدني الأخير",
    recitersAr: "ورش وقالون عن نافع",
  },
  {
    id: "madani-first",
    file: "kufi-to-madani-first.json",
    labelAr: "المدني الأول",
    recitersAr: "أبو جعفر المدني",
  },
  {
    id: "makki",
    file: "kufi-to-makki.json",
    labelAr: "المكي",
    recitersAr: "ابن كثير المكي",
  },
  {
    id: "basri",
    file: "kufi-to-basri.json",
    labelAr: "البصري",
    recitersAr: "أبو عمرو البصري ويعقوب",
  },
  {
    id: "dimashqi",
    file: "kufi-to-dimashqi.json",
    labelAr: "الدمشقي",
    recitersAr: "ابن عامر الشامي",
  },
];

let cachedMaps: Map<string, RawForwardFile> | null = null;

function loadMaps(): Map<string, RawForwardFile> {
  if (cachedMaps) return cachedMaps;
  const baseDir = path.join(
    process.cwd(),
    "node_modules/@quran.ws/qiraat-ayah-map/dist/mappings/by-counting-system"
  );
  const next = new Map<string, RawForwardFile>();
  for (const sys of TARGET_SYSTEMS) {
    const filePath = path.join(baseDir, sys.file);
    next.set(sys.id, JSON.parse(fs.readFileSync(filePath, "utf8")) as RawForwardFile);
  }
  cachedMaps = next;
  return next;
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
    const maps = loadMaps();
    const sKey = String(surah);
    const aKey = String(ayah);

    const systems: QiraatSystemMapping[] = [
      {
        systemId: "kufi",
        labelAr: "الكوفي (المعتمد هنا)",
        recitersAr: "حفص وشعبة وحمزة والكسائي وخلف",
        ayahs: [ayah],
        status: "mapped",
        mergesWithNext: false,
        differsFromKufi: false,
      },
    ];

    let anyDifference = false;

    for (const sys of TARGET_SYSTEMS) {
      const entry = maps.get(sys.id)?.surahs[sKey]?.ayahs[aKey];
      if (!entry) continue;

      const ayahs =
        entry.status === "split" && Array.isArray(entry.splits_into)
          ? entry.splits_into
          : [entry.target_ayah];
      // Per qiraat-ayah-map spec: merges_with_next is independent of status.
      const mergesWithNext = entry.merges_with_next === true;
      const differs =
        ayahs.length !== 1 || ayahs[0] !== ayah || mergesWithNext;
      if (differs) anyDifference = true;

      systems.push({
        systemId: sys.id,
        labelAr: sys.labelAr,
        recitersAr: sys.recitersAr,
        ayahs,
        status: entry.status,
        mergesWithNext,
        differsFromKufi: differs,
      });
    }

    const payload: QiraatAyahLookupResponse = {
      surah,
      ayah,
      sourceSystem: "kufi",
      anyDifference,
      systems,
      attribution: "quran-ws/qiraat-ayah-map (v0.1.1)",
    };

    return NextResponse.json(payload, {
      headers: {
        "Cache-Control": "public, max-age=86400, s-maxage=86400",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to read qiraat ayah mapping dataset." },
      { status: 500 }
    );
  }
}
