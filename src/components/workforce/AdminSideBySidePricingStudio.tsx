import { useMemo, useState } from 'react';
import Chip from '@mui/material/Chip';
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
import { BorderBeam } from '../magicui/border-beam';
import { MagicCard } from '../magicui/magic-card';
import { NumberTicker } from '../magicui/number-ticker';
import { ShimmerButton } from '../magicui/shimmer-button';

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
  { mode: 'acquisition', labelAr: 'جذب عملاء جدد', hintAr: 'سعر دخول منافس على 60 و 325 UC' },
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
  const [selectedPackId, setSelectedPackId] = useState('uc-660');
  const [flashDiscountPct, setFlashDiscountPct] = useState(5);
  const [flashDailyOrders, setFlashDailyOrders] = useState(12);

  const matrix = useMemo(
    () => PricingEngine.buildMatrix(liveContext.midasbuyTiers, pricingConfig, draftPrices),
    [liveContext.midasbuyTiers, pricingConfig, draftPrices],
  );

  const bundles = useMemo(() => PricingEngine.recommendBestBundles(matrix), [matrix]);
  const selectedRow = matrix.find((r) => r.packageId === selectedPackId) ?? matrix[2] ?? matrix[0];
  const flashSim = useMemo(
    () =>
      selectedRow
        ? PricingEngine.simulateFlashSale(selectedRow, flashDiscountPct, flashDailyOrders)
        : null,
    [selectedRow, flashDiscountPct, flashDailyOrders],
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
    <div data-testid="side-by-side-pricing-studio" className="w-full space-y-4">
      {/* 1. TOP KPI SUMMARY CARDS ONLY (Side comparison table removed!) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MagicCard>
          <div className="p-3.5 text-center">
            <span className="block text-[10.5px] font-bold text-[#6C7689] dark:text-[#8E98AC]">
              خصم Midasbuy الحي
            </span>
            <p className="mt-1 text-xl font-black text-[#15803D] dark:text-[#86EFAC]">
              -<NumberTicker value={matrix[0]?.midasbuyDiscountPct ?? 5.88} decimalPlaces={2} suffix="%" />
            </p>
            <span className="text-[10px] font-semibold text-[#6C7689]">مطبّق تلقائياً</span>
          </div>
        </MagicCard>

        <MagicCard>
          <div className="p-3.5 text-center">
            <span className="block text-[10.5px] font-bold text-[#6C7689] dark:text-[#8E98AC]">
              متوسط توفير العميل
            </span>
            <p className="mt-1 text-xl font-black text-[#0369A1] dark:text-[#7DD3FC]">
              <NumberTicker value={avgSavings} /> <span className="text-xs font-bold">ج.م</span>
            </p>
            <span className="text-[10px] font-semibold text-[#6C7689]">عن متوسط متاجر مصر</span>
          </div>
        </MagicCard>

        <MagicCard>
          <div className="p-3.5 text-center">
            <span className="block text-[10.5px] font-bold text-[#6C7689] dark:text-[#8E98AC]">
              مجموع الربح المقترح
            </span>
            <p className="mt-1 text-xl font-black text-[#9A6E1B] dark:text-[#DFB962]">
              +<NumberTicker value={totalRecommendedProfit} />{' '}
              <span className="text-xs font-bold">ج.م</span>
            </p>
            <span className="text-[10px] font-semibold text-[#6C7689]">لكل باقات الكتالوج</span>
          </div>
        </MagicCard>

        <MagicCard>
          <div className="p-3.5 text-center">
            <span className="block text-[10.5px] font-bold text-[#6C7689] dark:text-[#8E98AC]">
              الحماية المالية
            </span>
            <p
              className={`mt-1 text-xl font-black ${
                lossCount > 0
                  ? 'text-[#B5141C] dark:text-[#F28489]'
                  : 'text-[#15803D] dark:text-[#86EFAC]'
              }`}
            >
              {lossCount > 0 ? `${lossCount} تنبيه هامش` : 'آمن 100%'}
            </p>
            <span className="text-[10px] font-semibold text-[#6C7689]">حساب حتمي 100%</span>
          </div>
        </MagicCard>
      </div>

      {/* 2. MAIN WORKBENCH: CENTER PRICING MAP + COMPACT COMPLEMENTARY SECTION | ANCHORED SIDE PREVIEW */}
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-12">
        {/* MAIN CENTERED FOCAL COLUMN (8 cols) */}
        <div className="space-y-4 xl:col-span-8">
          {/* PRICING MAP (DEAD-CENTER PRIMARY FOCAL POINT) */}
          <MagicCard gradientFrom="#B5141C" gradientTo="#DFB962" className="shadow-xs">
            <BorderBeam size={115} duration={11} colorFrom="#B5141C" colorTo="#DFB962" borderWidth={1.4} />
            <div className="space-y-4 p-4 sm:p-5">
              {/* Centered Map Header & Strategy Controls */}
              <div className="text-center">
                <h3 className="font-display text-sm font-black text-[#14171F] sm:text-base dark:text-[#F2F4F8]">
                  خريطة التسعير وتحسين الربح (Midasbuy مصر)
                </h3>
                <p className="mt-0.5 text-[11.5px] text-[#5A6476] dark:text-[#94A0B4]">
                  اضغط على أي باقة لعرض تحليلها الفوري في اللوحة الجانبية الثابتة بدون تحريك الشاشة.
                </p>

                {/* Centered 3-Strategy Switcher */}
                <div className="mx-auto mt-3 grid max-w-2xl grid-cols-1 gap-2 sm:grid-cols-3">
                  {MODE_OPTIONS.map((opt) => {
                    const active = pricingConfig.mode === opt.mode;
                    return (
                      <button
                        key={opt.mode}
                        type="button"
                        onClick={() => onUpdateConfig({ mode: opt.mode })}
                        className={`tap-press rounded-2xl border p-2.5 text-center transition ${
                          active
                            ? 'border-[#B5141C]/50 bg-[#B5141C]/[0.07] text-[#14171F] dark:bg-[#B5141C]/20 dark:text-white'
                            : 'border-[#14171F]/8 bg-[#F7F8FA] text-[#5A6476] hover:border-[#14171F]/20 dark:border-white/10 dark:bg-[#1B202D] dark:text-[#A4AEBF]'
                        }`}
                      >
                        <p className="font-display text-xs font-black">{opt.labelAr}</p>
                        <p className="mt-0.5 text-[10px] opacity-80">{opt.hintAr}</p>
                      </button>
                    );
                  })}
                </div>

                {/* Centered Fee Shield + Global Actions */}
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                  <label className="inline-flex items-center gap-2 rounded-xl border border-[#14171F]/10 bg-[#F7F8FA] px-3 py-1.5 text-[11px] font-bold dark:border-white/10 dark:bg-[#1B202D]">
                    <span className="text-[#6C7689]">عمولة بطاقة/FX %</span>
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
                      className="font-mono-num w-11 bg-transparent text-center text-xs font-black text-[#14171F] outline-none dark:text-white"
                    />
                  </label>
                  <label className="inline-flex items-center gap-2 rounded-xl border border-[#14171F]/10 bg-[#F7F8FA] px-3 py-1.5 text-[11px] font-bold dark:border-white/10 dark:bg-[#1B202D]">
                    <span className="text-[#6C7689]">عمولة المحافظ %</span>
                    <input
                      type="number"
                      dir="ltr"
                      step="0.5"
                      min="0"
                      max="10"
                      value={pricingConfig.walletCashoutFeePct}
                      onChange={(e) =>
                        onUpdateConfig({
                          walletCashoutFeePct: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="font-mono-num w-11 bg-transparent text-center text-xs font-black text-[#14171F] outline-none dark:text-white"
                    />
                  </label>
                  <ShimmerButton
                    type="button"
                    onClick={handleApplyAllRecommended}
                    className="min-h-[34px] px-3.5 text-xs"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>اعتماد كل الأسعار المقترحة</span>
                  </ShimmerButton>
                  <button
                    type="button"
                    onClick={() => onHandoffToCreative(matrix)}
                    className="tap-press inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-xs font-extrabold text-[#14171F] transition hover:border-[#B5141C]/40 hover:text-[#B5141C] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                  >
                    <Send className="h-3.5 w-3.5 text-[#B5141C]" />
                    <span>تسليم للجرافيك</span>
                  </button>
                </div>
              </div>

              {/* Clean 2-Column Pricing Map Cards Grid (Click to Preview in Anchored Side Slot) */}
              <div className="grid grid-cols-1 gap-3 border-t border-[#14171F]/8 pt-4 sm:grid-cols-2 dark:border-white/10">
                {matrix.map((row) => {
                  const isSelected = selectedRow?.packageId === row.packageId;
                  const isEdited = draftPrices[row.packageId] !== undefined;

                  return (
                    <div
                      key={row.packageId}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedPackId(row.packageId)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') setSelectedPackId(row.packageId);
                      }}
                      className={`cursor-pointer rounded-2xl border p-3.5 transition ${
                        isSelected
                          ? 'border-[#B5141C]/60 bg-[#B5141C]/[0.04] shadow-xs dark:border-[#F28489]/55 dark:bg-[#B5141C]/12'
                          : row.isLossAlert
                            ? 'border-[#B5141C]/30 bg-white dark:bg-[#1A1419]'
                            : 'border-[#14171F]/10 bg-[#F7F8FA]/80 hover:border-[#14171F]/25 dark:border-white/10 dark:bg-[#1B202D]/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2.5">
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
                            <p className="font-mono-num text-[10.5px] font-bold text-[#6C7689]">
                              Midasbuy: {fmt(row.effectiveLandedCostEgp)} ج.م{' '}
                              <span className="line-through opacity-70">{fmt(row.midasbuyBasePriceEgp)}</span>
                            </p>
                          </div>
                        </div>

                        <div className="shrink-0 text-left">
                          <span className="font-mono-num block text-base font-black text-[#B5141C] dark:text-[#F28489]">
                            {row.currentStorePriceEgp} ج.م
                          </span>
                          <span
                            className={`font-mono-num block text-[10px] font-extrabold ${
                              row.isLossAlert
                                ? 'text-[#B5141C] dark:text-[#F28489]'
                                : 'text-[#15803D] dark:text-[#86EFAC]'
                            }`}
                          >
                            {row.netProfitInstapayEgp >= 0 ? '+' : ''}
                            {fmt(row.netProfitInstapayEgp)} ج.م ({row.netMarginPct}%)
                          </span>
                        </div>
                      </div>

                      <div
                        className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#14171F]/8 pt-2.5 dark:border-white/10"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <label className="inline-flex items-center gap-1.5 rounded-xl border border-[#14171F]/12 bg-white px-2.5 py-1 dark:border-white/12 dark:bg-[#141822]">
                          <span className="text-[10px] font-bold text-[#6C7689]">سعرك:</span>
                          <input
                            type="number"
                            dir="ltr"
                            min="1"
                            value={row.currentStorePriceEgp}
                            onFocus={() => setSelectedPackId(row.packageId)}
                            onChange={(e) => {
                              const val = Math.max(1, Number(e.target.value) || 0);
                              setDraftPrices((prev) => ({ ...prev, [row.packageId]: val }));
                            }}
                            className="font-mono-num w-14 bg-transparent text-center text-xs font-black text-[#14171F] outline-none dark:text-[#DFB962]"
                          />
                        </label>

                        <div className="flex items-center gap-1.5">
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
                              className="tap-press rounded-lg bg-[#15803D] px-2.5 py-1 text-[10.5px] font-extrabold text-white"
                            >
                              حفظ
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
                            className="tap-press inline-flex items-center gap-1 rounded-lg border border-[#B5141C]/25 bg-[#B5141C]/10 px-2.5 py-1 text-[10.5px] font-extrabold text-[#B5141C] hover:bg-[#B5141C] hover:text-white dark:text-[#F28489]"
                          >
                            <TrendingUp className="h-3 w-3" />
                            <span>مقترح {row.recommendedSellingPriceEgp}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </MagicCard>

          {/* COMPACT COMPLEMENTARY SECTION CENTERED DIRECTLY UNDERNEATH THE PRICING MAP */}
          <div className="rounded-[22px] border border-[#14171F]/10 bg-white/90 p-4 backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/90">
            <div className="flex flex-col items-center gap-3 text-center">
              <div className="flex items-center gap-2">
                <Flame className="h-4 w-4 text-[#B5141C]" />
                <h4 className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                  محاكي عروض الفلاش السريع ({selectedRow?.labelAr})
                </h4>
              </div>

              <div className="grid w-full max-w-xl grid-cols-3 gap-2">
                <select
                  value={selectedPackId}
                  onChange={(e) => setSelectedPackId(e.target.value)}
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
                  className="font-mono-num rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-2.5 py-2 text-center text-xs font-bold dark:border-white/12 dark:bg-[#1B202D]"
                />
                <input
                  type="number"
                  dir="ltr"
                  min="1"
                  max="500"
                  value={flashDailyOrders}
                  onChange={(e) => setFlashDailyOrders(Math.max(1, Number(e.target.value) || 10))}
                  placeholder="طلبات/يوم"
                  className="font-mono-num rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-2.5 py-2 text-center text-xs font-bold dark:border-white/12 dark:bg-[#1B202D]"
                />
              </div>

              {flashSim && (
                <div
                  className={`w-full max-w-2xl rounded-2xl border px-3.5 py-2.5 text-xs font-extrabold ${
                    flashSim.isSafe
                      ? 'border-[#15803D]/25 bg-[#15803D]/[0.07] text-[#15803D] dark:text-[#86EFAC]'
                      : 'border-[#B5141C]/25 bg-[#B5141C]/[0.07] text-[#8C0C10] dark:text-[#F28489]'
                  }`}
                >
                  {flashSim.verdictAr}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ANCHORED SIDE OFFER & PREVIEW PANEL (Strictly Sticky in Its Side Slot — Never Jumps Up or Drops Below!) */}
        <aside className="space-y-4 xl:sticky xl:top-4 xl:col-span-4">
          {selectedRow && (
            <MagicCard>
              <div className="space-y-3.5 p-4">
                <div className="flex items-center justify-between gap-2 border-b border-[#14171F]/8 pb-3 dark:border-white/10">
                  <div className="flex items-center gap-2.5">
                    {PACK_ART[selectedRow.packageId] && (
                      <img
                        src={PACK_ART[selectedRow.packageId]}
                        alt={selectedRow.labelAr}
                        className="h-11 w-11 rounded-xl object-contain"
                      />
                    )}
                    <div>
                      <p className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                        معاينة عرض {selectedRow.labelAr}
                      </p>
                      <Chip
                        size="small"
                        color={selectedRow.isLossAlert ? 'error' : 'success'}
                        variant="outlined"
                        label={selectedRow.strategyBadgeAr}
                        sx={{ mt: 0.5, height: 20, fontSize: '0.62rem' }}
                      />
                    </div>
                  </div>
                </div>

                {/* Live Price & Margin Snapshot */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl bg-[#F4F6F9] p-2.5 text-center dark:bg-[#0E1118]">
                    <span className="block text-[10px] font-bold text-[#6C7689]">تكلفة Midasbuy</span>
                    <span className="font-mono-num text-sm font-black">
                      {fmt(selectedRow.effectiveLandedCostEgp)} ج.م
                    </span>
                  </div>
                  <div className="rounded-xl bg-[#F4F6F9] p-2.5 text-center dark:bg-[#0E1118]">
                    <span className="block text-[10px] font-bold text-[#6C7689]">سعر متجري</span>
                    <span className="font-mono-num text-sm font-black text-[#B5141C] dark:text-[#F28489]">
                      {selectedRow.currentStorePriceEgp} ج.م
                    </span>
                  </div>
                  <div className="rounded-xl bg-[#15803D]/10 p-2.5 text-center">
                    <span className="block text-[10px] font-bold text-[#15803D] dark:text-[#86EFAC]">
                      صافي إنستا باي
                    </span>
                    <span className="font-mono-num text-sm font-black text-[#15803D] dark:text-[#86EFAC]">
                      +{fmt(selectedRow.netProfitInstapayEgp)} ج.م
                    </span>
                  </div>
                  <div className="rounded-xl bg-[#F4F6F9] p-2.5 text-center dark:bg-[#0E1118]">
                    <span className="block text-[10px] font-bold text-[#6C7689]">صافي المحفظة</span>
                    <span className="font-mono-num text-sm font-black">
                      {selectedRow.netProfitWalletEgp >= 0 ? '+' : ''}
                      {fmt(selectedRow.netProfitWalletEgp)} ج.م
                    </span>
                  </div>
                </div>

                {/* Pitch Advice */}
                <div className="flex items-start gap-2 rounded-2xl bg-[#F7F8FA] p-3 text-[11.5px] leading-relaxed text-[#374151] dark:bg-[#0E1118] dark:text-[#C4CCDA]">
                  {selectedRow.isLossAlert ? (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B5141C]" />
                  ) : (
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#9A6E1B] dark:text-[#DFB962]" />
                  )}
                  <p>{selectedRow.pitchRecommendationAr}</p>
                </div>

                <ShimmerButton
                  type="button"
                  onClick={() =>
                    onApplySinglePrice(
                      selectedRow.packageId,
                      selectedRow.recommendedSellingPriceEgp,
                    )
                  }
                  className="min-h-[38px] w-full text-xs"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>اعتماد السعر المقترح ({selectedRow.recommendedSellingPriceEgp} ج.م)</span>
                </ShimmerButton>
              </div>
            </MagicCard>
          )}

          {/* Anchored Smart Bundles Card */}
          <div className="rounded-[22px] border border-[#14171F]/10 bg-white/90 p-4 backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/90">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#15803D]" />
              <h4 className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                باقات Combo لرفع متوسط الطلب
              </h4>
            </div>
            <div className="mt-2.5 space-y-2">
              {bundles.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between gap-2 rounded-2xl bg-[#F7F8FA] px-3 py-2 dark:bg-[#1B202D]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                      {b.titleAr}
                    </p>
                    <p className="truncate text-[10px] text-[#5A6476] dark:text-[#94A0B4]">
                      {b.customerSaveAr}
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
        </aside>
      </div>
    </div>
  );
}
