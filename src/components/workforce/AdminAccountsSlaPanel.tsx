import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Clock,
  Copy,
  ExternalLink,
  MessageCircle,
  ShieldCheck,
  Wallet,
  Zap,
} from 'lucide-react';
import {
  PricingEngine,
  type LiveStoreContextSnapshot,
  type PricingEngineConfig,
} from '../../../shared/workforce/index';
import type { StoreOrder } from '../../utils/storeData';

interface AdminAccountsSlaPanelProps {
  orders: readonly StoreOrder[];
  liveContext: LiveStoreContextSnapshot;
  pricingConfig: PricingEngineConfig;
  autoApproveReassurance: boolean;
  onToggleAutoReassurance: (enabled: boolean) => void;
  onJumpToOrder: (order: StoreOrder) => void;
  onRunChainB: () => void;
}

function cleanWaPhone(raw?: string, fallback = '201025277892'): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return fallback;
  if (digits.startsWith('01') && digits.length === 11) return `2${digits}`;
  if (digits.startsWith('20')) return digits;
  return digits.length >= 10 ? digits : fallback;
}

function getWaitMinutes(iso: string): number {
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return 0;
  return Math.max(0, Math.round((Date.now() - ts) / 60_000));
}

export function AdminAccountsSlaPanel({
  orders,
  liveContext,
  pricingConfig,
  autoApproveReassurance,
  onToggleAutoReassurance,
  onJumpToOrder,
  onRunChainB,
}: AdminAccountsSlaPanelProps) {
  const [slaMinutes, setSlaMinutes] = useState(10);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const matrix = useMemo(
    () => PricingEngine.buildMatrix(liveContext.midasbuyTiers, pricingConfig),
    [liveContext.midasbuyTiers, pricingConfig],
  );

  const p60 = matrix.find((r) => r.packageId === 'uc-60') ?? matrix[0];
  const p660 = matrix.find((r) => r.packageId === 'uc-660') ?? matrix[2] ?? matrix[0];

  const activeQueue = useMemo(
    () =>
      orders
        .filter((o) => o.status === 'pending_review' || o.status === 'processing')
        .map((order) => {
          const waitMin = getWaitMinutes(order.createdAtIso);
          const matched = matrix.find(
            (r) => r.totalUc === order.totalUc || r.ucAmount === order.totalUc,
          );
          const estCost = matched ? matched.effectiveLandedCostEgp : Math.round(order.totalEgp * 0.92);
          const estProfit = Math.round((order.totalEgp - estCost) * 100) / 100;
          return { order, waitMin, estCost, estProfit };
        })
        .sort((a, b) => b.waitMin - a.waitMin),
    [orders, matrix],
  );

  const delayedOrders = activeQueue.filter((item) => item.waitMin >= slaMinutes);

  const financialDigest = useMemo(() => {
    const completed = orders.filter((o) => o.status === 'completed');
    const instapay = completed
      .filter((o) => o.paymentMethod === 'instapay')
      .reduce((s, o) => s + o.totalEgp, 0);
    const wallet = completed
      .filter((o) => o.paymentMethod === 'ewallet')
      .reduce((s, o) => s + o.totalEgp, 0);
    const sales = instapay + wallet;
    const spend = completed.reduce((s, o) => {
      const m = matrix.find((r) => r.totalUc === o.totalUc || r.ucAmount === o.totalUc);
      return s + (m ? m.effectiveLandedCostEgp : Math.round(o.totalEgp * 0.92));
    }, 0);
    const fee = (wallet * pricingConfig.walletCashoutFeePct) / 100;
    const netProfit = Math.round((sales - spend - fee) * 100) / 100;
    return {
      completedCount: completed.length,
      instapay,
      wallet,
      sales,
      spend: Math.round(spend * 100) / 100,
      netProfit,
    };
  }, [orders, matrix, pricingConfig.walletCashoutFeePct]);

  const buildReassuranceUrl = (order: StoreOrder, waitMin: number) => {
    const msg = `أهلاً بك يا فندم 👋\nتم استلام وتأكيد مراجعة طلبك رقم (${order.orderNumber}) بنجاح (${order.itemsSummaryAr}).\nنعتذر عن أي تأخير بسيط (${waitMin} دقيقة) — سيتواصل معك أحد ممثلينا الآن ويتم إتمام الشحن فوراً على معرف اللاعب ${order.playerId}. شكراً لثقتك في Red Power Egypt ❤️`;
    return `https://wa.me/${cleanWaPhone(order.senderAccount, liveContext.whatsappNumber)}?text=${encodeURIComponent(msg)}`;
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1400);
  };

  return (
    <div data-testid="accounts-sla-command-panel" className="space-y-4">
      {/* Row 1: Today's Smart Buying Brief + 10-Second Financial Digest */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-[22px] border border-[#14171F]/10 bg-white/85 p-4 backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/85">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-[#9A6E1B] dark:text-[#DFB962]" />
              <h3 className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                ملخص الشراء الذكي اليوم (أرخص مصدر فوري)
              </h3>
            </div>
            <span className="rounded-lg bg-[#15803D]/12 px-2 py-0.5 text-[10px] font-extrabold text-[#15803D] dark:text-[#86EFAC]">
              Midasbuy مصر المباشر
            </span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#5A6476] dark:text-[#A4AEBF]">
            أرخص وأضمن مسار شراء اليوم هو <strong className="text-[#14171F] dark:text-white">Midasbuy مصر</strong> بخصم حي{' '}
            <strong className="text-[#15803D] dark:text-[#86EFAC]">-{p660?.midasbuyDiscountPct ?? 5.88}%</strong>:
            تكلفة 60 UC هي <strong className="font-mono-num">{p60?.effectiveLandedCostEgp ?? 47.99} ج.م</strong> وتكلفة 660 UC هي{' '}
            <strong className="font-mono-num">{p660?.effectiveLandedCostEgp ?? 479.99} ج.م</strong>. استخدم تحصيلات إنستا باي أولاً لتفادي عمولة سحب المحافظ ({pricingConfig.walletCashoutFeePct}%).
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onRunChainB}
              className="tap-press btn-crimson-gradient inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-3 text-[11.5px] font-extrabold text-white"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>تشغيل سلسلة إنقاذ الطلبات (Chain B)</span>
            </button>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#14171F]/10 bg-[#F7F8FA] px-2.5 py-1.5 text-[11px] font-bold text-[#5A6476] dark:border-white/10 dark:bg-[#1B202D] dark:text-[#A4AEBF]">
              <input
                type="checkbox"
                checked={autoApproveReassurance}
                onChange={(e) => onToggleAutoReassurance(e.target.checked)}
                className="accent-[#B5141C]"
              />
              <span>موافقة تلقائية لرسائل الطمأنة</span>
            </label>
          </div>
        </div>

        <div className="rounded-[22px] border border-[#14171F]/10 bg-white/85 p-4 backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/85">
          <div className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-[#15803D]" />
            <h3 className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
              الملخص المالي السريع (10 ثوانٍ · {financialDigest.completedCount} طلب مكتمل)
            </h3>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded-xl bg-[#F4F6F9] p-2.5 text-center dark:bg-[#0E1118]">
              <span className="block text-[10px] font-bold text-[#6C7689]">إنستا باي</span>
              <span className="font-mono-num text-xs font-black text-[#15803D] dark:text-[#86EFAC]">
                {financialDigest.instapay.toLocaleString('en-US')} ج.م
              </span>
            </div>
            <div className="rounded-xl bg-[#F4F6F9] p-2.5 text-center dark:bg-[#0E1118]">
              <span className="block text-[10px] font-bold text-[#6C7689]">المحافظ</span>
              <span className="font-mono-num text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                {financialDigest.wallet.toLocaleString('en-US')} ج.م
              </span>
            </div>
            <div className="rounded-xl bg-[#F4F6F9] p-2.5 text-center dark:bg-[#0E1118]">
              <span className="block text-[10px] font-bold text-[#6C7689]">تكلفة الشراء</span>
              <span className="font-mono-num text-xs font-black text-[#5A6476] dark:text-[#A4AEBF]">
                {financialDigest.spend.toLocaleString('en-US')} ج.م
              </span>
            </div>
            <div className="rounded-xl bg-[#15803D]/10 p-2.5 text-center dark:bg-[#15803D]/20">
              <span className="block text-[10px] font-bold text-[#15803D] dark:text-[#86EFAC]">صافي الربح</span>
              <span className="font-mono-num text-xs font-black text-[#15803D] dark:text-[#86EFAC]">
                +{financialDigest.netProfit.toLocaleString('en-US')} ج.م
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Urgent SLA Delay Watchdog */}
      <div className="rounded-[22px] border border-[#14171F]/10 bg-white/85 p-4 backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/85">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle
              className={`h-4 w-4 ${delayedOrders.length > 0 ? 'text-[#B5141C]' : 'text-[#15803D]'}`}
            />
            <h3 className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
              مراقب تأخر الطلبات SLA ({delayedOrders.length} طلب متجاوز لـ {slaMinutes} دقائق)
            </h3>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#6C7689]">
            <span>حد التأخير:</span>
            {[5, 10, 15].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setSlaMinutes(m)}
                className={`rounded-lg px-2 py-0.5 text-[11px] font-extrabold ${
                  slaMinutes === m
                    ? 'bg-[#B5141C] text-white'
                    : 'bg-[#F4F6F9] text-[#5A6476] dark:bg-[#1B202D] dark:text-[#A4AEBF]'
                }`}
              >
                {m} د
              </button>
            ))}
          </div>
        </div>

        {delayedOrders.length === 0 ? (
          <div className="mt-3 rounded-2xl bg-[#15803D]/[0.07] px-4 py-3 text-center text-xs font-bold text-[#15803D] dark:text-[#86EFAC]">
            سرعة التسليم ممتازة — لا توجد أي طلبات متأخرة فوق {slaMinutes} دقائق حالياً.
          </div>
        ) : (
          <div className="mt-3 space-y-2">
            {delayedOrders.map(({ order, waitMin, estCost, estProfit }) => (
              <div
                key={order.orderNumber}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#B5141C]/25 bg-[#B5141C]/[0.04] p-3 dark:border-[#F28489]/25 dark:bg-[#B5141C]/10"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-num text-xs font-black text-[#14171F] dark:text-white">
                      #{order.orderNumber}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#B5141C]/15 px-2 py-0.5 text-[10px] font-extrabold text-[#B5141C] dark:text-[#F28489]">
                      <Clock className="h-3 w-3" />
                      ينتظر منذ {waitMin} دقيقة
                    </span>
                    <span className="text-[11px] font-bold text-[#5A6476] dark:text-[#A4AEBF]">
                      {order.itemsSummaryAr} ({order.totalEgp} ج.م)
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#5A6476] dark:text-[#A4AEBF]">
                    ID: <span className="font-mono-num font-bold">{order.playerId}</span> ({order.playerName || '—'}) · تكلفة متوقعة{' '}
                    <span className="font-mono-num font-bold">{estCost} ج.م</span> · ربح{' '}
                    <span className="font-mono-num font-bold text-[#15803D]">+{estProfit} ج.م</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <a
                    href={buildReassuranceUrl(order, waitMin)}
                    target="_blank"
                    rel="noreferrer"
                    className="tap-press inline-flex items-center gap-1.5 rounded-xl bg-[#15803D] px-3 py-1.5 text-[11px] font-extrabold text-white"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>إرسال طمأنة واتساب</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => onJumpToOrder(order)}
                    className="tap-press inline-flex items-center gap-1 rounded-xl border border-[#14171F]/12 bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#14171F] dark:border-white/12 dark:bg-[#141822] dark:text-white"
                  >
                    <span>فتح الطلب</span>
                    <ExternalLink className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Row 3: Smart Fulfillment Prep Queue */}
      <div className="rounded-[22px] border border-[#14171F]/10 bg-white/85 p-4 backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/85">
        <h3 className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
          طابور التجهيز الذكي للشحن ({activeQueue.length} طلب قيد المراجعة / التنفيذ)
        </h3>
        {activeQueue.length === 0 ? (
          <p className="mt-2 text-xs text-[#6C7689]">الطابور فارغ حالياً — كل الطلبات مكتملة.</p>
        ) : (
          <div className="mt-3 space-y-2">
            {activeQueue.map(({ order, waitMin, estCost, estProfit }) => (
              <div
                key={order.orderNumber}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#F7F8FA] px-3 py-2.5 dark:bg-[#1B202D]"
              >
                <div className="min-w-0">
                  <p className="text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                    #{order.orderNumber} · {order.itemsSummaryAr} ({order.totalEgp} ج.م)
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#5A6476] dark:text-[#A4AEBF]">
                    ID: <span className="font-mono-num font-bold">{order.playerId}</span> ·{' '}
                    {order.paymentMethod === 'instapay' ? 'إنستا باي' : order.walletProvider} · منذ {waitMin}د · تكلفة{' '}
                    {estCost} ج.م · صافي ربح <span className="font-bold text-[#15803D]">+{estProfit} ج.م</span>
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCopy(order.orderNumber, order.playerId)}
                    className="tap-press inline-flex items-center gap-1 rounded-xl border border-[#14171F]/12 bg-white px-2.5 py-1.5 text-[11px] font-bold dark:border-white/12 dark:bg-[#141822]"
                  >
                    {copiedId === order.orderNumber ? (
                      <Check className="h-3 w-3 text-[#15803D]" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    <span>نسخ ID</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onJumpToOrder(order)}
                    className="tap-press rounded-xl bg-[#B5141C]/10 px-2.5 py-1.5 text-[11px] font-extrabold text-[#B5141C] dark:text-[#F28489]"
                  >
                    تنفيذ
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
