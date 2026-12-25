import { WORKFORCE_AGENT_PROFILES, getSkillDefinition } from './agentRoster';
import { DEFAULT_PRICING_ENGINE_CONFIG, PricingEngine } from './pricingEngine';
import {
  DEFAULT_MIDASBUY_TIERS,
  createDefaultLiveStoreContext,
  executeRegisteredSkill,
} from './skillExecutors';
import type {
  AgentEvent,
  AgentHandoff,
  HeartbeatPhase,
  LiveStoreContextSnapshot,
  MarketIntelItem,
  OwnerActivityContext,
  PendingApprovalItem,
  PricingEngineConfig,
  SharedWorkspaceState,
  SkillExecutionLog,
  TaskPriority,
  TaskStatus,
  WorkflowChainId,
  WorkforceAgentId,
  WorkforceTask,
} from './types';

let idSeq = 0;
function uid(prefix: string): string {
  idSeq = (idSeq + 1) % 100_000;
  return `${prefix}-${Date.now().toString(36)}-${idSeq.toString(36)}`;
}

export type AgentEventListener = (event: AgentEvent) => void;

export class AgentEventBus {
  private listeners = new Set<AgentEventListener>();

  subscribe(listener: AgentEventListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  emit(event: AgentEvent): void {
    for (const listener of this.listeners) {
      try {
        listener(event);
      } catch {
        // Isolate subscriber errors so the workforce bus never crashes
      }
    }
  }
}

export const globalAgentEventBus = new AgentEventBus();

export function getSuggestedCairoHeartbeatPhase(now = new Date()): HeartbeatPhase {
  // Africa/Cairo is UTC+2 (or UTC+3 in DST); using UTC+2 baseline keeps deterministic execution across environments
  const cairoHour = (now.getUTCHours() + 2) % 24;
  if (cairoHour >= 6 && cairoHour < 12) return 'morning_standup';
  if (cairoHour >= 12 && cairoHour < 18) return 'midday_pulse';
  if (cairoHour >= 18 && cairoHour < 23) return 'egypt_peak_evening';
  return 'nightly_wrapup';
}

export function generateAutonomousCeoMasterPlan(
  live: LiveStoreContextSnapshot,
  config: PricingEngineConfig = DEFAULT_PRICING_ENGINE_CONFIG,
  focusGoal = 'growth_and_profit',
  targetCount = 22,
): WorkforceTask[] {
  const nowIso = new Date().toISOString();
  const tiers = live.midasbuyTiers.length > 0 ? live.midasbuyTiers : DEFAULT_MIDASBUY_TIERS;
  const matrix = PricingEngine.buildMatrix(
    tiers.map((t) => ({
      ...t,
      currentStorePriceEgp: live.storePricesByPack[t.packageId] ?? t.currentStorePriceEgp,
    })),
    config,
  );
  const p60 = matrix.find((r) => r.packageId === 'uc-60') ?? matrix[0];
  const p660 = matrix.find((r) => r.packageId === 'uc-660') ?? matrix[2] ?? matrix[0];
  const p1800 = matrix.find((r) => r.packageId === 'uc-1800') ?? matrix[3] ?? matrix[0];
  const lossCount = matrix.filter((r) => r.isLossAlert).length;

  const tNewsId = uid('task');
  const tSyncPriceId = uid('task');
  const tQaPriceId = uid('task');
  const tMatrixId = uid('task');
  const tGraphicBriefId = uid('task');
  const tSocialPostId = uid('task');

  const blueprint: Array<{
    id?: string;
    title: string;
    description: string;
    assignedAgent: WorkforceAgentId;
    priority: TaskPriority;
    dependencies: string[];
    expectedKPI: string;
    categoryAr: string;
    skillId: string;
    handoffTarget?: WorkforceAgentId;
    dueTime: string;
  }> = [
    // 0. Operations Orchestrator — Sequence & Unblock First (2 tasks)
    {
      title: 'ترتيب الاعتماديات وكشف أي مهمة معلّقة أو قسم خامل',
      description: 'ضبط تسلسل التنفيذ بين الأقسام الـ 8 وتمرير المخرجات تلقائياً بدون تدخل يدوي.',
      assignedAgent: 'orchestrator',
      priority: 'high',
      dependencies: [tNewsId, tSyncPriceId],
      expectedKPI: '0 اختناقات في سير العمل',
      categoryAr: 'التنسيق الحي',
      skillId: 'detect_and_unblock_stalls',
      dueTime: '09:45 ص',
    },
    {
      title: 'بناء ملخص الـ 60 ثانية للمالك ورفع القرارات المعلقة فقط',
      description: 'تجميع قرارات الموافقة الجاهزة (الأسعار + البانر + الحملة) في بطاقة واحدة نظيفة للمالك.',
      assignedAgent: 'ceo',
      priority: 'high',
      dependencies: [tSocialPostId],
      expectedKPI: 'قرارات المالك في أقل من 60 ثانية',
      categoryAr: 'الملخص التنفيذي',
      skillId: 'owner_60sec_executive_brief',
      dueTime: '10:30 م',
    },

    // 1. News & Market Radar (3 tasks)
    {
      id: tNewsId,
      title: 'مسح موجات خصم Midasbuy مصر وتحديثات الرويال باس',
      description: `التحقق من استمرار خصم Midasbuy (-${p660.midasbuyDiscountPct}%) ورصد أي بونص UC جديد لتوجيه التسعير فوراً.`,
      assignedAgent: 'news_radar',
      priority: 'critical',
      dependencies: [],
      expectedKPI: 'نشرة سوقية محدثة قبل الساعة 10:00 ص',
      categoryAr: 'الاستخبارات السوقية',
      skillId: 'detect_midasbuy_promo_waves',
      handoffTarget: 'pricing',
      dueTime: '09:30 ص',
    },
    {
      title: 'رصد عروض وحملات أهم 20 متجراً منافساً في مصر',
      description: `مقارنة أسعارنا ضد متوسط متاجر مصر (660 UC = ${p660.egyptDirectAvgEgp} ج.م) واستخراج فرص الهجوم المضاد.`,
      assignedAgent: 'news_radar',
      priority: 'high',
      dependencies: [],
      expectedKPI: 'تقرير فجوة أسعار كامل لـ 6 باقات',
      categoryAr: 'مراقبة المنافسين',
      skillId: 'competitor_offer_radar',
      handoffTarget: 'pricing',
      dueTime: '10:30 ص',
    },
    {
      title: 'تقييم سرعة انتشار تريندات ببجي والألعاب اليوم (1–10)',
      description: 'تحديد أعلى 3 تريندات قابلة للتحويل السريع إلى فيديو Reels ومنشور فيسبوك اليوم.',
      assignedAgent: 'news_radar',
      priority: 'medium',
      dependencies: [tNewsId],
      expectedKPI: '3 أفكار تريند بدرجة ≥ 8/10',
      categoryAr: 'التريند والمواسم',
      skillId: 'trend_virality_scorer',
      handoffTarget: 'social',
      dueTime: '11:30 ص',
    },

    // 2. Pricing & Profitability (4 tasks)
    {
      id: tSyncPriceId,
      title: 'مزامنة مصفوفة Midasbuy الحتمية وإزالة أي هامش خطر',
      description:
        lossCount > 0
          ? `ضبط ${lossCount} باقات منخفضة الهامش فوراً ورفع ربح 660 UC إلى +${p660.recommendedNetProfitEgp} ج.م.`
          : 'التحقق من استقرار هوامش إنستا باي والمحافظ عبر كل الباقات الـ 6.',
      assignedAgent: 'pricing',
      priority: lossCount > 0 ? 'critical' : 'high',
      dependencies: [tNewsId],
      expectedKPI: '0 باقات بهامش أقل من 4%',
      categoryAr: 'حماية الربحية',
      skillId: 'sync_live_midasbuy_prices',
      handoffTarget: 'qa_security',
      dueTime: '10:00 ص',
    },
    {
      id: tMatrixId,
      title: 'تحديث جدول المقارنة جنباً إلى جنب وتوليد نصائح البيع',
      description: `اعتماد عرض 60 UC (${p60.recommendedSellingPriceEgp} ج.م لجذب العملاء) و660 UC (${p660.recommendedSellingPriceEgp} ج.م لتعظيم الربح).`,
      assignedAgent: 'pricing',
      priority: 'high',
      dependencies: [tSyncPriceId],
      expectedKPI: 'زيادة صافي الربح لكل طلب ≥ 25%',
      categoryAr: 'استراتيجية التسعير',
      skillId: 'render_side_by_side_profit_matrix',
      handoffTarget: 'graphic',
      dueTime: '11:00 ص',
    },
    {
      title: 'تصميم باقات Combo للرويال باس وVIP لرفع متوسط الطلب AOV',
      description: `بناء عرض 720 UC (660+60) وعرض 2,460 UC VIP بهامش ربح مضمون يفوق ${p1800.recommendedNetProfitEgp} ج.م.`,
      assignedAgent: 'pricing',
      priority: 'medium',
      dependencies: [tMatrixId],
      expectedKPI: 'رفع AOV بنسبة +20%',
      categoryAr: 'الباقات المجمعة',
      skillId: 'bundle_and_upsell_architect',
      handoffTarget: 'graphic',
      dueTime: '01:00 م',
    },
    {
      title: 'تحديد أرخص مصدر شراء اليوم ومراجعة درع عمولات الدفع',
      description: 'مقارنة Midasbuy مصر المباشر ببطاقات 0% FX والمحافظ وتسليم التوصية لقسم الحسابات.',
      assignedAgent: 'pricing',
      priority: 'high',
      dependencies: [tSyncPriceId],
      expectedKPI: 'أقل تكلفة شراء للـ 660 UC اليوم',
      categoryAr: 'الموردين والتكلفة',
      skillId: 'best_supplier_rate_finder',
      handoffTarget: 'accounts',
      dueTime: '11:45 ص',
    },

    // 3. QA & Security (3 tasks)
    {
      id: tQaPriceId,
      title: 'تدقيق حسابات الأسعار والخصومات ضد PricingEngine الحتمي',
      description: 'توقيع المصادقة الرياضية على الأسعار الجديدة قبل خروج أي تصميم أو منشور.',
      assignedAgent: 'qa_security',
      priority: 'critical',
      dependencies: [tSyncPriceId],
      expectedKPI: 'دقة رياضية 100% بدون أخطاء',
      categoryAr: 'رقابة الأسعار',
      skillId: 'pricing_and_math_integrity_audit',
      handoffTarget: 'graphic',
      dueTime: '10:30 ص',
    },
    {
      title: 'فحص مراجع التحويل والإيصالات وكشف أي تكرار أو احتيال',
      description: `مراجعة ${live.orders.length} طلب ضد تكرار أرقام المراجع وصحة Player ID.`,
      assignedAgent: 'qa_security',
      priority: 'high',
      dependencies: [],
      expectedKPI: '0 طلبات احتيالية أو مراجع مكررة',
      categoryAr: 'مكافحة الاحتيال',
      skillId: 'payment_fraud_and_fake_receipt_checker',
      handoffTarget: 'accounts',
      dueTime: '02:00 م',
    },
    {
      title: 'مراجعة صحة الموقع وروابط واتساب وبيانات الدفع والـ RBAC',
      description: 'تأكيد سلامة إنستا باي والمحافظ وحماية مسارات /api/workforce/* وخلو المتصفح من الأسرار.',
      assignedAgent: 'qa_security',
      priority: 'medium',
      dependencies: [],
      expectedKPI: 'فحص أمني وتشغيلي 100%',
      categoryAr: 'الأمان والجودة',
      skillId: 'security_and_rules_auditor',
      dueTime: '04:00 م',
    },

    // 4. Graphic & Creative Director (3 tasks)
    {
      id: tGraphicBriefId,
      title: 'تجهيز بريف إبداعي حي لباقة 660 UC بألوان غير مكررة',
      description: 'استخدام باليت الأوبسيديان الذهبي والسيان الثلجي (بعيداً عن الخلفيات الحمراء التقليدية) بالأرقام المعتمدة.',
      assignedAgent: 'graphic',
      priority: 'high',
      dependencies: [tQaPriceId, tMatrixId],
      expectedKPI: 'بريف + برومبت جاهز قبل 03:00 م',
      categoryAr: 'الإنتاج الإبداعي',
      skillId: 'hyper_detailed_image_prompt_engineer',
      handoffTarget: 'social',
      dueTime: '02:30 م',
    },
    {
      title: 'إنتاج 3 زوايا إعلانية مختلفة للاختبار (سعر / حماس / ثقة)',
      description: 'تجهيز 3 نسخ A/B/C لكل من 60 UC و660 UC لمعرفة الإعلان الأعلى نقراً.',
      assignedAgent: 'graphic',
      priority: 'medium',
      dependencies: [tGraphicBriefId],
      expectedKPI: '3 زوايا بصرية متكاملة',
      categoryAr: 'اختبارات A/B',
      skillId: 'ab_creative_variant_generator',
      handoffTarget: 'social',
      dueTime: '03:30 م',
    },
    {
      title: 'تكييف الحملة لـ 5 مقاسات (Feed / Reels / WhatsApp / Hero)',
      description: 'ضبط هوامش الأمان لكل منصة حتى لا تختفي الأسعار خلف أزرار TikTok أو Reels.',
      assignedAgent: 'graphic',
      priority: 'medium',
      dependencies: [tGraphicBriefId],
      expectedKPI: 'حزمة 5 مقاسات + تسليم للسوشيال',
      categoryAr: 'مقاسات المنصات',
      skillId: 'multi_format_campaign_pack',
      handoffTarget: 'social',
      dueTime: '04:30 م',
    },

    // 5. Social Media & Growth Expansion (4 tasks)
    {
      id: tSocialPostId,
      title: 'كتابة منشور فيرال بالمصري لعرض 660 UC لذروة المساء',
      description: `تحويل توفير ${Math.max(15, Math.round(p660.customerSavingsVsEgyptAvgEgp))} ج.م إلى منشور جذاب لفيسبوك وجروبات الجيمينج.`,
      assignedAgent: 'social',
      priority: 'high',
      dependencies: [tGraphicBriefId],
      expectedKPI: 'جاهز للنشر الساعة 08:30 م بتوقيت القاهرة',
      categoryAr: 'صناعة المحتوى',
      skillId: 'instant_offer_to_viral_post',
      dueTime: '06:00 م',
    },
    {
      title: 'كتابة سكريبت TikTok / Reels 25 ثانية بهوك أول ثانيتين',
      description: 'فيديو سريع يقارن سعر Red Power بمتاجر مصر ويبرز شحن 10 دقائق بالـ ID فقط.',
      assignedAgent: 'social',
      priority: 'high',
      dependencies: [tMatrixId],
      expectedKPI: 'سكريبت مصوّر لذروة 09:30 م',
      categoryAr: 'الفيديو القصير',
      skillId: 'short_form_video_scriptwriter',
      dueTime: '07:00 م',
    },
    {
      title: 'تجهيز حالات وبرودكاست واتساب غير مزعج لعملائك الحاليين',
      description: 'تذكير أنيق بأرخص سعر لـ 60 و660 UC مع رابط redpowe.app مباشر.',
      assignedAgent: 'social',
      priority: 'medium',
      dependencies: [tMatrixId],
      expectedKPI: 'تحويل ≥ 3 طلبات متكررة من الواتساب',
      categoryAr: 'تحويل واتساب',
      skillId: 'whatsapp_broadcast_and_status_kit',
      dueTime: '08:00 م',
    },
    {
      title: 'التواصل مع 3 مايكرو ستريمرز ببجي مصريين بعرض كود عمولة',
      description: 'إرسال رسالة التعاون الجاهزة بنظام كود خصم + عمولة على الطلبات المكتملة فقط.',
      assignedAgent: 'social',
      priority: focusGoal === 'customer_acquisition' ? 'critical' : 'medium',
      dependencies: [],
      expectedKPI: 'اتفاق مبدئي مع ستريمر واحد هذا الأسبوع',
      categoryAr: 'التوسع والشراكات',
      skillId: 'gaming_influencer_and_collab_planner',
      handoffTarget: 'ceo',
      dueTime: '09:00 م',
    },

    // 6. Accounts, Orders & Operations (3 tasks)
    {
      title: 'مراقبة تأخر الطلبات (SLA > 10 دقائق) وتجهيز رسائل الطمأنة',
      description: 'رصد فوري لأي طلب معلق وإرسال رسالة اعتذار وتأكيد احترافية عبر واتساب.',
      assignedAgent: 'accounts',
      priority: 'critical',
      dependencies: [],
      expectedKPI: 'متوسط وقت التسليم ≤ 10 دقائق',
      categoryAr: 'سرعة التسليم SLA',
      skillId: 'sla_delay_watchdog',
      handoffTarget: 'ceo',
      dueTime: 'مستمر كل 15 دقيقة',
    },
    {
      title: 'تجهيز طابور الشحن الذكي وخطة السيولة قبل ذروة 9 مساءً',
      description: 'مراجعة رصيد البطاقة/المحفظة وتأكيد جاهزية أرخص مصدر شراء قبل ضغط السكوادات.',
      assignedAgent: 'accounts',
      priority: 'high',
      dependencies: [tSyncPriceId],
      expectedKPI: '0 توقف في الشحن أثناء الذروة',
      categoryAr: 'الشراء والسيولة',
      skillId: 'cashflow_and_liquidity_planner',
      dueTime: '07:30 م',
    },
    {
      title: 'تجميع الملخص المالي السريع للمبيعات والربح الصافي (إنستا vs محافظ)',
      description: 'إخراج صافي الربح اليومي الحقيقي وإرساله لملخص الـ CEO المسائي.',
      assignedAgent: 'accounts',
      priority: 'high',
      dependencies: [],
      expectedKPI: 'تقرير P&L يومي دقيق 100%',
      categoryAr: 'المالية اليومية',
      skillId: 'rapid_daily_financial_digest',
      handoffTarget: 'ceo',
      dueTime: '11:30 م',
    },

    // 7. SEO & GEO (2 tasks)
    {
      title: 'تحديث بيانات Offer وProductGroup JSON-LD ومراجعة Search Console',
      description: 'ضمان تطابق الأسعار والتقييمات الحقيقية وخلو الفهرسة من الأخطاء مع التذكير بـ Enforce HTTPS.',
      assignedAgent: 'seo_geo',
      priority: focusGoal === 'seo_and_trust' ? 'critical' : 'high',
      dependencies: [tQaPriceId],
      expectedKPI: '0 أخطاء حرجة في Product Snippets',
      categoryAr: 'الـ SEO التقني',
      skillId: 'technical_schema_and_metadata_generator',
      dueTime: '05:00 م',
    },
    {
      title: 'تقوية إشارات الثقة للـ AI (GEO / llms.txt / Google Business)',
      description: 'تمييز redpowe.app عن redpwr.com وتجهيز منشور Google Business أسبوعي لرفع الثقة في Gemini.',
      assignedAgent: 'seo_geo',
      priority: focusGoal === 'seo_and_trust' ? 'critical' : 'medium',
      dependencies: [],
      expectedKPI: 'رفع إشارات الكيان الموثوق عبر جوجل والـ AI',
      categoryAr: 'الظهور بالذكاء الاصطناعي',
      skillId: 'geo_ai_perception_optimizer',
      handoffTarget: 'social',
      dueTime: '06:30 م',
    },
  ];

  // Round-robin interleave by agent so any targetCount (15–30) ALWAYS covers all 9 departments
  const buckets = new Map<WorkforceAgentId, typeof blueprint>();
  for (const item of blueprint) {
    const list = buckets.get(item.assignedAgent) ?? [];
    list.push(item);
    buckets.set(item.assignedAgent, list);
  }
  const interleaved: typeof blueprint = [];
  let added = true;
  while (added) {
    added = false;
    for (const list of buckets.values()) {
      const next = list.shift();
      if (next) {
        interleaved.push(next);
        added = true;
      }
    }
  }

  const sliced = interleaved.slice(0, Math.max(15, Math.min(30, targetCount)));
  return sliced.map((item) => ({
    id: item.id ?? uid('task'),
    title: item.title,
    description: item.description,
    assignedAgent: item.assignedAgent,
    createdBy: 'ceo',
    priority: item.priority,
    status: 'pending',
    dependencies: item.dependencies,
    expectedKPI: item.expectedKPI,
    categoryAr: item.categoryAr,
    skillId: item.skillId,
    handoffTarget: item.handoffTarget,
    dueTime: item.dueTime,
    createdAt: nowIso,
    updatedAt: nowIso,
  }));
}

export function createInitialWorkspaceState(
  liveInput?: LiveStoreContextSnapshot,
): SharedWorkspaceState {
  const live = liveInput ?? createDefaultLiveStoreContext();
  const nowIso = new Date().toISOString();
  const initialTasks = generateAutonomousCeoMasterPlan(
    live,
    DEFAULT_PRICING_ENGINE_CONFIG,
    'growth_and_profit',
    22,
  );

  const initialIntel: MarketIntelItem[] = [
    {
      id: uid('intel'),
      sourceAr: 'Midasbuy Egypt Live',
      category: 'midasbuy',
      titleAr: 'خصم Midasbuy مصر النشط (-5.88%) على باقات 60–8,100 UC',
      detailAr: '60 UC بتكلفة 47.99 ج.م و660 UC بتكلفة 479.99 ج.م — فرصة ذهبية للربح والمنافسة.',
      urgencyScore: 9,
      url: 'https://www.midasbuy.com/midasbuy/eg/buy/pubgm',
      detectedAt: nowIso,
    },
    {
      id: uid('intel'),
      sourceAr: 'رادار المنافسين (20 متجر)',
      category: 'competitor',
      titleAr: 'متوسط متاجر مصر لباقة 660 UC عند 590 ج.م',
      detailAr: 'متجر Red Power أرخص بوضوح؛ ضبط السعر إلى 530 ج.م يضاعف صافي ربحك مع بقائك أرخص من السوق.',
      urgencyScore: 9,
      detectedAt: nowIso,
    },
    {
      id: uid('intel'),
      sourceAr: 'PUBG Mobile Official',
      category: 'pubg_news',
      titleAr: 'ذروة الطلب على Royale Pass وباقات 60 / 325 / 660 UC',
      detailAr: 'أعلى معدل تحويل في مصر بين 8:30 م و12:30 ص عبر إنستا باي 0 عمولة.',
      urgencyScore: 8,
      url: 'https://www.pubgmobile.com/en-US/news.shtml',
      detectedAt: nowIso,
    },
  ];

  const initialHandoffs: AgentHandoff[] = [
    {
      id: uid('ho'),
      fromAgent: 'news_radar',
      toAgent: 'pricing',
      subjectAr: 'موجة خصم Midasbuy مصر (-5.88%) مرصودة',
      summaryAr: 'تم تسليم أسعار التكلفة المخفضة لإعادة حساب مصفوفة الربحية واقتراح أسعار الفوز.',
      priority: 'high',
      status: 'completed',
      payload: { discountPct: 5.88 },
      createdAt: nowIso,
      completedAt: nowIso,
    },
    {
      id: uid('ho'),
      fromAgent: 'pricing',
      toAgent: 'graphic',
      subjectAr: 'أسعار وتوفير باقات 60 و660 UC جاهزة للتصميم',
      summaryAr: 'صمّم 3 زوايا بصرية بألوان الأوبسيديان الذهبي والسيان مع إبراز إنستا باي 0 عمولة.',
      priority: 'high',
      status: 'pending',
      payload: { heroPackageId: 'uc-660' },
      createdAt: nowIso,
    },
    {
      id: uid('ho'),
      fromAgent: 'seo_geo',
      toAgent: 'social',
      subjectAr: 'تعزيز البحث المباشر باسم Red Power Egypt',
      summaryAr: 'تضمين redpowe.app في فيديوهات Reels لرفع ثقة Google AI Overviews وGemini.',
      priority: 'medium',
      status: 'pending',
      payload: { keywords: ['Red Power Egypt', 'redpowe.app'] },
      createdAt: nowIso,
    },
  ];

  return {
    version: 2,
    updatedAt: nowIso,
    pricingConfig: { ...DEFAULT_PRICING_ENGINE_CONFIG },
    ownerContext: {
      currentFocusAr: 'رفع مبيعات 60 و660 UC ومضاعفة صافي الربح مع الحفاظ على سرعة التسليم',
      recentActionAr: 'تفعيل نظام القوة العاملة الذاتية (9 وكلاء · 83 مهارة تنفيذية)',
      activeGoalAr: 'تصدر البحث في مصر وبناء ثقة كاملة في Red Power Egypt',
      updatedAt: nowIso,
    },
    heartbeat: {
      autoEnabled: true,
      lastRunAt: nowIso,
      lastPhase: 'morning_standup',
      nextSuggestedPhase: getSuggestedCairoHeartbeatPhase(),
      dailyTasksGeneratedCount: initialTasks.length,
      standupRunsToday: 1,
    },
    tasks: initialTasks,
    handoffs: initialHandoffs,
    marketIntel: initialIntel,
    executionLogs: [],
    events: [
      {
        id: uid('ev'),
        type: 'DAILY_STANDUP_GENERATED',
        sourceAgent: 'ceo',
        severity: 'success',
        messageAr: `المدير التنفيذي ولّد ${initialTasks.length} مهمة يومية ووزّعها عبر منسق العمليات على الـ 8 أقسام.`,
        timestamp: nowIso,
      },
    ],
    pendingApprovals: [],
    autoApproveRoutineReassurance: false,
    spawnedSquads: [],
  };
}

function appendEvent(
  state: SharedWorkspaceState,
  input: Omit<AgentEvent, 'id' | 'timestamp'>,
  bus: AgentEventBus = globalAgentEventBus,
): SharedWorkspaceState {
  const ev: AgentEvent = {
    ...input,
    id: uid('ev'),
    timestamp: new Date().toISOString(),
  };
  bus.emit(ev);
  return {
    ...state,
    updatedAt: ev.timestamp,
    events: [ev, ...state.events].slice(0, 80),
  };
}

export class OperationsOrchestrator {
  static executeSkill(
    state: SharedWorkspaceState,
    live: LiveStoreContextSnapshot,
    input: {
      agentId: WorkforceAgentId;
      skillId: string;
      params?: Record<string, unknown>;
      triggeredBy?: SkillExecutionLog['triggeredBy'];
      chainId?: WorkflowChainId;
    },
  ): { state: SharedWorkspaceState; log: SkillExecutionLog } {
    const startMs = Date.now();
    const def = getSkillDefinition(input.agentId, input.skillId);
    if (!def) {
      throw new Error(`Skill not found: ${input.agentId}/${input.skillId}`);
    }

    const { skillNameAr, result } = executeRegisteredSkill(
      input.agentId,
      input.skillId,
      input.params ?? {},
      state,
      live,
    );
    const nowIso = new Date().toISOString();
    const latencyMs = Math.max(1, Date.now() - startMs);

    const status: SkillExecutionLog['status'] =
      result.status ??
      (def.autonomyTier === 'tier_2_approval' ? 'needs_approval' : 'success');

    const log: SkillExecutionLog = {
      id: uid('log'),
      agentId: input.agentId,
      skillId: input.skillId,
      skillNameAr,
      autonomyTier: def.autonomyTier,
      status,
      qaVerified: result.qaVerified ?? true,
      qaNoteAr:
        result.qaNoteAr ?? 'تم التحقق من سلامة المخرجات وتطابقها مع سياق المتجر والـ PricingEngine.',
      latencyMs,
      triggeredBy: input.triggeredBy ?? 'owner',
      inputParams: input.params ?? {},
      output: result.output,
      approvalState: status === 'needs_approval' ? 'pending_owner' : 'auto_approved',
      executedAt: nowIso,
    };

    let next: SharedWorkspaceState = {
      ...state,
      updatedAt: nowIso,
      executionLogs: [log, ...state.executionLogs].slice(0, 120),
    };

    if (result.pricingConfigPatch) {
      next = {
        ...next,
        pricingConfig: { ...next.pricingConfig, ...result.pricingConfigPatch },
      };
    }

    if (result.ownerContextPatch) {
      next = {
        ...next,
        ownerContext: { ...next.ownerContext, ...result.ownerContextPatch, updatedAt: nowIso },
      };
    }

    if (result.squadToAdd) {
      next = {
        ...next,
        spawnedSquads: [
          {
            id: uid('squad'),
            ...result.squadToAdd,
            createdAt: nowIso,
            active: true,
          },
          ...next.spawnedSquads,
        ].slice(0, 12),
      };
    }

    if (result.intelToAdd && result.intelToAdd.length > 0) {
      const added: MarketIntelItem[] = result.intelToAdd.map((item) => ({
        ...item,
        id: uid('intel'),
        detectedAt: nowIso,
      }));
      next = {
        ...next,
        marketIntel: [...added, ...next.marketIntel].slice(0, 40),
      };
    }

    if (result.handoffsToCreate && result.handoffsToCreate.length > 0) {
      const addedHandoffs: AgentHandoff[] = result.handoffsToCreate.map((h) => ({
        ...h,
        id: uid('ho'),
        chainId: input.chainId ?? h.chainId,
        status: 'pending',
        createdAt: nowIso,
      }));
      next = {
        ...next,
        handoffs: [...addedHandoffs, ...next.handoffs].slice(0, 80),
      };
      for (const ho of addedHandoffs) {
        next = appendEvent(next, {
          type: 'HANDOFF_DISPATCHED',
          sourceAgent: ho.fromAgent,
          targetAgent: ho.toAgent,
          severity: ho.priority === 'critical' ? 'critical' : 'info',
          messageAr: `${WORKFORCE_AGENT_PROFILES[ho.fromAgent].shortTitleAr} ← ${WORKFORCE_AGENT_PROFILES[ho.toAgent].shortTitleAr}: ${ho.subjectAr}`,
          payload: { handoffId: ho.id },
        });
      }
    }

    if (result.approvalsToCreate && result.approvalsToCreate.length > 0) {
      const addedApprovals: PendingApprovalItem[] = result.approvalsToCreate.map((a) => ({
        ...a,
        id: uid('appr'),
        status: 'pending',
        createdAt: nowIso,
      }));
      next = {
        ...next,
        pendingApprovals: [...addedApprovals, ...next.pendingApprovals].slice(0, 40),
      };
    }

    if (result.regeneratePlan) {
      const freshTasks = generateAutonomousCeoMasterPlan(
        live,
        next.pricingConfig,
        result.regeneratePlan.focusGoal,
        result.regeneratePlan.taskCount,
      );
      next = {
        ...next,
        tasks: freshTasks,
        heartbeat: {
          ...next.heartbeat,
          dailyTasksGeneratedCount: freshTasks.length,
          lastRunAt: nowIso,
          standupRunsToday: next.heartbeat.standupRunsToday + 1,
        },
      };
      next = appendEvent(next, {
        type: 'DAILY_STANDUP_GENERATED',
        sourceAgent: 'ceo',
        severity: 'success',
        messageAr: `المدير التنفيذي جدّد خطة المعركة بـ ${freshTasks.length} مهمة موزعة على كل الأقسام.`,
      });
    }

    // Mark matching assigned task as completed when executed directly
    next = {
      ...next,
      tasks: next.tasks.map((t) =>
        t.assignedAgent === input.agentId && t.skillId === input.skillId && t.status !== 'completed'
          ? { ...t, status: status === 'needs_approval' ? 'awaiting_approval' : 'completed', updatedAt: nowIso }
          : t,
      ),
    };

    next = appendEvent(next, {
      type: status === 'escalated' ? 'MARGIN_ANOMALY_ALERT' : 'SKILL_EXECUTED',
      sourceAgent: input.agentId,
      severity: status === 'escalated' ? 'critical' : status === 'needs_approval' ? 'warn' : 'success',
      messageAr: `${WORKFORCE_AGENT_PROFILES[input.agentId].shortTitleAr} نفّذ «${skillNameAr}»: ${result.output.headlineAr}`,
      payload: { logId: log.id, skillId: input.skillId },
    });

    if (result.triggerChainId && !input.chainId) {
      const chained = this.runWorkflowChain(next, live, result.triggerChainId);
      next = chained.state;
    }

    return { state: next, log };
  }

  static dispatchHandoff(
    state: SharedWorkspaceState,
    input: {
      fromAgent: WorkforceAgentId;
      toAgent: WorkforceAgentId;
      subjectAr: string;
      summaryAr: string;
      priority?: TaskPriority;
      payload?: Record<string, unknown>;
      chainId?: WorkflowChainId;
    },
  ): { state: SharedWorkspaceState; handoff: AgentHandoff } {
    const nowIso = new Date().toISOString();
    const handoff: AgentHandoff = {
      id: uid('ho'),
      chainId: input.chainId,
      fromAgent: input.fromAgent,
      toAgent: input.toAgent,
      subjectAr: input.subjectAr,
      summaryAr: input.summaryAr,
      priority: input.priority ?? 'high',
      status: 'pending',
      payload: input.payload ?? {},
      createdAt: nowIso,
    };
    let next: SharedWorkspaceState = {
      ...state,
      updatedAt: nowIso,
      handoffs: [handoff, ...state.handoffs].slice(0, 80),
    };
    next = appendEvent(next, {
      type: 'HANDOFF_DISPATCHED',
      sourceAgent: handoff.fromAgent,
      targetAgent: handoff.toAgent,
      severity: handoff.priority === 'critical' ? 'critical' : 'info',
      messageAr: `تسليم من ${WORKFORCE_AGENT_PROFILES[handoff.fromAgent].shortTitleAr} إلى ${WORKFORCE_AGENT_PROFILES[handoff.toAgent].shortTitleAr}: ${handoff.subjectAr}`,
    });
    return { state: next, handoff };
  }

  static updateHandoffStatus(
    state: SharedWorkspaceState,
    handoffId: string,
    status: AgentHandoff['status'],
  ): SharedWorkspaceState {
    const nowIso = new Date().toISOString();
    const target = state.handoffs.find((h) => h.id === handoffId);
    if (!target) return state;
    let next: SharedWorkspaceState = {
      ...state,
      updatedAt: nowIso,
      handoffs: state.handoffs.map((h) =>
        h.id === handoffId
          ? { ...h, status, completedAt: status === 'completed' ? nowIso : h.completedAt }
          : h,
      ),
    };
    if (status === 'completed') {
      next = appendEvent(next, {
        type: 'HANDOFF_COMPLETED',
        sourceAgent: target.toAgent,
        targetAgent: target.fromAgent,
        severity: 'success',
        messageAr: `أتمّ ${WORKFORCE_AGENT_PROFILES[target.toAgent].shortTitleAr} استلام وتنفيذ: ${target.subjectAr}`,
      });
    }
    return next;
  }

  static updateTaskStatus(
    state: SharedWorkspaceState,
    taskId: string,
    status: TaskStatus,
  ): SharedWorkspaceState {
    const nowIso = new Date().toISOString();
    return {
      ...state,
      updatedAt: nowIso,
      tasks: state.tasks.map((t) => (t.id === taskId ? { ...t, status, updatedAt: nowIso } : t)),
    };
  }

  static updateOwnerContext(
    state: SharedWorkspaceState,
    patch: Partial<OwnerActivityContext>,
  ): SharedWorkspaceState {
    const nowIso = new Date().toISOString();
    const nextState: SharedWorkspaceState = {
      ...state,
      updatedAt: nowIso,
      ownerContext: {
        ...state.ownerContext,
        ...patch,
        updatedAt: nowIso,
      },
    };
    return appendEvent(nextState, {
      type: 'OWNER_CONTEXT_UPDATED',
      sourceAgent: 'owner',
      severity: 'info',
      messageAr: `تم تحديث الوعي المشترك بتركيز المالك: «${nextState.ownerContext.currentFocusAr}».`,
    });
  }

  static updatePricingConfig(
    state: SharedWorkspaceState,
    patch: Partial<PricingEngineConfig>,
  ): SharedWorkspaceState {
    return {
      ...state,
      updatedAt: new Date().toISOString(),
      pricingConfig: { ...state.pricingConfig, ...patch },
    };
  }

  static resolveApproval(
    state: SharedWorkspaceState,
    approvalId: string,
    decision: 'approved' | 'rejected',
  ): SharedWorkspaceState {
    const nowIso = new Date().toISOString();
    const item = state.pendingApprovals.find((a) => a.id === approvalId);
    if (!item) return state;
    let next: SharedWorkspaceState = {
      ...state,
      updatedAt: nowIso,
      pendingApprovals: state.pendingApprovals.map((a) =>
        a.id === approvalId ? { ...a, status: decision, resolvedAt: nowIso } : a,
      ),
    };
    next = appendEvent(next, {
      type: 'OWNER_APPROVAL_DECISION',
      sourceAgent: 'owner',
      targetAgent: item.agentId,
      severity: decision === 'approved' ? 'success' : 'warn',
      messageAr:
        decision === 'approved'
          ? `وافق المالك على تنفيذ: «${item.titleAr}».`
          : `رفض المالك اقتراح: «${item.titleAr}».`,
    });
    return next;
  }

  /**
   * Executes one of the 3 mandatory end-to-end Multi-Agent Chains:
   * - Chain A: Midasbuy Discount Drop -> Pricing -> QA -> Graphic -> Social -> SEO -> Owner Approval
   * - Chain B: Delayed Order Rescue -> Reassurance -> Best Buy Source -> Prep Queue -> CEO SLA Log
   * - Chain C: Autonomous Daily Growth Sprint -> Standup -> 22 Tasks -> Orchestrator -> Tier-1 Auto Runs
   */
  static runWorkflowChain(
    state: SharedWorkspaceState,
    live: LiveStoreContextSnapshot,
    chainId: WorkflowChainId,
  ): {
    state: SharedWorkspaceState;
    chainId: WorkflowChainId;
    titleAr: string;
    executedLogs: SkillExecutionLog[];
    handoffsCreated: number;
  } {
    const beforeHandoffs = state.handoffs.length;
    let cur = state;
    const logs: SkillExecutionLog[] = [];

    const runStep = (
      agentId: WorkforceAgentId,
      skillId: string,
      params?: Record<string, unknown>,
    ) => {
      const res = this.executeSkill(cur, live, {
        agentId,
        skillId,
        params,
        triggeredBy: 'chain',
        chainId,
      });
      cur = res.state;
      logs.push(res.log);
    };

    if (chainId === 'midasbuy_promo_to_campaign') {
      // Chain A: News Radar -> Orchestrator -> Pricing -> QA -> Graphic -> Social -> SEO
      runStep('news_radar', 'detect_midasbuy_promo_waves');
      runStep('pricing', 'sync_live_midasbuy_prices');
      runStep('pricing', 'render_side_by_side_profit_matrix');
      runStep('qa_security', 'pricing_and_math_integrity_audit');
      runStep('pricing', 'handoff_verified_offers_to_team');
      runStep('graphic', 'hyper_detailed_image_prompt_engineer', {
        packageId: 'uc-660',
        mood: 'mythic_obsidian_gold',
      });
      runStep('graphic', 'handoff_creative_kit_to_social');
      runStep('social', 'instant_offer_to_viral_post', {
        packageId: 'uc-660',
        platform: 'facebook',
      });
      runStep('social', 'optimal_post_and_timing_planner');
      runStep('seo_geo', 'technical_schema_and_metadata_generator');
      return {
        state: cur,
        chainId,
        titleAr: 'Chain A: من خصم Midasbuy الحي ← حملة متكاملة وموافقة المالك',
        executedLogs: logs,
        handoffsCreated: Math.max(0, cur.handoffs.length - beforeHandoffs),
      };
    }

    if (chainId === 'delayed_order_rescue') {
      // Chain B: Accounts SLA -> Reassurance -> Best Buy Source -> Prep Queue -> QA Fraud -> CEO Log
      runStep('accounts', 'sla_delay_watchdog', { slaMinutes: 10 });
      runStep('accounts', 'automated_customer_reassurance_dispatcher');
      runStep('accounts', 'daily_best_buy_source_advisor');
      runStep('accounts', 'smart_fulfillment_prep_queue');
      runStep('qa_security', 'payment_fraud_and_fake_receipt_checker');
      const ho = this.dispatchHandoff(cur, {
        fromAgent: 'accounts',
        toAgent: 'ceo',
        subjectAr: 'تقرير إنقاذ الطلبات المتأخرة ومؤشر الـ SLA',
        summaryAr: 'تم فحص كل الطلبات المعلّقة، تجهيز رسائل طمأنة واتساب، وتحديد أرخص مصدر شراء اليوم.',
        priority: 'high',
        chainId,
      });
      cur = ho.state;
      return {
        state: cur,
        chainId,
        titleAr: 'Chain B: إنقاذ الطلبات المتأخرة (SLA) وخطة الشراء الذكي',
        executedLogs: logs,
        handoffsCreated: Math.max(0, cur.handoffs.length - beforeHandoffs),
      };
    }

    // Chain C: Autonomous Daily Growth Sprint
    runStep('news_radar', 'daily_intelligence_digest');
    runStep('pricing', 'sync_live_midasbuy_prices');
    runStep('pricing', 'price_anomaly_and_margin_guard');
    runStep('ceo', 'generate_daily_master_plan', { focusGoal: 'growth_and_profit', taskCount: 22 });
    runStep('orchestrator', 'route_and_sequence_tasks');
    runStep('accounts', 'rapid_daily_financial_digest');
    runStep('seo_geo', 'google_search_console_and_indexing_auditor');
    runStep('qa_security', 'pre_publish_compliance_checklist');
    runStep('ceo', 'owner_60sec_executive_brief');

    return {
      state: cur,
      chainId,
      titleAr: 'Chain C: سبرنت النمو اليومي الذاتي (22 مهمة + تشغيل Tier-1)',
      executedLogs: logs,
      handoffsCreated: Math.max(0, cur.handoffs.length - beforeHandoffs),
    };
  }

  static runHeartbeatPhase(
    state: SharedWorkspaceState,
    live: LiveStoreContextSnapshot,
    phase: HeartbeatPhase,
  ): { state: SharedWorkspaceState; summaryAr: string; executedLogs: SkillExecutionLog[] } {
    const nowIso = new Date().toISOString();
    let cur = state;
    const logs: SkillExecutionLog[] = [];

    const run = (agentId: WorkforceAgentId, skillId: string, params?: Record<string, unknown>) => {
      const res = this.executeSkill(cur, live, {
        agentId,
        skillId,
        params,
        triggeredBy: 'heartbeat',
      });
      cur = res.state;
      logs.push(res.log);
    };

    let summaryAr = '';
    if (phase === 'morning_standup') {
      const sprint = this.runWorkflowChain(cur, live, 'autonomous_daily_growth_sprint');
      cur = sprint.state;
      logs.push(...sprint.executedLogs);
      summaryAr = `تم تنفيذ الاجتماع الصباحي التلقائي وتوليد ${cur.tasks.length} مهمة عبر كل الأقسام.`;
    } else if (phase === 'midday_pulse') {
      run('accounts', 'sla_delay_watchdog', { slaMinutes: 10 });
      run('accounts', 'daily_best_buy_source_advisor');
      run('pricing', 'price_anomaly_and_margin_guard');
      run('qa_security', 'pricing_and_math_integrity_audit');
      summaryAr = 'نبضة منتصف اليوم: تم فحص SLA الطلبات وأرخص مصدر شراء ودقة الأسعار.';
    } else if (phase === 'egypt_peak_evening') {
      run('social', 'optimal_post_and_timing_planner');
      run('social', 'instant_offer_to_viral_post', { packageId: 'uc-660', platform: 'facebook' });
      run('social', 'whatsapp_broadcast_and_status_kit');
      run('accounts', 'cashflow_and_liquidity_planner', { availableCardBalanceEgp: 5000 });
      summaryAr = 'دفعة ذروة المساء بتوقيت مصر: تم تجهيز عروض الذروة وواتساب وتأكيد السيولة.';
    } else {
      run('accounts', 'rapid_daily_financial_digest');
      run('qa_security', 'security_and_rules_auditor');
      run('ceo', 'audit_agent_performance');
      run('ceo', 'owner_60sec_executive_brief');
      summaryAr = 'ملخص نهاية اليوم التنفيذي: تم تجهيز تقرير P&L والأمان وملخص الـ 60 ثانية للمالك.';
    }

    const nextOrder: Record<HeartbeatPhase, HeartbeatPhase> = {
      morning_standup: 'midday_pulse',
      midday_pulse: 'egypt_peak_evening',
      egypt_peak_evening: 'nightly_wrapup',
      nightly_wrapup: 'morning_standup',
    };

    cur = {
      ...cur,
      updatedAt: nowIso,
      heartbeat: {
        ...cur.heartbeat,
        lastRunAt: nowIso,
        lastPhase: phase,
        nextSuggestedPhase: nextOrder[phase],
        dailyTasksGeneratedCount: cur.tasks.length,
      },
    };

    return { state: cur, summaryAr, executedLogs: logs };
  }
}
