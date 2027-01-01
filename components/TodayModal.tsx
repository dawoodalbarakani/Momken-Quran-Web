"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  FADE_BACKDROP,
  MODAL_SURFACE_ANIMATE,
  MODAL_SURFACE_EXIT,
  MODAL_SURFACE_INITIAL,
  SPRING_SHEET,
} from "@/src/utils/motion";
import { Share2, X } from "lucide-react";
import type { QvpDataRepository } from "@/src/qvp/qvp-data-repository";
import type { QvpAtlas, QvpEngine } from "@/src/qvp/types";
import {
  getDailyAyahRef,
  getTodayCalendarParts,
  toArabicDigits,
} from "@/src/utils/arabic";

interface TodayModalProps {
  atlas: QvpAtlas | null;
  engine: QvpEngine | null;
  repository: QvpDataRepository | null;
  isDark: boolean;
  oledBlack: boolean;
  onOpenTafsir: (ayah: {
    surah: number;
    ayah: number;
    surahName: string;
    text: string;
  }) => void;
  onOpenShare: (ayah: {
    surah: number;
    ayah: number;
    page: number;
    surahName: string;
    text: string;
  }) => void;
  onJumpToAyah: (page: number, ayah: { surah: number; ayah: number }) => void;
  onClose: () => void;
}

export default function TodayModal({
  atlas,
  engine,
  repository,
  isDark,
  oledBlack,
  onOpenTafsir,
  onOpenShare,
  onJumpToAyah,
  onClose,
}: TodayModalProps) {
  const dailyRef = getDailyAyahRef();
  const cal = getTodayCalendarParts();

  const [ayahText, setAyahText] = useState<string>("");
  const [surahName, setSurahName] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    if (!atlas || !engine || !repository) {
      setLoading(false);
      return;
    }

    const sName = atlas.surah(dailyRef.surah)?.arabic ?? `سورة ${dailyRef.surah}`;
    setSurahName(sName);

    repository
      .loadPage(engine, dailyRef.page)
      .then((pg) => {
        try {
          if (!cancelled) {
            const text = pg.text(`${dailyRef.surah}:${dailyRef.ayah}`, {
              form: "rasm_uthmani",
            });
            setAyahText(text);
          }
        } finally {
          pg.free();
        }
      })
      .catch(() => {
        if (!cancelled) setAyahText("");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [atlas, dailyRef.ayah, dailyRef.page, dailyRef.surah, engine, repository]);

  const sheetBg = isDark
    ? oledBlack
      ? "bg-[#0A0A0A] text-[#ECE7DC]"
      : "bg-[#1F221E] text-[#ECE7DC]"
    : "bg-[#F5F1E8] text-[#24201B]";
  const cardBg = isDark
    ? oledBlack
      ? "bg-[#161616]"
      : "bg-[#2A2E29]"
    : "bg-white";
  const calHeaderBg = isDark ? "bg-white/10" : "bg-[#DDD5C7]";
  const accent = isDark ? "text-[#7FD1A6]" : "text-[#176B45]";
  const muted = isDark ? "text-[#ECE7DC]/65" : "text-[#8B7B65]";

  const handleShare = () => {
    if (!ayahText) return;
    onClose();
    onOpenShare({
      surah: dailyRef.surah,
      ayah: dailyRef.ayah,
      page: dailyRef.page,
      surahName,
      text: ayahText,
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={FADE_BACKDROP}
      className="fixed inset-0 z-40 flex items-end justify-center bg-black/45 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <motion.div
        initial={MODAL_SURFACE_INITIAL}
        animate={MODAL_SURFACE_ANIMATE}
        exit={MODAL_SURFACE_EXIT}
        transition={SPRING_SHEET}
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[88dvh] w-full max-w-lg flex-col overflow-y-auto rounded-t-[28px] px-5 pb-8 pt-5 shadow-2xl sm:rounded-3xl ${sheetBg}`}
      >
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-semibold">اليوم</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className={`flex h-9 w-9 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 ${accent}`}
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Hijri & Gregorian Calendar Cards */}
        <div className="mb-7 grid grid-cols-2 gap-6 px-4">
          <div
            className={`overflow-hidden rounded-2xl text-center shadow-xs ${cardBg}`}
          >
            <div className={`py-1.5 text-sm font-medium ${calHeaderBg}`}>
              {cal.hijriMonth}
            </div>
            <div className="py-4 text-3xl font-semibold">{cal.hijriDay}</div>
          </div>

          <div
            className={`overflow-hidden rounded-2xl text-center shadow-xs ${cardBg}`}
          >
            <div className={`py-1.5 text-sm font-medium ${calHeaderBg}`}>
              {cal.gregMonth}
            </div>
            <div className="py-4 text-3xl font-semibold">{cal.gregDay}</div>
          </div>
        </div>

        {/* Ayah of the Day Header */}
        <div className="mb-2.5 flex items-center justify-between px-1">
          <span className={`text-sm font-medium ${muted}`}>آية اليوم</span>
          <button
            type="button"
            onClick={handleShare}
            disabled={!ayahText}
            aria-label="مشاركة آية اليوم"
            className={`flex h-9 w-9 items-center justify-center rounded-full hover:bg-black/5 disabled:opacity-40 dark:hover:bg-white/10 ${accent}`}
          >
            <Share2 className="h-4 w-4" />
          </button>
        </div>

        {/* Daily Ayah Card */}
        <div className={`overflow-hidden rounded-2xl shadow-xs ${cardBg}`}>
          <button
            type="button"
            onClick={() => {
              onJumpToAyah(dailyRef.page, {
                surah: dailyRef.surah,
                ayah: dailyRef.ayah,
              });
              onClose();
            }}
            className="w-full p-5 text-right transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
          >
            {loading ? (
              <div className="flex justify-center py-6">
                <div
                  className={`h-6 w-6 animate-spin rounded-full border-2 border-t-transparent ${
                    isDark ? "border-[#ECE7DC]" : "border-[#176B45]"
                  }`}
                />
              </div>
            ) : ayahText ? (
              <>
                <p className="text-xl leading-[2] font-medium">
                  {ayahText}{" "}
                  <span
                    className={`inline-flex h-6 min-w-6 items-center justify-center rounded-full border px-1.5 text-xs ${
                      isDark
                        ? "border-[#ECE7DC]/30 text-[#ECE7DC]/80"
                        : "border-[#8B7B65]/40 text-[#8B7B65]"
                    }`}
                  >
                    {toArabicDigits(dailyRef.ayah)}
                  </span>
                </p>
                <div className={`mt-2 text-xs ${muted}`}>
                  سورة {surahName} • صفحة {toArabicDigits(dailyRef.page)}
                </div>
              </>
            ) : (
              <p className={`text-sm ${muted}`}>
                تعذر تحميل آية اليوم حالياً.
              </p>
            )}
          </button>

          <div className="mx-4 h-px bg-black/5 dark:bg-white/5" />

          <div className="flex items-center justify-end px-5 py-3">
            <button
              type="button"
              disabled={!ayahText}
              onClick={() => {
                if (!ayahText) return;
                onClose();
                onOpenTafsir({
                  surah: dailyRef.surah,
                  ayah: dailyRef.ayah,
                  surahName,
                  text: ayahText,
                });
              }}
              className={`text-base font-semibold disabled:opacity-40 ${accent}`}
            >
              التفسير
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
