export type ThemePreference = "system" | "light" | "dark";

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
    id: "mahmoud_alhusary",
    name: "محمود خليل الحصري",
    folder: "Husary_128kbps",
    style: "المصحف المرتل - حفص عن عاصم",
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
];

export interface TafsirSourceMeta {
  id: string;
  name: string;
}

export const TAFSIR_SOURCES: TafsirSourceMeta[] = [
  { id: "muyassar", name: "التفسير الميسر (العربية)" },
  { id: "saddi", name: "تفسير السعدي (العربية)" },
  { id: "jalalayn", name: "تفسير الجلالين (العربية)" },
  { id: "ibn_kathir", name: "تفسير ابن كثير (العربية)" },
];

export interface ReaderPersistedState {
  lastPage: number;
  theme: ThemePreference;
  oledBlack: boolean;
  thematicBreakdown: boolean;
  reminderEnabled: boolean;
  reminderTime: string;
  reciterId: string;
  greenBookmark: BookmarkEntry | null;
  bookmarks: BookmarkEntry[];
  favorites: FavoriteAyah[];
  notes: AyahNote[];
  history: HistoryEntry[];
  khatmah: KhatmahState;
  enabledTafsirs: string[];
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
  reciterId: "ali_jaber",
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
  },
  enabledTafsirs: ["muyassar", "saddi", "jalalayn"],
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
          }
        : { ...DEFAULT_STATE.khatmah };

    const enabledTafsirs =
      Array.isArray(parsed.enabledTafsirs) && parsed.enabledTafsirs.length > 0
        ? parsed.enabledTafsirs.filter((id) =>
            TAFSIR_SOURCES.some((s) => s.id === id)
          )
        : [...DEFAULT_STATE.enabledTafsirs];

    return {
      lastPage,
      theme,
      oledBlack: !!parsed.oledBlack,
      thematicBreakdown: !!parsed.thematicBreakdown,
      reminderEnabled: !!parsed.reminderEnabled,
      reminderTime:
        typeof parsed.reminderTime === "string" ? parsed.reminderTime : "06:00",
      reciterId,
      greenBookmark,
      bookmarks,
      favorites,
      notes,
      history,
      khatmah,
      enabledTafsirs:
        enabledTafsirs.length > 0
          ? enabledTafsirs
          : [...DEFAULT_STATE.enabledTafsirs],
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
