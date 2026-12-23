import { FileText, Moon, ShieldCheck, ShoppingBag, Sun, ArrowRight } from 'lucide-react';
import { RedPowerRibbonLogo } from './RedPowerLogo';
import { getResponsiveImageProps } from '../utils/responsiveImages';
import {
  POLICY_DOCUMENTS,
  UC_600_ASSET,
  UC_60_ASSET,
  type PolicyKey,
} from '../utils/storeData';

interface PolicyPageViewProps {
  activePolicyKey: PolicyKey;
  isDark?: boolean;
  onToggleTheme?: () => void;
  onSelectPolicy: (key: PolicyKey) => void;
  onStartTopUp: () => void;
  onBackHome: () => void;
}

const POLICY_TABS: readonly { key: PolicyKey; labelAr: string }[] = [
  { key: 'refund', labelAr: 'سياسة الاسترجاع والاستبدال' },
  { key: 'terms', labelAr: 'الشروط والأحكام' },
  { key: 'privacy', labelAr: 'سياسة الخصوصية' },
  { key: 'faq', labelAr: 'الأسئلة الشائعة' },
];

export function PolicyPageView({
  activePolicyKey,
  isDark = false,
  onToggleTheme,
  onSelectPolicy,
  onStartTopUp,
  onBackHome,
}: PolicyPageViewProps) {
  const activeDoc = POLICY_DOCUMENTS[activePolicyKey];

  return (
    <div
      data-testid="policy-page-view"
      className="relative min-h-screen overflow-x-clip bg-[#F3F5F8] text-[#14171F] dark:bg-[#0B0D12] dark:text-[#F2F4F8]"
    >
      {/* Subtle Decorative Floating UC Accents */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden opacity-25 dark:opacity-18">
        <img
          {...getResponsiveImageProps(UC_600_ASSET, '128px')}
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute top-28 left-8 h-24 w-auto -rotate-6 object-contain blur-[0.5px] sm:h-32"
        />
        <img
          {...getResponsiveImageProps(UC_60_ASSET, '112px')}
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute right-8 bottom-16 h-20 w-auto rotate-12 object-contain blur-[0.5px] sm:h-28"
        />
      </div>

      {/* Same Clean Non-Sticky Floating Top Row as Home: Controls Right, Logo Left */}
      <div className="relative z-20 mx-auto flex h-18 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:h-20 sm:px-6">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBackHome}
            className="tap-press inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#14171F]/12 bg-white/85 px-3.5 text-xs font-bold text-[#14171F] shadow-2xs backdrop-blur-md sm:text-sm dark:border-white/12 dark:bg-[#1A1F2B]/85 dark:text-[#F2F4F8]"
          >
            <ArrowRight className="h-4 w-4" strokeWidth={2.1} />
            <span>الرئيسية</span>
          </button>

          <button
            type="button"
            onClick={onStartTopUp}
            className="tap-press btn-crimson-gradient inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold text-white shadow-xs"
          >
            <ShoppingBag className="h-3.5 w-3.5" strokeWidth={2.2} />
            <span>اشحن الآن</span>
          </button>

          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'التبديل للوضع الفاتح' : 'التبديل للوضع الداكن'}
              className="tap-press flex h-10 w-10 items-center justify-center rounded-xl border border-[#14171F]/12 bg-white/85 text-[#14171F] shadow-2xs backdrop-blur-md dark:border-white/12 dark:bg-[#1A1F2B]/85 dark:text-[#F2F4F8]"
            >
              {isDark ? (
                <Sun className="h-[18px] w-[18px]" strokeWidth={1.9} />
              ) : (
                <Moon className="h-[18px] w-[18px]" strokeWidth={1.9} />
              )}
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onBackHome}
          data-testid="policy-back-home-btn"
          aria-label="العودة للرئيسية — Red Power"
          className="tap-press inline-flex shrink-0 items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C0C10]"
        >
          <RedPowerRibbonLogo heightClass="h-5 sm:h-6" />
        </button>
      </div>

      <main className="relative z-10 mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Sidebar Navigation */}
          <aside className="lg:col-span-4">
            <div className="rounded-[24px] border border-[#14171F]/10 bg-white/95 p-4 text-center shadow-2xs backdrop-blur-md lg:sticky lg:top-8 dark:border-white/10 dark:bg-[#141822]/95">
              <p className="px-2 text-center text-xs font-bold text-[#8C0C10] dark:text-[#EF5350]">
                وثائق Red Power مصر
              </p>
              <nav aria-label="قائمة السياسات" className="mt-3 flex flex-col gap-1.5">
                {POLICY_TABS.map((tab) => {
                  const isActive = tab.key === activePolicyKey;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => onSelectPolicy(tab.key)}
                      data-testid={`policy-tab-${tab.key}`}
                      className={`tap-press flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-3.5 text-center text-sm font-bold ${
                        isActive
                          ? 'bg-[#14171F] text-white dark:bg-white dark:text-[#14171F]'
                          : 'bg-[#F4F6F9] text-[#475061] dark:bg-[#1B202D] dark:text-[#B4BCCB]'
                      }`}
                    >
                      <span className="flex items-center justify-center gap-2">
                        <FileText className="h-4 w-4 shrink-0" strokeWidth={2} />
                        <span>{tab.labelAr}</span>
                      </span>
                    </button>
                  );
                })}
              </nav>

              <div className="mt-4 flex flex-col items-center rounded-2xl border border-[#14171F]/8 bg-[#F4F6F9] p-4 text-center dark:border-white/10 dark:bg-[#1B202D]">
                <div className="flex items-center justify-center gap-2 text-[#14171F] dark:text-[#F2F4F8]">
                  <ShieldCheck className="h-4.5 w-4.5" strokeWidth={2.2} />
                  <p className="text-xs font-bold">ضمان 100% للعميل</p>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#475061] dark:text-[#A8B0BE]">
                  لا نطلب كلمة مرور حسابك أبداً. كل عملية شحن موثّقة برقم عملية فريد RP داخل حسابك.
                </p>
              </div>
            </div>
          </aside>

          {/* Main Document Canvas */}
          <article className="rounded-[26px] border border-[#14171F]/10 bg-white/95 p-6 text-right shadow-2xs backdrop-blur-md sm:p-9 lg:col-span-8 dark:border-white/10 dark:bg-[#141822]/95">
            <div className="border-b border-[#14171F]/8 pb-5 text-center dark:border-white/10">
              <p className="text-xs font-bold text-[#8C0C10] dark:text-[#EF5350]">
                وثيقة رسمية · Red Power
              </p>
              <h1 className="font-display mt-1.5 text-2xl font-bold text-[#14171F] sm:text-3xl dark:text-[#F2F4F8]">
                {activeDoc.titleAr}
              </h1>
              <p className="mt-2 text-xs font-medium text-[#6C7689] dark:text-[#848FA3]">
                {activeDoc.updatedAr}
              </p>
            </div>

            <div className="mt-6 space-y-4">
              {activeDoc.sections.map((section, idx) => (
                <section
                  key={section.headingAr}
                  className="rounded-2xl border border-[#14171F]/8 bg-[#F7F8FA] p-5 dark:border-white/10 dark:bg-[#1B202D]"
                >
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-mono-num text-xs font-bold text-[#8C0C10] dark:text-[#EF5350]">
                      0{idx + 1}
                    </span>
                    <h2 className="font-display text-base font-bold text-[#14171F] dark:text-[#F2F4F8]">
                      {section.headingAr}
                    </h2>
                  </div>
                  <p className="mt-2.5 text-sm leading-[1.85] font-medium text-[#475061] dark:text-[#B4BCCB]">
                    {section.bodyAr}
                  </p>
                </section>
              ))}
            </div>

            <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#14171F]/10 bg-[#F4F6F9] p-5 sm:flex-row sm:items-center dark:border-white/10 dark:bg-[#1B202D]">
              <div>
                <p className="font-display text-sm font-bold text-[#14171F] dark:text-[#F2F4F8]">
                  مستعد لبدء شحن شداتك بأمان؟
                </p>
                <p className="mt-0.5 text-xs text-[#475061] dark:text-[#A8B0BE]">
                  تنفيذ خلال 10–15 دقيقة مع متابعة فورية من حسابك.
                </p>
              </div>
              <button
                type="button"
                onClick={onStartTopUp}
                className="tap-press btn-crimson-gradient inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-xl px-5 text-xs font-bold text-white shadow-xs"
              >
                <ShoppingBag className="h-4 w-4" strokeWidth={2.2} />
                <span>اشحن الآن</span>
              </button>
            </div>
          </article>
        </div>
      </main>
    </div>
  );
}
