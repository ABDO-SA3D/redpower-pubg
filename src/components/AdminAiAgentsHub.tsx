import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Globe,
  KeyRound,
  Megaphone,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Tag,
  Terminal,
  Wrench,
} from 'lucide-react';
import {
  STOREFRONT_SEO_TARGETS,
  auditOrdersWithAgent,
  buildLiveAgentActivityFeed,
  fetchLiveGitHubAgentRuns,
  generateMarketingPlanWithAgent,
  loadAdminGeminiKey,
  runGeminiVisionReceiptAudit,
  runStoreHealthAuditWithAgent,
  saveAdminGeminiKey,
  type AgentId,
  type GitHubWorkflowRunInfo,
} from '../services/aiAgentsService';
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
  const [selectedAgent, setSelectedAgent] = useState<AgentId>('auditor');
  const [githubRuns, setGithubRuns] = useState<GitHubWorkflowRunInfo[]>([]);
  const [loadingCloud, setLoadingCloud] = useState(false);
  const [scanningStage, setScanningStage] = useState<AgentId | null>(null);
  const [lastSyncAt, setLastSyncAt] = useState<string>(() =>
    new Date().toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' }),
  );

  const [geminiKey, setGeminiKey] = useState(() => loadAdminGeminiKey());
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [visionReports, setVisionReports] = useState<Record<string, string>>({});

  const refreshCloudTelemetry = useCallback(async () => {
    setLoadingCloud(true);
    try {
      const runs = await fetchLiveGitHubAgentRuns();
      setGithubRuns(runs);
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

  const activityFeed = useMemo(
    () =>
      buildLiveAgentActivityFeed({
        orderAudits,
        marketing,
        healthScore: health.score,
        githubRuns,
      }),
    [orderAudits, marketing, health.score, githubRuns],
  );

  const highRiskCount = orderAudits.filter((a) => a.riskLevel === 'high').length;
  const latestDeployRun = githubRuns.find((r) => r.name.toLowerCase().includes('pages'));
  const latestQaRun = githubRuns.find((r) => r.name.toLowerCase().includes('qa'));

  // Interactive live sweep: visibly steps through all 4 stations and refreshes real GitHub telemetry
  const handleRunLiveSweep = async () => {
    const sequence: AgentId[] = ['auditor', 'marketing', 'seo', 'qa'];
    setNotice(null);
    const cloudPromise = refreshCloudTelemetry();
    for (const agent of sequence) {
      setScanningStage(agent);
      await new Promise((r) => setTimeout(r, 420));
    }
    await cloudPromise;
    setScanningStage(null);
    setNotice({
      type: 'success',
      text: `اكتملت جولة الفحص الحي: ${orderAudits.length} طلب مفتوح · صحة المتجر ${health.score}% · إعدادات SEO للمتجر مفعّلة.`,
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
      setShowKeyModal(true);
    } finally {
      setBusyAction(null);
    }
  };

  const stations: ReadonlyArray<{
    id: AgentId;
    nameAr: string;
    roleAr: string;
    liveTaskAr: string;
    metricAr: string;
    statusTone: 'live' | 'warn' | 'busy';
    icon: typeof Bot;
  }> = [
    {
      id: 'auditor',
      nameAr: 'وكيل الإيصالات والطلبات',
      roleAr: 'مراقبة Firebase الفورية',
      liveTaskAr:
        scanningStage === 'auditor'
          ? 'جاري مطابقة أرقام المراجع والصور الآن...'
          : highRiskCount > 0
            ? `رصد ${highRiskCount} طلب يحتاج مراجعة عاجلة`
            : orderAudits.length > 0
              ? `يراقب ${orderAudits.length} طلب قيد التنفيذ`
              : 'يراقب طابور الطلبات — الكل سليم',
      metricAr: `${orders.length} إجمالي الطلبات`,
      statusTone: scanningStage === 'auditor' ? 'busy' : highRiskCount > 0 ? 'warn' : 'live',
      icon: ShieldCheck,
    },
    {
      id: 'marketing',
      nameAr: 'وكيل التسويق والعروض',
      roleAr: 'تحليل المبيعات والكوبونات',
      liveTaskAr:
        scanningStage === 'marketing'
          ? 'جاري تحليل أعلى الباقات مبيعاً...'
          : `أعلى باقة: ${marketing.topPackageLabelAr}`,
      metricAr: `إنستا باي ${marketing.instapaySharePct}%`,
      statusTone: scanningStage === 'marketing' ? 'busy' : 'live',
      icon: Megaphone,
    },
    {
      id: 'seo',
      nameAr: 'وكيل تصدر بحث جوجل',
      roleAr: 'SEO & Sitemap سحابي',
      liveTaskAr:
        scanningStage === 'seo'
          ? 'جاري فحص أرشفة صفحة المتجر الرئيسية...'
          : latestDeployRun?.conclusion === 'success'
            ? `آخر نشر ناجح (${latestDeployRun.headShaShort})`
            : 'يراقب أرشفة المتجر وـ Schema.org',
      metricAr: `${STOREFRONT_SEO_TARGETS.length} ملفات SEO`,
      statusTone: scanningStage === 'seo' ? 'busy' : 'live',
      icon: Globe,
    },
    {
      id: 'qa',
      nameAr: 'وكيل الجودة والأخطاء',
      roleAr: 'فحص الكود وGitHub Actions',
      liveTaskAr:
        scanningStage === 'qa'
          ? 'جاري فحص الإعدادات والاختبارات...'
          : latestQaRun
            ? `آخر فحص سحابي: ${latestQaRun.conclusion === 'success' ? 'ناجح 100%' : latestQaRun.status}`
            : `مؤشر صحة المتجر ${health.score}%`,
      metricAr: `الصحة ${health.score}%`,
      statusTone: scanningStage === 'qa' ? 'busy' : health.score < 80 ? 'warn' : 'live',
      icon: Wrench,
    },
  ];

  return (
    <section data-testid="admin-ai-agents-hub" className="space-y-4">
      {/* Live Control Room Header Bar */}
      <div className="rp-admin-surface overflow-hidden rounded-[22px]">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-l from-[#8C0C10]/12 via-transparent to-transparent px-4 py-3.5 sm:px-5">
          <div className="flex items-center gap-3">
            <div className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-[#14171F] text-white dark:bg-[#B5141C]">
              <Activity className="h-5 w-5" />
              <span className="absolute -top-0.5 -right-0.5 flex h-3 w-3">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-500" />
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-sm font-black text-[#14171F] sm:text-base dark:text-white">
                  غرفة عمليات الوكلاء المباشرة
                </h2>
                <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700 dark:text-emerald-400">
                  LIVE · {lastSyncAt}
                </span>
              </div>
              <p className="text-[11.5px] font-semibold text-[#5C667A] dark:text-[#9CA6B8]">
                مراقبة حية لعمل الـ 4 وكلاء على Firebase وGitHub Actions لحظة بلحظة
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={scanningStage !== null || loadingCloud}
              onClick={() => void handleRunLiveSweep()}
              className="tap-press btn-crimson-gradient inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold text-white disabled:opacity-60"
            >
              {scanningStage !== null || loadingCloud ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              <span>{scanningStage ? 'جاري الفحص...' : 'تشغيل جولة فحص'}</span>
            </button>
            <button
              type="button"
              title="إعداد مفتاح Gemini API"
              onClick={() => setShowKeyModal((v) => !v)}
              className={`tap-press inline-flex h-9 w-9 items-center justify-center rounded-xl border text-xs font-bold ${
                geminiKey
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                  : 'border-[#14171F]/12 bg-[#F7F8FA] text-[#475061] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#B4BCCB]'
              }`}
            >
              <KeyRound className="h-4 w-4" />
            </button>
          </div>
        </div>

        {showKeyModal && (
          <div className="border-t border-[#14171F]/8 bg-[#F7F8FA] px-4 py-3 dark:border-white/10 dark:bg-[#11151E]">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <span className="text-xs font-bold text-[#14171F] dark:text-white">
                مفتاح Gemini Vision (محلي للأدمن):
              </span>
              <input
                type="password"
                dir="ltr"
                value={geminiKey}
                onChange={(e) => setGeminiKey(e.target.value)}
                placeholder="AIzaSy..."
                className="min-h-[36px] flex-1 rounded-xl border border-[#14171F]/12 bg-white px-3 font-mono text-xs text-[#14171F] focus:border-[#B5141C] focus:outline-none dark:border-white/12 dark:bg-[#0B0D12] dark:text-white"
              />
              <button
                type="button"
                onClick={() => {
                  saveAdminGeminiKey(geminiKey);
                  setShowKeyModal(false);
                  setNotice({ type: 'success', text: 'تم حفظ مفتاح Gemini بنجاح.' });
                }}
                className="tap-press btn-crimson-gradient min-h-[36px] rounded-xl px-4 text-xs font-bold text-white"
              >
                حفظ
              </button>
            </div>
          </div>
        )}

        {notice && (
          <div
            role="status"
            className={`border-t px-4 py-2.5 text-xs font-bold ${
              notice.type === 'success'
                ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                : 'border-[#B5141C]/20 bg-[#B5141C]/10 text-[#8C0C10] dark:text-[#F28489]'
            }`}
          >
            {notice.text}
          </div>
        )}
      </div>

      {/* Live Visual Agent Floor (4 Real-Time Stations) */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stations.map((station) => {
          const Icon = station.icon;
          const isSelected = selectedAgent === station.id;
          const isBusy = station.statusTone === 'busy';
          const isWarn = station.statusTone === 'warn';

          return (
            <button
              key={station.id}
              type="button"
              onClick={() => setSelectedAgent(station.id)}
              className={`tap-press relative overflow-hidden rounded-[20px] border p-4 text-right transition-all ${
                isSelected
                  ? 'border-[#B5141C] bg-[#14171F] text-white shadow-lg dark:bg-[#181C27]'
                  : 'rp-admin-surface border-[#14171F]/8 text-[#14171F] hover:border-[#B5141C]/40 dark:border-white/10 dark:text-white'
              }`}
            >
              {/* Animated Top Activity Strip */}
              <div className="absolute inset-x-0 top-0 h-1 bg-white/5">
                <div
                  className={`h-full transition-all duration-500 ${
                    isBusy
                      ? 'w-full animate-pulse bg-[#EF4444]'
                      : isWarn
                        ? 'w-3/4 bg-amber-500'
                        : 'w-full bg-emerald-500/80'
                  }`}
                />
              </div>

              <div className="flex items-center justify-between gap-2">
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                    isSelected
                      ? 'bg-[#B5141C] text-white'
                      : 'bg-[#B5141C]/10 text-[#B5141C] dark:bg-[#B5141C]/20 dark:text-[#F28489]'
                  }`}
                >
                  <Icon className="h-4.5 w-4.5" />
                </span>

                <span className="inline-flex items-center gap-1.5 rounded-full bg-black/5 px-2.5 py-0.5 text-[10px] font-extrabold dark:bg-white/10">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isBusy
                        ? 'animate-ping bg-[#EF4444]'
                        : isWarn
                          ? 'bg-amber-400'
                          : 'bg-emerald-400'
                    }`}
                  />
                  <span className={isSelected ? 'text-white/90' : ''}>
                    {isBusy ? 'يعمل الآن' : isWarn ? 'تنبيه' : 'متصل'}
                  </span>
                </span>
              </div>

              <p className="font-display mt-3 text-sm font-black">{station.nameAr}</p>
              <p
                className={`mt-0.5 text-[11px] font-semibold ${
                  isSelected ? 'text-white/65' : 'text-[#6C7689] dark:text-[#9CA6B8]'
                }`}
              >
                {station.roleAr}
              </p>

              {/* Current Live Task Pill */}
              <div
                className={`mt-3 rounded-xl px-2.5 py-2 text-[11px] font-bold leading-snug ${
                  isSelected
                    ? 'bg-white/8 text-white/95'
                    : 'bg-[#F4F6F9] text-[#2D3545] dark:bg-[#11151E] dark:text-[#CBD3E1]'
                }`}
              >
                {station.liveTaskAr}
              </div>

              <div className="mt-2.5 flex items-center justify-between text-[10.5px] font-extrabold opacity-75">
                <span>{station.metricAr}</span>
                <span>{isSelected ? 'معروض الآن ▾' : 'فتح المحطة ←'}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Split Workspace: Focused Agent Desk (7 cols) + Real-Time Operations Feed (5 cols) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left/Main: Focused Selected Agent Console */}
        <div className="rp-admin-surface rounded-[22px] p-4 sm:p-5 lg:col-span-7">
          {selectedAgent === 'auditor' && (
            <div>
              <div className="flex items-center justify-between border-b border-[#14171F]/8 pb-3 dark:border-white/10">
                <h3 className="font-display text-sm font-black text-[#14171F] dark:text-white">
                  مكتب وكيل الإيصالات ({orderAudits.length} طلب مفتوح)
                </h3>
                <span className="text-[11px] font-bold text-[#6C7689]">مربوط بـ Firestore مباشرة</span>
              </div>

              {orderAudits.length === 0 ? (
                <div className="mt-4 flex flex-col items-center rounded-2xl bg-[#F7F8FA] py-8 text-center dark:bg-[#141822]">
                  <CheckCircle2 className="h-8 w-8 text-emerald-500" />
                  <p className="font-display mt-2 text-sm font-black text-[#14171F] dark:text-white">
                    جميع الطلبات مراجعة ومكتملة
                  </p>
                  <p className="mt-1 text-xs font-semibold text-[#6C7689]">
                    الوكيل في وضع المراقبة الحية لأي طلب جديد.
                  </p>
                </div>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {orderAudits.map((audit) => {
                    const rawOrder = orders.find((o) => o.orderNumber === audit.orderNumber);
                    return (
                      <div
                        key={audit.orderNumber}
                        className="rp-admin-subcard rounded-2xl p-3.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span dir="ltr" className="font-mono-num text-xs font-black text-[#14171F] dark:text-white">
                              {audit.orderNumber}
                            </span>
                            <span className="text-xs font-bold text-[#5C667A] dark:text-[#B4BCCB]">
                              {audit.playerName} · {formatUc(audit.totalUc)} UC · {formatEgp(audit.totalEgp)}
                            </span>
                          </div>
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold ${
                              audit.riskLevel === 'high'
                                ? 'bg-[#B5141C] text-white'
                                : audit.riskLevel === 'medium'
                                  ? 'bg-amber-500 text-white'
                                  : 'bg-emerald-600 text-white'
                            }`}
                          >
                            {audit.riskLevel === 'high' ? 'خطر عالٍ' : audit.riskLevel === 'medium' ? 'متابعة' : 'سليم'}
                          </span>
                        </div>

                        {audit.flagsAr.length > 0 && (
                          <div className="mt-2 flex items-center gap-1.5 text-[11.5px] font-bold text-[#B5141C] dark:text-[#F28489]">
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                            <span>{audit.flagsAr.join(' · ')}</span>
                          </div>
                        )}

                        {visionReports[audit.orderNumber] && (
                          <div className="mt-2 whitespace-pre-line rounded-xl bg-white p-2.5 text-[11.5px] font-semibold text-[#14171F] dark:bg-[#0B0D12] dark:text-[#F2F4F8]">
                            {visionReports[audit.orderNumber]}
                          </div>
                        )}

                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {rawOrder && (
                            <button
                              type="button"
                              onClick={() => onJumpToOrder(rawOrder)}
                              className="tap-press rounded-lg bg-[#14171F] px-2.5 py-1.5 text-[11px] font-bold text-white dark:bg-white/14"
                            >
                              فتح الطلب
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleCopy(`wa-${audit.orderNumber}`, audit.suggestedWhatsAppReplyAr)}
                            className="tap-press inline-flex items-center gap-1 rounded-lg border border-[#14171F]/12 bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#14171F] dark:border-white/12 dark:bg-[#1B202D] dark:text-white"
                          >
                            {copiedId === `wa-${audit.orderNumber}` ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                            <span>{copiedId === `wa-${audit.orderNumber}` ? 'تم النسخ' : 'رد واتساب'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={busyAction === `vision-${audit.orderNumber}`}
                            onClick={() => void handleVisionCheck(audit.orderNumber)}
                            className="tap-press btn-crimson-gradient inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-white disabled:opacity-60"
                          >
                            <Sparkles className="h-3 w-3" />
                            <span>{busyAction === `vision-${audit.orderNumber}` ? 'يفحص...' : 'فحص الإيصال AI'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {selectedAgent === 'marketing' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-[#14171F]/8 pb-3 dark:border-white/10">
                <h3 className="font-display text-sm font-black text-[#14171F] dark:text-white">
                  مكتب وكيل التسويق والعروض
                </h3>
                <span className="text-[11px] font-bold text-[#6C7689]">
                  متوسط الطلب: {formatEgp(marketing.avgOrderEgp)}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="rp-admin-subcard rounded-2xl p-3.5">
                  <p className="text-[11px] font-extrabold text-[#B5141C]">شريط إعلاني جاهز للمتجر</p>
                  <p className="mt-1.5 text-xs font-bold leading-relaxed text-[#14171F] dark:text-white">
                    {marketing.recommendedAnnouncementAr}
                  </p>
                  <button
                    type="button"
                    onClick={handleApplyBanner}
                    className="tap-press btn-crimson-gradient mt-2.5 inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-bold text-white"
                  >
                    <Megaphone className="h-3.5 w-3.5" />
                    <span>تفعيل في الموقع الآن</span>
                  </button>
                </div>

                <div className="rp-admin-subcard rounded-2xl p-3.5">
                  <p className="text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400">
                    كوبون ذكي مقترح
                  </p>
                  <p className="mt-1.5 text-xs font-bold text-[#14171F] dark:text-white">
                    <span dir="ltr" className="font-mono font-black">{marketing.suggestedCoupon.code}</span> · خصم{' '}
                    {formatEgp(marketing.suggestedCoupon.discountEgp)}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#6C7689]">
                    حد أدنى للطلب: {formatEgp(marketing.suggestedCoupon.minOrderEgp)}
                  </p>
                  <button
                    type="button"
                    disabled={busyAction === 'coupon'}
                    onClick={() => void handleCreateCoupon()}
                    className="tap-press mt-2.5 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    <Tag className="h-3.5 w-3.5" />
                    <span>{busyAction === 'coupon' ? 'جاري الحفظ...' : 'إضافة الكوبون في Firebase'}</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {marketing.socialPosts.map((post, i) => (
                  <div key={i} className="rp-admin-subcard flex items-start justify-between gap-2 rounded-2xl p-3">
                    <div className="min-w-0">
                      <p className="text-[11px] font-extrabold text-[#B5141C]">{post.channelAr}</p>
                      <p className="mt-1 line-clamp-2 text-xs font-semibold text-[#2D3545] dark:text-[#CBD3E1]">
                        {post.bodyAr}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(`mkt-${i}`, post.bodyAr)}
                      className="tap-press shrink-0 rounded-lg bg-[#14171F]/8 px-2.5 py-1.5 text-[11px] font-bold text-[#14171F] dark:bg-white/10 dark:text-white"
                    >
                      {copiedId === `mkt-${i}` ? 'نُسخ ✓' : 'نسخ'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {selectedAgent === 'seo' && (
            <div>
              <div className="flex items-center justify-between border-b border-[#14171F]/8 pb-3 dark:border-white/10">
                <h3 className="font-display text-sm font-black text-[#14171F] dark:text-white">
                  ملفات تصدر البحث لصفحة المتجر الرئيسية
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
              <div className="mt-3 space-y-2">
                {STOREFRONT_SEO_TARGETS.map((item) => (
                  <a
                    key={item.id}
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="rp-admin-subcard flex items-center justify-between gap-3 rounded-2xl p-3 transition-colors hover:border-[#B5141C]/40"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-black text-[#14171F] dark:text-white">{item.labelAr}</p>
                      <p className="mt-0.5 text-[11px] font-semibold text-[#6C7689]">
                        الهدف: <span className="text-[#B5141C]">{item.targetKeywordAr}</span>
                      </p>
                    </div>
                    <ExternalLink className="h-4 w-4 shrink-0 text-[#6C7689]" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {selectedAgent === 'qa' && (
            <div>
              <div className="flex items-center justify-between border-b border-[#14171F]/8 pb-3 dark:border-white/10">
                <h3 className="font-display text-sm font-black text-[#14171F] dark:text-white">
                  فحص صحة المتجر ({health.score}%)
                </h3>
                <a
                  href="https://github.com/ABDO-SA3D/redpower-pubg/actions"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#B5141C] hover:underline"
                >
                  <span>GitHub Actions</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
              <div className="mt-3 space-y-2">
                {health.checks.map((c) => (
                  <div
                    key={c.id}
                    className="rp-admin-subcard flex items-center justify-between gap-3 rounded-2xl p-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-black text-[#14171F] dark:text-white">{c.titleAr}</p>
                      <p className="mt-0.5 text-[11px] font-semibold text-[#6C7689]">{c.detailAr}</p>
                    </div>
                    <span
                      className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-extrabold ${
                        c.status === 'pass'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                          : c.status === 'warn'
                            ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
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

        {/* Right: Live Real-Time Operations Monitor / Terminal Feed */}
        <aside className="flex flex-col overflow-hidden rounded-[22px] border border-[#14171F]/12 bg-[#0E1118] text-[#E6EBF5] shadow-sm lg:col-span-5 dark:border-white/10">
          <div className="flex items-center justify-between border-b border-white/10 bg-[#141925] px-4 py-3">
            <div className="flex items-center gap-2">
              <Terminal className="h-4 w-4 text-[#EF4444]" />
              <span className="font-display text-xs font-black text-white">
                شاشة النشاط الحي للوكلاء
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold text-emerald-400">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              متصل بالسحابة
            </span>
          </div>

          <div className="flex-1 space-y-2.5 overflow-y-auto p-3.5 text-xs">
            {activityFeed.map((ev) => {
              const dotClass =
                ev.level === 'alert'
                  ? 'bg-[#EF4444]'
                  : ev.level === 'warn'
                    ? 'bg-amber-400'
                    : ev.level === 'success'
                      ? 'bg-emerald-400'
                      : 'bg-sky-400';
              return (
                <div
                  key={ev.id}
                  className="rounded-xl border border-white/8 bg-white/[0.03] p-2.5 transition-colors hover:bg-white/[0.06]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-white">
                      <span className={`h-2 w-2 rounded-full ${dotClass}`} />
                      {ev.agentNameAr}
                    </span>
                    <span className="text-[10px] font-semibold text-[#8E99AD]">{ev.timeLabelAr}</span>
                  </div>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-[#CBD3E1]">
                    {ev.messageAr}
                  </p>
                  {ev.url && (
                    <a
                      href={ev.url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 inline-flex items-center gap-1 text-[10.5px] font-bold text-[#F28489] hover:underline"
                    >
                      <span>عرض السجل على GitHub</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </section>
  );
}
