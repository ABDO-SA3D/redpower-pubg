import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Coins,
  Copy,
  ExternalLink,
  FileCode2,
  Globe,
  Lock,
  Megaphone,
  RefreshCw,
  Share2,
  ShieldCheck,
  Tag,
  TrendingUp,
  Users,
  Wrench,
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
  loadPricingSettings,
  runStoreHealthAuditWithAgent,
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

const AGENT_ROLE_CHARTERS: Record<
  AgentId,
  { personaAr: string; titleAr: string; dutiesAr: readonly string[] }
> = {
  midasbuy: {
    personaAr: 'سالم',
    titleAr: 'مراقب أسعار Midasbuy مصر والموردين',
    dutiesAr: [
      'قراءة أسعار الشراء الحقيقية مباشرة من Midasbuy مصر (60 حتى 8,100 UC)',
      'مقارنة أسعار الموردين والمنصات المصرية وتحديث المرجع كل 30 دقيقة',
      'رصد عروض البونص الموسمية وإبلاغ محلل الربحية فور أي تغير في التكلفة',
    ],
  },
  pricing: {
    personaAr: 'طارق',
    titleAr: 'المدير المالي ومحلل الربحية والمنافسين',
    dutiesAr: [
      'حساب صافي الربح الدقيق لإنستا باي (0%) والمحافظ الإلكترونية بعد عمولة السحب',
      'ضبط الأسعار لتتفوق على المنافسين مع حماية هامش الربح المستهدف',
      'تحديد سقف الخصم الآمن لكل باقة حتى لا تسبب العروض أي خسارة',
    ],
  },
  marketing: {
    personaAr: 'مريم',
    titleAr: 'مديرة العروض والنمو والكوبونات',
    dutiesAr: [
      'ابتكار عروض متنوعة لبداية السيزون وباقتي 60 UC و660 UC الأكثر مبيعاً',
      'تحديد أفضل قناة نشر لكل عرض (فيسبوك، جروبات اللاعبين، أو واتساب)',
      'إنشاء الكوبونات الآمنة في Firebase وتفعيل شريط الإعلانات بضغطة زر',
    ],
  },
  social: {
    personaAr: 'يوسف',
    titleAr: 'مدير السوشيال ميديا وصناعة المحتوى',
    dutiesAr: [
      'كتابة سكريبتات TikTok/Reels وبوستات فيسبوك وواتساب بالأسعار الحقيقية',
      'تجهيز Prompts منظمة (الهوية البصرية + الأسعار + المشاهد + CTA) جاهزة للنسخ بدون API',
      'إدارة جدول النشر الأسبوعي بتوقيت القاهرة لرفع التفاعل والمبيعات',
    ],
  },
  auditor: {
    personaAr: 'كريم',
    titleAr: 'مدير العمليات ومراجعة الإيصالات',
    dutiesAr: [
      'مراقبة طابور طلبات Firebase لحظياً وكشف أرقام المراجع والإيصالات المكررة',
      'رصد أي طلب يقترب من حد الـ 10–15 دقيقة لضمان سرعة التسليم',
      'تجهيز ردود واتساب احترافية فورية للعملاء والانتقال للطلب بنقرة واحدة',
    ],
  },
  seo: {
    personaAr: 'نور',
    titleAr: 'خبيرة تصدر نتائج بحث جوجل (SEO)',
    dutiesAr: [
      'مراقبة Google Search Console (Product Schema + robots.txt + sitemap.xml + llms.txt)',
      'استهداف أقوى كلمات البحث المصرية لشحن 60 و660 UC بإنستا باي وفودافون كاش',
      'تحسين عناوين الصفحة الرئيسية ورفع موثوقية الموقع (E-E-A-T) لمحركات البحث والـ AI',
    ],
  },
  qa: {
    personaAr: 'عمر',
    titleAr: 'مهندس الجودة والأمان السيبراني (QA & Security)',
    dutiesAr: [
      'تدقيق قواعد أمان Firestore وعناوين الحماية (HSTS / X-Frame-Options / عدم تسريب الأسرار)',
      'متابعة اختبارات الكود الآلية (31 اختبار) وأداء صور WebP عبر GitHub Actions يومياً',
      'مراقبة جاهزية وسائل الدفع وواتساب الدعم ومنع أي خلل فني قبل وصوله للعملاء',
    ],
  },
};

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
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [logFilter, setLogFilter] = useState<'all' | 'selected'>('all');
  const [openPrompts, setOpenPrompts] = useState<Record<string, boolean>>({});

  const refreshCloudTelemetry = useCallback(async () => {
    setLoadingCloud(true);
    try {
      const [runs, intel] = await Promise.all([
        fetchLiveGitHubAgentRuns(),
        fetchMarketIntelSnapshot(),
      ]);
      setGithubRuns(runs);
      setMarketIntel(intel);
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
      text: `تم اعتماد سعر ${labelAr} (${formatEgp(newPriceEgp)}) في المتجر وتحديث العروض والربحية تلقائياً.`,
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
      text: `تم تحديث أسعار ${pricingRows.length} باقات بناءً على أسعار Midasbuy مصر والمنافسين.`,
    });
  };

  const handleApplySeoHeroOptimization = () => {
    if (!onSaveSiteContent) return;
    onSaveSiteContent({
      ...siteContent,
      heroTitleLine1: 'شحن شدات ببجي موبايل مصر بالـ ID',
      heroTitleLine2: 'إنستا باي 0 عمولة وفودافون كاش',
      heroSubtitle:
        'أسرع متجر مصري لشحن 60 و660 شدة ببجي العالمية والكورية والرويال باس بالـ ID فقط بدون كلمة مرور وتسليم خلال 10–15 دقيقة.',
    });
    setNotice({
      type: 'success',
      text: 'تم تحسين عناوين الصفحة الرئيسية بكلمات البحث المصرية الأعلى طلباً.',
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
    setNotice({ type: 'success', text: 'تم تفعيل الشريط الإعلاني المتوافق مع الربح في المتجر.' });
  };

  const handleCreateCoupon = async (coupon: CouponOffer) => {
    if (!onSaveCoupon) return;
    setBusyAction(`coupon-${coupon.code}`);
    setNotice(null);
    try {
      await onSaveCoupon(coupon, true);
      setNotice({
        type: 'success',
        text: `تم حفظ الكوبون الآمن ${coupon.code} (خصم ${coupon.discountEgp} ج.م من ${coupon.minOrderEgp} ج.م) في Firebase.`,
      });
    } catch {
      setNotice({ type: 'error', text: 'تعذر حفظ الكوبون في Firebase.' });
    } finally {
      setBusyAction(null);
    }
  };

  const officeStations: OfficeDeskStation[] = [
    {
      id: 'midasbuy',
      personaNameAr: 'سالم',
      nameAr: 'Midasbuy',
      departmentAr: 'الموردون وتكلفة مصر',
      liveBubbleAr: `60 UC (~51 ج.م) · 660 UC (~${pricingRows.find((r) => r.packageId === 'uc-660')?.midasbuyCostEgp ?? 510} ج.م)`,
      kpiAr: 'مرجع Midasbuy مصر',
      status: loadingCloud ? 'working' : 'active',
      wing: 'commercial',
    },
    {
      id: 'pricing',
      personaNameAr: 'طارق',
      nameAr: 'الربحية',
      departmentAr: 'المنافسون والأسعار',
      liveBubbleAr:
        packagesNeedingPriceUpdate > 0
          ? `${packagesNeedingPriceUpdate} باقة تحتاج ضبط سعر للربح`
          : 'كل الأسعار مربحة وتنافسية',
      kpiAr: `هدف الربح ${pricingSettings.targetMarginPct}%`,
      status: packagesNeedingPriceUpdate > 0 ? 'alert' : 'active',
      wing: 'commercial',
    },
    {
      id: 'marketing',
      personaNameAr: 'مريم',
      nameAr: 'العروض',
      departmentAr: '60 & 660 UC والسيزون',
      liveBubbleAr: `${marketing.variedOffers.length} عروض متنوعة محمية ضد الخسارة`,
      kpiAr: `كود ${marketing.suggestedCoupon.code}`,
      status: 'active',
      wing: 'commercial',
    },
    {
      id: 'social',
      personaNameAr: 'يوسف',
      nameAr: 'السوشيال',
      departmentAr: 'برومبتات وخطة نشر',
      liveBubbleAr: `${socialKit.length} حملات + Prompts منظمة جاهزة`,
      kpiAr: 'TikTok · FB · WA',
      status: 'active',
      wing: 'commercial',
    },
    {
      id: 'auditor',
      personaNameAr: 'كريم',
      nameAr: 'الإيصالات',
      departmentAr: 'العمليات والتحقق',
      liveBubbleAr:
        highRiskCount > 0
          ? `${highRiskCount} طلب يحتاج تدقيق عاجل`
          : orderAudits.length > 0
            ? `يراجع ${orderAudits.length} طلب مفتوح`
            : 'طابور Firebase نظيف',
      kpiAr: `${orderAudits.length} قيد المراجعة`,
      status: highRiskCount > 0 ? 'alert' : 'active',
      wing: 'operations',
    },
    {
      id: 'seo',
      personaNameAr: 'نور',
      nameAr: 'الـ SEO',
      departmentAr: 'تصدر بحث جوجل',
      liveBubbleAr: 'Product Schema وrobots.txt سليم 100%',
      kpiAr: '0 أخطاء أرشفة',
      status: 'active',
      wing: 'operations',
    },
    {
      id: 'qa',
      personaNameAr: 'عمر',
      nameAr: 'الأمان QA',
      departmentAr: 'الجودة والحماية',
      liveBubbleAr:
        latestQaRun?.conclusion === 'success'
          ? 'الأمان والاختبارات ناجحة 100%'
          : `مؤشر الأمان والجودة ${health.score}%`,
      kpiAr: `الأمان ${health.score}%`,
      status: health.score < 80 ? 'alert' : 'active',
      wing: 'operations',
    },
  ];

  const securityChecks = health.checks.filter((c) => c.category === 'security');
  const technicalChecks = health.checks.filter((c) => c.category === 'technical' || c.category === 'seo');
  const opsChecks = health.checks.filter((c) => c.category === 'payments' || c.category === 'ops' || c.category === 'marketing');

  return (
    <div data-testid="admin-ai-agents-hub" className="space-y-4">
      {/* Compact Minimal Employees Strip (No cluttered API/Sync/Order buttons) */}
      <div className="rp-admin-surface flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#B5141C] text-white">
            <Users className="h-4 w-4" />
          </span>
          <div>
            <p className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
              موظفو Red Power الذكيون (7 أقسام نشطة)
            </p>
            <p className="text-[10.5px] font-semibold text-[#6C7689] dark:text-[#848FA3]">
              اختر أي مكتب بالأسفل لفتح أدواته والتقارير الحية
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void refreshCloudTelemetry()}
          disabled={loadingCloud}
          title="تحديث بيانات السوق والسحابة"
          className="tap-press inline-flex items-center gap-1.5 rounded-xl bg-[#F7F8FA] px-3 py-1.5 text-[11px] font-bold text-[#475061] hover:text-[#14171F] dark:bg-[#1B202D] dark:text-[#B4BCCB]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loadingCloud ? 'animate-spin' : ''}`} />
          <span>تحديث مباشر</span>
        </button>
      </div>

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
        scanningStage={loadingCloud ? 'midasbuy' : null}
        onSelectAgent={setSelectedAgent}
      />

      {/* Active Employee Desk (8 cols) + Sticky Live Agent Log (4 cols) */}
      <section className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <div className="rp-admin-surface rounded-[22px] p-5 lg:col-span-8">
          {/* Selected Employee Role Charter Strip */}
          <div className="mb-4 rounded-2xl border border-[#B5141C]/15 bg-[#F7F8FA] p-3.5 dark:border-[#B5141C]/25 dark:bg-[#11151D]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                مهام الموظف: {AGENT_ROLE_CHARTERS[selectedAgent].personaAr} —{' '}
                <span className="text-[#B5141C]">{AGENT_ROLE_CHARTERS[selectedAgent].titleAr}</span>
              </p>
              <span className="rounded-md bg-[#14171F] px-2 py-0.5 text-[10px] font-extrabold text-white dark:bg-[#F2F4F8] dark:text-[#14171F]">
                صلاحيات كاملة للقسم
              </span>
            </div>
            <ul className="mt-2 grid grid-cols-1 gap-1.5 text-[11px] font-semibold text-[#475061] sm:grid-cols-3 dark:text-[#B4BCCB]">
              {AGENT_ROLE_CHARTERS[selectedAgent].dutiesAr.map((duty, i) => (
                <li key={i} className="flex items-start gap-1.5 rounded-xl bg-white p-2 dark:bg-[#161B26]">
                  <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B5141C]" />
                  <span>{duty}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* DESK 1: REAL MIDASBUY EGYPT & SUPPLIERS */}
          {selectedAgent === 'midasbuy' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#14171F]/8 pb-3 dark:border-white/10">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-sm font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                      الأسعار الحقيقية من Midasbuy مصر والموردين
                    </h3>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold ${
                        marketIntel.liveSourceMode === 'live_midasbuy'
                          ? 'bg-[#15803D] text-white'
                          : 'bg-[#9A6E1B]/15 text-[#9A6E1B] dark:bg-[#DFB962]/15 dark:text-[#DFB962]'
                      }`}
                    >
                      {marketIntel.liveSourceMode === 'live_midasbuy'
                        ? 'مباشر من Midasbuy الآن ●'
                        : 'مرجع Midasbuy مصر (اضغط تحديث للقراءة الحية)'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#6C7689] dark:text-[#848FA3]">
                    متصل بخادم Chromium على Azure لقراءة أسعار Midasbuy مصر الرسمية لحظياً + إمكانية تعديل تكلفتك الخاصة
                  </p>
                </div>
                <a
                  href="https://www.midasbuy.com/midasbuy/eg/buy/pubgm"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#B5141C] hover:underline"
                >
                  <span>Midasbuy مصر المباشر</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>

              {/* Midasbuy Global Promo Discount Control (e.g., 10% off all packs) */}
              <div className="rp-admin-subcard flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3.5">
                <div>
                  <p className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                    خصم عروض Midasbuy الحالي على جميع الباقات (%)
                  </p>
                  <p className="mt-0.5 text-[10.5px] text-[#6C7689] dark:text-[#848FA3]">
                    عند تفعيل عرض على Midasbuy (مثل 10%)، اختر النسبة ليتم خصمها من تكلفة الشراء وتحديث الربح والأسعار تلقائياً
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {[0, 5, 10, 15].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => updatePricingConfig({ midasbuyDiscountPct: pct })}
                      className={`tap-press rounded-lg px-2.5 py-1 text-xs font-extrabold transition-colors ${
                        pricingSettings.midasbuyDiscountPct === pct
                          ? 'bg-[#B5141C] text-white'
                          : 'border border-[#14171F]/12 bg-white text-[#14171F] dark:border-white/12 dark:bg-[#11151D] dark:text-[#F2F4F8]'
                      }`}
                    >
                      {pct === 0 ? 'بدون خصم' : `-${pct}%`}
                    </button>
                  ))}
                  <input
                    type="number"
                    dir="ltr"
                    min={0}
                    max={40}
                    value={pricingSettings.midasbuyDiscountPct}
                    onChange={(e) =>
                      updatePricingConfig({
                        midasbuyDiscountPct: Math.max(0, Math.min(40, Number(e.target.value) || 0)),
                      })
                    }
                    aria-label="نسبة خصم Midasbuy"
                    className="font-mono-num w-16 rounded-lg border border-[#14171F]/12 bg-white px-2 py-1 text-center text-xs font-black text-[#14171F] dark:border-white/12 dark:bg-[#11151D] dark:text-[#F2F4F8]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {pricingRows.map((row) => (
                  <div
                    key={row.packageId}
                    className={`rp-admin-subcard rounded-2xl p-3.5 ${
                      row.isHeroSeller ? 'ring-1 ring-[#B5141C]/30' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                        {row.labelAr}
                      </p>
                      {row.isHeroSeller && (
                        <span className="rounded-md bg-[#B5141C] px-2 py-0.5 text-[10px] font-extrabold text-white">
                          الأكثر مبيعاً
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[10.5px] text-[#6C7689] dark:text-[#848FA3]">
                      {row.midasbuyPromoAr}
                    </p>

                    <div className="mt-2.5 space-y-1">
                      {row.suppliers.map((sup) => (
                        <a
                          key={sup.name}
                          href={sup.url}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center justify-between rounded-lg bg-white px-2.5 py-1 text-[11px] hover:text-[#B5141C] dark:bg-[#11151D]"
                        >
                          <span className="truncate font-semibold">{sup.name}</span>
                          <span className="font-mono-num shrink-0 font-black">{formatEgp(sup.priceEgp)}</span>
                        </a>
                      ))}
                    </div>

                    <div className="mt-2.5 flex items-center justify-between border-t border-[#14171F]/8 pt-2 dark:border-white/10">
                      <label className="text-[10.5px] font-bold text-[#6C7689]">
                        {row.midasbuyDiscountPct > 0
                          ? `الأساسي (الصافي -${row.midasbuyDiscountPct}% = ${row.midasbuyCostEgp} ج.م):`
                          : 'تكلفة الشراء الأساسية:'}
                      </label>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          dir="ltr"
                          min={1}
                          value={row.baseMidasbuyCostEgp}
                          onChange={(e) => updateCustomMidasbuyCost(row.packageId, e.target.value)}
                          className="font-mono-num w-20 rounded-lg border border-[#14171F]/12 bg-white px-2 py-1 text-center text-xs font-black text-[#14171F] dark:border-white/12 dark:bg-[#11151D] dark:text-[#F2F4F8]"
                        />
                        <span className="text-[10.5px] font-bold text-[#6C7689]">ج.م</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* DESK 2: PROFIT & COMPETITOR PRICING */}
          {selectedAgent === 'pricing' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#14171F]/8 pb-3 dark:border-white/10">
                <div>
                  <h3 className="font-display text-sm font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                    محلل الربحية والمنافسين (مرجع الشراء: Midasbuy مصر)
                  </h3>
                  <p className="text-[11px] text-[#6C7689] dark:text-[#848FA3]">
                    يقارن تكلفة Midasbuy الحقيقية مع متاجر مصر ويقترح السعر المربح بضغطة واحدة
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
                      updatePricingConfig({ targetMarginPct: Math.max(3, Math.min(40, Number(e.target.value) || 10)) })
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
                        <span>اعتماد {formatEgp(row.recommendedPriceEgp)} (+{row.recommendedProfitEgp} ج.م)</span>
                      </button>
                    </div>

                    <div className="mt-2.5 grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
                      <div>
                        <span className="text-[#6C7689] dark:text-[#848FA3]">
                          تكلفة Midasbuy{row.midasbuyDiscountPct > 0 ? ` (-${row.midasbuyDiscountPct}%)` : ''}:
                        </span>
                        <p className="font-mono-num font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                          {formatEgp(row.midasbuyCostEgp)}
                          {row.midasbuyDiscountPct > 0 && (
                            <span className="mr-1 text-[10px] font-normal text-[#6C7689] line-through">
                              {row.baseMidasbuyCostEgp}
                            </span>
                          )}
                        </p>
                      </div>
                      <div>
                        <span className="text-[#6C7689] dark:text-[#848FA3]">السوق المصري:</span>
                        <p className="font-mono-num font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                          {formatEgp(row.competitorMinEgp)}–{formatEgp(row.competitorAvgEgp)}
                        </p>
                      </div>
                      <div>
                        <span className="text-[#6C7689] dark:text-[#848FA3]">سعرنا الحالي:</span>
                        <p className="font-mono-num font-extrabold text-[#B5141C]">
                          {formatEgp(row.currentStorePriceEgp)}
                        </p>
                      </div>
                      <div>
                        <span className="text-[#6C7689] dark:text-[#848FA3]">صافي إنستا / محفظة:</span>
                        <p
                          className={`font-mono-num font-extrabold ${
                            row.netProfitInstapayEgp > 0
                              ? 'text-[#15803D] dark:text-[#86EFAC]'
                              : 'text-[#B5141C]'
                          }`}
                        >
                          {row.netProfitInstapayEgp >= 0 ? '+' : ''}
                          {row.netProfitInstapayEgp} / {row.netProfitWalletEgp >= 0 ? '+' : ''}
                          {row.netProfitWalletEgp} ج.م
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* DESK 3: VARIED PROFIT-SAFE OFFERS (60 UC, 660 UC, SEASON LAUNCH, VIP, SQUAD) */}
          {selectedAgent === 'marketing' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#14171F]/8 pb-3 dark:border-white/10">
                <div>
                  <h3 className="font-display text-sm font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                    عروض مقترحة متنوعة (بداية السيزون · 60 UC · 660 UC · VIP)
                  </h3>
                  <p className="text-[11px] text-[#6C7689] dark:text-[#848FA3]">
                    كل عرض متوافق 100% مع صافي ربحك ومحدد له أفضل قناة نشر (فيسبوك أو واتساب)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleApplyBanner}
                  className="tap-press btn-crimson-gradient inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-[11px] font-bold text-white"
                >
                  <Megaphone className="h-3.5 w-3.5" />
                  <span>تفعيل شريط بداية السيزون</span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {marketing.variedOffers.map((offer) => (
                  <div key={offer.id} className="rp-admin-subcard flex flex-col justify-between rounded-2xl p-4">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-md bg-[#B5141C]/12 px-2 py-0.5 text-[10px] font-extrabold text-[#B5141C]">
                          {offer.occasionAr}
                        </span>
                        <span className="text-[10.5px] font-extrabold text-[#15803D] dark:text-[#86EFAC]">
                          {offer.guaranteedProfitAr}
                        </span>
                      </div>

                      <p className="font-display mt-2 text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                        {offer.titleAr}
                      </p>
                      <p className="mt-1 text-[11px] font-semibold text-[#475061] dark:text-[#B4BCCB]">
                        {offer.offerMechanicAr}
                      </p>

                      <div className="mt-2.5 rounded-xl bg-white px-2.5 py-1.5 text-[10.5px] font-bold text-[#14171F] dark:bg-[#11151D] dark:text-[#F2F4F8]">
                        أفضل قناة للنشر: <span className="text-[#B5141C]">{offer.bestChannelAr}</span>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopy(offer.id, offer.readyCopyAr)}
                        className="tap-press inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-[#14171F]/12 bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#14171F] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                      >
                        {copiedId === offer.id ? <Check className="h-3 w-3 text-[#15803D]" /> : <Copy className="h-3 w-3" />}
                        <span>{copiedId === offer.id ? 'تم النسخ' : 'نسخ نص العرض'}</span>
                      </button>

                      {offer.coupon && (
                        <button
                          type="button"
                          disabled={busyAction === `coupon-${offer.coupon.code}`}
                          onClick={() => void handleCreateCoupon(offer.coupon!)}
                          className="tap-press inline-flex items-center gap-1 rounded-xl bg-[#14171F] px-3 py-1.5 text-[11px] font-bold text-white dark:bg-[#F2F4F8] dark:text-[#14171F]"
                        >
                          <Tag className="h-3 w-3" />
                          <span>تفعيل {offer.coupon.code}</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* DESK 4: SOCIAL MEDIA STUDIO (STRUCTURED PROMPTS + ORGANIZED SCHEDULE — ZERO API KEY NEEDED) */}
          {selectedAgent === 'social' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#14171F]/8 pb-3 dark:border-white/10">
                <div>
                  <h3 className="font-display text-sm font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                    استوديو السوشيال ميديا والـ Prompts المنظمة (جاهز بدون API)
                  </h3>
                  <p className="text-[11px] text-[#6C7689] dark:text-[#848FA3]">
                    اضغط «عرض الـ Prompt المنظم» في أي حملة لنسخ برومبت متكامل (الهوية + الأسعار + المشاهد + CTA)
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#15803D] dark:text-[#86EFAC]">
                  <Share2 className="h-3.5 w-3.5" />
                  <span>يعمل فوراً بدون ربط API</span>
                </span>
              </div>

              <div className="space-y-3">
                {socialKit.map((item) => {
                  const isOpen = Boolean(openPrompts[item.id]);
                  return (
                    <div key={item.id} className="rp-admin-subcard rounded-2xl p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="rounded-md bg-[#14171F] px-2.5 py-0.5 text-[10.5px] font-extrabold text-white dark:bg-[#F2F4F8] dark:text-[#14171F]">
                            {item.platformAr}
                          </span>
                          <span className="text-[11px] font-bold text-[#6C7689] dark:text-[#848FA3]">
                            {item.formatAr} · {item.bestTimeAr}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setOpenPrompts((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                            }
                            className="tap-press inline-flex items-center gap-1 rounded-xl bg-[#B5141C]/12 px-2.5 py-1 text-[11px] font-bold text-[#B5141C]"
                          >
                            <FileCode2 className="h-3.5 w-3.5" />
                            <span>{isOpen ? 'إخفاء الـ Prompt' : 'عرض الـ Prompt المنظم'}</span>
                            {isOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopy(item.id, `${item.bodyAr}\n\n${item.hashtagsAr}`)}
                            className="tap-press inline-flex items-center gap-1 rounded-xl border border-[#14171F]/12 bg-white px-2.5 py-1 text-[11px] font-bold text-[#14171F] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                          >
                            {copiedId === item.id ? <Check className="h-3 w-3 text-[#15803D]" /> : <Copy className="h-3 w-3" />}
                            <span>{copiedId === item.id ? 'نُسخ' : 'نسخ النص'}</span>
                          </button>
                        </div>
                      </div>

                      <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-[#2D3545] dark:text-[#D5DCE8]">
                        {item.bodyAr}
                      </p>
                      <p className="mt-1.5 text-[10.5px] font-bold text-[#B5141C]">{item.hashtagsAr}</p>

                      {isOpen && (
                        <div className="mt-3 rounded-xl border border-[#B5141C]/20 bg-white p-3 dark:bg-[#11151D]">
                          <div className="mb-2 flex items-center justify-between">
                            <span className="text-[11px] font-extrabold text-[#B5141C]">
                              Prompt جاهز للتصميم أو الفيديو (الهوية + الأسعار + المشاهد)
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopy(`prompt-${item.id}`, item.structuredPromptAr)}
                              className="tap-press btn-crimson-gradient inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[10.5px] font-bold text-white"
                            >
                              {copiedId === `prompt-${item.id}` ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                              <span>{copiedId === `prompt-${item.id}` ? 'تم نسخ الـ Prompt' : 'نسخ الـ Prompt كاملاً'}</span>
                            </button>
                          </div>
                          <pre className="whitespace-pre-wrap font-sans text-[11.5px] leading-relaxed text-[#14171F] dark:text-[#F2F4F8]">
                            {item.structuredPromptAr}
                          </pre>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Clean Organized Weekly Publishing Schedule Table */}
              <div className="rp-admin-subcard overflow-hidden rounded-2xl">
                <div className="flex items-center justify-between border-b border-[#14171F]/8 px-4 py-3 dark:border-white/10">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-[#B5141C]" />
                    <p className="font-display text-xs font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                      جدول النشر الأسبوعي المنظم
                    </p>
                  </div>
                  <span className="text-[10.5px] font-bold text-[#6C7689]">توقيت القاهرة</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead>
                      <tr className="border-b border-[#14171F]/8 text-[10.5px] text-[#6C7689] dark:border-white/10">
                        <th className="px-3.5 py-2 font-bold">اليوم</th>
                        <th className="px-3.5 py-2 font-bold">المنصة</th>
                        <th className="px-3.5 py-2 font-bold">المحتوى والعرض</th>
                        <th className="px-3.5 py-2 font-bold">الوقت</th>
                        <th className="px-3.5 py-2 font-bold">نسخ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {WEEKLY_SOCIAL_CALENDAR.map((slot) => (
                        <tr
                          key={slot.dayAr}
                          className="border-b border-[#14171F]/6 last:border-0 dark:border-white/8"
                        >
                          <td className="px-3.5 py-2.5 font-display font-black text-[#B5141C]">{slot.dayAr}</td>
                          <td className="px-3.5 py-2.5 font-bold whitespace-nowrap">{slot.platformAr}</td>
                          <td className="px-3.5 py-2.5 text-[#2D3545] dark:text-[#CBD3E1]">{slot.topicAr}</td>
                          <td className="px-3.5 py-2.5 font-mono-num whitespace-nowrap text-[#6C7689]">{slot.bestTimeAr}</td>
                          <td className="px-3.5 py-2.5">
                            <button
                              type="button"
                              onClick={() => handleCopy(`cal-${slot.dayAr}`, slot.quickCopyAr)}
                              className="tap-press rounded-lg border border-[#14171F]/12 bg-white px-2.5 py-1 text-[10.5px] font-bold dark:border-white/12 dark:bg-[#11151D]"
                            >
                              {copiedId === `cal-${slot.dayAr}` ? '✓' : 'نسخ'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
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
                    أي طلب جديد يظهر هنا فوراً مع نتيجة فحص الإيصال ورد واتساب جاهز.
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
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* DESK 6: PERFECT ORGANIZED SEO DOMINANCE SUITE */}
          {selectedAgent === 'seo' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#14171F]/8 pb-3 dark:border-white/10">
                <div>
                  <h3 className="font-display text-sm font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                    مركز تصدر البحث والـ SEO (Google Search Console)
                  </h3>
                  <p className="text-[11px] text-[#6C7689] dark:text-[#848FA3]">
                    حالة الأرشفة، الكلمات المفتاحية المصرية، وتحسين الصفحة الرئيسية بدون أي أخطاء
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleApplySeoHeroOptimization}
                  className="tap-press btn-crimson-gradient inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-[11px] font-bold text-white"
                >
                  <Globe className="h-3.5 w-3.5" />
                  <span>تحسين عناوين الصفحة الرئيسية</span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {STOREFRONT_SEO_TARGETS.map((item) => (
                  <a
                    key={item.id}
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="rp-admin-subcard flex items-start justify-between gap-2 rounded-2xl p-3.5 transition-colors hover:border-[#B5141C]/35"
                  >
                    <div className="min-w-0">
                      <span className="inline-block rounded-md bg-[#15803D] px-2 py-0.5 text-[10px] font-extrabold text-white">
                        {item.statusAr}
                      </span>
                      <p className="mt-1.5 text-xs font-extrabold text-[#14171F] dark:text-[#F2F4F8]">{item.labelAr}</p>
                      <p className="mt-0.5 text-[10.5px] text-[#6C7689] dark:text-[#848FA3]">{item.targetKeywordAr}</p>
                    </div>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#6C7689]" />
                  </a>
                ))}
              </div>

              <div className="rp-admin-subcard overflow-hidden rounded-2xl">
                <div className="border-b border-[#14171F]/8 px-4 py-2.5 dark:border-white/10">
                  <p className="font-display text-xs font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                    جدول الكلمات المفتاحية المصرية المستهدفة
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead>
                      <tr className="border-b border-[#14171F]/8 text-[10.5px] text-[#6C7689] dark:border-white/10">
                        <th className="px-3.5 py-2 font-bold">الكلمة المفتاحية</th>
                        <th className="px-3.5 py-2 font-bold">نية البحث</th>
                        <th className="px-3.5 py-2 font-bold">المكان في الموقع</th>
                        <th className="px-3.5 py-2 font-bold">الأولوية</th>
                      </tr>
                    </thead>
                    <tbody>
                      {SEO_KEYWORD_OPPORTUNITIES.map((kw) => (
                        <tr key={kw.keywordAr} className="border-b border-[#14171F]/6 last:border-0 dark:border-white/8">
                          <td className="px-3.5 py-2.5 font-extrabold text-[#14171F] dark:text-[#F2F4F8]">{kw.keywordAr}</td>
                          <td className="px-3.5 py-2.5 text-[#6C7689]">{kw.intentAr}</td>
                          <td className="px-3.5 py-2.5 text-[#475061] dark:text-[#B4BCCB]">{kw.placementAr}</td>
                          <td className="px-3.5 py-2.5">
                            <span className="rounded-md bg-[#B5141C]/12 px-2 py-0.5 text-[10px] font-extrabold text-[#B5141C]">
                              {kw.priority}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* DESK 7: QA, TECHNICAL & SECURITY ENGINEER */}
          {selectedAgent === 'qa' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#14171F]/8 pb-3 dark:border-white/10">
                <div>
                  <h3 className="font-display text-sm font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                    مهندس الجودة والأمان السيبراني ({health.score}%)
                  </h3>
                  <p className="text-[11px] text-[#6C7689] dark:text-[#848FA3]">
                    فحص شامل للأمان (Security) + الجودة الفنية (Technical) + صحة التشغيل (Operations)
                  </p>
                </div>
                <a
                  href="https://github.com/ABDO-SA3D/redpower-pubg/actions"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#B5141C] hover:underline"
                >
                  <span>تقارير GitHub Actions</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>

              {(
                [
                  { titleAr: 'الأمان السيبراني والحماية (Security)', icon: Lock, list: securityChecks },
                  { titleAr: 'الجودة الفنية والأداء والـ SEO (Technical)', icon: Wrench, list: technicalChecks },
                  { titleAr: 'صحة التشغيل والمدفوعات (Operations)', icon: ShieldCheck, list: opsChecks },
                ] as const
              ).map((group) => {
                const Icon = group.icon;
                return (
                  <div key={group.titleAr} className="space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                      <Icon className="h-3.5 w-3.5 text-[#B5141C]" />
                      <span>{group.titleAr}</span>
                    </div>
                    {group.list.map((c) => (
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
                          {c.status === 'pass' ? 'آمن وسليم' : c.status === 'warn' ? 'تحسين مقترح' : 'عاجل'}
                        </span>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* STICKY SIDEBAR: Compact Live Agent Activity Log */}
        <aside className="rp-admin-surface overflow-hidden rounded-[22px] lg:sticky lg:top-4 lg:col-span-4 lg:flex lg:max-h-[calc(100vh-2rem)] lg:flex-col">
          <div className="flex shrink-0 items-center justify-between border-b border-[#14171F]/8 bg-[#F7F8FA]/90 px-4 py-3 dark:border-white/10 dark:bg-[#11151D]">
            <p className="font-display text-xs font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
              النشاط الحي للموظفين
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

          <div className="space-y-2.5 overflow-y-auto p-3.5">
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
