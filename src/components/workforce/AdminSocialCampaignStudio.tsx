import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  Megaphone,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import {
  PricingEngine,
  type LiveStoreContextSnapshot,
  type PricingEngineConfig,
} from '../../../shared/workforce/index';
import type { CouponOffer } from '../../utils/storeData';

interface AdminSocialCampaignStudioProps {
  liveContext: LiveStoreContextSnapshot;
  pricingConfig: PricingEngineConfig;
  onSaveCoupon?: (coupon: CouponOffer, isNew: boolean) => Promise<void>;
}

function cleanWaPhone(raw?: string): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '201025277892';
  return digits.startsWith('01') && digits.length === 11 ? `2${digits}` : digits;
}

export function AdminSocialCampaignStudio({
  liveContext,
  pricingConfig,
  onSaveCoupon,
}: AdminSocialCampaignStudioProps) {
  const matrix = useMemo(
    () => PricingEngine.buildMatrix(liveContext.midasbuyTiers, pricingConfig),
    [liveContext.midasbuyTiers, pricingConfig],
  );

  const [packId, setPackId] = useState('uc-660');
  const [angle, setAngle] = useState<'savings' | 'royalepass' | 'speed'>('savings');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Profit-Safe Live Coupon Publisher State
  const [couponCode, setCouponCode] = useState('RPWIN15');
  const [couponTitle, setCouponTitle] = useState('خصم فوري آمن لباقات الرويال باس');
  const [couponDiscountEgp, setCouponDiscountEgp] = useState(15);
  const [couponMinOrderEgp, setCouponMinOrderEgp] = useState(495);
  const [publishingCoupon, setPublishingCoupon] = useState(false);
  const [couponStatusMsg, setCouponStatusMsg] = useState<string | null>(null);

  const row = matrix.find((r) => r.packageId === packId) ?? matrix[2] ?? matrix[0];
  const saveEgp = Math.max(10, Math.round(row.customerSavingsVsEgyptAvgEgp));
  const displayPrice = row.recommendedSellingPriceEgp;

  const couponSafety = useMemo(
    () => PricingEngine.evaluateCouponSafety(matrix, couponDiscountEgp, couponMinOrderEgp),
    [matrix, couponDiscountEgp, couponMinOrderEgp],
  );

  const fbPost =
    angle === 'savings'
      ? `🔥 ليه تدفع ${row.egyptDirectAvgEgp} ج.م في ${row.totalUc} شدة لما تقدر تشحنها من Red Power بـ ${displayPrice} ج.م بس وتوفّر ${saveEgp} ج.م؟!\n\n✅ شحن رسمي بالـ Player ID فقط (بدون باسورد أو إيميل نهائي)\n⚡ تسليم خلال 10–15 دقيقة مع رقم تتبع لحظي\n💳 إنستا باي 0 عمولة + فودافون وأورنج واتصالات كاش\n\n👇 اشحن دلوقتي من الموقع مباشرة:\nhttps://redpowe.app/\n#ببجي_موبايل #شحن_شدات_ببجي #شحن_ببجي_مصر #RedPowerEgypt`
      : angle === 'royalepass'
        ? `👑 الرويال باس الجديد مستنيك! اشحن ${row.totalUc} UC بـ ${displayPrice} ج.م فقط وانزل السيزون بأقوى سكنات!\n\n✅ بالـ ID فقط وأمان 100%\n⚡ شحن سريع خلال 10 دقايق قبل ما السكواد يبدأ الجيم\n💳 إنستا باي 0 عمولة · المحافظ المصرية\n🔗 https://redpowe.app/\n#رويال_باس #ببجي_مصر #RedPowerEgypt`
        : `⚡ أسرع شحن شدات ببجي في مصر بالـ ID فقط — ${row.totalUc} UC بـ ${displayPrice} ج.م!\n\n🔒 بتدخل الـ ID بيظهر اسم حسابك قدامك فوراً للتأكد قبل الدفع\n📍 بتتابع حالة طلبك خطوة بخطوة من لحظة التحويل لحد ما الشدات تنزل\n🔗 جرب بنفسك دلوقتي: https://redpowe.app/`;

  const reelsScript = [
    `[0:00–0:02 | هوك]: "استنى قبل ما تشحن ${row.totalUc} شدة بـ ${row.egyptDirectAvgEgp} جنيه!"`,
    `[0:03–0:10 | المقارنة]: "في Red Power Egypt بتشحن ${row.totalUc} UC بـ ${displayPrice} جنيه بس — يعني توفير ${saveEgp} جنيه صافي!"`,
    `[0:11–0:18 | الأمان]: "بالـ ID فقط، اسمك بيظهر قدامك، بتحول إنستا باي 0 عمولة وتتابع طلبك لايف."`,
    `[0:19–0:25 | CTA]: "اللينك في البايو redpowe.app — اكتب في الكومنت محتاج كام شدة للسيزون!"`,
  ].join('\n');

  const waBroadcast = `🔥 عرض Red Power النهارده:\n🎮 ${row.totalUc} UC بـ ${displayPrice} ج.م فقط (وفّر ${saveEgp} ج.م عن متوسط مصر)\n⚡ شحن بالـ ID فقط خلال 10 دقائق · إنستا باي 0 عمولة\n🔗 https://redpowe.app/`;
  const waUrl = `https://wa.me/${cleanWaPhone(liveContext.whatsappNumber)}?text=${encodeURIComponent(waBroadcast)}`;

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1400);
  };

  const handlePublishCoupon = async () => {
    if (!onSaveCoupon || !couponSafety.isSafe) return;
    const cleanCode = couponCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (cleanCode.length < 2) return;
    setPublishingCoupon(true);
    setCouponStatusMsg(null);
    try {
      await onSaveCoupon(
        {
          code: cleanCode,
          titleAr: couponTitle.trim() || `خصم ${couponDiscountEgp} ج.م`,
          discountEgp: Math.max(1, Math.round(couponDiscountEgp)),
          minOrderEgp: Math.max(0, Math.round(couponMinOrderEgp)),
          descriptionAr: `خصم فوري آمن ${couponDiscountEgp} ج.م للطلبات بداية من ${couponMinOrderEgp} ج.م (مدقق بـ PricingEngine).`,
          active: true,
          unlockCondition: 'all',
        },
        true,
      );
      setCouponStatusMsg(`تم نشر الكوبون الآمن ${cleanCode} في Firebase مباشرة!`);
    } catch {
      setCouponStatusMsg('تعذر حفظ الكوبون — تأكد من تسجيل الدخول بحساب الأدمن.');
    } finally {
      setPublishingCoupon(false);
    }
  };

  return (
    <div data-testid="social-campaign-studio" className="mx-auto max-w-5xl space-y-4">
      {/* Multi-Platform Instant Generator */}
      <div className="rounded-[24px] border border-[#14171F]/10 bg-white/95 p-4 shadow-xs backdrop-blur-md sm:p-5 dark:border-white/10 dark:bg-[#141822]/92">
        <div className="flex flex-col items-center gap-3 border-b border-[#14171F]/8 pb-3.5 text-center dark:border-white/10">
          <div className="flex items-center justify-center gap-2">
            <Megaphone className="h-4.5 w-4.5 text-[#990F17]" />
            <h3 className="font-display text-sm font-black text-[#0F172A] dark:text-[#F2F4F8]">
              استوديو الحملات والنشر الفوري (متزامن مع PricingEngine)
            </h3>
          </div>
          <p className="text-[11px] text-[#5B6478] dark:text-[#94A0B4]">
            ذروة النشر في مصر: فيسبوك 5:30 م · Reels & TikTok 9:30 م · واتساب 10:00 م بتوقيت القاهرة.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <select
              value={packId}
              onChange={(e) => setPackId(e.target.value)}
              className="min-h-[34px] rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-2.5 text-xs font-bold dark:border-white/12 dark:bg-[#1B202D]"
            >
              {matrix.map((r) => (
                <option key={r.packageId} value={r.packageId}>
                  {r.labelAr} ({r.recommendedSellingPriceEgp} ج.م)
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1 rounded-xl bg-[#F4F6F9] p-0.5 dark:bg-[#0E1118]">
              {(
                [
                  { id: 'savings', label: 'توفير السعر' },
                  { id: 'royalepass', label: 'رويال باس' },
                  { id: 'speed', label: 'الأمان والسرعة' },
                ] as const
              ).map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setAngle(a.id)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold ${
                    angle === a.id
                      ? 'bg-white text-[#14171F] shadow-2xs dark:bg-[#1B202D] dark:text-white'
                      : 'text-[#5A6476] dark:text-[#94A0B4]'
                  }`}
                >
                  {a.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-3">
          {[
            { key: 'fb', title: 'منشور فيسبوك وجروبات الجيمينج', time: '05:30 م القاهرة', body: fbPost },
            { key: 'reels', title: 'سكريبت Reels / TikTok (25 ثانية)', time: '09:30 م القاهرة', body: reelsScript },
            { key: 'wa', title: 'حالة وبرودكاست واتساب', time: '10:00 م القاهرة', body: waBroadcast, waUrl },
          ].map((card) => (
            <div
              key={card.key}
              className="flex flex-col justify-between gap-2.5 rounded-2xl border border-[#14171F]/8 bg-[#F7F8FA] p-3.5 dark:border-white/10 dark:bg-[#1B202D]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                    {card.title}
                  </p>
                  <span className="rounded-md bg-[#15803D]/12 px-1.5 py-0.5 text-[9.5px] font-extrabold text-[#15803D] dark:text-[#86EFAC]">
                    {card.time}
                  </span>
                </div>
                <pre className="mt-2 max-h-44 overflow-auto whitespace-pre-wrap rounded-xl bg-white p-2.5 text-[11px] leading-relaxed text-[#374151] dark:bg-[#0E1118] dark:text-[#D5DCE8]">
                  {card.body}
                </pre>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopy(card.key, card.body)}
                  className="tap-press inline-flex items-center gap-1 rounded-xl border border-[#14171F]/12 bg-white px-3 py-1.5 text-[11px] font-extrabold dark:border-white/12 dark:bg-[#141822]"
                >
                  {copiedKey === card.key ? (
                    <Check className="h-3.5 w-3.5 text-[#15803D]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copiedKey === card.key ? 'تم النسخ' : 'نسخ النص'}</span>
                </button>
                {card.waUrl && (
                  <a
                    href={card.waUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="tap-press inline-flex items-center gap-1 rounded-xl bg-[#15803D] px-3 py-1.5 text-[11px] font-extrabold text-white"
                  >
                    <span>فتح واتساب</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Profit-Safe Live Coupon Publisher (Direct Firestore Integration) */}
      <div className="rounded-[22px] border border-[#14171F]/10 bg-white/85 p-4 backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/85">
        <div className="flex items-center gap-2">
          <Tag className="h-4.5 w-4.5 text-[#9A6E1B] dark:text-[#DFB962]" />
          <div>
            <h3 className="font-display text-sm font-black text-[#14171F] dark:text-[#F2F4F8]">
              ناشر الكوبونات المحمية للربح (حماية تلقائية ضد الخصم الخاسر)
            </h3>
            <p className="text-[11px] text-[#5A6476] dark:text-[#94A0B4]">
              يفحص أي كوبون ضد معادلات PricingEngine ويمنع نشره لو كان سيحقق خسارة على أي باقة مؤهلة.
            </p>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-4">
          <label className="block">
            <span className="mb-1 block text-[10px] font-bold text-[#6C7689]">كود الكوبون</span>
            <input
              type="text"
              dir="ltr"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
              className="font-mono-num min-h-[36px] w-full rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-xs font-black dark:border-white/12 dark:bg-[#1B202D]"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[10px] font-bold text-[#6C7689]">عنوان العرض</span>
            <input
              type="text"
              value={couponTitle}
              onChange={(e) => setCouponTitle(e.target.value)}
              className="min-h-[36px] w-full rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-xs font-semibold dark:border-white/12 dark:bg-[#1B202D]"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[10px] font-bold text-[#6C7689]">قيمة الخصم (ج.م)</span>
            <input
              type="number"
              dir="ltr"
              min="1"
              max="500"
              value={couponDiscountEgp}
              onChange={(e) => setCouponDiscountEgp(Math.max(1, Number(e.target.value) || 1))}
              className="font-mono-num min-h-[36px] w-full rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-xs font-black dark:border-white/12 dark:bg-[#1B202D]"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[10px] font-bold text-[#6C7689]">الحد الأدنى للطلب (ج.م)</span>
            <input
              type="number"
              dir="ltr"
              min="0"
              max="50000"
              value={couponMinOrderEgp}
              onChange={(e) => setCouponMinOrderEgp(Math.max(0, Number(e.target.value) || 0))}
              className="font-mono-num min-h-[36px] w-full rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-xs font-black dark:border-white/12 dark:bg-[#1B202D]"
            />
          </label>
        </div>

        <div
          className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-3 text-xs ${
            couponSafety.isSafe
              ? 'border-[#15803D]/25 bg-[#15803D]/[0.07] text-[#15803D] dark:text-[#86EFAC]'
              : 'border-[#B5141C]/25 bg-[#B5141C]/[0.07] text-[#8C0C10] dark:text-[#F28489]'
          }`}
        >
          <div className="flex items-start gap-2">
            {couponSafety.isSafe ? (
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <p className="font-extrabold leading-relaxed">{couponSafety.verdictAr}</p>
          </div>

          <div className="flex items-center gap-2">
            {!couponSafety.isSafe && (
              <button
                type="button"
                onClick={() => setCouponMinOrderEgp(couponSafety.recommendedMinOrderEgp)}
                className="tap-press rounded-xl border border-current px-3 py-1.5 text-[11px] font-extrabold"
              >
                ضبط الحد الأدنى إلى {couponSafety.recommendedMinOrderEgp} ج.م
              </button>
            )}
            {onSaveCoupon && (
              <button
                type="button"
                disabled={!couponSafety.isSafe || publishingCoupon}
                onClick={() => void handlePublishCoupon()}
                className="tap-press btn-crimson-gradient rounded-xl px-4 py-1.5 text-xs font-extrabold text-white disabled:opacity-45"
              >
                {publishingCoupon ? 'جاري النشر...' : 'نشر الكوبون في المتجر'}
              </button>
            )}
          </div>
        </div>

        {couponStatusMsg && (
          <p className="mt-2 text-xs font-extrabold text-[#15803D] dark:text-[#86EFAC]">
            {couponStatusMsg}
          </p>
        )}
      </div>
    </div>
  );
}
