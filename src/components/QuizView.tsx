import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  HelpCircle,
  Lightbulb,
  Play,
  RotateCcw,
  Target,
  Timer,
  XCircle,
  Zap,
} from 'lucide-react';
import {SUBJECTS, SUBJECT_MAP} from '../data/examArchive';
import {QUESTION_BANK} from '../data/questionBank';
import {selectQuizSession} from '../utils/adaptiveEngine';
import {calculateKonkoorPercent, formatDurationMMSS, toPersianDigits} from '../utils/scoring';
import {EngineeringDiagram} from './EngineeringDiagram';
import {MathExpr, RichText} from './RichText';
import type {
  AttemptRecord,
  PersistedProgress,
  QuizMode,
  QuizQuestion,
  SubjectId,
} from '../types/exam';

export interface QuizPreset {
  mode: QuizMode;
  subject?: SubjectId | 'all';
  subtopicId?: string | 'all';
  autoStart?: boolean;
  stamp?: number;
}

interface QuizViewProps {
  progress: PersistedProgress;
  preset: QuizPreset | null;
  onRecordAttempt: (attempt: AttemptRecord) => void;
  onToggleBookmark: (questionId: string) => void;
  onClearPreset: () => void;
}

interface SessionAnswer {
  questionId: string;
  selectedOption: 1 | 2 | 3 | 4 | null;
  isCorrect: boolean;
  timeSpentSeconds: number;
}

const MODE_LABELS: Array<{
  id: QuizMode;
  title: string;
  desc: string;
  limit: number;
  icon: typeof Target;
}> = [
  {
    id: 'adaptive',
    title: 'رفع ضعف هوشمند',
    desc: 'سوالات غلط‌زده و مباحث پرتکرار که هنوز بلد نیستی را اول می‌آورد.',
    limit: 8,
    icon: Target,
  },
  {
    id: 'sprint',
    title: 'دور تند پرتکرارها',
    desc: 'سریع‌ترین تست‌های زیر ۱ دقیقه با بیشترین امتیاز در کنکور.',
    limit: 8,
    icon: Zap,
  },
  {
    id: 'simulator',
    title: 'شبیه‌ساز زمان‌دار',
    desc: 'دقیقاً ۲ دقیقه به ازای هر سوال با نمره منفی واقعی کنکور (پاسخ آخر آزمون).',
    limit: 10,
    icon: Timer,
  },
  {
    id: 'custom',
    title: 'انتخاب درس یا سال',
    desc: 'هر درس یا مبحثی که الان می‌خواهی از صفر تمرین کنی.',
    limit: 15,
    icon: Play,
  },
];

export function QuizView({
  progress,
  preset,
  onRecordAttempt,
  onToggleBookmark,
  onClearPreset,
}: QuizViewProps) {
  const [selectedMode, setSelectedMode] = useState<QuizMode>('adaptive');
  const [selectedSubject, setSelectedSubject] = useState<SubjectId | 'all'>('all');
  const [selectedSubtopic, setSelectedSubtopic] = useState<string | 'all'>('all');
  const [sessionQuestions, setSessionQuestions] = useState<QuizQuestion[] | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [sessionAnswers, setSessionAnswers] = useState<Record<string, SessionAnswer>>({});
  const [showHint, setShowHint] = useState(false);
  const [finished, setFinished] = useState(false);
  const [simSecondsLeft, setSimSecondsLeft] = useState(0);
  const [questionElapsed, setQuestionElapsed] = useState(0);
  const questionStartRef = useRef<number>(Date.now());

  const startSession = useCallback(
    (
      mode: QuizMode,
      subject: SubjectId | 'all' = 'all',
      subtopicId: string | 'all' = 'all',
    ) => {
      const limit = MODE_LABELS.find((m) => m.id === mode)?.limit ?? 10;
      const picked = selectQuizSession(QUESTION_BANK, progress, {
        mode,
        subject,
        subtopicId,
        limit,
      });
      if (picked.length === 0) return;
      setSelectedMode(mode);
      setSelectedSubject(subject);
      setSelectedSubtopic(subtopicId);
      setSessionQuestions(picked);
      setCurrentIndex(0);
      setSessionAnswers({});
      setShowHint(false);
      setFinished(false);
      setSimSecondsLeft(picked.length * 120);
      setQuestionElapsed(0);
      questionStartRef.current = Date.now();
    },
    [progress],
  );

  useEffect(() => {
    if (!preset) return;
    if (preset.autoStart) {
      startSession(preset.mode, preset.subject ?? 'all', preset.subtopicId ?? 'all');
    } else {
      setSelectedMode(preset.mode);
      setSelectedSubject(preset.subject ?? 'all');
      setSelectedSubtopic(preset.subtopicId ?? 'all');
    }
    onClearPreset();
  }, [preset, startSession, onClearPreset]);

  useEffect(() => {
    if (!sessionQuestions || finished) return;
    const id = window.setInterval(() => {
      setQuestionElapsed(Math.floor((Date.now() - questionStartRef.current) / 1000));
      if (selectedMode === 'simulator') {
        setSimSecondsLeft((prev) => {
          if (prev <= 1) {
            setFinished(true);
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [sessionQuestions, finished, selectedMode]);

  const currentQuestion = sessionQuestions?.[currentIndex] ?? null;
  const currentAnswer = currentQuestion ? sessionAnswers[currentQuestion.id] : undefined;
  const isRevealed = Boolean(currentAnswer) && selectedMode !== 'simulator';

  const chooseOption = useCallback(
    (option: 1 | 2 | 3 | 4 | null) => {
      if (!currentQuestion || finished) return;
      if (selectedMode !== 'simulator' && sessionAnswers[currentQuestion.id]) return;

      const spent = Math.max(1, Math.floor((Date.now() - questionStartRef.current) / 1000));
      const isCorrect = option !== null && option === currentQuestion.correctOption;

      const ans: SessionAnswer = {
        questionId: currentQuestion.id,
        selectedOption: option,
        isCorrect,
        timeSpentSeconds: spent,
      };
      setSessionAnswers((prev) => ({...prev, [currentQuestion.id]: ans}));

      onRecordAttempt({
        questionId: currentQuestion.id,
        subject: currentQuestion.subject,
        subtopicId: currentQuestion.subtopicId,
        selectedOption: option,
        isCorrect,
        timeSpentSeconds: spent,
        timestamp: Date.now(),
        mode: selectedMode,
      });
    },
    [currentQuestion, finished, selectedMode, sessionAnswers, onRecordAttempt],
  );

  const goToNext = useCallback(() => {
    if (!sessionQuestions) return;
    if (currentIndex + 1 >= sessionQuestions.length) {
      setFinished(true);
      return;
    }
    setCurrentIndex((i) => i + 1);
    setShowHint(false);
    setQuestionElapsed(0);
    questionStartRef.current = Date.now();
  }, [sessionQuestions, currentIndex]);

  useEffect(() => {
    if (!sessionQuestions || finished) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4') {
        chooseOption(Number(e.key) as 1 | 2 | 3 | 4);
      } else if (e.key === 'Enter' && currentAnswer) {
        e.preventDefault();
        goToNext();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sessionQuestions, finished, currentAnswer, chooseOption, goToNext]);

  const availablePoolCount = useMemo(() => {
    return QUESTION_BANK.filter((q) => {
      if (selectedSubject !== 'all' && q.subject !== selectedSubject) return false;
      if (selectedSubtopic !== 'all' && q.subtopicId !== selectedSubtopic) return false;
      return true;
    }).length;
  }, [selectedSubject, selectedSubtopic]);

  // ================= SETUP SCREEN =================
  if (!sessionQuestions) {
    return (
      <div className="space-y-6">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-[26px] font-bold text-[#0F172A] leading-9">
            آزمون هوشمند و رفع ضعف
          </h1>
          <p className="text-[15px] sm:text-sm leading-7 text-[#475569]">
            هر تست بر اساس الگوی پرتکرار کنکور ۱۴۰۴ و ۱۴۰۵ طراحی شده و کنارش راهنمای ساده از صفر و راه‌حل قدم‌به‌قدم دارد.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {MODE_LABELS.map((mode) => {
            const Icon = mode.icon;
            const active = selectedMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => setSelectedMode(mode.id)}
                className={`text-right rounded-lg border p-4 sm:p-5 min-h-[96px] transition-colors flex flex-col gap-2 ${
                  active
                    ? 'border-[#0F766E] bg-[#F0FDFA]'
                    : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 font-bold text-[#0F172A] text-base sm:text-sm">
                    <Icon className={`w-5 h-5 sm:w-4 sm:h-4 shrink-0 ${active ? 'text-[#0F766E]' : 'text-[#64748B]'}`} />
                    {mode.title}
                  </span>
                  <span className="text-sm sm:text-xs text-[#64748B] tabular-nums shrink-0">
                    تا {toPersianDigits(mode.limit)} سوال
                  </span>
                </div>
                <p className="text-sm sm:text-xs leading-7 sm:leading-6 text-[#475569]">{mode.desc}</p>
              </button>
            );
          })}
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 sm:p-5 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-end gap-3 sm:gap-4 w-full md:w-auto">
            <div className="space-y-1.5 flex-1 sm:flex-initial">
              <label htmlFor="quiz-subject-select" className="block text-sm sm:text-xs font-semibold text-[#475569]">
                فیلتر درس
              </label>
              <select
                id="quiz-subject-select"
                value={selectedSubject}
                onChange={(e) => {
                  setSelectedSubject(e.target.value as SubjectId | 'all');
                  setSelectedSubtopic('all');
                }}
                className="w-full sm:w-auto rounded-md border border-[#CBD5E1] bg-white px-3 min-h-[46px] sm:min-h-0 sm:py-2 text-base sm:text-sm text-[#0F172A] min-w-[200px]"
              >
                <option value="all">همه ۶ درس (ترکیبی)</option>
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="text-sm sm:text-xs text-[#64748B] sm:pb-2 tabular-nums">
              {toPersianDigits(availablePoolCount)} سوال آماده در این فیلتر
            </div>
          </div>

          <button
            type="button"
            disabled={availablePoolCount === 0}
            onClick={() => startSession(selectedMode, selectedSubject, selectedSubtopic)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-md bg-[#0F766E] px-6 min-h-[48px] sm:min-h-0 sm:py-2.5 text-[15px] sm:text-sm font-semibold text-white hover:bg-[#115E59] disabled:opacity-50 transition-colors whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current" />
            شروع آزمون
          </button>
        </div>

        <p className="text-sm sm:text-xs text-[#64748B] leading-7 sm:leading-6">
          سوالات تمرینی این بخش با الهام از تیپ‌های پرتکرار دفترچه‌های ۱۳۹۸ تا ۱۴۰۵ و با اعداد جدید بازسازی شده‌اند. برای حل دفترچه‌های اصلی به بخش «بانک دفترچه‌ها» بروید.
        </p>
      </div>
    );
  }

  // ================= SUMMARY SCREEN =================
  if (finished) {
    const total = sessionQuestions.length;
    let correct = 0;
    let wrong = 0;
    let skipped = 0;
    for (const q of sessionQuestions) {
      const a = sessionAnswers[q.id];
      if (!a || a.selectedOption === null) skipped += 1;
      else if (a.isCorrect) correct += 1;
      else wrong += 1;
    }
    const pct = calculateKonkoorPercent(correct, wrong, total);

    return (
      <div className="space-y-6">
        <section className="rounded-lg border border-[#E2E8F0] bg-white p-6 sm:p-8 text-center space-y-4">
          <div className="text-xs font-semibold text-[#0F766E]">کارنامه همین جلسه با نمره منفی واقعی کنکور</div>
          <div
            className={`text-4xl font-bold tabular-nums ${
              pct >= 40 ? 'text-[#15803D]' : pct >= 0 ? 'text-[#B45309]' : 'text-[#B91C1C]'
            }`}
          >
            {toPersianDigits(pct)}٪
          </div>
          <div className="flex flex-wrap justify-center gap-6 text-sm pt-1">
            <span className="text-[#15803D] font-semibold tabular-nums">
              درست: {toPersianDigits(correct)}
            </span>
            <span className="text-[#B91C1C] font-semibold tabular-nums">
              غلط: {toPersianDigits(wrong)}
            </span>
            <span className="text-[#64748B] font-semibold tabular-nums">
              نزده: {toPersianDigits(skipped)}
            </span>
          </div>
          <div className="text-xs text-[#64748B] max-w-md mx-auto leading-6">
            فرمول سازمان سنجش:
            <MathExpr
              display
              expr={`\\frac{3 \\times ${correct} - ${wrong}}{3 \\times ${total}} \\times 100 = ${pct}\\%`}
              className="my-2 text-sm text-[#0F172A]"
            />
            هر سوالی که غلط زدی یا رد کردی خودکار وارد صف مرور هوشمند شد.
          </div>
          <div className="pt-3 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => startSession('adaptive', selectedSubject, 'all')}
              className="inline-flex items-center gap-2 rounded-md bg-[#0F766E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#115E59] transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              دور جدید رفع ضعف
            </button>
            <button
              type="button"
              onClick={() => setSessionQuestions(null)}
              className="inline-flex items-center gap-2 rounded-md border border-[#CBD5E1] bg-white px-5 py-2.5 text-sm font-semibold text-[#0F172A] hover:bg-[#F1F5F9] transition-colors"
            >
              تغییر حالت آزمون
            </button>
          </div>
        </section>

        <section className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E2E8F0]">
            <h2 className="text-sm font-semibold text-[#0F172A]">مرور سریع جواب‌های این جلسه</h2>
          </div>
          <div className="divide-y divide-[#F1F5F9]">
            {sessionQuestions.map((q, idx) => {
              const a = sessionAnswers[q.id];
              const ok = a?.isCorrect;
              return (
                <div key={q.id} className="p-4 sm:p-5 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="text-xs sm:text-sm font-semibold text-[#0F172A] leading-6">
                      {toPersianDigits(idx + 1)}. <RichText text={q.prompt} />
                    </div>
                    <span
                      className={`text-xs font-semibold shrink-0 ${
                        ok
                          ? 'text-[#15803D]'
                          : a?.selectedOption
                            ? 'text-[#B91C1C]'
                            : 'text-[#64748B]'
                      }`}
                    >
                      {ok ? 'درست' : a?.selectedOption ? 'غلط' : 'نزده'}
                    </span>
                  </div>
                  <div className="text-xs text-[#475569]">
                    جواب درست:{' '}
                    <strong className="text-[#15803D] font-semibold">
                      گزینه {toPersianDigits(q.correctOption)} (<RichText text={q.options[q.correctOption - 1]} />)
                    </strong>
                  </div>
                  <div className="rounded-md bg-[#F8FAFC] px-3 py-2 text-xs leading-6 text-[#334155]">
                    <RichText text={q.quickSolve} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // ================= ACTIVE QUESTION SCREEN =================
  const subj = SUBJECT_MAP[currentQuestion!.subject];
  const isBookmarked = progress.bookmarkedIds.includes(currentQuestion!.id);
  const progressPct = Math.round(((currentIndex + 1) / sessionQuestions.length) * 100);

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Top Progress Strip */}
      <div className="flex items-center justify-between gap-3 text-sm">
        <div className="flex items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => setSessionQuestions(null)}
            className="inline-flex items-center gap-1 min-h-[40px] text-[#64748B] hover:text-[#0F172A] font-medium whitespace-nowrap transition-colors"
          >
            <ArrowRight className="w-4 h-4" />
            خروج
          </button>
          <span className="font-semibold text-[#0F172A] tabular-nums">
            سوال {toPersianDigits(currentIndex + 1)} از {toPersianDigits(sessionQuestions.length)}
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-[#475569] tabular-nums text-[13px] sm:text-sm">
          <Clock className="w-4 h-4 text-[#0F766E] shrink-0" />
          {selectedMode === 'simulator' ? (
            <span className={`font-semibold ${simSecondsLeft < 60 ? 'text-[#B91C1C]' : ''}`}>
              {formatDurationMMSS(simSecondsLeft)}
            </span>
          ) : (
            <span>
              {formatDurationMMSS(questionElapsed)} / {toPersianDigits(currentQuestion!.targetSeconds)}ث
            </span>
          )}
        </div>
      </div>

      <div className="h-2 sm:h-1.5 w-full rounded-sm bg-[#E2E8F0] overflow-hidden">
        <div
          className="h-full bg-[#0F766E] transition-colors"
          style={{width: `${progressPct}%`}}
        />
      </div>

      {/* Question Surface */}
      <article className="rounded-lg border border-[#E2E8F0] bg-white p-4 sm:p-7 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm sm:text-xs">
            <span className="font-semibold" style={{color: subj.color}}>
              {subj.shortName}
            </span>
            <span className="text-[#475569]">{currentQuestion!.subtopicLabel}</span>
            <span className="text-[#64748B] tabular-nums">
              {currentQuestion!.controlCode} (تیپ س {toPersianDigits(currentQuestion!.questionNumber)})
            </span>
          </div>

          <button
            type="button"
            onClick={() => onToggleBookmark(currentQuestion!.id)}
            aria-label={isBookmarked ? 'حذف نشان سوال' : 'نشان‌دار کردن سوال'}
            className={`min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 sm:p-1.5 flex items-center justify-center rounded-md border transition-colors shrink-0 ${
              isBookmarked
                ? 'border-[#B45309] bg-[#FFFBEB] text-[#B45309]'
                : 'border-[#E2E8F0] text-[#64748B] hover:text-[#0F172A] hover:bg-[#F8FAFC]'
            }`}
          >
            <Bookmark className={`w-5 h-5 sm:w-4 sm:h-4 ${isBookmarked ? 'fill-current' : ''}`} />
          </button>
        </div>

        {currentQuestion!.contextPassage && (
          <div
            dir="ltr"
            className="rounded-md bg-[#F8FAFC] p-4 text-[15px] sm:text-sm leading-7 text-[#334155] text-left"
          >
            {currentQuestion!.contextPassage}
          </div>
        )}

        <h2
          dir={currentQuestion!.promptLtr ? 'ltr' : 'rtl'}
          className={`text-[17px] sm:text-lg font-bold leading-8 text-[#0F172A] ${
            currentQuestion!.promptLtr ? 'text-left font-sans' : 'text-right'
          }`}
        >
          <RichText text={currentQuestion!.prompt} />
        </h2>

        {currentQuestion!.diagramId && (
          <div className="rounded-md bg-[#F8FAFC] p-3 sm:p-4">
            <EngineeringDiagram diagramId={currentQuestion!.diagramId} />
          </div>
        )}

        {/* ELI5 Pre-answer Hint */}
        {selectedMode !== 'simulator' && !isRevealed && (
          <div>
            {!showHint ? (
              <button
                type="button"
                onClick={() => setShowHint(true)}
                className="inline-flex items-center gap-1.5 min-h-[40px] text-sm sm:text-xs font-semibold text-[#0F766E] hover:underline"
              >
                <HelpCircle className="w-4 h-4 shrink-0" />
                هیچی یادم نیست! یک سرنخ خیلی ساده بده
              </button>
            ) : (
              <div className="rounded-md bg-[#F0FDFA] px-4 py-3 text-[15px] sm:text-sm leading-7 text-[#0F172A] flex items-start gap-2.5">
                <Lightbulb className="w-4 h-4 text-[#0F766E] shrink-0 mt-1.5" />
                <span>
                  <RichText text={currentQuestion!.eli5Hint} />
                </span>
              </div>
            )}
          </div>
        )}

        {/* Options */}
        <div className="space-y-3 sm:space-y-2.5 pt-1">
          {currentQuestion!.options.map((optText, i) => {
            const optNum = (i + 1) as 1 | 2 | 3 | 4;
            const isPicked = currentAnswer?.selectedOption === optNum;
            const isRight = currentQuestion!.correctOption === optNum;

            let classes =
              'border-[#CBD5E1] bg-white hover:border-[#0F766E] hover:bg-[#F8FAFC] text-[#0F172A]';
            if (isRevealed) {
              if (isRight) {
                classes = 'border-[#15803D] bg-[#F0FDF4] text-[#14532D]';
              } else if (isPicked && !isRight) {
                classes = 'border-[#B91C1C] bg-[#FEF2F2] text-[#7F1D1D]';
              } else {
                classes = 'border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]';
              }
            } else if (isPicked) {
              classes = 'border-[#0F766E] bg-[#F0FDFA] text-[#0F172A]';
            }

            return (
              <button
                key={optNum}
                type="button"
                disabled={isRevealed}
                onClick={() => chooseOption(optNum)}
                className={`w-full rounded-lg border p-3.5 sm:p-4 min-h-[54px] text-[15px] sm:text-sm font-medium transition-colors flex items-center justify-between gap-3 ${classes}`}
              >
                <div
                  className={`flex items-center gap-3 flex-1 ${
                    currentQuestion!.optionsLtr ? 'flex-row-reverse justify-end' : ''
                  }`}
                >
                  <span
                    className={`w-8 h-8 sm:w-7 sm:h-7 rounded-md text-sm sm:text-xs font-bold flex items-center justify-center shrink-0 tabular-nums border ${
                      isRevealed && isRight
                        ? 'bg-[#15803D] text-white border-[#15803D]'
                        : isRevealed && isPicked && !isRight
                          ? 'bg-[#B91C1C] text-white border-[#B91C1C]'
                          : isPicked
                            ? 'bg-[#0F766E] text-white border-[#0F766E]'
                            : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0]'
                    }`}
                  >
                    {toPersianDigits(optNum)}
                  </span>
                  <span
                    dir={currentQuestion!.optionsLtr ? 'ltr' : 'rtl'}
                    className={`leading-7 sm:leading-6 ${currentQuestion!.optionsLtr ? 'text-left text-sm' : 'text-right'}`}
                  >
                    <RichText text={optText} />
                  </span>
                </div>

                {isRevealed && isRight && <CheckCircle2 className="w-5 h-5 text-[#15803D] shrink-0" />}
                {isRevealed && isPicked && !isRight && <XCircle className="w-5 h-5 text-[#B91C1C] shrink-0" />}
              </button>
            );
          })}
        </div>

        {/* Instant Plain-Language Feedback */}
        {isRevealed && (
          <div className="pt-4 border-t border-[#E2E8F0] space-y-4">
            <div className="text-base sm:text-sm font-bold">
              <span className={currentAnswer?.isCorrect ? 'text-[#15803D]' : 'text-[#B91C1C]'}>
                {currentAnswer?.isCorrect
                  ? 'آفرین! دقیق زدی.'
                  : currentAnswer?.selectedOption === null
                    ? 'سوال را رد کردی. الان قدم‌به‌قدم یادش می‌گیری:'
                    : `غلط زدی. جواب درست گزینه ${toPersianDigits(currentQuestion!.correctOption)} بود.`}
              </span>
            </div>

            <div className="rounded-md bg-[#F0FDFA] p-4 space-y-2.5">
              <div className="text-sm sm:text-xs font-semibold text-[#0F766E]">
                توضیح ساده از صفر تا جواب:
              </div>
              <ol className="space-y-2">
                {currentQuestion!.stepByStep.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-[15px] sm:text-sm leading-7 text-[#0F172A]">
                    <span className="w-6 h-6 sm:w-5 sm:h-5 rounded-full bg-white text-[#0F766E] text-xs font-bold flex items-center justify-center shrink-0 mt-1 tabular-nums">
                      {toPersianDigits(idx + 1)}
                    </span>
                    <span>
                      <RichText text={step} />
                    </span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="rounded-md bg-[#FFFBEB] p-4 sm:p-3.5 text-sm sm:text-xs leading-7 sm:leading-6 text-[#78350F]">
                <div className="font-semibold flex items-center gap-1.5 mb-1 text-[#B45309]">
                  <AlertTriangle className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
                  چرا ممکن است اینجا اشتباه کنی؟
                </div>
                <RichText text={currentQuestion!.trapWarning} />
              </div>
              <div className="rounded-md bg-[#F0FDF4] p-4 sm:p-3.5 text-sm sm:text-xs leading-7 sm:leading-6 text-[#14532D]">
                <div className="font-semibold flex items-center gap-1.5 mb-1 text-[#15803D]">
                  <Zap className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
                  خلاصه یک‌خطی سر جلسه
                </div>
                <RichText text={currentQuestion!.quickSolve} />
              </div>
            </div>
          </div>
        )}

        {/* Footer Controls */}
        <div className="pt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0]">
          <span className="text-xs text-[#64748B] hidden sm:inline">
            میان‌بر کیبورد: کلید ۱ تا ۴ برای انتخاب گزینه، Enter برای سوال بعدی
          </span>
          <div className="flex items-center gap-2.5 w-full sm:w-auto sm:mr-auto">
            {!currentAnswer && (
              <button
                type="button"
                onClick={() => {
                  chooseOption(null);
                  if (selectedMode === 'simulator') goToNext();
                }}
                className="flex-1 sm:flex-initial rounded-md border border-[#CBD5E1] px-4 min-h-[46px] sm:min-h-0 sm:py-2 text-sm sm:text-xs font-semibold text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A] transition-colors whitespace-nowrap"
              >
                رد کردن
              </button>
            )}
            <button
              type="button"
              disabled={!currentAnswer && selectedMode !== 'simulator'}
              onClick={goToNext}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-md bg-[#0F766E] px-5 min-h-[46px] sm:min-h-0 sm:py-2 text-[15px] sm:text-sm font-semibold text-white hover:bg-[#115E59] disabled:opacity-40 transition-colors whitespace-nowrap"
            >
              {currentIndex + 1 >= sessionQuestions.length ? 'دیدن کارنامه' : 'سوال بعدی'}
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>
        </div>
      </article>
    </div>
  );
}
