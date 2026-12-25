import {useMemo, useState} from 'react';
import {ArrowLeft, BookOpen, Play, Sigma, Zap} from 'lucide-react';
import {OFFICIAL_KEYS} from '../data/answerKeys';
import {EXAM_REGIMES, SUBJECTS, SUBJECT_MAP} from '../data/examArchive';
import {DESIGNER_MUTATIONS, TOPIC_PATTERNS} from '../data/patterns';
import {computeOptionDistribution, computeSubjectShare, computeUniformityChiSquare} from '../utils/analytics';
import {toPersianDigits} from '../utils/scoring';
import {AnalyticsCharts} from './AnalyticsCharts';
import {RichText} from './RichText';
import type {QuizMode, ScoreSummary, SubjectId, ViewTab} from '../types/exam';

interface OverviewViewProps {
  daysLeft: number;
  summary: ScoreSummary;
  missedCount: number;
  onLaunchQuiz: (mode: QuizMode, subject?: SubjectId | 'all', subtopicId?: string | 'all') => void;
  onNavigate: (tab: ViewTab) => void;
}

export function OverviewView({
  daysLeft,
  summary,
  missedCount,
  onLaunchQuiz,
  onNavigate,
}: OverviewViewProps) {
  const [selectedKeyYear, setSelectedKeyYear] = useState<number | 'all'>('all');
  const [selectedKeySubject, setSelectedKeySubject] = useState<SubjectId | 'all'>('all');

  const keyDist = useMemo(
    () => computeOptionDistribution(OFFICIAL_KEYS, selectedKeyYear, selectedKeySubject),
    [selectedKeyYear, selectedKeySubject],
  );

  const chiSquare = useMemo(
    () => computeUniformityChiSquare(keyDist.counts),
    [keyDist.counts],
  );

  const currentRegime = EXAM_REGIMES[2];
  const oldRegime = EXAM_REGIMES[0];
  const everyYearCount = useMemo(
    () => TOPIC_PATTERNS.filter((p) => p.frequency8Y === 8).length,
    [],
  );

  return (
    <div className="space-y-6">
      {/* Direct Operational Header (No hero card, no eyebrow kicker) */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-[26px] font-bold text-[#0F172A] tracking-tight leading-9">
            الگوی سوالات کنکور ارشد عمران
          </h1>
          <p className="text-[15px] sm:text-sm leading-7 text-[#475569]">
            تحلیل آماری ۱۲ دوره واقعی (۱۳۹۴ تا ۱۴۰۵) برای انتخاب مباحث پرسود و رفع نقطه‌ضعف
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('patterns')}
            className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-4 min-h-[44px] sm:min-h-0 sm:py-2 text-sm sm:text-xs font-medium text-[#0F172A] hover:bg-[#F1F5F9] transition-colors whitespace-nowrap"
          >
            <BookOpen className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-[#64748B]" />
            یادگیری ساده
          </button>
          <button
            type="button"
            onClick={() => onNavigate('formulas')}
            className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-4 min-h-[44px] sm:min-h-0 sm:py-2 text-sm sm:text-xs font-medium text-[#0F172A] hover:bg-[#F1F5F9] transition-colors whitespace-nowrap"
          >
            <Sigma className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-[#64748B]" />
            فرمول‌نامه
          </button>
          <button
            type="button"
            onClick={() => onNavigate('shortcuts')}
            className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-4 min-h-[44px] sm:min-h-0 sm:py-2 text-sm sm:text-xs font-medium text-[#0F172A] hover:bg-[#F1F5F9] transition-colors whitespace-nowrap"
          >
            <Zap className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-[#64748B]" />
            جعبه میانبرها
          </button>
          <button
            type="button"
            onClick={() => onLaunchQuiz('adaptive', 'all')}
            className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#0F766E] px-5 min-h-[44px] sm:min-h-0 sm:py-2 text-sm sm:text-xs font-semibold text-white hover:bg-[#115E59] transition-colors whitespace-nowrap"
          >
            <Play className="w-4 h-4 sm:w-3.5 sm:h-3.5 fill-current" />
            شروع تست هوشمند
          </button>
        </div>
      </header>

      {/* Compact Single-Strip Summary Bar (Perfect 1px hairline grid on mobile & desktop) */}
      <section
        aria-label="خلاصه وضعیت"
        className="rounded-lg border border-[#E2E8F0] bg-[#E2E8F0] overflow-hidden grid grid-cols-2 lg:grid-cols-4 gap-px"
      >
        <div className="bg-white px-4 py-4">
          <div className="text-sm sm:text-xs text-[#64748B]">روز تا آزمون</div>
          <div className="text-xl sm:text-lg font-bold text-[#0F172A] tabular-nums mt-1">
            {toPersianDigits(daysLeft)} روز
          </div>
        </div>
        <div className="bg-white px-4 py-4">
          <div className="text-sm sm:text-xs text-[#64748B]">زمان هر سوال</div>
          <div className="text-xl sm:text-lg font-bold text-[#0F172A] tabular-nums mt-1">
            {toPersianDigits('2:00')} دقیقه
          </div>
        </div>
        <div className="bg-white px-4 py-4">
          <div className="text-sm sm:text-xs text-[#64748B]">تکرار در ۸ کنکور اخیر</div>
          <div className="text-xl sm:text-lg font-bold text-[#0F172A] tabular-nums mt-1">
            {toPersianDigits(everyYearCount)} از {toPersianDigits(TOPIC_PATTERNS.length)} مبحث
          </div>
        </div>
        <div className="bg-white px-4 py-4">
          <div className="text-sm sm:text-xs text-[#64748B]">
            {summary.total === 0 ? 'سوال در صف مرور' : 'درصد کنکوری شما'}
          </div>
          <div
            className={`text-xl sm:text-lg font-bold tabular-nums mt-1 ${
              summary.total === 0
                ? missedCount > 0
                  ? 'text-[#B91C1C]'
                  : 'text-[#0F172A]'
                : summary.konkoorPercent >= 40
                  ? 'text-[#15803D]'
                  : summary.konkoorPercent >= 0
                    ? 'text-[#B45309]'
                    : 'text-[#B91C1C]'
            }`}
          >
            {summary.total === 0
              ? `${toPersianDigits(missedCount)} سوال`
              : `${toPersianDigits(summary.konkoorPercent)}٪`}
          </div>
        </div>
      </section>

      {/* Primary Interactive Charts (Above the fold) */}
      <AnalyticsCharts
        onOpenPatterns={() => onNavigate('patterns')}
        onDrillTopic={(subject, subtopicId) => onLaunchQuiz('custom', subject, subtopicId)}
      />

      {/* Structural Shift & Weight Table */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-lg border border-[#E2E8F0] bg-white p-4 sm:p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
            <div>
              <h2 className="text-base sm:text-sm font-bold text-[#0F172A]">
                تغییر ساختار دفترچه (۱۳۹۴ تا ۱۴۰۵)
              </h2>
              <p className="text-sm sm:text-xs text-[#64748B] mt-1">
                کاهش تعداد سوالات از ۱۳۵ به ۱۱۰ باعث افزایش زمان پاسخ‌گویی به ۲ دقیقه شد
              </p>
            </div>
            <span className="text-sm sm:text-xs font-medium text-[#475569] tabular-nums">
              ۱۱۰ سوال، ۲۲۰ دقیقه
            </span>
          </div>

          <div className="mt-4 space-y-5 sm:space-y-4">
            {EXAM_REGIMES.map((regime, idx) => {
              const widthPct = Math.round((regime.totalQuestions / 135) * 100);
              const isCurrent = idx === EXAM_REGIMES.length - 1;
              return (
                <div key={regime.id} className="space-y-1.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm sm:text-xs">
                    <span className={isCurrent ? 'font-bold text-[#0F766E]' : 'font-semibold text-[#0F172A]'}>
                      {regime.yearsLabel}
                      {isCurrent && (
                        <span className="mr-2 font-medium text-[#0F766E]">(فرمت فعلی)</span>
                      )}
                    </span>
                    <span className="tabular-nums text-[#64748B]">
                      {toPersianDigits(regime.totalQuestions)} سوال
                      <span className="mx-1.5 text-[#CBD5E1]">/</span>
                      {toPersianDigits(regime.durationMinutes)} دقیقه
                      <span className="mx-1.5 text-[#CBD5E1]">/</span>
                      <span className="font-semibold text-[#0F172A]">
                        {toPersianDigits(regime.minutesPerQuestion.toFixed(2))}
                      </span>{' '}
                      دقیقه هر سوال
                    </span>
                  </div>
                  <div className="h-7 sm:h-6 w-full rounded-sm bg-[#F1F5F9] overflow-hidden flex">
                    {SUBJECTS.map((subj) => {
                      const cnt = regime.counts[subj.id];
                      const segW = (cnt / 135) * 100;
                      return (
                        <div
                          key={subj.id}
                          style={{width: `${segW}%`, backgroundColor: subj.color}}
                          title={`${subj.shortName}: ${cnt} سوال`}
                          className="h-full flex items-center justify-center text-xs sm:text-[10px] font-semibold text-white border-l border-white/40 first:border-l-0 tabular-nums"
                        >
                          {toPersianDigits(cnt)}
                        </div>
                      );
                    })}
                    {widthPct < 100 && <div className="flex-1 bg-transparent" />}
                  </div>
                  <p className="text-[13px] sm:text-xs text-[#64748B] leading-6">{regime.notes}</p>
                </div>
              );
            })}
          </div>

          <div className="mt-4 pt-3 border-t border-[#F1F5F9] flex flex-wrap gap-x-4 gap-y-2">
            {SUBJECTS.map((s) => (
              <div key={s.id} className="inline-flex items-center gap-1.5 text-sm sm:text-xs text-[#475569]">
                <span className="w-2.5 h-2.5 rounded-xs shrink-0" style={{backgroundColor: s.color}} />
                <span>{s.shortName}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Weight Shift Summary Table */}
        <div className="lg:col-span-5 rounded-lg border border-[#E2E8F0] bg-white p-4 sm:p-5 flex flex-col">
          <h2 className="text-base sm:text-sm font-bold text-[#0F172A] pb-3 border-b border-[#E2E8F0]">
            سهم هر درس و زمان پیشنهادی
          </h2>
          <div className="overflow-x-auto mt-2 flex-1">
            <table className="w-full text-sm sm:text-xs">
              <thead>
                <tr className="text-[#64748B] border-b border-[#E2E8F0]">
                  <th className="py-2.5 text-right font-medium">درس</th>
                  <th className="py-2.5 text-center font-medium">قبلاً</th>
                  <th className="py-2.5 text-center font-medium">الان</th>
                  <th className="py-2.5 text-left font-medium">بودجه زمان</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {SUBJECTS.map((s) => {
                  const oldShare = computeSubjectShare(oldRegime.counts[s.id], oldRegime.totalQuestions);
                  const newShare = computeSubjectShare(currentRegime.counts[s.id], currentRegime.totalQuestions);
                  const diff = Math.round((newShare - oldShare) * 10) / 10;
                  return (
                    <tr key={s.id} className="hover:bg-[#F8FAFC] transition-colors">
                      <td className="py-3 sm:py-2.5 font-medium text-[#0F172A]">{s.shortName}</td>
                      <td className="py-3 sm:py-2.5 text-center tabular-nums text-[#64748B]">
                        {toPersianDigits(oldShare)}٪
                      </td>
                      <td className="py-3 sm:py-2.5 text-center tabular-nums font-semibold text-[#0F172A]">
                        {toPersianDigits(newShare)}٪
                        {diff > 0.5 && (
                          <span className="mr-1 text-xs font-medium text-[#15803D]">↑</span>
                        )}
                      </td>
                      <td className="py-3 sm:py-2.5 text-left tabular-nums text-[#475569]">
                        {toPersianDigits(s.recommendedMinutes110Q)} دقیقه
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-3 pt-3 border-t border-[#F1F5F9] text-sm sm:text-xs leading-7 sm:leading-6 text-[#475569]">
            ریاضی با همان ۱۵ سوال اکنون{' '}
            <strong className="text-[#0F172A] tabular-nums">{toPersianDigits('13.6')}٪</strong>{' '}
            از کل آزمون را تشکیل می‌دهد.
          </p>
        </div>
      </section>

      {/* Official Answer-Key Forensics (750 verified entries 1400-1405) */}
      <section className="rounded-lg border border-[#E2E8F0] bg-white p-4 sm:p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
          <div>
            <h2 className="text-base sm:text-sm font-bold text-[#0F172A]">
              توزیع ۷۵۰ کلید رسمی سنجش (۱۴۰۰ تا ۱۴۰۵)
            </h2>
            <p className="text-sm sm:text-xs text-[#64748B] mt-1">
              بررسی فراوانی گزینه‌های ۱ تا ۴ و بیشترین تکرار پشت‌سرهم
            </p>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-3">
            <div className="space-y-1">
              <label className="block text-xs text-[#64748B]" htmlFor="key-year-filter">
                سال آزمون
              </label>
              <select
                id="key-year-filter"
                value={String(selectedKeyYear)}
                onChange={(e) =>
                  setSelectedKeyYear(e.target.value === 'all' ? 'all' : Number(e.target.value))
                }
                className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 min-h-[44px] sm:min-h-0 sm:py-1.5 text-base sm:text-xs font-medium text-[#0F172A]"
              >
                <option value="all">همه سال‌ها (۱۴۰۰ تا ۱۴۰۵)</option>
                {OFFICIAL_KEYS.map((k) => (
                  <option key={k.year} value={String(k.year)}>
                    سال {toPersianDigits(k.year)} ({toPersianDigits(k.totalQuestions)} سوال)
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-xs text-[#64748B]" htmlFor="key-subject-filter">
                درس
              </label>
              <select
                id="key-subject-filter"
                value={selectedKeySubject}
                onChange={(e) => setSelectedKeySubject(e.target.value as SubjectId | 'all')}
                className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 min-h-[44px] sm:min-h-0 sm:py-1.5 text-base sm:text-xs font-medium text-[#0F172A]"
              >
                <option value="all">همه درس‌ها</option>
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.shortName}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-3.5 sm:space-y-3">
            {[1, 2, 3, 4].map((opt) => {
              const count = keyDist.counts[opt - 1];
              const pct = keyDist.percentages[opt - 1];
              const barWidth = Math.min(100, Math.round((pct / 35) * 100));
              return (
                <div key={opt} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm sm:text-xs">
                    <span className="font-medium text-[#0F172A]">گزینه {toPersianDigits(opt)}</span>
                    <span className="tabular-nums text-[#64748B]">
                      {toPersianDigits(count)} سوال
                      <span className="mx-1.5 text-[#CBD5E1]">/</span>
                      <strong className="text-[#0F172A]">{toPersianDigits(pct)}٪</strong>
                    </span>
                  </div>
                  <div className="relative h-5 w-full rounded-sm bg-[#F1F5F9] overflow-hidden">
                    <div
                      className="h-full bg-[#0F766E] transition-colors"
                      style={{width: `${barWidth}%`}}
                    />
                    <div
                      className="absolute top-0 bottom-0 w-px bg-[#B45309]"
                      style={{right: `${Math.round((25 / 35) * 100)}%`}}
                      title="حد تعادل ۲۵٪"
                    />
                  </div>
                </div>
              );
            })}
            <div className="text-xs text-[#64748B] pt-1 flex flex-wrap gap-x-4 gap-y-1">
              <span>خط عمودی: تعادل ۲۵٪</span>
              <span className="tabular-nums">مجموع: {toPersianDigits(keyDist.total)} کلید</span>
              <span className="tabular-nums font-mono">Chi-sq: {chiSquare}</span>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-3 border-t lg:border-t-0 lg:border-r border-[#E2E8F0] pt-4 lg:pt-0 lg:pr-6">
            <div className="space-y-1.5">
              <div className="text-sm sm:text-xs font-semibold text-[#B45309]">
                بیشترین تکرار متوالی در این فیلتر
              </div>
              {keyDist.maxStreak ? (
                <p className="text-[15px] sm:text-sm leading-7 text-[#0F172A]">
                  در سال <strong className="tabular-nums">{toPersianDigits(keyDist.maxStreak.year)}</strong> گزینه{' '}
                  <strong className="tabular-nums">{toPersianDigits(keyDist.maxStreak.option)}</strong> دقیقاً{' '}
                  <strong className="tabular-nums text-[#B45309]">{toPersianDigits(keyDist.maxStreak.length)} بار پشت‌سرهم</strong>{' '}
                  پاسخ درست بوده است (سوالات {toPersianDigits(keyDist.maxStreak.startQuestion)} تا{' '}
                  {toPersianDigits(keyDist.maxStreak.endQuestion)}).
                </p>
              ) : (
                <p className="text-sm sm:text-xs text-[#64748B]">داده‌ای در این فیلتر ثبت نشده است.</p>
              )}
            </div>
            <p className="text-sm sm:text-xs leading-7 sm:leading-6 text-[#475569] pt-2 border-t border-[#F1F5F9]">
              توزیع گزینه‌ها نزدیک ۲۵٪ است؛ پس پاسخ‌های مشابه پشت‌سرهم طبیعی هستند و انتخاب شانسی یک گزینه خاص مزیتی ندارد.
            </p>
          </div>
        </div>
      </section>

      {/* Designer Mutation Patterns */}
      <section className="space-y-3.5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg sm:text-base font-bold text-[#0F172A]">
              الگوهای تکرار طراحان در چند سال اخیر
            </h2>
            <p className="text-sm sm:text-xs text-[#64748B] mt-1">
              قالب ثابت سوال‌هایی که هر سال فقط با تغییر یک فرض یا عدد برمی‌گردند
            </p>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate('repeats')}
              className="text-sm sm:text-xs font-semibold text-[#15803D] hover:underline inline-flex items-center gap-1 whitespace-nowrap min-h-[40px] sm:min-h-0"
            >
              سوالات عیناً تکراری
              <ArrowLeft className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('patterns')}
              className="text-sm sm:text-xs font-medium text-[#0F766E] hover:underline inline-flex items-center gap-1 whitespace-nowrap min-h-[40px] sm:min-h-0"
            >
              همه درسنامه‌ها
              <ArrowLeft className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {DESIGNER_MUTATIONS.map((mut) => {
            const subj = SUBJECT_MAP[mut.subject];
            return (
              <article
                key={mut.id}
                className="rounded-lg border border-[#E2E8F0] bg-white p-4 sm:p-5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-sm sm:text-xs">
                    <span className="font-semibold" style={{color: subj.color}}>
                      {subj.shortName}
                    </span>
                    <span className="text-[#64748B] tabular-nums">
                      {toPersianDigits(mut.examples.length)} نمونه
                    </span>
                  </div>
                  <h3 className="text-base sm:text-sm font-bold text-[#0F172A] leading-7">
                    <RichText text={mut.title} />
                  </h3>
                  <p className="text-[15px] sm:text-xs leading-7 sm:leading-6 text-[#475569]">
                    <RichText text={mut.invariantCore} />
                  </p>

                  <div className="space-y-2 pt-2 border-t border-[#F1F5F9]">
                    {mut.examples.map((ex) => (
                      <div key={`${ex.year}-${ex.questionNumber}`} className="text-sm sm:text-xs leading-6 sm:leading-5 text-[#475569]">
                        <span className="font-semibold text-[#0F172A] tabular-nums">
                          {toPersianDigits(ex.year)} (س {toPersianDigits(ex.questionNumber)}):
                        </span>{' '}
                        <RichText text={ex.twist} />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-[#F1F5F9] text-sm sm:text-xs leading-7 sm:leading-6 text-[#0F766E] font-medium">
                  <RichText text={mut.goldenRule} />
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
