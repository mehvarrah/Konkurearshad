import type {
  FormulaImportance,
  FormulaItem,
  FormulaMemoryState,
  FormulaRating,
  SubjectId,
} from '../types/exam';
import {normalizeSearchText} from './shortcutsFilter';

export type FormulaSubjectFilter = Exclude<SubjectId, 'english'> | 'all';
export type FormulaImportanceFilter = FormulaImportance | 'all';
export type FormulaStatusFilter = 'all' | 'due' | 'new' | 'learning' | 'mastered';
export type FormulaDeckScope = 'due' | 'critical' | 'new' | 'subject' | 'all';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Leitner box review intervals in days.
 * Box 1: immediate / same day re-review
 * Box 2: 1 day
 * Box 3: 3 days
 * Box 4: 7 days
 * Box 5: 21 days (long-term mastery)
 */
export const LEITNER_INTERVAL_DAYS: Record<1 | 2 | 3 | 4 | 5, number> = {
  1: 0,
  2: 1,
  3: 3,
  4: 7,
  5: 21,
};

export const IMPORTANCE_ORDER: Record<FormulaImportance, number> = {
  critical: 0,
  high: 1,
  medium: 2,
};

export function reviewFormula(
  prev: FormulaMemoryState | undefined,
  rating: FormulaRating,
  now: number = Date.now(),
): FormulaMemoryState {
  const prevBox = prev?.box ?? 0;
  const reviewCount = (prev?.reviewCount ?? 0) + 1;
  let lapseCount = prev?.lapseCount ?? 0;
  let nextBox: 1 | 2 | 3 | 4 | 5;

  switch (rating) {
    case 'again':
      nextBox = 1;
      lapseCount += 1;
      break;
    case 'hard':
      nextBox = (prevBox <= 1 ? 2 : Math.min(5, prevBox)) as 1 | 2 | 3 | 4 | 5;
      break;
    case 'good':
      nextBox = (prevBox === 0 ? 2 : Math.min(5, prevBox + 1)) as 1 | 2 | 3 | 4 | 5;
      break;
    case 'easy':
      nextBox = (prevBox === 0 ? 4 : Math.min(5, prevBox + 2)) as 1 | 2 | 3 | 4 | 5;
      break;
  }

  const intervalDays = LEITNER_INTERVAL_DAYS[nextBox];
  const nextReviewAt = intervalDays === 0 ? now + 10 * 60 * 1000 : now + intervalDays * MS_PER_DAY;

  return {
    box: nextBox,
    nextReviewAt,
    lastReviewedAt: now,
    reviewCount,
    lapseCount,
  };
}

export function getFormulaStatus(
  state: FormulaMemoryState | undefined,
  now: number = Date.now(),
): 'new' | 'due' | 'learning' | 'mastered' {
  if (!state || state.box === 0) return 'new';
  if (state.box === 1 || state.nextReviewAt <= now) return 'due';
  if (state.box >= 4) return 'mastered';
  return 'learning';
}

export function isFormulaDue(
  state: FormulaMemoryState | undefined,
  now: number = Date.now(),
): boolean {
  if (!state || state.box === 0) return false;
  return state.box === 1 || state.nextReviewAt <= now;
}

export interface FormulaStats {
  total: number;
  criticalCount: number;
  highCount: number;
  mediumCount: number;
  newCount: number;
  dueCount: number;
  learningCount: number;
  masteredCount: number;
  boxCounts: [number, number, number, number, number, number]; // indices 0..5
}

export function computeFormulaStats(
  items: FormulaItem[],
  progress: Record<string, FormulaMemoryState>,
  now: number = Date.now(),
): FormulaStats {
  let criticalCount = 0;
  let highCount = 0;
  let mediumCount = 0;
  let newCount = 0;
  let dueCount = 0;
  let learningCount = 0;
  let masteredCount = 0;
  const boxCounts: [number, number, number, number, number, number] = [0, 0, 0, 0, 0, 0];

  for (const item of items) {
    if (item.importance === 'critical') criticalCount += 1;
    else if (item.importance === 'high') highCount += 1;
    else mediumCount += 1;

    const state = progress[item.id];
    const box = state?.box ?? 0;
    boxCounts[box] += 1;

    const status = getFormulaStatus(state, now);
    if (status === 'new') newCount += 1;
    else if (status === 'due') dueCount += 1;
    else if (status === 'mastered') masteredCount += 1;
    else learningCount += 1;
  }

  return {
    total: items.length,
    criticalCount,
    highCount,
    mediumCount,
    newCount,
    dueCount,
    learningCount,
    masteredCount,
    boxCounts,
  };
}

export interface FormulaFilterOptions {
  subject: FormulaSubjectFilter;
  importance: FormulaImportanceFilter;
  status: FormulaStatusFilter;
  query: string;
}

export function filterFormulas(
  items: FormulaItem[],
  filters: FormulaFilterOptions,
  progress: Record<string, FormulaMemoryState>,
  now: number = Date.now(),
): FormulaItem[] {
  const q = normalizeSearchText(filters.query);

  return items
    .filter((item) => {
      if (filters.subject !== 'all' && item.subject !== filters.subject) return false;
      if (filters.importance !== 'all' && item.importance !== filters.importance) return false;
      if (filters.status !== 'all') {
        const status = getFormulaStatus(progress[item.id], now);
        if (status !== filters.status) return false;
      }
      if (!q) return true;
      const haystack = normalizeSearchText(
        [
          item.title,
          item.category,
          item.eli5,
          item.memoryHook,
          item.trap,
          item.keywords.join(' '),
          item.parameters.map((p) => `${p.name} ${p.plainMeaning}`).join(' '),
          item.seenYears.join(' '),
        ].join(' '),
      );
      return haystack.includes(q);
    })
    .sort((a, b) => {
      const impDiff = IMPORTANCE_ORDER[a.importance] - IMPORTANCE_ORDER[b.importance];
      if (impDiff !== 0) return impDiff;
      return b.seenYears.length - a.seenYears.length;
    });
}

export function buildMemorizationDeck(
  items: FormulaItem[],
  progress: Record<string, FormulaMemoryState>,
  scope: FormulaDeckScope,
  subject: FormulaSubjectFilter = 'all',
  now: number = Date.now(),
): FormulaItem[] {
  let pool = items;
  if (subject !== 'all' && scope === 'subject') {
    pool = items.filter((item) => item.subject === subject);
  } else if (scope === 'due') {
    const due = items.filter((item) => isFormulaDue(progress[item.id], now));
    // If nothing is due yet, offer high-priority unseen formulas so user can start right away
    pool = due.length > 0 ? due : items.filter((item) => (progress[item.id]?.box ?? 0) === 0);
  } else if (scope === 'critical') {
    pool = items.filter((item) => item.importance === 'critical');
  } else if (scope === 'new') {
    pool = items.filter((item) => (progress[item.id]?.box ?? 0) === 0);
  }

  return [...pool].sort((a, b) => {
    const statusA = getFormulaStatus(progress[a.id], now);
    const statusB = getFormulaStatus(progress[b.id], now);
    const statusRank = (s: 'new' | 'due' | 'learning' | 'mastered') =>
      s === 'due' ? 0 : s === 'new' ? 1 : s === 'learning' ? 2 : 3;

    const rDiff = statusRank(statusA) - statusRank(statusB);
    if (rDiff !== 0) return rDiff;

    const impDiff = IMPORTANCE_ORDER[a.importance] - IMPORTANCE_ORDER[b.importance];
    if (impDiff !== 0) return impDiff;

    return b.seenYears.length - a.seenYears.length;
  });
}

export function formatNextReviewLabel(
  state: FormulaMemoryState | undefined,
  now: number = Date.now(),
): string {
  if (!state || state.box === 0) return 'جدید';
  if (state.box === 1) return 'مرور فوری';
  const diffMs = state.nextReviewAt - now;
  if (diffMs <= 0) return 'نیاز به مرور';
  const diffDays = Math.ceil(diffMs / MS_PER_DAY);
  if (diffDays <= 1) return 'فردا';
  return `${diffDays} روز دیگر`;
}
