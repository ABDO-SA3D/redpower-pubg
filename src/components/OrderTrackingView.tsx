import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  Loader2,
  LogIn,
  MonitorSmartphone,
  Moon,
  Search,
  Sun,
  Truck,
  XCircle,
} from 'lucide-react';
import type { AppUser } from '../lib/auth';
import { RedPowerRibbonLogo } from './IntroSlashCurtain';
import { OFFICIAL_LOGO_MAP } from './PaymentLogosStrip';
import { lookupPublicOrderTracking } from '../services/orderService';
import {
  ORDER_NUMBER_PATTERN,
  PUBG_FROST_MODE_ASSET,
  PUBG_GAME_ICON_ASSET,
  PUBG_GLOBAL_HELMET_ASSET,
  PUBG_HERO_ERANGEL_ASSET,
  PUBG_KR_MYTHIC_ASSET,
  PUBG_LOGO_DARK_ASSET,
  PUBG_LOGO_WHITE_ASSET,
  PUBG_OFFICIAL_AKM_CHARGE_ASSET,
  PUBG_OFFICIAL_ICE_JUMP_ASSET,
  PUBG_OFFICIAL_PHARAOH_ASSET,
  PUBG_OFFICIAL_PLANE_SQUAD_ASSET,
  PUBG_OFFICIAL_SQUAD_ASSET,
  PUBG_OFFICIAL_SUBZERO_ASSET,
  UC_1800_ASSET,
  UC_300_ASSET,
  UC_3850_ASSET,
  UC_600_ASSET,
  UC_60_ASSET,
  UC_8100_ASSET,
  buildWhatsAppUrl,
  filterOrders,
  formatEgp,
  formatUc,
  type OrderStatus,
  type PublicTrackingRecord,
  type StoreOrder,
  type WalletProviderId,
} from '../utils/storeData';

const TRACK_HERO_COLLAGES: readonly {
  id: string;
  characterSrc: string;
  labelAr: string;
  top: string;
  left: string;
  right: string;
}[] = [
  {
    id: 'global-lvl3',
    characterSrc: PUBG_GLOBAL_HELMET_ASSET,
    labelAr: 'خوذة ليفل 3 الكلاسيكية (PUBG)',
    top: PUBG_OFFICIAL_SQUAD_ASSET,
    left: PUBG_OFFICIAL_PHARAOH_ASSET,
    right: PUBG_OFFICIAL_ICE_JUMP_ASSET,
  },
  {
    id: 'kr-mythic',
    characterSrc: PUBG_KR_MYTHIC_ASSET,
    labelAr: 'النسخة الكورية الثلجية (PUBG KR)',
    top: PUBG_OFFICIAL_SUBZERO_ASSET,
    left: PUBG_OFFICIAL_AKM_CHARGE_ASSET,
    right: PUBG_OFFICIAL_PLANE_SQUAD_ASSET,
  },
];

const TRACK_COLLAGE_SESSION_KEY = 'red_power_track_collage_idx_v2';

function nextTrackCollageIndex(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const prev = Number.parseInt(
      window.sessionStorage.getItem(TRACK_COLLAGE_SESSION_KEY) ?? '-1',
      10,
    );
    const next = Number.isFinite(prev) ? (prev + 1) % TRACK_HERO_COLLAGES.length : 0;
    window.sessionStorage.setItem(TRACK_COLLAGE_SESSION_KEY, String(next));
    return next;
  } catch {
    return Math.floor(Math.random() * TRACK_HERO_COLLAGES.length);
  }
}

function formatTrackedUcHeadline(itemsSummaryAr: string, totalUc: number): string {
  const match = itemsSummaryAr.match(/(\d[\d,]*)\s*\+\s*(\d[\d,]*)\s*UC/i);
  if (match) return `${match[1]} + ${match[2]} UC`;
  return `${formatUc(totalUc)} UC`;
}

function resolveTrackedProviderId(walletProvider?: string): WalletProviderId {
  const label = (walletProvider || '').toLowerCase();
  if (label.includes('vodafone') || label.includes('فودافون')) return 'vodafone';
  if (label.includes('orange') || label.includes('أورانج')) return 'orange';
  if (label.includes('etisalat') || label.includes('e&') || label.includes('اتصالات')) return 'etisalat';
  if (label.includes('we')) return 'wepay';
  return 'instapay';
}

interface OrderTrackingViewProps {
  authUser: AppUser | null;
  orders: readonly StoreOrder[];
  initialCode?: string;
  whatsappNumber?: string;
  isDark?: boolean;
  onToggleTheme?: () => void;
  onStartTopUp: () => void;
  onOpenAccount: () => void;
  onBackHome: () => void;
}

interface ResolvedTrackedOrder {
  orderNumber: string;
  gameTitleAr: string;
  playerName: string;
  playerId?: string;
  itemsSummaryAr: string;
  totalUc: number;
  totalEgp: number;
  walletProvider?: string;
  transferRef?: string;
  status: OrderStatus;
  adminNote: string;
  updatedAtIso?: string;
  source: 'cloud' | 'local';
}

function getUcAssetForAmount(totalUc: number): string {
  if (totalUc >= 5000) return UC_8100_ASSET;
  if (totalUc >= 2500) return UC_3850_ASSET;
  if (totalUc >= 1200) return UC_1800_ASSET;
  if (totalUc >= 500) return UC_600_ASSET;
  if (totalUc >= 180) return UC_300_ASSET;
  return UC_60_ASSET;
}

function extractSearchToken(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    if (trimmed.includes('track=')) {
      const url = new URL(
        trimmed.startsWith('http')
          ? trimmed
          : `https://local.test/${trimmed.replace(/^\?/, '?')}`,
      );
      const param = url.searchParams.get('track');
      if (param) return param.trim().toUpperCase();
    }
  } catch {
    const match = trimmed.match(/track=([A-Za-z0-9-]+)/i);
    if (match?.[1]) return match[1].trim().toUpperCase();
  }
  return trimmed.toUpperCase();
}

function formatUpdatedAtAr(iso?: string): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString('ar-EG', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function getStatusPresentation(status: OrderStatus): {
  titleAr: string;
  subAr: string;
  accentHex: string;
  badgeClass: string;
  ringColor: string;
} {
  switch (status) {
    case 'completed':
      return {
        titleAr: 'تم الشحن بنجاح',
        subAr: 'وصلت الشدات لحسابك',
        accentHex: '#16A34A',
        badgeClass:
          'border-[#16A34A]/25 bg-[#16A34A]/10 text-[#15803D] dark:border-[#22C55E]/30 dark:bg-[#22C55E]/14 dark:text-[#4ADE80]',
        ringColor: 'rgba(34, 197, 94, 0.45)',
      };
    case 'processing':
      return {
        titleAr: 'جاري تنفيذ الشحن',
        subAr: 'يتم تحويل الشدات لحسابك الآن',
        accentHex: '#D97706',
        badgeClass:
          'border-[#D97706]/28 bg-[#D97706]/10 text-[#B45309] dark:border-[#F59E0B]/30 dark:bg-[#F59E0B]/15 dark:text-[#FCD34D]',
        ringColor: 'rgba(245, 158, 11, 0.45)',
      };
    case 'rejected':
      return {
        titleAr: 'تم رفض الطلب',
        subAr: 'يرجى التواصل للتأكد من بيانات التحويل',
        accentHex: '#DC2626',
        badgeClass:
          'border-[#DC2626]/25 bg-[#DC2626]/10 text-[#B91C1C] dark:border-[#EF4444]/30 dark:bg-[#EF4444]/15 dark:text-[#FCA5A5]',
        ringColor: 'rgba(239, 68, 68, 0.45)',
      };
    default:
      return {
        titleAr: 'قيد المراجعة',
        subAr: 'التنفيذ خلال 10–15 دقيقة',
        accentHex: '#8C0C10',
        badgeClass:
          'border-[#8C0C10]/22 bg-[#8C0C10]/8 text-[#8C0C10] dark:border-[#EF5350]/30 dark:bg-[#8C0C10]/24 dark:text-[#FCA5A5]',
        ringColor: 'rgba(140, 12, 16, 0.42)',
      };
  }
}

function toResolvedFromLocal(
  order: StoreOrder,
  cloudPatch?: PublicTrackingRecord | null,
): ResolvedTrackedOrder {
  return {
    orderNumber: order.orderNumber,
    gameTitleAr: cloudPatch?.gameTitleAr || order.gameTitleAr,
    playerName: cloudPatch?.playerName || order.playerName,
    playerId: order.playerId,
    itemsSummaryAr: cloudPatch?.itemsSummaryAr || order.itemsSummaryAr,
    totalUc: cloudPatch?.totalUc || order.totalUc,
    totalEgp: cloudPatch?.totalEgp || order.totalEgp,
    walletProvider: order.walletProvider,
    transferRef: order.transferRef,
    status: cloudPatch?.status ?? order.status,
    adminNote: cloudPatch?.adminNote ?? order.adminNote ?? '',
    updatedAtIso: cloudPatch?.updatedAtIso || order.updatedAtIso || order.createdAtIso,
    source: cloudPatch ? 'cloud' : (order.source ?? 'local'),
  };
}

function toResolvedFromCloud(record: PublicTrackingRecord): ResolvedTrackedOrder {
  return {
    orderNumber: record.orderNumber,
    gameTitleAr: record.gameTitleAr,
    playerName: record.playerName,
    itemsSummaryAr: record.itemsSummaryAr,
    totalUc: record.totalUc,
    totalEgp: record.totalEgp,
    status: record.status,
    adminNote: record.adminNote,
    updatedAtIso: record.updatedAtIso,
    source: 'cloud',
  };
}

function LiveStatusIcon({
  status,
  size = 'md',
  pulse = true,
}: {
  status: OrderStatus;
  size?: 'sm' | 'md';
  pulse?: boolean;
}) {
  const dim = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4.5 w-4.5';
  if (status === 'completed') {
    return <CheckCircle2 className={`${dim} shrink-0`} strokeWidth={2.3} />;
  }
  if (status === 'rejected') {
    return <XCircle className={`${dim} shrink-0`} strokeWidth={2.3} />;
  }
  if (status === 'processing') {
    return <Loader2 className={`${dim} shrink-0 animate-spin`} strokeWidth={2.3} />;
  }
  if (!pulse) {
    return <Clock3 className={`${dim} shrink-0`} strokeWidth={2.3} />;
  }
  return (
    <span className="relative flex h-4.5 w-4.5 shrink-0 items-center justify-center">
      <motion.span
        aria-hidden="true"
        animate={{ scale: [0.95, 1.55], opacity: [0.4, 0] }}
        transition={{ duration: 2, repeat: Infinity, ease: 'easeOut' }}
        className="absolute inset-0 rounded-full bg-[#8C0C10]/60 dark:bg-[#EF5350]/60"
      />
      <Clock3 className={`${dim} relative z-10`} strokeWidth={2.3} />
    </span>
  );
}

export function OrderTrackingView({
  authUser,
  orders,
  initialCode = '',
  whatsappNumber = '',
  isDark = false,
  onToggleTheme,
  onOpenAccount,
  onBackHome,
}: OrderTrackingViewProps) {
  const [queryInput, setQueryInput] = useState<string>(initialCode);
  const [results, setResults] = useState<ResolvedTrackedOrder[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [collageIdx, setCollageIdx] = useState<number>(() => nextTrackCollageIndex());

  const activeTrackCollage = TRACK_HERO_COLLAGES[collageIdx % TRACK_HERO_COLLAGES.length];
  const browserSavedOrders = useMemo(() => orders.slice(0, 5), [orders]);

  const runLookup = useCallback(
    async (rawInput: string) => {
      const token = extractSearchToken(rawInput);
      if (!token) {
        setResults([]);
        setStatusMessage('اكتب كود الطلب (مثل RP-9042) أو رقم الـ ID.');
        return;
      }

      setQueryInput(token);
      setStatusMessage(null);

      const localMatches = filterOrders(orders, token);
      const exactLocal = orders.find((o) => o.orderNumber.toUpperCase() === token);

      if (localMatches.length > 0) {
        setResults(localMatches.map((o) => toResolvedFromLocal(o)));
      }

      if (ORDER_NUMBER_PATTERN.test(token)) {
        setIsSearching(true);
        try {
          const cloudRecord = await lookupPublicOrderTracking(token);
          if (cloudRecord) {
            if (exactLocal) {
              setResults([toResolvedFromLocal(exactLocal, cloudRecord)]);
            } else {
              setResults([toResolvedFromCloud(cloudRecord)]);
            }
            setStatusMessage(null);
          } else if (localMatches.length === 0) {
            setResults([]);
            setStatusMessage(`لم يتم العثور على طلب بالكود ${token}. تأكد من الكود وحاول مجدداً.`);
          }
        } catch {
          if (localMatches.length === 0) {
            setResults([]);
            setStatusMessage('تعذر الاتصال بخدمة المتابعة الآن. تحقق من الإنترنت وحاول مرة أخرى.');
          }
        } finally {
          setIsSearching(false);
        }
        return;
      }

      if (localMatches.length === 0) {
        setResults([]);
        setStatusMessage('لا يوجد طلب مطابق لهذا الكود أو الرقم على هذا المتصفح.');
      }
    },
    [orders],
  );

  useEffect(() => {
    const cleaned = extractSearchToken(initialCode);
    if (!cleaned) return;
    setQueryInput(cleaned);
    void runLookup(cleaned);
  }, [initialCode, runLookup]);

  const handleCopy = (key: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1700);
  };

  const renderTrackedCard = (order: ResolvedTrackedOrder) => {
    const statusInfo = getStatusPresentation(order.status);
    const isCodeCopied = copiedKey === `code-${order.orderNumber}`;
    const updatedLabel = formatUpdatedAtAr(order.updatedAtIso);
    const ucAsset = getUcAssetForAmount(order.totalUc);
    const ucHeadline = formatTrackedUcHeadline(order.itemsSummaryAr, order.totalUc);
    const providerId = resolveTrackedProviderId(order.walletProvider);
    const providerLogo = OFFICIAL_LOGO_MAP[providerId];
    const trackUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/?track=${encodeURIComponent(order.orderNumber)}`
        : `/?track=${order.orderNumber}`;

    const waText = [
      'Red Power Egypt - Order Follow-Up',
      '---------------------------',
      `Order Code / كود الطلب: ${order.orderNumber}`,
      `Game / النسخة: ${order.gameTitleAr}`,
      order.playerId
        ? `Player ID / المعرف: ${order.playerId}`
        : `Player Name / اسم اللاعب: ${order.playerName}`,
      `UC / الشدات: ${ucHeadline}`,
      `Amount / الإجمالي: ${formatEgp(order.totalEgp)}`,
      `Track / المتابعة: ${trackUrl}`,
    ].join('\n');

    const waUrl =
      buildWhatsAppUrl(whatsappNumber, waText) ??
      `https://wa.me/?text=${encodeURIComponent(waText)}`;

    return (
      <motion.article
        key={order.orderNumber}
        initial={{ opacity: 0, y: 12, scale: 0.99 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        data-testid={`tracked-order-card-${order.orderNumber}`}
        className="relative overflow-hidden rounded-[26px] border border-white/80 bg-white/95 text-right shadow-[0_24px_54px_-24px_rgba(15,19,28,0.22)] backdrop-blur-2xl dark:border-white/12 dark:bg-[#141822]/95"
      >
        {/* Full-Width Smooth Fading PUBG Erangel Backdrop Behind Top + Frameless Account Row */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-0 h-80 overflow-hidden sm:h-88"
        >
          <img
            src={PUBG_HERO_ERANGEL_ASSET}
            alt=""
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-top opacity-42 dark:opacity-32"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-white/15 via-white/55 to-white dark:from-[#141822]/20 dark:via-[#141822]/62 dark:to-[#141822]" />
        </div>

        {/* 1. Dual Brand Header Inside Card Top: PUBG Mobile (Right) + Red Power Ribbon (Left) */}
        <div className="relative z-10 flex items-center justify-between gap-3 px-5 pt-5 sm:px-6">
          <img
            src={isDark ? PUBG_LOGO_WHITE_ASSET : PUBG_LOGO_DARK_ASSET}
            alt="PUBG Mobile"
            className="h-5.5 w-auto object-contain sm:h-6.5"
          />
          <RedPowerRibbonLogo heightClass="h-3.5 sm:h-4.5" />
        </div>

        {/* 2. Centered Official UC Pack Graphic + Golden Metallic UC Headline */}
        <div className="relative z-10 flex flex-col items-center px-5 pt-3 pb-4 text-center sm:px-6">
          <motion.img
            src={ucAsset}
            alt={order.itemsSummaryAr}
            animate={{ y: [0, -5, 0] }}
            transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
            className="h-24 w-auto object-contain drop-shadow-[0_16px_22px_rgba(15,19,28,0.26)] sm:h-28 dark:drop-shadow-[0_18px_26px_rgba(0,0,0,0.65)]"
          />
          <p
            dir="ltr"
            className="font-display gold-metallic-text mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl"
          >
            {ucHeadline}
          </p>
        </div>

        {/* 3. FRAMELESS Player Account Row Sitting Cleanly Over Fading PUBG Backdrop */}
        <div className="relative z-10 flex items-center justify-between gap-3 px-5 pt-1 pb-4 sm:px-6">
          <div className="text-right">
            <p className="text-[11px] font-semibold text-[#525D70] dark:text-[#9CA3AF]">الحساب</p>
            <p className="font-display mt-0.5 text-sm font-extrabold text-[#14171F] sm:text-[15px] dark:text-[#F2F4F8]">
              {order.gameTitleAr}
            </p>
          </div>

          <div className="flex min-w-0 items-center gap-3 text-left" dir="ltr">
            <img
              src={PUBG_GAME_ICON_ASSET}
              alt="PUBG Mobile"
              className="h-12 w-12 shrink-0 rounded-xl object-cover shadow-xs ring-1 ring-[#14171F]/10 dark:ring-white/15"
            />
            <div className="min-w-0">
              <p className="font-brand-en truncate text-sm font-extrabold leading-tight text-[#14171F] sm:text-base dark:text-[#F2F4F8]">
                {order.playerName || '—'}
              </p>
              {order.playerId && (
                <p
                  data-testid="tracked-player-id"
                  className="font-mono-num mt-0.5 text-xs font-bold text-[#475061] dark:text-[#A8B0BE]"
                >
                  ID: {order.playerId}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* 4. Side-by-Side Row: Status w/ Delivery Truck (Right) | Order Code + Copy (Left) */}
        <div className="relative z-10 flex items-center justify-between gap-3 border-y border-[#14171F]/8 px-5 py-4 sm:px-6 dark:border-white/10">
          <div className="text-right">
            <p className="text-[11px] font-semibold text-[#6C7689] dark:text-[#848FA3]">
              حالة الطلب
            </p>
            <div
              data-testid="tracked-order-status"
              className={`mt-1 inline-flex items-center gap-1.5 text-sm font-extrabold sm:text-[15px] ${
                order.status === 'completed'
                  ? 'text-[#15803D] dark:text-[#4ADE80]'
                  : order.status === 'processing'
                    ? 'text-[#B45309] dark:text-[#FCD34D]'
                    : 'text-[#8C0C10] dark:text-[#F26870]'
              }`}
            >
              {order.status === 'completed' ? (
                <CheckCircle2 className="h-4.5 w-4.5 shrink-0" strokeWidth={2.3} />
              ) : order.status === 'rejected' ? (
                <XCircle className="h-4.5 w-4.5 shrink-0" strokeWidth={2.3} />
              ) : (
                <Truck className="h-4.5 w-4.5 shrink-0" strokeWidth={2.2} />
              )}
              <span>{statusInfo.titleAr}</span>
            </div>
          </div>

          <div className="flex flex-col items-end text-left">
            <p className="text-[11px] font-semibold text-[#6C7689] dark:text-[#848FA3]">كود الطلب</p>
            <div className="mt-0.5 flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopy(`code-${order.orderNumber}`, order.orderNumber)}
                aria-label="نسخ كود الطلب"
                className="tap-press inline-flex h-7 items-center gap-1 rounded-lg border border-[#14171F]/12 bg-[#F4F6F9] px-2 text-[11px] font-bold text-[#14171F] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
              >
                {isCodeCopied ? (
                  <Check className="h-3.5 w-3.5 text-[#16A34A]" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{isCodeCopied ? 'نُسخ' : 'نسخ'}</span>
              </button>
              <span
                dir="ltr"
                data-testid="tracked-order-number"
                className="font-mono-num text-lg font-extrabold tracking-wide text-[#14171F] sm:text-xl dark:text-[#F2F4F8]"
              >
                {order.orderNumber}
              </span>
            </div>
          </div>
        </div>

        {/* 5. Total Paid (Right) + Natural-Color Official Payment Method Logo (Left) */}
        <div className="relative z-10 flex items-center justify-between gap-3 border-b border-[#14171F]/8 px-5 py-4 sm:px-6 dark:border-white/10">
          <div className="text-right">
            <p className="text-[11px] font-semibold text-[#6C7689] dark:text-[#848FA3]">
              الإجمالي المدفوع
            </p>
            <p className="font-display mt-0.5 text-xl font-extrabold tabular-nums text-[#8C0C10] sm:text-2xl dark:text-[#F26870]">
              {formatEgp(order.totalEgp)}
            </p>
          </div>

          <div className="flex items-center gap-2.5" dir="ltr">
            <img
              src={providerLogo.src}
              alt={providerLogo.alt}
              className="h-8 w-auto max-w-[78px] object-contain sm:h-9"
            />
            {order.walletProvider && (
              <span className="font-brand-en text-xs font-bold text-[#475061] dark:text-[#A8B0BE]">
                {order.walletProvider}
              </span>
            )}
          </div>
        </div>

        {/* 6. Split 2-Column Row: Date (Right) | Transfer Ref (Left) */}
        <div className="relative z-10 grid grid-cols-2 divide-x divide-x-reverse divide-[#14171F]/8 px-5 py-4 sm:px-6 dark:divide-white/10">
          <div className="pl-3 text-right">
            <p className="text-[11px] font-semibold text-[#6C7689] dark:text-[#848FA3]">التاريخ</p>
            <p className="mt-1 text-xs font-bold text-[#14171F] sm:text-[13px] dark:text-[#F2F4F8]">
              {updatedLabel || '—'}
            </p>
          </div>
          <div className="pr-3 text-left">
            <p className="text-[11px] font-semibold text-[#6C7689] dark:text-[#848FA3]">
              رقم المرجع
            </p>
            <p
              dir="ltr"
              className="font-mono-num mt-1 truncate text-xs font-bold text-[#14171F] sm:text-[13px] dark:text-[#F2F4F8]"
            >
              {order.transferRef || '—'}
            </p>
          </div>
        </div>

        {/* Optional Admin Note / Rejection Explanation */}
        {(order.status === 'rejected' || order.adminNote) && (
          <div className="relative z-10 border-t border-[#14171F]/8 px-5 py-3 text-xs sm:px-6 dark:border-white/10">
            {order.status === 'rejected' ? (
              <div className="flex items-start gap-2.5 rounded-xl border border-[#DC2626]/20 bg-[#FEF2F2] p-3 text-[#991B1B] dark:border-[#EF4444]/25 dark:bg-[#DC2626]/15 dark:text-[#FCA5A5]">
                <XCircle className="mt-0.5 h-4.5 w-4.5 shrink-0" />
                <div>
                  <p className="font-bold">تم إيقاف تنفيذ الطلب</p>
                  <p className="mt-0.5 opacity-90">
                    {order.adminNote ||
                      'يرجى التأكد من بيانات التحويل والتواصل معنا عبر واتساب للمراجعة السريعة.'}
                  </p>
                </div>
              </div>
            ) : (
              <div>
                <span className="font-bold text-[#14171F] dark:text-[#F2F4F8]">رد الإدارة: </span>
                <span className="text-[#475061] dark:text-[#B4BCCB]">{order.adminNote}</span>
              </div>
            )}
          </div>
        )}

        {/* 7. WhatsApp Confirmation CTA Footer */}
        <div className="relative z-10 border-t border-[#14171F]/8 bg-[#F8F9FB]/90 p-4 sm:px-6 sm:py-4 dark:border-white/8 dark:bg-[#11151E]/60">
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="track-whatsapp-confirm-btn"
            className="tap-press inline-flex min-h-[46px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[#1DA851] px-5 text-sm font-bold text-white shadow-[0_12px_24px_-10px_rgba(29,168,81,0.5)] transition-colors hover:bg-[#178E43]"
          >
            <svg
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
              className="h-5 w-5 shrink-0"
            >
              <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.79 14.12c-.24.67-1.42 1.29-1.95 1.37-.5.07-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.93-4.37-.14-.19-1.18-1.57-1.18-2.99s.75-2.12 1.01-2.41c.26-.29.58-.36.77-.36.19 0 .38 0 .55.01.18.01.42-.07.65.49.24.58.82 2 .89 2.15.07.14.12.31.02.5-.1.19-.14.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.13.59.17.29.74 1.22 1.59 1.98 1.09.97 2.01 1.27 2.3 1.41.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.38-.24.65-.14.26.1 1.68.79 1.97.94.29.14.48.22.55.34.07.12.07.69-.17 1.36z" />
            </svg>
            <span>تواصل معنا عبر واتساب للتأكيد</span>
          </a>
        </div>
      </motion.article>
    );
  };

  return (
    <div
      data-testid="order-tracking-view"
      className="relative min-h-screen overflow-x-clip bg-[#F3F5F8] text-[#14171F] dark:bg-[#0B0D12] dark:text-[#F2F4F8]"
    >
      {/* Full-Page Frost Tactical Backdrop */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0">
        <img
          src={PUBG_FROST_MODE_ASSET}
          alt=""
          className="h-full w-full object-cover object-center opacity-28 grayscale-[45%] dark:opacity-22 dark:grayscale-[55%]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#F3F5F8]/70 via-[#F3F5F8]/84 to-[#EAEFF5]/92 dark:from-[#0B0D12]/72 dark:via-[#0E1118]/86 dark:to-[#0B0D12]/96" />
      </div>

      {/* Minimal Clean Top Nav: Back Home + Theme Toggle Right, Red Power Logo Left */}
      <div className="relative z-20 mx-auto flex h-18 max-w-6xl items-center justify-between gap-3 px-4 sm:h-20 sm:px-6">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBackHome}
            data-testid="track-back-home-btn"
            className="tap-press inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#14171F]/12 bg-white/85 px-3.5 text-xs font-bold text-[#14171F] shadow-2xs backdrop-blur-md sm:text-sm dark:border-white/12 dark:bg-[#1A1F2B]/85 dark:text-[#F2F4F8]"
          >
            <ArrowRight className="h-4 w-4" strokeWidth={2.2} />
            <span>الرئيسية</span>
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
          aria-label="العودة للرئيسية — Red Power"
          className="tap-press inline-flex shrink-0 items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C0C10]"
        >
          <RedPowerRibbonLogo heightClass="h-4.5 sm:h-6" />
        </button>
      </div>

      {/* Main Order Tracking Workspace: 2-Column with 2 Alternating Price Posters in Search Mode; Pure Centered Receipt Card in Order View */}
      <main
        className={`relative z-10 mx-auto flex min-h-[calc(100dvh-88px)] flex-col justify-center px-4 py-5 sm:px-6 sm:py-8 ${
          results.length > 0 ? 'max-w-lg' : 'max-w-6xl'
        }`}
      >
        <div
          className={
            results.length > 0
              ? 'w-full'
              : 'grid w-full grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10'
          }
        >
          {/* RIGHT COLUMN (Full Centered When Viewing Order; Right Half in Desktop Search Mode) */}
          <div
            className={
              results.length > 0
                ? 'mx-auto w-full'
                : 'mx-auto w-full max-w-xl lg:col-span-6 lg:max-w-none'
            }
          >
        <AnimatePresence mode="wait">
          {results.length > 0 ? (
            /* Clean Focused Vertical Receipt Order View — Side Poster Completely Hidden */
            <motion.div
              key="tracking-results"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="space-y-4"
            >
              {results.map(renderTrackedCard)}

              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setResults([]);
                    setQueryInput('');
                    setStatusMessage(null);
                    setCollageIdx(nextTrackCollageIndex());
                  }}
                  data-testid="track-another-order-btn"
                  className="tap-press inline-flex min-h-[42px] items-center justify-center gap-2 rounded-2xl border border-[#14171F]/14 bg-white/90 px-5 text-xs font-bold text-[#14171F] shadow-2xs backdrop-blur-md transition-colors hover:bg-white sm:text-sm dark:border-white/14 dark:bg-[#1B202D]/90 dark:text-[#F2F4F8] dark:hover:bg-[#232938]"
                >
                  <Search className="h-4 w-4 text-[#8C0C10] dark:text-[#F26870]" strokeWidth={2.2} />
                  <span>متابعة طلب آخر</span>
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="tracking-search-mode"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
            >
              {/* Search Card (Diagonal Translucent Erangel Top Accent) */}
              <section
                aria-labelledby="order-tracking-heading"
                className="relative overflow-hidden rounded-[24px] border border-white/80 bg-white/92 p-5 text-center shadow-[0_24px_54px_-24px_rgba(15,19,28,0.22)] backdrop-blur-2xl sm:p-7 dark:border-white/12 dark:bg-[#141822]/92"
              >
                <div
                  aria-hidden="true"
                  style={{ clipPath: 'polygon(0 0, 100% 0, 100% 62%, 0 100%)' }}
                  className="pointer-events-none absolute inset-x-0 top-0 z-0 h-24 overflow-hidden sm:h-28"
                >
                  <img
                    src={PUBG_HERO_ERANGEL_ASSET}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-center opacity-42 dark:opacity-34"
                  />
                  <div className="absolute inset-0 bg-gradient-to-b from-white/35 via-white/65 to-white/95 dark:from-[#141822]/35 dark:via-[#141822]/68 dark:to-[#141822]/95" />
                </div>

                <div className="relative z-10 flex flex-col items-center">
                  <img
                    src={isDark ? PUBG_LOGO_WHITE_ASSET : PUBG_LOGO_DARK_ASSET}
                    alt="PUBG Mobile"
                    className="h-5 w-auto object-contain sm:h-6"
                  />

                  <h1
                    id="order-tracking-heading"
                    className="font-display mt-3 text-xl font-extrabold text-[#14171F] sm:text-2xl dark:text-[#F2F4F8]"
                  >
                    متابعة حالة الطلب
                  </h1>
                  <p className="mt-1 max-w-md text-xs leading-relaxed font-medium text-[#475061] sm:text-sm dark:text-[#A8B0BE]">
                    اكتب كود العملية (مثل <span dir="ltr" className="font-mono-num font-bold">RP-9042</span>) أو رقم الـ ID لمعرفة حالة طلبك مباشرةً.
                  </p>

                  {/* Search Input Form: "متابعة الطلب" Button on RIGHT, Centered Code Input on LEFT */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void runLookup(queryInput);
                    }}
                    className="mt-5 flex w-full flex-col-reverse gap-2.5 sm:flex-row"
                  >
                    <button
                      type="submit"
                      disabled={isSearching}
                      data-testid="track-order-submit-btn"
                      className="tap-press btn-crimson-gradient inline-flex min-h-[50px] shrink-0 items-center justify-center gap-2 rounded-2xl px-6 text-sm font-bold text-white shadow-[0_12px_24px_-10px_rgba(140,12,16,0.52)] disabled:opacity-70"
                    >
                      {isSearching ? (
                        <Loader2 className="h-4.5 w-4.5 animate-spin" />
                      ) : (
                        <Search className="h-4.5 w-4.5" strokeWidth={2.3} />
                      )}
                      <span>{isSearching ? 'جاري الفحص...' : 'متابعة الطلب'}</span>
                    </button>

                    <input
                      type="text"
                      dir="ltr"
                      value={queryInput}
                      onChange={(e) => {
                        setQueryInput(e.target.value);
                        setStatusMessage(null);
                      }}
                      placeholder="RP-9042 أو رقم الـ ID"
                      aria-label="كود الطلب أو رقم الـ ID"
                      data-testid="track-order-input"
                      className="font-mono-num min-h-[50px] flex-1 rounded-2xl border border-[#14171F]/16 bg-white/95 px-4 text-center text-sm font-bold tracking-wider text-[#14171F] shadow-2xs placeholder:font-sans placeholder:font-normal placeholder:tracking-normal placeholder:text-[#6C7689] focus-visible:border-[#8C0C10] focus-visible:outline-none sm:text-base dark:border-white/16 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                    />
                  </form>

                  {statusMessage && (
                    <p
                      role="alert"
                      data-testid="track-order-message"
                      className="mt-3 rounded-xl bg-[#FDF2F4] px-3.5 py-2 text-xs font-bold text-[#8C0C10] dark:bg-[#8C0C10]/20 dark:text-[#FCA5A5]"
                    >
                      {statusMessage}
                    </p>
                  )}
                </div>
              </section>

              {/* Clean Browser-Saved Orders Card Stack — PUBG Backdrop, Game Icon, Order Code, Player Name, Status & UC Left */}
              {browserSavedOrders.length > 0 && (
                <section
                  data-testid="browser-saved-orders-list"
                  className="mt-5 text-right"
                >
                  <div className="mb-3 flex items-center justify-between px-1">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8.5 w-8.5 items-center justify-center rounded-xl bg-[#14171F] text-white shadow-xs dark:border dark:border-white/12 dark:bg-[#1B202D]">
                        <MonitorSmartphone className="h-4.5 w-4.5" strokeWidth={2} />
                      </span>
                      <div>
                        <h2 className="font-display text-xs font-extrabold text-[#14171F] sm:text-sm dark:text-[#F2F4F8]">
                          الطلبات المسجلة على هذا المتصفح
                        </h2>
                        <p className="text-[11px] font-medium text-[#6C7689] dark:text-[#848FA3]">
                          اضغط على الطلب لعرض التفاصيل الكاملة
                        </p>
                      </div>
                    </div>
                    <span className="font-mono-num rounded-lg border border-[#14171F]/10 bg-white/90 px-2.5 py-1 text-xs font-extrabold text-[#14171F] shadow-2xs dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]">
                      {browserSavedOrders.length}
                    </span>
                  </div>

                  <div className="space-y-3">
                    {browserSavedOrders.map((ord) => {
                      const st = getStatusPresentation(ord.status);
                      const rowUcAsset = getUcAssetForAmount(ord.totalUc);
                      return (
                        <button
                          key={ord.orderNumber}
                          type="button"
                          onClick={() => void runLookup(ord.orderNumber)}
                          data-testid={`saved-order-card-${ord.orderNumber}`}
                          className="tap-press group relative flex w-full items-center justify-between gap-3 overflow-hidden rounded-[20px] border border-white/80 bg-white/92 p-3.5 text-right shadow-[0_14px_30px_-18px_rgba(15,19,28,0.22)] backdrop-blur-xl transition-all hover:border-[#8C0C10]/30 sm:p-4 dark:border-white/12 dark:bg-[#141822]/92 dark:hover:border-[#EF5350]/35"
                        >
                          {/* Subtle Translucent PUBG Scene Backdrop */}
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
                          >
                            <img
                              src={PUBG_HERO_ERANGEL_ASSET}
                              alt=""
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover object-center opacity-24 transition-transform duration-300 group-hover:scale-105 dark:opacity-22"
                            />
                            <div className="absolute inset-0 bg-gradient-to-l from-white/95 via-white/82 to-white/46 dark:from-[#141822]/95 dark:via-[#141822]/84 dark:to-[#141822]/46" />
                          </div>

                          {/* RIGHT (RTL Start): PUBG Game Icon */}
                          <div className="relative z-10 shrink-0">
                            <img
                              src={PUBG_GAME_ICON_ASSET}
                              alt="PUBG Mobile"
                              className="h-12 w-12 rounded-xl object-cover shadow-xs ring-1 ring-[#14171F]/10 sm:h-14 sm:w-14 dark:ring-white/14"
                            />
                          </div>

                          {/* CENTER: Order Code + Player Name Above, Clean Unboxed Status Centered Below */}
                          <div className="relative z-10 flex min-w-0 flex-1 flex-col items-center justify-center px-1 text-center">
                            <span
                              dir="ltr"
                              className="font-mono-num block text-sm font-extrabold tracking-wide text-[#14171F] sm:text-base dark:text-[#F2F4F8]"
                            >
                              {ord.orderNumber}
                            </span>
                            <p className="mt-0.5 max-w-full truncate text-xs font-semibold text-[#525D70] sm:text-[13px] dark:text-[#A8B0BE]">
                              {ord.playerName}
                            </p>
                            <span
                              className={`mt-1.5 inline-flex items-center justify-center gap-1.5 text-[11.5px] font-extrabold sm:text-xs ${
                                ord.status === 'completed'
                                  ? 'text-[#15803D] dark:text-[#4ADE80]'
                                  : ord.status === 'processing'
                                    ? 'text-[#B45309] dark:text-[#FCD34D]'
                                    : 'text-[#8C0C10] dark:text-[#F26870]'
                              }`}
                            >
                              <LiveStatusIcon status={ord.status} size="sm" pulse={false} />
                              <span>{st.titleAr}</span>
                            </span>
                          </div>

                          {/* LEFT (RTL End): UC Pack Artwork + UC Amount */}
                          <div className="relative z-10 flex shrink-0 flex-col items-center justify-center">
                            <img
                              src={rowUcAsset}
                              alt={`${formatUc(ord.totalUc)} UC`}
                              className="h-11 w-11 object-contain drop-shadow-[0_8px_12px_rgba(15,19,28,0.22)] sm:h-12 sm:w-12 dark:drop-shadow-[0_10px_16px_rgba(0,0,0,0.65)]"
                            />
                            <span
                              dir="ltr"
                              className="font-mono-num mt-0.5 text-[11px] font-extrabold text-[#9A6E1B] sm:text-xs dark:text-[#DFB962]"
                            >
                              {formatUc(ord.totalUc)} UC
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Subtle Non-Blocking Account Link at Bottom */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-center text-xs text-[#525D70] dark:text-[#9CA3AF]">
          {authUser ? (
            <button
              type="button"
              onClick={onOpenAccount}
              className="tap-press inline-flex items-center gap-1.5 font-bold text-[#14171F] underline-offset-4 hover:underline dark:text-[#F2F4F8]"
            >
              <span>عرض جميع طلباتي والكوبونات في حسابي</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAccount}
              className="tap-press inline-flex items-center gap-1.5 font-semibold text-[#475061] underline-offset-4 hover:underline dark:text-[#A8B0BE]"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>لديك حساب؟ سجّل دخولك لمزامنة طلباتك</span>
            </button>
          )}
        </div>
          </div>

          {/* DESKTOP ONLY LEFT STAGE (Search Mode ONLY — Hidden When Viewing an Order): Alternates Between the 2 Flagship Hero Character Collages */}
          {results.length === 0 && (
            <div
              aria-hidden="true"
              data-testid="track-desktop-collage-stage"
              className="relative hidden min-h-[460px] items-center justify-center overflow-visible lg:col-span-6 lg:flex"
            >
              <div className="pointer-events-none absolute h-[360px] w-[360px] rounded-full bg-[radial-gradient(circle,rgba(140,12,16,0.14)_0%,rgba(148,163,184,0.24)_50%,transparent_72%)] blur-2xl dark:bg-[radial-gradient(circle,rgba(140,12,16,0.28)_0%,rgba(51,65,85,0.25)_50%,transparent_72%)]" />

              <motion.div
                animate={{ y: [0, -7, 0] }}
                transition={{ duration: 5.0, repeat: Infinity, ease: 'easeInOut' }}
                className="relative flex h-[410px] w-[420px] items-center justify-center"
              >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeTrackCollage.id}
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
                    className="relative flex h-[380px] w-[395px] items-center justify-center"
                  >
                    {/* 3-Card Fanned PUBG Collage Behind Character */}
                    <div className="pointer-events-none absolute top-2 left-1/2 z-0 h-[124px] w-[196px] -translate-x-1/2 overflow-hidden rounded-2xl border-2 border-white/85 bg-[#11151E] opacity-92 shadow-[0_16px_30px_-14px_rgba(15,19,28,0.34)] dark:border-white/22">
                      <img
                        src={activeTrackCollage.top}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-top"
                      />
                    </div>
                    <div className="pointer-events-none absolute top-12 left-2 z-[1] h-[215px] w-[150px] -rotate-10 overflow-hidden rounded-2xl border-2 border-white/85 bg-[#11151E] shadow-[0_20px_36px_-14px_rgba(15,19,28,0.36)] dark:border-white/22">
                      <img
                        src={activeTrackCollage.left}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-top"
                      />
                    </div>
                    <div className="pointer-events-none absolute top-11 right-2 z-[1] h-[215px] w-[150px] rotate-10 overflow-hidden rounded-2xl border-2 border-white/85 bg-[#11151E] shadow-[0_20px_36px_-14px_rgba(15,19,28,0.36)] dark:border-white/22">
                      <img
                        src={activeTrackCollage.right}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-top"
                      />
                    </div>

                    {/* Transparent Foreground PUBG Character Cutout */}
                    <img
                      src={activeTrackCollage.characterSrc}
                      alt={activeTrackCollage.labelAr}
                      referrerPolicy="no-referrer"
                      className="bust-feather relative z-10 mt-6 h-[355px] w-auto max-w-[350px] object-contain drop-shadow-[0_24px_30px_rgba(17,19,24,0.3)] dark:drop-shadow-[0_26px_36px_rgba(0,0,0,0.68)]"
                    />
                  </motion.div>
                </AnimatePresence>

                {/* Floating Official UC Pack Trio */}
                <motion.img
                  src={UC_600_ASSET}
                  alt=""
                  animate={{ y: [0, -8, 0], rotate: [-5, 3, -5] }}
                  transition={{ duration: 4.1, repeat: Infinity, ease: 'easeInOut' }}
                  className="pointer-events-none absolute top-2 right-0 z-20 h-22 w-auto object-contain drop-shadow-[0_18px_22px_rgba(17,19,24,0.28)]"
                />
                <motion.img
                  src={UC_8100_ASSET}
                  alt=""
                  animate={{ y: [0, -7, 0], rotate: [3, -3, 3] }}
                  transition={{ duration: 4.8, delay: 0.4, repeat: Infinity, ease: 'easeInOut' }}
                  className="pointer-events-none absolute bottom-3 left-0 z-20 h-26 w-auto object-contain drop-shadow-[0_18px_24px_rgba(17,19,24,0.3)]"
                />
                <motion.img
                  src={UC_1800_ASSET}
                  alt=""
                  animate={{ y: [0, 7, 0], rotate: [4, -4, 4] }}
                  transition={{ duration: 4.5, delay: 0.2, repeat: Infinity, ease: 'easeInOut' }}
                  className="pointer-events-none absolute right-2 bottom-4 z-20 h-20 w-auto object-contain drop-shadow-[0_16px_22px_rgba(17,19,24,0.28)]"
                />
              </motion.div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
