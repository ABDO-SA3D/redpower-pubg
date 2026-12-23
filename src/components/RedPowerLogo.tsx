import { RED_POWER_LOGO_ASSET } from '../utils/storeData';
import { getResponsiveImageProps } from '../utils/responsiveImages';

export function RedPowerLogoMark({
  heightClass = 'h-6 sm:h-7',
  priority = false,
}: {
  heightClass?: string;
  variant?: 'dark' | 'light';
  priority?: boolean;
}) {
  const imgHeightClass =
    heightClass.includes('text-3xl') ||
    heightClass.includes('h-12') ||
    heightClass.includes('h-14')
      ? 'h-10 sm:h-12'
      : heightClass.includes('text-2xl') ||
          heightClass.includes('h-8') ||
          heightClass.includes('h-9')
        ? 'h-7 sm:h-8'
        : heightClass.includes('h-')
          ? heightClass
          : 'h-6 sm:h-7';

  const logoProps = getResponsiveImageProps(
    RED_POWER_LOGO_ASSET,
    '(max-width: 640px) 120px, 280px',
  );

  return (
    <span className="relative inline-flex items-center justify-center">
      <img
        {...logoProps}
        alt="Red Power"
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        referrerPolicy="no-referrer"
        className={`relative z-10 ${imgHeightClass} w-auto object-contain select-none`}
      />
    </span>
  );
}

export function RedPowerRibbonLogo({
  heightClass = 'h-6 sm:h-7',
  priority = true,
}: {
  heightClass?: string;
  priority?: boolean;
}) {
  return (
    <span className="relative inline-flex h-[38px] items-center sm:h-[48px] md:h-[54px]">
      {/* Thin parallel deep-crimson slanted accent bar */}
      <span
        aria-hidden="true"
        className="rp-logo-ribbon pointer-events-none absolute top-0 right-1 bottom-0 -left-1.5 bg-[#8C0C10]"
      />
      {/* Main slanted obsidian parallelogram (flat horizontal top and bottom) */}
      <span className="rp-logo-ribbon relative z-10 flex h-full items-center bg-[#111318] px-5 sm:px-8 md:px-10 dark:bg-[#191E2A]">
        <RedPowerLogoMark variant="dark" heightClass={heightClass} priority={priority} />
      </span>
    </span>
  );
}

export function RedPowerEmblem({ size = 34 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient
          id="rpShieldBg"
          x1="4"
          y1="2"
          x2="36"
          y2="38"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#9A1629" />
          <stop offset="1" stopColor="#9E1028" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="36" height="36" rx="11" fill="url(#rpShieldBg)" />
      <path d="M22.8 8.5L12.5 21.6H19.4L17.2 31.5L27.5 18.4H20.6L22.8 8.5Z" fill="#FFFFFF" />
    </svg>
  );
}
