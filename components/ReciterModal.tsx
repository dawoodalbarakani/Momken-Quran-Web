"use client";

import { motion } from "motion/react";
import { Info, Volume2, X } from "lucide-react";
import { RECITERS } from "@/src/storage/reader-store";

interface ReciterModalProps {
  selectedReciterId: string;
  isDark: boolean;
  oledBlack: boolean;
  onSelectReciter: (reciterId: string) => void;
  onNotify: (msg: string) => void;
  onClose: () => void;
}

export default function ReciterModal({
  selectedReciterId,
  isDark,
  oledBlack,
  onSelectReciter,
  onNotify,
  onClose,
}: ReciterModalProps) {
  const sheetBg = isDark
    ? oledBlack
      ? "bg-[#0A0A0A] text-[#ECE7DC]"
      : "bg-[#1F221E] text-[#ECE7DC]"
    : "bg-[#FAF6EE] text-[#24201B]";
  const stripBg = isDark ? "bg-white/5" : "bg-[#EFEAE0]";
  const accent = isDark ? "text-[#7FD1A6]" : "text-[#176B45]";
  const muted = isDark ? "text-[#ECE7DC]/60" : "text-[#8B7B65]";

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-40 flex items-end justify-center bg-black/45 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 32, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 32, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className={`flex h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] shadow-2xl sm:rounded-3xl ${sheetBg}`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4">
          <h2 className="text-xl font-semibold">اختيار القارئ</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className={`flex h-9 w-9 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 ${accent}`}
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Scrollable Reciters */}
        <div className="flex-1 overflow-y-auto">
          <div className={`px-5 py-2 text-xs font-semibold ${stripBg} ${muted}`}>
            التلاوات برواية حفص عن عاصم
          </div>

          <div className="flex flex-col divide-y divide-black/5 dark:divide-white/5">
            {RECITERS.map((r) => {
              const active = r.id === selectedReciterId;
              return (
                <div
                  key={r.id}
                  className={`flex items-center justify-between px-5 py-3.5 transition-colors ${
                    active
                      ? isDark
                        ? "bg-white/10"
                        : "bg-[#EFE9DC]"
                      : "hover:bg-black/[0.03] dark:hover:bg-white/[0.03]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectReciter(r.id);
                      onClose();
                    }}
                    className="flex flex-1 items-center gap-3 text-right"
                  >
                    <Volume2
                      className={`h-5 w-5 shrink-0 ${
                        active ? accent : "opacity-35"
                      }`}
                    />
                    <span
                      className={`text-base ${
                        active ? `font-bold ${accent}` : "font-medium"
                      }`}
                    >
                      {r.name}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onNotify(`${r.name} — ${r.style}`)}
                    aria-label={`معلومات عن ${r.name}`}
                    className={`flex h-8 w-8 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 ${accent}`}
                  >
                    <Info className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
