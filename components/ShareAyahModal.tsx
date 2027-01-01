"use client";

import { useEffect, useMemo, useRef } from "react";
import { motion } from "motion/react";
import {
  FADE_BACKDROP,
  MODAL_SURFACE_ANIMATE,
  MODAL_SURFACE_EXIT,
  MODAL_SURFACE_INITIAL,
  SPRING_SHEET,
} from "@/src/utils/motion";
import { Copy, Download, Share2, X } from "lucide-react";
import type { ShareCardTheme } from "@/src/storage/reader-store";
import { toArabicDigits } from "@/src/utils/arabic";
import {
  canvasToPngBlob,
  renderAyahCardToCanvas,
} from "@/src/utils/ayah-card";

interface ShareAyahModalProps {
  surahName: string;
  ayahNumber: number;
  pageNumber: number;
  textWithDiacritics: string;
  textWithoutDiacritics: string;
  includeDiacritics: boolean;
  cardTheme: ShareCardTheme;
  isDark: boolean;
  oledBlack: boolean;
  onToggleDiacritics: (include: boolean) => void;
  onChangeCardTheme: (theme: ShareCardTheme) => void;
  onNotify: (msg: string) => void;
  onClose: () => void;
}

const THEMES: Array<{ id: ShareCardTheme; label: string; swatch: string }> = [
  { id: "parchment", label: "رقعة السحور", swatch: "#F8F1E3" },
  { id: "forest", label: "خضرة المدينة", swatch: "#176B45" },
  { id: "night", label: "ليل التهجد", swatch: "#1A1D19" },
];

export default function ShareAyahModal({
  surahName,
  ayahNumber,
  pageNumber,
  textWithDiacritics,
  textWithoutDiacritics,
  includeDiacritics,
  cardTheme,
  isDark,
  oledBlack,
  onToggleDiacritics,
  onChangeCardTheme,
  onNotify,
  onClose,
}: ShareAyahModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const activeText = useMemo(
    () =>
      includeDiacritics
        ? textWithDiacritics
        : textWithoutDiacritics || textWithDiacritics,
    [includeDiacritics, textWithDiacritics, textWithoutDiacritics]
  );

  const formattedCopy = useMemo(
    () =>
      `«${activeText}»\n[سورة ${surahName}: ${toArabicDigits(ayahNumber)}]`,
    [activeText, ayahNumber, surahName]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderAyahCardToCanvas(canvas, {
      ayahText: activeText,
      surahName,
      ayahNumber,
      pageNumber,
      theme: cardTheme,
    });
  }, [activeText, ayahNumber, cardTheme, pageNumber, surahName]);

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(formattedCopy);
      onNotify("تم نسخ نص الآية الكريمة");
    } catch {
      onNotify("تعذر النسخ إلى الحافظة");
    }
  };

  const handleDownloadPng = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const blob = await canvasToPngBlob(canvas);
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ayah-${surahName}-${ayahNumber}.png`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify("تم حفظ بطاقة الآية بصيغة PNG");
  };

  const handleShareCard = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const blob = await canvasToPngBlob(canvas);
    if (blob && typeof navigator !== "undefined" && navigator.share) {
      const file = new File([blob], `ayah-${ayahNumber}.png`, {
        type: "image/png",
      });
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: `سورة ${surahName} - آية ${toArabicDigits(ayahNumber)}`,
            text: formattedCopy,
          });
          return;
        } catch {
          // Fallback below.
        }
      }
      try {
        await navigator.share({
          title: `سورة ${surahName} - آية ${toArabicDigits(ayahNumber)}`,
          text: formattedCopy,
        });
        return;
      } catch {
        // Fallback to download.
      }
    }
    await handleDownloadPng();
  };

  const sheetBg = isDark
    ? oledBlack
      ? "bg-[#0A0A0A] text-[#ECE7DC]"
      : "bg-[#1F221E] text-[#ECE7DC]"
    : "bg-[#FAF6EE] text-[#24201B]";
  const cardBg = isDark
    ? oledBlack
      ? "bg-[#161616]"
      : "bg-[#2A2E29]"
    : "bg-white";
  const accent = isDark ? "text-[#7FD1A6]" : "text-[#176B45]";
  const muted = isDark ? "text-[#ECE7DC]/65" : "text-[#8B7B65]";

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={FADE_BACKDROP}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <motion.div
        initial={MODAL_SURFACE_INITIAL}
        animate={MODAL_SURFACE_ANIMATE}
        exit={MODAL_SURFACE_EXIT}
        transition={SPRING_SHEET}
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] shadow-2xl sm:rounded-3xl ${sheetBg}`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4">
          <h2 className="text-lg font-semibold">
            مشاركة الآية وبطاقة التصميم
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className={`flex h-9 w-9 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 ${accent}`}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 pb-5">
          {/* Diacritics Toggle */}
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className={`text-xs font-medium ${muted}`}>نص الآية</span>
            <div className="flex overflow-hidden rounded-xl border border-[#176B45]">
              <button
                type="button"
                onClick={() => onToggleDiacritics(true)}
                className={`px-3 py-1.5 text-xs font-semibold transition-colors ${
                  includeDiacritics
                    ? "bg-[#176B45] text-white"
                    : "bg-transparent"
                }`}
              >
                بالتشكيل
              </button>
              <button
                type="button"
                onClick={() => onToggleDiacritics(false)}
                className={`px-3 py-1.5 text-xs font-semibold transition-colors ${
                  !includeDiacritics
                    ? "bg-[#176B45] text-white"
                    : "bg-transparent"
                }`}
              >
                بدون تشكيل
              </button>
            </div>
          </div>

          {/* Card Theme Picker */}
          <div className="mb-4 grid grid-cols-3 gap-2">
            {THEMES.map((t) => {
              const active = cardTheme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onChangeCardTheme(t.id)}
                  className={`flex items-center justify-center gap-2 rounded-xl px-2 py-2 text-xs font-medium ring-1 transition-all ${
                    active
                      ? "ring-2 ring-[#176B45] bg-[#176B45]/10"
                      : `ring-black/10 dark:ring-white/10 ${cardBg}`
                  }`}
                >
                  <span
                    className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/20"
                    style={{ backgroundColor: t.swatch }}
                  />
                  <span className="truncate">{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* Live Card Preview Canvas */}
          <div className="mb-4 flex justify-center">
            <canvas
              ref={canvasRef}
              className="aspect-[4/5] w-full max-w-[290px] rounded-2xl shadow-lg ring-1 ring-black/10 dark:ring-white/10"
            />
          </div>

          {/* Text Preview */}
          <div className={`mb-4 rounded-2xl p-3.5 shadow-xs ${cardBg}`}>
            <p className="line-clamp-3 text-sm leading-relaxed select-text">
              {formattedCopy}
            </p>
          </div>
        </div>

        {/* Bottom Actions */}
        <div
          className={`grid grid-cols-3 gap-2 border-t border-black/10 px-4 py-3 dark:border-white/10 ${cardBg}`}
        >
          <button
            type="button"
            onClick={() => void handleCopyText()}
            className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-black/5 text-xs font-semibold hover:bg-black/10 dark:bg-white/10 dark:hover:bg-white/15"
          >
            <Copy className="h-4 w-4" />
            <span>نسخ النص</span>
          </button>
          <button
            type="button"
            onClick={() => void handleDownloadPng()}
            className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-black/5 text-xs font-semibold hover:bg-black/10 dark:bg-white/10 dark:hover:bg-white/15"
          >
            <Download className="h-4 w-4" />
            <span>حفظ PNG</span>
          </button>
          <button
            type="button"
            onClick={() => void handleShareCard()}
            className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#176B45] text-xs font-semibold text-white hover:opacity-90"
          >
            <Share2 className="h-4 w-4" />
            <span>مشاركة</span>
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
