import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowUpLeft,
  BarChart3,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock3,
  Coins,
  Copy,
  CreditCard,
  Crown,
  Download,
  Eye,
  EyeOff,
  FileImage,
  Flame,
  LayoutDashboard,
  LayoutTemplate,
  LogIn,
  LogOut,
  Maximize2,
  Menu,
  MessageCircle,
  MessageSquareText,
  Moon,
  Package,
  Phone,
  PieChart,
  Plus,
  RotateCcw,
  Search,
  Send,
  Settings2,
  Shield,
  Star,
  Store,
  Sun,
  Tag,
  Trash2,
  TrendingUp,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import type { AppUser } from '../lib/auth';
import instapayLogo from '../assets/logos/instapay.png';
import vodafoneLogo from '../assets/logos/vodafone.svg';
import orangeLogo from '../assets/logos/orange.svg';
import eandLogo from '../assets/logos/eand.svg';
import weLogo from '../assets/logos/we.svg';
import bannedStampRed from '../assets/stamps/banned-stamp-red.png';
import bannedStampWhite from '../assets/stamps/banned-stamp-white.png';
import { RedPowerRibbonLogo } from './IntroSlashCurtain';
import { AdminCouponsStudio } from './AdminCouponsStudio';
import { AdminAccountsPanel, AdminPricesPanel } from './AdminSiteCmsPanels';
import { AdminWebStudio } from './AdminWebStudio';
import {
  renderOrderReceiptCardBlob,
  resolveOrderCustomerPhone,
  sendCompletedReceiptToCustomer,
  shareOrDownloadReceiptCard,
} from '../utils/receiptCard';
import {
  DEFAULT_SITE_CONTENT,
  DEFAULT_STORE_SETTINGS,
  PUBG_GAME_ICON_ASSET,
  PUBG_HERO_ERANGEL_ASSET,
  RED_POWER_LOGO_ASSET,
  PUBG_OFFICIAL_AKM_CHARGE_ASSET,
  PUBG_OFFICIAL_BATTLEGROUNDS_ASSET,
  PUBG_OFFICIAL_ICE_JUMP_ASSET,
  PUBG_OFFICIAL_PHARAOH_ASSET,
  PUBG_OFFICIAL_PLANE_SQUAD_ASSET,
  PUBG_OFFICIAL_SQUAD_ASSET,
  PUBG_OFFICIAL_SUBZERO_ASSET,
  PUBG_OFFICIAL_XSUIT_VOID_ASSET,
  STORE_COUPONS,
  UC_1800_ASSET,
  UC_300_ASSET,
  UC_3850_ASSET,
  UC_600_ASSET,
  UC_60_ASSET,
  UC_8100_ASSET,
  filterOrders,
  formatEgp,
  formatUc,
  type CouponOffer,
  type CustomerReview,
  type OrderStatus,
  type SiteContentConfig,
  type StoreOrder,
  type StoreSettings,
} from '../utils/storeData';

interface AdminDashboardViewProps {
  authUser: AppUser | null;
  isAdmin: boolean;
  isDark?: boolean;
  onToggleTheme?: () => void;
  orders: readonly StoreOrder[];
  coupons?: readonly CouponOffer[];
  reviews?: readonly CustomerReview[];
  storeSettings?: StoreSettings;
  siteContent?: SiteContentConfig;
  cloudSyncNotice?: string | null;
  authError?: string | null;
  onSignInGoogle: () => Promise<void>;
  onAdminPasswordLogin: (username: string, password: string) => Promise<void>;
  onSignOut: () => Promise<void>;
  onUpdateOrderStatus: (
    orderNumber: string,
    status: OrderStatus,
    adminNote: string,
  ) => Promise<void>;
  onSaveCoupon?: (coupon: CouponOffer, isNew: boolean) => Promise<void>;
  onDeleteCoupon?: (code: string) => Promise<void>;
  onDeleteReview?: (reviewId: string) => Promise<void>;
  onSaveSettings?: (next: StoreSettings) => Promise<void>;
  onSaveSiteContent?: (next: SiteContentConfig) => void;
  onUpdateCoupons?: (nextCoupons: CouponOffer[]) => void;
  onBackHome: () => void;
}

type StatusFilter = 'pending_review' | 'processing' | 'completed' | 'rejected' | 'all';
type TimeRange = 'today' | '7d' | '30d' | 'all';
type AdminWorkspaceTab =
  | 'overview'
  | 'orders'
  | 'prices'
  | 'accounts'
  | 'coupons'
  | 'studio'
  | 'reviews'
  | 'settings';

function escapeCsvCell(value: unknown): string {
  const raw = String(value ?? '').replace(/\r?\n/g, ' ');
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

function getUcImageForAmount(totalUc: number): string {
  if (totalUc >= 5000) return UC_8100_ASSET;
  if (totalUc >= 2500) return UC_3850_ASSET;
  if (totalUc >= 1200) return UC_1800_ASSET;
  if (totalUc >= 500) return UC_600_ASSET;
  if (totalUc >= 180) return UC_300_ASSET;
  return UC_60_ASSET;
}

function getPaymentLogoForOrder(order: StoreOrder): string {
  const label = `${order.paymentMethod || ''} ${order.walletProvider || ''}`.toLowerCase();
  if (label.includes('vodafone') || label.includes('فودافون')) return vodafoneLogo;
  if (label.includes('orange') || label.includes('أورانج')) return orangeLogo;
  if (label.includes('etisalat') || label.includes('e&') || label.includes('اتصالات')) return eandLogo;
  if (label.includes('we')) return weLogo;
  return instapayLogo;
}

function getArabicOrdinalLabel(rank: number): string {
  const ordinals: Record<number, string> = {
    1: 'الأول',
    2: 'الثاني',
    3: 'الثالث',
    4: 'الرابع',
    5: 'الخامس',
    6: 'السادس',
    7: 'السابع',
    8: 'الثامن',
    9: 'التاسع',
    10: 'العاشر',
  };
  return ordinals[rank] ?? `رقم ${rank}`;
}

function formatShortTimeAr(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('ar-EG', {
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function formatShortDateTimeAr(iso: string): string {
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

/** Direct, crisp Admin Dashboard status labels — zero "قيد المراجعة (10-15 دقيقة)" clutter */
function getAdminStatusLabel(status: OrderStatus): string {
  switch (status) {
    case 'completed':
      return 'تم الشحن';
    case 'processing':
      return 'أنت شغال هنا';
    case 'rejected':
      return 'مرفوض';
    default:
      return 'تم استلام الطلب';
  }
}

const ORDER_CARD_PUBG_ARTS: readonly string[] = [
  PUBG_OFFICIAL_BATTLEGROUNDS_ASSET,
  PUBG_OFFICIAL_PHARAOH_ASSET,
  PUBG_OFFICIAL_XSUIT_VOID_ASSET,
  PUBG_OFFICIAL_ICE_JUMP_ASSET,
  PUBG_OFFICIAL_AKM_CHARGE_ASSET,
  PUBG_OFFICIAL_PLANE_SQUAD_ASSET,
  PUBG_OFFICIAL_SUBZERO_ASSET,
  PUBG_OFFICIAL_SQUAD_ASSET,
];

function getOrderCardPubgArt(orderNumber: string, idx: number): string {
  let hash = idx;
  for (let i = 0; i < orderNumber.length; i++) {
    hash = (hash * 31 + orderNumber.charCodeAt(i)) >>> 0;
  }
  return ORDER_CARD_PUBG_ARTS[hash % ORDER_CARD_PUBG_ARTS.length];
}

function getAdminStatusBadgeClass(status: OrderStatus): string {
  switch (status) {
    case 'completed':
      return 'bg-[#15803D] text-white';
    case 'processing':
      return 'rp-logo-ribbon btn-crimson-gradient px-4 text-white';
    case 'rejected':
      return 'bg-[#B5141C]/10 text-[#8C0C10] ring-1 ring-inset ring-[#B5141C]/20 dark:bg-[#F28489]/12 dark:text-[#F28489] dark:ring-[#F28489]/25';
    default:
      return 'bg-[#14171F] text-white dark:bg-[#F2F4F8] dark:text-[#14171F]';
  }
}

const QUICK_ADMIN_NOTES = [
  'تم شحن الشدات بنجاح على حسابك.',
  'جاري تنفيذ الشحن الآن.',
  'يرجى مراجعة صورة الإيصال والمرجع.',
] as const;

const TAB_TITLES: Record<AdminWorkspaceTab, { title: string; subtitle: string }> = {
  overview: {
    title: 'الإحصائيات والتحليلات',
    subtitle: 'متابعة الإيرادات، الباقات الأكثر مبيعاً، وسائل الدفع وسرعة التنفيذ',
  },
  orders: {
    title: 'طلبات الشحن',
    subtitle: 'الأولوية بالوقت (الأول فالأول) — معاينة ثابتة للإيصال وإرسال بطاقة التمام بضغطة زر',
  },
  prices: {
    title: 'الأسعار والباقات والألعاب',
    subtitle: 'تحديث أسعار ببجي العالمية والكورية والباقات الترويجية فوراً',
  },
  accounts: {
    title: 'إدارة الحسابات والعملاء',
    subtitle: 'متابعة العملاء، كبار المشترين VIP، وإدارة صلاحيات فريق العمل',
  },
  coupons: {
    title: 'الكوبونات والعروض',
    subtitle: 'إنشاء أكواد الخصم وضبط الحد الأدنى وشروط التفعيل',
  },
  studio: {
    title: 'استوديو الويب الحي',
    subtitle: 'تعديل صور ونصوص المتجر مع معاينة حقيقية مباشرة على الديسكتوب والموبايل',
  },
  reviews: {
    title: 'تقييمات العملاء',
    subtitle: 'متابعة الآراء المنشورة في المتجر وإدارتها',
  },
  settings: {
    title: 'إعدادات الدفع والواتساب',
    subtitle: 'تحديث حساب InstaPay ورقم المحافظ المصرية ورقم واتساب الدعم',
  },
};

/** Clean Red Power SVG Revenue Chart (Zero muddy pink tint) */
function RevenueAreaChart({
  days,
  maxDayRevenue,
}: {
  days: ReadonlyArray<{ key: string; labelAr: string; revenue: number; count: number }>;
  maxDayRevenue: number;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const width = 460;
  const height = 165;
  const padX = 24;
  const padTop = 18;
  const padBottom = 26;
  const chartW = width - padX * 2;
  const chartH = height - padTop - padBottom;

  const points = days.map((d, i) => {
    const x = padX + (i / Math.max(1, days.length - 1)) * chartW;
    const ratio = maxDayRevenue > 0 ? d.revenue / maxDayRevenue : 0;
    const y = padTop + chartH - ratio * chartH;
    return { x, y, ...d };
  });

  const linePath = points.reduce((acc, pt, idx) => {
    if (idx === 0) return `M ${pt.x} ${pt.y}`;
    const prev = points[idx - 1];
    const cx = (prev.x + pt.x) / 2;
    return `${acc} C ${cx} ${prev.y}, ${cx} ${pt.y}, ${pt.x} ${pt.y}`;
  }, '');

  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x} ${padTop + chartH} L ${points[0].x} ${padTop + chartH} Z`
      : '';

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : points[points.length - 1];

  return (
    <div className="mt-3">
      <div className="mb-2 flex items-center justify-between text-xs">
        <span className="text-[#6C7689] dark:text-[#848FA3]">
          {activePoint ? `${activePoint.labelAr} (${activePoint.count} طلب)` : 'آخر 7 أيام'}
        </span>
        <span className="font-mono-num rounded-lg bg-[#14171F] px-2.5 py-1 font-extrabold text-white dark:bg-[#F2F4F8] dark:text-[#14171F]">
          {formatEgp(activePoint?.revenue ?? 0)}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-[175px] w-full overflow-visible"
        role="img"
        aria-label="مخطط الإيرادات لآخر 7 أيام"
      >
        <defs>
          <linearGradient id="rpCrimsonAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#B5141C" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#B5141C" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {[0, 0.5, 1].map((t) => {
          const y = padTop + chartH * (1 - t);
          return (
            <line
              key={t}
              x1={padX}
              x2={width - padX}
              y1={y}
              y2={y}
              stroke="currentColor"
              strokeDasharray="4 4"
              className="text-[#14171F]/10 dark:text-white/10"
            />
          );
        })}

        {areaPath && <path d={areaPath} fill="url(#rpCrimsonAreaGrad)" />}
        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke="#B5141C"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        )}

        {points.map((pt, idx) => {
          const isHot = hoveredIdx === idx || (hoveredIdx === null && idx === points.length - 1);
          return (
            <g
              key={pt.key}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />
              {isHot && <circle cx={pt.x} cy={pt.y} r="7.5" fill="#B5141C" fillOpacity="0.18" />}
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isHot ? '4.5' : '3.2'}
                fill="#FFFFFF"
                stroke="#B5141C"
                strokeWidth="2.2"
              />
              <text
                x={pt.x}
                y={height - 4}
                textAnchor="middle"
                className="fill-[#6C7689] text-[10px] font-semibold dark:fill-[#848FA3]"
              >
                {pt.labelAr}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/** Crisp Editorial SVG Donut Chart */
function GameRevenueDonut({
  totalRevenue,
  segments,
}: {
  totalRevenue: number;
  segments: ReadonlyArray<{ id: string; titleAr: string; value: number; color: string }>;
}) {
  const size = 144;
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulative = 0;
  const arcs = segments.map((seg) => {
    const pct = totalRevenue > 0 ? seg.value / totalRevenue : 0;
    const length = pct * circumference;
    const offset = -cumulative;
    cumulative += length;
    return { ...seg, length, offset };
  });

  return (
    <div className="relative flex h-[144px] w-[144px] shrink-0 items-center justify-center">
      <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full -rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-[#14171F]/[0.08] dark:text-white/[0.08]"
        />
        {arcs.map(
          (arc) =>
            arc.length > 0 && (
              <circle
                key={arc.id}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={arc.color}
                strokeWidth={strokeWidth}
                strokeDasharray={`${arc.length} ${circumference}`}
                strokeDashoffset={arc.offset}
                strokeLinecap="round"
                className="transition-all duration-500"
              />
            ),
        )}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-[10px] font-semibold text-[#6C7689] dark:text-[#848FA3]">الإجمالي</span>
        <span className="font-mono-num mt-0.5 text-sm font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
          {formatEgp(totalRevenue)}
        </span>
      </div>
    </div>
  );
}

/** Compact Red Power brand pill sized for the sidebar (always visible, never clipped). */
function SidebarBrandMark({ heightClass = 'h-4' }: { heightClass?: string }) {
  return (
    <span className="relative inline-flex shrink-0 items-center">
      <span aria-hidden="true" className="rp-logo-ribbon pointer-events-none absolute -inset-y-0 -right-0.5 -left-1.5 bg-[#8C0C10]" />
      <span className="rp-logo-ribbon relative z-10 inline-flex items-center bg-[#111318] px-4 py-2 dark:bg-[#191E2A]">
        <img src={RED_POWER_LOGO_ASSET} alt="Red Power" className={heightClass + ' w-auto select-none object-contain'} />
      </span>
    </span>
  );
}

export function AdminDashboardView({
  authUser,
  isAdmin,
  isDark = false,
  onToggleTheme,
  orders,
  coupons = STORE_COUPONS,
  reviews = [],
  storeSettings = DEFAULT_STORE_SETTINGS,
  siteContent = DEFAULT_SITE_CONTENT,
  authError = null,
  onSignInGoogle,
  onAdminPasswordLogin,
  onSignOut,
  onUpdateOrderStatus,
  onSaveCoupon,
  onDeleteCoupon,
  onDeleteReview,
  onSaveSettings,
  onSaveSiteContent,
  onUpdateCoupons,
  onBackHome,
}: AdminDashboardViewProps) {
  const [adminTab, setAdminTab] = useState<AdminWorkspaceTab>('overview');
  const [timeRange, setTimeRange] = useState<TimeRange>('all');
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  // Subtle fallback password login toggle
  const [showFallbackForm, setShowFallbackForm] = useState<boolean>(false);
  const [adminIdentifier, setAdminIdentifier] = useState<string>('');
  const [adminPassword, setAdminPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [adminLoginBusy, setAdminLoginBusy] = useState<boolean>(false);
  const [adminLoginError, setAdminLoginError] = useState<string | null>(null);

  // Orders Pipeline state — starts on "مطلوب شحنها أولاً" by default
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(() =>
    orders.some((o) => o.status === 'pending_review') ? 'pending_review' : 'all',
  );
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedOrderNumber, setSelectedOrderNumber] = useState<string>(
    orders[0]?.orderNumber ?? '',
  );
  const [noteDraft, setNoteDraft] = useState<string>(orders[0]?.adminNote ?? '');
  const [customerPhoneDraft, setCustomerPhoneDraft] = useState<string>(
    orders[0] ? resolveOrderCustomerPhone(orders[0]) : '',
  );
  const [savingStatus, setSavingStatus] = useState<boolean>(false);
  const [waSending, setWaSending] = useState<boolean>(false);
  const [copiedField, setCopiedField] = useState<'id' | 'code' | 'ref' | 'phone' | 'sender' | null>(null);
  const [zoomedReceiptUrl, setZoomedReceiptUrl] = useState<string | null>(null);
  const [completedCardPreviewUrl, setCompletedCardPreviewUrl] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  // Store Settings Draft Form State
  const [whatsappDraft, setWhatsappDraft] = useState<string>(storeSettings.whatsappNumber);
  const [instapayDraft, setInstapayDraft] = useState<string>(storeSettings.instapayAccount);
  const [instapayRecDraft, setInstapayRecDraft] = useState<string>(storeSettings.instapayRecipient);
  const [ewalletDraft, setEwalletDraft] = useState<string>(storeSettings.ewalletNumber);
  const [ewalletRecDraft, setEwalletRecDraft] = useState<string>(storeSettings.ewalletRecipient);
  const [settingsSaving, setSettingsSaving] = useState<boolean>(false);
  const [settingsFeedback, setSettingsFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [reviewFeedback, setReviewFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    setWhatsappDraft(storeSettings.whatsappNumber);
    setInstapayDraft(storeSettings.instapayAccount);
    setInstapayRecDraft(storeSettings.instapayRecipient);
    setEwalletDraft(storeSettings.ewalletNumber);
    setEwalletRecDraft(storeSettings.ewalletRecipient);
  }, [
    storeSettings.whatsappNumber,
    storeSettings.instapayAccount,
    storeSettings.instapayRecipient,
    storeSettings.ewalletNumber,
    storeSettings.ewalletRecipient,
  ]);

  useEffect(() => {
    return () => {
      if (completedCardPreviewUrl) URL.revokeObjectURL(completedCardPreviewUrl);
    };
  }, [completedCardPreviewUrl]);

  // Unified FIFO queue rank map for ALL uncompleted active orders (pending_review + processing)
  // so earliest buyer stays #1 الأول even after marking "جاري العمل" until completed!
  const queueRankMap = useMemo(() => {
    const map = new Map<string, number>();
    const activeSorted = orders
      .filter((o) => o.status === 'pending_review' || o.status === 'processing')
      .slice()
      .sort((a, b) => a.createdAtIso.localeCompare(b.createdAtIso));
    activeSorted.forEach((o, idx) => map.set(o.orderNumber, idx + 1));
    return map;
  }, [orders]);

  // "مطلوب شحنها أولاً" (pending_review tab) keeps BOTH pending_review AND processing orders in FIFO order
  // so an order stays right in your queue with "أنت شغال هنا" until you finish it with "تم الشحن"!
  const visibleOrders = useMemo(() => {
    const byQuery = filterOrders(orders, searchQuery);
    const filtered =
      statusFilter === 'all'
        ? byQuery
        : statusFilter === 'pending_review'
          ? byQuery.filter((o) => o.status === 'pending_review' || o.status === 'processing')
          : byQuery.filter((o) => o.status === statusFilter);
    if (statusFilter === 'pending_review' || statusFilter === 'processing') {
      return [...filtered].sort((a, b) => a.createdAtIso.localeCompare(b.createdAtIso));
    }
    return [...filtered].sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
  }, [orders, searchQuery, statusFilter]);

  const activeOrder =
    visibleOrders.find((o) => o.orderNumber === selectedOrderNumber) ?? visibleOrders[0] ?? null;

  useEffect(() => {
    if (activeOrder) {
      setNoteDraft(activeOrder.adminNote ?? '');
      setCustomerPhoneDraft(resolveOrderCustomerPhone(activeOrder));
    }
  }, [activeOrder?.orderNumber]);

  const rangedOrders = useMemo(() => {
    if (timeRange === 'all') return orders;
    const now = Date.now();
    const msMap: Record<Exclude<TimeRange, 'all'>, number> = {
      today: 24 * 60 * 60 * 1000,
      '7d': 7 * 24 * 60 * 60 * 1000,
      '30d': 30 * 24 * 60 * 60 * 1000,
    };
    const cutoff = now - msMap[timeRange];
    return orders.filter((o) => {
      const ts = Date.parse(o.createdAtIso);
      return Number.isNaN(ts) || ts >= cutoff;
    });
  }, [orders, timeRange]);

  const analytics = useMemo(() => {
    const allPending = orders.filter((o) => o.status === 'pending_review').length;
    const allProcessing = orders.filter((o) => o.status === 'processing').length;
    const allCompleted = orders.filter((o) => o.status === 'completed').length;
    const allRejected = orders.filter((o) => o.status === 'rejected').length;

    const validOrders = rangedOrders.filter((o) => o.status !== 'rejected');
    const completedList = rangedOrders.filter((o) => o.status === 'completed');
    const totalRevenue = validOrders.reduce((acc, o) => acc + o.totalEgp, 0);
    const totalUc = validOrders.reduce((acc, o) => acc + o.totalUc, 0);
    const avgOrderEgp = validOrders.length > 0 ? Math.round(totalRevenue / validOrders.length) : 0;
    const completionRate =
      rangedOrders.length > 0 ? Math.round((completedList.length / rangedOrders.length) * 100) : 0;

    const durationsMin = completedList
      .map((o) => {
        const start = Date.parse(o.createdAtIso);
        const end = Date.parse(o.updatedAtIso || o.createdAtIso);
        if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return null;
        return Math.max(1, Math.min(240, Math.round((end - start) / 60000)));
      })
      .filter((v): v is number => v !== null);
    const avgFulfillmentMin =
      durationsMin.length > 0
        ? Math.round(durationsMin.reduce((a, b) => a + b, 0) / durationsMin.length)
        : 0;

    const globalOrders = validOrders.filter((o) => o.gameId !== 'pubg-kr');
    const krOrders = validOrders.filter((o) => o.gameId === 'pubg-kr');
    const globalRevenue = globalOrders.reduce((acc, o) => acc + o.totalEgp, 0);
    const krRevenue = krOrders.reduce((acc, o) => acc + o.totalEgp, 0);
    const globalUc = globalOrders.reduce((acc, o) => acc + o.totalUc, 0);
    const krUc = krOrders.reduce((acc, o) => acc + o.totalUc, 0);

    const providerMap = new Map<string, { name: string; count: number; revenue: number }>();
    for (const o of validOrders) {
      const key = o.walletProvider?.trim() || (o.paymentMethod === 'instapay' ? 'InstaPay' : 'محفظة');
      const existing = providerMap.get(key);
      if (existing) {
        existing.count += 1;
        existing.revenue += o.totalEgp;
      } else {
        providerMap.set(key, { name: key, count: 1, revenue: o.totalEgp });
      }
    }
    const providerBreakdown = Array.from(providerMap.values())
      .map((p) => ({
        ...p,
        pct: totalRevenue > 0 ? Math.round((p.revenue / totalRevenue) * 100) : 0,
      }))
      .sort((a, b) => b.revenue - a.revenue);

    const pkgMap = new Map<string, { label: string; count: number; revenue: number; uc: number }>();
    for (const o of validOrders) {
      const label = o.itemsSummaryAr.split('(')[0]?.trim() || `${formatUc(o.totalUc)} UC`;
      const existing = pkgMap.get(label);
      if (existing) {
        existing.count += 1;
        existing.revenue += o.totalEgp;
        existing.uc += o.totalUc;
      } else {
        pkgMap.set(label, { label, count: 1, revenue: o.totalEgp, uc: o.totalUc });
      }
    }
    const topPackages = Array.from(pkgMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);
    const maxPkgRevenue = Math.max(1, ...topPackages.map((p) => p.revenue));

    const vipMap = new Map<
      string,
      { playerId: string; playerName: string; orders: number; totalEgp: number; totalUc: number }
    >();
    for (const o of validOrders) {
      const key = o.playerId || o.orderNumber;
      const ex = vipMap.get(key);
      if (ex) {
        ex.orders += 1;
        ex.totalEgp += o.totalEgp;
        ex.totalUc += o.totalUc;
      } else {
        vipMap.set(key, {
          playerId: o.playerId,
          playerName: o.playerName,
          orders: 1,
          totalEgp: o.totalEgp,
          totalUc: o.totalUc,
        });
      }
    }
    const topCustomers = Array.from(vipMap.values())
      .sort((a, b) => b.totalEgp - a.totalEgp)
      .slice(0, 4);

    const days: Array<{ key: string; labelAr: string; revenue: number; count: number }> = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const labelAr = d.toLocaleDateString('ar-EG', { weekday: 'short' });
      days.push({ key, labelAr, revenue: 0, count: 0 });
    }
    const dayMap = new Map(days.map((d) => [d.key, d]));
    for (const ord of orders.filter((o) => o.status !== 'rejected')) {
      const key = (ord.createdAtIso || '').slice(0, 10);
      const bucket = dayMap.get(key);
      if (bucket) {
        bucket.revenue += ord.totalEgp;
        bucket.count += 1;
      }
    }
    const maxDayRevenue = Math.max(1, ...days.map((d) => d.revenue));

    return {
      allPending,
      allProcessing,
      allCompleted,
      allRejected,
      rangedCount: rangedOrders.length,
      rangedCompleted: completedList.length,
      totalRevenue,
      totalUc,
      avgOrderEgp,
      completionRate,
      avgFulfillmentMin,
      games: [
        {
          id: 'pubg-global',
          titleAr: 'ببجي العالمية',
          ordersCount: globalOrders.length,
          revenueEgp: globalRevenue,
          totalUc: globalUc,
          color: '#B5141C',
        },
        {
          id: 'pubg-kr',
          titleAr: 'ببجي الكورية',
          ordersCount: krOrders.length,
          revenueEgp: krRevenue,
          totalUc: krUc,
          color: '#475061',
        },
      ],
      providerBreakdown,
      topPackages,
      maxPkgRevenue,
      topCustomers,
      days,
      maxDayRevenue,
    };
  }, [orders, rangedOrders]);

  const handleSelectOrder = (order: StoreOrder) => {
    setSelectedOrderNumber(order.orderNumber);
    setNoteDraft(order.adminNote ?? '');
    setCustomerPhoneDraft(resolveOrderCustomerPhone(order));
    setFeedback(null);
  };

  const handleJumpToOrder = (order: StoreOrder) => {
    handleSelectOrder(order);
    setStatusFilter(order.status);
    setSearchQuery('');
    setAdminTab('orders');
  };

  const handleAction = async (nextStatus: OrderStatus) => {
    if (!activeOrder) return;
    setSavingStatus(true);
    setFeedback(null);
    const defaultNote =
      noteDraft.trim() ||
      (nextStatus === 'completed'
        ? 'تم تأكيد التحويل وشحن الشدات بنجاح على حسابك.'
        : nextStatus === 'processing'
          ? 'تم استلام التحويل وجاري تنفيذ الشحن الآن.'
          : 'تعذر مطابقة إيصال التحويل، يرجى مراجعة البيانات.');

    try {
      await onUpdateOrderStatus(activeOrder.orderNumber, nextStatus, defaultNote);
      setNoteDraft(defaultNote);
      setFeedback({
        type: 'success',
        text: `تم تحديث ${activeOrder.orderNumber} إلى «${getAdminStatusLabel(nextStatus)}» وظهر للعميل فوراً.`,
      });
    } catch {
      setFeedback({
        type: 'error',
        text: 'تعذر حفظ التحديث — تأكد من اتصال الجلسة وأعد المحاولة.',
      });
    } finally {
      setSavingStatus(false);
    }
  };

  const handleCompleteAndSendWhatsApp = async (ensureCompleted: boolean) => {
    if (!activeOrder) return;
    const phone = customerPhoneDraft.trim();
    if (phone.replace(/\D/g, '').length < 10) {
      setFeedback({
        type: 'error',
        text: 'أدخل رقم واتساب العميل (11 رقماً) أولاً.',
      });
      return;
    }

    setWaSending(true);
    setFeedback(null);
    try {
      if (ensureCompleted && activeOrder.status !== 'completed') {
        const doneNote = noteDraft.trim() || 'تم تأكيد التحويل وشحن الشدات بنجاح على حسابك.';
        await onUpdateOrderStatus(activeOrder.orderNumber, 'completed', doneNote);
        setNoteDraft(doneNote);
      }

      const result = await sendCompletedReceiptToCustomer(activeOrder, phone);
      if (result.outcome === 'copied_and_opened') {
        setFeedback({
          type: 'success',
          text: 'تم نسخ بطاقة «تم الشحن بنجاح» وفتح واتساب العميل — اضغط Ctrl+V ثم إرسال.',
        });
      } else if (result.outcome === 'downloaded_and_opened') {
        setFeedback({
          type: 'success',
          text: 'تم حفظ بطاقة «تم الشحن بنجاح» وفتح واتساب العميل — أرفق الصورة وأرسلها.',
        });
      } else {
        setFeedback({
          type: 'error',
          text: 'تأكد من صحة رقم واتساب العميل وأعد المحاولة.',
        });
      }
    } catch {
      setFeedback({
        type: 'error',
        text: 'حدث خطأ أثناء تجهيز بطاقة الشحن — حاول مرة أخرى.',
      });
    } finally {
      setWaSending(false);
    }
  };

  const handlePreviewOrderCard = async () => {
    if (!activeOrder) return;
    // Preview strictly with the order's ACTUAL live status (never spoof "تم الشحن" before completion)
    const blob = await renderOrderReceiptCardBlob(activeOrder);
    if (!blob) return;
    if (completedCardPreviewUrl) URL.revokeObjectURL(completedCardPreviewUrl);
    setCompletedCardPreviewUrl(URL.createObjectURL(blob));
  };

  const handleDownloadOrderCard = async () => {
    if (!activeOrder) return;
    await shareOrDownloadReceiptCard(activeOrder);
  };

  const handleCopyValue = (field: 'id' | 'code' | 'ref' | 'phone' | 'sender', value: string) => {
    if (!value) return;
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedField(field);
    window.setTimeout(() => setCopiedField(null), 1500);
  };

  const handleExportCsv = () => {
    if (visibleOrders.length === 0) return;
    const headers = [
      'OrderNumber',
      'Date',
      'Status',
      'CustomerName',
      'CustomerPhone',
      'Game',
      'PlayerId',
      'PlayerName',
      'Items',
      'TotalUC',
      'TotalEGP',
      'PaymentProvider',
      'SenderAccount',
      'TransferRef',
      'AdminNote',
    ];
    const rows = visibleOrders.map((o) =>
      [
        o.orderNumber,
        o.createdAtIso,
        o.status,
        o.customerName ?? '',
        resolveOrderCustomerPhone(o),
        o.gameTitleAr,
        o.playerId,
        o.playerName,
        o.itemsSummaryAr,
        o.totalUc,
        o.totalEgp,
        o.walletProvider,
        o.senderAccount,
        o.transferRef,
        o.adminNote ?? '',
      ]
        .map(escapeCsvCell)
        .join(','),
    );
    const csv = `\uFEFF${headers.join(',')}\r\n${rows.join('\r\n')}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `redpower-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteReviewClick = async (reviewId: string) => {
    if (!onDeleteReview) return;
    setReviewFeedback(null);
    try {
      await onDeleteReview(reviewId);
      setReviewFeedback({ type: 'success', text: 'تم حذف التقييم بنجاح.' });
    } catch {
      setReviewFeedback({
        type: 'error',
        text: 'تعذر حذف التقييم — تأكد من صلاحية الأدمن.',
      });
    }
  };

  const handleSaveSettingsClick = async () => {
    if (!onSaveSettings) return;
    const cleanWa = whatsappDraft.replace(/\D/g, '').slice(0, 20);
    const cleanInsta = instapayDraft.trim();
    const cleanInstaRec = instapayRecDraft.trim();
    const cleanWallet = ewalletDraft.replace(/[^0-9+ ]/g, '').trim();
    const cleanWalletRec = ewalletRecDraft.trim();

    if (cleanInsta.length < 3 || cleanInstaRec.length < 2) {
      setSettingsFeedback({ type: 'error', text: 'أدخل عنوان إنستا باي واسم المستلم بشكل صحيح.' });
      return;
    }
    if (cleanWallet.length < 8 || cleanWalletRec.length < 2) {
      setSettingsFeedback({
        type: 'error',
        text: 'أدخل رقم المحفظة (8 أرقام على الأقل) واسم المستلم.',
      });
      return;
    }

    setSettingsSaving(true);
    setSettingsFeedback(null);
    try {
      await onSaveSettings({
        whatsappNumber: cleanWa,
        instapayAccount: cleanInsta,
        instapayRecipient: cleanInstaRec,
        ewalletNumber: cleanWallet,
        ewalletRecipient: cleanWalletRec,
      });
      setSettingsFeedback({
        type: 'success',
        text: 'تم حفظ إعدادات المتجر وتحديث أرقام الدفع والواتساب فوراً.',
      });
    } catch {
      setSettingsFeedback({
        type: 'error',
        text: 'تعذر حفظ الإعدادات — تأكد من تسجيل الدخول بحساب الأدمن.',
      });
    } finally {
      setSettingsSaving(false);
    }
  };

  const handleAdminFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAdminLoginError(null);
    if (!adminIdentifier.trim() || !adminPassword) {
      setAdminLoginError('أدخل البريد الإلكتروني أو اسم المستخدم وكلمة المرور.');
      return;
    }
    setAdminLoginBusy(true);
    try {
      await onAdminPasswordLogin(adminIdentifier.trim(), adminPassword);
      setAdminPassword('');
    } catch (err) {
      setAdminLoginError(
        err instanceof Error ? err.message : 'بيانات الدخول غير صحيحة — حاول مجدداً.',
      );
    } finally {
      setAdminLoginBusy(false);
    }
  };

  // ==================== CLEAN RED POWER UNIFIED SIGN-IN GATE ====================
  if (!isAdmin) {
    return (
      <div
        data-testid="admin-login-gate"
        className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#F3F5F8] px-4 py-10 text-[#14171F] dark:bg-[#0B0D12] dark:text-[#F2F4F8]"
      >
        <div aria-hidden="true" className="pointer-events-none fixed inset-0">
          <img
            src={siteContent.siteImages.heroBackdrop || PUBG_HERO_ERANGEL_ASSET}
            alt=""
            className="h-full w-full object-cover opacity-[0.12] grayscale-[35%] dark:opacity-[0.16]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#F3F5F8]/75 via-[#F3F5F8]/88 to-[#F3F5F8] dark:from-[#0B0D12]/72 dark:via-[#0B0D12]/88 dark:to-[#0B0D12]" />
        </div>

        <div className="rp-admin-surface relative z-10 w-full max-w-[410px] rounded-[24px] p-6 text-right sm:p-7">
          <div className="flex items-center justify-between border-b border-[#14171F]/8 pb-4 dark:border-white/10">
            <RedPowerRibbonLogo heightClass="h-4.5" />
            <div className="flex items-center gap-1.5">
              {onToggleTheme && (
                <button
                  type="button"
                  onClick={onToggleTheme}
                  aria-label="تبديل المظهر"
                  className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#14171F]/10 bg-[#F7F8FA] text-[#475061] dark:border-white/10 dark:bg-[#1B202D] dark:text-[#B4BCCB]"
                >
                  {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </button>
              )}
              <button
                type="button"
                onClick={onBackHome}
                className="tap-press inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-[#14171F]/10 bg-[#F7F8FA] px-3 text-xs font-bold text-[#14171F] dark:border-white/10 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
              >
                <Store className="h-3.5 w-3.5" />
                <span>المتجر</span>
              </button>
            </div>
          </div>

          <div className="mt-6">
            <div className="btn-crimson-gradient inline-flex h-11 w-11 items-center justify-center rounded-xl text-white">
              <Shield className="h-5 w-5" strokeWidth={2} />
            </div>
            <h1 className="font-display mt-4 text-lg font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
              لوحة إدارة Red Power
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-[#475061] dark:text-[#A8B0BE]">
              سجّل دخولك بحساب Google الخاص بك — سيتعرف النظام على صلاحية الإدارة تلقائياً من بريدك الإلكتروني الموثّق.
            </p>
          </div>

          {authUser && (
            <div
              role="status"
              className="mt-4 flex items-start gap-2 rounded-xl bg-[#14171F]/[0.06] px-3.5 py-2.5 text-xs font-semibold text-[#14171F] dark:bg-white/[0.08] dark:text-[#F2F4F8]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B5141C]" />
              <span>
                الحساب الحالي ({authUser.email}) مسجّل كعميل عادي — بدّل لحساب الليدر أو ارجع للمتجر.
              </span>
            </div>
          )}

          <div className="mt-6 space-y-3">
            <button
              type="button"
              onClick={() => void onSignInGoogle()}
              data-testid="admin-google-signin-btn"
              className="tap-press btn-crimson-gradient inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold text-white shadow-xs"
            >
              <LogIn className="h-4.5 w-4.5" strokeWidth={2.1} />
              <span>{authUser ? 'تبديل حساب Google' : 'تسجيل الدخول بحساب Google'}</span>
            </button>

            {authUser && (
              <button
                type="button"
                onClick={onBackHome}
                className="tap-press inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-4 text-xs font-bold text-[#14171F] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
              >
                <Store className="h-4 w-4" />
                <span>العودة للمتجر</span>
              </button>
            )}
          </div>

          <div className="mt-5 border-t border-[#14171F]/8 pt-4 dark:border-white/10">
            <button
              type="button"
              onClick={() => setShowFallbackForm((prev) => !prev)}
              className="w-full text-center text-[11px] font-semibold text-[#6C7689] hover:text-[#14171F] dark:text-[#848FA3] dark:hover:text-white"
            >
              {showFallbackForm ? 'إخفاء الدخول بالبريد وكلمة المرور' : 'دخول مشرف بالبريد وكلمة المرور'}
            </button>

            {showFallbackForm && (
              <form onSubmit={(e) => void handleAdminFormSubmit(e)} className="mt-4 space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#475061] dark:text-[#B4BCCB]">
                    البريد الإلكتروني أو اسم المستخدم
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    autoComplete="username"
                    value={adminIdentifier}
                    onChange={(e) => setAdminIdentifier(e.target.value)}
                    placeholder="أدخل البريد الإلكتروني أو اسم المستخدم"
                    data-testid="admin-username-input"
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3.5 text-left text-xs font-semibold text-[#14171F] focus-visible:border-[#8C0C10] focus-visible:outline-none dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#475061] dark:text-[#B4BCCB]">
                    كلمة المرور
                  </label>
                  <div className="relative mt-1">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      dir="ltr"
                      autoComplete="current-password"
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="••••••••"
                      data-testid="admin-password-input"
                      className="min-h-[42px] w-full rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] pr-3.5 pl-10 text-left text-xs font-semibold text-[#14171F] focus-visible:border-[#8C0C10] focus-visible:outline-none dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                      className="absolute top-1/2 left-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-[#6C7689]"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {(adminLoginError || authError) && (
                  <p
                    role="alert"
                    className="rounded-xl bg-[#8C0C10] px-3 py-2 text-xs font-semibold text-white"
                  >
                    {adminLoginError || authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={adminLoginBusy}
                  data-testid="admin-login-submit-btn"
                  className="tap-press inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#14171F] px-4 text-xs font-bold text-white disabled:opacity-60 dark:bg-[#F2F4F8] dark:text-[#14171F]"
                >
                  <span>{adminLoginBusy ? 'جاري التحقق...' : 'دخول'}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==================== NAVIGATION CONFIG ====================
  const navGroups: ReadonlyArray<{
    groupLabel: string;
    items: ReadonlyArray<{
      id: AdminWorkspaceTab;
      label: string;
      icon: typeof LayoutDashboard;
      badge?: number;
    }>;
  }> = [
    {
      groupLabel: 'العمليات والإحصائيات',
      items: [
        { id: 'overview', label: 'الإحصائيات والتحليلات', icon: LayoutDashboard },
        {
          id: 'orders',
          label: 'طلبات الشحن',
          icon: ClipboardList,
          badge: analytics.allPending > 0 ? analytics.allPending : undefined,
        },
      ],
    },
    {
      groupLabel: 'المتجر والحسابات',
      items: [
        { id: 'prices', label: 'الأسعار والباقات', icon: Coins },
        { id: 'accounts', label: 'الحسابات والعملاء', icon: Users },
        { id: 'coupons', label: 'الكوبونات والعروض', icon: Tag },
      ],
    },
    {
      groupLabel: 'استوديو الويب والإعدادات',
      items: [
        { id: 'studio', label: 'استوديو الويب الحي', icon: LayoutTemplate },
        { id: 'reviews', label: 'تقييمات العملاء', icon: MessageSquareText },
        { id: 'settings', label: 'الدفع والواتساب', icon: Settings2 },
      ],
    },
  ];

  const handleSelectNav = (tab: AdminWorkspaceTab) => {
    setAdminTab(tab);
    setMobileMenuOpen(false);
  };

  const renderSidebarContent = (compact: boolean) => (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="border-b border-[#14171F]/8 px-3.5 py-3.5 dark:border-white/10">
          {compact ? (
            <div className="flex flex-col items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSidebarCollapsed(false)}
                aria-label="توسيع القائمة"
                className="hidden h-8 w-8 items-center justify-center rounded-xl bg-[#F7F8FA] text-[#475061] transition-colors hover:text-[#14171F] lg:flex dark:bg-[#1B202D] dark:text-[#B4BCCB]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              {onToggleTheme && (
                <button
                  type="button"
                  onClick={onToggleTheme}
                  aria-label={isDark ? 'الوضع الفاتح' : 'الوضع الداكن'}
                  className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F7F8FA] text-[#475061] transition-colors hover:text-[#14171F] dark:bg-[#1B202D] dark:text-[#B4BCCB]"
                >
                  {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </button>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-between gap-1.5">
              {/* Right (RTL Start): Back / Collapse + Light-Dark toggle side by side */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSidebarCollapsed(true)}
                  aria-label="طي القائمة"
                  className="hidden h-8 w-8 items-center justify-center rounded-xl bg-[#F7F8FA] text-[#475061] transition-colors hover:text-[#14171F] lg:flex dark:bg-[#1B202D] dark:text-[#B4BCCB]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="إغلاق القائمة"
                  className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F7F8FA] text-[#475061] lg:hidden dark:bg-[#1B202D] dark:text-[#B4BCCB]"
                >
                  <X className="h-4 w-4" />
                </button>
                {onToggleTheme && (
                  <button
                    type="button"
                    onClick={onToggleTheme}
                    aria-label={isDark ? 'الوضع الفاتح' : 'الوضع الداكن'}
                    className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F7F8FA] text-[#475061] transition-colors hover:text-[#14171F] dark:bg-[#1B202D] dark:text-[#B4BCCB]"
                  >
                    {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                  </button>
                )}
              </div>

              {/* Left (RTL End): Red Power Brand */}
              <SidebarBrandMark heightClass="h-[22px]" />
            </div>
          )}
        </div>

        <nav aria-label="قائمة لوحة التحكم" className="mt-4 space-y-5 px-3">
          {navGroups.map((group) => (
            <div key={group.groupLabel}>
              {!compact && (
                <p className="mb-1.5 px-3 text-[10.5px] font-bold tracking-wide text-[#6C7689] dark:text-[#848FA3]">
                  {group.groupLabel}
                </p>
              )}
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = adminTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      title={compact ? item.label : undefined}
                      data-testid={`admin-tab-${item.id}`}
                      onClick={() => handleSelectNav(item.id)}
                      className={`tap-press group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-right text-[13px] font-bold transition-all ${
                        compact ? 'justify-center' : 'justify-between'
                      } ${
                        active
                          ? 'rp-red-glass-card text-white'
                          : 'text-[#475061] hover:bg-[#EAEDF2]/80 hover:text-[#14171F] dark:text-[#A8B0BE] dark:hover:bg-[#1B202D] dark:hover:text-white'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Icon
                          className={`h-[17px] w-[17px] shrink-0 ${
                            active
                              ? 'text-white'
                              : 'text-[#6C7689] group-hover:text-[#14171F] dark:text-[#848FA3] dark:group-hover:text-white'
                          }`}
                          strokeWidth={1.95}
                        />
                        {!compact && <span className="truncate">{item.label}</span>}
                      </span>
                      {!compact && item.badge !== undefined && (
                        <span
                          className={`tabular-nums rounded-md px-2 py-0.5 text-[10.5px] font-extrabold ${
                            active
                              ? 'bg-white/22 text-white'
                              : 'btn-crimson-gradient text-white'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      <div className="mt-5 border-t border-[#14171F]/8 p-3 dark:border-white/10">
        <div className={`flex gap-1.5 ${compact ? 'flex-col' : 'flex-row'}`}>
          <button
            type="button"
            onClick={onBackHome}
            title="العودة للمتجر"
            className="tap-press inline-flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#14171F]/10 bg-[#F7F8FA] px-2.5 text-xs font-bold text-[#14171F] transition-colors hover:bg-[#EAEDF2] dark:border-white/10 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
          >
            <Store className="h-3.5 w-3.5 shrink-0" />
            {!compact && <span>المتجر</span>}
          </button>
          <button
            type="button"
            onClick={() => void onSignOut()}
            title="تسجيل الخروج"
            data-testid="admin-logout-btn"
            className="tap-press inline-flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#14171F] px-2.5 text-xs font-bold text-white transition-opacity hover:opacity-90 dark:bg-white/12 dark:text-[#F2F4F8]"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" />
            {!compact && <span>خروج</span>}
          </button>
        </div>
      </div>
    </div>
  );

  const activeMeta = TAB_TITLES[adminTab];
  const activeOrderRank = activeOrder ? queueRankMap.get(activeOrder.orderNumber) : undefined;

  // ==================== RED POWER PUBG ATMOSPHERIC DASHBOARD SHELL ====================
  return (
    <div
      data-testid="admin-dashboard-view"
      className="relative flex min-h-screen overflow-x-clip bg-[#F3F5F8] text-[#14171F] dark:bg-[#0B0D12] dark:text-[#F2F4F8]"
    >
      {/* Subtle Transparent PUBG Backdrop Layer Across the Entire Dashboard */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <img
          src={siteContent.siteImages.heroBackdrop || PUBG_HERO_ERANGEL_ASSET}
          alt=""
          className="h-full w-full object-cover object-center opacity-[0.14] grayscale-[35%] dark:opacity-[0.2]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#F3F5F8]/78 via-[#F3F5F8]/86 to-[#EEF1F5]/94 dark:from-[#0B0D12]/74 dark:via-[#0B0D12]/86 dark:to-[#0A0C11]/95" />
      </div>

      {/* DESKTOP SIDEBAR (RTL Right) */}
      <aside
        data-testid="admin-sidebar"
        className={`rp-admin-surface sticky top-4 right-4 z-20 m-4 hidden h-[calc(100vh-2rem)] shrink-0 overflow-y-auto rounded-[22px] transition-[width] duration-200 lg:block ${
          sidebarCollapsed ? 'w-[76px]' : 'w-[252px]'
        }`}
      >
        {renderSidebarContent(sidebarCollapsed)}
      </aside>

      {/* MOBILE DRAWER */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            key="admin-mobile-drawer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 z-50 bg-[#0B0D12]/55 backdrop-blur-xs lg:hidden"
          >
            <motion.aside
              key="admin-mobile-drawer"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="rp-admin-surface fixed top-3 right-3 bottom-3 w-[272px] overflow-y-auto rounded-[22px]"
            >
              {renderSidebarContent(false)}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MAIN WORKSPACE */}
      <main className="relative z-10 min-w-0 flex-1 px-4 py-4 sm:px-6 lg:px-7">
        <div className="mx-auto max-w-[1360px] space-y-4">
          {/* Header Row — Centered Title + Top Search on Orders Tab */}
          {adminTab === 'orders' ? (
            <div className="grid grid-cols-1 items-center gap-3 md:grid-cols-12">
              {/* Right Edge: Mobile Menu + Top Search */}
              <div className="flex items-center gap-2 md:col-span-4">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="فتح القائمة الجانبية"
                  className="rp-admin-surface tap-press flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#14171F] lg:hidden dark:text-[#F2F4F8]"
                >
                  <Menu className="h-5 w-5" />
                </button>
                <div className="relative w-full max-w-[260px]">
                  <Search className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-[#6C7689]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="بحث بكود الطلب أو الـ ID..."
                    aria-label="بحث في الطلبات"
                    className="rp-admin-surface min-h-[38px] w-full rounded-xl pr-9 pl-3 text-xs font-semibold text-[#14171F] placeholder:text-[#6C7689] focus-visible:border-[#8C0C10] focus-visible:outline-none dark:text-[#F2F4F8]"
                  />
                </div>
              </div>

              {/* Center: Page Title & Priority Subtitle */}
              <div className="text-center md:col-span-4">
                <h1 className="font-display text-xl font-extrabold text-[#14171F] sm:text-2xl dark:text-[#F2F4F8]">
                  {activeMeta.title}
                </h1>
                <p className="mt-0.5 text-[11.5px] font-semibold text-[#6C7689] dark:text-[#848FA3]">
                  الأولوية بالوقت (الأول فالأول)
                </p>
              </div>

              {/* Left Edge: Export CSV */}
              <div className="flex items-center justify-end gap-2 md:col-span-4">
                <button
                  type="button"
                  onClick={handleExportCsv}
                  disabled={visibleOrders.length === 0}
                  data-testid="admin-export-csv-btn"
                  className="rp-admin-surface tap-press inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold text-[#14171F] disabled:opacity-45 dark:text-[#F2F4F8]"
                >
                  <Download className="h-3.5 w-3.5 text-[#B5141C]" />
                  <span>تصدير CSV</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 text-right">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="فتح القائمة الجانبية"
                  className="rp-admin-surface tap-press flex h-10 w-10 items-center justify-center rounded-xl text-[#14171F] lg:hidden dark:text-[#F2F4F8]"
                >
                  <Menu className="h-5 w-5" />
                </button>
                <div>
                  <h1 className="font-display text-lg font-extrabold text-[#14171F] sm:text-xl dark:text-[#F2F4F8]">
                    {activeMeta.title}
                  </h1>
                  <p className="mt-0.5 text-[11.5px] text-[#6C7689] dark:text-[#848FA3]">
                    {activeMeta.subtitle}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {adminTab === 'overview' && (
                  <div className="rp-admin-surface inline-flex rounded-xl p-0.5 text-xs font-bold">
                    {(
                      [
                        { id: 'today', label: 'اليوم' },
                        { id: '7d', label: '7 أيام' },
                        { id: '30d', label: '30 يوم' },
                        { id: 'all', label: 'الكل' },
                      ] as const
                    ).map((rng) => (
                      <button
                        key={rng.id}
                        type="button"
                        onClick={() => setTimeRange(rng.id)}
                        className={`rounded-lg px-2.5 py-1.5 transition-colors ${
                          timeRange === rng.id
                            ? 'bg-[#14171F] text-white dark:bg-[#F2F4F8] dark:text-[#14171F]'
                            : 'text-[#6C7689] hover:text-[#14171F] dark:text-[#848FA3]'
                        }`}
                      >
                        {rng.label}
                      </button>
                    ))}
                  </div>
                )}

                {analytics.allPending > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter('pending_review');
                      setAdminTab('orders');
                    }}
                    className="rp-red-glass-card tap-press inline-flex min-h-[38px] items-center gap-2 rounded-xl px-4 text-xs font-bold text-white"
                  >
                    <Flame className="h-3.5 w-3.5" />
                    <span>{analytics.allPending} طلب مطلوب شحنه أولاً</span>
                  </button>
                )}

                {adminTab === 'overview' && (
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    disabled={visibleOrders.length === 0}
                    data-testid="admin-export-csv-btn"
                    className="rp-admin-surface tap-press inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold text-[#14171F] disabled:opacity-45 dark:text-[#F2F4F8]"
                  >
                    <Download className="h-3.5 w-3.5 text-[#B5141C]" />
                    <span>تصدير CSV</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* ==================== TAB 0: OVERVIEW ANALYTICS ==================== */}
          {adminTab === 'overview' && (
            <div className="space-y-5">
              {/* 4 Clean KPI Cards (Solid Red for Urgent Queue, Clean Revenue Card, Zero Ugly Red Frames) */}
              <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {/* KPI 1: Revenue */}
                <div className="rp-admin-surface rounded-[20px] p-5 text-right">
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#14171F] text-white dark:bg-[#F2F4F8] dark:text-[#14171F]">
                      <TrendingUp className="h-4.5 w-4.5" strokeWidth={2} />
                    </span>
                    <span className="text-[11px] font-bold text-[#6C7689] dark:text-[#848FA3]">
                      الإيرادات المعتمدة
                    </span>
                  </div>
                  <p className="font-display tabular-nums mt-4 text-2xl font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                    {formatEgp(analytics.totalRevenue)}
                  </p>
                  <p className="mt-1 text-[11px] text-[#6C7689] dark:text-[#848FA3]">
                    متوسط الطلب: {formatEgp(analytics.avgOrderEgp)}
                  </p>
                </div>

                {/* KPI 2: Total UC */}
                <div className="rp-admin-surface rounded-[20px] p-5 text-right">
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#14171F]/[0.07] text-[#9A6E1B] dark:bg-white/10 dark:text-[#DFB962]">
                      <Coins className="h-4.5 w-4.5" strokeWidth={2} />
                    </span>
                    <span className="text-[11px] font-bold text-[#6C7689] dark:text-[#848FA3]">
                      إجمالي الشدات
                    </span>
                  </div>
                  <p className="font-display tabular-nums mt-4 text-2xl font-extrabold text-[#9A6E1B] dark:text-[#DFB962]">
                    {formatUc(analytics.totalUc)}{' '}
                    <span className="text-xs font-bold text-[#6C7689]">UC</span>
                  </p>
                  <p className="mt-1 text-[11px] text-[#6C7689] dark:text-[#848FA3]">
                    عبر {analytics.rangedCount} طلب في الفترة المختارة
                  </p>
                </div>

                {/* KPI 3: Urgent Queue — Rich Red Glass Card (NO ugly red outline frame) */}
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('pending_review');
                    setAdminTab('orders');
                  }}
                  className="rp-red-glass-card tap-press rounded-[20px] p-5 text-right text-white transition-transform hover:-translate-y-0.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/18 text-white backdrop-blur-sm">
                      <Flame className="h-4.5 w-4.5" strokeWidth={2} />
                    </span>
                    <span className="rounded-lg bg-white/16 px-2 py-0.5 text-[10.5px] font-bold text-white">
                      مطلوب شحنها أولاً
                    </span>
                  </div>
                  <p className="font-display tabular-nums mt-4 text-2xl font-extrabold text-white">
                    {analytics.allPending}
                  </p>
                  <p className="mt-1 text-[11px] text-white/80">
                    جاري العمل عليها حالياً: {analytics.allProcessing}
                  </p>
                </button>

                {/* KPI 4: Completion & Speed */}
                <div className="rp-admin-surface rounded-[20px] p-5 text-right">
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#14171F]/[0.07] text-[#14171F] dark:bg-white/10 dark:text-[#F2F4F8]">
                      <CheckCircle2 className="h-4.5 w-4.5" strokeWidth={2} />
                    </span>
                    <span className="text-[11px] font-bold text-[#6C7689] dark:text-[#848FA3]">
                      الإتمام وسرعة الشحن
                    </span>
                  </div>
                  <p className="font-display tabular-nums mt-4 text-2xl font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                    {analytics.completionRate}%
                  </p>
                  <p className="mt-1 text-[11px] text-[#6C7689] dark:text-[#848FA3]">
                    تم الشحن: {analytics.rangedCompleted}
                    {analytics.avgFulfillmentMin > 0
                      ? ` · متوسط ${analytics.avgFulfillmentMin} د`
                      : ` · مرفوض: ${analytics.allRejected}`}
                  </p>
                </div>
              </section>

              {/* Row 2: 7-Day Revenue Chart + Top Selling Packages */}
              <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <div className="rp-admin-surface rounded-[22px] p-5 text-right lg:col-span-7">
                  <div className="flex items-center justify-between border-b border-[#14171F]/8 pb-3 dark:border-white/10">
                    <div className="flex items-center gap-2">
                      <BarChart3 className="h-4 w-4 text-[#B5141C]" />
                      <h2 className="font-display text-sm font-bold text-[#14171F] dark:text-[#F2F4F8]">
                        حركة الإيرادات (آخر 7 أيام)
                      </h2>
                    </div>
                    <span className="text-[11px] font-semibold text-[#6C7689] dark:text-[#848FA3]">
                      مرّر على النقاط للتفاصيل
                    </span>
                  </div>
                  <RevenueAreaChart days={analytics.days} maxDayRevenue={analytics.maxDayRevenue} />
                </div>

                <div className="rp-admin-surface rounded-[22px] p-5 text-right lg:col-span-5">
                  <div className="flex items-center justify-between border-b border-[#14171F]/8 pb-3 dark:border-white/10">
                    <div className="flex items-center gap-2">
                      <Package className="h-4 w-4 text-[#B5141C]" />
                      <h2 className="font-display text-sm font-bold text-[#14171F] dark:text-[#F2F4F8]">
                        أكثر الباقات مبيعاً
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAdminTab('prices')}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#B5141C] hover:underline dark:text-[#F28489]"
                    >
                      <span>الأسعار</span>
                      <ArrowUpLeft className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {analytics.topPackages.length === 0 ? (
                    <p className="py-12 text-center text-xs text-[#6C7689] dark:text-[#848FA3]">
                      ستظهر هنا الباقات الأكثر طلباً فور تسجيل الطلبات.
                    </p>
                  ) : (
                    <div className="mt-4 space-y-3">
                      {analytics.topPackages.map((pkg) => {
                        const pct = Math.max(8, Math.round((pkg.revenue / analytics.maxPkgRevenue) * 100));
                        return (
                          <div key={pkg.label} className="space-y-1">
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="truncate font-bold text-[#14171F] dark:text-[#F2F4F8]">
                                {pkg.label}
                              </span>
                              <span className="font-mono-num shrink-0 font-bold text-[#14171F] dark:text-[#F2F4F8]">
                                {formatEgp(pkg.revenue)}{' '}
                                <span className="text-[#6C7689] dark:text-[#848FA3]">({pkg.count})</span>
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#14171F]/[0.07] dark:bg-white/10">
                              <div
                                className="btn-crimson-gradient h-full rounded-full"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </section>

              {/* Row 3: Game Split + Payment Methods + Top VIP Customers */}
              <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <div className="rp-admin-surface rounded-[22px] p-5 text-right lg:col-span-4">
                  <div className="flex items-center gap-2 border-b border-[#14171F]/8 pb-3 dark:border-white/10">
                    <PieChart className="h-4 w-4 text-[#B5141C]" />
                    <h2 className="font-display text-sm font-bold text-[#14171F] dark:text-[#F2F4F8]">
                      توزيع النسخ
                    </h2>
                  </div>

                  <div className="mt-4 flex flex-col items-center gap-4">
                    <GameRevenueDonut
                      totalRevenue={analytics.totalRevenue}
                      segments={analytics.games.map((g) => ({
                        id: g.id,
                        titleAr: g.titleAr,
                        value: g.revenueEgp,
                        color: g.color,
                      }))}
                    />
                    <div className="w-full space-y-2">
                      {analytics.games.map((g) => (
                        <div
                          key={g.id}
                          className="rp-admin-subcard flex items-center justify-between rounded-xl px-3 py-2 text-xs"
                        >
                          <div className="flex items-center gap-2">
                            <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: g.color }} />
                            <span className="font-bold text-[#14171F] dark:text-[#F2F4F8]">
                              {g.titleAr}
                            </span>
                          </div>
                          <span className="font-mono-num font-bold text-[#475061] dark:text-[#B4BCCB]">
                            {formatEgp(g.revenueEgp)} ({g.ordersCount})
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="rp-admin-surface rounded-[22px] p-5 text-right lg:col-span-4">
                  <div className="flex items-center gap-2 border-b border-[#14171F]/8 pb-3 dark:border-white/10">
                    <CreditCard className="h-4 w-4 text-[#B5141C]" />
                    <h2 className="font-display text-sm font-bold text-[#14171F] dark:text-[#F2F4F8]">
                      وسائل الدفع بالتفصيل
                    </h2>
                  </div>

                  {analytics.providerBreakdown.length === 0 ? (
                    <p className="py-12 text-center text-xs text-[#6C7689] dark:text-[#848FA3]">
                      لا توجد مدفوعات في هذه الفترة بعد.
                    </p>
                  ) : (
                    <div className="mt-4 space-y-3 text-xs">
                      {analytics.providerBreakdown.map((prov) => (
                        <div key={prov.name} className="rp-admin-subcard rounded-xl p-3">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-[#14171F] dark:text-[#F2F4F8]">
                              {prov.name}
                            </span>
                            <span className="font-mono-num font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                              {prov.pct}%
                            </span>
                          </div>
                          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#14171F]/[0.08] dark:bg-white/10">
                            <div
                              className="btn-crimson-gradient h-full rounded-full"
                              style={{ width: `${prov.pct}%` }}
                            />
                          </div>
                          <p className="mt-1.5 text-[11px] text-[#6C7689] dark:text-[#848FA3]">
                            {formatEgp(prov.revenue)} · {prov.count} طلب
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rp-admin-surface rounded-[22px] p-5 text-right lg:col-span-4">
                  <div className="flex items-center justify-between border-b border-[#14171F]/8 pb-3 dark:border-white/10">
                    <div className="flex items-center gap-2">
                      <Crown className="h-4 w-4 text-[#9A6E1B] dark:text-[#DFB962]" />
                      <h2 className="font-display text-sm font-bold text-[#14171F] dark:text-[#F2F4F8]">
                        أكثر العملاء شحناً
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAdminTab('accounts')}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#B5141C] hover:underline dark:text-[#F28489]"
                    >
                      <span>الكل</span>
                      <ArrowUpLeft className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {analytics.topCustomers.length === 0 ? (
                    <p className="py-12 text-center text-xs text-[#6C7689] dark:text-[#848FA3]">
                      سيظهر هنا كبار العملاء تلقائياً.
                    </p>
                  ) : (
                    <div className="mt-4 space-y-2.5 text-xs">
                      {analytics.topCustomers.map((vip) => (
                        <div
                          key={vip.playerId}
                          className="rp-admin-subcard flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-bold text-[#14171F] dark:text-[#F2F4F8]">
                              {vip.playerName}
                            </p>
                            <p className="text-[10.5px] text-[#6C7689] dark:text-[#848FA3]">
                              {vip.orders} طلب · {formatUc(vip.totalUc)} UC
                            </p>
                          </div>
                          <span className="font-mono-num shrink-0 font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                            {formatEgp(vip.totalEgp)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>

              {/* Row 4: Latest Orders Table (Clean Labels — Zero "قيد المراجعة 15 دقيقة") */}
              <section className="rp-admin-surface overflow-hidden rounded-[22px]">
                <div className="flex items-center justify-between border-b border-[#14171F]/8 px-5 py-4 dark:border-white/10">
                  <div className="flex items-center gap-2">
                    <ClipboardList className="h-4 w-4 text-[#B5141C]" />
                    <h2 className="font-display text-sm font-bold text-[#14171F] dark:text-[#F2F4F8]">
                      أحدث الطلبات الواردة
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAdminTab('orders')}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#B5141C] hover:underline dark:text-[#F28489]"
                  >
                    <span>فتح طلبات الشحن ({orders.length})</span>
                    <ArrowUpLeft className="h-3.5 w-3.5" />
                  </button>
                </div>

                {orders.length === 0 ? (
                  <div className="p-10 text-center text-xs font-medium text-[#6C7689] dark:text-[#848FA3]">
                    لا توجد طلبات شحن مسجّلة حتى الآن — بمجرد وصول أول طلب سيظهر هنا مباشرة.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-right text-xs">
                      <thead className="border-b border-[#14171F]/8 bg-[#F7F8FA]/80 text-[11px] font-bold text-[#6C7689] dark:border-white/10 dark:bg-[#1B202D]/80 dark:text-[#848FA3]">
                        <tr>
                          <th className="px-5 py-3">كود الطلب</th>
                          <th className="px-3 py-3">اللاعب والشدات</th>
                          <th className="px-3 py-3">المبلغ</th>
                          <th className="px-3 py-3">الحالة</th>
                          <th className="px-5 py-3 text-left">إجراء</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#14171F]/8 dark:divide-white/8">
                        {orders.slice(0, 6).map((ord) => (
                          <tr
                            key={ord.orderNumber}
                            className="transition-colors hover:bg-[#F7F8FA]/70 dark:hover:bg-[#1B202D]/60"
                          >
                            <td className="px-5 py-3">
                              <span dir="ltr" className="font-mono-num font-bold text-[#14171F] dark:text-[#F2F4F8]">
                                {ord.orderNumber}
                              </span>
                              <p className="text-[10px] text-[#6C7689] dark:text-[#848FA3]">
                                {formatShortTimeAr(ord.createdAtIso)}
                              </p>
                            </td>
                            <td className="px-3 py-3">
                              <div className="flex items-center gap-2.5">
                                <img
                                  src={getUcImageForAmount(ord.totalUc)}
                                  alt=""
                                  className="h-7 w-7 shrink-0 object-contain"
                                />
                                <div>
                                  <p className="font-bold text-[#14171F] dark:text-[#F2F4F8]">
                                    {ord.playerName}
                                  </p>
                                  <p className="text-[10.5px] text-[#6C7689] dark:text-[#848FA3]">
                                    {ord.gameTitleAr} · {formatUc(ord.totalUc)} UC
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-3 py-3">
                              <span className="font-mono-num whitespace-nowrap font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                                {formatEgp(ord.totalEgp)}
                              </span>
                            </td>
                            <td className="px-3 py-3">
                              <span
                                className={`inline-block rounded-lg px-2.5 py-0.5 text-[10.5px] font-bold ${getAdminStatusBadgeClass(ord.status)}`}
                              >
                                {getAdminStatusLabel(ord.status)}
                              </span>
                            </td>
                            <td className="px-5 py-3 text-left">
                              <button
                                type="button"
                                onClick={() => handleJumpToOrder(ord)}
                                className="tap-press rounded-lg bg-[#14171F] px-3 py-1.5 text-[11px] font-bold text-white hover:opacity-90 dark:bg-[#F2F4F8] dark:text-[#14171F]"
                              >
                                شحن
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* ==================== TAB 1: RED IPHONE GLASS STAGE CARDS + FIXED RECEIPT COCKPIT ==================== */}
          {adminTab === 'orders' && (
            <div className="space-y-3.5">
              {/* TOP STAGE CARDS — Genuine Red iPhone Frosted Glass Transition */}
              <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {(
                  [
                    {
                      id: 'pending_review',
                      title: 'مطلوب شحنها أولاً',
                      subtitle: 'الأول فالأول حتى إتمام الشحن',
                      count: analytics.allPending + analytics.allProcessing,
                      icon: Flame,
                    },
                    {
                      id: 'processing',
                      title: 'جاري العمل عليها',
                      subtitle: 'الطلبات التي تعمل عليها الآن',
                      count: analytics.allProcessing,
                      icon: Clock3,
                    },
                    {
                      id: 'completed',
                      title: 'تم الشحن',
                      subtitle: 'مكتملة وجاهزة لإيصال الواتساب',
                      count: analytics.allCompleted,
                      icon: CheckCircle2,
                    },
                    {
                      id: 'rejected',
                      title: 'المرفوضة',
                      subtitle: 'عمليات مرفوضة للمراجعة',
                      count: analytics.allRejected,
                      icon: XCircle,
                    },
                  ] as const
                ).map((stage) => {
                  const Icon = stage.icon;
                  const active = statusFilter === stage.id;
                  return (
                    <button
                      key={stage.id}
                      type="button"
                      data-testid={`admin-orders-stage-${stage.id}`}
                      onClick={() => setStatusFilter(stage.id)}
                      className={`tap-press relative flex items-center justify-between gap-2.5 overflow-hidden rounded-[20px] px-3.5 py-3.5 text-right transition-all duration-200 ${
                        active
                          ? 'rp-red-glass-card text-white'
                          : 'rp-glass-stage-idle text-[#14171F] hover:border-[#8C0C10]/30 dark:text-[#F2F4F8]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${
                            active
                              ? 'bg-white/18 text-white'
                              : 'bg-[#14171F]/[0.06] text-[#14171F] dark:bg-white/10 dark:text-[#F2F4F8]'
                          }`}
                        >
                          <Icon className="h-5 w-5" strokeWidth={2} />
                        </span>
                        <div className="min-w-0">
                          <p className="font-display truncate text-sm font-extrabold">
                            {stage.title}
                          </p>
                          <p
                            className={`mt-0.5 truncate text-[11px] ${
                              active ? 'text-white/80' : 'text-[#6C7689] dark:text-[#848FA3]'
                            }`}
                          >
                            {stage.subtitle}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`font-display tabular-nums shrink-0 rounded-xl px-2.5 py-1 text-base font-extrabold ${
                          active
                            ? 'bg-white/18 text-white'
                            : 'bg-[#14171F]/[0.06] text-[#14171F] dark:bg-white/10 dark:text-[#F2F4F8]'
                        }`}
                      >
                        {stage.count}
                      </span>
                    </button>
                  );
                })}
              </section>

              {/* FIXED VIEWPORT SPLIT COCKPIT: NO SECONDARY CLUTTER BAR — ONLY ORDERS LIST SCROLLS */}
              <section className="grid grid-cols-1 gap-4 lg:h-[calc(100vh-198px)] lg:min-h-[580px] lg:max-h-[780px] lg:grid-cols-12 lg:overflow-hidden">
                {/* RIGHT PANE (RTL Start): INDEPENDENTLY SCROLLABLE ORDER CARDS WITH ANGLED CORNER RIBBON */}
                <div className="rp-thin-scroll space-y-2.5 lg:col-span-5 lg:h-full lg:overflow-y-auto lg:pl-1.5">
                  {visibleOrders.length === 0 ? (
                    <div className="rp-admin-surface rounded-[20px] p-10 text-center text-xs font-semibold text-[#6C7689] dark:text-[#848FA3]">
                      لا توجد طلبات في هذا القسم حالياً.
                    </div>
                  ) : (
                    visibleOrders.map((order, idx) => {
                      const isSelected = activeOrder?.orderNumber === order.orderNumber;
                      const queueNum =
                        order.status === 'pending_review' || order.status === 'processing'
                          ? (queueRankMap.get(order.orderNumber) ?? idx + 1)
                          : idx + 1;
                      const isUrgentQueue =
                        order.status === 'pending_review' || order.status === 'processing';
                      const isWorkingNow = order.status === 'processing';
                      const ucImg = getUcImageForAmount(order.totalUc);
                      const payLogo = getPaymentLogoForOrder(order);
                      const cardArt = getOrderCardPubgArt(order.orderNumber, idx);

                      return (
                        <button
                          key={order.orderNumber}
                          type="button"
                          onClick={() => handleSelectOrder(order)}
                          data-testid={`admin-order-row-${order.orderNumber}`}
                          className={`tap-press relative flex w-full flex-col gap-3 overflow-hidden rounded-[18px] p-3.5 text-right transition-all ${
                            isSelected
                              ? 'rp-red-glass-card text-white'
                              : 'rp-admin-surface text-[#14171F] hover:border-[#8C0C10]/35 dark:text-[#F2F4F8]'
                          }`}
                        >
                          {/* Varied Transparent PUBG Art Slice Peeking Gently on the LEFT Side Only */}
                          <img
                            src={cardArt}
                            alt=""
                            aria-hidden="true"
                            style={{
                              maskImage:
                                'linear-gradient(to right, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.35) 55%, transparent 100%)',
                              WebkitMaskImage:
                                'linear-gradient(to right, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.35) 55%, transparent 100%)',
                            }}
                            className={`pointer-events-none absolute inset-y-0 left-0 h-full w-[56%] object-cover object-center ${
                              isSelected ? 'opacity-[0.22]' : 'opacity-[0.14] dark:opacity-[0.22]'
                            }`}
                          />

                          {/* Rejected + selected: white "BANNED" rubber stamp over the row */}
                          {isSelected && order.status === 'rejected' && (
                            <img
                              src={bannedStampWhite}
                              alt=""
                              aria-hidden="true"
                              data-testid={`admin-order-banned-stamp-${order.orderNumber}`}
                              className="pointer-events-none absolute top-1/2 left-1/2 z-20 w-[168px] max-w-[46%] -translate-x-1/2 -translate-y-1/2 -rotate-6 opacity-90 drop-shadow-[0_3px_8px_rgba(0,0,0,0.25)] select-none"
                            />
                          )}

                          {/* Top-Right Angled Slanted Corner Ribbon for Queue Rank (#1 الأول) */}
                          <span
                            style={{
                              clipPath: 'polygon(0 0, 100% 0, 100% 100%, 16px 100%)',
                            }}
                            className={`absolute top-0 right-0 z-10 inline-flex items-center gap-1.5 py-1 pr-3 pl-5 text-[11px] font-extrabold ${
                              isSelected
                                ? 'bg-white/22 text-white'
                                : isUrgentQueue
                                  ? 'btn-crimson-gradient text-white'
                                  : 'bg-[#14171F] text-white dark:bg-[#F2F4F8] dark:text-[#14171F]'
                            }`}
                          >
                            <span dir="ltr" className="font-mono-num">
                              #{queueNum}
                            </span>
                            <span>{getArabicOrdinalLabel(queueNum)}</span>
                          </span>

                          {/* Row 1: Right = Slanted Ribbon "أنت شغال هنا" (when processing) | CENTER = Order Number | Left = Time */}
                          <div className="relative z-10 grid grid-cols-3 items-center gap-1 pt-0.5">
                            <div className="flex items-center justify-start pt-5">
                              {isWorkingNow ? (
                                <span
                                  className={`rp-logo-ribbon inline-flex items-center px-3.5 py-0.5 text-[10px] font-extrabold ${
                                    isSelected
                                      ? 'bg-white text-[#8C0C10]'
                                      : 'bg-[#14171F] text-white dark:bg-[#F2F4F8] dark:text-[#14171F]'
                                  }`}
                                >
                                  أنت شغال هنا
                                </span>
                              ) : (
                                <span
                                  className={`text-[10px] font-bold ${
                                    isSelected
                                      ? 'text-white/85'
                                      : order.status === 'completed'
                                        ? 'text-[#15803D] dark:text-[#4ADE80]'
                                        : 'text-[#6C7689] dark:text-[#848FA3]'
                                  }`}
                                >
                                  {getAdminStatusLabel(order.status)}
                                </span>
                              )}
                            </div>

                            <div className="text-center">
                              <span
                                dir="ltr"
                                className={`font-mono-num text-[13px] font-black tracking-wide ${
                                  isSelected ? 'text-white' : 'text-[#14171F] dark:text-[#F2F4F8]'
                                }`}
                              >
                                {order.orderNumber}
                              </span>
                            </div>

                            <div className="text-left">
                              <span
                                className={`font-mono-num text-[11px] font-bold ${
                                  isSelected ? 'text-white/85' : 'text-[#6C7689] dark:text-[#848FA3]'
                                }`}
                              >
                                {formatShortTimeAr(order.createdAtIso)}
                              </span>
                            </div>
                          </div>

                          {/* Row 2: RIGHT = UC | CENTER = Price (Right) + Payment Logo (Left) | LEFT = Player + PUBG Icon */}
                          <div
                            className={`relative z-10 grid grid-cols-12 items-center gap-2 border-t pt-2.5 ${
                              isSelected
                                ? 'border-white/16'
                                : 'border-[#14171F]/8 dark:border-white/10'
                            }`}
                          >
                            {/* RIGHT (col-span-3): UC Image + UC Amount */}
                            <div className="col-span-3 flex min-w-0 items-center gap-1.5">
                              <img
                                src={ucImg}
                                alt="UC"
                                className="h-8 w-8 shrink-0 object-contain drop-shadow-xs"
                              />
                              <p
                                dir="ltr"
                                className={`font-mono-num truncate text-right text-xs font-black ${
                                  isSelected
                                    ? 'text-[#F5D27A]'
                                    : 'text-[#9A6E1B] dark:text-[#DFB962]'
                                }`}
                              >
                                {formatUc(order.totalUc)} UC
                              </p>
                            </div>

                            {/* CENTER (col-span-4): Price on Right + Payment Method Logo on Left Together in Center */}
                            <div className="col-span-4 flex items-center justify-center gap-1.5">
                              <span
                                className={`font-display tabular-nums whitespace-nowrap text-xs font-black ${
                                  isSelected ? 'text-white' : 'text-[#14171F] dark:text-[#F2F4F8]'
                                }`}
                              >
                                {formatEgp(order.totalEgp)}
                              </span>
                              <span className="flex h-5 w-10 shrink-0 items-center justify-center rounded-md bg-white px-1 py-0.5 shadow-2xs">
                                <img
                                  src={payLogo}
                                  alt={order.walletProvider}
                                  className="max-h-full max-w-full object-contain"
                                />
                              </span>
                            </div>

                            {/* LEFT (col-span-5): Player Name + ID + PUBG Icon on Far Left */}
                            <div className="col-span-5 flex min-w-0 items-center justify-end gap-2 text-left">
                              <div className="min-w-0">
                                <p className="truncate text-xs font-extrabold">
                                  {order.playerName}
                                </p>
                                <p
                                  dir="ltr"
                                  className={`font-mono-num mt-0.5 truncate text-[10.5px] font-semibold ${
                                    isSelected ? 'text-white/80' : 'text-[#6C7689] dark:text-[#848FA3]'
                                  }`}
                                >
                                  {order.playerId}
                                </p>
                              </div>
                              <img
                                src={PUBG_GAME_ICON_ASSET}
                                alt="PUBG Mobile"
                                className="h-9 w-9 shrink-0 rounded-xl border border-white/20 object-cover shadow-xs"
                              />
                            </div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>

                {/* LEFT PANE (RTL End): BALANCED FULL-HEIGHT FIXED INSPECTOR — ZERO WASTED SPACE */}
                <div className="lg:col-span-7 lg:h-full">
                  {activeOrder ? (
                    <div className="rp-admin-surface relative flex h-full flex-col overflow-hidden rounded-[22px] text-right">
                      {/* Header Strip: RIGHT = Solid Slanted Status + Rank (Zero Blinking Dot!) | CENTER = Game + Date + Price | FAR LEFT = Code + Copy */}
                      <div className="grid shrink-0 grid-cols-1 items-center gap-2 border-b border-[#14171F]/8 px-4 py-3 sm:grid-cols-12 dark:border-white/10">
                        {/* Right: Solid Status Ribbon & Queue Rank */}
                        <div className="flex flex-wrap items-center gap-2 sm:col-span-4">
                          <span
                            data-testid="admin-active-order-status"
                            className={`inline-flex items-center px-3 py-1 text-[11px] font-extrabold ${
                              activeOrder.status === 'processing'
                                ? 'rp-logo-ribbon btn-crimson-gradient px-4 text-white'
                                : `rounded-lg ${getAdminStatusBadgeClass(activeOrder.status)}`
                            }`}
                          >
                            {getAdminStatusLabel(activeOrder.status)}
                          </span>

                          {activeOrderRank !== undefined && (
                            <span className="rounded-md bg-[#14171F]/[0.07] px-2 py-0.5 text-[10.5px] font-extrabold text-[#14171F] dark:bg-white/10 dark:text-[#F2F4F8]">
                              <span dir="ltr" className="font-mono-num">
                                #{activeOrderRank}
                              </span>{' '}
                              {getArabicOrdinalLabel(activeOrderRank)}
                            </span>
                          )}
                        </div>

                        {/* Center: Game Edition · Date · Price */}
                        <div className="text-center sm:col-span-4">
                          <p className="font-display text-xs font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                            {activeOrder.gameTitleAr}
                            <span className="mx-1.5 text-[#6C7689]">·</span>
                            <span className="text-[#8C0C10] dark:text-[#F28489]">
                              {formatEgp(activeOrder.totalEgp)}
                            </span>
                          </p>
                          <p className="mt-0.5 text-[10.5px] font-semibold text-[#6C7689] dark:text-[#848FA3]">
                            {formatShortDateTimeAr(activeOrder.createdAtIso)}
                          </p>
                        </div>

                        {/* Far Left: Order Code + Copy Button */}
                        <div className="flex items-center justify-end gap-1.5 sm:col-span-4">
                          <button
                            type="button"
                            onClick={() => handleCopyValue('code', activeOrder.orderNumber)}
                            className="tap-press inline-flex items-center gap-1 rounded-lg bg-[#14171F]/[0.07] px-2.5 py-1 text-[11px] font-bold text-[#14171F] hover:bg-[#14171F] hover:text-white dark:bg-white/10 dark:text-[#F2F4F8]"
                          >
                            {copiedField === 'code' ? <Check className="h-3 w-3 text-[#B5141C]" /> : <Copy className="h-3 w-3" />}
                            <span>{copiedField === 'code' ? 'نُسخ' : 'نسخ'}</span>
                          </button>
                          <h2 dir="ltr" className="font-mono-num text-sm font-black text-[#14171F] dark:text-[#F2F4F8]">
                            {activeOrder.orderNumber}
                          </h2>
                        </div>
                      </div>

                      {/* BALANCED FULL-HEIGHT 2-COLUMN BODY — RECEIPT IMAGE NEVER CLIPS BUTTONS! */}
                      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 p-4 md:grid-cols-12">
                        {/* Column A (md:col-span-7): Scroll-safe Details + Comments + WhatsApp */}
                        <div className="rp-thin-scroll flex min-h-0 flex-col justify-between gap-3 md:col-span-7 md:overflow-y-auto md:pl-1">
                          {/* 1. Spacious Player & UC Section (Open Clean Design — Price Centered) */}
                          <div className="grid grid-cols-12 items-center gap-2.5 rounded-2xl border border-[#14171F]/8 p-3.5 dark:border-white/10">
                            {/* RIGHT (col-span-4): Large UC Image + UC Amount */}
                            <div className="col-span-4 flex items-center gap-2.5">
                              <img
                                src={getUcImageForAmount(activeOrder.totalUc)}
                                alt={`${activeOrder.totalUc} UC`}
                                className="h-14 w-14 shrink-0 object-contain drop-shadow"
                              />
                              <div className="min-w-0">
                                <p className="text-[10.5px] font-bold text-[#6C7689] dark:text-[#848FA3]">
                                  الشدات
                                </p>
                                <p dir="ltr" className="font-mono-num text-right text-base font-black text-[#9A6E1B] dark:text-[#DFB962]">
                                  {formatUc(activeOrder.totalUc)} UC
                                </p>
                              </div>
                            </div>

                            {/* CENTER (col-span-3): Big Centered Price */}
                            <div className="col-span-3 border-x border-[#14171F]/8 px-2 text-center dark:border-white/10">
                              <p className="text-[10.5px] font-bold text-[#6C7689] dark:text-[#848FA3]">
                                المبلغ
                              </p>
                              <p className="font-display tabular-nums mt-0.5 text-base font-black text-[#14171F] dark:text-[#F2F4F8]">
                                {formatEgp(activeOrder.totalEgp)}
                              </p>
                            </div>

                            {/* LEFT (col-span-5): Player Name + ID + Copy + PUBG Icon */}
                            <div className="col-span-5 flex min-w-0 items-center justify-end gap-2.5 text-left">
                              <div className="min-w-0">
                                <p className="truncate text-sm font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                                  {activeOrder.playerName}
                                </p>
                                <p dir="ltr" className="font-mono-num mt-0.5 truncate text-xs font-bold text-[#475061] dark:text-[#B4BCCB]">
                                  {activeOrder.playerId}
                                </p>
                                <button
                                  type="button"
                                  onClick={() => handleCopyValue('id', activeOrder.playerId)}
                                  className="tap-press mt-1 inline-flex items-center gap-1 rounded-md bg-[#14171F] px-2.5 py-0.5 text-[10.5px] font-bold text-white dark:bg-[#F2F4F8] dark:text-[#14171F]"
                                >
                                  {copiedField === 'id' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                                  <span>{copiedField === 'id' ? 'نُسخ ID' : 'نسخ ID'}</span>
                                </button>
                              </div>
                              <img
                                src={PUBG_GAME_ICON_ASSET}
                                alt="PUBG Mobile"
                                className="h-14 w-14 shrink-0 rounded-xl border border-[#14171F]/10 object-cover shadow-xs dark:border-white/12"
                              />
                            </div>
                          </div>

                          {/* 2. Spacious Payment Details Card with Copy on Both Account & Ref */}
                          <div className="rounded-2xl border border-[#14171F]/8 p-3.5 dark:border-white/10">
                            <div className="flex items-center justify-between gap-2 border-b border-[#14171F]/8 pb-2.5 dark:border-white/10">
                              <div className="flex items-center gap-2.5">
                                <span className="flex h-8 w-16 items-center justify-center rounded-lg bg-white px-2 py-1 shadow-2xs">
                                  <img
                                    src={getPaymentLogoForOrder(activeOrder)}
                                    alt={activeOrder.walletProvider}
                                    className="max-h-full max-w-full object-contain"
                                  />
                                </span>
                                <div>
                                  <p className="text-xs font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                                    {activeOrder.walletProvider}
                                  </p>
                                  <p className="text-[10.5px] font-semibold text-[#6C7689] dark:text-[#848FA3]">
                                    {activeOrder.paymentMethod === 'instapay'
                                      ? 'تحويل فوري إنستا باي'
                                      : 'محفظة إلكترونية'}
                                  </p>
                                </div>
                              </div>
                              <span className="truncate rounded-lg bg-[#14171F]/[0.05] px-2.5 py-1 text-[11px] font-bold text-[#475061] dark:bg-white/[0.06] dark:text-[#B4BCCB]">
                                {activeOrder.itemsSummaryAr}
                              </span>
                            </div>

                            <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                              <div className="min-w-0 rounded-xl border border-[#14171F]/8 px-3 py-2 dark:border-white/10">
                                <p className="text-[10.5px] font-semibold text-[#6C7689] dark:text-[#848FA3]">
                                  الحساب المحوّل منه
                                </p>
                                <div className="mt-1 flex items-center justify-between gap-1.5">
                                  <span dir="ltr" className="font-mono-num truncate text-xs font-bold text-[#14171F] dark:text-[#F2F4F8]">
                                    {activeOrder.senderAccount}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleCopyValue('sender', activeOrder.senderAccount)}
                                    aria-label="نسخ الحساب المحوّل منه"
                                    className="shrink-0 text-[#475061] hover:text-[#B5141C] dark:text-[#B4BCCB]"
                                  >
                                    {copiedField === 'sender' ? <Check className="h-3.5 w-3.5 text-[#B5141C]" /> : <Copy className="h-3.5 w-3.5" />}
                                  </button>
                                </div>
                              </div>

                              <div className="min-w-0 rounded-xl border border-[#14171F]/8 px-3 py-2 dark:border-white/10">
                                <p className="text-[10.5px] font-semibold text-[#6C7689] dark:text-[#848FA3]">
                                  رقم المرجع
                                </p>
                                <div className="mt-1 flex items-center justify-between gap-1.5">
                                  <span dir="ltr" className="font-mono-num truncate text-xs font-bold text-[#14171F] dark:text-[#F2F4F8]">
                                    {activeOrder.transferRef}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleCopyValue('ref', activeOrder.transferRef)}
                                    aria-label="نسخ رقم المرجع"
                                    className="shrink-0 text-[#475061] hover:text-[#B5141C] dark:text-[#B4BCCB]"
                                  >
                                    {copiedField === 'ref' ? <Check className="h-3.5 w-3.5 text-[#B5141C]" /> : <Copy className="h-3.5 w-3.5" />}
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* 3. Comfortable Comments / Admin Notes Section */}
                          <div className="space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <span className="text-[11px] font-bold text-[#6C7689] dark:text-[#848FA3]">
                                التعليق للعميل على الموقع
                              </span>
                              <div className="flex flex-wrap gap-1">
                                {QUICK_ADMIN_NOTES.map((note) => (
                                  <button
                                    key={note}
                                    type="button"
                                    onClick={() => setNoteDraft(note)}
                                    className="rounded-lg border border-[#14171F]/10 bg-white/80 px-2 py-0.5 text-[10.5px] font-semibold text-[#475061] hover:border-[#8C0C10]/40 hover:text-[#14171F] dark:border-white/10 dark:bg-[#1B202D] dark:text-[#B4BCCB]"
                                  >
                                    {note}
                                  </button>
                                ))}
                              </div>
                            </div>
                            <textarea
                              rows={2}
                              value={noteDraft}
                              onChange={(e) => setNoteDraft(e.target.value)}
                              placeholder="اكتب ملاحظة تظهر للعميل في صفحة متابعة الطلب..."
                              className="w-full resize-none rounded-xl border border-[#14171F]/12 bg-white/85 px-3 py-2 text-xs font-medium text-[#14171F] placeholder:text-[#6C7689] focus-visible:border-[#8C0C10] focus-visible:outline-none dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                            />
                          </div>

                          {/* 4. Customer WhatsApp & Receipt Card Section */}
                          <div className="space-y-2">
                            {feedback && (
                              <p
                                role={feedback.type === 'error' ? 'alert' : 'status'}
                                className={`rounded-xl px-3 py-2 text-[11.5px] font-bold ${
                                  feedback.type === 'success'
                                    ? 'bg-[#14171F] text-white dark:bg-[#F2F4F8] dark:text-[#14171F]'
                                    : 'btn-crimson-gradient text-white'
                                }`}
                              >
                                {feedback.text}
                              </p>
                            )}

                            <div className="rounded-2xl border border-[#14171F]/8 p-3 dark:border-white/10">
                              <div className="mb-2 flex items-center justify-between gap-2">
                                <span className="text-[11px] font-bold text-[#6C7689] dark:text-[#848FA3]">
                                  رقم واتساب العميل وإيصال الطلب
                                </span>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => void handlePreviewOrderCard()}
                                    className="tap-press inline-flex items-center gap-1 rounded-lg border border-[#14171F]/12 bg-white px-2.5 py-1 text-[11px] font-bold text-[#14171F] dark:border-white/12 dark:bg-[#141822] dark:text-[#F2F4F8]"
                                  >
                                    <Eye className="h-3.5 w-3.5" />
                                    <span>معاينة</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void handleDownloadOrderCard()}
                                    className="tap-press inline-flex items-center gap-1 rounded-lg border border-[#14171F]/12 bg-white px-2.5 py-1 text-[11px] font-bold text-[#14171F] dark:border-white/12 dark:bg-[#141822] dark:text-[#F2F4F8]"
                                  >
                                    <Download className="h-3.5 w-3.5" />
                                    <span>تحميل</span>
                                  </button>
                                </div>
                              </div>

                              <div className="flex items-center gap-2">
                                <div className="relative min-w-0 flex-1">
                                  <Phone className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-[#6C7689]" />
                                  <input
                                    type="tel"
                                    dir="rtl"
                                    value={customerPhoneDraft}
                                    onChange={(e) =>
                                      setCustomerPhoneDraft(
                                        e.target.value.replace(/[^0-9+ ]/g, '').slice(0, 24),
                                      )
                                    }
                                    placeholder="أدخل رقم واتساب العميل (010...)"
                                    data-testid="admin-customer-phone-input"
                                    className="font-display min-h-[42px] w-full rounded-xl border border-[#14171F]/12 bg-white pr-9 pl-3 text-right text-sm font-bold tracking-wide text-[#14171F] placeholder:font-sans placeholder:text-xs placeholder:font-medium placeholder:text-[#6C7689] focus-visible:border-[#8C0C10] focus-visible:outline-none dark:border-white/12 dark:bg-[#141822] dark:text-[#F2F4F8]"
                                  />
                                </div>

                                <button
                                  type="button"
                                  disabled={waSending || savingStatus}
                                  onClick={() => void handleCompleteAndSendWhatsApp(true)}
                                  data-testid="admin-send-whatsapp-receipt-btn"
                                  title="إرسال بطاقة تم الشحن على واتساب العميل"
                                  className="tap-press inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl bg-[#14171F] px-4 text-xs font-bold text-white disabled:opacity-55 dark:bg-[#F2F4F8] dark:text-[#14171F]"
                                >
                                  <MessageCircle className="h-4 w-4 shrink-0" />
                                  <span>{waSending ? 'جاري...' : 'إرسال واتساب'}</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Column B (md:col-span-5): FULL-HEIGHT RECEIPT IMAGE REACHING RIGHT DOWN TO "جاري العمل" + NEVER PUSHES BUTTONS */}
                        <div className="flex min-h-0 flex-col gap-2.5 md:col-span-5 md:h-full">
                          {/* flex-1 min-h-0 fills the entire height right above the buttons, while absolute img guarantees zero overflow */}
                          <div className="flex min-h-[260px] flex-1 flex-col overflow-hidden rounded-2xl border border-[#14171F]/10 bg-[#F4F6F9] p-2.5 md:min-h-0 dark:border-white/10 dark:bg-[#11151E]">
                            <div className="mb-1.5 flex shrink-0 items-center justify-between px-1 text-[11px] font-bold text-[#475061] dark:text-white/85">
                              <span>صورة إيصال التحويل</span>
                              {activeOrder.receiptPreviewUrl && (
                                <button
                                  type="button"
                                  onClick={() => setZoomedReceiptUrl(activeOrder.receiptPreviewUrl ?? null)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#14171F]/12 bg-white px-2.5 py-1 text-[10.5px] font-bold text-[#14171F] hover:bg-[#EAEDF2] dark:border-white/12 dark:bg-white/14 dark:text-white"
                                >
                                  <Maximize2 className="h-3 w-3" />
                                  <span>تكبير</span>
                                </button>
                              )}
                            </div>

                            <div className="relative min-h-0 flex-1 overflow-hidden rounded-xl border border-[#14171F]/8 bg-white dark:border-white/8 dark:bg-black/35">
                              {activeOrder.receiptPreviewUrl ? (
                                <img
                                  src={activeOrder.receiptPreviewUrl}
                                  alt="صورة إيصال التحويل"
                                  onClick={() => setZoomedReceiptUrl(activeOrder.receiptPreviewUrl ?? null)}
                                  className="absolute inset-1.5 h-[calc(100%-12px)] w-[calc(100%-12px)] cursor-zoom-in rounded-lg object-contain"
                                />
                              ) : (
                                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center text-xs text-[#6C7689] dark:text-white/60">
                                  <FileImage className="h-7 w-7" />
                                  <span>{activeOrder.receiptName || 'لا توجد صورة إيصال'}</span>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Rejected order: red "BANNED" stamp replaces the 3 action buttons */}
                          {activeOrder.status === 'rejected' ? (
                            <div
                              data-testid="admin-rejected-banned-panel"
                              className="flex shrink-0 flex-col items-center rounded-2xl border border-[#B5141C]/25 bg-[#B5141C]/[0.05] px-3 py-3 text-center dark:border-[#F28489]/25 dark:bg-[#F28489]/[0.07]"
                            >
                              <img
                                src={bannedStampRed}
                                alt="BANNED — طلب محظور"
                                className="w-[172px] max-w-full -rotate-3 opacity-95 drop-shadow-[0_5px_12px_rgba(181,20,28,0.22)] dark:brightness-125 dark:saturate-110"
                              />
                              <p className="mt-1 text-[11.5px] font-extrabold text-[#8C0C10] dark:text-[#F28489]">
                                الطلب محظور
                              </p>
                              <p className="mt-0.5 text-[10.5px] leading-relaxed font-semibold text-[#6C7689] dark:text-[#B4BCCB]">
                                لا يمكن تنفيذ الشحن أو تغيير الحالة لهذا الطلب.
                              </p>
                              <button
                                type="button"
                                disabled={savingStatus}
                                onClick={() => void handleAction('processing')}
                                data-testid="admin-reopen-rejected-btn"
                                className="tap-press mt-2 inline-flex items-center gap-1.5 rounded-lg border border-[#B5141C]/25 bg-white/85 px-3 py-1.5 text-[10.5px] font-bold text-[#8C0C10] transition-colors hover:bg-[#B5141C] hover:text-white disabled:opacity-55 dark:border-[#F28489]/30 dark:bg-white/[0.06] dark:text-[#F28489] dark:hover:bg-[#F28489] dark:hover:text-[#14171F]"
                              >
                                <RotateCcw className="h-3 w-3 shrink-0" />
                                <span>إعادة فتح الطلب</span>
                              </button>
                            </div>
                          ) : (
                            /* 3 Action Buttons Directly Underneath Receipt Image: 1. جاري العمل (Red Moving Glass) -> 2. تم الشحن (Clean Green) -> 3. رفض */
                            <div className="flex shrink-0 flex-col gap-1.5">
                              <button
                                type="button"
                                disabled={savingStatus}
                                onClick={() => void handleAction('processing')}
                                data-testid="admin-mark-processing-btn"
                                className="rp-red-glass-moving tap-press inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl px-3 text-xs font-extrabold text-white disabled:opacity-55"
                              >
                                <Clock3 className="h-4 w-4 shrink-0" />
                                <span>جاري العمل</span>
                              </button>

                              <button
                                type="button"
                                disabled={savingStatus}
                                onClick={() => void handleAction('completed')}
                                data-testid="admin-mark-completed-btn"
                                className="tap-press inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl bg-[#15803D] px-3 text-xs font-extrabold text-white shadow-xs transition-colors hover:bg-[#166534] disabled:opacity-55"
                              >
                                <CheckCircle2 className="h-4 w-4 shrink-0" />
                                <span>تم الشحن</span>
                              </button>

                              <button
                                type="button"
                                disabled={savingStatus}
                                onClick={() => void handleAction('rejected')}
                                data-testid="admin-mark-rejected-btn"
                                className="tap-press inline-flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#14171F]/14 bg-white px-3 text-xs font-bold text-[#475061] hover:text-[#14171F] disabled:opacity-55 dark:border-white/14 dark:bg-[#1B202D] dark:text-[#B4BCCB]"
                              >
                                <XCircle className="h-3.5 w-3.5 shrink-0" />
                                <span>رفض الطلب</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="rp-admin-surface flex h-full items-center justify-center rounded-[22px] p-10 text-center text-xs font-medium text-[#6C7689] dark:text-[#848FA3]">
                      اختر طلباً من القائمة لعرض بياناته وصورة الإيصال وتنفيذ الشحن.
                    </div>
                  )}
                </div>
              </section>
            </div>
          )}

          {/* ==================== TAB 2: PRICES, PACKAGES & GAMES ==================== */}
          {adminTab === 'prices' && onSaveSiteContent && (
            <AdminPricesPanel siteContent={siteContent} onSaveSiteContent={onSaveSiteContent} />
          )}

          {/* ==================== TAB 3: ACCOUNTS, CUSTOMERS & STAFF ==================== */}
          {adminTab === 'accounts' && (
            <AdminAccountsPanel authUser={authUser} isAdmin={isAdmin} orders={orders} />
          )}

          {/* ==================== TAB 4: COUPONS & OFFERS STUDIO ==================== */}
          {adminTab === 'coupons' && (
            <AdminCouponsStudio
              coupons={coupons}
              characters={siteContent.heroCharacters}
              onSaveCoupon={onSaveCoupon}
              onDeleteCoupon={onDeleteCoupon}
              onUpdateCoupons={onUpdateCoupons}
            />
          )}

          {/* ==================== TAB 5: LIVE WEB STUDIO (DESKTOP & MOBILE) ==================== */}
          {adminTab === 'studio' && onSaveSiteContent && (
            <AdminWebStudio
              siteContent={siteContent}
              whatsappNumber={storeSettings.whatsappNumber}
              defaultDarkPreview={isDark}
              onSaveSiteContent={onSaveSiteContent}
            />
          )}

          {/* ==================== TAB 6: REVIEWS ==================== */}
          {adminTab === 'reviews' && (
            <section className="space-y-4 text-right">
              {/* Summary Bar */}
              <div className="grid grid-cols-3 gap-3.5">
                <div className="rp-admin-surface rounded-[18px] p-4">
                  <p className="text-[11px] font-semibold text-[#6C7689] dark:text-[#848FA3]">
                    إجمالي التقييمات
                  </p>
                  <p className="font-display tabular-nums mt-1 text-2xl font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                    {reviews.length}
                  </p>
                </div>
                <div className="rp-admin-surface rounded-[18px] p-4">
                  <p className="text-[11px] font-semibold text-[#6C7689] dark:text-[#848FA3]">
                    متوسط التقييم
                  </p>
                  <p className="font-display tabular-nums mt-1 text-2xl font-extrabold text-[#9A6E1B] dark:text-[#DFB962]">
                    {reviews.length > 0
                      ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
                      : '5.0'}{' '}
                    ★
                  </p>
                </div>
                <div className="rp-admin-surface rounded-[18px] p-4">
                  <p className="text-[11px] font-semibold text-[#6C7689] dark:text-[#848FA3]">
                    تقييمات 5 نجوم
                  </p>
                  <p className="font-display tabular-nums mt-1 text-2xl font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                    {reviews.filter((r) => r.rating === 5).length}
                  </p>
                </div>
              </div>

              {reviewFeedback && (
                <p
                  className={`rounded-xl px-4 py-2.5 text-xs font-semibold ${
                    reviewFeedback.type === 'success'
                      ? 'bg-[#14171F] text-white dark:bg-[#F2F4F8] dark:text-[#14171F]'
                      : 'btn-crimson-gradient text-white'
                  }`}
                >
                  {reviewFeedback.text}
                </p>
              )}

              {reviews.length === 0 ? (
                <div className="rp-admin-surface rounded-[20px] p-10 text-center text-xs font-medium text-[#6C7689] dark:text-[#848FA3]">
                  لا توجد تقييمات مضافة بعد — يعرض المتجر التقييمات الموثّقة الافتراضية.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {reviews.map((rev) => (
                    <article
                      key={rev.id}
                      className="rp-admin-surface flex flex-col justify-between rounded-[20px] p-5"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-0.5 text-[#B8862B] dark:text-[#DFB962]">
                            {Array.from({ length: rev.rating }).map((_, idx) => (
                              <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleDeleteReviewClick(rev.id)}
                            aria-label={`حذف تقييم ${rev.nameAr}`}
                            className="tap-press flex h-8 w-8 items-center justify-center rounded-lg bg-[#14171F]/[0.06] text-[#B5141C] dark:bg-white/10 dark:text-[#F28489]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <p className="mt-3 text-xs leading-relaxed font-semibold text-[#14171F] dark:text-[#F2F4F8]">
                          «{rev.commentAr}»
                        </p>
                      </div>
                      <div className="mt-4 flex items-center justify-between border-t border-[#14171F]/8 pt-3 text-[11px] text-[#6C7689] dark:border-white/10 dark:text-[#848FA3]">
                        <span className="font-bold text-[#14171F] dark:text-[#F2F4F8]">
                          {rev.nameAr} · {rev.cityAr}
                        </span>
                        <span className="rounded-md bg-[#14171F]/[0.06] px-2 py-0.5 font-bold text-[#14171F] dark:bg-white/10 dark:text-[#F2F4F8]">
                          {rev.packAr} · {rev.deliveryMinutes} دقيقة
                        </span>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* ==================== TAB 7: PAYMENT & WHATSAPP STUDIO (2-COLUMN WITH LIVE PREVIEW) ==================== */}
          {adminTab === 'settings' && (
            <section className="grid grid-cols-1 items-start gap-5 text-right lg:grid-cols-12">
              {/* RIGHT: Organized Payment & WhatsApp Forms */}
              <div className="space-y-4 lg:col-span-7">
                {/* Card 1: InstaPay Official Config */}
                <div className="rp-admin-surface rounded-[22px] p-5">
                  <div className="flex items-center justify-between border-b border-[#14171F]/8 pb-3 dark:border-white/10">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-16 items-center justify-center rounded-xl bg-white p-1.5 shadow-2xs">
                        <img src={instapayLogo} alt="InstaPay" className="max-h-full max-w-full object-contain" />
                      </span>
                      <div>
                        <h3 className="font-display text-sm font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                          إعدادات إنستا باي (InstaPay)
                        </h3>
                        <p className="text-[11px] text-[#6C7689] dark:text-[#848FA3]">
                          العنوان الفوري الذي يحوّل عليه العملاء بدون عمولة
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-[11px] font-bold text-[#475061] dark:text-[#B4BCCB]">
                        عنوان إنستا باي (IPA) *
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={instapayDraft}
                        onChange={(e) => setInstapayDraft(e.target.value)}
                        placeholder="name@instapay"
                        className="font-mono-num mt-1 min-h-[42px] w-full rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3.5 text-left text-xs font-bold text-[#14171F] focus-visible:border-[#8C0C10] focus-visible:outline-none dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#475061] dark:text-[#B4BCCB]">
                        اسم المستلم الظاهر للعميل *
                      </label>
                      <input
                        type="text"
                        value={instapayRecDraft}
                        onChange={(e) => setInstapayRecDraft(e.target.value)}
                        className="mt-1 min-h-[42px] w-full rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3.5 text-xs font-bold text-[#14171F] focus-visible:border-[#8C0C10] focus-visible:outline-none dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                      />
                    </div>
                  </div>
                </div>

                {/* Card 2: Egyptian E-Wallets Config */}
                <div className="rp-admin-surface rounded-[22px] p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#14171F]/8 pb-3 dark:border-white/10">
                    <div>
                      <h3 className="font-display text-sm font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                        المحافظ الإلكترونية المصرية
                      </h3>
                      <p className="text-[11px] text-[#6C7689] dark:text-[#848FA3]">
                        فودافون كاش · أورانج كاش · اتصالات e& · WE Pay
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {[vodafoneLogo, orangeLogo, eandLogo, weLogo].map((logo, i) => (
                        <span
                          key={i}
                          className="flex h-7 w-10 items-center justify-center rounded-lg bg-white p-1 shadow-2xs"
                        >
                          <img src={logo} alt="" className="max-h-full max-w-full object-contain" />
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-[11px] font-bold text-[#475061] dark:text-[#B4BCCB]">
                        رقم المحفظة وإنستا باي بالهاتف *
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={ewalletDraft}
                        onChange={(e) => setEwalletDraft(e.target.value)}
                        placeholder="010xxxxxxxx"
                        className="font-mono-num mt-1 min-h-[42px] w-full rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3.5 text-left text-xs font-bold text-[#14171F] focus-visible:border-[#8C0C10] focus-visible:outline-none dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#475061] dark:text-[#B4BCCB]">
                        اسم مستلم المحافظ *
                      </label>
                      <input
                        type="text"
                        value={ewalletRecDraft}
                        onChange={(e) => setEwalletRecDraft(e.target.value)}
                        className="mt-1 min-h-[42px] w-full rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3.5 text-xs font-bold text-[#14171F] focus-visible:border-[#8C0C10] focus-visible:outline-none dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                      />
                    </div>
                  </div>
                </div>

                {/* Card 3: WhatsApp Support */}
                <div className="rp-admin-surface rounded-[22px] p-5">
                  <div className="flex items-center gap-2.5 border-b border-[#14171F]/8 pb-3 dark:border-white/10">
                    <span className="btn-crimson-gradient flex h-9 w-9 items-center justify-center rounded-xl text-white">
                      <MessageCircle className="h-4.5 w-4.5" />
                    </span>
                    <div>
                      <h3 className="font-display text-sm font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                        رقم واتساب المتجر والدعم الفني
                      </h3>
                      <p className="text-[11px] text-[#6C7689] dark:text-[#848FA3]">
                        يظهر للعملاء في الهيرو وخطوة تأكيد الطلب (اتركه فارغاً لإخفائه)
                      </p>
                    </div>
                  </div>

                  <div className="mt-4">
                    <input
                      type="text"
                      dir="ltr"
                      value={whatsappDraft}
                      onChange={(e) => setWhatsappDraft(e.target.value)}
                      placeholder="2010xxxxxxxx"
                      className="font-display min-h-[42px] w-full rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3.5 text-left text-sm font-bold tracking-wide text-[#14171F] focus-visible:border-[#8C0C10] focus-visible:outline-none dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                    />
                  </div>

                  {settingsFeedback && (
                    <p
                      role={settingsFeedback.type === 'error' ? 'alert' : 'status'}
                      className={`mt-3.5 rounded-xl px-3.5 py-2.5 text-xs font-bold ${
                        settingsFeedback.type === 'success'
                          ? 'bg-[#14171F] text-white dark:bg-[#F2F4F8] dark:text-[#14171F]'
                          : 'btn-crimson-gradient text-white'
                      }`}
                    >
                      {settingsFeedback.text}
                    </p>
                  )}

                  <button
                    type="button"
                    disabled={settingsSaving}
                    onClick={() => void handleSaveSettingsClick()}
                    data-testid="admin-save-settings-btn"
                    className="rp-red-glass-card tap-press mt-4 inline-flex min-h-[46px] w-full items-center justify-center rounded-xl px-5 text-sm font-extrabold text-white disabled:opacity-60"
                  >
                    {settingsSaving ? 'جاري الحفظ...' : 'حفظ ونشر إعدادات الدفع والواتساب'}
                  </button>
                </div>
              </div>

              {/* LEFT: LIVE CUSTOMER CHECKOUT PREVIEW */}
              <aside className="lg:sticky lg:top-5 lg:col-span-5">
                <div className="rp-admin-surface overflow-hidden rounded-[22px]">
                  <div className="border-b border-[#14171F]/8 bg-[#F7F8FA]/85 px-4 py-3 dark:border-white/10 dark:bg-[#11151D]">
                    <p className="font-display text-xs font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                      معاينة بيانات الدفع كما يراها العميل
                    </p>
                  </div>

                  <div className="space-y-3 p-4">
                    <div className="rp-admin-subcard rounded-2xl p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-[#6C7689]">إنستا باي</span>
                        <span className="flex h-6 w-14 items-center justify-center rounded-md bg-white px-1">
                          <img src={instapayLogo} alt="InstaPay" className="max-h-full max-w-full object-contain" />
                        </span>
                      </div>
                      <p dir="ltr" className="font-mono-num mt-2 text-right text-sm font-black text-[#14171F] dark:text-[#F2F4F8]">
                        {instapayDraft || '—'}
                      </p>
                      <p className="mt-0.5 text-[11px] font-semibold text-[#475061] dark:text-[#B4BCCB]">
                        المستلم: {instapayRecDraft || '—'}
                      </p>
                    </div>

                    <div className="rp-admin-subcard rounded-2xl p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-[#6C7689]">المحافظ المصرية</span>
                        <div className="flex items-center gap-1">
                          {[vodafoneLogo, orangeLogo, eandLogo, weLogo].map((logo, idx) => (
                            <span key={idx} className="flex h-5 w-7 items-center justify-center rounded bg-white p-0.5">
                              <img src={logo} alt="" className="max-h-full max-w-full object-contain" />
                            </span>
                          ))}
                        </div>
                      </div>
                      <p dir="ltr" className="font-mono-num mt-2 text-right text-sm font-black text-[#14171F] dark:text-[#F2F4F8]">
                        {ewalletDraft || '—'}
                      </p>
                      <p className="mt-0.5 text-[11px] font-semibold text-[#475061] dark:text-[#B4BCCB]">
                        المستلم: {ewalletRecDraft || '—'}
                      </p>
                    </div>

                    <div className="rp-admin-subcard rounded-2xl p-4">
                      <p className="text-[11px] font-bold text-[#6C7689]">واتساب الدعم</p>
                      {whatsappDraft.replace(/\D/g, '').length >= 10 ? (
                        <p dir="ltr" className="font-display mt-1.5 text-right text-sm font-black text-[#14171F] dark:text-[#F2F4F8]">
                          +{whatsappDraft.replace(/\D/g, '')}
                        </p>
                      ) : (
                        <p className="mt-1.5 text-xs font-semibold text-[#6C7689]">
                          مخفي حالياً — أدخل رقم الواتساب لتفعيل الزر في المتجر
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </aside>
            </section>
          )}
        </div>
      </main>

      {/* Receipt Lightbox Modal — Properly Light & Dark Mode Adaptive */}
      {zoomedReceiptUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="عرض إيصال التحويل بالحجم الكامل"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0D12]/65 p-4 backdrop-blur-sm"
          onClick={() => setZoomedReceiptUrl(null)}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-3xl overflow-hidden rounded-2xl border border-[#14171F]/12 bg-white p-3 shadow-2xl dark:border-white/12 dark:bg-[#141822]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setZoomedReceiptUrl(null)}
              aria-label="إغلاق معاينة الإيصال"
              className="tap-press absolute top-4 left-4 z-10 flex h-9 w-9 items-center justify-center rounded-xl bg-[#14171F]/10 text-[#14171F] dark:bg-white/15 dark:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={zoomedReceiptUrl}
              alt="إيصال التحويل بالحجم الكامل"
              className="max-h-[82vh] w-full rounded-xl object-contain"
            />
          </div>
        </div>
      )}

      {/* Official Order Receipt Card Preview Modal — Light & Dark Mode Adaptive + Live Status */}
      {completedCardPreviewUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="معاينة بطاقة الطلب"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0D12]/65 p-4 backdrop-blur-sm"
          onClick={() => setCompletedCardPreviewUrl(null)}
        >
          <div
            className="relative max-h-[92vh] w-full max-w-md overflow-hidden rounded-2xl border border-[#14171F]/12 bg-white p-4 text-[#14171F] shadow-2xl dark:border-white/12 dark:bg-[#141822] dark:text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="font-display text-xs font-extrabold">
                معاينة بطاقة الطلب —{' '}
                {activeOrder?.status === 'processing'
                  ? 'جاري التنفيذ'
                  : activeOrder
                    ? getAdminStatusLabel(activeOrder.status)
                    : ''}
              </span>
              <button
                type="button"
                onClick={() => setCompletedCardPreviewUrl(null)}
                aria-label="إغلاق"
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#14171F]/8 text-[#14171F] dark:bg-white/12 dark:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <img
              src={completedCardPreviewUrl}
              alt="معاينة بطاقة الطلب"
              className="mx-auto max-h-[72vh] w-auto rounded-xl object-contain"
            />
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => void handleDownloadOrderCard()}
                className="tap-press inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#14171F]/14 bg-[#F4F6F9] px-3 text-xs font-bold text-[#14171F] dark:border-white/12 dark:bg-white/12 dark:text-white"
              >
                <Download className="h-3.5 w-3.5" />
                <span>تحميل الصورة</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCompletedCardPreviewUrl(null);
                  void handleCompleteAndSendWhatsApp(true);
                }}
                className="tap-press inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#15803D] px-3 text-xs font-bold text-white hover:bg-[#166534]"
              >
                <Send className="h-3.5 w-3.5" />
                <span>
                  {activeOrder?.status === 'completed'
                    ? 'إرسال على واتساب'
                    : 'تأكيد الشحن وإرسال واتساب'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
