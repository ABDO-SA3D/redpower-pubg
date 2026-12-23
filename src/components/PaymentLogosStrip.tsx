import instapayLogo1x from '../assets/logos/instapay-1x.webp';
import instapayLogo2x from '../assets/logos/instapay-2x.webp';
import vodafoneLogo from '../assets/logos/vodafone.svg';
import orangeLogo from '../assets/logos/orange.svg';
import eandLogo from '../assets/logos/eand.svg';
import weLogo from '../assets/logos/we.svg';
import {
  PAYMENT_PROVIDERS,
  PUBG_FROST_MODE_ASSET,
  type WalletProviderId,
} from '../utils/storeData';
import { getResponsiveImageProps } from '../utils/responsiveImages';

export interface OfficialLogoSpec {
  src: string;
  srcSet?: string;
  alt: string;
  maxW: string;
  width: number;
  height: number;
}

export const OFFICIAL_LOGO_MAP: Record<WalletProviderId, OfficialLogoSpec> = {
  instapay: {
    src: instapayLogo1x,
    srcSet: `${instapayLogo1x} 1x, ${instapayLogo2x} 2x`,
    alt: 'InstaPay Egypt',
    maxW: 'max-w-[92px]',
    width: 89,
    height: 56,
  },
  vodafone: {
    src: vodafoneLogo,
    alt: 'Vodafone Cash',
    maxW: 'max-w-[100px]',
    width: 100,
    height: 32,
  },
  orange: {
    src: orangeLogo,
    alt: 'Orange Cash',
    maxW: 'max-w-[32px]',
    width: 32,
    height: 32,
  },
  etisalat: {
    src: eandLogo,
    alt: 'e& Cash',
    maxW: 'max-w-[82px]',
    width: 82,
    height: 32,
  },
  wepay: {
    src: weLogo,
    alt: 'WE Pay',
    maxW: 'max-w-[36px]',
    width: 36,
    height: 32,
  },
};

export function ProviderIcon({
  providerId,
  size = 28,
}: {
  providerId: WalletProviderId;
  size?: number;
}) {
  const logo = OFFICIAL_LOGO_MAP[providerId];
  return (
    <span
      style={{ width: size + 16, height: size + 6 }}
      className="inline-flex shrink-0 items-center justify-center bg-transparent"
    >
      <img
        src={logo.src}
        srcSet={logo.srcSet}
        alt={logo.alt}
        width={logo.width}
        height={logo.height}
        loading="lazy"
        decoding="async"
        className="h-full w-full object-contain"
      />
    </span>
  );
}

export function InstaPayLogoMark({ compact = false }: { compact?: boolean }) {
  const logo = OFFICIAL_LOGO_MAP.instapay;
  return (
    <div
      className={`inline-flex items-center justify-center bg-transparent ${
        compact ? 'h-7 px-1' : 'h-9 px-1.5'
      }`}
    >
      <img
        src={logo.src}
        srcSet={logo.srcSet}
        alt="InstaPay"
        width={logo.width}
        height={logo.height}
        loading="lazy"
        decoding="async"
        className="h-full w-auto max-w-[68px] object-contain"
      />
    </div>
  );
}

export function EgyptWalletsMarks({ compact = false }: { compact?: boolean }) {
  const wallets: Array<{ id: WalletProviderId; maxW: string }> = [
    { id: 'vodafone', maxW: 'max-w-[74px]' },
    { id: 'orange', maxW: 'max-w-[26px]' },
    { id: 'etisalat', maxW: 'max-w-[62px]' },
    { id: 'wepay', maxW: 'max-w-[28px]' },
  ];

  return (
    <div className="flex flex-wrap items-center gap-3">
      {wallets.map((w) => {
        const logo = OFFICIAL_LOGO_MAP[w.id];
        return (
          <div
            key={w.id}
            className={`inline-flex items-center justify-center bg-transparent ${
              compact ? 'h-7 px-0.5' : 'h-9 px-1'
            }`}
          >
            <img
              src={logo.src}
              alt={logo.alt}
              width={logo.width}
              height={logo.height}
              loading="lazy"
              decoding="async"
              className={`h-full w-auto object-contain ${w.maxW}`}
            />
          </div>
        );
      })}
    </div>
  );
}

export function PaymentLogosStrip() {
  const frostBackdropProps = getResponsiveImageProps(PUBG_FROST_MODE_ASSET, '100vw');

  return (
    <section
      id="payment-section"
      aria-labelledby="payment-heading"
      className="rp-cv-section relative overflow-hidden border-b border-[#14171F]/8 bg-[#ECEFF4] px-4 py-10 sm:px-6 sm:py-14 dark:border-white/8 dark:bg-[#0B0D12]"
    >
      {/* Visible Backdrop Layer Behind the Ultra-Transparent Frosted Glass Strip */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <img
          {...frostBackdropProps}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center opacity-28 grayscale-[25%] dark:opacity-48 dark:grayscale-[20%]"
        />
        <div className="absolute -top-16 -right-16 h-64 w-64 rounded-full bg-[#8C0C10]/26 blur-3xl dark:bg-[#A31116]/52" />
        <div className="absolute -bottom-20 -left-16 h-72 w-72 rounded-full bg-[#64748B]/32 blur-3xl dark:bg-[#38BDF8]/30" />
        <div className="absolute inset-0 bg-gradient-to-b from-white/44 via-white/24 to-white/48 dark:from-[#0B0D12]/48 dark:via-[#0B0D12]/28 dark:to-[#0B0D12]/54" />
      </div>

      <div className="relative z-10 mx-auto max-w-6xl">
        <div className="mx-auto max-w-xl text-center">
          <p className="text-xs font-bold text-[#14171F] dark:text-[#CBD5E1]">طرق الدفع المعتمدة</p>
          <h2
            id="payment-heading"
            className="font-display mt-1 text-2xl font-bold text-[#14171F] sm:text-[1.75rem] dark:text-[#F2F4F8]"
          >
            الدفع داخل مصر
          </h2>
          <p className="mt-1.5 text-xs font-medium text-[#1F2430] dark:text-[#CBD5E1]">
            إنستا باي بدون عمولة · المحافظ الإلكترونية +5 ج.م رسوم تحويل
          </p>
        </div>

        {/* Single Unified Ultra-Transparent Frosted Glass Strip — ZERO individual boxes behind logos */}
        <div className="mt-6 grid grid-cols-2 overflow-hidden rounded-[24px] border border-white/65 bg-white/34 shadow-[0_22px_54px_-22px_rgba(15,19,28,0.26),inset_0_1px_0_rgba(255,255,255,0.72)] backdrop-blur-3xl backdrop-saturate-180 sm:grid-cols-3 lg:grid-cols-5 dark:border-white/18 dark:bg-[#94A3B8]/18 dark:shadow-[0_24px_60px_-18px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.28)]">
          {PAYMENT_PROVIDERS.map((provider, idx) => {
            const logo = OFFICIAL_LOGO_MAP[provider.providerId];
            const isFree = provider.feeEgp === 0;
            const spanLastOnMobile =
              idx === PAYMENT_PROVIDERS.length - 1 ? 'col-span-2 sm:col-span-1' : '';
            return (
              <div
                key={provider.providerId}
                className={`flex flex-col items-center justify-center border-b border-[#14171F]/12 px-4 py-6 text-center sm:px-5 sm:py-7 lg:border-b-0 lg:border-l lg:last:border-l-0 dark:border-white/12 ${
                  idx % 2 === 0 ? 'border-l border-[#14171F]/12 sm:border-l dark:border-white/12' : ''
                } ${spanLastOnMobile}`}
              >
                <div className="flex h-10 w-full items-center justify-center">
                  <img
                    src={logo.src}
                    srcSet={logo.srcSet}
                    alt={logo.alt}
                    width={logo.width}
                    height={logo.height}
                    loading="lazy"
                    decoding="async"
                    className={`h-8 w-auto object-contain ${logo.maxW}`}
                  />
                </div>

                <h3 className="font-display mt-3 text-sm font-extrabold text-[#111318] dark:text-[#F8FAFC]">
                  {provider.nameAr}
                </h3>
                <p
                  className={`mt-1 text-xs font-bold tabular-nums ${
                    isFree
                      ? 'text-[#111318] dark:text-[#F1F5F9]'
                      : 'text-[#27303F] dark:text-[#CBD5E1]'
                  }`}
                >
                  {isFree ? 'بدون عمولة (0 ج.م)' : '+5 ج.م رسوم'}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
