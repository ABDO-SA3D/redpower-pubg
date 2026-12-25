import { useEffect, useMemo, useState, type ReactNode } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  Download,
  Plus,
  QrCode,
  Shuffle,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { MagicCard } from './magicui/magic-card';
import { ShimmerButton } from './magicui/shimmer-button';
import {
  PUBG_OFFICIAL_AKM_CHARGE_ASSET,
  PUBG_OFFICIAL_BATTLEGROUNDS_ASSET,
  PUBG_OFFICIAL_PHARAOH_ASSET,
  PUBG_OFFICIAL_SQUAD_ASSET,
  PUBG_OFFICIAL_SUBZERO_ASSET,
  formatEgp,
  getCouponConditionLabelAr,
  type CouponOffer,
  type CouponUnlockCondition,
} from '../utils/storeData';
import {
  PROMO_SHAPES,
  PROMO_THEMES,
  renderPromoCardCanvasBlob,
  type PromoShapeId,
  type PromoThemeId,
} from './promoCardRenderer';

const PROMO_BG_PRESETS: ReadonlyArray<{ id: string; labelAr: string; src: string }> = [
  { id: 'pharaoh', labelAr: 'الفرعون', src: PUBG_OFFICIAL_PHARAOH_ASSET },
  { id: 'squad', labelAr: 'السكواد', src: PUBG_OFFICIAL_SQUAD_ASSET },
  { id: 'subzero', labelAr: 'الثلجي', src: PUBG_OFFICIAL_SUBZERO_ASSET },
  { id: 'battle', labelAr: 'الكلاسيكي', src: PUBG_OFFICIAL_BATTLEGROUNDS_ASSET },
];

const LEFT_FADE_MASK = {
  maskImage:
    'linear-gradient(to right, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.34) 55%, transparent 100%)',
  WebkitMaskImage:
    'linear-gradient(to right, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.34) 55%, transparent 100%)',
} as const;

const SHAPE_ICONS: Record<PromoShapeId, ReactNode> = {
  voucher: (
    <svg viewBox="0 0 26 18" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-4 w-5">
      <path d="M4.5 2.5h17a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-17a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2Z" />
      <path d="M9.5 3.5v11" strokeDasharray="2 2" />
      <circle cx="9.5" cy="2.5" r="1.7" fill="currentColor" stroke="none" />
      <circle cx="9.5" cy="15.5" r="1.7" fill="currentColor" stroke="none" />
    </svg>
  ),
  ticket: (
    <svg viewBox="0 0 26 18" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-4 w-5">
      <path d="M4 2.5h18a1.5 1.5 0 0 1 1.5 1.5v3.2a1.8 1.8 0 0 0 0 3.6V14A1.5 1.5 0 0 1 22 15.5H4A1.5 1.5 0 0 1 2.5 14v-3.2a1.8 1.8 0 0 0 0-3.6V4A1.5 1.5 0 0 1 4 2.5Z" />
      <path d="M2.8 10.5h20.4" strokeDasharray="2 2" />
      <path d="M10.5 13.2h5" strokeWidth="1.8" />
    </svg>
  ),
  glass: (
    <svg viewBox="0 0 26 18" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-4 w-5">
      <rect x="2.5" y="2.5" width="21" height="13" rx="3.5" />
      <path d="M7.5 15.5 12 2.5M12.5 15.5 17 2.5" strokeOpacity="0.45" />
      <path d="M7 6h5" strokeOpacity="0.8" />
    </svg>
  ),
  neon: (
    <svg viewBox="0 0 26 18" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-4 w-5">
      <rect x="3" y="3" width="20" height="12" rx="3.5" strokeOpacity="0.4" />
      <rect x="5" y="5" width="16" height="8" rx="2.2" />
      <path d="M9 9h8" strokeLinecap="round" strokeWidth="2" />
    </svg>
  ),
  blade: (
    <svg viewBox="0 0 26 18" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-4 w-5">
      <path d="M7 2.5h16.5v11L17 15.5H2.5v-11L7 2.5Z" />
      <path d="M7 2.5 2.5 7.2M19 15.5l4.5-4" strokeOpacity="0.6" />
      <path d="M12 9h8" strokeOpacity="0.75" />
    </svg>
  ),
  frame: (
    <svg viewBox="0 0 26 18" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-4 w-5">
      <rect x="2.5" y="2.5" width="21" height="13" rx="2.5" />
      <rect x="5.8" y="5.5" width="14.4" height="7" rx="1.5" strokeOpacity="0.55" />
      <circle cx="13" cy="9" r="1.3" fill="currentColor" stroke="none" />
    </svg>
  ),
  ribbon: (
    <svg viewBox="0 0 26 18" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-4 w-5">
      <rect x="2.5" y="2.5" width="21" height="13" rx="3" />
      <rect x="5" y="4.6" width="3.4" height="8.8" rx="1.4" fill="currentColor" stroke="none" />
      <path d="M12 7h8M12 11h5.5" strokeOpacity="0.75" />
    </svg>
  ),
  hud: (
    <svg viewBox="0 0 26 18" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-4 w-5">
      <path d="M5.5 2.5h18v11l-3 2h-18v-11l3-2Z" />
      <path d="M20.5 2.5h3M2.5 15.5h6M23.5 10v5.5" strokeOpacity="0.75" />
      <path d="M8 7h7M8 10h4.5" strokeOpacity="0.75" />
    </svg>
  ),
};

interface AdminCouponsStudioProps {
  coupons: readonly CouponOffer[];
  characters?: ReadonlyArray<{ id: string; labelAr: string; src: string }>;
  onSaveCoupon?: (coupon: CouponOffer, isNew: boolean) => Promise<void>;
  onDeleteCoupon?: (code: string) => Promise<void>;
  onUpdateCoupons?: (next: CouponOffer[]) => void;
}

export function AdminCouponsStudio({
  coupons,
  characters = [],
  onSaveCoupon,
  onDeleteCoupon,
  onUpdateCoupons,
}: AdminCouponsStudioProps) {
  const [code, setCode] = useState('RP25');
  const [titleAr, setTitleAr] = useState('على شحن شدات ببجي');
  const [discountEgp, setDiscountEgp] = useState('25');
  const [minOrderEgp, setMinOrderEgp] = useState('250');
  const [descriptionAr, setDescriptionAr] = useState('');
  const [condition, setCondition] = useState<CouponUnlockCondition>('all');
  const [conditionTarget, setConditionTarget] = useState('5');
  const [themeId, setThemeId] = useState<PromoThemeId>('redpower_qr');
  const artOptions = useMemo(() => {
    const seen = new Set<string>();
    const merged = [...characters.map((c) => ({ id: c.id, labelAr: c.labelAr, src: c.src })), ...PROMO_BG_PRESETS];
    return merged.filter((a) => a.src && !seen.has(a.src) && seen.add(a.src));
  }, [characters]);
  const [bgSrc, setBgSrc] = useState<string>(characters[0]?.src ?? PROMO_BG_PRESETS[0].src);
  const [shapeId, setShapeId] = useState<PromoShapeId>('ticket');
  const [includeQr, setIncludeQr] = useState(true);
  const cutoutCompanions = useMemo(
    () =>
      artOptions
        .filter(
          (a) =>
            /\.(png|webp)(\?|$)/i.test(a.src) ||
            a.src.startsWith('data:image/png') ||
            a.src.startsWith('data:image/webp'),
        )
        .map((a) => a.src),
    [artOptions],
  );
  const [previewUrl, setPreviewUrl] = useState<string>('');

  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [busy, setBusy] = useState(false);
  const [exportBusy, setExportBusy] = useState(false);
  const [copiedCard, setCopiedCard] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Saved Coupon Condition Editor
  const [editingCode, setEditingCode] = useState<string | null>(null);
  const [editCondType, setEditCondType] = useState<CouponUnlockCondition>('all');
  const [editCondTarget, setEditCondTarget] = useState('5');

  const safeCode = code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '') || 'RP25';
  const numericDiscount = Math.max(1, Math.round(Number(discountEgp) || 0));
  const numericMinOrder = Math.max(0, Math.round(Number(minOrderEgp) || 0));
  const numericTarget = Math.max(1, Math.round(Number(conditionTarget) || 1));
  const previewConditionLabel = getCouponConditionLabelAr(
    condition,
    condition === 'all' ? undefined : numericTarget,
  );
  const activeTheme = PROMO_THEMES.find((t) => t.id === themeId) ?? PROMO_THEMES[0];
  const activeShape = PROMO_SHAPES.find((s) => s.id === shapeId) ?? PROMO_SHAPES[0];

  // Live Scannable QR Code Generation
  useEffect(() => {
    let mounted = true;
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://redpower.store';
    const promoUrl = `${origin}/?coupon=${encodeURIComponent(safeCode)}`;
    void QRCode.toDataURL(promoUrl, {
      width: 640,
      margin: 1,
      color: { dark: '#14171F', light: '#FFFFFF' },
    })
      .then((url) => {
        if (mounted) setQrDataUrl(url);
      })
      .catch(() => {
        if (mounted) setQrDataUrl('');
      });
    return () => {
      mounted = false;
    };
  }, [safeCode]);

  // Live preview = same canvas renderer as the PNG export (debounced)
  useEffect(() => {
    if (!qrDataUrl) return;
    let cancelled = false;
    let objectUrl = '';
    const timer = window.setTimeout(() => {
      void renderPromoCardCanvasBlob({
        code: safeCode,
        titleAr: titleAr.trim() || 'عرض شحن حصري',
        descriptionAr,
        discountEgp: numericDiscount,
        minOrderEgp: numericMinOrder,
        conditionLabel: previewConditionLabel,
        themeId,
        shapeId,
        artSrc: bgSrc,
        companions: cutoutCompanions,
        includeQr,
        qrDataUrl,
      }).then((blob) => {
        if (!blob || cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return objectUrl;
        });
      });
    }, 180);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    qrDataUrl,
    safeCode,
    titleAr,
    descriptionAr,
    numericDiscount,
    numericMinOrder,
    previewConditionLabel,
    themeId,
    shapeId,
    bgSrc,
    cutoutCompanions,
    includeQr,
  ]);
  const handleGenerateRandomCode = () => {
    const prefixes = ['RP', 'PRO', 'VIP', 'WIN', 'UC'];
    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const num = Math.floor(10 + Math.random() * 89);
    setCode(`${prefix}${num}`);
  };

  const handleCreateCoupon = async () => {
    setFeedback(null);
    const cleanedCode = code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (cleanedCode.length < 3 || cleanedCode.length > 20) {
      setFeedback({ type: 'error', text: 'أدخل كود خصم صالح (3 إلى 20 حرفاً أو رقماً إنجليزياً).' });
      return;
    }
    if (numericDiscount < 1) {
      setFeedback({ type: 'error', text: 'أدخل قيمة خصم أكبر من صفر.' });
      return;
    }
    if (coupons.some((c) => c.code === cleanedCode)) {
      setFeedback({ type: 'error', text: 'هذا الكود موجود بالفعل — اختر كوداً مختلفاً.' });
      return;
    }

    const normalizedCondition: CouponUnlockCondition =
      condition === 'orders_count' && numericTarget === 1
        ? 'first_order'
        : condition === 'spend_amount' && numericTarget === 1000
          ? 'vip_1000'
          : condition;

    const autoDesc =
      descriptionAr.trim() ||
      `خصم فوري ${formatEgp(numericDiscount)} (${getCouponConditionLabelAr(
        normalizedCondition,
        condition === 'all' ? undefined : numericTarget,
      )}).`;

    const nextCoupon: CouponOffer = {
      code: cleanedCode,
      titleAr: titleAr.trim() || `خصم ${formatEgp(numericDiscount)}`,
      descriptionAr: autoDesc,
      discountEgp: numericDiscount,
      minOrderEgp: numericMinOrder,
      unlockCondition: normalizedCondition,
      ...(normalizedCondition === 'orders_count' || normalizedCondition === 'spend_amount'
        ? { unlockTargetValue: numericTarget }
        : {}),
      active: true,
    };

    setBusy(true);
    try {
      if (onSaveCoupon) {
        await onSaveCoupon(nextCoupon, true);
      } else {
        onUpdateCoupons?.([nextCoupon, ...coupons]);
      }
      setFeedback({
        type: 'success',
        text: `تم إنشاء وتفعيل الكوبون ${cleanedCode} بنجاح — يمكنك تحميل كارت العرض وإرساله الآن.`,
      });
    } catch {
      setFeedback({ type: 'error', text: 'تعذر حفظ الكوبون — تأكد من تسجيل الدخول بحساب الأدمن.' });
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadPromoImage = async (targetCoupon?: CouponOffer, copyMode = false) => {
    setExportBusy(true);
    try {
      const targetCode = targetCoupon?.code ?? safeCode;
      const origin = typeof window !== 'undefined' ? window.location.origin : 'https://redpower.store';
      const qr =
        targetCoupon || !qrDataUrl
          ? await QRCode.toDataURL(`${origin}/?coupon=${encodeURIComponent(targetCode)}`, {
              width: 640,
              margin: 1,
              color: { dark: '#14171F', light: '#FFFFFF' },
            })
          : qrDataUrl;

      const blob = await renderPromoCardCanvasBlob({
        code: targetCode,
        titleAr: targetCoupon?.titleAr ?? (titleAr.trim() || 'عرض خاص من Red Power'),
        descriptionAr: targetCoupon?.descriptionAr ?? descriptionAr,
        discountEgp: targetCoupon?.discountEgp ?? numericDiscount,
        minOrderEgp: targetCoupon?.minOrderEgp ?? numericMinOrder,
        conditionLabel: targetCoupon
          ? getCouponConditionLabelAr(targetCoupon.unlockCondition, targetCoupon.unlockTargetValue)
          : previewConditionLabel,
        themeId,
        shapeId,
        artSrc: bgSrc,
        companions: cutoutCompanions,
        includeQr,
        qrDataUrl: qr,
      });

      if (!blob) return;

      if (copyMode && navigator.clipboard && 'ClipboardItem' in window) {
        try {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          setCopiedCard(true);
          window.setTimeout(() => setCopiedCard(false), 2000);
          setFeedback({ type: 'success', text: 'تم نسخ صورة كارت العرض — الصقها مباشرة في واتساب.' });
          return;
        } catch {
          // Fallback to download below
        }
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `redpower-offer-${targetCode}.png`;
      a.click();
      URL.revokeObjectURL(url);
      setFeedback({
        type: 'success',
        text: `تم تحميل صورة العرض ${targetCode} بجودة عالية${includeQr ? ' مع QR Code' : ''}.`,
      });
    } finally {
      setExportBusy(false);
    }
  };

  const handleToggleCoupon = async (targetCode: string) => {
    const target = coupons.find((c) => c.code === targetCode);
    if (!target) return;
    const updated = { ...target, active: !target.active };
    try {
      if (onSaveCoupon) {
        await onSaveCoupon(updated, false);
      } else {
        onUpdateCoupons?.(coupons.map((c) => (c.code === targetCode ? updated : c)));
      }
    } catch {
      setFeedback({ type: 'error', text: `تعذر تحديث حالة الكوبون ${targetCode}.` });
    }
  };

  const handleSaveCondition = async (
    targetCode: string,
    cond: CouponUnlockCondition,
    targetVal: number,
  ) => {
    const target = coupons.find((c) => c.code === targetCode);
    if (!target) return;
    const cleanTarget = Math.max(1, Math.round(targetVal || 1));
    const normalized: CouponUnlockCondition =
      cond === 'orders_count' && cleanTarget === 1
        ? 'first_order'
        : cond === 'spend_amount' && cleanTarget === 1000
          ? 'vip_1000'
          : cond;

    const updated: CouponOffer = {
      ...target,
      unlockCondition: normalized,
      unlockTargetValue:
        normalized === 'orders_count' || normalized === 'spend_amount' ? cleanTarget : undefined,
    };

    try {
      if (onSaveCoupon) {
        await onSaveCoupon(updated, false);
      } else {
        onUpdateCoupons?.(coupons.map((c) => (c.code === targetCode ? updated : c)));
      }
      setEditingCode(null);
      setFeedback({ type: 'success', text: `تم تحديث شرط تفعيل الكوبون ${targetCode}.` });
    } catch {
      setFeedback({ type: 'error', text: `تعذر تحديث شرط الكوبون ${targetCode}.` });
    }
  };

  const handleDelete = async (targetCode: string) => {
    try {
      if (onDeleteCoupon) {
        await onDeleteCoupon(targetCode);
      } else {
        onUpdateCoupons?.(coupons.filter((c) => c.code !== targetCode));
      }
      setFeedback({ type: 'success', text: `تم حذف الكوبون ${targetCode}.` });
    } catch {
      setFeedback({ type: 'error', text: `تعذر حذف الكوبون ${targetCode}.` });
    }
  };

  const loadCouponIntoPreview = (c: CouponOffer) => {
    setCode(c.code);
    setTitleAr(c.titleAr);
    setDiscountEgp(String(c.discountEgp));
    setMinOrderEgp(String(c.minOrderEgp));
    setDescriptionAr(c.descriptionAr);
    setCondition(
      c.unlockCondition === 'first_order'
        ? 'orders_count'
        : c.unlockCondition === 'vip_1000'
          ? 'spend_amount'
          : c.unlockCondition,
    );
    setConditionTarget(
      String(
        c.unlockTargetValue ??
          (c.unlockCondition === 'first_order' ? 1 : c.unlockCondition === 'vip_1000' ? 1000 : 5),
      ),
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <section className="w-full space-y-5 text-right">
      {/* ==================== FULL-WIDTH RTL COUPON & QR PROMO CARD STUDIO ==================== */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* RIGHT: COMPACT DATA FORM (5 cols) */}
        <MagicCard className="xl:col-span-5">
        <div className="flex h-full flex-col p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 border-b border-[#14171F]/8 pb-2.5 dark:border-white/10">
            <div>
              <h2 className="font-display text-sm font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                استوديو الكوبونات والعروض
              </h2>
              <p className="mt-0.5 text-[10.5px] text-[#6C7689] dark:text-[#848FA3]">
                اكتب بيانات العرض — الكارت يتحدّث لحظياً
              </p>
            </div>
            <button
              type="button"
              onClick={handleGenerateRandomCode}
              className="tap-press inline-flex min-h-[30px] shrink-0 items-center gap-1.5 rounded-lg border border-[#14171F]/12 bg-[#F7F8FA] px-2.5 text-[10.5px] font-bold text-[#14171F] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
            >
              <Shuffle className="h-3.5 w-3.5" />
              <span>توليد كود</span>
            </button>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <label className="block">
              <span className="block text-[10.5px] font-bold text-[#475061] dark:text-[#B4BCCB]">
                كود الخصم
              </span>
              <input
                type="text"
                dir="ltr"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="RP25"
                className="font-mono-num mt-1 min-h-[36px] w-full rounded-lg border border-[#14171F]/12 bg-[#F7F8FA] px-2.5 text-left text-xs font-black tracking-wider text-[#14171F] focus-visible:border-[#8C0C10] focus-visible:outline-none dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
              />
            </label>

            <label className="block">
              <span className="block text-[10.5px] font-bold text-[#475061] dark:text-[#B4BCCB]">
                قيمة الخصم (ج.م)
              </span>
              <input
                type="number"
                min={1}
                dir="ltr"
                value={discountEgp}
                onChange={(e) => setDiscountEgp(e.target.value)}
                className="font-mono-num mt-1 min-h-[36px] w-full rounded-lg border border-[#14171F]/12 bg-[#F7F8FA] px-2.5 text-center text-xs font-black text-[#8C0C10] focus-visible:border-[#8C0C10] focus-visible:outline-none dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F28489]"
              />
            </label>

            <label className="col-span-2 block">
              <span className="block text-[10.5px] font-bold text-[#475061] dark:text-[#B4BCCB]">
                عنوان العرض (الجملة اللي هتظهر على الكارت)
              </span>
              <input
                type="text"
                value={titleAr}
                onChange={(e) => setTitleAr(e.target.value)}
                placeholder="عرض شحن السيزون الحصري"
                className="mt-1 min-h-[36px] w-full rounded-lg border border-[#14171F]/12 bg-[#F7F8FA] px-2.5 text-xs font-bold text-[#14171F] focus-visible:border-[#8C0C10] focus-visible:outline-none dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
              />
            </label>

            <label className="block">
              <span className="block text-[10.5px] font-bold text-[#475061] dark:text-[#B4BCCB]">
                الحد الأدنى للطلب (ج.م)
              </span>
              <input
                type="number"
                min={0}
                dir="ltr"
                value={minOrderEgp}
                onChange={(e) => setMinOrderEgp(e.target.value)}
                className="font-mono-num mt-1 min-h-[36px] w-full rounded-lg border border-[#14171F]/12 bg-[#F7F8FA] px-2.5 text-center text-xs font-bold text-[#14171F] focus-visible:border-[#8C0C10] focus-visible:outline-none dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
              />
            </label>

            <label className="block">
              <span className="block text-[10.5px] font-bold text-[#475061] dark:text-[#B4BCCB]">
                وصف قصير (اختياري)
              </span>
              <input
                type="text"
                value={descriptionAr}
                onChange={(e) => setDescriptionAr(e.target.value)}
                placeholder="مثال: لفترة محدودة"
                className="mt-1 min-h-[36px] w-full rounded-lg border border-[#14171F]/12 bg-[#F7F8FA] px-2.5 text-xs font-semibold text-[#14171F] focus-visible:border-[#8C0C10] focus-visible:outline-none dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
              />
            </label>
          </div>

          {/* Unlock Condition Selector */}
          <div className="rp-admin-subcard mt-3 rounded-xl p-2.5">
            <p className="text-[10.5px] font-bold text-[#6C7689] dark:text-[#848FA3]">
              قاعدة فتح الكوبون:
            </p>
            <div className="mt-1.5 grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'all', label: 'متاح للجميع' },
                  { id: 'orders_count', label: 'بعد عدد شحنات' },
                  { id: 'spend_amount', label: 'بعد مبلغ إنفاق' },
                ] as const
              ).map((opt) => {
                const active =
                  condition === opt.id ||
                  (opt.id === 'orders_count' && condition === 'first_order') ||
                  (opt.id === 'spend_amount' && condition === 'vip_1000');
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setCondition(opt.id);
                      if (opt.id === 'orders_count') setConditionTarget('5');
                      if (opt.id === 'spend_amount') setConditionTarget('1000');
                    }}
                    className={`tap-press rounded-lg py-1.5 text-[11px] font-bold transition-all ${
                      active
                        ? 'bg-[#14171F] text-white dark:bg-[#F2F4F8] dark:text-[#14171F]'
                        : 'border border-[#14171F]/10 bg-white text-[#475061] dark:border-white/10 dark:bg-[#141822] dark:text-[#B4BCCB]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {condition !== 'all' && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="text-[10.5px] font-bold text-[#475061] dark:text-[#B4BCCB]">
                  {condition === 'orders_count' || condition === 'first_order'
                    ? 'عدد الشحنات:'
                    : 'إجمالي الشحن (ج.م):'}
                </span>
                {(condition === 'orders_count' || condition === 'first_order'
                  ? ['1', '3', '5', '10']
                  : ['500', '1000', '2500', '5000']
                ).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setConditionTarget(preset)}
                    className={`tap-press rounded-md px-2 py-0.5 text-[10.5px] font-bold ${
                      conditionTarget === preset
                        ? 'bg-[#8C0C10] text-white'
                        : 'bg-white text-[#475061] dark:bg-[#141822] dark:text-[#B4BCCB]'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
                <input
                  type="number"
                  min={1}
                  dir="ltr"
                  value={conditionTarget}
                  onChange={(e) => setConditionTarget(e.target.value)}
                  className="font-mono-num min-h-[28px] w-16 rounded-md border border-[#14171F]/14 bg-white px-2 text-center text-[11px] font-extrabold text-[#14171F] dark:border-white/14 dark:bg-[#141822] dark:text-[#F2F4F8]"
                />
              </div>
            )}
          </div>

          {/* Optional QR toggle */}
          <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-[#14171F]/10 bg-[#F7F8FA] px-2.5 py-1.5 dark:border-white/10 dark:bg-[#1B202D]">
            <label className="flex cursor-pointer items-center gap-2 text-[11px] font-bold text-[#475061] dark:text-[#B4BCCB]">
              <input
                type="checkbox"
                checked={includeQr}
                onChange={(e) => setIncludeQr(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#8C0C10]"
              />
              <QrCode className="h-3.5 w-3.5" />
              <span>إضافة QR Code داخل الكارت</span>
            </label>
            <span className="text-[10px] font-semibold text-[#6C7689] dark:text-[#848FA3]">
              {includeQr ? 'مفعّل' : 'غير مفعّل'}
            </span>
          </div>

          <ShimmerButton
            type="button"
            disabled={busy}
            onClick={() => void handleCreateCoupon()}
            className="mt-3 min-h-[40px] w-full text-xs"
          >
            <Plus className="h-4 w-4" />
            <span>{busy ? 'جاري الحفظ...' : 'إنشاء وتفعيل الكوبون'}</span>
          </ShimmerButton>

          {feedback && (
            <p
              className={`mt-2.5 rounded-lg px-3 py-2 text-[11px] font-bold ${
                feedback.type === 'success'
                  ? 'bg-[#14171F] text-white dark:bg-[#F2F4F8] dark:text-[#14171F]'
                  : 'btn-crimson-gradient text-white'
              }`}
            >
              {feedback.text}
            </p>
          )}
        </div>
        </MagicCard>

        {/* LEFT: LARGE LIVE PROMO CARD PREVIEW + EXPORT (7 cols) */}
        <MagicCard className="xl:col-span-7">
        <div className="flex h-full flex-col p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#14171F]/8 pb-2.5 dark:border-white/10">
            <div className="flex items-center gap-2">
              <QrCode className="h-4 w-4 text-[#8C0C10]" />
              <h3 className="font-display text-xs font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                المعاينة الحية لكارت العرض
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
              <span className="rounded-md bg-[#8C0C10]/10 px-2 py-0.5 text-[#8C0C10] dark:bg-[#F28489]/15 dark:text-[#F28489]">
                {activeTheme.labelAr} • {activeShape.labelAr}
              </span>
              <span className="rounded-md bg-[#14171F]/[0.06] px-2 py-0.5 text-[#475061] dark:bg-white/10 dark:text-[#B4BCCB]">
                1200 × 630 HD
              </span>
            </div>
          </div>

          <div className="mt-3 flex flex-1 items-center justify-center overflow-hidden rounded-[18px] border border-[#14171F]/10 bg-[#0B0D12] dark:border-white/10">
            {previewUrl ? (
              <img src={previewUrl} alt="معاينة كارت العرض" className="block w-full" />
            ) : (
              <div className="flex aspect-[1200/630] w-full items-center justify-center text-[#6C7689]">
                <QrCode className="h-8 w-8 animate-pulse" />
              </div>
            )}
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={exportBusy}
              onClick={() => void handleDownloadPromoImage(undefined, false)}
              className="tap-press btn-crimson-gradient inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold text-white disabled:opacity-60"
            >
              <Download className="h-4 w-4" />
              <span>تحميل صورة العرض</span>
            </button>
            <button
              type="button"
              disabled={exportBusy}
              onClick={() => void handleDownloadPromoImage(undefined, true)}
              className="tap-press inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-[#14171F] px-3 text-xs font-bold text-white disabled:opacity-60 dark:bg-[#F2F4F8] dark:text-[#14171F]"
            >
              {copiedCard ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              <span>{copiedCard ? 'تم النسخ!' : 'نسخ للواتساب'}</span>
            </button>
          </div>

          <p className="mt-2 text-center text-[10px] font-semibold leading-relaxed text-[#6C7689] dark:text-[#848FA3]">
            ثيم «ريد باور + QR الرسمي» ينتج تذكرة خصم مطابقة لهوية المتجر مع QR Code قابل للمسح وشعارات الدفع.
          </p>
        </div>
        </MagicCard>
      </div>

      {/* ==================== STYLE STRIP: THEME × SHAPE × CHARACTER ==================== */}
      <div className="rp-admin-surface rounded-[24px] p-3.5">
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-12 md:items-start">
          {/* Themes */}
          <div className="md:col-span-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10.5px] font-bold text-[#6C7689] dark:text-[#848FA3]">
                ثيم الألوان ({PROMO_THEMES.length})
              </p>
              <span className="text-[10px] font-bold text-[#8C0C10] dark:text-[#F28489]">
                {activeTheme.labelAr} · {activeTheme.isLight ? 'فاتح' : 'داكن'}
              </span>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {PROMO_THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setThemeId(t.id)}
                  title={t.labelAr}
                  aria-label={t.labelAr}
                  className={`tap-press relative h-8 w-8 rounded-full border-2 transition-all ${
                    themeId === t.id
                      ? 'scale-110 border-[#8C0C10] ring-2 ring-[#8C0C10]/30 dark:border-[#F28489]'
                      : 'border-white/80 opacity-80 hover:opacity-100 dark:border-white/20'
                  }`}
                  style={{ background: t.swatch }}
                >
                  {themeId === t.id && (
                    <Check
                      className={`absolute inset-0 m-auto h-3.5 w-3.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)] ${
                        t.isLight ? 'text-[#14171F]' : 'text-white'
                      }`}
                    />
                  )}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-[10px] font-semibold text-[#6C7689] dark:text-[#848FA3]">
              {PROMO_THEMES.length} ثيمات × {PROMO_SHAPES.length} أشكال = {PROMO_THEMES.length * PROMO_SHAPES.length} ستايل جاهز
            </p>
          </div>

          {/* Shapes */}
          <div className="md:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10.5px] font-bold text-[#6C7689] dark:text-[#848FA3]">
                شكل الكارت ({PROMO_SHAPES.length})
              </p>
              <span className="truncate text-[10px] font-semibold text-[#6C7689] dark:text-[#848FA3]">
                {activeShape.descAr}
              </span>
            </div>
            <div className="mt-1.5 grid grid-cols-4 gap-1.5 sm:grid-cols-8">
              {PROMO_SHAPES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setShapeId(s.id)}
                  title={s.descAr}
                  className={`tap-press flex flex-col items-center justify-center gap-0.5 rounded-lg border px-0.5 py-1 text-[9.5px] font-bold leading-tight transition-all ${
                    shapeId === s.id
                      ? 'border-[#8C0C10] bg-[#8C0C10]/10 text-[#8C0C10] dark:border-[#F28489] dark:text-[#F28489]'
                      : 'border-[#14171F]/10 bg-[#F7F8FA] text-[#475061] dark:border-white/10 dark:bg-[#1B202D] dark:text-[#B4BCCB]'
                  }`}
                >
                  {SHAPE_ICONS[s.id]}
                  <span>{s.labelAr}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Character */}
          <div className="md:col-span-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10.5px] font-bold text-[#6C7689] dark:text-[#848FA3]">
                الشخصية الرئيسية ({artOptions.length})
              </p>
              <span className="text-[10px] font-semibold text-[#6C7689] dark:text-[#848FA3]">
                + ميكس تلقائي
              </span>
            </div>
            <div className="rp-thin-scroll mt-1.5 flex gap-1.5 overflow-x-auto pb-1">
              {artOptions.map((art) => (
                <button
                  key={art.id}
                  type="button"
                  onClick={() => setBgSrc(art.src)}
                  title={art.labelAr}
                  className={`relative h-12 w-16 shrink-0 overflow-hidden rounded-lg border transition-all ${
                    bgSrc === art.src
                      ? 'border-[#8C0C10] ring-2 ring-[#8C0C10]/35'
                      : 'border-[#14171F]/12 opacity-75 hover:opacity-100 dark:border-white/12'
                  }`}
                >
                  <img src={art.src} alt={art.labelAr} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>


      {/* ==================== SAVED COUPONS LIST WITH LEFT-FADED PUBG BACKGROUNDS ==================== */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="font-display text-sm font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
            الكوبونات والعروض الحالية ({coupons.length})
          </h3>
          <span className="text-[11px] font-semibold text-[#6C7689] dark:text-[#848FA3]">
            {coupons.filter((c) => c.active).length} مفعّل حالياً
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {coupons.map((coupon, idx) => {
            const cardArt =
              idx % 3 === 0
                ? PUBG_OFFICIAL_PHARAOH_ASSET
                : idx % 3 === 1
                  ? PUBG_OFFICIAL_SQUAD_ASSET
                  : PUBG_OFFICIAL_AKM_CHARGE_ASSET;
            const isEditingThis = editingCode === coupon.code;
            const condLabel = getCouponConditionLabelAr(
              coupon.unlockCondition,
              coupon.unlockTargetValue,
            );

            return (
              <MagicCard
                key={coupon.code}
                className={coupon.active ? '' : 'opacity-65'}
              >
              <article className="relative overflow-hidden p-5">
                {/* Clean Left-Faded Background Artwork (Never Clutters Text on Right) */}
                <img
                  src={cardArt}
                  alt=""
                  aria-hidden="true"
                  style={LEFT_FADE_MASK}
                  className="pointer-events-none absolute inset-y-0 left-0 h-full w-[58%] object-cover object-left opacity-[0.16] dark:opacity-[0.22]"
                />

                <div className="relative z-10">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          dir="ltr"
                          className="font-mono-num rounded-lg bg-[#14171F] px-2.5 py-1 text-xs font-black tracking-wider text-white dark:bg-[#F2F4F8] dark:text-[#14171F]"
                        >
                          {coupon.code}
                        </span>
                        <span className="font-display text-sm font-black text-[#8C0C10] dark:text-[#F28489]">
                          خصم {formatEgp(coupon.discountEgp)}
                        </span>
                      </div>
                      <h4 className="font-display mt-2 text-sm font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                        {coupon.titleAr}
                      </h4>
                      <p className="mt-0.5 text-xs text-[#6C7689] dark:text-[#848FA3]">
                        {coupon.descriptionAr}
                      </p>
                    </div>

                    {/* Active Switch + Delete */}
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={coupon.active}
                        aria-label={coupon.active ? `إيقاف ${coupon.code}` : `تفعيل ${coupon.code}`}
                        onClick={() => void handleToggleCoupon(coupon.code)}
                        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                          coupon.active ? 'bg-[#8C0C10]' : 'bg-[#CBD5E1] dark:bg-white/20'
                        }`}
                      >
                        <span
                          className={`h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                            coupon.active ? '-translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleDelete(coupon.code)}
                        aria-label={`حذف كوبون ${coupon.code}`}
                        className="tap-press flex h-8 w-8 items-center justify-center rounded-lg bg-[#14171F]/[0.06] text-[#B5141C] dark:bg-white/10 dark:text-[#F28489]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Metadata & Quick Actions */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#14171F]/8 pt-3 dark:border-white/10">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                      <span className="rounded-lg bg-[#14171F]/[0.06] px-2.5 py-1 text-[#14171F] dark:bg-white/10 dark:text-[#F2F4F8]">
                        {condLabel}
                      </span>
                      {coupon.minOrderEgp > 0 && (
                        <span className="rounded-lg bg-[#B8862B]/15 px-2 py-1 text-[#8A6116] dark:text-[#DFB962]">
                          حد أدنى {formatEgp(coupon.minOrderEgp)}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => loadCouponIntoPreview(coupon)}
                        title="فتح في المعاينة"
                        className="tap-press inline-flex items-center gap-1 rounded-lg border border-[#14171F]/12 bg-white px-2.5 py-1 text-[11px] font-bold text-[#14171F] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        <span>معاينة</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDownloadPromoImage(coupon, false)}
                        title="تحميل صورة العرض مع QR"
                        className="tap-press inline-flex items-center gap-1 rounded-lg bg-[#14171F] px-2.5 py-1 text-[11px] font-bold text-white dark:bg-[#F2F4F8] dark:text-[#14171F]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>PNG</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (isEditingThis) {
                            setEditingCode(null);
                          } else {
                            setEditingCode(coupon.code);
                            setEditCondType(
                              coupon.unlockCondition === 'first_order'
                                ? 'orders_count'
                                : coupon.unlockCondition === 'vip_1000'
                                  ? 'spend_amount'
                                  : coupon.unlockCondition,
                            );
                            setEditCondTarget(
                              String(
                                coupon.unlockTargetValue ??
                                  (coupon.unlockCondition === 'first_order'
                                    ? 1
                                    : coupon.unlockCondition === 'vip_1000'
                                      ? 1000
                                      : 5),
                              ),
                            );
                          }
                        }}
                        className="tap-press inline-flex items-center gap-1 rounded-lg border border-[#14171F]/12 bg-white px-2.5 py-1 text-[11px] font-bold text-[#14171F] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                      >
                        <SlidersHorizontal className="h-3 w-3" />
                        <span>الشرط</span>
                      </button>
                    </div>
                  </div>

                  {isEditingThis && (
                    <div className="rp-admin-subcard mt-3 space-y-2.5 rounded-xl p-3">
                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            { id: 'all', label: 'للجميع' },
                            { id: 'orders_count', label: 'بعد شحنات' },
                            { id: 'spend_amount', label: 'بعد مبلغ' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setEditCondType(opt.id);
                              if (opt.id === 'orders_count' && Number(editCondTarget) > 50)
                                setEditCondTarget('5');
                              if (opt.id === 'spend_amount' && Number(editCondTarget) < 50)
                                setEditCondTarget('1000');
                            }}
                            className={`tap-press rounded-lg py-1.5 text-[11px] font-bold ${
                              editCondType === opt.id
                                ? 'bg-[#14171F] text-white dark:bg-[#F2F4F8] dark:text-[#14171F]'
                                : 'bg-white text-[#475061] dark:bg-[#141822] dark:text-[#B4BCCB]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>

                      {editCondType !== 'all' && (
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-bold text-[#6C7689]">
                            {editCondType === 'orders_count' ? 'عدد الشحنات:' : 'المبلغ (ج.م):'}
                          </span>
                          <input
                            type="number"
                            min={1}
                            dir="ltr"
                            value={editCondTarget}
                            onChange={(e) => setEditCondTarget(e.target.value)}
                            className="font-mono-num min-h-[32px] w-24 rounded-lg border border-[#14171F]/14 bg-white px-2 text-center text-xs font-bold text-[#14171F] dark:border-white/14 dark:bg-[#141822] dark:text-[#F2F4F8]"
                          />
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          void handleSaveCondition(coupon.code, editCondType, Number(editCondTarget))
                        }
                        className="tap-press btn-crimson-gradient inline-flex min-h-[34px] w-full items-center justify-center rounded-lg text-xs font-bold text-white"
                      >
                        حفظ الشرط الجديد
                      </button>
                    </div>
                  )}
                </div>
              </article>
              </MagicCard>
            );
          })}
        </div>
      </div>
    </section>
  );
}
