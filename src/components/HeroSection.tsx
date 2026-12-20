import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { MessageCircle, Search, ShoppingBag } from 'lucide-react';
import {
  DEFAULT_HERO_CHARACTERS,
  DEFAULT_SITE_CONTENT,
  PUBG_OFFICIAL_AKM_CHARGE_ASSET,
  PUBG_OFFICIAL_BATTLEGROUNDS_ASSET,
  PUBG_OFFICIAL_ICE_JUMP_ASSET,
  PUBG_OFFICIAL_PHARAOH_ASSET,
  PUBG_OFFICIAL_PLANE_SQUAD_ASSET,
  PUBG_OFFICIAL_SQUAD_ASSET,
  PUBG_OFFICIAL_SUBZERO_ASSET,
  PUBG_OFFICIAL_XSUIT_VOID_ASSET,
  UC_1800_ASSET,
  UC_300_ASSET,
  UC_600_ASSET,
  UC_60_ASSET,
  UC_8100_ASSET,
  buildWhatsAppUrl,
  type SiteContentConfig,
} from '../utils/storeData';

const CUTOUT_BACKING_SETS: Record<string, { top: string; left: string; right: string }> = {
  'hero-global-lvl3': {
    top: PUBG_OFFICIAL_SQUAD_ASSET,
    left: PUBG_OFFICIAL_PHARAOH_ASSET,
    right: PUBG_OFFICIAL_ICE_JUMP_ASSET,
  },
  'hero-kr-mythic': {
    top: PUBG_OFFICIAL_SUBZERO_ASSET,
    left: PUBG_OFFICIAL_AKM_CHARGE_ASSET,
    right: PUBG_OFFICIAL_PLANE_SQUAD_ASSET,
  },
  'hero-global-classic': {
    top: PUBG_OFFICIAL_BATTLEGROUNDS_ASSET,
    left: PUBG_OFFICIAL_XSUIT_VOID_ASSET,
    right: PUBG_OFFICIAL_SQUAD_ASSET,
  },
};

interface HeroSectionProps {
  whatsappNumber?: string;
  siteContent?: SiteContentConfig;
  onStartTopUp: () => void;
  onOpenTrack: () => void;
}

const HERO_ROTATE_INTERVAL_MS = 10000;

const FLOATING_SHOWCASE: ReadonlyArray<{
  id: string;
  badge: string;
  title: string;
  price: string;
  originalPrice?: string;
  img: string;
}> = [
  {
    id: 'show-325',
    badge: '325 UC',
    title: '300 + 25 هدية',
    price: '250 ج.م',
    originalPrice: '275 ج.م',
    img: UC_300_ASSET,
  },
  {
    id: 'show-660',
    badge: '660 UC',
    title: '600 + 60 هدية',
    price: '495 ج.م',
    originalPrice: '545 ج.م',
    img: UC_600_ASSET,
  },
  {
    id: 'show-1800',
    badge: '1,800 UC',
    title: '1,500 + 300 هدية',
    price: '1,225 ج.م',
    originalPrice: '1,360 ج.م',
    img: UC_1800_ASSET,
  },
  {
    id: 'show-8100',
    badge: '8,100 UC',
    title: '6,000 + 2,100 هدية',
    price: '4,900 ج.م',
    originalPrice: '5,400 ج.م',
    img: UC_8100_ASSET,
  },
];

export function HeroSection({
  whatsappNumber = '',
  siteContent = DEFAULT_SITE_CONTENT,
  onStartTopUp,
  onOpenTrack,
}: HeroSectionProps) {
  const waUrl = buildWhatsAppUrl(
    whatsappNumber,
    'مرحباً Red Power، أحتاج مساعدة بخصوص شحن شدات ببجي موبايل.',
  );

  const enabledCharacters = useMemo(() => {
    const list = siteContent.heroCharacters.filter((c) => c.enabled && c.src);
    return list.length > 0 ? list : DEFAULT_HERO_CHARACTERS.filter((c) => c.enabled);
  }, [siteContent.heroCharacters]);

  const [charIdx, setCharIdx] = useState<number>(0);

  // Smoothly auto-rotate Hero PUBG artworks every 15 seconds (no refresh needed)
  useEffect(() => {
    if (enabledCharacters.length <= 1) return;
    const timer = window.setInterval(() => {
      setCharIdx((prev) => (prev + 1) % enabledCharacters.length);
    }, HERO_ROTATE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [enabledCharacters.length]);

  const activeHeroChar = enabledCharacters[charIdx % enabledCharacters.length] ?? enabledCharacters[0];
  const lowerSrc = activeHeroChar.src.toLowerCase();
  const isTransparentCutout =
    lowerSrc.endsWith('.png') ||
    lowerSrc.endsWith('.webp') ||
    lowerSrc.startsWith('data:image/png') ||
    lowerSrc.startsWith('data:image/webp');

  const [offerIdx, setOfferIdx] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => {
      setOfferIdx((prev) => (prev + 1) % FLOATING_SHOWCASE.length);
    }, 5500);
    return () => window.clearInterval(id);
  }, []);

  const currentOffer = FLOATING_SHOWCASE[offerIdx];

  const renderFloatingOffer = (compact = false) => (
    <button
      type="button"
      onClick={onStartTopUp}
      data-testid={compact ? 'hero-live-offer-card-mobile' : 'hero-live-offer-card'}
      className={`tap-press group relative flex flex-col items-center justify-center bg-transparent px-4 text-center focus-visible:outline-none ${
        compact ? 'min-h-[210px] py-2' : 'min-h-[290px] py-3'
      }`}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={currentOffer.id}
          initial={{ opacity: 0, y: 14, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -14, scale: 0.92 }}
          transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col items-center"
        >
          {/* Clean Angled Ribbon Badge Above Pack */}
          <span
            dir="ltr"
            className={`rp-logo-ribbon font-brand-en mb-2.5 inline-flex items-center bg-[#8C0C10] font-extrabold tracking-wide text-white shadow-md ${
              compact ? 'px-6 py-1 text-xs sm:text-sm' : 'px-7 py-1.5 text-sm sm:text-[15px]'
            }`}
          >
            {currentOffer.badge}
          </span>

          {/* Real Floating UC Asset (Enlarged, No Box) */}
          <motion.img
            src={currentOffer.img}
            alt={currentOffer.badge}
            animate={{ y: [0, -10, 0], scale: [1, 1.03, 1] }}
            transition={{ duration: 4.0, repeat: Infinity, ease: 'easeInOut' }}
            className={`w-auto object-contain drop-shadow-[0_22px_28px_rgba(17,19,24,0.3)] dark:drop-shadow-[0_24px_32px_rgba(0,0,0,0.65)] ${
              compact ? 'h-28' : 'h-36 sm:h-40 lg:h-44'
            }`}
          />

          {/* Bold Readable Text Underneath */}
          <p
            className={`font-display mt-3 font-extrabold text-[#111318] dark:text-[#F2F4F8] ${
              compact ? 'text-lg' : 'text-xl sm:text-2xl'
            }`}
          >
            {currentOffer.title}
          </p>
          <div className="mt-0.5 flex items-baseline justify-center gap-2">
            <span
              className={`font-display tabular-nums font-bold text-[#8C0C10] dark:text-[#EF5350] ${
                compact ? 'text-base' : 'text-base sm:text-lg'
              }`}
            >
              {currentOffer.price}
            </span>
            {currentOffer.originalPrice && (
              <span className="font-display tabular-nums text-xs font-semibold text-[#6C7689] line-through sm:text-sm dark:text-[#9CA3AF]">
                {currentOffer.originalPrice}
              </span>
            )}
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Progress Dots */}
      <div className="mt-3.5 flex items-center gap-2">
        {FLOATING_SHOWCASE.map((offer, i) => (
          <span
            key={offer.id}
            className={`h-2 rounded-full transition-all duration-300 ${
              i === offerIdx
                ? 'w-7 bg-[#8C0C10] dark:bg-[#EF5350]'
                : 'w-2 bg-[#111318]/20 dark:bg-white/25'
            }`}
          />
        ))}
      </div>
    </button>
  );

  return (
    <section
      id="hero-section"
      aria-labelledby="hero-heading"
      className="relative overflow-x-clip border-b border-[#111318]/8 bg-[#ECEFF4] dark:border-white/8 dark:bg-[#0B0D12]"
    >
      {/* Soft Directional PUBG Hero Backdrop — Matches Payment Strip Softness, Clearer Left (Desktop) / Top (Mobile), Solid Behind Copy */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <img
          src={siteContent.siteImages.heroBackdrop}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center opacity-30 grayscale-[28%] sm:opacity-32 dark:opacity-38 dark:grayscale-[24%]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#F1F3F7]/28 from-0% via-[#F3F5F8]/86 via-52% to-[#F4F6F9] to-74% lg:bg-gradient-to-l lg:from-[#F4F6F9] lg:from-30% lg:via-[#F3F5F8]/82 lg:via-56% lg:to-[#ECEFF4]/24 lg:to-100% dark:from-[#0B0D12]/34 dark:via-[#0B0D12]/88 dark:to-[#0B0D12] dark:lg:bg-gradient-to-l dark:lg:from-[#0B0D12] dark:lg:via-[#0B0D12]/84 dark:lg:to-[#0B0D12]/28" />
      </div>

      {/* Centered 3-Zone Architectural Hero — Right Copy Further Right, Left Artwork Left, Compact Bottom Spacing */}
      <div className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-6 px-5 pt-22 pb-6 sm:px-8 sm:pt-25 sm:pb-7 lg:min-h-[448px] lg:grid-cols-12 lg:gap-4 lg:px-8 lg:pt-24 lg:pb-5">
        {/* RIGHT ZONE (lg:order-1, lg:col-span-5): Copy + Actions Nudged Further Right */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
          className="order-2 flex flex-col items-center text-center lg:order-1 lg:col-span-5 lg:mt-4 lg:translate-x-8 xl:translate-x-12"
        >
          <h1
            id="hero-heading"
            className="font-display text-[1.78rem] leading-[1.26] font-extrabold text-[#111318] [text-wrap:balance] sm:text-[2.45rem] lg:text-[2.65rem] dark:text-[#F2F4F8]"
          >
            {siteContent.heroTitleLine1}
            <span className="text-logo-red mt-1 block">{siteContent.heroTitleLine2}</span>
          </h1>

          <p className="mt-3 max-w-lg text-[14px] leading-[1.8] font-medium text-[#1F2430] sm:text-[15.5px] lg:mt-4 dark:text-[#B4BCCB]">
            {siteContent.heroSubtitle}
          </p>

          {/* MOBILE ONLY: Floating rotating offer placed RIGHT ABOVE "اشحن الآن" */}
          <div className="mt-4 flex w-full items-center justify-center lg:hidden">
            {renderFloatingOffer(true)}
          </div>

          <div className="mt-4 flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:items-center sm:justify-center lg:mt-7">
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={onStartTopUp}
              data-testid="hero-start-topup-btn"
              className="btn-crimson-gradient inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-2xl px-7 py-3 text-[15px] font-bold text-white shadow-[0_16px_30px_-10px_rgba(140,12,16,0.52)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C0C10] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F4F6F9] dark:focus-visible:ring-offset-[#0B0D12]"
            >
              <ShoppingBag className="h-[19px] w-[19px] shrink-0" strokeWidth={2.2} />
              <span className="whitespace-nowrap">{siteContent.heroPrimaryCtaLabel}</span>
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={onOpenTrack}
              data-testid="hero-track-order-btn"
              className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border border-[#111318]/14 bg-white px-6 py-3 text-sm font-bold text-[#111318] shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111318]/35 dark:border-white/14 dark:bg-[#161B26] dark:text-[#F2F4F8]"
            >
              <Search className="h-4 w-4 text-[#111318] dark:text-[#F2F4F8]" strokeWidth={2.2} />
              <span className="whitespace-nowrap">{siteContent.heroTrackCtaLabel}</span>
            </motion.button>

            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="hero-whatsapp-btn"
                className="tap-press inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border border-[#111318]/14 bg-white px-5 py-3 text-sm font-bold text-[#111318] shadow-2xs dark:border-white/14 dark:bg-[#161B26] dark:text-[#F2F4F8]"
              >
                <MessageCircle className="h-4 w-4" strokeWidth={2.2} />
                <span className="whitespace-nowrap">واتساب الدعم</span>
              </a>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs font-semibold text-[#1F2430] sm:text-[13px] lg:mt-6 dark:text-[#A8B0BE]">
            <span>{siteContent.heroTrustLine}</span>
          </div>
        </motion.div>

        {/* DESKTOP ONLY CENTER ZONE (lg:order-2, lg:col-span-3): Frameless Floating UC Offer */}
        <div className="hidden w-full items-center justify-center lg:order-2 lg:col-span-3 lg:flex">
          {renderFloatingOffer(false)}
        </div>

        {/* LEFT ZONE (lg:order-3, lg:col-span-4): Transparent PUBG Characters Auto-Rotating + Spaced Enlarged UC Packs */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.56, ease: [0.16, 1, 0.3, 1] }}
          data-testid="hero-frameless-png-stage"
          className="relative order-1 flex flex-col items-center justify-center lg:order-3 lg:col-span-4 lg:mt-3 lg:-translate-x-10 xl:-translate-x-12"
        >
          <div className="relative flex h-[240px] w-[300px] items-center justify-center sm:h-[315px] sm:w-[390px] lg:h-[390px] lg:w-[420px]">
            {/* Soft Neutral Ambient Halo */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
            >
              <div className="h-[195px] w-[195px] rounded-full bg-[radial-gradient(circle,rgba(140,12,16,0.1)_0%,rgba(148,163,184,0.24)_50%,transparent_72%)] blur-2xl sm:h-[270px] sm:w-[270px] lg:h-[330px] lg:w-[330px] dark:bg-[radial-gradient(circle,rgba(140,12,16,0.26)_0%,rgba(51,65,85,0.25)_50%,transparent_72%)]" />
            </div>

            {/* Orbit Ring */}
            <motion.div
              aria-hidden="true"
              animate={{ rotate: 360 }}
              transition={{ duration: 48, repeat: Infinity, ease: 'linear' }}
              className="pointer-events-none absolute h-[170px] w-[170px] rounded-full border border-dashed border-[#111318]/12 sm:h-[240px] sm:w-[240px] lg:h-[295px] lg:w-[295px] dark:border-white/12"
            />

            {/* Centerpiece: Official PUBG Character / Artwork (Auto-Rotates Smoothly Every 6s) */}
            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}
              className="relative z-10 flex items-center justify-center"
            >
              <AnimatePresence mode="wait">
                {isTransparentCutout ? (
                  (() => {
                    const backing =
                      CUTOUT_BACKING_SETS[activeHeroChar.id] ??
                      (lowerSrc.includes('kr_mythic')
                        ? CUTOUT_BACKING_SETS['hero-kr-mythic']
                        : lowerSrc.includes('global_classic')
                          ? CUTOUT_BACKING_SETS['hero-global-classic']
                          : CUTOUT_BACKING_SETS['hero-global-lvl3']);

                    return (
                      <motion.div
                        key={activeHeroChar.id}
                        initial={{ opacity: 0, scale: 0.94 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
                        className="relative flex h-[210px] w-[250px] items-center justify-center sm:h-[285px] sm:w-[330px] lg:h-[355px] lg:w-[375px]"
                      >
                        {/* 3-Card Fanned PUBG Collage Behind the Transparent Cutout Character */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute top-1 left-1/2 z-0 h-[76px] w-[124px] -translate-x-1/2 overflow-hidden rounded-xl border-2 border-white/85 bg-[#11151E] opacity-92 shadow-[0_14px_28px_-14px_rgba(15,19,28,0.34)] sm:top-2 sm:h-[98px] sm:w-[158px] sm:rounded-2xl lg:top-2 lg:h-[116px] lg:w-[186px] dark:border-white/22"
                        >
                          <img
                            src={backing.top}
                            alt=""
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover object-top"
                          />
                        </div>

                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute top-7 left-2 z-[1] h-[126px] w-[90px] -rotate-10 overflow-hidden rounded-xl border-2 border-white/85 bg-[#11151E] shadow-[0_18px_32px_-14px_rgba(15,19,28,0.36)] sm:top-10 sm:left-3 sm:h-[172px] sm:w-[122px] sm:rounded-2xl lg:top-12 lg:left-2 lg:h-[205px] lg:w-[144px] dark:border-white/22"
                        >
                          <img
                            src={backing.left}
                            alt=""
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover object-top"
                          />
                        </div>

                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute top-6 right-2 z-[1] h-[126px] w-[90px] rotate-10 overflow-hidden rounded-xl border-2 border-white/85 bg-[#11151E] shadow-[0_18px_32px_-14px_rgba(15,19,28,0.36)] sm:top-9 sm:right-3 sm:h-[172px] sm:w-[122px] sm:rounded-2xl lg:top-11 lg:right-2 lg:h-[205px] lg:w-[144px] dark:border-white/22"
                        >
                          <img
                            src={backing.right}
                            alt=""
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover object-top"
                          />
                        </div>

                        {/* Transparent Foreground PUBG Character Cutout */}
                        <img
                          src={activeHeroChar.src}
                          alt={activeHeroChar.labelAr}
                          referrerPolicy="no-referrer"
                          className="bust-feather relative z-10 mt-3 h-[192px] w-auto max-w-[230px] object-contain drop-shadow-[0_22px_28px_rgba(17,19,24,0.28)] sm:mt-4 sm:h-[262px] sm:max-w-[285px] lg:mt-5 lg:h-[335px] lg:max-w-[330px] dark:drop-shadow-[0_24px_34px_rgba(0,0,0,0.68)]"
                        />
                      </motion.div>
                    );
                  })()
                ) : (
                  <motion.div
                    key={activeHeroChar.id}
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
                    className="relative h-[185px] w-[165px] sm:h-[250px] sm:w-[225px] lg:h-[315px] lg:w-[270px]"
                  >
                    {/* Slanted Crimson Offset Backing Plate */}
                    <div
                      aria-hidden="true"
                      style={{ clipPath: 'polygon(12% 0%, 100% 0%, 88% 100%, 0% 100%)' }}
                      className="pointer-events-none absolute inset-0 translate-x-2.5 translate-y-2.5 bg-[#8C0C10]/85 shadow-[0_20px_40px_-18px_rgba(140,12,16,0.55)]"
                    />
                    {/* Official PUBG Key Art Inside Clean Slanted Gaming Frame */}
                    <div
                      style={{ clipPath: 'polygon(12% 0%, 100% 0%, 88% 100%, 0% 100%)' }}
                      className="relative h-full w-full overflow-hidden bg-[#11151E] shadow-[0_24px_46px_-20px_rgba(15,19,28,0.48)]"
                    >
                      <img
                        src={activeHeroChar.src}
                        alt={activeHeroChar.labelAr}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-top"
                      />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111318]/45 via-transparent to-transparent" />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

            {/* Floating Official UC Packs — Pushed Outward Away From Helmet & Enlarged */}
            <motion.img
              src={UC_600_ASSET}
              alt="شدات ببجي موبايل 600 UC الرسمية"
              referrerPolicy="no-referrer"
              animate={{ y: [0, -9, 0], rotate: [-4, 3, -4] }}
              transition={{ duration: 3.8, repeat: Infinity, ease: 'easeInOut' }}
              className="pointer-events-none absolute top-0 right-0 z-20 h-[62px] w-auto object-contain drop-shadow-[0_16px_20px_rgba(17,19,24,0.24)] sm:top-1 sm:-right-1 sm:h-[88px] lg:-top-2 lg:-right-6 lg:h-[106px]"
            />

            <motion.img
              src={UC_1800_ASSET}
              alt="شدات ببجي موبايل 1800 UC الرسمية"
              referrerPolicy="no-referrer"
              animate={{ y: [0, 8, 0], rotate: [3, -3, 3] }}
              transition={{ duration: 4.5, delay: 0.4, repeat: Infinity, ease: 'easeInOut' }}
              className="pointer-events-none absolute top-3 left-0 z-20 h-[66px] w-auto object-contain drop-shadow-[0_16px_22px_rgba(17,19,24,0.24)] sm:top-4 sm:-left-1 sm:h-[94px] lg:top-2 lg:-left-7 lg:h-[114px]"
            />

            <motion.img
              src={UC_60_ASSET}
              alt="شدات ببجي موبايل 60 UC الرسمية"
              referrerPolicy="no-referrer"
              animate={{ y: [0, -7, 0], rotate: [4, -4, 4] }}
              transition={{ duration: 4.1, delay: 0.6, repeat: Infinity, ease: 'easeInOut' }}
              className="pointer-events-none absolute right-0 bottom-2 z-20 h-[52px] w-auto object-contain drop-shadow-[0_14px_18px_rgba(17,19,24,0.24)] sm:-right-1 sm:bottom-3 sm:h-[74px] lg:-right-4 lg:bottom-3 lg:h-[88px]"
            />

            <motion.img
              src={UC_8100_ASSET}
              alt="شدات ببجي موبايل 8100 UC VIP الرسمية"
              referrerPolicy="no-referrer"
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 5.0, delay: 0.9, repeat: Infinity, ease: 'easeInOut' }}
              className="pointer-events-none absolute bottom-1 left-0 z-20 h-[68px] w-auto object-contain drop-shadow-[0_18px_24px_rgba(17,19,24,0.26)] sm:bottom-2 sm:-left-1 sm:h-[96px] lg:bottom-2 lg:-left-6 lg:h-[116px]"
            />
          </div>

          {/* Subtle Clickable Artwork Indicator Dots (Shows All Rotating Transparent Characters) */}
          {enabledCharacters.length > 1 && (
            <div className="relative z-20 mt-3 flex items-center justify-center gap-1.5">
              {enabledCharacters.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCharIdx(idx)}
                  aria-label={`عرض ${item.labelAr}`}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    idx === charIdx % enabledCharacters.length
                      ? 'w-5 bg-[#8C0C10] dark:bg-[#EF5350]'
                      : 'w-1.5 bg-[#111318]/22 hover:bg-[#111318]/45 dark:bg-white/25 dark:hover:bg-white/50'
                  }`}
                />
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </section>
  );
}
