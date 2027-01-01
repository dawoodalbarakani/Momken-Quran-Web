"use client";

import { motion } from "motion/react";
import { Gauge, Moon, Repeat, Repeat1, X } from "lucide-react";
import type {
  AudioRepeatCount,
  AudioSpeedOption,
} from "@/src/storage/reader-store";
import { toArabicDigits } from "@/src/utils/arabic";

export type SleepTimerMode = "off" | "15" | "30" | "60" | "page";

export interface AyahRangeLoopConfig {
  enabled: boolean;
  startIndex: number;
  endIndex: number;
}

interface AudioControlsPopoverProps {
  repeatCount: AudioRepeatCount;
  speed: AudioSpeedOption;
  sleepMode: SleepTimerMode;
  sleepSecondsLeft: number | null;
  pageAyahKeys: [number, number][];
  rangeLoop: AyahRangeLoopConfig;
  isDark: boolean;
  oledBlack: boolean;
  onChangeRepeat: (count: AudioRepeatCount) => void;
  onChangeSpeed: (speed: AudioSpeedOption) => void;
  onSelectSleepTimer: (mode: SleepTimerMode) => void;
  onChangeRangeLoop: (next: AyahRangeLoopConfig) => void;
  onPlayRangeLoop: () => void;
  onClose: () => void;
}

const REPEAT_OPTIONS: Array<{ value: AudioRepeatCount; label: string }> = [
  { value: 1, label: "١×" },
  { value: 3, label: "٣×" },
  { value: 5, label: "٥×" },
  { value: 10, label: "١٠×" },
  { value: 0, label: "∞" },
];

const SPEED_OPTIONS: Array<{ value: AudioSpeedOption; label: string }> = [
  { value: 0.75, label: "٠٫٧٥×" },
  { value: 1, label: "١×" },
  { value: 1.25, label: "١٫٢٥×" },
  { value: 1.5, label: "١٫٥×" },
  { value: 2, label: "٢×" },
];

const SLEEP_OPTIONS: Array<{ value: SleepTimerMode; label: string }> = [
  { value: "off", label: "إيقاف" },
  { value: "15", label: "١٥ د" },
  { value: "30", label: "٣٠ د" },
  { value: "60", label: "٦٠ د" },
  { value: "page", label: "نهاية الصفحة" },
];

export function formatSleepCountdown(seconds: number | null): string {
  if (seconds === null || seconds <= 0) return "";
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${toArabicDigits(mins)}:${toArabicDigits(String(secs).padStart(2, "0"))}`;
}

export default function AudioControlsPopover({
  repeatCount,
  speed,
  sleepMode,
  sleepSecondsLeft,
  pageAyahKeys,
  rangeLoop,
  isDark,
  oledBlack,
  onChangeRepeat,
  onChangeSpeed,
  onSelectSleepTimer,
  onChangeRangeLoop,
  onPlayRangeLoop,
  onClose,
}: AudioControlsPopoverProps) {
  const cardBg = isDark
    ? oledBlack
      ? "bg-[#121212] text-[#ECE7DC] ring-white/10"
      : "bg-[#262A25] text-[#ECE7DC] ring-white/10"
    : "bg-[#FAF6EE] text-[#24201B] ring-black/10";
  const pillOff = isDark
    ? "bg-white/8 text-[#ECE7DC]/80 hover:bg-white/14"
    : "bg-black/5 text-[#24201B]/80 hover:bg-black/10";
  const selectCls = isDark
    ? "border-white/15 bg-[#1B1F1B] text-[#ECE7DC]"
    : "border-black/15 bg-white text-[#24201B]";
  const accent = isDark ? "text-[#7FD1A6]" : "text-[#176B45]";
  const muted = isDark ? "text-[#ECE7DC]/60" : "text-[#8B7B65]";

  const safeMax = Math.max(0, pageAyahKeys.length - 1);
  const startIdx = Math.min(Math.max(0, rangeLoop.startIndex), safeMax);
  const endIdx = Math.min(Math.max(startIdx, rangeLoop.endIndex), safeMax);

  return (
    <motion.div
      initial={{ opacity: 0, y: 14, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 10, scale: 0.95 }}
      transition={{ type: "spring", damping: 28, stiffness: 400, mass: 0.8 }}
      className={`pointer-events-auto mb-2 max-h-[65dvh] w-full max-w-[390px] origin-bottom overflow-y-auto rounded-3xl p-4 shadow-xl ring-1 backdrop-blur-md ${cardBg}`}
    >
      <div className="mb-3 flex items-center justify-between">
        <span className="text-sm font-semibold">إعدادات التلاوة والحفظ</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق"
          className={`flex h-8 w-8 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 ${accent}`}
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Repeat per ayah */}
      <div className="mb-3.5">
        <div className={`mb-1.5 flex items-center gap-1.5 text-xs ${muted}`}>
          <Repeat className="h-3.5 w-3.5" />
          <span>تكرار الآية</span>
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {REPEAT_OPTIONS.map((opt) => {
            const active = repeatCount === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChangeRepeat(opt.value)}
                className={`h-9 rounded-xl text-xs font-semibold tabular-nums transition-colors ${
                  active ? "bg-[#176B45] text-white" : pillOff
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Ayah-Range Loop (A → B) */}
      {pageAyahKeys.length > 0 && (
        <div className="mb-3.5 rounded-2xl border border-[#176B45]/20 p-3">
          <div className="mb-2 flex items-center justify-between">
            <div className={`flex items-center gap-1.5 text-xs font-medium ${muted}`}>
              <Repeat1 className="h-3.5 w-3.5" />
              <span>تكرار نطاق آيات</span>
            </div>
            <button
              type="button"
              onClick={() =>
                onChangeRangeLoop({
                  enabled: !rangeLoop.enabled,
                  startIndex: startIdx,
                  endIndex: endIdx,
                })
              }
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                rangeLoop.enabled ? "bg-[#176B45] text-white" : pillOff
              }`}
            >
              {rangeLoop.enabled ? "مفعّل" : "تفعيل"}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1">
              <span className={`text-[10px] ${muted}`}>من الآية</span>
              <select
                value={startIdx}
                onChange={(e) => {
                  const nextStart = Number(e.target.value);
                  onChangeRangeLoop({
                    ...rangeLoop,
                    startIndex: nextStart,
                    endIndex: Math.max(nextStart, endIdx),
                  });
                }}
                className={`h-9 rounded-xl border px-2 text-xs font-medium outline-none ${selectCls}`}
              >
                {pageAyahKeys.map(([s, a], idx) => (
                  <option key={`start-${s}-${a}`} value={idx}>
                    {toArabicDigits(s)}:{toArabicDigits(a)}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className={`text-[10px] ${muted}`}>إلى الآية</span>
              <select
                value={endIdx}
                onChange={(e) => {
                  const nextEnd = Number(e.target.value);
                  onChangeRangeLoop({
                    ...rangeLoop,
                    startIndex: Math.min(startIdx, nextEnd),
                    endIndex: nextEnd,
                  });
                }}
                className={`h-9 rounded-xl border px-2 text-xs font-medium outline-none ${selectCls}`}
              >
                {pageAyahKeys.map(([s, a], idx) => (
                  <option key={`end-${s}-${a}`} value={idx}>
                    {toArabicDigits(s)}:{toArabicDigits(a)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <button
            type="button"
            onClick={onPlayRangeLoop}
            className="mt-2 h-9 w-full rounded-xl bg-[#176B45] text-xs font-semibold text-white transition-opacity hover:opacity-90"
          >
            تشغيل وتكرار النطاق المحدد
          </button>
        </div>
      )}

      {/* Playback Speed */}
      <div className="mb-3.5">
        <div className={`mb-1.5 flex items-center gap-1.5 text-xs ${muted}`}>
          <Gauge className="h-3.5 w-3.5" />
          <span>سرعة التلاوة</span>
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {SPEED_OPTIONS.map((opt) => {
            const active = speed === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChangeSpeed(opt.value)}
                className={`h-9 rounded-xl text-xs font-semibold tabular-nums transition-colors ${
                  active ? "bg-[#176B45] text-white" : pillOff
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sleep Timer */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <div className={`flex items-center gap-1.5 text-xs ${muted}`}>
            <Moon className="h-3.5 w-3.5" />
            <span>مؤقت النوم</span>
          </div>
          {sleepMode !== "off" && (
            <span className={`text-xs font-semibold tabular-nums ${accent}`}>
              {sleepMode === "page"
                ? "يتوقف بنهاية الصفحة"
                : formatSleepCountdown(sleepSecondsLeft)}
            </span>
          )}
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {SLEEP_OPTIONS.map((opt) => {
            const active = sleepMode === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onSelectSleepTimer(opt.value)}
                className={`h-9 rounded-xl px-1 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                  active ? "bg-[#176B45] text-white" : pillOff
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}
