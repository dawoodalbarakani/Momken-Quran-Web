"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { ArrowLeft, ArrowRight, Check, Share2, X } from "lucide-react";
import { TAFSIR_SOURCES } from "@/src/storage/reader-store";
import { toArabicDigits } from "@/src/utils/arabic";

interface TafsirApiResponse {
  surah: number;
  ayah: number;
  sources: Array<{ id: string; name: string; text: string }>;
}

interface TafsirModalProps {
  surah: number;
  ayah: number;
  surahName: string;
  ayahText: string;
  enabledTafsirs: string[];
  isDark: boolean;
  oledBlack: boolean;
  onToggleTafsirSource: (id: string) => void;
  onNavigateAyah: (delta: -1 | 1) => void;
  onNotify: (msg: string) => void;
  onClose: () => void;
}

export default function TafsirModal({
  surah,
  ayah,
  surahName,
  ayahText,
  enabledTafsirs,
  isDark,
  oledBlack,
  onToggleTafsirSource,
  onNavigateAyah,
  onNotify,
  onClose,
}: TafsirModalProps) {
  const [sources, setSources] = useState<
    Array<{ id: string; name: string; text: string }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);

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

  const visibleSources = sources.filter((s) => enabledTafsirs.includes(s.id));

  const shareText = async (text: string) => {
    try {
      if (navigator.share) {
        await navigator.share({ text });
      } else {
        await navigator.clipboard.writeText(text);
        onNotify("تم نسخ التفسير");
      }
    } catch {
      try {
        await navigator.clipboard.writeText(text);
        onNotify("تم نسخ التفسير");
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
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 36, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 36, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className={`flex h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] shadow-2xl sm:rounded-3xl ${sheetBg}`}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between px-5 py-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className={`flex h-9 w-9 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 ${accent}`}
            >
              <X className="h-5 w-5" />
            </button>
            <h2 className="text-xl font-semibold">المكتبة</h2>
          </div>

          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className={`rounded-xl px-3 py-1.5 text-sm font-medium ${accent} hover:bg-black/5 dark:hover:bg-white/10`}
          >
            {editing ? "تم" : "تحرير"}
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 pb-6">
          {/* Edit sources */}
          {editing && (
            <div className={`mb-5 rounded-2xl p-4 shadow-xs ${cardBg}`}>
              <div className={`mb-2.5 text-xs font-semibold ${muted}`}>
                اختر كتب التفسير المعروضة
              </div>
              <div className="flex flex-col gap-2">
                {TAFSIR_SOURCES.map((src) => {
                  const checked = enabledTafsirs.includes(src.id);
                  return (
                    <button
                      key={src.id}
                      type="button"
                      onClick={() => onToggleTafsirSource(src.id)}
                      className="flex items-center justify-between rounded-xl px-2 py-2 text-sm hover:bg-black/5 dark:hover:bg-white/5"
                    >
                      <span>{src.name}</span>
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded border ${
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
          <div className="mb-6 pt-2 text-center">
            <p className="text-2xl leading-[2.1] font-medium">
              {ayahText}{" "}
              <span
                className={`inline-flex h-7 min-w-7 items-center justify-center rounded-full border px-1.5 text-xs ${
                  isDark
                    ? "border-[#ECE7DC]/30 text-[#ECE7DC]/85"
                    : "border-[#8B7B65]/40 text-[#8B7B65]"
                }`}
              >
                {toArabicDigits(ayah)}
              </span>
            </p>
          </div>

          {loading ? (
            <div className="flex justify-center py-10">
              <div
                className={`h-7 w-7 animate-spin rounded-full border-2 border-t-transparent ${
                  isDark ? "border-[#ECE7DC]" : "border-[#176B45]"
                }`}
              />
            </div>
          ) : visibleSources.length === 0 ? (
            <p className={`py-8 text-center text-sm ${muted}`}>
              تعذر تحميل التفسير حالياً أو لم يتم تحديد أي مصدر.
            </p>
          ) : (
            <div className="flex flex-col gap-5">
              {visibleSources.map((src) => (
                <section key={src.id} className="flex flex-col gap-2">
                  <div className="flex items-center justify-between px-1">
                    <h3 className={`text-sm font-medium ${muted}`}>
                      {src.name}
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        void shareText(
                          `«${ayahText}»\n[${surahName}: ${toArabicDigits(ayah)}]\n\n${src.name}:\n${src.text}`
                        )
                      }
                      aria-label="مشاركة التفسير"
                      className={`flex h-8 w-8 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 ${accent}`}
                    >
                      <Share2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className={`rounded-2xl p-4 shadow-xs ${cardBg}`}>
                    <p className="text-[17px] leading-[1.9]">{src.text}</p>
                  </div>
                </section>
              ))}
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
            className={`flex h-9 w-9 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 ${accent}`}
          >
            <ArrowRight className="h-5 w-5" />
          </button>

          <span className="text-base font-semibold">
            {surahName}: {toArabicDigits(ayah)}
          </span>

          <button
            type="button"
            onClick={() => onNavigateAyah(1)}
            aria-label="الآية التالية"
            className={`flex h-9 w-9 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 ${accent}`}
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
