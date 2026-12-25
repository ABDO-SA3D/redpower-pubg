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
  PUBG_FROST_MODE_ASSET,
  PUBG_HERO_ERANGEL_ASSET,
  PUBG_OFFICIAL_BATTLEGROUNDS_ASSET,
  PUBG_OFFICIAL_PHARAOH_ASSET,
  PUBG_OFFICIAL_SQUAD_ASSET,
  PUBG_OFFICIAL_SUBZERO_ASSET,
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

const PACK_BG_ARTWORK: Readonly<Record<string, string>> = {
  'uc-60': PUBG_HERO_ERANGEL_ASSET,
  'uc-325': PUBG_OFFICIAL_SQUAD_ASSET,
  'uc-660': PUBG_OFFICIAL_PHARAOH_ASSET,
  'uc-1800': PUBG_FROST_MODE_ASSET,
  'uc-3850': PUBG_OFFICIAL_SUBZERO_ASSET,
  'uc-8100': PUBG_OFFICIAL_BATTLEGROUNDS_ASSET,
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
    <div className="mx-auto max-w-5xl space-y-5">
      {/* Centered Calm Segmented 3-Tab Switcher + Action Button */}
      <div className="flex flex-col items-center justify-between gap-3 rounded-[22px] border border-[#14171F]/10 bg-white/95 p-3 shadow-2xs backdrop-blur-md sm:flex-row dark:border-white/10 dark:bg-[#141822]/90">
        <div className="inline-flex flex-wrap items-center justify-center gap-1 rounded-xl bg-[#F4F6FA] p-1 dark:bg-[#0E1118]">
          <button
            type="button"
            onClick={() => setSubTab('logic')}
            className={`tap-press inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-all ${
              subTab === 'logic'
                ? 'bg-white text-[#0F172A] shadow-2xs dark:bg-[#1B202D] dark:text-[#F2F4F8]'
                : 'text-[#5B6478] hover:text-[#0F172A] dark:text-[#94A0B4] dark:hover:text-[#F2F4F8]'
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
                ? 'bg-white text-[#0F172A] shadow-2xs dark:bg-[#1B202D] dark:text-[#F2F4F8]'
                : 'text-[#5B6478] hover:text-[#0F172A] dark:text-[#94A0B4] dark:hover:text-[#F2F4F8]'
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
                ? 'bg-white text-[#0F172A] shadow-2xs dark:bg-[#1B202D] dark:text-[#F2F4F8]'
                : 'text-[#5B6478] hover:text-[#0F172A] dark:text-[#94A0B4] dark:hover:text-[#F2F4F8]'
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

          {/* Package-by-Package Separated Luxury Pricing Cards with PUBG Artwork Backdrop */}
          <div className="space-y-5">
            {pricingRows.map((row) => {
              const packImg = PACK_ARTWORK[row.packageId];
              const bgArt = PACK_BG_ARTWORK[row.packageId] ?? PUBG_HERO_ERANGEL_ASSET;
              const isAlreadyApplied = row.recommendedPriceEgp === row.currentStorePriceEgp;
              const profitGainDelta = row.recommendedProfitEgp - row.netProfitInstapayEgp;
              const savedVsMidasBase = Math.max(
                0,
                Math.round((row.baseMidasbuyCostEgp - row.midasbuyCostEgp) * 100) / 100,
              );

              return (
                <article
                  key={row.packageId}
                  className="relative overflow-hidden rounded-[24px] border border-[#14171F]/10 bg-white shadow-[0_10px_30px_-20px_rgba(15,19,28,0.18)] dark:border-white/10 dark:bg-[#141822]"
                >
                  {/* Subtle Atmospheric PUBG Artwork Background (Light/Dark Eye-Friendly Scrim) */}
                  <img
                    src={bgArt}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-[0.08] grayscale-[20%] dark:opacity-[0.16]"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-l from-white/95 via-white/90 to-white/84 dark:from-[#141822]/94 dark:via-[#141822]/88 dark:to-[#141822]/84"
                  />

                  {/* Main 3-Zone Structured Grid */}
                  <div className="relative grid grid-cols-1 items-stretch gap-4 p-4 sm:p-5 lg:grid-cols-12">
                    {/* RIGHT ZONE (lg:col-span-4): LARGE UC ARTWORK + GOLD PRICES + INLINE EDIT */}
                    <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#14171F]/8 bg-white/80 p-4 backdrop-blur-xs lg:col-span-4 dark:border-white/10 dark:bg-[#1A1F2B]/80">
                      <div className="flex items-center gap-3.5">
                        {packImg && (
                          <div className="relative flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border border-[#C6932B]/25 bg-gradient-to-b from-[#FAF6EC] to-white p-2 shadow-xs sm:h-26 sm:w-26 dark:border-[#DFB962]/25 dark:from-[#231E15] dark:to-[#141822]">
                            <img
                              src={packImg}
                              alt={row.labelAr}
                              loading="lazy"
                              className="h-20 w-20 object-contain drop-shadow-[0_8px_12px_rgba(15,19,28,0.22)] sm:h-22 sm:w-22"
                            />
                          </div>
                        )}

                        <div className="min-w-0 flex-1 space-y-1.5">
                          <span className="inline-flex items-center gap-1 rounded-md bg-[#F4F6F9] px-2 py-0.5 text-[10px] font-bold text-[#5A6476] dark:bg-[#141822] dark:text-[#94A0B4]">
                            <Award className="h-3 w-3 text-[#B6862C] dark:text-[#E6C26E]" />
                            <span>
                              المركز #{row.redPowerMarketRank} / {row.competitorCount}
                            </span>
                          </span>

                          <h4 className="font-display text-sm font-black leading-snug text-[#14171F] sm:text-base dark:text-[#F2F4F8]">
                            {row.labelAr}
                          </h4>

                          {/* Gold Prices Showcase */}
                          <div className="space-y-0.5 pt-0.5">
                            <p className="font-display tabular-nums text-xl font-black text-[#A87A1E] sm:text-2xl dark:text-[#E6C26E]">
                              {formatEgp(row.currentStorePriceEgp)}
                            </p>
                            <p className="tabular-nums flex items-center gap-1.5 text-[11px] font-bold text-[#647084] dark:text-[#94A0B4]">
                              <ShoppingBag className="h-3 w-3 text-[#B6862C] dark:text-[#E6C26E]" />
                              <span>Midasbuy:</span>
                              <span className="font-extrabold text-[#A87A1E] dark:text-[#E6C26E]">
                                {formatEgpExact(row.midasbuyCostEgp)}
                              </span>
                              {row.midasbuyDiscountPct > 0 && (
                                <span className="text-[10px] line-through opacity-70">
                                  {formatEgpExact(row.baseMidasbuyCostEgp)}
                                </span>
                              )}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Quick Store Price Edit Strip */}
                      <div className="flex items-center justify-between gap-2 border-t border-[#14171F]/8 pt-2.5 dark:border-white/10">
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#5A6476] dark:text-[#94A0B4]">
                          <Tag className="h-3.5 w-3.5 text-[#B6862C] dark:text-[#E6C26E]" />
                          <span>تعديل سعرك:</span>
                        </span>
                        <label className="inline-flex items-center gap-1 rounded-xl border border-[#C6932B]/35 bg-white px-2.5 py-1 focus-within:border-[#A87A1E] dark:border-[#DFB962]/30 dark:bg-[#141822]">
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
                            className="font-display tabular-nums w-16 bg-transparent text-center text-sm font-black text-[#A87A1E] focus:outline-none dark:text-[#E6C26E]"
                          />
                          <span className="text-[10.5px] font-bold text-[#647084]">ج.م</span>
                        </label>
                      </div>
                    </div>

                    {/* CENTER ZONE (lg:col-span-5): STACKED 2-ROW GRID — COMPETITOR TOP + SUGGESTED BOTTOM */}
                    <div className="flex flex-col justify-between gap-3 lg:col-span-5">
                      {/* TOP STACKED CARD: COMPETITOR PRICE & MARKET BENCHMARKS */}
                      <div className="flex flex-1 flex-col justify-between rounded-2xl border border-[#14171F]/8 bg-white/80 p-3.5 backdrop-blur-xs dark:border-white/10 dark:bg-[#1A1F2B]/80">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#475061] dark:text-[#B4BCCB]">
                            <Store className="h-3.5 w-3.5 text-[#B6862C] dark:text-[#E6C26E]" />
                            <span>أسعار المنافسين بالسوق</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedPackId(row.packageId);
                              setSubTab('competitors');
                            }}
                            className="tap-press inline-flex items-center gap-1 rounded-lg border border-[#14171F]/10 bg-[#F7F8FA] px-2.5 py-1 text-[10.5px] font-bold text-[#475061] transition hover:text-[#14171F] dark:border-white/10 dark:bg-[#141822] dark:text-[#B4BCCB]"
                          >
                            <Globe className="h-3 w-3" />
                            <span>الـ {row.competitorCount} منافس</span>
                          </button>
                        </div>

                        <div className="mt-2.5 grid grid-cols-3 gap-2 text-center">
                          <div className="rounded-xl bg-[#F7F8FA] px-2 py-2 dark:bg-[#141822]">
                            <span className="block text-[10px] font-semibold text-[#647084]">أرخص منافس</span>
                            <span className="font-display tabular-nums mt-0.5 block text-sm font-black text-[#14171F] dark:text-[#F2F4F8]">
                              {formatEgp(row.cheapestCompetitorPriceEgp)}
                            </span>
                            <span className="block truncate text-[9.5px] font-medium text-[#647084]">
                              {row.cheapestCompetitorNameAr}
                            </span>
                          </div>

                          <div className="rounded-xl bg-[#F7F8FA] px-2 py-2 dark:bg-[#141822]">
                            <span className="block text-[10px] font-semibold text-[#647084]">الربع الذهبي P25</span>
                            <span className="font-display tabular-nums mt-0.5 block text-sm font-black text-[#A87A1E] dark:text-[#E6C26E]">
                              {formatEgp(row.competitorP25Egp)}
                            </span>
                            <span className="block text-[9.5px] font-medium text-[#647084]">
                              الوسيط {row.competitorMedianEgp}
                            </span>
                          </div>

                          <div className="rounded-xl bg-[#F7F8FA] px-2 py-2 dark:bg-[#141822]">
                            <span className="block text-[10px] font-semibold text-[#647084]">متوسط مصر</span>
                            <span className="font-display tabular-nums mt-0.5 block text-sm font-black text-[#14171F] dark:text-[#F2F4F8]">
                              {formatEgp(row.egyptDirectAvgEgp)}
                            </span>
                            <span className="block text-[9.5px] font-medium text-[#647084]">
                              أرخص من {row.cheaperThanPct}%
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* BOTTOM STACKED CARD: EXPECTED PROFIT ON RIGHT + SUGGESTED PRICE & RED CHECKMARK ON LEFT */}
                      <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#14171F]/8 bg-white/80 px-4 py-3.5 backdrop-blur-xs dark:border-white/10 dark:bg-[#1A1F2B]/80">
                        {/* RIGHT SIDE: الربح المقترح ومقداره */}
                        <div className="text-right">
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#647084] dark:text-[#94A0B4]">
                            <TrendingUp className="h-3.5 w-3.5 text-[#15803D] dark:text-[#86EFAC]" />
                            <span>الربح المقترح</span>
                          </span>
                          <p className="font-display tabular-nums mt-0.5 text-lg font-black text-[#15803D] dark:text-[#86EFAC]">
                            +{formatEgp(row.recommendedProfitEgp)}
                          </p>
                          <p className="text-[10.5px] font-semibold text-[#647084] dark:text-[#848FA3]">
                            {profitGainDelta > 0
                              ? `زيادة +${profitGainDelta} ج.م في كل طلب`
                              : 'أفضل هامش متوازن للسوق'}
                          </p>
                        </div>

                        {/* LEFT SIDE: السعر المقترح + علامة صح باللون الأحمر */}
                        <div className="flex items-center gap-2.5 text-left">
                          <div>
                            <span className="block text-[11px] font-bold text-[#647084] dark:text-[#94A0B4]">
                              السعر المقترح
                            </span>
                            <p className="font-display tabular-nums mt-0.5 text-lg font-black text-[#A87A1E] dark:text-[#E6C26E]">
                              {formatEgp(row.recommendedPriceEgp)}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              onApplyRecommendedPrice(row.packageId, row.recommendedPriceEgp, row.labelAr)
                            }
                            title={
                              isAlreadyApplied
                                ? 'السعر معتمد بالفعل'
                                : `اعتماد السعر المقترح ${formatEgp(row.recommendedPriceEgp)}`
                            }
                            aria-label={`اعتماد السعر المقترح ${formatEgp(row.recommendedPriceEgp)} لباقة ${row.labelAr}`}
                            className={`tap-press flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition ${
                              isAlreadyApplied
                                ? 'border border-[#B5141C]/25 bg-[#B5141C]/10 text-[#B5141C] dark:bg-[#B5141C]/20 dark:text-[#F28489]'
                                : 'bg-[#B5141C] text-white shadow-sm hover:bg-[#991017]'
                            }`}
                          >
                            {isAlreadyApplied ? (
                              <CheckCircle2 className="h-5 w-5" strokeWidth={2.2} />
                            ) : (
                              <Check className="h-5 w-5" strokeWidth={2.6} />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* FAR-LEFT ZONE (lg:col-span-3): NET PROFIT ON TOP + OUR PRICE CIRCLE + DISCOUNT UNDERNEATH */}
                    <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-[#14171F]/8 bg-white/80 p-3.5 text-center backdrop-blur-xs lg:col-span-3 dark:border-white/10 dark:bg-[#1A1F2B]/80">
                      {/* TOP: Net Profit (صافي الربح على الشمال خالص) */}
                      <div className="w-full">
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#647084] dark:text-[#94A0B4]">
                          <Wallet className="h-3.5 w-3.5 text-[#15803D] dark:text-[#86EFAC]" />
                          <span>صافي الربح</span>
                        </span>

                        <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                          <div className="rounded-xl bg-[#F7F8FA] px-2 py-1.5 dark:bg-[#141822]">
                            <span className="block text-[9.5px] font-semibold text-[#647084]">إنستا باي</span>
                            <span className="font-display tabular-nums text-xs font-black text-[#15803D] dark:text-[#86EFAC]">
                              {row.netProfitInstapayEgp >= 0 ? '+' : ''}
                              {row.netProfitInstapayEgp} ج.م
                            </span>
                          </div>
                          <div className="rounded-xl bg-[#F7F8FA] px-2 py-1.5 dark:bg-[#141822]">
                            <span className="block text-[9.5px] font-semibold text-[#647084]">محافظ</span>
                            <span className="font-display tabular-nums text-xs font-black text-[#15803D] dark:text-[#86EFAC]">
                              {row.netProfitWalletEgp >= 0 ? '+' : ''}
                              {row.netProfitWalletEgp} ج.م
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* BOTTOM: Circular Our-Price Ring + Discount Tag Underneath */}
                      <div className="flex flex-col items-center">
                        <div className="flex h-20 w-20 flex-col items-center justify-center rounded-full border-2 border-[#C6932B]/50 bg-gradient-to-b from-[#FAF6EC] to-white shadow-xs dark:border-[#E6C26E]/45 dark:from-[#241F16] dark:to-[#141822]">
                          <span className="text-[9px] font-bold text-[#647084] dark:text-[#94A0B4]">سعرنا</span>
                          <span className="font-display tabular-nums text-base font-black leading-none text-[#A87A1E] dark:text-[#E6C26E]">
                            {row.currentStorePriceEgp}
                          </span>
                          <span className="mt-0.5 text-[9px] font-bold text-[#647084] dark:text-[#94A0B4]">ج.م</span>
                        </div>

                        <span className="tabular-nums mt-2 inline-flex items-center gap-1 rounded-full border border-[#C6932B]/30 bg-[#FAF6EC] px-2.5 py-0.5 text-[10px] font-extrabold text-[#9A6E1B] dark:border-[#DFB962]/25 dark:bg-[#231E15] dark:text-[#E6C26E]">
                          {row.midasbuyDiscountPct > 0
                            ? `خصم -${row.midasbuyDiscountPct}% · وفر ${formatEgpExact(savedVsMidasBase)}`
                            : `أرخص من ${row.cheaperThanPct}% من السوق`}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* PURE CENTERED ANALYTICAL FOOTER — CLEAN TEXT ONLY */}
                  <div className="relative border-t border-[#14171F]/8 bg-white/75 px-5 py-3 text-center backdrop-blur-xs dark:border-white/8 dark:bg-[#141822]/75">
                    <p className="text-xs leading-relaxed font-semibold text-[#475061] dark:text-[#B4BCCB]">
                      <span className="font-extrabold text-[#15803D] dark:text-[#86EFAC]">التحليل: </span>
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
