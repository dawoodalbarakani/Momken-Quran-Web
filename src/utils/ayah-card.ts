import type { ShareCardTheme } from "@/src/storage/reader-store";
import { toArabicDigits } from "@/src/utils/arabic";

export interface AyahCardOptions {
  ayahText: string;
  surahName: string;
  ayahNumber: number;
  pageNumber: number;
  theme: ShareCardTheme;
}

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
  },
  forest: {
    bgTop: "#145338",
    bgBottom: "#0E3C28",
    frame: "#D2B47D",
    ink: "#FAF6EE",
    accent: "#E8CF9E",
    muted: "#D4DFD8",
    rosetteBg: "#1A6544",
  },
  night: {
    bgTop: "#1A1D19",
    bgBottom: "#0D0F0D",
    frame: "#B59C70",
    ink: "#F2ECE0",
    accent: "#7FD1A6",
    muted: "#A69E8E",
    rosetteBg: "#252924",
  },
};

function wrapArabicLines(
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
  const width = 1080;
  const height = 1350;
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const palette = CARD_PALETTES[opts.theme];

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, palette.bgTop);
  grad.addColorStop(1, palette.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle double filigree border
  const m1 = 44;
  const m2 = 60;
  ctx.strokeStyle = palette.frame;
  ctx.lineWidth = 3;
  ctx.strokeRect(m1, m1, width - m1 * 2, height - m1 * 2);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(m2, m2, width - m2 * 2, height - m2 * 2);

  // Four corner geometric stars
  drawCornerStar(ctx, m2 + 24, m2 + 24, 16, palette.frame);
  drawCornerStar(ctx, width - m2 - 24, m2 + 24, 16, palette.frame);
  drawCornerStar(ctx, m2 + 24, height - m2 - 24, 16, palette.frame);
  drawCornerStar(ctx, width - m2 - 24, height - m2 - 24, 16, palette.frame);

  // Top Header: Surah Label
  ctx.save();
  ctx.direction = "rtl";
  ctx.textAlign = "center";
  ctx.fillStyle = palette.accent;
  ctx.font = '600 34px "Amiri", "Noto Naskh Arabic", "Geeza Pro", serif';
  ctx.fillText(`سورة ${opts.surahName}`, width / 2, 164);

  // Divider ornament line under header
  ctx.strokeStyle = palette.frame;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 140, 194);
  ctx.lineTo(width / 2 + 140, 194);
  ctx.stroke();

  // Dynamic font size so short and long ayahs both look balanced
  const textAreaWidth = width - 210;
  let fontSize = opts.ayahText.length > 260 ? 38 : opts.ayahText.length > 150 ? 44 : 52;
  let lines: string[] = [];

  for (; fontSize >= 28; fontSize -= 2) {
    ctx.font = `500 ${fontSize}px "Amiri", "Noto Naskh Arabic", "Geeza Pro", serif`;
    lines = wrapArabicLines(ctx, opts.ayahText, textAreaWidth);
    const totalHeight = lines.length * (fontSize * 1.9);
    if (totalHeight <= 760) break;
  }

  const lineHeight = fontSize * 1.9;
  const blockHeight = lines.length * lineHeight;
  const startY = Math.max(270, (height - blockHeight) / 2 - 16);

  ctx.fillStyle = palette.ink;
  ctx.textBaseline = "middle";
  lines.forEach((line, i) => {
    ctx.fillText(line, width / 2, startY + i * lineHeight + lineHeight / 2);
  });

  // Ayah medallion after text block
  const badgeY = Math.min(height - 235, startY + blockHeight + 52);
  ctx.beginPath();
  ctx.arc(width / 2, badgeY, 34, 0, Math.PI * 2);
  ctx.fillStyle = palette.rosetteBg;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = palette.frame;
  ctx.stroke();

  ctx.fillStyle = palette.ink;
  ctx.font = '700 28px "Amiri", "Noto Naskh Arabic", serif';
  ctx.fillText(toArabicDigits(opts.ayahNumber), width / 2, badgeY + 2);

  // Footer
  ctx.fillStyle = palette.muted;
  ctx.font = '500 24px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText(
    `سورة ${opts.surahName} • الآية ${toArabicDigits(opts.ayahNumber)} • الصفحة ${toArabicDigits(opts.pageNumber)}`,
    width / 2,
    height - 134
  );
  ctx.font = '400 20px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText("مصحف ممكن • برواية حفص عن عاصم", width / 2, height - 96);
  ctx.restore();
}

export function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png");
  });
}
