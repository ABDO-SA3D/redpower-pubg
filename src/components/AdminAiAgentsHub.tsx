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
  const [showKeyBox, setShowKeyBox] = useState(false);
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

  const handleRunLiveSweep = async () => {
    const sequence: AgentId[] = ['auditor', 'marketing', 'seo', 'qa'];
    setNotice(null);
    const cloudPromise = refreshCloudTelemetry();
    for (const agent of sequence) {
      setScanningStage(agent);
      await new Promise((r) => setTimeout(r, 380));
    }
    await cloudPromise;
    setScanningStage(null);
    setNotice({
      type: 'success',
      text: `تم تحديث حالة الوكلاء — ${orderAudits.length} طلب مفتوح · مؤشر صحة المتجر ${health.score}%.`,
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

  const agentCards: ReadonlyArray<{
    id: AgentId;
    labelAr: string;
    valueAr: string;
    detailAr: string;
    icon: typeof Bot;
    isBusy: boolean;
  }> = [
    {
      id: 'auditor',
      labelAr: 'وكيل الإيصالات',
      valueAr: highRiskCount > 0 ? `${highRiskCount} تنبيه` : `${orderAudits.length} مفتوح`,
      detailAr:
        scanningStage === 'auditor'
          ? 'يفحص الإيصالات الآن...'
          : orderAudits.length === 0
            ? 'طابور الطلبات نظيف'
            : 'مراقبة فورية لـ Firebase',
      icon: ShieldCheck,
      isBusy: scanningStage === 'auditor',
    },
    {
      id: 'marketing',
      labelAr: 'وكيل التسويق',
      valueAr: `${marketing.instapaySharePct}%`,
      detailAr:
        scanningStage === 'marketing'
          ? 'يحلل الطلبات الآن...'
          : `الأعلى: ${marketing.topPackageLabelAr}`,
      icon: Megaphone,
      isBusy: scanningStage === 'marketing',
    },
    {
      id: 'seo',
      labelAr: 'وكيل بحث جوجل',
      valueAr: `${STOREFRONT_SEO_TARGETS.length} ملفات`,
      detailAr:
        scanningStage === 'seo'
          ? 'يراجع ملفات الأرشفة...'
          : latestDeployRun?.conclusion === 'success'
            ? `آخر نشر: ${latestDeployRun.headShaShort}`
            : 'Meta & Schema.org نشطة',
      icon: Globe,
      isBusy: scanningStage === 'seo',
    },
    {
      id: 'qa',
      labelAr: 'وكيل الجودة QA',
      valueAr: `${health.score}%`,
      detailAr:
        scanningStage === 'qa'
          ? 'يفحص صحة المتجر...'
          : latestQaRun?.conclusion === 'success'
            ? 'GitHub QA ناجح 100%'
            : 'فحص تلقائي يومي',
      icon: Wrench,
      isBusy: scanningStage === 'qa',
    },
  ];

  return (
    <div data-testid="admin-ai-agents-hub" className="space-y-5">
      {/* Compact native action row — matches Overview toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="inline-flex items-center gap-2 text-xs font-bold text-[#6C7689] dark:text-[#848FA3]">
          <Activity className="h-4 w-4 text-[#B5141C]" />
          <span>مزامنة حية مع Firebase وGitHub</span>
          <span className="tabular-nums opacity-75">· {lastSyncAt}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={scanningStage !== null || loadingCloud}
            onClick={() => void handleRunLiveSweep()}
            className="tap-press btn-crimson-gradient inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white disabled:opacity-60"
          >
            {scanningStage !== null || loadingCloud ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
            <span>{scanningStage ? 'جاري الفحص...' : 'تشغيل فحص شامل'}</span>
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

      {/* 4 Native KPI Agent Cards — identical style to AdminDashboardView Overview */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {agentCards.map((card) => {
          const Icon = card.icon;
          const active = selectedAgent === card.id;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => setSelectedAgent(card.id)}
              className={`tap-press rounded-[20px] p-5 text-right transition-all ${
                active
                  ? 'rp-red-glass-card text-white'
                  : 'rp-admin-surface text-[#14171F] hover:border-[#B5141C]/35 dark:text-[#F2F4F8]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-[#14171F] text-white dark:bg-[#F2F4F8] dark:text-[#14171F]'
                  }`}
                >
                  <Icon className={`h-4.5 w-4.5 ${card.isBusy ? 'animate-spin' : ''}`} strokeWidth={2} />
                </span>
                <span
                  className={`text-[11px] font-bold ${
                    active ? 'text-white/85' : 'text-[#6C7689] dark:text-[#848FA3]'
                  }`}
                >
                  {card.labelAr}
                </span>
              </div>

              <p className="font-display tabular-nums mt-4 text-2xl font-extrabold">
                {card.valueAr}
              </p>
              <p
                className={`mt-1 truncate text-[11px] font-semibold ${
                  active ? 'text-white/80' : 'text-[#6C7689] dark:text-[#848FA3]'
                }`}
              >
                {card.detailAr}
              </p>
            </button>
          );
        })}
      </section>

      {/* Main 2-Column Native Workspace */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Selected Agent Desk */}
        <div className="rp-admin-surface rounded-[22px] p-5 lg:col-span-7">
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

          {selectedAgent === 'marketing' && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between border-b border-[#14171F]/8 pb-3 dark:border-white/10">
                <h3 className="font-display text-sm font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                  أدوات التسويق والعروض السريعة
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
                    كوبون خصم مقترح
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

        {/* Native Live Activity Feed — seamlessly matches light & dark Red Power surfaces */}
        <aside className="rp-admin-surface overflow-hidden rounded-[22px] lg:col-span-5">
          <div className="flex items-center justify-between border-b border-[#14171F]/8 bg-[#F7F8FA]/85 px-4 py-3 dark:border-white/10 dark:bg-[#11151D]">
            <p className="font-display text-xs font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
              سجل نشاط الوكلاء المباشر
            </p>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#15803D] dark:text-[#86EFAC]">
              <span className="h-2 w-2 rounded-full bg-[#15803D] dark:bg-[#86EFAC]" />
              متصل
            </span>
          </div>

          <div className="space-y-2.5 p-4">
            {activityFeed.map((ev) => (
              <div key={ev.id} className="rp-admin-subcard rounded-2xl p-3.5">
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
        </aside>
      </section>
    </div>
  );
}
