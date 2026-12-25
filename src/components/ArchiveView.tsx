import {ExternalLink, FileCheck2, FileText} from 'lucide-react';
import {ARCHIVE_BOOKLETS} from '../data/examArchive';
import {toPersianDigits} from '../utils/scoring';

export function ArchiveView() {
  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl sm:text-[26px] font-bold text-[#0F172A] leading-9">
          بانک دفترچه‌ها و کلیدهای رسمی (۱۳۹۴ تا ۱۴۰۵)
        </h1>
        <p className="text-[15px] sm:text-sm leading-7 text-[#475569]">
          همه ۲۴ فایل PDF پیوست‌شده شامل ۱۲ دفترچه سوال و ۱۲ کلید سنجش همین‌جا در دسترس است.
        </p>
      </div>

      {/* Mobile Stacked Cards (No sideways scrolling table) */}
      <div className="md:hidden space-y-3">
        {ARCHIVE_BOOKLETS.map((b) => (
          <article
            key={`mob-${b.year}`}
            className="rounded-lg border border-[#E2E8F0] bg-white p-4 space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#0F172A] tabular-nums">
                  کنکور {toPersianDigits(b.year)}
                </h2>
                <div className="text-sm text-[#64748B] mt-0.5">{b.dateLabel}</div>
              </div>
              <span className="font-mono text-sm font-semibold text-[#475569] bg-[#F1F5F9] px-2.5 py-1 rounded-sm">
                {b.controlCode}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#475569] tabular-nums">
              <span>{toPersianDigits(b.totalQuestions)} سوال</span>
              <span>{toPersianDigits(b.durationMinutes)} دقیقه</span>
              <span className={b.keyComplete ? 'text-[#15803D] font-medium' : 'text-[#B45309] font-medium'}>
                {b.keyCoverage}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <a
                href={b.bookletFile}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white min-h-[44px] px-3 text-sm font-semibold text-[#0F172A] active:bg-[#F1F5F9] transition-colors"
              >
                <FileText className="w-4 h-4 text-[#0F766E] shrink-0" />
                دفترچه
              </a>
              <a
                href={b.keyFile}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white min-h-[44px] px-3 text-sm font-semibold text-[#0F172A] active:bg-[#F1F5F9] transition-colors"
              >
                <FileCheck2 className="w-4 h-4 text-[#15803D] shrink-0" />
                کلید رسمی
              </a>
            </div>
          </article>
        ))}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block rounded-lg border border-[#E2E8F0] bg-white overflow-x-auto">
        <table className="w-full min-w-[680px] text-sm">
          <thead>
            <tr className="bg-[#F8FAFC] text-[#64748B] border-b border-[#E2E8F0]">
              <th className="py-3 px-4 text-right font-semibold">سال آزمون</th>
              <th className="py-3 px-3 text-center font-semibold">کد دفترچه</th>
              <th className="py-3 px-3 text-center font-semibold">تعداد سوال</th>
              <th className="py-3 px-3 text-center font-semibold">زمان</th>
              <th className="py-3 px-3 text-center font-semibold">پوشش کلید</th>
              <th className="py-3 px-4 text-left font-semibold">دانلود / مشاهده</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F5F9]">
            {ARCHIVE_BOOKLETS.map((b) => (
              <tr key={b.year} className="hover:bg-[#F8FAFC] transition-colors">
                <td className="py-3 px-4">
                  <div className="font-semibold text-[#0F172A] tabular-nums">
                    کنکور {toPersianDigits(b.year)}
                  </div>
                  <div className="text-xs text-[#64748B]">{b.dateLabel}</div>
                </td>
                <td className="py-3 px-3 text-center font-mono text-xs text-[#475569]">
                  {b.controlCode}
                </td>
                <td className="py-3 px-3 text-center tabular-nums text-[#0F172A]">
                  {toPersianDigits(b.totalQuestions)}
                </td>
                <td className="py-3 px-3 text-center tabular-nums text-[#475569]">
                  {toPersianDigits(b.durationMinutes)} دقیقه
                </td>
                <td className="py-3 px-3 text-center">
                  <span
                    className={`text-xs font-medium ${
                      b.keyComplete ? 'text-[#15803D]' : 'text-[#B45309]'
                    }`}
                  >
                    {b.keyCoverage}
                  </span>
                </td>
                <td className="py-3 px-4">
                  <div className="flex items-center justify-end gap-2">
                    <a
                      href={b.bookletFile}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-[#F1F5F9] transition-colors whitespace-nowrap"
                    >
                      <FileText className="w-3.5 h-3.5 text-[#0F766E] shrink-0" />
                      دفترچه
                      <ExternalLink className="w-3 h-3 text-[#94A3B8] shrink-0" />
                    </a>
                    <a
                      href={b.keyFile}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-[#F1F5F9] transition-colors whitespace-nowrap"
                    >
                      <FileCheck2 className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                      کلید
                      <ExternalLink className="w-3 h-3 text-[#94A3B8] shrink-0" />
                    </a>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-sm sm:text-xs leading-7 sm:leading-6 text-[#64748B]">
        در کلیدهای سال ۱۳۹۴ تا ۱۳۹۹ بخش طراحی (سوالات ۱۰۱ یا ۱۰۶ به بعد) در فایل اسکن‌شده اصلی خالی بوده، اما کلیدهای ۱۴۰۰ تا ۱۴۰۵ (۷۵۰ سوال) به‌صورت کامل در تحلیل آماری صفحه اصلی محاسبه شده‌اند.
      </p>
    </div>
  );
}
