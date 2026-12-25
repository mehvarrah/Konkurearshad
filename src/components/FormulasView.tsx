import {useCallback, useEffect, useMemo, useState} from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  HelpCircle,
  Layers,
  Play,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react';
import {SUBJECT_MAP} from '../data/examArchive';
import {FORMULA_IMPORTANCE_META, KONKOOR_FORMULAS} from '../data/formulas';
import {
  buildMemorizationDeck,
  computeFormulaStats,
  filterFormulas,
  formatNextReviewLabel,
  getFormulaStatus,
  LEITNER_INTERVAL_DAYS,
  type FormulaDeckScope,
  type FormulaImportanceFilter,
  type FormulaStatusFilter,
  type FormulaSubjectFilter,
} from '../utils/formulaEngine';
import {toPersianDigits} from '../utils/scoring';
import {MathExpr, RichText} from './RichText';
import type {FormulaMemoryState, FormulaRating, SubjectId} from '../types/exam';

interface FormulasViewProps {
  formulaProgress: Record<string, FormulaMemoryState>;
  onReviewFormula: (formulaId: string, rating: FormulaRating) => void;
  onResetFormulaProgress: () => void;
  onStartQuiz: (subject: SubjectId, subtopicId?: string) => void;
}

const FORMULA_SUBJECTS: Array<Exclude<SubjectId, 'english'>> = [
  'math',
  'solids',
  'geotech',
  'fluids',
  'design',
];

const STATUS_LABELS: Record<'new' | 'due' | 'learning' | 'mastered', {label: string; color: string}> = {
  new: {label: 'جدید', color: '#64748B'},
  due: {label: 'نیاز به مرور', color: '#B91C1C'},
  learning: {label: 'در حال تثبیت', color: '#B45309'},
  mastered: {label: 'حفظ‌شده', color: '#15803D'},
};

const RATING_OPTIONS: Array<{
  rating: FormulaRating;
  label: string;
  sub: string;
  bg: string;
  border: string;
  text: string;
}> = [
  {
    rating: 'again',
    label: 'فراموش کردم',
    sub: 'مرور فوری',
    bg: 'bg-[#FEF2F2] hover:bg-[#FEE2E2]',
    border: 'border-[#FECACA]',
    text: 'text-[#B91C1C]',
  },
  {
    rating: 'hard',
    label: 'سخت بود',
    sub: 'تثبیت نزدیک',
    bg: 'bg-[#FFFBEB] hover:bg-[#FEF3C7]',
    border: 'border-[#FDE68A]',
    text: 'text-[#B45309]',
  },
  {
    rating: 'good',
    label: 'یادم بود',
    sub: 'جعبه بعدی',
    bg: 'bg-[#F0FDFA] hover:bg-[#CCFBF1]',
    border: 'border-[#99F6E4]',
    text: 'text-[#0F766E]',
  },
  {
    rating: 'easy',
    label: 'خیلی ساده!',
    sub: 'پرش ۲ جعبه',
    bg: 'bg-[#F0FDF4] hover:bg-[#DCFCE7]',
    border: 'border-[#BBF7D0]',
    text: 'text-[#15803D]',
  },
];

export function FormulasView({
  formulaProgress,
  onReviewFormula,
  onResetFormulaProgress,
  onStartQuiz,
}: FormulasViewProps) {
  const [mode, setMode] = useState<'library' | 'flashcards'>('library');

  // Library filters
  const [selectedImportance, setSelectedImportance] = useState<FormulaImportanceFilter>('all');
  const [selectedSubject, setSelectedSubject] = useState<FormulaSubjectFilter>('all');
  const [selectedStatus, setSelectedStatus] = useState<FormulaStatusFilter>('all');
  const [query, setQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() => ({
    [KONKOOR_FORMULAS[0].id]: true,
  }));

  // Flashcard state
  const [deckScope, setDeckScope] = useState<FormulaDeckScope>('due');
  const [deckSubject, setDeckSubject] = useState<FormulaSubjectFilter>('math');
  const [deckIds, setDeckIds] = useState<string[]>([]);
  const [deckIndex, setDeckIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [sessionReviewed, setSessionReviewed] = useState(0);
  const [confirmReset, setConfirmReset] = useState(false);

  const now = Date.now();
  const stats = useMemo(
    () => computeFormulaStats(KONKOOR_FORMULAS, formulaProgress, now),
    [formulaProgress, now],
  );

  const filtered = useMemo(
    () =>
      filterFormulas(
        KONKOOR_FORMULAS,
        {
          subject: selectedSubject,
          importance: selectedImportance,
          status: selectedStatus,
          query,
        },
        formulaProgress,
        now,
      ),
    [selectedSubject, selectedImportance, selectedStatus, query, formulaProgress, now],
  );

  const startDeck = useCallback(
    (scope: FormulaDeckScope, subject: FormulaSubjectFilter = deckSubject) => {
      const built = buildMemorizationDeck(KONKOOR_FORMULAS, formulaProgress, scope, subject, Date.now());
      setDeckScope(scope);
      setDeckSubject(subject);
      setDeckIds(built.map((item) => item.id));
      setDeckIndex(0);
      setRevealed(false);
      setShowHint(false);
      setSessionReviewed(0);
    },
    [deckSubject, formulaProgress],
  );

  const handleEnterFlashcards = useCallback(() => {
    setMode('flashcards');
    const built = buildMemorizationDeck(KONKOOR_FORMULAS, formulaProgress, deckScope, deckSubject, Date.now());
    setDeckIds(built.map((item) => item.id));
    setDeckIndex(0);
    setRevealed(false);
    setShowHint(false);
    setSessionReviewed(0);
  }, [deckScope, deckSubject, formulaProgress]);

  const activeCard = useMemo(() => {
    if (deckIndex >= deckIds.length) return null;
    return KONKOOR_FORMULAS.find((f) => f.id === deckIds[deckIndex]) ?? null;
  }, [deckIds, deckIndex]);

  const handleRateCard = useCallback(
    (rating: FormulaRating) => {
      if (!activeCard) return;
      onReviewFormula(activeCard.id, rating);
      setSessionReviewed((c) => c + 1);
      setRevealed(false);
      setShowHint(false);
      setDeckIndex((idx) => idx + 1);
    },
    [activeCard, onReviewFormula],
  );

  // Keyboard shortcuts for fast desktop memorization
  useEffect(() => {
    if (mode !== 'flashcards' || !activeCard) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (!revealed && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        setRevealed(true);
      } else if (revealed) {
        if (e.key === '1') handleRateCard('again');
        else if (e.key === '2') handleRateCard('hard');
        else if (e.key === '3') handleRateCard('good');
        else if (e.key === '4') handleRateCard('easy');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, activeCard, revealed, handleRateCard]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({...prev, [id]: !prev[id]}));
  };

  const resetFilters = () => {
    setSelectedImportance('all');
    setSelectedSubject('all');
    setSelectedStatus('all');
    setQuery('');
  };

  const masteredPct = stats.total > 0 ? Math.round((stats.masteredCount / stats.total) * 100) : 0;

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-[26px] font-bold text-[#0F172A] leading-8 sm:leading-9">
            فرمول‌نامه و سیستم حفظ هوشمند
          </h1>
          <p className="text-sm leading-6 text-[#475569]">
            {toPersianDigits(stats.total)} فرمول کنکور ارشد عمران (۱۳۹۴ تا ۱۴۰۵) با دسته‌بندی اهمیت، توضیح ساده پارامترها و جعبه لایتنر.
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 sm:inline-flex rounded-lg border border-[#E2E8F0] bg-white p-1 shrink-0 gap-1">
          <button
            type="button"
            onClick={() => setMode('library')}
            className={`inline-flex items-center justify-center gap-2 rounded-md px-4 min-h-[42px] sm:min-h-0 sm:py-2 text-sm sm:text-xs font-semibold transition-colors whitespace-nowrap ${
              mode === 'library'
                ? 'bg-[#0F766E] text-white'
                : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
            }`}
          >
            <BookOpen className="w-4 h-4 shrink-0" />
            آموزش و کتابخانه
          </button>
          <button
            type="button"
            onClick={handleEnterFlashcards}
            className={`inline-flex items-center justify-center gap-2 rounded-md px-4 min-h-[42px] sm:min-h-0 sm:py-2 text-sm sm:text-xs font-semibold transition-colors whitespace-nowrap ${
              mode === 'flashcards'
                ? 'bg-[#0F766E] text-white'
                : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
            }`}
          >
            <Layers className="w-4 h-4 shrink-0" />
            حفظ (لایتنر)
            {stats.dueCount > 0 && (
              <span
                className={`tabular-nums text-[11px] font-bold ${
                  mode === 'flashcards' ? 'text-[#CCFBF1]' : 'text-[#B91C1C]'
                }`}
              >
                {toPersianDigits(stats.dueCount)}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Uniform 1px Hairline KPI Strip (Library mode; Flashcard mode uses the 6-box Leitner strip) */}
      {mode === 'library' && (
        <section className="rounded-lg border border-[#E2E8F0] bg-[#E2E8F0] overflow-hidden grid grid-cols-2 lg:grid-cols-4 gap-px">
          <div className="bg-white px-3.5 py-2.5 sm:p-4">
            <div className="text-xs text-[#64748B]">کل فرمول‌ها</div>
            <div className="text-lg font-bold text-[#0F172A] tabular-nums mt-0.5">
              {toPersianDigits(stats.total)} فرمول
            </div>
          </div>
          <div className="bg-white px-3.5 py-2.5 sm:p-4">
            <div className="text-xs text-[#64748B]">طلایی / فوق‌مهم</div>
            <div className="text-lg font-bold text-[#B45309] tabular-nums mt-0.5">
              {toPersianDigits(stats.criticalCount)} مورد
            </div>
          </div>
          <div className="bg-white px-3.5 py-2.5 sm:p-4">
            <div className="text-xs text-[#64748B]">نیاز به مرور امروز</div>
            <div
              className={`text-lg font-bold tabular-nums mt-0.5 ${
                stats.dueCount > 0 ? 'text-[#B91C1C]' : 'text-[#0F172A]'
              }`}
            >
              {toPersianDigits(stats.dueCount)} مورد
            </div>
          </div>
          <div className="bg-white px-3.5 py-2.5 sm:p-4">
            <div className="text-xs text-[#64748B]">حفظ‌شده (جعبه ۴ و ۵)</div>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-lg font-bold text-[#15803D] tabular-nums">
                {toPersianDigits(masteredPct)}٪
              </span>
              <span className="text-xs text-[#64748B] tabular-nums">
                ({toPersianDigits(stats.masteredCount)}/{toPersianDigits(stats.total)})
              </span>
            </div>
          </div>
        </section>
      )}

      {/* ===================== MODE 1: LIBRARY & LEARN ===================== */}
      {mode === 'library' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <section className="rounded-lg border border-[#E2E8F0] bg-white p-3.5 sm:p-4 space-y-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
              {/* Importance Tabs (balanced 2x2 on mobile) */}
              <div
                role="tablist"
                aria-label="فیلتر اهمیت فرمول"
                className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-x-1 gap-y-1 border-b border-[#E2E8F0] md:border-b-0 pb-1.5 md:pb-0"
              >
                {(
                  [
                    {id: 'all', label: `همه (${toPersianDigits(stats.total)})`},
                    {id: 'critical', label: `طلایی (${toPersianDigits(stats.criticalCount)})`},
                    {id: 'high', label: `مهم (${toPersianDigits(stats.highCount)})`},
                    {id: 'medium', label: `مکمل (${toPersianDigits(stats.mediumCount)})`},
                  ] as Array<{id: FormulaImportanceFilter; label: string}>
                ).map((tab) => {
                  const active = selectedImportance === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedImportance(tab.id)}
                      className={`px-3 py-2 min-h-[42px] sm:min-h-0 text-sm sm:text-xs font-medium text-center sm:text-right whitespace-nowrap border-b-2 transition-colors ${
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

              {/* Search */}
              <div className="relative w-full md:w-72 shrink-0">
                <Search className="w-4 h-4 text-[#64748B] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="جستجو در نام، پارامتر یا مبحث..."
                  aria-label="جستجو در فرمول‌ها"
                  className="w-full rounded-md border border-[#CBD5E1] bg-white pr-9 pl-3 min-h-[44px] sm:min-h-0 sm:py-2 text-base sm:text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F766E]"
                />
              </div>
            </div>

            {/* Subject Pills + Status Filter */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2.5 border-t border-[#F1F5F9]">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedSubject('all')}
                  className={`px-3 py-2 min-h-[40px] sm:min-h-0 sm:py-1.5 text-sm sm:text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    selectedSubject === 'all'
                      ? 'bg-[#F1F5F9] text-[#0F172A] font-semibold'
                      : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#F8FAFC]'
                  }`}
                >
                  همه دروس
                </button>
                {FORMULA_SUBJECTS.map((subId) => {
                  const meta = SUBJECT_MAP[subId];
                  const active = selectedSubject === subId;
                  return (
                    <button
                      key={subId}
                      type="button"
                      onClick={() => setSelectedSubject(subId)}
                      className={`px-3 py-2 min-h-[40px] sm:min-h-0 sm:py-1.5 text-sm sm:text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#F1F5F9] text-[#0F172A] font-semibold'
                          : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      <span
                        className="inline-block w-2 h-2 rounded-full ml-1.5 align-middle"
                        style={{backgroundColor: meta.color}}
                      />
                      {meta.shortName}
                    </button>
                  );
                })}
              </div>

              <select
                aria-label="فیلتر وضعیت یادگیری"
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value as FormulaStatusFilter)}
                className="rounded-md border border-[#CBD5E1] bg-white px-3 min-h-[44px] sm:min-h-0 sm:py-1.5 text-base sm:text-xs text-[#0F172A] shrink-0 focus:outline-none focus:border-[#0F766E]"
              >
                <option value="all">همه وضعیت‌ها</option>
                <option value="due">نیاز به مرور امروز ({toPersianDigits(stats.dueCount)})</option>
                <option value="new">جدید ({toPersianDigits(stats.newCount)})</option>
                <option value="learning">در حال تثبیت ({toPersianDigits(stats.learningCount)})</option>
                <option value="mastered">حفظ‌شده ({toPersianDigits(stats.masteredCount)})</option>
              </select>
            </div>
          </section>

          {/* Count + Quick CTA */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm sm:text-xs text-[#64748B]">
            <span className="tabular-nums">
              نمایش {toPersianDigits(filtered.length)} فرمول از {toPersianDigits(stats.total)}
            </span>
            <div className="flex items-center gap-3">
              {(selectedImportance !== 'all' ||
                selectedSubject !== 'all' ||
                selectedStatus !== 'all' ||
                query.trim() !== '') && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-[#0F766E] font-semibold hover:underline"
                >
                  پاک کردن فیلترها
                </button>
              )}
              <button
                type="button"
                onClick={handleEnterFlashcards}
                className="inline-flex items-center gap-1.5 text-[#0F766E] font-semibold hover:underline"
              >
                <Sparkles className="w-3.5 h-3.5" />
                شروع فلش‌کارت
              </button>
            </div>
          </div>

          {/* Empty State */}
          {filtered.length === 0 ? (
            <div className="rounded-lg border border-[#E2E8F0] bg-white p-8 text-center space-y-3">
              <p className="text-[15px] text-[#475569]">فرمولی با این فیلترها پیدا نشد.</p>
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-md bg-[#0F766E] px-4 py-2 min-h-[42px] text-sm font-semibold text-white hover:bg-[#115E59]"
              >
                نمایش همه فرمول‌ها
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {filtered.map((item) => {
                const subj = SUBJECT_MAP[item.subject];
                const imp = FORMULA_IMPORTANCE_META[item.importance];
                const state = formulaProgress[item.id];
                const statusKey = getFormulaStatus(state, now);
                const statusMeta = STATUS_LABELS[statusKey];
                const isExpanded = Boolean(expandedIds[item.id]);

                return (
                  <article
                    key={item.id}
                    className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden"
                  >
                    <div className="p-4 sm:p-5 space-y-3.5">
                      {/* Meta Line */}
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold" style={{color: subj.color}}>
                            {subj.shortName}
                          </span>
                          <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                          <span className="text-[#64748B]">{item.category}</span>
                          <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                          <span className="font-bold" style={{color: imp.color}}>
                            {imp.shortLabel}
                          </span>
                        </div>
                        <div className="flex items-center gap-2.5 tabular-nums">
                          <span className="text-[#64748B]">
                            {toPersianDigits(item.seenYears.length)} سال
                          </span>
                          <span className="font-semibold" style={{color: statusMeta.color}}>
                            {state?.box ? `جعبه ${toPersianDigits(state.box)} · ` : ''}
                            {statusMeta.label}
                          </span>
                        </div>
                      </div>

                      {/* Title */}
                      <h2 className="text-[17px] sm:text-base font-bold text-[#0F172A] leading-7">
                        <RichText text={item.title} />
                      </h2>

                      {/* Display KaTeX Formula Box */}
                      <div
                        dir="ltr"
                        className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 sm:px-3 py-3.5 overflow-x-auto text-[12.5px] sm:text-base"
                      >
                        <MathExpr expr={item.latex} display />
                      </div>

                      {/* Simple intuition teaser */}
                      <p className="text-[15px] sm:text-sm leading-7 text-[#334155]">
                        <RichText text={item.eli5} />
                      </p>

                      {/* Action Footer */}
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => toggleExpand(item.id)}
                          aria-expanded={isExpanded}
                          className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-3.5 min-h-[42px] sm:min-h-0 sm:py-1.5 text-sm sm:text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
                        >
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4 text-[#64748B]" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-[#64748B]" />
                          )}
                          {isExpanded ? 'بستن جزئیات' : 'پارامترها و روش حفظ'}
                        </button>

                        <button
                          type="button"
                          onClick={() => onStartQuiz(item.subject, item.subtopicId)}
                          className="inline-flex items-center gap-1.5 text-sm sm:text-xs font-semibold text-[#0F766E] hover:underline min-h-[40px] sm:min-h-0"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          تمرین تست
                        </button>
                      </div>
                    </div>

                    {/* Expanded Learning & Memorization Panel */}
                    {isExpanded && (
                      <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:p-5 space-y-4">
                        {/* Parameter Breakdown */}
                        <div className="space-y-2.5">
                          <h3 className="text-sm font-bold text-[#0F172A]">
                            توضیح ساده پارامترهای فرمول
                          </h3>
                          <div className="rounded-md border border-[#E2E8F0] bg-white divide-y divide-[#F1F5F9]">
                            {item.parameters.map((p, idx) => (
                              <div
                                key={`${item.id}-p-${idx}`}
                                className="p-3 sm:px-4 sm:py-2.5 flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-4"
                              >
                                <div className="flex items-center justify-between sm:justify-start gap-2.5 sm:w-44 shrink-0">
                                  <span
                                    dir="ltr"
                                    className="rounded bg-[#F1F5F9] px-2 py-0.5 text-sm text-[#0F172A] font-semibold"
                                  >
                                    <MathExpr expr={p.symbol} />
                                  </span>
                                  {p.unit && (
                                    <span dir="ltr" className="font-mono text-xs text-[#64748B]">
                                      {p.unit}
                                    </span>
                                  )}
                                </div>
                                <div className="text-sm leading-6 text-[#334155] flex-1">
                                  <strong className="text-[#0F172A] font-semibold">{p.name}:</strong>{' '}
                                  <RichText text={p.plainMeaning} />
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Memory Hook & Trap */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div className="rounded-md border border-[#CCFBF1] bg-[#F0FDFA] p-3.5 space-y-1">
                            <div className="text-xs font-bold text-[#0F766E]">رمز حفظ کردن (۲ ثانیه‌ای)</div>
                            <p className="text-sm leading-7 text-[#134E4A]">
                              <RichText text={item.memoryHook} />
                            </p>
                          </div>
                          <div className="rounded-md border border-[#FDE68A] bg-[#FFFBEB] p-3.5 space-y-1">
                            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#B45309]">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              تله طراح
                            </div>
                            <p className="text-sm leading-7 text-[#78350F]">
                              <RichText text={item.trap} />
                            </p>
                          </div>
                        </div>

                        {/* Quick Worked Example */}
                        {item.quickExample && (
                          <div className="rounded-md border border-[#E2E8F0] bg-white p-3.5 space-y-1">
                            <div className="text-xs font-bold text-[#475569]">مثال سریع کنکوری</div>
                            <p className="text-sm leading-7 text-[#0F172A]">
                              <RichText text={item.quickExample} />
                            </p>
                          </div>
                        )}

                        {/* Years Seen */}
                        <div className="text-xs text-[#64748B] flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-[#475569]">سال‌های دیده‌شده:</span>
                          <span className="tabular-nums leading-6">
                            {item.seenYears.map((y) => toPersianDigits(y)).join('، ')}
                          </span>
                        </div>

                        {/* Inline Leitner Rating */}
                        <div className="pt-2 border-t border-[#E2E8F0] space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
                            <span className="font-semibold">چقدر این فرمول رو حفظی؟</span>
                            {state && (
                              <span className="tabular-nums text-[#64748B]">
                                مرور بعدی: {toPersianDigits(formatNextReviewLabel(state, now))}
                              </span>
                            )}
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {RATING_OPTIONS.map((opt) => (
                              <button
                                key={opt.rating}
                                type="button"
                                onClick={() => onReviewFormula(item.id, opt.rating)}
                                className={`rounded-md border px-2.5 py-2 min-h-[44px] text-center transition-colors ${opt.bg} ${opt.border} ${opt.text}`}
                              >
                                <div className="text-sm sm:text-xs font-bold">{opt.label}</div>
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ===================== MODE 2: LEITNER FLASHCARD TRAINER ===================== */}
      {mode === 'flashcards' && (
        <div className="space-y-4">
          {/* Compact 5-Box Leitner Progress Bar */}
          <section className="rounded-lg border border-[#E2E8F0] bg-white p-3.5 sm:p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#0F172A]">
                جعبه لایتنر فرمول‌ها <span className="font-normal text-[#64748B]">(تکرار هوشمند)</span>
              </h2>
              {Object.keys(formulaProgress).length > 0 && !confirmReset && (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="text-xs font-semibold text-[#64748B] hover:text-[#B91C1C] transition-colors"
                >
                  ریست پیشرفت
                </button>
              )}
              {confirmReset && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-[#B91C1C] font-semibold">مطمئنی؟</span>
                  <button
                    type="button"
                    onClick={() => {
                      onResetFormulaProgress();
                      setConfirmReset(false);
                      setDeckIndex(0);
                      setRevealed(false);
                      setSessionReviewed(0);
                    }}
                    className="rounded bg-[#B91C1C] text-white px-2.5 py-1 font-semibold"
                  >
                    بله، پاک کن
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded border border-[#CBD5E1] px-2.5 py-1 text-[#475569]"
                  >
                    انصراف
                  </button>
                </div>
              )}
            </div>

            <div className="rounded-md border border-[#E2E8F0] bg-[#E2E8F0] overflow-hidden grid grid-cols-3 sm:grid-cols-6 gap-px">
              {[
                {idx: 0, label: 'جدید', sub: 'شروع نشده', color: '#475569'},
                {idx: 1, label: 'جعبه ۱', sub: 'امروز', color: '#B91C1C'},
                {idx: 2, label: 'جعبه ۲', sub: `${toPersianDigits(LEITNER_INTERVAL_DAYS[2])} روز`, color: '#D97706'},
                {idx: 3, label: 'جعبه ۳', sub: `${toPersianDigits(LEITNER_INTERVAL_DAYS[3])} روز`, color: '#B45309'},
                {idx: 4, label: 'جعبه ۴', sub: `${toPersianDigits(LEITNER_INTERVAL_DAYS[4])} روز`, color: '#0F766E'},
                {idx: 5, label: 'جعبه ۵', sub: `${toPersianDigits(LEITNER_INTERVAL_DAYS[5])} روز`, color: '#15803D'},
              ].map((b) => {
                const count = stats.boxCounts[b.idx];
                return (
                  <div
                    key={b.idx}
                    className="bg-white px-2 py-2 sm:py-2.5 text-center"
                    style={count > 0 ? {boxShadow: `inset 0 2px 0 0 ${b.color}`} : undefined}
                  >
                    <div className="text-[11px] font-semibold text-[#64748B]">{b.label}</div>
                    <div
                      className="text-lg font-bold tabular-nums leading-7"
                      style={{color: count > 0 ? b.color : '#94A3B8'}}
                    >
                      {toPersianDigits(count)} <span className="text-[11px] font-normal">عدد</span>
                    </div>
                    <div className="text-[11px] text-[#94A3B8]">{b.sub}</div>
                  </div>
                );
              })}
            </div>

            {/* Deck Scope Picker */}
            <div className="pt-2 border-t border-[#F1F5F9] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex flex-nowrap overflow-x-auto pb-1 sm:pb-0 sm:flex-wrap gap-1.5">
                {(
                  [
                    {id: 'due', label: 'اولویت‌دار'},
                    {id: 'critical', label: 'فقط طلایی‌ها'},
                    {id: 'new', label: 'فرمول‌های جدید'},
                    {id: 'subject', label: 'یک درس خاص'},
                    {id: 'all', label: 'همه'},
                  ] as Array<{id: FormulaDeckScope; label: string}>
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => startDeck(s.id, deckSubject)}
                    className={`px-3 py-1.5 min-h-[38px] sm:min-h-0 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      deckScope === s.id
                        ? 'bg-[#0F766E] text-white font-semibold'
                        : 'bg-[#F1F5F9] text-[#475569] hover:text-[#0F172A]'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              {deckScope === 'subject' && (
                <select
                  aria-label="انتخاب درس برای فلش‌کارت"
                  value={deckSubject}
                  onChange={(e) => startDeck('subject', e.target.value as FormulaSubjectFilter)}
                  className="rounded-md border border-[#CBD5E1] bg-white px-3 min-h-[40px] sm:min-h-0 sm:py-1.5 text-sm sm:text-xs text-[#0F172A]"
                >
                  {FORMULA_SUBJECTS.map((id) => (
                    <option key={id} value={id}>
                      {SUBJECT_MAP[id].name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </section>

          {/* Active Flashcard OR Completion Screen */}
          {activeCard ? (
            <section className="rounded-lg border border-[#E2E8F0] bg-white p-4 sm:p-6 space-y-4 max-w-3xl mx-auto">
              {/* Progress Bar */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm sm:text-xs text-[#64748B] tabular-nums">
                  <span>
                    کارت {toPersianDigits(deckIndex + 1)} از {toPersianDigits(deckIds.length)}
                  </span>
                  <span>مرورشده در این نشست: {toPersianDigits(sessionReviewed)}</span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#F1F5F9] overflow-hidden">
                  <div
                    className="h-full bg-[#0F766E] transition-all"
                    style={{
                      width: `${Math.min(100, Math.round((deckIndex / Math.max(1, deckIds.length)) * 100))}%`,
                    }}
                  />
                </div>
              </div>

              {/* Card Meta */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
                <div className="flex items-center gap-2">
                  <span
                    className="font-semibold"
                    style={{color: SUBJECT_MAP[activeCard.subject].color}}
                  >
                    {SUBJECT_MAP[activeCard.subject].shortName}
                  </span>
                  <span className="text-[#CBD5E1]">·</span>
                  <span className="text-[#64748B]">{activeCard.category}</span>
                  <span className="text-[#CBD5E1]">·</span>
                  <span
                    className="font-bold"
                    style={{color: FORMULA_IMPORTANCE_META[activeCard.importance].color}}
                  >
                    {FORMULA_IMPORTANCE_META[activeCard.importance].shortLabel}
                  </span>
                </div>
                <span className="text-[#64748B] tabular-nums">
                  تکرار در {toPersianDigits(activeCard.seenYears.length)} سال
                </span>
              </div>

              {/* Question Prompt */}
              <div className="space-y-2.5 text-center sm:text-right py-2">
                <div className="text-xs font-semibold text-[#0F766E]">
                  سعی کن قبل از باز کردن جواب، فرمول را در ذهنت بسازی:
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-[#0F172A] leading-9">
                  <RichText text={activeCard.title} />
                </h3>
                <p className="text-[15px] leading-7 text-[#475569]">
                  <RichText text={activeCard.eli5} />
                </p>
              </div>

              {/* Optional Hint Before Reveal */}
              {!revealed && (
                <div className="space-y-3">
                  {showHint && (
                    <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-2">
                      <div className="text-xs font-bold text-[#475569]">
                        راهنما: پارامترهایی که در این فرمول هستند
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {activeCard.parameters.map((p, idx) => (
                          <span
                            key={`hint-${idx}`}
                            className="inline-flex items-center gap-1.5 rounded border border-[#E2E8F0] bg-white px-2.5 py-1 text-sm text-[#0F172A]"
                          >
                            <span dir="ltr"><MathExpr expr={p.symbol} /></span>
                            <span className="text-xs text-[#64748B]">({p.name})</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setRevealed(true)}
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-md bg-[#0F766E] px-5 min-h-[50px] text-base font-semibold text-white hover:bg-[#115E59] transition-colors"
                    >
                      <Eye className="w-5 h-5" />
                      نمایش فرمول و پاسخ
                    </button>
                    {!showHint && (
                      <button
                        type="button"
                        onClick={() => setShowHint(true)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-4 min-h-[48px] text-sm font-semibold text-[#475569] hover:bg-[#F8FAFC] transition-colors"
                      >
                        <HelpCircle className="w-4 h-4" />
                        راهنمای پارامترها
                      </button>
                    )}
                  </div>
                  <p className="hidden sm:block text-center text-xs text-[#94A3B8]">
                    میانبر صفحه‌کلید: کلید Space برای نمایش پاسخ، کلیدهای ۱ تا ۴ برای امتیازدهی
                  </p>
                </div>
              )}

              {/* Revealed Answer + Leitner Rating Buttons */}
              {revealed && (
                <div className="space-y-4 pt-3 border-t border-[#E2E8F0]">
                  <div
                    dir="ltr"
                    className="rounded-md border border-[#0F766E]/30 bg-[#F0FDFA] px-2.5 sm:px-4 py-4 sm:py-5 overflow-x-auto text-[12.5px] sm:text-lg"
                  >
                    <MathExpr expr={activeCard.latex} display />
                  </div>

                  {/* Parameter list */}
                  <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] divide-y divide-[#E2E8F0]">
                    {activeCard.parameters.map((p, idx) => (
                      <div
                        key={`rev-p-${idx}`}
                        className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3 text-sm"
                      >
                        <span dir="ltr" className="font-semibold text-[#0F172A] sm:w-36 shrink-0">
                          <MathExpr expr={p.symbol} />
                        </span>
                        <span className="text-[#334155]">
                          <strong className="text-[#0F172A]">{p.name}:</strong>{' '}
                          <RichText text={p.plainMeaning} />
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    <div className="rounded-md border border-[#CCFBF1] bg-[#F0FDFA] p-3">
                      <div className="text-xs font-bold text-[#0F766E] mb-1">رمز حفظ کردن</div>
                      <RichText text={activeCard.memoryHook} />
                    </div>
                    <div className="rounded-md border border-[#FDE68A] bg-[#FFFBEB] p-3">
                      <div className="text-xs font-bold text-[#B45309] mb-1">تله طراح</div>
                      <RichText text={activeCard.trap} />
                    </div>
                  </div>

                  {activeCard.quickExample && (
                    <div className="rounded-md border border-[#E2E8F0] bg-white p-3 text-sm">
                      <div className="text-xs font-bold text-[#475569] mb-1">مثال سریع</div>
                      <RichText text={activeCard.quickExample} />
                    </div>
                  )}

                  {/* Rating Buttons */}
                  <div className="space-y-2 pt-2">
                    <div className="text-sm font-bold text-[#0F172A] text-center sm:text-right">
                      چقدر راحت یادت آمد؟
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {RATING_OPTIONS.map((opt, idx) => (
                        <button
                          key={opt.rating}
                          type="button"
                          onClick={() => handleRateCard(opt.rating)}
                          className={`rounded-lg border px-3 py-3 min-h-[60px] text-center transition-colors ${opt.bg} ${opt.border} ${opt.text}`}
                        >
                          <div className="text-sm font-bold">{opt.label}</div>
                          <div className="text-xs opacity-85 mt-0.5 tabular-nums">
                            {opt.sub} ({toPersianDigits(idx + 1)})
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </section>
          ) : (
            <section className="rounded-lg border border-[#E2E8F0] bg-white p-8 text-center space-y-4 max-w-xl mx-auto">
              <CheckCircle2 className="w-10 h-10 text-[#15803D] mx-auto" />
              <div className="space-y-1.5">
                <h3 className="text-xl font-bold text-[#0F172A]">عالی! این دسته مرور شد</h3>
                <p className="text-[15px] text-[#475569]">
                  {sessionReviewed > 0
                    ? `در این نشست ${toPersianDigits(sessionReviewed)} فرمول را مرور کردی و زمان مرور بعدی‌شان ثبت شد.`
                    : 'هم‌اکنون فرمول معوقی در این دسته نیست. می‌توانی دسته دیگری انتخاب کنی.'}
                </p>
              </div>
              <div className="flex flex-col sm:flex-row justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => startDeck('critical')}
                  className="inline-flex items-center justify-center gap-2 rounded-md bg-[#0F766E] px-5 min-h-[46px] text-sm font-semibold text-white hover:bg-[#115E59]"
                >
                  <RotateCcw className="w-4 h-4" />
                  مرور دوباره طلایی‌ها
                </button>
                <button
                  type="button"
                  onClick={() => setMode('library')}
                  className="inline-flex items-center justify-center gap-2 rounded-md border border-[#CBD5E1] bg-white px-5 min-h-[46px] text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                >
                  بازگشت به کتابخانه
                </button>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
