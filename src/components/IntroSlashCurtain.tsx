import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import { playGamingIntroSound } from '../utils/soundEffects';
import { OFFICIAL_LOGO_MAP } from './PaymentLogosStrip';
import {
  DEFAULT_HERO_CHARACTERS,
  DEFAULT_SITE_CONTENT,
  PUBG_C130_PLANE_ASSET,
  PUBG_FROST_MODE_ASSET,
  PUBG_GAME_ICON_ASSET,
  PUBG_HERO_ERANGEL_ASSET,
  PUBG_ID_BADGE_ASSET,
  PUBG_LOGO_DARK_ASSET,
  PUBG_LOGO_WHITE_ASSET,
  RED_POWER_LOGO_ASSET,
  UC_1800_ASSET,
  UC_300_ASSET,
  UC_3850_ASSET,
  UC_600_ASSET,
  UC_60_ASSET,
  UC_8100_ASSET,
  type SiteContentConfig,
} from '../utils/storeData';

interface IntroSlashCurtainProps {
  siteContent?: SiteContentConfig;
  onComplete: () => void;
}

function preloadSingleImage(src: string): Promise<void> {
  return new Promise((resolve) => {
    if (!src) {
      resolve();
      return;
    }
    const img = new Image();
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(finish).catch(finish);
      } else {
        finish();
      }
    };
    img.onerror = finish;
    img.src = src;
    if (img.complete && img.naturalWidth > 0) {
      finish();
    }
  });
}

function collectCriticalAssetUrls(siteContent: SiteContentConfig): string[] {
  const heroChars = siteContent.heroCharacters.filter((c) => c.enabled && c.src);
  const effectiveChars = heroChars.length > 0 ? heroChars : DEFAULT_HERO_CHARACTERS.filter((c) => c.enabled);

  const rawUrls: string[] = [
    RED_POWER_LOGO_ASSET,
    PUBG_LOGO_DARK_ASSET,
    PUBG_LOGO_WHITE_ASSET,
    PUBG_GAME_ICON_ASSET,
    siteContent.siteImages.heroBackdrop || PUBG_HERO_ERANGEL_ASSET,
    PUBG_FROST_MODE_ASSET,
    PUBG_C130_PLANE_ASSET,
    PUBG_ID_BADGE_ASSET,
    UC_60_ASSET,
    UC_300_ASSET,
    UC_600_ASSET,
    UC_1800_ASSET,
    UC_3850_ASSET,
    UC_8100_ASSET,
    ...Object.values(OFFICIAL_LOGO_MAP).map((logo) => logo.src),
    ...effectiveChars.map((c) => c.src),
  ];

  return Array.from(new Set(rawUrls.filter(Boolean)));
}

export function RedPowerLogoMark({
  heightClass = 'h-6 sm:h-7',
}: {
  heightClass?: string;
  variant?: 'dark' | 'light';
}) {
  // Normalize text-size overrides smoothly to compact image heights
  const imgHeightClass = heightClass.includes('text-3xl') || heightClass.includes('h-12') || heightClass.includes('h-14')
    ? 'h-10 sm:h-12'
    : heightClass.includes('text-2xl') || heightClass.includes('h-8') || heightClass.includes('h-9')
      ? 'h-7 sm:h-8'
      : heightClass.includes('h-')
        ? heightClass
        : 'h-6 sm:h-7';

  return (
    <span className="relative inline-flex items-center justify-center">
      <img
        src={RED_POWER_LOGO_ASSET}
        alt="Red Power"
        referrerPolicy="no-referrer"
        className={`relative z-10 ${imgHeightClass} w-auto object-contain select-none`}
      />
    </span>
  );
}

export function RedPowerRibbonLogo({
  heightClass = 'h-6 sm:h-7',
}: {
  heightClass?: string;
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
        <RedPowerLogoMark variant="dark" heightClass={heightClass} />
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
        <linearGradient id="rpShieldBg" x1="4" y1="2" x2="36" y2="38" gradientUnits="userSpaceOnUse">
          <stop stopColor="#9A1629" />
          <stop offset="1" stopColor="#9E1028" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="36" height="36" rx="11" fill="url(#rpShieldBg)" />
      <path d="M22.8 8.5L12.5 21.6H19.4L17.2 31.5L27.5 18.4H20.6L22.8 8.5Z" fill="#FFFFFF" />
    </svg>
  );
}

/**
 * Full-page preloader + responsive monochrome & crimson gaming power-slash entrance.
 * Waits for all critical hero characters, UC packs, logos, backdrops, and web fonts to
 * finish loading & decoding before smoothly opening the page (with a safe timeout cap).
 */
export function IntroSlashCurtain({
  siteContent = DEFAULT_SITE_CONTENT,
  onComplete,
}: IntroSlashCurtainProps) {
  const [phase, setPhase] = useState<'charge' | 'slash'>('charge');
  const [progress, setProgress] = useState<number>(8);
  const initialContentRef = useRef(siteContent);

  useEffect(() => {
    playGamingIntroSound();

    // Prevent scrolling underneath the preloader curtain while assets finish loading
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    let cancelled = false;
    let slashTriggered = false;
    let doneTimer: number | null = null;
    const startTs = performance.now();
    const MIN_VISIBLE_MS = 720;
    const MAX_WAIT_MS = 5200;

    const triggerReveal = () => {
      if (cancelled || slashTriggered) return;
      slashTriggered = true;
      setProgress(100);
      const elapsed = performance.now() - startTs;
      const delay = Math.max(0, MIN_VISIBLE_MS - elapsed);

      window.setTimeout(() => {
        if (cancelled) return;
        setPhase('slash');
        doneTimer = window.setTimeout(() => {
          if (!cancelled) onComplete();
        }, 760);
      }, delay);
    };

    const safetyTimer = window.setTimeout(triggerReveal, MAX_WAIT_MS);

    const urls = collectCriticalAssetUrls(initialContentRef.current);
    const totalTasks = urls.length + 2; // images + web fonts + window load
    let completedTasks = 0;

    const markStep = () => {
      completedTasks += 1;
      if (!cancelled) {
        const pct = Math.min(99, Math.round((completedTasks / totalTasks) * 100));
        setProgress((prev) => Math.max(prev, pct));
      }
    };

    const imagePromises = urls.map((url) => preloadSingleImage(url).then(markStep));

    const fontsPromise = (document.fonts?.ready ?? Promise.resolve())
      .catch(() => {})
      .then(markStep);

    const docLoadPromise = new Promise<void>((resolve) => {
      if (document.readyState === 'complete') {
        resolve();
        return;
      }
      const onLoad = () => {
        window.removeEventListener('load', onLoad);
        resolve();
      };
      window.addEventListener('load', onLoad, { once: true });
    }).then(markStep);

    void Promise.all([...imagePromises, fontsPromise, docLoadPromise]).then(() => {
      window.clearTimeout(safetyTimer);
      triggerReveal();
    });

    return () => {
      cancelled = true;
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(safetyTimer);
      if (doneTimer !== null) window.clearTimeout(doneTimer);
    };
  }, [onComplete]);

  const content = (
    <div
      dir="ltr"
      data-testid="intro-slash-curtain"
      aria-label="جاري تجهيز Red Power"
      className="fixed inset-0 z-[100] h-dvh w-full overflow-hidden"
    >
      {/* Top Tactical Obsidian Plate (exact 46% -> 54% seam across every aspect ratio) */}
      <motion.div
        initial={{ y: '0%' }}
        animate={phase === 'slash' ? { y: '-112%' } : { y: '0%' }}
        transition={{ duration: 0.72, ease: [0.76, 0, 0.24, 1] }}
        style={{ clipPath: 'polygon(0 0, 100% 0, 100% 46%, 0 54%)' }}
        className="absolute inset-0 bg-gradient-to-b from-[#0E1015] via-[#14171F] to-[#1E2330]"
      />

      {/* Bottom Platinum Metallic Plate (exact complementary 54% -> 46% seam) */}
      <motion.div
        initial={{ y: '0%' }}
        animate={phase === 'slash' ? { y: '112%' } : { y: '0%' }}
        transition={{ duration: 0.72, ease: [0.76, 0, 0.24, 1] }}
        style={{ clipPath: 'polygon(0 54%, 100% 46%, 100% 100%, 0 100%)' }}
        className="absolute inset-0 bg-gradient-to-t from-[#E6EAF0] via-[#F3F5F8] to-[#FFFFFF]"
      />

      {/* Pixel-Aligned Crimson-White Power Slash Beam Along the Exact Seam */}
      <motion.svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
        initial={{ opacity: 0.2, scaleX: 0.1 }}
        animate={
          phase === 'slash'
            ? { opacity: 0, scaleX: 1.15 }
            : { opacity: 1, scaleX: Math.max(0.15, progress / 100) }
        }
        transition={{ duration: phase === 'slash' ? 0.34 : 0.25, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-0 h-full w-full"
      >
        <defs>
          <linearGradient id="rpSlashBeam" x1="0%" y1="54%" x2="100%" y2="46%">
            <stop offset="0%" stopColor="#6B0F1A" stopOpacity="0" />
            <stop offset="20%" stopColor="#A81B2F" stopOpacity="0.95" />
            <stop offset="50%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="80%" stopColor="#A81B2F" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#6B0F1A" stopOpacity="0" />
          </linearGradient>
        </defs>
        <line
          x1="0"
          y1="54"
          x2="100"
          y2="46"
          stroke="url(#rpSlashBeam)"
          strokeWidth="1.2"
          vectorEffect="non-scaling-stroke"
        />
      </motion.svg>

      {/* Responsive Centered Red Power Preloader Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={
          phase === 'slash'
            ? { opacity: 0, scale: 1.14 }
            : { opacity: 1, scale: 1 }
        }
        transition={{
          duration: phase === 'slash' ? 0.3 : 0.42,
          ease: [0.16, 1, 0.3, 1],
        }}
        className="relative z-10 flex h-full w-full items-center justify-center px-5"
      >
        <div className="flex w-full max-w-[290px] flex-col items-center rounded-[24px] border border-white/15 bg-[#12151D]/96 px-6 py-7 shadow-[0_28px_60px_-14px_rgba(0,0,0,0.65)] backdrop-blur-xl sm:max-w-[340px] sm:px-9 sm:py-8">
          <RedPowerLogoMark heightClass="h-12 sm:h-14" />
          <p dir="rtl" className="mt-3 text-xs font-bold tracking-wide text-[#B7C0CE]">
            {progress >= 100 ? 'جاهز للانطلاق' : `جاري تجهيز المتجر... ${progress}%`}
          </p>
          <div className="mt-3.5 h-1.5 w-44 overflow-hidden rounded-full bg-white/15 sm:w-48">
            <motion.div
              initial={{ width: '8%' }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="h-full rounded-full bg-gradient-to-r from-[#8F1426] via-[#C92A32] to-[#FFFFFF]"
            />
          </div>
        </div>
      </motion.div>
    </div>
  );

  if (typeof document === 'undefined') return content;
  return createPortal(content, document.body);
}
