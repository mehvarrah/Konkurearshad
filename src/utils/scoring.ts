import type {AttemptRecord, ScoreSummary} from '../types/exam';

/**
 * Official Iranian Konkoor negative-marking formula:
 * ((3 * correct - wrong) / (3 * total)) * 100
 * Clamped only by natural math bounds [-33.33, 100].
 */
export function calculateKonkoorPercent(
  correct: number,
  wrong: number,
  total: number,
): number {
  if (total <= 0) return 0;
  const raw = ((3 * correct - wrong) / (3 * total)) * 100;
  return Math.round(raw * 100) / 100;
}

export function summarizeAttempts(attempts: AttemptRecord[]): ScoreSummary {
  const total = attempts.length;
  if (total === 0) {
    return {
      total: 0,
      correct: 0,
      wrong: 0,
      skipped: 0,
      accuracyPercent: 0,
      konkoorPercent: 0,
      avgSeconds: 0,
    };
  }

  let correct = 0;
  let wrong = 0;
  let skipped = 0;
  let totalSeconds = 0;

  for (const a of attempts) {
    if (a.selectedOption === null) {
      skipped += 1;
    } else if (a.isCorrect) {
      correct += 1;
    } else {
      wrong += 1;
    }
    totalSeconds += Math.max(0, a.timeSpentSeconds);
  }

  const answered = correct + wrong;
  const accuracyPercent =
    answered > 0 ? Math.round((correct / answered) * 1000) / 10 : 0;

  return {
    total,
    correct,
    wrong,
    skipped,
    accuracyPercent,
    konkoorPercent: calculateKonkoorPercent(correct, wrong, total),
    avgSeconds: Math.round(totalSeconds / total),
  };
}

/**
 * Number of days remaining from `now` to `targetDateISO` (YYYY-MM-DD).
 * Returns 0 if target date is already passed or invalid.
 */
export function daysUntilDate(targetDateISO: string, now: Date = new Date()): number {
  const parsed = new Date(`${targetDateISO}T08:00:00`);
  if (Number.isNaN(parsed.getTime())) return 0;
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfTarget = new Date(
    parsed.getFullYear(),
    parsed.getMonth(),
    parsed.getDate(),
  );
  const diffMs = startOfTarget.getTime() - startOfToday.getTime();
  return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}

/**
 * Format seconds as MM:SS for timers and reading speeds.
 */
export function formatDurationMMSS(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * Convert Western digits to Persian digits for clean Persian UI copy.
 * Keep raw ASCII digits inside formulas/code when needed.
 */
export function toPersianDigits(value: number | string): string {
  const map = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(value).replace(/\d/g, (d) => map[Number(d)] ?? d);
}
