"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "motion/react";
import { ArrowRight, X } from "lucide-react";
import type { QvpDataRepository } from "@/src/qvp/qvp-data-repository";
import type { QvpAtlas, QvpEngine, QvpPage, QvpSurahInfo } from "@/src/qvp/types";
import { toArabicDigits } from "@/src/utils/arabic";

interface WordSearchHit {
  page: number;
  word: number;
  surah: number;
  ayah: number;
  juz: number | null;
  surahName: string;
  ayahText: string;
  wordKey: string;
}

interface SearchModalProps {
  atlas: QvpAtlas | null;
  engine: QvpEngine | null;
  currentPage: QvpPage | null;
  repository: QvpDataRepository | null;
  isDark: boolean;
  oledBlack: boolean;
  onSelectPage: (page: number, ayah?: { surah: number; ayah: number }) => void;
  onClose: () => void;
}

export default function SearchModal({
  atlas,
  engine,
  currentPage,
  repository,
  isDark,
  oledBlack,
  onSelectPage,
  onClose,
}: SearchModalProps) {
  const [query, setQuery] = useState("");
  const [surahHits, setSurahHits] = useState<QvpSurahInfo[]>([]);
  const [wordHits, setWordHits] = useState<WordSearchHit[]>([]);
  const [cachedCount, setCachedCount] = useState(0);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    repository?.getCachedPageNumbers().then((pages) => {
      setCachedCount(pages.length);
    });
  }, [repository]);

  const runSearch = useCallback(
    async (text: string) => {
      const q = text.trim();
      if (!q || !atlas) {
        setSurahHits([]);
        setWordHits([]);
        return;
      }

      setSurahHits(atlas.searchSurahs(q).slice(0, 8));

      if (!engine || !repository) return;
      setSearching(true);
      try {
        const hits: WordSearchHit[] = [];
        const seenKeys = new Set<string>();

        const collectFromPage = (pg: QvpPage, limitPerPage: number) => {
          const matches = pg.search(q, {
            form: "search",
            mode: "includes",
            normalize: true,
            looseMatch: true,
            limit: limitPerPage,
          });
          for (const m of matches) {
            const [sStr, aStr] = m.wordKey.split(":");
            const surah = Number(sStr);
            const ayah = Number(aStr);
            const ayahKey = `${pg.page}:${surah}:${ayah}`;
            if (seenKeys.has(ayahKey)) continue;
            seenKeys.add(ayahKey);
            const surahName = atlas.surah(surah)?.arabic ?? `سورة ${surah}`;
            const juz = atlas.juzOf(surah, ayah);
            const ayahText = pg.text(`${surah}:${ayah}`, {
              form: "rasm_uthmani",
            });
            hits.push({
              page: pg.page,
              word: m.word,
              surah,
              ayah,
              juz,
              surahName,
              ayahText: ayahText || m.text,
              wordKey: m.wordKey,
            });
          }
        };

        if (currentPage) {
          collectFromPage(currentPage, 12);
        }

        const cachedPages = await repository.getCachedPageNumbers();
        for (const pNum of cachedPages) {
          if (hits.length >= 40) break;
          if (currentPage && pNum === currentPage.page) continue;
          const pg = await repository.loadPage(engine, pNum);
          try {
            collectFromPage(pg, 10);
          } finally {
            pg.free();
          }
        }

        setWordHits(hits);
      } finally {
        setSearching(false);
      }
    },
    [atlas, currentPage, engine, repository]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void runSearch(query);
    }, 180);
    return () => clearTimeout(timer);
  }, [query, runSearch]);

  const pageJump = Number(query.trim());
  const isPageJump =
    Number.isInteger(pageJump) && pageJump >= 1 && pageJump <= 604;

  const sheetBg = isDark
    ? oledBlack
      ? "bg-[#000000] text-[#ECE7DC]"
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
      className={`fixed inset-0 z-50 flex flex-col ${sheetBg}`}
    >
      {/* Top Search Header */}
      <div className="flex items-center gap-3 px-4 py-3">
        <button
          type="button"
          onClick={onClose}
          aria-label="رجوع"
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 ${accent}`}
        >
          <ArrowRight className="h-6 w-6" />
        </button>

        <div className="relative flex-1">
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث في القرآن أو اكتب اسم سورة أو رقم صفحة..."
            className="w-full border-b-2 border-[#176B45] bg-transparent py-2 pl-8 text-lg outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="مسح"
              className="absolute left-1 top-1/2 -translate-y-1/2 p-1 opacity-60 hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Results */}
      <div className="flex-1 overflow-y-auto">
        {isPageJump && (
          <button
            type="button"
            onClick={() => {
              onSelectPage(pageJump);
              onClose();
            }}
            className="flex w-full items-center justify-between border-b border-black/5 px-5 py-3.5 text-right hover:bg-black/[0.03] dark:border-white/5 dark:hover:bg-white/[0.03]"
          >
            <span className="text-base font-semibold">
              الانتقال إلى الصفحة {toArabicDigits(pageJump)}
            </span>
            <span className={`text-sm ${muted}`}>
              {toArabicDigits(pageJump)}
            </span>
          </button>
        )}

        {surahHits.length > 0 && (
          <div>
            <div className={`px-5 py-2 text-xs font-semibold ${stripBg} ${muted}`}>
              السور ({toArabicDigits(surahHits.length)})
            </div>
            <div className="divide-y divide-black/5 dark:divide-white/5">
              {surahHits.map((s) => (
                <button
                  key={s.number}
                  type="button"
                  onClick={() => {
                    onSelectPage(s.page);
                    onClose();
                  }}
                  className="flex w-full items-center justify-between px-5 py-3.5 text-right hover:bg-black/[0.03] dark:hover:bg-white/[0.03]"
                >
                  <span className="text-base font-semibold">
                    {s.arabic}: {toArabicDigits(s.number)}
                  </span>
                  <span className={`text-sm ${muted}`}>
                    {toArabicDigits(s.page)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {wordHits.length > 0 && (
          <div>
            <div className={`px-5 py-2 text-xs font-semibold ${stripBg} ${muted}`}>
              الآيات ({toArabicDigits(wordHits.length)})
            </div>
            <div className="divide-y divide-black/5 dark:divide-white/5">
              {wordHits.map((hit) => (
                <button
                  key={`${hit.page}-${hit.wordKey}`}
                  type="button"
                  onClick={() => {
                    onSelectPage(hit.page, {
                      surah: hit.surah,
                      ayah: hit.ayah,
                    });
                    onClose();
                  }}
                  className="flex w-full flex-col gap-2 px-5 py-4 text-right hover:bg-black/[0.03] dark:hover:bg-white/[0.03]"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-base font-bold">
                      {hit.surahName}: {toArabicDigits(hit.ayah)}
                    </span>
                    <span className={`text-xs ${muted}`}>
                      {hit.juz
                        ? `الجزء ${toArabicDigits(hit.juz)} • ص ${toArabicDigits(hit.page)}`
                        : `ص ${toArabicDigits(hit.page)}`}
                    </span>
                  </div>
                  <p className="text-lg leading-[1.9]">{hit.ayahText}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {!searching &&
          query.trim().length > 0 &&
          !isPageJump &&
          surahHits.length === 0 &&
          wordHits.length === 0 && (
            <div className={`px-6 py-12 text-center text-sm ${muted}`}>
              لا توجد نتائج مطابقة في الصفحة الحالية والصفحات المحفوظة (
              {toArabicDigits(cachedCount)} / ٦٠٤). يمكنك تحميل المصحف كاملاً من الإعدادات للبحث الشامل.
            </div>
          )}

        {query.trim().length === 0 && (
          <div className={`px-6 py-10 text-center text-xs ${muted}`}>
            نطاق البحث النصي يشمل الصفحة الحالية والصفحات المحفوظة محلياً (
            {toArabicDigits(cachedCount)} / ٦٠٤ صفحة)
          </div>
        )}
      </div>
    </motion.div>
  );
}
