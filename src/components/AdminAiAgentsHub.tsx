import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Globe,
  KeyRound,
  Megaphone,
  ShieldCheck,
  Sparkles,
  Tag,
  Wrench,
} from 'lucide-react';
import {
  SEO_LANDING_PAGES,
  auditOrdersWithAgent,
  generateMarketingPlanWithAgent,
  loadAdminGeminiKey,
  runGeminiMarketingPrompt,
  runGeminiVisionReceiptAudit,
  runStoreHealthAuditWithAgent,
  saveAdminGeminiKey,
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

type AgentRoleTab = 'auditor' | 'marketing' | 'seo' | 'qa';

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
  const [activeAgent, setActiveAgent] = useState<AgentRoleTab>('auditor');
  const [geminiKey, setGeminiKey] = useState(() => loadAdminGeminiKey());
  const [showKeyPanel, setShowKeyPanel] = useState(false);
  const [keySavedToast, setKeySavedToast] = useState(false);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const [visionResults, setVisionResults] = useState<Record<string, string>>({});
  const [customMarketingPrompt, setCustomMarketingPrompt] = useState(
    'اكتب حملة سريعة لزيادة مبيعات باقة 660 UC و1800 UC عبر إنستا باي اليوم.',
  );
  const [geminiMarketingOutput, setGeminiMarketingOutput] = useState('');

  const orderAudits = useMemo(() => auditOrdersWithAgent(orders), [orders]);
  const marketingPlan = useMemo(
    () => generateMarketingPlanWithAgent(orders, coupons, reviews),
    [orders, coupons, reviews],
  );
  const healthAudit = useMemo(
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

  const highRiskCount = orderAudits.filter((a) => a.riskLevel === 'high').length;

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  const handleSaveKey = () => {
    saveAdminGeminiKey(geminiKey);
    setKeySavedToast(true);
    window.setTimeout(() => setKeySavedToast(false), 2000);
  };

  const handleApplyAnnouncement = () => {
    if (!onSaveSiteContent) return;
    onSaveSiteContent({
      ...siteContent,
      announcementEnabled: true,
      announcementText: marketingPlan.recommendedAnnouncementAr,
    });
    setActionMessage({
      type: 'success',
      text: 'تم تفعيل الشريط الإعلاني المقترح من وكيل التسويق في المتجر فوراً.',
    });
  };

  const handleCreateSuggestedCoupon = async () => {
    if (!onSaveCoupon) return;
    setBusyAction('coupon');
    setActionMessage(null);
    try {
      await onSaveCoupon(marketingPlan.suggestedCoupon, true);
      setActionMessage({
        type: 'success',
        text: `تم إنشاء كوبون ${marketingPlan.suggestedCoupon.code} (خصم ${marketingPlan.suggestedCoupon.discountEgp} ج.م) وحفظه في Firebase بنجاح.`,
      });
    } catch {
      setActionMessage({
        type: 'error',
        text: 'تعذر حفظ الكوبون — تأكد من صلاحية الأدمن واتصال Firebase.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleVisionAudit = async (orderNumber: string) => {
    const targetOrder = orders.find((o) => o.orderNumber === orderNumber);
    if (!targetOrder) return;
    setBusyAction(`vision-${orderNumber}`);
    setActionMessage(null);
    try {
      const report = await runGeminiVisionReceiptAudit(geminiKey, targetOrder);
      setVisionResults((prev) => ({ ...prev, [orderNumber]: report }));
    } catch (err) {
      setActionMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'تعذر تشغيل فحص Gemini Vision.',
      });
      setShowKeyPanel(true);
    } finally {
      setBusyAction(null);
    }
  };

  const handleRunGeminiMarketing = async () => {
    setBusyAction('gemini-marketing');
    setActionMessage(null);
    try {
      const summary = `الباقة الأكثر مبيعاً: ${marketingPlan.topPackageLabelAr}، متوسط الطلب: ${marketingPlan.avgOrderEgp} ج.م، نسبة إنستا باي: ${marketingPlan.instapaySharePct}%، عدد التقييمات: ${reviews.length}.`;
      const result = await runGeminiMarketingPrompt(geminiKey, customMarketingPrompt, summary);
      setGeminiMarketingOutput(result);
    } catch (err) {
      setActionMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'تعذر تشغيل وكيل Gemini للتسويق.',
      });
      setShowKeyPanel(true);
    } finally {
      setBusyAction(null);
    }
  };

  const agentCards: ReadonlyArray<{
    id: AgentRoleTab;
    title: string;
    role: string;
    icon: typeof Bot;
    badge?: string;
    badgeTone?: string;
  }> = [
    {
      id: 'auditor',
      title: 'وكيل مراجعة الإيصالات',
      role: 'فحص الطلبات، كشف التكرار والرد الفوري',
      icon: ShieldCheck,
      badge: highRiskCount > 0 ? `${highRiskCount} تنبيه` : `${orderAudits.length} قيد المراجعة`,
      badgeTone:
        highRiskCount > 0
          ? 'bg-[#B5141C] text-white'
          : 'bg-[#14171F]/10 text-[#14171F] dark:bg-white/12 dark:text-white',
    },
    {
      id: 'marketing',
      title: 'وكيل التسويق والعروض',
      role: 'تحليل المبيعات، الكوبونات والبانرات',
      icon: Megaphone,
      badge: `${marketingPlan.instapaySharePct}% إنستا باي`,
      badgeTone: 'bg-[#15803D]/15 text-[#15803D] dark:bg-[#22C55E]/15 dark:text-[#4ADE80]',
    },
    {
      id: 'seo',
      title: 'وكيل تصدر البحث (SEO)',
      role: 'صفحات هبوط جوجل وـ Sitemap التلقائي',
      icon: Globe,
      badge: `${SEO_LANDING_PAGES.length} صفحات نشطة`,
      badgeTone: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
    },
    {
      id: 'qa',
      title: 'وكيل الجودة وإصلاح الأخطاء',
      role: 'فحص صحة المتجر وـ GitHub Actions',
      icon: Wrench,
      badge: `الصحة ${healthAudit.score}%`,
      badgeTone:
        healthAudit.score >= 85
          ? 'bg-[#15803D]/15 text-[#15803D] dark:text-[#4ADE80]'
          : 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
    },
  ];

  return (
    <section data-testid="admin-ai-agents-hub" className="space-y-5">
      {/* Top Status & Optional Gemini API Key Bar */}
      <div className="rp-admin-surface rounded-[22px] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="btn-crimson-gradient flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white shadow-xs">
              <Bot className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-base font-black text-[#14171F] dark:text-white">
                فريق موظفي الذكاء الاصطناعي — Red Power AI Team
              </h2>
              <p className="text-xs font-semibold text-[#5C667A] dark:text-[#9CA6B8]">
                4 وكلاء متخصصين لإدارة الطلبات، التسويق، تصدر البحث (SEO)، ومراقبة أخطاء الموقع تلقائياً.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowKeyPanel((prev) => !prev)}
            className="tap-press inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3.5 text-xs font-bold text-[#14171F] dark:border-white/12 dark:bg-[#1B202D] dark:text-white"
          >
            <KeyRound className="h-3.5 w-3.5 text-[#B5141C]" />
            <span>{geminiKey ? 'Gemini AI متصل' : 'ربط مفتاح Gemini (اختياري)'}</span>
          </button>
        </div>

        {showKeyPanel && (
          <div className="mt-4 rounded-2xl border border-[#14171F]/10 bg-[#F7F8FA] p-3.5 dark:border-white/10 dark:bg-[#141822]">
            <p className="text-xs font-bold text-[#14171F] dark:text-white">
              مفتاح Gemini API (يُحفظ محلياً في متصفح الأدمن فقط لتشغيل فحص صور الإيصالات بالرؤية وكتابة الحملات)
            </p>
            <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
              <input
                type="password"
                dir="ltr"
                value={geminiKey}
                onChange={(e) => setGeminiKey(e.target.value)}
                placeholder="AIzaSy..."
                className="min-h-[40px] flex-1 rounded-xl border border-[#14171F]/12 bg-white px-3 text-xs font-mono text-[#14171F] focus:border-[#B5141C] focus:outline-none dark:border-white/12 dark:bg-[#0E1118] dark:text-white"
              />
              <button
                type="button"
                onClick={handleSaveKey}
                className="tap-press btn-crimson-gradient inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white"
              >
                {keySavedToast ? <Check className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
                <span>{keySavedToast ? 'تم الحفظ' : 'حفظ المفتاح'}</span>
              </button>
            </div>
          </div>
        )}

        {actionMessage && (
          <div
            role="status"
            className={`mt-3 rounded-xl px-3.5 py-2.5 text-xs font-bold ${
              actionMessage.type === 'success'
                ? 'bg-[#15803D]/12 text-[#15803D] dark:bg-[#22C55E]/15 dark:text-[#4ADE80]'
                : 'bg-[#B5141C]/12 text-[#8C0C10] dark:bg-[#F28489]/15 dark:text-[#F28489]'
            }`}
          >
            {actionMessage.text}
          </div>
        )}
      </div>

      {/* 4 Agent Selector Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {agentCards.map((card) => {
          const Icon = card.icon;
          const active = activeAgent === card.id;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => setActiveAgent(card.id)}
              className={`tap-press rounded-2xl border p-4 text-right transition-all ${
                active
                  ? 'rp-red-glass-card border-transparent text-white shadow-md'
                  : 'rp-admin-surface border-[#14171F]/8 text-[#14171F] hover:border-[#B5141C]/40 dark:border-white/10 dark:text-white'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                    active ? 'bg-white/20 text-white' : 'bg-[#B5141C]/10 text-[#B5141C]'
                  }`}
                >
                  <Icon className="h-4.5 w-4.5" />
                </span>
                {card.badge && (
                  <span
                    className={`rounded-lg px-2 py-0.5 text-[10.5px] font-extrabold ${
                      active ? 'bg-white/22 text-white' : card.badgeTone
                    }`}
                  >
                    {card.badge}
                  </span>
                )}
              </div>
              <p className="font-display mt-3 text-sm font-black">{card.title}</p>
              <p
                className={`mt-1 text-[11.5px] font-semibold ${
                  active ? 'text-white/85' : 'text-[#5C667A] dark:text-[#9CA6B8]'
                }`}
              >
                {card.role}
              </p>
            </button>
          );
        })}
      </div>

      {/* AGENT 1: Receipt & Order Auditor */}
      {activeAgent === 'auditor' && (
        <div className="rp-admin-surface rounded-[22px] p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#14171F]/8 pb-3.5 dark:border-white/10">
            <div>
              <h3 className="font-display text-sm font-black text-[#14171F] dark:text-white">
                تقرير وكيل مراجعة الطلبات والإيصالات
              </h3>
              <p className="text-xs font-semibold text-[#5C667A] dark:text-[#9CA6B8]">
                يكشف تلقائياً الإيصالات المكررة، أرقام المراجع المتطابقة، والطلبات المتأخرة عن 10–15 دقيقة.
              </p>
            </div>
            <span className="rounded-xl bg-[#F7F8FA] px-3 py-1 text-xs font-extrabold text-[#14171F] dark:bg-[#1B202D] dark:text-white">
              {orderAudits.length} طلب مفتوح
            </span>
          </div>

          {orderAudits.length === 0 ? (
            <div className="mt-4 flex flex-col items-center justify-center rounded-2xl bg-[#F7F8FA] py-10 text-center dark:bg-[#141822]">
              <CheckCircle2 className="h-9 w-9 text-[#15803D]" />
              <p className="font-display mt-2.5 text-sm font-black text-[#14171F] dark:text-white">
                لا توجد طلبات معلّقة حالياً
              </p>
              <p className="mt-1 text-xs font-semibold text-[#5C667A] dark:text-[#9CA6B8]">
                بمجرد وصول أي طلب جديد في Firebase سيقوم الوكيل بفحصه وتجهيز الرد تلقائياً هنا.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {orderAudits.map((audit) => {
                const rawOrder = orders.find((o) => o.orderNumber === audit.orderNumber);
                const riskClass =
                  audit.riskLevel === 'high'
                    ? 'border-[#B5141C]/35 bg-[#FDF2F4]/70 dark:border-[#F28489]/30 dark:bg-[#2A1419]/60'
                    : audit.riskLevel === 'medium'
                      ? 'border-amber-500/35 bg-amber-50/70 dark:border-amber-400/25 dark:bg-amber-950/20'
                      : 'border-[#14171F]/8 bg-[#F7F8FA] dark:border-white/10 dark:bg-[#141822]';
                return (
                  <div key={audit.orderNumber} className={`rounded-2xl border p-4 ${riskClass}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span dir="ltr" className="font-mono-num text-sm font-black text-[#14171F] dark:text-white">
                          {audit.orderNumber}
                        </span>
                        <span className="text-xs font-bold text-[#5C667A] dark:text-[#B4BCCB]">
                          {audit.playerName} · {formatUc(audit.totalUc)} UC · {formatEgp(audit.totalEgp)}
                        </span>
                      </div>
                      <span
                        className={`rounded-lg px-2.5 py-0.5 text-[11px] font-extrabold ${
                          audit.riskLevel === 'high'
                            ? 'bg-[#B5141C] text-white'
                            : audit.riskLevel === 'medium'
                              ? 'bg-amber-500 text-white'
                              : 'bg-[#15803D] text-white'
                        }`}
                      >
                        {audit.riskLevel === 'high'
                          ? 'تنبيه عالٍ'
                          : audit.riskLevel === 'medium'
                            ? 'يحتاج انتباه'
                            : 'سليم مبدئياً'}
                      </span>
                    </div>

                    {audit.flagsAr.length > 0 && (
                      <ul className="mt-2.5 space-y-1 text-xs font-bold text-[#8C0C10] dark:text-[#F28489]">
                        {audit.flagsAr.map((flag, idx) => (
                          <li key={idx} className="flex items-center gap-1.5">
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                            <span>{flag}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    <p className="mt-2 text-xs font-semibold text-[#3C4557] dark:text-[#C5CDDC]">
                      التوصية: {audit.recommendedActionAr}
                    </p>

                    {visionResults[audit.orderNumber] && (
                      <div className="mt-3 whitespace-pre-line rounded-xl border border-[#B5141C]/20 bg-white/90 p-3 text-xs font-semibold leading-relaxed text-[#14171F] dark:bg-[#0E1118] dark:text-[#F2F4F8]">
                        <p className="mb-1 text-[11px] font-black text-[#B5141C]">
                          تقرير Gemini Vision لفحص الإيصال:
                        </p>
                        {visionResults[audit.orderNumber]}
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap gap-2">
                      {rawOrder && (
                        <button
                          type="button"
                          onClick={() => onJumpToOrder(rawOrder)}
                          className="tap-press inline-flex min-h-[34px] items-center gap-1.5 rounded-xl bg-[#14171F] px-3 text-xs font-bold text-white dark:bg-white/14"
                        >
                          <span>فتح الطلب</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleCopy(`reply-${audit.orderNumber}`, audit.suggestedWhatsAppReplyAr)}
                        className="tap-press inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-[#14171F]/12 bg-white px-3 text-xs font-bold text-[#14171F] dark:border-white/12 dark:bg-[#1B202D] dark:text-white"
                      >
                        {copiedId === `reply-${audit.orderNumber}` ? (
                          <Check className="h-3.5 w-3.5 text-[#15803D]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        <span>
                          {copiedId === `reply-${audit.orderNumber}` ? 'تم نسخ الرد' : 'نسخ رد العميل الجاهز'}
                        </span>
                      </button>
                      <button
                        type="button"
                        disabled={busyAction === `vision-${audit.orderNumber}`}
                        onClick={() => void handleVisionAudit(audit.orderNumber)}
                        className="tap-press btn-crimson-gradient inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-3 text-xs font-bold text-white disabled:opacity-60"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>
                          {busyAction === `vision-${audit.orderNumber}`
                            ? 'جاري فحص الصورة...'
                            : 'فحص الإيصال بـ Gemini Vision'}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* AGENT 2: Marketing & Merchandising */}
      {activeAgent === 'marketing' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Smart Banner + Coupon Actions */}
            <div className="rp-admin-surface rounded-[22px] p-4 sm:p-5">
              <h3 className="font-display text-sm font-black text-[#14171F] dark:text-white">
                إجراءات فورية لزيادة المبيعات
              </h3>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <div className="rp-admin-subcard rounded-xl p-2.5">
                  <p className="text-[10.5px] font-bold text-[#6C7689]">متوسط الطلب</p>
                  <p className="font-display mt-1 text-sm font-black text-[#14171F] dark:text-white">
                    {formatEgp(marketingPlan.avgOrderEgp)}
                  </p>
                </div>
                <div className="rp-admin-subcard rounded-xl p-2.5">
                  <p className="text-[10.5px] font-bold text-[#6C7689]">نسبة إنستا باي</p>
                  <p className="font-display mt-1 text-sm font-black text-[#15803D]">
                    {marketingPlan.instapaySharePct}%
                  </p>
                </div>
                <div className="rp-admin-subcard rounded-xl p-2.5">
                  <p className="text-[10.5px] font-bold text-[#6C7689]">عملاء متكررون</p>
                  <p className="font-display mt-1 text-sm font-black text-[#14171F] dark:text-white">
                    {marketingPlan.repeatCustomersCount}
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-3">
                <div className="rp-admin-subcard rounded-2xl p-3.5">
                  <p className="text-[11px] font-extrabold text-[#B5141C]">الشريط الإعلاني المقترح للمتجر</p>
                  <p className="mt-1.5 text-xs font-bold leading-relaxed text-[#14171F] dark:text-white">
                    {marketingPlan.recommendedAnnouncementAr}
                  </p>
                  <button
                    type="button"
                    onClick={handleApplyAnnouncement}
                    className="tap-press btn-crimson-gradient mt-3 inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold text-white"
                  >
                    <Megaphone className="h-3.5 w-3.5" />
                    <span>تفعيل الشريط الإعلاني في الموقع الآن</span>
                  </button>
                </div>

                <div className="rp-admin-subcard rounded-2xl p-3.5">
                  <p className="text-[11px] font-extrabold text-[#15803D]">كوبون ذكي مقترح بناءً على المبيعات</p>
                  <p className="mt-1 text-xs font-bold text-[#14171F] dark:text-white">
                    الكود: <span dir="ltr" className="font-mono font-black">{marketingPlan.suggestedCoupon.code}</span> — خصم{' '}
                    {formatEgp(marketingPlan.suggestedCoupon.discountEgp)} (حد أدنى{' '}
                    {formatEgp(marketingPlan.suggestedCoupon.minOrderEgp)})
                  </p>
                  <button
                    type="button"
                    disabled={busyAction === 'coupon'}
                    onClick={() => void handleCreateSuggestedCoupon()}
                    className="tap-press mt-3 inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#15803D] px-3.5 text-xs font-bold text-white hover:bg-[#166534] disabled:opacity-60"
                  >
                    <Tag className="h-3.5 w-3.5" />
                    <span>{busyAction === 'coupon' ? 'جاري الإنشاء...' : 'إنشاء الكوبون في Firebase فوراً'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Ready Social Campaigns + Live Gemini Copywriter */}
            <div className="rp-admin-surface rounded-[22px] p-4 sm:p-5">
              <h3 className="font-display text-sm font-black text-[#14171F] dark:text-white">
                منشورات تسويقية جاهزة للنشر
              </h3>
              <div className="mt-3 space-y-2.5">
                {marketingPlan.socialPosts.map((post, idx) => (
                  <div key={idx} className="rp-admin-subcard rounded-2xl p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold text-[#B5141C]">{post.channelAr}</span>
                      <button
                        type="button"
                        onClick={() => handleCopy(`post-${idx}`, post.bodyAr)}
                        className="tap-press inline-flex items-center gap-1 rounded-lg bg-[#14171F]/8 px-2.5 py-1 text-[11px] font-bold text-[#14171F] dark:bg-white/10 dark:text-white"
                      >
                        {copiedId === `post-${idx}` ? <Check className="h-3 w-3 text-[#15803D]" /> : <Copy className="h-3 w-3" />}
                        <span>{copiedId === `post-${idx}` ? 'تم النسخ' : 'نسخ'}</span>
                      </button>
                    </div>
                    <p className="mt-1.5 whitespace-pre-line text-xs font-semibold leading-relaxed text-[#2D3545] dark:text-[#CBD3E1]">
                      {post.bodyAr}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-4 rounded-2xl border border-[#14171F]/10 bg-[#F7F8FA] p-3.5 dark:border-white/10 dark:bg-[#141822]">
                <p className="text-xs font-extrabold text-[#14171F] dark:text-white">
                  اطلب حملة مخصصة من وكيل التسويق (Gemini)
                </p>
                <textarea
                  rows={2}
                  value={customMarketingPrompt}
                  onChange={(e) => setCustomMarketingPrompt(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-[#14171F]/12 bg-white p-2.5 text-xs font-semibold text-[#14171F] focus:border-[#B5141C] focus:outline-none dark:border-white/12 dark:bg-[#0E1118] dark:text-white"
                />
                <button
                  type="button"
                  disabled={busyAction === 'gemini-marketing'}
                  onClick={() => void handleRunGeminiMarketing()}
                  className="tap-press btn-crimson-gradient mt-2 inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white disabled:opacity-60"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{busyAction === 'gemini-marketing' ? 'جاري التوليد...' : 'توليد الحملة بالذكاء الاصطناعي'}</span>
                </button>
                {geminiMarketingOutput && (
                  <div className="mt-3 whitespace-pre-line rounded-xl bg-white p-3 text-xs font-semibold leading-relaxed text-[#14171F] dark:bg-[#0E1118] dark:text-white">
                    {geminiMarketingOutput}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* AGENT 3: SEO & Search Dominance */}
      {activeAgent === 'seo' && (
        <div className="rp-admin-surface rounded-[22px] p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#14171F]/8 pb-3.5 dark:border-white/10">
            <div>
              <h3 className="font-display text-sm font-black text-[#14171F] dark:text-white">
                وكيل تصدر نتائج بحث جوجل (SEO Agent)
              </h3>
              <p className="text-xs font-semibold text-[#5C667A] dark:text-[#9CA6B8]">
                يولّد صفحات هبوط ثابتة قابلة للأرشفة السريعة في جوجل ويحدث sitemap.xml وllms.txt تلقائياً عبر GitHub Actions.
              </p>
            </div>
            <a
              href="https://redpowe.app/sitemap.xml"
              target="_blank"
              rel="noreferrer"
              className="tap-press inline-flex min-h-[34px] items-center gap-1.5 rounded-xl bg-[#14171F] px-3 text-xs font-bold text-white dark:bg-white/12"
            >
              <span>معاينة Sitemap</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {SEO_LANDING_PAGES.map((page) => (
              <div key={page.slug} className="rp-admin-subcard rounded-2xl p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-display text-xs font-black text-[#14171F] dark:text-white">
                      {page.titleAr}
                    </p>
                    <p className="mt-1 text-[11px] font-semibold text-[#5C667A] dark:text-[#9CA6B8]">
                      الكلمة المستهدفة: <span className="font-bold text-[#B5141C]">{page.targetKeywordAr}</span>
                    </p>
                  </div>
                  <a
                    href={page.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#14171F]/8 text-[#14171F] hover:bg-[#B5141C] hover:text-white dark:bg-white/10 dark:text-white"
                    aria-label={page.titleAr}
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
                <p dir="ltr" className="mt-2 truncate font-mono text-[11px] text-[#6C7689]">
                  {page.url}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* AGENT 4: QA & Site Health */}
      {activeAgent === 'qa' && (
        <div className="rp-admin-surface rounded-[22px] p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#14171F]/8 pb-3.5 dark:border-white/10">
            <div>
              <h3 className="font-display text-sm font-black text-[#14171F] dark:text-white">
                تقرير وكيل الجودة وفحص الأخطاء (QA Agent)
              </h3>
              <p className="text-xs font-semibold text-[#5C667A] dark:text-[#9CA6B8]">
                فحص لحظي لإعدادات المتجر + فحص آلي يومي للكود والاختبارات وروابط الـ SEO على GitHub Actions.
              </p>
            </div>
            <a
              href="https://github.com/ABDO-SA3D/redpower-pubg/actions"
              target="_blank"
              rel="noreferrer"
              className="tap-press btn-crimson-gradient inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold text-white"
            >
              <span>تقارير GitHub Actions</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="mt-4 space-y-2.5">
            {healthAudit.checks.map((item) => (
              <div
                key={item.id}
                className="rp-admin-subcard flex items-start justify-between gap-3 rounded-2xl p-3.5"
              >
                <div>
                  <p className="text-xs font-black text-[#14171F] dark:text-white">{item.titleAr}</p>
                  <p className="mt-1 text-[11.5px] font-semibold text-[#5C667A] dark:text-[#9CA6B8]">
                    {item.detailAr}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-lg px-2.5 py-0.5 text-[10.5px] font-extrabold ${
                    item.status === 'pass'
                      ? 'bg-[#15803D]/15 text-[#15803D] dark:text-[#4ADE80]'
                      : item.status === 'warn'
                        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        : 'bg-[#B5141C] text-white'
                  }`}
                >
                  {item.status === 'pass' ? 'ممتاز' : item.status === 'warn' ? 'تحسين مقترح' : 'عاجل'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
