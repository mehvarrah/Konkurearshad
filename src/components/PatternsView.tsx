import {useMemo, useState} from 'react';
import {AlertTriangle, ArrowLeft, BookOpen, ChevronDown, ChevronUp, Lightbulb, Play, Zap} from 'lucide-react';
import {SUBJECTS, SUBJECT_MAP} from '../data/examArchive';
import {TOPIC_PATTERNS} from '../data/patterns';
import {rankPatternsByROI} from '../utils/analytics';
import {toPersianDigits} from '../utils/scoring';
import {RichText} from './RichText';
import type {SubjectId, TopicPattern} from '../types/exam';

const HEATMAP_YEARS = [1398, 1399, 1400, 1401, 1402, 1403, 1404, 1405];

interface PatternsViewProps {
  onStartSubtopicQuiz: (subject: SubjectId, subtopicId: string) => void;
}

export function PatternsView({onStartSubtopicQuiz}: PatternsViewProps) {
  const [activeSubject, setActiveSubject] = useState<SubjectId | 'all'>('all');
  const [simpleMode, setSimpleMode] = useState(true);
  const [expandedId, setExpandedId] = useState<string>(TOPIC_PATTERNS[8]?.id ?? TOPIC_PATTERNS[0].id);

  const ranked = useMemo(() => {
    const filtered =
      activeSubject === 'all'
        ? TOPIC_PATTERNS
        : TOPIC_PATTERNS.filter((p) => p.subject === activeSubject);
    return rankPatternsByROI(filtered);
  }, [activeSubject]);

  const getCellStyle = (val: 0 | 1 | 2) => {
    if (val === 2) return 'bg-[#0F766E] text-white';
    if (val === 1) return 'bg-[#99F6E4] text-[#0F172A]';
    return 'bg-[#F1F5F9] text-[#94A3B8]';
  };

  const renderCard = (p: TopicPattern) => {
    const subj = SUBJECT_MAP[p.subject];
    const isExpanded = expandedId === p.id;
    return (
      <article
        key={p.id}
        className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden transition-colors hover:border-[#CBD5E1]"
      >
        <button
          type="button"
          onClick={() => setExpandedId(isExpanded ? '' : p.id)}
          aria-expanded={isExpanded}
          className="w-full text-right p-4 sm:p-5 flex items-start justify-between gap-3 sm:gap-4 min-h-[60px] hover:bg-[#F8FAFC] transition-colors"
        >
          <div className="space-y-1.5 flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm sm:text-xs">
              <span className="font-semibold" style={{color: subj.color}}>
                {subj.shortName}
              </span>
              <span className="text-[#475569]">{p.subtopic}</span>
              <span className="tabular-nums text-[#64748B]">
                تکرار {toPersianDigits(p.frequency8Y)} از ۸ سال
              </span>
              <span className="tabular-nums font-semibold text-[#15803D]">
                ارزش نمره {toPersianDigits(p.roiScore)}٪
              </span>
            </div>
            <h3 className="text-[17px] sm:text-base font-bold text-[#0F172A] leading-7">
              <RichText text={p.title} />
            </h3>
          </div>
          <div className="shrink-0 mt-1 text-[#64748B]">
            {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
          </div>
        </button>

        {isExpanded && (
          <div className="px-4 sm:px-5 pb-5 pt-4 border-t border-[#E2E8F0] space-y-4">
            {/* Plain Language Story (flat band) */}
            {simpleMode && (
              <div className="rounded-md bg-[#F0FDFA] p-4 space-y-2">
                <div className="flex items-center gap-1.5 text-sm sm:text-xs font-semibold text-[#0F766E]">
                  <BookOpen className="w-4 h-4 shrink-0" />
                  به زبون خیلی ساده (انگار اصلاً هیچ‌چی یادت نیست):
                </div>
                <p className="text-[15px] sm:text-sm leading-8 sm:leading-7 text-[#0F172A]">
                  <RichText text={p.simpleStory} />
                </p>
              </div>
            )}

            {/* Symbol Dictionary (flat hairline rows) */}
            {simpleMode && p.symbolGuide.length > 0 && (
              <div className="space-y-2">
                <div className="text-sm sm:text-xs font-semibold text-[#475569]">این حروف عجیب و غریب یعنی چی؟</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 border-t border-[#E2E8F0]">
                  {p.symbolGuide.map((item) => (
                    <div
                      key={item.symbol}
                      className="border-b border-[#F1F5F9] py-2.5 sm:py-2 text-sm sm:text-xs leading-6 sm:leading-5"
                    >
                      <span className="font-semibold text-[#0F766E] block mb-0.5">
                        <RichText text={item.symbol} />
                      </span>
                      <span className="text-[#475569]">
                        <RichText text={item.meaning} />
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Formula Strip */}
            <div className="rounded-md bg-[#F8FAFC] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="text-sm sm:text-xs font-medium text-[#64748B] shrink-0">خلاصه فرمول / قانون:</span>
              <div className="text-[15px] sm:text-sm font-semibold text-[#0F172A] leading-8 sm:leading-7 overflow-x-auto">
                <RichText text={p.coreFormula} />
              </div>
            </div>

            {/* Step-by-Step Zero-to-Solve */}
            {simpleMode && (
              <div className="space-y-2.5">
                <div className="text-sm sm:text-xs font-semibold text-[#0F172A]">دستور پخت قدم‌به‌قدم (از صفر تا جواب):</div>
                <ol className="space-y-2">
                  {p.zeroToSolve.map((step, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-[15px] sm:text-sm leading-7 sm:leading-6 text-[#334155]">
                      <span className="w-6 h-6 sm:w-5 sm:h-5 rounded-full bg-[#F0FDFA] text-[#0F766E] text-xs font-bold flex items-center justify-center shrink-0 mt-1 tabular-nums">
                        {toPersianDigits(i + 1)}
                      </span>
                      <span>
                        <RichText text={step} />
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {/* Trap & Quick Trick Grid (flat semantic fills) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              <div className="rounded-md bg-[#FFFBEB] p-4 sm:p-3.5 text-sm sm:text-xs leading-7 sm:leading-6 text-[#78350F]">
                <div className="font-semibold flex items-center gap-1.5 mb-1 text-[#B45309]">
                  <AlertTriangle className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
                  تله طراح
                </div>
                <RichText text={p.classicTrap} />
              </div>
              <div className="rounded-md bg-[#F0FDF4] p-4 sm:p-3.5 text-sm sm:text-xs leading-7 sm:leading-6 text-[#14532D]">
                <div className="font-semibold flex items-center gap-1.5 mb-1 text-[#15803D]">
                  <Zap className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
                  ترفند سرعتی
                </div>
                <RichText text={p.quickTrick} />
              </div>
            </div>

            <div className="pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-[#E2E8F0]">
              <span className="text-sm sm:text-xs text-[#64748B] tabular-nums">
                میانگین زمان مناسب حل: حدود {toPersianDigits(p.avgSeconds)} ثانیه
              </span>
              <button
                type="button"
                onClick={() => onStartSubtopicQuiz(p.subject, p.id)}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-[#0F766E] px-5 min-h-[46px] sm:min-h-0 sm:py-2 sm:px-4 text-sm sm:text-xs font-semibold text-white hover:bg-[#115E59] transition-colors whitespace-nowrap"
              >
                <Play className="w-4 h-4 sm:w-3.5 sm:h-3.5 fill-current" />
                همین الان از این مبحث تست بزن
                <ArrowLeft className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              </button>
            </div>
          </div>
        )}
      </article>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-[26px] font-bold text-[#0F172A] leading-9">
            یادگیری ساده پرتکرارترین‌ها
          </h1>
          <p className="text-[15px] sm:text-sm leading-7 text-[#475569]">
            به ترتیب سوددهی مرتب شده؛ اول مباحثی که سریع یاد گرفته می‌شوند و تقریباً هر سال سوال دارند.
          </p>
        </div>

        <label className="inline-flex items-center gap-2.5 cursor-pointer select-none rounded-md border border-[#CBD5E1] bg-white px-4 min-h-[44px] sm:min-h-0 sm:py-2 text-sm sm:text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC] transition-colors shrink-0">
          <input
            type="checkbox"
            checked={simpleMode}
            onChange={(e) => setSimpleMode(e.target.checked)}
            className="accent-[#0F766E] w-4 h-4"
          />
          <Lightbulb className="w-4 h-4 text-[#B45309] shrink-0" />
          نمایش داستان روزمره و معنی حروف
        </label>
      </div>

      {/* Subject Underline Tabs */}
      <div
        className="flex flex-wrap items-center gap-1 border-b border-[#E2E8F0] pb-1 sm:pb-0"
        role="tablist"
        aria-label="فیلتر درس‌ها"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeSubject === 'all'}
          onClick={() => setActiveSubject('all')}
          className={`px-3.5 py-2.5 min-h-[42px] sm:min-h-0 text-sm sm:text-xs font-semibold whitespace-nowrap shrink-0 border-b-2 -mb-px transition-colors ${
            activeSubject === 'all'
              ? 'border-[#0F766E] text-[#0F766E]'
              : 'border-transparent text-[#64748B] hover:text-[#0F172A]'
          }`}
        >
          همه درس‌ها
        </button>
        {SUBJECTS.map((s) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={activeSubject === s.id}
            onClick={() => setActiveSubject(s.id)}
            className={`px-3.5 py-2.5 min-h-[42px] sm:min-h-0 text-sm sm:text-xs font-semibold whitespace-nowrap shrink-0 border-b-2 -mb-px transition-colors ${
              activeSubject === s.id
                ? 'border-[#0F766E] text-[#0F766E]'
                : 'border-transparent text-[#64748B] hover:text-[#0F172A]'
            }`}
          >
            {s.shortName}
          </button>
        ))}
      </div>

      {/* Frequency Heatmap (1398 - 1405) */}
      <section className="rounded-lg border border-[#E2E8F0] bg-white p-4 sm:p-5 overflow-x-auto">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="text-base sm:text-sm font-bold text-[#0F172A]">جدول تکرار مباحث در ۸ کنکور اخیر</h2>
          <div className="flex flex-wrap items-center gap-3 text-xs text-[#64748B]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-[#0F766E] inline-block" /> چند سوال
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-[#99F6E4] inline-block" /> ۱ سوال
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-[#F1F5F9] inline-block border border-[#E2E8F0]" /> نیامده
            </span>
          </div>
        </div>
        <table className="w-full min-w-[600px] text-sm sm:text-xs">
          <thead>
            <tr className="text-[#64748B] border-b border-[#E2E8F0]">
              <th className="py-2 text-right font-medium">مبحث</th>
              {HEATMAP_YEARS.map((y) => (
                <th key={y} className="py-2 text-center font-medium tabular-nums w-12">
                  {toPersianDigits(String(y).slice(2))}
                </th>
              ))}
              <th className="py-2 text-center font-medium w-16">سوددهی</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F5F9]">
            {ranked.map((p) => (
              <tr key={`hm-${p.id}`} className="hover:bg-[#F8FAFC] transition-colors">
                <td className="py-2 pr-1">
                  <button
                    type="button"
                    onClick={() => setExpandedId(p.id)}
                    className="text-right font-medium text-[#0F172A] hover:text-[#0F766E] transition-colors"
                  >
                    {p.subtopic}
                  </button>
                </td>
                {HEATMAP_YEARS.map((y) => {
                  const val = p.yearlyPresence[y] ?? 0;
                  return (
                    <td key={y} className="py-1.5 text-center">
                      <span
                        className={`inline-flex items-center justify-center w-8 h-6 rounded-xs font-semibold tabular-nums text-[10px] ${getCellStyle(val)}`}
                      >
                        {val === 2 ? '++' : val === 1 ? '●' : '–'}
                      </span>
                    </td>
                  );
                })}
                <td className="py-2 text-center font-semibold text-[#15803D] tabular-nums">
                  {toPersianDigits(p.roiScore)}٪
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Expandable Plain-Language Topic Cards */}
      <div className="space-y-3">{ranked.map(renderCard)}</div>
    </div>
  );
}
