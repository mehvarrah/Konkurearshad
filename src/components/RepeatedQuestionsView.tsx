import {useMemo, useState} from 'react';
import {ExternalLink, Search} from 'lucide-react';
import {ARCHIVE_BOOKLETS, SUBJECTS, SUBJECT_MAP} from '../data/examArchive';
import {REPEATED_QUESTIONS} from '../data/repeatedQuestions';
import {computeRepeatedStats, filterRepeatedGroups} from '../utils/repeatedFilter';
import {toPersianDigits} from '../utils/scoring';
import {MathExpr, RichText} from './RichText';
import type {RepeatMatchType, SubjectId} from '../types/exam';

const MATCH_TYPE_META: Record<
  RepeatMatchType,
  {label: string; shortLabel: string; colorClass: string; borderClass: string}
> = {
  exact: {
    label: 'تکرار عیناً (کلمه‌به‌کلمه)',
    shortLabel: 'عیناً',
    colorClass: 'text-[#15803D]',
    borderClass: 'border-[#15803D]',
  },
  'near-exact': {
    label: 'تقریباً عیناً (تغییر جزئی یا عدد)',
    shortLabel: 'تغییر جزئی',
    colorClass: 'text-[#B45309]',
    borderClass: 'border-[#B45309]',
  },
  template: {
    label: 'قالب تکراری طراحان',
    shortLabel: 'قالب تکراری',
    colorClass: 'text-[#0F766E]',
    borderClass: 'border-[#0F766E]',
  },
};

export function RepeatedQuestionsView() {
  const [selectedMatch, setSelectedMatch] = useState<RepeatMatchType | 'all'>('all');
  const [selectedSubject, setSelectedSubject] = useState<SubjectId | 'all'>('all');
  const [query, setQuery] = useState('');

  const bookletByYear = useMemo(
    () => new Map(ARCHIVE_BOOKLETS.map((b) => [b.year, b])),
    [],
  );

  const stats = useMemo(() => computeRepeatedStats(REPEATED_QUESTIONS), []);

  const filtered = useMemo(
    () =>
      filterRepeatedGroups(REPEATED_QUESTIONS, {
        subject: selectedSubject,
        matchType: selectedMatch,
        query,
      }),
    [selectedSubject, selectedMatch, query],
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="space-y-1.5">
        <h1 className="text-2xl sm:text-[26px] font-bold text-[#0F172A] tracking-tight leading-9">
          سوالات تکراری ۱۲ دوره کنکور (۱۳۹۴ تا ۱۴۰۵)
        </h1>
        <p className="text-[15px] sm:text-sm leading-7 text-[#475569]">
          نتیجه بررسی مستقیم هر ۱۲ دفترچه رسمی و تفکیک صادقانه بین تکرار عینی، تغییر عدد و قالب پرتکرار
        </p>
      </header>

      {/* Single-Strip Summary Bar */}
      <section
        aria-label="آمار سوالات تکراری"
        className="rounded-lg border border-[#E2E8F0] bg-[#E2E8F0] overflow-hidden grid grid-cols-2 lg:grid-cols-4 gap-px"
      >
        <div className="bg-white px-4 py-4">
          <div className="text-sm sm:text-xs text-[#64748B]">تکرار عیناً</div>
          <div className="text-xl sm:text-lg font-bold text-[#15803D] tabular-nums mt-1">
            {toPersianDigits(stats.exactCount)} گروه
          </div>
        </div>
        <div className="bg-white px-4 py-4">
          <div className="text-sm sm:text-xs text-[#64748B]">تقریباً عیناً</div>
          <div className="text-xl sm:text-lg font-bold text-[#B45309] tabular-nums mt-1">
            {toPersianDigits(stats.nearExactCount)} گروه
          </div>
        </div>
        <div className="bg-white px-4 py-4">
          <div className="text-sm sm:text-xs text-[#64748B]">قالب تکراری</div>
          <div className="text-xl sm:text-lg font-bold text-[#0F766E] tabular-nums mt-1">
            {toPersianDigits(stats.templateCount)} گروه
          </div>
        </div>
        <div className="bg-white px-4 py-4">
          <div className="text-sm sm:text-xs text-[#64748B]">شماره سوال ثابت</div>
          <div className="text-xl sm:text-lg font-bold text-[#0F172A] tabular-nums mt-1">
            {toPersianDigits(stats.sameQuestionNumberCount)} مورد
          </div>
        </div>
      </section>

      {/* Filter Bar (Underline Tabs + Search) */}
      <section className="rounded-lg border border-[#E2E8F0] bg-white p-4 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Match Type Tabs */}
          <div
            role="tablist"
            aria-label="فیلتر نوع تکرار"
            className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-x-1 gap-y-1 border-b border-[#E2E8F0] md:border-b-0 pb-1.5 md:pb-0"
          >
            {(
              [
                {id: 'all', label: `همه (${toPersianDigits(stats.totalGroups)})`},
                {id: 'exact', label: `عیناً (${toPersianDigits(stats.exactCount)})`},
                {id: 'near-exact', label: `تغییر جزئی (${toPersianDigits(stats.nearExactCount)})`},
                {id: 'template', label: `قالب تکراری (${toPersianDigits(stats.templateCount)})`},
              ] as Array<{id: RepeatMatchType | 'all'; label: string}>
            ).map((tab) => {
              const active = selectedMatch === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedMatch(tab.id)}
                  className={`px-3 py-2 min-h-[42px] sm:min-h-0 text-sm sm:text-xs font-medium text-center sm:text-right whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                    active
                      ? 'border-[#0F766E] text-[#0F172A] font-bold'
                      : 'border-transparent text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Search Input */}
          <div className="relative w-full md:w-72 shrink-0">
            <Search className="w-4 h-4 text-[#64748B] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جستجو در سال، فرمول یا مبحث..."
              aria-label="جستجو در سوالات تکراری"
              className="w-full rounded-md border border-[#CBD5E1] bg-white pr-9 pl-3 min-h-[44px] sm:min-h-0 sm:py-2 text-base sm:text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F766E]"
            />
          </div>
        </div>

        {/* Subject Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2.5 border-t border-[#F1F5F9]">
          <button
            type="button"
            onClick={() => setSelectedSubject('all')}
            className={`px-3 py-2 min-h-[40px] sm:min-h-0 sm:py-1.5 text-sm sm:text-xs font-medium whitespace-nowrap shrink-0 rounded-md transition-colors ${
              selectedSubject === 'all'
                ? 'bg-[#F1F5F9] text-[#0F172A] font-semibold'
                : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#F8FAFC]'
            }`}
          >
            همه درس‌ها
          </button>
          {SUBJECTS.map((subj) => {
            const active = selectedSubject === subj.id;
            return (
              <button
                key={subj.id}
                type="button"
                onClick={() => setSelectedSubject(subj.id)}
                className={`px-3 py-2 min-h-[40px] sm:min-h-0 sm:py-1.5 text-sm sm:text-xs font-medium whitespace-nowrap shrink-0 rounded-md transition-colors ${
                  active
                    ? 'bg-[#F1F5F9] text-[#0F172A] font-semibold'
                    : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#F8FAFC]'
                }`}
              >
                {subj.shortName}
              </button>
            );
          })}
        </div>
      </section>

      {/* Results Count */}
      <div className="flex items-center justify-between text-sm sm:text-xs text-[#64748B]">
        <span className="tabular-nums">
          نمایش {toPersianDigits(filtered.length)} گروه از {toPersianDigits(stats.totalGroups)} گروه
        </span>
        {(selectedMatch !== 'all' || selectedSubject !== 'all' || query.trim() !== '') && (
          <button
            type="button"
            onClick={() => {
              setSelectedMatch('all');
              setSelectedSubject('all');
              setQuery('');
            }}
            className="text-[#0F766E] font-semibold hover:underline min-h-[36px] sm:min-h-0"
          >
            پاک کردن فیلترها
          </button>
        )}
      </div>

      {/* Repeated Question Groups */}
      {filtered.length === 0 ? (
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-8 text-center text-[15px] sm:text-sm text-[#64748B]">
          موردی با این فیلتر پیدا نشد. عبارت جستجو یا درس را تغییر دهید.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((group) => {
            const subj = SUBJECT_MAP[group.subject];
            const meta = MATCH_TYPE_META[group.matchType];

            return (
              <article
                key={group.id}
                className="rounded-lg border border-[#E2E8F0] bg-white p-4 sm:p-5 space-y-4"
              >
                {/* Card Top Meta */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 pb-3 border-b border-[#E2E8F0]">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm sm:text-xs">
                      <span className="font-semibold" style={{color: subj.color}}>
                        {subj.shortName}
                      </span>
                      <span className={`font-semibold ${meta.colorClass}`}>
                        {meta.label}
                      </span>
                      {group.sameQuestionNumber && (
                        <span className="text-[#475569]">
                          شماره سوال ثابت
                        </span>
                      )}
                    </div>
                    <h2 className="text-[17px] sm:text-base font-bold text-[#0F172A] leading-7">
                      <RichText text={group.title} />
                    </h2>
                    <p className="text-sm sm:text-xs text-[#64748B] leading-7 sm:leading-6">
                      <RichText text={group.shortComparison} />
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5 shrink-0">
                    {group.occurrences.map((occ) => (
                      <span
                        key={`${group.id}-tag-${occ.year}-${occ.questionNumber}`}
                        className="text-xs font-semibold text-[#0F172A] bg-[#F1F5F9] px-2.5 py-1 rounded-sm tabular-nums whitespace-nowrap"
                      >
                        {toPersianDigits(occ.year)} س{toPersianDigits(occ.questionNumber)}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Formula strip (optional) */}
                {group.formula && (
                  <div
                    dir="ltr"
                    className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-md px-3 py-2.5 sm:px-4 overflow-x-auto text-center text-[15px] sm:text-base"
                  >
                    <MathExpr
                      expr={group.formula.replace(/^\$|\$$/g, '')}
                      display
                    />
                  </div>
                )}

                {/* Occurrences Comparison Rows (Hairline Divided) */}
                <div className="divide-y divide-[#F1F5F9]">
                  {group.occurrences.map((occ) => {
                    const booklet = bookletByYear.get(occ.year);
                    return (
                      <div
                        key={`${group.id}-${occ.year}-${occ.questionNumber}`}
                        className="py-3.5 sm:py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 sm:gap-3"
                      >
                        <div className="space-y-1.5 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm sm:text-xs">
                            <span className="font-bold text-[#0F172A] tabular-nums">
                              کنکور {toPersianDigits(occ.year)}، سوال {toPersianDigits(occ.questionNumber)}
                            </span>
                            {occ.verifiedAnswer && (
                              <span className="font-semibold text-[#15803D]">
                                پاسخ: <RichText text={occ.verifiedAnswer} />
                              </span>
                            )}
                            {!occ.verifiedAnswer && occ.officialOption !== undefined && (
                              <span className="font-semibold text-[#15803D] tabular-nums">
                                کلید رسمی: گزینه {toPersianDigits(occ.officialOption)}
                              </span>
                            )}
                          </div>
                          <p
                            dir={occ.excerptLtr ? 'ltr' : 'rtl'}
                            className={`text-[15px] sm:text-[13px] leading-7 sm:leading-6 text-[#334155] ${
                              occ.excerptLtr ? 'text-left font-mono' : 'text-right'
                            }`}
                          >
                            <RichText text={occ.excerpt} />
                          </p>
                          {occ.note && (
                            <p
                              dir={occ.excerptLtr ? 'ltr' : 'rtl'}
                              className={`text-[13px] sm:text-xs leading-6 sm:leading-5 text-[#64748B] ${
                                occ.excerptLtr ? 'text-left' : 'text-right'
                              }`}
                            >
                              <RichText text={occ.note} />
                            </p>
                          )}
                        </div>

                        {booklet && (
                          <a
                            href={booklet.bookletFile}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 self-start min-h-[40px] sm:min-h-0 px-3 sm:px-0 rounded-md border border-[#CBD5E1] sm:border-0 text-sm sm:text-xs font-semibold sm:font-medium text-[#0F766E] hover:underline whitespace-nowrap shrink-0 mt-0.5"
                          >
                            دفترچه {toPersianDigits(occ.year)}
                            <ExternalLink className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Takeaway */}
                <div className="pt-3 border-t border-[#E2E8F0] text-sm sm:text-xs leading-7 sm:leading-6 text-[#0F172A]">
                  <span className="font-bold text-[#0F766E] ml-1.5">نکته کنکوری:</span>
                  <RichText text={group.takeaway} />
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Honest Methodology Note */}
      <footer className="rounded-lg border border-[#E2E8F0] bg-white px-4 py-3.5 text-sm sm:text-xs leading-7 sm:leading-6 text-[#475569]">
        تمام موارد بخش «تکرار عیناً» و «تقریباً عیناً» مستقیماً از روی ۱۲ دفترچه PDF پیوست‌شده (۱۳۹۴ تا ۱۴۰۵) استخراج شده‌اند و لینک دفترچه هر سال مستقیماً به فایل اصلی همان آزمون باز می‌شود.
      </footer>
    </div>
  );
}
