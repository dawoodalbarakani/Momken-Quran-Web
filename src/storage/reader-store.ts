export type ThemePreference = "system" | "light" | "dark";
export type AudioRepeatCount = 1 | 3 | 5 | 10 | 0; // 0 = infinite loop on ayah
export type AudioSpeedOption = 0.75 | 1 | 1.25 | 1.5 | 2;
export type AudioShadowGapOption = 0 | 2 | 4 | 6 | -1; // -1 = auto (1x ayah duration)
export type AutoTurnSecondsOption = 0 | 30 | 60 | 90 | 120;
export type ShareCardTheme = "parchment" | "forest" | "night";
export type ShareCardRatio = "4:5" | "1:1" | "9:16";
export type MemorizationMaskStyle = "block" | "hide" | "blur";
export type OrnamentStyle =
  | "classic"
  | "mushaf-hafs-madinah-mumtaza"
  | "mushaf-hafs-madinah-kabir"
  | "mushaf-qalon"
  | "mushaf-warsh"
  | "mushaf-douri"
  | "mushaf-shubah";

export interface OrnamentStyleOption {
  id: OrnamentStyle;
  name: string;
  source: string;
}

export const ORNAMENT_STYLE_OPTIONS: OrnamentStyleOption[] = [
  {
    id: "mushaf-hafs-madinah-mumtaza",
    name: "المدينة الممتازة (حفص)",
    source: "مجمع الملك فهد (KFGQPC)",
  },
  {
    id: "mushaf-hafs-madinah-kabir",
    name: "المدينة الكبير (حفص)",
    source: "مجمع الملك فهد (KFGQPC)",
  },
  {
    id: "mushaf-qalon",
    name: "طراز قالون",
    source: "مجمع الملك فهد (KFGQPC)",
  },
  {
    id: "mushaf-warsh",
    name: "طراز ورش",
    source: "مجمع الملك فهد (KFGQPC)",
  },
  {
    id: "mushaf-douri",
    name: "طراز الدوري",
    source: "مجمع الملك فهد (KFGQPC)",
  },
  {
    id: "mushaf-shubah",
    name: "طراز شعبة",
    source: "مجمع الملك فهد (KFGQPC)",
  },
  {
    id: "classic",
    name: "زخرفة ممكن الكلاسيكية",
    source: "رسم هندسي خفيف",
  },
];

export type HifzRating = "hard" | "good" | "easy";

export interface HifzReviewEntry {
  page: number;
  surahName: string;
  intervalDays: number;
  reps: number;
  lastReviewedAt: number;
  nextReviewAt: number;
  lastRating: HifzRating;
}

export interface BookmarkEntry {
  id: string;
  page: number;
  surah?: number;
  ayah?: number;
  surahName: string;
  label: string;
  createdAt: number;
}

export interface FavoriteAyah {
  id: string;
  page: number;
  surah: number;
  ayah: number;
  surahName: string;
  text: string;
  createdAt: number;
}

export interface AyahNote {
  id: string;
  page: number;
  surah: number;
  ayah: number;
  surahName: string;
  body: string;
  updatedAt: number;
}

export interface HistoryEntry {
  page: number;
  surahName: string;
  openedAt: number;
}

export interface KhatmahState {
  active: boolean;
  targetDays: number;
  completedPages: number[];
  startedAt: number;
  dailyLog?: Record<string, number>;
}

export interface ReciterOption {
  id: string;
  name: string;
  folder: string;
  style: string;
}

export const RECITERS: ReciterOption[] = [
  {
    id: "ibrahim_akhdar",
    name: "إبراهيم الأخضر",
    folder: "Ibrahim_Akhdar_32kbps",
    style: "مرتل برواية حفص عن عاصم",
  },
  {
    id: "ahmad_alajamy",
    name: "أحمد بن علي العجمي",
    folder: "Ahmed_ibn_Ali_al-Ajamy_128kbps_ketaballah.net",
    style: "مرتل برواية حفص عن عاصم",
  },
  {
    id: "khalid_alqahtani",
    name: "خالد القحطاني",
    folder: "Khaalid_Abdullaah_al-Qahtaanee_192kbps",
    style: "مرتل برواية حفص عن عاصم",
  },
  {
    id: "khalifa_altunaiji",
    name: "خليفة الطنيجي",
    folder: "khalefa_al_tunaiji_64kbps",
    style: "مرتل برواية حفص عن عاصم",
  },
  {
    id: "saad_alghamdi",
    name: "سعد الغامدي",
    folder: "Ghamadi_40kbps",
    style: "مرتل برواية حفص عن عاصم",
  },
  {
    id: "saud_alshuraim",
    name: "سعود الشريم",
    folder: "Saood_ash-Shuraym_128kbps",
    style: "تلاوة الحرم المكي - حفص عن عاصم",
  },
  {
    id: "abu_bakr_alshatri",
    name: "شيخ أبو بكر الشاطري",
    folder: "Abu_Bakr_Ash-Shaatree_128kbps",
    style: "مرتل برواية حفص عن عاصم",
  },
  {
    id: "abdul_basit",
    name: "عبد الباسط عبد الصمد",
    folder: "Abdul_Basit_Murattal_192kbps",
    style: "مرتل برواية حفص عن عاصم",
  },
  {
    id: "ali_jaber",
    name: "علي جابر",
    folder: "Ali_Jaber_64kbps",
    style: "تلاوة الحرم المكي - حفص عن عاصم",
  },
  {
    id: "maher_almuaiqly",
    name: "ماهر المعيقلي",
    folder: "MaherAlMuaiqly128kbps",
    style: "تلاوة الحرم المكي - حفص عن عاصم",
  },
  {
    id: "mahmoud_alhusary",
    name: "محمود خليل الحصري",
    folder: "Husary_128kbps",
    style: "المصحف المرتل - حفص عن عاصم",
  },
  {
    id: "muhammad_jibreel",
    name: "محمد جبريل",
    folder: "Muhammad_Jibreel_128kbps",
    style: "مرتل برواية حفص عن عاصم",
  },
  {
    id: "minshawy",
    name: "محمد صديق المنشاوي",
    folder: "Minshawy_Murattal_128kbps",
    style: "المصحف المرتل - حفص عن عاصم",
  },
  {
    id: "mishary_alafasy",
    name: "مشاري راشد العفاسي",
    folder: "Alafasy_128kbps",
    style: "مرتل برواية حفص عن عاصم",
  },
  {
    id: "nasser_alqatami",
    name: "ناصر القطامي",
    folder: "Nasser_Alqatami_128kbps",
    style: "مرتل برواية حفص عن عاصم",
  },
  {
    id: "yasser_aldossari",
    name: "ياسر الدوسري",
    folder: "Yasser_Ad-Dussary_128kbps",
    style: "تلاوة الحرم المكي - حفص عن عاصم",
  },
];

export interface LibrarySourceMeta {
  id: string;
  name: string;
}

export const TAFSIR_SOURCES: LibrarySourceMeta[] = [
  { id: "mukhtasar", name: "المختصر في تفسير القرآن الكريم" },
  { id: "muyassar", name: "التفسير الميسر (العربية)" },
  { id: "saddi", name: "تفسير السعدي (العربية)" },
  { id: "jalalayn", name: "تفسير الجلالين (العربية)" },
  { id: "ibn_kathir", name: "تفسير ابن كثير (العربية)" },
];

export const TRANSLATION_SOURCES: LibrarySourceMeta[] = [
  { id: "en_sahih", name: "English — Sahih International" },
  { id: "fr_hamidullah", name: "Français — Muhammad Hamidullah" },
  { id: "id_indonesian", name: "Bahasa Indonesia — Kemenag" },
  { id: "ur_jalandhry", name: "اردو — فتح محمد جالندھری" },
  { id: "tr_diyanet", name: "Türkçe — Diyanet İşleri" },
];

export interface ReaderPersistedState {
  lastPage: number;
  theme: ThemePreference;
  oledBlack: boolean;
  thematicBreakdown: boolean;
  reminderEnabled: boolean;
  reminderTime: string;
  lastReminderFiredDate: string;
  reciterId: string;
  favoriteReciters: string[];
  audioRepeatCount: AudioRepeatCount;
  audioSpeed: AudioSpeedOption;
  spreadEnabled: boolean;
  memorizationMaskStyle: MemorizationMaskStyle;
  ornamentStyle: OrnamentStyle;
  greenBookmark: BookmarkEntry | null;
  bookmarks: BookmarkEntry[];
  favorites: FavoriteAyah[];
  notes: AyahNote[];
  history: HistoryEntry[];
  khatmah: KhatmahState;
  hifzReviews: HifzReviewEntry[];
  enabledTafsirs: string[];
  enabledTranslations: string[];
  shareIncludeDiacritics: boolean;
  shareCardTheme: ShareCardTheme;
  shareCardRatio: ShareCardRatio;
  shareIncludeTranslation: boolean;
  locale: "ar" | "en";
  readingBrightness: number; // 50..100
  readingWarmth: number; // 0..60
  autoTurnSeconds: AutoTurnSecondsOption;
  audioShadowGapSeconds: AudioShadowGapOption;
  longTapEnabled: boolean;
  shortTapEnabled: boolean;
}

const STORAGE_KEY = "momken_quran_reader_state_v2";
const LEGACY_STORAGE_KEY = "momken_quran_reader_state_v1";

export const DEFAULT_STATE: ReaderPersistedState = {
  lastPage: 1,
  theme: "system",
  oledBlack: false,
  thematicBreakdown: false,
  reminderEnabled: false,
  reminderTime: "06:00",
  lastReminderFiredDate: "",
  reciterId: "ali_jaber",
  favoriteReciters: ["ali_jaber", "mishary_alafasy"],
  audioRepeatCount: 1,
  audioSpeed: 1,
  spreadEnabled: true,
  memorizationMaskStyle: "block",
  ornamentStyle: "mushaf-hafs-madinah-mumtaza",
  greenBookmark: null,
  bookmarks: [],
  favorites: [],
  notes: [],
  history: [],
  khatmah: {
    active: false,
    targetDays: 30,
    completedPages: [],
    startedAt: 0,
    dailyLog: {},
  },
  hifzReviews: [],
  enabledTafsirs: ["mukhtasar", "muyassar", "saddi", "jalalayn"],
  enabledTranslations: ["en_sahih", "fr_hamidullah"],
  shareIncludeDiacritics: true,
  shareCardTheme: "parchment",
  shareCardRatio: "4:5",
  shareIncludeTranslation: false,
  locale: "ar",
  readingBrightness: 100,
  readingWarmth: 0,
  autoTurnSeconds: 0,
  audioShadowGapSeconds: 0,
  longTapEnabled: true,
  shortTapEnabled: true,
};

export function loadReaderState(): ReaderPersistedState {
  if (typeof window === "undefined") return { ...DEFAULT_STATE };
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ||
      window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw) as Partial<ReaderPersistedState>;

    const lastPage =
      typeof parsed.lastPage === "number" &&
      Number.isInteger(parsed.lastPage) &&
      parsed.lastPage >= 1 &&
      parsed.lastPage <= 604
        ? parsed.lastPage
        : 1;
    const theme: ThemePreference =
      parsed.theme === "light" ||
      parsed.theme === "dark" ||
      parsed.theme === "system"
        ? parsed.theme
        : "system";
    const reciterId =
      typeof parsed.reciterId === "string" &&
      RECITERS.some((r) => r.id === parsed.reciterId)
        ? parsed.reciterId
        : "ali_jaber";

    const audioRepeatCount: AudioRepeatCount =
      parsed.audioRepeatCount === 0 ||
      parsed.audioRepeatCount === 1 ||
      parsed.audioRepeatCount === 3 ||
      parsed.audioRepeatCount === 5 ||
      parsed.audioRepeatCount === 10
        ? parsed.audioRepeatCount
        : 1;

    const audioSpeed: AudioSpeedOption =
      parsed.audioSpeed === 0.75 ||
      parsed.audioSpeed === 1 ||
      parsed.audioSpeed === 1.25 ||
      parsed.audioSpeed === 1.5 ||
      parsed.audioSpeed === 2
        ? parsed.audioSpeed
        : 1;

    const validBookmark = (b: unknown): b is BookmarkEntry =>
      !!b &&
      typeof b === "object" &&
      typeof (b as BookmarkEntry).id === "string" &&
      typeof (b as BookmarkEntry).page === "number" &&
      typeof (b as BookmarkEntry).surahName === "string";

    const greenBookmark = validBookmark(parsed.greenBookmark)
      ? parsed.greenBookmark
      : null;

    const bookmarks = Array.isArray(parsed.bookmarks)
      ? parsed.bookmarks.filter(validBookmark)
      : [];

    const favorites = Array.isArray(parsed.favorites)
      ? parsed.favorites.filter(
          (f): f is FavoriteAyah =>
            !!f &&
            typeof f.id === "string" &&
            typeof f.surah === "number" &&
            typeof f.ayah === "number"
        )
      : [];

    const notes = Array.isArray(parsed.notes)
      ? parsed.notes.filter(
          (n): n is AyahNote =>
            !!n &&
            typeof n.id === "string" &&
            typeof n.surah === "number" &&
            typeof n.ayah === "number" &&
            typeof n.body === "string"
        )
      : [];

    const history = Array.isArray(parsed.history)
      ? parsed.history.filter(
          (h): h is HistoryEntry =>
            !!h && typeof h.page === "number" && typeof h.surahName === "string"
        )
      : [];

    const dailyLog: Record<string, number> = {};
    if (
      parsed.khatmah?.dailyLog &&
      typeof parsed.khatmah.dailyLog === "object"
    ) {
      for (const [k, v] of Object.entries(parsed.khatmah.dailyLog)) {
        if (
          /^\d{4}-\d{2}-\d{2}$/.test(k) &&
          typeof v === "number" &&
          Number.isFinite(v) &&
          v >= 0
        ) {
          dailyLog[k] = Math.round(v);
        }
      }
    }

    const khatmah: KhatmahState =
      parsed.khatmah && typeof parsed.khatmah === "object"
        ? {
            active: !!parsed.khatmah.active,
            targetDays:
              typeof parsed.khatmah.targetDays === "number" &&
              parsed.khatmah.targetDays > 0
                ? parsed.khatmah.targetDays
                : 30,
            completedPages: Array.isArray(parsed.khatmah.completedPages)
              ? parsed.khatmah.completedPages.filter(
                  (p): p is number =>
                    typeof p === "number" && p >= 1 && p <= 604
                )
              : [],
            startedAt:
              typeof parsed.khatmah.startedAt === "number"
                ? parsed.khatmah.startedAt
                : Date.now(),
            dailyLog,
          }
        : { ...DEFAULT_STATE.khatmah };

    const enabledTafsirs =
      Array.isArray(parsed.enabledTafsirs) && parsed.enabledTafsirs.length > 0
        ? parsed.enabledTafsirs.filter((id) =>
            TAFSIR_SOURCES.some((s) => s.id === id)
          )
        : [...DEFAULT_STATE.enabledTafsirs];

    const enabledTranslations =
      Array.isArray(parsed.enabledTranslations) &&
      parsed.enabledTranslations.length > 0
        ? parsed.enabledTranslations.filter((id) =>
            TRANSLATION_SOURCES.some((s) => s.id === id)
          )
        : [...DEFAULT_STATE.enabledTranslations];

    const shareCardTheme: ShareCardTheme =
      parsed.shareCardTheme === "parchment" ||
      parsed.shareCardTheme === "forest" ||
      parsed.shareCardTheme === "night"
        ? parsed.shareCardTheme
        : "parchment";

    return {
      lastPage,
      theme,
      oledBlack: !!parsed.oledBlack,
      thematicBreakdown: !!parsed.thematicBreakdown,
      reminderEnabled: !!parsed.reminderEnabled,
      reminderTime:
        typeof parsed.reminderTime === "string" ? parsed.reminderTime : "06:00",
      lastReminderFiredDate:
        typeof parsed.lastReminderFiredDate === "string"
          ? parsed.lastReminderFiredDate
          : "",
      reciterId,
      favoriteReciters: Array.isArray(parsed.favoriteReciters)
        ? parsed.favoriteReciters.filter((id) =>
            RECITERS.some((r) => r.id === id)
          )
        : [...DEFAULT_STATE.favoriteReciters],
      audioRepeatCount,
      audioSpeed,
      spreadEnabled:
        typeof parsed.spreadEnabled === "boolean" ? parsed.spreadEnabled : true,
      memorizationMaskStyle:
        parsed.memorizationMaskStyle === "hide" ||
        parsed.memorizationMaskStyle === "blur" ||
        parsed.memorizationMaskStyle === "block"
          ? parsed.memorizationMaskStyle
          : "block",
      ornamentStyle:
        typeof parsed.ornamentStyle === "string" &&
        ORNAMENT_STYLE_OPTIONS.some((o) => o.id === parsed.ornamentStyle)
          ? parsed.ornamentStyle
          : "mushaf-hafs-madinah-mumtaza",
      greenBookmark,
      bookmarks,
      favorites,
      notes,
      history,
      khatmah,
      hifzReviews: Array.isArray(parsed.hifzReviews)
        ? parsed.hifzReviews.filter(
            (r): r is HifzReviewEntry =>
              !!r &&
              typeof r.page === "number" &&
              Number.isInteger(r.page) &&
              r.page >= 1 &&
              r.page <= 604 &&
              typeof r.surahName === "string" &&
              typeof r.intervalDays === "number" &&
              Number.isFinite(r.intervalDays) &&
              typeof r.reps === "number" &&
              typeof r.nextReviewAt === "number" &&
              (r.lastRating === "hard" ||
                r.lastRating === "good" ||
                r.lastRating === "easy")
          )
        : [],
      enabledTafsirs:
        enabledTafsirs.length > 0
          ? enabledTafsirs
          : [...DEFAULT_STATE.enabledTafsirs],
      enabledTranslations:
        enabledTranslations.length > 0
          ? enabledTranslations
          : [...DEFAULT_STATE.enabledTranslations],
      shareIncludeDiacritics:
        typeof parsed.shareIncludeDiacritics === "boolean"
          ? parsed.shareIncludeDiacritics
          : true,
      shareCardTheme,
      shareCardRatio:
        parsed.shareCardRatio === "1:1" ||
        parsed.shareCardRatio === "9:16" ||
        parsed.shareCardRatio === "4:5"
          ? parsed.shareCardRatio
          : "4:5",
      shareIncludeTranslation: !!parsed.shareIncludeTranslation,
      locale: parsed.locale === "en" ? "en" : "ar",
      readingBrightness:
        typeof parsed.readingBrightness === "number" &&
        Number.isFinite(parsed.readingBrightness)
          ? Math.max(50, Math.min(100, Math.round(parsed.readingBrightness)))
          : 100,
      readingWarmth:
        typeof parsed.readingWarmth === "number" &&
        Number.isFinite(parsed.readingWarmth)
          ? Math.max(0, Math.min(60, Math.round(parsed.readingWarmth)))
          : 0,
      autoTurnSeconds:
        parsed.autoTurnSeconds === 30 ||
        parsed.autoTurnSeconds === 60 ||
        parsed.autoTurnSeconds === 90 ||
        parsed.autoTurnSeconds === 120
          ? parsed.autoTurnSeconds
          : 0,
      audioShadowGapSeconds:
        parsed.audioShadowGapSeconds === 2 ||
        parsed.audioShadowGapSeconds === 4 ||
        parsed.audioShadowGapSeconds === 6 ||
        parsed.audioShadowGapSeconds === -1
          ? parsed.audioShadowGapSeconds
          : 0,
      longTapEnabled:
        typeof parsed.longTapEnabled === "boolean" ? parsed.longTapEnabled : true,
      shortTapEnabled:
        typeof parsed.shortTapEnabled === "boolean" ? parsed.shortTapEnabled : true,
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

export function saveReaderState(state: ReaderPersistedState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota failures.
  }
}

export function ayahAudioUrl(
  reciterFolder: string,
  surah: number,
  ayah: number
): string {
  const s = String(surah).padStart(3, "0");
  const a = String(ayah).padStart(3, "0");
  return `https://everyayah.com/data/${reciterFolder}/${s}${a}.mp3`;
}
