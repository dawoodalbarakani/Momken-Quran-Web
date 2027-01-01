"use client";

import { motion } from "motion/react";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import type {
  HifzRating,
  HifzReviewEntry,
  MemorizationMaskStyle,
} from "@/src/storage/reader-store";
import { toArabicDigits } from "@/src/utils/arabic";
import { formatRelativeReview } from "@/src/utils/hifz";

interface MemorizationBarProps {
  maskStyle: MemorizationMaskStyle;
  hiddenCount: number;
  currentReview: HifzReviewEntry | null;
  dueReviewCount: number;
  isDark: boolean;
  oledBlack: boolean;
  onChangeStyle: (style: MemorizationMaskStyle) => void;
  onRevealNextWord: () => void;
  onRevealNextLine: () => void;
  onRevealFirstWords: () => void;
  onHidePrevious: () => void;
  onRevealAll: () => void;
  onHideAll: () => void;
  onRatePage: (rating: HifzRating) => void;
  onClose: () => void;
}

const STYLE_OPTIONS: Array<{ id: MemorizationMaskStyle; label: string }> = [
  { id: "block", label: "تغطية" },
  { id: "blur", label: "تمويه" },
  { id: "hide", label: "إخفاء" },
];

export default function MemorizationBar({
  maskStyle,
  hiddenCount,
  currentReview,
  dueReviewCount,
  isDark,
  oledBlack,
  onChangeStyle,
  onRevealNextWord,
  onRevealNextLine,
  onRevealFirstWords,
  onHidePrevious,
  onRevealAll,
  onHideAll,
  onRatePage,
  onClose,
}: MemorizationBarProps) {
  const cardBg = isDark
    ? oledBlack
      ? "bg-[#111111]/95 text-[#ECE7DC] ring-white/15"
      : "bg-[#262A25]/95 text-[#ECE7DC] ring-white/10"
    : "bg-[#FAF6EE]/95 text-[#24201B] ring-black/10";
  const btnMuted = isDark
    ? "bg-white/8 hover:bg-white/14"
    : "bg-black/5 hover:bg-black/10";
  const accent = isDark ? "text-[#7FD1A6]" : "text-[#176B45]";
  const muted = isDark ? "text-[#ECE7DC]/65" : "text-[#8B7B65]";

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 16, scale: 0.96 }}
      transition={{ type: "spring", damping: 28, stiffness: 380, mass: 0.85 }}
      className="pointer-events-none absolute inset-x-3 bottom-16 z-30 flex justify-center sm:bottom-[124px]"
    >
      <div
        role="region"
        aria-label="أدوات اختبار الحفظ والمراجعة"
        className={`pointer-events-auto w-full max-w-[500px] rounded-3xl p-3.5 shadow-xl ring-1 backdrop-blur-md ${cardBg}`}
      >
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold">وضع اختبار الحفظ</span>
            <span className={`text-[11px] tabular-nums ${muted}`}>
              {hiddenCount > 0
                ? `${toArabicDigits(hiddenCount)} كلمة مخفية`
                : "الصفحة مكشوفة"}
            </span>
            {dueReviewCount > 0 && (
              <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                {toArabicDigits(dueReviewCount)} مستحقة
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <div className="flex overflow-hidden rounded-xl border border-[#176B45]/40">
              {STYLE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeStyle(opt.id)}
                  className={`px-2 py-1 text-[11px] font-semibold transition-colors ${
                    maskStyle === opt.id
                      ? "bg-[#176B45] text-white"
                      : "bg-transparent"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق وضع الحفظ"
              className={`flex h-8 w-8 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 ${accent}`}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-6 gap-1.5">
          <button
            type="button"
            onClick={onRevealNextWord}
            className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl bg-[#176B45] px-1 text-[10px] font-semibold text-white hover:opacity-90"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>كلمة</span>
          </button>

          <button
            type="button"
            onClick={onRevealFirstWords}
            title="إظهار الكلمة الأولى من كل آية للتذكير"
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[10px] font-semibold ${btnMuted}`}
          >
            <Sparkles className={`h-4 w-4 ${accent}`} />
            <span>أول كلمة</span>
          </button>

          <button
            type="button"
            onClick={onRevealNextLine}
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[10px] font-semibold ${btnMuted}`}
          >
            <Eye className={`h-4 w-4 ${accent}`} />
            <span>٥ كلمات</span>
          </button>

          <button
            type="button"
            onClick={onHidePrevious}
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[10px] font-semibold ${btnMuted}`}
          >
            <ChevronRight className="h-4 w-4" />
            <span>إخفاء</span>
          </button>

          <button
            type="button"
            onClick={onRevealAll}
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[10px] font-semibold ${btnMuted}`}
          >
            <Eye className="h-4 w-4" />
            <span>الكل</span>
          </button>

          <button
            type="button"
            onClick={onHideAll}
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[10px] font-semibold ${btnMuted}`}
          >
            {hiddenCount === 0 ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <RotateCcw className="h-4 w-4" />
            )}
            <span>إعادة</span>
          </button>
        </div>

        {/* Spaced repetition self-rating row */}
        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-black/10 pt-2.5 dark:border-white/10">
          <div className={`text-[10px] ${muted}`}>
            {currentReview
              ? `مراجعة سابقة (${toArabicDigits(currentReview.reps)}) • ${formatRelativeReview(currentReview.nextReviewAt)}`
              : "قيّم حفظك لجدولة المراجعة"}
          </div>
          <div className="flex items-center gap-1">
            {(
              [
                {
                  id: "hard",
                  label: "صعب",
                  cls: "bg-red-500/12 text-red-700 hover:bg-red-500/20 dark:text-red-300",
                },
                {
                  id: "good",
                  label: "جيد",
                  cls: "bg-amber-500/12 text-amber-800 hover:bg-amber-500/20 dark:text-amber-300",
                },
                {
                  id: "easy",
                  label: "سهل",
                  cls: "bg-emerald-600/15 text-[#176B45] hover:bg-emerald-600/25 dark:text-[#7FD1A6]",
                },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => onRatePage(btn.id)}
                className={`min-h-[30px] rounded-lg px-2.5 text-[11px] font-semibold transition-colors ${btn.cls}`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
