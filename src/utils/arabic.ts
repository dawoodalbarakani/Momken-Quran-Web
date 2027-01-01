const ARABIC_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

export function toArabicDigits(input: number | string): string {
  return String(input).replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)] ?? d);
}

const JUZ_ORDINALS = [
  "",
  "الجزء الأول",
  "الجزء الثاني",
  "الجزء الثالث",
  "الجزء الرابع",
  "الجزء الخامس",
  "الجزء السادس",
  "الجزء السابع",
  "الجزء الثامن",
  "الجزء التاسع",
  "الجزء العاشر",
  "الجزء الحادي عشر",
  "الجزء الثاني عشر",
  "الجزء الثالث عشر",
  "الجزء الرابع عشر",
  "الجزء الخامس عشر",
  "الجزء السادس عشر",
  "الجزء السابع عشر",
  "الجزء الثامن عشر",
  "الجزء التاسع عشر",
  "الجزء العشرون",
  "الجزء الحادي والعشرون",
  "الجزء الثاني والعشرون",
  "الجزء الثالث والعشرون",
  "الجزء الرابع والعشرون",
  "الجزء الخامس والعشرون",
  "الجزء السادس والعشرون",
  "الجزء السابع والعشرون",
  "الجزء الثامن والعشرون",
  "الجزء التاسع والعشرون",
  "الجزء الثلاثون",
];

export function juzLabel(n: number | null | undefined): string {
  if (!n || n < 1 || n > 30) return "";
  return JUZ_ORDINALS[n] ?? `الجزء ${toArabicDigits(n)}`;
}

export function getTodayCalendarParts(date: Date = new Date()): {
  hijriMonth: string;
  hijriDay: string;
  gregMonth: string;
  gregDay: string;
} {
  try {
    const hijriParts = new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura", {
      month: "long",
      day: "numeric",
    }).formatToParts(date);
    const hijriMonth =
      hijriParts.find((p) => p.type === "month")?.value ?? "رجب";
    const hijriDay =
      hijriParts.find((p) => p.type === "day")?.value ?? toArabicDigits(1);

    const gregParts = new Intl.DateTimeFormat("ar-EG", {
      month: "long",
      day: "numeric",
    }).formatToParts(date);
    const gregMonth =
      gregParts.find((p) => p.type === "month")?.value ?? "يناير";
    const gregDay =
      gregParts.find((p) => p.type === "day")?.value ?? toArabicDigits(1);

    return { hijriMonth, hijriDay, gregMonth, gregDay };
  } catch {
    return {
      hijriMonth: "رجب",
      hijriDay: toArabicDigits(date.getDate()),
      gregMonth: "يناير",
      gregDay: toArabicDigits(date.getDate()),
    };
  }
}

export interface DailyAyahRef {
  surah: number;
  ayah: number;
  page: number;
}

export const DAILY_AYAH_REFS: DailyAyahRef[] = [
  { surah: 3, ayah: 92, page: 62 },
  { surah: 2, ayah: 186, page: 29 },
  { surah: 94, ayah: 5, page: 596 },
  { surah: 13, ayah: 28, page: 252 },
  { surah: 39, ayah: 53, page: 464 },
  { surah: 65, ayah: 3, page: 558 },
  { surah: 16, ayah: 97, page: 278 },
  { surah: 2, ayah: 286, page: 49 },
  { surah: 29, ayah: 69, page: 404 },
  { surah: 55, ayah: 60, page: 533 },
];

export function getDailyAyahRef(date: Date = new Date()): DailyAyahRef {
  const dayIndex = Math.floor(date.getTime() / 86400000);
  return DAILY_AYAH_REFS[Math.abs(dayIndex) % DAILY_AYAH_REFS.length];
}
