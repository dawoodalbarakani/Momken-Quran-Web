"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { ArrowRight, Bell, Check, Download, Trash2, Upload } from "lucide-react";
import PWAInstallButton from "@/components/PWAInstallButton";
import type { QvpDataRepository } from "@/src/qvp/qvp-data-repository";
import {
  ORNAMENT_STYLE_OPTIONS,
  type OrnamentStyle,
  type ReaderPersistedState,
  type ThemePreference,
} from "@/src/storage/reader-store";
import { toArabicDigits } from "@/src/utils/arabic";
import {
  getNotificationPermission,
  requestReminderPermission,
  sendReadingNotification,
  type NotificationPermissionState,
} from "@/src/utils/reminders";

interface SettingsModalProps {
  state: ReaderPersistedState;
  isDark: boolean;
  repository: QvpDataRepository | null;
  onChangeTheme: (theme: ThemePreference) => void;
  onToggleOledBlack: () => void;
  onToggleThematic: () => void;
  onChangeOrnamentStyle: (style: OrnamentStyle) => void;
  onToggleReminder: () => void;
  onChangeReminderTime: (time: string) => void;
  onImportBackup: (data: ReaderPersistedState) => void;
  onNotify: (msg: string) => void;
  onClose: () => void;
}

export default function SettingsModal({
  state,
  isDark,
  repository,
  onChangeTheme,
  onToggleOledBlack,
  onToggleThematic,
  onChangeOrnamentStyle,
  onToggleReminder,
  onChangeReminderTime,
  onImportBackup,
  onNotify,
  onClose,
}: SettingsModalProps) {
  const [cachedCount, setCachedCount] = useState(0);
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number }>({
    done: 0,
    total: 604,
  });
  const [showThemePicker, setShowThemePicker] = useState(false);
  const [showOrnamentPicker, setShowOrnamentPicker] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [notifPermission, setNotifPermission] =
    useState<NotificationPermissionState>("default");
  const abortRef = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setNotifPermission(getNotificationPermission());
    repository?.getCachedPageNumbers().then((pages) => {
      setCachedCount(pages.length);
    });
    return () => {
      abortRef.current?.abort();
    };
  }, [repository]);

  const handleToggleReminderWithPermission = async () => {
    const turningOn = !state.reminderEnabled;
    if (turningOn) {
      const perm = await requestReminderPermission();
      setNotifPermission(perm);
      if (perm === "denied") {
        onNotify("تم تفعيل التذكير داخل التطبيق (إشعارات المتصفح محجوبة)");
      } else if (perm === "granted") {
        onNotify(`سيتم إرسال تنبيه القراءة يومياً عند ${state.reminderTime}`);
      }
    }
    onToggleReminder();
  };

  const handleSendTestReminder = async () => {
    const perm = await requestReminderPermission();
    setNotifPermission(perm);
    if (
      perm === "granted" &&
      sendReadingNotification(
        "وردك اليومي من مصحف ممكن",
        "حان وقت تلاوة وردك اليومي من القرآن الكريم."
      )
    ) {
      onNotify("تم إرسال تنبيه القراءة التجريبي");
    } else {
      onNotify("تذكير: حان وقت تلاوة وردك اليومي من القرآن الكريم");
    }
  };

  const handleDownloadAll = async () => {
    if (!repository || downloading) return;
    const cached = new Set(await repository.getCachedPageNumbers());
    const missing: number[] = [];
    for (let p = 1; p <= 604; p++) {
      if (!cached.has(p)) missing.push(p);
    }
    if (missing.length === 0) {
      onNotify("جميع صفحات المصحف (٦٠٤) محفوظة بالفعل");
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setDownloading(true);
    setProgress({ done: cached.size, total: 604 });

    try {
      await repository.prefetchPages(
        missing,
        (done) => setProgress({ done: cached.size + done, total: 604 }),
        controller.signal
      );
      const updated = await repository.getCachedPageNumbers();
      setCachedCount(updated.length);
      if (!controller.signal.aborted) {
        onNotify("تم حفظ المصحف كاملاً للقراءة دون اتصال");
      }
    } catch {
      onNotify("تعذر إكمال التحميل، يمكنك المحاولة لاحقاً");
    } finally {
      setDownloading(false);
    }
  };

  const handleClearCache = async () => {
    if (!repository) return;
    abortRef.current?.abort();
    await repository.clearOfflineCache();
    setCachedCount(0);
    onNotify("تم مسح الصفحات المحفوظة محلياً");
  };

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `momken-quran-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify("تم إنشاء ملف النسخة الاحتياطية");
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as ReaderPersistedState;
      if (typeof parsed !== "object" || !parsed) {
        throw new Error("ملف غير صالح");
      }
      onImportBackup(parsed);
      onNotify("تمت استعادة النسخة الاحتياطية بنجاح");
    } catch {
      onNotify("تعذر قراءة ملف النسخة الاحتياطية");
    } finally {
      e.target.value = "";
    }
  };

  const bg = isDark
    ? state.oledBlack
      ? "bg-[#000000] text-[#ECE7DC]"
      : "bg-[#1F221E] text-[#ECE7DC]"
    : "bg-[#FAF6EE] text-[#24201B]";
  const headerBg = isDark
    ? state.oledBlack
      ? "bg-[#0E0E0E]"
      : "bg-[#2A2E29]"
    : "bg-[#EAE4D7]";
  const accent = isDark ? "text-[#7FD1A6]" : "text-[#176B45]";
  const muted = isDark ? "text-[#ECE7DC]/60" : "text-[#8B7B65]";

  const themeLabel =
    state.theme === "system"
      ? "تلقائي (النظام)"
      : state.theme === "light"
        ? "نهاري"
        : "داكن";

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 18 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      className={`fixed inset-0 z-50 flex flex-col ${bg}`}
    >
      {/* Top Bar */}
      <div className={`flex items-center gap-3 px-4 py-3.5 ${headerBg}`}>
        <button
          type="button"
          onClick={onClose}
          aria-label="رجوع"
          className={`flex h-10 w-10 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 ${accent}`}
        >
          <ArrowRight className="h-6 w-6" />
        </button>
        <h2 className="text-xl font-semibold">الإعدادات</h2>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto divide-y divide-black/10 dark:divide-white/10">
        {/* Section 1: الواجهة */}
        <section className="px-5 py-4">
          <div className={`mb-3 text-sm font-medium ${muted}`}>الواجهة</div>

          <button
            type="button"
            onClick={() => setShowThemePicker((v) => !v)}
            className="flex w-full items-center justify-between py-3 text-right"
          >
            <span className="text-base font-medium">المظهر</span>
            <span className={`text-sm ${muted}`}>{themeLabel}</span>
          </button>

          {showThemePicker && (
            <div className="mb-3 grid grid-cols-3 gap-2">
              {(
                [
                  { id: "system", label: "النظام" },
                  { id: "light", label: "نهاري" },
                  { id: "dark", label: "داكن" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeTheme(opt.id)}
                  className={`rounded-xl py-2 text-xs font-semibold ${
                    state.theme === opt.id
                      ? "bg-[#176B45] text-white"
                      : "bg-black/5 dark:bg-white/10"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={onToggleOledBlack}
            className="flex w-full items-center justify-between gap-4 py-3 text-right"
          >
            <div>
              <div className="text-base font-medium">
                خلفية سوداء للمظهر الداكن
              </div>
              <div className={`mt-0.5 text-xs ${muted}`}>
                خلفية مصحف سوداء تماماً عند تفعيل المظهر الداكن.
              </div>
            </div>
            <span
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 ${
                state.oledBlack
                  ? "border-[#176B45] bg-[#176B45] text-white"
                  : "border-[#176B45]"
              }`}
            >
              {state.oledBlack && <Check className="h-3.5 w-3.5" />}
            </span>
          </button>
        </section>

        {/* Section 2: مظهر الخط */}
        <section className="px-5 py-4">
          <div className={`mb-3 text-sm font-medium ${muted}`}>مظهر الخط</div>

          <div className="flex items-center justify-between py-3">
            <span className="text-base font-medium">العربية</span>
            <span className="flex h-5 w-5 items-center justify-center rounded border-2 border-[#176B45] bg-[#176B45] text-white">
              <Check className="h-3.5 w-3.5" />
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleThematic}
            className="flex w-full items-center justify-between gap-4 py-3 text-right"
          >
            <div>
              <div className="text-base font-medium">التفصيل الموضوعي</div>
              <div className={`mt-0.5 text-xs ${muted}`}>
                تمييز علامات الوقف والضبط ورؤوس الآيات بألوان متدرجة.
              </div>
            </div>
            <span
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 ${
                state.thematicBreakdown
                  ? "border-[#176B45] bg-[#176B45] text-white"
                  : "border-[#176B45]"
              }`}
            >
              {state.thematicBreakdown && <Check className="h-3.5 w-3.5" />}
            </span>
          </button>

          {/* Ornament Style Picker */}
          <button
            type="button"
            onClick={() => setShowOrnamentPicker((v) => !v)}
            className="flex w-full items-center justify-between gap-4 py-3 text-right"
          >
            <div>
              <div className="text-base font-medium">زخرفة ترويسة السور</div>
              <div className={`mt-0.5 text-xs ${muted}`}>
                {ORNAMENT_STYLE_OPTIONS.find((o) => o.id === state.ornamentStyle)
                  ?.name ?? "المدينة الممتازة (حفص)"}
              </div>
            </div>
            <span className={`text-xs font-medium ${accent}`}>
              {showOrnamentPicker ? "إخفاء" : "تغيير"}
            </span>
          </button>

          {showOrnamentPicker && (
            <div className="mb-2 flex flex-col gap-1.5 pb-1">
              {ORNAMENT_STYLE_OPTIONS.map((opt) => {
                const selected = state.ornamentStyle === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeOrnamentStyle(opt.id)}
                    className={`flex min-h-[44px] items-center justify-between rounded-xl px-3 py-2 text-right transition-colors ${
                      selected
                        ? "bg-[#176B45]/12 ring-1 ring-[#176B45]"
                        : "bg-black/[0.03] hover:bg-black/[0.06] dark:bg-white/[0.04] dark:hover:bg-white/[0.08]"
                    }`}
                  >
                    <div>
                      <div className="text-sm font-medium">{opt.name}</div>
                      <div className={`text-[11px] ${muted}`}>{opt.source}</div>
                    </div>
                    {selected && <Check className={`h-4 w-4 shrink-0 ${accent}`} />}
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Section 3: أخرى */}
        <section className="px-5 py-4">
          <div className={`mb-3 text-sm font-medium ${muted}`}>أخرى</div>

          <div className="py-3">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => void handleToggleReminderWithPermission()}
                className="flex-1 text-right"
              >
                <div className="text-base font-medium">التذكيرات</div>
                <div className={`mt-0.5 text-xs ${muted}`}>
                  {state.reminderEnabled
                    ? `تذكير يومي بالورد عند ${state.reminderTime}`
                    : "تذكير يومي لقراءة الورد"}
                </div>
              </button>
              <div className="flex items-center gap-2">
                {state.reminderEnabled && (
                  <input
                    type="time"
                    value={state.reminderTime}
                    onChange={(e) => onChangeReminderTime(e.target.value)}
                    className="rounded-lg border border-black/15 bg-transparent px-2 py-1 text-xs dark:border-white/15"
                  />
                )}
                <button
                  type="button"
                  onClick={() => void handleToggleReminderWithPermission()}
                  aria-label="تفعيل التذكيرات"
                  className={`flex h-5 w-5 items-center justify-center rounded border-2 ${
                    state.reminderEnabled
                      ? "border-[#176B45] bg-[#176B45] text-white"
                      : "border-[#176B45]"
                  }`}
                >
                  {state.reminderEnabled && <Check className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
            {state.reminderEnabled && (
              <div className="mt-2.5 flex items-center justify-between gap-2">
                <span className={`text-[11px] ${muted}`}>
                  {notifPermission === "granted"
                    ? "إشعارات المتصفح مفعلة"
                    : notifPermission === "denied"
                      ? "إشعارات المتصفح محظورة — يظهر التذكير داخل التطبيق"
                      : "اضغط اختبار لمنح إذن إشعارات المتصفح"}
                </span>
                <button
                  type="button"
                  onClick={() => void handleSendTestReminder()}
                  className="inline-flex items-center gap-1 rounded-xl bg-black/5 px-2.5 py-1.5 text-[11px] font-semibold hover:bg-black/10 dark:bg-white/10"
                >
                  <Bell className="h-3 w-3" />
                  <span>اختبار التنبيه</span>
                </button>
              </div>
            )}
          </div>

          {/* Restore Backup */}
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => void handleFileSelected(e)}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex w-full items-center justify-between py-3 text-right"
          >
            <div>
              <div className="text-base font-medium">استعادة نسخة احتياطية</div>
              <div className={`mt-0.5 text-xs ${muted}`}>
                اختر ملف نسخة احتياطية لاستعادة المفضلة والملاحظات.
              </div>
            </div>
            <Upload className={`h-4 w-4 shrink-0 ${accent}`} />
          </button>

          {/* Create Backup */}
          <button
            type="button"
            onClick={handleExportBackup}
            className="flex w-full items-center justify-between py-3 text-right"
          >
            <div>
              <div className="text-base font-medium">إنشاء نسخة احتياطية</div>
              <div className={`mt-0.5 text-xs ${muted}`}>
                نسخة احتياطية للمفضلة والملاحظات. يمكنك استعادة النسخة الاحتياطية في حال تغيير جهازك.
              </div>
            </div>
            <Download className={`h-4 w-4 shrink-0 ${accent}`} />
          </button>

          {/* Offline Cache Manager */}
          <div className="py-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-base font-medium">التخزين دون اتصال</span>
              <span className={`text-xs ${muted}`}>
                {toArabicDigits(cachedCount)} / ٦٠٤ صفحة
              </span>
            </div>

            {downloading && (
              <div className="mb-2">
                <div className="mb-1 h-2 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                  <div
                    className="h-full bg-[#176B45] transition-all"
                    style={{
                      width: `${Math.round((progress.done / progress.total) * 100)}%`,
                    }}
                  />
                </div>
                <div className={`text-xs ${muted}`}>
                  جاري التحقق والحفظ: {toArabicDigits(progress.done)} من ٦٠٤
                </div>
              </div>
            )}

            <div className="flex gap-2">
              {downloading ? (
                <button
                  type="button"
                  onClick={() => abortRef.current?.abort()}
                  className="flex-1 rounded-xl bg-black/5 py-2 text-xs font-semibold dark:bg-white/10"
                >
                  إيقاف مؤقت
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleDownloadAll()}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#176B45] py-2 text-xs font-semibold text-white"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>تحميل المصحف كاملاً</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => void handleClearCache()}
                aria-label="مسح التخزين المؤقت"
                className="rounded-xl bg-black/5 px-3 py-2 text-xs dark:bg-white/10"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* PWA Install Button */}
          <PWAInstallButton isDark={isDark} oledBlack={state.oledBlack} />

          {/* About & Attribution */}
          <button
            type="button"
            onClick={() => setShowAbout((v) => !v)}
            className="flex w-full items-center justify-between py-3 text-right"
          >
            <span className="text-base font-medium">
              عن تطبيق ممكن والمصادر
            </span>
            <span className={`text-xs ${muted}`}>
              {showAbout ? "إخفاء" : "التفاصيل"}
            </span>
          </button>
          {showAbout && (
            <div className={`flex flex-col gap-2.5 pb-3 text-xs leading-relaxed ${muted}`}>
              <p>
                مصحف ممكن — قارئ للمصحف الشريف برواية حفص عن عاصم وفق طبعة مجمع
                الملك فهد لطباعة المصحف الشريف (المدينة المنورة). لا يتم تعديل
                الرسم العثماني أو تطبيعه، وتُقدَّم التراجم باعتبارها ترجمةً
                لمعاني القرآن الكريم.
              </p>
              <div
                className={`rounded-xl border p-3 text-[11px] leading-relaxed ${
                  isDark
                    ? "border-white/10 bg-white/[0.03]"
                    : "border-black/10 bg-black/[0.02]"
                }`}
              >
                <div className="mb-1.5 font-semibold text-current">
                  المصادر والتراخيص
                </div>
                <ul className="list-disc space-y-1 pr-4">
                  <li>
                    محرك العرض المتجهي وبيانات المصحف:{" "}
                    <span dir="ltr">quran-ws/quran-engine</span> (QVP v0.9.0،
                    متحقق منها ببصمة SHA-256).
                  </li>
                  <li>
                    الزخارف وترويسات السور:{" "}
                    <span dir="ltr">quran-ws/quran-assets</span> عن طبعات مجمع
                    الملك فهد لطباعة المصحف الشريف (
                    <span dir="ltr">LicenseRef-KFGQPC</span> — للاستخدام الرقمي
                    فقط ويُمنع استخدامها للطباعة الورقية أو المصاحف المطبوعة).
                  </li>
                  <li>
                    أحكام التجويد التعليمية:{" "}
                    <span dir="ltr">quran-ws/quran-tajweed</span> / Quranpedia
                    (برواية حفص عن عاصم).
                  </li>
                  <li>
                    مقابلة عدّ الآي بين القراءات:{" "}
                    <span dir="ltr">quran-ws/qiraat-ayah-map</span> (v0.1.1).
                  </li>
                </ul>
              </div>
            </div>
          )}
        </section>
      </div>
    </motion.div>
  );
}
