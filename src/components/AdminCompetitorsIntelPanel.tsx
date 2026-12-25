import { useMemo, useState } from 'react';
import {
  ArrowDownUp,
  Award,
  BarChart3,
  Calculator,
  Check,
  CheckCircle2,
  ExternalLink,
  Globe,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  Sparkles,
  Store,
  Tag,
  Target,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  formatEgpExact,
  parseBulkCompetitorUrls,
  type CompetitivePriceRow,
  type CompetitorSegment,
  type CompetitorStoreListing,
  type PricingStrategySettings,
} from '../services/aiAgentsService';
import {
  UC_1800_ASSET,
  UC_300_ASSET,
  UC_3850_ASSET,
  UC_600_ASSET,
  UC_60_ASSET,
  UC_8100_ASSET,
  formatEgp,
} from '../utils/storeData';

const PACK_ARTWORK: Readonly<Record<string, string>> = {
  'uc-60': UC_60_ASSET,
  'uc-325': UC_300_ASSET,
  'uc-660': UC_600_ASSET,
  'uc-1800': UC_1800_ASSET,
  'uc-3850': UC_3850_ASSET,
  'uc-8100': UC_8100_ASSET,
};

interface AdminCompetitorsIntelPanelProps {
  pricingRows: readonly CompetitivePriceRow[];
  pricingSettings: PricingStrategySettings;
  competitors: readonly CompetitorStoreListing[];
  scanningUrls: readonly string[];
  onUpdatePricingConfig: (patch: Partial<PricingStrategySettings>) => void;
  onApplyRecommendedPrice: (packageId: string, newPriceEgp: number, labelAr: string) => void;
  onApplyAllRecommendedPrices: () => void;
  onAddCompetitors: (items: readonly CompetitorStoreListing[], autoScan: boolean) => void;
  onUpdateCompetitorPrice: (competitorId: string, packageId: string, priceEgp: number | null) => void;
  onDeleteCompetitor: (competitorId: string) => void;
  onScanCompetitorUrls: (urls: readonly string[]) => Promise<void>;
}

const SEGMENT_LABELS: Record<CompetitorSegment, string> = {
  egypt_direct: 'متجر مصري مباشر',
  egypt_platform: 'منصة وبطاقات في مصر',
  global_platform: 'منصة عالمية',
  custom: 'مضاف يدوياً',
};

const PACKAGE_OPTIONS: ReadonlyArray<{ id: string; label: string }> = [
  { id: 'uc-60', label: '60 UC' },
  { id: 'uc-325', label: '325 UC' },
  { id: 'uc-660', label: '660 UC' },
  { id: 'uc-1800', label: '1,800 UC' },
  { id: 'uc-3850', label: '3,850 UC' },
  { id: 'uc-8100', label: '8,100 UC' },
];

export function AdminCompetitorsIntelPanel({
  pricingRows,
  pricingSettings,
  competitors,
  scanningUrls,
  onUpdatePricingConfig,
  onApplyRecommendedPrice,
  onApplyAllRecommendedPrices,
  onAddCompetitors,
  onUpdateCompetitorPrice,
  onDeleteCompetitor,
  onScanCompetitorUrls,
}: AdminCompetitorsIntelPanelProps) {
  const [subTab, setSubTab] = useState<'logic' | 'competitors' | 'simulator'>('logic');
  const [selectedPackId, setSelectedPackId] = useState<string>('uc-660');
  const [segmentFilter, setSegmentFilter] = useState<'all' | CompetitorSegment>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  // Add single or bulk (up to 100+) competitors UI
  const [showAddBox, setShowAddBox] = useState(false);
  const [addMode, setAddMode] = useState<'single' | 'bulk'>('single');
  const [newCompName, setNewCompName] = useState('');
  const [newCompUrl, setNewCompUrl] = useState('');
  const [newCompSegment, setNewCompSegment] = useState<CompetitorSegment>('egypt_direct');
  const [newComp60, setNewComp60] = useState('');
  const [newComp660, setNewComp660] = useState('');
  const [bulkUrlsText, setBulkUrlsText] = useState('');

  // Monthly Profit & Break-Even Simulator controls
  const [daily60Orders, setDaily60Orders] = useState(12);
  const [daily660Orders, setDaily660Orders] = useState(6);
  const [instapaySharePct, setInstapaySharePct] = useState(70);

  const selectedRow = useMemo(
    () => pricingRows.find((r) => r.packageId === selectedPackId) ?? pricingRows[0],
    [pricingRows, selectedPackId],
  );

  const filteredCompetitors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return competitors
      .filter((c) => {
        if (segmentFilter !== 'all' && c.segment !== segmentFilter) return false;
        if (q) {
          const hay = `${c.nameAr} ${c.url} ${c.paymentMethodsAr}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const pa = a.prices[selectedPackId] ?? (sortDir === 'asc' ? 999999 : -1);
        const pb = b.prices[selectedPackId] ?? (sortDir === 'asc' ? 999999 : -1);
        return sortDir === 'asc' ? pa - pb : pb - pa;
      });
  }, [competitors, segmentFilter, searchQuery, selectedPackId, sortDir]);

  const egyptDirectCount = competitors.filter((c) => c.segment === 'egypt_direct').length;
  const egyptPlatformCount = competitors.filter((c) => c.segment === 'egypt_platform').length;
  const globalCount = competitors.filter((c) => c.segment === 'global_platform').length;
  const customCount = competitors.filter((c) => c.isCustom || c.segment === 'custom').length;

  const pack60Row = pricingRows.find((r) => r.packageId === 'uc-60');
  const pack660Row = pricingRows.find((r) => r.packageId === 'uc-660');

  const monthlySim = useMemo(() => {
    const instaWeight = instapaySharePct / 100;
    const walletWeight = 1 - instaWeight;

    const calcBlendedMonthly = (useRecommended: boolean) => {
      let total = 0;
      if (pack60Row) {
        const unitInsta = useRecommended ? pack60Row.recommendedProfitEgp : pack60Row.netProfitInstapayEgp;
        const unitWallet = useRecommended
          ? Math.round(
              pack60Row.recommendedPriceEgp -
                pack60Row.midasbuyCostEgp -
                (pack60Row.recommendedPriceEgp * pricingSettings.walletCashoutFeePct) / 100 -
                pricingSettings.couponBufferEgp,
            )
          : pack60Row.netProfitWalletEgp;
        total += daily60Orders * 30 * (unitInsta * instaWeight + unitWallet * walletWeight);
      }
      if (pack660Row) {
        const unitInsta = useRecommended ? pack660Row.recommendedProfitEgp : pack660Row.netProfitInstapayEgp;
        const unitWallet = useRecommended
          ? Math.round(
              pack660Row.recommendedPriceEgp -
                pack660Row.midasbuyCostEgp -
                (pack660Row.recommendedPriceEgp * pricingSettings.walletCashoutFeePct) / 100 -
                pricingSettings.couponBufferEgp,
            )
          : pack660Row.netProfitWalletEgp;
        total += daily660Orders * 30 * (unitInsta * instaWeight + unitWallet * walletWeight);
      }
      return Math.round(total);
    };

    const currentMonthly = calcBlendedMonthly(false);
    const smartMonthly = calcBlendedMonthly(true);
    return {
      currentMonthly,
      smartMonthly,
      monthlyDelta: smartMonthly - currentMonthly,
    };
  }, [
    daily60Orders,
    daily660Orders,
    instapaySharePct,
    pack60Row,
    pack660Row,
    pricingSettings.walletCashoutFeePct,
    pricingSettings.couponBufferEgp,
  ]);

  const handleAddSingleCompetitor = () => {
    const cleanUrl = newCompUrl.trim();
    const withProto = /^https?:\/\//i.test(cleanUrl) ? cleanUrl : `https://${cleanUrl}`;
    let hostName = newCompName.trim();
    try {
      const parsed = new URL(withProto);
      if (!hostName) hostName = parsed.hostname.replace(/^www\./i, '');
      const prices: Record<string, number> = {};
      const p60 = Number(newComp60);
      const p660 = Number(newComp660);
      if (Number.isFinite(p60) && p60 >= 30) prices['uc-60'] = Math.round(p60);
      if (Number.isFinite(p660) && p660 >= 300) prices['uc-660'] = Math.round(p660);

      const item: CompetitorStoreListing = {
        id: `custom-comp-${Date.now().toString(36)}`,
        nameAr: hostName,
        url: parsed.href,
        segment: newCompSegment,
        paymentMethodsAr:
          newCompSegment === 'egypt_direct' ? 'محافظ مصرية / إنستا باي' : 'متجر منافس مضاف',
        deliveryAr: 'حسب الموقع',
        prices,
        scanStatus: Object.keys(prices).length > 0 ? 'manual' : 'benchmark_cached',
        isCustom: true,
        lastCheckedAt: new Date().toISOString(),
      };
      onAddCompetitors([item], Object.keys(prices).length === 0);
      setNewCompName('');
      setNewCompUrl('');
      setNewComp60('');
      setNewComp660('');
      setShowAddBox(false);
    } catch {
      // ignore invalid URL
    }
  };

  const handleBulkImport = () => {
    const parsed = parseBulkCompetitorUrls(bulkUrlsText);
    if (parsed.length === 0) return;
    onAddCompetitors(parsed, true);
    setBulkUrlsText('');
    setShowAddBox(false);
  };

  return (
    <div className="space-y-5">
      {/* Calm Segmented 3-Tab Switcher + Restrained Action Button */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#14171F]/8 pb-3.5 dark:border-white/10">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-[#F4F6F9] p-1 dark:bg-[#0E1118]">
          <button
            type="button"
            onClick={() => setSubTab('logic')}
            className={`tap-press inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-all ${
              subTab === 'logic'
                ? 'bg-white text-[#14171F] shadow-2xs dark:bg-[#1B202D] dark:text-[#F2F4F8]'
                : 'text-[#5A6476] hover:text-[#14171F] dark:text-[#94A0B4] dark:hover:text-[#F2F4F8]'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span>تحليل الربحية والقرار الذكي</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('competitors')}
            className={`tap-press inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-all ${
              subTab === 'competitors'
                ? 'bg-white text-[#14171F] shadow-2xs dark:bg-[#1B202D] dark:text-[#F2F4F8]'
                : 'text-[#5A6476] hover:text-[#14171F] dark:text-[#94A0B4] dark:hover:text-[#F2F4F8]'
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            <span>قائمة كل المنافسين ({competitors.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('simulator')}
            className={`tap-press inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-all ${
              subTab === 'simulator'
                ? 'bg-white text-[#14171F] shadow-2xs dark:bg-[#1B202D] dark:text-[#F2F4F8]'
                : 'text-[#5A6476] hover:text-[#14171F] dark:text-[#94A0B4] dark:hover:text-[#F2F4F8]'
            }`}
          >
            <Calculator className="h-3.5 w-3.5" />
            <span>محاكي الربح ونقطة التعادل</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onApplyAllRecommendedPrices}
          className="tap-press inline-flex items-center gap-1.5 rounded-xl bg-[#14171F] px-4 py-2 text-xs font-bold text-white transition hover:opacity-90 dark:bg-[#F2F4F8] dark:text-[#14171F]"
        >
          <Check className="h-3.5 w-3.5" />
          <span>اعتماد كل الأسعار الذكية</span>
        </button>
      </div>

      {/* TAB 1: CALM, CENTERED, EYE-COMFORTABLE PROFITABILITY MATRIX */}
      {subTab === 'logic' && (
        <div className="space-y-4">
          {/* Top 4 Calm Centered Executive Summary Cards */}
          {pack660Row && pack60Row && (
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <div className="rounded-2xl border border-[#14171F]/8 bg-[#F7F8FA] p-4 text-center dark:border-white/10 dark:bg-[#1A1F2B]">
                <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-xl bg-white text-[#475061] shadow-2xs dark:bg-[#141822] dark:text-[#B4BCCB]">
                  <Globe className="h-4 w-4" strokeWidth={1.9} />
                </div>
                <p className="mt-2 text-[11px] font-semibold text-[#647084] dark:text-[#94A0B4]">
                  نطاق الرصد النشط
                </p>
                <p className="font-display tabular-nums mt-1 text-lg font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                  {competitors.length} منافس
                </p>
                <p className="mt-0.5 text-[10.5px] font-medium text-[#647084] dark:text-[#848FA3]">
                  منهم {egyptDirectCount} متجر مصري مباشر
                </p>
              </div>

              <div className="rounded-2xl border border-[#14171F]/8 bg-[#F7F8FA] p-4 text-center dark:border-white/10 dark:bg-[#1A1F2B]">
                <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-xl bg-white text-[#475061] shadow-2xs dark:bg-[#141822] dark:text-[#B4BCCB]">
                  <Award className="h-4 w-4" strokeWidth={1.9} />
                </div>
                <p className="mt-2 text-[11px] font-semibold text-[#647084] dark:text-[#94A0B4]">
                  ترتيبك في 660 UC
                </p>
                <p className="font-display tabular-nums mt-1 text-lg font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                  #{pack660Row.redPowerMarketRank} من {pack660Row.competitorCount}
                </p>
                <p className="mt-0.5 text-[10.5px] font-medium text-[#647084] dark:text-[#848FA3]">
                  أرخص من {pack660Row.cheaperThanPct}% من السوق
                </p>
              </div>

              <div className="rounded-2xl border border-[#14171F]/8 bg-[#F7F8FA] p-4 text-center dark:border-white/10 dark:bg-[#1A1F2B]">
                <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-xl bg-white text-[#475061] shadow-2xs dark:bg-[#141822] dark:text-[#B4BCCB]">
                  <Target className="h-4 w-4" strokeWidth={1.9} />
                </div>
                <p className="mt-2 text-[11px] font-semibold text-[#647084] dark:text-[#94A0B4]">
                  الربع الذهبي (P25) · 660
                </p>
                <p className="font-display tabular-nums mt-1 text-lg font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                  {formatEgp(pack660Row.competitorP25Egp)}
                </p>
                <p className="mt-0.5 text-[10.5px] font-medium text-[#647084] dark:text-[#848FA3]">
                  الوسيط {formatEgp(pack660Row.competitorMedianEgp)} · مصر {formatEgp(pack660Row.egyptDirectAvgEgp)}
                </p>
              </div>

              <div className="rounded-2xl border border-[#14171F]/8 bg-[#F7F8FA] p-4 text-center dark:border-white/10 dark:bg-[#1A1F2B]">
                <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-xl bg-white text-[#475061] shadow-2xs dark:bg-[#141822] dark:text-[#B4BCCB]">
                  <TrendingUp className="h-4 w-4" strokeWidth={1.9} />
                </div>
                <p className="mt-2 text-[11px] font-semibold text-[#647084] dark:text-[#94A0B4]">
                  ترتيبك في 60 UC
                </p>
                <p className="font-display tabular-nums mt-1 text-lg font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                  #{pack60Row.redPowerMarketRank} من {pack60Row.competitorCount}
                </p>
                <p className="mt-0.5 text-[10.5px] font-medium text-[#647084] dark:text-[#848FA3]">
                  أرخص من {pack60Row.cheaperThanPct}% · وسيط {formatEgp(pack60Row.competitorMedianEgp)}
                </p>
              </div>
            </div>
          )}

          {/* Package-by-Package Calm Structured Pricing Cards */}
          <div className="space-y-4">
            {pricingRows.map((row) => {
              const packImg = PACK_ARTWORK[row.packageId];
              const isAlreadyApplied = row.recommendedPriceEgp === row.currentStorePriceEgp;

              // Subtle Price Positioning Scale (Cost -> Egypt Direct Avg)
              const minScale = row.midasbuyCostEgp;
              const maxScale = Math.max(
                row.egyptDirectAvgEgp,
                row.competitorMedianEgp,
                row.currentStorePriceEgp,
                row.recommendedPriceEgp,
                minScale + 10,
              );
              const span = Math.max(1, maxScale - minScale);
              const clampPct = (val: number) =>
                Math.max(2, Math.min(98, Math.round(((val - minScale) / span) * 100)));
              const currentPct = clampPct(row.currentStorePriceEgp);
              const recommendedPct = clampPct(row.recommendedPriceEgp);
              const cheapestPct = clampPct(row.cheapestCompetitorPriceEgp);

              return (
                <article
                  key={row.packageId}
                  className="overflow-hidden rounded-[22px] border border-[#14171F]/10 bg-white shadow-2xs dark:border-white/10 dark:bg-[#141822]"
                >
                  {/* HEADER: Clean Package Identity + Calm Rank + Competitors Button Only */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#14171F]/6 bg-[#F7F8FA]/75 px-4 py-3 dark:border-white/8 dark:bg-[#1A1F2B]/70">
                    <div className="flex min-w-0 items-center gap-3">
                      {packImg && (
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#14171F]/8 bg-white p-1.5 dark:border-white/10 dark:bg-[#141822]">
                          <img
                            src={packImg}
                            alt={row.labelAr}
                            loading="lazy"
                            className="h-8 w-8 object-contain"
                          />
                        </div>
                      )}
                      <div className="min-w-0">
                        <h4 className="font-display text-sm font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                          {row.labelAr}
                        </h4>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-[#647084] dark:text-[#94A0B4]">
                          <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 text-[10.5px] font-bold text-[#475061] dark:bg-[#141822] dark:text-[#B4BCCB]">
                            <Award className="h-3 w-3 text-[#647084]" />
                            <span>
                              المركز #{row.redPowerMarketRank} / {row.competitorCount} · أرخص من {row.cheaperThanPct}%
                            </span>
                          </span>
                          <span className="text-[10.5px] font-semibold text-[#647084] dark:text-[#848FA3]">
                            · {row.positionLabelAr}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPackId(row.packageId);
                        setSubTab('competitors');
                      }}
                      className="tap-press inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#14171F]/10 bg-white px-3.5 text-xs font-bold text-[#475061] transition hover:border-[#14171F]/25 hover:text-[#14171F] dark:border-white/10 dark:bg-[#141822] dark:text-[#B4BCCB] dark:hover:text-white"
                    >
                      <Globe className="h-3.5 w-3.5" />
                      <span>المنافسين ({row.competitorCount})</span>
                    </button>
                  </div>

                  {/* BODY: 5 BALANCED CENTERED CARDS (Midasbuy · Your Price · Cheapest · Suggested + Apply Square · Net Profit) */}
                  <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 xl:grid-cols-5">
                    {/* 1) Midasbuy Purchase Cost */}
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-[#14171F]/8 bg-[#F7F8FA] p-3.5 text-center dark:border-white/8 dark:bg-[#1A1F2B]">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#647084] dark:text-[#94A0B4]">
                        <ShoppingBag className="h-3.5 w-3.5" />
                        <span>Midasbuy</span>
                      </span>
                      <p className="font-display tabular-nums mt-2 text-base font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                        {formatEgpExact(row.midasbuyCostEgp)}
                      </p>
                      <p className="tabular-nums mt-1 text-[10.5px] font-medium text-[#647084] dark:text-[#848FA3]">
                        {row.midasbuyDiscountPct > 0 ? (
                          <>
                            <span className="line-through">{formatEgpExact(row.baseMidasbuyCostEgp)}</span>
                            <span className="mr-1 font-semibold text-[#15803D] dark:text-[#86EFAC]">
                              (-{row.midasbuyDiscountPct}%)
                            </span>
                          </>
                        ) : (
                          <span>سعر الشراء الرسمي</span>
                        )}
                      </p>
                    </div>

                    {/* 2) Your Current Store Price (Editable cleanly right here) */}
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-[#14171F]/8 bg-[#F7F8FA] p-3.5 text-center dark:border-white/8 dark:bg-[#1A1F2B]">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#647084] dark:text-[#94A0B4]">
                        <Tag className="h-3.5 w-3.5" />
                        <span>سعرك الحالي</span>
                      </span>
                      <label className="mt-2 inline-flex items-center justify-center gap-1 rounded-xl border border-[#14171F]/12 bg-white px-2.5 py-1 focus-within:border-[#14171F]/35 dark:border-white/12 dark:bg-[#141822]">
                        <input
                          type="number"
                          dir="ltr"
                          min={10}
                          value={row.currentStorePriceEgp}
                          onChange={(e) => {
                            const val = Math.round(Number(e.target.value));
                            if (Number.isFinite(val) && val >= 10) {
                              onApplyRecommendedPrice(row.packageId, val, row.labelAr);
                            }
                          }}
                          aria-label={`تعديل سعر ${row.labelAr}`}
                          className="font-display tabular-nums w-16 bg-transparent text-center text-base font-extrabold text-[#14171F] focus:outline-none dark:text-[#F2F4F8]"
                        />
                        <span className="text-[11px] font-semibold text-[#647084]">ج.م</span>
                      </label>
                      <p className="mt-1 text-[10.5px] font-medium text-[#647084] dark:text-[#848FA3]">
                        تعديل فوري للمتجر
                      </p>
                    </div>

                    {/* 3) Cheapest Competitor & Market Averages */}
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-[#14171F]/8 bg-[#F7F8FA] p-3.5 text-center dark:border-white/8 dark:bg-[#1A1F2B]">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#647084] dark:text-[#94A0B4]">
                        <Store className="h-3.5 w-3.5" />
                        <span>أرخص منافس</span>
                      </span>
                      <p className="font-display tabular-nums mt-2 text-base font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                        {formatEgp(row.cheapestCompetitorPriceEgp)}
                      </p>
                      <p className="mt-1 max-w-full truncate text-[10.5px] font-medium text-[#647084] dark:text-[#848FA3]">
                        {row.cheapestCompetitorNameAr} · مصر {row.egyptDirectAvgEgp}
                      </p>
                    </div>

                    {/* 4) Suggested Smart Price + Compact Square Apply Icon Button Inside */}
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-[#14171F]/10 bg-[#F7F8FA] p-3.5 text-center dark:border-white/10 dark:bg-[#1A1F2B]">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#647084] dark:text-[#94A0B4]">
                        <Target className="h-3.5 w-3.5" />
                        <span>السعر المقترح</span>
                      </span>

                      <div className="mt-2 flex items-center justify-center gap-2">
                        <p className="font-display tabular-nums text-base font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                          {formatEgp(row.recommendedPriceEgp)}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            onApplyRecommendedPrice(row.packageId, row.recommendedPriceEgp, row.labelAr)
                          }
                          title={isAlreadyApplied ? 'السعر معتمد بالفعل' : `اعتماد ${formatEgp(row.recommendedPriceEgp)}`}
                          aria-label={`اعتماد السعر المقترح ${formatEgp(row.recommendedPriceEgp)} لباقة ${row.labelAr}`}
                          className={`tap-press flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition ${
                            isAlreadyApplied
                              ? 'border border-[#14171F]/10 bg-white text-[#15803D] dark:border-white/10 dark:bg-[#141822] dark:text-[#86EFAC]'
                              : 'bg-[#14171F] text-white hover:opacity-85 dark:bg-[#F2F4F8] dark:text-[#14171F]'
                          }`}
                        >
                          {isAlreadyApplied ? (
                            <CheckCircle2 className="h-4 w-4" strokeWidth={2.1} />
                          ) : (
                            <Check className="h-4 w-4" strokeWidth={2.4} />
                          )}
                        </button>
                      </div>

                      <p className="tabular-nums mt-1 text-[10.5px] font-semibold text-[#15803D] dark:text-[#86EFAC]">
                        ربح مقترح +{row.recommendedProfitEgp} ج.م
                      </p>
                    </div>

                    {/* 5) Current Net Profit (InstaPay vs Wallets) */}
                    <div className="col-span-2 flex flex-col items-center justify-center rounded-2xl border border-[#14171F]/8 bg-[#F7F8FA] p-3.5 text-center sm:col-span-1 dark:border-white/8 dark:bg-[#1A1F2B]">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#647084] dark:text-[#94A0B4]">
                        <Wallet className="h-3.5 w-3.5" />
                        <span>صافي ربحك</span>
                      </span>
                      <div className="mt-2 flex items-center justify-center gap-3">
                        <div>
                          <span className="block text-[10px] font-medium text-[#647084]">إنستا باي</span>
                          <span
                            className={`font-display tabular-nums text-sm font-extrabold ${
                              row.netProfitInstapayEgp > 0
                                ? 'text-[#15803D] dark:text-[#86EFAC]'
                                : 'text-[#647084]'
                            }`}
                          >
                            {row.netProfitInstapayEgp >= 0 ? '+' : ''}
                            {row.netProfitInstapayEgp} ج.م
                          </span>
                        </div>
                        <span className="h-6 w-px bg-[#14171F]/10 dark:bg-white/10" aria-hidden="true" />
                        <div>
                          <span className="block text-[10px] font-medium text-[#647084]">محافظ</span>
                          <span
                            className={`font-display tabular-nums text-sm font-extrabold ${
                              row.netProfitWalletEgp > 0
                                ? 'text-[#15803D] dark:text-[#86EFAC]'
                                : 'text-[#647084]'
                            }`}
                          >
                            {row.netProfitWalletEgp >= 0 ? '+' : ''}
                            {row.netProfitWalletEgp} ج.م
                          </span>
                        </div>
                      </div>
                      <p className="mt-1 text-[10.5px] font-medium text-[#647084] dark:text-[#848FA3]">
                        الوسيط {row.competitorMedianEgp} · P25 {row.competitorP25Egp}
                      </p>
                    </div>
                  </div>

                  {/* SUBTLE CALM PRICE SPECTRUM BAR */}
                  <div className="px-4 pb-3">
                    <div className="rounded-xl bg-[#F7F8FA]/80 px-3.5 py-2 dark:bg-[#1A1F2B]/70">
                      <div dir="ltr" className="relative h-1.5 w-full rounded-full bg-[#14171F]/[0.08] dark:bg-white/10">
                        <div
                          className="absolute inset-y-0 left-0 rounded-full bg-[#475061]/30 dark:bg-white/25"
                          style={{ width: `${recommendedPct}%` }}
                        />
                        <span
                          title={`أرخص منافس: ${row.cheapestCompetitorPriceEgp} ج.م`}
                          style={{ left: `${cheapestPct}%` }}
                          className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-[#848FA3] dark:border-[#141822]"
                        />
                        <span
                          title={`السعر المقترح: ${row.recommendedPriceEgp} ج.م`}
                          style={{ left: `${recommendedPct}%` }}
                          className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-[#15803D] dark:border-[#141822]"
                        />
                        <span
                          title={`سعرك الحالي: ${row.currentStorePriceEgp} ج.م`}
                          style={{ left: `${currentPct}%` }}
                          className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#14171F] dark:border-[#141822] dark:bg-[#F2F4F8]"
                        />
                      </div>

                      <div className="tabular-nums mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[10px] font-medium text-[#647084] dark:text-[#848FA3]">
                        <span>التكلفة {formatEgpExact(minScale)}</span>
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="inline-flex items-center gap-1">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#14171F] dark:bg-[#F2F4F8]" />
                            <span>سعرك {row.currentStorePriceEgp}</span>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#15803D]" />
                            <span>المقترح {row.recommendedPriceEgp}</span>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#848FA3]" />
                            <span>أرخص منافس {row.cheapestCompetitorPriceEgp}</span>
                          </span>
                        </div>
                        <span>متوسط مصر {formatEgp(maxScale)}</span>
                      </div>
                    </div>
                  </div>

                  {/* PURE CENTERED ANALYTICAL TEXT — NO COLORED BOX BEHIND IT */}
                  <div className="border-t border-[#14171F]/6 px-5 py-3 text-center dark:border-white/8">
                    <p className="text-xs leading-relaxed font-medium text-[#475061] dark:text-[#B4BCCB]">
                      <span className="font-bold text-[#15803D] dark:text-[#86EFAC]">التحليل: </span>
                      {row.businessInsightAr}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: FULL MULTI-COMPETITOR RADAR (20+ SCALABLE TO 100+ SITES) */}
      {subTab === 'competitors' && (
        <div className="space-y-3.5">
          {/* Header Bar + Add / Bulk Import Competitor Button */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                دليل ومراقبة كل المنافسين ({competitors.length} متجر — منفصل تماماً عن Midasbuy)
              </h4>
              <p className="text-[10.5px] text-[#6C7689]">
                اضغط على أي موقع لفتحه أو فحص أسعاره حياً، ويمكنك إضافة أو لصق حتى 100+ موقع منافس للتحليل الفوري
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  void onScanCompetitorUrls(
                    filteredCompetitors.slice(0, 8).map((c) => c.url),
                  )
                }
                disabled={scanningUrls.length > 0}
                className="tap-press inline-flex items-center gap-1 rounded-xl border border-[#14171F]/12 bg-white px-3 py-1.5 text-[11px] font-bold text-[#14171F] dark:border-white/12 dark:bg-[#11151D] dark:text-[#F2F4F8]"
              >
                <RefreshCw className={`h-3 w-3 ${scanningUrls.length > 0 ? 'animate-spin' : ''}`} />
                <span>فحص حي للمعروض</span>
              </button>
              <button
                type="button"
                onClick={() => setShowAddBox((v) => !v)}
                className="tap-press btn-crimson-gradient inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-bold text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>إضافة منافس / قائمة (حتى 100)</span>
              </button>
            </div>
          </div>

          {/* Add Single or Bulk Competitors Panel */}
          {showAddBox && (
            <div className="rp-admin-subcard space-y-3 rounded-2xl border-[#B5141C]/35 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAddMode('single')}
                  className={`rounded-lg px-3 py-1 text-[11px] font-extrabold ${
                    addMode === 'single'
                      ? 'bg-[#B5141C] text-white'
                      : 'bg-white text-[#475061] dark:bg-[#11151D] dark:text-[#B4BCCB]'
                  }`}
                >
                  إضافة منافس واحد
                </button>
                <button
                  type="button"
                  onClick={() => setAddMode('bulk')}
                  className={`rounded-lg px-3 py-1 text-[11px] font-extrabold ${
                    addMode === 'bulk'
                      ? 'bg-[#B5141C] text-white'
                      : 'bg-white text-[#475061] dark:bg-[#11151D] dark:text-[#B4BCCB]'
                  }`}
                >
                  استيراد جماعي (الصق حتى 100 رابط موقع)
                </button>
              </div>

              {addMode === 'single' ? (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <input
                    type="text"
                    value={newCompName}
                    onChange={(e) => setNewCompName(e.target.value)}
                    placeholder="اسم المتجر المنافس"
                    className="min-h-[38px] rounded-xl border border-[#14171F]/12 bg-white px-3 text-xs dark:border-white/12 dark:bg-[#11151D]"
                  />
                  <input
                    type="url"
                    dir="ltr"
                    value={newCompUrl}
                    onChange={(e) => setNewCompUrl(e.target.value)}
                    placeholder="https://competitor-store.com"
                    className="min-h-[38px] rounded-xl border border-[#14171F]/12 bg-white px-3 text-xs dark:border-white/12 dark:bg-[#11151D]"
                  />
                  <select
                    value={newCompSegment}
                    onChange={(e) => setNewCompSegment(e.target.value as CompetitorSegment)}
                    className="min-h-[38px] rounded-xl border border-[#14171F]/12 bg-white px-3 text-xs font-bold dark:border-white/12 dark:bg-[#11151D]"
                  >
                    <option value="egypt_direct">متجر مصري مباشر</option>
                    <option value="egypt_platform">منصة وبطاقات في مصر</option>
                    <option value="global_platform">منصة عالمية</option>
                    <option value="custom">أخرى</option>
                  </select>
                  <input
                    type="number"
                    dir="ltr"
                    value={newComp60}
                    onChange={(e) => setNewComp60(e.target.value)}
                    placeholder="سعر 60 UC (اختياري — يُسحب آلياً)"
                    className="font-mono-num min-h-[38px] rounded-xl border border-[#14171F]/12 bg-white px-3 text-xs dark:border-white/12 dark:bg-[#11151D]"
                  />
                  <input
                    type="number"
                    dir="ltr"
                    value={newComp660}
                    onChange={(e) => setNewComp660(e.target.value)}
                    placeholder="سعر 660 UC (اختياري — يُسحب آلياً)"
                    className="font-mono-num min-h-[38px] rounded-xl border border-[#14171F]/12 bg-white px-3 text-xs dark:border-white/12 dark:bg-[#11151D]"
                  />
                  <button
                    type="button"
                    onClick={handleAddSingleCompetitor}
                    className="tap-press btn-crimson-gradient min-h-[38px] rounded-xl px-4 text-xs font-bold text-white"
                  >
                    إضافة وفحص المنافس
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <textarea
                    dir="ltr"
                    rows={4}
                    value={bulkUrlsText}
                    onChange={(e) => setBulkUrlsText(e.target.value)}
                    placeholder={
                      'https://store-one.com\nhttps://store-two.eg\nhttps://store-three.store\n(الصق كل رابط في سطر مستقل — يدعم حتى 100+ منافس)'
                    }
                    className="w-full rounded-xl border border-[#14171F]/12 bg-white p-3 font-mono text-xs dark:border-white/12 dark:bg-[#11151D]"
                  />
                  <button
                    type="button"
                    onClick={handleBulkImport}
                    className="tap-press btn-crimson-gradient inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>استيراد القائمة للرادار وبدء الفحص</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Package Selector + Selected Package Benchmark Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {PACKAGE_OPTIONS.map((pkg) => (
                <button
                  key={pkg.id}
                  type="button"
                  onClick={() => setSelectedPackId(pkg.id)}
                  className={`tap-press rounded-lg px-2.5 py-1 text-[11px] font-extrabold ${
                    selectedPackId === pkg.id
                      ? 'bg-[#14171F] text-white dark:bg-[#F2F4F8] dark:text-[#14171F]'
                      : 'border border-[#14171F]/12 bg-white text-[#475061] dark:border-white/12 dark:bg-[#11151D] dark:text-[#B4BCCB]'
                  }`}
                >
                  {pkg.label}
                </button>
              ))}
            </div>

            {selectedRow && (
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-extrabold">
                <span className="rounded-lg bg-[#B5141C]/10 px-2.5 py-1 text-[#B5141C]">
                  سعرنا: {formatEgp(selectedRow.currentStorePriceEgp)}
                </span>
                <span className="rounded-lg bg-[#15803D]/10 px-2.5 py-1 text-[#15803D] dark:text-[#86EFAC]">
                  المركز #{selectedRow.redPowerMarketRank} من {selectedRow.competitorCount}
                </span>
                <span className="rounded-lg bg-[#9A6E1B]/12 px-2.5 py-1 text-[#9A6E1B] dark:text-[#DFB962]">
                  الوسيط: {formatEgp(selectedRow.competitorMedianEgp)}
                </span>
              </div>
            )}
          </div>

          {/* Segment Filter Pills + Search + Sort */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'all' as const, label: `الكل (${competitors.length})` },
                { id: 'egypt_direct' as const, label: `متاجر مصرية (${egyptDirectCount})` },
                { id: 'egypt_platform' as const, label: `منصات مصر (${egyptPlatformCount})` },
                { id: 'global_platform' as const, label: `منصات عالمية (${globalCount})` },
                ...(customCount > 0 ? [{ id: 'custom' as const, label: `مضافة (${customCount})` }] : []),
              ].map((seg) => (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() => setSegmentFilter(seg.id)}
                  className={`rounded-lg px-2.5 py-1 text-[10.5px] font-extrabold ${
                    segmentFilter === seg.id
                      ? 'bg-[#B5141C] text-white'
                      : 'bg-[#F7F8FA] text-[#6C7689] dark:bg-[#1B202D]'
                  }`}
                >
                  {seg.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6C7689]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="بحث باسم أو رابط المنافس..."
                  className="min-h-[34px] w-48 rounded-xl border border-[#14171F]/12 bg-white pr-8 pl-2.5 text-[11px] dark:border-white/12 dark:bg-[#11151D]"
                />
              </div>
              <button
                type="button"
                onClick={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
                className="tap-press inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-[#14171F]/12 bg-white px-2.5 text-[11px] font-bold dark:border-white/12 dark:bg-[#11151D]"
              >
                <ArrowDownUp className="h-3 w-3" />
                <span>{sortDir === 'asc' ? 'الأرخص أولاً' : 'الأغلى أولاً'}</span>
              </button>
            </div>
          </div>

          {/* Full Competitors Comparison List */}
          <div className="max-h-[460px] space-y-2 overflow-y-auto pl-1">
            {filteredCompetitors.map((comp, idx) => {
              const compPrice = comp.prices[selectedPackId];
              const ourPrice = selectedRow?.currentStorePriceEgp ?? 0;
              const diff = typeof compPrice === 'number' ? compPrice - ourPrice : null;
              const isScanning = scanningUrls.includes(comp.url);

              return (
                <div
                  key={comp.id}
                  className="rp-admin-subcard flex flex-wrap items-center justify-between gap-2.5 rounded-2xl p-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono-num inline-flex h-5 w-5 items-center justify-center rounded-md bg-[#14171F]/8 text-[10px] font-black dark:bg-white/10">
                        {idx + 1}
                      </span>
                      <a
                        href={comp.url}
                        target="_blank"
                        rel="noreferrer"
                        className="font-display inline-flex items-center gap-1 text-xs font-black text-[#14171F] hover:text-[#B5141C] dark:text-[#F2F4F8]"
                      >
                        <span>{comp.nameAr}</span>
                        <ExternalLink className="h-3 w-3 opacity-60" />
                      </a>
                      <span className="rounded-md bg-[#14171F]/6 px-2 py-0.5 text-[9.5px] font-bold text-[#6C7689] dark:bg-white/8">
                        {SEGMENT_LABELS[comp.segment]}
                      </span>
                      {comp.scanStatus === 'live_parsed' && (
                        <span className="rounded-md bg-[#15803D] px-1.5 py-0.5 text-[9.5px] font-extrabold text-white">
                          سعر حي ●
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[10.5px] text-[#6C7689]">
                      {comp.paymentMethodsAr} · {comp.deliveryAr}
                    </p>
                  </div>

                  {/* Price + Diff Badge + Live Edit + Live Scan */}
                  <div className="flex flex-wrap items-center gap-2">
                    {diff !== null && (
                      <span
                        className={`rounded-lg px-2 py-0.5 text-[10.5px] font-extrabold ${
                          diff > 0
                            ? 'bg-[#15803D]/12 text-[#15803D] dark:text-[#86EFAC]'
                            : diff < 0
                              ? 'bg-[#B5141C]/12 text-[#B5141C]'
                              : 'bg-[#9A6E1B]/15 text-[#9A6E1B] dark:text-[#DFB962]'
                        }`}
                      >
                        {diff > 0
                          ? `أغلى منك بـ ${diff} ج.م`
                          : diff < 0
                            ? `أرخص منك بـ ${Math.abs(diff)} ج.م`
                            : 'نفس سعرك'}
                      </span>
                    )}

                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        dir="ltr"
                        min={1}
                        value={compPrice ?? ''}
                        placeholder="—"
                        aria-label={`سعر ${comp.nameAr}`}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          onUpdateCompetitorPrice(
                            comp.id,
                            selectedPackId,
                            Number.isFinite(v) && v > 0 ? Math.round(v) : null,
                          );
                        }}
                        className="font-mono-num w-20 rounded-lg border border-[#14171F]/12 bg-white px-2 py-1 text-center text-xs font-black dark:border-white/12 dark:bg-[#11151D]"
                      />
                      <span className="text-[10px] font-bold text-[#6C7689]">ج.م</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => void onScanCompetitorUrls([comp.url])}
                      disabled={isScanning}
                      title="فحص أسعار هذا الموقع حياً الآن"
                      className="tap-press flex h-7 w-7 items-center justify-center rounded-lg border border-[#14171F]/12 bg-white text-[#475061] hover:text-[#B5141C] dark:border-white/12 dark:bg-[#11151D]"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${isScanning ? 'animate-spin' : ''}`} />
                    </button>

                    {comp.isCustom && (
                      <button
                        type="button"
                        onClick={() => onDeleteCompetitor(comp.id)}
                        title="حذف المنافس"
                        className="tap-press flex h-7 w-7 items-center justify-center rounded-lg bg-[#B5141C]/10 text-[#B5141C]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: PROFITABILITY & BREAK-EVEN BUSINESS SIMULATOR */}
      {subTab === 'simulator' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <div className="rp-admin-subcard rounded-2xl p-3">
              <label className="block text-[10.5px] font-bold text-[#6C7689]">هامش الربح المستهدف (%)</label>
              <input
                type="number"
                dir="ltr"
                min={3}
                max={40}
                value={pricingSettings.targetMarginPct}
                onChange={(e) =>
                  onUpdatePricingConfig({
                    targetMarginPct: Math.max(3, Math.min(40, Number(e.target.value) || 10)),
                  })
                }
                className="font-mono-num mt-1.5 w-full rounded-xl border border-[#14171F]/12 bg-white px-3 py-1.5 text-center text-xs font-black dark:border-white/12 dark:bg-[#11151D]"
              />
            </div>
            <div className="rp-admin-subcard rounded-2xl p-3">
              <label className="block text-[10.5px] font-bold text-[#6C7689]">عمولة سحب المحافظ (%)</label>
              <input
                type="number"
                dir="ltr"
                min={0}
                max={5}
                step={0.5}
                value={pricingSettings.walletCashoutFeePct}
                onChange={(e) =>
                  onUpdatePricingConfig({
                    walletCashoutFeePct: Math.max(0, Math.min(5, Number(e.target.value) || 0)),
                  })
                }
                className="font-mono-num mt-1.5 w-full rounded-xl border border-[#14171F]/12 bg-white px-3 py-1.5 text-center text-xs font-black dark:border-white/12 dark:bg-[#11151D]"
              />
            </div>
            <div className="rp-admin-subcard rounded-2xl p-3">
              <label className="block text-[10.5px] font-bold text-[#6C7689]">احتياطي الكوبونات (ج.م)</label>
              <input
                type="number"
                dir="ltr"
                min={0}
                max={100}
                value={pricingSettings.couponBufferEgp}
                onChange={(e) =>
                  onUpdatePricingConfig({
                    couponBufferEgp: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                  })
                }
                className="font-mono-num mt-1.5 w-full rounded-xl border border-[#14171F]/12 bg-white px-3 py-1.5 text-center text-xs font-black dark:border-white/12 dark:bg-[#11151D]"
              />
            </div>
          </div>

          <div className="rp-admin-subcard space-y-3 rounded-2xl p-4">
            <h4 className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
              محاكي صافي الربح الشهري (مقارنة أسعارك الحالية بالأسعار الذكية P25)
            </h4>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-[10.5px] font-bold text-[#6C7689]">
                  طلبات 60 UC يومياً ({daily60Orders} طلب/يوم)
                </label>
                <input
                  type="range"
                  min={1}
                  max={60}
                  value={daily60Orders}
                  onChange={(e) => setDaily60Orders(Number(e.target.value))}
                  className="mt-1 w-full accent-[#B5141C]"
                />
              </div>
              <div>
                <label className="block text-[10.5px] font-bold text-[#6C7689]">
                  طلبات 660 UC يومياً ({daily660Orders} طلب/يوم)
                </label>
                <input
                  type="range"
                  min={1}
                  max={40}
                  value={daily660Orders}
                  onChange={(e) => setDaily660Orders(Number(e.target.value))}
                  className="mt-1 w-full accent-[#B5141C]"
                />
              </div>
              <div>
                <label className="block text-[10.5px] font-bold text-[#6C7689]">
                  نسبة الدفع بإنستا باي ({instapaySharePct}% مقابل {100 - instapaySharePct}% محافظ)
                </label>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={instapaySharePct}
                  onChange={(e) => setInstapaySharePct(Number(e.target.value))}
                  className="mt-1 w-full accent-[#15803D]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div className="rounded-xl bg-white p-3 dark:bg-[#11151D]">
                <p className="text-[10.5px] font-bold text-[#6C7689]">صافي ربحك الشهري (بأسعارك الحالية)</p>
                <p
                  className={`font-mono-num mt-1 text-lg font-black ${
                    monthlySim.currentMonthly > 0 ? 'text-[#14171F] dark:text-[#F2F4F8]' : 'text-[#B5141C]'
                  }`}
                >
                  {formatEgp(monthlySim.currentMonthly)}
                </p>
              </div>
              <div className="rounded-xl bg-white p-3 dark:bg-[#11151D]">
                <p className="text-[10.5px] font-bold text-[#6C7689]">صافي ربحك الشهري (بالسعر الذكي P25)</p>
                <p className="font-mono-num mt-1 text-lg font-black text-[#15803D] dark:text-[#86EFAC]">
                  {formatEgp(monthlySim.smartMonthly)}
                </p>
              </div>
              <div className="rounded-xl bg-white p-3 dark:bg-[#11151D]">
                <p className="text-[10.5px] font-bold text-[#6C7689]">الفرق الصافي شهرياً</p>
                <p
                  className={`font-mono-num mt-1 text-lg font-black ${
                    monthlySim.monthlyDelta >= 0 ? 'text-[#15803D] dark:text-[#86EFAC]' : 'text-[#B5141C]'
                  }`}
                >
                  {monthlySim.monthlyDelta >= 0 ? '+' : ''}
                  {formatEgp(monthlySim.monthlyDelta)}
                </p>
              </div>
            </div>

            {pack660Row && (
              <p className="rounded-xl bg-[#9A6E1B]/10 px-3 py-2 text-[11px] font-bold text-[#9A6E1B] dark:bg-[#DFB962]/10 dark:text-[#DFB962]">
                قاعدة كسر السعر (660 UC): لو خفّضت سعر البيع 10 ج.م عن الحالي، هتحتاج تبيع{' '}
                {pack660Row.breakEvenExtraOrdersPctFor10EgpDrop >= 500
                  ? 'أكثر من 5 أضعاف مبيعاتك (خسارة أكيدة!)'
                  : `+${pack660Row.breakEvenExtraOrdersPctFor10EgpDrop}% طلبات إضافية`}{' '}
                فقط لتعويض الخصم والبقاء عند نفس مكسبك الشهري!
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
