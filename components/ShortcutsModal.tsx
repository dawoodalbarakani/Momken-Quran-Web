"use client";

import { motion } from "motion/react";
import { FADE_BACKDROP, SPRING_SHEET } from "@/src/utils/motion";
import { Keyboard, X } from "lucide-react";

interface ShortcutsModalProps {
  isDark: boolean;
  oledBlack: boolean;
  onClose: () => void;
}

const SHORTCUTS: Array<{ keys: string; desc: string }> = [
  { keys: "← / →", desc: "الصفحة التالية / السابقة (حسب اتجاه المصحف)" },
  { keys: "Space", desc: "تشغيل أو إيقاف التلاوة الصوتية" },
  { keys: "M", desc: "تفعيل أو إغلاق وضع اختبار الحفظ" },
  { keys: "S", desc: "التبديل بين عرض صفحة واحدة وصفحتين" },
  { keys: "/", desc: "فتح البحث السريع في المصحف" },
  { keys: "?", desc: "إظهار قائمة اختصارات لوحة المفاتيح" },
  { keys: "Esc", desc: "إغلاق النافذة أو القائمة المفتوحة" },
];

export default function ShortcutsModal({
  isDark,
  oledBlack,
  onClose,
}: ShortcutsModalProps) {
  const sheetBg = isDark
    ? oledBlack
      ? "bg-[#0D0D0D] text-[#ECE7DC]"
      : "bg-[#1F221E] text-[#ECE7DC]"
    : "bg-[#FAF6EE] text-[#24201B]";
  const cardBg = isDark
    ? oledBlack
      ? "bg-[#171717]"
      : "bg-[#2A2E29]"
    : "bg-white";
  const accent = isDark ? "text-[#7FD1A6]" : "text-[#176B45]";

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={FADE_BACKDROP}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="اختصارات لوحة المفاتيح"
        initial={{ scale: 0.94, opacity: 0, y: 12 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 8 }}
        transition={SPRING_SHEET}
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-md overflow-hidden rounded-3xl p-5 shadow-2xl ${sheetBg}`}
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Keyboard className={`h-5 w-5 ${accent}`} />
            <h2 className="text-lg font-semibold">اختصارات لوحة المفاتيح</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className={`flex h-9 w-9 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 ${accent}`}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className={`divide-y divide-black/5 rounded-2xl px-4 dark:divide-white/5 ${cardBg}`}>
          {SHORTCUTS.map((item) => (
            <div
              key={item.keys}
              className="flex items-center justify-between gap-3 py-3 text-sm"
            >
              <span>{item.desc}</span>
              <kbd
                dir="ltr"
                className="shrink-0 rounded-lg border border-black/15 bg-black/[0.04] px-2 py-0.5 font-mono text-xs font-semibold dark:border-white/15 dark:bg-white/10"
              >
                {item.keys}
              </kbd>
            </div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}
