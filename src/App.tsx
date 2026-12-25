import {useCallback, useEffect, useMemo, useState} from 'react';
import {
  BookOpen,
  Compass,
  FolderOpen,
  Menu,
  Play,
  Repeat2,
  Sigma,
  Target,
  X,
  Zap,
} from 'lucide-react';
import {OverviewView} from './components/OverviewView';
import {PatternsView} from './components/PatternsView';
import {FormulasView} from './components/FormulasView';
import {ShortcutsView} from './components/ShortcutsView';
import {RepeatedQuestionsView} from './components/RepeatedQuestionsView';
import {QuizView, type QuizPreset} from './components/QuizView';
import {WeaknessView} from './components/WeaknessView';
import {ArchiveView} from './components/ArchiveView';
import {getMissedQuestionIds} from './utils/adaptiveEngine';
import {reviewFormula} from './utils/formulaEngine';
import {daysUntilDate, summarizeAttempts, toPersianDigits} from './utils/scoring';
import {clearProgress, createEmptyProgress, loadProgress, saveProgress} from './utils/storage';
import type {
  AttemptRecord,
  FormulaRating,
  PersistedProgress,
  QuizMode,
  SubjectId,
  ViewTab,
} from './types/exam';

const NAV_ITEMS: Array<{id: ViewTab; label: string; shortLabel: string; icon: typeof Compass}> = [
  {id: 'overview', label: 'داشبورد تحلیلی', shortLabel: 'تحلیل', icon: Compass},
  {id: 'repeats', label: 'سوالات تکراری', shortLabel: 'تکراری‌ها', icon: Repeat2},
  {id: 'patterns', label: 'یادگیری ساده', shortLabel: 'یادگیری', icon: BookOpen},
  {id: 'formulas', label: 'فرمول‌نامه و حفظ', shortLabel: 'فرمول‌ها', icon: Sigma},
  {id: 'shortcuts', label: 'جعبه میانبرها', shortLabel: 'میانبرها', icon: Zap},
  {id: 'quiz', label: 'آزمون هوشمند', shortLabel: 'آزمون', icon: Play},
  {id: 'weakness', label: 'نقاط ضعف و برنامه', shortLabel: 'برنامه', icon: Target},
  {id: 'archive', label: 'بانک دفترچه‌ها', shortLabel: 'دفترچه‌ها', icon: FolderOpen},
];

const PAGE_TITLES: Record<ViewTab, string> = {
  overview: 'تحلیل کنکور ارشد عمران (کد ۱۲۶۴)',
  repeats: 'سوالات عیناً تکراری و قالب‌های بازگشتی',
  patterns: 'نقشه ذهنی مباحث پرتکرار',
  formulas: 'فرمول‌نامه و جعبه حفظ ۱۱ ساله',
  shortcuts: 'جعبه میانبرها و راه‌های سریع',
  quiz: 'آزمون هوشمند و رفع ضعف',
  weakness: 'تحلیل نقاط ضعف و برنامه مطالعه',
  archive: 'بانک دفترچه‌ها و کلیدهای رسمی',
};

export default function App() {
  const [activeTab, setActiveTab] = useState<ViewTab>('overview');
  const [progress, setProgress] = useState<PersistedProgress>(() => loadProgress());
  const [quizPreset, setQuizPreset] = useState<QuizPreset | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const MOBILE_PRIMARY_IDS: ViewTab[] = ['overview', 'formulas', 'quiz', 'shortcuts'];
  const isMoreTabActive = !MOBILE_PRIMARY_IDS.includes(activeTab);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  const summary = useMemo(() => summarizeAttempts(progress.attempts), [progress.attempts]);
  const missedCount = useMemo(
    () => getMissedQuestionIds(progress.attempts).length,
    [progress.attempts],
  );
  const daysLeft = useMemo(
    () => daysUntilDate(progress.targetExamDate),
    [progress.targetExamDate],
  );

  const handleRecordAttempt = useCallback((attempt: AttemptRecord) => {
    setProgress((prev) => ({
      ...prev,
      attempts: [...prev.attempts, attempt],
    }));
  }, []);

  const handleToggleBookmark = useCallback((questionId: string) => {
    setProgress((prev) => {
      const exists = prev.bookmarkedIds.includes(questionId);
      return {
        ...prev,
        bookmarkedIds: exists
          ? prev.bookmarkedIds.filter((id) => id !== questionId)
          : [...prev.bookmarkedIds, questionId],
      };
    });
  }, []);

  const handleToggleMasteredShortcut = useCallback((shortcutId: string) => {
    setProgress((prev) => {
      const current = prev.masteredShortcutIds ?? [];
      const exists = current.includes(shortcutId);
      return {
        ...prev,
        masteredShortcutIds: exists
          ? current.filter((id) => id !== shortcutId)
          : [...current, shortcutId],
      };
    });
  }, []);

  const handleReviewFormula = useCallback((formulaId: string, rating: FormulaRating) => {
    setProgress((prev) => {
      const current = prev.formulaProgress ?? {};
      return {
        ...prev,
        formulaProgress: {
          ...current,
          [formulaId]: reviewFormula(current[formulaId], rating),
        },
      };
    });
  }, []);

  const handleResetFormulaProgress = useCallback(() => {
    setProgress((prev) => ({
      ...prev,
      formulaProgress: {},
    }));
  }, []);

  const handleLaunchQuiz = useCallback(
    (mode: QuizMode, subject: SubjectId | 'all' = 'all', subtopicId: string | 'all' = 'all') => {
      setQuizPreset({mode, subject, subtopicId, autoStart: true, stamp: Date.now()});
      setActiveTab('quiz');
      window.scrollTo({top: 0, behavior: 'auto'});
    },
    [],
  );

  const handleNavigate = useCallback((tab: ViewTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    window.scrollTo({top: 0, behavior: 'auto'});
  }, []);

  const handleResetProgress = useCallback(() => {
    clearProgress();
    setProgress(createEmptyProgress());
  }, []);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Fixed Operational Sidebar (Desktop, RTL Right) */}
      <aside
        aria-label="منوی ناوبری"
        className="hidden lg:flex lg:fixed lg:inset-y-0 lg:right-0 lg:w-60 lg:flex-col bg-white border-l border-[#E2E8F0] z-30"
      >
        <div className="h-14 px-5 flex items-center border-b border-[#E2E8F0] shrink-0">
          <button
            type="button"
            onClick={() => handleNavigate('overview')}
            className="text-right text-sm font-bold text-[#0F172A] whitespace-nowrap rounded-md hover:text-[#0F766E] transition-colors"
          >
            مهندس معکوس عمران
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="بخش‌های اصلی">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#F1F5F9] text-[#0F172A] font-semibold'
                    : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                }`}
              >
                <span className="inline-flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-[#0F766E]' : 'text-[#64748B]'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'weakness' && missedCount > 0 && (
                  <span className="text-[11px] font-semibold text-[#B91C1C] tabular-nums shrink-0">
                    {toPersianDigits(missedCount)}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#E2E8F0] space-y-3 shrink-0">
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>زمان تا آزمون</span>
            <span className="font-semibold text-[#0F172A] tabular-nums">
              {toPersianDigits(daysLeft)} روز
            </span>
          </div>
          {summary.total > 0 && (
            <div className="flex items-center justify-between text-xs text-[#64748B]">
              <span>درصد کنکوری</span>
              <span
                className={`font-semibold tabular-nums ${
                  summary.konkoorPercent >= 40
                    ? 'text-[#15803D]'
                    : summary.konkoorPercent >= 0
                      ? 'text-[#B45309]'
                      : 'text-[#B91C1C]'
                }`}
              >
                {toPersianDigits(summary.konkoorPercent)}٪
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={() => handleLaunchQuiz('adaptive', 'all')}
            className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#115E59] transition-colors whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5" />
            شروع تست هوشمند
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="lg:pr-60 flex flex-col min-h-screen pb-16 lg:pb-0">
        {/* Solid Slim Top Bar (56px mobile + 64px bottom bar = 120px = 14.2% of 844px) */}
        <header className="sticky top-0 z-20 bg-white border-b border-[#E2E8F0]">
          <div className="h-14 px-4 sm:px-6 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => handleNavigate('overview')}
                className="lg:hidden text-base font-bold text-[#0F172A] whitespace-nowrap shrink-0 min-h-[44px] flex items-center"
              >
                عمران ۱۲۶۴
              </button>
              <span className="hidden lg:inline text-sm font-semibold text-[#0F172A] truncate">
                {PAGE_TITLES[activeTab]}
              </span>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <span className="hidden sm:inline lg:hidden text-sm text-[#64748B] tabular-nums whitespace-nowrap">
                {toPersianDigits(daysLeft)} روز مانده
              </span>
              <span className="hidden lg:inline text-xs text-[#64748B] tabular-nums whitespace-nowrap">
                ارشد عمران کد ۱۲۶۴
              </span>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleLaunchQuiz('adaptive', 'all');
                }}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#0F766E] px-4 py-2 min-h-[40px] text-sm font-semibold text-white hover:bg-[#115E59] transition-colors whitespace-nowrap shrink-0 lg:hidden"
              >
                <Play className="w-4 h-4 fill-current" />
                تست سریع
              </button>
            </div>
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
          {activeTab === 'overview' && (
            <OverviewView
              daysLeft={daysLeft}
              summary={summary}
              missedCount={missedCount}
              onLaunchQuiz={handleLaunchQuiz}
              onNavigate={handleNavigate}
            />
          )}
          {activeTab === 'repeats' && <RepeatedQuestionsView />}
          {activeTab === 'patterns' && (
            <PatternsView
              onStartSubtopicQuiz={(subject, subtopicId) =>
                handleLaunchQuiz('custom', subject, subtopicId)
              }
            />
          )}
          {activeTab === 'formulas' && (
            <FormulasView
              formulaProgress={progress.formulaProgress ?? {}}
              onReviewFormula={handleReviewFormula}
              onResetFormulaProgress={handleResetFormulaProgress}
              onStartQuiz={(subject, subtopicId) =>
                handleLaunchQuiz('custom', subject, subtopicId ?? 'all')
              }
            />
          )}
          {activeTab === 'shortcuts' && (
            <ShortcutsView
              masteredIds={progress.masteredShortcutIds ?? []}
              onToggleMastered={handleToggleMasteredShortcut}
              onStartSubtopicQuiz={(subject, subtopicId) =>
                handleLaunchQuiz('custom', subject, subtopicId)
              }
            />
          )}
          {activeTab === 'quiz' && (
            <QuizView
              progress={progress}
              preset={quizPreset}
              onRecordAttempt={handleRecordAttempt}
              onToggleBookmark={handleToggleBookmark}
              onClearPreset={() => setQuizPreset(null)}
            />
          )}
          {activeTab === 'weakness' && (
            <WeaknessView
              progress={progress}
              onUpdateTargetDate={(date) =>
                setProgress((prev) => ({...prev, targetExamDate: date}))
              }
              onUpdateDailyMinutes={(minutes) =>
                setProgress((prev) => ({...prev, dailyStudyMinutes: minutes}))
              }
              onResetProgress={handleResetProgress}
              onDrillSubtopic={(subject, subtopicId) =>
                handleLaunchQuiz('custom', subject, subtopicId)
              }
              onStartAdaptive={() => handleLaunchQuiz('adaptive', 'all')}
              onStartSprint={() => handleLaunchQuiz('sprint', 'all')}
              onOpenPatterns={() => handleNavigate('patterns')}
            />
          )}
          {activeTab === 'archive' && <ArchiveView />}
        </main>

        <footer className="border-t border-[#E2E8F0] bg-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#64748B]">
            <span>داده‌های آماری از ۱۲ دوره ۱۳۹۴ تا ۱۴۰۵</span>
            <span>پیشرفت و نتایج فقط روی مرورگر شما ذخیره می‌شود</span>
          </div>
        </footer>
      </div>

      {/* Mobile Fixed Bottom Thumb Navigation (64px) */}
      <nav
        aria-label="منوی موبایل"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#E2E8F0] pb-safe"
      >
        <div className="grid grid-cols-5 h-16">
          {MOBILE_PRIMARY_IDS.map((id) => {
            const item = NAV_ITEMS.find((n) => n.id === id)!;
            const Icon = item.icon;
            const isActive = activeTab === id && !mobileMenuOpen;
            return (
              <button
                key={`bnav-${id}`}
                type="button"
                onClick={() => handleNavigate(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors ${
                  isActive ? 'text-[#0F766E]' : 'text-[#64748B] active:bg-[#F8FAFC]'
                }`}
              >
                <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'stroke-[2.25]' : 'stroke-[1.75]'}`} />
                <span className={`text-xs leading-none whitespace-nowrap ${isActive ? 'font-bold' : 'font-medium'}`}>
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-more-sheet"
            className={`relative flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors ${
              mobileMenuOpen || isMoreTabActive
                ? 'text-[#0F766E]'
                : 'text-[#64748B] active:bg-[#F8FAFC]'
            }`}
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5 shrink-0 stroke-[2.25]" />
            ) : (
              <Menu className="w-5 h-5 shrink-0 stroke-[1.75]" />
            )}
            <span className={`text-xs leading-none whitespace-nowrap ${mobileMenuOpen || isMoreTabActive ? 'font-bold' : 'font-medium'}`}>
              بیشتر
            </span>
            {missedCount > 0 && !mobileMenuOpen && (
              <span
                aria-hidden="true"
                className="w-2 h-2 rounded-full bg-[#B91C1C] absolute top-2.5 left-4"
              />
            )}
          </button>
        </div>
      </nav>

      {/* Mobile Bottom Sheet Drawer (All 8 sections + stats) */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 flex flex-col justify-end bg-black/40"
          role="dialog"
          aria-modal="true"
          aria-label="همه بخش‌ها"
          id="mobile-more-sheet"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="bg-white rounded-t-2xl border-t border-[#E2E8F0] pb-safe max-h-[82vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pt-2.5 pb-1 flex justify-center">
              <div className="w-10 h-1 rounded-full bg-[#CBD5E1]" />
            </div>

            <div className="px-5 py-3 flex items-center justify-between border-b border-[#E2E8F0]">
              <div>
                <div className="text-base font-bold text-[#0F172A]">همه بخش‌ها</div>
                <div className="text-sm text-[#64748B] tabular-nums mt-0.5">
                  {toPersianDigits(daysLeft)} روز تا آزمون
                  {summary.total > 0 && ` / درصد کنکوری: ${toPersianDigits(summary.konkoorPercent)}٪`}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="بستن منو"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-md text-[#64748B] hover:bg-[#F1F5F9]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 divide-y divide-[#F1F5F9]">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={`sheet-${item.id}`}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full flex items-center justify-between gap-3 px-4 min-h-[54px] rounded-lg text-base transition-colors ${
                      isActive
                        ? 'bg-[#F0FDFA] text-[#0F766E] font-bold'
                        : 'text-[#0F172A] font-medium active:bg-[#F8FAFC]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-3">
                      <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-[#0F766E]' : 'text-[#64748B]'}`} />
                      <span>{item.label}</span>
                    </span>
                    {item.id === 'weakness' && missedCount > 0 && (
                      <span className="text-sm font-semibold text-[#B91C1C] tabular-nums">
                        {toPersianDigits(missedCount)} مرور
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
