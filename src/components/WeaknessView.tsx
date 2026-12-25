import {useMemo, useState} from 'react';
import {AlertCircle, BookOpen, CalendarCheck, Clock, Play, RotateCcw, Trash2} from 'lucide-react';
import {SUBJECT_MAP} from '../data/examArchive';
import {TOPIC_PATTERNS} from '../data/patterns';
import {QUESTION_BANK} from '../data/questionBank';
import {
  computeSubtopicMastery,
  generateWeeklyPlan,
  getMissedQuestionIds,
} from '../utils/adaptiveEngine';
import {daysUntilDate, summarizeAttempts, toPersianDigits} from '../utils/scoring';
import {RichText} from './RichText';
import type {PersistedProgress, SubjectId} from '../types/exam';

interface WeaknessViewProps {
  progress: PersistedProgress;
  onUpdateTargetDate: (date: string) => void;
  onUpdateDailyMinutes: (minutes: 15 | 30 | 60) => void;
  onResetProgress: () => void;
  onDrillSubtopic: (subject: SubjectId, subtopicId: string) => void;
  onStartAdaptive: () => void;
  onStartSprint: () => void;
  onOpenPatterns: () => void;
}

export function WeaknessView({
  progress,
  onUpdateTargetDate,
  onUpdateDailyMinutes,
  onResetProgress,
  onDrillSubtopic,
  onStartAdaptive,
  onStartSprint,
  onOpenPatterns,
}: WeaknessViewProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const summary = useMemo(() => summarizeAttempts(progress.attempts), [progress.attempts]);

  const roiLookup = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of TOPIC_PATTERNS) map[p.id] = p.roiScore;
    return map;
  }, []);

  const masteryList = useMemo(
    () => computeSubtopicMastery(QUESTION_BANK, progress.attempts, roiLookup),
    [progress.attempts, roiLookup],
  );

  const missedIds = useMemo(
    () => getMissedQuestionIds(progress.attempts),
    [progress.attempts],
  );

  const missedQuestions = useMemo(
    () => QUESTION_BANK.filter((q) => missedIds.includes(q.id)),
    [missedIds],
  );

  const daysLeft = daysUntilDate(progress.targetExamDate);
  const dailyMinutes: 15 | 30 | 60 = progress.dailyStudyMinutes ?? 30;
  const topPriority = masteryList.slice(0, 3);
  const weeklyPlan = useMemo(
    () => generateWeeklyPlan(masteryList, missedQuestions.length, dailyMinutes, daysLeft),
    [masteryList, missedQuestions.length, dailyMinutes, daysLeft],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-[26px] font-bold text-[#0F172A] leading-9">
            تحلیل نقاط ضعف و برنامه مطالعه
          </h1>
          <p className="text-[15px] sm:text-sm leading-7 text-[#475569]">
            تمام آمار فقط از تست‌هایی ساخته می‌شود که اینجا زده‌ای و در مرورگر ذخیره می‌شود.
          </p>
        </div>

        <div className="space-y-1 shrink-0">
          <label htmlFor="target-exam-date" className="block text-sm sm:text-xs font-semibold text-[#475569]">
            تاریخ آزمون
          </label>
          <div className="flex items-center rounded-md border border-[#CBD5E1] bg-white px-3 min-h-[44px] sm:min-h-0 sm:py-1.5">
            <input
              id="target-exam-date"
              type="date"
              value={progress.targetExamDate}
              onChange={(e) => onUpdateTargetDate(e.target.value)}
              className="text-base sm:text-xs font-mono text-[#0F172A] bg-transparent w-full focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Hairline-Divided 4-Column KPI Row (Uniform 1px gap grid on 2x2 mobile & 4x1 desktop) */}
      <section className="rounded-lg border border-[#E2E8F0] bg-[#E2E8F0] overflow-hidden grid grid-cols-2 md:grid-cols-4 gap-px">
        <div className="bg-white p-4 sm:p-5">
          <div className="text-sm sm:text-xs text-[#64748B]">درصد کنکوری کل</div>
          <div
            className={`tabular-nums mt-1 ${
              summary.total === 0
                ? 'text-lg font-semibold text-[#64748B]'
                : summary.konkoorPercent >= 40
                  ? 'text-2xl font-bold text-[#15803D]'
                  : summary.konkoorPercent >= 0
                    ? 'text-2xl font-bold text-[#B45309]'
                    : 'text-2xl font-bold text-[#B91C1C]'
            }`}
          >
            {summary.total === 0 ? 'ثبت نشده' : `${toPersianDigits(summary.konkoorPercent)}٪`}
          </div>
          <div className="text-xs text-[#64748B] mt-0.5">با احتساب نمره منفی</div>
        </div>
        <div className="bg-white p-4 sm:p-5">
          <div className="text-sm sm:text-xs text-[#64748B]">دقت پاسخ‌های زده</div>
          <div
            className={`tabular-nums mt-1 ${
              summary.total === 0
                ? 'text-lg font-semibold text-[#64748B]'
                : 'text-2xl font-bold text-[#0F172A]'
            }`}
          >
            {summary.total === 0 ? 'ثبت نشده' : `${toPersianDigits(summary.accuracyPercent)}٪`}
          </div>
          <div className="text-xs text-[#64748B] mt-0.5 tabular-nums">
            {toPersianDigits(summary.correct)} درست / {toPersianDigits(summary.wrong)} غلط
          </div>
        </div>
        <div className="bg-white p-4 sm:p-5">
          <div className="text-sm sm:text-xs text-[#64748B]">میانگین سرعت تست</div>
          <div
            className={`tabular-nums mt-1 ${
              summary.total === 0
                ? 'text-lg font-semibold text-[#64748B]'
                : 'text-2xl font-bold text-[#0F766E]'
            }`}
          >
            {summary.total === 0 ? 'ثبت نشده' : `${toPersianDigits(summary.avgSeconds)} ثانیه`}
          </div>
          <div className="text-xs text-[#64748B] mt-0.5">سقف واقعی: ۱۲۰ ثانیه</div>
        </div>
        <div className="bg-white p-4 sm:p-5">
          <div className="text-sm sm:text-xs text-[#64748B]">روز باقی‌مانده</div>
          <div className="text-2xl font-bold tabular-nums text-[#B45309] mt-1">
            {toPersianDigits(daysLeft)} روز
          </div>
          <div className="text-xs text-[#64748B] mt-0.5 tabular-nums">
            {toPersianDigits(missedQuestions.length)} سوال در صف مرور
          </div>
        </div>
      </section>

      {/* Emergency Top-3 Priority */}
      <section className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
        <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E8F0]">
          <div>
            <h2 className="text-base font-bold text-[#0F172A]">
              ۳ اولویت فوری شما
            </h2>
            <p className="text-sm sm:text-xs text-[#64748B] mt-1">
              مرتب‌شده بر اساس سوددهی در کنکور و نقاطی که غلط زده‌ای یا هنوز شروع نکرده‌ای.
            </p>
          </div>
          <button
            type="button"
            onClick={onStartAdaptive}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-md bg-[#0F766E] px-4 min-h-[44px] sm:min-h-0 sm:py-2 text-sm sm:text-xs font-semibold text-white hover:bg-[#115E59] transition-colors whitespace-nowrap"
          >
            <Play className="w-4 h-4 sm:w-3.5 sm:h-3.5 fill-current" />
            شروع تمرین اولویت‌ها
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x md:divide-x-reverse divide-[#E2E8F0]">
          {topPriority.map((item, idx) => {
            const subj = SUBJECT_MAP[item.subject];
            return (
              <div
                key={item.subtopicId}
                className="p-4 sm:p-5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm sm:text-xs font-semibold tabular-nums">
                    <span className="text-[#B45309]">اولویت {toPersianDigits(idx + 1)}</span>
                    <span className="text-[#64748B] font-medium">{subj.shortName}</span>
                  </div>
                  <div className="text-base sm:text-sm font-bold text-[#0F172A]">{item.subtopicLabel}</div>
                  <div className="text-sm sm:text-xs text-[#64748B] tabular-nums">
                    {item.attempts === 0
                      ? 'هنوز تستی نزدی'
                      : `تسلط فعلی: ${toPersianDigits(item.masteryScore)}٪ (${toPersianDigits(item.wrong)} غلط)`}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onDrillSubtopic(item.subject, item.subtopicId)}
                  className="text-sm sm:text-xs font-semibold text-[#0F766E] hover:underline text-right min-h-[36px] sm:min-h-0"
                >
                  تمرین این مبحث ←
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Auto-Generated 7-Day Adaptive Study Plan */}
      <section className="rounded-lg border border-[#E2E8F0] bg-white p-4 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-[#E2E8F0]">
          <div>
            <h2 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
              <CalendarCheck className="w-4 h-4 text-[#15803D] shrink-0" />
              برنامه ۷ روزه بر اساس وقت و نقاط ضعف
            </h2>
            <p className="text-sm sm:text-xs text-[#64748B] mt-1">
              زمان مطالعه روزانه را انتخاب کن تا برنامه برای {toPersianDigits(daysLeft)} روز باقی‌مانده چیده شود.
            </p>
          </div>

          <div
            className="grid grid-cols-3 sm:inline-flex items-center gap-1 rounded-md border border-[#CBD5E1] bg-[#F8FAFC] p-1 w-full sm:w-auto"
            role="group"
            aria-label="انتخاب زمان مطالعه روزانه"
          >
            {([15, 30, 60] as const).map((mins) => {
              const active = dailyMinutes === mins;
              return (
                <button
                  key={mins}
                  type="button"
                  onClick={() => onUpdateDailyMinutes(mins)}
                  aria-pressed={active}
                  className={`inline-flex items-center justify-center gap-1 rounded-sm px-2.5 sm:px-3 min-h-[40px] sm:min-h-0 sm:py-1.5 text-sm sm:text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#0F766E] text-white'
                      : 'text-[#475569] hover:bg-white hover:text-[#0F172A]'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5 sm:w-3 sm:h-3 shrink-0" />
                  {toPersianDigits(mins)} دقیقه
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {weeklyPlan.map((day, idx) => {
            const isToday = idx === 0;
            const handleDayAction = () => {
              if (day.actionType === 'review' || day.subtopicId === 'all') {
                if (day.actionType === 'sprint') {
                  onStartSprint();
                } else {
                  onStartAdaptive();
                }
                return;
              }
              if (day.subject !== 'all') {
                onDrillSubtopic(day.subject, day.subtopicId);
              } else {
                onStartAdaptive();
              }
            };

            return (
              <div
                key={day.dayIndex}
                className={`rounded-lg border p-4 flex flex-col justify-between gap-3 ${
                  isToday
                    ? 'border-[#0F766E] bg-[#F0FDFA] xl:col-span-2'
                    : 'border-[#E2E8F0] bg-[#F8FAFC]'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-sm sm:text-xs">
                    <span className={`font-bold ${isToday ? 'text-[#0F766E]' : 'text-[#0F172A]'}`}>
                      {day.title}
                    </span>
                    <span className="tabular-nums text-[#64748B]">
                      {toPersianDigits(day.minutes)} دقیقه / {toPersianDigits(day.targetQuestions)} تست
                    </span>
                  </div>
                  <p className="text-sm sm:text-xs leading-7 sm:leading-6 text-[#475569]">{day.taskLabel}</p>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleDayAction}
                    className={`inline-flex items-center justify-center gap-1.5 text-sm sm:text-xs font-semibold transition-colors whitespace-nowrap ${
                      isToday
                        ? 'rounded-md bg-[#0F766E] text-white px-4 min-h-[42px] sm:min-h-0 sm:py-1.5 hover:bg-[#115E59]'
                        : 'text-[#0F766E] hover:underline min-h-[38px] sm:min-h-0'
                    }`}
                  >
                    <Play className="w-3.5 h-3.5 sm:w-3 sm:h-3 fill-current" />
                    {isToday ? 'شروع جلسه امروز' : 'شروع تست'}
                  </button>
                  {day.actionType === 'learn' && (
                    <button
                      type="button"
                      onClick={onOpenPatterns}
                      className="inline-flex items-center gap-1 text-sm sm:text-xs font-semibold text-[#15803D] hover:underline whitespace-nowrap min-h-[38px] sm:min-h-0"
                    >
                      <BookOpen className="w-3.5 h-3.5 sm:w-3 sm:h-3 shrink-0" />
                      یادگیری ساده
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Subtopic Mastery Matrix */}
      <section className="rounded-lg border border-[#E2E8F0] bg-white p-4 sm:p-6 space-y-4">
        <h2 className="text-base font-bold text-[#0F172A]">تسلط شما به تفکیک مبحث</h2>
        <div className="space-y-3.5 sm:space-y-3">
          {masteryList.map((m) => {
            const subj = SUBJECT_MAP[m.subject];
            const barColor =
              m.attempts === 0
                ? '#CBD5E1'
                : m.masteryScore >= 70
                  ? '#15803D'
                  : m.masteryScore >= 40
                    ? '#B45309'
                    : '#B91C1C';
            return (
              <div key={m.subtopicId} className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between text-sm gap-2">
                  <span className="font-medium text-[#0F172A] inline-flex items-center gap-1.5">
                    <span className="text-[#64748B] shrink-0">{subj.shortName}</span>
                    <span className="text-[#CBD5E1] shrink-0" aria-hidden="true">·</span>
                    <span>{m.subtopicLabel}</span>
                  </span>
                  <span className="tabular-nums text-xs text-[#475569] shrink-0">
                    {m.attempts === 0
                      ? 'شروع نشده'
                      : `${toPersianDigits(m.masteryScore)}٪ تسلط (${toPersianDigits(m.attempts)} تلاش)`}
                  </span>
                </div>
                <div className="h-2.5 sm:h-2 w-full rounded-xs bg-[#F1F5F9] overflow-hidden">
                  <div
                    className="h-full rounded-xs transition-colors"
                    style={{
                      width: `${m.attempts === 0 ? 3 : Math.max(8, m.masteryScore)}%`,
                      backgroundColor: barColor,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Mistake Journal */}
      <section className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
        <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0]">
          <div className="flex items-center gap-2 text-base font-bold text-[#0F172A]">
            <AlertCircle className="w-4 h-4 text-[#B91C1C] shrink-0" />
            <span>دفترچه اشتباهات</span>
            <span className="text-sm sm:text-xs font-normal text-[#64748B] tabular-nums">
              ({toPersianDigits(missedQuestions.length)} سوال)
            </span>
          </div>
          {progress.attempts.length > 0 && !confirmReset && (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-0 text-sm sm:text-xs font-medium text-[#64748B] hover:text-[#B91C1C] transition-colors"
            >
              <Trash2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              پاک کردن سابقه
            </button>
          )}
          {confirmReset && (
            <div className="flex items-center gap-2 text-sm sm:text-xs">
              <span className="text-[#B91C1C] font-semibold">کل سابقه پاک شود؟</span>
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="rounded-md bg-[#B91C1C] text-white px-3 min-h-[38px] sm:min-h-0 sm:py-1 font-semibold hover:bg-[#991B1B] transition-colors"
              >
                بله، پاک کن
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-md border border-[#CBD5E1] px-3 min-h-[38px] sm:min-h-0 sm:py-1 text-[#475569] hover:bg-[#F1F5F9] transition-colors"
              >
                انصراف
              </button>
            </div>
          )}
        </div>

        {missedQuestions.length === 0 ? (
          <div className="p-8 text-center space-y-2.5">
            <p className="text-[15px] sm:text-sm font-semibold text-[#0F172A]">
              {progress.attempts.length === 0
                ? 'هنوز تستی نزدی که اشتباه‌هات ثبت شود.'
                : 'فعلاً هیچ سوال غلطی در صف مرور نداری.'}
            </p>
            <button
              type="button"
              onClick={onStartAdaptive}
              className="inline-flex items-center gap-1.5 min-h-[42px] sm:min-h-0 text-sm sm:text-xs font-semibold text-[#0F766E] hover:underline"
            >
              <RotateCcw className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              شروع یک دور آزمون هوشمند
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#F1F5F9]">
            {missedQuestions.map((q) => (
              <div key={q.id} className="p-4 sm:p-5 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="text-[15px] sm:text-sm font-semibold text-[#0F172A] leading-7 sm:leading-6">
                    <RichText text={q.prompt} />
                  </div>
                  <span className="text-xs font-medium text-[#64748B] shrink-0">
                    {SUBJECT_MAP[q.subject].shortName}
                  </span>
                </div>
                <p className="text-sm sm:text-xs leading-7 sm:leading-6 text-[#78350F]">
                  <strong className="font-semibold text-[#B45309]">تله:</strong>{' '}
                  <RichText text={q.trapWarning} />
                </p>
                <p className="text-sm sm:text-xs leading-7 sm:leading-6 text-[#14532D]">
                  <strong className="font-semibold text-[#15803D]">راه‌حل یک‌خطی:</strong>{' '}
                  <RichText text={q.quickSolve} />
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
