"use client";

import { motion } from "motion/react";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  RotateCcw,
  X,
} from "lucide-react";
import type { MemorizationMaskStyle } from "@/src/storage/reader-store";
import { toArabicDigits } from "@/src/utils/arabic";

interface MemorizationBarProps {
  maskStyle: MemorizationMaskStyle;
  hiddenCount: number;
  isDark: boolean;
  oledBlack: boolean;
  onChangeStyle: (style: MemorizationMaskStyle) => void;
  onRevealNextWord: () => void;
  onRevealNextLine: () => void;
  onHidePrevious: () => void;
  onRevealAll: () => void;
  onHideAll: () => void;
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
  isDark,
  oledBlack,
  onChangeStyle,
  onRevealNextWord,
  onRevealNextLine,
  onHidePrevious,
  onRevealAll,
  onHideAll,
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
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 18 }}
      transition={{ duration: 0.18 }}
      className="pointer-events-none absolute inset-x-3 bottom-16 z-30 flex justify-center sm:bottom-[124px]"
    >
      <div
        className={`pointer-events-auto w-full max-w-[460px] rounded-3xl p-3.5 shadow-xl ring-1 backdrop-blur-md ${cardBg}`}
      >
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold">وضع اختبار الحفظ</span>
            <span className={`text-[11px] tabular-nums ${muted}`}>
              {hiddenCount > 0
                ? `${toArabicDigits(hiddenCount)} كلمة مخفية`
                : "الصفحة مكشوفة"}
            </span>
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

        <div className="grid grid-cols-5 gap-1.5">
          <button
            type="button"
            onClick={onRevealNextWord}
            className="flex min-h-[42px] flex-col items-center justify-center gap-0.5 rounded-xl bg-[#176B45] px-1 text-[10px] font-semibold text-white hover:opacity-90"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>كلمة</span>
          </button>

          <button
            type="button"
            onClick={onRevealNextLine}
            className={`flex min-h-[42px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[10px] font-semibold ${btnMuted}`}
          >
            <Eye className={`h-4 w-4 ${accent}`} />
            <span>٥ كلمات</span>
          </button>

          <button
            type="button"
            onClick={onHidePrevious}
            className={`flex min-h-[42px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[10px] font-semibold ${btnMuted}`}
          >
            <ChevronRight className="h-4 w-4" />
            <span>إخفاء</span>
          </button>

          <button
            type="button"
            onClick={onRevealAll}
            className={`flex min-h-[42px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[10px] font-semibold ${btnMuted}`}
          >
            <Eye className="h-4 w-4" />
            <span>إظهار الكل</span>
          </button>

          <button
            type="button"
            onClick={onHideAll}
            className={`flex min-h-[42px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[10px] font-semibold ${btnMuted}`}
          >
            {hiddenCount === 0 ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <RotateCcw className="h-4 w-4" />
            )}
            <span>إعادة</span>
          </button>
        </div>

        <p className={`mt-2 text-center text-[10px] ${muted}`}>
          اضغط على أي كلمة مخفية في الصفحة لكشفها منفردة
        </p>
      </div>
    </motion.div>
  );
}
