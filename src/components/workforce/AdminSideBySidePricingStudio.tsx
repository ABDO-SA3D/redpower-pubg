import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  Flame,
  Send,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  PricingEngine,
  type LiveStoreContextSnapshot,
  type PricingEngineConfig,
  type PricingStrategyMode,
  type SideBySidePricingRow,
} from '../../../shared/workforce/index';
import {
  UC_1800_ASSET,
  UC_300_ASSET,
  UC_3850_ASSET,
  UC_600_ASSET,
  UC_60_ASSET,
  UC_8100_ASSET,
} from '../../utils/storeData';

const PACK_ART: Readonly<Record<string, string>> = {
  'uc-60': UC_60_ASSET,
  'uc-325': UC_300_ASSET,
  'uc-660': UC_600_ASSET,
  'uc-1800': UC_1800_ASSET,
  'uc-3850': UC_3850_ASSET,
  'uc-8100': UC_8100_ASSET,
};

interface AdminSideBySidePricingStudioProps {
  liveContext: LiveStoreContextSnapshot;
  pricingConfig: PricingEngineConfig;
  onUpdateConfig: (patch: Partial<PricingEngineConfig>) => void;
  onApplySinglePrice: (packageId: string, priceEgp: number) => void;
  onApplyAllPrices: (pricesByPack: Record<string, number>) => void;
  onHandoffToCreative: (matrix: readonly SideBySidePricingRow[]) => void;
}

const MODE_OPTIONS: ReadonlyArray<{
  mode: PricingStrategyMode;
  labelAr: string;
  hintAr: string;
}> = [
  { mode: 'acquisition', labelAr: 'جذب عملاء جدد', hintAr: 'سعر دخول شرس على 60 و325 UC' },
  { mode: 'balanced', labelAr: 'توازن ذكي', hintAr: 'أرخص من السوق + هامش آمن' },
  { mode: 'max_profit', labelAr: 'تعظيم صافي الربح', hintAr: 'أعلى عائد على 660 والباقات الكبرى' },
];

function fmt(n: number): string {
  return Number.isInteger(n) ? n.toLocaleString('en-US') : n.toFixed(2);
}

export function AdminSideBySidePricingStudio({
  liveContext,
  pricingConfig,
  onUpdateConfig,
  onApplySinglePrice,
  onApplyAllPrices,
  onHandoffToCreative,
}: AdminSideBySidePricingStudioProps) {
  const [draftPrices, setDraftPrices] = useState<Record<string, number>>({});
  const [flashPackId, setFlashPackId] = useState('uc-660');
  const [flashDiscountPct, setFlashDiscountPct] = useState(5);
  const [flashDailyOrders, setFlashDailyOrders] = useState(12);

  const matrix = useMemo(
    () => PricingEngine.buildMatrix(liveContext.midasbuyTiers, pricingConfig, draftPrices),
    [liveContext.midasbuyTiers, pricingConfig, draftPrices],
  );

  const bundles = useMemo(() => PricingEngine.recommendBestBundles(matrix), [matrix]);
  const selectedFlashRow = matrix.find((r) => r.packageId === flashPackId) ?? matrix[2] ?? matrix[0];
  const flashSim = useMemo(
    () =>
      selectedFlashRow
        ? PricingEngine.simulateFlashSale(selectedFlashRow, flashDiscountPct, flashDailyOrders)
        : null,
    [selectedFlashRow, flashDiscountPct, flashDailyOrders],
  );

  const lossCount = matrix.filter((r) => r.isLossAlert).length;
  const totalRecommendedProfit = Math.round(
    matrix.reduce((s, r) => s + Math.max(0, r.recommendedNetProfitEgp), 0),
  );
  const avgSavings = Math.round(
    matrix.reduce((s, r) => s + Math.max(0, r.customerSavingsVsEgyptAvgEgp), 0) /
      Math.max(1, matrix.length),
  );

  const handleApplyAllRecommended = () => {
    const map: Record<string, number> = {};
    for (const r of matrix) {
      map[r.packageId] = r.recommendedSellingPriceEgp;
    }
    setDraftPrices({});
    onApplyAllPrices(map);
  };

  return (
    <div data-testid="side-by-side-pricing-studio" className="space-y-4">
      {/* Top Glassmorphism Control Bar: Strategy Switcher + Fee Shield + Quick Actions */}
      <div className="rounded-[22px] border border-[#14171F]/10 bg-white/85 p-4 shadow-2xs backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/85">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-sm font-black text-[#14171F] dark:text-[#F2F4F8]">
              استوديو تسعير Midasbuy المقارن جنباً إلى جنب (حساب حتمي 100%)
            </h3>
            <p className="mt-0.5 text-[11.5px] text-[#5A6476] dark:text-[#94A0B4]">
              عدّل «سعر متجري» في أي صف ليُحسب صافي الربح والتوفير ونصيحة البيع فوراً — بدون أي تخمين من الذكاء الاصطناعي.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleApplyAllRecommended}
              className="tap-press btn-crimson-gradient inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-extrabold text-white"
            >
              <Check className="h-3.5 w-3.5" />
              <span>اعتماد كل الأسعار المقترحة</span>
            </button>
            <button
              type="button"
              onClick={() => onHandoffToCreative(matrix)}
              className="tap-press inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-xs font-extrabold text-[#14171F] transition hover:border-[#B5141C]/40 hover:text-[#B5141C] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
            >
              <Send className="h-3.5 w-3.5 text-[#B5141C]" />
              <span>تسليم الجدول للجرافيك والسوشيال</span>
            </button>
          </div>
        </div>

        {/* Mode Switcher + Deterministic Fee Shield */}
        <div className="mt-3.5 grid grid-cols-1 gap-3 border-t border-[#14171F]/8 pt-3.5 lg:grid-cols-12 dark:border-white/10">
          <div className="grid grid-cols-3 gap-2 lg:col-span-7">
            {MODE_OPTIONS.map((opt) => {
              const active = pricingConfig.mode === opt.mode;
              return (
                <button
                  key={opt.mode}
                  type="button"
                  onClick={() => onUpdateConfig({ mode: opt.mode })}
                  className={`tap-press rounded-2xl border p-2.5 text-right transition ${
                    active
                      ? 'border-[#B5141C]/50 bg-[#B5141C]/[0.07] text-[#14171F] dark:bg-[#B5141C]/20 dark:text-white'
                      : 'border-[#14171F]/8 bg-[#F7F8FA]/80 text-[#5A6476] hover:border-[#14171F]/20 dark:border-white/10 dark:bg-[#1B202D]/70 dark:text-[#A4AEBF]'
                  }`}
                >
                  <p className="font-display text-xs font-black">{opt.labelAr}</p>
                  <p className="mt-0.5 text-[10px] opacity-80">{opt.hintAr}</p>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-3 gap-2 lg:col-span-5">
            <label className="rounded-2xl border border-[#14171F]/8 bg-[#F7F8FA]/80 px-3 py-2 dark:border-white/10 dark:bg-[#1B202D]/70">
              <span className="block text-[10px] font-bold text-[#6C7689] dark:text-[#8E98AC]">
                عمولة بطاقة/FX %
              </span>
              <input
                type="number"
                dir="ltr"
                step="0.5"
                min="0"
                max="15"
                value={pricingConfig.cardFxFeePct}
                onChange={(e) =>
                  onUpdateConfig({ cardFxFeePct: Math.max(0, Number(e.target.value) || 0) })
                }
                className="font-mono-num mt-0.5 w-full bg-transparent text-sm font-black text-[#14171F] outline-none dark:text-white"
              />
            </label>
            <label className="rounded-2xl border border-[#14171F]/8 bg-[#F7F8FA]/80 px-3 py-2 dark:border-white/10 dark:bg-[#1B202D]/70">
              <span className="block text-[10px] font-bold text-[#6C7689] dark:text-[#8E98AC]">
                عمولة المحافظ %
              </span>
              <input
                type="number"
                dir="ltr"
                step="0.5"
                min="0"
                max="10"
                value={pricingConfig.walletCashoutFeePct}
                onChange={(e) =>
                  onUpdateConfig({ walletCashoutFeePct: Math.max(0, Number(e.target.value) || 0) })
                }
                className="font-mono-num mt-0.5 w-full bg-transparent text-sm font-black text-[#14171F] outline-none dark:text-white"
              />
            </label>
            <div className="rounded-2xl border border-[#14171F]/8 bg-[#F7F8FA]/80 px-3 py-2 dark:border-white/10 dark:bg-[#1B202D]/70">
              <span className="block text-[10px] font-bold text-[#6C7689] dark:text-[#8E98AC]">
                الحماية المالية
              </span>
              <p
                className={`mt-1 text-xs font-black ${
                  lossCount > 0
                    ? 'text-[#B5141C] dark:text-[#F28489]'
                    : 'text-[#15803D] dark:text-[#86EFAC]'
                }`}
              >
                {lossCount > 0 ? `${lossCount} تنبيه هامش` : 'آمن 100%'}
              </p>
            </div>
          </div>
        </div>

        {/* Summary Strip */}
        <div className="mt-3 grid grid-cols-3 gap-2">
          <div className="rounded-xl bg-[#F4F6F9] px-3 py-2 text-center dark:bg-[#0E1118]">
            <p className="text-[10px] font-bold text-[#6C7689]">خصم Midasbuy الحي</p>
            <p className="font-mono-num text-sm font-black text-[#15803D] dark:text-[#86EFAC]">
              -{matrix[0]?.midasbuyDiscountPct ?? 0}%
            </p>
          </div>
          <div className="rounded-xl bg-[#F4F6F9] px-3 py-2 text-center dark:bg-[#0E1118]">
            <p className="text-[10px] font-bold text-[#6C7689]">متوسط توفير العميل عن مصر</p>
            <p className="font-mono-num text-sm font-black text-[#0369A1] dark:text-[#7DD3FC]">
              {avgSavings} ج.م
            </p>
          </div>
          <div className="rounded-xl bg-[#F4F6F9] px-3 py-2 text-center dark:bg-[#0E1118]">
            <p className="text-[10px] font-bold text-[#6C7689]">مجموع ربح الباقات (المقترح)</p>
            <p className="font-mono-num text-sm font-black text-[#9A6E1B] dark:text-[#DFB962]">
              +{totalRecommendedProfit} ج.م
            </p>
          </div>
        </div>
      </div>

      {/* MANDATORY SIDE-BY-SIDE COMPARISON MATRIX */}
      <div className="space-y-2.5">
        {matrix.map((row) => {
          const isEdited = draftPrices[row.packageId] !== undefined;
          const badgeCls =
            row.strategyTone === 'loss_alert'
              ? 'bg-[#B5141C]/12 text-[#B5141C] dark:bg-[#B5141C]/25 dark:text-[#F28489]'
              : row.strategyTone === 'acquisition'
                ? 'bg-[#0369A1]/12 text-[#0369A1] dark:bg-[#38BDF8]/20 dark:text-[#7DD3FC]'
                : row.strategyTone === 'max_profit'
                  ? 'bg-[#9A6E1B]/12 text-[#9A6E1B] dark:bg-[#DFB962]/20 dark:text-[#DFB962]'
                  : 'bg-[#15803D]/12 text-[#15803D] dark:bg-[#15803D]/25 dark:text-[#86EFAC]';

          return (
            <div
              key={row.packageId}
              className={`rounded-[20px] border p-3.5 backdrop-blur-md transition ${
                row.isLossAlert
                  ? 'border-[#B5141C]/35 bg-white/95 dark:border-[#F28489]/35 dark:bg-[#1A1419]/90'
                  : 'border-[#14171F]/10 bg-white/85 dark:border-white/10 dark:bg-[#141822]/85'
              }`}
            >
              {/* Side-by-Side 7-Column Responsive Grid */}
              <div className="grid grid-cols-2 items-center gap-2.5 md:grid-cols-4 xl:grid-cols-12">
                {/* 1. Package Name */}
                <div className="col-span-2 flex items-center gap-2.5 xl:col-span-2">
                  {PACK_ART[row.packageId] && (
                    <img
                      src={PACK_ART[row.packageId]}
                      alt={row.labelAr}
                      className="h-11 w-11 shrink-0 rounded-xl object-contain"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="font-display truncate text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                      {row.labelAr}
                    </p>
                    <span className={`mt-1 inline-block rounded-md px-1.5 py-0.5 text-[9.5px] font-extrabold ${badgeCls}`}>
                      {row.strategyBadgeAr}
                    </span>
                  </div>
                </div>

                {/* 2. Midasbuy Base (Strikethrough) & 3. Midasbuy Live Discounted Cost SIDE-BY-SIDE */}
                <div className="col-span-2 grid grid-cols-2 gap-2 rounded-2xl bg-[#F4F6F9] p-2.5 xl:col-span-3 dark:bg-[#0E1118]">
                  <div className="text-center">
                    <span className="block text-[9.5px] font-bold text-[#6C7689]">
                      Midasbuy الأصلي
                    </span>
                    <span className="font-mono-num text-xs font-bold text-[#8E98AC] line-through">
                      {fmt(row.midasbuyBasePriceEgp)} ج.م
                    </span>
                  </div>
                  <div className="border-r border-[#14171F]/10 pr-2 text-center dark:border-white/10">
                    <span className="block text-[9.5px] font-bold text-[#15803D] dark:text-[#86EFAC]">
                      تكلفة Midasbuy (-{row.midasbuyDiscountPct}%)
                    </span>
                    <span className="font-mono-num text-sm font-black text-[#14171F] dark:text-[#F2F4F8]">
                      {fmt(row.effectiveLandedCostEgp)} ج.م
                    </span>
                  </div>
                </div>

                {/* 4. My Store Selling Price (Editable) */}
                <div className="xl:col-span-2">
                  <label className="block rounded-2xl border border-[#14171F]/12 bg-[#F7F8FA] px-2.5 py-1.5 dark:border-white/12 dark:bg-[#1B202D]">
                    <span className="block text-[9.5px] font-bold text-[#6C7689] dark:text-[#8E98AC]">
                      سعر متجري (عدّل للتجربة)
                    </span>
                    <div className="mt-0.5 flex items-center gap-1">
                      <input
                        type="number"
                        dir="ltr"
                        min="1"
                        value={row.currentStorePriceEgp}
                        onChange={(e) => {
                          const val = Math.max(1, Number(e.target.value) || 0);
                          setDraftPrices((prev) => ({ ...prev, [row.packageId]: val }));
                        }}
                        className="font-mono-num w-full bg-transparent text-sm font-black text-[#14171F] outline-none dark:text-[#DFB962]"
                      />
                      <span className="text-[10px] font-bold text-[#6C7689]">ج.م</span>
                    </div>
                  </label>
                </div>

                {/* 5. Net Profit (EGP & %) */}
                <div className="rounded-2xl bg-[#F4F6F9] px-2.5 py-2 text-center xl:col-span-2 dark:bg-[#0E1118]">
                  <span className="block text-[9.5px] font-bold text-[#6C7689]">
                    صافي ربحي (إنستا / محفظة)
                  </span>
                  <p
                    className={`font-mono-num text-sm font-black ${
                      row.isLossAlert
                        ? 'text-[#B5141C] dark:text-[#F28489]'
                        : 'text-[#15803D] dark:text-[#86EFAC]'
                    }`}
                  >
                    {row.netProfitInstapayEgp >= 0 ? '+' : ''}
                    {fmt(row.netProfitInstapayEgp)} ج.م ({row.netMarginPct}%)
                  </p>
                  <p className="font-mono-num text-[10px] text-[#6C7689]">
                    محفظة: {row.netProfitWalletEgp >= 0 ? '+' : ''}
                    {fmt(row.netProfitWalletEgp)} ج.م
                  </p>
                </div>

                {/* 6. Customer Savings vs Egypt Avg */}
                <div className="rounded-2xl bg-[#F4F6F9] px-2.5 py-2 text-center xl:col-span-1 dark:bg-[#0E1118]">
                  <span className="block text-[9.5px] font-bold text-[#6C7689]">توفير العميل</span>
                  <p className="font-mono-num text-xs font-black text-[#0369A1] dark:text-[#7DD3FC]">
                    {row.customerSavingsVsEgyptAvgEgp > 0
                      ? `${fmt(row.customerSavingsVsEgyptAvgEgp)} ج.م`
                      : '0 ج.م'}
                  </p>
                  <p className="font-mono-num text-[9.5px] text-[#6C7689]">
                    {row.customerSavingsPct > 0 ? `${row.customerSavingsPct}%-` : 'متوسط السوق'}
                  </p>
                </div>

                {/* 7. Action Buttons (Save Edited or Apply Recommended) */}
                <div className="col-span-2 flex flex-wrap items-center justify-end gap-1.5 md:col-span-2 xl:col-span-2">
                  {isEdited && (
                    <button
                      type="button"
                      onClick={() => {
                        onApplySinglePrice(row.packageId, row.currentStorePriceEgp);
                        setDraftPrices((prev) => {
                          const next = { ...prev };
                          delete next[row.packageId];
                          return next;
                        });
                      }}
                      className="tap-press inline-flex items-center gap-1 rounded-xl bg-[#15803D] px-2.5 py-1.5 text-[11px] font-extrabold text-white"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>حفظ {row.currentStorePriceEgp}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onApplySinglePrice(row.packageId, row.recommendedSellingPriceEgp);
                      setDraftPrices((prev) => {
                        const next = { ...prev };
                        delete next[row.packageId];
                        return next;
                      });
                    }}
                    className="tap-press inline-flex items-center gap-1 rounded-xl border border-[#B5141C]/25 bg-[#B5141C]/10 px-2.5 py-1.5 text-[11px] font-extrabold text-[#B5141C] transition hover:bg-[#B5141C] hover:text-white dark:border-[#F28489]/30 dark:text-[#F28489]"
                  >
                    <TrendingUp className="h-3.5 w-3.5" />
                    <span>مقترح {row.recommendedSellingPriceEgp}</span>
                  </button>
                </div>
              </div>

              {/* Pitch / Offer Presentation Advice Line */}
              <div className="mt-2.5 flex items-start gap-2 rounded-xl bg-[#F7F8FA]/80 px-3 py-2 text-[11.5px] text-[#374151] dark:bg-[#0E1118]/70 dark:text-[#C4CCDA]">
                {row.isLossAlert ? (
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B5141C]" />
                ) : (
                  <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9A6E1B] dark:text-[#DFB962]" />
                )}
                <p className="leading-relaxed">{row.pitchRecommendationAr}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Flash Sale Simulator + Smart Bundles Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Flash Sale Margin Simulator */}
        <div className="rounded-[22px] border border-[#14171F]/10 bg-white/85 p-4 backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/85">
          <div className="flex items-center gap-2">
            <Flame className="h-4 w-4 text-[#B5141C]" />
            <h4 className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
              محاكي عروض الفلاش ونقطة التعادل (What-If)
            </h4>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <select
              value={flashPackId}
              onChange={(e) => setFlashPackId(e.target.value)}
              className="rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-2.5 py-2 text-xs font-bold dark:border-white/12 dark:bg-[#1B202D]"
            >
              {matrix.map((r) => (
                <option key={r.packageId} value={r.packageId}>
                  {r.labelAr}
                </option>
              ))}
            </select>
            <input
              type="number"
              dir="ltr"
              min="1"
              max="35"
              value={flashDiscountPct}
              onChange={(e) => setFlashDiscountPct(Math.max(1, Number(e.target.value) || 5))}
              placeholder="خصم %"
              className="font-mono-num rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-2.5 py-2 text-xs font-bold dark:border-white/12 dark:bg-[#1B202D]"
            />
            <input
              type="number"
              dir="ltr"
              min="1"
              max="500"
              value={flashDailyOrders}
              onChange={(e) => setFlashDailyOrders(Math.max(1, Number(e.target.value) || 10))}
              placeholder="طلبات/يوم"
              className="font-mono-num rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-2.5 py-2 text-xs font-bold dark:border-white/12 dark:bg-[#1B202D]"
            />
          </div>
          {flashSim && (
            <div
              className={`mt-3 rounded-2xl border p-3 text-xs leading-relaxed ${
                flashSim.isSafe
                  ? 'border-[#15803D]/25 bg-[#15803D]/[0.07] text-[#15803D] dark:text-[#86EFAC]'
                  : 'border-[#B5141C]/25 bg-[#B5141C]/[0.07] text-[#8C0C10] dark:text-[#F28489]'
              }`}
            >
              <p className="font-extrabold">{flashSim.verdictAr}</p>
            </div>
          )}
        </div>

        {/* High-AOV Bundles */}
        <div className="rounded-[22px] border border-[#14171F]/10 bg-white/85 p-4 backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/85">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#15803D]" />
            <h4 className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
              باقات Combo ذكية لرفع متوسط الطلب (AOV)
            </h4>
          </div>
          <div className="mt-3 space-y-2">
            {bundles.map((b) => (
              <div
                key={b.id}
                className="flex items-center justify-between gap-2 rounded-2xl bg-[#F7F8FA] px-3 py-2 dark:bg-[#1B202D]"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                    {b.titleAr}
                  </p>
                  <p className="truncate text-[10.5px] text-[#5A6476] dark:text-[#94A0B4]">
                    {b.includedAr} · {b.customerSaveAr}
                  </p>
                </div>
                <div className="shrink-0 text-left">
                  <p className="font-mono-num text-xs font-black text-[#9A6E1B] dark:text-[#DFB962]">
                    {b.bundlePriceEgp} ج.م
                  </p>
                  <p className="font-mono-num inline-flex items-center gap-0.5 text-[10px] font-bold text-[#15803D] dark:text-[#86EFAC]">
                    <ArrowUpRight className="h-3 w-3" />+{fmt(b.netProfitEgp)} ج.م
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
