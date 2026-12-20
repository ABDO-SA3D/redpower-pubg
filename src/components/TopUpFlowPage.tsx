import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock3,
  Copy,
  CreditCard,
  Crown,
  Flame,
  Gift,
  ImagePlus,
  Loader2,
  Lock,
  MessageCircle,
  Moon,
  ReceiptText,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Tag,
  Trash2,
  TrendingUp,
  Truck,
  UserRound,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import type { AppUser } from '../lib/auth';
import { createServerOrder } from '../services/localApi';
import { RedPowerRibbonLogo } from './IntroSlashCurtain';
import { OFFICIAL_LOGO_MAP } from './PaymentLogosStrip';
import { playConfirmChime } from '../utils/soundEffects';
import {
  DEFAULT_SITE_CONTENT,
  GAME_ITEMS,
  PUBG_FROST_MODE_ASSET,
  PUBG_GAME_ICON_ASSET,
  PUBG_GLOBAL_CLASSIC_ASSET,
  PUBG_GLOBAL_HELMET_ASSET,
  PUBG_HERO_ERANGEL_ASSET,
  PUBG_KR_MYTHIC_ASSET,
  PUBG_LOGO_DARK_ASSET,
  PUBG_LOGO_WHITE_ASSET,
  PUBG_OFFICIAL_BATTLEGROUNDS_ASSET,
  PUBG_OFFICIAL_ICE_JUMP_ASSET,
  PUBG_OFFICIAL_PHARAOH_ASSET,
  PUBG_OFFICIAL_SQUAD_ASSET,
  PUBG_OFFICIAL_XSUIT_VOID_ASSET,
  STORE_COUPONS,
  UC_1800_ASSET,
  UC_600_ASSET,
  UC_60_ASSET,
  UC_CATALOG,
  applyCouponDiscount,
  buildWhatsAppUrl,
  calculateOrderTotals,
  fetchLivePubgPlayer,
  filterPackagesByCategory,
  formatEgp,
  formatUc,
  generateOrderNumber,
  getCatalogForGame,
  getPaymentProviders,
  sanitizeAccountName,
  sanitizePubgId,
  validateTransferProof,
  warmMidasbuySession,
  type CatalogCategory,
  type CouponOffer,
  type GameItem,
  type SiteContentConfig,
  type StoreOrder,
  type StoreSettings,
  type UcPackage,
  type VerifiedPlayer,
  type WalletProviderId,
} from '../utils/storeData';
import {
  compressReceiptImage,
  createOrderInFirestore,
  orderNumberExistsInTracking,
} from '../services/orderService';
import {
  buildOrderTrackingUrl,
  buildWhatsAppOrderMessage,
  sendOrderCardViaWhatsApp,
  shareOrDownloadReceiptCard,
} from '../utils/receiptCard';

type Step2StageVisual =
  | {
      kind: 'slanted';
      id: string;
      src: string;
      alt: string;
    }
  | {
      kind: 'collage';
      id: string;
      characterSrc: string;
      alt: string;
      top: string;
      left: string;
      right: string;
    };

const STEP2_STAGE_VISUALS: readonly Step2StageVisual[] = [
  {
    kind: 'slanted',
    id: 'erangel-red',
    src: PUBG_HERO_ERANGEL_ASSET,
    alt: 'مقاتل ببجي موبايل مع صندوق الإمدادات الأحمر في إرانجل',
  },
  {
    kind: 'collage',
    id: 'slide-1-lvl3',
    characterSrc: PUBG_GLOBAL_HELMET_ASSET,
    alt: 'خوذة ليفل 3 الكلاسيكية (PUBG)',
    top: PUBG_OFFICIAL_SQUAD_ASSET,
    left: PUBG_OFFICIAL_PHARAOH_ASSET,
    right: PUBG_OFFICIAL_ICE_JUMP_ASSET,
  },
  {
    kind: 'collage',
    id: 'slide-3-classic',
    characterSrc: PUBG_GLOBAL_CLASSIC_ASSET,
    alt: 'مقاتل ببجي الكلاسيكي مفرّغ',
    top: PUBG_OFFICIAL_BATTLEGROUNDS_ASSET,
    left: PUBG_OFFICIAL_XSUIT_VOID_ASSET,
    right: PUBG_OFFICIAL_SQUAD_ASSET,
  },
];

const STEP2_ART_SESSION_KEY = 'red_power_step2_art_idx_v2';

function nextStep2ArtworkIndex(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const prev = Number.parseInt(window.sessionStorage.getItem(STEP2_ART_SESSION_KEY) ?? '-1', 10);
    const next = Number.isFinite(prev) ? (prev + 1) % STEP2_STAGE_VISUALS.length : 0;
    window.sessionStorage.setItem(STEP2_ART_SESSION_KEY, String(next));
    return next;
  } catch {
    return Math.floor(Math.random() * STEP2_STAGE_VISUALS.length);
  }
}

interface TopUpFlowPageProps {
  authUser: AppUser | null;
  coupons?: readonly CouponOffer[];
  orders?: readonly StoreOrder[];
  storeSettings?: StoreSettings;
  siteContent?: SiteContentConfig;
  isDark?: boolean;
  onToggleTheme?: () => void;
  defaultPubgId?: string;
  defaultProviderId?: WalletProviderId;
  defaultPhone?: string;
  initialCouponCode?: string;
  onSignInGoogle: () => Promise<void>;
  onOrderCreated: (order: StoreOrder) => void;
  onExitToHome: () => void;
  onGoToAccount: (orderNumber?: string) => void;
}

type FlowStep = 1 | 2 | 3 | 4 | 5 | 6;

type Step3CategoryTab = 'uc' | 'royale' | 'prime_all' | 'wow' | 'kr_offers';

const GLOBAL_CATEGORY_TABS: ReadonlyArray<{ id: Step3CategoryTab; labelAr: string }> = [
  { id: 'uc', labelAr: 'شدات UC' },
  { id: 'royale', labelAr: 'الرويال باس' },
  { id: 'prime_all', labelAr: 'Prime' },
  { id: 'wow', labelAr: 'عروض WOW' },
];

const KR_CATEGORY_TABS: ReadonlyArray<{ id: Step3CategoryTab; labelAr: string }> = [
  { id: 'uc', labelAr: 'شدات UC الكورية' },
  { id: 'kr_offers', labelAr: 'عروض وباقات KR' },
];

const STEP_TRANSITION = {
  initial: (dir: number) => ({ opacity: 0, x: dir >= 0 ? -18 : 18, scale: 0.99 }),
  animate: { opacity: 1, x: 0, scale: 1 },
  exit: (dir: number) => ({ opacity: 0, x: dir >= 0 ? 18 : -18, scale: 0.99 }),
};

const FALLING_DROPS = [
  { id: 'drop-1', left: '8%', size: 46, duration: 22, delay: 0 },
  { id: 'drop-2', left: '26%', size: 34, duration: 27, delay: 4.5 },
  { id: 'drop-3', left: '72%', size: 42, duration: 24, delay: 2.2 },
  { id: 'drop-4', left: '89%', size: 32, duration: 29, delay: 7.5 },
] as const;

function FallingAirdropSilhouettes() {
  return (
    <div
      aria-hidden="true"
      data-testid="airdrop-gray-backdrop"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Monochrome Slate-Gray Tactical Scenery (Light + Proper Dark Mode!) */}
      <img
        src={PUBG_FROST_MODE_ASSET}
        alt=""
        referrerPolicy="no-referrer"
        className="h-full w-full object-cover object-center opacity-16 grayscale dark:opacity-22"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#ECEFF3]/90 via-[#F3F5F8]/88 to-[#E9EDF2]/94 dark:from-[#0B0D12]/80 dark:via-[#0E1118]/86 dark:to-[#080A0E]/95" />

      {/* Gently Descending Grayscale PUBG Supply Airdrops */}
      {FALLING_DROPS.map((drop) => (
        <motion.div
          key={drop.id}
          initial={{ y: -120, rotate: -4, opacity: 0 }}
          animate={{
            y: ['0vh', '115vh'],
            rotate: [-5, 5, -4, 4, -5],
            opacity: [0, 0.16, 0.16, 0.12, 0],
          }}
          transition={{
            duration: drop.duration,
            delay: drop.delay,
            repeat: Infinity,
            ease: 'linear',
          }}
          style={{ left: drop.left, top: '-80px' }}
          className="absolute text-[#4A5363] dark:text-[#94A3B8]"
        >
          <svg
            width={drop.size}
            height={Math.round(drop.size * 1.45)}
            viewBox="0 0 64 92"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Parachute Canopy */}
            <path
              d="M6 32C6 15 17.6 5 32 5C46.4 5 58 15 58 32C50 28.5 41 27.5 32 27.5C23 27.5 14 28.5 6 32Z"
              fill="currentColor"
              fillOpacity="0.45"
              stroke="currentColor"
              strokeWidth="2"
            />
            {/* Suspension Lines */}
            <path
              d="M11 31L23 58M24 28L28 58M40 28L36 58M53 31L41 58"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeOpacity="0.6"
            />
            {/* Supply Crate Box */}
            <rect
              x="19"
              y="58"
              width="26"
              height="24"
              rx="3"
              fill="currentColor"
              fillOpacity="0.7"
              stroke="currentColor"
              strokeWidth="2"
            />
            <path d="M19 68H45M32 58V82" stroke="#F3F5F8" strokeWidth="1.5" strokeOpacity="0.65" />
          </svg>
        </motion.div>
      ))}
    </div>
  );
}

export function TopUpFlowPage({
  authUser,
  coupons = STORE_COUPONS,
  orders = [],
  storeSettings,
  siteContent = DEFAULT_SITE_CONTENT,
  isDark = false,
  onToggleTheme,
  defaultPubgId = '',
  defaultProviderId = 'instapay',
  defaultPhone = '',
  initialCouponCode = '',
  onSignInGoogle,
  onOrderCreated,
  onExitToHome,
  onGoToAccount,
}: TopUpFlowPageProps) {
  const [step, setStep] = useState<FlowStep>(1);
  const [direction, setDirection] = useState<number>(1);
  const [selectedGame, setSelectedGame] = useState<GameItem>(GAME_ITEMS[0]);
  const [krNotice, setKrNotice] = useState<string | null>(null);

  // Step 2: Live Midasbuy Player ID lookup for Global, direct fast ID entry for KR
  const [playerIdInput, setPlayerIdInput] = useState<string>(defaultPubgId);
  const [krNicknameInput, setKrNicknameInput] = useState<string>('');
  const [verifiedPlayer, setVerifiedPlayer] = useState<VerifiedPlayer | null>(null);
  const [isVerifyingId, setIsVerifyingId] = useState<boolean>(false);
  const [idError, setIdError] = useState<string | null>(null);

  // Inline Player ID editing inside Step 3 / Step 4 summary without navigating back
  const [isEditingSummaryId, setIsEditingSummaryId] = useState<boolean>(false);
  const [inlineIdDraft, setInlineIdDraft] = useState<string>('');
  const [isVerifyingInlineId, setIsVerifyingInlineId] = useState<boolean>(false);
  const [inlineIdError, setInlineIdError] = useState<string | null>(null);

  // Step 3: Catalog + Collapsible Coupon + Mobile Blurred Summary Modal
  const [category, setCategory] = useState<Step3CategoryTab>('uc');
  const [selectedPackage, setSelectedPackage] = useState<UcPackage>(UC_CATALOG[2]); // 660 UC default
  const [showCouponBox, setShowCouponBox] = useState<boolean>(Boolean(initialCouponCode));
  const [couponInput, setCouponInput] = useState<string>(initialCouponCode);
  const [appliedCouponCode, setAppliedCouponCode] = useState<string>(initialCouponCode);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState<boolean>(false);

  // Step 4: Payment Provider & Auto-Generated Operation Code
  const [providerId, setProviderId] = useState<WalletProviderId>(defaultProviderId);
  const [copiedAccount, setCopiedAccount] = useState<boolean>(false);
  const [copiedSecondaryAccount, setCopiedSecondaryAccount] = useState<boolean>(false);
  const [operationCode, setOperationCode] = useState<string>('');
  const [copiedOpCode, setCopiedOpCode] = useState<boolean>(false);

  // Step 5: 2-Phase Transfer & Proof Submission (Transfer Summary -> Proof Upload)
  const [step5Phase, setStep5Phase] = useState<'transfer' | 'proof'>('transfer');
  const receiptInputRef = useRef<HTMLInputElement | null>(null);
  const [senderAccount, setSenderAccount] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>(defaultPhone);
  const [transferRef, setTransferRef] = useState<string>('');
  const [receiptName, setReceiptName] = useState<string>('');
  const [receiptDataUrl, setReceiptDataUrl] = useState<string>('');
  const [isCompressingReceipt, setIsCompressingReceipt] = useState<boolean>(false);
  const [saveOrderInAccount, setSaveOrderInAccount] = useState<boolean>(false);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Step 6: Submitted Confirmation
  const [createdOrder, setCreatedOrder] = useState<StoreOrder | null>(null);
  const [copiedOrderCode, setCopiedOrderCode] = useState<boolean>(false);
  const [cardStatus, setCardStatus] = useState<'idle' | 'busy' | 'downloaded' | 'shared'>('idle');
  const [waShareStatus, setWaShareStatus] = useState<'idle' | 'busy' | 'sent' | 'downloaded_open'>('idle');
  const [step2ArtIdx, setStep2ArtIdx] = useState<number>(0);

  useEffect(() => {
    const updated = activeCatalog.find((p) => p.id === selectedPackage.id) ?? activeCatalog[0];
    if (updated && updated !== selectedPackage) {
      setSelectedPackage(updated);
    }
  }, [siteContent.packageOverrides, selectedGame.id]);

  useEffect(() => {
    warmMidasbuySession();
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    setMobileSummaryOpen(false);
    setIsEditingSummaryId(false);
    setInlineIdError(null);
    if (step === 2) {
      setStep2ArtIdx(nextStep2ArtworkIndex());
    }
    if (step === 5) {
      setStep5Phase('transfer');
    }
  }, [step]);

  useEffect(() => {
    if (step === 2 && verifiedPlayer?.playerId) {
      setStep2ArtIdx(nextStep2ArtworkIndex());
    }
  }, [step, verifiedPlayer?.playerId]);

  const goToStep = (next: FlowStep) => {
    setDirection(next >= step ? 1 : -1);
    setStep(next);
  };

  const dynamicGameItems = GAME_ITEMS.map((g) => ({
    ...g,
    imageSrc:
      g.id === 'pubg-kr'
        ? siteContent.siteImages.krGameCard
        : siteContent.siteImages.globalGameCard,
  }));
  const isKrGame = selectedGame.id === 'pubg-kr';
  const activeCatalog = getCatalogForGame(
    selectedGame.id,
    siteContent.packageOverrides,
    siteContent.customPackages,
  );
  const resolvedSelectedPackage =
    activeCatalog.find((p) => p.id === selectedPackage.id) ?? activeCatalog[0] ?? selectedPackage;
  const activeCategoryTabs = isKrGame ? KR_CATEGORY_TABS : GLOBAL_CATEGORY_TABS;

  const paymentProviders = getPaymentProviders(storeSettings);
  const activeProvider =
    paymentProviders.find((p) => p.providerId === providerId) ?? paymentProviders[0];
  const visiblePackages =
    category === 'prime_all'
      ? [
          ...filterPackagesByCategory('prime', activeCatalog),
          ...filterPackagesByCategory('prime_plus', activeCatalog),
        ]
      : filterPackagesByCategory(category as CatalogCategory, activeCatalog);
  const totalUc = resolvedSelectedPackage.ucAmount + resolvedSelectedPackage.bonusUc;

  const couponState = applyCouponDiscount(
    resolvedSelectedPackage.priceEgp,
    appliedCouponCode,
    coupons,
    orders,
  );
  const orderTotals = calculateOrderTotals(
    resolvedSelectedPackage.priceEgp,
    providerId,
    couponState.discountEgp,
  );

  const handleChooseGame = (game: GameItem) => {
    if (!game.available) {
      setKrNotice(`${game.subtitleEn} — Soon`);
      return;
    }
    setKrNotice(null);
    if (game.id !== selectedGame.id) {
      setVerifiedPlayer(null);
      setIdError(null);
    }
    setSelectedGame(game);
    const nextCatalog = getCatalogForGame(
      game.id,
      siteContent.packageOverrides,
      siteContent.customPackages,
    );
    setCategory('uc');
    setSelectedPackage(nextCatalog[2] ?? nextCatalog[0]);
    goToStep(2);
  };

  const handleConfirmKrId = () => {
    setIdError(null);
    const cleaned = sanitizePubgId(playerIdInput);
    if (cleaned.length < 8) {
      setIdError('أدخل رقم ID صحيح لببجي الكورية (من 8 إلى 12 رقماً).');
      return;
    }
    const cleanNick = sanitizeAccountName(krNicknameInput);
    const krPlayer: VerifiedPlayer = {
      playerId: cleaned,
      playerName: cleanNick || `KR #${cleaned.slice(-4)}`,
      serverAr: 'ببجي الكورية · KR/JP',
      helmetImageSrc: PUBG_KR_MYTHIC_ASSET,
      source: 'id_verified',
    };
    setPlayerIdInput(cleaned);
    setVerifiedPlayer(krPlayer);
    playConfirmChime();
    goToStep(3);
  };

  const handleVerifyId = async (): Promise<VerifiedPlayer | null> => {
    setIdError(null);
    setIsVerifyingId(true);
    try {
      const result = await fetchLivePubgPlayer(playerIdInput, selectedGame.id);
      if (result.errorAr || !result.player) {
        setIdError(result.errorAr ?? 'رقم الـ ID غير صالح.');
        setVerifiedPlayer(null);
        return null;
      }
      setVerifiedPlayer(result.player);
      playConfirmChime();
      return result.player;
    } finally {
      setIsVerifyingId(false);
    }
  };

  const handleStartInlineEdit = () => {
    setInlineIdDraft(verifiedPlayer?.playerId ?? playerIdInput);
    setInlineIdError(null);
    setIsEditingSummaryId(true);
  };

  const handleCancelInlineEdit = () => {
    setIsEditingSummaryId(false);
    setInlineIdError(null);
  };

  const handleVerifyInlineId = async () => {
    setInlineIdError(null);
    const cleaned = sanitizePubgId(inlineIdDraft);
    if (cleaned.length < 8) {
      setInlineIdError('أدخل رقم ID صحيح (من 8 إلى 12 رقماً).');
      return;
    }

    if (isKrGame) {
      const updatedKr: VerifiedPlayer = {
        playerId: cleaned,
        playerName:
          verifiedPlayer?.playerName && !verifiedPlayer.playerName.startsWith('KR #')
            ? verifiedPlayer.playerName
            : `KR #${cleaned.slice(-4)}`,
        serverAr: 'ببجي الكورية · KR/JP',
        helmetImageSrc: PUBG_KR_MYTHIC_ASSET,
        source: 'id_verified',
      };
      setVerifiedPlayer(updatedKr);
      setPlayerIdInput(cleaned);
      setIsEditingSummaryId(false);
      playConfirmChime();
      return;
    }

    setIsVerifyingInlineId(true);
    try {
      const result = await fetchLivePubgPlayer(cleaned);
      if (result.errorAr || !result.player) {
        setInlineIdError(result.errorAr ?? 'رقم الـ ID غير صالح.');
        return;
      }
      setVerifiedPlayer(result.player);
      setPlayerIdInput(result.player.playerId);
      setIsEditingSummaryId(false);
      playConfirmChime();
    } finally {
      setIsVerifyingInlineId(false);
    }
  };

  const renderSummaryPlayerCard = (testId?: string) => {
    if (!verifiedPlayer) return null;
    return (
      <div
        data-testid={testId}
        className="relative z-10 px-1 py-1 text-right"
      >
        <div className="flex items-center justify-between gap-3">
          {/* RIGHT SIDE (RTL Start): Angled Gaming-Style Edit Button */}
          <button
            type="button"
            onClick={isEditingSummaryId ? handleCancelInlineEdit : handleStartInlineEdit}
            data-testid={testId ? `${testId}-edit-btn` : undefined}
            style={{ clipPath: 'polygon(8px 0, 100% 0, calc(100% - 8px) 100%, 0 100%)' }}
            className={`tap-press inline-flex min-h-[34px] shrink-0 items-center gap-1.5 px-4 text-[11.5px] font-extrabold tracking-wide transition-colors ${
              isEditingSummaryId
                ? 'bg-[#14171F]/12 text-[#14171F] hover:bg-[#14171F]/18 dark:bg-white/14 dark:text-white'
                : 'btn-crimson-gradient text-white shadow-[0_8px_18px_-6px_rgba(140,12,16,0.65)]'
            }`}
          >
            {isEditingSummaryId ? (
              <>
                <X className="h-3.5 w-3.5" strokeWidth={2.6} />
                <span>إلغاء</span>
              </>
            ) : (
              <>
                <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={2.5} />
                <span>تعديل</span>
              </>
            )}
          </button>

          {/* LEFT SIDE (RTL End): Name + ID + Edition, with Game Image on the Far Left (No Green Dot) */}
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="min-w-0 text-left">
              <p
                dir="ltr"
                className="font-brand-en truncate text-sm font-extrabold leading-tight text-[#14171F] dark:text-[#F2F4F8]"
              >
                {verifiedPlayer.playerName}
              </p>
              <p
                dir="ltr"
                className="font-mono-num mt-0.5 text-[11.5px] font-bold text-[#475061] dark:text-[#A8B0BE]"
              >
                ID: {verifiedPlayer.playerId}
              </p>
              <p className="mt-0.5 text-[11px] font-bold text-[#8C0C10] dark:text-[#F26870]">
                {selectedGame.titleAr}
              </p>
            </div>

            <img
              src={PUBG_GAME_ICON_ASSET}
              alt="PUBG Mobile"
              className="h-12 w-12 shrink-0 rounded-xl object-cover shadow-[0_8px_18px_-6px_rgba(15,19,28,0.35)] ring-1 ring-[#14171F]/10 dark:ring-white/15"
            />
          </div>
        </div>

        {/* Inline Player ID Editor: Centered Title, Action Button on Right, Centered Input on Left */}
        <AnimatePresence initial={false}>
          {isEditingSummaryId && (
            <motion.div
              key="inline-player-id-editor"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden"
            >
              <div className="mt-3 space-y-2 border-t border-[#14171F]/10 pt-3 text-center dark:border-white/12">
                <label className="block text-center text-xs font-bold text-[#14171F] dark:text-[#F2F4F8]">
                  تعديل رقم الـ ID
                </label>
                <div className="flex items-center gap-2">
                  {/* Action button on RIGHT (RTL start) */}
                  <button
                    type="button"
                    disabled={isVerifyingInlineId}
                    onClick={() => void handleVerifyInlineId()}
                    data-testid="summary-inline-id-save-btn"
                    className="tap-press btn-crimson-gradient inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white shadow-xs disabled:opacity-65"
                  >
                    {isVerifyingInlineId ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                    )}
                    <span>{isVerifyingInlineId ? 'تحقق...' : 'تحديث'}</span>
                  </button>

                  {/* Centered ID input on LEFT (RTL end) */}
                  <input
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    value={inlineIdDraft}
                    onChange={(e) => {
                      setInlineIdDraft(sanitizePubgId(e.target.value));
                      setInlineIdError(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') void handleVerifyInlineId();
                    }}
                    placeholder="أدخل رقم الـ ID الجديد"
                    data-testid="summary-inline-id-input"
                    className="font-mono-num min-h-[42px] min-w-0 flex-1 rounded-xl border border-[#14171F]/16 bg-white/95 px-3 text-center text-sm font-bold tracking-wider text-[#14171F] shadow-2xs placeholder:font-sans placeholder:text-xs placeholder:font-normal placeholder:tracking-normal placeholder:text-[#6C7689] focus-visible:border-[#8C0C10] focus-visible:outline-none dark:border-white/16 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                  />
                </div>
                {inlineIdError && (
                  <p role="alert" className="text-center text-[11px] font-bold text-[#8F1426] dark:text-[#FCA5A5]">
                    {inlineIdError}
                  </p>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  const handleApplyCoupon = () => {
    const trimmed = couponInput.trim().toUpperCase();
    if (!trimmed) {
      setAppliedCouponCode('');
      setCouponError(null);
      return;
    }
    const res = applyCouponDiscount(selectedPackage.priceEgp, trimmed, coupons, orders);
    if (res.errorAr) {
      setCouponError(res.errorAr);
      setAppliedCouponCode('');
      return;
    }
    setCouponError(null);
    setAppliedCouponCode(trimmed);
  };

  const handleClearCoupon = () => {
    setAppliedCouponCode('');
    setCouponInput('');
    setCouponError(null);
  };

  const renderCouponBlock = (compact = false) => {
    if (couponState.coupon) {
      return (
        <div
          data-testid="coupon-applied-note"
          className="flex items-center justify-between gap-2 rounded-xl border border-[#16A34A]/25 bg-[#16A34A]/8 px-3.5 py-2.5 text-right dark:border-[#22C55E]/28 dark:bg-[#22C55E]/12"
        >
          <div className="flex min-w-0 items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D] dark:text-[#4ADE80]" strokeWidth={2.4} />
            <div className="min-w-0">
              <p className="truncate text-xs font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                كوبون الخصم: <span dir="ltr" className="font-mono-num">{couponState.coupon.code}</span>
              </p>
              <p className="text-[11px] font-bold text-[#15803D] dark:text-[#4ADE80]">
                تم تطبيق خصم {formatEgp(couponState.discountEgp)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClearCoupon}
            aria-label="إزالة الكوبون"
            title="إزالة الكوبون"
            className="tap-press flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/80 text-[#525D70] shadow-2xs hover:text-[#8C0C10] dark:bg-[#1B202D] dark:text-[#A8B0BE]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      );
    }

    return (
      <div>
        <button
          type="button"
          onClick={() => setShowCouponBox((prev) => !prev)}
          data-testid="toggle-coupon-btn"
          aria-expanded={showCouponBox}
          className={`tap-press relative flex w-full items-center justify-center rounded-xl border border-[#14171F]/12 bg-white/85 px-4 font-bold text-[#14171F] shadow-2xs transition-colors hover:bg-white dark:border-white/12 dark:bg-white/[0.06] dark:text-[#F2F4F8] dark:hover:bg-white/[0.1] ${
            compact ? 'py-2.5 text-xs' : 'py-3.5 text-sm'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            <Gift className={`${compact ? 'h-4 w-4' : 'h-4.5 w-4.5'} text-[#8C0C10]`} strokeWidth={2.2} />
            <span>كوبون خصم</span>
          </span>
          <ChevronDown
            className={`absolute left-3.5 ${compact ? 'h-4 w-4' : 'h-4.5 w-4.5'} text-[#525D70] transition-transform duration-200 ${
              showCouponBox ? 'rotate-180' : ''
            }`}
          />
        </button>

        <AnimatePresence initial={false}>
          {showCouponBox && (
            <motion.div
              key="coupon-collapse"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden"
            >
              {/* Action Button "تطبيق" on RIGHT (RTL start), Centered Input on LEFT (RTL end) */}
              <div className="mt-2.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  data-testid="apply-coupon-btn"
                  className="tap-press min-h-[42px] shrink-0 rounded-xl bg-[#14171F] px-4 text-xs font-bold text-white"
                >
                  تطبيق
                </button>
                <input
                  id="coupon-code-input"
                  type="text"
                  dir="ltr"
                  value={couponInput}
                  onChange={(e) => {
                    setCouponInput(e.target.value.toUpperCase());
                    setCouponError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleApplyCoupon();
                  }}
                  placeholder="اكتب الكود هنا"
                  className="font-mono-num min-h-[42px] min-w-0 flex-1 rounded-xl border border-[#14171F]/14 bg-white/95 px-3 text-center text-xs font-bold uppercase tracking-wider text-[#14171F] placeholder:font-sans placeholder:normal-case placeholder:tracking-normal placeholder:text-[#6C7689] focus-visible:border-[#8C0C10] focus-visible:outline-none"
                />
              </div>
              {couponError && (
                <p className="mt-1.5 text-center text-[11px] font-bold text-[#8F1426]">
                  {couponError}
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  const handleCopyAccount = async () => {
    try {
      await navigator.clipboard.writeText(activeProvider.accountValue);
    } catch {
      // Clipboard fallback
    }
    setCopiedAccount(true);
    window.setTimeout(() => setCopiedAccount(false), 1800);
  };

  const handleCopySecondaryAccount = async () => {
    if (!activeProvider.secondaryAccountValue) return;
    try {
      await navigator.clipboard.writeText(activeProvider.secondaryAccountValue);
    } catch {
      // Clipboard fallback
    }
    setCopiedSecondaryAccount(true);
    window.setTimeout(() => setCopiedSecondaryAccount(false), 1800);
  };

  const handleGenerateCodeAndContinue = () => {
    const code = operationCode || generateOrderNumber();
    setOperationCode(code);
    setSubmitError(null);
    goToStep(5);
  };

  const handleReceiptChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setReceiptName('');
      setReceiptDataUrl('');
      setSubmitError('يرجى اختيار ملف صورة صالح للإيصال (PNG أو JPG أو WebP).');
      event.target.value = '';
      return;
    }
    setSubmitError(null);
    setIsCompressingReceipt(true);
    try {
      const compressed = await compressReceiptImage(file);
      if (compressed && compressed.startsWith('data:image/')) {
        setReceiptName(file.name);
        setReceiptDataUrl(compressed);
      } else {
        setReceiptName('');
        setReceiptDataUrl('');
        setSubmitError(
          'تعذر تجهيز صورة الإيصال للحفظ السحابي (حجمها كبير جداً أو صيغتها غير مدعومة). التقط سكرين شوت أو اختر صورة أصغر وحاول مرة أخرى.',
        );
      }
    } finally {
      setIsCompressingReceipt(false);
    }
  };

  const isSignedInVerified = Boolean(authUser && authUser.emailVerified);

  const handleSubmitOrder = async (allowGuestOverride = false) => {
    if (!verifiedPlayer) return;
    const validationErr = validateTransferProof({
      senderAccount,
      transferRef,
      receiptName,
    });
    if (validationErr) {
      setSubmitError(validationErr);
      return;
    }
    if (!receiptDataUrl.startsWith('data:image/')) {
      setSubmitError('يرجى إعادة رفع صورة الإيصال بصيغة JPG أو PNG صالحة قبل الإرسال.');
      return;
    }

    const cleanCustomerPhone = (
      customerPhone.trim() ||
      (activeProvider.id === 'ewallet' ? senderAccount.trim() : '')
    )
      .replace(/[^0-9+ ]/g, '')
      .trim()
      .slice(0, 24);

    if (cleanCustomerPhone.replace(/\D/g, '').length < 10) {
      setSubmitError('أدخل رقم واتساب صحيح (11 رقماً) لنرسل لك صورة إيصال «تم الشحن بنجاح» فور الانتهاء.');
      return;
    }

    if (!isSignedInVerified && saveOrderInAccount && !allowGuestOverride) {
      setSubmitError(null);
      setAuthModalOpen(true);
      return;
    }

    setSubmitError(null);
    setAuthModalOpen(false);
    setIsSubmitting(true);

    const itemsSummaryAr =
      selectedPackage.bonusUc > 0
        ? `${selectedPackage.tierLabelAr} (${formatUc(selectedPackage.ucAmount)} +${formatUc(selectedPackage.bonusUc)} UC)`
        : `${selectedPackage.tierLabelAr} (${formatUc(selectedPackage.ucAmount)} UC)`;

    let orderNumber = operationCode || generateOrderNumber();
    let savedInCloud = false;

    if (
      isSignedInVerified &&
      authUser &&
      (authUser.provider === 'google' || authUser.provider === 'firebase')
    ) {
      try {
        for (let attempt = 0; attempt < 3; attempt++) {
          const exists = await orderNumberExistsInTracking(orderNumber);
          if (!exists) break;
          orderNumber = generateOrderNumber();
        }
        setOperationCode(orderNumber);

        await createOrderInFirestore({
          orderNumber,
          ownerUid: authUser.uid,
          customerName: authUser.displayName || authUser.email || 'عميل Red Power',
          customerPhone: cleanCustomerPhone,
          gameId: selectedGame.id,
          gameTitleAr: selectedGame.titleAr,
          playerId: verifiedPlayer.playerId,
          playerName: verifiedPlayer.playerName,
          packageId: selectedPackage.id,
          itemsSummaryAr,
          totalUc,
          totalEgp: orderTotals.finalEgp,
          paymentMethod: activeProvider.id,
          walletProvider: activeProvider.shortEn,
          senderAccount: senderAccount.trim(),
          transferRef: transferRef.trim(),
          receiptName,
          receiptThumb: receiptDataUrl,
        });
        savedInCloud = true;
      } catch (err) {
        console.warn('Firestore order write unavailable, falling back to server store:', err);
      }
    }

    const newOrder: StoreOrder = {
      orderNumber,
      ownerUid: authUser?.uid,
      customerName: authUser?.displayName || 'ضيف Red Power',
      customerPhone: cleanCustomerPhone,
      createdAtIso: new Date().toISOString(),
      gameId: selectedGame.id,
      gameTitleAr: selectedGame.titleAr,
      playerId: verifiedPlayer.playerId,
      playerName: verifiedPlayer.playerName,
      packageId: selectedPackage.id,
      totalUc,
      totalEgp: orderTotals.finalEgp,
      itemsSummaryAr,
      paymentMethod: activeProvider.id,
      walletProvider: activeProvider.shortEn,
      senderAccount: senderAccount.trim(),
      transferRef: transferRef.trim(),
      receiptName,
      receiptPreviewUrl: receiptDataUrl,
      status: 'pending_review',
      adminNote: '',
      source: savedInCloud ? 'cloud' : 'local',
    };

    try {
      const serverSaved = await createServerOrder(newOrder);
      newOrder.source = serverSaved.source ?? 'cloud';
    } catch (err) {
      console.warn('Server order save fallback:', err);
    }

    onOrderCreated(newOrder);
    setCreatedOrder(newOrder);
    setIsSubmitting(false);
    playConfirmChime();
    goToStep(6);
  };

  const handleBack = () => {
    if (step === 5 && step5Phase === 'proof') {
      setStep5Phase('transfer');
      return;
    }
    if (step === 1 || step === 6) {
      onExitToHome();
      return;
    }
    goToStep((step - 1) as FlowStep);
  };

  return (
    <div
      data-testid="topup-flow-page"
      className="relative min-h-screen overflow-x-clip text-[#14171F] dark:text-[#F2F4F8]"
    >
      {/* Animated Grayscale Parachuting Airdrop Backdrop (replaced on Step 2 by full-page frost backdrop) */}
      {step === 2 ? (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0">
          <img
            src={PUBG_FROST_MODE_ASSET}
            alt=""
            className="h-full w-full object-cover object-center opacity-35 grayscale-[35%] sm:opacity-40 dark:opacity-28 dark:grayscale-[45%]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#F3F5F8]/62 via-[#F3F5F8]/78 to-[#EAEFF5]/88 dark:from-[#0B0D12]/62 dark:via-[#0E1118]/76 dark:to-[#0B0D12]/90" />
        </div>
      ) : (
        <FallingAirdropSilhouettes />
      )}

      {/* Header-Free Floating Corner Controls: Controls Right, Red Power Ribbon Logo Left */}
      <div
        data-testid="topup-floating-nav"
        className="relative z-20 mx-auto flex max-w-6xl items-center justify-between gap-2 px-3.5 pt-3 sm:px-6 sm:pt-5"
      >
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={handleBack}
            data-testid="topup-header-back-btn"
            className="tap-press inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-[#111318]/12 bg-white/85 px-2.5 text-[11.5px] font-bold text-[#111318] shadow-2xs backdrop-blur-md sm:min-h-[40px] sm:gap-1.5 sm:px-3.5 sm:text-sm dark:border-white/12 dark:bg-[#1A1F2B]/85 dark:text-[#F2F4F8]"
          >
            <ArrowRight className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" strokeWidth={2.2} />
            <span>{step === 1 || step === 6 ? 'الرئيسية' : 'رجوع'}</span>
          </button>

          {step !== 1 && step !== 6 && (
            <button
              type="button"
              onClick={onExitToHome}
              data-testid="topup-header-close-btn"
              aria-label="إلغاء الشحن والعودة للرئيسية"
              className="tap-press inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-[#111318]/12 bg-white/85 px-2.5 text-[11.5px] font-bold text-[#475061] shadow-2xs backdrop-blur-md sm:min-h-[40px] sm:gap-1.5 sm:px-3.5 sm:text-sm dark:border-white/12 dark:bg-[#1A1F2B]/85 dark:text-[#B4BCCB]"
            >
              <X className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" strokeWidth={2.2} />
              <span>إلغاء</span>
            </button>
          )}

          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'التبديل للوضع الفاتح' : 'التبديل للوضع الداكن'}
              className="tap-press flex h-8.5 w-8.5 items-center justify-center rounded-xl border border-[#111318]/12 bg-white/85 text-[#111318] shadow-2xs backdrop-blur-md sm:h-10 sm:w-10 dark:border-white/12 dark:bg-[#1A1F2B]/85 dark:text-[#F2F4F8]"
            >
              {isDark ? (
                <Sun className="h-4 w-4 sm:h-[18px] sm:w-[18px]" strokeWidth={1.9} />
              ) : (
                <Moon className="h-4 w-4 sm:h-[18px] sm:w-[18px]" strokeWidth={1.9} />
              )}
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onExitToHome}
          aria-label="العودة للرئيسية — Red Power"
          className="tap-press inline-flex shrink-0 items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C0C10]"
        >
          <RedPowerRibbonLogo heightClass="h-3.5 sm:h-5.5" />
        </button>
      </div>

      {/* Main Workspace (Tightly fitted on mobile to eliminate unnecessary scroll; balanced on desktop) */}
      <main
        className={`relative z-10 mx-auto flex min-h-[calc(100dvh-60px)] flex-col px-3.5 pt-2 sm:px-6 lg:justify-center ${
          step === 3 ? 'justify-start' : 'justify-center'
        } ${
          step === 4
            ? 'max-w-6xl pb-20 lg:py-3 lg:pb-4'
            : step === 3
              ? 'max-w-6xl pb-20 lg:py-5 lg:pb-7'
              : step === 2
                ? 'max-w-6xl pb-6 lg:py-6 lg:pb-8'
                : step === 5
                  ? 'max-w-5xl pb-6 lg:py-4'
                  : 'max-w-4xl pb-6 lg:py-5'
        }`}
      >
        <AnimatePresence mode="wait" custom={direction}>
          {/* STEP 1: Choose Game Edition (Generous Spacing Between Cards) */}
          {step === 1 && (
            <motion.section
              key="step-1"
              custom={direction}
              variants={STEP_TRANSITION}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
              aria-labelledby="step1-heading"
            >
              <div className="mx-auto flex max-w-xl flex-col items-center text-center">
                <img
                  src={isDark ? PUBG_LOGO_WHITE_ASSET : PUBG_LOGO_DARK_ASSET}
                  alt="PUBG Mobile Official Logo"
                  className="h-5.5 w-auto object-contain sm:h-8"
                />
                <h1
                  id="step1-heading"
                  className="font-display mt-1.5 text-xl font-bold text-[#111318] sm:mt-2.5 sm:text-3xl dark:text-[#F2F4F8]"
                >
                  اختر نسخة ببجي موبايل
                </h1>
                <p className="mt-0.5 text-[11px] font-medium text-[#1F2430] sm:mt-1 sm:text-sm dark:text-[#A8B0BE]">
                  اختر بين ببجي العالمية أو ببجي الكورية — شحن مباشر بالـ ID فقط
                </p>
              </div>

              <div className="mx-auto mt-6 grid max-w-4xl grid-cols-1 gap-6 pt-2 sm:mt-9 md:grid-cols-2 md:gap-10 md:pt-4 lg:gap-12">
                {dynamicGameItems.map((game) => {
                  const isAvailable = game.available;
                  return (
                    <motion.button
                      key={game.id}
                      type="button"
                      whileTap={{ scale: isAvailable ? 0.985 : 1 }}
                      onClick={() => handleChooseGame(game)}
                      data-testid={`choose-game-${game.id}`}
                      className={`group relative flex flex-col justify-between overflow-visible rounded-[22px] border text-right backdrop-blur-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C0C10] sm:rounded-[24px] ${
                        isAvailable
                          ? 'border-[#14171F]/14 bg-white/95 shadow-[0_22px_44px_-22px_rgba(15,19,28,0.22)] dark:border-white/14 dark:bg-[#141822]'
                          : 'cursor-not-allowed border-[#9CA3AF]/45 bg-[#E5E7EB] shadow-2xs grayscale dark:border-white/10 dark:bg-[#1B1F27]'
                      }`}
                    >
                      <div className="relative flex h-44 w-full items-end justify-center overflow-visible sm:h-54">
                        <div className="absolute inset-x-2.5 top-2.5 bottom-0 overflow-hidden rounded-[16px] sm:inset-x-3 sm:top-3 sm:rounded-[18px]">
                          <img
                            src={isAvailable ? PUBG_FROST_MODE_ASSET : PUBG_HERO_ERANGEL_ASSET}
                            alt=""
                            aria-hidden="true"
                            className={`h-full w-full object-cover object-center ${
                              isAvailable ? 'grayscale-[35%]' : 'opacity-45 grayscale contrast-90'
                            }`}
                          />
                          <div
                            className={`absolute inset-0 ${
                              isAvailable
                                ? 'bg-gradient-to-t from-[#14171F]/85 via-[#14171F]/35 to-transparent'
                                : 'bg-gradient-to-t from-[#4B5563]/80 via-[#9CA3AF]/55 to-[#D1D5DB]/50 dark:from-[#0F1218]/88 dark:via-[#1F2430]/70 dark:to-[#272D3A]/60'
                            }`}
                          />
                        </div>

                        {isAvailable && (
                          <img
                            src={PUBG_LOGO_WHITE_ASSET}
                            alt="PUBG Mobile"
                            className="absolute top-4 right-5 z-20 h-5 w-auto object-contain drop-shadow sm:top-6 sm:right-6 sm:h-6"
                          />
                        )}

                        <img
                          src={game.imageSrc}
                          alt={game.imageAlt}
                          referrerPolicy="no-referrer"
                          className={`relative z-10 -mt-7 h-[202px] w-auto object-contain object-bottom sm:-mt-10 sm:h-[260px] ${
                            isAvailable
                              ? 'drop-shadow-[0_20px_24px_rgba(0,0,0,0.48)]'
                              : 'opacity-70 grayscale drop-shadow-[0_14px_18px_rgba(0,0,0,0.28)]'
                          }`}
                        />

                        {!isAvailable && (
                          <div className="absolute inset-0 z-20 flex items-center justify-center">
                            <span
                              dir="ltr"
                              className="font-brand-en rounded-xl border border-white/25 bg-[#374151]/90 px-5 py-1.5 text-lg font-extrabold tracking-widest text-white uppercase shadow-lg backdrop-blur-sm sm:rounded-2xl sm:px-6 sm:py-2 sm:text-xl dark:bg-[#111318]/92"
                            >
                              Soon
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="p-4 sm:p-5">
                        <div className="flex items-baseline justify-between gap-2">
                          <h2
                            className={`font-display text-base font-bold sm:text-xl ${
                              isAvailable
                                ? 'text-[#14171F] dark:text-[#F2F4F8]'
                                : 'text-[#4B5563] dark:text-[#9CA3AF]'
                            }`}
                          >
                            {game.titleAr}
                          </h2>
                          <span
                            dir="ltr"
                            className={`font-brand-en text-[11px] font-semibold sm:text-xs ${
                              isAvailable
                                ? 'text-[#525D70] dark:text-[#A8B0BE]'
                                : 'text-[#6B7280] dark:text-[#7D8594]'
                            }`}
                          >
                            {game.subtitleEn}
                          </span>
                        </div>
                        {isAvailable && (
                          <p className="mt-1 text-xs leading-relaxed text-[#475061] sm:text-sm dark:text-[#A8B0BE]">
                            {game.descriptionAr}
                          </p>
                        )}
                        <div className="mt-3 sm:mt-4">
                          {isAvailable ? (
                            <span className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl btn-crimson-gradient px-4 text-xs font-bold text-white shadow-[0_12px_22px_-10px_rgba(140,12,16,0.52)] sm:min-h-[46px] sm:rounded-2xl sm:px-5 sm:text-sm">
                              <span>اختيار {game.titleAr}</span>
                              <ArrowLeft className="h-4 w-4" strokeWidth={2.2} />
                            </span>
                          ) : (
                            <span
                              dir="ltr"
                              className="font-brand-en inline-flex min-h-[42px] w-full items-center justify-center rounded-xl border border-[#9CA3AF]/45 bg-[#D1D5DB] px-4 text-xs font-extrabold tracking-widest text-[#4B5563] uppercase sm:min-h-[44px] sm:rounded-2xl sm:px-5 sm:text-sm dark:border-white/10 dark:bg-[#252A36] dark:text-[#9CA3AF]"
                            >
                              Soon
                            </span>
                          )}
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>

              {krNotice && (
                <div
                  role="status"
                  dir="ltr"
                  className="font-brand-en mx-auto mt-5 max-w-xs rounded-2xl border border-[#9CA3AF]/40 bg-[#E5E7EB] px-5 py-2.5 text-center text-xs font-bold tracking-wider text-[#374151] uppercase shadow-2xs dark:border-white/12 dark:bg-[#1B1F27] dark:text-[#9CA3AF]"
                >
                  {krNotice}
                </div>
              )}
            </motion.section>
          )}

          {/* STEP 2: Full-Page Frost Backdrop + Mobile Clean Centered Form + Desktop Armed Operator Slanted Stage */}
          {step === 2 && (
            <motion.section
              key="step-2"
              custom={direction}
              variants={STEP_TRANSITION}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
              aria-labelledby="step2-heading"
              className="grid w-full grid-cols-1 items-center gap-8 py-4 lg:grid-cols-12 lg:gap-10 lg:py-6"
            >
              {/* RIGHT COLUMN (Full Width Centered on Mobile, Right Half on Desktop): Confirmation Card */}
              <div className="relative mx-auto flex w-full max-w-lg flex-col items-center overflow-hidden rounded-[24px] border border-white/75 bg-white/88 p-5 text-center shadow-[0_24px_54px_-24px_rgba(15,19,28,0.22)] backdrop-blur-2xl sm:rounded-[28px] sm:p-8 lg:col-span-6 lg:max-w-none dark:border-white/12 dark:bg-[#141822]/90">
                {/* Angled Diagonal Translucent Top Artwork Accent Inside the Card (Mobile & Desktop) */}
                <div
                  aria-hidden="true"
                  style={{ clipPath: 'polygon(0 0, 100% 0, 100% 62%, 0 100%)' }}
                  className="pointer-events-none absolute inset-x-0 top-0 z-0 h-24 overflow-hidden sm:h-36"
                >
                  <img
                    src={PUBG_HERO_ERANGEL_ASSET}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-center opacity-42 dark:opacity-34"
                  />
                  <div className="absolute inset-0 bg-gradient-to-b from-white/35 via-white/62 to-white/95 dark:from-[#141822]/35 dark:via-[#141822]/65 dark:to-[#141822]/95" />
                </div>

                <div className="relative z-10 flex w-full flex-col items-center">
                <img
                  src={isDark ? PUBG_LOGO_WHITE_ASSET : PUBG_LOGO_DARK_ASSET}
                  alt="PUBG Mobile Official Logo"
                  className="h-6 w-auto object-contain sm:h-9"
                />
                <h1
                  id="step2-heading"
                  className="font-display mt-2 text-xl font-extrabold text-[#111318] sm:mt-3 sm:text-3xl dark:text-[#F2F4F8]"
                >
                  {isKrGame
                    ? 'بيانات حساب ببجي الكورية'
                    : verifiedPlayer
                      ? 'تأكيد الحساب'
                      : 'تأكيد حسابك في ببجي موبايل'}
                </h1>
                <p className="mt-1 text-[11.5px] font-medium text-[#475061] sm:mt-1.5 sm:text-sm dark:text-[#A8B0BE]">
                  {isKrGame
                    ? 'أدخل رقم الـ ID لحسابك في ببجي الكورية وتابع مباشرةً لاختيار الشدات أو العروض'
                    : verifiedPlayer
                      ? 'راجع بيانات حسابك أدناه ثم اضغط متابعة'
                      : 'أدخل رقم الـ ID للتحقق المباشر من حسابك قبل اختيار الباقة'}
                </p>

                <div className="mt-5 w-full text-right sm:mt-7">
                  <AnimatePresence mode="wait">
                    {verifiedPlayer ? (
                      <motion.div
                        key="verified-only-card"
                        initial={{ opacity: 0, y: 10, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -8, scale: 0.98 }}
                        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                        data-testid="verified-player-card"
                        className="space-y-5"
                      >
                        {/* Verified Account Row — Flat Inside Main Card (No Nested Box!) */}
                        <div className="flex flex-row items-center justify-between gap-4 border-y border-[#14171F]/10 py-4 dark:border-white/12">
                          <div className="shrink-0 text-right">
                            <p className="font-display text-sm font-extrabold text-[#111318] sm:text-base dark:text-[#F2F4F8]">
                              {selectedGame.titleAr}
                            </p>
                          </div>

                          <div className="flex min-w-0 flex-row items-center gap-3 text-left" dir="ltr">
                            <div
                              data-testid="verified-player-game-icon"
                              className="h-[58px] w-[58px] shrink-0 sm:h-[64px] sm:w-[64px]"
                            >
                              <img
                                src={PUBG_GAME_ICON_ASSET}
                                alt="PUBG Mobile"
                                className="h-full w-full rounded-[15px] object-cover shadow-[0_10px_20px_-8px_rgba(17,19,24,0.4)]"
                              />
                            </div>

                            <div className="min-w-0">
                              <p
                                data-testid="verified-player-name"
                                className="font-brand-en truncate text-lg font-extrabold leading-tight text-[#111318] sm:text-xl dark:text-[#F2F4F8]"
                              >
                                {verifiedPlayer.playerName}
                              </p>
                              <p className="font-mono-num mt-0.5 text-xs font-bold text-[#475061] dark:text-[#A8B0BE]">
                                ID: {verifiedPlayer.playerId}
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-2.5">
                          <button
                            type="button"
                            onClick={() => goToStep(3)}
                            data-testid="step2-continue-btn"
                            className="btn-crimson-gradient tap-press inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl px-6 text-sm font-bold text-white shadow-[0_14px_28px_-12px_rgba(140,12,16,0.52)]"
                          >
                            <span>متابعة لاختيار الباقة</span>
                            <ArrowLeft className="h-4.5 w-4.5 text-white" strokeWidth={2.4} />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setVerifiedPlayer(null);
                              setIdError(null);
                            }}
                            data-testid="step2-change-account-btn"
                            className="tap-press inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-[#111318]/12 bg-white/85 px-4 text-xs font-bold text-[#475061] backdrop-blur-md dark:border-white/12 dark:bg-[#1B202D]/85 dark:text-[#B4BCCB]"
                          >
                            تغيير الحساب أو تعديل رقم الـ ID
                          </button>
                        </div>
                      </motion.div>
                    ) : isKrGame ? (
                      <motion.div
                        key="kr-id-direct-form"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.2 }}
                        className="space-y-4"
                      >
                        <div>
                          <label
                            htmlFor="wizard-pubg-kr-id"
                            className="block text-center text-xs font-bold text-[#111318] sm:text-sm dark:text-[#F2F4F8]"
                          >
                            رقم المعرف في ببجي الكورية (Player ID) *
                          </label>
                          <input
                            id="wizard-pubg-kr-id"
                            type="text"
                            inputMode="numeric"
                            dir={playerIdInput ? 'ltr' : 'rtl'}
                            value={playerIdInput}
                            onChange={(e) => {
                              setPlayerIdInput(sanitizePubgId(e.target.value));
                              setIdError(null);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') void handleVerifyId();
                            }}
                            placeholder="أدخل رقم الـ ID"
                            data-testid="kr-player-id-input"
                            className="font-mono-num mt-2 min-h-[52px] w-full rounded-2xl border border-[#111318]/16 bg-white/95 px-4 text-center text-lg font-bold tracking-wider text-[#111318] shadow-xs placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:tracking-normal placeholder:text-[#6C7689] focus-visible:border-[#8C0C10] focus-visible:outline-none dark:border-white/16 dark:bg-[#1B202D]/95 dark:text-[#F2F4F8]"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="wizard-pubg-kr-nick"
                            className="block text-center text-xs font-bold text-[#475061] dark:text-[#A8B0BE]"
                          >
                            اسم الحساب داخل اللعبة (اختياري)
                          </label>
                          <input
                            id="wizard-pubg-kr-nick"
                            type="text"
                            value={krNicknameInput}
                            onChange={(e) => setKrNicknameInput(e.target.value.slice(0, 32))}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleConfirmKrId();
                            }}
                            placeholder="اكتب اسمك في اللعبة (اختياري)"
                            data-testid="kr-player-name-input"
                            className="mt-1.5 min-h-[46px] w-full rounded-2xl border border-[#111318]/14 bg-white/90 px-4 text-center text-sm font-semibold text-[#111318] placeholder:text-xs placeholder:font-normal placeholder:text-[#6C7689] focus-visible:border-[#8C0C10] focus-visible:outline-none dark:border-white/14 dark:bg-[#1B202D]/90 dark:text-[#F2F4F8]"
                          />
                        </div>

                        {idError && (
                          <p role="alert" className="text-center text-xs font-bold text-[#8C0C10] dark:text-[#F87171]">
                            {idError}
                          </p>
                        )}

                        <div className="space-y-2.5">
                          <button
                            type="button"
                            disabled={isVerifyingId}
                            onClick={() => void handleVerifyId()}
                            data-testid="kr-verify-id-btn"
                            className="btn-crimson-gradient tap-press inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl px-6 text-sm font-bold text-white shadow-[0_14px_28px_-12px_rgba(140,12,16,0.52)] disabled:opacity-70"
                          >
                            {isVerifyingId ? (
                              <Loader2 className="h-4 w-4 animate-spin text-white" strokeWidth={2.3} />
                            ) : (
                              <Search className="h-4 w-4 text-white" strokeWidth={2.2} />
                            )}
                            <span>{isVerifyingId ? 'جاري التحقق من الحساب...' : 'تحقق من الحساب'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={handleConfirmKrId}
                            data-testid="kr-step2-continue-btn"
                            className="tap-press inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border border-[#111318]/14 bg-white/90 px-5 text-xs font-bold text-[#14171F] shadow-2xs dark:border-white/14 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                          >
                            <span>المتابعة مباشرة بالـ ID لاختيار الباقة</span>
                            <ArrowLeft className="h-4 w-4" strokeWidth={2.2} />
                          </button>
                        </div>

                        <div className="mt-4 flex flex-col items-center gap-1 border-t border-[#14171F]/10 pt-3.5 text-center dark:border-white/12">
                          <p className="inline-flex items-center justify-center gap-1.5 text-[11px] font-bold text-[#475061] dark:text-[#B4BCCB]">
                            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#111318] dark:text-[#F2F4F8]" strokeWidth={2.2} />
                            <span>شحن مباشر لببجي الكورية بالـ ID فقط بدون كلمة مرور 100%</span>
                          </p>
                        </div>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="id-input-only-form"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.2 }}
                        className="space-y-4"
                      >
                        <div>
                          <label
                            htmlFor="wizard-pubg-id"
                            className="block text-center text-xs font-bold text-[#111318] sm:text-sm dark:text-[#F2F4F8]"
                          >
                            رقم المعرف (Player ID)
                          </label>

                          <div className="mt-2.5 flex flex-col gap-3">
                            <input
                              id="wizard-pubg-id"
                              type="text"
                              inputMode="numeric"
                              dir={playerIdInput ? 'ltr' : 'rtl'}
                              value={playerIdInput}
                              onChange={(e) => {
                                setPlayerIdInput(sanitizePubgId(e.target.value));
                                setIdError(null);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') void handleVerifyId();
                              }}
                              placeholder="أدخل رقم الـ ID"
                              className="font-mono-num min-h-[54px] w-full rounded-2xl border border-[#111318]/16 bg-white/95 px-4 text-center text-lg font-bold tracking-wider text-[#111318] shadow-xs placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:tracking-normal placeholder:text-[#6C7689] focus-visible:border-[#8C0C10] focus-visible:outline-none dark:border-white/16 dark:bg-[#1B202D]/95 dark:text-[#F2F4F8]"
                            />
                            <button
                              type="button"
                              disabled={isVerifyingId}
                              onClick={() => void handleVerifyId()}
                              data-testid="verify-player-id-btn"
                              className="btn-crimson-gradient tap-press inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl px-6 text-sm font-bold text-white shadow-[0_12px_24px_-12px_rgba(140,12,16,0.52)] disabled:opacity-70"
                            >
                              {isVerifyingId ? (
                                <Loader2 className="h-4 w-4 animate-spin text-white" strokeWidth={2.3} />
                              ) : (
                                <Search className="h-4 w-4 text-white" strokeWidth={2.2} />
                              )}
                              <span>{isVerifyingId ? 'جاري التحقق...' : 'تحقق من الحساب'}</span>
                            </button>
                          </div>

                          {idError && (
                            <p role="alert" className="mt-2.5 text-center text-xs font-bold text-[#8C0C10] dark:text-[#F87171]">
                              {idError}
                            </p>
                          )}
                        </div>

                        {/* Flat Helper Info Inside Main Card (No Nested Section Box!) */}
                        <div className="mt-5 flex flex-col items-center gap-1.5 border-t border-[#14171F]/10 pt-4 text-center dark:border-white/12">
                          <img
                            src={PUBG_GAME_ICON_ASSET}
                            alt="PUBG Mobile"
                            className="h-9 w-9 rounded-xl object-cover shadow-xs"
                          />
                          <p className="text-xs font-bold text-[#111318] dark:text-[#F2F4F8]">
                            أين تجد رقم الـ ID؟
                          </p>
                          <p className="max-w-xs text-[11.5px] leading-relaxed text-[#475061] dark:text-[#A8B0BE]">
                            افتح ببجي موبايل ← اضغط على صورتك أعلى اليسار ← انسخ الرقم بجانب الاسم.
                          </p>
                          <p className="mt-0.5 inline-flex items-center justify-center gap-1.5 text-[11px] font-bold text-[#475061] dark:text-[#B4BCCB]">
                            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#111318] dark:text-[#F2F4F8]" strokeWidth={2.2} />
                            <span>تحقق مباشر من الحساب بدون كلمة مرور 100%</span>
                          </p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
                </div>
              </div>

              {/* DESKTOP ONLY LEFT STAGE: Clean Aligned Slanted Erangel Frame + Layered Crimson Offset + Balanced Floating UC Trio */}
              <div
                aria-hidden="true"
                data-testid="step2-desktop-operator-stage"
                className="relative hidden min-h-[500px] items-center justify-center overflow-visible lg:col-span-6 lg:flex"
              >
                {/* Soft Neutral Ambient Glow Behind Frame */}
                <div className="pointer-events-none absolute h-[380px] w-[380px] rounded-full bg-[radial-gradient(circle,rgba(140,12,16,0.16)_0%,rgba(148,163,184,0.18)_48%,transparent_72%)] blur-2xl dark:bg-[radial-gradient(circle,rgba(140,12,16,0.3)_0%,rgba(51,65,85,0.24)_50%,transparent_72%)]" />

                {/* Unified Floating Composition: Rotates Between Classic Red-Smoke Erangel + Slide #1 (Lvl 3) & Slide #3 (Classic) Collages */}
                <motion.div
                  animate={{ y: [0, -7, 0] }}
                  transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
                  className="relative flex h-[430px] w-[420px] items-center justify-center"
                >
                  <AnimatePresence mode="wait">
                    {(() => {
                      const activeVisual =
                        STEP2_STAGE_VISUALS[step2ArtIdx % STEP2_STAGE_VISUALS.length];
                      if (activeVisual.kind === 'slanted') {
                        return (
                          <motion.div
                            key={activeVisual.id}
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.96 }}
                            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                            className="relative h-full w-full"
                          >
                            {/* Matching-Angle Deep Crimson Offset Backing Plate */}
                            <div
                              style={{ clipPath: 'polygon(12% 0%, 100% 0%, 88% 100%, 0% 100%)' }}
                              className="pointer-events-none absolute inset-0 translate-x-3.5 translate-y-3.5 bg-[#8C0C10]/88 shadow-[0_24px_48px_-20px_rgba(140,12,16,0.55)]"
                            />

                            {/* Subtle Matching-Angle Hairline Frame on Opposite Corner */}
                            <div
                              style={{ clipPath: 'polygon(12% 0%, 100% 0%, 88% 100%, 0% 100%)' }}
                              className="pointer-events-none absolute inset-0 -translate-x-2.5 -translate-y-2.5 border border-[#14171F]/12 bg-white/30 backdrop-blur-sm dark:border-white/15 dark:bg-white/6"
                            />

                            {/* Classic Red-Smoke Erangel Keyart Inside Slanted Frame */}
                            <div
                              style={{ clipPath: 'polygon(12% 0%, 100% 0%, 88% 100%, 0% 100%)' }}
                              className="relative z-10 h-full w-full overflow-hidden bg-[#111318] shadow-[0_30px_60px_-24px_rgba(0,0,0,0.58)]"
                            >
                              <img
                                src={activeVisual.src}
                                alt={activeVisual.alt}
                                referrerPolicy="no-referrer"
                                className="h-full w-full scale-105 object-cover object-center"
                              />
                              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111318]/48 via-transparent to-[#111318]/12" />
                            </div>
                          </motion.div>
                        );
                      }

                      return (
                        <motion.div
                          key={activeVisual.id}
                          initial={{ opacity: 0, scale: 0.94 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                          className="relative flex h-[395px] w-[405px] items-center justify-center"
                        >
                          {/* 3-Card Fanned PUBG Collage Behind Character */}
                          <div className="pointer-events-none absolute top-2 left-1/2 z-0 h-[126px] w-[200px] -translate-x-1/2 overflow-hidden rounded-2xl border-2 border-white/85 bg-[#11151E] opacity-92 shadow-[0_16px_30px_-14px_rgba(15,19,28,0.34)] dark:border-white/22">
                            <img
                              src={activeVisual.top}
                              alt=""
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover object-top"
                            />
                          </div>
                          <div className="pointer-events-none absolute top-12 left-2 z-[1] h-[220px] w-[154px] -rotate-10 overflow-hidden rounded-2xl border-2 border-white/85 bg-[#11151E] shadow-[0_20px_36px_-14px_rgba(15,19,28,0.36)] dark:border-white/22">
                            <img
                              src={activeVisual.left}
                              alt=""
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover object-top"
                            />
                          </div>
                          <div className="pointer-events-none absolute top-11 right-2 z-[1] h-[220px] w-[154px] rotate-10 overflow-hidden rounded-2xl border-2 border-white/85 bg-[#11151E] shadow-[0_20px_36px_-14px_rgba(15,19,28,0.36)] dark:border-white/22">
                            <img
                              src={activeVisual.right}
                              alt=""
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover object-top"
                            />
                          </div>

                          {/* Transparent Foreground PUBG Character Cutout */}
                          <img
                            src={activeVisual.characterSrc}
                            alt={activeVisual.alt}
                            referrerPolicy="no-referrer"
                            className="bust-feather relative z-10 mt-6 h-[360px] w-auto max-w-[355px] object-contain drop-shadow-[0_24px_30px_rgba(17,19,24,0.3)] dark:drop-shadow-[0_26px_36px_rgba(0,0,0,0.68)]"
                          />
                        </motion.div>
                      );
                    })()}
                  </AnimatePresence>

                  {/* Balanced Trio of Official Transparent UC Packs Popping Off the Frame Edges */}
                  <motion.img
                    src={UC_1800_ASSET}
                    alt=""
                    animate={{ y: [0, -8, 0], rotate: [-4, 2, -4] }}
                    transition={{ duration: 4.6, repeat: Infinity, ease: 'easeInOut' }}
                    className="pointer-events-none absolute -top-5 -left-4 z-20 h-22 w-auto object-contain drop-shadow-[0_18px_22px_rgba(0,0,0,0.38)]"
                  />
                  <motion.img
                    src={UC_600_ASSET}
                    alt=""
                    animate={{ y: [0, 8, 0], rotate: [4, -3, 4] }}
                    transition={{ duration: 4.2, delay: 0.4, repeat: Infinity, ease: 'easeInOut' }}
                    className="pointer-events-none absolute -right-4 -bottom-3 z-20 h-20 w-auto object-contain drop-shadow-[0_16px_22px_rgba(0,0,0,0.38)]"
                  />
                  <motion.img
                    src={UC_60_ASSET}
                    alt=""
                    animate={{ y: [0, -6, 0], rotate: [6, -5, 6] }}
                    transition={{ duration: 3.9, delay: 0.8, repeat: Infinity, ease: 'easeInOut' }}
                    className="pointer-events-none absolute bottom-10 -left-7 z-20 h-14 w-auto object-contain drop-shadow-[0_14px_18px_rgba(0,0,0,0.35)]"
                  />
                </motion.div>
              </div>
            </motion.section>
          )}

          {/* STEP 3: Centered Heading & Frosted Glass Category Tabs + Animated Grid + Centered Desktop Summary Sidebar */}
          {step === 3 && (
            <motion.section
              key="step-3"
              custom={direction}
              variants={STEP_TRANSITION}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
              aria-labelledby="step3-heading"
              className="w-full"
            >
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
                {/* RIGHT COLUMN (RTL col 1, lg:col-span-8): Fixed-Height Heading + Glass Category Switcher + Animated Glass Grid */}
                <div className="flex flex-col lg:col-span-8">
                  <div className="flex flex-col items-center gap-3 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <img
                        src={isDark ? PUBG_LOGO_WHITE_ASSET : PUBG_LOGO_DARK_ASSET}
                        alt="PUBG Mobile"
                        className="h-5 w-auto object-contain opacity-85"
                      />
                      <span className="text-xs font-bold text-[#8F1426]">{selectedGame.titleAr}</span>
                    </div>
                    <h1
                      id="step3-heading"
                      className="font-display text-xl font-extrabold text-[#14171F] sm:text-2xl"
                    >
                      اختر الباقة أو الاشتراك
                    </h1>

                    {/* Dynamic Category Tabs: 4 tabs for Global, 2 focused tabs (UC + KR Offers) for KR */}
                    <div
                      role="tablist"
                      aria-label="أقسام باقات ببجي موبايل"
                      className={`grid w-full items-center gap-1 rounded-2xl border border-white/85 bg-white/66 p-1.5 shadow-[0_12px_30px_-20px_rgba(15,19,28,0.22)] backdrop-blur-2xl ${
                        isKrGame ? 'grid-cols-2' : 'grid-cols-4'
                      }`}
                    >
                      {activeCategoryTabs.map((tab) => {
                        const active = category === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            data-testid={`cat-tab-${tab.id}`}
                            onClick={() => {
                              setCategory(tab.id);
                              const firstInCat =
                                tab.id === 'prime_all'
                                  ? filterPackagesByCategory('prime', activeCatalog)[0]
                                  : filterPackagesByCategory(tab.id as CatalogCategory, activeCatalog)[0];
                              if (firstInCat) setSelectedPackage(firstInCat);
                            }}
                            className={`tap-press relative min-h-[34px] rounded-xl px-1 text-[10.5px] font-bold whitespace-nowrap transition-colors sm:min-h-[38px] sm:px-3 sm:text-[13px] ${
                              active ? 'text-white' : 'text-[#475061]'
                            }`}
                          >
                            {active && (
                              <motion.span
                                layoutId="category-glass-pill"
                                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                                className="absolute inset-0 rounded-xl bg-[#14171F]/90 shadow-[0_8px_18px_-8px_rgba(15,19,28,0.45)] backdrop-blur-md dark:bg-[#8C0C10]"
                              />
                            )}
                            <span className="relative z-10">{tab.labelAr}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Fixed-Height Packages Wrapper (Larger Mobile UI + Extra PC Height So Bottom Text Never Clips) */}
                  <div className="mt-3 min-h-[416px] sm:mt-4 sm:min-h-[584px] lg:min-h-[590px]">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={category}
                        initial={{ opacity: 0, y: 10, scale: 0.99 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -8, scale: 0.99 }}
                        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                        data-testid="uc-packages-grid"
                        className="grid content-start grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4"
                      >
                        {visiblePackages.map((pkg) => {
                          const isSelected = selectedPackage.id === pkg.id;
                          return (
                            <motion.button
                              key={pkg.id}
                              type="button"
                              whileTap={{ scale: 0.98 }}
                              onClick={() => setSelectedPackage(pkg)}
                              data-testid={`select-uc-${pkg.id}`}
                              aria-pressed={isSelected}
                              className={`relative flex h-[196px] flex-col items-center justify-between overflow-hidden rounded-[20px] border p-3 text-center backdrop-blur-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C0C10] sm:h-[282px] sm:rounded-[22px] sm:p-4 ${
                                isSelected
                                  ? 'border-2 border-[#8C0C10] bg-white/94 shadow-[0_18px_36px_-18px_rgba(140,12,16,0.3)]'
                                  : 'border-white/85 bg-white/74 shadow-[0_12px_28px_-20px_rgba(15,19,28,0.2)]'
                              }`}
                            >
                            {/* Subtle Selection Radio Dot + Clean Unboxed Badge Icon */}
                            <div className="flex w-full shrink-0 items-center justify-between gap-1">
                              <span className="inline-flex min-w-0 items-center gap-1 truncate text-[10px] font-bold text-[#525D70] sm:text-[11px] dark:text-[#A8B0BE]">
                                {pkg.promoBadgeAr?.includes('توفير') ? (
                                  <Flame className="h-3 w-3 shrink-0 text-[#DC351C] sm:h-3.5 sm:w-3.5 dark:text-[#FF785A]" strokeWidth={2.3} />
                                ) : pkg.promoBadgeAr?.includes('طلباً') || pkg.tierLabelAr.includes('الأكثر مبيعاً') ? (
                                  <TrendingUp className="h-3 w-3 shrink-0 text-[#8C0C10] sm:h-3.5 sm:w-3.5 dark:text-[#F26870]" strokeWidth={2.3} />
                                ) : pkg.isVip ? (
                                  <Crown className="h-3 w-3 shrink-0 text-[#B47B12] sm:h-3.5 sm:w-3.5 dark:text-[#F5C55B]" strokeWidth={2.2} />
                                ) : pkg.promoBadgeAr ? (
                                  <Sparkles className="h-3 w-3 shrink-0 text-[#8C0C10] sm:h-3.5 sm:w-3.5 dark:text-[#F26870]" strokeWidth={2.2} />
                                ) : null}
                                <span className="truncate">
                                  {pkg.category === 'uc' ? pkg.tierLabelAr : (pkg.promoBadgeAr ?? '')}
                                </span>
                              </span>
                              <span
                                className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border sm:h-5 sm:w-5 ${
                                  isSelected
                                    ? 'border-[#8F1426] btn-crimson-gradient text-white'
                                    : 'border-[#14171F]/20 bg-white/85 text-transparent'
                                }`}
                              >
                                <Check className="h-2.5 w-2.5 sm:h-3 sm:w-3" strokeWidth={3} />
                              </span>
                            </div>

                            {/* Official Transparent UC Image */}
                            <div className="my-1.5 flex h-14 w-full shrink-0 items-center justify-center sm:my-2 sm:h-20 lg:h-24">
                              <img
                                src={pkg.imageSrc}
                                alt={pkg.imageAlt}
                                referrerPolicy="no-referrer"
                                className="max-h-full w-auto max-w-full object-contain drop-shadow-[0_10px_14px_rgba(15,19,28,0.16)]"
                              />
                            </div>

                            {/* Pack Title / UC Amount & EGP Price */}
                            <div className="w-full shrink-0">
                              {pkg.category === 'uc' ? (
                                <>
                                  <div
                                    className="flex flex-wrap items-baseline justify-center gap-x-1 whitespace-nowrap"
                                    dir="ltr"
                                  >
                                    <span
                                      className={`font-display gold-metallic-text tabular-nums font-extrabold ${
                                        pkg.bonusUc > 0
                                          ? 'text-[15px] sm:text-[21px]'
                                          : 'text-lg sm:text-2xl'
                                      }`}
                                    >
                                      {formatUc(pkg.ucAmount)}
                                      {pkg.bonusUc > 0 ? ` + ${formatUc(pkg.bonusUc)}` : ''}
                                    </span>
                                    <span className="font-brand-en text-[10px] font-extrabold text-[#9A6E1B] sm:text-xs">
                                      UC
                                    </span>
                                  </div>
                                  <p className="mt-0.5 min-h-[15px] text-[10px] font-semibold text-[#525D70] tabular-nums sm:min-h-[16px] sm:text-[11px]">
                                    {pkg.bonusUc > 0
                                      ? `الإجمالي ${formatUc(pkg.ucAmount + pkg.bonusUc)} UC`
                                      : 'شحن فوري'}
                                  </p>
                                </>
                              ) : (
                                <>
                                  <p className="font-display truncate text-xs font-bold text-[#14171F] sm:text-sm">
                                    {pkg.tierLabelAr}
                                  </p>
                                  <p dir="ltr" className="mt-0.5 text-[10.5px] font-bold text-[#9A6E1B] tabular-nums sm:text-[11px]">
                                    {formatUc(pkg.ucAmount)} UC
                                    {pkg.bonusUc > 0 ? ` + ${formatUc(pkg.bonusUc)}` : ''}
                                  </p>
                                  {pkg.category === 'kr_offers' && (
                                    <p className="mt-0.5 hidden truncate text-[10px] font-medium text-[#525D70] sm:block">
                                      {pkg.deliveryNoteAr}
                                    </p>
                                  )}
                                </>
                              )}

                              <div className="mt-2 flex flex-wrap items-baseline justify-center gap-1.5 border-t border-[#14171F]/8 pt-2 sm:mt-2.5 sm:pt-2.5">
                                <span className="font-display tabular-nums text-base font-extrabold leading-none text-[#14171F] sm:text-lg">
                                  {formatEgp(pkg.priceEgp)}
                                </span>
                                {pkg.originalPriceEgp && pkg.originalPriceEgp > pkg.priceEgp && (
                                  <span className="font-display tabular-nums text-[11px] font-bold leading-none text-[#7C8698] line-through sm:text-xs dark:text-[#848FA3]">
                                    {formatEgp(pkg.originalPriceEgp)}
                                  </span>
                                )}
                              </div>
                            </div>
                          </motion.button>
                        );
                      })}
                    </motion.div>
                  </AnimatePresence>
                  </div>
                </div>

                {/* DESKTOP LEFT FROSTED GLASS SUMMARY SIDEBAR (Soft Top Artwork Gradient Across Title & Player) */}
                <aside
                  data-testid="step3-left-summary"
                  className="relative hidden overflow-hidden rounded-[24px] border border-white/85 bg-white/84 shadow-[0_20px_44px_-22px_rgba(15,19,28,0.22)] backdrop-blur-2xl lg:col-span-4 lg:flex lg:h-full lg:flex-col dark:border-white/12 dark:bg-[#141822]/90"
                >
                  {/* Soft Translucent PUBG Artwork Fading Down Behind Title & Player Name */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 z-0 h-48 overflow-hidden"
                  >
                    <img
                      src={PUBG_HERO_ERANGEL_ASSET}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top opacity-38 dark:opacity-32"
                    />
                    <div className="absolute inset-0 bg-gradient-to-b from-white/25 via-white/70 to-white/100 dark:from-[#141822]/25 dark:via-[#141822]/75 dark:to-[#141822]" />
                  </div>

                  {/* Clean Header Flowing Directly Into Card (No Hard Line Underneath) */}
                  <div className="relative z-10 flex flex-col items-center justify-center px-5 pt-6 pb-2 text-center">
                    <span className="font-display text-base font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                      ملخص الشحن
                    </span>
                  </div>

                  <div className="relative z-10 flex flex-1 flex-col gap-4 px-5 pt-3.5 pb-5 text-center">
                    {/* Customer Identity Slightly Lowered Over Top Gradient */}
                    <div className="pt-1">
                      {renderSummaryPlayerCard('summary-player-info')}
                    </div>

                    {/* Selected Pack Preview (Expands Flexibly to Fill Vertical Space — Larger UC Artwork & Details) */}
                    <div className="mt-1 flex flex-1 flex-col items-center justify-center gap-3 rounded-2xl border border-[#14171F]/8 bg-white/82 px-5 py-6 text-center shadow-[0_10px_24px_-18px_rgba(15,19,28,0.18)] dark:border-white/10 dark:bg-white/[0.04]">
                      {(() => {
                        const badgeText = selectedPackage.promoBadgeAr;
                        if (badgeText?.includes('توفير')) {
                          return (
                            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#DC351C] dark:text-[#FF785A]">
                              <Flame className="h-4 w-4 shrink-0" strokeWidth={2.3} />
                              <span>{badgeText}</span>
                            </span>
                          );
                        }
                        if (badgeText?.includes('طلباً') || selectedPackage.tierLabelAr.includes('الأكثر مبيعاً')) {
                          return (
                            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#8C0C10] dark:text-[#F26870]">
                              <TrendingUp className="h-4 w-4 shrink-0" strokeWidth={2.4} />
                              <span>{badgeText ?? 'الأكثر طلباً'}</span>
                            </span>
                          );
                        }
                        if (badgeText?.includes('الموسم') || badgeText?.includes('الرويال')) {
                          return (
                            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#B47B12] dark:text-[#F5C55B]">
                              <Award className="h-4 w-4 shrink-0" strokeWidth={2.3} />
                              <span>{badgeText}</span>
                            </span>
                          );
                        }
                        if (badgeText) {
                          return (
                            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#8C0C10] dark:text-[#F26870]">
                              <Sparkles className="h-4 w-4 shrink-0" strokeWidth={2.3} />
                              <span>{badgeText}</span>
                            </span>
                          );
                        }
                        if (selectedPackage.isVip) {
                          return (
                            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#B47B12] dark:text-[#F5C55B]">
                              <Crown className="h-4 w-4 shrink-0" strokeWidth={2.2} />
                              <span>باقة VIP</span>
                            </span>
                          );
                        }
                        return (
                          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#525D70] dark:text-[#A8B0BE]">
                            <Zap className="h-3.5 w-3.5 shrink-0 text-[#8C0C10] dark:text-[#F26870]" strokeWidth={2.3} />
                            <span>شحن فوري</span>
                          </span>
                        );
                      })()}

                      <img
                        src={selectedPackage.imageSrc}
                        alt={selectedPackage.imageAlt}
                        className="h-32 w-32 shrink-0 object-contain drop-shadow-[0_18px_24px_rgba(15,19,28,0.26)] xl:h-36 xl:w-36 dark:drop-shadow-[0_20px_28px_rgba(0,0,0,0.7)]"
                      />

                      <div className="min-w-0 space-y-1">
                        <p className="truncate text-[15px] font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                          {selectedPackage.tierLabelAr}
                        </p>
                        <p dir="ltr" className="font-display gold-metallic-text text-center text-xl font-extrabold tabular-nums">
                          {selectedPackage.bonusUc > 0
                            ? `${formatUc(selectedPackage.ucAmount)} + ${formatUc(selectedPackage.bonusUc)} UC`
                            : `${formatUc(totalUc)} UC`}
                        </p>
                        <p className="text-[11px] font-semibold text-[#525D70] dark:text-[#A8B0BE]">
                          {selectedPackage.deliveryNoteAr}
                        </p>
                      </div>
                    </div>

                    {/* Collapsible Coupon Trigger / Applied Banner */}
                    <div>
                      {renderCouponBlock(false)}
                    </div>

                    {/* Bottom Total Price + Primary CTA (Clean Flat Layout, Zero Box Behind Total) */}
                    <div className="space-y-3.5 border-t border-[#14171F]/10 pt-3.5 text-center dark:border-white/10">
                      {couponState.discountEgp > 0 && (
                        <div className="flex items-center justify-center gap-2 text-xs text-[#8F1426] dark:text-[#F26870]">
                          <span>خصم الكوبون ({couponState.coupon?.code}):</span>
                          <span className="tabular-nums font-bold">
                            -{formatEgp(couponState.discountEgp)}
                          </span>
                        </div>
                      )}

                      <div className="flex flex-col items-center justify-center gap-1">
                        <span className="text-xs font-bold text-[#525D70] dark:text-[#A8B0BE]">
                          الإجمالي قبل رسوم الدفع
                        </span>
                        <div className="flex items-baseline justify-center gap-2.5">
                          <span className="font-display tabular-nums text-3xl font-extrabold leading-none text-[#8C0C10] dark:text-[#F26870]">
                            {formatEgp(Math.max(0, selectedPackage.priceEgp - couponState.discountEgp))}
                          </span>
                          {selectedPackage.originalPriceEgp &&
                            selectedPackage.originalPriceEgp > selectedPackage.priceEgp && (
                              <span className="font-display tabular-nums text-sm font-bold text-[#7C8698] line-through dark:text-[#8E98AB]">
                                {formatEgp(selectedPackage.originalPriceEgp)}
                              </span>
                            )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => goToStep(4)}
                        data-testid="step3-next-btn"
                        className="tap-press group flex min-h-[76px] w-full flex-col items-center justify-center gap-1.5 rounded-2xl btn-crimson-gradient px-5 py-3 text-center text-white shadow-[0_16px_28px_-12px_rgba(143,20,38,0.55)] ring-1 ring-white/15 transition-transform hover:-translate-y-0.5"
                      >
                        <span className="flex h-8.5 w-8.5 items-center justify-center rounded-xl bg-white/16 ring-1 ring-white/25 transition-transform duration-200 group-hover:scale-105">
                          <Wallet className="h-4.5 w-4.5 text-white" strokeWidth={2.2} />
                        </span>
                        <span className="font-display inline-flex items-center gap-1.5 text-sm font-extrabold leading-tight text-white">
                          <span>التالي — اختيار طريقة الدفع</span>
                          <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" strokeWidth={2.4} />
                        </span>
                      </button>
                    </div>
                  </div>
                </aside>
              </div>
            </motion.section>
          )}

          {/* STEP 4: Payment Selection (Right) + Order Summary (Left) -> Auto-Generate Operation Code */}
          {step === 4 && verifiedPlayer && (
            <motion.section
              key="step-4"
              custom={direction}
              variants={STEP_TRANSITION}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
              aria-labelledby="step4-heading"
              data-testid="step4-checkout-grid"
              className="w-full"
            >
              {/* Restful Heading (Compact on Mobile, Spacious on Desktop) */}
              <div className="mb-3 flex flex-col items-center justify-center gap-1 text-center sm:mb-5">
                <div className="flex items-center justify-center gap-2.5 sm:gap-3">
                  <div className="inline-flex h-8.5 w-8.5 items-center justify-center rounded-xl bg-[#14171F] text-white shadow-xs sm:h-10 sm:w-10 dark:border dark:border-white/14 dark:bg-[#1B202D] dark:text-[#F2F4F8]">
                    <CreditCard className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={2.1} />
                  </div>
                  <div className="text-right">
                    <p className="text-[10.5px] font-bold text-[#475061] sm:text-[11.5px] dark:text-[#B4BCCB]">
                      وسيلة الدفع داخل مصر
                    </p>
                    <h1
                      id="step4-heading"
                      className="font-display text-base font-extrabold leading-tight text-[#14171F] sm:text-xl dark:text-[#F2F4F8]"
                    >
                      اختر طريقة التحويل
                    </h1>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 lg:items-stretch lg:gap-6">
                {/* RIGHT COLUMN (RTL col 1, lg:col-span-7): Wide Full-Height Frosted Glass Payment Tiles on Desktop */}
                <div className="flex flex-col lg:col-span-7">
                  <div className="flex flex-1 flex-col justify-between rounded-[22px] border border-white/75 bg-white/52 p-3.5 shadow-[0_18px_40px_-24px_rgba(15,19,28,0.2)] backdrop-blur-2xl sm:rounded-[26px] sm:p-5 lg:p-6 dark:border-white/12 dark:bg-[#141822]/55">
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5 lg:flex-1 lg:grid-cols-2 lg:auto-rows-fr lg:gap-4">
                      {paymentProviders.map((provider) => {
                        const active = provider.providerId === providerId;
                        const isFree = provider.feeEgp === 0;
                        const logo = OFFICIAL_LOGO_MAP[provider.providerId];
                        return (
                          <button
                            key={provider.providerId}
                            type="button"
                            onClick={() => setProviderId(provider.providerId)}
                            data-testid={`pay-provider-${provider.providerId}`}
                            data-selected={active ? 'true' : 'false'}
                            aria-pressed={active}
                            className={`pay-glass-tile tap-press relative flex min-h-[106px] flex-col items-center justify-center gap-1.5 rounded-2xl border p-3 text-center backdrop-blur-xl transition-all duration-200 sm:min-h-[126px] sm:gap-2 sm:p-4 lg:min-h-[146px] lg:gap-2.5 lg:p-6 ${
                              active
                                ? 'border-[#14171F]/24 bg-white/92 shadow-[0_16px_32px_-16px_rgba(15,19,28,0.26),inset_0_1px_0_rgba(255,255,255,0.95)] ring-1 ring-white/80 dark:border-white/38 dark:bg-white/[0.15] dark:shadow-[0_18px_36px_-18px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.2)] dark:ring-white/15'
                                : 'border-white/65 bg-white/46 hover:bg-white/72 dark:border-white/10 dark:bg-white/[0.045] dark:hover:bg-white/[0.085]'
                            }`}
                          >
                            {/* Subtle Glass Selection Indicator Dot */}
                            <span
                              aria-hidden="true"
                              className={`absolute top-2.5 left-2.5 flex h-4.5 w-4.5 items-center justify-center rounded-full border transition-all lg:top-3.5 lg:left-3.5 lg:h-5 lg:w-5 ${
                                active
                                  ? 'border-[#14171F] bg-[#14171F] text-white shadow-2xs dark:border-[#D6363F] dark:bg-[#8C0C10] dark:text-white'
                                  : 'border-[#14171F]/16 bg-white/50 text-transparent dark:border-white/16 dark:bg-white/5'
                              }`}
                            >
                              <Check className="h-2.5 w-2.5 lg:h-3 lg:w-3" strokeWidth={3} />
                            </span>

                            <div className="flex h-9 w-20 items-center justify-center sm:h-10 sm:w-24 lg:h-12 lg:w-28">
                              <img
                                src={logo.src}
                                alt={logo.alt}
                                className="pay-tile-logo max-h-7.5 w-auto max-w-full object-contain sm:max-h-8.5 lg:max-h-10"
                              />
                            </div>
                            <p className="mt-0.5 text-[11.5px] font-bold text-[#14171F] sm:text-[13px] lg:text-[15px] dark:text-[#F2F4F8]">
                              {provider.nameAr}
                            </p>
                            <p className="text-[10.5px] font-semibold tabular-nums text-[#525D70] sm:text-[11px] lg:text-xs dark:text-[#A8B0BE]">
                              {isFree ? 'بدون عمولة (0 ج.م)' : '+5 ج.م رسوم'}
                            </p>
                          </button>
                        );
                      })}

                      {/* 6th Balanced Frosted Glass Tile: Fawry Pay (Soon) */}
                      <div
                        aria-disabled="true"
                        className="flex min-h-[106px] cursor-not-allowed flex-col items-center justify-center gap-1.5 rounded-2xl border border-white/55 bg-white/30 p-3 text-center opacity-70 backdrop-blur-xl grayscale sm:min-h-[126px] sm:gap-2 sm:p-4 lg:min-h-[146px] lg:gap-2.5 lg:p-6 dark:border-white/8 dark:bg-white/[0.03]"
                      >
                        <div className="flex h-9 items-center justify-center gap-1 text-[#4B5563] sm:h-10 lg:h-12 dark:text-[#9CA3AF]">
                          <Zap className="h-4.5 w-4.5 sm:h-5 sm:w-5 lg:h-6 lg:w-6" strokeWidth={2.2} />
                          <span className="font-brand-en text-xs font-extrabold tracking-tight sm:text-sm lg:text-base">
                            Fawry
                          </span>
                        </div>
                        <p className="text-[11.5px] font-bold text-[#4B5563] sm:text-[13px] lg:text-[15px] dark:text-[#9CA3AF]">تحويل فوري</p>
                        <span
                          dir="ltr"
                          className="font-brand-en rounded-md bg-[#14171F]/10 px-2 py-0.5 text-[9.5px] font-extrabold tracking-wider text-[#374151] uppercase sm:text-[10px] lg:px-2.5 lg:text-[11px] dark:bg-white/10 dark:text-[#9CA3AF]"
                        >
                          Soon
                        </span>
                      </div>
                    </div>

                    <p className="mt-3.5 text-center text-[11px] font-medium text-[#525D70] sm:mt-4 sm:text-xs dark:text-[#9CA3AF]">
                      ستظهر بيانات التحويل والعنوان الكامل في الخطوة التالية مباشرةً.
                    </p>
                  </div>
                </div>

                {/* DESKTOP LEFT COLUMN (RTL col 2, lg:col-span-5): Spacious Equal Height Order Summary */}
                <aside className="relative hidden overflow-hidden rounded-[24px] border border-white/85 bg-white/84 shadow-[0_20px_44px_-22px_rgba(15,19,28,0.22)] backdrop-blur-2xl lg:col-span-5 lg:flex lg:h-full lg:flex-col dark:border-white/12 dark:bg-[#141822]/90">
                  {/* Soft Translucent PUBG Artwork Fading Down Behind Title & Player Name */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 z-0 h-48 overflow-hidden"
                  >
                    <img
                      src={PUBG_HERO_ERANGEL_ASSET}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top opacity-38 dark:opacity-32"
                    />
                    <div className="absolute inset-0 bg-gradient-to-b from-white/25 via-white/70 to-white/100 dark:from-[#141822]/25 dark:via-[#141822]/75 dark:to-[#141822]" />
                  </div>

                  <div className="relative z-10 flex items-center justify-center px-5 pt-6 pb-2 text-center">
                    <span className="font-display text-base font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                      تفاصيل الطلب
                    </span>
                  </div>

                  <div className="relative z-10 flex flex-1 flex-col gap-4 px-6 pt-3.5 pb-6 text-center">
                    {/* Player Row Sitting Cleanly Over Top Gradient */}
                    <div className="pt-1">
                      {renderSummaryPlayerCard('step4-summary-player-info')}
                    </div>

                    <div className="flex items-center justify-center gap-3.5 rounded-2xl border border-[#14171F]/8 bg-white/82 px-4 py-3.5 text-center dark:border-white/10 dark:bg-white/[0.04]">
                      <img
                        src={selectedPackage.imageSrc}
                        alt={selectedPackage.imageAlt}
                        className="h-14 w-16 shrink-0 object-contain drop-shadow-[0_10px_14px_rgba(15,19,28,0.22)]"
                      />
                      <div className="text-right">
                        <p className="text-sm font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                          {selectedPackage.tierLabelAr}
                        </p>
                        <p dir="ltr" className="font-display gold-metallic-text text-right text-sm font-extrabold">
                          {formatUc(totalUc)} UC
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => goToStep(3)}
                        className="tap-press mr-auto rounded-lg bg-[#8C0C10]/10 px-2.5 py-1 text-xs font-bold text-[#8C0C10] dark:bg-[#F26870]/15 dark:text-[#F26870]"
                      >
                        تعديل
                      </button>
                    </div>

                    {/* Coupon Discount Box directly visible in Step 4 Order Details */}
                    <div>
                      {renderCouponBlock(false)}
                    </div>

                    {/* Price Breakdown Card Filling Middle Space Cleanly */}
                    <div className="flex flex-1 flex-col justify-center gap-2 rounded-2xl border border-[#14171F]/8 bg-[#F8F9FB]/92 px-4 py-4 text-center text-xs dark:border-white/10 dark:bg-white/[0.04]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#525D70] dark:text-[#A8B0BE]">سعر الباقة</span>
                        <span className="tabular-nums font-bold text-[#14171F] dark:text-[#F2F4F8]">
                          {formatEgp(orderTotals.baseEgp)}
                        </span>
                      </div>

                      {orderTotals.discountEgp > 0 && (
                        <div className="flex items-center justify-between gap-2 text-[#8F1426] dark:text-[#F26870]">
                          <span>خصم الكوبون ({couponState.coupon?.code})</span>
                          <span className="tabular-nums font-bold">
                            -{formatEgp(orderTotals.discountEgp)}
                          </span>
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#525D70] dark:text-[#A8B0BE]">رسوم {activeProvider.nameAr}</span>
                        <span className="tabular-nums font-bold text-[#14171F] dark:text-[#F2F4F8]">
                          {orderTotals.feeEgp === 0
                            ? '0 ج.م (مجانية)'
                            : `+${formatEgp(orderTotals.feeEgp)}`}
                        </span>
                      </div>

                      <div className="mt-1 flex flex-col items-center justify-center gap-0.5 border-t border-[#14171F]/10 pt-3 dark:border-white/10">
                        <span className="text-[11px] font-bold text-[#525D70] dark:text-[#A8B0BE]">الإجمالي المطلوب تحويله</span>
                        <span
                          data-testid="checkout-final-egp"
                          className="font-display tabular-nums text-3xl font-extrabold leading-tight text-[#8C0C10] dark:text-[#F26870]"
                        >
                          {formatEgp(orderTotals.finalEgp)}
                        </span>
                      </div>
                    </div>

                    <div>
                      <button
                        type="button"
                        onClick={handleGenerateCodeAndContinue}
                        data-testid="step4-generate-code-btn"
                        className="tap-press group flex min-h-[76px] w-full flex-col items-center justify-center gap-1.5 rounded-2xl btn-crimson-gradient px-5 py-3 text-center text-white shadow-[0_16px_28px_-12px_rgba(140,12,16,0.55)] ring-1 ring-white/15 transition-transform hover:-translate-y-0.5"
                      >
                        <span className="flex h-8.5 w-8.5 items-center justify-center rounded-xl bg-white/16 ring-1 ring-white/25 transition-transform duration-200 group-hover:scale-105">
                          <ReceiptText className="h-4.5 w-4.5 text-white" strokeWidth={2.2} />
                        </span>
                        <span className="font-display inline-flex items-center gap-1.5 text-sm font-extrabold leading-tight text-white">
                          <span>المتابعة لتأكيد التحويل</span>
                          <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" strokeWidth={2.4} />
                        </span>
                      </button>
                    </div>
                  </div>
                </aside>
              </div>
            </motion.section>
          )}

          {/* STEP 5: Wide 2-Column Frosted Glass Layout — HUGE Transfer Amount & Operation Code + 3-Field Proof Form */}
          {step === 5 && verifiedPlayer && (
            <motion.section
              key="step-5"
              custom={direction}
              variants={STEP_TRANSITION}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
              aria-labelledby="step5-heading"
              data-testid="step5-proof-section"
              className="mx-auto w-full pt-5 pb-4 sm:pt-8 sm:pb-6"
            >
              {/* Centered Heading OUTSIDE & ABOVE the Step 5 2-Phase Card */}
              <div className="mb-4 flex flex-col items-center justify-center gap-1.5 text-center sm:mb-5">
                <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#14171F] text-white shadow-xs sm:h-10 sm:w-10 dark:border dark:border-white/14 dark:bg-[#1B202D] dark:text-[#F2F4F8]">
                  <ReceiptText className="h-4.5 w-4.5 sm:h-5 sm:w-5" strokeWidth={2.1} />
                </div>
                <p className="text-[11px] font-bold text-[#8C0C10] sm:text-xs">
                  {step5Phase === 'transfer' ? 'الخطوة الأخيرة · 1 من 2' : 'الخطوة الأخيرة · 2 من 2'}
                </p>
                <h1
                  id="step5-heading"
                  className="font-display text-lg font-extrabold leading-tight text-[#14171F] sm:text-2xl"
                >
                  {step5Phase === 'transfer'
                    ? 'بيانات التحويل ومراجعة الشحن'
                    : 'رفع إيصال التحويل'}
                </h1>
              </div>

              {/* Unified Centered Frosted Glass Card with Translucent PUBG Artwork Backdrop */}
              <div className="relative mx-auto w-full max-w-xl overflow-hidden rounded-[24px] border border-white/85 bg-white/88 shadow-[0_24px_54px_-22px_rgba(15,19,28,0.22)] backdrop-blur-2xl sm:rounded-[28px] dark:border-white/12 dark:bg-[#141822]/90">
                {/* Soft Translucent PUBG Key Art Fading Down Behind Top of Card */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 z-0 h-44 overflow-hidden sm:h-48"
                >
                  <img
                    src={PUBG_HERO_ERANGEL_ASSET}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top opacity-38 dark:opacity-30"
                  />
                  <div className="absolute inset-0 bg-gradient-to-b from-white/25 via-white/75 to-white dark:from-[#141822]/25 dark:via-[#141822]/78 dark:to-[#141822]" />
                </div>

                <div className="relative z-10 p-4 text-right sm:p-6 lg:p-7">
                  <AnimatePresence mode="wait">
                    {step5Phase === 'transfer' ? (
                      /* ===== PHASE 1: ACCOUNT + UC + AMOUNT (RIGHT) + PAYMENT LOGO (LEFT) + ADDRESSES + "تم التحويل" CTA ===== */
                      <motion.div
                        key="step5-phase-transfer"
                        data-testid="step5-transfer-phase"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                        className="space-y-4 sm:space-y-5"
                      >
                        {/* UC (Right in RTL) & Account with Far-Left PUBG Icon (Left in RTL) */}
                        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#14171F]/10 bg-white/78 px-3.5 py-3 shadow-2xs backdrop-blur-md sm:px-4 sm:py-3.5 dark:border-white/12 dark:bg-[#1B202D]/82">
                          {/* RIGHT (RTL Start): UC Pack + UC Amount */}
                          <div className="flex shrink-0 items-center gap-2.5 text-right">
                            <img
                              src={selectedPackage.imageSrc}
                              alt={selectedPackage.imageAlt}
                              className="h-9 w-9 shrink-0 object-contain drop-shadow sm:h-10 sm:w-10"
                            />
                            <div>
                              <p
                                dir="ltr"
                                className="font-display tabular-nums text-right text-sm font-extrabold text-[#9A6E1B] sm:text-base dark:text-[#DFB962]"
                              >
                                {formatUc(totalUc)} UC
                              </p>
                              <p className="text-[10px] font-semibold text-[#525D70] dark:text-[#A8B0BE]">
                                {selectedGame.titleAr}
                              </p>
                            </div>
                          </div>

                          {/* LEFT (RTL End): Far-Left PUBG Icon + Name & ID Left-Aligned Beside It */}
                          <div
                            dir="ltr"
                            className="flex min-w-0 items-center gap-2.5 border-r border-[#14171F]/10 pr-3 text-left dark:border-white/12"
                          >
                            <img
                              src={PUBG_GAME_ICON_ASSET}
                              alt="PUBG Mobile"
                              className="h-10 w-10 shrink-0 rounded-xl object-cover shadow-xs sm:h-11 sm:w-11"
                            />
                            <div className="min-w-0">
                              <p className="font-brand-en truncate text-xs font-extrabold text-[#14171F] sm:text-sm dark:text-[#F2F4F8]">
                                {verifiedPlayer.playerName}
                              </p>
                              <p className="font-mono-num mt-0.5 truncate text-[11px] font-semibold text-[#525D70] sm:text-xs dark:text-[#A8B0BE]">
                                ID: {verifiedPlayer.playerId}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Amount (Right in RTL) + Payment Logo (Left in RTL) */}
                        <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#14171F]/10 bg-[#F4F6F9]/85 px-4 py-4 sm:px-5 sm:py-5 dark:border-white/12 dark:bg-[#1B202D]/85">
                          <div className="min-w-0 text-right">
                            <span className="block text-[11px] font-bold text-[#525D70] sm:text-xs dark:text-[#A8B0BE]">
                              المبلغ المطلوب تحويله
                            </span>
                            <p
                              data-testid="step5-big-amount"
                              className="font-display tabular-nums mt-0.5 text-2xl font-extrabold tracking-tight text-[#8C0C10] sm:text-4xl dark:text-[#F26870]"
                            >
                              {formatEgp(orderTotals.finalEgp)}
                            </p>
                            <p className="mt-1 text-[11px] font-semibold text-[#475061] sm:text-xs dark:text-[#A8B0BE]">
                              عبر <strong className="text-[#14171F] dark:text-[#F2F4F8]">{activeProvider.nameAr}</strong>{' '}
                              {orderTotals.feeEgp > 0
                                ? `(شامل +${formatEgp(orderTotals.feeEgp)} رسوم)`
                                : '(بدون عمولة)'}
                            </p>
                          </div>

                          <div
                            data-testid="step5-provider-logo"
                            className="flex shrink-0 flex-col items-center justify-center gap-1.5 rounded-2xl px-2 py-1"
                          >
                            <img
                              src={OFFICIAL_LOGO_MAP[activeProvider.providerId].src}
                              alt={OFFICIAL_LOGO_MAP[activeProvider.providerId].alt}
                              className="h-11 w-auto max-w-[92px] object-contain sm:h-13 sm:max-w-[116px]"
                            />
                            <span className="text-[10.5px] font-bold text-[#525D70] dark:text-[#A8B0BE]">
                              {activeProvider.nameAr}
                            </span>
                          </div>
                        </div>

                        {/* Copyable Transfer Addresses Underneath */}
                        <div className="rounded-2xl border border-[#14171F]/10 bg-[#F4F6F9] p-3.5 text-right sm:p-4 dark:border-white/12 dark:bg-[#1B202D]">
                          <p className="text-[10.5px] font-bold text-[#525D70] sm:text-xs dark:text-[#A8B0BE]">
                            {activeProvider.accountLabelAr}
                          </p>
                          <div className="mt-1.5 flex items-center justify-between gap-2.5">
                            <span
                              dir="ltr"
                              className="font-mono-num min-w-0 flex-1 truncate text-right text-sm font-extrabold text-[#14171F] sm:text-base dark:text-[#F2F4F8]"
                            >
                              {activeProvider.accountValue}
                            </span>
                            <button
                              type="button"
                              onClick={handleCopyAccount}
                              className="tap-press inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-xl bg-[#14171F] px-3 text-xs font-bold text-white"
                            >
                              {copiedAccount ? (
                                <>
                                  <Check className="h-3.5 w-3.5" />
                                  <span>نُسخ</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5" />
                                  <span>نسخ</span>
                                </>
                              )}
                            </button>
                          </div>

                          {activeProvider.secondaryAccountValue && (
                            <div className="mt-3 border-t border-[#14171F]/10 pt-3 dark:border-white/12">
                              <p className="text-[10.5px] font-bold text-[#525D70] sm:text-xs dark:text-[#A8B0BE]">
                                {activeProvider.secondaryAccountLabelAr || 'أو التحويل برقم الهاتف'}
                              </p>
                              <div className="mt-1.5 flex items-center justify-between gap-2.5">
                                <span
                                  dir="ltr"
                                  className="font-mono-num min-w-0 flex-1 truncate text-right text-sm font-extrabold text-[#14171F] sm:text-base dark:text-[#F2F4F8]"
                                >
                                  {activeProvider.secondaryAccountValue}
                                </span>
                                <button
                                  type="button"
                                  onClick={handleCopySecondaryAccount}
                                  className="tap-press inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-xl bg-[#14171F] px-3 text-xs font-bold text-white"
                                >
                                  {copiedSecondaryAccount ? (
                                    <>
                                      <Check className="h-3.5 w-3.5" />
                                      <span>نُسخ</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="h-3.5 w-3.5" />
                                      <span>نسخ</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>
                          )}

                          <p className="mt-2.5 text-[10.5px] text-[#525D70] dark:text-[#A8B0BE]">
                            المستلم: <strong className="text-[#14171F] dark:text-[#F2F4F8]">{activeProvider.recipientNameAr}</strong>
                          </p>
                        </div>

                        {/* CTA Button: "تم التحويل — المتابعة لرفع الإيصال" */}
                        <button
                          type="button"
                          onClick={() => setStep5Phase('proof')}
                          data-testid="step5-confirm-transferred-btn"
                          className="tap-press btn-crimson-gradient inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl px-6 text-sm font-bold text-white shadow-[0_16px_30px_-10px_rgba(140,12,16,0.55)] sm:text-[15px]"
                        >
                          <CheckCircle2 className="h-4.5 w-4.5 shrink-0" strokeWidth={2.2} />
                          <span>تم التحويل · المتابعة لرفع الإيصال</span>
                          <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={2.3} />
                        </button>
                      </motion.div>
                    ) : (
                      /* ===== PHASE 2: CLEAN RECEIPT PROOF FORM ONLY (NO CUSTOMER ID / NAME CLUTTER) ===== */
                      <motion.div
                        key="step5-phase-proof"
                        data-testid="step5-proof-phase"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                        className="space-y-4"
                      >
                        <div className="space-y-3 sm:space-y-4">
                          {/* 1. Receipt Screenshot Upload */}
                          <div>
                            <label
                              htmlFor="receipt-upload-input"
                              className="block text-xs font-bold text-[#14171F] sm:text-sm"
                            >
                              1. صورة إيصال التحويل (سكرين شوت) *
                            </label>

                            {receiptDataUrl && !isCompressingReceipt ? (
                              <div
                                data-testid="receipt-uploaded-preview"
                                className="mt-1.5 flex flex-row items-stretch gap-3 rounded-xl border border-[#14171F]/14 bg-[#F7F8FA]/90 p-2.5 sm:mt-2 sm:gap-4 sm:rounded-2xl sm:p-3.5"
                              >
                                <div className="flex min-w-0 flex-1 flex-col items-center justify-center gap-2.5 py-1 text-center">
                                  <div className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#16A34A]/12 px-2.5 py-1 text-[11px] font-extrabold text-[#15803D] dark:bg-[#22C55E]/16 dark:text-[#4ADE80]">
                                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" strokeWidth={2.4} />
                                    <span>تم إرفاق الصورة</span>
                                  </div>

                                  <div className="w-full min-w-0">
                                    <p className="truncate text-xs font-bold text-[#14171F] sm:text-sm">
                                      صورة إيصال التحويل جاهزة
                                    </p>
                                    <p
                                      dir="ltr"
                                      className="font-mono-num mt-0.5 truncate text-center text-[11px] text-[#525D70]"
                                    >
                                      {receiptName}
                                    </p>
                                  </div>

                                  <div className="mt-1 flex w-full flex-wrap items-center justify-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => receiptInputRef.current?.click()}
                                      data-testid="receipt-change-btn"
                                      className="tap-press inline-flex min-h-[34px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#14171F] px-3 text-[11.5px] font-bold text-white sm:min-h-[38px] sm:rounded-xl sm:text-xs"
                                    >
                                      <ImagePlus className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
                                      <span>تغيير الصورة</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setReceiptName('');
                                        setReceiptDataUrl('');
                                        if (receiptInputRef.current) receiptInputRef.current.value = '';
                                      }}
                                      aria-label="إزالة صورة الإيصال"
                                      className="tap-press inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-lg border border-[#14171F]/14 bg-white text-[#8C0C10] sm:h-[38px] sm:w-[38px] sm:rounded-xl"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" strokeWidth={2.2} />
                                    </button>
                                  </div>
                                </div>

                                <div className="flex h-32 w-[45%] shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#14171F]/12 bg-[#11151E] p-1.5 shadow-2xs sm:h-40 sm:w-[44%]">
                                  <img
                                    src={receiptDataUrl}
                                    alt="معاينة صورة إيصال التحويل"
                                    className="max-h-full max-w-full rounded-lg object-contain"
                                  />
                                </div>
                              </div>
                            ) : (
                              <label
                                htmlFor="receipt-upload-input"
                                className="tap-press mt-1.5 flex min-h-[110px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-[#14171F]/18 bg-[#F7F8FA]/85 p-4 text-center sm:min-h-[140px]"
                              >
                                {isCompressingReceipt ? (
                                  <div className="flex items-center gap-2 text-xs font-bold text-[#475061]">
                                    <Loader2 className="h-5 w-5 animate-spin text-[#8F1426]" />
                                    <span>جاري تجهيز وضغط صورة الإيصال...</span>
                                  </div>
                                ) : (
                                  <>
                                    <ImagePlus className="h-6 w-6 text-[#8F1426]" strokeWidth={2} />
                                    <p className="text-xs font-bold text-[#14171F]">
                                      اضغط هنا لرفع صورة إيصال التحويل
                                    </p>
                                    <p className="text-[11px] text-[#6C7689]">PNG أو JPG من جهازك</p>
                                  </>
                                )}
                              </label>
                            )}

                            <input
                              ref={receiptInputRef}
                              id="receipt-upload-input"
                              data-testid="receipt-file-input"
                              type="file"
                              accept="image/*"
                              onChange={(e) => void handleReceiptChange(e)}
                              className="sr-only"
                            />
                          </div>

                          {/* 2. Transfer Reference + 3. Sender Phone/Account */}
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
                            <div>
                              <label
                                htmlFor="transfer-ref-input"
                                className="block text-[11px] font-bold text-[#14171F] sm:text-xs"
                              >
                                2. رقم التحويل / المرجع *
                              </label>
                              <input
                                id="transfer-ref-input"
                                type="text"
                                dir="ltr"
                                value={transferRef}
                                onChange={(e) => {
                                  setTransferRef(e.target.value);
                                  setSubmitError(null);
                                }}
                                placeholder="VF-589120 أو المرجع"
                                className="font-mono-num mt-1 min-h-[46px] w-full rounded-xl border border-[#14171F]/16 bg-[#F7F8FA] px-3.5 text-left text-xs font-semibold text-[#14171F] placeholder:font-sans placeholder:font-normal placeholder:text-[#6C7689] focus-visible:border-[#14171F] focus-visible:outline-none sm:text-sm"
                              />
                            </div>

                            <div>
                              <label
                                htmlFor="sender-account-input"
                                className="block text-[11px] font-bold text-[#14171F] sm:text-xs"
                              >
                                3. الرقم أو الحساب المحوّل منه *
                              </label>
                              <input
                                id="sender-account-input"
                                type="text"
                                dir="ltr"
                                value={senderAccount}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setSenderAccount(val);
                                  if (providerId !== 'instapay' && !customerPhone.trim()) {
                                    const digits = val.replace(/[^0-9+ ]/g, '').trim();
                                    if (digits.length >= 10) setCustomerPhone(digits.slice(0, 24));
                                  }
                                  setSubmitError(null);
                                }}
                                placeholder={providerId === 'instapay' ? 'name@instapay' : '010xxxxxxxx'}
                                className="font-mono-num mt-1 min-h-[46px] w-full rounded-xl border border-[#14171F]/16 bg-[#F7F8FA] px-3.5 text-left text-xs font-semibold text-[#14171F] placeholder:font-sans placeholder:font-normal placeholder:text-[#6C7689] focus-visible:border-[#14171F] focus-visible:outline-none sm:text-sm"
                              />
                            </div>
                          </div>

                          {/* 4. Customer WhatsApp Phone for Completed Receipt Delivery */}
                          <div>
                            <label
                              htmlFor="customer-phone-input"
                              className="block text-[11px] font-bold text-[#14171F] sm:text-xs"
                            >
                              4. رقم الواتساب (لإرسال صورة «تم الشحن بنجاح» فور الانتهاء) *
                            </label>
                            <input
                              id="customer-phone-input"
                              data-testid="customer-phone-input"
                              type="tel"
                              dir="ltr"
                              value={customerPhone}
                              onChange={(e) => {
                                setCustomerPhone(e.target.value.replace(/[^0-9+ ]/g, '').slice(0, 24));
                                setSubmitError(null);
                              }}
                              placeholder="010xxxxxxxx"
                              className="font-mono-num mt-1 min-h-[46px] w-full rounded-xl border border-[#14171F]/16 bg-[#F7F8FA] px-3.5 text-left text-xs font-semibold text-[#14171F] placeholder:font-sans placeholder:font-normal placeholder:text-[#6C7689] focus-visible:border-[#14171F] focus-visible:outline-none sm:text-sm"
                            />
                          </div>

                          {submitError && (
                            <p
                              role="alert"
                              className="rounded-xl bg-[#FDF2F4] px-3.5 py-2.5 text-xs font-bold text-[#8F1426]"
                            >
                              {submitError}
                            </p>
                          )}

                          {!isSignedInVerified && (
                            <div className="rounded-xl border border-[#14171F]/10 bg-[#F4F6F9] px-3.5 py-2.5 sm:px-4 sm:py-3">
                              <div className="flex items-center justify-between gap-3">
                                <div className="min-w-0 text-right">
                                  <p className="text-xs font-bold text-[#14171F]">
                                    تسجيل الدخول لحفظ الطلب في حسابك
                                  </p>
                                  <p className="mt-0.5 text-[10.5px] font-medium text-[#525D70]">
                                    {saveOrderInAccount
                                      ? 'سجّل دخولك بحساب Google أولاً قبل الضغط على إرسال.'
                                      : 'اختياري — لو مش مفعّل هيتم إرسال الطلب مباشرة.'}
                                  </p>
                                </div>

                                <button
                                  type="button"
                                  role="switch"
                                  aria-checked={saveOrderInAccount}
                                  aria-label="تسجيل الدخول لحفظ الطلب في حسابك"
                                  data-testid="save-in-account-toggle"
                                  onClick={() => {
                                    setSaveOrderInAccount((prev) => !prev);
                                    setSubmitError(null);
                                  }}
                                  className={`relative inline-flex h-6.5 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                                    saveOrderInAccount
                                      ? 'bg-[#8C0C10]'
                                      : 'bg-[#CBD5E1] dark:bg-white/20'
                                  }`}
                                >
                                  <span
                                    className={`h-5.5 w-5.5 rounded-full bg-white shadow-sm transition-transform ${
                                      saveOrderInAccount ? '-translate-x-5.5' : 'translate-x-0'
                                    }`}
                                  />
                                </button>
                              </div>

                              {saveOrderInAccount && (
                                <button
                                  type="button"
                                  onClick={() => void onSignInGoogle()}
                                  className="tap-press btn-crimson-gradient mt-2.5 inline-flex min-h-[36px] w-full items-center justify-center rounded-lg px-3.5 text-xs font-bold text-white"
                                >
                                  تسجيل الدخول بحساب Google الآن
                                </button>
                              )}
                            </div>
                          )}

                          <button
                            type="button"
                            disabled={isSubmitting || isCompressingReceipt}
                            onClick={() => void handleSubmitOrder()}
                            data-testid="submit-topup-order-btn"
                            className="tap-press inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl btn-crimson-gradient px-6 text-sm font-bold whitespace-nowrap text-white shadow-[0_16px_30px_-10px_rgba(140,12,16,0.55)] disabled:cursor-not-allowed disabled:opacity-55 sm:text-[15px]"
                          >
                            <CheckCircle2 className="h-4.5 w-4.5 shrink-0" strokeWidth={2.2} />
                            <span>
                              {isSubmitting
                                ? 'جاري إرسال إثبات التحويل...'
                                : 'إرسال إثبات التحويل للمراجعة'}
                            </span>
                          </button>

                          <div className="flex justify-center pt-0.5">
                            <button
                              type="button"
                              onClick={() => setStep5Phase('transfer')}
                              data-testid="step5-back-to-transfer-btn"
                              className="tap-press inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-[#525D70] transition-colors hover:text-[#14171F] dark:text-[#A8B0BE] dark:hover:text-white"
                            >
                              <ArrowRight className="h-3.5 w-3.5" />
                              <span>الرجوع لبيانات التحويل</span>
                            </button>
                          </div>
                        </div>

                        {/* Assurance Strip */}
                        <div
                          data-testid="step5-assurance-strip"
                          className="grid grid-cols-3 gap-2 border-t border-[#14171F]/10 pt-3.5 sm:gap-3 sm:pt-4"
                        >
                          <div className="flex flex-col items-center gap-1 rounded-xl border border-[#14171F]/8 bg-[#F4F6F9]/85 px-2 py-2.5 text-center sm:px-3 sm:py-3">
                            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#14171F] text-white sm:h-8 sm:w-8 dark:bg-white/12">
                              <ShieldCheck className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={2.2} />
                            </span>
                            <p className="text-[10.5px] font-bold text-[#14171F] sm:text-xs">دفع آمن 100%</p>
                          </div>

                          <div className="flex flex-col items-center gap-1 rounded-xl border border-[#14171F]/8 bg-[#F4F6F9]/85 px-2 py-2.5 text-center sm:px-3 sm:py-3">
                            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#8C0C10] text-white sm:h-8 sm:w-8">
                              <Clock3 className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={2.2} />
                            </span>
                            <p className="text-[10.5px] font-bold text-[#14171F] sm:text-xs">10–15 دقيقة</p>
                          </div>

                          <div className="flex flex-col items-center gap-1 rounded-xl border border-[#14171F]/8 bg-[#F4F6F9]/85 px-2 py-2.5 text-center sm:px-3 sm:py-3">
                            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#14171F] text-white sm:h-8 sm:w-8 dark:bg-white/12">
                              <Search className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={2.2} />
                            </span>
                            <p className="text-[10.5px] font-bold text-[#14171F] sm:text-xs">كود متابعة فوري</p>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </motion.section>
          )}

          {/* STEP 6: Submitted Confirmation (Single-Viewport Compact + Diagonal PUBG Accent + Authentic Green WhatsApp CTA) */}
          {step === 6 && createdOrder && (
            <motion.section
              key="step-6"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              data-testid="order-confirmation-card"
              className="relative mx-auto w-full max-w-lg overflow-hidden rounded-[26px] border border-[#14171F]/12 bg-white p-5 text-center shadow-[0_24px_48px_-22px_rgba(15,19,28,0.18)] sm:p-6"
            >
              {/* Full Smooth-Fading Top PUBG Erangel Backdrop — Extended Downward So Full Art Shows */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 z-0 h-56 overflow-hidden sm:h-64"
              >
                <img
                  src={PUBG_HERO_ERANGEL_ASSET}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-top opacity-46 dark:opacity-36"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-white/15 via-white/58 to-white dark:from-[#141822]/20 dark:via-[#141822]/65 dark:to-[#141822]" />
              </div>

              <div className="relative z-10">
                <div className="btn-crimson-gradient mx-auto flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-[0_12px_24px_-10px_rgba(140,12,16,0.55)] ring-4 ring-[#8C0C10]/12 dark:ring-[#D6363F]/22">
                  <Check className="h-6.5 w-6.5 text-white" strokeWidth={2.8} />
                </div>

                <h1 className="font-display mt-3 text-xl font-extrabold text-[#14171F] sm:text-2xl">
                  تم استلام إثبات التحويل بنجاح
                </h1>

                {/* Clean Redesigned Top Action Zone: Quiet "موصى به" + Save Card CTA + Clean Order Code Row */}
                <div className="mt-4 space-y-3">
                  <div>
                    <p className="mb-1.5 text-[11px] font-bold tracking-wide text-[#8C0C10] dark:text-[#F26870]">
                      موصى به
                    </p>
                    <button
                      type="button"
                      disabled={cardStatus === 'busy'}
                      onClick={async () => {
                        const trackUrl = buildOrderTrackingUrl(createdOrder.orderNumber);
                        setCardStatus('busy');
                        const result = await shareOrDownloadReceiptCard(createdOrder, trackUrl);
                        if (result === 'downloaded' || result === 'shared') {
                          setCardStatus(result);
                          window.setTimeout(() => setCardStatus('idle'), 2600);
                        } else {
                          setCardStatus('idle');
                        }
                      }}
                      data-testid="download-receipt-card-btn"
                      className="tap-press btn-crimson-gradient inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl px-4 text-sm font-bold text-white shadow-[0_14px_26px_-10px_rgba(140,12,16,0.52)] disabled:opacity-60"
                    >
                      <ImagePlus className="h-4.5 w-4.5 shrink-0 text-white" strokeWidth={2.2} />
                      <span>
                        {cardStatus === 'busy'
                          ? 'جاري تجهيز كارت العملية...'
                          : cardStatus === 'downloaded'
                            ? 'تم حفظ صورة كارت العملية!'
                            : 'حفظ صورة كارت العملية'}
                      </span>
                    </button>
                  </div>

                  {/* Minimal Order Code Strip */}
                  <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#14171F]/10 bg-[#F4F6F9]/90 px-4 py-2.5 dark:border-white/10">
                    <div className="text-right">
                      <p className="text-[10.5px] font-semibold text-[#525D70]">رقم العملية</p>
                      <span
                        dir="ltr"
                        data-testid="confirmed-order-code"
                        className="font-mono-num block text-lg font-extrabold tracking-wider text-[#14171F] sm:text-xl"
                      >
                        {createdOrder.orderNumber}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(createdOrder.orderNumber).catch(() => {});
                        setCopiedOrderCode(true);
                        window.setTimeout(() => setCopiedOrderCode(false), 1600);
                      }}
                      data-testid="copy-op-code-btn"
                      className="tap-press inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl bg-[#14171F] px-3.5 text-xs font-bold text-white shadow-2xs"
                    >
                      {copiedOrderCode ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{copiedOrderCode ? 'تم النسخ' : 'نسخ الكود'}</span>
                    </button>
                  </div>
                </div>

                {/* Merged Unified Section: UC + Price (Right) | PUBG Icon + Player Name + ID (Left) */}
                <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-[#14171F]/10 bg-[#F4F6F9]/85 px-3.5 py-3 dark:border-white/12">
                  {/* RIGHT (RTL Start): UC Logo + UC Amount + Price */}
                  <div className="flex shrink-0 items-center gap-2.5 text-right">
                    <img
                      src={selectedPackage.imageSrc}
                      alt={selectedPackage.imageAlt}
                      className="h-10 w-10 shrink-0 object-contain drop-shadow sm:h-11 sm:w-11"
                    />
                    <div>
                      <p
                        dir="ltr"
                        className="font-display tabular-nums text-right text-sm font-extrabold text-[#9A6E1B] sm:text-base dark:text-[#DFB962]"
                      >
                        {formatUc(createdOrder.totalUc)} UC
                      </p>
                      <p className="mt-0.5 tabular-nums text-xs font-extrabold text-[#8C0C10] dark:text-[#F26870]">
                        {formatEgp(createdOrder.totalEgp)}
                      </p>
                    </div>
                  </div>

                  {/* LEFT (RTL End): Far-Left PUBG Icon + Player Name & ID */}
                  <div
                    dir="ltr"
                    className="flex min-w-0 items-center gap-2.5 border-r border-[#14171F]/10 pr-3 text-left dark:border-white/12"
                  >
                    <img
                      src={PUBG_GAME_ICON_ASSET}
                      alt="PUBG Mobile"
                      className="h-10 w-10 shrink-0 rounded-xl object-cover shadow-xs sm:h-11 sm:w-11"
                    />
                    <div className="min-w-0">
                      <p className="font-brand-en truncate text-xs font-extrabold text-[#14171F] sm:text-sm dark:text-[#F2F4F8]">
                        {createdOrder.playerName}
                      </p>
                      <p className="font-mono-num mt-0.5 truncate text-[11px] font-semibold text-[#525D70] sm:text-xs dark:text-[#A8B0BE]">
                        ID: {createdOrder.playerId}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Total + Official Payment Logo (Right) | Delivery Truck + Status (Left) */}
                <div className="mt-3 flex items-center justify-between gap-3 border-y border-[#14171F]/8 py-3 text-right dark:border-white/8">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={OFFICIAL_LOGO_MAP[activeProvider.providerId].src}
                      alt={OFFICIAL_LOGO_MAP[activeProvider.providerId].alt}
                      className="h-7 w-auto max-w-[66px] shrink-0 object-contain"
                    />
                    <div>
                      <p className="text-[10.5px] font-semibold text-[#525D70]">الإجمالي المدفوع</p>
                      <p className="tabular-nums text-sm font-extrabold text-[#14171F]">
                        {formatEgp(createdOrder.totalEgp)}
                      </p>
                    </div>
                  </div>

                  <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#8C0C10] sm:text-sm dark:text-[#F26870]">
                    <Truck className="h-4.5 w-4.5 shrink-0" strokeWidth={2.2} />
                    <span>قيد المراجعة</span>
                  </div>
                </div>

                {/* Direct Clean WhatsApp Share Action (Image + Emoji-Free Structured Message) */}
                {(() => {
                  const trackUrl = buildOrderTrackingUrl(createdOrder.orderNumber);
                  const waMessage = buildWhatsAppOrderMessage(createdOrder, trackUrl);
                  const waUrl =
                    buildWhatsAppUrl(storeSettings?.whatsappNumber ?? '', waMessage) ??
                    `https://wa.me/?text=${encodeURIComponent(waMessage)}`;

                  return (
                    <div className="mt-4">
                      <button
                        type="button"
                        disabled={waShareStatus === 'busy'}
                        onClick={async () => {
                          setWaShareStatus('busy');
                          const outcome = await sendOrderCardViaWhatsApp(
                            createdOrder,
                            trackUrl,
                            waUrl,
                          );
                          if (outcome === 'shared') {
                            setWaShareStatus('sent');
                            window.setTimeout(() => setWaShareStatus('idle'), 3000);
                          } else if (outcome === 'opened_with_download') {
                            setWaShareStatus('downloaded_open');
                            window.setTimeout(() => setWaShareStatus('idle'), 4500);
                          } else {
                            setWaShareStatus('idle');
                          }
                        }}
                        data-testid="confirm-whatsapp-btn"
                        className="tap-press inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#1DA851] px-4 text-xs font-bold text-white shadow-[0_12px_22px_-10px_rgba(29,168,81,0.5)] transition-colors hover:bg-[#178E43] disabled:opacity-65 sm:text-sm"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill="currentColor"
                          aria-hidden="true"
                          className="h-5 w-5 shrink-0"
                        >
                          <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.79 14.12c-.24.67-1.42 1.29-1.95 1.37-.5.07-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.93-4.37-.14-.19-1.18-1.57-1.18-2.99s.75-2.12 1.01-2.41c.26-.29.58-.36.77-.36.19 0 .38 0 .55.01.18.01.42-.07.65.49.24.58.82 2 .89 2.15.07.14.12.31.02.5-.1.19-.14.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.13.59.17.29.74 1.22 1.59 1.98 1.09.97 2.01 1.27 2.3 1.41.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.38-.24.65-.14.26.1 1.68.79 1.97.94.29.14.48.22.55.34.07.12.07.69-.17 1.36z" />
                        </svg>
                        <span>
                          {waShareStatus === 'busy'
                            ? 'جاري تجهيز الصورة والرسالة...'
                            : 'إرسال كارت العملية والتفاصيل عبر واتساب'}
                        </span>
                      </button>
                      {waShareStatus === 'downloaded_open' && (
                        <p className="mt-1.5 text-[11px] font-semibold text-[#15803D] dark:text-[#4ADE80]">
                          تم حفظ صورة الكارت وفتح واتساب — أرفق الصورة مباشرة في المحادثة.
                        </p>
                      )}
                    </div>
                  );
                })()}

                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => onGoToAccount(createdOrder.orderNumber)}
                    data-testid="goto-account-from-confirm-btn"
                    className="tap-press inline-flex min-h-[42px] flex-1 items-center justify-center rounded-xl border border-[#14171F]/14 bg-white px-4 text-xs font-bold text-[#14171F] sm:text-sm"
                  >
                    {authUser ? 'متابعة حالة الطلب في حسابي' : 'متابعة حالة الطلب الآن'}
                  </button>
                  <button
                    type="button"
                    onClick={onExitToHome}
                    className="tap-press inline-flex min-h-[42px] items-center justify-center rounded-xl border border-[#14171F]/14 bg-white px-4 text-xs font-bold text-[#14171F] sm:text-sm"
                  >
                    العودة للرئيسية
                  </button>
                </div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      {/* MOBILE ONLY: Sleek Floating Summary Pill with Pop-Out Floating UC Pack Image + Next CTA Bar (Steps 3 & 4) */}
      {(step === 3 || step === 4) && verifiedPlayer && (
        <div
          data-testid="mobile-floating-bar"
          className="fixed inset-x-3 bottom-3.5 z-30 lg:hidden"
        >
          <div className="relative mx-auto flex max-w-md items-center gap-2 overflow-visible rounded-2xl border border-white/85 bg-white/84 p-2 shadow-[0_18px_40px_-14px_rgba(15,19,28,0.3)] backdrop-blur-2xl dark:border-white/12 dark:bg-[#141822]/92">
            <button
              type="button"
              onClick={() => setMobileSummaryOpen(true)}
              data-testid="mobile-summary-trigger"
              className="tap-press relative flex min-h-[50px] flex-1 items-center justify-between gap-2 overflow-visible rounded-xl border border-[#14171F]/10 bg-[#F4F6F9]/92 py-1.5 pr-13 pl-2.5 text-right dark:border-white/12 dark:bg-[#1B202D]"
            >
              {/* Pop-Out Floating UC Pack Image Rising Above the Right Edge */}
              <motion.img
                key={selectedPackage.id}
                src={selectedPackage.imageSrc}
                alt={selectedPackage.imageAlt}
                initial={{ opacity: 0, y: 6, scale: 0.85 }}
                animate={{ opacity: 1, y: [0, -3, 0], scale: 1 }}
                transition={{
                  opacity: { duration: 0.2 },
                  scale: { duration: 0.25 },
                  y: { duration: 3.2, repeat: Infinity, ease: 'easeInOut' },
                }}
                className="pointer-events-none absolute -top-3.5 right-1 z-20 h-11.5 w-11.5 object-contain drop-shadow-[0_10px_14px_rgba(15,19,28,0.3)]"
              />

              {/* Clean 2-Part Split with Vertical Hairline Separator: UC | Price */}
              <div className="flex min-w-0 flex-1 items-center justify-evenly gap-2">
                <div className="min-w-0 text-center">
                  <p className="text-[9.5px] font-bold text-[#6C7689]">الشدات</p>
                  <p
                    dir="ltr"
                    className="font-display truncate text-xs font-extrabold leading-tight text-[#14171F] tabular-nums"
                  >
                    {formatUc(totalUc)} UC
                  </p>
                </div>

                <span
                  aria-hidden="true"
                  className="h-7 w-px shrink-0 bg-[#14171F]/14 dark:bg-white/16"
                />

                <div className="min-w-0 text-center">
                  <p className="text-[9.5px] font-bold text-[#6C7689]">السعر</p>
                  <p className="font-display truncate text-xs font-extrabold leading-tight text-[#8F1426] tabular-nums">
                    {step === 4
                      ? formatEgp(orderTotals.finalEgp)
                      : formatEgp(Math.max(0, selectedPackage.priceEgp - couponState.discountEgp))}
                  </p>
                </div>
              </div>

              <ChevronUp className="h-4 w-4 shrink-0 text-[#525D70]" />
            </button>

            <button
              type="button"
              onClick={() => (step === 3 ? goToStep(4) : handleGenerateCodeAndContinue())}
              data-testid="mobile-next-btn"
              className="tap-press inline-flex min-h-[46px] shrink-0 items-center justify-center gap-1.5 rounded-xl btn-crimson-gradient px-4 text-xs font-bold text-white shadow-[0_10px_20px_-8px_rgba(143,20,38,0.55)]"
            >
              {step === 3 ? (
                <>
                  <Wallet className="h-3.5 w-3.5 shrink-0" strokeWidth={2.3} />
                  <span>التالي للدفع</span>
                </>
              ) : (
                <>
                  <span>التالي للتأكيد</span>
                  <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.4} />
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* MOBILE ONLY: Blurred Glass Summary Modal Sheet */}
      <AnimatePresence>
        {mobileSummaryOpen && verifiedPlayer && (
          <motion.div
            key="mobile-summary-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileSummaryOpen(false)}
            className="fixed inset-0 z-50 flex items-end justify-center bg-[#14171F]/40 p-3 backdrop-blur-md lg:hidden"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="ملخص عملية الشحن"
              data-testid="mobile-summary-modal"
              initial={{ opacity: 0, y: 28, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.97 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md overflow-hidden rounded-[26px] border border-white/85 bg-white/94 shadow-2xl backdrop-blur-2xl"
            >
              {/* Soft Translucent PUBG Artwork Fading Down Behind Mobile Summary Header & Player */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 z-0 h-44 overflow-hidden"
              >
                <img
                  src={PUBG_HERO_ERANGEL_ASSET}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-top opacity-38 dark:opacity-32"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-white/25 via-white/70 to-white/100 dark:from-[#141822]/25 dark:via-[#141822]/75 dark:to-[#141822]" />
              </div>

              <div className="relative z-10 flex flex-col items-center justify-center gap-1.5 px-4 pt-4 pb-1 text-center">
                <RedPowerRibbonLogo heightClass="h-4" />
                <span className="font-display text-sm font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                  ملخص الشحن
                </span>
                <button
                  type="button"
                  onClick={() => setMobileSummaryOpen(false)}
                  aria-label="إغلاق الملخص"
                  className="tap-press absolute top-3.5 left-3.5 flex h-8 w-8 items-center justify-center rounded-lg bg-white/85 text-[#14171F] shadow-2xs backdrop-blur-sm dark:bg-[#1B202D]/85 dark:text-[#F2F4F8]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="relative z-10 space-y-3.5 p-5 pt-3 text-center">
                {renderSummaryPlayerCard('mobile-summary-player-info')}

                <div className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-[#14171F]/8 bg-white p-3.5 text-center">
                  <img
                    src={selectedPackage.imageSrc}
                    alt={selectedPackage.imageAlt}
                    className="h-12 w-12 shrink-0 object-contain"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[#14171F]">
                      {selectedPackage.tierLabelAr}
                    </p>
                    <p dir="ltr" className="text-center text-xs font-extrabold text-[#9A6E1B]">
                      {formatUc(totalUc)} UC
                    </p>
                  </div>
                  <span className="font-display tabular-nums text-sm font-extrabold text-[#14171F]">
                    {formatEgp(selectedPackage.priceEgp)}
                  </span>
                </div>

                {/* Coupon Section inside Mobile Modal */}
                {step === 3 && renderCouponBlock(true)}

                <div className="space-y-1.5 border-t border-[#14171F]/8 pt-3 text-center text-xs">
                  <div className="flex justify-center gap-2">
                    <span className="text-[#525D70]">سعر الباقة:</span>
                    <span className="tabular-nums font-bold">{formatEgp(selectedPackage.priceEgp)}</span>
                  </div>
                  {couponState.discountEgp > 0 && (
                    <div className="flex justify-center gap-2 text-[#8F1426]">
                      <span>خصم الكوبون:</span>
                      <span className="tabular-nums font-bold">-{formatEgp(couponState.discountEgp)}</span>
                    </div>
                  )}
                  {step === 4 && (
                    <div className="flex justify-center gap-2">
                      <span className="text-[#525D70]">رسوم {activeProvider.nameAr}:</span>
                      <span className="tabular-nums font-bold">
                        {orderTotals.feeEgp === 0 ? '0 ج.م' : `+${formatEgp(orderTotals.feeEgp)}`}
                      </span>
                    </div>
                  )}
                  <div className="flex flex-col items-center justify-center gap-0.5 border-t border-[#14171F]/10 pt-2 text-sm">
                    <span className="font-bold text-[#14171F]">الإجمالي</span>
                    <span className="font-display tabular-nums text-lg font-extrabold text-[#8F1426]">
                      {step === 4
                        ? formatEgp(orderTotals.finalEgp)
                        : formatEgp(Math.max(0, selectedPackage.priceEgp - couponState.discountEgp))}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setMobileSummaryOpen(false);
                    if (step === 3) goToStep(4);
                    else handleGenerateCodeAndContinue();
                  }}
                  className="tap-press inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl btn-crimson-gradient px-5 text-sm font-bold text-white"
                >
                  {step === 3 ? (
                    <>
                      <Wallet className="h-4 w-4 shrink-0" strokeWidth={2.2} />
                      <span>المتابعة لاختيار طريقة الدفع</span>
                    </>
                  ) : (
                    <>
                      <span>إنشاء رقم العملية وتأكيد التحويل</span>
                      <ArrowLeft className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Centered Verification Choice Modal: Google Sign-In OR Continue as Guest */}
      <AnimatePresence>
        {authModalOpen && (
          <motion.div
            key="auth-choice-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-choice-title"
            data-testid="auth-choice-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setAuthModalOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0D12]/60 p-4 backdrop-blur-md"
          >
            <motion.div
              key="auth-choice-card"
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-[26px] border border-[#14171F]/10 bg-white p-6 text-center shadow-2xl dark:border-white/12 dark:bg-[#141822]"
            >
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#14171F] text-white dark:bg-white dark:text-[#14171F]">
                <UserRound className="h-7 w-7" strokeWidth={2} />
              </div>

              <h2
                id="auth-choice-title"
                className="font-display mt-4 text-xl font-bold text-[#14171F] dark:text-[#F2F4F8]"
              >
                كيف تريد متابعة طلبك؟
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#475061] dark:text-[#A8B0BE]">
                يمكنك تسجيل الدخول بحساب Google لحفظ طلبك ومزامنته على السحابة، أو المتابعة كضيف فوراً.
              </p>

              <div className="mt-5 space-y-2.5">
                <button
                  type="button"
                  onClick={async () => {
                    await onSignInGoogle();
                    setAuthModalOpen(false);
                  }}
                  data-testid="modal-signin-google-btn"
                  className="tap-press btn-crimson-gradient inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold text-white shadow-xs"
                >
                  <span>تسجيل الدخول بحساب Google</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSaveOrderInAccount(false);
                    void handleSubmitOrder(true);
                  }}
                  data-testid="modal-continue-guest-btn"
                  className="tap-press inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-[#14171F]/14 bg-[#F4F6F9] px-5 text-sm font-bold text-[#14171F] dark:border-white/14 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                >
                  <span>إلغاء الحفظ والإرسال مباشرة بدون تسجيل</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAuthModalOpen(false)}
                  className="tap-press inline-flex min-h-[38px] items-center justify-center px-4 text-xs font-semibold text-[#6C7689] dark:text-[#848FA3]"
                >
                  إلغاء
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
