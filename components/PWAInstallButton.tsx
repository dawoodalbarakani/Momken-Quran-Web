"use client";

import { useState } from "react";
import { Download, Share, X } from "lucide-react";
import { usePWAInstall } from "@/src/hooks/usePWAInstall";

interface PWAInstallButtonProps {
  isDark: boolean;
  oledBlack: boolean;
}

export default function PWAInstallButton({
  isDark,
  oledBlack,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const cardBg = isDark
    ? oledBlack
      ? "bg-[#121212] text-[#ECE7DC]"
      : "bg-[#262A25] text-[#ECE7DC]"
    : "bg-white text-[#24201B]";
  const muted = isDark ? "text-[#ECE7DC]/65" : "text-[#8B7B65]";

  if (isInstallable) {
    return (
      <div className="py-3">
        <button
          type="button"
          onClick={() => void install()}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#176B45] px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
        >
          <Download className="h-4 w-4" />
          <span>تثبيت التطبيق على الجهاز</span>
        </button>
      </div>
    );
  }

  if (isIOS) {
    return (
      <div className="py-3">
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#176B45]/40 px-4 py-2.5 text-sm font-semibold text-[#176B45] dark:text-[#7FD1A6]"
        >
          <Share className="h-4 w-4" />
          <span>تثبيت التطبيق على آيفون / آيباد</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-sm rounded-2xl p-5 shadow-2xl ${cardBg}`}
            >
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-base font-semibold">
                  التثبيت على أجهزة Apple
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="إغلاق"
                  className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className={`space-y-2 text-sm leading-relaxed ${muted}`}>
                <li>١. اضغط على زر المشاركة في شريط متصفح سفاري.</li>
                <li>٢. مرر للأسفل واختر &quot;إضافة إلى الشاشة الرئيسية&quot;.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 h-10 w-full rounded-xl bg-[#176B45] text-sm font-semibold text-white"
              >
                حسناً
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return null;
}
