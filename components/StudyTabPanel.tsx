"use client";

import { useMemo, useState } from "react";
import { BookMarked, Compass, GitCompare, Sparkles } from "lucide-react";
import {
  HAFS_SAJDAH_REFS,
  MUTASHABIHAT_PAIRS,
  STUDY_TOPICS,
} from "@/src/data/study-index";
import type { QvpAtlas } from "@/src/qvp/types";
import { toArabicDigits } from "@/src/utils/arabic";
import { getUiStrings, type AppLocale } from "@/src/utils/i18n";

type StudySubTab = "sajdahs" | "topics" | "mutashabihat" | "revelation";
type RevFilter = "all" | "makki" | "madani";

interface StudyTabPanelProps {
  atlas: QvpAtlas | null;
  locale: AppLocale;
  isDark: boolean;
  oledBlack: boolean;
  onSelectAyah: (page: number, ayah: { surah: number; ayah: number }) => void;
  onSelectPage: (page: number) => void;
}

function isMakki(place: string): boolean {
  const lower = place.toLowerCase();
  return lower.includes("makk") || place === "مكية";
}

export default function StudyTabPanel({
  atlas,
  locale,
  isDark,
  oledBlack,
  onSelectAyah,
  onSelectPage,
}: StudyTabPanelProps) {
  const t = getUiStrings(locale);
  const [subTab, setSubTab] = useState<StudySubTab>("sajdahs");
  const [revFilter, setRevFilter] = useState<RevFilter>("all");

  const cardBg = isDark
    ? oledBlack
      ? "bg-[#141414]"
      : "bg-[#282C26]"
    : "bg-white/80";
  const muted = isDark ? "text-[#ECE7DC]/60" : "text-[#8B7B65]";
  const accent = isDark ? "text-[#7FD1A6]" : "text-[#176B45]";

  const sajdahRows = useMemo(() => {
    return HAFS_SAJDAH_REFS.map((ref) => {
      const sInfo = atlas?.surah(ref.surah);
      const page = atlas?.pageOf(ref.surah, ref.ayah) ?? sInfo?.page ?? 1;
      const juz = atlas?.juzOf(ref.surah, ref.ayah) ?? 1;
      return {
        ...ref,
        surahName:
          locale === "en"
            ? sInfo?.english ?? `Surah ${ref.surah}`
            : sInfo?.arabic ?? `سورة ${toArabicDigits(ref.surah)}`,
        page,
        juz,
      };
    });
  }, [atlas, locale]);

  const revelationStats = useMemo(() => {
    const all = atlas ? atlas.surahs() : [];
    const makki = all.filter((s) => isMakki(s.place));
    const madani = all.filter((s) => !isMakki(s.place));
    const filtered =
      revFilter === "makki" ? makki : revFilter === "madani" ? madani : all;
    return { all, makki, madani, filtered };
  }, [atlas, revFilter]);

  const subTabs: Array<{
    id: StudySubTab;
    label: string;
    icon: React.ReactNode;
  }> = [
    {
      id: "sajdahs",
      label: t.studySajdahs,
      icon: <Sparkles className="h-3.5 w-3.5" />,
    },
    {
      id: "topics",
      label: t.studyTopics,
      icon: <Compass className="h-3.5 w-3.5" />,
    },
    {
      id: "mutashabihat",
      label: t.studyMutashabihat,
      icon: <GitCompare className="h-3.5 w-3.5" />,
    },
    {
      id: "revelation",
      label: t.studyRevelation,
      icon: <BookMarked className="h-3.5 w-3.5" />,
    },
  ];

  return (
    <div className="px-4 py-3">
      {/* Sub-navigation */}
      <div className="mb-4 grid grid-cols-4 gap-1 rounded-xl bg-black/5 p-1 dark:bg-white/8">
        {subTabs.map((item) => {
          const active = subTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[10px] font-semibold transition-colors ${
                active ? "bg-[#176B45] text-white" : muted
              }`}
            >
              {item.icon}
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. 15 Authentic Hafs Sajdah Verses */}
      {subTab === "sajdahs" && (
        <div>
          <p className={`mb-3 text-xs ${muted}`}>{t.sajdahSubtitle}</p>
          <div className="flex flex-col gap-2">
            {sajdahRows.map((row) => (
              <button
                key={row.id}
                type="button"
                onClick={() =>
                  onSelectAyah(row.page, { surah: row.surah, ayah: row.ayah })
                }
                className={`flex w-full items-center justify-between gap-3 rounded-2xl px-3.5 py-3 text-right transition-colors hover:bg-[#176B45]/10 ${cardBg}`}
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#176B45]/15 text-xs font-bold text-[#176B45] dark:text-[#7FD1A6]">
                    {locale === "en" ? row.id : toArabicDigits(row.id)}
                  </span>
                  <div>
                    <div className="text-sm font-semibold">
                      {row.surahName}{" "}
                      <span className={`font-normal tabular-nums ${muted}`}>
                        ({locale === "en" ? row.ayah : toArabicDigits(row.ayah)})
                      </span>
                    </div>
                    <div className={`text-[11px] ${muted}`}>
                      {locale === "en" ? row.noteEn : row.noteAr} • {t.juz}{" "}
                      {locale === "en" ? row.juz : toArabicDigits(row.juz)}
                    </div>
                  </div>
                </div>
                <span className={`shrink-0 text-xs font-semibold tabular-nums ${accent}`}>
                  {t.page} {locale === "en" ? row.page : toArabicDigits(row.page)}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 2. Curated Quranic Topics */}
      {subTab === "topics" && (
        <div className="flex flex-col gap-4">
          {STUDY_TOPICS.map((group) => (
            <div key={group.id}>
              <h3 className={`mb-2 text-xs font-bold ${accent}`}>
                {locale === "en" ? group.titleEn : group.titleAr}
              </h3>
              <div className="flex flex-col gap-1.5">
                {group.refs.map((r) => {
                  const sInfo = atlas?.surah(r.surah);
                  const page = atlas?.pageOf(r.surah, r.ayah) ?? sInfo?.page ?? 1;
                  const sName =
                    locale === "en"
                      ? sInfo?.english ?? `Surah ${r.surah}`
                      : sInfo?.arabic ?? `سورة ${toArabicDigits(r.surah)}`;
                  return (
                    <button
                      key={`${group.id}-${r.surah}-${r.ayah}`}
                      type="button"
                      onClick={() =>
                        onSelectAyah(page, { surah: r.surah, ayah: r.ayah })
                      }
                      className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-right transition-colors hover:bg-[#176B45]/10 ${cardBg}`}
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium">
                          {locale === "en" ? r.labelEn : r.labelAr}
                        </div>
                        <div className={`text-[11px] tabular-nums ${muted}`}>
                          {sName} • {locale === "en" ? `${r.surah}:${r.ayah}` : `${toArabicDigits(r.surah)}:${toArabicDigits(r.ayah)}`}
                        </div>
                      </div>
                      <span className={`shrink-0 text-xs font-semibold tabular-nums ${accent}`}>
                        {t.page} {locale === "en" ? page : toArabicDigits(page)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 3. Mutashabihat (Similar Verses Explorer) */}
      {subTab === "mutashabihat" && (
        <div className="flex flex-col gap-3">
          {MUTASHABIHAT_PAIRS.map((pair) => (
            <div
              key={pair.id}
              className={`rounded-2xl p-3.5 ring-1 ring-black/5 dark:ring-white/10 ${cardBg}`}
            >
              <div className="text-sm font-semibold">
                {locale === "en" ? pair.titleEn : pair.titleAr}
              </div>
              <p className={`mt-1 text-xs leading-relaxed ${muted}`}>
                {locale === "en" ? pair.noteEn : pair.noteAr}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {pair.refs.map((ref) => {
                  const sInfo = atlas?.surah(ref.surah);
                  const page =
                    atlas?.pageOf(ref.surah, ref.ayah) ?? sInfo?.page ?? 1;
                  const label =
                    locale === "en"
                      ? `${sInfo?.english ?? ref.surah} ${ref.surah}:${ref.ayah}`
                      : `${sInfo?.arabic ?? ref.surah} (${toArabicDigits(ref.ayah)})`;
                  return (
                    <button
                      key={`${pair.id}-${ref.surah}-${ref.ayah}`}
                      type="button"
                      onClick={() =>
                        onSelectAyah(page, { surah: ref.surah, ayah: ref.ayah })
                      }
                      className="rounded-lg bg-[#176B45]/12 px-2.5 py-1.5 text-[11px] font-semibold text-[#176B45] transition-colors hover:bg-[#176B45]/20 dark:text-[#7FD1A6]"
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 4. Surah Revelation Overview (Makki / Madani) */}
      {subTab === "revelation" && (
        <div>
          <div className="mb-3 grid grid-cols-3 gap-1.5">
            {(
              [
                {
                  id: "all" as const,
                  label: t.allSurahs,
                  count: revelationStats.all.length,
                },
                {
                  id: "makki" as const,
                  label: t.makki,
                  count: revelationStats.makki.length,
                },
                {
                  id: "madani" as const,
                  label: t.madani,
                  count: revelationStats.madani.length,
                },
              ]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRevFilter(opt.id)}
                className={`rounded-xl px-2 py-2 text-center transition-colors ${
                  revFilter === opt.id
                    ? "bg-[#176B45] text-white"
                    : `${cardBg} hover:bg-[#176B45]/10`
                }`}
              >
                <div className="text-xs font-semibold">{opt.label}</div>
                <div className="text-[11px] opacity-80 tabular-nums">
                  {locale === "en" ? opt.count : toArabicDigits(opt.count)}{" "}
                  {t.surahsCount}
                </div>
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-1.5">
            {revelationStats.filtered.map((s) => (
              <button
                key={s.number}
                type="button"
                onClick={() => onSelectPage(s.page)}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-right transition-colors hover:bg-[#176B45]/10 ${cardBg}`}
              >
                <div className="flex items-center gap-2.5">
                  <span className={`w-7 text-center text-xs font-semibold tabular-nums ${muted}`}>
                    {locale === "en" ? s.number : toArabicDigits(s.number)}
                  </span>
                  <div>
                    <div className="text-sm font-medium">
                      {locale === "en" ? s.english : s.arabic}
                    </div>
                    <div className={`text-[11px] ${muted}`}>
                      {isMakki(s.place) ? t.makki : t.madani} •{" "}
                      {locale === "en" ? s.ayahCount : toArabicDigits(s.ayahCount)}{" "}
                      {locale === "en" ? "ayahs" : "آية"}
                    </div>
                  </div>
                </div>
                <span className={`text-xs font-semibold tabular-nums ${accent}`}>
                  {t.page} {locale === "en" ? s.page : toArabicDigits(s.page)}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
