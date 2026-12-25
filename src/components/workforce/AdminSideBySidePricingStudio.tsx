import { useMemo, useState } from 'react';
import Chip from '@mui/material/Chip';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  Flame,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  X,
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
  { mode: 'acquisition', labelAr: 'جذب عملاء جدد', hintAr: 'سعر دخول شرس لـ 60 و 325 UC' },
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
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<'detail' | 'simulator'>('detail');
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

  const openTierDrawer = (packId: string, tab: 'detail' | 'simulator' = 'detail') => {
    setSelectedPackId(packId);
    setDrawerTab(tab);
    setDrawerOpen(true);
  };

  return (
    <div data-testid="side-by-side-pricing-studio" className="mx-auto max-w-5xl space-y-4">
      {/* 1. TOP CENTERED KPI CARDS (MagicCard + NumberTicker) */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <MagicCard>
          <div className="p-3.5 text-center">
            <span className="block text-[10.5px] font-bold text-[#5B6478] dark:text-[#8E98AC]">
              خصم Midasbuy الحي
            </span>
            <p className="mt-1 text-xl font-black text-[#15803D] dark:text-[#86EFAC]">
              -<NumberTicker value={matrix[0]?.midasbuyDiscountPct ?? 5.88} decimalPlaces={2} suffix="%" />
            </p>
            <span className="text-[10px] font-semibold text-[#64748B]">مطبّق تلقائياً</span>
          </div>
        </MagicCard>

        <MagicCard>
          <div className="p-3.5 text-center">
            <span className="block text-[10.5px] font-bold text-[#5B6478] dark:text-[#8E98AC]">
              متوسط توفير العميل
            </span>
            <p className="mt-1 text-xl font-black text-[#0369A1] dark:text-[#7DD3FC]">
              <NumberTicker value={avgSavings} />{' '}
              <span className="text-xs font-bold">ج.م</span>
            </p>
            <span className="text-[10px] font-semibold text-[#64748B]">أرخص من متوسط مصر</span>
          </div>
        </MagicCard>

        <MagicCard>
          <div className="p-3.5 text-center">
            <span className="block text-[10.5px] font-bold text-[#5B6478] dark:text-[#8E98AC]">
              إجمالي الربح المقترح
            </span>
            <p className="mt-1 text-xl font-black text-[#9E741F] dark:text-[#E3BE68]">
              +<NumberTicker value={totalRecommendedProfit} />{' '}
              <span className="text-xs font-bold">ج.م</span>
            </p>
            <span className="text-[10px] font-semibold text-[#64748B]">على باقات الكتالوج</span>
          </div>
        </MagicCard>

        <MagicCard>
          <div className="p-3.5 text-center">
            <span className="block text-[10.5px] font-bold text-[#5B6478] dark:text-[#8E98AC]">
              درع حماية الهوامش
            </span>
            <p
              className={`mt-1 text-xl font-black ${
                lossCount > 0
                  ? 'text-[#990F17] dark:text-[#F28489]'
                  : 'text-[#15803D] dark:text-[#86EFAC]'
              }`}
            >
              {lossCount > 0 ? `${lossCount} تنبيه` : 'آمن 100%'}
            </p>
            <span className="text-[10px] font-semibold text-[#64748B]">حساب حتمي بدون AI</span>
          </div>
        </MagicCard>
      </div>

      {/* 2. CENTERED PRICING MAP & STRATEGY CONTROL BAR */}
      <div className="rounded-[24px] border border-[#14171F]/10 bg-white/95 p-4 text-center shadow-xs backdrop-blur-md sm:p-5 dark:border-white/10 dark:bg-[#141822]/92">
        <h3 className="font-display text-sm font-black text-[#0F172A] sm:text-base dark:text-[#F2F4F8]">
          خريطة التسعير الاستراتيجية (Midasbuy مصر)
        </h3>
        <p className="mt-0.5 text-[11.5px] text-[#5B6478] dark:text-[#94A0B4]">
          اختر استراتيجية البيع وعدّل أي سعر مباشرة — والتفاصيل والمحاكي يفتحان في لوحة جانبية بدون نزول في الشاشة.
        </p>

        {/* Centered 3-Strategy Selector */}
        <div className="mx-auto mt-3.5 grid max-w-2xl grid-cols-1 gap-2 sm:grid-cols-3">
          {MODE_OPTIONS.map((opt) => {
            const active = pricingConfig.mode === opt.mode;
            return (
              <button
                key={opt.mode}
                type="button"
                onClick={() => onUpdateConfig({ mode: opt.mode })}
                className={`tap-press rounded-2xl border px-3 py-2.5 text-center transition ${
                  active
                    ? 'border-[#990F17]/55 bg-[#990F17]/[0.07] text-[#0F172A] shadow-2xs dark:border-[#E03E47]/60 dark:bg-[#990F17]/22 dark:text-white'
                    : 'border-[#14171F]/8 bg-[#F4F6FA] text-[#5B6478] hover:border-[#14171F]/20 dark:border-white/10 dark:bg-[#1B202D] dark:text-[#A4AEBF]'
                }`}
              >
                <p className="font-display text-xs font-black">{opt.labelAr}</p>
                <p className="mt-0.5 text-[10px] opacity-80">{opt.hintAr}</p>
              </button>
            );
          })}
        </div>

        {/* Centered Fee Shield + Action Pills */}
        <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2 border-t border-[#14171F]/8 pt-3.5 dark:border-white/10">
          <label className="inline-flex items-center gap-2 rounded-xl border border-[#14171F]/10 bg-[#F4F6FA] px-3 py-1.5 text-[11px] font-bold dark:border-white/10 dark:bg-[#1B202D]">
            <span className="text-[#5B6478] dark:text-[#94A0B4]">بطاقة/FX %</span>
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
              className="font-mono-num w-11 bg-transparent text-center text-xs font-black text-[#0F172A] outline-none dark:text-white"
            />
          </label>

          <label className="inline-flex items-center gap-2 rounded-xl border border-[#14171F]/10 bg-[#F4F6FA] px-3 py-1.5 text-[11px] font-bold dark:border-white/10 dark:bg-[#1B202D]">
            <span className="text-[#5B6478] dark:text-[#94A0B4]">المحافظ %</span>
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
              className="font-mono-num w-11 bg-transparent text-center text-xs font-black text-[#0F172A] outline-none dark:text-white"
            />
          </label>

          <ShimmerButton
            type="button"
            onClick={handleApplyAllRecommended}
            className="min-h-[36px] px-4 text-xs"
          >
            <Check className="h-3.5 w-3.5" />
            <span>اعتماد كل الأسعار المقترحة</span>
          </ShimmerButton>

          <button
            type="button"
            onClick={() => openTierDrawer(selectedPackId, 'simulator')}
            className="tap-press inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#14171F]/12 bg-[#F4F6FA] px-3.5 text-xs font-extrabold text-[#0F172A] transition hover:border-[#990F17]/45 hover:text-[#990F17] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
          >
            <Flame className="h-3.5 w-3.5 text-[#990F17] dark:text-[#F28489]" />
            <span>محاكي الفلاش والـ Combos</span>
          </button>

          <button
            type="button"
            onClick={() => onHandoffToCreative(matrix)}
            className="tap-press inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#14171F]/12 bg-[#F4F6FA] px-3.5 text-xs font-extrabold text-[#0F172A] transition hover:border-[#15803D]/45 hover:text-[#15803D] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
          >
            <Send className="h-3.5 w-3.5 text-[#15803D]" />
            <span>تسليم للجرافيك</span>
          </button>
        </div>
      </div>

      {/* 3. CENTERED 2-COLUMN RED POWER SIGNATURE UC PRICE CARDS (Zero Side Comparison Table!) */}
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        {matrix.map((row) => {
          const isEdited = draftPrices[row.packageId] !== undefined;
          const isPopular = row.packageId === 'uc-660';

          return (
            <MagicCard
              key={row.packageId}
              gradientFrom={row.isLossAlert ? '#990F17' : '#9E741F'}
              gradientTo={row.isLossAlert ? '#F28489' : '#15803D'}
              className={
                row.isLossAlert
                  ? 'border-[#990F17]/40'
                  : isPopular
                    ? 'border-[#990F17]/30'
                    : ''
              }
            >
              <div className="flex h-full flex-col justify-between gap-3 p-4">
                {/* Card Top: UC Art + Gold UC Title + Red Power Price Pill */}
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    {PACK_ART[row.packageId] && (
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-[#9E741F]/20 bg-[#FBF8F1] p-1.5 dark:border-[#E3BE68]/20 dark:bg-[#1D1A12]">
                        <img
                          src={PACK_ART[row.packageId]}
                          alt={row.labelAr}
                          className="h-11 w-11 object-contain drop-shadow-xs"
                        />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h4 className="font-display truncate text-sm font-black text-[#9E741F] dark:text-[#E3BE68]">
                          {row.labelAr}
                        </h4>
                        {isPopular && (
                          <Chip
                            size="small"
                            color="primary"
                            label="الأكثر طلباً"
                            sx={{ height: 19, fontSize: '0.6rem', '& .MuiChip-label': { px: 0.8 } }}
                          />
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] font-bold text-[#5B6478] dark:text-[#94A0B4]">
                        Midasbuy:{' '}
                        <span className="font-mono-num font-black text-[#0F172A] dark:text-white">
                          {fmt(row.effectiveLandedCostEgp)} ج.م
                        </span>{' '}
                        <span className="font-mono-num text-[10px] text-[#94A3B8] line-through">
                          {fmt(row.midasbuyBasePriceEgp)}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 text-left">
                    <span className="font-display font-mono-num block text-xl font-black text-[#990F17] dark:text-[#F28489]">
                      {row.currentStorePriceEgp} <span className="text-xs">ج.م</span>
                    </span>
                    <span
                      className={`font-mono-num block text-[10.5px] font-extrabold ${
                        row.isLossAlert
                          ? 'text-[#990F17] dark:text-[#F28489]'
                          : 'text-[#15803D] dark:text-[#86EFAC]'
                      }`}
                    >
                      ربح: {row.netProfitInstapayEgp >= 0 ? '+' : ''}
                      {fmt(row.netProfitInstapayEgp)} ج.م ({row.netMarginPct}%)
                    </span>
                  </div>
                </div>

                {/* Card Middle: Clean Inline Price Input + Compact Profit/Savings Strip */}
                <div className="grid grid-cols-3 items-center gap-2 rounded-2xl bg-[#F4F6FA] p-2.5 dark:bg-[#0E1118]">
                  <label className="rounded-xl border border-[#14171F]/10 bg-white px-2.5 py-1 text-center dark:border-white/10 dark:bg-[#171C28]">
                    <span className="block text-[9.5px] font-bold text-[#64748B]">سعرك (ج.م)</span>
                    <input
                      type="number"
                      dir="ltr"
                      min="1"
                      value={row.currentStorePriceEgp}
                      onChange={(e) => {
                        const val = Math.max(1, Number(e.target.value) || 0);
                        setDraftPrices((prev) => ({ ...prev, [row.packageId]: val }));
                      }}
                      className="font-mono-num w-full bg-transparent text-center text-sm font-black text-[#0F172A] outline-none dark:text-[#E3BE68]"
                    />
                  </label>

                  <div className="text-center">
                    <span className="block text-[9.5px] font-bold text-[#64748B]">صافي المحفظة</span>
                    <span
                      className={`font-mono-num text-xs font-black ${
                        row.netProfitWalletEgp < 0
                          ? 'text-[#990F17] dark:text-[#F28489]'
                          : 'text-[#15803D] dark:text-[#86EFAC]'
                      }`}
                    >
                      {row.netProfitWalletEgp >= 0 ? '+' : ''}
                      {fmt(row.netProfitWalletEgp)} ج.م
                    </span>
                  </div>

                  <div className="text-center">
                    <span className="block text-[9.5px] font-bold text-[#64748B]">توفير العميل</span>
                    <span className="font-mono-num text-xs font-black text-[#0369A1] dark:text-[#7DD3FC]">
                      {row.customerSavingsVsEgyptAvgEgp > 0
                        ? `${fmt(row.customerSavingsVsEgyptAvgEgp)} ج.م`
                        : 'سعر السوق'}
                    </span>
                  </div>
                </div>

                {/* Card Footer: Apply Buttons + Side Drawer Trigger */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => openTierDrawer(row.packageId, 'detail')}
                    className="tap-press inline-flex items-center gap-1 rounded-xl border border-[#14171F]/10 bg-[#F4F6FA] px-2.5 py-1.5 text-[11px] font-extrabold text-[#475569] transition hover:border-[#990F17]/40 hover:text-[#990F17] dark:border-white/10 dark:bg-[#1B202D] dark:text-[#C4CCDA]"
                  >
                    <SlidersHorizontal className="h-3 w-3" />
                    <span>تحليل وعرض جانبي</span>
                  </button>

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
                        className="tap-press inline-flex items-center gap-1 rounded-xl bg-[#15803D] px-3 py-1.5 text-[11px] font-extrabold text-white"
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
                      className="tap-press inline-flex items-center gap-1 rounded-xl border border-[#990F17]/25 bg-[#990F17]/10 px-3 py-1.5 text-[11px] font-extrabold text-[#990F17] transition hover:bg-[#990F17] hover:text-white dark:border-[#F28489]/30 dark:text-[#F28489]"
                    >
                      <TrendingUp className="h-3.5 w-3.5" />
                      <span>اعتماد {row.recommendedSellingPriceEgp} ج.م</span>
                    </button>
                  </div>
                </div>
              </div>
            </MagicCard>
          );
        })}
      </div>

      {/* 4. SIDE MATERIAL UI DRAWER (Appears on the side — NEVER drops below cards or jumps scroll!) */}
      <Drawer
        anchor="left"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        slotProps={{
          paper: {
            sx: {
              width: { xs: '92vw', sm: 450 },
              p: 0,
            },
          },
        }}
      >
        <div dir="rtl" className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-[#14171F]/10 px-5 py-4 dark:border-white/10">
            <div>
              <span className="text-[10px] font-extrabold text-[#990F17] dark:text-[#F28489]">
                لوحة التحليل والمحاكي الجانبية
              </span>
              <h3 className="font-display text-sm font-black text-[#0F172A] dark:text-white">
                {selectedRow?.labelAr ?? 'تحليل الباقة'}
              </h3>
            </div>
            <IconButton size="small" onClick={() => setDrawerOpen(false)} aria-label="إغلاق">
              <X className="h-4 w-4" />
            </IconButton>
          </div>

          <div className="border-b border-[#14171F]/10 px-3 dark:border-white/10">
            <Tabs
              value={drawerTab}
              onChange={(_, val: 'detail' | 'simulator') => setDrawerTab(val)}
              variant="fullWidth"
            >
              <Tab value="detail" label="تحليل الباقة والبيع" />
              <Tab value="simulator" label="محاكي الفلاش والـ Combos" />
            </Tabs>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {drawerTab === 'detail' && selectedRow && (
              <>
                <div className="flex items-center justify-between rounded-2xl bg-[#F4F6FA] p-4 dark:bg-[#1B202D]">
                  <div className="flex items-center gap-3">
                    {PACK_ART[selectedRow.packageId] && (
                      <img
                        src={PACK_ART[selectedRow.packageId]}
                        alt={selectedRow.labelAr}
                        className="h-12 w-12 object-contain"
                      />
                    )}
                    <div>
                      <p className="font-display text-sm font-black">{selectedRow.labelAr}</p>
                      <p className="text-[11px] text-[#64748B]">{selectedRow.strategyBadgeAr}</p>
                    </div>
                  </div>
                  <span className="font-mono-num text-lg font-black text-[#990F17] dark:text-[#F28489]">
                    {selectedRow.currentStorePriceEgp} ج.م
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-2xl border border-[#14171F]/8 p-3 text-center dark:border-white/10">
                    <span className="block text-[10px] font-bold text-[#64748B]">تكلفة Midasbuy الفعلية</span>
                    <span className="font-mono-num text-sm font-black">
                      {fmt(selectedRow.effectiveLandedCostEgp)} ج.م
                    </span>
                  </div>
                  <div className="rounded-2xl border border-[#14171F]/8 p-3 text-center dark:border-white/10">
                    <span className="block text-[10px] font-bold text-[#64748B]">السعر المقترح</span>
                    <span className="font-mono-num text-sm font-black text-[#15803D] dark:text-[#86EFAC]">
                      {selectedRow.recommendedSellingPriceEgp} ج.م
                    </span>
                  </div>
                  <div className="rounded-2xl border border-[#14171F]/8 p-3 text-center dark:border-white/10">
                    <span className="block text-[10px] font-bold text-[#64748B]">متوسط متاجر مصر</span>
                    <span className="font-mono-num text-sm font-black">
                      {selectedRow.egyptDirectAvgEgp} ج.م
                    </span>
                  </div>
                  <div className="rounded-2xl border border-[#14171F]/8 p-3 text-center dark:border-white/10">
                    <span className="block text-[10px] font-bold text-[#64748B]">صافي ربح إنستا باي</span>
                    <span className="font-mono-num text-sm font-black text-[#15803D] dark:text-[#86EFAC]">
                      +{fmt(selectedRow.netProfitInstapayEgp)} ج.م
                    </span>
                  </div>
                </div>

                <div
                  className={`flex items-start gap-2.5 rounded-2xl border p-4 text-xs leading-relaxed ${
                    selectedRow.isLossAlert
                      ? 'border-[#990F17]/30 bg-[#990F17]/[0.06] text-[#990F17] dark:text-[#F28489]'
                      : 'border-[#9E741F]/25 bg-[#FBF8F1] text-[#334155] dark:border-[#E3BE68]/25 dark:bg-[#1C1912] dark:text-[#D5DCE8]'
                  }`}
                >
                  {selectedRow.isLossAlert ? (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  ) : (
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#9E741F] dark:text-[#E3BE68]" />
                  )}
                  <div>
                    <p className="font-display text-xs font-black">توصية العرض وطريقة البيع</p>
                    <p className="mt-1">{selectedRow.pitchRecommendationAr}</p>
                  </div>
                </div>

                <ShimmerButton
                  type="button"
                  onClick={() => {
                    onApplySinglePrice(
                      selectedRow.packageId,
                      selectedRow.recommendedSellingPriceEgp,
                    );
                    setDrawerOpen(false);
                  }}
                  className="min-h-[40px] w-full text-xs"
                >
                  <Check className="h-4 w-4" />
                  <span>اعتماد السعر المقترح ({selectedRow.recommendedSellingPriceEgp} ج.م)</span>
                </ShimmerButton>
              </>
            )}

            {drawerTab === 'simulator' && (
              <>
                <div className="space-y-3 rounded-2xl border border-[#14171F]/10 bg-[#F4F6FA] p-4 dark:border-white/10 dark:bg-[#1B202D]">
                  <div className="flex items-center gap-2">
                    <Flame className="h-4 w-4 text-[#990F17]" />
                    <h4 className="font-display text-xs font-black">
                      محاكي عروض الفلاش ونقطة التعادل (What-If)
                    </h4>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <select
                      value={selectedPackId}
                      onChange={(e) => setSelectedPackId(e.target.value)}
                      className="rounded-xl border border-[#14171F]/12 bg-white px-2.5 py-2 text-xs font-bold dark:border-white/12 dark:bg-[#141822]"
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
                      className="font-mono-num rounded-xl border border-[#14171F]/12 bg-white px-2.5 py-2 text-xs font-bold dark:border-white/12 dark:bg-[#141822]"
                    />
                    <input
                      type="number"
                      dir="ltr"
                      min="1"
                      max="500"
                      value={flashDailyOrders}
                      onChange={(e) => setFlashDailyOrders(Math.max(1, Number(e.target.value) || 10))}
                      placeholder="طلبات/يوم"
                      className="font-mono-num rounded-xl border border-[#14171F]/12 bg-white px-2.5 py-2 text-xs font-bold dark:border-white/12 dark:bg-[#141822]"
                    />
                  </div>

                  {flashSim && (
                    <div
                      className={`rounded-2xl border p-3 text-xs leading-relaxed ${
                        flashSim.isSafe
                          ? 'border-[#15803D]/25 bg-[#15803D]/[0.08] text-[#15803D] dark:text-[#86EFAC]'
                          : 'border-[#990F17]/25 bg-[#990F17]/[0.08] text-[#990F17] dark:text-[#F28489]'
                      }`}
                    >
                      <p className="font-extrabold">{flashSim.verdictAr}</p>
                    </div>
                  )}
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-[#15803D]" />
                    <h4 className="font-display text-xs font-black">
                      باقات Combo ذكية لرفع متوسط الطلب (AOV)
                    </h4>
                  </div>
                  {bundles.map((b) => (
                    <div
                      key={b.id}
                      className="flex items-center justify-between gap-2 rounded-2xl border border-[#14171F]/8 bg-[#F4F6FA] px-3.5 py-2.5 dark:border-white/10 dark:bg-[#1B202D]"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-black text-[#0F172A] dark:text-[#F2F4F8]">
                          {b.titleAr}
                        </p>
                        <p className="truncate text-[10.5px] text-[#5B6478] dark:text-[#94A0B4]">
                          {b.includedAr} · {b.customerSaveAr}
                        </p>
                      </div>
                      <div className="shrink-0 text-left">
                        <p className="font-mono-num text-xs font-black text-[#9E741F] dark:text-[#E3BE68]">
                          {b.bundlePriceEgp} ج.م
                        </p>
                        <p className="font-mono-num inline-flex items-center gap-0.5 text-[10px] font-bold text-[#15803D] dark:text-[#86EFAC]">
                          <ArrowUpRight className="h-3 w-3" />+{fmt(b.netProfitEgp)} ج.م
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </Drawer>
    </div>
  );
}
