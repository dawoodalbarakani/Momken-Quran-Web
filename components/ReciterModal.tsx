"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { Download, Info, Star, Trash2, Volume2, X } from "lucide-react";
import { RECITERS, type ReciterOption } from "@/src/storage/reader-store";
import { toArabicDigits } from "@/src/utils/arabic";
import {
  clearCachedAudio,
  downloadAyahAudioList,
  getCachedAudioCount,
} from "@/src/utils/audio-cache";

interface ReciterModalProps {
  selectedReciterId: string;
  favoriteReciters: string[];
  currentPageNumber: number;
  currentPageAyahKeys: [number, number][];
  isDark: boolean;
  oledBlack: boolean;
  onSelectReciter: (reciterId: string) => void;
  onToggleFavoriteReciter: (reciterId: string) => void;
  onNotify: (msg: string) => void;
  onClose: () => void;
}

export default function ReciterModal({
  selectedReciterId,
  favoriteReciters,
  currentPageNumber,
  currentPageAyahKeys,
  isDark,
  oledBlack,
  onSelectReciter,
  onToggleFavoriteReciter,
  onNotify,
  onClose,
}: ReciterModalProps) {
  const [cachedTracks, setCachedTracks] = useState(0);
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number }>({
    done: 0,
    total: 0,
  });
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    void getCachedAudioCount().then(setCachedTracks);
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const activeReciter = useMemo(
    () => RECITERS.find((r) => r.id === selectedReciterId) ?? RECITERS[0],
    [selectedReciterId]
  );

  const { favList, otherList } = useMemo(() => {
    const favSet = new Set(favoriteReciters);
    const favs: ReciterOption[] = [];
    const others: ReciterOption[] = [];
    for (const r of RECITERS) {
      if (favSet.has(r.id)) favs.push(r);
      else others.push(r);
    }
    return { favList: favs, otherList: others };
  }, [favoriteReciters]);

  const handleDownloadCurrentPage = async () => {
    if (downloading || currentPageAyahKeys.length === 0) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setDownloading(true);
    setProgress({ done: 0, total: currentPageAyahKeys.length });

    const { saved, failed } = await downloadAyahAudioList(
      activeReciter.folder,
      currentPageAyahKeys,
      (done, total) => setProgress({ done, total }),
      controller.signal
    );

    const count = await getCachedAudioCount();
    setCachedTracks(count);
    setDownloading(false);
    if (!controller.signal.aborted) {
      if (failed === 0) {
        onNotify(
          `تم تحميل تلاوة الصفحة ${toArabicDigits(currentPageNumber)} (${toArabicDigits(saved)} آية)`
        );
      } else {
        onNotify(
          `تم حفظ ${toArabicDigits(saved)} آية وتعذر ${toArabicDigits(failed)}`
        );
      }
    }
  };

  const handleClearAudioCache = async () => {
    abortRef.current?.abort();
    await clearCachedAudio();
    setCachedTracks(0);
    onNotify("تم مسح المقاطع الصوتية المحفوظة محلياً");
  };

  const sheetBg = isDark
    ? oledBlack
      ? "bg-[#0A0A0A] text-[#ECE7DC]"
      : "bg-[#1F221E] text-[#ECE7DC]"
    : "bg-[#FAF6EE] text-[#24201B]";
  const stripBg = isDark ? "bg-white/5" : "bg-[#EFEAE0]";
  const cardBg = isDark
    ? oledBlack
      ? "bg-[#161616]"
      : "bg-[#2A2E29]"
    : "bg-white";
  const accent = isDark ? "text-[#7FD1A6]" : "text-[#176B45]";
  const muted = isDark ? "text-[#ECE7DC]/60" : "text-[#8B7B65]";

  const renderRow = (r: ReciterOption) => {
    const active = r.id === selectedReciterId;
    const isFav = favoriteReciters.includes(r.id);
    return (
      <div
        key={r.id}
        className={`flex items-center justify-between px-4 py-3 transition-colors ${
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
          className="flex min-h-[40px] flex-1 items-center gap-3 text-right"
        >
          <Volume2
            className={`h-5 w-5 shrink-0 ${active ? accent : "opacity-35"}`}
          />
          <div className="min-w-0">
            <div
              className={`truncate text-base ${
                active ? `font-bold ${accent}` : "font-medium"
              }`}
            >
              {r.name}
            </div>
            <div className={`truncate text-[11px] ${muted}`}>{r.style}</div>
          </div>
        </button>

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => onToggleFavoriteReciter(r.id)}
            aria-label={isFav ? `إزالة ${r.name} من المفضلة` : `إضافة ${r.name} للمفضلة`}
            className={`flex h-9 w-9 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 ${
              isFav ? "text-amber-500" : muted
            }`}
          >
            <Star className={`h-4 w-4 ${isFav ? "fill-current" : ""}`} />
          </button>

          <button
            type="button"
            onClick={() => onNotify(`${r.name} — ${r.style}`)}
            aria-label={`معلومات عن ${r.name}`}
            className={`flex h-9 w-9 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 ${accent}`}
          >
            <Info className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  };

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
          <h2 className="text-xl font-semibold">اختيار القارئ والتلاوات</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className={`flex h-10 w-10 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 ${accent}`}
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Offline Audio Download Manager */}
        <div className="px-4 pb-3">
          <div className={`rounded-2xl p-3.5 shadow-xs ${cardBg}`}>
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-sm font-semibold">
                  تحميل الصوت دون اتصال
                </div>
                <div className={`text-[11px] ${muted}`}>
                  القارئ الحالي: {activeReciter.name} • محفوظ:{" "}
                  {toArabicDigits(cachedTracks)} مقطع
                </div>
              </div>
              {cachedTracks > 0 && (
                <button
                  type="button"
                  onClick={() => void handleClearAudioCache()}
                  aria-label="مسح الصوتيات المحفوظة"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-black/5 hover:bg-black/10 dark:bg-white/10"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>

            {downloading ? (
              <div>
                <div className="mb-1.5 h-2 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                  <div
                    className="h-full bg-[#176B45] transition-all"
                    style={{
                      width: `${progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0}%`,
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className={muted}>
                    جاري التحميل: {toArabicDigits(progress.done)} /{" "}
                    {toArabicDigits(progress.total)}
                  </span>
                  <button
                    type="button"
                    onClick={() => abortRef.current?.abort()}
                    className="font-semibold text-red-600"
                  >
                    إلغاء
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={currentPageAyahKeys.length === 0}
                onClick={() => void handleDownloadCurrentPage()}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#176B45] text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-40"
              >
                <Download className="h-4 w-4" />
                <span>
                  تحميل تلاوة الصفحة {toArabicDigits(currentPageNumber)} (
                  {toArabicDigits(currentPageAyahKeys.length)} آية)
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Reciters */}
        <div className="flex-1 overflow-y-auto">
          {favList.length > 0 && (
            <>
              <div className={`px-5 py-2 text-xs font-semibold ${stripBg} ${muted}`}>
                القراء المفضلون ({toArabicDigits(favList.length)})
              </div>
              <div className="flex flex-col divide-y divide-black/5 dark:divide-white/5">
                {favList.map(renderRow)}
              </div>
            </>
          )}

          <div className={`px-5 py-2 text-xs font-semibold ${stripBg} ${muted}`}>
            جميع القراء برواية حفص عن عاصم
          </div>
          <div className="flex flex-col divide-y divide-black/5 dark:divide-white/5">
            {otherList.map(renderRow)}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
