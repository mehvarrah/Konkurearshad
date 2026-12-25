import type {
  AttemptRecord,
  PersistedProgress,
  QuizMode,
  QuizQuestion,
  SubjectId,
} from '../types/exam';
import {toPersianDigits} from './scoring';

export interface SubtopicMastery {
  subtopicId: string;
  subtopicLabel: string;
  subject: SubjectId;
  attempts: number;
  correct: number;
  wrong: number;
  skipped: number;
  accuracyPercent: number;
  masteryScore: number; // 0..100
  priorityScore: number; // Higher = needs drill more urgently
  lastAttemptAt: number | null;
}

export interface QuizFilterOptions {
  mode: QuizMode;
  subject?: SubjectId | 'all';
  subtopicId?: string | 'all';
  year?: number | 'all';
  limit?: number;
}

/**
 * Compute per-subtopic mastery stats from user's attempt history.
 */
export function computeSubtopicMastery(
  questions: QuizQuestion[],
  attempts: AttemptRecord[],
  roiLookup: Record<string, number>,
): SubtopicMastery[] {
  const metaMap = new Map<
    string,
    {subject: SubjectId; label: string; highYieldCount: number}
  >();

  for (const q of questions) {
    const existing = metaMap.get(q.subtopicId);
    if (!existing) {
      metaMap.set(q.subtopicId, {
        subject: q.subject,
        label: q.subtopicLabel,
        highYieldCount: q.isHighYield ? 1 : 0,
      });
    } else if (q.isHighYield) {
      existing.highYieldCount += 1;
    }
  }

  const aggMap = new Map<
    string,
    {attempts: number; correct: number; wrong: number; skipped: number; lastAt: number}
  >();

  for (const a of attempts) {
    const prev = aggMap.get(a.subtopicId) ?? {
      attempts: 0,
      correct: 0,
      wrong: 0,
      skipped: 0,
      lastAt: 0,
    };
    prev.attempts += 1;
    if (a.selectedOption === null) {
      prev.skipped += 1;
    } else if (a.isCorrect) {
      prev.correct += 1;
    } else {
      prev.wrong += 1;
    }
    if (a.timestamp > prev.lastAt) {
      prev.lastAt = a.timestamp;
    }
    aggMap.set(a.subtopicId, prev);
  }

  const results: SubtopicMastery[] = [];

  for (const [subtopicId, meta] of metaMap.entries()) {
    const stats = aggMap.get(subtopicId);
    const totalAttempts = stats?.attempts ?? 0;
    const correct = stats?.correct ?? 0;
    const wrong = stats?.wrong ?? 0;
    const skipped = stats?.skipped ?? 0;
    const answered = correct + wrong;
    const accuracyPercent =
      answered > 0 ? Math.round((correct / answered) * 100) : 0;

    // Bayesian smoothed mastery score (starts neutral-low until proven)
    const masteryScore =
      totalAttempts === 0
        ? 0
        : Math.round(((correct + 0.5) / (totalAttempts + 1.5)) * 100);

    const roi = roiLookup[subtopicId] ?? 85;
    const weaknessFactor = totalAttempts === 0 ? 0.62 : 1 - masteryScore / 100;
    const priorityScore = Math.round(roi * (0.45 + weaknessFactor * 0.9));

    results.push({
      subtopicId,
      subtopicLabel: meta.label,
      subject: meta.subject,
      attempts: totalAttempts,
      correct,
      wrong,
      skipped,
      accuracyPercent,
      masteryScore,
      priorityScore,
      lastAttemptAt: stats?.lastAt ?? null,
    });
  }

  return results.sort((a, b) => b.priorityScore - a.priorityScore);
}

/**
 * Deterministic adaptive priority score for choosing the next quiz question.
 * Higher score = shown earlier in Adaptive Weakness Drill.
 */
export function scoreQuestionPriority(
  question: QuizQuestion,
  attempts: AttemptRecord[],
  bookmarkedIds: Set<string>,
  nowMs: number,
): number {
  const qAttempts = attempts
    .filter((a) => a.questionId === question.id)
    .sort((a, b) => b.timestamp - a.timestamp);

  const subAttempts = attempts.filter((a) => a.subtopicId === question.subtopicId);
  const subWrong = subAttempts.filter((a) => a.selectedOption !== null && !a.isCorrect).length;
  const subWrongRate = subAttempts.length > 0 ? subWrong / subAttempts.length : 0.45;

  let score = 0;

  // High-yield baseline boost
  if (question.isHighYield) score += 25;

  // Prefer newer exam format questions (1404-1405)
  if (question.year >= 1404) score += 12;

  // Bookmark nudge
  if (bookmarkedIds.has(question.id)) score += 15;

  // Subtopic weakness boost
  score += Math.round(subWrongRate * 40);

  if (qAttempts.length === 0) {
    // Unseen question gets strong boost
    score += 38;
  } else {
    const latest = qAttempts[0];
    const hoursSince = Math.max(0, (nowMs - latest.timestamp) / (1000 * 60 * 60));

    if (!latest.isCorrect && latest.selectedOption !== null) {
      // Missed question: urgently re-test
      score += 52;
    } else if (latest.selectedOption === null) {
      // Skipped question: moderate boost
      score += 28;
    } else {
      // Mastered: push down unless old
      score += hoursSince > 72 ? 8 : -20;
    }
  }

  return score;
}

/**
 * Build a quiz session list based on mode, filters, and adaptive history.
 */
export function selectQuizSession(
  questions: QuizQuestion[],
  progress: PersistedProgress,
  options: QuizFilterOptions,
  nowMs: number = Date.now(),
): QuizQuestion[] {
  let pool = [...questions];

  if (options.subject && options.subject !== 'all') {
    pool = pool.filter((q) => q.subject === options.subject);
  }
  if (options.subtopicId && options.subtopicId !== 'all') {
    pool = pool.filter((q) => q.subtopicId === options.subtopicId);
  }
  if (options.year && options.year !== 'all') {
    pool = pool.filter((q) => q.year === options.year);
  }

  const bookmarkSet = new Set(progress.bookmarkedIds);

  if (options.mode === 'sprint') {
    const highYield = pool.filter((q) => q.isHighYield);
    pool = highYield.length >= 6 ? highYield : pool;
    pool.sort((a, b) => {
      if (a.targetSeconds !== b.targetSeconds) return a.targetSeconds - b.targetSeconds;
      return b.year - a.year;
    });
    return pool.slice(0, options.limit ?? 8);
  }

  if (options.mode === 'simulator') {
    pool.sort((a, b) => {
      if (b.year !== a.year) return b.year - a.year;
      return a.questionNumber - b.questionNumber;
    });
    return pool.slice(0, options.limit ?? 12);
  }

  if (options.mode === 'adaptive') {
    pool.sort((a, b) => {
      const sa = scoreQuestionPriority(a, progress.attempts, bookmarkSet, nowMs);
      const sb = scoreQuestionPriority(b, progress.attempts, bookmarkSet, nowMs);
      if (sb !== sa) return sb - sa;
      if (b.year !== a.year) return b.year - a.year;
      return a.questionNumber - b.questionNumber;
    });
    return pool.slice(0, options.limit ?? 10);
  }

  // Custom mode: newest first, then question number
  pool.sort((a, b) => {
    if (b.year !== a.year) return b.year - a.year;
    return a.questionNumber - b.questionNumber;
  });
  return pool.slice(0, options.limit ?? pool.length);
}

/**
 * Identify unique questions whose latest attempt was wrong or skipped.
 */
export function getMissedQuestionIds(attempts: AttemptRecord[]): string[] {
  const latestMap = new Map<string, AttemptRecord>();
  for (const a of attempts) {
    const prev = latestMap.get(a.questionId);
    if (!prev || a.timestamp >= prev.timestamp) {
      latestMap.set(a.questionId, a);
    }
  }
  const missed: string[] = [];
  for (const [id, rec] of latestMap.entries()) {
    if (!rec.isCorrect) missed.push(id);
  }
  return missed;
}

export interface StudyPlanDay {
  dayIndex: number; // 1..7
  title: string;
  taskLabel: string;
  actionType: 'review' | 'learn' | 'drill' | 'sprint';
  minutes: number;
  targetQuestions: number;
  subject: SubjectId | 'all';
  subtopicId: string | 'all';
  subtopicLabel: string;
}

/**
 * Generate a 7-day adaptive study plan scaled to the user's daily time budget,
 * remaining days until the exam, missed questions, and weakest high-ROI subtopics.
 */
export function generateWeeklyPlan(
  masteryList: SubtopicMastery[],
  missedCount: number,
  dailyMinutes: 15 | 30 | 60,
  daysLeft: number,
): StudyPlanDay[] {
  const questionBase = dailyMinutes === 15 ? 4 : dailyMinutes === 30 ? 8 : 14;
  const fallbackTopic: SubtopicMastery = masteryList[0] ?? {
    subtopicId: 'all',
    subtopicLabel: 'مباحث پرتکرار',
    subject: 'geotech',
    attempts: 0,
    correct: 0,
    wrong: 0,
    skipped: 0,
    accuracyPercent: 0,
    masteryScore: 0,
    priorityScore: 95,
    lastAttemptAt: null,
  };

  const pickTopic = (offset: number): SubtopicMastery => {
    if (masteryList.length === 0) return fallbackTopic;
    return masteryList[offset % masteryList.length];
  };

  const isSprintWindow = daysLeft <= 30;
  const plan: StudyPlanDay[] = [];

  for (let i = 0; i < 7; i++) {
    const dayIndex = i + 1;
    const dayFa = toPersianDigits(dayIndex);

    if (dayIndex === 1 && missedCount > 0) {
      const reviewCount = Math.min(missedCount, questionBase);
      plan.push({
        dayIndex,
        title: `روز ${dayFa} · جبران فوری`,
        taskLabel: `مرور ${toPersianDigits(reviewCount)} سوال غلط یا نزده از دفترچه اشتباهات`,
        actionType: 'review',
        minutes: dailyMinutes,
        targetQuestions: reviewCount,
        subject: 'all',
        subtopicId: 'all',
        subtopicLabel: 'سوالات غلط و نزده',
      });
      continue;
    }

    if (dayIndex === 4) {
      plan.push({
        dayIndex,
        title: `روز ${dayFa} · تست سرعت`,
        taskLabel: isSprintWindow
          ? 'آزمونک سرعتی برای تثبیت سوالات زیر ۶۵ ثانیه قبل از آزمون'
          : 'تمرین سرعتی از مباحث طلایی برای رسیدن به زمان زیر ۲ دقیقه',
        actionType: 'sprint',
        minutes: dailyMinutes,
        targetQuestions: questionBase,
        subject: 'all',
        subtopicId: 'all',
        subtopicLabel: 'منطقه طلایی (سریع و پرسود)',
      });
      continue;
    }

    if (dayIndex === 7) {
      plan.push({
        dayIndex,
        title: `روز ${dayFa} · آزمون جمع‌بندی`,
        taskLabel: 'آزمون هوشمند هفتگی از کل مباحث برای آپدیت کردن نقشه ضعف‌ها',
        actionType: 'drill',
        minutes: dailyMinutes,
        targetQuestions: Math.max(questionBase, 6),
        subject: 'all',
        subtopicId: 'all',
        subtopicLabel: 'جمع‌بندی ترکیبی هوشمند',
      });
      continue;
    }

    const topicOffset = i < 4 ? i : i - 1;
    const topic = pickTopic(missedCount > 0 ? Math.max(0, topicOffset - 1) : topicOffset);
    const shouldLearnFirst = topic.attempts === 0 || topic.masteryScore < 55;
    const targetQ = Math.max(3, Math.round(questionBase * 0.75));

    plan.push({
      dayIndex,
      title: `روز ${dayFa} · ${shouldLearnFirst ? 'یادگیری + تست' : 'تثبیت و تمرین'}`,
      taskLabel: shouldLearnFirst
        ? `اول داستان ساده «${topic.subtopicLabel}» رو بخون، بعد ${toPersianDigits(targetQ)} تست بزن`
        : `تمرین زمان‌دار روی «${topic.subtopicLabel}» برای بالا بردن دقت و سرعت`,
      actionType: shouldLearnFirst ? 'learn' : 'drill',
      minutes: dailyMinutes,
      targetQuestions: targetQ,
      subject: topic.subject,
      subtopicId: topic.subtopicId,
      subtopicLabel: topic.subtopicLabel,
    });
  }

  return plan;
}

