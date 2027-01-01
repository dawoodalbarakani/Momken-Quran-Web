"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  BookOpen,
  Copy,
  Layers,
  Loader2,
  Play,
  Search,
  Volume2,
  X,
} from "lucide-react";
import type { WordLookupResponse } from "@/app/api/word/route";
import { toArabicDigits } from "@/src/utils/arabic";

export interface SelectedWord {
  wordIndex: number;
  wordInAyah: number;
  surah: number;
  ayah: number;
  surahName: string;
  wordUthmani: string;
  wordPlain: string;
  wordImlai: string;
  ayahText: string;
}

interface WordMenuModalProps {
  word: SelectedWord;
  isDark: boolean;
  oledBlack: boolean;
  onCopyWord: (withDiacritics: boolean) => void;
  onSearchWord: (query: string) => void;
  onPlayAyah: () => void;
  onOpenTafsir: () => void;
  onOpenFullAyahSheet: () => void;
  onNotify: (msg: string) => void;
  onClose: () => void;
}

export default function WordMenuModal({
  word,
  isDark,
  oledBlack,
  onCopyWord,
  onSearchWord,
  onPlayAyah,
  onOpenTafsir,
  onOpenFullAyahSheet,
  onNotify,
  onClose,
}: WordMenuModalProps) {
  const [details, setDetails] = useState<WordLookupResponse | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(true);
  const [playingWordAudio, setPlayingWordAudio] = useState(false);
  const wordAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoadingDetails(true);
    setDetails(null);

    fetch(
      `/api/word?surah=${word.surah}&ayah=${word.ayah}&word=${word.wordInAyah}`
    )
      .then((res) => (res.ok ? (res.json() as Promise<WordLookupResponse>) : null))
      .then((data) => {
        if (!cancelled) {
          setDetails(data);
          setLoadingDetails(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoadingDetails(false);
        }
      });

    return () => {
      cancelled = true;
      wordAudioRef.current?.pause();
      wordAudioRef.current = null;
    };
  }, [word.ayah, word.surah, word.wordInAyah]);

  const handlePlayWordPronunciation = () => {
    const s = String(word.surah).padStart(3, "0");
    const a = String(word.ayah).padStart(3, "0");
    const w = String(word.wordInAyah).padStart(3, "0");
    const url =
      details?.audioUrl ||
      `https://audio.qurancdn.com/wbw/${s}_${a}_${w}.mp3`;

    if (!wordAudioRef.current) {
      wordAudioRef.current = new Audio();
    }
    const audio = wordAudioRef.current;
    audio.pause();
    audio.src = url;
    setPlayingWordAudio(true);

    audio.onended = () => setPlayingWordAudio(false);
    audio.onerror = () => {
      setPlayingWordAudio(false);
      onNotify("تعذر تشغيل نطق الكلمة حالياً");
    };
    void audio.play().catch(() => {
      setPlayingWordAudio(false);
      onNotify("تعذر بدء تشغيل نطق الكلمة");
    });
  };

  const sheetBg = isDark
    ? oledBlack
      ? "bg-[#0D0D0D] text-[#ECE7DC]"
      : "bg-[#1F221E] text-[#ECE7DC]"
    : "bg-[#F6F2EA] text-[#24201B]";
  const cardBg = isDark
    ? oledBlack
      ? "bg-[#171717]"
      : "bg-[#2A2E29]"
    : "bg-white";
  const subtleBg = isDark ? "bg-white/8" : "bg-[#EFEAE0]";
  const accent = isDark ? "text-[#7FD1A6]" : "text-[#176B45]";
  const muted = isDark ? "text-[#ECE7DC]/65" : "text-[#8B7B65]";

  const searchTerm = word.wordImlai || word.wordPlain || word.wordUthmani;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-40 flex items-end justify-center bg-black/35 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 36, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 36, opacity: 0 }}
        transition={{ type: "spring", damping: 28, stiffness: 320 }}
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[86dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[28px] px-4 pb-6 pt-5 shadow-2xl sm:rounded-3xl ${sheetBg}`}
      >
        {/* Word Header */}
        <div className="mb-3 flex items-start justify-between gap-3 px-1">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-3xl leading-snug font-semibold select-text">
                {word.wordUthmani}
              </span>
              <button
                type="button"
                onClick={handlePlayWordPronunciation}
                aria-label="سماع نطق الكلمة"
                title="سماع نطق الكلمة"
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors ${
                  playingWordAudio
                    ? "bg-[#176B45] text-white"
                    : `${subtleBg} ${accent} hover:opacity-85`
                }`}
              >
                <Volume2
                  className={`h-5 w-5 ${playingWordAudio ? "animate-pulse" : ""}`}
                />
              </button>
            </div>
            <p className={`mt-1 text-xs font-medium ${muted}`}>
              سورة {word.surahName} • الآية {toArabicDigits(word.ayah)} • الكلمة{" "}
              {toArabicDigits(word.wordInAyah)}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 ${accent}`}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {/* Meaning, Root, Lemma & Morphology Card */}
          <div className={`mb-3 rounded-2xl p-4 shadow-xs ${cardBg}`}>
            {loadingDetails ? (
              <div className={`flex items-center gap-2 py-2 text-xs ${muted}`}>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>جاري تحليل المعنى والجذر والإعراب...</span>
              </div>
            ) : details &&
              (details.meaningEn ||
                details.root ||
                details.lemma ||
                details.grammarArabic.length > 0) ? (
              <div className="flex flex-col gap-3">
                {/* Meaning + Transliteration */}
                {(details.meaningEn || details.transliteration) && (
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className={`mb-0.5 text-[11px] font-medium ${muted}`}>
                        المعنى اللفظي
                      </div>
                      {details.meaningEn && (
                        <div
                          dir="ltr"
                          className="text-left text-base font-semibold leading-snug"
                        >
                          {details.meaningEn}
                        </div>
                      )}
                      {details.transliteration && (
                        <div
                          dir="ltr"
                          className={`mt-0.5 text-left text-xs ${muted}`}
                        >
                          {details.transliteration}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Root / Lemma / POS Grid */}
                {(details.root || details.lemma || details.posArabic) && (
                  <div className="grid grid-cols-3 gap-2">
                    <div className={`rounded-xl px-2.5 py-2 text-center ${subtleBg}`}>
                      <div className={`text-[10px] ${muted}`}>الجذر</div>
                      <div className="mt-0.5 text-sm font-bold">
                        {details.root ? details.root.split("").join(" ") : "—"}
                      </div>
                    </div>
                    <div className={`rounded-xl px-2.5 py-2 text-center ${subtleBg}`}>
                      <div className={`text-[10px] ${muted}`}>الأصل</div>
                      <div className="mt-0.5 text-sm font-semibold">
                        {details.lemma || "—"}
                      </div>
                    </div>
                    <div className={`rounded-xl px-2.5 py-2 text-center ${subtleBg}`}>
                      <div className={`text-[10px] ${muted}`}>النوع</div>
                      <div className="mt-0.5 text-sm font-semibold">
                        {details.posArabic || "—"}
                      </div>
                    </div>
                  </div>
                )}

                {/* Grammar Features */}
                {details.grammarArabic.length > 0 && (
                  <div>
                    <div className={`mb-1.5 text-[11px] font-medium ${muted}`}>
                      الإعراب والصرف
                    </div>
                    <div className="text-xs leading-relaxed font-medium">
                      {details.grammarArabic.join(" · ")}
                    </div>
                  </div>
                )}

                {/* Morphological Segments */}
                {details.segments.length > 1 && (
                  <div className="border-t border-black/5 pt-2.5 dark:border-white/5">
                    <div className={`mb-1.5 text-[11px] font-medium ${muted}`}>
                      تقطيع الكلمة
                    </div>
                    <div className="flex flex-col gap-1.5">
                      {details.segments.map((seg, i) => (
                        <div
                          key={`${seg.form}-${i}`}
                          className="flex items-center justify-between text-xs"
                        >
                          <span className="text-sm font-semibold">
                            {seg.form}
                          </span>
                          <span className={muted}>{seg.role}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className={`text-xs ${muted}`}>
                تعذر جلب بيانات الجذر والمعنى حالياً. يمكنك سماع النطق أو نسخ الكلمة.
              </div>
            )}
          </div>

          {/* Copy Word Options */}
          <div className="mb-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onCopyWord(true)}
              className={`flex min-h-[44px] items-center justify-center gap-2 rounded-2xl px-3 py-2.5 text-sm font-semibold shadow-xs transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.04] ${cardBg}`}
            >
              <Copy className={`h-4 w-4 ${accent}`} />
              <span>نسخ الكلمة</span>
            </button>
            <button
              type="button"
              onClick={() => onCopyWord(false)}
              className={`flex min-h-[44px] items-center justify-center gap-2 rounded-2xl px-3 py-2.5 text-sm font-semibold shadow-xs transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.04] ${cardBg}`}
            >
              <Copy className={`h-4 w-4 ${accent}`} />
              <span>بدون تشكيل</span>
            </button>
          </div>

          {/* Word Menu Actions */}
          <div className={`overflow-hidden rounded-2xl shadow-xs ${cardBg}`}>
            {details?.root && (
              <>
                <button
                  type="button"
                  onClick={() => onSearchWord(details.root!)}
                  className="flex min-h-[48px] w-full items-center justify-between px-4 py-3 text-right transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.03]"
                >
                  <div>
                    <div className="text-base font-medium">
                      البحث بالجذر ({details.root})
                    </div>
                    <div className={`mt-0.5 text-xs ${muted}`}>
                      استكشاف كلمات مرتبطة بهذا الجذر في المصحف
                    </div>
                  </div>
                  <Search className={`h-5 w-5 shrink-0 ${accent}`} />
                </button>
                <div className="mx-4 h-px bg-black/5 dark:bg-white/5" />
              </>
            )}

            <button
              type="button"
              onClick={() => onSearchWord(searchTerm)}
              className="flex min-h-[48px] w-full items-center justify-between px-4 py-3 text-right transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.03]"
            >
              <div>
                <div className="text-base font-medium">
                  البحث عن هذه الكلمة في المصحف
                </div>
                <div className={`mt-0.5 text-xs ${muted}`}>
                  عرض جميع مواضع &quot;{searchTerm}&quot; في القرآن الكريم
                </div>
              </div>
              <Search className={`h-5 w-5 shrink-0 ${accent}`} />
            </button>

            <div className="mx-4 h-px bg-black/5 dark:bg-white/5" />

            <button
              type="button"
              onClick={() => {
                onPlayAyah();
                onClose();
              }}
              className="flex min-h-[48px] w-full items-center justify-between px-4 py-3 text-right transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.03]"
            >
              <span className="text-base font-medium">تلاوة الآية</span>
              <Play className={`h-5 w-5 shrink-0 ${accent}`} />
            </button>

            <div className="mx-4 h-px bg-black/5 dark:bg-white/5" />

            <button
              type="button"
              onClick={onOpenTafsir}
              className="flex min-h-[48px] w-full items-center justify-between px-4 py-3 text-right transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.03]"
            >
              <div>
                <div className="text-base font-medium">
                  تفسير الآية والمكتبة
                </div>
                <div className={`mt-0.5 text-xs ${muted}`}>
                  المختصر في التفسير والتراجم
                </div>
              </div>
              <BookOpen className={`h-5 w-5 shrink-0 ${accent}`} />
            </button>

            <div className="mx-4 h-px bg-black/5 dark:bg-white/5" />

            <button
              type="button"
              onClick={onOpenFullAyahSheet}
              className="flex min-h-[48px] w-full items-center justify-between px-4 py-3 text-right transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.03]"
            >
              <div>
                <div className="text-base font-medium">خيارات الآية كاملة</div>
                <div className={`mt-0.5 text-xs ${muted}`}>
                  الفواصل، المفضلة، الملاحظات، ومشاركة البطاقة
                </div>
              </div>
              <Layers className={`h-5 w-5 shrink-0 ${accent}`} />
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
