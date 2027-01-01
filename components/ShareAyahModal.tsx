"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  FADE_BACKDROP,
  MODAL_SURFACE_ANIMATE,
  MODAL_SURFACE_EXIT,
  MODAL_SURFACE_INITIAL,
  SPRING_SHEET,
} from "@/src/utils/motion";
import { Check, Copy, Download, Languages, Share2, X } from "lucide-react";
import type { ShareCardRatio, ShareCardTheme } from "@/src/storage/reader-store";
import { toArabicDigits } from "@/src/utils/arabic";
import {
  canvasToPngBlob,
  renderAyahCardToCanvas,
} from "@/src/utils/ayah-card";
import { getUiStrings, type AppLocale } from "@/src/utils/i18n";

interface ShareAyahModalProps {
  surahNumber?: number;
  surahName: string;
  ayahNumber: number;
  pageNumber: number;
  textWithDiacritics: string;
  textWithoutDiacritics: string;
  includeDiacritics: boolean;
  cardTheme: ShareCardTheme;
  cardRatio: ShareCardRatio;
  includeTranslation: boolean;
  locale?: AppLocale;
  isDark: boolean;
  oledBlack: boolean;
  onToggleDiacritics: (include: boolean) => void;
  onChangeCardTheme: (theme: ShareCardTheme) => void;
  onChangeCardRatio: (ratio: ShareCardRatio) => void;
  onToggleTranslation: (include: boolean) => void;
  onNotify: (msg: string) => void;
  onClose: () => void;
}

const THEMES: Array<{
  id: ShareCardTheme;
  labelAr: string;
  labelEn: string;
  swatch: string;
}> = [
  { id: "parchment", labelAr: "رقعة السحور", labelEn: "Parchment", swatch: "#F8F1E3" },
  { id: "forest", labelAr: "خضرة المدينة", labelEn: "Madinah Green", swatch: "#176B45" },
  { id: "night", labelAr: "ليل التهجد", labelEn: "Night", swatch: "#1A1D19" },
];

export default function ShareAyahModal({
  surahNumber,
  surahName,
  ayahNumber,
  pageNumber,
  textWithDiacritics,
  textWithoutDiacritics,
  includeDiacritics,
  cardTheme,
  cardRatio,
  includeTranslation,
  locale = "ar",
  isDark,
  oledBlack,
  onToggleDiacritics,
  onChangeCardTheme,
  onChangeCardRatio,
  onToggleTranslation,
  onNotify,
  onClose,
}: ShareAyahModalProps) {
  const t = getUiStrings(locale);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [translationText, setTranslationText] = useState<string>("");
  const [translationLoading, setTranslationLoading] = useState(false);

  const activeText = useMemo(
    () =>
      includeDiacritics
        ? textWithDiacritics
        : textWithoutDiacritics || textWithDiacritics,
    [includeDiacritics, textWithDiacritics, textWithoutDiacritics]
  );

  // Lazy-fetch Sahih International translation only when toggle is enabled
  useEffect(() => {
    if (!includeTranslation || !surahNumber || translationText) return;
    let cancelled = false;
    setTranslationLoading(true);
    fetch(`/api/tafsir?surah=${surahNumber}&ayah=${ayahNumber}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { sources?: Array<{ id: string; text: string }> } | null) => {
        if (cancelled) return;
        const entry = data?.sources?.find((s) => s.id === "en_sahih");
        if (entry?.text) {
          setTranslationText(entry.text);
        }
      })
      .catch(() => {
        // Silent fail — card renders cleanly without translation if offline.
      })
      .finally(() => {
        if (!cancelled) setTranslationLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [ayahNumber, includeTranslation, surahNumber, translationText]);

  const formattedCopy = useMemo(() => {
    const base = `«${activeText}»\n[سورة ${surahName}: ${toArabicDigits(ayahNumber)}]`;
    if (includeTranslation && translationText) {
      return `${base}\n\n${t.translationLabelPrefix}:\n${translationText}`;
    }
    return base;
  }, [
    activeText,
    ayahNumber,
    includeTranslation,
    surahName,
    t.translationLabelPrefix,
    translationText,
  ]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderAyahCardToCanvas(canvas, {
      ayahText: activeText,
      surahName,
      ayahNumber,
      pageNumber,
      theme: cardTheme,
      ratio: cardRatio,
      translationText: includeTranslation ? translationText : undefined,
      translationSourceLabel:
        includeTranslation && translationText
          ? t.translationLabelPrefix
          : undefined,
    });
  }, [
    activeText,
    ayahNumber,
    cardRatio,
    cardTheme,
    includeTranslation,
    pageNumber,
    surahName,
    t.translationLabelPrefix,
    translationText,
  ]);

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(formattedCopy);
      onNotify(locale === "en" ? "Ayah text copied" : "تم نسخ نص الآية الكريمة");
    } catch {
      onNotify(locale === "en" ? "Could not copy text" : "تعذر النسخ إلى الحافظة");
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
    a.download = `ayah-${surahName}-${ayahNumber}-${cardRatio.replace(":", "x")}.png`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(
      locale === "en" ? "Card saved as PNG" : "تم حفظ بطاقة الآية بصيغة PNG"
    );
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

  const previewAspectClass =
    cardRatio === "9:16"
      ? "aspect-[9/16] max-w-[210px]"
      : cardRatio === "1:1"
        ? "aspect-square max-w-[260px]"
        : "aspect-[4/5] max-w-[260px]";

  const ratios: Array<{ id: ShareCardRatio; label: string }> = [
    { id: "4:5", label: t.ratioPortrait },
    { id: "1:1", label: t.ratioSquare },
    { id: "9:16", label: t.ratioStory },
  ];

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
          <h2 className="text-lg font-semibold">{t.shareTitle}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className={`flex h-9 w-9 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 ${accent}`}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 pb-5">
          {/* Diacritics Toggle */}
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className={`text-xs font-medium ${muted}`}>{t.ayahTextLabel}</span>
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
                {t.withDiacritics}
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
                {t.withoutDiacritics}
              </button>
            </div>
          </div>

          {/* Aspect Ratio Picker */}
          <div className="mb-3 grid grid-cols-3 gap-2">
            {ratios.map((r) => {
              const active = cardRatio === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => onChangeCardRatio(r.id)}
                  className={`rounded-xl py-2 text-xs font-semibold transition-all ${
                    active
                      ? "bg-[#176B45] text-white"
                      : `ring-1 ring-black/10 dark:ring-white/10 ${cardBg}`
                  }`}
                >
                  {r.label}
                </button>
              );
            })}
          </div>

          {/* Card Theme Picker */}
          <div className="mb-3 grid grid-cols-3 gap-2">
            {THEMES.map((th) => {
              const active = cardTheme === th.id;
              return (
                <button
                  key={th.id}
                  type="button"
                  onClick={() => onChangeCardTheme(th.id)}
                  className={`flex items-center justify-center gap-2 rounded-xl px-2 py-2 text-xs font-medium ring-1 transition-all ${
                    active
                      ? "ring-2 ring-[#176B45] bg-[#176B45]/10"
                      : `ring-black/10 dark:ring-white/10 ${cardBg}`
                  }`}
                >
                  <span
                    className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/20"
                    style={{ backgroundColor: th.swatch }}
                  />
                  <span className="truncate">
                    {locale === "en" ? th.labelEn : th.labelAr}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Optional Translation Line Toggle */}
          {surahNumber && (
            <button
              type="button"
              onClick={() => onToggleTranslation(!includeTranslation)}
              className={`mb-4 flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-right ring-1 transition-all ${
                includeTranslation
                  ? "bg-[#176B45]/10 ring-[#176B45]"
                  : `ring-black/10 dark:ring-white/10 ${cardBg}`
              }`}
            >
              <span className="flex items-center gap-2 text-xs font-medium">
                <Languages className={`h-4 w-4 shrink-0 ${accent}`} />
                <span>
                  {t.includeTranslation}
                  {translationLoading ? "…" : ""}
                </span>
              </span>
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 ${
                  includeTranslation
                    ? "border-[#176B45] bg-[#176B45] text-white"
                    : "border-[#176B45]"
                }`}
              >
                {includeTranslation && <Check className="h-3.5 w-3.5" />}
              </span>
            </button>
          )}

          {/* Live Card Preview Canvas */}
          <div className="mb-4 flex justify-center">
            <canvas
              ref={canvasRef}
              className={`w-full rounded-2xl shadow-lg ring-1 ring-black/10 transition-all dark:ring-white/10 ${previewAspectClass}`}
            />
          </div>

          {/* Text Preview */}
          <div className={`mb-4 rounded-2xl p-3.5 shadow-xs ${cardBg}`}>
            <p className="line-clamp-4 whitespace-pre-line text-sm leading-relaxed select-text">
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
            <span>{t.copyText}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleDownloadPng()}
            className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-black/5 text-xs font-semibold hover:bg-black/10 dark:bg-white/10 dark:hover:bg-white/15"
          >
            <Download className="h-4 w-4" />
            <span>{t.savePng}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleShareCard()}
            className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#176B45] text-xs font-semibold text-white hover:opacity-90"
          >
            <Share2 className="h-4 w-4" />
            <span>{t.share}</span>
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
