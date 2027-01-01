export type AppLocale = "ar" | "en";

export interface UiStrings {
  settings: string;
  back: string;
  close: string;
  today: string;
  search: string;
  hifzMode: string;
  spreadMode: string;
  singlePage: string;
  shortcuts: string;
  indexDrawer: string;
  bookmarksNotes: string;
  page: string;
  juz: string;
  // Drawer tabs
  tabSurahs: string;
  tabStudy: string;
  tabKhatmah: string;
  tabBookmarks: string;
  tabFavorites: string;
  tabNotes: string;
  filterIndexPlaceholder: string;
  // Study tab
  studySajdahs: string;
  studyTopics: string;
  studyMutashabihat: string;
  studyRevelation: string;
  sajdahSubtitle: string;
  makki: string;
  madani: string;
  allSurahs: string;
  surahsCount: string;
  // Settings
  secInterface: string;
  themeLabel: string;
  themeSystem: string;
  themeLight: string;
  themeDark: string;
  oledLabel: string;
  oledDesc: string;
  secTypography: string;
  appLanguage: string;
  thematicLabel: string;
  thematicDesc: string;
  ornamentStyle: string;
  secComfort: string;
  brightness: string;
  warmTint: string;
  autoTurn: string;
  autoTurnOff: string;
  secOther: string;
  reminders: string;
  restoreBackup: string;
  createBackup: string;
  offlineStorage: string;
  // Audio
  audioSettingsTitle: string;
  repeatAyah: string;
  shadowingGap: string;
  shadowingGapDesc: string;
  shadowingOff: string;
  shadowingAuto: string;
  rangeLoop: string;
  rangeThisPage: string;
  rangeCrossPage: string;
  rangeActive: string;
  rangeEnable: string;
  rangeFrom: string;
  rangeTo: string;
  rangePlay: string;
  playbackSpeed: string;
  sleepTimer: string;
  sleepOff: string;
  sleepEndPage: string;
  // Share Studio
  shareTitle: string;
  ayahTextLabel: string;
  withDiacritics: string;
  withoutDiacritics: string;
  cardRatio: string;
  ratioPortrait: string;
  ratioSquare: string;
  ratioStory: string;
  includeTranslation: string;
  translationLabelPrefix: string;
  copyText: string;
  savePng: string;
  share: string;
  longTapSetting: string;
  longTapDesc: string;
  shortTapSetting: string;
  shortTapDesc: string;
}

const AR: UiStrings = {
  settings: "الإعدادات",
  back: "رجوع",
  close: "إغلاق",
  today: "اليوم",
  search: "بحث",
  hifzMode: "وضع اختبار الحفظ",
  spreadMode: "عرض صفحتين",
  singlePage: "عرض صفحة واحدة",
  shortcuts: "اختصارات لوحة المفاتيح",
  indexDrawer: "الفهرس",
  bookmarksNotes: "الفواصل والملاحظات",
  page: "ص",
  juz: "الجزء",
  tabSurahs: "السور",
  tabStudy: "الدراسة",
  tabKhatmah: "الختمة",
  tabBookmarks: "الفواصل",
  tabFavorites: "مميزة بنجمة",
  tabNotes: "الملاحظات",
  filterIndexPlaceholder: "تصفية باسم السورة أو رقمها أو الصفحة...",
  studySajdahs: "السجدات",
  studyTopics: "المواضيع",
  studyMutashabihat: "متشابهات",
  studyRevelation: "النزول",
  sajdahSubtitle: "مواضع سجود التلاوة في رواية حفص عن عاصم (١٥ موضعاً)",
  makki: "مكية",
  madani: "مدنية",
  allSurahs: "الكل",
  surahsCount: "سورة",
  secInterface: "الواجهة",
  themeLabel: "المظهر",
  themeSystem: "تلقائي (النظام)",
  themeLight: "نهاري",
  themeDark: "داكن",
  oledLabel: "خلفية سوداء للمظهر الداكن",
  oledDesc: "خلفية مصحف سوداء تماماً عند تفعيل المظهر الداكن.",
  secTypography: "مظهر الخط واللغة",
  appLanguage: "لغة الواجهة",
  thematicLabel: "التفصيل الموضوعي",
  thematicDesc: "تمييز علامات الوقف والضبط ورؤوس الآيات بألوان متدرجة.",
  ornamentStyle: "زخرفة ترويسة السور",
  secComfort: "راحة القراءة",
  brightness: "إضاءة الصفحة",
  warmTint: "دفء الورق (سيبيا)",
  autoTurn: "تقليب تلقائي للصفحة",
  autoTurnOff: "إيقاف",
  secOther: "أخرى",
  reminders: "التذكيرات",
  restoreBackup: "استعادة نسخة احتياطية",
  createBackup: "إنشاء نسخة احتياطية",
  offlineStorage: "التخزين دون اتصال",
  audioSettingsTitle: "إعدادات التلاوة والحفظ",
  repeatAyah: "تكرار الآية",
  shadowingGap: "سكتة الترديد (للحفظ)",
  shadowingGapDesc: "وقفة صامتة بعد كل آية للترديد خلف القارئ",
  shadowingOff: "إيقاف",
  shadowingAuto: "تلقائي",
  rangeLoop: "تكرار نطاق آيات",
  rangeThisPage: "هذه الصفحة",
  rangeCrossPage: "نطاق موسّع",
  rangeActive: "مفعّل",
  rangeEnable: "تفعيل",
  rangeFrom: "من الآية",
  rangeTo: "إلى الآية",
  rangePlay: "تشغيل وتكرار النطاق المحدد",
  playbackSpeed: "سرعة التلاوة",
  sleepTimer: "مؤقت النوم",
  sleepOff: "إيقاف",
  sleepEndPage: "نهاية الصفحة",
  shareTitle: "مشاركة الآية وبطاقة التصميم",
  ayahTextLabel: "نص الآية",
  withDiacritics: "بالتشكيل",
  withoutDiacritics: "بدون تشكيل",
  cardRatio: "مقاس البطاقة",
  ratioPortrait: "٤:٥ منشور",
  ratioSquare: "١:١ مربع",
  ratioStory: "٩:١٦ قصة",
  includeTranslation: "إرفاق ترجمة لمعاني القرآن الكريم",
  translationLabelPrefix: "ترجمة لمعاني القرآن الكريم — Sahih International",
  copyText: "نسخ النص",
  savePng: "حفظ PNG",
  share: "مشاركة",
  longTapSetting: "الضغط الطويل (فتح قائمة الكلمة/الآية)",
  longTapDesc: "السماح بفتح قائمة الكلمة أو تفاصيل الآية عند الضغط المطول.",
  shortTapSetting: "النقر الخفيف (إظهار/إخفاء الأزرار)",
  shortTapDesc: "السماح بإظهار أو إخفاء أشرطة التحكم عند النقر على المساحات الفارغة.",
};

const EN: UiStrings = {
  settings: "Settings",
  back: "Back",
  close: "Close",
  today: "Today",
  search: "Search",
  hifzMode: "Memorization Mode",
  spreadMode: "Two-page spread",
  singlePage: "Single page view",
  shortcuts: "Keyboard shortcuts",
  indexDrawer: "Index",
  bookmarksNotes: "Bookmarks & Notes",
  page: "p.",
  juz: "Juz",
  tabSurahs: "Surahs",
  tabStudy: "Study",
  tabKhatmah: "Khatmah",
  tabBookmarks: "Bookmarks",
  tabFavorites: "Starred",
  tabNotes: "Notes",
  filterIndexPlaceholder: "Filter by Surah name, number, or page...",
  studySajdahs: "Sajdahs",
  studyTopics: "Topics",
  studyMutashabihat: "Similar",
  studyRevelation: "Revelation",
  sajdahSubtitle: "Recitation prostration verses in Hafs (15 places)",
  makki: "Makki",
  madani: "Madani",
  allSurahs: "All",
  surahsCount: "surahs",
  secInterface: "Appearance",
  themeLabel: "Theme",
  themeSystem: "System default",
  themeLight: "Light",
  themeDark: "Dark",
  oledLabel: "True black dark mode",
  oledDesc: "Use a pure OLED black page background in dark mode.",
  secTypography: "Typography & Language",
  appLanguage: "Interface language",
  thematicLabel: "Diacritic shading",
  thematicDesc: "Subtly distinguish stop signs, vowels, and verse markers.",
  ornamentStyle: "Surah header ornament",
  secComfort: "Reading Comfort",
  brightness: "Page brightness",
  warmTint: "Warm paper tint (sepia)",
  autoTurn: "Hands-free auto turn",
  autoTurnOff: "Off",
  secOther: "More",
  reminders: "Daily reminders",
  restoreBackup: "Restore backup",
  createBackup: "Create backup",
  offlineStorage: "Offline storage",
  audioSettingsTitle: "Recitation & Hifz Audio",
  repeatAyah: "Repeat ayah",
  shadowingGap: "Shadowing pause gap",
  shadowingGapDesc: "Silent pause after each ayah so you can repeat aloud",
  shadowingOff: "Off",
  shadowingAuto: "Auto",
  rangeLoop: "Ayah range loop",
  rangeThisPage: "This page",
  rangeCrossPage: "Cross-page",
  rangeActive: "Active",
  rangeEnable: "Enable",
  rangeFrom: "From ayah",
  rangeTo: "To ayah",
  rangePlay: "Play & loop selected range",
  playbackSpeed: "Speed",
  sleepTimer: "Sleep timer",
  sleepOff: "Off",
  sleepEndPage: "End of page",
  shareTitle: "Share Ayah & Card Studio",
  ayahTextLabel: "Ayah script",
  withDiacritics: "With tashkeel",
  withoutDiacritics: "Plain script",
  cardRatio: "Aspect ratio",
  ratioPortrait: "4:5 Post",
  ratioSquare: "1:1 Square",
  ratioStory: "9:16 Story",
  includeTranslation: "Include translation of meanings",
  translationLabelPrefix: "Translation of the meanings of the Quran — Sahih International",
  copyText: "Copy text",
  savePng: "Save PNG",
  share: "Share",
  longTapSetting: "Long tap (Word/Ayah menu)",
  longTapDesc: "Allow opening the word dictionary or ayah sheet on long press.",
  shortTapSetting: "Short tap (Toggle chrome UI)",
  shortTapDesc: "Allow showing or hiding navigation controls on tap.",
};

export function getUiStrings(locale: AppLocale): UiStrings {
  return locale === "en" ? EN : AR;
}
