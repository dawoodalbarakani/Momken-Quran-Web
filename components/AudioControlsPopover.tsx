"use client";

import { motion } from "motion/react";
import { Gauge, Moon, Pause, Repeat, Repeat1, X } from "lucide-react";
import type { QvpAtlas } from "@/src/qvp/types";
import type {
  AudioRepeatCount,
  AudioShadowGapOption,
  AudioSpeedOption,
} from "@/src/storage/reader-store";
import { toArabicDigits } from "@/src/utils/arabic";
import type { AppLocale } from "@/src/utils/i18n";
import { getUiStrings } from "@/src/utils/i18n";

export type SleepTimerMode = "off" | "15" | "30" | "60" | "page";

export interface AyahRef {
  surah: number;
  ayah: number;
}

export interface AyahRangeLoopConfig {
  enabled: boolean;
  mode: "page" | "cross";
  startIndex: number;
  endIndex: number;
  startRef?: AyahRef;
  endRef?: AyahRef;
}

interface AudioControlsPopoverProps {
  atlas: QvpAtlas | null;
  repeatCount: AudioRepeatCount;
  shadowGapSeconds: AudioShadowGapOption;
  shadowCountdown: number | null;
  speed: AudioSpeedOption;
  sleepMode: SleepTimerMode;
  sleepSecondsLeft: number | null;
  pageAyahKeys: [number, number][];
  rangeLoop: AyahRangeLoopConfig;
  locale?: AppLocale;
  isDark: boolean;
  oledBlack: boolean;
  onChangeRepeat: (count: AudioRepeatCount) => void;
  onChangeShadowGap: (gap: AudioShadowGapOption) => void;
  onChangeSpeed: (speed: AudioSpeedOption) => void;
  onSelectSleepTimer: (mode: SleepTimerMode) => void;
  onChangeRangeLoop: (next: AyahRangeLoopConfig) => void;
  onPlayRangeLoop: (next?: AyahRangeLoopConfig) => void;
  onClose: () => void;
}

const REPEAT_OPTIONS: Array<{ value: AudioRepeatCount; label: string }> = [
  { value: 1, label: "١×" },
  { value: 3, label: "٣×" },
  { value: 5, label: "٥×" },
  { value: 10, label: "١٠×" },
  { value: 0, label: "∞" },
];

const SHADOW_GAP_OPTIONS: Array<{ value: AudioShadowGapOption; key: "off" | "2" | "4" | "6" | "auto" }> = [
  { value: 0, key: "off" },
  { value: 2, key: "2" },
  { value: 4, key: "4" },
  { value: 6, key: "6" },
  { value: -1, key: "auto" },
];

const SPEED_OPTIONS: Array<{ value: AudioSpeedOption; label: string }> = [
  { value: 0.75, label: "٠٫٧٥×" },
  { value: 1, label: "١×" },
  { value: 1.25, label: "١٫٢٥×" },
  { value: 1.5, label: "١٫٥×" },
  { value: 2, label: "٢×" },
];

const SLEEP_OPTIONS: Array<{ value: SleepTimerMode; labelAr: string; labelEn: string }> = [
  { value: "off", labelAr: "إيقاف", labelEn: "Off" },
  { value: "15", labelAr: "١٥ د", labelEn: "15m" },
  { value: "30", labelAr: "٣٠ د", labelEn: "30m" },
  { value: "60", labelAr: "٦٠ د", labelEn: "60m" },
  { value: "page", labelAr: "نهاية الصفحة", labelEn: "Page end" },
];

export function formatSleepCountdown(seconds: number | null): string {
  if (seconds === null || seconds <= 0) return "";
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${toArabicDigits(mins)}:${toArabicDigits(String(secs).padStart(2, "0"))}`;
}

function compareAyahRef(a: AyahRef, b: AyahRef): number {
  if (a.surah !== b.surah) return a.surah - b.surah;
  return a.ayah - b.ayah;
}

export default function AudioControlsPopover({
  atlas,
  repeatCount,
  shadowGapSeconds,
  shadowCountdown,
  speed,
  sleepMode,
  sleepSecondsLeft,
  pageAyahKeys,
  rangeLoop,
  locale = "ar",
  isDark,
  oledBlack,
  onChangeRepeat,
  onChangeShadowGap,
  onChangeSpeed,
  onSelectSleepTimer,
  onChangeRangeLoop,
  onPlayRangeLoop,
  onClose,
}: AudioControlsPopoverProps) {
  const t = getUiStrings(locale);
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

  const defaultStartRef: AyahRef =
    rangeLoop.startRef ??
    (pageAyahKeys.length > 0
      ? { surah: pageAyahKeys[startIdx][0], ayah: pageAyahKeys[startIdx][1] }
      : { surah: 1, ayah: 1 });
  const defaultEndRef: AyahRef =
    rangeLoop.endRef ??
    (pageAyahKeys.length > 0
      ? { surah: pageAyahKeys[endIdx][0], ayah: pageAyahKeys[endIdx][1] }
      : { surah: 1, ayah: 7 });

  const surahs = atlas ? atlas.surahs() : [];
  const startSurahMax = atlas?.surah(defaultStartRef.surah)?.ayahCount ?? 286;
  const endSurahMax = atlas?.surah(defaultEndRef.surah)?.ayahCount ?? 286;

  const updateCrossRef = (which: "start" | "end", next: AyahRef) => {
    let startRef = which === "start" ? next : defaultStartRef;
    let endRef = which === "end" ? next : defaultEndRef;
    if (compareAyahRef(startRef, endRef) > 0) {
      if (which === "start") endRef = startRef;
      else startRef = endRef;
    }
    onChangeRangeLoop({
      ...rangeLoop,
      mode: "cross",
      startRef,
      endRef,
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 14, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 10, scale: 0.95 }}
      transition={{ type: "spring", damping: 28, stiffness: 400, mass: 0.8 }}
      className={`pointer-events-auto mb-2 max-h-[76dvh] w-full max-w-[400px] origin-bottom overflow-y-auto rounded-3xl p-4 shadow-xl ring-1 backdrop-blur-md ${cardBg}`}
    >
      <div className="mb-3 flex items-center justify-between">
        <span className="text-sm font-semibold">{t.audioSettingsTitle}</span>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.close}
          className={`flex h-8 w-8 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 ${accent}`}
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Repeat per ayah */}
      <div className="mb-3.5">
        <div className={`mb-1.5 flex items-center gap-1.5 text-xs ${muted}`}>
          <Repeat className="h-3.5 w-3.5" />
          <span>{t.repeatAyah}</span>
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
                {locale === "en" && opt.value !== 0 ? `${opt.value}×` : opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Shadowing Pause Gap (for Hifz repeat-after-reciter) */}
      <div className="mb-3.5">
        <div className="mb-1 flex items-center justify-between gap-2">
          <div className={`flex items-center gap-1.5 text-xs ${muted}`}>
            <Pause className="h-3.5 w-3.5" />
            <span>{t.shadowingGap}</span>
          </div>
          {shadowCountdown !== null && shadowCountdown > 0 && (
            <span className={`text-[11px] font-semibold tabular-nums ${accent}`}>
              {locale === "en"
                ? `Repeat (${shadowCountdown}s)`
                : `ردّد (${toArabicDigits(shadowCountdown)} ث)`}
            </span>
          )}
        </div>
        <p className={`mb-1.5 text-[10px] ${muted}`}>{t.shadowingGapDesc}</p>
        <div className="grid grid-cols-5 gap-1.5">
          {SHADOW_GAP_OPTIONS.map((opt) => {
            const active = shadowGapSeconds === opt.value;
            const label =
              opt.key === "off"
                ? t.shadowingOff
                : opt.key === "auto"
                  ? t.shadowingAuto
                  : locale === "en"
                    ? `${opt.key}s`
                    : `${toArabicDigits(Number(opt.key))} ث`;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChangeShadowGap(opt.value)}
                className={`h-9 rounded-xl px-1 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                  active ? "bg-[#176B45] text-white" : pillOff
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Ayah-Range Loop (This Page or Cross-Page Surah:Ayah) */}
      {(pageAyahKeys.length > 0 || surahs.length > 0) && (
        <div className="mb-3.5 rounded-2xl border border-[#176B45]/20 p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className={`flex items-center gap-1.5 text-xs font-medium ${muted}`}>
              <Repeat1 className="h-3.5 w-3.5" />
              <span>{t.rangeLoop}</span>
            </div>
            <button
              type="button"
              onClick={() =>
                onChangeRangeLoop({
                  ...rangeLoop,
                  enabled: !rangeLoop.enabled,
                  startIndex: startIdx,
                  endIndex: endIdx,
                  startRef: defaultStartRef,
                  endRef: defaultEndRef,
                })
              }
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                rangeLoop.enabled ? "bg-[#176B45] text-white" : pillOff
              }`}
            >
              {rangeLoop.enabled ? t.rangeActive : t.rangeEnable}
            </button>
          </div>

          {/* Mode Toggle */}
          <div className="mb-2.5 grid grid-cols-2 gap-1 rounded-xl bg-black/5 p-0.5 dark:bg-white/8">
            <button
              type="button"
              onClick={() => onChangeRangeLoop({ ...rangeLoop, mode: "page" })}
              className={`rounded-lg py-1.5 text-[11px] font-semibold transition-colors ${
                rangeLoop.mode === "page"
                  ? "bg-[#176B45] text-white"
                  : muted
              }`}
            >
              {t.rangeThisPage}
            </button>
            <button
              type="button"
              onClick={() =>
                onChangeRangeLoop({
                  ...rangeLoop,
                  mode: "cross",
                  startRef: defaultStartRef,
                  endRef: defaultEndRef,
                })
              }
              className={`rounded-lg py-1.5 text-[11px] font-semibold transition-colors ${
                rangeLoop.mode === "cross"
                  ? "bg-[#176B45] text-white"
                  : muted
              }`}
            >
              {t.rangeCrossPage}
            </button>
          </div>

          {rangeLoop.mode === "page" ? (
            <div className="grid grid-cols-2 gap-2">
              <label className="flex flex-col gap-1">
                <span className={`text-[10px] ${muted}`}>{t.rangeFrom}</span>
                <select
                  value={startIdx}
                  onChange={(e) => {
                    const nextStart = Number(e.target.value);
                    onChangeRangeLoop({
                      ...rangeLoop,
                      mode: "page",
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
                <span className={`text-[10px] ${muted}`}>{t.rangeTo}</span>
                <select
                  value={endIdx}
                  onChange={(e) => {
                    const nextEnd = Number(e.target.value);
                    onChangeRangeLoop({
                      ...rangeLoop,
                      mode: "page",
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
          ) : (
            <div className="flex flex-col gap-2">
              <div className="grid grid-cols-[1fr_76px] gap-1.5">
                <label className="flex flex-col gap-1">
                  <span className={`text-[10px] ${muted}`}>{t.rangeFrom}</span>
                  <select
                    value={defaultStartRef.surah}
                    onChange={(e) => {
                      const s = Number(e.target.value);
                      updateCrossRef("start", { surah: s, ayah: 1 });
                    }}
                    className={`h-9 rounded-xl border px-2 text-xs font-medium outline-none ${selectCls}`}
                  >
                    {surahs.map((s) => (
                      <option key={`cs-${s.number}`} value={s.number}>
                        {locale === "en"
                          ? `${s.number}. ${s.english}`
                          : `${toArabicDigits(s.number)}. ${s.arabic}`}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className={`text-[10px] ${muted}`}>
                    {locale === "en" ? "Ayah" : "الآية"}
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={startSurahMax}
                    value={defaultStartRef.ayah}
                    onChange={(e) => {
                      const v = Math.max(
                        1,
                        Math.min(startSurahMax, Number(e.target.value) || 1)
                      );
                      updateCrossRef("start", {
                        surah: defaultStartRef.surah,
                        ayah: v,
                      });
                    }}
                    className={`h-9 rounded-xl border px-2 text-center text-xs font-medium outline-none ${selectCls}`}
                  />
                </label>
              </div>

              <div className="grid grid-cols-[1fr_76px] gap-1.5">
                <label className="flex flex-col gap-1">
                  <span className={`text-[10px] ${muted}`}>{t.rangeTo}</span>
                  <select
                    value={defaultEndRef.surah}
                    onChange={(e) => {
                      const s = Number(e.target.value);
                      const maxA = atlas?.surah(s)?.ayahCount ?? 1;
                      updateCrossRef("end", { surah: s, ayah: maxA });
                    }}
                    className={`h-9 rounded-xl border px-2 text-xs font-medium outline-none ${selectCls}`}
                  >
                    {surahs.map((s) => (
                      <option key={`ce-${s.number}`} value={s.number}>
                        {locale === "en"
                          ? `${s.number}. ${s.english}`
                          : `${toArabicDigits(s.number)}. ${s.arabic}`}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className={`text-[10px] ${muted}`}>
                    {locale === "en" ? "Ayah" : "الآية"}
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={endSurahMax}
                    value={defaultEndRef.ayah}
                    onChange={(e) => {
                      const v = Math.max(
                        1,
                        Math.min(endSurahMax, Number(e.target.value) || 1)
                      );
                      updateCrossRef("end", {
                        surah: defaultEndRef.surah,
                        ayah: v,
                      });
                    }}
                    className={`h-9 rounded-xl border px-2 text-center text-xs font-medium outline-none ${selectCls}`}
                  />
                </label>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() =>
              onPlayRangeLoop(
                rangeLoop.mode === "cross"
                  ? {
                      enabled: true,
                      mode: "cross",
                      startIndex: startIdx,
                      endIndex: endIdx,
                      startRef: defaultStartRef,
                      endRef: defaultEndRef,
                    }
                  : {
                      enabled: true,
                      mode: "page",
                      startIndex: startIdx,
                      endIndex: endIdx,
                    }
              )
            }
            className="mt-2 h-9 w-full rounded-xl bg-[#176B45] text-xs font-semibold text-white transition-opacity hover:opacity-90"
          >
            {t.rangePlay}
          </button>
        </div>
      )}

      {/* Playback Speed */}
      <div className="mb-3.5">
        <div className={`mb-1.5 flex items-center gap-1.5 text-xs ${muted}`}>
          <Gauge className="h-3.5 w-3.5" />
          <span>{t.playbackSpeed}</span>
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
                {locale === "en" ? `${opt.value}×` : opt.label}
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
            <span>{t.sleepTimer}</span>
          </div>
          {sleepMode !== "off" && (
            <span className={`text-xs font-semibold tabular-nums ${accent}`}>
              {sleepMode === "page"
                ? t.sleepEndPage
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
                {locale === "en" ? opt.labelEn : opt.labelAr}
              </button>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}
