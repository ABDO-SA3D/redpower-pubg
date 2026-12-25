import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Crown,
  ExternalLink,
  FileCode2,
  Gamepad2,
  Globe,
  Lock,
  Megaphone,
  Palette,
  Plus,
  RefreshCw,
  Share2,
  ShieldCheck,
  Sparkles,
  Tag,
  Wrench,
  X,
} from 'lucide-react';
import {
  CORE_AGENT_DEFINITIONS,
  DEFAULT_MARKET_INTEL,
  EGYPT_EXPANSION_BLUEPRINTS,
  PUBG_OFFICIAL_NEWS_SOURCES,
  SEASON_DESIGN_THEMES,
  SEO_KEYWORD_OPPORTUNITIES,
  STOREFRONT_SEO_TARGETS,
  analyzeCompetitivePricing,
  auditOrdersWithAgent,
  buildAgentCollaborationHandoffs,
  buildCeoExecutiveReport,
  buildLiveAgentActivityFeed,
  buildMarketPriceAlerts,
  buildWeeklySocialCalendar,
  fetchLiveGitHubAgentRuns,
  fetchMarketIntelSnapshot,
  formatEgpExact,
  generateMarketingPlanWithAgent,
  generateSocialCampaignKit,
  loadAgentWorkspaceExtras,
  loadCustomAgents,
  loadCustomCompetitors,
  loadLastPriceBaseline,
  loadPricingSettings,
  mergeAllCompetitors,
  runStoreHealthAuditWithAgent,
  saveAgentWorkspaceExtras,
  saveCustomAgents,
  saveCustomCompetitors,
  saveLastPriceBaseline,
  savePricingSettings,
  scanCompetitorUrlsViaServer,
  type AgentId,
  type AgentSkillItem,
  type AgentToolLink,
  type CeoTaskItem,
  type CompetitorStoreListing,
  type CoreAgentId,
  type CustomHiredAgent,
  type EgyptExpansionBlueprint,
  type GitHubWorkflowRunInfo,
  type MarketIntelSnapshot,
  type PersistedAgentExtras,
  type PreviousPriceBaseline,
  type PricingStrategySettings,
} from '../services/aiAgentsService';
import { AdminAiOfficeCanvas, type OfficeDeskStation } from './AdminAiOfficeCanvas';
import { AdminAgentDetailPage } from './AdminAgentDetailPage';
import { AdminAiAlertsLogsSidebar } from './AdminAiAlertsLogsSidebar';
import { AdminCompetitorsIntelPanel } from './AdminCompetitorsIntelPanel';
import {
  PUBG_FROST_MODE_ASSET,
  PUBG_GLOBAL_CLASSIC_ASSET,
  PUBG_HERO_ERANGEL_ASSET,
  PUBG_KR_MYTHIC_ASSET,
  PUBG_OFFICIAL_PHARAOH_ASSET,
  RED_POWER_LOGO_ASSET,
  UC_1800_ASSET,
  UC_300_ASSET,
  UC_3850_ASSET,
  UC_600_ASSET,
  UC_60_ASSET,
  UC_8100_ASSET,
  formatEgp,
  formatUc,
  type CouponOffer,
  type CustomerReview,
  type SiteContentConfig,
  type StoreOrder,
  type StoreSettings,
} from '../utils/storeData';

const UC_PACK_IMAGES: Readonly<Record<string, string>> = {
  'uc-60': UC_60_ASSET,
  'uc-325': UC_300_ASSET,
  'uc-660': UC_600_ASSET,
  'uc-1800': UC_1800_ASSET,
  'uc-3850': UC_3850_ASSET,
  'uc-8100': UC_8100_ASSET,
};

const THEME_PREVIEW_IMAGES: readonly string[] = [
  PUBG_HERO_ERANGEL_ASSET,
  PUBG_FROST_MODE_ASSET,
  PUBG_OFFICIAL_PHARAOH_ASSET,
];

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
  // null = HQ Visual Floor Overview | AgentId = Dedicated Single-Agent Workspace Page
  const [activeAgentId, setActiveAgentId] = useState<AgentId | null>(null);
  const [githubRuns, setGithubRuns] = useState<GitHubWorkflowRunInfo[]>([]);
  const [marketIntel, setMarketIntel] = useState<MarketIntelSnapshot>(DEFAULT_MARKET_INTEL);
  const [pricingSettings, setPricingSettings] = useState<PricingStrategySettings>(() =>
    loadPricingSettings(),
  );
  const [customAgents, setCustomAgents] = useState<CustomHiredAgent[]>(() => loadCustomAgents());
  const [customCompetitors, setCustomCompetitors] = useState<CompetitorStoreListing[]>(() =>
    loadCustomCompetitors(),
  );
  const [previousBaseline, setPreviousBaseline] = useState<PreviousPriceBaseline | null>(() =>
    loadLastPriceBaseline(),
  );
  const [extras, setExtras] = useState<PersistedAgentExtras>(() => loadAgentWorkspaceExtras());
  const [scanningUrls, setScanningUrls] = useState<string[]>([]);
  const [dismissedAlertIds, setDismissedAlertIds] = useState<string[]>([]);
  const lastLiveScanAtRef = useRef<number>(0);

  const [loadingCloud, setLoadingCloud] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [openPrompts, setOpenPrompts] = useState<Record<string, boolean>>({});

  // Hire New Game / Subscription Agent Modal
  const [showHireModal, setShowHireModal] = useState(false);
  const [customRoleDraft, setCustomRoleDraft] = useState('');
  const [customProductDraft, setCustomProductDraft] = useState('');
  const [customCostDraft, setCustomCostDraft] = useState('200');
  const [customPriceDraft, setCustomPriceDraft] = useState('240');

  // CEO Quick Task Dispatcher state
  const [ceoTaskAgent, setCeoTaskAgent] = useState<AgentId>('pricing');
  const [ceoTaskText, setCeoTaskText] = useState('');

  const refreshCloudTelemetry = useCallback(async (forceLive = false) => {
    setLoadingCloud(true);
    try {
      const [runs, intel] = await Promise.all([
        fetchLiveGitHubAgentRuns(),
        fetchMarketIntelSnapshot(forceLive),
      ]);
      lastLiveScanAtRef.current = Date.now();
      setGithubRuns(runs);
      setMarketIntel(intel);

      // Persist baseline for visit-to-visit price change detection once we have fresh Midasbuy prices
      const freshCosts: Record<string, number> = {};
      for (const t of intel.tiers) {
        if (t.midasbuyEgCostEgp > 0) freshCosts[t.packageId] = t.midasbuyEgCostEgp;
      }
      const detectedDisc = intel.midasbuyOfficial?.detectedGlobalDiscountPct ?? 0;
      const existingSavedBaseline = loadLastPriceBaseline();
      if (!existingSavedBaseline && Object.keys(freshCosts).length > 0) {
        const initBase: PreviousPriceBaseline = {
          savedAt: new Date().toISOString(),
          midasbuyCostsByPack: freshCosts,
          detectedDiscountPct: detectedDisc,
        };
        setPreviousBaseline(initBase);
        saveLastPriceBaseline(initBase);
      } else if (forceLive && Object.keys(freshCosts).length > 0) {
        // Save updated baseline so future visits detect deltas from this fresh scan
        saveLastPriceBaseline({
          savedAt: new Date().toISOString(),
          midasbuyCostsByPack: freshCosts,
          detectedDiscountPct: detectedDisc,
        });
      }

      // Auto-notify when a live Midasbuy promo or price hike is detected on scan
      if (detectedDisc >= 1) {
        setNotice({
          type: 'success',
          text: `تم رصد وتطبيق خصم Midasbuy مصر التلقائي (-${detectedDisc}%) أوتوماتيك على كل الأسعار والأرباح!`,
        });
      } else if (intel.midasbuyOfficial?.priceChangeStatus === 'price_increased') {
        setNotice({
          type: 'error',
          text: 'تنبيه فوري: رُصد ارتفاع في أسعار Midasbuy مصر اليوم — راجع هامش الربح لمنع أي خسارة.',
        });
      }
    } finally {
      setLoadingCloud(false);
    }
  }, []);

  // Automatic live scan when opening the AI OS
  useEffect(() => {
    void refreshCloudTelemetry(false);
  }, [refreshCloudTelemetry]);

  // Automatic re-check whenever user navigates into Midasbuy or Pricing (if last scan > 90s ago)
  useEffect(() => {
    if (activeAgentId === 'midasbuy' || activeAgentId === 'pricing') {
      if (Date.now() - lastLiveScanAtRef.current > 90_000) {
        void refreshCloudTelemetry(false);
      }
    }
  }, [activeAgentId, refreshCloudTelemetry]);

  const updateExtras = (updater: (prev: PersistedAgentExtras) => PersistedAgentExtras) => {
    setExtras((prev) => {
      const next = updater(prev);
      saveAgentWorkspaceExtras(next);
      return next;
    });
  };

  const allCompetitors = useMemo(
    () => mergeAllCompetitors(marketIntel.competitors, customCompetitors),
    [marketIntel.competitors, customCompetitors],
  );

  const pricingRows = useMemo(
    () =>
      analyzeCompetitivePricing(
        marketIntel,
        siteContent,
        pricingSettings,
        allCompetitors,
        previousBaseline,
      ),
    [marketIntel, siteContent, pricingSettings, allCompetitors, previousBaseline],
  );

  const marketAlerts = useMemo(
    () =>
      buildMarketPriceAlerts({
        marketIntel,
        pricingRows,
        settings: pricingSettings,
        allCompetitors,
      }),
    [marketIntel, pricingRows, pricingSettings, allCompetitors],
  );
  const visibleAlerts = useMemo(
    () => marketAlerts.filter((a) => !dismissedAlertIds.includes(a.id)),
    [marketAlerts, dismissedAlertIds],
  );

  const handleScanCompetitorUrls = useCallback(async (urls: readonly string[]) => {
    const targetUrls = urls.filter(Boolean).slice(0, 10);
    if (targetUrls.length === 0) return;
    setScanningUrls((prev) => Array.from(new Set([...prev, ...targetUrls])));
    try {
      const results = await scanCompetitorUrlsViaServer(targetUrls);
      if (results.length === 0) {
        setNotice({
          type: 'error',
          text: 'تعذر الاتصال بخادم الفحص الحي للمنافسين الآن — يمكنك تعديل الأسعار يدوياً مباشرة.',
        });
        return;
      }

      let liveParsedTotal = 0;
      setCustomCompetitors((prev) => {
        const merged = mergeAllCompetitors(marketIntel.competitors, prev);
        const byUrl = new Map(results.map((r) => [r.url, r]));
        const nextCustom = [...prev];

        for (const item of merged) {
          const scan = byUrl.get(item.url);
          if (!scan) continue;
          if (scan.parsedCount > 0) liveParsedTotal += 1;
          const updated: CompetitorStoreListing = {
            ...item,
            nameAr: item.isCustom && scan.title ? scan.title.slice(0, 42) : item.nameAr,
            prices: { ...item.prices, ...scan.prices },
            httpStatus: scan.httpStatus,
            reachable: scan.reachable,
            scanStatus:
              scan.parsedCount > 0
                ? 'live_parsed'
                : scan.reachable
                  ? 'reachable_benchmark'
                  : item.scanStatus ?? 'manual',
            lastCheckedAt: scan.checkedAt,
          };
          const existingIdx = nextCustom.findIndex((c) => c.id === item.id || c.url === item.url);
          if (existingIdx >= 0) nextCustom[existingIdx] = updated;
          else nextCustom.push(updated);
        }

        saveCustomCompetitors(nextCustom);
        return nextCustom;
      });

      setNotice({
        type: 'success',
        text:
          liveParsedTotal > 0
            ? `تم فحص ${results.length} موقع منافس وسحب أسعار حية من ${liveParsedTotal} موقع تلقائياً!`
            : `تم فحص اتصال ${results.length} موقع (المتاجر المحمية تعرض أسعارها عبر JS — تقدر تحديث سعرها يدوياً في الخانة).`,
      });
    } finally {
      setScanningUrls((prev) => prev.filter((u) => !targetUrls.includes(u)));
    }
  }, [marketIntel.competitors]);

  const handleAddCompetitors = (items: readonly CompetitorStoreListing[], autoScan: boolean) => {
    const next = [...customCompetitors];
    for (const item of items) {
      if (!next.some((c) => c.url === item.url)) {
        next.push(item);
      }
    }
    setCustomCompetitors(next);
    saveCustomCompetitors(next);
    setNotice({
      type: 'success',
      text: `تمت إضافة ${items.length} موقع منافس إلى رادار الأسعار (الإجمالي الآن ${mergeAllCompetitors(marketIntel.competitors, next).length} منافس).`,
    });
    if (autoScan && items.length > 0) {
      void handleScanCompetitorUrls(items.slice(0, 8).map((i) => i.url));
    }
  };

  const handleUpdateCompetitorPrice = (
    competitorId: string,
    packageId: string,
    priceEgp: number | null,
  ) => {
    const target = allCompetitors.find((c) => c.id === competitorId);
    if (!target) return;
    const nextPrices = { ...target.prices };
    if (priceEgp && priceEgp > 0) nextPrices[packageId] = priceEgp;
    else delete nextPrices[packageId];

    const updated: CompetitorStoreListing = {
      ...target,
      prices: nextPrices,
      scanStatus: 'manual',
      lastCheckedAt: new Date().toISOString(),
    };
    const existingIdx = customCompetitors.findIndex((c) => c.id === competitorId || c.url === target.url);
    const nextCustom = [...customCompetitors];
    if (existingIdx >= 0) nextCustom[existingIdx] = updated;
    else nextCustom.push(updated);
    setCustomCompetitors(nextCustom);
    saveCustomCompetitors(nextCustom);
  };

  const handleDeleteCompetitor = (competitorId: string) => {
    const next = customCompetitors.filter((c) => c.id !== competitorId);
    setCustomCompetitors(next);
    saveCustomCompetitors(next);
  };
  const orderAudits = useMemo(() => auditOrdersWithAgent(orders), [orders]);
  const marketing = useMemo(
    () => generateMarketingPlanWithAgent(orders, coupons, reviews, pricingRows),
    [orders, coupons, reviews, pricingRows],
  );
  const socialKit = useMemo(
    () => generateSocialCampaignKit(marketing, pricingRows),
    [marketing, pricingRows],
  );
  const weeklyCalendar = useMemo(
    () => buildWeeklySocialCalendar(pricingRows),
    [pricingRows],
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
  const ceoReport = useMemo(
    () =>
      buildCeoExecutiveReport({
        orders,
        pricingRows,
        storeSettings,
        coupons,
        customAgentsCount: customAgents.length,
      }),
    [orders, pricingRows, storeSettings, coupons, customAgents.length],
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

  const highRiskCount = orderAudits.filter((a) => a.riskLevel === 'high').length;
  const packagesNeedingPriceUpdate = pricingRows.filter((r) => r.positionStatus !== 'optimal').length;
  const latestQaRun = githubRuns.find((r) => r.name.toLowerCase().includes('qa'));

  const updatePricingConfig = (patch: Partial<PricingStrategySettings>) => {
    const next = { ...pricingSettings, ...patch };
    setPricingSettings(next);
    savePricingSettings(next);
  };

  const handleApplyRecommendedPrice = (packageId: string, newPriceEgp: number, labelAr: string) => {
    if (!onSaveSiteContent) return;
    const prevOverride = siteContent.packageOverrides?.[packageId] ?? {};
    onSaveSiteContent({
      ...siteContent,
      packageOverrides: {
        ...siteContent.packageOverrides,
        [packageId]: { ...prevOverride, priceEgp: newPriceEgp },
      },
    });
    setNotice({
      type: 'success',
      text: `تم اعتماد سعر ${labelAr} (${formatEgp(newPriceEgp)}) في المتجر مباشرة.`,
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
    onSaveSiteContent({ ...siteContent, packageOverrides: nextOverrides });
    setNotice({
      type: 'success',
      text: `تم تحديث أسعار ${pricingRows.length} باقات بالأسعار التنافسية المربحة فوراً.`,
    });
  };

  const handleApplySeasonTheme = (headlineAr: string, sublineAr: string, themeNameAr: string) => {
    if (!onSaveSiteContent) return;
    onSaveSiteContent({
      ...siteContent,
      heroTitleLine1: headlineAr.slice(0, 80),
      heroSubtitle: sublineAr.slice(0, 240),
      announcementEnabled: true,
      announcementText: `🔥 ${headlineAr} | ${sublineAr}`.slice(0, 160),
    });
    setNotice({
      type: 'success',
      text: `تم تطبيق ثيم «${themeNameAr}» على عناوين المتجر والشريط الإعلاني فوراً.`,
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

  const handleHireFromBlueprint = (bp: EgyptExpansionBlueprint) => {
    const newAgent: CustomHiredAgent = {
      id: `custom-${bp.id}-${Date.now().toString(36)}`,
      roleTitleAr: bp.roleTitleAr,
      departmentAr: bp.departmentAr,
      categoryAr: bp.categoryAr,
      targetProductAr: bp.targetProductAr,
      avgCostEgp: bp.avgCostEgp,
      targetPriceEgp: bp.targetPriceEgp,
      notesAr: bp.notesAr,
      createdAt: new Date().toISOString(),
    };
    const next = [...customAgents, newAgent];
    setCustomAgents(next);
    saveCustomAgents(next);
    setShowHireModal(false);
    setActiveAgentId(newAgent.id);
    setNotice({ type: 'success', text: `تم تعيين «${newAgent.roleTitleAr}» وإضافة مكتبه في مقر الشركة!` });
  };

  const handleHireCustomAgent = () => {
    const title = customRoleDraft.trim();
    const product = customProductDraft.trim();
    if (!title || !product) return;
    const cost = Math.max(10, Number(customCostDraft) || 200);
    const price = Math.max(cost + 10, Number(customPriceDraft) || cost + 40);
    const newAgent: CustomHiredAgent = {
      id: `custom-agent-${Date.now().toString(36)}`,
      roleTitleAr: title,
      departmentAr: 'قسم ألعاب واشتراكات مصر',
      categoryAr: 'توسع مخصص',
      targetProductAr: product,
      avgCostEgp: cost,
      targetPriceEgp: price,
      notesAr: `إدارة التسعير والعروض والمحتوى لقسم ${product} بوسائل الدفع المصرية (إنستا باي والمحافظ).`,
      createdAt: new Date().toISOString(),
    };
    const next = [...customAgents, newAgent];
    setCustomAgents(next);
    saveCustomAgents(next);
    setCustomRoleDraft('');
    setCustomProductDraft('');
    setShowHireModal(false);
    setActiveAgentId(newAgent.id);
    setNotice({ type: 'success', text: `تم تعيين «${newAgent.roleTitleAr}» بنجاح!` });
  };

  const handleDeleteCustomAgent = (id: `custom-${string}`) => {
    const next = customAgents.filter((a) => a.id !== id);
    setCustomAgents(next);
    saveCustomAgents(next);
    setActiveAgentId(null);
    setNotice({ type: 'success', text: 'تم إزالة الموظف المخصص من الهيكل التنظيمي.' });
  };

  const handleAddTaskForAgent = (
    agentId: AgentId,
    titleAr: string,
    priority: CeoTaskItem['priority'],
  ) => {
    updateExtras((prev) => ({
      ...prev,
      tasks: [
        {
          id: `task-${Date.now().toString(36)}`,
          agentId,
          titleAr,
          priority,
          done: false,
          assignedByAr: 'المدير التنفيذي (CEO)',
        },
        ...prev.tasks,
      ],
    }));
  };

  const handleToggleTask = (taskId: string) => {
    updateExtras((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, done: !t.done } : t)),
    }));
  };

  const countOpenTasks = (id: AgentId) =>
    extras.tasks.filter((t) => t.agentId === id && !t.done).length;

  const ceoStation: OfficeDeskStation = {
    id: 'ceo',
    roleTitleAr: CORE_AGENT_DEFINITIONS.ceo.roleTitleAr,
    departmentAr: CORE_AGENT_DEFINITIONS.ceo.departmentAr,
    liveBubbleAr: `ربح الشهر التقديري: ${formatEgp(ceoReport.monthEstimatedProfitEgp)} (إيرادات ${formatEgp(ceoReport.monthRevenueEgp)}) · ${ceoReport.bottlenecks.length} نقاط تحتاج معالجة لزيادة الأرباح`,
    kpiAr: `${extras.tasks.filter((t) => !t.done).length} مهام يومية موزعة`,
    openTasksCount: extras.tasks.filter((t) => !t.done).length,
    status: 'active',
    wing: 'executive',
  };

  const officeStations: OfficeDeskStation[] = [
    {
      id: 'midasbuy',
      roleTitleAr: CORE_AGENT_DEFINITIONS.midasbuy.shortTitleAr,
      departmentAr: CORE_AGENT_DEFINITIONS.midasbuy.departmentAr,
      liveBubbleAr:
        (pricingRows.find((r) => r.packageId === 'uc-60')?.midasbuyDiscountPct ?? 0) > 0
          ? `خصم تلقائي -${pricingRows.find((r) => r.packageId === 'uc-60')?.midasbuyDiscountPct}% · 60 UC = ${formatEgpExact(pricingRows.find((r) => r.packageId === 'uc-60')?.midasbuyCostEgp ?? 48.99)}`
          : `فحص تلقائي · 60 UC (${formatEgpExact(pricingRows.find((r) => r.packageId === 'uc-60')?.midasbuyCostEgp ?? 48.99)}) · 660 UC (${formatEgpExact(pricingRows.find((r) => r.packageId === 'uc-660')?.midasbuyCostEgp ?? 489.9)})`,
      kpiAr: marketIntel.liveSourceMode === 'live_midasbuy' ? 'متصل حي بـ Midasbuy' : 'كاشف خصم Midasbuy',
      openTasksCount: countOpenTasks('midasbuy'),
      status:
        marketAlerts.some((a) => a.targetAgentId === 'midasbuy' && a.severity === 'critical')
          ? 'alert'
          : loadingCloud
            ? 'working'
            : 'active',
      wing: 'commercial',
    },
    {
      id: 'pricing',
      roleTitleAr: CORE_AGENT_DEFINITIONS.pricing.shortTitleAr,
      departmentAr: CORE_AGENT_DEFINITIONS.pricing.departmentAr,
      liveBubbleAr:
        packagesNeedingPriceUpdate > 0
          ? `${packagesNeedingPriceUpdate} باقة تحتاج ضبط سعر أمام ${allCompetitors.length} منافس`
          : `ترتيب #${pricingRows.find((r) => r.packageId === 'uc-660')?.redPowerMarketRank ?? 1} من ${allCompetitors.length} منافس · ربح ${ceoReport.avgProfitMarginPct}%`,
      kpiAr: `تحليل ${allCompetitors.length} منافس`,
      openTasksCount: countOpenTasks('pricing'),
      status: packagesNeedingPriceUpdate > 0 ? 'alert' : 'active',
      wing: 'commercial',
    },
    {
      id: 'marketing',
      roleTitleAr: CORE_AGENT_DEFINITIONS.marketing.shortTitleAr,
      departmentAr: CORE_AGENT_DEFINITIONS.marketing.departmentAr,
      liveBubbleAr: `${marketing.variedOffers.length} عروض متنوعة (60/660 UC والسيزون)`,
      kpiAr: `كود آمن ${marketing.suggestedCoupon.code}`,
      openTasksCount: countOpenTasks('marketing'),
      status: 'active',
      wing: 'commercial',
    },
    {
      id: 'social',
      roleTitleAr: CORE_AGENT_DEFINITIONS.social.shortTitleAr,
      departmentAr: CORE_AGENT_DEFINITIONS.social.departmentAr,
      liveBubbleAr: `${socialKit.length} حملات + Prompts منظمة + جدول أسبوعي`,
      kpiAr: 'TikTok · FB · WA',
      openTasksCount: countOpenTasks('social'),
      status: 'active',
      wing: 'commercial',
    },
    {
      id: 'news_design',
      roleTitleAr: CORE_AGENT_DEFINITIONS.news_design.shortTitleAr,
      departmentAr: CORE_AGENT_DEFINITIONS.news_design.departmentAr,
      liveBubbleAr: 'متابعة أخبار سيزون ببجي + 3 ثيمات جرافيك للموقع',
      kpiAr: 'ثيمات وبوسترات جاهزة',
      openTasksCount: countOpenTasks('news_design'),
      status: 'active',
      wing: 'commercial',
    },
    {
      id: 'expansion',
      roleTitleAr: CORE_AGENT_DEFINITIONS.expansion.shortTitleAr,
      departmentAr: CORE_AGENT_DEFINITIONS.expansion.departmentAr,
      liveBubbleAr: `ببجي العالمية والكورية + ${EGYPT_EXPANSION_BLUEPRINTS.length} خطط توسع في مصر`,
      kpiAr: `${customAgents.length} أقسام مضافة`,
      openTasksCount: countOpenTasks('expansion'),
      status: 'active',
      wing: 'operations',
    },
    {
      id: 'auditor',
      roleTitleAr: CORE_AGENT_DEFINITIONS.auditor.shortTitleAr,
      departmentAr: CORE_AGENT_DEFINITIONS.auditor.departmentAr,
      liveBubbleAr:
        highRiskCount > 0
          ? `${highRiskCount} طلب يحتاج مراجعة عاجلة`
          : orderAudits.length > 0
            ? `يراجع ${orderAudits.length} طلب مفتوح`
            : 'طابور Firebase نظيف تماماً',
      kpiAr: `${orderAudits.length} قيد المراجعة`,
      openTasksCount: countOpenTasks('auditor'),
      status: highRiskCount > 0 ? 'alert' : 'active',
      wing: 'operations',
    },
    {
      id: 'seo',
      roleTitleAr: CORE_AGENT_DEFINITIONS.seo.shortTitleAr,
      departmentAr: CORE_AGENT_DEFINITIONS.seo.departmentAr,
      liveBubbleAr: 'Product Schema وrobots.txt سليم + كلمات مصرية',
      kpiAr: '0 أخطاء Search Console',
      openTasksCount: countOpenTasks('seo'),
      status: 'active',
      wing: 'operations',
    },
    {
      id: 'qa',
      roleTitleAr: CORE_AGENT_DEFINITIONS.qa.shortTitleAr,
      departmentAr: CORE_AGENT_DEFINITIONS.qa.departmentAr,
      liveBubbleAr:
        latestQaRun?.conclusion === 'success'
          ? 'الأمان والاختبارات ناجحة 100%'
          : `مؤشر الأمان والجودة ${health.score}%`,
      kpiAr: `الأمان ${health.score}%`,
      openTasksCount: countOpenTasks('qa'),
      status: health.score < 80 ? 'alert' : 'active',
      wing: 'operations',
    },
    ...customAgents.map<OfficeDeskStation>((ca) => ({
      id: ca.id,
      roleTitleAr: ca.roleTitleAr,
      departmentAr: ca.departmentAr,
      liveBubbleAr: `${ca.targetProductAr} · هامش +${formatEgp(ca.targetPriceEgp - ca.avgCostEgp)}`,
      kpiAr: `بيع ${formatEgp(ca.targetPriceEgp)}`,
      openTasksCount: countOpenTasks(ca.id),
      status: 'active',
      wing: 'operations',
    })),
  ];

  // Helper to resolve skills & tools for the currently opened single agent page
  const getSkillsForAgent = (id: AgentId): AgentSkillItem[] => {
    const base: AgentSkillItem[] = !id.startsWith('custom-')
      ? CORE_AGENT_DEFINITIONS[id as CoreAgentId].defaultSkills.map((s) => ({
          ...s,
          enabled: !extras.disabledSkillIds.includes(s.id),
        }))
      : [
          {
            id: `${id}-pricing`,
            nameAr: 'حساب التكلفة وصافي الربح',
            descriptionAr: 'ضبط هامش الربح للمنتج بعد عمولات إنستا باي والمحافظ.',
            enabled: !extras.disabledSkillIds.includes(`${id}-pricing`),
          },
          {
            id: `${id}-promos`,
            nameAr: 'كتابة إعلانات وبرومبتات التسويق',
            descriptionAr: 'تجهيز بوستات فيسبوك وواتساب لجذب مشتري هذا القسم.',
            enabled: !extras.disabledSkillIds.includes(`${id}-promos`),
          },
        ];
    const added = (extras.customSkillsByAgent[id] ?? []).map((s) => ({
      ...s,
      enabled: !extras.disabledSkillIds.includes(s.id),
    }));
    return [...base, ...added];
  };

  const getToolsForAgent = (id: AgentId): AgentToolLink[] => {
    const base = !id.startsWith('custom-')
      ? [...CORE_AGENT_DEFINITIONS[id as CoreAgentId].defaultTools]
      : [
          {
            id: `${id}-store`,
            nameAr: 'صفحة متجر Red Power',
            purposeAr: 'معاينة القسم والأسعار المنشورة',
            url: 'https://redpowe.app/',
          },
        ];
    const added = extras.customToolsByAgent[id] ?? [];
    return [...base, ...added];
  };

  const renderDedicatedWorkspaceContent = (agentId: AgentId) => {
    // 1) CEO BOARDROOM
    if (agentId === 'ceo') {
      return (
        <div className="space-y-5">
          {/* Monthly P&L KPIs */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rp-admin-subcard rounded-2xl p-4">
              <p className="text-[11px] font-bold text-[#6C7689]">إيرادات هذا الشهر</p>
              <p className="font-display tabular-nums mt-1.5 text-2xl font-black text-[#14171F] dark:text-[#F2F4F8]">
                {formatEgp(ceoReport.monthRevenueEgp)}
              </p>
              <p className="mt-0.5 text-[11px] text-[#6C7689]">
                عبر {ceoReport.monthOrdersCount} طلب مكتمل (الإجمالي التاريخي: {formatEgp(ceoReport.allTimeRevenueEgp)})
              </p>
            </div>
            <div className="rp-admin-subcard rounded-2xl p-4">
              <p className="text-[11px] font-bold text-[#15803D] dark:text-[#86EFAC]">صافي الربح التقديري للشهر</p>
              <p className="font-display tabular-nums mt-1.5 text-2xl font-black text-[#15803D] dark:text-[#86EFAC]">
                +{formatEgp(ceoReport.monthEstimatedProfitEgp)}
              </p>
              <p className="mt-0.5 text-[11px] text-[#6C7689]">
                متوسط هامش الربح الحالي: {ceoReport.avgProfitMarginPct}%
              </p>
            </div>
            <div className="rp-admin-subcard rounded-2xl p-4">
              <p className="text-[11px] font-bold text-[#B5141C]">الأقسام النشطة والمهام المفتوحة</p>
              <p className="font-display tabular-nums mt-1.5 text-2xl font-black text-[#14171F] dark:text-[#F2F4F8]">
                {officeStations.length} موظف · {extras.tasks.filter((t) => !t.done).length} مهام
              </p>
              <p className="mt-0.5 text-[11px] text-[#6C7689]">كل موظف له صفحة ومهام وأدوات مستقلة</p>
            </div>
          </div>

          {/* Why aren't we ranking / earning enough? Diagnosis */}
          <div className="space-y-2.5">
            <h3 className="font-display text-sm font-black text-[#14171F] dark:text-[#F2F4F8]">
              تشخيص المدير التنفيذي: لماذا يتأخر الظهور في السوق والربح وكيف نعالجه فوراً؟
            </h3>
            {ceoReport.bottlenecks.map((bn) => (
              <div
                key={bn.id}
                className="rp-admin-subcard flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-[#B5141C] px-2 py-0.5 text-[10px] font-extrabold text-white">
                      {bn.severity}
                    </span>
                    <span className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                      {bn.areaAr}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs font-bold text-[#14171F] dark:text-[#F2F4F8]">{bn.problemAr}</p>
                  <p className="mt-0.5 text-[11px] text-[#6C7689] dark:text-[#848FA3]">الحل: {bn.solutionAr}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveAgentId(bn.targetAgentId)}
                  className="tap-press inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#14171F] px-3 py-2 text-[11px] font-bold text-white dark:bg-[#F2F4F8] dark:text-[#14171F]"
                >
                  <span>افتح مكتب الموظف</span>
                  <ArrowLeft className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* New Ways to Increase Profit */}
          <div className="space-y-2.5">
            <h3 className="font-display text-sm font-black text-[#14171F] dark:text-[#F2F4F8]">
              خطط خلق طرق جديدة لزيادة الأرباح هذا الشهر
            </h3>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {ceoReport.growthPlaybooks.map((gp) => (
                <div key={gp.id} className="rp-admin-subcard flex flex-col justify-between rounded-2xl p-4">
                  <div>
                    <span className="rounded-md bg-[#15803D]/15 px-2 py-0.5 text-[10px] font-extrabold text-[#15803D] dark:text-[#86EFAC]">
                      {gp.impactAr}
                    </span>
                    <p className="font-display mt-2 text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                      {gp.titleAr}
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#475061] dark:text-[#B4BCCB]">
                      {gp.actionAr}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveAgentId(gp.targetAgentId)}
                    className="tap-press btn-crimson-gradient mt-3 w-full rounded-xl py-2 text-[11px] font-bold text-white"
                  >
                    تنفيذ الآن مع القسم المختص
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* CEO Task Dispatcher */}
          <div className="rp-admin-subcard space-y-3 rounded-2xl p-4">
            <p className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
              إصدار أمر / مهمة جديدة من الـ CEO لأي موظف
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <select
                value={ceoTaskAgent}
                onChange={(e) => setCeoTaskAgent(e.target.value as AgentId)}
                className="min-h-[38px] rounded-xl border border-[#14171F]/12 bg-white px-3 text-xs font-bold dark:border-white/12 dark:bg-[#11151D]"
              >
                {officeStations.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.roleTitleAr}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={ceoTaskText}
                onChange={(e) => setCeoTaskText(e.target.value)}
                placeholder="مثال: جهّز عرض الويك إند لباقة 660 UC..."
                className="min-h-[38px] flex-1 rounded-xl border border-[#14171F]/12 bg-white px-3 text-xs dark:border-white/12 dark:bg-[#11151D]"
              />
              <button
                type="button"
                onClick={() => {
                  if (!ceoTaskText.trim()) return;
                  handleAddTaskForAgent(ceoTaskAgent, ceoTaskText.trim(), 'عاجل');
                  setCeoTaskText('');
                  setNotice({ type: 'success', text: 'تم إرسال المهمة من المدير التنفيذي إلى الموظف بنجاح.' });
                }}
                className="tap-press btn-crimson-gradient min-h-[38px] rounded-xl px-4 text-xs font-bold text-white"
              >
                إرسال المهمة
              </button>
            </div>
          </div>
        </div>
      );
    }

    // 2) MIDASBUY OFFICIAL SOURCE — 100% AUTOMATIC LIVE PROMO & PRICE DETECTOR (ZERO MANUAL CLUTTER)
    if (agentId === 'midasbuy') {
      const pack60 = pricingRows.find((r) => r.packageId === 'uc-60');
      const activeAutoDisc =
        marketIntel.midasbuyOfficial?.detectedGlobalDiscountPct ||
        pack60?.midasbuyDiscountPct ||
        0;

      return (
        <div className="space-y-5">
          {/* Sleek Automatic Midasbuy Live Promo Hero Card */}
          <div className="relative overflow-hidden rounded-2xl border border-[#B5141C]/20 bg-gradient-to-l from-[#141822] via-[#181D2A] to-[#261217] p-5 text-white">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DFB962]/45 bg-[#DFB962]/15 px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#FCE7B2]">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#DFB962]" />
                    <span>تلقائي 100% · بدون أي إعداد يدوي</span>
                  </span>
                  {activeAutoDisc >= 1 && (
                    <span className="rounded-full bg-[#B5141C] px-2.5 py-0.5 text-[10.5px] font-black text-white">
                      أوفر نشط الآن: خصم -{activeAutoDisc}%
                    </span>
                  )}
                </div>
                <h3 className="font-display text-base font-black">
                  أسعار Midasbuy مصر المباشرة الآن
                </h3>
                <p className="text-xs text-white/75">
                  {marketIntel.midasbuyOfficial?.summaryAr ||
                    'يقرأ السعر الفعلي ونسبة الخصم أوتوماتيكياً من Midasbuy مصر ويطبّقها فوراً على كل حسابات الربح.'}
                </p>
              </div>

              {pack60 && (
                <div className="flex items-center gap-4 rounded-2xl border border-white/12 bg-white/[0.06] px-4 py-3 backdrop-blur-sm">
                  <div>
                    <p className="text-[10.5px] font-bold text-white/70">سعر 60 UC الآن</p>
                    <div className="mt-0.5 flex items-baseline gap-2">
                      <span className="font-mono-num text-xl font-black text-[#DFB962]">
                        {formatEgpExact(pack60.midasbuyCostEgp)}
                      </span>
                      {pack60.midasbuyDiscountPct >= 1 && (
                        <span className="font-mono-num text-xs text-white/45 line-through">
                          {formatEgpExact(pack60.baseMidasbuyCostEgp)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="h-8 w-px bg-white/15" />
                  <div>
                    <p className="text-[10.5px] font-bold text-white/70">نسبة الخصم التلقائي</p>
                    <p className="font-mono-num mt-0.5 text-lg font-black text-[#86EFAC]">
                      {activeAutoDisc >= 1 ? `-${activeAutoDisc}%` : '0%'}
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void refreshCloudTelemetry(true)}
                  disabled={loadingCloud}
                  className="tap-press btn-crimson-gradient inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[11px] font-bold text-white"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingCloud ? 'animate-spin' : ''}`} />
                  <span>فحص حي من Midasbuy الآن</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveAgentId('pricing')}
                  className="tap-press inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.08] px-3.5 py-2 text-[11px] font-bold text-white transition hover:bg-white/[0.15]"
                >
                  <Globe className="h-3.5 w-3.5 text-[#DFB962]" />
                  <span>فتح رادار المنافسين ({allCompetitors.length} موقع)</span>
                </button>
              </div>

              <a
                href="https://www.midasbuy.com/midasbuy/eg/buy/pubgm"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#DFB962] hover:underline"
              >
                <span>فتح Midasbuy مصر</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          {/* Pure Automatic Midasbuy Official Pricing Grid (with real UC Stack Artwork!) */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {pricingRows.map((row) => {
              const savedPerOrder = Math.max(
                0,
                Math.round((row.baseMidasbuyCostEgp - row.midasbuyCostEgp) * 100) / 100,
              );
              const ucImg = UC_PACK_IMAGES[row.packageId];
              return (
                <div
                  key={row.packageId}
                  className={`relative overflow-hidden rounded-2xl border border-[#14171F]/10 bg-[#F7F8FA] p-4 transition-all hover:border-[#B5141C]/45 dark:border-white/[0.08] dark:bg-[#131824] ${
                    row.isHeroSeller ? 'border-[#B5141C]/35 ring-1 ring-[#DFB962]/20' : ''
                  }`}
                >
                  <div
                    aria-hidden="true"
                    className={`absolute inset-x-0 top-0 h-0.5 ${
                      row.isHeroSeller
                        ? 'bg-gradient-to-l from-[#B5141C] to-[#DFB962]'
                        : 'bg-[#14171F]/10 dark:bg-white/10'
                    }`}
                  />

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      {ucImg && (
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#14171F]/8 bg-white p-1 dark:border-white/10 dark:bg-[#0D1018]">
                          <img
                            src={ucImg}
                            alt={row.labelAr}
                            loading="lazy"
                            className="h-9 w-9 object-contain drop-shadow"
                          />
                        </div>
                      )}
                      <p className="font-display truncate text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                        {row.labelAr}
                      </p>
                    </div>
                    {row.midasbuyDiscountPct >= 1 ? (
                      <span className="shrink-0 rounded-md border border-[#15803D]/25 bg-[#15803D]/12 px-2 py-0.5 text-[10px] font-extrabold text-[#15803D] dark:text-[#86EFAC]">
                        -{row.midasbuyDiscountPct}%
                      </span>
                    ) : row.isHeroSeller ? (
                      <span className="shrink-0 rounded-md bg-[#B5141C]/12 px-2 py-0.5 text-[10px] font-extrabold text-[#B5141C]">
                        الأكثر مبيعاً
                      </span>
                    ) : null}
                  </div>

                  <div className="mt-3 flex items-end justify-between rounded-xl border border-[#14171F]/6 bg-white px-3.5 py-2.5 dark:border-white/[0.06] dark:bg-[#0D1018]">
                    <div>
                      <span className="block text-[10px] font-bold text-[#6C7689]">
                        سعر Midasbuy المباشر
                      </span>
                      <span className="font-mono-num text-base font-black text-[#14171F] dark:text-[#DFB962]">
                        {formatEgpExact(row.midasbuyCostEgp)}
                      </span>
                    </div>
                    {savedPerOrder > 0 && (
                      <div className="text-left">
                        <span className="font-mono-num block text-[10.5px] text-[#6C7689] line-through">
                          {formatEgpExact(row.baseMidasbuyCostEgp)}
                        </span>
                        <span className="font-mono-num text-[10.5px] font-extrabold text-[#15803D] dark:text-[#86EFAC]">
                          توفير {formatEgpExact(savedPerOrder)}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="mt-2.5 flex items-center justify-between text-[10.5px] font-bold text-[#6C7689]">
                    <span>سعر متجرك: {formatEgp(row.currentStorePriceEgp)}</span>
                    <span
                      className={`font-mono-num font-black ${
                        row.netProfitInstapayEgp > 0
                          ? 'text-[#15803D] dark:text-[#86EFAC]'
                          : 'text-[#B5141C]'
                      }`}
                    >
                      ربح {row.netProfitInstapayEgp >= 0 ? '+' : ''}
                      {row.netProfitInstapayEgp} ج.م
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // 3) PRICING, PROFIT LOGIC & FULL MULTI-COMPETITOR RADAR (20+ up to 100+ stores)
    if (agentId === 'pricing') {
      return (
        <AdminCompetitorsIntelPanel
          pricingRows={pricingRows}
          pricingSettings={pricingSettings}
          competitors={allCompetitors}
          scanningUrls={scanningUrls}
          onUpdatePricingConfig={updatePricingConfig}
          onApplyRecommendedPrice={handleApplyRecommendedPrice}
          onApplyAllRecommendedPrices={handleApplyAllRecommendedPrices}
          onAddCompetitors={handleAddCompetitors}
          onUpdateCompetitorPrice={handleUpdateCompetitorPrice}
          onDeleteCompetitor={handleDeleteCompetitor}
          onScanCompetitorUrls={handleScanCompetitorUrls}
        />
      );
    }

    // 4) MARKETING & VARIED OFFERS
    if (agentId === 'marketing') {
      return (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#14171F]/8 pb-3 dark:border-white/10">
            <div>
              <h3 className="font-display text-sm font-extrabold">عروض متنوعة محمية ضد الخسارة</h3>
              <p className="text-[11px] text-[#6C7689]">بداية السيزون · 60 UC · 660 UC · VIP · السكواد مع أفضل قناة نشر</p>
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
                  <p className="font-display mt-2 text-xs font-black">{offer.titleAr}</p>
                  <p className="mt-1 text-[11px] text-[#475061] dark:text-[#B4BCCB]">{offer.offerMechanicAr}</p>
                  <div className="mt-2.5 rounded-xl bg-white px-2.5 py-1.5 text-[10.5px] font-bold dark:bg-[#11151D]">
                    أفضل قناة للنشر: <span className="text-[#B5141C]">{offer.bestChannelAr}</span>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy(offer.id, offer.readyCopyAr)}
                    className="tap-press inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-[#14171F]/12 bg-white px-2.5 py-1.5 text-[11px] font-bold dark:border-white/12 dark:bg-[#1B202D]"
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
      );
    }

    // 5) SOCIAL MEDIA STUDIO
    if (agentId === 'social') {
      return (
        <div className="space-y-4">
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
                      <span className="text-[11px] font-bold text-[#6C7689]">
                        {item.formatAr} · {item.bestTimeAr}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setOpenPrompts((p) => ({ ...p, [item.id]: !p[item.id] }))}
                        className="tap-press inline-flex items-center gap-1 rounded-xl bg-[#B5141C]/12 px-2.5 py-1 text-[11px] font-bold text-[#B5141C]"
                      >
                        <FileCode2 className="h-3.5 w-3.5" />
                        <span>{isOpen ? 'إخفاء الـ Prompt' : 'عرض الـ Prompt المنظم'}</span>
                        {isOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopy(item.id, `${item.bodyAr}\n\n${item.hashtagsAr}`)}
                        className="tap-press inline-flex items-center gap-1 rounded-xl border border-[#14171F]/12 bg-white px-2.5 py-1 text-[11px] font-bold dark:border-white/12 dark:bg-[#1B202D]"
                      >
                        {copiedId === item.id ? <Check className="h-3 w-3 text-[#15803D]" /> : <Copy className="h-3 w-3" />}
                        <span>{copiedId === item.id ? 'نُسخ' : 'نسخ'}</span>
                      </button>
                    </div>
                  </div>
                  <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-[#2D3545] dark:text-[#D5DCE8]">
                    {item.bodyAr}
                  </p>
                  {isOpen && (
                    <div className="mt-3 rounded-xl border border-[#B5141C]/20 bg-white p-3 dark:bg-[#11151D]">
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-[11px] font-extrabold text-[#B5141C]">Prompt جاهز للتصميم أو الفيديو</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(`prompt-${item.id}`, item.structuredPromptAr)}
                          className="tap-press btn-crimson-gradient rounded-lg px-2.5 py-1 text-[10.5px] font-bold text-white"
                        >
                          {copiedId === `prompt-${item.id}` ? 'تم النسخ ✓' : 'نسخ الـ Prompt كاملاً'}
                        </button>
                      </div>
                      <pre className="whitespace-pre-wrap font-sans text-[11.5px] leading-relaxed">
                        {item.structuredPromptAr}
                      </pre>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="rp-admin-subcard overflow-hidden rounded-2xl">
            <div className="flex items-center justify-between border-b border-[#14171F]/8 px-4 py-3 dark:border-white/10">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-[#B5141C]" />
                <p className="font-display text-xs font-extrabold">جدول النشر الأسبوعي المنظم</p>
              </div>
              <span className="text-[10.5px] font-bold text-[#6C7689]">توقيت القاهرة</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-[#14171F]/8 text-[10.5px] text-[#6C7689] dark:border-white/10">
                    <th className="px-3.5 py-2 font-bold">اليوم</th>
                    <th className="px-3.5 py-2 font-bold">المنصة</th>
                    <th className="px-3.5 py-2 font-bold">المحتوى</th>
                    <th className="px-3.5 py-2 font-bold">الوقت</th>
                    <th className="px-3.5 py-2 font-bold">نسخ</th>
                  </tr>
                </thead>
                <tbody>
                  {weeklyCalendar.map((slot) => (
                    <tr key={slot.dayAr} className="border-b border-[#14171F]/6 last:border-0 dark:border-white/8">
                      <td className="px-3.5 py-2.5 font-display font-black text-[#B5141C]">{slot.dayAr}</td>
                      <td className="px-3.5 py-2.5 font-bold whitespace-nowrap">{slot.platformAr}</td>
                      <td className="px-3.5 py-2.5">{slot.topicAr}</td>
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
      );
    }

    // 6) PUBG NEWS & GRAPHIC DESIGN STUDIO (Polished Visual Preview Cards)
    if (agentId === 'news_design') {
      return (
        <div className="space-y-5">
          <div>
            <div className="mb-3 flex items-center justify-between border-b border-[#14171F]/8 pb-2.5 dark:border-white/10">
              <div>
                <h3 className="font-display text-sm font-black">
                  رادار أخبار ببجي الرسمية (السيزون والمودات الجديدة)
                </h3>
                <p className="text-[11px] text-[#6C7689]">تابع التحديثات من المصدر قبل المنافسين وجهّز ثيم المتجر</p>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {PUBG_OFFICIAL_NEWS_SOURCES.map((src) => (
                <a
                  key={src.id}
                  href={src.url}
                  target="_blank"
                  rel="noreferrer"
                  className="rp-admin-subcard flex items-start justify-between gap-3 rounded-2xl p-3.5 transition-all hover:border-[#B5141C]/40"
                >
                  <div>
                    <span className="rounded-md bg-[#B5141C]/10 px-2 py-0.5 text-[10px] font-extrabold text-[#B5141C]">
                      {src.channelAr}
                    </span>
                    <p className="mt-1.5 text-xs font-extrabold">{src.titleAr}</p>
                    <p className="mt-0.5 text-[11px] text-[#6C7689]">{src.whatToWatchAr}</p>
                  </div>
                  <ExternalLink className="h-4 w-4 shrink-0 text-[#6C7689]" />
                </a>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-3 border-b border-[#14171F]/8 pb-2.5 dark:border-white/10">
              <h3 className="font-display text-sm font-black">
                استوديو ثيمات المواسم وبريفات المصممين الجرافيك (تطبيق بضغطة زر)
              </h3>
            </div>
            <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-3">
              {SEASON_DESIGN_THEMES.map((theme, idx) => (
                <div
                  key={theme.id}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#14171F]/10 bg-[#F7F8FA] dark:border-white/[0.08] dark:bg-[#131824]"
                >
                  {/* Visual PUBG Artwork + Palette Preview Header */}
                  <div
                    className="relative flex h-28 items-end justify-between overflow-hidden px-4 py-3 text-white"
                    style={{
                      background: `linear-gradient(135deg, ${theme.paletteHex[0] || '#14171F'} 0%, ${theme.paletteHex[1] || '#B5141C'} 100%)`,
                    }}
                  >
                    <img
                      src={THEME_PREVIEW_IMAGES[idx % THEME_PREVIEW_IMAGES.length]}
                      alt={theme.nameAr}
                      loading="lazy"
                      className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-50 mix-blend-luminosity"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent"
                    />
                    <span className="relative rounded-md bg-black/45 px-2 py-0.5 text-[10px] font-extrabold backdrop-blur-xs">
                      {theme.modeAr}
                    </span>
                    <div className="relative flex items-center gap-1">
                      {theme.paletteHex.map((hex) => (
                        <span
                          key={hex}
                          title={hex}
                          className="h-4 w-4 rounded-full border border-white/60 shadow-xs"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <p className="font-display text-xs font-black">{theme.nameAr}</p>
                      <p className="mt-1.5 text-[11.5px] font-bold text-[#14171F] dark:text-[#F2F4F8]">
                        «{theme.heroHeadlineAr}»
                      </p>
                      <p className="mt-1 text-[11px] leading-relaxed text-[#6C7689]">{theme.heroSublineAr}</p>
                    </div>
                    <div className="mt-3.5 space-y-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          handleApplySeasonTheme(theme.heroHeadlineAr, theme.heroSublineAr, theme.nameAr)
                        }
                        className="tap-press btn-crimson-gradient inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-[11px] font-bold text-white"
                      >
                        <Palette className="h-3.5 w-3.5" />
                        <span>تطبيق عناوين الثيم على المتجر</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopy(theme.id, theme.designPromptAr)}
                        className="tap-press inline-flex w-full items-center justify-center gap-1 rounded-xl border border-[#14171F]/12 bg-white py-1.5 text-[11px] font-bold dark:border-white/12 dark:bg-[#1B202D]"
                      >
                        {copiedId === theme.id ? <Check className="h-3 w-3 text-[#15803D]" /> : <Copy className="h-3 w-3" />}
                        <span>{copiedId === theme.id ? 'تم نسخ بريف الجرافيك ✓' : 'نسخ Prompt التصميم للمصمم'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }

    // 7) NEW: PUBG GLOBAL / KR & EGYPT EXPANSION
    if (agentId === 'expansion') {
      return (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="relative flex items-center gap-3.5 overflow-hidden rounded-2xl border border-[#14171F]/10 bg-[#F7F8FA] p-4 dark:border-white/[0.08] dark:bg-[#131824]">
              <img
                src={PUBG_GLOBAL_CLASSIC_ASSET}
                alt="ببجي العالمية"
                loading="lazy"
                className="h-20 w-16 shrink-0 object-contain drop-shadow"
              />
              <div>
                <span className="rounded border border-[#15803D]/30 bg-[#15803D]/12 px-2 py-0.5 text-[10px] font-extrabold text-[#15803D] dark:text-[#86EFAC]">
                  نشط حالياً
                </span>
                <p className="font-display mt-1.5 text-sm font-black">ببجي العالمية (PUBG Mobile Global)</p>
                <p className="mt-1 text-xs text-[#6C7689]">
                  التركيز الأول للمتجر: 60 UC و660 UC الأكثر مبيعاً + 325 و1,800 VIP والرويال باس.
                </p>
              </div>
            </div>
            <div className="relative flex items-center gap-3.5 overflow-hidden rounded-2xl border border-[#14171F]/10 bg-[#F7F8FA] p-4 dark:border-white/[0.08] dark:bg-[#131824]">
              <img
                src={PUBG_KR_MYTHIC_ASSET}
                alt="ببجي الكورية"
                loading="lazy"
                className="h-20 w-16 shrink-0 object-contain drop-shadow"
              />
              <div>
                <span className="rounded border border-[#15803D]/30 bg-[#15803D]/12 px-2 py-0.5 text-[10px] font-extrabold text-[#15803D] dark:text-[#86EFAC]">
                  نشط حالياً
                </span>
                <p className="font-display mt-1.5 text-sm font-black">ببجي الكورية (PUBG Mobile KR)</p>
                <p className="mt-1 text-xs text-[#6C7689]">
                  ميزة تنافسية قوية في مصر بهوامش ربح أعلى ومنافسة أقل — متاح بالـ ID المباشر.
                </p>
              </div>
            </div>
          </div>

          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-sm font-black">
                  ألعاب واشتراكات جاهزة للتوسع في مصر (عيّن موظفاً لأي قسم بضغطة زر)
                </h3>
                <p className="text-[11px] text-[#6C7689]">
                  كل قسم تضيفه سيظهر له مكتب مستقل في مقر الشركة وصفحة تسعير وحملات خاصة به
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowHireModal(true)}
                className="tap-press btn-crimson-gradient inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>تعيين موظف مخصص</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {EGYPT_EXPANSION_BLUEPRINTS.map((bp) => (
                <div key={bp.id} className="rp-admin-subcard flex flex-col justify-between rounded-2xl p-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-[#B5141C]/12 px-2 py-0.5 text-[10px] font-extrabold text-[#B5141C]">
                        {bp.categoryAr}
                      </span>
                      <span className="text-[10.5px] font-extrabold text-[#15803D] dark:text-[#86EFAC]">
                        {bp.demandLevelAr}
                      </span>
                    </div>
                    <p className="font-display mt-2 text-xs font-black">{bp.roleTitleAr}</p>
                    <p className="mt-1 text-[11px] font-bold">{bp.targetProductAr}</p>
                    <p className="mt-1 text-[11px] text-[#6C7689]">{bp.notesAr}</p>
                    <p className="mt-2 font-mono-num text-[11px] font-extrabold text-[#15803D]">
                      متوسط تكلفة {formatEgp(bp.avgCostEgp)} → بيع {formatEgp(bp.targetPriceEgp)} (+{formatEgp(bp.targetPriceEgp - bp.avgCostEgp)} ربح)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleHireFromBlueprint(bp)}
                    className="tap-press mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#14171F] py-2 text-xs font-bold text-white dark:bg-[#F2F4F8] dark:text-[#14171F]"
                  >
                    <Gamepad2 className="h-3.5 w-3.5" />
                    <span>تعيين موظف لهذا القسم الآن</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }

    // 8) AUDITOR (With 3-KPI Security Operations Strip)
    if (agentId === 'auditor') {
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rp-admin-subcard rounded-2xl p-3.5">
              <p className="text-[10.5px] font-bold text-[#6C7689]">الطلبات المفتوحة للمراجعة</p>
              <p className="font-mono-num mt-1 text-lg font-black text-[#14171F] dark:text-[#F2F4F8]">
                {orderAudits.length}
              </p>
            </div>
            <div className="rp-admin-subcard rounded-2xl p-3.5">
              <p className="text-[10.5px] font-bold text-[#B5141C]">تنبيهات تكرار / تأخير عاجلة</p>
              <p className="font-mono-num mt-1 text-lg font-black text-[#B5141C]">{highRiskCount}</p>
            </div>
            <div className="rp-admin-subcard rounded-2xl p-3.5">
              <p className="text-[10.5px] font-bold text-[#15803D] dark:text-[#86EFAC]">حالة درع الحماية</p>
              <p className="font-display mt-1 text-sm font-black text-[#15803D] dark:text-[#86EFAC]">
                {highRiskCount === 0 ? 'سليم ومؤمّن 100%' : 'يتطلب فحصاً فورياً'}
              </p>
            </div>
          </div>

          {orderAudits.length === 0 ? (
            <div className="rp-admin-subcard flex flex-col items-center rounded-2xl py-10 text-center">
              <CheckCircle2 className="h-9 w-9 text-[#15803D]" />
              <p className="font-display mt-2 text-sm font-extrabold">طابور الطلبات في Firebase نظيف بالكامل</p>
              <p className="mt-1 text-xs text-[#6C7689]">أي طلب جديد يظهر هنا فوراً مع فحص التكرار ورد واتساب جاهز.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {orderAudits.map((audit) => {
                const rawOrder = orders.find((o) => o.orderNumber === audit.orderNumber);
                return (
                  <div key={audit.orderNumber} className="rp-admin-subcard rounded-2xl p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span dir="ltr" className="font-mono-num text-xs font-black">{audit.orderNumber}</span>
                        <span className="text-xs text-[#6C7689]">
                          {audit.playerName} · {formatUc(audit.totalUc)} UC · {formatEgp(audit.totalEgp)}
                        </span>
                      </div>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10.5px] font-extrabold ${
                          audit.riskLevel === 'high'
                            ? 'bg-[#B5141C] text-white'
                            : 'border border-[#15803D]/25 bg-[#15803D]/10 text-[#15803D] dark:text-[#86EFAC]'
                        }`}
                      >
                        {audit.riskLevel === 'high' ? 'تنبيه عالٍ' : 'سليم'}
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
                        className="tap-press inline-flex items-center gap-1 rounded-xl border border-[#14171F]/12 bg-white px-3 py-1.5 text-[11px] font-bold dark:border-white/12 dark:bg-[#1B202D]"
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
      );
    }

    // 9) SEO — Keywords & Search Strategy FIRST, Sleek Verification Strip Cleanly at the BOTTOM
    if (agentId === 'seo') {
      return (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#14171F]/8 pb-3 dark:border-white/10">
            <div>
              <h3 className="font-display text-sm font-black text-[#14171F] dark:text-[#F2F4F8]">
                خطة تصدر بحث جوجل والكلمات المصرية الأعلى شراءً
              </h3>
              <p className="text-[11px] text-[#6C7689]">
                استهداف مباشر لكلمات الشحن في مصر بدون إضافة صفحات زائدة
              </p>
            </div>
            <button
              type="button"
              onClick={handleApplySeoHeroOptimization}
              className="tap-press btn-crimson-gradient inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[11px] font-bold text-white"
            >
              <Globe className="h-3.5 w-3.5" />
              <span>تحسين عناوين الصفحة الرئيسية</span>
            </button>
          </div>

          {/* Primary SEO Focus: Egyptian Keyword Opportunities */}
          <div className="rp-admin-subcard overflow-hidden rounded-2xl">
            <div className="border-b border-[#14171F]/8 px-4 py-2.5 dark:border-white/10">
              <p className="font-display text-xs font-black">الكلمات المفتاحية الذهبية في السوق المصري</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-[#14171F]/8 text-[10.5px] text-[#6C7689] dark:border-white/10">
                    <th className="px-4 py-2.5 font-bold">الكلمة المفتاحية</th>
                    <th className="px-4 py-2.5 font-bold">نية البحث</th>
                    <th className="px-4 py-2.5 font-bold">مكان الظهور</th>
                    <th className="px-4 py-2.5 font-bold">الأولوية</th>
                  </tr>
                </thead>
                <tbody>
                  {SEO_KEYWORD_OPPORTUNITIES.map((kw) => (
                    <tr key={kw.keywordAr} className="border-b border-[#14171F]/6 last:border-0 dark:border-white/8">
                      <td className="px-4 py-3 font-extrabold text-[#14171F] dark:text-[#F2F4F8]">{kw.keywordAr}</td>
                      <td className="px-4 py-3 text-[#6C7689]">{kw.intentAr}</td>
                      <td className="px-4 py-3">{kw.placementAr}</td>
                      <td className="px-4 py-3">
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

          {/* Sleek Bottom Search Console & Indexing Verification Strip (Cleanly positioned under SEO!) */}
          <div className="rounded-2xl border border-[#15803D]/20 bg-[#15803D]/[0.05] p-4 dark:bg-[#15803D]/[0.08]">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#15803D]" />
                <p className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                  شريط فحص الأرشفة وGoogle Search Console (جميع الملفات سليمة)
                </p>
              </div>
              <span className="text-[10.5px] font-extrabold text-[#15803D] dark:text-[#86EFAC]">
                {STOREFRONT_SEO_TARGETS.length} / {STOREFRONT_SEO_TARGETS.length} مكتمل ✓
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {STOREFRONT_SEO_TARGETS.map((item) => (
                <a
                  key={item.id}
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#14171F]/8 bg-white px-3 py-2 text-right transition hover:border-[#15803D]/40 dark:border-white/10 dark:bg-[#11151D]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                      {item.labelAr}
                    </p>
                    <p className="mt-0.5 truncate text-[10px] font-semibold text-[#15803D] dark:text-[#86EFAC]">
                      ● {item.statusAr}
                    </p>
                  </div>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#6C7689]" />
                </a>
              ))}
            </div>
          </div>
        </div>
      );
    }

    // 10) QA & SECURITY (Executive Readiness Banner + 3 Refined Pillars)
    if (agentId === 'qa') {
      const groups = [
        { titleAr: 'الأمان السيبراني والحماية (Security)', icon: Lock, list: health.checks.filter((c) => c.category === 'security') },
        { titleAr: 'الجودة الفنية والأداء (Technical)', icon: Wrench, list: health.checks.filter((c) => c.category === 'technical' || c.category === 'seo') },
        { titleAr: 'صحة التشغيل والمدفوعات (Operations)', icon: ShieldCheck, list: health.checks.filter((c) => c.category === 'payments' || c.category === 'ops') },
      ];
      return (
        <div className="space-y-4">
          <div className="rp-admin-subcard flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
            <div>
              <p className="text-[11px] font-bold text-[#6C7689]">مؤشر الجاهزية والأمان العام للموقع</p>
              <p className="font-mono-num mt-0.5 text-2xl font-black text-[#14171F] dark:text-[#F2F4F8]">
                {health.score}%
              </p>
            </div>
            <div className="h-2.5 w-full max-w-xs overflow-hidden rounded-full bg-[#14171F]/10 dark:bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-l from-[#15803D] to-[#DFB962] transition-all"
                style={{ width: `${Math.min(100, Math.max(5, health.score))}%` }}
              />
            </div>
          </div>

          {groups.map((g) => {
            const Icon = g.icon;
            return (
              <div key={g.titleAr} className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-extrabold">
                  <Icon className="h-3.5 w-3.5 text-[#B5141C]" />
                  <span>{g.titleAr}</span>
                </div>
                {g.list.map((c) => (
                  <div key={c.id} className="rp-admin-subcard flex items-center justify-between gap-3 rounded-2xl p-3.5">
                    <div>
                      <p className="text-xs font-extrabold">{c.titleAr}</p>
                      <p className="mt-0.5 text-[11px] text-[#6C7689]">{c.detailAr}</p>
                    </div>
                    <span
                      className={`shrink-0 rounded-md px-2.5 py-0.5 text-[10.5px] font-extrabold ${
                        c.status === 'pass'
                          ? 'border border-[#15803D]/25 bg-[#15803D]/10 text-[#15803D] dark:text-[#86EFAC]'
                          : 'bg-[#B5141C] text-white'
                      }`}
                    >
                      {c.status === 'pass' ? 'آمن وسليم' : 'يحتاج مراجعة'}
                    </span>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      );
    }

    // 11) CUSTOM HIRED GAME / SUBSCRIPTION AGENT WORKSPACE
    const hired = customAgents.find((a) => a.id === agentId);
    if (hired) {
      const net = hired.targetPriceEgp - hired.avgCostEgp;
      const promoCopy = `🔥 متوفر الآن في Red Power Egypt!\n${hired.targetProductAr} بسعر ${formatEgp(hired.targetPriceEgp)} فقط!\n💳 دفع بإنستا باي (0 عمولة) وفودافون/أورانج/اتصالات كاش\n🔗 اطلب الآن: https://redpowe.app/`;
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rp-admin-subcard rounded-2xl p-4">
              <p className="text-[11px] font-bold text-[#6C7689]">المنتج / اللعبة</p>
              <p className="font-display mt-1 text-sm font-black">{hired.targetProductAr}</p>
            </div>
            <div className="rp-admin-subcard rounded-2xl p-4">
              <p className="text-[11px] font-bold text-[#6C7689]">التكلفة ← سعر البيع</p>
              <p className="font-mono-num mt-1 text-sm font-black">
                {formatEgp(hired.avgCostEgp)} ← {formatEgp(hired.targetPriceEgp)}
              </p>
            </div>
            <div className="rp-admin-subcard rounded-2xl p-4">
              <p className="text-[11px] font-bold text-[#15803D]">صافي الربح لكل عملية</p>
              <p className="font-mono-num mt-1 text-lg font-black text-[#15803D]">+{formatEgp(net)}</p>
            </div>
          </div>

          <div className="rp-admin-subcard rounded-2xl p-4">
            <div className="flex items-center justify-between">
              <p className="font-display text-xs font-black">بوست تسويقي جاهز لهذا القسم</p>
              <button
                type="button"
                onClick={() => handleCopy(hired.id, promoCopy)}
                className="tap-press btn-crimson-gradient inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-bold text-white"
              >
                <Share2 className="h-3 w-3" />
                <span>{copiedId === hired.id ? 'تم النسخ ✓' : 'نسخ الإعلان'}</span>
              </button>
            </div>
            <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-[#475061] dark:text-[#B4BCCB]">
              {promoCopy}
            </p>
          </div>
        </div>
      );
    }

    return null;
  };

  const pack60Live = pricingRows.find((r) => r.packageId === 'uc-60');
  const pack660Live = pricingRows.find((r) => r.packageId === 'uc-660');

  return (
    <div data-testid="admin-ai-agents-hub" className="space-y-4">
      {notice && (
        <div
          role="status"
          className={`flex items-center justify-between gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold ${
            notice.type === 'success'
              ? 'border border-[#15803D]/25 bg-[#15803D]/10 text-[#15803D] dark:bg-[#15803D]/18 dark:text-[#86EFAC]'
              : 'border border-[#B5141C]/25 bg-[#B5141C]/12 text-[#8C0C10] dark:bg-[#F28489]/15 dark:text-[#F28489]'
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="opacity-70 hover:opacity-100"
            aria-label="إغلاق الإشعار"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* PRO EXECUTIVE DARK COMMAND HEADER + REAL PUBG ARTWORK + 4 KPI TILES */}
      <div className="relative overflow-hidden rounded-[24px] border border-[#B5141C]/25 bg-gradient-to-l from-[#0B0E14] via-[#121723] to-[#230F14] p-4 text-white shadow-[0_20px_48px_-28px_rgba(181,20,28,0.55)] sm:p-5">
        <img
          src={PUBG_HERO_ERANGEL_ASSET}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.16] mix-blend-luminosity"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-l from-[#0B0E14]/92 via-[#111622]/85 to-[#220D12]/80"
        />

        <div className="relative space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/12 bg-white/[0.06] p-1.5 backdrop-blur-sm">
                <img
                  src={RED_POWER_LOGO_ASSET}
                  alt="Red Power"
                  className="h-full w-full object-contain"
                />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-display text-sm font-black text-white sm:text-base">
                    مركز قيادة فريق الوكلاء الذكي
                  </p>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#DFB962]/55 bg-gradient-to-l from-[#B5141C] to-[#8C0C10] px-2.5 py-0.5 text-[9.5px] font-black text-[#FCE7B2] shadow-[0_0_16px_rgba(181,20,28,0.5)]">
                    <span className="relative flex h-1.5 w-1.5">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#DFB962] opacity-85" />
                      <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#DFB962]" />
                    </span>
                    <span>AI LIVE</span>
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] font-semibold text-white/70">
                  CEO + {officeStations.length} موظفين متخصصين · رادار {allCompetitors.length} منافس · مزامنة مباشرة مع Midasbuy مصر
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowHireModal(true)}
                className="tap-press btn-crimson-gradient inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[11px] font-bold text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>تعيين موظف</span>
              </button>
              <button
                type="button"
                onClick={() => void refreshCloudTelemetry(true)}
                disabled={loadingCloud}
                className="tap-press inline-flex items-center gap-1.5 rounded-xl border border-white/14 bg-white/[0.08] px-3.5 py-2 text-[11px] font-bold text-white transition hover:bg-white/[0.14]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingCloud ? 'animate-spin' : ''}`} />
                <span>تحديث حي</span>
              </button>
            </div>
          </div>

          {/* 4 Pro Dashboard KPI Tiles */}
          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            <button
              type="button"
              onClick={() => setActiveAgentId('ceo')}
              className="tap-press rounded-2xl border border-white/10 bg-white/[0.05] p-3 text-right transition hover:border-[#DFB962]/45 hover:bg-white/[0.08]"
            >
              <p className="text-[10px] font-bold text-white/65">إيرادات الشهر · CEO</p>
              <p className="font-mono-num mt-1 text-base font-black text-white">
                {formatEgp(ceoReport.monthRevenueEgp)}
              </p>
              <p className="text-[10px] font-bold text-[#86EFAC]">
                صافي تقديري +{formatEgp(ceoReport.monthEstimatedProfitEgp)}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setActiveAgentId('midasbuy')}
              className="tap-press flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/[0.05] p-3 text-right transition hover:border-[#DFB962]/45 hover:bg-white/[0.08]"
            >
              <div>
                <p className="text-[10px] font-bold text-white/65">Midasbuy مصر (60 UC)</p>
                <p className="font-mono-num mt-1 text-base font-black text-[#DFB962]">
                  {formatEgpExact(pack60Live?.midasbuyCostEgp ?? 47.99)}
                </p>
                <p className="text-[10px] font-bold text-[#86EFAC]">
                  خصم تلقائي -{pack60Live?.midasbuyDiscountPct ?? 5.88}%
                </p>
              </div>
              <img
                src={UC_60_ASSET}
                alt="60 UC"
                className="h-10 w-10 shrink-0 object-contain drop-shadow"
              />
            </button>

            <button
              type="button"
              onClick={() => setActiveAgentId('pricing')}
              className="tap-press flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/[0.05] p-3 text-right transition hover:border-[#DFB962]/45 hover:bg-white/[0.08]"
            >
              <div>
                <p className="text-[10px] font-bold text-white/65">مركزك وسط {allCompetitors.length} منافس</p>
                <p className="font-mono-num mt-1 text-base font-black text-white">
                  #{pack660Live?.redPowerMarketRank ?? 1} في 660 UC
                </p>
                <p className="text-[10px] font-bold text-[#DFB962]">
                  أرخص من {pack660Live?.cheaperThanPct ?? 95}% من السوق
                </p>
              </div>
              <img
                src={UC_600_ASSET}
                alt="660 UC"
                className="h-10 w-10 shrink-0 object-contain drop-shadow"
              />
            </button>

            <button
              type="button"
              onClick={() => setActiveAgentId('qa')}
              className="tap-press rounded-2xl border border-white/10 bg-white/[0.05] p-3 text-right transition hover:border-[#DFB962]/45 hover:bg-white/[0.08]"
            >
              <p className="text-[10px] font-bold text-white/65">جاهزية وأمان المتجر</p>
              <p className="font-mono-num mt-1 text-base font-black text-[#86EFAC]">
                {health.score}%
              </p>
              <p className="text-[10px] font-bold text-white/70">
                {visibleAlerts.length} تنبيه · {extras.tasks.filter((t) => !t.done).length} مهام
              </p>
            </button>
          </div>
        </div>
      </div>

      {/* 2-COLUMN PRO EXECUTIVE LAYOUT: Main HQ/Agent Workspace (Right 9 cols) + Sticky Top-Left Alerts & Logs Sidebar (Left 3 cols) */}
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-12">
        <div className="min-w-0 space-y-4 xl:col-span-9">
          {activeAgentId === null ? (
            <AdminAiOfficeCanvas
              ceoStation={ceoStation}
              stations={officeStations}
              handoffs={handoffs}
              onOpenAgent={(id) => setActiveAgentId(id)}
              onOpenHireModal={() => setShowHireModal(true)}
            />
          ) : (
            <AdminAgentDetailPage
              agentId={activeAgentId}
              customAgent={customAgents.find((a) => a.id === activeAgentId)}
              skills={getSkillsForAgent(activeAgentId)}
              tools={getToolsForAgent(activeAgentId)}
              tasks={
                activeAgentId === 'ceo'
                  ? extras.tasks
                  : extras.tasks.filter((t) => t.agentId === activeAgentId)
              }
              liveEvents={
                activeAgentId === 'ceo'
                  ? activityFeed
                  : activityFeed.filter((e) => e.agentId === activeAgentId)
              }
              onBackToHq={() => setActiveAgentId(null)}
              onToggleSkill={(skillId) =>
                updateExtras((prev) => ({
                  ...prev,
                  disabledSkillIds: prev.disabledSkillIds.includes(skillId)
                    ? prev.disabledSkillIds.filter((s) => s !== skillId)
                    : [...prev.disabledSkillIds, skillId],
                }))
              }
              onAddCustomSkill={(nameAr, descriptionAr) =>
                updateExtras((prev) => ({
                  ...prev,
                  customSkillsByAgent: {
                    ...prev.customSkillsByAgent,
                    [activeAgentId]: [
                      ...(prev.customSkillsByAgent[activeAgentId] ?? []),
                      {
                        id: `skill-${Date.now().toString(36)}`,
                        nameAr,
                        descriptionAr,
                        enabled: true,
                        isCustom: true,
                      },
                    ],
                  },
                }))
              }
              onAddCustomTool={(nameAr, purposeAr, url) =>
                updateExtras((prev) => ({
                  ...prev,
                  customToolsByAgent: {
                    ...prev.customToolsByAgent,
                    [activeAgentId]: [
                      ...(prev.customToolsByAgent[activeAgentId] ?? []),
                      {
                        id: `tool-${Date.now().toString(36)}`,
                        nameAr,
                        purposeAr,
                        url,
                        isCustom: true,
                      },
                    ],
                  },
                }))
              }
              onToggleTask={handleToggleTask}
              onAddTask={(titleAr, priority) => handleAddTaskForAgent(activeAgentId, titleAr, priority)}
              onDeleteCustomAgent={handleDeleteCustomAgent}
              workspaceContent={renderDedicatedWorkspaceContent(activeAgentId)}
            />
          )}
        </div>

        {/* TOP-LEFT STICKY NOTIFICATIONS & LIVE LOGS SIDEBAR (فوق على اليسار في التصميم العربي RTL) */}
        <div className="min-w-0 xl:col-span-3">
          <AdminAiAlertsLogsSidebar
            alerts={visibleAlerts}
            liveLogs={activityFeed}
            competitorsCount={allCompetitors.length}
            onDismissAlert={(id) => setDismissedAlertIds((prev) => [...prev, id])}
            onOpenAgent={(id) => setActiveAgentId(id)}
            onFixLosingPrices={handleApplyAllRecommendedPrices}
          />
        </div>
      </div>

      {/* HIRE NEW GAME / SUBSCRIPTION AGENT MODAL */}
      {showHireModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="تعيين موظف لعبة أو اشتراك جديد"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0D12]/65 p-4 backdrop-blur-sm"
          onClick={() => setShowHireModal(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[24px] border border-[#14171F]/12 bg-white p-5 text-[#14171F] shadow-2xl dark:border-white/12 dark:bg-[#141822] dark:text-[#F2F4F8]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#14171F]/8 pb-3 dark:border-white/10">
              <div className="flex items-center gap-2">
                <Crown className="h-4.5 w-4.5 text-[#B5141C]" />
                <h3 className="font-display text-sm font-black">تعيين موظف للعبة أو اشتراك جديد في مصر</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowHireModal(false)}
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F7F8FA] dark:bg-[#1B202D]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <p className="mb-2 text-xs font-extrabold text-[#B5141C]">تعيين سريع من الأقسام الأعلى ربحاً في مصر:</p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {EGYPT_EXPANSION_BLUEPRINTS.map((bp) => (
                    <button
                      key={bp.id}
                      type="button"
                      onClick={() => handleHireFromBlueprint(bp)}
                      className="rp-admin-subcard tap-press rounded-2xl p-3 text-right hover:border-[#B5141C]/45"
                    >
                      <p className="font-display text-xs font-black">{bp.roleTitleAr}</p>
                      <p className="mt-0.5 text-[11px] text-[#6C7689]">{bp.targetProductAr}</p>
                      <p className="mt-1 text-[10.5px] font-extrabold text-[#15803D]">{bp.demandLevelAr}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5 border-t border-[#14171F]/8 pt-4 dark:border-white/10">
                <p className="text-xs font-extrabold">أو أنشئ موظفاً مخصصاً لأي لعبة أو اشتراك آخر:</p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    value={customRoleDraft}
                    onChange={(e) => setCustomRoleDraft(e.target.value)}
                    placeholder="المسمى (مثلاً: موظف شحن Roblox)"
                    className="min-h-[38px] rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-xs dark:border-white/12 dark:bg-[#1B202D]"
                  />
                  <input
                    type="text"
                    value={customProductDraft}
                    onChange={(e) => setCustomProductDraft(e.target.value)}
                    placeholder="الباقات / الاشتراكات (مثلاً: 800 Robux)"
                    className="min-h-[38px] rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-xs dark:border-white/12 dark:bg-[#1B202D]"
                  />
                  <input
                    type="number"
                    dir="ltr"
                    value={customCostDraft}
                    onChange={(e) => setCustomCostDraft(e.target.value)}
                    placeholder="متوسط التكلفة ج.م"
                    className="font-mono-num min-h-[38px] rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-xs dark:border-white/12 dark:bg-[#1B202D]"
                  />
                  <input
                    type="number"
                    dir="ltr"
                    value={customPriceDraft}
                    onChange={(e) => setCustomPriceDraft(e.target.value)}
                    placeholder="سعر البيع ج.م"
                    className="font-mono-num min-h-[38px] rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-xs dark:border-white/12 dark:bg-[#1B202D]"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleHireCustomAgent}
                  className="tap-press btn-crimson-gradient inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>تعيين وإضافة للمقر</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
