import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { playGamingIntroSound } from '../utils/soundEffects';
import { toOptimizedImageUrl } from '../utils/responsiveImages';
import {
  DEFAULT_HERO_CHARACTERS,
  DEFAULT_SITE_CONTENT,
  RED_POWER_LOGO_ASSET,
  type SiteContentConfig,
} from '../utils/storeData';
import { RedPowerEmblem, RedPowerLogoMark, RedPowerRibbonLogo } from './RedPowerLogo';

export { RedPowerEmblem, RedPowerLogoMark, RedPowerRibbonLogo };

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

function collectCriticalAboveFoldWebpUrls(siteContent: SiteContentConfig): string[] {
  const heroChars = siteContent.heroCharacters.filter((c) => c.enabled && c.src);
  const firstChar =
    heroChars[0] ?? DEFAULT_HERO_CHARACTERS.find((c) => c.enabled) ?? DEFAULT_HERO_CHARACTERS[0];

  // Wait only on the 2 preloaded above-the-fold assets so the intro never delays mobile LCP
  const rawUrls: string[] = [RED_POWER_LOGO_ASSET, firstChar?.src ?? ''];

  return Array.from(new Set(rawUrls.filter(Boolean).map((url) => toOptimizedImageUrl(url))));
}

/**
 * Full-page lightweight CSS-only Red Power preloader + crimson gaming power-slash entrance.
 * Uses GPU-composited transforms/opacity (zero motion/react bundle cost) and preloads only
 * compact above-the-fold WebP images before slicing open smoothly.
 */
export function IntroSlashCurtain({
  siteContent = DEFAULT_SITE_CONTENT,
  onComplete,
}: IntroSlashCurtainProps) {
  const [phase, setPhase] = useState<'charge' | 'slash'>('charge');
  const [progress, setProgress] = useState<number>(18);
  const initialContentRef = useRef(siteContent);

  useEffect(() => {
    playGamingIntroSound();

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let cancelled = false;
    let slashTriggered = false;
    let delayTimer: number | null = null;
    let doneTimer: number | null = null;
    const startTs = performance.now();
    const MIN_VISIBLE_MS = prefersReducedMotion ? 160 : 280;
    const MAX_WAIT_MS = 750;
    const SLASH_DURATION_MS = prefersReducedMotion ? 160 : 460;

    const triggerReveal = () => {
      if (cancelled || slashTriggered) return;
      slashTriggered = true;
      setProgress(100);
      const elapsed = performance.now() - startTs;
      const delay = Math.max(0, MIN_VISIBLE_MS - elapsed);

      delayTimer = window.setTimeout(() => {
        if (cancelled) return;
        setPhase('slash');
        doneTimer = window.setTimeout(() => {
          if (!cancelled) onComplete();
        }, SLASH_DURATION_MS);
      }, delay);
    };

    const safetyTimer = window.setTimeout(triggerReveal, MAX_WAIT_MS);

    const urls = collectCriticalAboveFoldWebpUrls(initialContentRef.current);
    const totalTasks = urls.length + 1;
    let completedTasks = 0;

    const markStep = () => {
      completedTasks += 1;
      if (!cancelled) {
        const pct = Math.min(99, Math.round(18 + (completedTasks / totalTasks) * 81));
        setProgress((prev) => Math.max(prev, pct));
      }
    };

    const imagePromises = urls.map((url) => preloadSingleImage(url).then(markStep));

    const docLoadPromise = new Promise<void>((resolve) => {
      if (document.readyState === 'complete' || document.readyState === 'interactive') {
        resolve();
        return;
      }
      const onReady = () => {
        window.removeEventListener('DOMContentLoaded', onReady);
        resolve();
      };
      window.addEventListener('DOMContentLoaded', onReady, { once: true });
    }).then(markStep);

    void Promise.all([...imagePromises, docLoadPromise]).then(() => {
      window.clearTimeout(safetyTimer);
      triggerReveal();
    });

    return () => {
      cancelled = true;
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(safetyTimer);
      if (delayTimer !== null) window.clearTimeout(delayTimer);
      if (doneTimer !== null) window.clearTimeout(doneTimer);
    };
  }, [onComplete]);

  const isSlashing = phase === 'slash';
  const clampedScale = Math.max(0.15, Math.min(1, progress / 100));

  const content = (
    <div
      dir="ltr"
      data-testid="intro-slash-curtain"
      aria-label="جاري تجهيز Red Power"
      className="pointer-events-none fixed inset-0 z-[100] h-dvh w-full overflow-hidden"
    >
      {/* Top Tactical Obsidian Plate (exact 46% -> 54% seam across every aspect ratio) */}
      <div
        style={{
          clipPath: 'polygon(0 0, 100% 0, 100% 46%, 0 54%)',
          transform: isSlashing ? 'translate3d(0, -112%, 0)' : 'translate3d(0, 0, 0)',
          transition: 'transform 460ms cubic-bezier(0.76, 0, 0.24, 1)',
        }}
        className="absolute inset-0 bg-gradient-to-b from-[#0E1015] via-[#14171F] to-[#1E2330] will-change-transform"
      />

      {/* Bottom Platinum Metallic Plate (exact complementary 54% -> 46% seam) */}
      <div
        style={{
          clipPath: 'polygon(0 54%, 100% 46%, 100% 100%, 0 100%)',
          transform: isSlashing ? 'translate3d(0, 112%, 0)' : 'translate3d(0, 0, 0)',
          transition: 'transform 460ms cubic-bezier(0.76, 0, 0.24, 1)',
        }}
        className="absolute inset-0 bg-gradient-to-t from-[#E6EAF0] via-[#F3F5F8] to-[#FFFFFF] will-change-transform"
      />

      {/* Pixel-Aligned Crimson-White Power Slash Beam Along the Exact Seam */}
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
        style={{
          opacity: isSlashing ? 0 : 1,
          transform: `scaleX(${isSlashing ? 1.15 : clampedScale})`,
          transition: isSlashing
            ? 'opacity 320ms cubic-bezier(0.22, 1, 0.36, 1), transform 320ms cubic-bezier(0.22, 1, 0.36, 1)'
            : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className="absolute inset-0 h-full w-full origin-center will-change-transform"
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
      </svg>

      {/* Responsive Centered Red Power Preloader Card */}
      <div
        style={{
          opacity: isSlashing ? 0 : 1,
          transform: isSlashing ? 'scale(1.12)' : 'scale(1)',
          transition: 'opacity 280ms cubic-bezier(0.16, 1, 0.3, 1), transform 280ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        className="relative z-10 flex h-full w-full items-center justify-center px-5 will-change-transform"
      >
        <div className="flex w-full max-w-[290px] flex-col items-center rounded-[24px] border border-white/15 bg-[#12151D]/96 px-6 py-7 shadow-[0_28px_60px_-14px_rgba(0,0,0,0.65)] backdrop-blur-xl sm:max-w-[340px] sm:px-9 sm:py-8">
          <RedPowerLogoMark heightClass="h-12 sm:h-14" priority />
          <p dir="rtl" className="mt-3 text-xs font-bold tracking-wide text-[#B7C0CE]">
            {progress >= 100 ? 'جاهز للانطلاق' : `جاري تجهيز المتجر... ${progress}%`}
          </p>
          <div className="mt-3.5 h-1.5 w-44 overflow-hidden rounded-full bg-white/15 sm:w-48">
            <div
              style={{
                transform: `scaleX(${Math.max(0.08, Math.min(1, progress / 100))})`,
                transition: 'transform 180ms ease-out',
              }}
              className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#8F1426] via-[#C92A32] to-[#FFFFFF] will-change-transform"
            />
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return content;
  return createPortal(content, document.body);
}
