"use client";

import { useState } from "react";
import { motion } from "motion/react";
import {
  Bookmark,
  BookOpen,
  Copy,
  Pencil,
  Play,
  Share2,
  SkipForward,
  Star,
  Trash2,
} from "lucide-react";
import type { AyahNote, BookmarkEntry } from "@/src/storage/reader-store";
import { toArabicDigits } from "@/src/utils/arabic";

export type PlayUntilMode = "page" | "surah" | "five";

interface AyahSheetProps {
  ayah: number;
  page: number;
  surahName: string;
  ayahText: string;
  isStarred: boolean;
  greenBookmark: BookmarkEntry | null;
  existingNote: AyahNote | null;
  isDark: boolean;
  oledBlack: boolean;
  onToggleStar: () => void;
  onCopy: () => void;
  onShare: () => void;
  onSetGreenBookmark: () => void;
  onAddCustomBookmark: (label: string) => void;
  onPlay: () => void;
  onPlayUntil: (mode: PlayUntilMode) => void;
  onOpenTafsir: () => void;
  onSaveNote: (body: string) => void;
  onDeleteNote: () => void;
  onClose: () => void;
}

export default function AyahSheet({
  ayah,
  page,
  surahName,
  ayahText,
  isStarred,
  greenBookmark,
  existingNote,
  isDark,
  oledBlack,
  onToggleStar,
  onCopy,
  onShare,
  onSetGreenBookmark,
  onAddCustomBookmark,
  onPlay,
  onPlayUntil,
  onOpenTafsir,
  onSaveNote,
  onDeleteNote,
  onClose,
}: AyahSheetProps) {
  const [showCustomBookmark, setShowCustomBookmark] = useState(false);
  const [bookmarkLabel, setBookmarkLabel] = useState(
    `${surahName}: ${toArabicDigits(ayah)}`
  );
  const [showPlayUntil, setShowPlayUntil] = useState(false);
  const [showNoteEditor, setShowNoteEditor] = useState(false);
  const [noteBody, setNoteBody] = useState(existingNote?.body ?? "");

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
  const accent = isDark ? "text-[#7FD1A6]" : "text-[#176B45]";
  const muted = isDark ? "text-[#ECE7DC]/60" : "text-[#8B7B65]";

  const greenSubtitle = greenBookmark
    ? `${new Date(greenBookmark.createdAt).toLocaleDateString("ar-EG-u-nu-arab")}  ${greenBookmark.surahName}: ${toArabicDigits(greenBookmark.ayah ?? 1)} - الصفحة ${toArabicDigits(greenBookmark.page)}`
    : "اضغط لحفظ الفاصل الأخضر هنا";

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-40 flex items-end justify-center bg-black/35"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 28, stiffness: 320 }}
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[82dvh] w-full max-w-lg flex-col overflow-y-auto rounded-t-[28px] px-4 pb-6 pt-5 shadow-2xl ${sheetBg}`}
      >
        {/* Header */}
        <div className="mb-4 flex items-center justify-between px-1">
          <h2 className="text-xl font-semibold">
            {surahName}: {toArabicDigits(ayah)}
          </h2>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onCopy}
              title="نسخ الآية"
              aria-label="نسخ الآية"
              className={`flex h-9 w-9 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 ${accent}`}
            >
              <Copy className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={onToggleStar}
              title={isStarred ? "إزالة من المفضلة" : "تمييز بنجمة"}
              aria-label="تمييز بنجمة"
              className={`flex h-9 w-9 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 ${accent}`}
            >
              <Star
                className={`h-5 w-5 ${isStarred ? "fill-current" : ""}`}
              />
            </button>
            <button
              type="button"
              onClick={onShare}
              title="مشاركة"
              aria-label="مشاركة"
              className={`flex h-9 w-9 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 ${accent}`}
            >
              <Share2 className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Ayah preview strip */}
        {ayahText && (
          <p className={`mb-3 line-clamp-2 px-1 text-sm leading-relaxed ${muted}`}>
            {ayahText}
          </p>
        )}

        <div className="flex flex-col gap-3">
          {/* Card 1: Bookmarks */}
          <div className={`overflow-hidden rounded-2xl shadow-xs ${cardBg}`}>
            <button
              type="button"
              onClick={onSetGreenBookmark}
              className="flex w-full items-center justify-between px-4 py-3.5 text-right transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.03]"
            >
              <div>
                <div className="text-base font-medium">الفاصل الأخضر</div>
                <div className={`mt-0.5 text-xs ${muted}`}>{greenSubtitle}</div>
              </div>
              <Bookmark className={`h-5 w-5 fill-current ${accent}`} />
            </button>

            <div className="mx-4 h-px bg-black/5 dark:bg-white/5" />

            <button
              type="button"
              onClick={() => setShowCustomBookmark((v) => !v)}
              className="flex w-full items-center justify-between px-4 py-3.5 text-right transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.03]"
            >
              <span className="text-base font-medium">فاصل آخر...</span>
              <Bookmark className={`h-5 w-5 ${accent}`} />
            </button>

            {showCustomBookmark && (
              <div className="flex items-center gap-2 border-t border-black/5 px-4 py-3 dark:border-white/5">
                <input
                  type="text"
                  value={bookmarkLabel}
                  onChange={(e) => setBookmarkLabel(e.target.value)}
                  placeholder="اسم الفاصل..."
                  className="flex-1 rounded-xl border border-black/15 bg-transparent px-3 py-1.5 text-sm outline-none focus:border-[#176B45] dark:border-white/15"
                />
                <button
                  type="button"
                  onClick={() => {
                    onAddCustomBookmark(
                      bookmarkLabel.trim() ||
                        `${surahName}: ${toArabicDigits(ayah)}`
                    );
                    setShowCustomBookmark(false);
                  }}
                  className="rounded-xl bg-[#176B45] px-3.5 py-1.5 text-xs font-semibold text-white"
                >
                  حفظ
                </button>
              </div>
            )}
          </div>

          {/* Card 2: Audio */}
          <div className={`overflow-hidden rounded-2xl shadow-xs ${cardBg}`}>
            <button
              type="button"
              onClick={() => {
                onPlay();
                onClose();
              }}
              className="flex w-full items-center justify-between px-4 py-3.5 text-right transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.03]"
            >
              <span className="text-base font-medium">تلاوة</span>
              <Play className={`h-5 w-5 ${accent}`} />
            </button>

            <div className="mx-4 h-px bg-black/5 dark:bg-white/5" />

            <button
              type="button"
              onClick={() => setShowPlayUntil((v) => !v)}
              className="flex w-full items-center justify-between px-4 py-3.5 text-right transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.03]"
            >
              <span className="text-base font-medium">تشغيل إلى...</span>
              <SkipForward className={`h-5 w-5 ${accent}`} />
            </button>

            {showPlayUntil && (
              <div className="grid grid-cols-3 gap-2 border-t border-black/5 px-4 py-3 dark:border-white/5">
                <button
                  type="button"
                  onClick={() => {
                    onPlayUntil("five");
                    onClose();
                  }}
                  className="rounded-xl bg-black/5 py-2 text-xs font-medium hover:bg-black/10 dark:bg-white/10"
                >
                  ٥ آيات
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onPlayUntil("page");
                    onClose();
                  }}
                  className="rounded-xl bg-black/5 py-2 text-xs font-medium hover:bg-black/10 dark:bg-white/10"
                >
                  نهاية الصفحة
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onPlayUntil("surah");
                    onClose();
                  }}
                  className="rounded-xl bg-black/5 py-2 text-xs font-medium hover:bg-black/10 dark:bg-white/10"
                >
                  نهاية السورة
                </button>
              </div>
            )}
          </div>

          {/* Card 3: Library / Tafsir */}
          <div className={`overflow-hidden rounded-2xl shadow-xs ${cardBg}`}>
            <button
              type="button"
              onClick={onOpenTafsir}
              className="flex w-full items-center justify-between px-4 py-3.5 text-right transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.03]"
            >
              <div>
                <div className="text-base font-medium">المكتبة</div>
                <div className={`mt-0.5 text-xs ${muted}`}>
                  التفسير ومعاني الكلمات
                </div>
              </div>
              <BookOpen className={`h-5 w-5 ${accent}`} />
            </button>
          </div>

          {/* Card 4: Notes */}
          <div className={`overflow-hidden rounded-2xl shadow-xs ${cardBg}`}>
            <button
              type="button"
              onClick={() => setShowNoteEditor((v) => !v)}
              className="flex w-full items-center justify-between px-4 py-3.5 text-right transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.03]"
            >
              <div>
                <div className="text-base font-medium">الملاحظات</div>
                {existingNote && !showNoteEditor && (
                  <div className={`mt-0.5 line-clamp-1 text-xs ${muted}`}>
                    {existingNote.body}
                  </div>
                )}
              </div>
              <Pencil className={`h-5 w-5 ${accent}`} />
            </button>

            {showNoteEditor && (
              <div className="flex flex-col gap-2 border-t border-black/5 px-4 py-3 dark:border-white/5">
                <textarea
                  rows={3}
                  value={noteBody}
                  onChange={(e) => setNoteBody(e.target.value)}
                  placeholder={`أضف ملاحظة على ${surahName}: ${toArabicDigits(ayah)} (صفحة ${toArabicDigits(page)})...`}
                  className="w-full rounded-xl border border-black/15 bg-transparent p-2.5 text-sm outline-none focus:border-[#176B45] dark:border-white/15"
                />
                <div className="flex items-center justify-end gap-2">
                  {existingNote && (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteNote();
                        setNoteBody("");
                        setShowNoteEditor(false);
                      }}
                      className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs text-red-600 hover:bg-red-500/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>حذف</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (noteBody.trim()) {
                        onSaveNote(noteBody.trim());
                        setShowNoteEditor(false);
                      }
                    }}
                    className="rounded-xl bg-[#176B45] px-4 py-1.5 text-xs font-semibold text-white"
                  >
                    حفظ الملاحظة
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
