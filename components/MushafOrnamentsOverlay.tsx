"use client";

import { useMemo } from "react";
import Image from "next/image";
import type { OrnamentStyle } from "@/src/storage/reader-store";
import { toArabicDigits } from "@/src/utils/arabic";

export interface SurahHeaderBox {
  decoration: number;
  surah: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  titleX0: number;
  titleY0: number;
  titleX1: number;
  titleY1: number;
}

interface SurahBannerSvgProps {
  isDark: boolean;
  oledBlack: boolean;
  titleWidthRatio?: number;
}

export function SurahBannerSvg({
  isDark,
  oledBlack,
  titleWidthRatio = 0.34,
}: SurahBannerSvgProps) {
  const stroke = isDark ? "#A68E6E" : "#8F7453";
  const frameFill = oledBlack
    ? "#111111"
    : isDark
      ? "#282C26"
      : "#ECE0CE";
  const centerFill = oledBlack
    ? "#000000"
    : isDark
      ? "#20231F"
      : "#F8F1E3";
  const rosetteFill = isDark ? "#333830" : "#E3D3BC";

  const clampedRatio = Math.min(0.56, Math.max(0.24, titleWidthRatio));
  const halfSpan = clampedRatio * 500;
  const cxLeft = Math.round(500 - halfSpan - 18);
  const cxRight = Math.round(500 + halfSpan + 18);

  return (
    <svg
      viewBox="0 0 1000 136"
      preserveAspectRatio="none"
      className="h-full w-full"
      aria-hidden="true"
    >
      {/* Outer Frame */}
      <rect
        x="4"
        y="4"
        width="992"
        height="128"
        rx="8"
        fill={frameFill}
        stroke={stroke}
        strokeWidth="3"
      />
      <rect
        x="11"
        y="11"
        width="978"
        height="114"
        rx="5"
        fill="none"
        stroke={stroke}
        strokeWidth="1.6"
        opacity="0.85"
      />

      {/* Side Arabesque Wings */}
      {[120, 880].map((cx, idx) => (
        <g key={cx} transform={`translate(${cx}, 68)`}>
          {/* Symmetrical side scroll vines */}
          <path
            d="M -92 0 C -72 -34, -44 -34, -30 -12 C -46 -6, -54 14, -38 26 C -62 32, -82 18, -92 0 Z"
            fill={centerFill}
            stroke={stroke}
            strokeWidth="1.8"
          />
          <path
            d="M 92 0 C 72 -34, 44 -34, 30 -12 C 46 -6, 54 14, 38 26 C 62 32, 82 18, 92 0 Z"
            fill={centerFill}
            stroke={stroke}
            strokeWidth="1.8"
          />
          <path
            d="M -86 -28 Q -64 -42 -42 -28 M -86 28 Q -64 42 -42 28 M 86 -28 Q 64 -42 42 -28 M 86 28 Q 64 42 42 28"
            fill="none"
            stroke={stroke}
            strokeWidth="1.5"
            opacity="0.8"
          />
          {/* Central 12-petal Madinah Floral Medallion */}
          <circle
            cx="0"
            cy="0"
            r="44"
            fill={centerFill}
            stroke={stroke}
            strokeWidth="2.2"
          />
          <circle
            cx="0"
            cy="0"
            r="38"
            fill={rosetteFill}
            stroke={stroke}
            strokeWidth="1.3"
          />
          {Array.from({ length: 12 }, (_, p) => (
            <ellipse
              key={`${idx}-${p}`}
              cx="0"
              cy="-21"
              rx="6.5"
              ry="14"
              transform={`rotate(${p * 30})`}
              fill={centerFill}
              stroke={stroke}
              strokeWidth="1.3"
            />
          ))}
          <circle
            cx="0"
            cy="0"
            r="9"
            fill={rosetteFill}
            stroke={stroke}
            strokeWidth="1.5"
          />
        </g>
      ))}

      {/* Inner Scalloped Cartouche Window around Surah Title */}
      <path
        d={`
          M ${cxLeft} 14
          Q ${cxLeft - 28} 68 ${cxLeft} 122
          L ${cxRight} 122
          Q ${cxRight + 28} 68 ${cxRight} 14
          Z
        `}
        fill={centerFill}
        stroke={stroke}
        strokeWidth="2.4"
      />
      <path
        d={`
          M ${cxLeft + 8} 20
          Q ${cxLeft - 14} 68 ${cxLeft + 8} 116
          L ${cxRight - 8} 116
          Q ${cxRight + 14} 68 ${cxRight - 8} 20
          Z
        `}
        fill="none"
        stroke={stroke}
        strokeWidth="1.2"
        opacity="0.7"
      />
    </svg>
  );
}

interface MushafOrnamentsOverlayProps {
  headers: SurahHeaderBox[];
  scale: number;
  offsetX: number;
  offsetY: number;
  isDark: boolean;
  oledBlack: boolean;
  ornamentStyle?: OrnamentStyle;
}

export function MushafOrnamentsOverlay({
  headers,
  scale,
  offsetX,
  offsetY,
  isDark,
  oledBlack,
  ornamentStyle = "mushaf-hafs-madinah-mumtaza",
}: MushafOrnamentsOverlayProps) {
  const boxes = useMemo(
    () =>
      headers.map((h) => {
        const w = h.x1 - h.x0;
        const titleW = h.titleX1 - h.titleX0;
        const ratio = w > 0 ? (titleW + 26) / w : 0.34;
        return {
          key: `${h.surah}-${h.decoration}`,
          left: offsetX + scale * h.x0,
          top: offsetY + scale * h.y0,
          width: Math.max(1, scale * w),
          height: Math.max(1, scale * (h.y1 - h.y0)),
          ratio,
        };
      }),
    [headers, offsetX, offsetY, scale]
  );

  if (boxes.length === 0) return null;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {boxes.map((b) => (
        <div
          key={b.key}
          style={{
            left: `${b.left}px`,
            top: `${b.top}px`,
            width: `${b.width}px`,
            height: `${b.height}px`,
          }}
          className="absolute"
        >
          {ornamentStyle === "classic" ? (
            <SurahBannerSvg
              isDark={isDark}
              oledBlack={oledBlack}
              titleWidthRatio={b.ratio}
            />
          ) : (
            <Image
              src={`/assets/quran-ws/surah-headers/${ornamentStyle}.svg`}
              alt=""
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 480px"
              referrerPolicy="no-referrer"
              aria-hidden="true"
              draggable={false}
              className={`h-full w-full object-fill select-none transition-all duration-300 ${
                isDark
                  ? oledBlack
                    ? "opacity-90 brightness-95 contrast-105 hue-rotate-180 invert-[0.88] sepia-[0.22]"
                    : "opacity-85 brightness-95 contrast-95 hue-rotate-180 invert-[0.82] sepia-[0.25]"
                  : "opacity-95 mix-blend-multiply"
              }`}
            />
          )}
        </div>
      ))}
    </div>
  );
}

interface PageCartoucheFooterProps {
  pageNumber: number;
  hizbNumber?: number | null;
  isDark: boolean;
  oledBlack: boolean;
}

export function PageCartoucheFooter({
  pageNumber,
  hizbNumber,
  isDark,
  oledBlack,
}: PageCartoucheFooterProps) {
  const stroke = isDark ? "#A68E6E" : "#8F7453";
  const wingFill = oledBlack
    ? "#141414"
    : isDark
      ? "#282C26"
      : "#E6D7C2";
  const centerFill = oledBlack
    ? "#050505"
    : isDark
      ? "#20231F"
      : "#F8F1E3";
  const textColor = isDark ? "text-[#ECE7DC]" : "text-[#24201B]";
  const showHizb = typeof hizbNumber === "number" && hizbNumber > 0;
  const alignRight = pageNumber === 1 && showHizb;

  return (
    <div
      className={`pointer-events-none flex shrink-0 items-center px-4 pb-2 pt-0.5 ${
        alignRight ? "justify-start" : "justify-end"
      }`}
    >
      <div
        className={`relative flex h-7 items-center justify-center ${
          showHizb ? "min-w-[144px] px-7" : "min-w-[78px] px-5"
        }`}
      >
        <svg
          viewBox={showHizb ? "0 0 280 54" : "0 0 156 54"}
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          {showHizb ? (
            <>
              <path
                d="M 28 6 L 252 6 L 274 27 L 252 48 L 28 48 L 6 27 Z"
                fill={wingFill}
                stroke={stroke}
                strokeWidth="2"
              />
              <rect
                x="44"
                y="8"
                width="192"
                height="38"
                rx="16"
                fill={centerFill}
                stroke={stroke}
                strokeWidth="1.6"
              />
              <line
                x1="106"
                y1="10"
                x2="106"
                y2="44"
                stroke={stroke}
                strokeWidth="1.4"
              />
              <circle cx="24" cy="27" r="7" fill={centerFill} stroke={stroke} strokeWidth="1.4" />
              <circle cx="256" cy="27" r="7" fill={centerFill} stroke={stroke} strokeWidth="1.4" />
            </>
          ) : (
            <>
              <path
                d="M 24 6 L 132 6 L 150 27 L 132 48 L 24 48 L 6 27 Z"
                fill={wingFill}
                stroke={stroke}
                strokeWidth="2"
              />
              <rect
                x="34"
                y="9"
                width="88"
                height="36"
                rx="15"
                fill={centerFill}
                stroke={stroke}
                strokeWidth="1.5"
              />
              <circle cx="21" cy="27" r="6" fill={centerFill} stroke={stroke} strokeWidth="1.3" />
              <circle cx="135" cy="27" r="6" fill={centerFill} stroke={stroke} strokeWidth="1.3" />
            </>
          )}
        </svg>

        <div
          className={`relative z-10 flex items-center gap-4 text-[11px] font-semibold tabular-nums ${textColor}`}
        >
          {showHizb ? (
            <>
              <span>{toArabicDigits(pageNumber)}</span>
              <span>الحزب {toArabicDigits(hizbNumber)}</span>
            </>
          ) : (
            <span>{toArabicDigits(pageNumber)}</span>
          )}
        </div>
      </div>
    </div>
  );
}
