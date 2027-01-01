import type { ShareCardRatio, ShareCardTheme } from "@/src/storage/reader-store";
import { toArabicDigits } from "@/src/utils/arabic";

export interface AyahCardOptions {
  ayahText: string;
  surahName: string;
  ayahNumber: number;
  pageNumber: number;
  theme: ShareCardTheme;
  ratio?: ShareCardRatio;
  translationText?: string;
  translationSourceLabel?: string;
}

const CARD_DIMENSIONS: Record<ShareCardRatio, { width: number; height: number }> = {
  "4:5": { width: 1080, height: 1350 },
  "1:1": { width: 1080, height: 1080 },
  "9:16": { width: 1080, height: 1920 },
};

const CARD_PALETTES: Record<
  ShareCardTheme,
  {
    bgTop: string;
    bgBottom: string;
    frame: string;
    ink: string;
    accent: string;
    muted: string;
    rosetteBg: string;
    divider: string;
  }
> = {
  parchment: {
    bgTop: "#FAF6EE",
    bgBottom: "#F1E8D6",
    frame: "#9E825E",
    ink: "#24201B",
    accent: "#176B45",
    muted: "#7D6B55",
    rosetteBg: "#EAE0CE",
    divider: "rgba(158, 130, 94, 0.35)",
  },
  forest: {
    bgTop: "#145338",
    bgBottom: "#0E3C28",
    frame: "#D2B47D",
    ink: "#FAF6EE",
    accent: "#E8CF9E",
    muted: "#D4DFD8",
    rosetteBg: "#1A6544",
    divider: "rgba(210, 180, 125, 0.35)",
  },
  night: {
    bgTop: "#1A1D19",
    bgBottom: "#0D0F0D",
    frame: "#B59C70",
    ink: "#F2ECE0",
    accent: "#7FD1A6",
    muted: "#A69E8E",
    rosetteBg: "#252924",
    divider: "rgba(181, 156, 112, 0.3)",
  },
};

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function drawCornerStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;
  for (let rot = 0; rot < 2; rot++) {
    ctx.save();
    ctx.rotate((rot * Math.PI) / 4);
    ctx.strokeRect(-r * 0.68, -r * 0.68, r * 1.36, r * 1.36);
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.25, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

export function renderAyahCardToCanvas(
  canvas: HTMLCanvasElement,
  opts: AyahCardOptions
): void {
  const ratio: ShareCardRatio = opts.ratio ?? "4:5";
  const { width, height } = CARD_DIMENSIONS[ratio];
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const palette = CARD_PALETTES[opts.theme];
  const hasTranslation = Boolean(opts.translationText && opts.translationText.trim().length > 0);

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, palette.bgTop);
  grad.addColorStop(1, palette.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Double filigree border
  const m1 = 44;
  const m2 = 60;
  ctx.strokeStyle = palette.frame;
  ctx.lineWidth = 3;
  ctx.strokeRect(m1, m1, width - m1 * 2, height - m1 * 2);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(m2, m2, width - m2 * 2, height - m2 * 2);

  // Corner geometric stars
  drawCornerStar(ctx, m2 + 24, m2 + 24, 16, palette.frame);
  drawCornerStar(ctx, width - m2 - 24, m2 + 24, 16, palette.frame);
  drawCornerStar(ctx, m2 + 24, height - m2 - 24, 16, palette.frame);
  drawCornerStar(ctx, width - m2 - 24, height - m2 - 24, 16, palette.frame);

  // Vertical layout bounds
  const headerY = ratio === "9:16" ? 210 : ratio === "1:1" ? 148 : 164;
  const footerBottomY = ratio === "9:16" ? height - 128 : height - 92;
  const footerMetaY = footerBottomY - 38;

  ctx.save();
  ctx.direction = "rtl";
  ctx.textAlign = "center";
  ctx.fillStyle = palette.accent;
  ctx.font = '600 34px "Amiri", "Noto Naskh Arabic", "Geeza Pro", serif';
  ctx.fillText(`سورة ${opts.surahName}`, width / 2, headerY);

  // Divider ornament line under header
  ctx.strokeStyle = palette.frame;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 140, headerY + 30);
  ctx.lineTo(width / 2 + 140, headerY + 30);
  ctx.stroke();

  // Compute safe content zone between header and footer
  const contentTop = headerY + 74;
  const contentBottom = footerMetaY - 58;
  const availableHeight = contentBottom - contentTop;
  const textAreaWidth = width - 208;

  // Measure optional translation block first so Arabic & translation stay balanced
  let transLines: string[] = [];
  let transFontSize = ratio === "9:16" ? 28 : ratio === "1:1" ? 23 : 25;
  let transHeight = 0;
  if (hasTranslation && opts.translationText) {
    ctx.direction = "ltr";
    const maxTransHeight = availableHeight * 0.34;
    for (; transFontSize >= 18; transFontSize -= 1) {
      ctx.font = `400 ${transFontSize}px system-ui, -apple-system, "Segoe UI", sans-serif`;
      transLines = wrapLines(ctx, opts.translationText.trim(), textAreaWidth - 20);
      const h = transLines.length * (transFontSize * 1.48) + 46;
      if (h <= maxTransHeight) {
        transHeight = h;
        break;
      }
      transHeight = h;
    }
    if (transLines.length > 7) {
      transLines = [...transLines.slice(0, 6), `${transLines[6].slice(0, 68)}…`];
      transHeight = transLines.length * (transFontSize * 1.48) + 46;
    }
  }

  // Arabic Ayah block sizing
  const badgeBlockHeight = 96;
  const maxArabicHeight = Math.max(
    180,
    availableHeight - badgeBlockHeight - (hasTranslation ? transHeight + 36 : 0)
  );
  let fontSize =
    ratio === "9:16"
      ? opts.ayahText.length > 260
        ? 44
        : opts.ayahText.length > 140
          ? 52
          : 60
      : ratio === "1:1"
        ? opts.ayahText.length > 240
          ? 34
          : opts.ayahText.length > 140
            ? 40
            : 46
        : opts.ayahText.length > 260
          ? 38
          : opts.ayahText.length > 150
            ? 44
            : 52;

  let arabicLines: string[] = [];
  ctx.direction = "rtl";
  for (; fontSize >= 24; fontSize -= 2) {
    ctx.font = `500 ${fontSize}px "Amiri", "Noto Naskh Arabic", "Geeza Pro", serif`;
    arabicLines = wrapLines(ctx, opts.ayahText, textAreaWidth);
    const totalH = arabicLines.length * (fontSize * 1.85);
    if (totalH <= maxArabicHeight) break;
  }

  const lineHeight = fontSize * 1.85;
  const arabicHeight = arabicLines.length * lineHeight;
  const totalStackHeight =
    arabicHeight + badgeBlockHeight + (hasTranslation ? transHeight + 36 : 0);
  const startY = contentTop + Math.max(0, (availableHeight - totalStackHeight) / 2);

  // Render Arabic lines
  ctx.fillStyle = palette.ink;
  ctx.textBaseline = "middle";
  ctx.direction = "rtl";
  ctx.font = `500 ${fontSize}px "Amiri", "Noto Naskh Arabic", "Geeza Pro", serif`;
  arabicLines.forEach((line, i) => {
    ctx.fillText(line, width / 2, startY + i * lineHeight + lineHeight / 2);
  });

  // Render Ayah rosette badge
  const badgeY = startY + arabicHeight + 48;
  ctx.beginPath();
  ctx.arc(width / 2, badgeY, 32, 0, Math.PI * 2);
  ctx.fillStyle = palette.rosetteBg;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = palette.frame;
  ctx.stroke();

  ctx.fillStyle = palette.ink;
  ctx.font = '700 26px "Amiri", "Noto Naskh Arabic", serif';
  ctx.fillText(toArabicDigits(opts.ayahNumber), width / 2, badgeY + 2);

  // Render optional translation block
  if (hasTranslation && transLines.length > 0) {
    const transDividerY = badgeY + 54;
    ctx.strokeStyle = palette.divider;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(width / 2 - 110, transDividerY);
    ctx.lineTo(width / 2 + 110, transDividerY);
    ctx.stroke();

    const transLineH = transFontSize * 1.48;
    const transStartY = transDividerY + 30;
    ctx.direction = "ltr";
    ctx.fillStyle = palette.ink;
    ctx.globalAlpha = 0.88;
    ctx.font = `400 ${transFontSize}px system-ui, -apple-system, "Segoe UI", sans-serif`;
    transLines.forEach((line, idx) => {
      ctx.fillText(line, width / 2, transStartY + idx * transLineH);
    });
    ctx.globalAlpha = 1;

    if (opts.translationSourceLabel) {
      ctx.direction = "rtl";
      ctx.fillStyle = palette.muted;
      ctx.font = '500 18px system-ui, -apple-system, "Segoe UI", sans-serif';
      ctx.fillText(
        opts.translationSourceLabel,
        width / 2,
        transStartY + transLines.length * transLineH + 14
      );
    }
  }

  // Footer metadata
  ctx.direction = "rtl";
  ctx.fillStyle = palette.muted;
  ctx.font = '500 24px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText(
    `سورة ${opts.surahName} • الآية ${toArabicDigits(opts.ayahNumber)} • الصفحة ${toArabicDigits(opts.pageNumber)}`,
    width / 2,
    footerMetaY
  );
  ctx.font = '400 20px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText("مصحف ممكن • برواية حفص عن عاصم", width / 2, footerBottomY);
  ctx.restore();
}

export function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png");
  });
}
