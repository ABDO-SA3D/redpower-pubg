import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownUp,
  Award,
  BarChart3,
  Calculator,
  CheckCircle2,
  Coins,
  ExternalLink,
  Globe,
  Lightbulb,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  Sparkles,
  Store,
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
    <div className="space-y-4">
      {/* Top 3-Tab Intelligence Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#14171F]/8 pb-3 dark:border-white/10">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSubTab('logic')}
            className={`tap-press inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
              subTab === 'logic'
                ? 'bg-[#B5141C] text-white'
                : 'bg-[#F7F8FA] text-[#475061] hover:bg-[#ECEFF4] dark:bg-[#1B202D] dark:text-[#B4BCCB]'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span>تحليل الربحية والقرار الذكي</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('competitors')}
            className={`tap-press inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
              subTab === 'competitors'
                ? 'bg-[#B5141C] text-white'
                : 'bg-[#F7F8FA] text-[#475061] hover:bg-[#ECEFF4] dark:bg-[#1B202D] dark:text-[#B4BCCB]'
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            <span>قائمة كل المنافسين ({competitors.length} موقع)</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('simulator')}
            className={`tap-press inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
              subTab === 'simulator'
                ? 'bg-[#B5141C] text-white'
                : 'bg-[#F7F8FA] text-[#475061] hover:bg-[#ECEFF4] dark:bg-[#1B202D] dark:text-[#B4BCCB]'
            }`}
          >
            <Calculator className="h-3.5 w-3.5" />
            <span>محاكي الربح ونقطة التعادل</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onApplyAllRecommendedPrices}
          className="tap-press btn-crimson-gradient inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[11px] font-bold text-white"
        >
          <TrendingUp className="h-3.5 w-3.5" />
          <span>اعتماد كل الأسعار الذكية</span>
        </button>
      </div>

      {/* TAB 1: BUSINESS INTELLIGENCE & SMART PRICING MATRIX */}
      {subTab === 'logic' && (
        <div className="space-y-4">
          {/* Executive Market Position Summary (4 Structured Icon Cards) */}
          {pack660Row && pack60Row && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-[#14171F]/10 bg-[#F7F8FA] p-4 dark:border-white/10 dark:bg-[#1A1F2B]">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11.5px] font-bold text-[#5A6476] dark:text-[#94A0B4]">
                    نطاق الرصد النشط
                  </p>
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#B5141C]/10 text-[#B5141C]">
                    <Globe className="h-4 w-4" strokeWidth={2.1} />
                  </span>
                </div>
                <p className="font-mono-num mt-2 text-xl font-black text-[#14171F] dark:text-[#F2F4F8]">
                  {competitors.length} منافس
                </p>
                <p className="mt-1 text-[11px] font-semibold text-[#15803D] dark:text-[#86EFAC]">
                  منهم {egyptDirectCount} متجر مصري مباشر
                </p>
              </div>

              <div className="rounded-2xl border border-[#14171F]/10 bg-[#F7F8FA] p-4 dark:border-white/10 dark:bg-[#1A1F2B]">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11.5px] font-bold text-[#5A6476] dark:text-[#94A0B4]">
                    ترتيبك في 660 UC
                  </p>
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#9A6E1B]/12 text-[#9A6E1B] dark:bg-[#DFB962]/15 dark:text-[#DFB962]">
                    <Award className="h-4 w-4" strokeWidth={2.1} />
                  </span>
                </div>
                <p className="font-mono-num mt-2 text-xl font-black text-[#B5141C]">
                  #{pack660Row.redPowerMarketRank} من {pack660Row.competitorCount}
                </p>
                <p className="mt-1 text-[11px] font-semibold text-[#5A6476] dark:text-[#94A0B4]">
                  أرخص من {pack660Row.cheaperThanPct}% من السوق
                </p>
              </div>

              <div className="rounded-2xl border border-[#14171F]/10 bg-[#F7F8FA] p-4 dark:border-white/10 dark:bg-[#1A1F2B]">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11.5px] font-bold text-[#5A6476] dark:text-[#94A0B4]">
                    الربع الذهبي (P25) · 660
                  </p>
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#14171F]/[0.07] text-[#14171F] dark:bg-white/10 dark:text-[#F2F4F8]">
                    <Target className="h-4 w-4" strokeWidth={2.1} />
                  </span>
                </div>
                <p className="font-mono-num mt-2 text-xl font-black text-[#9A6E1B] dark:text-[#DFB962]">
                  {formatEgp(pack660Row.competitorP25Egp)}
                </p>
                <p className="mt-1 text-[11px] font-semibold text-[#5A6476] dark:text-[#94A0B4]">
                  الوسيط {formatEgp(pack660Row.competitorMedianEgp)} · مصر {formatEgp(pack660Row.egyptDirectAvgEgp)}
                </p>
              </div>

              <div className="rounded-2xl border border-[#14171F]/10 bg-[#F7F8FA] p-4 dark:border-white/10 dark:bg-[#1A1F2B]">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11.5px] font-bold text-[#5A6476] dark:text-[#94A0B4]">
                    ترتيبك في 60 UC
                  </p>
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#15803D]/12 text-[#15803D] dark:bg-[#15803D]/22 dark:text-[#86EFAC]">
                    <TrendingUp className="h-4 w-4" strokeWidth={2.1} />
                  </span>
                </div>
                <p className="font-mono-num mt-2 text-xl font-black text-[#15803D] dark:text-[#86EFAC]">
                  #{pack60Row.redPowerMarketRank} من {pack60Row.competitorCount}
                </p>
                <p className="mt-1 text-[11px] font-semibold text-[#5A6476] dark:text-[#94A0B4]">
                  أرخص من {pack60Row.cheaperThanPct}% · وسيط {formatEgp(pack60Row.competitorMedianEgp)}
                </p>
              </div>
            </div>
          )}

          {/* Package-by-Package Structured Pricing Cards */}
          <div className="space-y-4">
            {pricingRows.map((row) => {
              const packImg = PACK_ARTWORK[row.packageId];
              const isDanger = row.positionStatus === 'raise_margin';
              const isOptimal = row.positionStatus === 'optimal';
              const profitGainDelta = row.recommendedProfitEgp - row.netProfitInstapayEgp;
              const isHealthyProfit = row.netProfitInstapayEgp > 0 && row.netProfitWalletEgp > 0 && !isDanger;

              // Visual Price Positioning Gauge (Cost -> Egypt Direct Avg)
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
                  className={`overflow-hidden rounded-[22px] border bg-white shadow-2xs transition-all dark:bg-[#141822] ${
                    isDanger
                      ? 'border-[#B5141C]/35'
                      : isOptimal
                        ? 'border-[#15803D]/25'
                        : 'border-[#9A6E1B]/30'
                  }`}
                >
                  {/* SECTION 1: CLEAN HEADER BAR */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#14171F]/8 bg-[#F7F8FA] px-4 py-3.5 dark:border-white/10 dark:bg-[#1A1F2B]">
                    <div className="flex min-w-0 items-center gap-3">
                      {packImg && (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#14171F]/10 bg-white p-1.5 shadow-2xs dark:border-white/10 dark:bg-[#141822]">
                          <img
                            src={packImg}
                            alt={row.labelAr}
                            loading="lazy"
                            className="h-9 w-9 object-contain"
                          />
                        </div>
                      )}
                      <div className="min-w-0">
                        <h4 className="font-display text-sm font-black text-[#14171F] sm:text-[15px] dark:text-[#F2F4F8]">
                          {row.labelAr}
                        </h4>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-0.5 text-[10.5px] font-extrabold ${
                              isOptimal
                                ? 'bg-[#15803D]/12 text-[#15803D] dark:bg-[#15803D]/25 dark:text-[#86EFAC]'
                                : isDanger
                                  ? 'bg-[#B5141C]/12 text-[#B5141C] dark:bg-[#B5141C]/25 dark:text-[#F28489]'
                                  : 'bg-[#9A6E1B]/14 text-[#9A6E1B] dark:bg-[#DFB962]/18 dark:text-[#DFB962]'
                            }`}
                          >
                            {isOptimal ? (
                              <CheckCircle2 className="h-3 w-3" />
                            ) : (
                              <AlertTriangle className="h-3 w-3" />
                            )}
                            <span>{row.positionLabelAr}</span>
                          </span>

                          <span className="inline-flex items-center gap-1 rounded-lg border border-[#14171F]/10 bg-white px-2.5 py-0.5 text-[10.5px] font-bold text-[#475061] dark:border-white/10 dark:bg-[#141822] dark:text-[#B4BCCB]">
                            <Award className="h-3 w-3 text-[#9A6E1B] dark:text-[#DFB962]" />
                            <span>
                              المركز #{row.redPowerMarketRank} / {row.competitorCount} · أرخص من {row.cheaperThanPct}%
                            </span>
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Quick Price Edit + Competitors Link + Apply Recommended CTA */}
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#14171F]/12 bg-white px-3 text-xs font-bold text-[#5A6476] focus-within:border-[#B5141C] dark:border-white/12 dark:bg-[#141822] dark:text-[#94A0B4]">
                        <span>سعرك:</span>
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
                          className="font-mono-num w-16 bg-transparent text-center text-sm font-black text-[#B5141C] focus:outline-none dark:text-[#DFB962]"
                        />
                        <span className="text-[11px]">ج.م</span>
                      </label>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedPackId(row.packageId);
                          setSubTab('competitors');
                        }}
                        className="tap-press inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#14171F]/12 bg-white px-3 text-xs font-bold text-[#14171F] transition hover:border-[#B5141C]/40 hover:text-[#B5141C] dark:border-white/12 dark:bg-[#141822] dark:text-[#F2F4F8]"
                      >
                        <Globe className="h-3.5 w-3.5 text-[#5A6476]" />
                        <span>الـ {row.competitorCount} منافس</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onApplyRecommendedPrice(row.packageId, row.recommendedPriceEgp, row.labelAr)
                        }
                        className={`tap-press inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-extrabold transition ${
                          row.recommendedPriceEgp === row.currentStorePriceEgp
                            ? 'border border-[#15803D]/30 bg-[#15803D]/12 text-[#15803D] dark:bg-[#15803D]/25 dark:text-[#86EFAC]'
                            : 'btn-crimson-gradient text-white shadow-xs'
                        }`}
                      >
                        {row.recommendedPriceEgp === row.currentStorePriceEgp ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <Coins className="h-3.5 w-3.5" />
                        )}
                        <span>
                          اعتماد {formatEgp(row.recommendedPriceEgp)} (+{row.recommendedProfitEgp} ج.م)
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* SECTION 2: 4 STRUCTURED BOXED STAT CARDS WITH CLEAR ICONS & TYPOGRAPHY */}
                  <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
                    {/* Box 1: Midasbuy Real Purchase Cost */}
                    <div className="rounded-2xl border border-[#14171F]/8 bg-[#F7F8FA] p-3.5 dark:border-white/10 dark:bg-[#1A1F2B]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-[#5A6476] dark:text-[#94A0B4]">
                          <ShoppingBag className="h-3.5 w-3.5 text-[#B5141C]" />
                          <span>تكلفة Midasbuy</span>
                        </span>
                        {row.midasbuyDiscountPct > 0 && (
                          <span className="rounded-md bg-[#15803D]/12 px-1.5 py-0.5 text-[10px] font-extrabold text-[#15803D] dark:bg-[#15803D]/25 dark:text-[#86EFAC]">
                            -{row.midasbuyDiscountPct}%
                          </span>
                        )}
                      </div>
                      <div className="mt-2 flex items-baseline gap-2">
                        <p className="font-mono-num text-lg font-black text-[#14171F] dark:text-[#F2F4F8]">
                          {formatEgpExact(row.midasbuyCostEgp)}
                        </p>
                        {row.midasbuyDiscountPct > 0 && (
                          <span className="font-mono-num text-xs font-semibold text-[#6C7689] line-through">
                            {formatEgpExact(row.baseMidasbuyCostEgp)}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[10.5px] font-medium text-[#6C7689] dark:text-[#848FA3]">
                        سعر الشراء الفعلي بالخصم التلقائي
                      </p>
                    </div>

                    {/* Box 2: Market & Competitors Benchmarks */}
                    <div className="rounded-2xl border border-[#14171F]/8 bg-[#F7F8FA] p-3.5 dark:border-white/10 dark:bg-[#1A1F2B]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-[#5A6476] dark:text-[#94A0B4]">
                          <Store className="h-3.5 w-3.5 text-[#475061] dark:text-[#B4BCCB]" />
                          <span>أرخص منافس</span>
                        </span>
                        <span className="max-w-[96px] truncate rounded-md bg-white px-2 py-0.5 text-[10px] font-extrabold text-[#475061] dark:bg-[#141822] dark:text-[#B4BCCB]">
                          {row.cheapestCompetitorNameAr}
                        </span>
                      </div>
                      <p className="font-mono-num mt-2 text-lg font-black text-[#14171F] dark:text-[#F2F4F8]">
                        {formatEgp(row.cheapestCompetitorPriceEgp)}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10.5px] font-bold text-[#5A6476] dark:text-[#94A0B4]">
                        <span className="rounded-md bg-white px-1.5 py-0.5 dark:bg-[#141822]">
                          P25: <strong className="font-mono-num text-[#9A6E1B] dark:text-[#DFB962]">{row.competitorP25Egp}</strong>
                        </span>
                        <span className="rounded-md bg-white px-1.5 py-0.5 dark:bg-[#141822]">
                          الوسيط: <strong className="font-mono-num text-[#14171F] dark:text-[#F2F4F8]">{row.competitorMedianEgp}</strong>
                        </span>
                        <span className="rounded-md bg-white px-1.5 py-0.5 dark:bg-[#141822]">
                          مصر: <strong className="font-mono-num text-[#14171F] dark:text-[#F2F4F8]">{row.egyptDirectAvgEgp}</strong>
                        </span>
                      </div>
                    </div>

                    {/* Box 3: Recommended Smart Target Price */}
                    <div className="rounded-2xl border border-[#9A6E1B]/22 bg-[#9A6E1B]/[0.05] p-3.5 dark:border-[#DFB962]/20 dark:bg-[#DFB962]/[0.06]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-[#9A6E1B] dark:text-[#DFB962]">
                          <Target className="h-3.5 w-3.5" />
                          <span>السعر الذكي المقترح</span>
                        </span>
                        {profitGainDelta > 0 && (
                          <span className="font-mono-num rounded-md bg-[#15803D]/12 px-1.5 py-0.5 text-[10px] font-extrabold text-[#15803D] dark:bg-[#15803D]/25 dark:text-[#86EFAC]">
                            +{profitGainDelta} ربح
                          </span>
                        )}
                      </div>
                      <p className="font-mono-num mt-2 text-lg font-black text-[#14171F] dark:text-[#F2F4F8]">
                        {formatEgp(row.recommendedPriceEgp)}
                      </p>
                      <p className="mt-1 text-[10.5px] font-bold text-[#15803D] dark:text-[#86EFAC]">
                        صافي مقترح: +{formatEgp(row.recommendedProfitEgp)} لكل طلب
                      </p>
                    </div>

                    {/* Box 4: Current Net Profit (InstaPay vs Wallets) */}
                    <div
                      className={`rounded-2xl border p-3.5 ${
                        isHealthyProfit
                          ? 'border-[#15803D]/22 bg-[#15803D]/[0.05] dark:border-[#15803D]/30 dark:bg-[#15803D]/[0.09]'
                          : 'border-[#B5141C]/22 bg-[#B5141C]/[0.04] dark:border-[#B5141C]/30 dark:bg-[#B5141C]/[0.09]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 text-[11.5px] font-bold ${
                            isHealthyProfit
                              ? 'text-[#15803D] dark:text-[#86EFAC]'
                              : 'text-[#B5141C] dark:text-[#F28489]'
                          }`}
                        >
                          <Wallet className="h-3.5 w-3.5" />
                          <span>صافي ربحك الحالي</span>
                        </span>
                        <span className="font-mono-num text-[10.5px] font-bold text-[#6C7689]">
                          بسعر {row.currentStorePriceEgp} ج.م
                        </span>
                      </div>

                      <div className="mt-2 grid grid-cols-2 gap-2">
                        <div className="rounded-xl bg-white px-2.5 py-1.5 text-center dark:bg-[#141822]">
                          <span className="block text-[10px] font-bold text-[#6C7689]">إنستا باي</span>
                          <span
                            className={`font-mono-num text-sm font-black ${
                              row.netProfitInstapayEgp > 0
                                ? 'text-[#15803D] dark:text-[#86EFAC]'
                                : 'text-[#B5141C]'
                            }`}
                          >
                            {row.netProfitInstapayEgp >= 0 ? '+' : ''}
                            {row.netProfitInstapayEgp} ج.م
                          </span>
                        </div>
                        <div className="rounded-xl bg-white px-2.5 py-1.5 text-center dark:bg-[#141822]">
                          <span className="block text-[10px] font-bold text-[#6C7689]">محافظ</span>
                          <span
                            className={`font-mono-num text-sm font-black ${
                              row.netProfitWalletEgp > 0
                                ? 'text-[#15803D] dark:text-[#86EFAC]'
                                : 'text-[#B5141C]'
                            }`}
                          >
                            {row.netProfitWalletEgp >= 0 ? '+' : ''}
                            {row.netProfitWalletEgp} ج.م
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* SECTION 3: VISUAL MARKET PRICE SPECTRUM METER */}
                  <div className="px-4 pb-3.5">
                    <div className="rounded-2xl border border-[#14171F]/8 bg-[#F7F8FA] px-3.5 py-2.5 dark:border-white/10 dark:bg-[#1A1F2B]">
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-bold text-[#5A6476] dark:text-[#94A0B4]">
                        <span>مقياس موقعك السعري في السوق</span>
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="inline-flex items-center gap-1">
                            <span className="h-2 w-2 rounded-full bg-[#B5141C]" />
                            <span>سعرك ({row.currentStorePriceEgp})</span>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <span className="h-2 w-2 rounded-full bg-[#15803D]" />
                            <span>المقترح ({row.recommendedPriceEgp})</span>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <span className="h-2 w-2 rounded-full bg-[#9A6E1B] dark:bg-[#DFB962]" />
                            <span>أرخص منافس ({row.cheapestCompetitorPriceEgp})</span>
                          </span>
                        </div>
                      </div>

                      <div dir="ltr" className="relative h-2.5 w-full rounded-full bg-[#14171F]/10 dark:bg-white/10">
                        {/* Recommended Profit Headroom Fill */}
                        <div
                          className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-[#B5141C]/45 to-[#15803D]/65"
                          style={{ width: `${recommendedPct}%` }}
                        />
                        {/* Cheapest Competitor Marker */}
                        <span
                          title={`أرخص منافس: ${row.cheapestCompetitorPriceEgp} ج.م`}
                          style={{ left: `${cheapestPct}%` }}
                          className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#9A6E1B] shadow-xs dark:border-[#141822] dark:bg-[#DFB962]"
                        />
                        {/* Smart Target Marker */}
                        <span
                          title={`السعر المقترح: ${row.recommendedPriceEgp} ج.م`}
                          style={{ left: `${recommendedPct}%` }}
                          className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#15803D] shadow-xs dark:border-[#141822]"
                        />
                        {/* Red Power Current Marker */}
                        <span
                          title={`سعرك الحالي: ${row.currentStorePriceEgp} ج.م`}
                          style={{ left: `${currentPct}%` }}
                          className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#B5141C] shadow-sm dark:border-[#141822]"
                        />
                      </div>

                      <div dir="ltr" className="font-mono-num mt-1.5 flex items-center justify-between text-[10px] font-bold text-[#6C7689]">
                        <span>التكلفة {formatEgpExact(minScale)}</span>
                        <span>متوسط مصر {formatEgp(maxScale)}</span>
                      </div>
                    </div>
                  </div>

                  {/* SECTION 4: DECISION CALLOUT STRIP */}
                  <div
                    className={`mx-4 mb-4 flex items-start gap-2.5 rounded-2xl border px-3.5 py-3 ${
                      isOptimal
                        ? 'border-[#15803D]/20 bg-[#15803D]/[0.05] dark:border-[#15803D]/25 dark:bg-[#15803D]/[0.08]'
                        : isDanger
                          ? 'border-[#B5141C]/20 bg-[#B5141C]/[0.04] dark:border-[#B5141C]/25 dark:bg-[#B5141C]/[0.08]'
                          : 'border-[#9A6E1B]/20 bg-[#9A6E1B]/[0.05] dark:border-[#DFB962]/20 dark:bg-[#DFB962]/[0.07]'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${
                        isOptimal
                          ? 'bg-[#15803D]/15 text-[#15803D] dark:text-[#86EFAC]'
                          : isDanger
                            ? 'bg-[#B5141C]/15 text-[#B5141C] dark:text-[#F28489]'
                            : 'bg-[#9A6E1B]/15 text-[#9A6E1B] dark:text-[#DFB962]'
                      }`}
                    >
                      {isOptimal ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : isDanger ? (
                        <AlertTriangle className="h-3.5 w-3.5" />
                      ) : (
                        <Lightbulb className="h-3.5 w-3.5" />
                      )}
                    </span>
                    <p className="text-xs leading-relaxed font-semibold text-[#2D3545] dark:text-[#D5DCE8]">
                      <span
                        className={`font-black ${
                          isOptimal
                            ? 'text-[#15803D] dark:text-[#86EFAC]'
                            : isDanger
                              ? 'text-[#B5141C] dark:text-[#F28489]'
                              : 'text-[#9A6E1B] dark:text-[#DFB962]'
                        }`}
                      >
                        قرار التحليل:{' '}
                      </span>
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
