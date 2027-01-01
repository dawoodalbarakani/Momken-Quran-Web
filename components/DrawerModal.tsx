"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Bookmark,
  BookOpen,
  CheckCircle2,
  Clock,
  FileText,
  Flame,
  List,
  Search,
  Star,
  Trash2,
  Trophy,
  X,
} from "lucide-react";
import StudyTabPanel from "@/components/StudyTabPanel";
import type { QvpAtlas, QvpDivisionInfo, QvpSurahInfo } from "@/src/qvp/types";
import type {
  AyahNote,
  BookmarkEntry,
  FavoriteAyah,
  HifzReviewEntry,
  HistoryEntry,
  KhatmahState,
} from "@/src/storage/reader-store";
import { juzLabel, toArabicDigits } from "@/src/utils/arabic";
import { formatRelativeReview, getDueHifzReviews } from "@/src/utils/hifz";
import { getUiStrings, type AppLocale } from "@/src/utils/i18n";
import { FADE_BACKDROP, SPRING_SHEET, SPRING_TAB } from "@/src/utils/motion";
import { localDateKey } from "@/src/utils/reminders";

function normalizeArabicFilter(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[إأآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
}

export type DrawerTab =
  | "surahs"
  | "study"
  | "khatmah"
  | "bookmarks"
  | "favorites"
  | "notes";

interface DrawerModalProps {
  initialTab?: DrawerTab;
  atlas: QvpAtlas | null;
  currentPage: number;
  currentSurahNumber: number | null;
  greenBookmark: BookmarkEntry | null;
  bookmarks: BookmarkEntry[];
  favorites: FavoriteAyah[];
  notes: AyahNote[];
  history: HistoryEntry[];
  khatmah: KhatmahState;
  hifzReviews: HifzReviewEntry[];
  locale?: AppLocale;
  isDark: boolean;
  oledBlack: boolean;
  onSelectPage: (page: number, ayah?: { surah: number; ayah: number }) => void;
  onRemoveBookmark: (id: string) => void;
  onRemoveFavorite: (id: string) => void;
  onRemoveNote: (id: string) => void;
  onRemoveHifzReview?: (page: number) => void;
  onToggleCurrentPageKhatmah: () => void;
  onUpdateKhatmahDays: (days: number) => void;
  onResetKhatmah: () => void;
  onClose: () => void;
}

function revelationLabel(place: string): string {
  const lower = place.toLowerCase();
  if (lower.includes("makk") || place === "مكية") return "مكية";
  if (lower.includes("madin") || place === "مدنية") return "مدنية";
  return place;
}

export default function DrawerModal({
  initialTab = "surahs",
  atlas,
  currentPage,
  currentSurahNumber,
  greenBookmark,
  bookmarks,
  favorites,
  notes,
  history,
  khatmah,
  hifzReviews,
  locale = "ar",
  isDark,
  oledBlack,
  onSelectPage,
  onRemoveBookmark,
  onRemoveFavorite,
  onRemoveNote,
  onRemoveHifzReview,
  onToggleCurrentPageKhatmah,
  onUpdateKhatmahDays,
  onResetKhatmah,
  onClose,
}: DrawerModalProps) {
  const t = getUiStrings(locale);
  const [tab, setTab] = useState<DrawerTab>(initialTab);
  const [indexMode, setIndexMode] = useState<"surahs" | "quarters">("surahs");
  const [indexQuery, setIndexQuery] = useState("");
  const [confirmResetKhatmah, setConfirmResetKhatmah] = useState(false);

  const surahsByJuz = useMemo(() => {
    if (!atlas) return [];
    const surahs = atlas.surahs();
    const groups: Array<{ juz: number; items: QvpSurahInfo[] }> = [];
    let lastJuz = -1;
    for (const s of surahs) {
      const j = atlas.juzOf(s.number, 1) ?? 1;
      if (j !== lastJuz) {
        groups.push({ juz: j, items: [s] });
        lastJuz = j;
      } else {
        groups[groups.length - 1].items.push(s);
      }
    }
    return groups;
  }, [atlas]);

  const quartersByJuz = useMemo(() => {
    if (!atlas) return [];
    const groups: Array<{
      juz: number;
      items: Array<{ quarterNumber: number; info: QvpDivisionInfo; surahName: string }>;
    }> = [];
    for (let q = 1; q <= 240; q++) {
      const info = atlas.rubuAlHizb(q);
      if (!info) continue;
      const juz = Math.ceil(q / 8);
      const surahName = atlas.surah(info.surah)?.arabic ?? `سورة ${info.surah}`;
      let group = groups[groups.length - 1];
      if (!group || group.juz !== juz) {
        group = { juz, items: [] };
        groups.push(group);
      }
      group.items.push({ quarterNumber: q, info, surahName });
    }
    return groups;
  }, [atlas]);

  const normalizedQuery = useMemo(
    () => normalizeArabicFilter(indexQuery),
    [indexQuery]
  );

  const filteredSurahsByJuz = useMemo(() => {
    if (!normalizedQuery) return surahsByJuz;
    return surahsByJuz
      .map((group) => ({
        ...group,
        items: group.items.filter((s) => {
          const nameNorm = normalizeArabicFilter(s.arabic);
          const engNorm = s.english.toLowerCase();
          return (
            nameNorm.includes(normalizedQuery) ||
            engNorm.includes(normalizedQuery) ||
            String(s.number) === normalizedQuery ||
            String(s.page) === normalizedQuery ||
            String(group.juz) === normalizedQuery
          );
        }),
      }))
      .filter((g) => g.items.length > 0);
  }, [normalizedQuery, surahsByJuz]);

  const filteredQuartersByJuz = useMemo(() => {
    if (!normalizedQuery) return quartersByJuz;
    return quartersByJuz
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => {
          const nameNorm = normalizeArabicFilter(item.surahName);
          return (
            nameNorm.includes(normalizedQuery) ||
            String(item.quarterNumber) === normalizedQuery ||
            String(group.juz) === normalizedQuery ||
            String(item.info.page) === normalizedQuery
          );
        }),
      }))
      .filter((g) => g.items.length > 0);
  }, [normalizedQuery, quartersByJuz]);

  const juzJumpList = useMemo(() => {
    if (!atlas) return [];
    const list: Array<{ juz: number; page: number }> = [];
    for (let j = 1; j <= 30; j++) {
      const q = (j - 1) * 8 + 1;
      const info = atlas.rubuAlHizb(q);
      if (info) list.push({ juz: j, page: info.page });
    }
    return list;
  }, [atlas]);

  const khatmahStats = useMemo(() => {
    const log = khatmah.dailyLog ?? {};
    const now = new Date();
    const todayKey = localDateKey(now);
    const todayPages = log[todayKey] ?? 0;

    // Last 14 days bars (oldest -> newest, displayed RTL right-to-left)
    const days: Array<{ key: string; label: string; count: number }> = [];
    let maxCount = 1;
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const k = localDateKey(d);
      const count = log[k] ?? 0;
      if (count > maxCount) maxCount = count;
      days.push({
        key: k,
        label: toArabicDigits(d.getDate()),
        count,
      });
    }

    // Current streak (consecutive days ending today or yesterday)
    let currentStreak = 0;
    const cursor = new Date(now);
    if ((log[localDateKey(cursor)] ?? 0) === 0) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while ((log[localDateKey(cursor)] ?? 0) > 0) {
      currentStreak++;
      cursor.setDate(cursor.getDate() - 1);
      if (currentStreak > 3650) break;
    }

    // Best streak across recorded keys
    const activeDates = Object.entries(log)
      .filter(([, count]) => count > 0)
      .map(([dateStr]) => dateStr)
      .sort();
    let bestStreak = 0;
    let run = 0;
    let prevMs: number | null = null;
    for (const ds of activeDates) {
      const ms = new Date(`${ds}T00:00:00`).getTime();
      if (prevMs !== null && Math.round((ms - prevMs) / 86400000) === 1) {
        run++;
      } else {
        run = 1;
      }
      if (run > bestStreak) bestStreak = run;
      prevMs = ms;
    }

    return {
      todayPages,
      days,
      maxCount,
      currentStreak,
      bestStreak,
      activeDayCount: activeDates.length,
    };
  }, [khatmah.dailyLog]);

  const drawerBg = isDark
    ? oledBlack
      ? "bg-[#0B0B0B] text-[#ECE7DC]"
      : "bg-[#1F221E] text-[#ECE7DC]"
    : "bg-[#FAF6EE] text-[#24201B]";
  const cardBg = isDark
    ? oledBlack
      ? "bg-[#171717]"
      : "bg-[#2A2E29]"
    : "bg-white";
  const accent = isDark ? "text-[#7FD1A6]" : "text-[#176B45]";
  const accentBg = isDark ? "bg-[#176B45]" : "bg-[#176B45]";
  const muted = isDark ? "text-[#ECE7DC]/60" : "text-[#8B7B65]";
  const badgeMuted = isDark ? "bg-white/10 text-[#ECE7DC]" : "bg-[#DDD5C7] text-[#5D5346]";

  const khatmahDone = khatmah.completedPages.length;
  const khatmahPct = Math.round((khatmahDone / 604) * 100);
  const dailyPages = Math.max(1, Math.ceil(604 / khatmah.targetDays));
  const isCurrentPageDone = khatmah.completedPages.includes(currentPage);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={FADE_BACKDROP}
      className="fixed inset-0 z-40 flex justify-start bg-black/40 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <motion.aside
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={SPRING_SHEET}
        onClick={(e) => e.stopPropagation()}
        className={`flex h-full w-[86vw] max-w-[420px] flex-col shadow-2xl ${drawerBg}`}
      >
        {/* Content Area */}
        <div className="flex-1 overflow-y-auto px-5 pb-4 pt-6">
          {tab === "surahs" && (
            <div className="flex flex-col">
              {/* Top Segmented Toggle with sliding active indicator */}
              <div className="relative mx-auto mb-5 grid w-60 grid-cols-2 rounded-xl border border-[#176B45]/80 p-0.5">
                {(
                  [
                    { id: "surahs", label: "السور" },
                    { id: "quarters", label: "الأرباع" },
                  ] as const
                ).map((item) => {
                  const active = indexMode === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setIndexMode(item.id)}
                      className={`relative z-10 rounded-lg py-1.5 text-sm font-medium transition-colors ${
                        active ? "text-white" : ""
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="drawer-index-pill"
                          transition={SPRING_TAB}
                          className={`absolute inset-0 -z-10 rounded-lg ${accentBg}`}
                        />
                      )}
                      {item.label}
                    </button>
                  );
                })}
              </div>

              <h2 className="mb-3 text-2xl font-bold">الفهرس</h2>

              {/* Instant Filter Input */}
              <div className="relative mb-3">
                <Search
                  className={`pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 ${muted}`}
                />
                <input
                  type="text"
                  value={indexQuery}
                  onChange={(e) => setIndexQuery(e.target.value)}
                  placeholder={
                    indexMode === "surahs"
                      ? "تصفية باسم السورة أو رقمها أو الصفحة..."
                      : "تصفية باسم السورة أو رقم الربع أو الجزء..."
                  }
                  aria-label="تصفية الفهرس"
                  className={`w-full rounded-xl border border-black/10 py-2 pl-9 pr-9 text-sm outline-none transition-colors focus:border-[#176B45] dark:border-white/10 ${cardBg}`}
                />
                {indexQuery && (
                  <button
                    type="button"
                    onClick={() => setIndexQuery("")}
                    aria-label="مسح التصفية"
                    className={`absolute left-2 top-1/2 -translate-y-1/2 rounded-full p-1 hover:bg-black/5 dark:hover:bg-white/10 ${muted}`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Quick Juz 1-30 Jump Strip */}
              {!normalizedQuery && juzJumpList.length > 0 && (
                <div className="mb-3 flex gap-1.5 overflow-x-auto pb-1">
                  {juzJumpList.map((j) => (
                    <button
                      key={j.juz}
                      type="button"
                      onClick={() => {
                        onSelectPage(j.page);
                        onClose();
                      }}
                      title={`الانتقال إلى الجزء ${toArabicDigits(j.juz)} (ص ${toArabicDigits(j.page)})`}
                      className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold tabular-nums transition-colors ${
                        isDark
                          ? "bg-white/8 text-[#ECE7DC] hover:bg-[#176B45] hover:text-white"
                          : "bg-black/5 text-[#24201B] hover:bg-[#176B45] hover:text-white"
                      }`}
                    >
                      ج {toArabicDigits(j.juz)}
                    </button>
                  ))}
                </div>
              )}

              {indexMode === "surahs" ? (
                filteredSurahsByJuz.length === 0 ? (
                  <p className={`py-10 text-center text-sm ${muted}`}>
                    لا توجد سور مطابقة للتصفية الحالية.
                  </p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {filteredSurahsByJuz.map((group) => (
                      <div key={group.juz} className="flex flex-col">
                        <div className={`py-1.5 text-sm font-medium ${muted}`}>
                          {juzLabel(group.juz)}
                        </div>
                        <div className="flex flex-col gap-1">
                          {group.items.map((s) => {
                            const isCurrent = currentSurahNumber === s.number;
                            return (
                              <button
                                key={s.number}
                                type="button"
                                onClick={() => {
                                  onSelectPage(s.page);
                                  onClose();
                                }}
                                className="flex items-center gap-3.5 rounded-xl px-1 py-2.5 text-right transition-colors hover:bg-black/[0.04] dark:hover:bg-white/[0.04]"
                              >
                                <span
                                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                                    isCurrent
                                      ? `${accentBg} text-white`
                                      : badgeMuted
                                  }`}
                                >
                                  {toArabicDigits(s.number)}
                                </span>
                                <div className="min-w-0 flex-1">
                                  <div className="text-lg font-semibold leading-snug">
                                    {s.arabic}
                                  </div>
                                  <div className={`text-xs ${muted}`}>
                                    الصفحة {toArabicDigits(s.page)} - آياتها{" "}
                                    {toArabicDigits(s.ayahCount)} -{" "}
                                    {revelationLabel(s.place)}
                                  </div>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )
              ) : filteredQuartersByJuz.length === 0 ? (
                <p className={`py-10 text-center text-sm ${muted}`}>
                  لا توجد أرباع مطابقة للتصفية الحالية.
                </p>
              ) : (
                <div className="flex flex-col gap-3">
                  {filteredQuartersByJuz.map((group) => (
                    <div key={group.juz} className="flex flex-col">
                      <div className={`py-1.5 text-sm font-medium ${muted}`}>
                        {juzLabel(group.juz)}
                      </div>
                      <div className="flex flex-col gap-1">
                        {group.items.map(({ quarterNumber, info, surahName }) => (
                          <button
                            key={quarterNumber}
                            type="button"
                            onClick={() => {
                              onSelectPage(info.page, {
                                surah: info.surah,
                                ayah: info.ayah,
                              });
                              onClose();
                            }}
                            className="flex items-center justify-between gap-3 rounded-xl px-1 py-2.5 text-right transition-colors hover:bg-black/[0.04] dark:hover:bg-white/[0.04]"
                          >
                            <div className="flex items-center gap-3">
                              <span
                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${badgeMuted}`}
                              >
                                {toArabicDigits(quarterNumber)}
                              </span>
                              <div>
                                <div className="text-base font-semibold">
                                  الربع {toArabicDigits(quarterNumber)}
                                </div>
                                <div className={`text-xs ${muted}`}>
                                  سورة {surahName} • آية{" "}
                                  {toArabicDigits(info.ayah)}
                                </div>
                              </div>
                            </div>
                            <span className={`text-xs ${muted}`}>
                              ص {toArabicDigits(info.page)}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "khatmah" && (
            <div className="flex flex-col gap-4">
              <h2 className="text-2xl font-bold">الختمة والإحصائيات</h2>

              <div className={`rounded-2xl p-4 shadow-xs ${cardBg}`}>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-semibold">التقدم الحالي</span>
                  <span className={`text-sm font-bold tabular-nums ${accent}`}>
                    {toArabicDigits(khatmahPct)}٪
                  </span>
                </div>
                <div className="mb-3 h-2.5 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                  <div
                    className={`h-full rounded-full transition-all ${accentBg}`}
                    style={{ width: `${khatmahPct}%` }}
                  />
                </div>
                <div className={`text-xs ${muted}`}>
                  تمت قراءة {toArabicDigits(khatmahDone)} من أصل ٦٠٤ صفحة •
                  الورد اليومي المقترح: {toArabicDigits(dailyPages)} صفحة
                </div>
                {khatmahDone < 604 && dailyPages > 0 && (
                  <div className={`mt-1 text-[11px] ${muted}`}>
                    موعد الختم المتوقع:{" "}
                    {new Date(
                      Date.now() +
                        Math.ceil((604 - khatmahDone) / dailyPages) * 86400000
                    ).toLocaleDateString("ar-EG-u-nu-arab", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </div>
                )}
              </div>

              {/* Streak & Daily Counters */}
              <div className="grid grid-cols-3 gap-2">
                <div className={`rounded-2xl p-3 text-center shadow-xs ${cardBg}`}>
                  <Flame className="mx-auto mb-1 h-4 w-4 text-amber-500" />
                  <div className="text-lg font-bold tabular-nums">
                    {toArabicDigits(khatmahStats.currentStreak)}
                  </div>
                  <div className={`text-[10px] ${muted}`}>أيام متواصلة</div>
                </div>
                <div className={`rounded-2xl p-3 text-center shadow-xs ${cardBg}`}>
                  <Trophy className={`mx-auto mb-1 h-4 w-4 ${accent}`} />
                  <div className="text-lg font-bold tabular-nums">
                    {toArabicDigits(khatmahStats.bestStreak)}
                  </div>
                  <div className={`text-[10px] ${muted}`}>أطول سلسلة</div>
                </div>
                <div className={`rounded-2xl p-3 text-center shadow-xs ${cardBg}`}>
                  <CheckCircle2 className={`mx-auto mb-1 h-4 w-4 ${accent}`} />
                  <div className="text-lg font-bold tabular-nums">
                    {toArabicDigits(khatmahStats.todayPages)}
                  </div>
                  <div className={`text-[10px] ${muted}`}>صفحات اليوم</div>
                </div>
              </div>

              {/* 14-Day Reading Activity Chart */}
              <div className={`rounded-2xl p-4 shadow-xs ${cardBg}`}>
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-semibold">
                    نشاط القراءة (آخر ١٤ يوماً)
                  </span>
                  <span className={`text-[11px] tabular-nums ${muted}`}>
                    {toArabicDigits(khatmahStats.activeDayCount)} يوم نشط
                  </span>
                </div>
                <div className="grid h-20 grid-cols-14 items-end gap-1">
                  {khatmahStats.days.map((d) => {
                    const pct =
                      d.count > 0
                        ? Math.max(16, Math.round((d.count / khatmahStats.maxCount) * 100))
                        : 6;
                    return (
                      <div
                        key={d.key}
                        title={`${d.key}: ${d.count} صفحة`}
                        className="flex h-full flex-col items-center justify-end gap-1"
                      >
                        <div
                          className={`w-full rounded-t-sm transition-all ${
                            d.count > 0
                              ? "bg-[#176B45]"
                              : "bg-black/10 dark:bg-white/10"
                          }`}
                          style={{ height: `${pct}%` }}
                        />
                        <span className={`text-[9px] tabular-nums ${muted}`}>
                          {d.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={onToggleCurrentPageKhatmah}
                className={`min-h-[44px] rounded-2xl py-3 text-sm font-semibold transition-opacity hover:opacity-90 ${
                  isCurrentPageDone
                    ? "border border-[#176B45] text-[#176B45] dark:text-[#7FD1A6]"
                    : `${accentBg} text-white`
                }`}
              >
                {isCurrentPageDone
                  ? `الصفحة ${toArabicDigits(currentPage)} مقروءة (اضغط للإلغاء)`
                  : `تسجيل الصفحة ${toArabicDigits(currentPage)} كمقروءة`}
              </button>

              <div className={`rounded-2xl p-4 shadow-xs ${cardBg}`}>
                <div className={`mb-2.5 text-xs font-semibold ${muted}`}>
                  مدة الختمة المستهدفة
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {[7, 15, 30, 60].map((days) => {
                    const active = khatmah.targetDays === days;
                    return (
                      <button
                        key={days}
                        type="button"
                        onClick={() => onUpdateKhatmahDays(days)}
                        className={`min-h-[40px] rounded-xl py-2 text-xs font-semibold ${
                          active
                            ? `${accentBg} text-white`
                            : "bg-black/5 hover:bg-black/10 dark:bg-white/10"
                        }`}
                      >
                        {toArabicDigits(days)} يوم
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Spaced Repetition Hifz Reviews */}
              {hifzReviews.length > 0 && (
                <div className={`rounded-2xl p-4 shadow-xs ${cardBg}`}>
                  <div className="mb-2.5 flex items-center justify-between">
                    <span className="text-xs font-semibold">
                      مراجعة الحفظ المتباعد
                    </span>
                    <span className={`text-[11px] tabular-nums ${muted}`}>
                      {toArabicDigits(getDueHifzReviews(hifzReviews).length)} مستحقة
                    </span>
                  </div>
                  <div className="flex flex-col divide-y divide-black/5 dark:divide-white/5">
                    {[...hifzReviews]
                      .sort((a, b) => a.nextReviewAt - b.nextReviewAt)
                      .slice(0, 6)
                      .map((r) => {
                        const isDue = r.nextReviewAt <= Date.now();
                        return (
                          <div
                            key={r.page}
                            className="flex min-h-[40px] items-center justify-between gap-2 py-2"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                onSelectPage(r.page);
                                onClose();
                              }}
                              className="flex flex-1 items-center justify-between text-right text-xs hover:opacity-80"
                            >
                              <div>
                                <span className="font-semibold">
                                  سورة {r.surahName}
                                </span>
                                <span className={`mr-1.5 tabular-nums ${muted}`}>
                                  ص {toArabicDigits(r.page)}
                                </span>
                              </div>
                              <span
                                className={`text-[11px] font-medium ${
                                  isDue
                                    ? "text-amber-600 dark:text-amber-400"
                                    : muted
                                }`}
                              >
                                {formatRelativeReview(r.nextReviewAt)}
                              </span>
                            </button>
                            {onRemoveHifzReview && (
                              <button
                                type="button"
                                onClick={() => onRemoveHifzReview(r.page)}
                                aria-label="إزالة من جدول المراجعة"
                                className="rounded-lg p-1.5 opacity-55 hover:bg-black/5 hover:opacity-100 dark:hover:bg-white/10"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}

              {/* Recent Reading History */}
              {history.length > 0 && (
                <div className={`rounded-2xl p-4 shadow-xs ${cardBg}`}>
                  <div className={`mb-2.5 flex items-center gap-1.5 text-xs font-semibold ${muted}`}>
                    <Clock className="h-3.5 w-3.5" />
                    <span>سجل القراءة الأخير</span>
                  </div>
                  <div className="flex flex-col divide-y divide-black/5 dark:divide-white/5">
                    {history.slice(0, 6).map((h) => (
                      <button
                        key={`${h.page}-${h.openedAt}`}
                        type="button"
                        onClick={() => {
                          onSelectPage(h.page);
                          onClose();
                        }}
                        className="flex min-h-[40px] items-center justify-between py-2 text-right text-xs hover:opacity-80"
                      >
                        <span className="font-semibold">سورة {h.surahName}</span>
                        <span className={`tabular-nums ${muted}`}>
                          ص {toArabicDigits(h.page)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {khatmahDone > 0 && (
                <AnimatePresence mode="wait">
                  {confirmResetKhatmah ? (
                    <motion.div
                      key="confirm-reset"
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 4 }}
                      className="flex items-center justify-between rounded-xl border border-red-500/25 bg-red-500/8 px-3.5 py-2.5 text-xs"
                    >
                      <span className="font-medium text-red-700 dark:text-red-300">
                        تصفير تقدم الختمة الحالية؟
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmResetKhatmah(false)}
                          className="rounded-lg px-2.5 py-1 font-medium hover:bg-black/5 dark:hover:bg-white/10"
                        >
                          إلغاء
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onResetKhatmah();
                            setConfirmResetKhatmah(false);
                          }}
                          className="rounded-lg bg-red-600 px-2.5 py-1 font-semibold text-white"
                        >
                          تأكيد
                        </button>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.button
                      key="reset-btn"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      type="button"
                      onClick={() => setConfirmResetKhatmah(true)}
                      className="text-xs font-medium text-red-600 hover:underline"
                    >
                      بدء ختمة جديدة
                    </motion.button>
                  )}
                </AnimatePresence>
              )}
            </div>
          )}

          {tab === "bookmarks" && (
            <div className="flex flex-col gap-4">
              <h2 className="text-2xl font-bold">الفواصل</h2>

              <div className={`rounded-2xl p-4 shadow-xs ${cardBg}`}>
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-base font-semibold">الفاصل الأخضر</span>
                  <Bookmark className={`h-5 w-5 fill-current ${accent}`} />
                </div>
                {greenBookmark ? (
                  <button
                    type="button"
                    onClick={() => {
                      onSelectPage(
                        greenBookmark.page,
                        greenBookmark.surah && greenBookmark.ayah
                          ? {
                              surah: greenBookmark.surah,
                              ayah: greenBookmark.ayah,
                            }
                          : undefined
                      );
                      onClose();
                    }}
                    className={`mt-1 w-full text-right text-xs ${muted} hover:underline`}
                  >
                    سورة {greenBookmark.surahName} • صفحة{" "}
                    {toArabicDigits(greenBookmark.page)}
                    {greenBookmark.ayah
                      ? ` • آية ${toArabicDigits(greenBookmark.ayah)}`
                      : ""}
                  </button>
                ) : (
                  <p className={`text-xs ${muted}`}>
                    اضغط على أي آية لنقل الفاصل الأخضر إليها
                  </p>
                )}
              </div>

              {bookmarks.length === 0 ? (
                <p className={`py-8 text-center text-sm ${muted}`}>
                  لا توجد فواصل إضافية محفوظة
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {bookmarks.map((bm) => (
                    <div
                      key={bm.id}
                      className={`flex items-center justify-between rounded-2xl px-4 py-3 shadow-xs ${cardBg}`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSelectPage(
                            bm.page,
                            bm.surah && bm.ayah
                              ? { surah: bm.surah, ayah: bm.ayah }
                              : undefined
                          );
                          onClose();
                        }}
                        className="flex-1 text-right"
                      >
                        <div className="text-sm font-semibold">{bm.label}</div>
                        <div className={`text-xs ${muted}`}>
                          سورة {bm.surahName} • صفحة {toArabicDigits(bm.page)}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveBookmark(bm.id)}
                        aria-label="حذف الفاصل"
                        className="p-1.5 opacity-60 hover:opacity-100"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "favorites" && (
            <div className="flex flex-col gap-3">
              <h2 className="text-2xl font-bold">مميزة بنجمة</h2>
              {favorites.length === 0 ? (
                <p className={`py-10 text-center text-sm ${muted}`}>
                  لا توجد آيات مميزة بنجمة بعد
                </p>
              ) : (
                favorites.map((fav) => (
                  <div
                    key={fav.id}
                    className={`rounded-2xl p-4 shadow-xs ${cardBg}`}
                  >
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className={`text-xs font-semibold ${accent}`}>
                        سورة {fav.surahName}: {toArabicDigits(fav.ayah)} • ص{" "}
                        {toArabicDigits(fav.page)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemoveFavorite(fav.id)}
                        aria-label="إزالة من المفضلة"
                        className="p-1 opacity-60 hover:opacity-100"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectPage(fav.page, {
                          surah: fav.surah,
                          ayah: fav.ayah,
                        });
                        onClose();
                      }}
                      className="w-full text-right text-base leading-relaxed"
                    >
                      {fav.text}
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === "notes" && (
            <div className="flex flex-col gap-3">
              <h2 className="text-2xl font-bold">الملاحظات</h2>
              {notes.length === 0 ? (
                <p className={`py-10 text-center text-sm ${muted}`}>
                  لا توجد ملاحظات مسجلة بعد. اضغط على أي آية لإضافة ملاحظة.
                </p>
              ) : (
                notes.map((n) => (
                  <div
                    key={n.id}
                    className={`rounded-2xl p-4 shadow-xs ${cardBg}`}
                  >
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className={`text-xs font-semibold ${accent}`}>
                        سورة {n.surahName}: {toArabicDigits(n.ayah)} • ص{" "}
                        {toArabicDigits(n.page)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemoveNote(n.id)}
                        aria-label="حذف الملاحظة"
                        className="p-1 opacity-60 hover:opacity-100"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectPage(n.page, {
                          surah: n.surah,
                          ayah: n.ayah,
                        });
                        onClose();
                      }}
                      className="w-full text-right text-sm leading-relaxed"
                    >
                      {n.body}
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
          {tab === "study" && (
            <StudyTabPanel
              atlas={atlas}
              locale={locale}
              isDark={isDark}
              oledBlack={oledBlack}
              onSelectAyah={(page, ayah) => {
                onSelectPage(page, ayah);
                onClose();
              }}
              onSelectPage={(page) => {
                onSelectPage(page);
                onClose();
              }}
            />
          )}
        </div>

        {/* Bottom 6-Tab Bar */}
        <nav className="grid shrink-0 grid-cols-6 border-t border-black/10 px-1 py-2 dark:border-white/10">
          {(
            [
              { id: "surahs", label: t.tabSurahs, Icon: List },
              { id: "study", label: t.tabStudy, Icon: BookOpen },
              { id: "khatmah", label: t.tabKhatmah, Icon: CheckCircle2 },
              { id: "bookmarks", label: t.tabBookmarks, Icon: Bookmark },
              { id: "favorites", label: t.tabFavorites, Icon: Star },
              { id: "notes", label: t.tabNotes, Icon: FileText },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <motion.button
                whileTap={{ scale: 0.94 }}
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`relative flex flex-col items-center gap-1 rounded-xl px-0.5 py-1.5 text-[10px] font-medium transition-colors ${
                  active ? accent : muted
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="drawer-bottom-tab"
                    transition={SPRING_TAB}
                    className={`absolute inset-x-2 top-0 h-0.5 rounded-full ${accentBg}`}
                  />
                )}
                <Icon
                  className={`h-4 w-4 transition-transform sm:h-5 sm:w-5 ${active ? "stroke-[2.2] scale-105" : ""}`}
                />
                <span className="max-w-full truncate">{label}</span>
              </motion.button>
            );
          })}
        </nav>
      </motion.aside>
    </motion.div>
  );
}
