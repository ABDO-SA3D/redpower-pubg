import { Check } from 'lucide-react';
import {
  DEFAULT_SITE_CONTENT,
  PUBG_C130_PLANE_ASSET,
  PUBG_LOGO_WHITE_ASSET,
  RED_POWER_LOGO_ASSET,
  UC_1800_ASSET,
  UC_600_ASSET,
  UC_60_ASSET,
  UC_8100_ASSET,
  type SiteContentConfig,
} from '../utils/storeData';
import { getResponsiveImageProps } from '../utils/responsiveImages';

interface HowItWorksSectionProps {
  siteContent?: SiteContentConfig;
}

/** Slanted multi-bar parallelogram divider matching Red Power's angled identity */
function SlantedSlashDivider() {
  return (
    <span aria-hidden="true" className="inline-flex items-center gap-[3px]">
      <span className="h-3.5 w-[4px] -skew-x-[24deg] rounded-[1px] bg-[#D6363F]" />
      <span className="h-3 w-[3.5px] -skew-x-[24deg] rounded-[1px] bg-[#DFB962]/85" />
      <span className="h-2.5 w-[3px] -skew-x-[24deg] rounded-[1px] bg-white/30" />
    </span>
  );
}

function PubgMarqueeRibbon({ items }: { items: readonly string[] }) {
  const safeItems = items.length > 0 ? items : DEFAULT_SITE_CONTENT.marqueeItems;
  const redLogoProps = getResponsiveImageProps(RED_POWER_LOGO_ASSET, '80px');
  const pubgWhiteProps = getResponsiveImageProps(PUBG_LOGO_WHITE_ASSET, '40px');

  const renderSegment = (prefix: string) => (
    <div className="flex shrink-0 items-center gap-6 px-3 sm:gap-7 sm:px-4">
      {/* Red Power Official Logo */}
      <div className="flex items-center gap-6 sm:gap-7">
        <img
          {...redLogoProps}
          alt="Red Power"
          loading="lazy"
          decoding="async"
          className="h-4.5 w-auto object-contain opacity-95 sm:h-5"
        />
        <SlantedSlashDivider />
      </div>

      {/* PUBG Mobile Official Logo */}
      <div className="flex items-center gap-6 sm:gap-7">
        <img
          {...pubgWhiteProps}
          alt="PUBG Mobile"
          loading="lazy"
          decoding="async"
          className="h-4 w-auto object-contain opacity-95 sm:h-4.5"
        />
        <SlantedSlashDivider />
      </div>

      {safeItems.map((label, idx) => {
        const isEn = /^[A-Za-z0-9\s&.+·\-()]+$/.test(label);
        const isPromo = label.includes('RP10') || label.includes('هدية') || label.includes('خصم');
        return (
          <div key={`${prefix}-${idx}`} className="flex items-center gap-6 sm:gap-7">
            <span
              dir={isEn ? 'ltr' : 'rtl'}
              className={`whitespace-nowrap text-[11px] font-extrabold tracking-wider sm:text-xs ${
                isEn
                  ? 'font-brand-en text-[#F2F4F8]'
                  : isPromo
                    ? 'text-[#F5D27A]'
                    : 'text-[#E2E8F0]'
              }`}
            >
              {label}
            </span>
            <SlantedSlashDivider />
          </div>
        );
      })}
    </div>
  );

  return (
    <div
      dir="ltr"
      aria-hidden="true"
      data-testid="pubg-marquee-ribbon"
      className="rp-marquee-wrap relative overflow-hidden border-y border-[#8C0C10]/35 bg-[#11151E] py-2 text-white select-none"
    >
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-[#11151E] to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-[#11151E] to-transparent" />
      <div className="rp-marquee-track">
        {renderSegment('a')}
        {renderSegment('b')}
      </div>
    </div>
  );
}

const STEPS = [
  {
    num: '1',
    badgeAr: 'تأكيد الـ ID',
    titleAr: 'أدخل معرف اللاعب (ID)',
    descAr: 'اكتب رقم الـ ID فقط ليظهر لك اسم وحساب ببجي مباشرة بدون كلمة مرور.',
    visual: 'id' as const,
  },
  {
    num: '2',
    badgeAr: 'اختيار الباقة',
    titleAr: 'اختر الشدات أو الاشتراك',
    descAr: 'شدات UC الأصلية والرويال باس وPrime بأسعار مصرية واضحة ومحدثة.',
    visual: 'pack' as const,
  },
  {
    num: '3',
    badgeAr: '10–15 دقيقة',
    titleAr: 'حوّل واستلم شداتك فوراً',
    descAr: 'ادفع بإنستا باي أو محفظتك وأرفق الإيصال لتصلك الشدات مباشرة لحسابك.',
    visual: 'deliver' as const,
  },
] as const;

function RealAssetStepVisual({
  visual,
  step1Src,
  gameIconSrc,
}: {
  visual: 'id' | 'pack' | 'deliver';
  step1Src: string;
  gameIconSrc: string;
}) {
  if (visual === 'id') {
    const step1Props = getResponsiveImageProps(step1Src, '98px');
    return (
      <div className="relative flex h-24 w-full items-center justify-center sm:h-26">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 h-18 rounded-full bg-[radial-gradient(circle,rgba(140,12,16,0.14)_0%,rgba(148,163,184,0.18)_48%,transparent_74%)] blur-lg dark:bg-[radial-gradient(circle,rgba(201,42,50,0.2)_0%,rgba(148,163,184,0.12)_50%,transparent_74%)]"
        />
        <img
          {...step1Props}
          alt="تأكيد حساب ببجي ببطاقة المعرف (ID)"
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="relative z-10 h-20 w-auto object-contain drop-shadow-[0_14px_20px_rgba(15,19,28,0.26)] sm:h-22 dark:drop-shadow-[0_16px_24px_rgba(0,0,0,0.55)]"
        />
      </div>
    );
  }

  if (visual === 'pack') {
    const uc60Props = getResponsiveImageProps(UC_60_ASSET, '64px');
    const uc600Props = getResponsiveImageProps(UC_600_ASSET, '96px');
    const uc1800Props = getResponsiveImageProps(UC_1800_ASSET, '72px');
    return (
      <div className="relative flex h-24 w-full items-center justify-center sm:h-26">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 h-18 rounded-full bg-[radial-gradient(circle,rgba(198,147,43,0.18)_0%,transparent_72%)] blur-lg"
        />
        <img
          {...uc60Props}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          className="relative z-0 -ml-3 h-12 w-auto -rotate-12 object-contain opacity-90 drop-shadow-[0_10px_14px_rgba(15,19,28,0.2)] sm:h-13"
        />
        <img
          {...uc600Props}
          alt="باقات شدات ببجي UC الأصلية"
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="relative z-10 h-19 w-auto object-contain drop-shadow-[0_14px_20px_rgba(15,19,28,0.28)] sm:h-20"
        />
        <img
          {...uc1800Props}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          className="relative z-0 -mr-3 h-14 w-auto rotate-12 object-contain opacity-90 drop-shadow-[0_10px_14px_rgba(15,19,28,0.2)] sm:h-15"
        />
      </div>
    );
  }

  const uc8100Props = getResponsiveImageProps(UC_8100_ASSET, '96px');
  const gameIconProps = getResponsiveImageProps(gameIconSrc, '40px');
  return (
    <div className="relative flex h-24 w-full items-center justify-center gap-3 sm:h-26">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-10 h-18 rounded-full bg-[radial-gradient(circle,rgba(140,12,16,0.12)_0%,transparent_72%)] blur-lg"
      />
      <div className="relative z-10 flex items-center">
        <img
          {...uc8100Props}
          alt="استلام شدات ببجي السريع"
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="h-19 w-auto object-contain drop-shadow-[0_14px_20px_rgba(15,19,28,0.26)] sm:h-20"
        />
        <img
          {...gameIconProps}
          alt="PUBG Mobile"
          loading="lazy"
          decoding="async"
          className="-mr-4 mt-7 h-10 w-10 rounded-xl object-cover shadow-[0_8px_16px_rgba(15,19,28,0.3)] ring-2 ring-white dark:ring-[#141822]"
        />
        <span className="absolute -top-0.5 right-0 flex h-5.5 w-5.5 items-center justify-center rounded-full bg-[#14171F] text-white shadow-sm ring-2 ring-white dark:bg-white dark:text-[#14171F] dark:ring-[#141822]">
          <Check aria-hidden="true" className="h-3 w-3" strokeWidth={2.8} />
        </span>
      </div>
    </div>
  );
}

/** GPU-Composited PUBG C-130 Cargo Plane gliding smoothly via transform: translate3d */
function AnimatedPubgFlightRoute() {
  const planeProps = getResponsiveImageProps(PUBG_C130_PLANE_ASSET, '64px');
  return (
    <div
      aria-hidden="true"
      data-testid="steps-plane-flight"
      className="pointer-events-none absolute inset-x-[4%] -top-7 z-30 hidden h-16 overflow-hidden md:block"
    >
      {/* Subtle Tactical Flight Path Line */}
      <svg
        viewBox="0 0 900 40"
        fill="none"
        preserveAspectRatio="none"
        className="mt-3 h-8 w-full opacity-30"
      >
        <path
          d="M 885 20 L 15 20"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeDasharray="6 6"
          className="text-[#8C0C10] dark:text-[#EF5350]"
        />
      </svg>

      {/* C-130 Cargo Plane animated strictly with GPU transform/opacity */}
      <div className="rp-anim-plane absolute inset-0 flex items-center justify-center">
        <img
          {...planeProps}
          alt=""
          loading="lazy"
          decoding="async"
          className="relative z-10 h-15 w-auto object-contain drop-shadow-[0_14px_14px_rgba(15,19,28,0.42)] dark:drop-shadow-[0_14px_18px_rgba(0,0,0,0.75)]"
        />
        <div className="pointer-events-none -mr-2 flex flex-col gap-5 opacity-60">
          <span className="h-[2px] w-14 rounded-full bg-gradient-to-l from-transparent via-[#94A3B8]/60 to-white/90 dark:to-white/75" />
          <span className="h-[2px] w-14 rounded-full bg-gradient-to-l from-transparent via-[#94A3B8]/60 to-white/90 dark:to-white/75" />
        </div>
      </div>
    </div>
  );
}

export function HowItWorksSection({ siteContent = DEFAULT_SITE_CONTENT }: HowItWorksSectionProps) {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      data-testid="how-it-works-section"
      className="rp-cv-section overflow-x-clip border-b border-[#14171F]/8 bg-[#F4F6F9] dark:border-white/8 dark:bg-[#0E1118]"
    >
      {/* Sleek Moving PUBG + Red Power Tactical Marquee Separating Hero & Steps */}
      <PubgMarqueeRibbon items={siteContent.marqueeItems} />

      <div className="mx-auto max-w-6xl px-4 pt-3 pb-5 sm:px-6 sm:pt-3.5 sm:pb-6">
        <div className="mx-auto max-w-xl text-center">
          <p className="text-xs font-bold text-[#14171F] dark:text-[#B4BCCB]">
            {siteContent.stepsEyebrow}
          </p>
          <h2
            id="how-it-works-heading"
            className="font-display mt-0.5 text-xl font-bold text-[#14171F] sm:text-[1.65rem] dark:text-[#F2F4F8]"
          >
            {siteContent.stepsTitle}
          </h2>
          <p className="mt-1 text-xs font-medium text-[#1F2430] sm:text-[13px] dark:text-[#A8B0BE]">
            {siteContent.stepsSubtitle}
          </p>
        </div>

        <div className="relative mt-5 grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
          {/* Animated PUBG Supply Plane Flying Across Step 1 -> Step 2 -> Step 3 */}
          <AnimatedPubgFlightRoute />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-18 right-[16%] left-[16%] hidden border-t border-dashed border-[#14171F]/14 md:block dark:border-white/12"
          />

          {STEPS.map((item) => (
            <article
              key={item.num}
              className="relative z-10 flex flex-col items-center overflow-hidden rounded-[20px] border border-[#14171F]/8 bg-white px-5 py-4 text-center shadow-[0_14px_32px_-24px_rgba(15,19,28,0.18)] dark:border-white/10 dark:bg-[#141822]"
            >
              <div className="relative z-10 flex w-full items-center justify-between">
                <span className="font-mono-num flex h-6.5 w-6.5 items-center justify-center rounded-full bg-[#14171F] text-xs font-bold text-white shadow-xs dark:bg-white dark:text-[#14171F]">
                  {item.num}
                </span>
                <span className="rounded-lg border border-[#14171F]/10 bg-[#F4F6F9] px-2.5 py-0.5 text-[11px] font-bold text-[#14171F] dark:border-white/10 dark:bg-[#1B202D] dark:text-[#F2F4F8]">
                  {item.badgeAr}
                </span>
              </div>

              <div className="relative z-10 mt-1 w-full">
                <RealAssetStepVisual
                  visual={item.visual}
                  step1Src={siteContent.siteImages.step1Visual}
                  gameIconSrc={siteContent.siteImages.gameIcon}
                />
              </div>

              <div className="relative z-10 mt-1.5 flex flex-col items-center text-center">
                <h3 className="font-display text-sm font-bold text-[#14171F] sm:text-base dark:text-[#F2F4F8]">
                  {item.titleAr}
                </h3>
                <p className="mt-1 max-w-[270px] text-[11.5px] leading-relaxed text-[#1F2430] sm:text-xs dark:text-[#A8B0BE]">
                  {item.descAr}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
