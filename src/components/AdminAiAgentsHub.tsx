import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Coins,
  Copy,
  ExternalLink,
  KeyRound,
  Megaphone,
  Play,
  RefreshCw,
  Sparkles,
  Tag,
  TrendingUp,
} from 'lucide-react';
import {
  DEFAULT_MARKET_INTEL,
  STOREFRONT_SEO_TARGETS,
  analyzeCompetitivePricing,
  auditOrdersWithAgent,
  buildAgentCollaborationHandoffs,
  buildLiveAgentActivityFeed,
  fetchLiveGitHubAgentRuns,
  fetchMarketIntelSnapshot,
  generateMarketingPlanWithAgent,
  loadAdminGeminiKey,
  loadPricingSettings,
  runGeminiVisionReceiptAudit,
  runStoreHealthAuditWithAgent,
  saveAdminGeminiKey,
  savePricingSettings,
  type AgentId,
  type GitHubWorkflowRunInfo,
  type MarketIntelSnapshot,
  type PricingStrategySettings,
} from '../services/aiAgentsService';
import { AdminAiOfficeCanvas, type OfficeDeskStation } from './AdminAiOfficeCanvas';
import {
  formatEgp,
  formatUc,
  type CouponOffer,
  type CustomerReview,
  type SiteContentConfig,
  type StoreOrder,
  type StoreSettings,
} from '../utils/storeData';

interface AdminAiAgentsHubProps {
  orders: readonly StoreOrder[];
  coupons: readonly CouponOffer[];
  reviews: readonly CustomerReview[];
  storeSettings: StoreSettings;
  siteContent: SiteContentConfig;
  onJumpToOrder: (order: StoreOrder) => void;
  onSaveCoupon?: (coupon: CouponOffer, isNew: boolean) => Promise<void>;
  onSaveSiteContent?: (next: SiteContentConfig) => void;
}

export function AdminAiAgentsHub({
  orders,
  coupons,
  reviews,
  storeSettings,
  siteContent,
  onJumpToOrder,
  onSaveCoupon,
  onSaveSiteContent,
}: AdminAiAgentsHubProps) {
  const [selectedAgent, setSelectedAgent] = useState<AgentId>('pricing');
  const [githubRuns, setGithubRuns] = useState<GitHubWorkflowRunInfo[]>([]);
  const [marketIntel, setMarketIntel] = useState<MarketIntelSnapshot>(DEFAULT_MARKET_INTEL);
  const [pricingSettings, setPricingSettings] = useState<PricingStrategySettings>(() =>
    loadPricingSettings(),
  );
  const [loadingCloud, setLoadingCloud] = useState(false);
  const [scanningStage, setScanningStage] = useState<AgentId | null>(null);
  const [lastSyncAt, setLastSyncAt] = useState<string>(() =>
    new Date().toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' }),
  );

  const [geminiKey, setGeminiKey] = useState(() => loadAdminGeminiKey());
  const [showKeyBox, setShowKeyBox] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [visionReports, setVisionReports] = useState<Record<string, string>>({});
  const [logFilter, setLogFilter] = useState<'all' | 'selected'>('all');

  const refreshCloudTelemetry = useCallback(async () => {
    setLoadingCloud(true);
    try {
      const [runs, intel] = await Promise.all([
        fetchLiveGitHubAgentRuns(),
        fetchMarketIntelSnapshot(),
      ]);
      setGithubRuns(runs);
      setMarketIntel(intel);
      setLastSyncAt(
        new Date().toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' }),
      );
    } finally {
      setLoadingCloud(false);
    }
  }, []);

  useEffect(() => {
    void refreshCloudTelemetry();
  }, [refreshCloudTelemetry]);

  const pricingRows = useMemo(
    () => analyzeCompetitivePricing(marketIntel, siteContent, pricingSettings),
    [marketIntel, siteContent, pricingSettings],
  );
  const orderAudits = useMemo(() => auditOrdersWithAgent(orders), [orders]);
  const marketing = useMemo(
    () => generateMarketingPlanWithAgent(orders, coupons, reviews),
    [orders, coupons, reviews],
  );
  const health = useMemo(
    () =>
      runStoreHealthAuditWithAgent({
        orders,
        coupons,
        reviews,
        storeSettings,
        siteContent,
      }),
    [orders, coupons, reviews, storeSettings, siteContent],
  );
  const handoffs = useMemo(
    () =>
      buildAgentCollaborationHandoffs({
        pricingRows,
        orderAudits,
        marketing,
        healthScore: health.score,
      }),
    [pricingRows, orderAudits, marketing, health.score],
  );
  const activityFeed = useMemo(
    () =>
      buildLiveAgentActivityFeed({
        orderAudits,
        pricingRows,
        marketing,
        healthScore: health.score,
        githubRuns,
        marketUpdatedAt: marketIntel.updatedAt,
      }),
    [orderAudits, pricingRows, marketing, health.score, githubRuns, marketIntel.updatedAt],
  );

  const visibleFeed =
    logFilter === 'selected'
      ? activityFeed.filter((ev) => ev.agentId === selectedAgent)
      : activityFeed;

  const highRiskCount = orderAudits.filter((a) => a.riskLevel === 'high').length;
  const avgMarginPct =
    pricingRows.length > 0
      ? Math.round(pricingRows.reduce((acc, r) => acc + r.marginInstapayPct, 0) / pricingRows.length)
      : 12;
  const packagesNeedingPriceUpdate = pricingRows.filter((r) => r.positionStatus !== 'optimal').length;
  const latestQaRun = githubRuns.find((r) => r.name.toLowerCase().includes('qa'));

  const updatePricingConfig = (patch: Partial<PricingStrategySettings>) => {
    const next = { ...pricingSettings, ...patch };
    setPricingSettings(next);
    savePricingSettings(next);
  };

  const updateCustomMidasbuyCost = (packageId: string, rawValue: string) => {
    const num = Number(rawValue.replace(/[^\d.]/g, ''));
    const nextCosts = { ...pricingSettings.customMidasbuyCosts };
    if (Number.isFinite(num) && num > 0) {
      nextCosts[packageId] = Math.round(num);
    } else {
      delete nextCosts[packageId];
    }
    updatePricingConfig({ customMidasbuyCosts: nextCosts });
  };

  const handleApplyRecommendedPrice = (packageId: string, newPriceEgp: number, labelAr: string) => {
    if (!onSaveSiteContent) return;
    const prevOverride = siteContent.packageOverrides?.[packageId] ?? {};
    onSaveSiteContent({
      ...siteContent,
      packageOverrides: {
        ...siteContent.packageOverrides,
        [packageId]: {
          ...prevOverride,
          priceEgp: newPriceEgp,
        },
      },
    });
    setNotice({
      type: 'success',
      text: `تم اعتماد السعر التنافسي لباقة ${labelAr} (${formatEgp(newPriceEgp)}) في المتجر مباشرة.`,
    });
  };

  const handleApplyAllRecommendedPrices = () => {
    if (!onSaveSiteContent) return;
    const nextOverrides = { ...siteContent.packageOverrides };
    for (const row of pricingRows) {
      nextOverrides[row.packageId] = {
        ...(nextOverrides[row.packageId] ?? {}),
        priceEgp: row.recommendedPriceEgp,
      };
    }
    onSaveSiteContent({
      ...siteContent,
      packageOverrides: nextOverrides,
    });
    setNotice({
      type: 'success',
      text: `تم تحديث أسعار ${pricingRows.length} باقات بالأسعار التنافسية المربحة في المتجر فوراً.`,
    });
  };

  const handleRunCompanySync = async () => {
    const sequence: AgentId[] = ['midasbuy', 'pricing', 'marketing', 'auditor', 'seo', 'qa'];
    setNotice(null);
    const cloudPromise = refreshCloudTelemetry();
    for (const agent of sequence) {
      setScanningStage(agent);
      await new Promise((r) => setTimeout(r, 340));
    }
    await cloudPromise;
    setScanningStage(null);
    setNotice({
      type: 'success',
      text: `اكتمل اجتماع تنسيق الشركة: متوسط الربح ${avgMarginPct}% · ${orderAudits.length} طلب مفتوح · صحة المتجر ${health.score}%.`,
    });
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  const handleApplyBanner = () => {
    if (!onSaveSiteContent) return;
    onSaveSiteContent({
      ...siteContent,
      announcementEnabled: true,
      announcementText: marketing.recommendedAnnouncementAr,
    });
    setNotice({ type: 'success', text: 'تم تفعيل الشريط الإعلاني في المتجر مباشرة.' });
  };

  const handleCreateCoupon = async () => {
    if (!onSaveCoupon) return;
    setBusyAction('coupon');
    setNotice(null);
    try {
      await onSaveCoupon(marketing.suggestedCoupon, true);
      setNotice({
        type: 'success',
        text: `تم إنشاء كوبون ${marketing.suggestedCoupon.code} وحفظه في Firebase بنجاح.`,
      });
    } catch {
      setNotice({ type: 'error', text: 'تعذر حفظ الكوبون في Firebase.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleVisionCheck = async (orderNumber: string) => {
    const order = orders.find((o) => o.orderNumber === orderNumber);
    if (!order) return;
    setBusyAction(`vision-${orderNumber}`);
    setNotice(null);
    try {
      const report = await runGeminiVisionReceiptAudit(geminiKey, order);
      setVisionReports((prev) => ({ ...prev, [orderNumber]: report }));
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'تعذر فحص الإيصال بـ Gemini.',
      });
      setShowKeyBox(true);
    } finally {
      setBusyAction(null);
    }
  };

  const officeStations: OfficeDeskStation[] = [
    {
      id: 'midasbuy',
      nameAr: 'مراقب Midasbuy مصر',
      departmentAr: 'المشتريات والتكلفة',
      liveBubbleAr:
        scanningStage === 'midasbuy'
          ? 'يراجع أسعار الشراء والبونص في Midasbuy مصر...'
          : `يتابع ${pricingRows.length} باقات مرجعية وعروض البونص`,
      kpiAr: `660 UC تكلفة ${formatEgp(pricingRows.find((r) => r.packageId === 'uc-660')?.midasbuyCostEgp ?? 440)}`,
      status: scanningStage === 'midasbuy' ? 'working' : 'active',
      wing: 'commercial',
    },
    {
      id: 'pricing',
      nameAr: 'محلل المنافسين والربحية',
      departmentAr: 'التسعير والهوامش',
      liveBubbleAr:
        scanningStage === 'pricing'
          ? 'يحسب صافي الربح بعد عمولات التحويل...'
          : packagesNeedingPriceUpdate > 0
            ? `${packagesNeedingPriceUpdate} باقة مقترح تعديل سعرها`
            : `متوسط هامش الربح الصافي ${avgMarginPct}%`,
      kpiAr: `هدف الربح ${pricingSettings.targetMarginPct}%`,
      status:
        scanningStage === 'pricing'
          ? 'working'
          : packagesNeedingPriceUpdate > 0
            ? 'alert'
            : 'active',
      wing: 'commercial',
    },
    {
      id: 'marketing',
      nameAr: 'مدير التسويق والعروض',
      departmentAr: 'المبيعات والكوبونات',
      liveBubbleAr:
        scanningStage === 'marketing'
          ? 'يجهز حملة لأعلى باقة ربحاً...'
          : `الأعلى طلباً: ${marketing.topPackageLabelAr}`,
      kpiAr: `إنستا باي ${marketing.instapaySharePct}%`,
      status: scanningStage === 'marketing' ? 'working' : 'active',
      wing: 'commercial',
    },
    {
      id: 'auditor',
      nameAr: 'مدير مراجعة الإيصالات',
      departmentAr: 'العمليات والتحقق',
      liveBubbleAr:
        scanningStage === 'auditor'
          ? 'يفحص الإيصالات وأرقام المراجع في Firebase...'
          : highRiskCount > 0
            ? `رصد ${highRiskCount} طلب يحتاج تدقيق عاجل`
            : orderAudits.length > 0
              ? `يراجع ${orderAudits.length} طلب قيد التنفيذ`
              : 'طابور الطلبات نظيف — لا توجد أخطاء',
      kpiAr: `${orderAudits.length} قيد المراجعة`,
      status: scanningStage === 'auditor' ? 'working' : highRiskCount > 0 ? 'alert' : 'active',
      wing: 'operations',
    },
    {
      id: 'seo',
      nameAr: 'خبير تصدر البحث SEO',
      departmentAr: 'جوجل والـ Schema',
      liveBubbleAr:
        scanningStage === 'seo'
          ? 'يفحص Product Schema وrobots.txt...'
          : 'الـ Product Rich Results مهيأة بالكامل',
      kpiAr: `${STOREFRONT_SEO_TARGETS.length} ملفات أرشفة`,
      status: scanningStage === 'seo' ? 'working' : 'active',
      wing: 'operations',
    },
    {
      id: 'qa',
      nameAr: 'مهندس الجودة QA',
      departmentAr: 'الاستقرار والسحابة',
      liveBubbleAr:
        scanningStage === 'qa'
          ? 'يشغل اختبارات الجودة والسحابة...'
          : latestQaRun?.conclusion === 'success'
            ? 'آخر فحص GitHub Actions ناجح 100%'
            : `مؤشر صحة المتجر ${health.score}%`,
      kpiAr: `الصحة ${health.score}%`,
      status: scanningStage === 'qa' ? 'working' : health.score < 80 ? 'alert' : 'active',
      wing: 'operations',
    },
  ];

  return (
    <div data-testid="admin-ai-agents-hub" className="space-y-5">
      {/* Compact Native Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="inline-flex items-center gap-2 text-xs font-bold text-[#6C7689] dark:text-[#848FA3]">
          <Activity className="h-4 w-4 text-[#B5141C]" />
          <span>مقر الشركة الذكي (6 موظفين مترابطين)</span>
          <span className="tabular-nums opacity-75">· تحديث {lastSyncAt}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={scanningStage !== null || loadingCloud}
            onClick={() => void handleRunCompanySync()}
            className="tap-press btn-crimson-gradient inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white disabled:opacity-60"
          >
            {scanningStage !== null || loadingCloud ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
            <span>{scanningStage ? 'جاري تنسيق الأقسام...' : 'تشغيل جولة تنسيق الشركة'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowKeyBox((v) => !v)}
            className="rp-admin-surface tap-press inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold text-[#14171F] dark:text-[#F2F4F8]"
          >
            <KeyRound className="h-3.5 w-3.5 text-[#B5141C]" />
            <span>{geminiKey ? 'Gemini متصل' : 'مفتاح Gemini'}</span>
          </button>
        </div>
      </div>

      {showKeyBox && (
        <div className="rp-admin-surface rounded-[20px] p-4">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <span className="text-xs font-bold text-[#14171F] dark:text-[#F2F4F8]">
              مفتاح Gemini API (محفوظ في متصفحك فقط):
            </span>
            <input
              type="password"
              dir="ltr"
              value={geminiKey}
              onChange={(e) => setGeminiKey(e.target.value)}
              placeholder="AIzaSy..."
              className="font-mono-num min-h-[38px] flex-1 rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-left text-xs font-bold text-[#14171F] focus-visible:border-[#8C0C10] focus-visible:outline-none dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
            />
            <button
              type="button"
              onClick={() => {
                saveAdminGeminiKey(geminiKey);
                setShowKeyBox(false);
                setNotice({ type: 'success', text: 'تم حفظ مفتاح Gemini بنجاح.' });
              }}
              className="tap-press btn-crimson-gradient min-h-[38px] rounded-xl px-4 text-xs font-bold text-white"
            >
              حفظ
            </button>
          </div>
        </div>
      )}

      {notice && (
        <div
          role="status"
          className={`rounded-2xl px-4 py-2.5 text-xs font-bold ${
            notice.type === 'success'
              ? 'bg-[#15803D]/12 text-[#15803D] dark:bg-[#15803D]/20 dark:text-[#86EFAC]'
              : 'bg-[#B5141C]/12 text-[#8C0C10] dark:bg-[#F28489]/15 dark:text-[#F28489]'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Visual Virtual Office Floor with Animated Desks & Characters */}
      <AdminAiOfficeCanvas
        stations={officeStations}
        selectedAgent={selectedAgent}
        scanningStage={scanningStage}
        onSelectAgent={setSelectedAgent}
      />

      {/* Active Employee Desk (7 cols) + Collaboration Handoffs & Live Agent Log (5 cols) */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rp-admin-surface rounded-[22px] p-5 lg:col-span-7">
          {/* DESK 1: MIDASBUY EGYPT COST WATCHER */}
          {selectedAgent === 'midasbuy' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#14171F]/8 pb-3 dark:border-white/10">
                <div>
                  <h3 className="font-display text-sm font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                    مكتب مراقب أسعار وعروض Midasbuy مصر
                  </h3>
                  <p className="text-[11px] text-[#6C7689] dark:text-[#848FA3]">
                    مرجع تكلفة الشراء الفعلي — عدّل أي تكلفة شراء هنا وسيتحدث صافي الربح والأسعار تلقائياً
                  </p>
                </div>
                <a
                  href="https://www.midasbuy.com/midasbuy/eg/buy/pubgm"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#B5141C] hover:underline"
                >
                  <span>فتح Midasbuy مصر</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>

              <div className="space-y-2.5">
                {pricingRows.map((row) => (
                  <div
                    key={row.packageId}
                    className="rp-admin-subcard flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-display text-xs font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                        {row.labelAr}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#6C7689] dark:text-[#848FA3]">
                        {row.midasbuyPromoAr}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <label className="text-[11px] font-bold text-[#6C7689] dark:text-[#848FA3]">
                        تكلفة الشراء:
                      </label>
                      <input
                        type="number"
                        dir="ltr"
                        min={1}
                        value={row.midasbuyCostEgp}
                        onChange={(e) => updateCustomMidasbuyCost(row.packageId, e.target.value)}
                        className="font-mono-num w-24 rounded-xl border border-[#14171F]/12 bg-white px-2.5 py-1.5 text-center text-xs font-black text-[#14171F] focus-visible:border-[#8C0C10] focus-visible:outline-none dark:border-white/12 dark:bg-[#11151D] dark:text-[#F2F4F8]"
                      />
                      <span className="text-[11px] font-bold text-[#6C7689]">ج.م</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* DESK 2: COMPETITOR & PROFIT PRICING STRATEGIST */}
          {selectedAgent === 'pricing' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#14171F]/8 pb-3 dark:border-white/10">
                <div>
                  <h3 className="font-display text-sm font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                    محلل المنافسين والربحية (مقارنة Midasbuy والسوق المصري)
                  </h3>
                  <p className="text-[11px] text-[#6C7689] dark:text-[#848FA3]">
                    يحسب صافي ربحك بعد إنستا باي (0%) والمحافظ الإلكترونية ويقترح أذكى سعر تنافسي
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleApplyAllRecommendedPrices}
                  className="tap-press btn-crimson-gradient inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-[11px] font-bold text-white"
                >
                  <TrendingUp className="h-3.5 w-3.5" />
                  <span>اعتماد كل الأسعار المقترحة</span>
                </button>
              </div>

              {/* Profit & Fee Parameters */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div className="rp-admin-subcard rounded-2xl p-3">
                  <label className="block text-[10.5px] font-bold text-[#6C7689] dark:text-[#848FA3]">
                    هامش الربح المستهدف (%)
                  </label>
                  <input
                    type="number"
                    dir="ltr"
                    min={3}
                    max={40}
                    value={pricingSettings.targetMarginPct}
                    onChange={(e) =>
                      updatePricingConfig({ targetMarginPct: Math.max(3, Math.min(40, Number(e.target.value) || 12)) })
                    }
                    className="font-mono-num mt-1.5 w-full rounded-xl border border-[#14171F]/12 bg-white px-3 py-1.5 text-center text-xs font-black text-[#14171F] dark:border-white/12 dark:bg-[#11151D] dark:text-[#F2F4F8]"
                  />
                </div>
                <div className="rp-admin-subcard rounded-2xl p-3">
                  <label className="block text-[10.5px] font-bold text-[#6C7689] dark:text-[#848FA3]">
                    عمولة سحب/تحويل المحافظ (%)
                  </label>
                  <input
                    type="number"
                    dir="ltr"
                    min={0}
                    max={5}
                    step={0.5}
                    value={pricingSettings.walletCashoutFeePct}
                    onChange={(e) =>
                      updatePricingConfig({ walletCashoutFeePct: Math.max(0, Math.min(5, Number(e.target.value) || 0)) })
                    }
                    className="font-mono-num mt-1.5 w-full rounded-xl border border-[#14171F]/12 bg-white px-3 py-1.5 text-center text-xs font-black text-[#14171F] dark:border-white/12 dark:bg-[#11151D] dark:text-[#F2F4F8]"
                  />
                </div>
                <div className="rp-admin-subcard rounded-2xl p-3">
                  <label className="block text-[10.5px] font-bold text-[#6C7689] dark:text-[#848FA3]">
                    احتياطي كوبونات الخصم (ج.م)
                  </label>
                  <input
                    type="number"
                    dir="ltr"
                    min={0}
                    max={100}
                    value={pricingSettings.couponBufferEgp}
                    onChange={(e) =>
                      updatePricingConfig({ couponBufferEgp: Math.max(0, Math.min(100, Number(e.target.value) || 0)) })
                    }
                    className="font-mono-num mt-1.5 w-full rounded-xl border border-[#14171F]/12 bg-white px-3 py-1.5 text-center text-xs font-black text-[#14171F] dark:border-white/12 dark:bg-[#11151D] dark:text-[#F2F4F8]"
                  />
                </div>
              </div>

              {/* Competitive Pricing & Net Profit Matrix */}
              <div className="space-y-2.5">
                {pricingRows.map((row) => (
                  <div key={row.packageId} className="rp-admin-subcard rounded-2xl p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                          {row.labelAr}
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold ${
                            row.positionStatus === 'optimal'
                              ? 'bg-[#15803D] text-white'
                              : row.positionStatus === 'raise_margin'
                                ? 'bg-[#B5141C] text-white'
                                : 'bg-[#9A6E1B]/15 text-[#9A6E1B] dark:bg-[#DFB962]/15 dark:text-[#DFB962]'
                          }`}
                        >
                          {row.positionLabelAr}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          handleApplyRecommendedPrice(
                            row.packageId,
                            row.recommendedPriceEgp,
                            row.labelAr,
                          )
                        }
                        className="tap-press inline-flex items-center gap-1 rounded-xl bg-[#14171F] px-3 py-1 text-[11px] font-bold text-white dark:bg-[#F2F4F8] dark:text-[#14171F]"
                      >
                        <Coins className="h-3 w-3" />
                        <span>اعتماد {formatEgp(row.recommendedPriceEgp)}</span>
                      </button>
                    </div>

                    <div className="mt-2.5 grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
                      <div>
                        <span className="text-[#6C7689] dark:text-[#848FA3]">تكلفة Midasbuy:</span>
                        <p className="font-mono-num font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                          {formatEgp(row.midasbuyCostEgp)}
                        </p>
                      </div>
                      <div>
                        <span className="text-[#6C7689] dark:text-[#848FA3]">سعر المنافسين:</span>
                        <p className="font-mono-num font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                          {formatEgp(row.competitorMinEgp)}–{formatEgp(row.competitorAvgEgp)}
                        </p>
                      </div>
                      <div>
                        <span className="text-[#6C7689] dark:text-[#848FA3]">سعرنا الآن:</span>
                        <p className="font-mono-num font-extrabold text-[#B5141C]">
                          {formatEgp(row.currentStorePriceEgp)}
                        </p>
                      </div>
                      <div>
                        <span className="text-[#6C7689] dark:text-[#848FA3]">صافي الربح (إنستا / محفظة):</span>
                        <p className="font-mono-num font-extrabold text-[#15803D] dark:text-[#86EFAC]">
                          +{row.netProfitInstapayEgp} / +{row.netProfitWalletEgp} ج.م ({row.marginInstapayPct}%)
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* DESK 3: RECEIPT AUDITOR */}
          {selectedAgent === 'auditor' && (
            <div>
              <div className="flex items-center justify-between border-b border-[#14171F]/8 pb-3 dark:border-white/10">
                <h3 className="font-display text-sm font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                  طلبات تحت المراجعة ({orderAudits.length})
                </h3>
                <span className="text-[11px] font-bold text-[#6C7689] dark:text-[#848FA3]">
                  كشف التكرار والتأخير تلقائياً
                </span>
              </div>

              {orderAudits.length === 0 ? (
                <div className="rp-admin-subcard mt-4 flex flex-col items-center rounded-2xl py-8 text-center">
                  <CheckCircle2 className="h-8 w-8 text-[#15803D]" />
                  <p className="font-display mt-2 text-sm font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                    لا توجد طلبات معلّقة الآن
                  </p>
                  <p className="mt-1 text-xs text-[#6C7689] dark:text-[#848FA3]">
                    أي طلب جديد يظهر هنا فوراً مع نتيجة فحص الإيصال.
                  </p>
                </div>
              ) : (
                <div className="mt-3.5 space-y-3">
                  {orderAudits.map((audit) => {
                    const rawOrder = orders.find((o) => o.orderNumber === audit.orderNumber);
                    return (
                      <div key={audit.orderNumber} className="rp-admin-subcard rounded-2xl p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span dir="ltr" className="font-mono-num text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                              {audit.orderNumber}
                            </span>
                            <span className="text-xs font-semibold text-[#6C7689] dark:text-[#848FA3]">
                              {audit.playerName} · {formatUc(audit.totalUc)} UC · {formatEgp(audit.totalEgp)}
                            </span>
                          </div>
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10.5px] font-extrabold ${
                              audit.riskLevel === 'high'
                                ? 'bg-[#B5141C] text-white'
                                : audit.riskLevel === 'medium'
                                  ? 'bg-[#9A6E1B]/15 text-[#9A6E1B] dark:bg-[#DFB962]/15 dark:text-[#DFB962]'
                                  : 'bg-[#15803D] text-white'
                            }`}
                          >
                            {audit.riskLevel === 'high' ? 'تنبيه عالٍ' : audit.riskLevel === 'medium' ? 'متابعة' : 'سليم'}
                          </span>
                        </div>

                        {audit.flagsAr.length > 0 && (
                          <p className="mt-2 flex items-center gap-1.5 text-xs font-bold text-[#8C0C10] dark:text-[#F28489]">
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                            <span>{audit.flagsAr.join(' · ')}</span>
                          </p>
                        )}

                        {visionReports[audit.orderNumber] && (
                          <div className="mt-2.5 whitespace-pre-line rounded-xl border border-[#14171F]/8 bg-white p-3 text-xs leading-relaxed text-[#14171F] dark:border-white/10 dark:bg-[#11151D] dark:text-[#F2F4F8]">
                            {visionReports[audit.orderNumber]}
                          </div>
                        )}

                        <div className="mt-3 flex flex-wrap gap-2">
                          {rawOrder && (
                            <button
                              type="button"
                              onClick={() => onJumpToOrder(rawOrder)}
                              className="tap-press rounded-xl bg-[#14171F] px-3 py-1.5 text-[11px] font-bold text-white dark:bg-[#F2F4F8] dark:text-[#14171F]"
                            >
                              فتح الطلب
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleCopy(`wa-${audit.orderNumber}`, audit.suggestedWhatsAppReplyAr)}
                            className="tap-press inline-flex items-center gap-1 rounded-xl border border-[#14171F]/12 bg-white px-3 py-1.5 text-[11px] font-bold text-[#14171F] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                          >
                            {copiedId === `wa-${audit.orderNumber}` ? <Check className="h-3 w-3 text-[#15803D]" /> : <Copy className="h-3 w-3" />}
                            <span>{copiedId === `wa-${audit.orderNumber}` ? 'تم النسخ' : 'نسخ رد واتساب'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={busyAction === `vision-${audit.orderNumber}`}
                            onClick={() => void handleVisionCheck(audit.orderNumber)}
                            className="tap-press btn-crimson-gradient inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-bold text-white disabled:opacity-60"
                          >
                            <Sparkles className="h-3 w-3" />
                            <span>{busyAction === `vision-${audit.orderNumber}` ? 'جاري الفحص...' : 'فحص الإيصال بـ Gemini'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* DESK 4: MARKETING DIRECTOR */}
          {selectedAgent === 'marketing' && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between border-b border-[#14171F]/8 pb-3 dark:border-white/10">
                <h3 className="font-display text-sm font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                  مكتب مدير التسويق والعروض
                </h3>
                <span className="text-[11px] font-bold text-[#6C7689] dark:text-[#848FA3]">
                  متوسط الطلب: {formatEgp(marketing.avgOrderEgp)}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rp-admin-subcard rounded-2xl p-4">
                  <p className="text-[11px] font-bold text-[#B5141C]">الشريط الإعلاني المقترح</p>
                  <p className="mt-1.5 text-xs font-bold leading-relaxed text-[#14171F] dark:text-[#F2F4F8]">
                    {marketing.recommendedAnnouncementAr}
                  </p>
                  <button
                    type="button"
                    onClick={handleApplyBanner}
                    className="tap-press btn-crimson-gradient mt-3 inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[11px] font-bold text-white"
                  >
                    <Megaphone className="h-3.5 w-3.5" />
                    <span>تفعيل في المتجر</span>
                  </button>
                </div>

                <div className="rp-admin-subcard rounded-2xl p-4">
                  <p className="text-[11px] font-bold text-[#9A6E1B] dark:text-[#DFB962]">
                    كوبون خصم آمن على الربح
                  </p>
                  <p className="mt-1.5 text-xs font-bold text-[#14171F] dark:text-[#F2F4F8]">
                    <span dir="ltr" className="font-mono-num font-black">{marketing.suggestedCoupon.code}</span> — خصم{' '}
                    {formatEgp(marketing.suggestedCoupon.discountEgp)}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#6C7689] dark:text-[#848FA3]">
                    حد أدنى: {formatEgp(marketing.suggestedCoupon.minOrderEgp)}
                  </p>
                  <button
                    type="button"
                    disabled={busyAction === 'coupon'}
                    onClick={() => void handleCreateCoupon()}
                    className="tap-press mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#14171F] px-3.5 py-2 text-[11px] font-bold text-white dark:bg-[#F2F4F8] dark:text-[#14171F]"
                  >
                    <Tag className="h-3.5 w-3.5" />
                    <span>{busyAction === 'coupon' ? 'جاري الحفظ...' : 'إضافة في Firebase'}</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2.5">
                {marketing.socialPosts.map((post, i) => (
                  <div key={i} className="rp-admin-subcard flex items-start justify-between gap-3 rounded-2xl p-3.5">
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-[#B5141C]">{post.channelAr}</p>
                      <p className="mt-1 line-clamp-2 text-xs text-[#475061] dark:text-[#B4BCCB]">
                        {post.bodyAr}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(`mkt-${i}`, post.bodyAr)}
                      className="tap-press shrink-0 rounded-xl border border-[#14171F]/12 bg-white px-3 py-1.5 text-[11px] font-bold text-[#14171F] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                    >
                      {copiedId === `mkt-${i}` ? 'تم النسخ' : 'نسخ'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* DESK 5: SEO SPECIALIST */}
          {selectedAgent === 'seo' && (
            <div>
              <div className="flex items-center justify-between border-b border-[#14171F]/8 pb-3 dark:border-white/10">
                <h3 className="font-display text-sm font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                  ملفات أرشفة الصفحة الرئيسية للمتجر
                </h3>
                <a
                  href="https://redpowe.app/sitemap.xml"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#B5141C] hover:underline"
                >
                  <span>sitemap.xml</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
              <div className="mt-3.5 space-y-2.5">
                {STOREFRONT_SEO_TARGETS.map((item) => (
                  <a
                    key={item.id}
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="rp-admin-subcard flex items-center justify-between gap-3 rounded-2xl p-3.5 transition-colors hover:border-[#B5141C]/35"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-extrabold text-[#14171F] dark:text-[#F2F4F8]">{item.labelAr}</p>
                      <p className="mt-0.5 text-[11px] text-[#6C7689] dark:text-[#848FA3]">{item.targetKeywordAr}</p>
                    </div>
                    <ExternalLink className="h-4 w-4 shrink-0 text-[#6C7689]" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* DESK 6: QA ENGINEER */}
          {selectedAgent === 'qa' && (
            <div>
              <div className="flex items-center justify-between border-b border-[#14171F]/8 pb-3 dark:border-white/10">
                <h3 className="font-display text-sm font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                  تقرير فحص المتجر ({health.score}%)
                </h3>
                <a
                  href="https://github.com/ABDO-SA3D/redpower-pubg/actions"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#B5141C] hover:underline"
                >
                  <span>سجل GitHub Actions</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
              <div className="mt-3.5 space-y-2.5">
                {health.checks.map((c) => (
                  <div
                    key={c.id}
                    className="rp-admin-subcard flex items-center justify-between gap-3 rounded-2xl p-3.5"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#14171F] dark:text-[#F2F4F8]">{c.titleAr}</p>
                      <p className="mt-0.5 text-[11px] text-[#6C7689] dark:text-[#848FA3]">{c.detailAr}</p>
                    </div>
                    <span
                      className={`shrink-0 rounded-md px-2.5 py-0.5 text-[10.5px] font-extrabold ${
                        c.status === 'pass'
                          ? 'bg-[#15803D] text-white'
                          : c.status === 'warn'
                            ? 'bg-[#9A6E1B]/15 text-[#9A6E1B] dark:bg-[#DFB962]/15 dark:text-[#DFB962]'
                            : 'bg-[#B5141C] text-white'
                      }`}
                    >
                      {c.status === 'pass' ? 'سليم' : c.status === 'warn' ? 'مقترح' : 'عاجل'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Inter-Agent Collaboration + Live Agent Log */}
        <aside className="space-y-4 lg:col-span-5">
          {/* Inter-Agent Collaboration Handoffs */}
          <div className="rp-admin-surface overflow-hidden rounded-[22px]">
            <div className="flex items-center justify-between border-b border-[#14171F]/8 bg-[#F7F8FA]/85 px-4 py-3 dark:border-white/10 dark:bg-[#11151D]">
              <p className="font-display text-xs font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                التنسيق المباشر بين الأقسام
              </p>
              <span className="text-[10.5px] font-bold text-[#B5141C]">تعاون لحظي</span>
            </div>

            <div className="space-y-2.5 p-4">
              {handoffs.map((h) => (
                <div key={h.id} className="rp-admin-subcard rounded-2xl p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                    <span className="text-[#B5141C]">{h.fromNameAr}</span>
                    <ArrowLeft className="h-3 w-3 text-[#6C7689]" />
                    <span>{h.toNameAr}</span>
                  </div>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-[#475061] dark:text-[#B4BCCB]">
                    {h.messageAr}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Live Agent Log */}
          <div className="rp-admin-surface overflow-hidden rounded-[22px]">
            <div className="flex items-center justify-between border-b border-[#14171F]/8 bg-[#F7F8FA]/85 px-4 py-3 dark:border-white/10 dark:bg-[#11151D]">
              <p className="font-display text-xs font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                سجل نشاط الموظفين (Agent Log)
              </p>
              <div className="inline-flex rounded-lg bg-[#14171F]/8 p-0.5 text-[10.5px] font-bold dark:bg-white/10">
                <button
                  type="button"
                  onClick={() => setLogFilter('all')}
                  className={`rounded-md px-2 py-0.5 ${
                    logFilter === 'all'
                      ? 'bg-[#14171F] text-white dark:bg-[#F2F4F8] dark:text-[#14171F]'
                      : 'text-[#6C7689] dark:text-[#848FA3]'
                  }`}
                >
                  الكل
                </button>
                <button
                  type="button"
                  onClick={() => setLogFilter('selected')}
                  className={`rounded-md px-2 py-0.5 ${
                    logFilter === 'selected'
                      ? 'bg-[#14171F] text-white dark:bg-[#F2F4F8] dark:text-[#14171F]'
                      : 'text-[#6C7689] dark:text-[#848FA3]'
                  }`}
                >
                  المكتب المحدد
                </button>
              </div>
            </div>

            <div className="space-y-2.5 p-4">
              {visibleFeed.map((ev) => (
                <div key={ev.id} className="rp-admin-subcard rounded-2xl p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                      {ev.agentNameAr}
                    </span>
                    <span className="text-[10.5px] font-semibold text-[#6C7689] dark:text-[#848FA3]">
                      {ev.timeLabelAr}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#475061] dark:text-[#B4BCCB]">
                    {ev.messageAr}
                  </p>
                  {ev.url && (
                    <a
                      href={ev.url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#B5141C] hover:underline"
                    >
                      <span>عرض التنفيذ على GitHub</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        </aside>
      </section>
    </div>
  );
}
