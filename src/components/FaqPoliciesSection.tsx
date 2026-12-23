import { useState } from 'react';
import { ArrowLeft, ChevronDown, ScrollText } from 'lucide-react';
import { HOME_FAQS, type PolicyKey } from '../utils/storeData';

interface FaqPoliciesSectionProps {
  onOpenPolicy: (key: PolicyKey) => void;
}

const QUESTION_RED_CLASS = 'text-[#8C0C10] dark:text-[#EF5350]';

export function FaqPoliciesSection({ onOpenPolicy }: FaqPoliciesSectionProps) {
  const [openId, setOpenId] = useState<string>(HOME_FAQS[0].id);

  return (
    <section
      id="faq-section"
      aria-labelledby="faq-heading"
      className="rp-cv-section border-b border-[#14171F]/8 bg-white px-4 py-12 sm:px-6 sm:py-16 dark:border-white/8 dark:bg-[#11151D]"
    >
      <div className="mx-auto max-w-3xl">
        {/* Centered Header */}
        <div className="text-center">
          <p className="text-xs font-bold text-[#8C0C10] dark:text-[#EF5350]">
            كل ما تحتاج معرفته قبل الشحن
          </p>
          <h2
            id="faq-heading"
            className="font-display mt-1 text-2xl font-extrabold text-[#8C0C10] sm:text-[1.85rem] dark:text-[#EF5350]"
          >
            الأسئلة الشائعة
          </h2>
          <p className="mt-1.5 text-xs font-medium text-[#1F2430] sm:text-sm dark:text-[#A8B0BE]">
            إجابات سريعة وواضحة حول شحن شدات ببجي موبايل وطرق الدفع داخل مصر
          </p>
        </div>

        {/* Centered Sleek Accordion List — Pure CSS Grid Collapse (Zero Forced Reflow / Zero motion/react) */}
        <div className="mt-7 space-y-3">
          {HOME_FAQS.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div
                key={item.id}
                className={`overflow-hidden rounded-[20px] border transition-colors ${
                  isOpen
                    ? 'border-[#14171F]/16 bg-[#F8F9FB] dark:border-white/18 dark:bg-[#181D29]'
                    : 'border-[#14171F]/8 bg-white dark:border-white/10 dark:bg-[#141822]'
                }`}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`faq-panel-${item.id}`}
                  onClick={() => setOpenId(isOpen ? '' : item.id)}
                  className="tap-press flex min-h-[56px] w-full items-center justify-between gap-4 px-5 py-4 text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C0C10]/40"
                >
                  <span
                    className={`font-display text-sm font-bold sm:text-[15px] ${QUESTION_RED_CLASS}`}
                  >
                    {item.questionAr}
                  </span>
                  <ChevronDown
                    aria-hidden="true"
                    className={`h-5 w-5 shrink-0 transition-transform duration-200 ${QUESTION_RED_CLASS} ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    strokeWidth={2.2}
                  />
                </button>

                <div
                  id={`faq-panel-${item.id}`}
                  className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                    isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                  }`}
                >
                  <div className="overflow-hidden">
                    <p className="border-t border-[#14171F]/8 px-5 pt-3.5 pb-4 text-right text-sm leading-relaxed font-medium text-[#1F2430] dark:border-white/10 dark:text-[#B4BCCB]">
                      {item.answerAr}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Store Policies & Guarantee Strip */}
        <div className="mt-9 flex flex-col items-center justify-center gap-3.5 rounded-[24px] bg-[#F4F6F9] px-6 py-7 text-center dark:bg-[#171C27]">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#8C0C10] shadow-xs dark:bg-[#222838] dark:text-[#EF5350]">
            <ScrollText aria-hidden="true" className="h-6 w-6" strokeWidth={2.1} />
          </div>

          <div className="max-w-md">
            <p className="font-display text-base font-extrabold text-[#8C0C10] dark:text-[#EF5350]">
              سياسات المتجر وضمان الاسترجاع
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#475061] sm:text-sm dark:text-[#A8B0BE]">
              اطّلع على سياسة الاسترجاع والشروط والأحكام وحماية الخصوصية في صفحة مستقلة.
            </p>
          </div>

          <button
            type="button"
            data-testid="open-policy-refund"
            onClick={() => onOpenPolicy('refund')}
            className="tap-press btn-crimson-gradient mt-1 inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl px-6 text-xs font-bold text-white whitespace-nowrap shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C0C10] focus-visible:ring-offset-2 sm:text-sm"
          >
            <span>عرض السياسات والضمان</span>
            <ArrowLeft aria-hidden="true" className="h-4 w-4" strokeWidth={2.2} />
          </button>
        </div>
      </div>
    </section>
  );
}
