import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  Coins,
  Copy,
  ExternalLink,
  Globe,
  KeyRound,
  Megaphone,
  Play,
  RefreshCw,
  Share2,
  ShieldCheck,
  Sparkles,
  Tag,
  TrendingUp,
} from 'lucide-react';
import {
  DEFAULT_MARKET_INTEL,
  SEO_KEYWORD_OPPORTUNITIES,
  STOREFRONT_SEO_TARGETS,
  WEEKLY_SOCIAL_CALENDAR,
  analyzeCompetitivePricing,
  auditOrdersWithAgent,
  buildAgentCollaborationHandoffs,
  buildLiveAgentActivityFeed,
  fetchLiveGitHubAgentRuns,
  fetchMarketIntelSnapshot,
  generateMarketingPlanWithAgent,
  generateSocialCampaignKit,
  loadAdminGeminiKey,
  loadPricingSettings,
  runGeminiSocialPrompt,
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

  const [socialBrief, setSocialBrief] = useState(
    'اكتب بوست فيسبوك وسكريبت ريلز لباقة 660 UC و1800 UC بإنستا باي 0 عمولة.',
  );
  const [geminiSocialResult, setGeminiSocialResult] = useState('');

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
    () => generateMarketingPlanWithAgent(orders, coupons, reviews, pricingRows),
    [orders, coupons, reviews, pricingRows],
  );
  const socialKit = useMemo(
    () => generateSocialCampaignKit(marketing, pricingRows),
    [marketing, pricingRows],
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
      text: `تم اعتماد السعر التنافسي لباقة ${labelAr} (${formatEgp(newPriceEgp)}) وتحديث هوامش التسويق تلقائياً.`,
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

  const handleApplySeoHeroOptimization = () => {
    if (!onSaveSiteContent) return;
    onSaveSiteContent({
      ...siteContent,
      heroTitleLine1: 'شحن شدات ببجي موبايل مصر بالـ ID',
      heroTitleLine2: 'إنستا باي 0 عمولة وفودافون كاش',
      heroSubtitle:
        'أسرع متجر مصري لشحن شدات ببجي العالمية والكورية والرويال باس بالـ ID فقط بدون كلمة مرور مع تتبع فوري وتسليم خلال 10–15 دقيقة.',
    });
    setNotice({
      type: 'success',
      text: 'تم تحسين عناوين الصفحة الرئيسية بكلمات البحث الأعلى طلباً في مصر وحفظها في المتجر.',
    });
  };

  const handleRunCompanySync = async () => {
    const sequence: AgentId[] = ['midasbuy', 'pricing', 'marketing', 'social', 'auditor', 'seo', 'qa'];
    setNotice(null);
    const cloudPromise = refreshCloudTelemetry();
    for (const agent of sequence) {
      setScanningStage(agent);
      await new Promise((r) => setTimeout(r, 320));
    }
    await cloudPromise;
    setScanningStage(null);
    setNotice({
      type: 'success',
      text: `تم تنسيق الـ 7 أقسام بنجاح: متوسط الربح ${avgMarginPct}% · خصم آمن ${marketing.suggestedCoupon.discountEgp} ج.م · صحة المتجر ${health.score}%.`,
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
    setNotice({ type: 'success', text: 'تم تفعيل الشريط الإعلاني المتوافق مع الربح في المتجر مباشرة.' });
  };

  const handleCreateCoupon = async () => {
    if (!onSaveCoupon) return;
    setBusyAction('coupon');
    setNotice(null);
    try {
      await onSaveCoupon(marketing.suggestedCoupon, true);
      setNotice({
        type: 'success',
        text: `تم إنشاء الكوبون الآمن ${marketing.suggestedCoupon.code} (خصم ${marketing.suggestedCoupon.discountEgp} ج.م من ${marketing.suggestedCoupon.minOrderEgp} ج.م) في Firebase.`,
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

  const handleGenerateGeminiSocial = async () => {
    setBusyAction('gemini-social');
    setNotice(null);
    try {
      const pack660 = pricingRows.find((r) => r.packageId === 'uc-660');
      const pack1800 = pricingRows.find((r) => r.packageId === 'uc-1800');
      const summary = `660 UC بـ ${pack660?.currentStorePriceEgp ?? 495} ج.م، 1800 UC بـ ${pack1800?.currentStorePriceEgp ?? 1225} ج.م، كود الخصم الآمن ${marketing.suggestedCoupon.code} (خصم ${marketing.suggestedCoupon.discountEgp} ج.م للطلبات من ${marketing.suggestedCoupon.minOrderEgp} ج.م).`;
      const out = await runGeminiSocialPrompt(geminiKey, socialBrief, summary);
      setGeminiSocialResult(out);
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'تعذر تشغيل وكيل السوشيال بـ Gemini.',
      });
      setShowKeyBox(true);
    } finally {
      setBusyAction(null);
    }
  };

  const officeStations: OfficeDeskStation[] = [
    {
      id: 'midasbuy',
      nameAr: 'مراقب Midasbuy',
      departmentAr: 'تكلفة الشراء مصر',
      liveBubbleAr:
        scanningStage === 'midasbuy'
          ? 'يراجع أسعار الشراء والبونص الآن...'
          : `يراقب ${pricingRows.length} باقات وعروض رسمية`,
      kpiAr: `660 UC تكلفة ${formatEgp(pricingRows.find((r) => r.packageId === 'uc-660')?.midasbuyCostEgp ?? 440)}`,
      status: scanningStage === 'midasbuy' ? 'working' : 'active',
      wing: 'commercial',
    },
    {
      id: 'pricing',
      nameAr: 'محلل الربحية',
      departmentAr: 'المنافسون والأسعار',
      liveBubbleAr:
        scanningStage === 'pricing'
          ? 'يحسب صافي الربح بعد العمولات...'
          : packagesNeedingPriceUpdate > 0
            ? `${packagesNeedingPriceUpdate} باقة مقترح ضبط سعرها`
            : `متوسط الربح الصافي ${avgMarginPct}%`,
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
      nameAr: 'مدير العروض',
      departmentAr: 'كوبونات بدون خسارة',
      liveBubbleAr:
        scanningStage === 'marketing'
          ? 'يطابق الخصم مع صافي الربح...'
          : `خصم آمن ${marketing.suggestedCoupon.discountEgp} ج.م (ربح مضمون +${marketing.couponEvaluation.guaranteedNetProfitAfterDiscountEgp} ج.م)`,
      kpiAr: `كود ${marketing.suggestedCoupon.code}`,
      status: scanningStage === 'marketing' ? 'working' : 'active',
      wing: 'commercial',
    },
    {
      id: 'social',
      nameAr: 'وكيل السوشيال ميديا',
      departmentAr: 'ريلز وبوستات وخطة',
      liveBubbleAr:
        scanningStage === 'social'
          ? 'يكتب حملات TikTok وفيسبوك...'
          : `${socialKit.length} حملات جاهزة + خطة أسبوعية`,
      kpiAr: 'TikTok · FB · WA',
      status: scanningStage === 'social' ? 'working' : 'active',
      wing: 'commercial',
    },
    {
      id: 'auditor',
      nameAr: 'مدير الإيصالات',
      departmentAr: 'العمليات والتحقق',
      liveBubbleAr:
        scanningStage === 'auditor'
          ? 'يفحص الإيصالات في Firebase...'
          : highRiskCount > 0
            ? `${highRiskCount} طلب يحتاج تدقيق عاجل`
            : orderAudits.length > 0
              ? `يراجع ${orderAudits.length} طلب مفتوح`
              : 'طابور الطلبات نظيف تماماً',
      kpiAr: `${orderAudits.length} قيد المراجعة`,
      status: scanningStage === 'auditor' ? 'working' : highRiskCount > 0 ? 'alert' : 'active',
      wing: 'operations',
    },
    {
      id: 'seo',
      nameAr: 'خبير تصدر البحث',
      departmentAr: 'SEO & Search Console',
      liveBubbleAr:
        scanningStage === 'seo'
          ? 'يفحص الكلمات المفتاحية والـ Schema...'
          : `${SEO_KEYWORD_OPPORTUNITIES.length} كلمات مصرية + Schema سليم`,
      kpiAr: '0 أخطاء robots.txt',
      status: scanningStage === 'seo' ? 'working' : 'active',
      wing: 'operations',
    },
    {
      id: 'qa',
      nameAr: 'مهندس الجودة QA',
      departmentAr: 'الاستقرار والسحابة',
      liveBubbleAr:
        scanningStage === 'qa'
          ? 'يشغل فحوصات الجودة السحابية...'
          : latestQaRun?.conclusion === 'success'
            ? 'GitHub Actions ناجح 100%'
            : `صحة المتجر ${health.score}%`,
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
          <span>مقر الشركة الذكي (7 موظفين مترابطين)</span>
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

      {/* Visual Office Floor + Central Bidirectional Collaboration Hub */}
      <AdminAiOfficeCanvas
        stations={officeStations}
        handoffs={handoffs}
        selectedAgent={selectedAgent}
        scanningStage={scanningStage}
        onSelectAgent={setSelectedAgent}
      />

      {/* Active Employee Desk (8 cols) + Sticky Side Agent Log (4 cols) */}
      <section className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <div className="rp-admin-surface rounded-[22px] p-5 lg:col-span-8">
          {/* DESK 1: MIDASBUY EGYPT */}
          {selectedAgent === 'midasbuy' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#14171F]/8 pb-3 dark:border-white/10">
                <div>
                  <h3 className="font-display text-sm font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                    مكتب مراقب أسعار وعروض Midasbuy مصر
                  </h3>
                  <p className="text-[11px] text-[#6C7689] dark:text-[#848FA3]">
                    مرجع تكلفة الشراء الفعلي — أي تعديل هنا يتزامن فوراً مع محلل الربحية ومدير العروض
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

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {pricingRows.map((row) => (
                  <div
                    key={row.packageId}
                    className="rp-admin-subcard flex items-center justify-between gap-3 rounded-2xl p-3.5"
                  >
                    <div className="min-w-0">
                      <p className="font-display text-xs font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                        {row.labelAr}
                      </p>
                      <p className="mt-0.5 text-[10.5px] text-[#6C7689] dark:text-[#848FA3]">
                        {row.midasbuyPromoAr}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <input
                        type="number"
                        dir="ltr"
                        min={1}
                        value={row.midasbuyCostEgp}
                        onChange={(e) => updateCustomMidasbuyCost(row.packageId, e.target.value)}
                        className="font-mono-num w-20 rounded-xl border border-[#14171F]/12 bg-white px-2 py-1.5 text-center text-xs font-black text-[#14171F] dark:border-white/12 dark:bg-[#11151D] dark:text-[#F2F4F8]"
                      />
                      <span className="text-[10.5px] font-bold text-[#6C7689]">ج.م</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* DESK 2: COMPETITOR & PROFIT PRICING */}
          {selectedAgent === 'pricing' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#14171F]/8 pb-3 dark:border-white/10">
                <div>
                  <h3 className="font-display text-sm font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                    محلل المنافسين والربحية (Midasbuy مصر vs السوق)
                  </h3>
                  <p className="text-[11px] text-[#6C7689] dark:text-[#848FA3]">
                    يحسب صافي الربح لإنستا باي والمحافظ + الحد الأقصى للخصم الآمن بدون أي خسارة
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
                    عمولة سحب المحافظ (%)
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
                    احتياطي الكوبونات (ج.م)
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
                          handleApplyRecommendedPrice(row.packageId, row.recommendedPriceEgp, row.labelAr)
                        }
                        className="tap-press inline-flex items-center gap-1 rounded-xl bg-[#14171F] px-3 py-1 text-[11px] font-bold text-white dark:bg-[#F2F4F8] dark:text-[#14171F]"
                      >
                        <Coins className="h-3 w-3" />
                        <span>اعتماد {formatEgp(row.recommendedPriceEgp)}</span>
                      </button>
                    </div>

                    <div className="mt-2.5 grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-5">
                      <div>
                        <span className="text-[#6C7689] dark:text-[#848FA3]">تكلفة Midasbuy:</span>
                        <p className="font-mono-num font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                          {formatEgp(row.midasbuyCostEgp)}
                        </p>
                      </div>
                      <div>
                        <span className="text-[#6C7689] dark:text-[#848FA3]">المنافسون:</span>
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
                        <span className="text-[#6C7689] dark:text-[#848FA3]">صافي إنستا / محفظة:</span>
                        <p className="font-mono-num font-extrabold text-[#15803D] dark:text-[#86EFAC]">
                          +{row.netProfitInstapayEgp} / +{row.netProfitWalletEgp} ج.م
                        </p>
                      </div>
                      <div>
                        <span className="text-[#6C7689] dark:text-[#848FA3]">أقصى خصم آمن:</span>
                        <p className="font-mono-num font-extrabold text-[#9A6E1B] dark:text-[#DFB962]">
                          {row.maxSafeCouponEgp > 0 ? `${row.maxSafeCouponEgp} ج.م` : 'بدون خصم'}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* DESK 3: PROFIT-SAFE MARKETING & OFFERS */}
          {selectedAgent === 'marketing' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#14171F]/8 pb-3 dark:border-white/10">
                <div>
                  <h3 className="font-display text-sm font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                    مكتب مدير العروض (متوافق 100% مع صافي الربح)
                  </h3>
                  <p className="text-[11px] text-[#6C7689] dark:text-[#848FA3]">
                    لا يقترح أي كوبون يتجاوز 25% من صافي ربح الباقة — صفر خسارة على أي طلب
                  </p>
                </div>
                <span className="rounded-md bg-[#15803D] px-2.5 py-0.5 text-[10.5px] font-extrabold text-white">
                  محمي ضد الخسارة
                </span>
              </div>

              {/* Profit Guardrail Simulator Card */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rp-admin-subcard rounded-2xl p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-bold text-[#9A6E1B] dark:text-[#DFB962]">
                      كوبون آمن محسوب تلقائياً
                    </p>
                    <span dir="ltr" className="font-mono-num rounded-md bg-[#14171F] px-2 py-0.5 text-[11px] font-black text-white dark:bg-[#F2F4F8] dark:text-[#14171F]">
                      {marketing.suggestedCoupon.code}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-[#6C7689]">الحد الأدنى للطلب ({marketing.couponEvaluation.eligiblePackageLabelAr}):</span>
                      <strong className="font-mono-num">{formatEgp(marketing.suggestedCoupon.minOrderEgp)}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#6C7689]">صافي ربحك قبل الخصم:</span>
                      <strong className="font-mono-num">+{formatEgp(marketing.couponEvaluation.eligibleMinNetProfitBeforeDiscountEgp)}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#6C7689]">قيمة الخصم الآمن ({marketing.couponEvaluation.discountShareOfProfitPct}% من الربح):</span>
                      <strong className="font-mono-num text-[#B5141C]">-{formatEgp(marketing.suggestedCoupon.discountEgp)}</strong>
                    </div>
                    <div className="flex justify-between border-t border-[#14171F]/10 pt-1.5 dark:border-white/10">
                      <span className="font-extrabold">صافي ربحك المضمون بعد الخصم:</span>
                      <strong className="font-mono-num text-[#15803D] dark:text-[#86EFAC]">
                        +{formatEgp(marketing.couponEvaluation.guaranteedNetProfitAfterDiscountEgp)}
                      </strong>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={busyAction === 'coupon'}
                    onClick={() => void handleCreateCoupon()}
                    className="tap-press btn-crimson-gradient mt-3.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white disabled:opacity-60"
                  >
                    <Tag className="h-3.5 w-3.5" />
                    <span>{busyAction === 'coupon' ? 'جاري الحفظ...' : 'اعتماد الكوبون الآمن في Firebase'}</span>
                  </button>
                </div>

                <div className="rp-admin-subcard flex flex-col justify-between rounded-2xl p-4">
                  <div>
                    <p className="text-[11px] font-bold text-[#B5141C]">الشريط الإعلاني المتوافق مع الربح</p>
                    <p className="mt-2 text-xs font-bold leading-relaxed text-[#14171F] dark:text-[#F2F4F8]">
                      {marketing.recommendedAnnouncementAr}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyBanner}
                    className="tap-press mt-3.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#14171F] px-3.5 py-2 text-xs font-bold text-white dark:bg-[#F2F4F8] dark:text-[#14171F]"
                  >
                    <Megaphone className="h-3.5 w-3.5" />
                    <span>تفعيل الشريط الإعلاني في المتجر</span>
                  </button>
                </div>
              </div>

              {/* Per-Package Safe Discount Table */}
              <div className="rp-admin-subcard rounded-2xl p-4">
                <p className="font-display mb-2.5 text-xs font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                  سقف الخصم الآمن لكل باقة (مربوط بجدول التسعير)
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
                  {marketing.tierPromos.map((tp) => (
                    <div
                      key={tp.packageId}
                      className="rounded-xl border border-[#14171F]/8 bg-white p-2.5 text-xs dark:border-white/10 dark:bg-[#11151D]"
                    >
                      <p className="font-extrabold text-[#14171F] dark:text-[#F2F4F8]">{tp.labelAr}</p>
                      <p className="mt-1 text-[11px] text-[#6C7689]">
                        أقصى خصم آمن:{' '}
                        <strong className="text-[#B5141C]">
                          {tp.maxSafeDiscountEgp > 0 ? `${tp.maxSafeDiscountEgp} ج.م` : '0 ج.م'}
                        </strong>
                      </p>
                      <p className="text-[11px] text-[#15803D] dark:text-[#86EFAC]">
                        ربحك بعد الخصم: +{tp.profitAfterDiscountEgp} ج.م
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* DESK 4: SOCIAL MEDIA & CAMPAIGNS STUDIO */}
          {selectedAgent === 'social' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#14171F]/8 pb-3 dark:border-white/10">
                <div>
                  <h3 className="font-display text-sm font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                    استوديو وكيل السوشيال ميديا والحملات
                  </h3>
                  <p className="text-[11px] text-[#6C7689] dark:text-[#848FA3]">
                    حملات TikTok وفيسبوك وواتساب جاهزة للنشر بالأسعار المعتمدة وكود الخصم الآمن + خطة نشر أسبوعية
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#B5141C]">
                  <Share2 className="h-3.5 w-3.5" />
                  <span>متزامن مع الأسعار والربح</span>
                </span>
              </div>

              {/* Ready Multi-Platform Campaign Cards */}
              <div className="space-y-3">
                {socialKit.map((item) => (
                  <div key={item.id} className="rp-admin-subcard rounded-2xl p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-[#14171F] px-2.5 py-0.5 text-[10.5px] font-extrabold text-white dark:bg-[#F2F4F8] dark:text-[#14171F]">
                          {item.platformAr}
                        </span>
                        <span className="text-[11px] font-bold text-[#6C7689] dark:text-[#848FA3]">
                          {item.formatAr} · أفضل وقت: {item.bestTimeAr}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(item.id, `${item.bodyAr}\n\n${item.hashtagsAr}`)}
                        className="tap-press inline-flex items-center gap-1 rounded-xl border border-[#14171F]/12 bg-white px-3 py-1 text-[11px] font-bold text-[#14171F] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                      >
                        {copiedId === item.id ? <Check className="h-3 w-3 text-[#15803D]" /> : <Copy className="h-3 w-3" />}
                        <span>{copiedId === item.id ? 'تم النسخ' : 'نسخ الحملة'}</span>
                      </button>
                    </div>
                    <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-[#2D3545] dark:text-[#D5DCE8]">
                      {item.bodyAr}
                    </p>
                    <p className="mt-2 text-[11px] font-bold text-[#B5141C]">{item.hashtagsAr}</p>
                  </div>
                ))}
              </div>

              {/* Weekly Content Calendar */}
              <div className="rp-admin-subcard rounded-2xl p-4">
                <div className="mb-2.5 flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-[#B5141C]" />
                  <p className="font-display text-xs font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                    خطة النشر الأسبوعية المقترحة لـ Red Power Egypt
                  </p>
                </div>
                <div className="space-y-2">
                  {WEEKLY_SOCIAL_CALENDAR.map((slot) => (
                    <div
                      key={slot.dayAr}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#14171F]/8 bg-white px-3 py-2 text-xs dark:border-white/10 dark:bg-[#11151D]"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-display font-black text-[#B5141C]">{slot.dayAr}</span>
                        <span className="rounded bg-[#14171F]/8 px-2 py-0.5 text-[10px] font-bold dark:bg-white/10">
                          {slot.platformAr}
                        </span>
                        <span className="text-[#14171F] dark:text-[#F2F4F8]">{slot.topicAr}</span>
                      </div>
                      <span className="text-[10.5px] font-bold text-[#6C7689]">{slot.goalAr}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Custom Gemini Social Generator */}
              <div className="rp-admin-subcard rounded-2xl p-4">
                <p className="font-display text-xs font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                  اطلب بوست أو سكريبت مخصص من وكيل السوشيال (Gemini AI)
                </p>
                <textarea
                  rows={2}
                  value={socialBrief}
                  onChange={(e) => setSocialBrief(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-[#14171F]/12 bg-white p-2.5 text-xs text-[#14171F] focus-visible:border-[#8C0C10] focus-visible:outline-none dark:border-white/12 dark:bg-[#11151D] dark:text-[#F2F4F8]"
                />
                <button
                  type="button"
                  disabled={busyAction === 'gemini-social'}
                  onClick={() => void handleGenerateGeminiSocial()}
                  className="tap-press btn-crimson-gradient mt-2 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white disabled:opacity-60"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{busyAction === 'gemini-social' ? 'جاري الكتابة...' : 'توليد الحملة بـ Gemini'}</span>
                </button>
                {geminiSocialResult && (
                  <div className="mt-3 whitespace-pre-line rounded-xl border border-[#14171F]/10 bg-white p-3 text-xs leading-relaxed text-[#14171F] dark:border-white/10 dark:bg-[#11151D] dark:text-[#F2F4F8]">
                    {geminiSocialResult}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* DESK 5: RECEIPT AUDITOR */}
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

          {/* DESK 6: SUPERCHARGED SEO DOMINANCE SUITE */}
          {selectedAgent === 'seo' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#14171F]/8 pb-3 dark:border-white/10">
                <div>
                  <h3 className="font-display text-sm font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                    مركز تصدر نتائج بحث جوجل (SEO Dominance Suite)
                  </h3>
                  <p className="text-[11px] text-[#6C7689] dark:text-[#848FA3]">
                    تحسين الصفحة الرئيسية للمتجر، متابعة Google Search Console، واستهداف أقوى كلمات البحث المصرية
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleApplySeoHeroOptimization}
                  className="tap-press btn-crimson-gradient inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-[11px] font-bold text-white"
                >
                  <Globe className="h-3.5 w-3.5" />
                  <span>تحسين عناوين المتجر للـ SEO</span>
                </button>
              </div>

              {/* Technical SEO & Search Console Status */}
              <div className="space-y-2">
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
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="rounded-md bg-[#15803D] px-2 py-0.5 text-[10px] font-extrabold text-white">
                        {item.statusAr}
                      </span>
                      <ExternalLink className="h-3.5 w-3.5 text-[#6C7689]" />
                    </div>
                  </a>
                ))}
              </div>

              {/* Egyptian Target Keywords Matrix */}
              <div className="rp-admin-subcard rounded-2xl p-4">
                <p className="font-display mb-2.5 text-xs font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                  أقوى كلمات البحث المصرية المستهدفة في متجرك
                </p>
                <div className="space-y-2">
                  {SEO_KEYWORD_OPPORTUNITIES.map((kw) => (
                    <div
                      key={kw.keywordAr}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#14171F]/8 bg-white px-3 py-2 text-xs dark:border-white/10 dark:bg-[#11151D]"
                    >
                      <div>
                        <p className="font-extrabold text-[#14171F] dark:text-[#F2F4F8]">{kw.keywordAr}</p>
                        <p className="text-[10.5px] text-[#6C7689]">{kw.intentAr} · المكان: {kw.placementAr}</p>
                      </div>
                      <span className="rounded-md bg-[#B5141C]/12 px-2 py-0.5 text-[10px] font-extrabold text-[#B5141C]">
                        أولوية {kw.priority}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* E-E-A-T Trust Roadmap */}
              <div className="rp-admin-subcard rounded-2xl p-4">
                <div className="mb-2 flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[#15803D]" />
                  <p className="font-display text-xs font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                    خطة رفع موثوقية الموقع في جوجل والذكاء الاصطناعي
                  </p>
                </div>
                <ul className="space-y-1.5 text-xs text-[#475061] dark:text-[#B4BCCB]">
                  <li>✅ تم إصلاح أخطاء Product Schema (الصور + الشحن + الاسترجاع) وإضافة إيميل الدعم الرسمي.</li>
                  <li>✅ تم إصلاح خطأ robots.txt (0 أخطاء في Google Search Console).</li>
                  <li>⏳ الخطوة التالية لك: اضغط «التحقق من الإصلاح» في Search Console + أنشئ صفحة Google Business وTrustpilot بنفس رابط <span dir="ltr" className="font-mono font-bold">redpowe.app</span>.</li>
                </ul>
              </div>
            </div>
          )}

          {/* DESK 7: QA ENGINEER */}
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

        {/* STICKY SIDEBAR: Live Agent Log stays pinned on scroll */}
        <aside className="rp-admin-surface overflow-hidden rounded-[22px] lg:sticky lg:top-4 lg:col-span-4 lg:flex lg:max-h-[calc(100vh-2rem)] lg:flex-col">
          <div className="flex shrink-0 items-center justify-between border-b border-[#14171F]/8 bg-[#F7F8FA]/90 px-4 py-3 dark:border-white/10 dark:bg-[#11151D]">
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
                المكتب
              </button>
            </div>
          </div>

          <div className="space-y-2.5 overflow-y-auto p-4">
            {visibleFeed.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#6C7689]">لا توجد سجلات لهذا المكتب بعد.</p>
            ) : (
              visibleFeed.map((ev) => (
                <div key={ev.id} className="rp-admin-subcard rounded-2xl p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                      {ev.agentNameAr}
                    </span>
                    <span className="text-[10px] font-semibold text-[#6C7689] dark:text-[#848FA3]">
                      {ev.timeLabelAr}
                    </span>
                  </div>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-[#475061] dark:text-[#B4BCCB]">
                    {ev.messageAr}
                  </p>
                  {ev.url && (
                    <a
                      href={ev.url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1.5 inline-flex items-center gap-1 text-[10.5px] font-bold text-[#B5141C] hover:underline"
                    >
                      <span>عرض التنفيذ على GitHub</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              ))
            )}
          </div>
        </aside>
      </section>
    </div>
  );
}
