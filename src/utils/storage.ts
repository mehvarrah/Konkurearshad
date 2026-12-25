import type {PersistedProgress} from '../types/exam';

const STORAGE_KEY = 'civil_arshad_1264_progress_v1';

export const DEFAULT_TARGET_DATE = '2027-04-29'; // Approx Ordibehesht 1406

export function createEmptyProgress(): PersistedProgress {
  return {
    attempts: [],
    bookmarkedIds: [],
    targetExamDate: DEFAULT_TARGET_DATE,
    dailyStudyMinutes: 30,
    masteredShortcutIds: [],
    formulaProgress: {},
  };
}

export function loadProgress(): PersistedProgress {
  if (typeof window === 'undefined') return createEmptyProgress();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyProgress();
    const parsed = JSON.parse(raw) as Partial<PersistedProgress>;
    return {
      attempts: Array.isArray(parsed.attempts) ? parsed.attempts : [],
      bookmarkedIds: Array.isArray(parsed.bookmarkedIds) ? parsed.bookmarkedIds : [],
      targetExamDate:
        typeof parsed.targetExamDate === 'string' && parsed.targetExamDate.length >= 10
          ? parsed.targetExamDate
          : DEFAULT_TARGET_DATE,
      dailyStudyMinutes:
        parsed.dailyStudyMinutes === 15 ||
        parsed.dailyStudyMinutes === 30 ||
        parsed.dailyStudyMinutes === 60
          ? parsed.dailyStudyMinutes
          : 30,
      masteredShortcutIds: Array.isArray(parsed.masteredShortcutIds)
        ? parsed.masteredShortcutIds
        : [],
      formulaProgress:
        parsed.formulaProgress && typeof parsed.formulaProgress === 'object' && !Array.isArray(parsed.formulaProgress)
          ? parsed.formulaProgress
          : {},
    };
  } catch {
    return createEmptyProgress();
  }
}

export function saveProgress(progress: PersistedProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function clearProgress(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors silently
  }
}
