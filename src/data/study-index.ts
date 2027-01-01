/**
 * Reference-only study index for Momken Quran.
 * Contains ONLY Surah:Ayah numeric coordinates and brief study labels.
 * No Qur'anic text is hardcoded here — exact page numbers and verse texts
 * are always resolved at runtime from the QVP v0.9.0 WASM atlas/engine.
 */

export interface SajdahRef {
  id: number;
  surah: number;
  ayah: number;
  noteAr: string;
  noteEn: string;
}

export const HAFS_SAJDAH_REFS: SajdahRef[] = [
  { id: 1, surah: 7, ayah: 206, noteAr: "سنة مؤكدة", noteEn: "Recommended" },
  { id: 2, surah: 13, ayah: 15, noteAr: "سنة مؤكدة", noteEn: "Recommended" },
  { id: 3, surah: 16, ayah: 50, noteAr: "سنة مؤكدة", noteEn: "Recommended" },
  { id: 4, surah: 17, ayah: 109, noteAr: "سنة مؤكدة", noteEn: "Recommended" },
  { id: 5, surah: 19, ayah: 58, noteAr: "سنة مؤكدة", noteEn: "Recommended" },
  { id: 6, surah: 22, ayah: 18, noteAr: "سنة مؤكدة", noteEn: "Recommended" },
  { id: 7, surah: 22, ayah: 77, noteAr: "سنة عند الجمهور", noteEn: "Majority view" },
  { id: 8, surah: 25, ayah: 60, noteAr: "سنة مؤكدة", noteEn: "Recommended" },
  { id: 9, surah: 27, ayah: 26, noteAr: "سنة مؤكدة", noteEn: "Recommended" },
  { id: 10, surah: 32, ayah: 15, noteAr: "سنة مؤكدة", noteEn: "Recommended" },
  { id: 11, surah: 38, ayah: 24, noteAr: "سجدة شكر / عند الجمهور", noteEn: "Gratitude prostration" },
  { id: 12, surah: 41, ayah: 38, noteAr: "سنة مؤكدة", noteEn: "Recommended" },
  { id: 13, surah: 53, ayah: 62, noteAr: "سنة مؤكدة", noteEn: "Recommended" },
  { id: 14, surah: 84, ayah: 21, noteAr: "سنة مؤكدة", noteEn: "Recommended" },
  { id: 15, surah: 96, ayah: 19, noteAr: "سنة مؤكدة", noteEn: "Recommended" },
];

export interface StudyTopicGroup {
  id: string;
  titleAr: string;
  titleEn: string;
  refs: Array<{
    surah: number;
    ayah: number;
    labelAr: string;
    labelEn: string;
  }>;
}

export const STUDY_TOPICS: StudyTopicGroup[] = [
  {
    id: "greatest",
    titleAr: "أعظم الآيات والسور الجامعة",
    titleEn: "Greatest & Foundational Verses",
    refs: [
      { surah: 1, ayah: 1, labelAr: "أم الكتاب (الفاتحة)", labelEn: "The Opening" },
      { surah: 2, ayah: 255, labelAr: "آية الكرسي", labelEn: "Ayat al-Kursi" },
      { surah: 2, ayah: 285, labelAr: "خواتيم سورة البقرة", labelEn: "Final verses of Al-Baqarah" },
      { surah: 24, ayah: 35, labelAr: "آية النور", labelEn: "Verse of Light" },
      { surah: 59, ayah: 22, labelAr: "أواخر سورة الحشر", labelEn: "Closing verses of Al-Hashr" },
    ],
  },
  {
    id: "sakeenah",
    titleAr: "آيات السكينة والطمأنينة",
    titleEn: "Tranquility & Comfort",
    refs: [
      { surah: 2, ayah: 248, labelAr: "إنزال السكينة", labelEn: "Descent of tranquility" },
      { surah: 9, ayah: 40, labelAr: "معية الله والسكينة", labelEn: "Divine companionship" },
      { surah: 13, ayah: 28, labelAr: "طمأنينة القلوب بذكر الله", labelEn: "Hearts at rest in remembrance" },
      { surah: 48, ayah: 4, labelAr: "السكينة في قلوب المؤمنين", labelEn: "Calm sent into believers' hearts" },
      { surah: 94, ayah: 5, labelAr: "مع العسر يسراً", labelEn: "With hardship comes ease" },
    ],
  },
  {
    id: "duas",
    titleAr: "أدعية قرآنية مأثورة",
    titleEn: "Prophetic & Quranic Duas",
    refs: [
      { surah: 2, ayah: 201, labelAr: "دعاء الخير في الدنيا والآخرة", labelEn: "Good in both worlds" },
      { surah: 3, ayah: 8, labelAr: "دعاء الثبات والهداية", labelEn: "Steadfastness of the heart" },
      { surah: 14, ayah: 40, labelAr: "دعاء إقامة الصلاة", labelEn: "Establishing prayer" },
      { surah: 20, ayah: 114, labelAr: "دعاء الزيادة في العلم", labelEn: "Increase in knowledge" },
      { surah: 25, ayah: 74, labelAr: "دعاء قرة الأعين للأهل", labelEn: "Righteous family & offspring" },
    ],
  },
  {
    id: "patience",
    titleAr: "الصبر والتوكل وحسن الظن",
    titleEn: "Patience & Reliance",
    refs: [
      { surah: 2, ayah: 153, labelAr: "الاستعانة بالصبر والصلاة", labelEn: "Seek help through patience & prayer" },
      { surah: 3, ayah: 159, labelAr: "التوكل على الله", labelEn: "Trust in God" },
      { surah: 39, ayah: 53, labelAr: "الرجاء في رحمة الله", labelEn: "Hope in divine mercy" },
      { surah: 65, ayah: 3, labelAr: "الكفاية لمن توكل", labelEn: "Sufficiency for the trusting" },
    ],
  },
  {
    id: "parents",
    titleAr: "بر الوالدين وصلة الرحم",
    titleEn: "Honoring Parents & Family",
    refs: [
      { surah: 17, ayah: 23, labelAr: "الإحسان إلى الوالدين", labelEn: "Kindness to parents" },
      { surah: 31, ayah: 14, labelAr: "وصية لقمان وشكر الوالدين", labelEn: "Gratitude to parents" },
      { surah: 46, ayah: 15, labelAr: "الدعاء للوالدين", labelEn: "Supplication for parents" },
    ],
  },
];

export interface MutashabihatPair {
  id: string;
  titleAr: string;
  titleEn: string;
  noteAr: string;
  noteEn: string;
  refs: Array<{ surah: number; ayah: number }>;
}

export const MUTASHABIHAT_PAIRS: MutashabihatPair[] = [
  {
    id: "adam-garden",
    titleAr: "موضع قصة آدم في الجنة",
    titleEn: "Adam in the Garden",
    noteAr: "انتبه للفارق بين (فكلا منها) في البقرة و(فكلا من حيث) في الأعراف.",
    noteEn: "Compare the wording opening between Al-Baqarah and Al-A'raf.",
    refs: [
      { surah: 2, ayah: 35 },
      { surah: 7, ayah: 19 },
    ],
  },
  {
    id: "gate-entry",
    titleAr: "موضع دخول القرية وسجداً",
    titleEn: "Entering the Gate",
    noteAr: "تأمل ترتيب (رغداً) و(حيث شئتم) بين السورتين.",
    noteEn: "Watch the phrasing order of abundance between the two surahs.",
    refs: [
      { surah: 2, ayah: 58 },
      { surah: 7, ayah: 161 },
    ],
  },
  {
    id: "affirm-prophets",
    titleAr: "آية الإيمان بالرسل",
    titleEn: "Belief in the Prophets",
    noteAr: "في البقرة (قولوا آمنا) بلفظ الجمع، وفي آل عمران (قل آمنا) بالمفرد.",
    noteEn: "Plural command in Al-Baqarah vs. singular command in Ali 'Imran.",
    refs: [
      { surah: 2, ayah: 136 },
      { surah: 3, ayah: 84 },
    ],
  },
  {
    id: "dietary-rule",
    titleAr: "حصر المحرمات الأربع",
    titleEn: "Forbidden Foods Lists",
    noteAr: "قارن بين بداية الآية وتتمة المغفرة والرحمة في السور الأربع.",
    noteEn: "Compare the opening and closing divine attributes across all four.",
    refs: [
      { surah: 2, ayah: 173 },
      { surah: 5, ayah: 3 },
      { surah: 6, ayah: 145 },
      { surah: 16, ayah: 115 },
    ],
  },
  {
    id: "moses-staff",
    titleAr: "آيات إلقاء عصا موسى",
    titleEn: "Staff of Musa",
    noteAr: "انتبه لتعبير (ثعبان مبين) مقابل (كأنها جان).",
    noteEn: "Distinguish the descriptive similes across the three accounts.",
    refs: [
      { surah: 7, ayah: 107 },
      { surah: 26, ayah: 32 },
      { surah: 27, ayah: 10 },
    ],
  },
  {
    id: "call-to-quran",
    titleAr: "افتتاحية (لا ريب فيه / ذلك الكتاب)",
    titleEn: "Book Openings",
    noteAr: "قارن بين افتتاحيات الحواميم والطواسين والبقرة والسجدة.",
    noteEn: "Compare openings affirming the revelation in Al-Baqarah & As-Sajdah.",
    refs: [
      { surah: 2, ayah: 2 },
      { surah: 32, ayah: 2 },
    ],
  },
];
