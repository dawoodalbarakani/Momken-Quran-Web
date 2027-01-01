"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "motion/react";
import { ArrowRight, Clock, Trash2, X } from "lucide-react";
import type { QvpDataRepository } from "@/src/qvp/qvp-data-repository";
import type {
  QvpAtlas,
  QvpEngine,
  QvpPage,
  QvpSurahInfo,
} from "@/src/qvp/types";
import { juzLabel, toArabicDigits } from "@/src/utils/arabic";

const RECENT_SEARCHES_KEY = "momken_quran_recent_searches_v1";

function toLatinDigits(s: string): string {
  return s.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
}

function loadRecentSearches(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === "string" && x.trim().length > 0).slice(0, 6)
      : [];
  } catch {
    return [];
  }
}

function saveRecentSearch(q: string): string[] {
  const clean = q.trim();
  if (clean.length < 2) return loadRecentSearches();
  const prev = loadRecentSearches().filter((x) => x !== clean);
  const next = [clean, ...prev].slice(0, 6);
  try {
    window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

interface WordSearchHit {
  page: number;
  surah: number;
  ayah: number;
  juz: number | null;
  surahName: string;
  ayahText: string;
  key: string;
}

interface RemoteSearchResponse {
  matches?: Array<{
    surah: number;
    ayah: number;
    surahArabic: string;
    text: string;
  }>;
}

interface SearchModalProps {
  atlas: QvpAtlas | null;
  engine: QvpEngine | null;
  currentPage: QvpPage | null;
  repository: QvpDataRepository | null;
  initialQuery?: string;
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
  initialQuery = "",
  isDark,
  oledBlack,
  onSelectPage,
  onClose,
}: SearchModalProps) {
  const [query, setQuery] = useState(initialQuery);
  const [surahHits, setSurahHits] = useState<QvpSurahInfo[]>([]);
  const [wordHits, setWordHits] = useState<WordSearchHit[]>([]);
  const [cachedCount, setCachedCount] = useState(0);
  const [searching, setSearching] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  useEffect(() => {
    setRecentSearches(loadRecentSearches());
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
            const ayahKey = `${surah}:${ayah}`;
            if (seenKeys.has(ayahKey)) continue;
            seenKeys.add(ayahKey);
            const surahName = atlas.surah(surah)?.arabic ?? `سورة ${surah}`;
            const juz = atlas.juzOf(surah, ayah);
            const ayahText = pg.text(`${surah}:${ayah}`, {
              form: "rasm_uthmani",
            });
            hits.push({
              page: pg.page,
              surah,
              ayah,
              juz,
              surahName,
              ayahText: ayahText || m.text,
              key: `${pg.page}-${ayahKey}`,
            });
          }
        };

        if (currentPage) {
          collectFromPage(currentPage, 12);
        }

        if (engine && repository) {
          const cachedPages = await repository.getCachedPageNumbers();
          for (const pNum of cachedPages) {
            if (hits.length >= 25) break;
            if (currentPage && pNum === currentPage.page) continue;
            const pg = await repository.loadPage(engine, pNum);
            try {
              collectFromPage(pg, 8);
            } finally {
              pg.free();
            }
          }
        }

        // Hybrid fallback/expansion across all 604 pages via server search API
        if (q.length >= 2 && cachedCount < 604) {
          try {
            const res = await fetch(
              `/api/search?q=${encodeURIComponent(q)}`
            );
            if (res.ok) {
              const data = (await res.json()) as RemoteSearchResponse;
              for (const m of data.matches ?? []) {
                const ayahKey = `${m.surah}:${m.ayah}`;
                if (seenKeys.has(ayahKey)) continue;
                const mappedPage = atlas.pageOf(m.surah, m.ayah);
                if (!mappedPage) continue;
                seenKeys.add(ayahKey);
                hits.push({
                  page: mappedPage,
                  surah: m.surah,
                  ayah: m.ayah,
                  juz: atlas.juzOf(m.surah, m.ayah),
                  surahName:
                    atlas.surah(m.surah)?.arabic ??
                    (m.surahArabic || `سورة ${m.surah}`),
                  ayahText: m.text,
                  key: `${mappedPage}-${ayahKey}`,
                });
                if (hits.length >= 60) break;
              }
            }
          } catch {
            // Offline: keep local cached QVP results cleanly.
          }
        }

        setWordHits(hits);
      } finally {
        setSearching(false);
      }
    },
    [atlas, cachedCount, currentPage, engine, repository]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void runSearch(query);
    }, 200);
    return () => clearTimeout(timer);
  }, [query, runSearch]);

  const normalizedNumeric = toLatinDigits(query.trim());
  const pageJump = /^\d+$/.test(normalizedNumeric)
    ? Number(normalizedNumeric)
    : NaN;
  const isPageJump =
    Number.isInteger(pageJump) && pageJump >= 1 && pageJump <= 604;

  const refMatch = normalizedNumeric.match(/^(\d{1,3})\s*[:،,/.\s]\s*(\d{1,3})$/);
  const surahAyahJump = (() => {
    if (!refMatch || !atlas) return null;
    const s = Number(refMatch[1]);
    const a = Number(refMatch[2]);
    if (s < 1 || s > 114 || a < 1) return null;
    const info = atlas.surah(s);
    if (!info || a > info.ayahCount) return null;
    const page = atlas.pageOf(s, a);
    if (!page) return null;
    return { surah: s, ayah: a, page, surahName: info.arabic };
  })();

  const juzMatch = normalizedNumeric.match(/^(?:الجزء|جزء|juz|j)\s*(\d{1,2})$/i);
  const juzJump = (() => {
    if (!juzMatch || !atlas) return null;
    const j = Number(juzMatch[1]);
    if (j < 1 || j > 30) return null;
    const info = atlas.rubuAlHizb((j - 1) * 8 + 1);
    if (!info) return null;
    return { juz: j, page: info.page };
  })();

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
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 16 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className={`fixed inset-0 z-50 flex flex-col ${sheetBg}`}
    >
      {/* Top Search Header */}
      <div className="flex items-center gap-3 px-4 py-3">
        <button
          type="button"
          onClick={onClose}
          aria-label="رجوع"
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 ${accent}`}
        >
          <ArrowRight className="h-6 w-6" />
        </button>

        <div className="relative flex-1">
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث في القرآن الكريم كاملاً أو باسم السورة أو الصفحة..."
            className="w-full border-b-2 border-[#176B45] bg-transparent py-2 pl-9 text-lg outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="مسح"
              className="absolute left-1 top-1/2 -translate-y-1/2 p-1.5 opacity-60 hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Results */}
      <div className="flex-1 overflow-y-auto">
        {surahAyahJump && (
          <button
            type="button"
            onClick={() => {
              setRecentSearches(saveRecentSearch(query));
              onSelectPage(surahAyahJump.page, {
                surah: surahAyahJump.surah,
                ayah: surahAyahJump.ayah,
              });
              onClose();
            }}
            className="flex w-full items-center justify-between border-b border-black/5 px-5 py-3.5 text-right hover:bg-black/[0.03] dark:border-white/5 dark:hover:bg-white/[0.03]"
          >
            <span className={`text-base font-semibold ${accent}`}>
              الانتقال إلى سورة {surahAyahJump.surahName} • آية{" "}
              {toArabicDigits(surahAyahJump.ayah)}
            </span>
            <span className={`text-sm tabular-nums ${muted}`}>
              ص {toArabicDigits(surahAyahJump.page)}
            </span>
          </button>
        )}

        {juzJump && (
          <button
            type="button"
            onClick={() => {
              setRecentSearches(saveRecentSearch(query));
              onSelectPage(juzJump.page);
              onClose();
            }}
            className="flex w-full items-center justify-between border-b border-black/5 px-5 py-3.5 text-right hover:bg-black/[0.03] dark:border-white/5 dark:hover:bg-white/[0.03]"
          >
            <span className={`text-base font-semibold ${accent}`}>
              الانتقال إلى {juzLabel(juzJump.juz)}
            </span>
            <span className={`text-sm tabular-nums ${muted}`}>
              ص {toArabicDigits(juzJump.page)}
            </span>
          </button>
        )}

        {isPageJump && (
          <button
            type="button"
            onClick={() => {
              setRecentSearches(saveRecentSearch(query));
              onSelectPage(pageJump);
              onClose();
            }}
            className="flex w-full items-center justify-between border-b border-black/5 px-5 py-3.5 text-right hover:bg-black/[0.03] dark:border-white/5 dark:hover:bg-white/[0.03]"
          >
            <span className="text-base font-semibold">
              الانتقال إلى الصفحة {toArabicDigits(pageJump)}
            </span>
            <span className={`text-sm tabular-nums ${muted}`}>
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
                  <span className={`text-sm tabular-nums ${muted}`}>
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
                  key={hit.key}
                  type="button"
                  onClick={() => {
                    setRecentSearches(saveRecentSearch(query));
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
                    <span className={`text-xs tabular-nums ${muted}`}>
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

        {searching && (
          <div className={`px-6 py-6 text-center text-xs ${muted}`}>
            جاري البحث في آيات المصحف...
          </div>
        )}

        {!searching &&
          query.trim().length > 0 &&
          !isPageJump &&
          !surahAyahJump &&
          !juzJump &&
          surahHits.length === 0 &&
          wordHits.length === 0 && (
            <div className={`px-6 py-12 text-center text-sm ${muted}`}>
              لا توجد نتائج مطابقة لهذا البحث.
            </div>
          )}

        {query.trim().length === 0 && (
          <div className="flex flex-col gap-5 px-5 py-8">
            {recentSearches.length > 0 && (
              <div>
                <div className="mb-2.5 flex items-center justify-between">
                  <span className={`flex items-center gap-1.5 text-xs font-semibold ${muted}`}>
                    <Clock className="h-3.5 w-3.5" />
                    <span>عمليات البحث الأخيرة</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      window.localStorage.removeItem(RECENT_SEARCHES_KEY);
                      setRecentSearches([]);
                    }}
                    className={`flex items-center gap-1 text-[11px] hover:underline ${muted}`}
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>مسح</span>
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {recentSearches.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => setQuery(term)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${stripBg} hover:bg-[#176B45]/12`}
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className={`text-center text-xs leading-relaxed ${muted}`}>
              <div>
                بحث شامل في جميع صفحات المصحف (٦٠٤ صفحة) • محفوظ محلياً دون اتصال:{" "}
                {toArabicDigits(cachedCount)} / ٦٠٤
              </div>
              <div className="mt-1.5 opacity-80">
                تلميح: اكتب رقم صفحة مثل <span dir="ltr" className="font-mono">255</span>{" "}
                أو مرجع آية مثل <span dir="ltr" className="font-mono">2:255</span>{" "}
                أو <span className="font-medium">جزء ٣٠</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}
