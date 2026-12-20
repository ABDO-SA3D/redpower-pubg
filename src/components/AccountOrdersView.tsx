import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  CreditCard,
  History,
  Lock,
  LogIn,
  LogOut,
  Mail,
  Moon,
  RotateCcw,
  Search,
  Shield,
  ShoppingBag,
  Sparkles,
  Sun,
  Tag,
  Unlock,
  UserPlus,
  UserRound,
  XCircle,
} from 'lucide-react';
import type { AppUser } from '../lib/auth';
import { formatFirebaseAuthErrorAr } from '../lib/firebase';
import { RedPowerRibbonLogo } from './IntroSlashCurtain';
import { ProviderIcon } from './PaymentLogosStrip';
import {
  ORDER_NUMBER_PATTERN,
  PAYMENT_PROVIDERS,
  STORE_COUPONS,
  UC_1800_ASSET,
  UC_600_ASSET,
  evaluateCouponEligibility,
  fetchLivePubgPlayer,
  filterOrders,
  formatEgp,
  formatUc,
  getCouponConditionLabelAr,
  getOrderStatusMeta,
  sanitizePubgId,
  type CouponOffer,
  type PublicTrackingRecord,
  type SavedUserPreferences,
  type StoreOrder,
  type VerifiedPlayer,
  type WalletProviderId,
} from '../utils/storeData';
import { lookupPublicOrderTracking } from '../services/orderService';

type AccountTab = 'orders' | 'track' | 'coupons' | 'preferences';

interface AccountOrdersViewProps {
  authUser: AppUser | null;
  isAdmin: boolean;
  orders: readonly StoreOrder[];
  coupons?: readonly CouponOffer[];
  initialSearchCode?: string;
  savedPrefs: SavedUserPreferences;
  isDark?: boolean;
  onToggleTheme?: () => void;
  authError?: string | null;
  cloudSyncNotice?: string | null;
  canSyncGameAccount: boolean;
  onSavePrefs: (prefs: SavedUserPreferences) => Promise<void>;
  onApplyCouponToTopUp: (couponCode: string) => void;
  onSignInGoogle: () => Promise<void>;
  onSignInEmail: (email: string, password: string) => Promise<void>;
  onSignUpEmail: (displayName: string, email: string, password: string) => Promise<void>;
  onSignOut: () => Promise<void>;
  onStartTopUp: () => void;
  onOpenTrack: () => void;
  onOpenAdmin: () => void;
  onBackHome: () => void;
}

const ACCOUNT_TABS: ReadonlyArray<{
  id: AccountTab;
  labelAr: string;
  shortAr: string;
  icon: typeof History;
}> = [
  { id: 'orders', labelAr: 'آخر العمليات', shortAr: 'العمليات', icon: History },
  { id: 'track', labelAr: 'متابعة طلب', shortAr: 'متابعة', icon: Search },
  { id: 'coupons', labelAr: 'الكوبونات والمكافآت', shortAr: 'الكوبونات', icon: Tag },
  { id: 'preferences', labelAr: 'طرق الدفع والـ ID', shortAr: 'بياناتي', icon: CreditCard },
];

export function AccountOrdersView({
  authUser,
  isAdmin,
  orders,
  coupons = STORE_COUPONS,
  initialSearchCode = '',
  savedPrefs,
  isDark = false,
  onToggleTheme,
  authError = null,
  cloudSyncNotice = null,
  canSyncGameAccount,
  onSavePrefs,
  onApplyCouponToTopUp,
  onSignInGoogle,
  onSignInEmail,
  onSignUpEmail,
  onSignOut,
  onStartTopUp,
  onOpenTrack,
  onOpenAdmin,
  onBackHome,
}: AccountOrdersViewProps) {
  const [activeTab, setActiveTab] = useState<AccountTab>(
    initialSearchCode ? 'track' : 'orders',
  );
  const [searchQuery, setSearchQuery] = useState<string>(initialSearchCode);
  const [cloudResult, setCloudResult] = useState<PublicTrackingRecord | null>(null);
  const [lookupMessage, setLookupMessage] = useState<string | null>(null);
  const [isLookingUp, setIsLookingUp] = useState<boolean>(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Saved Preferences Form State
  const [draftPubgId, setDraftPubgId] = useState<string>(savedPrefs.savedPubgId);
  const [draftProviderId, setDraftProviderId] = useState<WalletProviderId>(
    savedPrefs.preferredProviderId,
  );
  const [prefsFeedback, setPrefsFeedback] = useState<string | null>(null);
  const [isSavingPreferences, setIsSavingPreferences] = useState(false);
  const [emailAuthMode, setEmailAuthMode] = useState<'signin' | 'signup' | null>(null);
  const [emailAuthName, setEmailAuthName] = useState('');
  const [emailAuthEmail, setEmailAuthEmail] = useState('');
  const [emailAuthPassword, setEmailAuthPassword] = useState('');
  const [emailAuthError, setEmailAuthError] = useState<string | null>(null);
  const [emailAuthNotice, setEmailAuthNotice] = useState<string | null>(null);
  const [isEmailAuthBusy, setIsEmailAuthBusy] = useState(false);

  useEffect(() => {
    setDraftPubgId(savedPrefs.savedPubgId);
    setDraftProviderId(savedPrefs.preferredProviderId);
  }, [savedPrefs]);

  useEffect(() => {
    if (initialSearchCode) {
      setSearchQuery(initialSearchCode);
      setActiveTab('track');
    }
  }, [initialSearchCode]);

  const filteredOrders = useMemo(
    () => filterOrders(orders, activeTab === 'track' ? searchQuery : ''),
    [orders, searchQuery, activeTab],
  );

  const activeCoupons = useMemo(
    () => coupons.filter((c) => c.active),
    [coupons],
  );

  const unlockedCouponsCount = useMemo(
    () =>
      activeCoupons.filter((c) => evaluateCouponEligibility(c, orders).unlocked).length,
    [activeCoupons, orders],
  );

  const accountSummary = useMemo(() => {
    const activeCount = orders.filter(
      (o) => o.status === 'pending_review' || o.status === 'processing',
    ).length;
    const totalUcCharged = orders
      .filter((o) => o.status !== 'rejected')
      .reduce((sum, o) => sum + o.totalUc, 0);
    const completedSpentEgp = orders
      .filter((o) => o.status === 'completed')
      .reduce((sum, o) => sum + o.totalEgp, 0);
    return {
      totalOrders: orders.length,
      activeCount,
      totalUcCharged,
      completedSpentEgp,
    };
  }, [orders]);

  const [previewPlayer, setPreviewPlayer] = useState<VerifiedPlayer | null>(null);
  const [isCheckingSavedId, setIsCheckingSavedId] = useState(false);
  const [savedIdCheckError, setSavedIdCheckError] = useState<string | null>(null);

  const handleCheckSavedPubgId = async () => {
    setSavedIdCheckError(null);
    setIsCheckingSavedId(true);
    try {
      const res = await fetchLivePubgPlayer(draftPubgId);
      if (res.player) {
        setPreviewPlayer(res.player);
      } else {
        setPreviewPlayer(null);
        setSavedIdCheckError(res.errorAr ?? 'تعذر التحقق من رقم الـ ID.');
      }
    } finally {
      setIsCheckingSavedId(false);
    }
  };

  const handleCopy = (key: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1600);
  };

  const handlePublicLookup = async () => {
    const trimmed = searchQuery.trim().toUpperCase();
    if (!trimmed) {
      setCloudResult(null);
      setLookupMessage(null);
      return;
    }

    const localMatch = orders.find(
      (o) => o.orderNumber.toUpperCase() === trimmed || o.playerId === trimmed,
    );
    if (localMatch) {
      setCloudResult(null);
      setLookupMessage(null);
      return;
    }

    if (!ORDER_NUMBER_PATTERN.test(trimmed)) {
      setCloudResult(null);
      setLookupMessage('اكتب كود المتابعة بصيغة RP-XXXX (مثال: RP-9042) أو رقم الـ ID.');
      return;
    }

    setIsLookingUp(true);
    setLookupMessage(null);
    try {
      const record = await lookupPublicOrderTracking(trimmed);
      if (record) {
        setCloudResult(record);
      } else {
        setCloudResult(null);
        setLookupMessage(`لم يتم العثور على طلب بالكود ${trimmed}. تأكد من الكود وحاول مجدداً.`);
      }
    } catch {
      setCloudResult(null);
      setLookupMessage('تعذر البحث السحابي الآن. تحقق من اتصالك وحاول مرة أخرى.');
    } finally {
      setIsLookingUp(false);
    }
  };

  const handleSavePreferences = async () => {
    const cleaned = sanitizePubgId(draftPubgId);
    if (cleaned.length > 0 && cleaned.length < 8) {
      setPrefsFeedback('أدخل رقم ID صحيح (من 8 إلى 12 رقماً) أو اتركه فارغاً.');
      return;
    }
    setIsSavingPreferences(true);
    try {
      await onSavePrefs({
        savedPubgId: cleaned,
        preferredProviderId: draftProviderId,
      });
      setPrefsFeedback(
        canSyncGameAccount
          ? 'تم ربط PUBG ID بحسابك وحفظ بيانات الشحن.'
          : 'تم حفظ البيانات على هذا الجهاز فقط. سجّل الدخول بحساب Google لمزامنة PUBG ID مع حسابك.',
      );
    } catch {
      setPrefsFeedback('تعذر ربط PUBG ID بقاعدة البيانات. تحقق من اتصالك وحاول مرة أخرى.');
    } finally {
      setIsSavingPreferences(false);
    }
    window.setTimeout(() => setPrefsFeedback(null), 5000);
  };

  const handleEmailAuth = async () => {
    if (!emailAuthMode) return;
    setEmailAuthError(null);
    setEmailAuthNotice(null);
    if (emailAuthMode === 'signup' && emailAuthName.trim().length < 2) {
      setEmailAuthError('اكتب اسمك (حرفين على الأقل).');
      return;
    }
    if (emailAuthPassword.length < 6) {
      setEmailAuthError('كلمة المرور يجب ألا تقل عن 6 أحرف.');
      return;
    }

    setIsEmailAuthBusy(true);
    try {
      if (emailAuthMode === 'signup') {
        await onSignUpEmail(emailAuthName, emailAuthEmail, emailAuthPassword);
        setEmailAuthMode('signin');
        setEmailAuthPassword('');
        setEmailAuthNotice('تم إنشاء الحساب. افتح رسالة التحقق في بريدك، ثم سجّل الدخول.');
      } else {
        await onSignInEmail(emailAuthEmail, emailAuthPassword);
      }
    } catch (error) {
      setEmailAuthError(
        formatFirebaseAuthErrorAr(error) ?? 'تم إلغاء تسجيل الدخول.',
      );
    } finally {
      setIsEmailAuthBusy(false);
    }
  };

  const renderOrderCard = (order: StoreOrder) => {
    const statusMeta = getOrderStatusMeta(order.status);
    const stepNum =
      order.status === 'completed'
        ? 3
        : order.status === 'processing'
          ? 2
          : order.status === 'rejected'
            ? 0
            : 1;
    const isCodeCopied = copiedKey === `ord-${order.orderNumber}`;

    return (
      <article
        key={order.orderNumber}
        data-testid={`account-order-${order.orderNumber}`}
        className="rounded-2xl border border-[#14171F]/10 bg-white p-5 transition-colors sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                dir="ltr"
                className="font-mono-num whitespace-nowrap text-base font-bold text-[#14171F]"
              >
                {order.orderNumber}
              </span>
              <button
                type="button"
                onClick={() => handleCopy(`ord-${order.orderNumber}`, order.orderNumber)}
                aria-label={`نسخ كود الطلب ${order.orderNumber}`}
                className="tap-press inline-flex items-center gap-1 rounded-lg bg-[#F4F6F9] px-2 py-0.5 text-[11px] font-bold text-[#525D70]"
              >
                {isCodeCopied ? <Check className="h-3 w-3 text-[#8F1426]" /> : <Copy className="h-3 w-3" />}
                <span>{isCodeCopied ? 'نُسخ' : 'نسخ'}</span>
              </button>
              <span className="text-xs font-medium text-[#6C7689]">· {order.gameTitleAr}</span>
            </div>

            <p className="mt-1.5 text-sm font-bold text-[#14171F]">
              {order.itemsSummaryAr}
              <span className="mx-2 text-[#14171F]/20">|</span>
              <span className="tabular-nums text-[#8F1426]">{formatEgp(order.totalEgp)}</span>
            </p>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold ${statusMeta.toneClass}`}
          >
            {order.status === 'completed' ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : order.status === 'rejected' ? (
              <XCircle className="h-3.5 w-3.5" />
            ) : (
              <Clock3 className="h-3.5 w-3.5" />
            )}
            <span>{statusMeta.labelAr}</span>
          </span>
        </div>

        {/* Clean 3-Step Visual Progress */}
        {order.status !== 'rejected' && (
          <div className="mt-4 grid grid-cols-3 gap-2.5">
            {[
              { idx: 1, label: 'استلام التحويل' },
              { idx: 2, label: 'جاري التنفيذ' },
              { idx: 3, label: 'وصلت الشدات' },
            ].map((s) => (
              <div key={s.idx} className="space-y-1.5">
                <div
                  className={`h-1 rounded-full ${
                    stepNum >= s.idx
                      ? s.idx === 3 && order.status === 'completed'
                        ? 'bg-[#14171F]'
                        : 'btn-crimson-gradient'
                      : 'bg-[#14171F]/10'
                  }`}
                />
                <p
                  className={`text-[11px] font-semibold ${
                    stepNum >= s.idx ? 'text-[#14171F]' : 'text-[#7C8698]'
                  }`}
                >
                  {s.label}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Crisp Metadata Ledger */}
        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#14171F]/8 pt-4 text-xs sm:grid-cols-4">
          <div>
            <p className="text-[11px] text-[#6C7689]">الحساب</p>
            <p className="mt-0.5 font-bold text-[#14171F]">{order.playerName}</p>
            <p dir="ltr" className="font-mono-num text-right text-[11px] text-[#6C7689]">
              {order.playerId}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#6C7689]">الشدات</p>
            <p className="mt-0.5 font-bold text-[#9A6E1B] tabular-nums">
              {formatUc(order.totalUc)} UC
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#6C7689]">الدفع</p>
            <p className="mt-0.5 font-bold text-[#14171F]">{order.walletProvider}</p>
          </div>
          <div>
            <p className="text-[11px] text-[#6C7689]">رقم المرجع</p>
            <p dir="ltr" className="font-mono-num mt-0.5 text-right font-semibold text-[#14171F]">
              {order.transferRef || '—'}
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#14171F]/6 pt-3">
          {order.adminNote ? (
            <p className="text-xs font-medium text-[#475061]">
              <span className="font-bold text-[#14171F]">رد الإدارة: </span>
              {order.adminNote}
            </p>
          ) : (
            <p className="text-[11px] font-medium text-[#7C8698]">
              يتم تحديث حالة العملية تلقائياً فور المراجعة
            </p>
          )}

          <button
            type="button"
            onClick={onStartTopUp}
            className="tap-press inline-flex items-center gap-1.5 text-xs font-bold text-[#8F1426]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>شحن مرة أخرى</span>
          </button>
        </div>
      </article>
    );
  };

  return (
    <div
      data-testid="account-orders-view"
      className="relative min-h-screen overflow-x-clip bg-[#F4F6F9] text-[#14171F] dark:bg-[#0B0D12] dark:text-[#F2F4F8]"
    >
      {/* Subtle Floating UC Accents */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden opacity-22 dark:opacity-15">
        <img
          src={UC_600_ASSET}
          alt=""
          className="absolute top-28 left-8 h-24 w-auto -rotate-6 object-contain blur-[0.5px] sm:h-32"
        />
        <img
          src={UC_1800_ASSET}
          alt=""
          className="absolute right-8 bottom-16 h-24 w-auto rotate-12 object-contain blur-[0.5px] sm:h-32"
        />
      </div>

      {/* Same Clean Non-Sticky Floating Top Row as Home: Controls Right, Logo Left */}
      <div className="relative z-20 mx-auto flex h-18 max-w-6xl items-center justify-between gap-3 px-4 sm:h-20 sm:px-6">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBackHome}
            className="tap-press inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#14171F]/12 bg-white/85 px-3.5 text-xs font-bold text-[#14171F] shadow-2xs backdrop-blur-md sm:text-sm dark:border-white/12 dark:bg-[#1A1F2B]/85 dark:text-[#F2F4F8]"
          >
            <ArrowRight className="h-4 w-4" strokeWidth={2.2} />
            <span>الرئيسية</span>
          </button>

          {(authUser || activeTab === 'track') && (
            <button
              type="button"
              onClick={onStartTopUp}
              className="tap-press btn-crimson-gradient inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white shadow-xs"
            >
              <ShoppingBag className="h-3.5 w-3.5" strokeWidth={2.2} />
              <span>اشحن الآن</span>
            </button>
          )}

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
          <RedPowerRibbonLogo heightClass="h-5 sm:h-6" />
        </button>
      </div>

      <main
        className={`relative z-10 mx-auto max-w-6xl px-4 sm:px-6 ${
          !authUser && activeTab !== 'track'
            ? 'flex min-h-[calc(100dvh-84px)] flex-col items-center justify-center py-6'
            : 'py-4 sm:py-7'
        }`}
      >
        {/* Frameless Centered Auth Screen Floating Directly on the Page Backdrop */}
        {!authUser && activeTab !== 'track' ? (
          <section className="relative mx-auto flex w-full max-w-sm flex-col items-center text-center">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-10 h-44 w-44 rounded-full bg-[radial-gradient(circle,rgba(140,12,16,0.16)_0%,rgba(148,163,184,0.14)_48%,transparent_72%)] blur-2xl dark:bg-[radial-gradient(circle,rgba(140,12,16,0.34)_0%,rgba(51,65,85,0.22)_50%,transparent_72%)]"
            />

            <div className="btn-crimson-gradient relative z-10 flex h-16 w-16 items-center justify-center rounded-2xl text-white shadow-[0_16px_32px_-12px_rgba(140,12,16,0.55)] ring-4 ring-[#8C0C10]/12 dark:ring-[#D6363F]/20">
              <UserRound className="h-8 w-8" strokeWidth={1.9} />
            </div>

            <h1 className="font-display relative z-10 mt-5 text-2xl font-extrabold text-[#14171F] sm:text-3xl dark:text-[#F2F4F8]">
              تسجيل الدخول أو إنشاء حساب
            </h1>
            <p className="relative z-10 mt-2 max-w-xs text-xs leading-relaxed font-medium text-[#475061] sm:text-sm dark:text-[#A8B0BE]">
              استخدم Google أو البريد الإلكتروني لحفظ طلباتك وبيانات PUBG ومتابعة شحنك من أي جهاز.
            </p>

            <div className="relative z-10 mt-7 flex w-full flex-col gap-3">
              <button
                type="button"
                onClick={() => void onSignInGoogle()}
                data-testid="account-signin-btn"
                className="tap-press btn-crimson-gradient inline-flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-2xl px-5 text-sm font-bold text-white shadow-[0_14px_26px_-12px_rgba(140,12,16,0.5)]"
              >
                <LogIn className="h-4.5 w-4.5" strokeWidth={2.2} />
                <span>تسجيل الدخول بحساب Google</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEmailAuthMode('signin');
                    setEmailAuthError(null);
                    setEmailAuthNotice(null);
                  }}
                  className="tap-press inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[#14171F]/16 bg-white/85 px-3 text-xs font-bold text-[#14171F] dark:border-white/14 dark:bg-[#1B202D]/85 dark:text-[#F2F4F8]"
                >
                  <Mail className="h-4 w-4" />
                  دخول بالبريد
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmailAuthMode('signup');
                    setEmailAuthError(null);
                    setEmailAuthNotice(null);
                  }}
                  data-testid="account-signup-btn"
                  className="tap-press inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[#14171F]/16 bg-white/85 px-3 text-xs font-bold text-[#14171F] dark:border-white/14 dark:bg-[#1B202D]/85 dark:text-[#F2F4F8]"
                >
                  <UserPlus className="h-4 w-4" />
                  إنشاء حساب
                </button>
              </div>

              {emailAuthMode && (
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    void handleEmailAuth();
                  }}
                  className="space-y-3 rounded-2xl border border-[#14171F]/12 bg-white/85 p-4 text-right dark:border-white/12 dark:bg-[#1B202D]/85"
                >
                  <h2 className="text-sm font-bold text-[#14171F] dark:text-[#F2F4F8]">
                    {emailAuthMode === 'signup' ? 'إنشاء حساب بالبريد' : 'تسجيل الدخول بالبريد'}
                  </h2>
                  {emailAuthMode === 'signup' && (
                    <input
                      type="text"
                      autoComplete="name"
                      required
                      minLength={2}
                      maxLength={80}
                      value={emailAuthName}
                      onChange={(event) => setEmailAuthName(event.target.value)}
                      placeholder="الاسم"
                      aria-label="الاسم"
                      className="min-h-[44px] w-full rounded-xl border border-[#14171F]/14 bg-[#F7F8FA] px-3 text-sm text-[#14171F] outline-none focus-visible:border-[#8F1426]"
                    />
                  )}
                  <input
                    type="email"
                    autoComplete="email"
                    required
                    maxLength={120}
                    value={emailAuthEmail}
                    onChange={(event) => setEmailAuthEmail(event.target.value)}
                    placeholder="البريد الإلكتروني"
                    aria-label="البريد الإلكتروني"
                    dir="ltr"
                    className="min-h-[44px] w-full rounded-xl border border-[#14171F]/14 bg-[#F7F8FA] px-3 text-left text-sm text-[#14171F] outline-none focus-visible:border-[#8F1426]"
                  />
                  <input
                    type="password"
                    autoComplete={emailAuthMode === 'signup' ? 'new-password' : 'current-password'}
                    required
                    minLength={6}
                    maxLength={128}
                    value={emailAuthPassword}
                    onChange={(event) => setEmailAuthPassword(event.target.value)}
                    placeholder="كلمة المرور (6 أحرف على الأقل)"
                    aria-label="كلمة المرور"
                    dir="ltr"
                    className="min-h-[44px] w-full rounded-xl border border-[#14171F]/14 bg-[#F7F8FA] px-3 text-left text-sm text-[#14171F] outline-none focus-visible:border-[#8F1426]"
                  />
                  {emailAuthError && (
                    <p role="alert" className="text-xs font-bold text-[#8F1426]">
                      {emailAuthError}
                    </p>
                  )}
                  {emailAuthNotice && (
                    <p role="status" className="text-xs font-bold text-emerald-700">
                      {emailAuthNotice}
                    </p>
                  )}
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={isEmailAuthBusy}
                      className="tap-press min-h-[44px] flex-1 rounded-xl btn-crimson-gradient px-3 text-xs font-bold text-white disabled:opacity-55"
                    >
                      {isEmailAuthBusy
                        ? 'جارٍ المعالجة...'
                        : emailAuthMode === 'signup'
                          ? 'إنشاء الحساب'
                          : 'تسجيل الدخول'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEmailAuthMode(null)}
                      className="tap-press min-h-[44px] rounded-xl border border-[#14171F]/12 px-4 text-xs font-bold text-[#475061]"
                    >
                      إلغاء
                    </button>
                  </div>
                </form>
              )}

              <div className="my-1 flex items-center gap-3">
                <span className="h-px flex-1 bg-[#14171F]/12 dark:bg-white/12" />
                <span className="text-[11px] font-semibold text-[#6C7689] dark:text-[#848FA3]">أو</span>
                <span className="h-px flex-1 bg-[#14171F]/12 dark:bg-white/12" />
              </div>

              <button
                type="button"
                onClick={onOpenTrack}
                data-testid="account-guest-track-btn"
                className="tap-press inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#14171F]/12 bg-white/70 px-4 text-xs font-bold text-[#475061] backdrop-blur-md dark:border-white/12 dark:bg-[#141822]/70 dark:text-[#B4BCCB]"
              >
                <Search className="h-4 w-4" strokeWidth={2.1} />
                <span>متابعة طلب بدون تسجيل (بكود RP)</span>
              </button>
            </div>
          </section>
        ) : (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Right Rail (Profile + Editorial Vertical Nav on Desktop) */}
          <aside className="space-y-4 lg:sticky lg:top-22 lg:col-span-4">
            {/* Clean Editorial Profile Summary */}
            <section className="overflow-hidden rounded-[22px] border border-[#14171F]/10 bg-white p-5 text-right">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#14171F] text-white">
                  <UserRound className="h-5 w-5 text-[#B83247]" strokeWidth={2.1} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold text-[#6C7689]">
                    {authUser ? 'حساب موثّق وسحابي' : 'ملف العميل'}
                  </p>
                  <h1 className="font-display truncate text-base font-bold text-[#14171F] sm:text-lg">
                    {authUser?.displayName || authUser?.email || 'حسابك في Red Power'}
                  </h1>
                  {authUser?.email && (
                    <p dir="ltr" className="truncate text-right text-[11px] text-[#6C7689]">
                      {authUser.email}
                    </p>
                  )}
                </div>
              </div>

              {/* Subtle 3-Metric Hairline Strip */}
              <div className="mt-5 grid grid-cols-3 divide-x divide-x-reverse divide-[#14171F]/8 border-y border-[#14171F]/8 py-3 text-center">
                <div className="px-1.5">
                  <p className="font-display tabular-nums text-base font-bold text-[#14171F]">
                    {accountSummary.totalOrders}
                  </p>
                  <p className="mt-0.5 text-[11px] font-medium text-[#6C7689]">العمليات</p>
                </div>
                <div className="px-1.5">
                  <p className="font-display tabular-nums text-base font-bold text-[#8F1426]">
                    {accountSummary.activeCount}
                  </p>
                  <p className="mt-0.5 text-[11px] font-medium text-[#6C7689]">قيد المراجعة</p>
                </div>
                <div className="px-1.5">
                  <p className="font-display tabular-nums text-base font-bold text-[#9A6E1B]">
                    {formatUc(accountSummary.totalUcCharged)}
                  </p>
                  <p className="mt-0.5 text-[11px] font-medium text-[#6C7689]">إجمالي UC</p>
                </div>
              </div>

              {/* Account Auth & Admin Controls */}
              <div className="mt-4 flex flex-col gap-2">
                {authUser ? (
                  <button
                    type="button"
                    onClick={() => void onSignOut()}
                    className="tap-press inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-4 text-xs font-bold text-[#14171F]"
                  >
                    <LogOut className="h-4 w-4" strokeWidth={2.1} />
                    <span>تسجيل الخروج</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void onSignInGoogle()}
                    className="tap-press inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#14171F] px-4 text-xs font-bold text-white"
                  >
                    <LogIn className="h-4 w-4" strokeWidth={2.1} />
                    <span>دخول بحساب Google للمزامنة</span>
                  </button>
                )}

                {isAdmin && (
                  <button
                    type="button"
                    onClick={onOpenAdmin}
                    className="tap-press inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-[#8F1426]/25 bg-[#FDF2F4] px-4 text-xs font-bold text-[#8F1426]"
                  >
                    <Shield className="h-4 w-4" strokeWidth={2.2} />
                    <span>فتح لوحة الإدارة</span>
                  </button>
                )}
              </div>
            </section>

            {/* Desktop Vertical Navigation Rail */}
            <nav
              role="tablist"
              aria-label="أقسام حساب العميل"
              className="hidden flex-col gap-1 rounded-[22px] border border-[#14171F]/10 bg-white p-2 lg:flex"
            >
              {ACCOUNT_TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                const countLabel =
                  tab.id === 'orders'
                    ? orders.length
                    : tab.id === 'coupons'
                      ? unlockedCouponsCount
                      : null;

                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    data-testid={`account-tab-${tab.id}`}
                    onClick={() => setActiveTab(tab.id)}
                    className={`tap-press flex min-h-[46px] items-center justify-between rounded-xl px-3.5 text-right text-sm font-bold transition-colors ${
                      isActive
                        ? 'bg-[#14171F] text-white'
                        : 'bg-transparent text-[#475061]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon
                        className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#B83247]' : 'text-[#7C8698]'}`}
                        strokeWidth={2.1}
                      />
                      <span>{tab.labelAr}</span>
                    </span>
                    {countLabel !== null && (
                      <span
                        className={`font-mono-num rounded-lg px-2 py-0.5 text-[11px] font-bold ${
                          isActive
                            ? 'bg-white/14 text-white'
                            : 'bg-[#F4F6F9] text-[#525D70]'
                        }`}
                      >
                        {countLabel}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Mobile Compact Segmented Tabs */}
            <div
              role="tablist"
              aria-label="أقسام الحساب للموبايل"
              className="grid grid-cols-4 gap-1.5 rounded-2xl border border-[#14171F]/10 bg-white p-1.5 lg:hidden"
            >
              {ACCOUNT_TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    data-testid={`mobile-account-tab-${tab.id}`}
                    onClick={() => setActiveTab(tab.id)}
                    className={`tap-press flex min-h-[46px] flex-col items-center justify-center gap-1 rounded-xl px-1.5 text-[11px] font-bold ${
                      isActive
                        ? 'bg-[#14171F] text-white'
                        : 'bg-transparent text-[#525D70]'
                    }`}
                  >
                    <Icon
                      className={`h-3.5 w-3.5 ${isActive ? 'text-[#B83247]' : 'text-[#7C8698]'}`}
                      strokeWidth={2.2}
                    />
                    <span className="whitespace-nowrap">{tab.shortAr}</span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Left Main Content Workspace */}
          <div className="lg:col-span-8">
            {/* TAB 1: Recent Orders */}
            {activeTab === 'orders' && (
              <section aria-labelledby="account-orders-list-heading" className="text-right">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h2
                      id="account-orders-list-heading"
                      className="font-display text-xl font-bold text-[#14171F]"
                    >
                      آخر عمليات الشحن
                    </h2>
                    <p className="mt-0.5 text-xs text-[#6C7689]">
                      سجل طلباتك وحالة تنفيذ كل عملية بالتفصيل.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onStartTopUp}
                    className="tap-press inline-flex min-h-[38px] items-center rounded-xl btn-crimson-gradient px-4 text-xs font-bold text-white"
                  >
                    + عملية شحن جديدة
                  </button>
                </div>

                {orders.length === 0 ? (
                  <div className="mt-5 rounded-[22px] border border-[#14171F]/10 bg-white p-9 text-center">
                    <Sparkles className="mx-auto h-7 w-7 text-[#8F1426]" strokeWidth={2} />
                    <p className="font-display mt-3 text-base font-bold text-[#14171F]">
                      لا توجد عمليات شحن سابقة بعد
                    </p>
                    <p className="mt-1 text-xs text-[#6C7689]">
                      ابدأ أول شحنة الآن وستظهر حالتها هنا خطوة بخطوة.
                    </p>
                    <button
                      type="button"
                      onClick={onStartTopUp}
                      className="tap-press mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl btn-crimson-gradient px-5 text-xs font-bold text-white"
                    >
                      ابدأ الشحن الآن
                    </button>
                  </div>
                ) : (
                  <div className="mt-5 space-y-4">{orders.map(renderOrderCard)}</div>
                )}
              </section>
            )}

            {/* TAB 2: Track Order */}
            {activeTab === 'track' && (
              <section className="space-y-5 text-right">
                <div className="rounded-[22px] border border-[#14171F]/10 bg-white p-5 sm:p-6">
                  <h2 className="font-display text-xl font-bold text-[#14171F]">
                    متابعة حالة طلب بالكود
                  </h2>
                  <p className="mt-1 text-xs text-[#6C7689]">
                    أدخل كود العملية (مثل RP-9042) أو رقم الـ ID لمعرفة حالة التحويل والشحن فوراً.
                  </p>

                  <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
                    <input
                      type="text"
                      dir="ltr"
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setLookupMessage(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') void handlePublicLookup();
                      }}
                      placeholder="RP-9042 أو 51489023112"
                      aria-label="ابحث بكود الطلب أو رقم الـ ID"
                      className="font-mono-num min-h-[48px] flex-1 rounded-xl border border-[#14171F]/14 bg-[#F7F8FA] px-4 text-left text-sm font-semibold text-[#14171F] placeholder:font-sans placeholder:font-normal placeholder:text-[#7C8698] focus-visible:border-[#14171F] focus-visible:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => void handlePublicLookup()}
                      disabled={isLookingUp}
                      className="tap-press inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#14171F] px-5 text-sm font-bold text-white"
                    >
                      <Search className="h-4 w-4" strokeWidth={2.2} />
                      <span>{isLookingUp ? 'جاري البحث...' : 'فحص الحالة'}</span>
                    </button>
                  </div>

                  {lookupMessage && (
                    <p className="mt-3 text-xs font-bold text-[#8F1426]">{lookupMessage}</p>
                  )}

                  {cloudResult && (
                    <div className="mt-4 rounded-2xl border border-[#14171F]/10 bg-[#F8F9FB] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          dir="ltr"
                          className="font-mono-num whitespace-nowrap text-base font-bold text-[#14171F]"
                        >
                          {cloudResult.orderNumber}
                        </span>
                        <span
                          className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${
                            getOrderStatusMeta(cloudResult.status).toneClass
                          }`}
                        >
                          {getOrderStatusMeta(cloudResult.status).labelAr}
                        </span>
                      </div>
                      <p className="mt-2 text-xs font-bold text-[#14171F]">
                        {cloudResult.gameTitleAr} · {cloudResult.playerName} ·{' '}
                        {cloudResult.itemsSummaryAr} ({formatEgp(cloudResult.totalEgp)})
                      </p>
                      {cloudResult.adminNote && (
                        <p className="mt-1.5 text-xs text-[#475061]">
                          رد الإدارة: {cloudResult.adminNote}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {filteredOrders.length > 0 && (
                  <div className="space-y-4">{filteredOrders.map(renderOrderCard)}</div>
                )}
              </section>
            )}

            {/* TAB 3: Dynamic Admin-Controlled Coupons & Unlock Conditions */}
            {activeTab === 'coupons' && (
              <section className="space-y-5 text-right">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#14171F]">
                      الكوبونات والمكافآت
                    </h2>
                    <p className="mt-0.5 text-xs text-[#6C7689]">
                      تُفتح كوبونات المكافآت تلقائياً لحسابك بمجرد تحقيق شرط كل عرض من الإدارة.
                    </p>
                  </div>
                  <span className="rounded-xl border border-[#14171F]/10 bg-white px-3 py-1.5 text-xs font-bold text-[#14171F]">
                    متاح لك الآن:{' '}
                    <span className="font-mono-num text-[#8F1426]">{unlockedCouponsCount}</span> /{' '}
                    <span className="font-mono-num">{activeCoupons.length}</span>
                  </span>
                </div>

                {activeCoupons.length === 0 ? (
                  <div className="rounded-[22px] border border-[#14171F]/10 bg-white p-8 text-center">
                    <p className="font-display text-sm font-bold text-[#14171F]">
                      لا توجد كوبونات مفعّلة حالياً
                    </p>
                    <p className="mt-1 text-xs text-[#6C7689]">
                      تابع قسم الإشعارات لمعرفة أحدث العروض والخصومات الموسمية.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {activeCoupons.map((coupon) => {
                      const eligibility = evaluateCouponEligibility(coupon, orders);
                      const isCopied = copiedKey === `cpn-${coupon.code}`;
                      const conditionLabel = getCouponConditionLabelAr(
                        coupon.unlockCondition,
                        coupon.unlockTargetValue,
                      );

                      return (
                        <article
                          key={coupon.code}
                          data-testid={`coupon-card-${coupon.code}`}
                          className={`flex flex-col justify-between rounded-[22px] border p-5 ${
                            eligibility.unlocked
                              ? 'border-[#14171F]/12 bg-white'
                              : 'border-[#14171F]/8 bg-white/75'
                          }`}
                        >
                          <div>
                            {/* Top Row: Code + Discount */}
                            <div className="flex items-center justify-between gap-2">
                              <span
                                dir="ltr"
                                className={`font-mono-num inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-bold tracking-wider ${
                                  eligibility.unlocked
                                    ? 'bg-[#14171F] text-white'
                                    : 'bg-[#E9EDF3] text-[#525D70]'
                                }`}
                              >
                                {eligibility.unlocked ? (
                                  <Unlock className="h-3.5 w-3.5 text-[#B83247]" />
                                ) : (
                                  <Lock className="h-3.5 w-3.5 text-[#7C8698]" />
                                )}
                                {coupon.code}
                              </span>

                              <span
                                className={`font-display tabular-nums text-base font-bold ${
                                  eligibility.unlocked ? 'text-[#8F1426]' : 'text-[#6C7689]'
                                }`}
                              >
                                خصم {formatEgp(coupon.discountEgp)}
                              </span>
                            </div>

                            <h3 className="font-display mt-3.5 text-base font-bold text-[#14171F]">
                              {coupon.titleAr}
                            </h3>
                            <p className="mt-1 text-xs leading-relaxed text-[#525D70]">
                              {coupon.descriptionAr}
                            </p>

                            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-[#6C7689]">
                              <span>الحد الأدنى: {formatEgp(coupon.minOrderEgp)}</span>
                              <span>·</span>
                              <span>{conditionLabel}</span>
                            </div>

                            {/* Progress Bar for Locked Coupons */}
                            {!eligibility.unlocked && (
                              <div className="mt-3.5 rounded-xl border border-[#14171F]/8 bg-[#F6F8FB] p-3">
                                <div className="flex items-center justify-between text-[11px] font-bold text-[#475061]">
                                  <span>التقدم لفتح الكوبون</span>
                                  <span className="font-mono-num text-[#8F1426]">
                                    {eligibility.progressPct}%
                                  </span>
                                </div>
                                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#14171F]/10">
                                  <div
                                    className="h-full rounded-full btn-crimson-gradient transition-all"
                                    style={{ width: `${Math.max(6, eligibility.progressPct)}%` }}
                                  />
                                </div>
                                {eligibility.reasonAr && (
                                  <p className="mt-1.5 text-[11px] font-medium text-[#525D70]">
                                    {eligibility.reasonAr}
                                  </p>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Action Footer */}
                          <div className="mt-4 flex items-center gap-2 border-t border-dashed border-[#14171F]/12 pt-3.5">
                            {eligibility.unlocked ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onApplyCouponToTopUp(coupon.code)}
                                  data-testid={`use-coupon-${coupon.code}`}
                                  className="tap-press inline-flex min-h-[40px] flex-1 items-center justify-center rounded-xl btn-crimson-gradient px-3 text-xs font-bold text-white"
                                >
                                  استخدام في الشحن
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleCopy(`cpn-${coupon.code}`, coupon.code)}
                                  aria-label={`نسخ كوبون ${coupon.code}`}
                                  className="tap-press inline-flex h-[40px] items-center justify-center gap-1 rounded-xl border border-[#14171F]/12 bg-[#F4F6F9] px-3 text-xs font-bold text-[#14171F]"
                                >
                                  {isCopied ? (
                                    <Check className="h-3.5 w-3.5 text-[#8F1426]" />
                                  ) : (
                                    <Copy className="h-3.5 w-3.5" />
                                  )}
                                  <span>{isCopied ? 'نُسخ' : 'نسخ'}</span>
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={onStartTopUp}
                                data-testid={`unlock-coupon-${coupon.code}`}
                                className="tap-press inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#14171F]/12 bg-[#F4F6F9] px-3 text-xs font-bold text-[#14171F]"
                              >
                                <Lock className="h-3.5 w-3.5 text-[#6C7689]" />
                                <span>اشحن الآن لفتح هذا الكوبون</span>
                              </button>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* TAB 4: Saved PUBG ID & Payment Preferences */}
            {activeTab === 'preferences' && (
              <section className="rounded-[22px] border border-[#14171F]/10 bg-white p-5 text-right sm:p-7">
                <h2 className="font-display text-xl font-bold text-[#14171F]">
                  بيانات الشحن السريع
                </h2>
                <p className="mt-1 text-xs text-[#6C7689]">
                  احفظ رقم الـ ID ووسيلة الدفع المفضلة لديك ليظهرا جاهزين فوراً عند بدء أي عملية شحن.
                </p>
                <p className="mt-1 text-xs text-[#6C7689]">
                  {canSyncGameAccount
                    ? 'سيُحفظ PUBG ID في حسابك ويمكن استخدامه بعد تسجيل الدخول من جهاز آخر.'
                    : 'اربط حساب Google أولاً لمزامنة PUBG ID مع قاعدة البيانات واستخدامه من أجهزة أخرى.'}
                </p>

                {/* Default PUBG ID */}
                <div className="mt-5">
                  <label
                    htmlFor="saved-pubg-id-input"
                    className="block text-xs font-bold text-[#14171F]"
                  >
                    رقم الـ ID المحفوظ في ببجي موبايل
                  </label>
                  <div className="mt-1.5 flex max-w-md flex-col gap-2 sm:flex-row">
                    <input
                      id="saved-pubg-id-input"
                      type="text"
                      inputMode="numeric"
                      dir="ltr"
                      value={draftPubgId}
                      onChange={(e) => {
                        setDraftPubgId(sanitizePubgId(e.target.value));
                        setPrefsFeedback(null);
                        setPreviewPlayer(null);
                        setSavedIdCheckError(null);
                      }}
                      placeholder="أدخل الـ ID الخاص بك"
                      className="font-mono-num min-h-[48px] flex-1 rounded-xl border border-[#14171F]/14 bg-[#F7F8FA] px-4 text-left text-sm font-semibold text-[#14171F] placeholder:font-sans placeholder:font-normal placeholder:text-[#7C8698] focus-visible:border-[#8F1426] focus-visible:outline-none"
                    />
                    <button
                      type="button"
                      disabled={isCheckingSavedId || draftPubgId.length < 8}
                      onClick={() => void handleCheckSavedPubgId()}
                      className="btn-crimson-gradient tap-press inline-flex min-h-[48px] shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white disabled:opacity-55"
                    >
                      <Search className="h-3.5 w-3.5" />
                      <span>{isCheckingSavedId ? 'جاري التحقق...' : 'تحقق من الاسم'}</span>
                    </button>
                  </div>
                  {savedIdCheckError && (
                    <p className="mt-2 text-xs font-bold text-[#8F1426]">{savedIdCheckError}</p>
                  )}
                  {previewPlayer && (
                    <p className="mt-2 text-xs font-bold text-[#14171F]">
                      اسم الحساب:{' '}
                      <span className="text-[#8C0C10]">{previewPlayer.playerName}</span> (
                      {previewPlayer.serverAr})
                    </p>
                  )}
                </div>

                {/* Preferred Payment Method */}
                <div className="mt-6">
                  <p className="text-xs font-bold text-[#14171F]">وسيلة الدفع المفضلة</p>
                  <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {PAYMENT_PROVIDERS.map((provider) => {
                      const isSelected = draftProviderId === provider.providerId;
                      return (
                        <button
                          key={provider.providerId}
                          type="button"
                          onClick={() => {
                            setDraftProviderId(provider.providerId);
                            setPrefsFeedback(null);
                          }}
                          className={`tap-press flex items-center justify-between gap-3 rounded-2xl border p-3.5 text-right ${
                            isSelected
                              ? 'border-2 border-[#8F1426] bg-[#FDF2F4]/40'
                              : 'border-[#14171F]/10 bg-[#F8F9FB]'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <ProviderIcon providerId={provider.providerId} />
                            <div>
                              <p className="text-xs font-bold text-[#14171F]">{provider.nameAr}</p>
                              <p className="text-[11px] font-medium text-[#6C7689]">
                                {provider.feeLabelAr}
                              </p>
                            </div>
                          </div>
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                              isSelected
                                ? 'border-[#8F1426] btn-crimson-gradient text-white'
                                : 'border-[#14171F]/20 bg-white'
                            }`}
                          >
                            {isSelected && <Check className="h-3 w-3" strokeWidth={3} />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {prefsFeedback && (
                  <p
                    role="status"
                    className="mt-4 rounded-xl border border-[#14171F]/10 bg-[#F4F6F9] px-4 py-2.5 text-xs font-bold text-[#14171F]"
                  >
                    {prefsFeedback}
                  </p>
                )}

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => void handleSavePreferences()}
                    disabled={isSavingPreferences}
                    data-testid="save-preferences-btn"
                    className="tap-press inline-flex min-h-[46px] items-center justify-center rounded-xl bg-[#14171F] px-6 text-sm font-bold text-white disabled:opacity-55"
                  >
                    {isSavingPreferences
                      ? 'جاري الحفظ...'
                      : canSyncGameAccount
                        ? 'حفظ وربط ID بحسابي'
                        : 'حفظ الإعدادات'}
                  </button>
                  <button
                    type="button"
                    onClick={onStartTopUp}
                    className="tap-press inline-flex min-h-[46px] items-center justify-center rounded-xl btn-crimson-gradient px-6 text-sm font-bold text-white"
                  >
                    الذهاب للشحن الآن
                  </button>
                </div>
              </section>
            )}
          </div>
        </div>
        )}
      </main>
    </div>
  );
}
