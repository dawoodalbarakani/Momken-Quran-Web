import type { HifzRating, HifzReviewEntry } from "@/src/storage/reader-store";

const DAY_MS = 24 * 60 * 60 * 1000;

export function computeNextHifzReview(
  existing: HifzReviewEntry | undefined,
  page: number,
  surahName: string,
  rating: HifzRating,
  nowMs = Date.now()
): HifzReviewEntry {
  const prevInterval = existing?.intervalDays ?? 0;
  const prevReps = existing?.reps ?? 0;

  let intervalDays = 1;
  let reps = prevReps;

  if (rating === "hard") {
    intervalDays = 1;
    reps = Math.max(1, prevReps);
  } else if (rating === "good") {
    if (prevReps <= 0) intervalDays = 2;
    else if (prevInterval < 3) intervalDays = 4;
    else if (prevInterval < 7) intervalDays = 8;
    else intervalDays = Math.min(60, Math.round(prevInterval * 1.8));
    reps = prevReps + 1;
  } else {
    if (prevReps <= 0) intervalDays = 4;
    else if (prevInterval < 4) intervalDays = 9;
    else intervalDays = Math.min(90, Math.round(prevInterval * 2.2));
    reps = prevReps + 1;
  }

  return {
    page,
    surahName,
    intervalDays,
    reps,
    lastReviewedAt: nowMs,
    nextReviewAt: nowMs + intervalDays * DAY_MS,
    lastRating: rating,
  };
}

export function getDueHifzReviews(
  reviews: HifzReviewEntry[],
  nowMs = Date.now()
): HifzReviewEntry[] {
  return reviews
    .filter((r) => r.nextReviewAt <= nowMs)
    .sort((a, b) => a.nextReviewAt - b.nextReviewAt);
}

export function formatRelativeReview(nextReviewAt: number, nowMs = Date.now()): string {
  const diffDays = Math.ceil((nextReviewAt - nowMs) / DAY_MS);
  if (diffDays <= 0) return "مستحقة اليوم";
  if (diffDays === 1) return "بعد يوم";
  if (diffDays === 2) return "بعد يومين";
  if (diffDays <= 10) return `بعد ${diffDays} أيام`;
  return `بعد ${diffDays} يوماً`;
}
