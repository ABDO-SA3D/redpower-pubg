import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import LinearProgress from '@mui/material/LinearProgress';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Tooltip from '@mui/material/Tooltip';
import {
  ClipboardList,
  Crown,
  LayoutGrid,
  RefreshCw,
  Sparkles,
  Terminal,
  Workflow,
  X,
} from 'lucide-react';
import {
  PricingEngine,
  WORKFORCE_AGENT_ORDER,
  WORKFORCE_AGENT_PROFILES,
  createInitialWorkspaceState,
  getTotalExecutableSkillsCount,
  type AgentHandoff,
  type CommandRoutingOutcome,
  type HeartbeatPhase,
  type PendingApprovalItem,
  type PricingEngineConfig,
  type SharedWorkspaceState,
  type SideBySidePricingRow,
  type SkillActionButton,
  type TaskStatus,
  type WorkflowChainId,
  type WorkforceAgentId,
  type WorkforceTask,
} from '../../shared/workforce/index';
import {
  DEFAULT_MARKET_INTEL,
  EGYPT_EXPANSION_BLUEPRINTS,
  analyzeCompetitivePricing,
  buildMarketPriceAlerts,
  fetchLiveGitHubAgentRuns,
  fetchMarketIntelSnapshot,
  formatEgpExact,
  loadCustomAgents,
  loadCustomCompetitors,
  loadLastPriceBaseline,
  loadPricingSettings,
  mergeAllCompetitors,
  saveCustomAgents,
  saveCustomCompetitors,
  saveLastPriceBaseline,
  savePricingSettings,
  scanCompetitorUrlsViaServer,
  type CompetitorStoreListing,
  type CustomHiredAgent,
  type EgyptExpansionBlueprint,
  type GitHubWorkflowRunInfo,
  type MarketIntelSnapshot,
  type PreviousPriceBaseline,
  type PricingStrategySettings,
} from '../services/aiAgentsService';
import {
  buildLiveStoreContextFromAdmin,
  dispatchWorkforceHandoff,
  executeWorkforceSkill,
  fetchWorkforceState,
  regenerateDailyStandupTasks,
  resolveWorkforceApproval,
  runWorkforceChain,
  runWorkforceExecutiveCommand,
  runWorkforceHeartbeat,
  updateWorkforceHandoffStatus,
  updateWorkforceOwnerContext,
  updateWorkforcePricingConfig,
  updateWorkforceSettings,
  updateWorkforceTaskStatus,
} from '../services/workforceClient';
import {
  AdminAiOfficeCanvas,
  type OfficeDeskStation,
  type OfficeHandoffCard,
} from './AdminAiOfficeCanvas';
import { AdminAgentDetailPage } from './AdminAgentDetailPage';
import {
  AdminAiAlertsLogsSidebar,
  type SidebarAlertItem,
  type SidebarLogItem,
} from './AdminAiAlertsLogsSidebar';
import {
  fetchLatestCloudHeartbeatTelemetry,
  subscribeWorkforceCloudState,
  type CloudHeartbeatTelemetry,
} from '../services/workforceCloudSync';
import { AdminCeoMissionBoard } from './workforce/AdminCeoMissionBoard';
import { AdminLiveMeshVisualizer } from './workforce/AdminLiveMeshVisualizer';
import { AdminWorkforceAgentView } from './workforce/AdminWorkforceAgentView';
import { AdminWorkforceCommandConsole } from './workforce/AdminWorkforceCommandConsole';
import { WorkforceMuiProvider } from './workforce/WorkforceMuiProvider';

const LazyAdminCompetitorsIntelPanel = lazy(() =>
  import('./AdminCompetitorsIntelPanel').then((m) => ({ default: m.AdminCompetitorsIntelPanel })),
);
const LazyAdminAccountsSlaPanel = lazy(() =>
  import('./workforce/AdminAccountsSlaPanel').then((m) => ({ default: m.AdminAccountsSlaPanel })),
);
const LazyAdminCreativeStudioPanel = lazy(() =>
  import('./workforce/AdminCreativeStudioPanel').then((m) => ({ default: m.AdminCreativeStudioPanel })),
);
const LazyAdminExecutiveAnalyticsPanel = lazy(() =>
  import('./workforce/AdminExecutiveAnalyticsPanel').then((m) => ({
    default: m.AdminExecutiveAnalyticsPanel,
  })),
);
const LazyAdminNewsRadarStudioPanel = lazy(() =>
  import('./workforce/AdminNewsRadarStudioPanel').then((m) => ({
    default: m.AdminNewsRadarStudioPanel,
  })),
);
const LazyAdminQaSecurityPanel = lazy(() =>
  import('./workforce/AdminQaSecurityPanel').then((m) => ({ default: m.AdminQaSecurityPanel })),
);
const LazyAdminSeoGeoStudioPanel = lazy(() =>
  import('./workforce/AdminSeoGeoStudioPanel').then((m) => ({ default: m.AdminSeoGeoStudioPanel })),
);
const LazyAdminSideBySidePricingStudio = lazy(() =>
  import('./workforce/AdminSideBySidePricingStudio').then((m) => ({
    default: m.AdminSideBySidePricingStudio,
  })),
);
const LazyAdminSocialCampaignStudio = lazy(() =>
  import('./workforce/AdminSocialCampaignStudio').then((m) => ({
    default: m.AdminSocialCampaignStudio,
  })),
);

const StudioLoadingFallback = (
  <div className="flex min-h-[180px] items-center justify-center rounded-[22px] border border-[#14171F]/10 bg-white/85 p-6 text-xs font-extrabold text-[#5A6476] backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/85 dark:text-[#A4AEBF]">
    جاري تحميل استوديو القسم...
  </div>
);
import {
  UC_CATALOG,
  formatEgp,
  type CouponOffer,
  type CustomerReview,
  type SiteContentConfig,
  type StoreOrder,
  type StoreSettings,
} from '../utils/storeData';

const CORE_WORKFORCE_IDS = new Set<string>(WORKFORCE_AGENT_ORDER);

function isWorkforceAgentId(id: string): id is WorkforceAgentId {
  return CORE_WORKFORCE_IDS.has(id);
}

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

type WarRoomTopTab = 'hq' | 'missions' | 'mesh' | 'console';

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
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null);
  const [warRoomTab, setWarRoomTab] = useState<WarRoomTopTab>('hq');
  const [pricingViewMode, setPricingViewMode] = useState<'side_by_side' | 'luxury_cards'>(
    'side_by_side',
  );

  // Market & Competitors live state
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
  const [scanningUrls, setScanningUrls] = useState<string[]>([]);
  const [dismissedAlertIds, setDismissedAlertIds] = useState<string[]>([]);
  const lastLiveScanAtRef = useRef<number>(0);

  // Workforce OS live state
  const [loadingCloud, setLoadingCloud] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [backendConnected, setBackendConnected] = useState(false);
  const [serverAiReady, setServerAiReady] = useState(false);
  const [firestoreSynced, setFirestoreSynced] = useState(false);
  const [cloudTelemetry, setCloudTelemetry] = useState<CloudHeartbeatTelemetry | null>(null);
  const [autoSlaWatchEnabled, setAutoSlaWatchEnabled] = useState(true);
  const [activeChainProgress, setActiveChainProgress] = useState<{
    chainId: WorkflowChainId;
    titleAr: string;
    steps: ReadonlyArray<{ agentId: WorkforceAgentId; labelAr: string; done: boolean }>;
  } | null>(null);
  const [lastCommandOutcome, setLastCommandOutcome] = useState<Omit<
    CommandRoutingOutcome,
    'state'
  > | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Hire Custom Game/Subscription Agent Modal
  const [showHireModal, setShowHireModal] = useState(false);
  const [customRoleDraft, setCustomRoleDraft] = useState('');
  const [customProductDraft, setCustomProductDraft] = useState('');
  const [customCostDraft, setCustomCostDraft] = useState('200');
  const [customPriceDraft, setCustomPriceDraft] = useState('240');

  // Auto-dismiss green success notifications after 5 seconds
  useEffect(() => {
    if (!notice || notice.type !== 'success') return;
    const timer = window.setTimeout(() => {
      setNotice((cur) => (cur === notice ? null : cur));
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const allCompetitors = useMemo(
    () => mergeAllCompetitors(marketIntel.competitors, customCompetitors),
    [marketIntel.competitors, customCompetitors],
  );

  const storePricesByPack = useMemo(() => {
    const map: Record<string, number> = {};
    for (const pack of UC_CATALOG) {
      const override = siteContent.packageOverrides?.[pack.id]?.priceEgp;
      map[pack.id] =
        typeof override === 'number' && Number.isFinite(override) && override > 0
          ? override
          : pack.priceEgp;
    }
    return map;
  }, [siteContent.packageOverrides]);

  const liveContext = useMemo(
    () =>
      buildLiveStoreContextFromAdmin({
        orders,
        coupons,
        reviews,
        storeSettings,
        marketIntel,
        pricingSettings,
        allCompetitors,
        storePricesByPack,
      }),
    [
      orders,
      coupons,
      reviews,
      storeSettings,
      marketIntel,
      pricingSettings,
      allCompetitors,
      storePricesByPack,
    ],
  );

  const [workforceState, setWorkforceState] = useState<SharedWorkspaceState>(() =>
    createInitialWorkspaceState(liveContext),
  );

  // Legacy competitive pricing analysis (powers the user's Luxury PUBG-Backdrop 20+ Competitors Panel)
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

  // Deterministic Side-by-Side Matrix (powers Pricing Engine alerts & KPI bubbles)
  const sideBySideMatrix = useMemo(
    () => PricingEngine.buildMatrix(liveContext.midasbuyTiers, workforceState.pricingConfig),
    [liveContext.midasbuyTiers, workforceState.pricingConfig],
  );

  const refreshCloudTelemetry = useCallback(
    async (forceLive = false) => {
      setLoadingCloud(true);
      try {
        const [runs, intel, wfRes] = await Promise.all([
          fetchLiveGitHubAgentRuns(),
          fetchMarketIntelSnapshot(forceLive),
          fetchWorkforceState(liveContext),
        ]);
        lastLiveScanAtRef.current = Date.now();
        setGithubRuns(runs);
        setMarketIntel(intel);
        setWorkforceState(wfRes.state);
        setBackendConnected(wfRes.backendConnected);
        setServerAiReady(Boolean(wfRes.serverAiReady));

        const freshCosts: Record<string, number> = {};
        for (const t of intel.tiers) {
          if (t.midasbuyEgCostEgp > 0) freshCosts[t.packageId] = t.midasbuyEgCostEgp;
        }
        const detectedDisc = intel.midasbuyOfficial?.detectedGlobalDiscountPct ?? 0;
        const existingBaseline = loadLastPriceBaseline();
        if (!existingBaseline && Object.keys(freshCosts).length > 0) {
          const initBase: PreviousPriceBaseline = {
            savedAt: new Date().toISOString(),
            midasbuyCostsByPack: freshCosts,
            detectedDiscountPct: detectedDisc,
          };
          setPreviousBaseline(initBase);
          saveLastPriceBaseline(initBase);
        } else if (forceLive && Object.keys(freshCosts).length > 0) {
          saveLastPriceBaseline({
            savedAt: new Date().toISOString(),
            midasbuyCostsByPack: freshCosts,
            detectedDiscountPct: detectedDisc,
          });
        }

        if (forceLive && detectedDisc >= 1) {
          setNotice({
            type: 'success',
            text: `تم رصد وتطبيق خصم Midasbuy مصر الحي (-${detectedDisc}%) تلقائياً على كل الأسعار والأرباح!`,
          });
        }
      } finally {
        setLoadingCloud(false);
      }
    },
    [liveContext],
  );

  useEffect(() => {
    void refreshCloudTelemetry(false);
    void fetchLatestCloudHeartbeatTelemetry().then((t) => {
      if (t) setCloudTelemetry(t);
    });
    const unsub = subscribeWorkforceCloudState(
      (cloudState) => {
        setWorkforceState((prev) =>
          Date.parse(cloudState.updatedAt) > Date.parse(prev.updatedAt) ? cloudState : prev,
        );
      },
      (connected) => setFirestoreSynced(connected),
    );
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-SLA 60s Watchdog pulse while War Room is open
  useEffect(() => {
    if (!autoSlaWatchEnabled) return;
    const timer = window.setInterval(() => {
      const delayed = orders.filter(
        (o) =>
          (o.status === 'pending_review' || o.status === 'processing') &&
          Date.now() - Date.parse(o.createdAtIso) >= 10 * 60_000,
      );
      if (delayed.length > 0) {
        setNotice({
          type: 'error',
          text: `مراقب SLA التلقائي: يوجد ${delayed.length} طلب متأخر فوق 10 دقائق — افتح قسم الحسابات لطمأنة العميل.`,
        });
      }
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [autoSlaWatchEnabled, orders]);

  useEffect(() => {
    if (activeAgentId === 'pricing' && Date.now() - lastLiveScanAtRef.current > 90_000) {
      void refreshCloudTelemetry(false);
    }
  }, [activeAgentId, refreshCloudTelemetry]);

  // --- Storefront Write Actions (Prices & Banner) ---
  const handleApplySinglePrice = (packageId: string, newPriceEgp: number, labelAr?: string) => {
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
      text: `تم اعتماد سعر ${labelAr || packageId} (${formatEgp(newPriceEgp)}) في المتجر مباشرة.`,
    });
  };

  const handleApplyBatchPrices = (pricesByPack: Record<string, number>) => {
    if (!onSaveSiteContent) return;
    const nextOverrides = { ...siteContent.packageOverrides };
    let count = 0;
    for (const [packId, price] of Object.entries(pricesByPack)) {
      if (typeof price === 'number' && Number.isFinite(price) && price > 0) {
        nextOverrides[packId] = { ...(nextOverrides[packId] ?? {}), priceEgp: Math.round(price) };
        count += 1;
      }
    }
    onSaveSiteContent({ ...siteContent, packageOverrides: nextOverrides });
    setNotice({
      type: 'success',
      text: `تم تحديث أسعار ${count} باقات بالأسعار التنافسية المدققة في المتجر فوراً.`,
    });
  };

  const handleApplyAllRecommendedFromMatrix = () => {
    const map: Record<string, number> = {};
    for (const row of sideBySideMatrix) {
      map[row.packageId] = row.recommendedSellingPriceEgp;
    }
    handleApplyBatchPrices(map);
  };

  const handleApplyBannerText = (bannerText: string) => {
    if (!onSaveSiteContent || !bannerText.trim()) return;
    onSaveSiteContent({
      ...siteContent,
      announcementEnabled: true,
      announcementText: bannerText.trim().slice(0, 180),
    });
    setNotice({
      type: 'success',
      text: 'تم اعتماد وتفعيل الشريط الإعلاني الجديد في المتجر مباشرة.',
    });
  };

  // --- Workforce OS Async Actions ---
  const handleExecuteSkill = async (
    agentId: WorkforceAgentId,
    skillId: string,
    params: Record<string, unknown>,
    enhanceWithAi: boolean,
  ) => {
    setBusyKey(`skill-${agentId}-${skillId}`);
    try {
      const res = await executeWorkforceSkill(workforceState, liveContext, {
        agentId,
        skillId,
        params,
        enhanceWithAi,
      });
      setWorkforceState(res.state);
      setBackendConnected(res.backendConnected);
      const log = res.extra?.log;
      setNotice({
        type: log?.status === 'escalated' ? 'error' : 'success',
        text: log
          ? `${WORKFORCE_AGENT_PROFILES[agentId].shortTitleAr}: ${log.output.headlineAr}`
          : 'تم تنفيذ المهارة بنجاح.',
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleRunChain = async (chainId: WorkflowChainId) => {
    setBusyKey(`chain-${chainId}`);
    const stepDefs: Record<
      WorkflowChainId,
      { titleAr: string; steps: Array<{ agentId: WorkforceAgentId; labelAr: string }> }
    > = {
      midasbuy_promo_to_campaign: {
        titleAr: 'Chain A: خصم Midasbuy ← حملة كاملة وموافقة المالك',
        steps: [
          { agentId: 'news_radar', labelAr: 'رصد خصم Midasbuy' },
          { agentId: 'pricing', labelAr: 'مصفوفة الربحية' },
          { agentId: 'qa_security', labelAr: 'تدقيق QA حتمي' },
          { agentId: 'graphic', labelAr: 'برومبت وألوان ذكية' },
          { agentId: 'social', labelAr: 'منشور الذروة' },
          { agentId: 'seo_geo', labelAr: 'تحديث JSON-LD' },
        ],
      },
      delayed_order_rescue: {
        titleAr: 'Chain B: إنقاذ الطلبات المتأخرة والشراء الذكي',
        steps: [
          { agentId: 'accounts', labelAr: 'رصد SLA وطمأنة واتساب' },
          { agentId: 'accounts', labelAr: 'أرخص مصدر شراء اليوم' },
          { agentId: 'qa_security', labelAr: 'فحص مراجع التحويل' },
          { agentId: 'ceo', labelAr: 'تسجيل تقرير الـ SLA' },
        ],
      },
      autonomous_daily_growth_sprint: {
        titleAr: 'Chain C: سبرنت النمو اليومي الذاتي (22 مهمة)',
        steps: [
          { agentId: 'news_radar', labelAr: 'النشرة الصباحية' },
          { agentId: 'pricing', labelAr: 'حارس الأسعار' },
          { agentId: 'ceo', labelAr: 'توليد 22 مهمة' },
          { agentId: 'orchestrator', labelAr: 'ترتيب الاعتماديات' },
          { agentId: 'qa_security', labelAr: 'اعتماد ما قبل النشر' },
        ],
      },
    };
    const meta = stepDefs[chainId];
    setActiveChainProgress({
      chainId,
      titleAr: meta.titleAr,
      steps: meta.steps.map((s) => ({ ...s, done: false })),
    });
    try {
      const res = await runWorkforceChain(workforceState, liveContext, chainId);
      setWorkforceState(res.state);
      setBackendConnected(res.backendConnected);
      setActiveChainProgress({
        chainId,
        titleAr: res.extra?.titleAr || meta.titleAr,
        steps: meta.steps.map((s) => ({ ...s, done: true })),
      });
      setNotice({
        type: 'success',
        text: res.extra
          ? `${res.extra.titleAr} — نُفذت ${res.extra.executedCount} مهارات و${res.extra.handoffsCreated} تسليمات بين الأقسام!`
          : 'تم تشغيل السلسلة بنجاح.',
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleRunHeartbeat = async (phase: HeartbeatPhase) => {
    setBusyKey(`hb-${phase}`);
    try {
      const res = await runWorkforceHeartbeat(workforceState, liveContext, phase);
      setWorkforceState(res.state);
      setBackendConnected(res.backendConnected);
      setNotice({
        type: 'success',
        text: res.extra?.summaryAr || 'تم تنفيذ دورة النبض بنجاح.',
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleRunStandup = async (focusGoal: string, taskCount: number) => {
    setBusyKey('standup');
    try {
      const res = await regenerateDailyStandupTasks(workforceState, liveContext, focusGoal, taskCount);
      setWorkforceState(res.state);
      setBackendConnected(res.backendConnected);
      setNotice({
        type: 'success',
        text: `المدير التنفيذي ولّد ${res.state.tasks.length} مهمة يومية جديدة موزعة على كل الأقسام.`,
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleRunExecutiveCommand = async (command: string) => {
    setBusyKey('command');
    try {
      const res = await runWorkforceExecutiveCommand(workforceState, liveContext, command);
      setWorkforceState(res.state);
      setBackendConnected(res.backendConnected);
      if (res.extra?.outcome) {
        setLastCommandOutcome(res.extra.outcome);
        setNotice({
          type: 'success',
          text: `${WORKFORCE_AGENT_PROFILES[res.extra.outcome.routedAgentId].shortTitleAr}: ${res.extra.outcome.headlineAr}`,
        });
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleExecuteTaskSkill = async (task: WorkforceTask) => {
    if (!task.skillId) return;
    setBusyKey(`task-${task.id}`);
    try {
      const res = await executeWorkforceSkill(workforceState, liveContext, {
        agentId: task.assignedAgent,
        skillId: task.skillId,
        params: {},
      });
      setWorkforceState(res.state);
      setNotice({
        type: 'success',
        text: `نُفّذت مهمة «${task.title}» عبر ${WORKFORCE_AGENT_PROFILES[task.assignedAgent].shortTitleAr}.`,
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleToggleTaskStatus = async (taskId: string, nextStatus: TaskStatus) => {
    const res = await updateWorkforceTaskStatus(workforceState, taskId, nextStatus);
    setWorkforceState(res.state);
  };

  const handleDispatchHandoff = async (
    fromAgent: WorkforceAgentId,
    toAgent: WorkforceAgentId,
    subjectAr: string,
    summaryAr: string,
    payload?: Record<string, unknown>,
  ) => {
    const res = await dispatchWorkforceHandoff(workforceState, {
      fromAgent,
      toAgent,
      subjectAr,
      summaryAr,
      payload,
    });
    setWorkforceState(res.state);
    setNotice({
      type: 'success',
      text: `تم التسليم الحي إلى ${WORKFORCE_AGENT_PROFILES[toAgent].shortTitleAr}: ${subjectAr}`,
    });
  };

  const handleUpdateHandoffStatus = async (handoffId: string, status: AgentHandoff['status']) => {
    const res = await updateWorkforceHandoffStatus(workforceState, handoffId, status);
    setWorkforceState(res.state);
  };

  const handleResolveApproval = async (
    item: PendingApprovalItem,
    decision: 'approved' | 'rejected',
  ) => {
    if (decision === 'approved') {
      if (
        item.actionKind === 'apply_price' &&
        typeof item.payload.packageId === 'string' &&
        typeof item.payload.priceEgp === 'number'
      ) {
        handleApplySinglePrice(item.payload.packageId, item.payload.priceEgp);
      } else if (item.actionKind === 'apply_all_prices' && item.payload.pricesByPack) {
        handleApplyBatchPrices(item.payload.pricesByPack as Record<string, number>);
      } else if (item.actionKind === 'apply_banner' && typeof item.payload.bannerText === 'string') {
        handleApplyBannerText(item.payload.bannerText);
      } else if (item.actionKind === 'copy_text' && typeof item.payload.text === 'string') {
        navigator.clipboard?.writeText(item.payload.text).catch(() => {});
      }
    }
    const res = await resolveWorkforceApproval(workforceState, item.id, decision);
    setWorkforceState(res.state);
    if (decision === 'rejected') {
      setNotice({ type: 'success', text: `تم تجاهل القرار: ${item.titleAr}` });
    }
  };

  const handleSkillActionTrigger = (action: SkillActionButton, fromAgent: WorkforceAgentId) => {
    if (
      action.kind === 'apply_price' &&
      typeof action.payload?.packageId === 'string' &&
      typeof action.payload?.priceEgp === 'number'
    ) {
      handleApplySinglePrice(action.payload.packageId, action.payload.priceEgp);
      return;
    }
    if (action.kind === 'apply_all_prices' && action.payload?.pricesByPack) {
      handleApplyBatchPrices(action.payload.pricesByPack as Record<string, number>);
      return;
    }
    if (action.kind === 'apply_banner' && typeof action.payload?.bannerText === 'string') {
      handleApplyBannerText(action.payload.bannerText);
      return;
    }
    if (action.kind === 'copy_text' && typeof action.payload?.text === 'string') {
      navigator.clipboard?.writeText(action.payload.text).catch(() => {});
      setNotice({ type: 'success', text: 'تم نسخ المحتوى إلى الحافظة بنجاح.' });
      return;
    }
    if (action.kind === 'handoff' && action.targetAgent) {
      void handleDispatchHandoff(
        fromAgent,
        action.targetAgent,
        action.labelAr,
        `تسليم مباشر من ${WORKFORCE_AGENT_PROFILES[fromAgent].shortTitleAr}`,
        action.payload,
      );
    }
  };

  const handleUpdateWorkforcePricingConfig = async (patch: Partial<PricingEngineConfig>) => {
    const res = await updateWorkforcePricingConfig(workforceState, liveContext, patch);
    setWorkforceState(res.state);
  };

  const handleUpdateOwnerFocus = async (currentFocusAr: string, activeGoalAr: string) => {
    const res = await updateWorkforceOwnerContext(workforceState, {
      currentFocusAr,
      activeGoalAr,
    });
    setWorkforceState(res.state);
    setNotice({
      type: 'success',
      text: 'تم بث تركيزك وهدفك الحالي للذاكرة المشتركة لكل الـ 9 وكلاء!',
    });
  };

  // --- Legacy Competitors Panel Callbacks (Kept 100% Intact) ---
  const handleUpdateLegacyPricingSettings = (patch: Partial<PricingStrategySettings>) => {
    const next = { ...pricingSettings, ...patch };
    setPricingSettings(next);
    savePricingSettings(next);
  };

  const handleScanCompetitorUrls = async (urls: readonly string[]) => {
    if (urls.length === 0) return;
    setScanningUrls((prev) => Array.from(new Set([...prev, ...urls])));
    try {
      const results = await scanCompetitorUrlsViaServer(urls);
      const updated = customCompetitors.map((comp) => {
        const hit = results.find((r) => r.url === comp.url);
        if (!hit || !hit.ok || Object.keys(hit.prices).length === 0) return comp;
        return {
          ...comp,
          prices: { ...comp.prices, ...hit.prices },
          lastCheckedAt: hit.checkedAt,
        };
      });
      setCustomCompetitors(updated);
      saveCustomCompetitors(updated);
      setNotice({
        type: 'success',
        text: `تم فحص ${results.length} رابط منافس وتحديث الأسعار المكتشفة.`,
      });
    } finally {
      setScanningUrls((prev) => prev.filter((u) => !urls.includes(u)));
    }
  };

  const handleAddCompetitors = (items: readonly CompetitorStoreListing[], autoScan: boolean) => {
    const next = [...customCompetitors, ...items];
    setCustomCompetitors(next);
    saveCustomCompetitors(next);
    if (autoScan) {
      void handleScanCompetitorUrls(items.map((i) => i.url));
    }
  };

  const handleUpdateCompetitorPrice = (
    competitorId: string,
    packageId: string,
    priceEgp: number | null,
  ) => {
    const next = customCompetitors.map((c) => {
      if (c.id !== competitorId) return c;
      const prices = { ...c.prices };
      if (priceEgp === null) delete prices[packageId];
      else prices[packageId] = priceEgp;
      return { ...c, prices, lastCheckedAt: new Date().toISOString() };
    });
    setCustomCompetitors(next);
    saveCustomCompetitors(next);
  };

  const handleDeleteCompetitor = (competitorId: string) => {
    const next = customCompetitors.filter((c) => c.id !== competitorId);
    setCustomCompetitors(next);
    saveCustomCompetitors(next);
  };

  // --- Custom Hired Agents ---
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
    setNotice({ type: 'success', text: `تم تعيين «${newAgent.roleTitleAr}» وإضافة مكتبه في المقر!` });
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
      notesAr: `إدارة التسعير والعروض والمحتوى لقسم ${product} بوسائل الدفع المصرية.`,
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

  // --- Office Canvas Stations (CEO + Unified 8 Core Agents + Custom Agents) ---
  const countOpenTasks = (id: WorkforceAgentId) =>
    workforceState.tasks.filter((t) => t.assignedAgent === id && t.status !== 'completed').length;

  const delayedOrdersCount = useMemo(
    () =>
      orders.filter(
        (o) =>
          (o.status === 'pending_review' || o.status === 'processing') &&
          Date.now() - Date.parse(o.createdAtIso) >= 10 * 60_000,
      ).length,
    [orders],
  );

  const lossPacksCount = sideBySideMatrix.filter((r) => r.isLossAlert).length;
  const p60 = sideBySideMatrix.find((r) => r.packageId === 'uc-60') ?? sideBySideMatrix[0];
  const p660 = sideBySideMatrix.find((r) => r.packageId === 'uc-660') ?? sideBySideMatrix[2];

  const ceoStation: OfficeDeskStation = {
    id: 'ceo',
    roleTitleAr: WORKFORCE_AGENT_PROFILES.ceo.roleTitleAr,
    departmentAr: WORKFORCE_AGENT_PROFILES.ceo.departmentAr,
    liveBubbleAr: `${workforceState.tasks.length} مهمة يومية ذاتية موزعة · ${workforceState.pendingApprovals.filter((a) => a.status === 'pending').length} موافقات بانتظارك · تركيز اليوم: ${workforceState.ownerContext.currentFocusAr}`,
    kpiAr: `${WORKFORCE_AGENT_PROFILES.ceo.skills.length} مهارات تنفيذية · 3 سلاسل مترابطة`,
    openTasksCount: workforceState.tasks.filter((t) => t.status !== 'completed').length,
    status: 'active',
    wing: 'executive',
  };

  const coreStations: OfficeDeskStation[] = (
    ['orchestrator', 'pricing', 'news_radar', 'graphic', 'social', 'accounts', 'seo_geo', 'qa_security'] as const
  ).map((id) => {
    const meta = WORKFORCE_AGENT_PROFILES[id];
    const pendingIn = workforceState.handoffs.filter((h) => h.toAgent === id && h.status !== 'completed').length;
    let bubble = meta.missionAr;
    let status: OfficeDeskStation['status'] = loadingCloud ? 'working' : 'active';

    if (id === 'orchestrator') {
      bubble = `يربط الـ 9 أقسام · ${workforceState.handoffs.length} تسليمات مسجلة · جاهز لتشغيل السلاسل A / B / C`;
    } else if (id === 'pricing') {
      bubble =
        lossPacksCount > 0
          ? `تنبيه: ${lossPacksCount} باقة بهامش منخفض · 660 UC تكلفة ${formatEgpExact(p660?.effectiveLandedCostEgp ?? 479.99)}`
          : `Midasbuy (-${p60?.midasbuyDiscountPct ?? 5.88}%) · 60 UC=${formatEgpExact(p60?.effectiveLandedCostEgp ?? 47.99)} · 660 UC=${formatEgpExact(p660?.effectiveLandedCostEgp ?? 479.99)}`;
      if (lossPacksCount > 0) status = 'alert';
    } else if (id === 'news_radar') {
      bubble = workforceState.marketIntel[0]?.titleAr || 'يرصد تحديثات ببجي وخصومات Midasbuy والمنافسين لحظياً';
    } else if (id === 'graphic') {
      bubble = '4 باليتات ألعاب ذكية (خارج رتابة الأحمر) + برومبتات مربوطة بأسعار Midasbuy الحية';
    } else if (id === 'social') {
      bubble = 'عروض ذروة مصر (9–11م) + سكريبتات Reels + خطة التوسع لألعاب جديدة';
    } else if (id === 'accounts') {
      bubble =
        delayedOrdersCount > 0
          ? `إنذار SLA: ${delayedOrdersCount} طلب متأخر فوق 10 دقائق — رسائل طمأنة واتساب جاهزة!`
          : `سرعة التسليم ممتازة · أرخص شراء اليوم: Midasbuy مصر · ${orders.length} طلب مسجل`;
      if (delayedOrdersCount > 0) status = 'alert';
    } else if (id === 'seo_geo') {
      bubble = `ProductGroup + ${reviews.length} تقييمات حية بالـ Build · تقوية ثقة redpowe.app في Gemini وجوجل`;
    } else if (id === 'qa_security') {
      bubble = `تدقيق PricingEngine الحتمي + فحص مراجع التحويل وحماية RBAC (${githubRuns.length} فحوص سحابية)`;
    }

    return {
      id,
      roleTitleAr: meta.shortTitleAr,
      departmentAr: meta.departmentAr,
      liveBubbleAr: bubble,
      kpiAr: `${meta.skills.length} مهارات حقيقية${pendingIn > 0 ? ` · ${pendingIn} تسليم وارد` : ''}`,
      openTasksCount: countOpenTasks(id),
      status,
      wing: id === 'pricing' || id === 'graphic' || id === 'social' ? 'commercial' : 'operations',
    };
  });

  const customStations: OfficeDeskStation[] = customAgents.map((a) => ({
    id: a.id,
    roleTitleAr: a.roleTitleAr,
    departmentAr: a.departmentAr,
    liveBubbleAr: `${a.targetProductAr} · تكلفة ${formatEgp(a.avgCostEgp)} ← بيع ${formatEgp(a.targetPriceEgp)}`,
    kpiAr: `ربح +${formatEgp(Math.max(0, a.targetPriceEgp - a.avgCostEgp))}`,
    openTasksCount: 0,
    status: 'active',
    wing: 'commercial',
  }));

  const officeHandoffs: OfficeHandoffCard[] = workforceState.handoffs.slice(0, 6).map((h) => ({
    id: h.id,
    fromNameAr: WORKFORCE_AGENT_PROFILES[h.fromAgent].shortTitleAr,
    toNameAr: WORKFORCE_AGENT_PROFILES[h.toAgent].shortTitleAr,
    toAgentId: h.toAgent,
    messageAr: `${h.subjectAr} — ${h.summaryAr}`,
  }));

  // --- Far-Left Fixed Twin Sidebar Alerts & Logs ---
  const sidebarAlerts: SidebarAlertItem[] = useMemo(() => {
    const marketAlerts = buildMarketPriceAlerts({
      marketIntel,
      pricingRows,
      settings: pricingSettings,
      allCompetitors,
    }).map<SidebarAlertItem>((a) => ({
      id: a.id,
      severity: a.severity === 'opportunity' ? 'info' : a.severity,
      badgeAr: a.badgeAr,
      titleAr: a.titleAr,
      detailAr: a.detailAr,
      targetAgentId: a.targetAgentId === 'midasbuy' ? 'pricing' : a.targetAgentId,
      actionLabelAr: a.actionLabelAr,
    }));

    const slaAlerts: SidebarAlertItem[] =
      delayedOrdersCount > 0
        ? [
            {
              id: 'alert-sla-delay',
              severity: 'critical',
              badgeAr: 'تأخر SLA',
              titleAr: `${delayedOrdersCount} طلب تجاوز 10 دقائق انتظار`,
              detailAr: 'افتح قسم الحسابات لإرسال رسالة طمأنة واتساب للعميل بضغطة زر.',
              targetAgentId: 'accounts',
              actionLabelAr: 'فتح طوارئ الحسابات',
            },
          ]
        : [];

    return [...slaAlerts, ...marketAlerts].filter((a) => !dismissedAlertIds.includes(a.id));
  }, [marketIntel, pricingRows, pricingSettings, allCompetitors, delayedOrdersCount, dismissedAlertIds]);

  const sidebarLogs: SidebarLogItem[] = useMemo(() => {
    return workforceState.events.slice(0, 20).map((ev) => ({
      id: ev.id,
      agentId: ev.sourceAgent === 'owner' || ev.sourceAgent === 'system' ? 'ceo' : ev.sourceAgent,
      agentNameAr:
        ev.sourceAgent === 'owner'
          ? 'المالك'
          : ev.sourceAgent === 'system'
            ? 'النظام'
            : WORKFORCE_AGENT_PROFILES[ev.sourceAgent]?.shortTitleAr ?? 'النظام',
      messageAr: ev.messageAr,
      timeLabelAr: new Date(ev.timestamp).toLocaleTimeString('ar-EG', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      level:
        ev.severity === 'critical'
          ? 'alert'
          : ev.severity === 'warn'
            ? 'warn'
            : ev.severity === 'success'
              ? 'success'
              : 'info',
    }));
  }, [workforceState.events]);

  // --- Specialized Department Workspace Content (Code-Split Lazy Studios) ---
  const renderSpecializedWorkspace = (id: WorkforceAgentId) => {
    if (id === 'ceo') {
      return (
        <div className="space-y-4">
          <Suspense fallback={StudioLoadingFallback}>
            <LazyAdminExecutiveAnalyticsPanel
              liveContext={liveContext}
              pricingConfig={workforceState.pricingConfig}
            />
          </Suspense>
          <AdminCeoMissionBoard
            state={workforceState}
            busyKey={busyKey}
            backendConnected={backendConnected}
            onRunStandup={(goal, count) => void handleRunStandup(goal, count)}
            onRunHeartbeat={(phase) => void handleRunHeartbeat(phase)}
            onRunChain={(chainId) => void handleRunChain(chainId)}
            onExecuteTaskSkill={(task) => void handleExecuteTaskSkill(task)}
            onToggleTaskStatus={(taskId, st) => void handleToggleTaskStatus(taskId, st)}
            onResolveApproval={(item, dec) => void handleResolveApproval(item, dec)}
            onUpdateOwnerFocus={(f, g) => void handleUpdateOwnerFocus(f, g)}
            onOpenAgent={(target) => setActiveAgentId(target)}
          />
        </div>
      );
    }

    if (id === 'pricing') {
      return (
        <div className="space-y-4">
          {/* Centered Material UI Sub-Navigation for Pricing & Competitors */}
          <div className="flex justify-center">
            <div className="inline-flex overflow-hidden rounded-2xl border border-[#14171F]/10 bg-white/90 px-2 py-1 shadow-2xs backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/90">
              <Tabs
                value={pricingViewMode}
                onChange={(_, val: 'side_by_side' | 'luxury_cards') => setPricingViewMode(val)}
                aria-label="تبديل وضع التسعير"
                sx={{ minHeight: 38 }}
              >
                <Tab
                  value="side_by_side"
                  label="خريطة التسعير وكروت Midasbuy"
                  sx={{ minHeight: 38, py: 0.75 }}
                />
                <Tab
                  value="luxury_cards"
                  label={`رادار الـ ${allCompetitors.length} منافس`}
                  sx={{ minHeight: 38, py: 0.75 }}
                />
              </Tabs>
            </div>
          </div>

          <Suspense fallback={StudioLoadingFallback}>
            {pricingViewMode === 'side_by_side' ? (
              <LazyAdminSideBySidePricingStudio
                liveContext={liveContext}
                pricingConfig={workforceState.pricingConfig}
                onUpdateConfig={(patch) => void handleUpdateWorkforcePricingConfig(patch)}
                onApplySinglePrice={(packId, price) => handleApplySinglePrice(packId, price)}
                onApplyAllPrices={handleApplyBatchPrices}
                onHandoffToCreative={(matrix: readonly SideBySidePricingRow[]) =>
                  void handleDispatchHandoff(
                    'pricing',
                    'graphic',
                    'تسليم مصفوفة الأسعار المدققة لتصميم العروض',
                    `تم اعتماد ${matrix.length} باقات — جاهز لإنتاج تصاميم بـ QR Code ومنشورات الذروة.`,
                    { matrixCount: matrix.length },
                  )
                }
              />
            ) : (
              <LazyAdminCompetitorsIntelPanel
                pricingRows={pricingRows}
                pricingSettings={pricingSettings}
                competitors={allCompetitors}
                scanningUrls={scanningUrls}
                onUpdatePricingConfig={handleUpdateLegacyPricingSettings}
                onApplyRecommendedPrice={handleApplySinglePrice}
                onApplyAllRecommendedPrices={handleApplyAllRecommendedFromMatrix}
                onAddCompetitors={handleAddCompetitors}
                onUpdateCompetitorPrice={handleUpdateCompetitorPrice}
                onDeleteCompetitor={handleDeleteCompetitor}
                onScanCompetitorUrls={handleScanCompetitorUrls}
              />
            )}
          </Suspense>
        </div>
      );
    }

    if (id === 'orchestrator') {
      return (
        <AdminLiveMeshVisualizer
          state={workforceState}
          cloudTelemetry={cloudTelemetry}
          firestoreSynced={firestoreSynced}
          backendConnected={backendConnected}
          autoSlaWatchEnabled={autoSlaWatchEnabled}
          activeChainProgress={activeChainProgress}
          onToggleAutoSlaWatch={setAutoSlaWatchEnabled}
          onRunChain={(chainId) => void handleRunChain(chainId)}
          onOpenAgent={(target) => setActiveAgentId(target)}
        />
      );
    }

    if (id === 'accounts') {
      return (
        <Suspense fallback={StudioLoadingFallback}>
          <div className="space-y-4">
            <LazyAdminAccountsSlaPanel
              orders={orders}
              liveContext={liveContext}
              pricingConfig={workforceState.pricingConfig}
              autoApproveReassurance={workforceState.autoApproveRoutineReassurance}
              onToggleAutoReassurance={(enabled) => {
                void updateWorkforceSettings(workforceState, {
                  autoApproveRoutineReassurance: enabled,
                }).then((res) => setWorkforceState(res.state));
              }}
              onJumpToOrder={onJumpToOrder}
              onRunChainB={() => void handleRunChain('delayed_order_rescue')}
            />
            <LazyAdminExecutiveAnalyticsPanel
              liveContext={liveContext}
              pricingConfig={workforceState.pricingConfig}
            />
          </div>
        </Suspense>
      );
    }

    if (id === 'graphic') {
      return (
        <Suspense fallback={StudioLoadingFallback}>
          <LazyAdminCreativeStudioPanel
            liveContext={liveContext}
            pricingConfig={workforceState.pricingConfig}
            onApplyBanner={handleApplyBannerText}
            onHandoffToSocial={(summaryAr, payload) =>
              void handleDispatchHandoff(
                'graphic',
                'social',
                'تسليم بوستر HD جاهز للنشر من الاستوديو الإبداعي',
                summaryAr,
                payload,
              )
            }
          />
        </Suspense>
      );
    }

    if (id === 'social') {
      return (
        <Suspense fallback={StudioLoadingFallback}>
          <LazyAdminSocialCampaignStudio
            liveContext={liveContext}
            pricingConfig={workforceState.pricingConfig}
            onSaveCoupon={onSaveCoupon}
          />
        </Suspense>
      );
    }

    if (id === 'news_radar') {
      return (
        <Suspense fallback={StudioLoadingFallback}>
          <LazyAdminNewsRadarStudioPanel
            state={workforceState}
            busyKey={busyKey}
            onBroadcastBreakingNews={(eventTitle, urgency) =>
              void handleExecuteSkill(
                'news_radar',
                'broadcast_breaking_event_trigger',
                { eventTitle, urgency },
                false,
              )
            }
          />
        </Suspense>
      );
    }

    if (id === 'seo_geo') {
      return (
        <Suspense fallback={StudioLoadingFallback}>
          <LazyAdminSeoGeoStudioPanel
            liveContext={liveContext}
            pricingConfig={workforceState.pricingConfig}
          />
        </Suspense>
      );
    }

    if (id === 'qa_security') {
      return (
        <Suspense fallback={StudioLoadingFallback}>
          <LazyAdminQaSecurityPanel
            orders={orders}
            liveContext={liveContext}
            pricingConfig={workforceState.pricingConfig}
            githubRuns={githubRuns}
            onJumpToOrder={onJumpToOrder}
            onFixAllPrices={handleApplyAllRecommendedFromMatrix}
          />
        </Suspense>
      );
    }

    return undefined;
  };

  const openTasksTotal = workforceState.tasks.filter((t) => t.status !== 'completed').length;
  const pendingApprovalsCount = workforceState.pendingApprovals.filter((a) => a.status === 'pending').length;

  return (
    <WorkforceMuiProvider>
    <div className="space-y-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
        {/* MAIN WORKSPACE CONTENT (RIGHT/CENTER IN RTL) */}
        <div className="min-w-0 flex-1 space-y-4">
          {notice && (
            <div
              role="status"
              className={`flex items-center justify-between gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold backdrop-blur-md ${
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

          {activeAgentId === null ? (
            <div className="space-y-4">
              {/* CLEAN CENTERED MATERIAL UI TOP TAB BAR (Balanced 3-Zone Header) */}
              <div className="overflow-hidden rounded-[22px] border border-[#14171F]/10 bg-white/95 shadow-xs backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/92">
                <div className="grid grid-cols-1 items-center gap-2 px-3 py-2 sm:px-4 md:grid-cols-12">
                  {/* RIGHT ZONE (Start in RTL): Compact Live Sync Pill */}
                  <div className="hidden items-center gap-1.5 md:col-span-2 md:flex">
                    <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#15803D]/10 px-2.5 py-1 text-[10.5px] font-extrabold text-[#15803D] dark:bg-[#15803D]/20 dark:text-[#86EFAC]">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#15803D] dark:bg-[#86EFAC]" />
                      <span>{firestoreSynced ? 'مزامنة حية' : 'نشط'}</span>
                    </span>
                  </div>

                  {/* CENTER ZONE: Centered Material UI Tabs */}
                  <div className="flex justify-center md:col-span-8">
                    <Tabs
                      value={warRoomTab}
                      onChange={(_, val: WarRoomTopTab) => setWarRoomTab(val)}
                      variant="scrollable"
                      scrollButtons="auto"
                      allowScrollButtonsMobile
                      aria-label="تبويبات غرفة عمليات الوكلاء"
                      sx={{
                        '& .MuiTabs-flexContainer': { justifyContent: 'center' },
                      }}
                    >
                      <Tab
                        value="hq"
                        icon={<LayoutGrid className="h-4 w-4" />}
                        iconPosition="start"
                        label={`المقر والفريق (${coreStations.length + customStations.length + 1})`}
                      />
                      <Tab
                        value="missions"
                        icon={<ClipboardList className="h-4 w-4" />}
                        iconPosition="start"
                        label={
                          <span className="inline-flex items-center gap-1.5">
                            <span>المهام اليومية</span>
                            <Chip
                              size="small"
                              color={pendingApprovalsCount > 0 ? 'error' : 'default'}
                              label={openTasksTotal}
                              sx={{ height: 19, fontSize: '0.64rem', '& .MuiChip-label': { px: 0.8 } }}
                            />
                          </span>
                        }
                      />
                      <Tab
                        value="mesh"
                        icon={<Workflow className="h-4 w-4" />}
                        iconPosition="start"
                        label={`التدفق والسلاسل (${workforceState.handoffs.length})`}
                      />
                      <Tab
                        value="console"
                        icon={<Terminal className="h-4 w-4" />}
                        iconPosition="start"
                        label="الأوامر والتقارير"
                      />
                    </Tabs>
                  </div>

                  {/* LEFT ZONE (End in RTL): Refresh Action */}
                  <div className="flex items-center justify-end gap-1.5 md:col-span-2">
                    <Tooltip title="تحديث أسعار Midasbuy وحالة الوكلاء">
                      <IconButton
                        size="small"
                        onClick={() => void refreshCloudTelemetry(true)}
                        disabled={loadingCloud}
                        aria-label="تحديث البيانات الحية"
                      >
                        <RefreshCw className={`h-4 w-4 ${loadingCloud ? 'animate-spin text-[#990F17]' : ''}`} />
                      </IconButton>
                    </Tooltip>
                  </div>
                </div>
                {(loadingCloud || busyKey !== null) && <LinearProgress color="primary" sx={{ height: 2 }} />}
              </div>

              {/* TAB 1: HQ FLOOR & UNIFIED 9-AGENT MAGIC CARDS */}
              {warRoomTab === 'hq' && (
                <AdminAiOfficeCanvas
                  ceoStation={ceoStation}
                  stations={[...coreStations, ...customStations]}
                  handoffs={officeHandoffs}
                  totalSkillsCount={getTotalExecutableSkillsCount()}
                  midasbuyDiscountPct={p60?.midasbuyDiscountPct ?? 5.88}
                  delayedOrdersCount={delayedOrdersCount}
                  onOpenAgent={(id) => setActiveAgentId(id)}
                  onOpenHireModal={() => setShowHireModal(true)}
                  onJumpToMeshTab={() => setWarRoomTab('mesh')}
                />
              )}

              {/* TAB 2: AUTONOMOUS CEO MISSION BOARD (22+ Daily Tasks + 4 Heartbeats + Tier-2 Approvals) */}
              {warRoomTab === 'missions' && (
                <AdminCeoMissionBoard
                  state={workforceState}
                  busyKey={busyKey}
                  backendConnected={backendConnected}
                  onRunStandup={(goal, count) => void handleRunStandup(goal, count)}
                  onRunHeartbeat={(phase) => void handleRunHeartbeat(phase)}
                  onRunChain={(chainId) => void handleRunChain(chainId)}
                  onExecuteTaskSkill={(task) => void handleExecuteTaskSkill(task)}
                  onToggleTaskStatus={(taskId, st) => void handleToggleTaskStatus(taskId, st)}
                  onResolveApproval={(item, dec) => void handleResolveApproval(item, dec)}
                  onUpdateOwnerFocus={(f, g) => void handleUpdateOwnerFocus(f, g)}
                  onOpenAgent={(target) => setActiveAgentId(target)}
                />
              )}

              {/* TAB 3: MAGIC UI ANIMATED BEAM MESH + 3 CHAINS + HANDOFFS + 24/7 HEARTBEAT */}
              {warRoomTab === 'mesh' && (
                <AdminLiveMeshVisualizer
                  state={workforceState}
                  cloudTelemetry={cloudTelemetry}
                  firestoreSynced={firestoreSynced}
                  backendConnected={backendConnected}
                  autoSlaWatchEnabled={autoSlaWatchEnabled}
                  busyKey={busyKey}
                  activeChainProgress={activeChainProgress}
                  onToggleAutoSlaWatch={setAutoSlaWatchEnabled}
                  onRunChain={(chainId) => void handleRunChain(chainId)}
                  onOpenAgent={(target) => setActiveAgentId(target)}
                />
              )}

              {/* TAB 4: EXECUTIVE COMMAND CONSOLE + P&L ANALYTICS & EXCEL EXPORT */}
              {warRoomTab === 'console' && (
                <div className="space-y-4">
                  <AdminWorkforceCommandConsole
                    busy={busyKey !== null}
                    lastOutcome={lastCommandOutcome}
                    onSubmitCommand={(cmd) => void handleRunExecutiveCommand(cmd)}
                    onOpenAgent={(target) => setActiveAgentId(target)}
                  />
                  <Suspense fallback={StudioLoadingFallback}>
                    <LazyAdminExecutiveAnalyticsPanel
                      liveContext={liveContext}
                      pricingConfig={workforceState.pricingConfig}
                    />
                  </Suspense>
                </div>
              )}
            </div>
          ) : isWorkforceAgentId(activeAgentId) ? (
            <AdminWorkforceAgentView
              key={activeAgentId}
              agentId={activeAgentId}
              state={workforceState}
              busyKey={busyKey}
              loadingCloud={loadingCloud}
              serverAiReady={serverAiReady}
              specializedWorkspace={renderSpecializedWorkspace(activeAgentId)}
              onRefresh={() => void refreshCloudTelemetry(true)}
              onBackToHq={() => setActiveAgentId(null)}
              onExecuteSkill={(aid, sid, params, ai) => void handleExecuteSkill(aid, sid, params, ai)}
              onActionTrigger={handleSkillActionTrigger}
              onDispatchHandoff={(to, subj, sum) =>
                void handleDispatchHandoff(activeAgentId, to, subj, sum)
              }
              onUpdateHandoffStatus={(hid, st) => void handleUpdateHandoffStatus(hid, st)}
              onToggleTaskStatus={(tid, st) => void handleToggleTaskStatus(tid, st)}
              onExecuteTaskSkill={(task) => void handleExecuteTaskSkill(task)}
            />
          ) : (
            (() => {
              const custom = customAgents.find((a) => a.id === activeAgentId);
              if (!custom) return null;
              return (
                <AdminAgentDetailPage
                  key={custom.id}
                  agentId={custom.id}
                  customAgent={custom}
                  skills={[]}
                  tools={[]}
                  tasks={[]}
                  liveEvents={[]}
                  loadingCloud={loadingCloud}
                  onRefresh={() => void refreshCloudTelemetry(true)}
                  onBackToHq={() => setActiveAgentId(null)}
                  onToggleSkill={() => {}}
                  onAddCustomSkill={() => {}}
                  onAddCustomTool={() => {}}
                  onToggleTask={() => {}}
                  onAddTask={() => {}}
                  onDeleteCustomAgent={handleDeleteCustomAgent}
                  workspaceContent={
                    <div className="rounded-[22px] border border-[#14171F]/10 bg-white/85 p-5 backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/85">
                      <h3 className="font-display text-sm font-black">{custom.roleTitleAr}</h3>
                      <p className="mt-1 text-xs text-[#5A6476] dark:text-[#A4AEBF]">{custom.notesAr}</p>
                      <div className="mt-3 grid grid-cols-3 gap-2">
                        <div className="rounded-xl bg-[#F4F6F9] p-3 text-center dark:bg-[#0E1118]">
                          <span className="block text-[10px] text-[#6C7689]">المنتج المستهدف</span>
                          <span className="text-xs font-black">{custom.targetProductAr}</span>
                        </div>
                        <div className="rounded-xl bg-[#F4F6F9] p-3 text-center dark:bg-[#0E1118]">
                          <span className="block text-[10px] text-[#6C7689]">متوسط التكلفة</span>
                          <span className="font-mono-num text-xs font-black">{formatEgp(custom.avgCostEgp)}</span>
                        </div>
                        <div className="rounded-xl bg-[#15803D]/10 p-3 text-center">
                          <span className="block text-[10px] text-[#15803D]">صافي الربح المستهدف</span>
                          <span className="font-mono-num text-xs font-black text-[#15803D]">
                            +{formatEgp(Math.max(0, custom.targetPriceEgp - custom.avgCostEgp))}
                          </span>
                        </div>
                      </div>
                    </div>
                  }
                />
              );
            })()
          )}
        </div>

        {/* FAR-LEFT FIXED TWIN SIDEBAR (Matches Right Navigation Sidebar — Locked While Scrolling) */}
        <AdminAiAlertsLogsSidebar
          alerts={sidebarAlerts}
          liveLogs={sidebarLogs}
          competitorsCount={allCompetitors.length}
          onDismissAlert={(id) => setDismissedAlertIds((prev) => [...prev, id])}
          onOpenAgent={(id) => setActiveAgentId(id)}
          onFixLosingPrices={handleApplyAllRecommendedFromMatrix}
        />
      </div>

      {/* HIRE NEW GAME / SUBSCRIPTION AGENT — MATERIAL UI DIALOG */}
      <Dialog
        open={showHireModal}
        onClose={() => setShowHireModal(false)}
        maxWidth="md"
        fullWidth
        slotProps={{
          paper: {
            sx: {
              borderRadius: '24px',
              border: '1px solid rgba(148,163,184,0.2)',
            },
          },
        }}
      >
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1.5 }}>
          <span className="inline-flex items-center gap-2 font-display text-sm font-black">
            <Crown className="h-4.5 w-4.5 text-[#B5141C]" />
            <span>تعيين موظف للعبة أو اشتراك جديد في مصر</span>
          </span>
          <IconButton size="small" onClick={() => setShowHireModal(false)} aria-label="إغلاق">
            <X className="h-4 w-4" />
          </IconButton>
        </DialogTitle>

        <DialogContent dividers>
          <div className="space-y-4">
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
        </DialogContent>
      </Dialog>
    </div>
    </WorkforceMuiProvider>
  );
}
