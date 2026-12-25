import {useMemo, useState} from 'react';
import {ArrowLeft, Play} from 'lucide-react';
import {SUBJECTS, SUBJECT_MAP} from '../data/examArchive';
import {TOPIC_PATTERNS} from '../data/patterns';
import {rankPatternsByROI} from '../utils/analytics';
import {truncateRichText} from '../utils/richTextParser';
import {toPersianDigits} from '../utils/scoring';
import {RichText} from './RichText';
import type {SubjectId, TopicPattern} from '../types/exam';

interface AnalyticsChartsProps {
  onOpenPatterns: () => void;
  onDrillTopic: (subject: SubjectId, subtopicId: string) => void;
}

const TREND_YEARS = [
  {year: 1394, total: 135, minutes: 250, minPerQ: 1.85},
  {year: 1395, total: 135, minutes: 250, minPerQ: 1.85},
  {year: 1396, total: 135, minutes: 250, minPerQ: 1.85},
  {year: 1397, total: 135, minutes: 250, minPerQ: 1.85},
  {year: 1398, total: 135, minutes: 250, minPerQ: 1.85},
  {year: 1399, total: 135, minutes: 250, minPerQ: 1.85},
  {year: 1400, total: 135, minutes: 250, minPerQ: 1.85},
  {year: 1401, total: 135, minutes: 250, minPerQ: 1.85},
  {year: 1402, total: 130, minutes: 250, minPerQ: 1.92},
  {year: 1403, total: 130, minutes: 250, minPerQ: 1.92},
  {year: 1404, total: 110, minutes: 220, minPerQ: 2.0},
  {year: 1405, total: 110, minutes: 220, minPerQ: 2.0},
];

export function AnalyticsCharts({onOpenPatterns, onDrillTopic}: AnalyticsChartsProps) {
  const [chartSubject, setChartSubject] = useState<SubjectId | 'all'>('all');
  const [selectedPattern, setSelectedPattern] = useState<TopicPattern>(
    TOPIC_PATTERNS.find((p) => p.id === 'design-pavement-marshall') ?? TOPIC_PATTERNS[0],
  );

  const filteredRanked = useMemo(() => {
    const base =
      chartSubject === 'all'
        ? TOPIC_PATTERNS
        : TOPIC_PATTERNS.filter((p) => p.subject === chartSubject);
    return rankPatternsByROI(base).slice(0, 10);
  }, [chartSubject]);

  // Dual-line trend chart coordinates
  const trendW = 560;
  const trendH = 196;
  const padL = 48;
  const padR = 56;
  const padT = 22;
  const padB = 34;
  const innerW = trendW - padL - padR;
  const innerH = trendH - padT - padB;

  const getX = (idx: number) => padL + (idx / (TREND_YEARS.length - 1)) * innerW;
  const getYTotal = (val: number) => padT + ((140 - val) / 40) * innerH;
  const getYTime = (val: number) => padT + ((2.08 - val) / 0.30) * innerH;

  const totalPath = TREND_YEARS.map(
    (d, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getYTotal(d.total).toFixed(1)}`,
  ).join(' ');

  const timePath = TREND_YEARS.map(
    (d, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getYTime(d.minPerQ).toFixed(1)}`,
  ).join(' ');

  // Quadrant Scatter Plot coordinates
  const scW = 490;
  const scH = 260;
  const sPadL = 50;
  const sPadR = 22;
  const sPadT = 20;
  const sPadB = 38;
  const sInnerW = scW - sPadL - sPadR;
  const sInnerH = scH - sPadT - sPadB;
  const sx = (sec: number) => sPadL + ((sec - 35) / 85) * sInnerW;
  const sy = (roi: number) => sPadT + ((102 - roi) / 22) * sInnerH;

  return (
    <div className="space-y-6">
      {/* Main Two-Chart Visual Intelligence Row */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Frequency & ROI Horizontal Bar Chart */}
        <div className="xl:col-span-7 rounded-lg border border-[#E2E8F0] bg-white p-4 sm:p-5 flex flex-col">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
            <div>
              <h2 className="text-base sm:text-sm font-bold text-[#0F172A]">
                فراوانی و سوددهی مباحث پرتکرار
              </h2>
              <p className="text-sm sm:text-xs text-[#64748B] mt-1">
                با کلیک روی هر ردیف، نکته ساده و ترفند حل آن نمایش داده می‌شود
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenPatterns}
              className="text-sm sm:text-xs font-medium text-[#0F766E] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0 min-h-[36px] sm:min-h-0"
            >
              مشاهده همه
              <ArrowLeft className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
            </button>
          </div>

          {/* Underline Subject Tabs */}
          <div
            className="flex flex-wrap items-center gap-1 border-b border-[#E2E8F0] mt-2 pb-1 sm:pb-0"
            role="tablist"
            aria-label="فیلتر درس در نمودار"
          >
            <button
              type="button"
              role="tab"
              aria-selected={chartSubject === 'all'}
              onClick={() => setChartSubject('all')}
              className={`px-3 py-2 min-h-[40px] sm:min-h-0 text-sm sm:text-xs font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                chartSubject === 'all'
                  ? 'border-[#0F766E] text-[#0F172A] font-semibold'
                  : 'border-transparent text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              همه
            </button>
            {SUBJECTS.map((s) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={chartSubject === s.id}
                onClick={() => setChartSubject(s.id)}
                className={`px-3 py-2 min-h-[40px] sm:min-h-0 text-sm sm:text-xs font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                  chartSubject === s.id
                    ? 'border-[#0F766E] text-[#0F172A] font-semibold'
                    : 'border-transparent text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                {s.shortName}
              </button>
            ))}
          </div>

          <div className="divide-y divide-[#F1F5F9] mt-1 flex-1">
            {filteredRanked.map((p) => {
              const subj = SUBJECT_MAP[p.subject];
              const isSelected = selectedPattern.id === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedPattern(p)}
                  className={`w-full text-right px-2.5 py-3 sm:py-2 min-h-[52px] sm:min-h-0 transition-colors ${
                    isSelected ? 'bg-[#F0FDFA]' : 'hover:bg-[#F8FAFC]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-sm sm:text-xs mb-1.5">
                    <span className="font-medium text-[#0F172A] truncate inline-flex items-center gap-1.5 min-w-0">
                      <span className="text-[#64748B] shrink-0">{subj.shortName}</span>
                      <span className="text-[#CBD5E1] shrink-0" aria-hidden="true">·</span>
                      <span className="truncate">{p.subtopic}</span>
                    </span>
                    <span className="tabular-nums text-[#64748B] shrink-0 inline-flex items-center gap-3">
                      <span>{toPersianDigits(p.avgSeconds)}ث</span>
                      <strong className="w-10 text-left" style={{color: subj.color}}>
                        {toPersianDigits(p.roiScore)}٪
                      </strong>
                    </span>
                  </div>
                  <div className="h-2.5 sm:h-2 w-full rounded-xs bg-[#F1F5F9] overflow-hidden">
                    <div
                      className="h-full rounded-xs"
                      style={{
                        width: `${Math.max(12, (p.roiScore - 70) * 3.33)}%`,
                        backgroundColor: subj.color,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* ROI vs Speed Quadrant Scatter Chart (Pure SVG) */}
        <div className="xl:col-span-5 rounded-lg border border-[#E2E8F0] bg-white p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="pb-3 border-b border-[#E2E8F0]">
            <h2 className="text-base sm:text-sm font-bold text-[#0F172A]">
              سرعت حل در برابر ارزش نمره
            </h2>
            <p className="text-sm sm:text-xs text-[#64748B] mt-1">
              نقاط داخل محدوده سبز: تست‌های سریع (زیر ۷۰ ثانیه) و پرتکرار
            </p>
          </div>

          <div className="bg-[#F8FAFC] rounded-md p-2">
            <svg
              viewBox={`0 0 ${scW} ${scH}`}
              direction="ltr"
              className="w-full h-auto"
              role="img"
              aria-label="نمودار پراکندگی سرعت حل و ارزش نمره مباحث"
            >
              <rect
                x={sx(35)}
                y={sy(102)}
                width={sx(70) - sx(35)}
                height={sy(91) - sy(102)}
                fill="#0F766E"
                fillOpacity="0.08"
                stroke="#0F766E"
                strokeOpacity="0.35"
                strokeDasharray="4 3"
                rx="3"
              />
              <text
                x={(sx(35) + sx(70)) / 2}
                y={sy(100.3)}
                textAnchor="middle"
                fontSize="10"
                fontWeight="600"
                fill="#0F766E"
              >
                اولویت بالا (سریع و پرسود)
              </text>

              {[85, 90, 95, 100].map((v) => (
                <g key={v}>
                  <line
                    x1={sPadL}
                    x2={scW - sPadR}
                    y1={sy(v)}
                    y2={sy(v)}
                    stroke="#E2E8F0"
                    strokeWidth="1"
                  />
                  <text
                    x={sPadL - 6}
                    y={sy(v) + 3.5}
                    textAnchor="end"
                    fontSize="9.5"
                    fill="#64748B"
                  >
                    {toPersianDigits(v)}٪
                  </text>
                </g>
              ))}
              {[40, 60, 80, 100, 120].map((s) => (
                <g key={s}>
                  <line
                    x1={sx(s)}
                    x2={sx(s)}
                    y1={sPadT}
                    y2={scH - sPadB}
                    stroke="#F1F5F9"
                    strokeWidth="1"
                  />
                  <text
                    x={sx(s)}
                    y={scH - sPadB + 15}
                    textAnchor="middle"
                    fontSize="9.5"
                    fill="#64748B"
                  >
                    {toPersianDigits(s)}ث
                  </text>
                </g>
              ))}

              <text
                x={(sPadL + scW - sPadR) / 2}
                y={scH - 6}
                textAnchor="middle"
                fontSize="10"
                fill="#475569"
                fontWeight="500"
              >
                زمان تقریبی حل هر تست (چپ‌تر = سریع‌تر)
              </text>

              {TOPIC_PATTERNS.map((p) => {
                const subj = SUBJECT_MAP[p.subject];
                const isSel = selectedPattern.id === p.id;
                const cx = sx(Math.max(38, Math.min(115, p.avgSeconds)));
                const cy = sy(Math.max(82, Math.min(100.5, p.roiScore)));
                return (
                  <g
                    key={`dot-${p.id}`}
                    className="cursor-pointer"
                    onClick={() => setSelectedPattern(p)}
                  >
                    {isSel && (
                      <circle cx={cx} cy={cy} r={10} fill={subj.color} fillOpacity="0.18" />
                    )}
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isSel ? 6 : 4.5}
                      fill={subj.color}
                      stroke="#FFFFFF"
                      strokeWidth="1.5"
                    />
                    <title>{`${p.subtopic} — سوددهی ${p.roiScore}% · زمان ${p.avgSeconds}ث`}</title>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Selected Pattern Detail Band (no nested border) */}
          <div className="pt-3 border-t border-[#E2E8F0] space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-sm sm:text-xs">
              <span className="font-semibold text-[#0F172A]">
                {selectedPattern.subtopic}{' '}
                <span className="font-normal text-[#64748B]">
                  ({SUBJECT_MAP[selectedPattern.subject].shortName})
                </span>
              </span>
              <span className="tabular-nums text-[#64748B]">
                {toPersianDigits(selectedPattern.avgSeconds)}ث / {toPersianDigits(selectedPattern.roiScore)}٪
              </span>
            </div>
            <p className="text-[15px] sm:text-xs leading-7 sm:leading-6 text-[#475569]">
              <RichText text={truncateRichText(selectedPattern.simpleStory, 165)} />
            </p>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pt-1">
              <span className="text-sm sm:text-xs leading-6 sm:leading-5 font-medium text-[#0F766E]">
                <RichText text={selectedPattern.quickTrick} />
              </span>
              <button
                type="button"
                onClick={() => onDrillTopic(selectedPattern.subject, selectedPattern.id)}
                className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#0F766E] px-4 min-h-[42px] sm:min-h-0 sm:py-1.5 sm:px-3 text-sm sm:text-xs font-semibold text-white hover:bg-[#115E59] transition-colors shrink-0 whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 sm:w-3 sm:h-3 fill-current" />
                تست بزن
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Dual-Line 12-Year Evolution Chart */}
      <section className="rounded-lg border border-[#E2E8F0] bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-3 pb-3 border-b border-[#E2E8F0]">
          <div>
            <h2 className="text-base sm:text-sm font-bold text-[#0F172A]">
              روند ۱۲ ساله تعداد سوالات و زمان هر تست (۱۳۹۴ تا ۱۴۰۵)
            </h2>
            <p className="text-sm sm:text-xs text-[#64748B] mt-1">
              تغییرات دفترچه در سال‌های ۱۴۰۲ و ۱۴۰۴ با خط‌چین مشخص شده است
            </p>
          </div>
          <div className="flex items-center gap-4 text-sm sm:text-xs text-[#475569]">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="w-3 h-0.5 bg-[#0F766E] inline-block" /> تعداد سوال
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="w-3 h-0.5 bg-[#B45309] inline-block" /> دقیقه به ازای هر سوال
            </span>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <svg
            viewBox={`0 0 ${trendW} ${trendH}`}
            direction="ltr"
            className="w-full min-w-[500px] max-h-[240px] h-auto mx-auto"
            role="img"
            aria-label="روند ۱۲ ساله تعداد سوالات و زمان هر سوال از ۱۳۹۴ تا ۱۴۰۵"
          >
            {[110, 120, 130, 140].map((v) => (
              <g key={v}>
                <line
                  x1={padL}
                  x2={trendW - padR}
                  y1={getYTotal(v)}
                  y2={getYTotal(v)}
                  stroke="#F1F5F9"
                  strokeWidth="1"
                />
                <text
                  x={padL - 7}
                  y={getYTotal(v) + 3.5}
                  textAnchor="end"
                  fontSize="9.5"
                  fill="#0F766E"
                >
                  {toPersianDigits(v)}
                </text>
              </g>
            ))}

            {[1.85, 1.92, 2.0].map((t) => (
              <text
                key={t}
                x={trendW - padR + 10}
                y={getYTime(t) + 3.5}
                textAnchor="start"
                fontSize="9.5"
                fontWeight="600"
                fill="#B45309"
              >
                {toPersianDigits(t.toFixed(2))}′
              </text>
            ))}

            <line
              x1={getX(8)}
              x2={getX(8)}
              y1={padT}
              y2={trendH - padB}
              stroke="#CBD5E1"
              strokeDasharray="3 3"
            />
            <line
              x1={getX(10)}
              x2={getX(10)}
              y1={padT}
              y2={trendH - padB}
              stroke="#0F766E"
              strokeOpacity="0.4"
              strokeDasharray="3 3"
            />

            <path d={totalPath} fill="none" stroke="#0F766E" strokeWidth="2.2" strokeLinejoin="round" />
            <path d={timePath} fill="none" stroke="#B45309" strokeWidth="2" strokeDasharray="5 3" strokeLinejoin="round" />

            {TREND_YEARS.map((d, i) => (
              <g key={d.year}>
                <circle cx={getX(i)} cy={getYTotal(d.total)} r={i >= 10 ? 4 : 2.8} fill="#0F766E" />
                <circle cx={getX(i)} cy={getYTime(d.minPerQ)} r={i >= 10 ? 3.5 : 2.4} fill="#B45309" />
                <text
                  x={getX(i)}
                  y={trendH - 12}
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight={i >= 10 ? '700' : '400'}
                  fill={i >= 10 ? '#0F172A' : '#64748B'}
                >
                  {toPersianDigits(String(d.year).slice(2))}
                </text>
              </g>
            ))}
          </svg>
        </div>
      </section>
    </div>
  );
}
