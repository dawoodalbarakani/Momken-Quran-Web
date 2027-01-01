"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  FADE_BACKDROP,
  MODAL_SURFACE_ANIMATE,
  MODAL_SURFACE_EXIT,
  MODAL_SURFACE_INITIAL,
  SPRING_SHEET,
  SPRING_TAB,
} from "@/src/utils/motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Image as ImageIcon,
  Share2,
  X,
} from "lucide-react";
import type { TajweedLookupResponse } from "@/app/api/tajweed/route";
import {
  TAFSIR_SOURCES,
  TRANSLATION_SOURCES,
} from "@/src/storage/reader-store";
import { toArabicDigits } from "@/src/utils/arabic";

interface LibraryEntry {
  id: string;
  name: string;
  kind: "tafsir" | "translation";
  language: string;
  text: string;
}

interface TafsirApiResponse {
  surah: number;
  ayah: number;
  sources: LibraryEntry[];
}

interface TafsirModalProps {
  surah: number;
  ayah: number;
  surahName: string;
  ayahText: string;
  enabledTafsirs: string[];
  enabledTranslations: string[];
  isDark: boolean;
  oledBlack: boolean;
  onToggleTafsirSource: (id: string) => void;
  onToggleTranslationSource: (id: string) => void;
  onNavigateAyah: (delta: -1 | 1) => void;
  onOpenShareCard?: () => void;
  onNotify: (msg: string) => void;
  onClose: () => void;
}

export default function TafsirModal({
  surah,
  ayah,
  surahName,
  ayahText,
  enabledTafsirs,
  enabledTranslations,
  isDark,
  oledBlack,
  onToggleTafsirSource,
  onToggleTranslationSource,
  onNavigateAyah,
  onOpenShareCard,
  onNotify,
  onClose,
}: TafsirModalProps) {
  const [libraryTab, setLibraryTab] = useState<
    "tafsir" | "translation" | "tajweed"
  >("tafsir");
  const [sources, setSources] = useState<LibraryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);

  const [tajweedData, setTajweedData] = useState<TajweedLookupResponse | null>(
    null
  );
  const [tajweedLoading, setTajweedLoading] = useState(false);
  const [tajweedError, setTajweedError] = useState(false);
  const [selectedTopicId, setSelectedTopicId] = useState<string>("all");
  const [selectedSchoolId, setSelectedSchoolId] = useState<string>("all");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch(`/api/tafsir?surah=${surah}&ayah=${ayah}`)
      .then((res) => res.json() as Promise<TafsirApiResponse>)
      .then((data) => {
        if (!cancelled) {
          setSources(data.sources ?? []);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSources([]);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [ayah, surah]);

  useEffect(() => {
    setTajweedData(null);
    setTajweedError(false);
    setSelectedTopicId("all");
    setSelectedSchoolId("all");
  }, [ayah, surah]);

  useEffect(() => {
    if (libraryTab !== "tajweed" || tajweedData) return;
    let cancelled = false;
    setTajweedLoading(true);
    setTajweedError(false);
    fetch(`/api/tajweed?surah=${surah}&ayah=${ayah}`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed");
        return res.json() as Promise<TajweedLookupResponse>;
      })
      .then((data) => {
        if (!cancelled) {
          setTajweedData(data);
          setTajweedLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setTajweedError(true);
          setTajweedLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [ayah, libraryTab, surah, tajweedData]);

  const sheetBg = isDark
    ? oledBlack
      ? "bg-[#0A0A0A] text-[#ECE7DC]"
      : "bg-[#1F221E] text-[#ECE7DC]"
    : "bg-[#F7F3EA] text-[#24201B]";
  const cardBg = isDark
    ? oledBlack
      ? "bg-[#161616]"
      : "bg-[#2A2E29]"
    : "bg-white";
  const accent = isDark ? "text-[#7FD1A6]" : "text-[#176B45]";
  const muted = isDark ? "text-[#ECE7DC]/65" : "text-[#8B7B65]";

  const visibleSources =
    libraryTab === "tafsir"
      ? sources.filter(
          (s) => s.kind === "tafsir" && enabledTafsirs.includes(s.id)
        )
      : sources.filter(
          (s) => s.kind === "translation" && enabledTranslations.includes(s.id)
        );

  const availableMetaList =
    libraryTab === "tafsir" ? TAFSIR_SOURCES : TRANSLATION_SOURCES;
  const activeIds =
    libraryTab === "tafsir" ? enabledTafsirs : enabledTranslations;
  const onToggleActive =
    libraryTab === "tafsir"
      ? onToggleTafsirSource
      : onToggleTranslationSource;

  const shareText = async (text: string) => {
    try {
      if (navigator.share) {
        await navigator.share({ text });
      } else {
        await navigator.clipboard.writeText(text);
        onNotify("تم النسخ إلى الحافظة");
      }
    } catch {
      try {
        await navigator.clipboard.writeText(text);
        onNotify("تم النسخ إلى الحافظة");
      } catch {
        // Ignore.
      }
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={FADE_BACKDROP}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <motion.div
        initial={MODAL_SURFACE_INITIAL}
        animate={MODAL_SURFACE_ANIMATE}
        exit={MODAL_SURFACE_EXIT}
        transition={SPRING_SHEET}
        onClick={(e) => e.stopPropagation()}
        className={`flex h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] shadow-2xl sm:rounded-3xl ${sheetBg}`}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between px-5 pt-4 pb-2">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className={`flex h-10 w-10 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 ${accent}`}
            >
              <X className="h-5 w-5" />
            </button>
            <h2 className="text-xl font-semibold">المكتبة</h2>
          </div>

          {libraryTab !== "tajweed" ? (
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              className={`rounded-xl px-3 py-1.5 text-sm font-medium ${accent} hover:bg-black/5 dark:hover:bg-white/10`}
            >
              {editing ? "تم" : "تحرير"}
            </button>
          ) : (
            <span className="w-12" />
          )}
        </div>

        {/* Segmented Library Mode: Tafsir vs Translations vs Tajweed */}
        <div className="px-5 pb-3">
          <div className="relative mx-auto grid max-w-xs grid-cols-3 rounded-xl border border-[#176B45]/80 p-0.5">
            {(
              [
                { id: "tafsir", label: "التفسير" },
                { id: "translation", label: "التراجم" },
                { id: "tajweed", label: "التجويد" },
              ] as const
            ).map((item) => {
              const active = libraryTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === "tajweed") setEditing(false);
                    setLibraryTab(item.id);
                  }}
                  className={`relative z-10 rounded-lg py-1.5 text-sm font-semibold transition-colors ${
                    active ? "text-white" : ""
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="tafsir-mode-pill"
                      transition={SPRING_TAB}
                      className="absolute inset-0 -z-10 rounded-lg bg-[#176B45]"
                    />
                  )}
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 pb-6">
          {/* Edit sources */}
          {editing && libraryTab !== "tajweed" && (
            <div className={`mb-5 rounded-2xl p-4 shadow-xs ${cardBg}`}>
              <div className={`mb-2.5 text-xs font-semibold ${muted}`}>
                {libraryTab === "tafsir"
                  ? "اختر كتب التفسير المعروضة"
                  : "اختر التراجم المعروضة"}
              </div>
              <div className="flex flex-col gap-1.5">
                {availableMetaList.map((src) => {
                  const checked = activeIds.includes(src.id);
                  return (
                    <button
                      key={src.id}
                      type="button"
                      onClick={() => onToggleActive(src.id)}
                      className="flex min-h-[44px] items-center justify-between rounded-xl px-2 py-2 text-sm hover:bg-black/5 dark:hover:bg-white/5"
                    >
                      <span dir="auto">{src.name}</span>
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                          checked
                            ? "border-[#176B45] bg-[#176B45] text-white"
                            : "border-current opacity-40"
                        }`}
                      >
                        {checked && <Check className="h-3.5 w-3.5" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Verified Uthmani Ayah */}
          <div className="mb-6 pt-1 text-center">
            <p className="text-2xl leading-[2.1] font-medium">
              {ayahText}{" "}
              <span
                className={`inline-flex h-7 min-w-7 items-center justify-center rounded-full border px-1.5 text-xs tabular-nums ${
                  isDark
                    ? "border-[#ECE7DC]/30 text-[#ECE7DC]/85"
                    : "border-[#8B7B65]/40 text-[#8B7B65]"
                }`}
              >
                {toArabicDigits(ayah)}
              </span>
            </p>
          </div>

          {libraryTab === "tajweed" ? (
            tajweedLoading ? (
              <div className="flex justify-center py-10">
                <div
                  className={`h-7 w-7 animate-spin rounded-full border-2 border-t-transparent ${
                    isDark ? "border-[#ECE7DC]" : "border-[#176B45]"
                  }`}
                />
              </div>
            ) : tajweedError || !tajweedData ? (
              <p className={`py-8 text-center text-sm ${muted}`}>
                تعذر تحميل أحكام التجويد لهذه الآية حالياً.
              </p>
            ) : (
              (() => {
                const schoolMap = new Map<string, string>();
                for (const sp of tajweedData.spans) {
                  if (sp.schoolId && sp.schoolLabelAr) {
                    schoolMap.set(sp.schoolId, sp.schoolLabelAr);
                  }
                }
                const schools = Array.from(schoolMap.entries());
                const filteredSpans = tajweedData.spans.filter((sp) => {
                  if (
                    selectedTopicId !== "all" &&
                    sp.topicId !== selectedTopicId
                  ) {
                    return false;
                  }
                  if (
                    selectedSchoolId !== "all" &&
                    sp.schoolId !== selectedSchoolId
                  ) {
                    return false;
                  }
                  return true;
                });

                return (
                  <div className="flex flex-col gap-4">
                    {/* 7-topic color legend filters */}
                    {tajweedData.topics.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedTopicId("all")}
                          className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                            selectedTopicId === "all"
                              ? "bg-[#176B45] text-white"
                              : "bg-black/5 hover:bg-black/10 dark:bg-white/10"
                          }`}
                        >
                          الكل ({toArabicDigits(tajweedData.spans.length)})
                        </button>
                        {tajweedData.topics.map((topic) => {
                          const active = selectedTopicId === topic.id;
                          return (
                            <button
                              key={topic.id}
                              type="button"
                              onClick={() =>
                                setSelectedTopicId(active ? "all" : topic.id)
                              }
                              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                                active
                                  ? "ring-2 ring-current"
                                  : "bg-black/5 hover:bg-black/10 dark:bg-white/10"
                              }`}
                              style={
                                active
                                  ? {
                                      backgroundColor: `${topic.color}22`,
                                      color: topic.color,
                                    }
                                  : undefined
                              }
                            >
                              <span
                                className="h-2.5 w-2.5 shrink-0 rounded-full"
                                style={{ backgroundColor: topic.color }}
                              />
                              <span>{topic.labelAr}</span>
                              <span className="opacity-70 tabular-nums">
                                ({toArabicDigits(topic.count)})
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* School filter when multiple schools exist */}
                    {schools.length > 1 && (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`text-xs font-medium ${muted}`}>
                          المذهب:
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedSchoolId("all")}
                          className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                            selectedSchoolId === "all"
                              ? "bg-[#176B45] text-white"
                              : "bg-black/5 dark:bg-white/10"
                          }`}
                        >
                          الكل
                        </button>
                        {schools.map(([id, label]) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() =>
                              setSelectedSchoolId(
                                selectedSchoolId === id ? "all" : id
                              )
                            }
                            className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                              selectedSchoolId === id
                                ? "bg-[#176B45] text-white"
                                : "bg-black/5 dark:bg-white/10"
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    )}

                    {filteredSpans.length === 0 ? (
                      <p className={`py-6 text-center text-sm ${muted}`}>
                        لا توجد أحكام مطابقة للتصفية الحالية في هذه الآية.
                      </p>
                    ) : (
                      <div className="flex flex-col gap-2.5">
                        {filteredSpans.map((sp, idx) => (
                          <div
                            key={`${sp.ruleId}-${sp.start}-${sp.end}-${idx}`}
                            className={`rounded-2xl p-3.5 shadow-xs ${cardBg}`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-start gap-2.5">
                                <span
                                  className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full"
                                  style={{ backgroundColor: sp.color }}
                                />
                                <div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-sm font-semibold">
                                      {sp.hukumLabelAr}
                                    </span>
                                    {sp.status === "disputed" && (
                                      <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                                        موضع خلاف
                                      </span>
                                    )}
                                  </div>
                                  <div className={`mt-0.5 text-xs ${muted}`}>
                                    {sp.ruleLabelAr}
                                    {sp.schoolLabelAr
                                      ? ` • ${sp.schoolLabelAr}`
                                      : ""}
                                  </div>
                                </div>
                              </div>
                              {sp.snippet ? (
                                <span
                                  className="shrink-0 rounded-lg px-2 py-1 text-lg font-medium"
                                  style={{
                                    backgroundColor: `${sp.color}1A`,
                                    color: isDark ? "#ECE7DC" : "#24201B",
                                  }}
                                >
                                  {sp.snippet}
                                </span>
                              ) : (
                                <span
                                  className={`shrink-0 text-[11px] tabular-nums ${muted}`}
                                >
                                  {sp.topicLabelAr}
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Attribution & Honest Caveat */}
                    <div
                      className={`rounded-2xl border p-3.5 text-xs leading-relaxed ${
                        isDark
                          ? "border-white/10 bg-white/[0.03]"
                          : "border-black/10 bg-black/[0.02]"
                      } ${muted}`}
                    >
                      <p className="font-medium">{tajweedData.caveat}</p>
                      <p className="mt-1.5 text-[11px] opacity-85">
                        المصدر: {tajweedData.attribution} • الإصدار{" "}
                        {tajweedData.corpusVersion}
                      </p>
                    </div>
                  </div>
                );
              })()
            )
          ) : loading ? (
            <div className="flex justify-center py-10">
              <div
                className={`h-7 w-7 animate-spin rounded-full border-2 border-t-transparent ${
                  isDark ? "border-[#ECE7DC]" : "border-[#176B45]"
                }`}
              />
            </div>
          ) : visibleSources.length === 0 ? (
            <p className={`py-8 text-center text-sm ${muted}`}>
              تعذر تحميل المحتوى حالياً أو لم يتم تحديد أي مصدر.
            </p>
          ) : (
            <div className="flex flex-col gap-5">
              {visibleSources.map((src) => {
                const isLtr =
                  src.language === "en" ||
                  src.language === "fr" ||
                  src.language === "id" ||
                  src.language === "tr";
                const heading =
                  src.kind === "translation"
                    ? `ترجمة لمعاني القرآن الكريم — ${src.name}`
                    : src.name;
                return (
                  <section key={src.id} className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2 px-1">
                      <h3 className={`text-sm font-medium ${muted}`} dir="auto">
                        {heading}
                      </h3>
                      <div className="flex shrink-0 items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard
                              ?.writeText(
                                `«${ayahText}»\n[${surahName}: ${toArabicDigits(ayah)}]\n\n${heading}:\n${src.text}`
                              )
                              .then(() => onNotify("تم نسخ النص"))
                              .catch(() => onNotify("تعذر النسخ إلى الحافظة"));
                          }}
                          aria-label="نسخ"
                          title="نسخ"
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 ${accent}`}
                        >
                          <Copy className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void shareText(
                              `«${ayahText}»\n[${surahName}: ${toArabicDigits(ayah)}]\n\n${heading}:\n${src.text}`
                            )
                          }
                          aria-label="مشاركة"
                          title="مشاركة"
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 ${accent}`}
                        >
                          <Share2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    <div className={`rounded-2xl p-4 shadow-xs ${cardBg}`}>
                      <p
                        dir={isLtr ? "ltr" : "rtl"}
                        className={`text-[17px] leading-[1.9] ${
                          isLtr ? "text-left" : "text-right"
                        }`}
                      >
                        {src.text}
                      </p>
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </div>

        {/* Bottom Ayah Navigator */}
        <div
          className={`flex items-center justify-between border-t border-black/10 px-6 py-3 dark:border-white/10 ${cardBg}`}
        >
          <button
            type="button"
            onClick={() => onNavigateAyah(-1)}
            aria-label="الآية السابقة"
            className={`flex h-10 w-10 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 ${accent}`}
          >
            <ArrowRight className="h-5 w-5" />
          </button>

          <div className="flex items-center gap-2">
            <span className="text-base font-semibold">
              {surahName}: {toArabicDigits(ayah)}
            </span>
            {onOpenShareCard && (
              <button
                type="button"
                onClick={onOpenShareCard}
                title="تصميم بطاقة الآية"
                aria-label="تصميم بطاقة الآية"
                className={`flex h-8 w-8 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 ${accent}`}
              >
                <ImageIcon className="h-4 w-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigateAyah(1)}
            aria-label="الآية التالية"
            className={`flex h-10 w-10 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 ${accent}`}
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
