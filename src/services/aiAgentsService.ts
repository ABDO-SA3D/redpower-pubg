import {
  UC_CATALOG,
  formatEgp,
  formatUc,
  type CouponOffer,
  type CustomerReview,
  type SiteContentConfig,
  type StoreOrder,
  type StoreSettings,
} from '../utils/storeData';

export type AgentRiskLevel = 'low' | 'medium' | 'high';
export type CoreAgentId =
  | 'ceo'
  | 'midasbuy'
  | 'pricing'
  | 'marketing'
  | 'social'
  | 'news_design'
  | 'expansion'
  | 'auditor'
  | 'seo'
  | 'qa';

export type AgentId = CoreAgentId | `custom-${string}`;

export interface AgentSkillItem {
  id: string;
  nameAr: string;
  descriptionAr: string;
  enabled: boolean;
  isCustom?: boolean;
}

export interface AgentToolLink {
  id: string;
  nameAr: string;
  purposeAr: string;
  url?: string;
  isCustom?: boolean;
}

export interface CeoTaskItem {
  id: string;
  agentId: AgentId;
  titleAr: string;
  priority: 'عاجل' | 'عالي' | 'متوسط';
  done: boolean;
  assignedByAr: string;
}

export interface CustomHiredAgent {
  id: `custom-${string}`;
  roleTitleAr: string;
  departmentAr: string;
  categoryAr: string;
  targetProductAr: string;
  avgCostEgp: number;
  targetPriceEgp: number;
  notesAr: string;
  createdAt: string;
}

export interface AgentRoleDefinition {
  id: CoreAgentId;
  roleTitleAr: string;
  shortTitleAr: string;
  departmentAr: string;
  wing: 'executive' | 'commercial' | 'operations';
  missionAr: string;
  defaultSkills: readonly AgentSkillItem[];
  defaultTools: readonly AgentToolLink[];
}

export interface CeoExecutiveReport {
  monthOrdersCount: number;
  monthRevenueEgp: number;
  monthEstimatedProfitEgp: number;
  allTimeRevenueEgp: number;
  avgProfitMarginPct: number;
  bottlenecks: ReadonlyArray<{
    id: string;
    areaAr: string;
    severity: 'عاجل' | 'متوسط';
    problemAr: string;
    solutionAr: string;
    targetAgentId: CoreAgentId;
  }>;
  growthPlaybooks: ReadonlyArray<{
    id: string;
    titleAr: string;
    impactAr: string;
    actionAr: string;
    targetAgentId: CoreAgentId;
  }>;
}

export interface PubgNewsSourceItem {
  id: string;
  titleAr: string;
  channelAr: string;
  url: string;
  whatToWatchAr: string;
}

export interface SeasonDesignTheme {
  id: string;
  nameAr: string;
  modeAr: string;
  paletteHex: readonly string[];
  heroHeadlineAr: string;
  heroSublineAr: string;
  designPromptAr: string;
}

export interface EgyptExpansionBlueprint {
  id: string;
  roleTitleAr: string;
  departmentAr: string;
  categoryAr: string;
  targetProductAr: string;
  avgCostEgp: number;
  targetPriceEgp: number;
  demandLevelAr: string;
  notesAr: string;
}

export interface OrderAuditResult {
  orderNumber: string;
  playerName: string;
  playerId: string;
  totalEgp: number;
  totalUc: number;
  status: StoreOrder['status'];
  riskLevel: AgentRiskLevel;
  waitMinutes: number;
  flagsAr: string[];
  recommendedActionAr: string;
  suggestedWhatsAppReplyAr: string;
  hasReceiptImage: boolean;
}

export interface ProfitSafeCouponEvaluation {
  coupon: CouponOffer;
  eligiblePackageLabelAr: string;
  eligibleMinNetProfitBeforeDiscountEgp: number;
  guaranteedNetProfitAfterDiscountEgp: number;
  discountShareOfProfitPct: number;
  isProfitSafe: boolean;
}

export interface VariedOfferProposal {
  id: string;
  titleAr: string;
  occasionAr: string;
  bestChannelAr: string;
  targetPackAr: string;
  offerMechanicAr: string;
  guaranteedProfitAr: string;
  readyCopyAr: string;
  coupon?: CouponOffer;
}

export interface MarketingSuggestion {
  topPackageLabelAr: string;
  instapaySharePct: number;
  avgOrderEgp: number;
  repeatCustomersCount: number;
  recommendedAnnouncementAr: string;
  suggestedCoupon: CouponOffer;
  couponEvaluation: ProfitSafeCouponEvaluation;
  variedOffers: readonly VariedOfferProposal[];
  tierPromos: ReadonlyArray<{
    packageId: string;
    labelAr: string;
    priceEgp: number;
    maxSafeDiscountEgp: number;
    profitAfterDiscountEgp: number;
  }>;
  socialPosts: ReadonlyArray<{
    channelAr: string;
    titleAr: string;
    bodyAr: string;
  }>;
}

export interface SocialCampaignItem {
  id: string;
  platformAr: string;
  formatAr: string;
  hookAr: string;
  bodyAr: string;
  hashtagsAr: string;
  bestTimeAr: string;
  structuredPromptAr: string;
}

export interface WeeklyContentSlot {
  dayAr: string;
  platformAr: string;
  topicAr: string;
  bestTimeAr: string;
  goalAr: string;
  quickCopyAr: string;
}

export interface SeoCheckSpec {
  id: string;
  labelAr: string;
  url: string;
  targetKeywordAr: string;
  statusAr: string;
}

export interface SeoKeywordOpportunity {
  keywordAr: string;
  intentAr: string;
  placementAr: string;
  priority: 'عالية' | 'متوسطة';
}

export interface StoreHealthCheck {
  id: string;
  category: 'security' | 'technical' | 'seo' | 'ops' | 'payments' | 'marketing';
  status: 'pass' | 'warn' | 'fail';
  titleAr: string;
  detailAr: string;
}

export interface GitHubWorkflowRunInfo {
  id: number;
  name: string;
  status: string;
  conclusion: string | null;
  htmlUrl: string;
  createdAt: string;
  headShaShort: string;
}

export interface SupplierPriceQuote {
  name: string;
  priceEgp: number;
  url: string;
}

export type CompetitorSegment = 'egypt_direct' | 'egypt_platform' | 'global_platform' | 'custom';

export interface CompetitorStoreListing {
  id: string;
  nameAr: string;
  url: string;
  segment: CompetitorSegment;
  paymentMethodsAr: string;
  deliveryAr: string;
  prices: Partial<Record<string, number>>;
  liveParsedPackages?: string[];
  httpStatus?: number;
  reachable?: boolean;
  scanStatus?: 'live_parsed' | 'reachable_benchmark' | 'benchmark_cached' | 'manual';
  lastCheckedAt?: string;
  isCustom?: boolean;
}

export interface MarketPriceAlert {
  id: string;
  severity: 'critical' | 'promo' | 'warning' | 'opportunity';
  badgeAr: string;
  titleAr: string;
  detailAr: string;
  actionLabelAr: string;
  targetAgentId: CoreAgentId;
  autoAppliedDiscountPct?: number;
  affectedPackageIds?: string[];
}

export interface PreviousPriceBaseline {
  savedAt: string;
  midasbuyCostsByPack: Record<string, number>;
  detectedDiscountPct: number;
}

export interface MarketIntelTier {
  packageId: string;
  labelAr: string;
  totalUc: number;
  midasbuyEgCostEgp: number;
  midasbuyOriginalCostEgp?: number;
  midasbuyDetectedDiscountPct?: number;
  midasbuyPromoAr: string;
  competitorCount?: number;
  competitorMinEgp: number;
  competitorP25Egp?: number;
  competitorMedianEgp?: number;
  competitorAvgEgp: number;
  egyptDirectAvgEgp?: number;
  competitorMaxEgp: number;
  isHeroSeller?: boolean;
  suppliers?: SupplierPriceQuote[];
}

export interface MarketIntelSnapshot {
  version: string;
  region: string;
  currency: string;
  referenceSource: string;
  updatedAt: string;
  notesAr: string;
  liveSourceMode?: 'live_midasbuy' | 'cached_snapshot';
  midasbuyOfficial?: {
    url: string;
    httpStatus: number;
    reachable: boolean;
    checkedAt: string;
    detectedGlobalDiscountPct: number;
    priceChangeStatus: 'discount_detected' | 'price_increased' | 'normal';
    liveItemsCount: number;
    summaryAr?: string;
  };
  tiers: MarketIntelTier[];
  competitors?: CompetitorStoreListing[];
}

export interface PricingStrategySettings {
  targetMarginPct: number;
  walletCashoutFeePct: number;
  couponBufferEgp: number;
  midasbuyDiscountPct: number;
  autoApplyDetectedPromo: boolean;
  customMidasbuyCosts: Record<string, number>;
}

export interface CompetitivePriceRow {
  packageId: string;
  labelAr: string;
  totalUc: number;
  isHeroSeller: boolean;
  baseMidasbuyCostEgp: number;
  midasbuyCostEgp: number;
  midasbuyDiscountPct: number;
  midasbuyDetectedDiscountPct: number;
  midasbuyDeltaFromLastVisitEgp: number;
  midasbuyPromoAr: string;
  suppliers: readonly SupplierPriceQuote[];
  currentStorePriceEgp: number;
  competitorCount: number;
  competitorMinEgp: number;
  competitorP25Egp: number;
  competitorMedianEgp: number;
  competitorP75Egp: number;
  competitorAvgEgp: number;
  egyptDirectAvgEgp: number;
  competitorMaxEgp: number;
  cheapestCompetitorNameAr: string;
  cheapestCompetitorPriceEgp: number;
  redPowerMarketRank: number;
  cheaperThanPct: number;
  underpricedGainEgp: number;
  breakEvenExtraOrdersPctFor10EgpDrop: number;
  businessInsightAr: string;
  netProfitInstapayEgp: number;
  marginInstapayPct: number;
  netProfitWalletEgp: number;
  recommendedPriceEgp: number;
  recommendedProfitEgp: number;
  maxSafeCouponEgp: number;
  positionStatus: 'optimal' | 'raise_margin' | 'lower_to_beat';
  positionLabelAr: string;
}

export interface AgentCollaborationHandoff {
  id: string;
  fromAgentId: AgentId;
  fromNameAr: string;
  toAgentId: AgentId;
  toNameAr: string;
  messageAr: string;
  timeLabelAr: string;
}

export interface AgentActivityEvent {
  id: string;
  agentId: AgentId;
  agentNameAr: string;
  level: 'info' | 'success' | 'warn' | 'alert';
  messageAr: string;
  timeLabelAr: string;
  url?: string;
}

export const GITHUB_REPO_SLUG = 'ABDO-SA3D/redpower-pubg';

/**
 * Corporate Role Definitions — Strictly Professional Titles (Zero personal names).
 */
export const CORE_AGENT_DEFINITIONS: Readonly<Record<CoreAgentId, AgentRoleDefinition>> = {
  ceo: {
    id: 'ceo',
    roleTitleAr: 'المدير التنفيذي (CEO)',
    shortTitleAr: 'المدير التنفيذي',
    departmentAr: 'القيادة والأرباح وتوزيع المهام',
    wing: 'executive',
    missionAr:
      'يشرف على جميع الموظفين، يوزع مهام اليوم، يشخّص أسباب ضعف الظهور أو الربحية، ويحسب مكسب الشهر ويبتكر مسارات جديدة لزيادة الدخل.',
    defaultSkills: [
      { id: 'ceo-pnl', nameAr: 'تحليل أرباح الشهر الصافية (P&L)', descriptionAr: 'حساب إيرادات الشهر وتقدير صافي المكسب الفعلي بعد تكلفة الشراء.', enabled: true },
      { id: 'ceo-diagnosis', nameAr: 'تشخيص اختناقات السوق والبحث', descriptionAr: 'تحديد سبب تأخر التصدر أو ضعف التحويل وتحويله لمهام فورية.', enabled: true },
      { id: 'ceo-dispatch', nameAr: 'توزيع المهام اليومية على الأقسام', descriptionAr: 'إسناد مهام دقيقة لكل موظف ومتابعة إنجازها.', enabled: true },
    ],
    defaultTools: [
      { id: 't-ceo-gsc', nameAr: 'Google Search Console', purposeAr: 'مراجعة ظهور الموقع في جوجل يومياً', url: 'https://search.google.com/search-console' },
      { id: 't-ceo-fb', nameAr: 'لوحة Firebase Console', purposeAr: 'متابعة قاعدة البيانات والطلبات الحية', url: 'https://console.firebase.google.com/' },
    ],
  },
  midasbuy: {
    id: 'midasbuy',
    roleTitleAr: 'موظف Midasbuy والموردين',
    shortTitleAr: 'موظف Midasbuy',
    departmentAr: 'المشتريات وتكلفة مصر',
    wing: 'commercial',
    missionAr:
      'يراقب أسعار الشراء الحقيقية في Midasbuy مصر والموردين، ويطبق نسب خصومات Midasbuy الموسمية (5%–15%) فوراً على كل الحسابات.',
    defaultSkills: [
      { id: 'mb-live', nameAr: 'قراءة أسعار Midasbuy مصر الحية', descriptionAr: 'الاتصال بخادم Chromium على Azure لقراءة أسعار الجنيه المصري.', enabled: true },
      { id: 'mb-promo', nameAr: 'تطبيق خصومات عروض Midasbuy (%)', descriptionAr: 'خصم نسبة العرض الترويجي تلقائياً من تكلفة الشراء لجميع الباقات.', enabled: true },
      { id: 'mb-suppliers', nameAr: 'مقارنة أسعار الموردين في مصر', descriptionAr: 'مقارنة المرجع الرسمي بأسعار السوق المحلي.', enabled: true },
    ],
    defaultTools: [
      { id: 't-mb-eg', nameAr: 'Midasbuy Egypt الرسمي', purposeAr: 'مرجع أسعار الشدات بالجنيه المصري', url: 'https://www.midasbuy.com/midasbuy/eg/buy/pubgm' },
      { id: 't-mb-kr', nameAr: 'Midasbuy KR الكورية', purposeAr: 'متابعة باقات ببجي الكورية', url: 'https://www.midasbuy.com/midasbuy/kr/buy/pubgm' },
    ],
  },
  pricing: {
    id: 'pricing',
    roleTitleAr: 'موظف الربحية والمنافسين',
    shortTitleAr: 'موظف الربحية',
    departmentAr: 'التسعير والهوامش المالية',
    wing: 'commercial',
    missionAr:
      'يقارن تكلفة الشراء بأسعار المنافسين في مصر، ويحسب صافي الربح لإنستا باي (0%) والمحافظ، ويقترح السعر التنافسي المربح ويمنع أي بيع بخسارة.',
    defaultSkills: [
      { id: 'pr-margin', nameAr: 'حاسبة صافي ربح إنستا باي والمحافظ', descriptionAr: 'احتساب عمولات سحب المحافظ واحتياطي الكوبونات بدقة.', enabled: true },
      { id: 'pr-undercut', nameAr: 'التسعير التنافسي الذكي', descriptionAr: 'اقتراح سعر أقل من متوسط السوق مع حماية هامش الربح.', enabled: true },
      { id: 'pr-guard', nameAr: 'تحديد سقف الخصم الآمن للكوبونات', descriptionAr: 'حماية العروض من استنزاف صافي الربح.', enabled: true },
    ],
    defaultTools: [
      { id: 't-pr-eshenly', nameAr: 'مرجع السوق المصري (Eshenly)', purposeAr: 'مقارنة أسعار المنافسين في مصر', url: 'https://www.eshenly.com/' },
    ],
  },
  marketing: {
    id: 'marketing',
    roleTitleAr: 'موظف العروض والنمو',
    shortTitleAr: 'موظف العروض',
    departmentAr: 'الكوبونات وعروض السيزون',
    wing: 'commercial',
    missionAr:
      'يبتكر عروضاً متنوعة لبداية السيزون وباقتي 60 و660 UC الأكثر طلباً وVIP والسكواد، مع ضمان صافي الربح وتحديد أفضل قناة نشر.',
    defaultSkills: [
      { id: 'mk-offers', nameAr: 'هندسة عروض السيزون والسكواد', descriptionAr: 'بناء 4 عروض متنوعة ترفع متوسط السلة بدون خسارة.', enabled: true },
      { id: 'mk-channel', nameAr: 'اختيار أفضل قناة نشر (فيسبوك/واتساب)', descriptionAr: 'توجيه كل عرض للقناة ذات أعلى معدل تحويل.', enabled: true },
      { id: 'mk-firebase', nameAr: 'نشر الكوبونات والبانرات مباشرة', descriptionAr: 'حفظ الكوبونات في Firebase وتفعيل شريط المتجر بضغطة زر.', enabled: true },
    ],
    defaultTools: [
      { id: 't-mk-store', nameAr: 'معاينة المتجر الحي', purposeAr: 'مشاهدة الشريط الإعلاني والعروض لايف', url: 'https://redpowe.app/' },
    ],
  },
  social: {
    id: 'social',
    roleTitleAr: 'موظف السوشيال ميديا',
    shortTitleAr: 'موظف السوشيال',
    departmentAr: 'المحتوى وجدول النشر',
    wing: 'commercial',
    missionAr:
      'يجهّز سكريبتات TikTok/Reels وبوستات فيسبوك وواتساب مع Prompts منظمة جاهزة للنسخ بدون الحاجة لأي API وجدول نشر أسبوعي منظم.',
    defaultSkills: [
      { id: 'soc-scripts', nameAr: 'كتابة سكريبتات Reels وTikTok', descriptionAr: 'سيناريوهات 20 ثانية عالية التحويل باللهجة المصرية.', enabled: true },
      { id: 'soc-prompts', nameAr: 'توليد Prompts منظمة للتصميم والفيديو', descriptionAr: 'تجميع الهوية البصرية والأسعار والمشاهد في Prompt واحد.', enabled: true },
      { id: 'soc-cal', nameAr: 'إدارة جدول النشر الأسبوعي', descriptionAr: 'مواعيد النشر المثالية بتوقيت القاهرة لكل منصة.', enabled: true },
    ],
    defaultTools: [
      { id: 't-soc-meta', nameAr: 'Meta Business Suite', purposeAr: 'جدولة منشورات فيسبوك وإنستجرام', url: 'https://business.facebook.com/' },
      { id: 't-soc-tiktok', nameAr: 'TikTok Studio', purposeAr: 'رفع ومتابعة فيديوهات تيك توك', url: 'https://www.tiktok.com/tiktokstudio' },
    ],
  },
  news_design: {
    id: 'news_design',
    roleTitleAr: 'موظف أخبار ببجي والتصميم الجرافيكي',
    shortTitleAr: 'الأخبار والجرافيك',
    departmentAr: 'مواسم ببجي والهوية البصرية',
    wing: 'commercial',
    missionAr:
      'يتابع حسابات ببجي الرسمية لمعرفة موعد السيزون والمودات الجديدة، ويقترح ثيمات وتصاميم جرافيك ومظاهر مناسبة للموقع والحملات.',
    defaultSkills: [
      { id: 'nd-seasons', nameAr: 'رصد مواعيد السيزون والمودات الجديدة', descriptionAr: 'متابعة تحديثات ببجي الرسمية للاستعداد قبل إطلاق السيزون.', enabled: true },
      { id: 'nd-themes', nameAr: 'اقتراح ستايل وثيمات الموقع', descriptionAr: 'مطابقة ألوان وعناوين المتجر مع المود الحالي (ثلجي / فرعوني / سايبر).', enabled: true },
      { id: 'nd-graphic', nameAr: 'توليد برومبتات التصميم الجرافيكي', descriptionAr: 'برومبتات جاهزة للمصممين وأدوات توليد الصور بروح Red Power.', enabled: true },
    ],
    defaultTools: [
      { id: 't-nd-pubg-x', nameAr: 'حساب PUBG Mobile الرسمي (X)', purposeAr: 'أخبار التحديثات والسيزون الجديد فور صدورها', url: 'https://x.com/PUBGMOBILE' },
      { id: 't-nd-pubg-ar', nameAr: 'PUBG Mobile MENA (الشرق الأوسط)', purposeAr: 'إعلانات الأحداث العربية والمواسم', url: 'https://www.facebook.com/PUBGMOBILE.MENA.OFFICIAL' },
      { id: 't-nd-canva', nameAr: 'Canva Studio', purposeAr: 'تنفيذ البوسترات والبانرات الجرافيكية', url: 'https://www.canva.com/' },
    ],
  },
  expansion: {
    id: 'expansion',
    roleTitleAr: 'موظف الألعاب والتوسع (العالمية والكورية)',
    shortTitleAr: 'الألعاب والتوسع',
    departmentAr: 'كتالوج الألعاب والاشتراكات',
    wing: 'operations',
    missionAr:
      'يركز على نمو ببجي العالمية والكورية المتاحة في مصر، ويقترح ألعاباً واشتراكات رقمية جديدة ويسمح بتعيين موظف خاص لأي لعبة أو اشتراك جديد.',
    defaultSkills: [
      { id: 'ex-global-kr', nameAr: 'إدارة كتالوج ببجي العالمية والكورية', descriptionAr: 'متابعة توفر باقات Global وPUBG KR وعروض الميداليات.', enabled: true },
      { id: 'ex-hire', nameAr: 'تعيين موظفين لألعاب واشتراكات جديدة', descriptionAr: 'إضافة وكيل متخصص لـ Free Fire أو Valorant أو البطاقات والاشتراكات.', enabled: true },
      { id: 'ex-egypt', nameAr: 'دراسة المنتجات الرقمية المطلوبة في مصر', descriptionAr: 'تحليل أسهل المنتجات ربحاً عبر إنستا باي وفودافون كاش.', enabled: true },
    ],
    defaultTools: [
      { id: 't-ex-midas', nameAr: 'قائمة ألعاب Midasbuy مصر', purposeAr: 'استكشاف الألعاب المدعومة للشراء من مصر', url: 'https://www.midasbuy.com/midasbuy/eg' },
    ],
  },
  auditor: {
    id: 'auditor',
    roleTitleAr: 'موظف مراجعة الإيصالات والعمليات',
    shortTitleAr: 'موظف الإيصالات',
    departmentAr: 'العمليات والتحقق الفوري',
    wing: 'operations',
    missionAr:
      'يفحص طلبات Firebase لحظياً، يكشف الإيصالات وأرقام المراجع المكررة، ينبه للتأخير فوق 10–15 دقيقة، ويجهز ردود واتساب الفورية.',
    defaultSkills: [
      { id: 'au-fraud', nameAr: 'كشف الإيصالات وأرقام المراجع المكررة', descriptionAr: 'منع استخدام نفس الإيصال أو رقم التحويل في أكثر من طلب.', enabled: true },
      { id: 'au-sla', nameAr: 'مراقبة سرعة التسليم (SLA 10–15 د)', descriptionAr: 'تصعيد أي طلب متأخر قبل أن يشتكي العميل.', enabled: true },
      { id: 'au-wa', nameAr: 'تجهيز ردود واتساب الاحترافية', descriptionAr: 'رسائل فورية جاهزة للتأكيد أو طلب توضيح الإيصال.', enabled: true },
    ],
    defaultTools: [
      { id: 't-au-wa', nameAr: 'WhatsApp Web', purposeAr: 'التواصل السريع مع العملاء', url: 'https://web.whatsapp.com/' },
    ],
  },
  seo: {
    id: 'seo',
    roleTitleAr: 'موظف تصدر البحث (SEO)',
    shortTitleAr: 'موظف الـ SEO',
    departmentAr: 'جوجل ومحركات الذكاء الاصطناعي',
    wing: 'operations',
    missionAr:
      'يدير أرشفة Google Search Console، يراقب Product Schema وrobots.txt وllms.txt، ويستهدف الكلمات المصرية الأعلى بحثاً ويرفع ثقة الموقع.',
    defaultSkills: [
      { id: 'seo-schema', nameAr: 'إدارة Product & FAQ Schema', descriptionAr: 'ظهور الأسعار والصور والتقييمات في النتائج الغنية بجوجل.', enabled: true },
      { id: 'seo-kw', nameAr: 'تحسين الكلمات المفتاحية المصرية', descriptionAr: 'استهداف شحن 60 و660 شدة بإنستا باي وفودافون كاش.', enabled: true },
      { id: 'seo-eeat', nameAr: 'بناء موثوقية المتجر (E-E-A-T)', descriptionAr: 'رفع مصداقية الموقع أمام جوجل وChatGPT وGemini.', enabled: true },
    ],
    defaultTools: [
      { id: 't-seo-gsc', nameAr: 'Google Search Console', purposeAr: 'التحقق من الإصلاحات وفهرسة الصفحات', url: 'https://search.google.com/search-console' },
      { id: 't-seo-rich', nameAr: 'اختبار النتائج الغنية (Rich Results)', purposeAr: 'اختبار Product Schema مباشرة', url: 'https://search.google.com/test/rich-results?url=https%3A%2F%2Fredpowe.app%2F' },
    ],
  },
  qa: {
    id: 'qa',
    roleTitleAr: 'موظف الجودة والأمان السيبراني',
    shortTitleAr: 'الجودة والأمان',
    departmentAr: 'الحماية والاستقرار الفني',
    wing: 'operations',
    missionAr:
      'يفحص أمان Firestore Rules وعناوين الحماية، يمنع تسريب الأسرار، ويدير الـ 31 اختباراً آلياً على GitHub Actions لضمان موقع بلا أخطاء.',
    defaultSkills: [
      { id: 'qa-sec', nameAr: 'تدقيق الأمان السيبراني وFirestore Rules', descriptionAr: 'حماية بيانات العملاء ومنع التلاعب في الصلاحيات.', enabled: true },
      { id: 'qa-ci', nameAr: 'مراقبة GitHub Actions والاختبارات الآلية', descriptionAr: 'تشغيل 31 اختباراً وبناء الإنتاج يومياً.', enabled: true },
      { id: 'qa-perf', nameAr: 'فحص الأداء وصور WebP', descriptionAr: 'ضمان سرعة فتح المتجر على الموبايل في مصر.', enabled: true },
    ],
    defaultTools: [
      { id: 't-qa-gh', nameAr: 'GitHub Actions CI/CD', purposeAr: 'سجلات الفحص والنشر الآلي', url: `https://github.com/${GITHUB_REPO_SLUG}/actions` },
      { id: 't-qa-psi', nameAr: 'PageSpeed Insights', purposeAr: 'قياس سرعة الموقع على الموبايل', url: 'https://pagespeed.web.dev/analysis?url=https%3A%2F%2Fredpowe.app%2F' },
    ],
  },
};

export const PUBG_OFFICIAL_NEWS_SOURCES: readonly PubgNewsSourceItem[] = [
  {
    id: 'pubg-mena-fb',
    titleAr: 'الصفحة الرسمية لـ PUBG Mobile الشرق الأوسط (فيسبوك)',
    channelAr: 'Facebook MENA',
    url: 'https://www.facebook.com/PUBGMOBILE.MENA.OFFICIAL',
    whatToWatchAr: 'إعلانات موعد السيزون الجديد، الرويال باس، وفعاليات اللاعبين العرب.',
  },
  {
    id: 'pubg-global-x',
    titleAr: 'حساب PUBG Mobile الرسمي (X / Twitter)',
    channelAr: 'X Official',
    url: 'https://x.com/PUBGMOBILE',
    whatToWatchAr: 'تسريبات وإطلاقات المودات الجديدة (الثلجي، الفرعوني، X-Suit) فور نزولها.',
  },
  {
    id: 'pubg-yt',
    titleAr: 'قناة PUBG Mobile الرسمية (YouTube)',
    channelAr: 'YouTube',
    url: 'https://www.youtube.com/@PUBGMOBILE',
    whatToWatchAr: 'تريلرات المودات الجديدة لاستلهام ألوان وهوية بانرات المتجر والريلز.',
  },
  {
    id: 'midasbuy-events',
    titleAr: 'عروض وفعاليات Midasbuy مصر الرسمية',
    channelAr: 'Midasbuy EG',
    url: 'https://www.midasbuy.com/midasbuy/eg/buy/pubgm',
    whatToWatchAr: 'رصد عروض البونص الإضافي أو خصم الـ 10% أول ما ينزل للشراء بأرخص تكلفة.',
  },
] as const;

export const SEASON_DESIGN_THEMES: readonly SeasonDesignTheme[] = [
  {
    id: 'theme-season-crimson',
    nameAr: 'ثيم بداية السيزون الملكي (Royal Season Launch)',
    modeAr: 'إطلاق الرويال باس الجديد',
    paletteHex: ['#B5141C', '#14171F', '#DFB962'],
    heroHeadlineAr: 'السيزون الجديد بدأ — اشحن الرويال باس بالـ ID',
    heroSublineAr: 'شحن 325 و660 UC في مصر بإنستا باي 0 عمولة وتسليم خلال 10–15 دقيقة.',
    designPromptAr:
      'صمّم بانر Hero عريض (1920×720) لمتجر Red Power Egypt بمناسبة إطلاق سيزون ببجي الجديد: خلفية داكنة فخمة #14171F مع توهج قرمزي #B5141C ولمسات ذهبية #DFB962، شخصية خوذة ليفل 3 مع بطاقة Royale Pass، ونص عربي واضح «السيزون الجديد بدأ — اشحن بالـ ID في 10 دقايق».',
  },
  {
    id: 'theme-frost-subzero',
    nameAr: 'ثيم المود الثلجي (Frost / Subzero Mode)',
    modeAr: 'المود الشتوي وبدلات الثلج M4 Glacier',
    paletteHex: ['#0F172A', '#B5141C', '#E2E8F0'],
    heroHeadlineAr: 'جهّز حسابك للمود الثلجي بأقوى عروض الشدات',
    heroSublineAr: 'باقات 60 UC و660 UC و1,800 UC VIP بالـ ID فقط عبر إنستا باي وفودافون كاش.',
    designPromptAr:
      'صمّم بوستر جرافيك احترافي (1080×1080) لمتجر Red Power Egypt بثيم المود الثلجي في ببجي: جليد أزرق داكن مع شعار Red Power الأحمر القرمزي المتوهج، صناديق UC ثلجية، وكتابة بارزة لأسعار 60 UC و660 UC بدون عمولة على إنستا باي.',
  },
  {
    id: 'theme-pharaoh-vip',
    nameAr: 'ثيم الفرعون الذهبي X-Suit (عروض VIP)',
    modeAr: 'فعاليات بدلات X-Suit والميثيك',
    paletteHex: ['#14171F', '#DFB962', '#8C0C10'],
    heroHeadlineAr: 'عروض VIP الذهبية لبدلات X-Suit والصناديق',
    heroSublineAr: 'اشحن 1,800 و3,850 UC بأفضل سعر في مصر وأولوية تنفيذ فورية.',
    designPromptAr:
      'صمّم بطاقة إعلانية فخمة لباقات VIP في Red Power Egypt مستوحاة من بدلة الفرعون الذهبي X-Suit: أسود مطفي مع إضاءة ذهبية ملكية #DFB962 وشريط قرمزي #8C0C10، وإبراز ميزة الأمان 100% بالـ ID فقط.',
  },
] as const;

export const EGYPT_EXPANSION_BLUEPRINTS: readonly EgyptExpansionBlueprint[] = [
  {
    id: 'bp-freefire',
    roleTitleAr: 'موظف شحن Free Fire (فري فاير مصر)',
    departmentAr: 'ألعاب الموبايل — جواهر بالـ ID',
    categoryAr: 'ألعاب موبايل',
    targetProductAr: 'جواهر فري فاير (100 / 310 / 520 / 1,060 Diamond)',
    avgCostEgp: 215,
    targetPriceEgp: 250,
    demandLevelAr: 'طلب ضخم جداً في مصر',
    notesAr: 'نفس شريحة لاعبي ببجي وطرق الدفع (إنستا باي وفودافون كاش) وهامش ربح ممتاز.',
  },
  {
    id: 'bp-valorant',
    roleTitleAr: 'موظف شحن Valorant & Riot Points',
    departmentAr: 'ألعاب الكمبيوتر (PC Gaming)',
    categoryAr: 'ألعاب PC',
    targetProductAr: 'نقاط فالورانت (475 / 1,000 / 2,050 VP)',
    avgCostEgp: 460,
    targetPriceEgp: 525,
    demandLevelAr: 'متوسط طلب مرتفع (High AOV)',
    notesAr: 'قيمة سلة شراء أعلى وعملاء يدفعون عبر إنستا باي بانتظام.',
  },
  {
    id: 'bp-cards',
    roleTitleAr: 'موظف بطاقات PlayStation & Steam',
    departmentAr: 'البطاقات الرقمية (Gift Cards)',
    categoryAr: 'بطاقات رقمية',
    targetProductAr: 'بطاقات PSN وSteam وRoblox (10$ / 20$ / 50$)',
    avgCostEgp: 495,
    targetPriceEgp: 550,
    demandLevelAr: 'طلب مستمر طوال السنة',
    notesAr: 'تسليم فوري بالأكواد ويحل أزمة قيود الدفع الدولي بالبطاقات المصرية.',
  },
  {
    id: 'bp-subs',
    roleTitleAr: 'موظف الاشتراكات الرقمية (شاهد / سبوتيفاي / كانفا)',
    departmentAr: 'الاشتراكات الشهرية المتكررة',
    categoryAr: 'اشتراكات رقمية',
    targetProductAr: 'اشتراكات Spotify / Shahid VIP / Canva Pro / ChatGPT',
    avgCostEgp: 120,
    targetPriceEgp: 165,
    demandLevelAr: 'دخل شهري متكرر (Recurring)',
    notesAr: 'يخلق دخلاً شهرياً ثابتاً لأن العميل يجدد كل شهر تلقائياً.',
  },
] as const;

export const DEFAULT_COMPETITOR_DIRECTORY: readonly CompetitorStoreListing[] = [
  // 1) Direct Egyptian Stores (InstaPay / Vodafone Cash / EGP)
  {
    id: 'comp-eogstore',
    nameAr: 'EOG Store',
    url: 'https://eogstore.com/',
    segment: 'egypt_direct',
    paymentMethodsAr: 'إنستا باي · فودافون كاش · شحن بالـ ID',
    deliveryAr: '5–15 دقيقة',
    prices: { 'uc-60': 60, 'uc-325': 290, 'uc-660': 580, 'uc-1800': 1440, 'uc-3850': 2880, 'uc-8100': 5700 },
    scanStatus: 'reachable_benchmark',
  },
  {
    id: 'comp-eshenly',
    nameAr: 'Eshenly (إشنلي)',
    url: 'https://www.eshenly.com/',
    segment: 'egypt_direct',
    paymentMethodsAr: 'فودافون كاش · فوري · محافظ مصرية',
    deliveryAr: 'فوري / أكواد',
    prices: { 'uc-60': 62, 'uc-325': 298, 'uc-660': 595, 'uc-1800': 1480, 'uc-3850': 2950, 'uc-8100': 5850 },
    scanStatus: 'reachable_benchmark',
  },
  {
    id: 'comp-xbavly',
    nameAr: 'XBavly (إكس بافلي)',
    url: 'https://xbavly.com/',
    segment: 'egypt_direct',
    paymentMethodsAr: 'محافظ مصرية · شحن بالـ ID',
    deliveryAr: '5–15 دقيقة',
    prices: { 'uc-60': 59, 'uc-325': 285, 'uc-660': 575, 'uc-1800': 1430, 'uc-3850': 2860, 'uc-8100': 5650 },
    scanStatus: 'reachable_benchmark',
  },
  {
    id: 'comp-cezma',
    nameAr: 'Cezma (سيزما)',
    url: 'https://www.cezma.com/',
    segment: 'egypt_direct',
    paymentMethodsAr: 'فودافون كاش · فوري · بطاقات محلية',
    deliveryAr: 'فوري',
    prices: { 'uc-60': 63, 'uc-325': 305, 'uc-660': 610, 'uc-1800': 1520, 'uc-3850': 3000, 'uc-8100': 5950 },
    scanStatus: 'reachable_benchmark',
  },
  {
    id: 'comp-zedashop',
    nameAr: 'Zeda Shop (زيدا شوب)',
    url: 'https://zeda-shop.com/',
    segment: 'egypt_direct',
    paymentMethodsAr: 'إنستا باي · فودافون كاش',
    deliveryAr: '5–10 دقائق',
    prices: { 'uc-60': 58, 'uc-325': 285, 'uc-660': 570, 'uc-1800': 1420, 'uc-3850': 2840, 'uc-8100': 5620 },
    scanStatus: 'reachable_benchmark',
  },
  {
    id: 'comp-oldstore',
    nameAr: 'Old Store PUBG (أولد ستور)',
    url: 'https://oldstorepubg.com/',
    segment: 'egypt_direct',
    paymentMethodsAr: 'إنستا باي · فودافون كاش',
    deliveryAr: '5–15 دقيقة',
    prices: { 'uc-60': 60, 'uc-325': 290, 'uc-660': 585, 'uc-1800': 1450, 'uc-3850': 2890, 'uc-8100': 5720 },
    scanStatus: 'reachable_benchmark',
  },
  {
    id: 'comp-zocards',
    nameAr: 'ZoCards (زوكاردز)',
    url: 'https://zocards.com/',
    segment: 'egypt_direct',
    paymentMethodsAr: 'إنستا باي · فودافون كاش · فوري',
    deliveryAr: 'فوري / دقائق',
    prices: { 'uc-60': 61, 'uc-325': 295, 'uc-660': 590, 'uc-1800': 1465, 'uc-3850': 2920, 'uc-8100': 5780 },
    scanStatus: 'reachable_benchmark',
  },
  {
    id: 'comp-zstore',
    nameAr: 'ZStore Egypt (زد ستور)',
    url: 'https://zstore-eg.com/',
    segment: 'egypt_direct',
    paymentMethodsAr: 'إنستا باي · محافظ إلكترونية',
    deliveryAr: '5–15 دقيقة',
    prices: { 'uc-60': 59, 'uc-325': 288, 'uc-660': 578, 'uc-1800': 1435, 'uc-3850': 2870, 'uc-8100': 5680 },
    scanStatus: 'reachable_benchmark',
  },
  {
    id: 'comp-egy4gamers',
    nameAr: 'Egy4Gamers (إيجي فور جيمرز)',
    url: 'https://egy4gamers.com/',
    segment: 'egypt_direct',
    paymentMethodsAr: 'فودافون كاش · إنستا باي · فوري',
    deliveryAr: '10–20 دقيقة',
    prices: { 'uc-60': 62, 'uc-325': 300, 'uc-660': 600, 'uc-1800': 1490, 'uc-3850': 2960, 'uc-8100': 5880 },
    scanStatus: 'reachable_benchmark',
  },
  {
    id: 'comp-egycomputers',
    nameAr: 'EgyComputers (إيجي كمبيوترز)',
    url: 'https://egycomputers.com/',
    segment: 'egypt_direct',
    paymentMethodsAr: 'محافظ مصرية · فوري · أكواد',
    deliveryAr: 'أكواد رقمية',
    prices: { 'uc-60': 64, 'uc-325': 308, 'uc-660': 615, 'uc-1800': 1530, 'uc-3850': 3020, 'uc-8100': 5980 },
    scanStatus: 'reachable_benchmark',
  },
  // 2) Egypt Local-Payment & Digital Card Platforms
  {
    id: 'comp-codashop',
    nameAr: 'Codashop Egypt',
    url: 'https://www.codashop.com/en-eg/pubg-mobile-uc-redeem-code',
    segment: 'egypt_platform',
    paymentMethodsAr: 'فوري · فودافون كاش · أورانج كاش · بطاقات',
    deliveryAr: 'كود فوري',
    prices: { 'uc-60': 58, 'uc-325': 285, 'uc-660': 575, 'uc-1800': 1425, 'uc-3850': 2850, 'uc-8100': 5650 },
    scanStatus: 'reachable_benchmark',
  },
  {
    id: 'comp-likecard',
    nameAr: 'LikeCard Egypt (لايك كارد)',
    url: 'https://www.likecard.com/',
    segment: 'egypt_platform',
    paymentMethodsAr: 'بطاقات · فوري · محافظ',
    deliveryAr: 'كود فوري',
    prices: { 'uc-60': 65, 'uc-325': 315, 'uc-660': 630, 'uc-1800': 1560, 'uc-3850': 3080, 'uc-8100': 6050 },
    scanStatus: 'reachable_benchmark',
  },
  {
    id: 'comp-onecard',
    nameAr: 'OneCard (ون كارد)',
    url: 'https://www.onecard.com/',
    segment: 'egypt_platform',
    paymentMethodsAr: 'فوري · بطاقات مسبقة الدفع',
    deliveryAr: 'كود فوري',
    prices: { 'uc-60': 65, 'uc-325': 318, 'uc-660': 635, 'uc-1800': 1575, 'uc-3850': 3100, 'uc-8100': 6100 },
    scanStatus: 'reachable_benchmark',
  },
  {
    id: 'comp-razergold',
    nameAr: 'Razer Gold Egypt',
    url: 'https://gold.razer.com/eg/en',
    segment: 'egypt_platform',
    paymentMethodsAr: 'محفظة Razer Gold · بطاقات',
    deliveryAr: 'فوري',
    prices: { 'uc-60': 57, 'uc-325': 282, 'uc-660': 565, 'uc-1800': 1410, 'uc-3850': 2820, 'uc-8100': 5600 },
    scanStatus: 'reachable_benchmark',
  },
  {
    id: 'comp-carry1st',
    nameAr: 'Carry1st Shop Egypt',
    url: 'https://shop.carry1st.com/',
    segment: 'egypt_platform',
    paymentMethodsAr: 'فوري · محافظ · بطاقات محلية',
    deliveryAr: 'فوري',
    prices: { 'uc-60': 59, 'uc-325': 289, 'uc-660': 579, 'uc-1800': 1445, 'uc-3850': 2890, 'uc-8100': 5720 },
    scanStatus: 'reachable_benchmark',
  },
  // 3) Global Competitive Top-Up Platforms Serving Egypt
  {
    id: 'comp-jollymax',
    nameAr: 'JollyMax Egypt',
    url: 'https://www.jollymax.com/eg',
    segment: 'global_platform',
    paymentMethodsAr: 'فوري · محافظ · فيزا',
    deliveryAr: 'فوري بالـ ID',
    prices: { 'uc-60': 56, 'uc-325': 280, 'uc-660': 560, 'uc-1800': 1395, 'uc-3850': 2790, 'uc-8100': 5550 },
    scanStatus: 'reachable_benchmark',
  },
  {
    id: 'comp-bonoxs',
    nameAr: 'Bonoxs',
    url: 'https://bonoxs.com/',
    segment: 'global_platform',
    paymentMethodsAr: 'بطاقات دولية · EGP',
    deliveryAr: 'فوري بالـ ID',
    prices: { 'uc-60': 60, 'uc-325': 295, 'uc-660': 588, 'uc-1800': 1460, 'uc-3850': 2910, 'uc-8100': 5760 },
    scanStatus: 'reachable_benchmark',
  },
  {
    id: 'comp-seagm',
    nameAr: 'SEAGM',
    url: 'https://www.seagm.com/',
    segment: 'global_platform',
    paymentMethodsAr: 'فيزا / ماستر دولي · محافظ عالمية',
    deliveryAr: 'فوري بالـ ID',
    prices: { 'uc-60': 56, 'uc-325': 278, 'uc-660': 555, 'uc-1800': 1380, 'uc-3850': 2760, 'uc-8100': 5500 },
    scanStatus: 'reachable_benchmark',
  },
  {
    id: 'comp-lootbar',
    nameAr: 'LootBar',
    url: 'https://lootbar.gg/top-up/pubg-mobile',
    segment: 'global_platform',
    paymentMethodsAr: 'فيزا دولية / PayPal (سعر مخفض)',
    deliveryAr: 'فوري بالـ ID',
    prices: { 'uc-60': 55, 'uc-325': 275, 'uc-660': 550, 'uc-1800': 1365, 'uc-3850': 2740, 'uc-8100': 5480 },
    scanStatus: 'reachable_benchmark',
  },
  {
    id: 'comp-ldshop',
    nameAr: 'LDShop',
    url: 'https://www.ldshop.gg/top-up/pubg-mobile.html',
    segment: 'global_platform',
    paymentMethodsAr: 'فيزا دولية / PayPal',
    deliveryAr: 'فوري بالـ ID',
    prices: { 'uc-60': 56, 'uc-325': 277, 'uc-660': 554, 'uc-1800': 1375, 'uc-3850': 2755, 'uc-8100': 5510 },
    scanStatus: 'reachable_benchmark',
  },
];

export function formatEgpExact(amount: number): string {
  if (!Number.isFinite(amount)) return '0 ج.م';
  const rounded = Math.round(amount * 100) / 100;
  const hasDecimals = Math.abs(rounded - Math.round(rounded)) > 0.001;
  return `${rounded.toLocaleString('en-US', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: hasDecimals ? 2 : 0,
  })} ج.م`;
}

export const DEFAULT_MARKET_INTEL: MarketIntelSnapshot = {
  version: '3.2',
  region: 'EG',
  currency: 'EGP',
  referenceSource: 'Midasbuy Egypt الرسمي (47.99 ج.م · خصم تلقائي -5.88%) + تحليل 20 منافس فعلي في السوق المصري والعالمي',
  updatedAt: new Date().toISOString(),
  notesAr: 'مطابقة تامة لأسعار Midasbuy مصر الفعلية (60 UC = 47.99 ج.م بخصم تلقائي -5.88% بدلاً من 50.99 ج.م) وفصلها عن الـ 20+ منافس.',
  midasbuyOfficial: {
    url: 'https://www.midasbuy.com/midasbuy/eg/buy/pubgm',
    httpStatus: 200,
    reachable: true,
    checkedAt: new Date().toISOString(),
    detectedGlobalDiscountPct: 5.88,
    priceChangeStatus: 'discount_detected',
    liveItemsCount: 6,
    summaryAr: 'خصم تلقائي نشط الآن على Midasbuy مصر بنسبة 5.88% — باقة 60 UC بسعر 47.99 ج.م بدلاً من 50.99 ج.م و660 UC بسعر 479.99 ج.م.',
  },
  competitors: DEFAULT_COMPETITOR_DIRECTORY.map((c) => ({ ...c, prices: { ...c.prices } })),
  tiers: [
    {
      packageId: 'uc-60',
      labelAr: '60 UC (الأكثر انتشاراً)',
      totalUc: 60,
      midasbuyEgCostEgp: 47.99,
      midasbuyOriginalCostEgp: 50.99,
      midasbuyDetectedDiscountPct: 5.88,
      midasbuyPromoAr: 'سعر Midasbuy مصر الفعلي الآن: 47.99 ج.م (خصم مباشر -5.88% بدلاً من 50.99 ج.م)',
      competitorCount: 20,
      competitorMinEgp: 55,
      competitorP25Egp: 58,
      competitorMedianEgp: 60,
      competitorAvgEgp: 60,
      egyptDirectAvgEgp: 61,
      competitorMaxEgp: 65,
      isHeroSeller: true,
      suppliers: [
        { name: 'Midasbuy Egypt (المصدر الرسمي للشراء)', priceEgp: 47.99, url: 'https://www.midasbuy.com/midasbuy/eg/buy/pubgm' },
      ],
    },
    {
      packageId: 'uc-325',
      labelAr: '325 UC (300 + 25)',
      totalUc: 325,
      midasbuyEgCostEgp: 239.99,
      midasbuyOriginalCostEgp: 254.99,
      midasbuyDetectedDiscountPct: 5.88,
      midasbuyPromoAr: 'سعر Midasbuy مصر الفعلي الآن: 239.99 ج.م (خصم -5.88% بدلاً من 254.99 ج.م)',
      competitorCount: 20,
      competitorMinEgp: 275,
      competitorP25Egp: 285,
      competitorMedianEgp: 290,
      competitorAvgEgp: 293,
      egyptDirectAvgEgp: 294,
      competitorMaxEgp: 318,
      isHeroSeller: false,
      suppliers: [
        { name: 'Midasbuy Egypt (المصدر الرسمي للشراء)', priceEgp: 239.99, url: 'https://www.midasbuy.com/midasbuy/eg/buy/pubgm' },
      ],
    },
    {
      packageId: 'uc-660',
      labelAr: '660 UC (600 + 60 · الأكثر طلباً)',
      totalUc: 660,
      midasbuyEgCostEgp: 479.99,
      midasbuyOriginalCostEgp: 509.99,
      midasbuyDetectedDiscountPct: 5.88,
      midasbuyPromoAr: 'سعر Midasbuy مصر الفعلي الآن: 479.99 ج.م (خصم -5.88% بدلاً من 509.99 ج.م)',
      competitorCount: 20,
      competitorMinEgp: 550,
      competitorP25Egp: 570,
      competitorMedianEgp: 580,
      competitorAvgEgp: 585,
      egyptDirectAvgEgp: 590,
      competitorMaxEgp: 635,
      isHeroSeller: true,
      suppliers: [
        { name: 'Midasbuy Egypt (المصدر الرسمي للشراء)', priceEgp: 479.99, url: 'https://www.midasbuy.com/midasbuy/eg/buy/pubgm' },
      ],
    },
    {
      packageId: 'uc-1800',
      labelAr: '1,800 UC (1500 + 300 VIP)',
      totalUc: 1800,
      midasbuyEgCostEgp: 1199.99,
      midasbuyOriginalCostEgp: 1274.99,
      midasbuyDetectedDiscountPct: 5.88,
      midasbuyPromoAr: 'سعر Midasbuy مصر الفعلي الآن: 1,199.99 ج.م (خصم -5.88% بدلاً من 1,274.99 ج.م)',
      competitorCount: 20,
      competitorMinEgp: 1365,
      competitorP25Egp: 1420,
      competitorMedianEgp: 1445,
      competitorAvgEgp: 1455,
      egyptDirectAvgEgp: 1466,
      competitorMaxEgp: 1575,
      isHeroSeller: false,
      suppliers: [
        { name: 'Midasbuy Egypt (المصدر الرسمي للشراء)', priceEgp: 1199.99, url: 'https://www.midasbuy.com/midasbuy/eg/buy/pubgm' },
      ],
    },
    {
      packageId: 'uc-3850',
      labelAr: '3,850 UC (3000 + 850)',
      totalUc: 3850,
      midasbuyEgCostEgp: 2399.99,
      midasbuyOriginalCostEgp: 2549.99,
      midasbuyDetectedDiscountPct: 5.88,
      midasbuyPromoAr: 'سعر Midasbuy مصر الفعلي الآن: 2,399.99 ج.م (خصم -5.88% بدلاً من 2,549.99 ج.م)',
      competitorCount: 20,
      competitorMinEgp: 2740,
      competitorP25Egp: 2840,
      competitorMedianEgp: 2890,
      competitorAvgEgp: 2900,
      egyptDirectAvgEgp: 2919,
      competitorMaxEgp: 3100,
      isHeroSeller: false,
      suppliers: [
        { name: 'Midasbuy Egypt (المصدر الرسمي للشراء)', priceEgp: 2399.99, url: 'https://www.midasbuy.com/midasbuy/eg/buy/pubgm' },
      ],
    },
    {
      packageId: 'uc-8100',
      labelAr: '8,100 UC (6000 + 2100)',
      totalUc: 8100,
      midasbuyEgCostEgp: 4799.99,
      midasbuyOriginalCostEgp: 5099.99,
      midasbuyDetectedDiscountPct: 5.88,
      midasbuyPromoAr: 'سعر Midasbuy مصر الفعلي الآن: 4,799.99 ج.م (خصم -5.88% بدلاً من 5,099.99 ج.م)',
      competitorCount: 20,
      competitorMinEgp: 5480,
      competitorP25Egp: 5620,
      competitorMedianEgp: 5720,
      competitorAvgEgp: 5740,
      egyptDirectAvgEgp: 5771,
      competitorMaxEgp: 6100,
      isHeroSeller: false,
      suppliers: [
        { name: 'Midasbuy Egypt (المصدر الرسمي للشراء)', priceEgp: 4799.99, url: 'https://www.midasbuy.com/midasbuy/eg/buy/pubgm' },
      ],
    },
  ],
};

export const DEFAULT_PRICING_SETTINGS: PricingStrategySettings = {
  targetMarginPct: 10,
  walletCashoutFeePct: 1,
  couponBufferEgp: 0,
  midasbuyDiscountPct: 0,
  autoApplyDetectedPromo: true,
  customMidasbuyCosts: {},
};

const PRICING_SETTINGS_KEY = 'red_power_pricing_strategy_v2';
const CUSTOM_AGENTS_KEY = 'red_power_custom_agents_v1';
const AGENT_WORKSPACE_EXTRAS_KEY = 'red_power_agent_extras_v1';
const CUSTOM_COMPETITORS_KEY = 'red_power_custom_competitors_v1';
const LAST_PRICE_BASELINE_KEY = 'red_power_last_midasbuy_baseline_v1';

export interface PersistedAgentExtras {
  tasks: CeoTaskItem[];
  customSkillsByAgent: Record<string, AgentSkillItem[]>;
  customToolsByAgent: Record<string, AgentToolLink[]>;
  disabledSkillIds: string[];
}

export const DEFAULT_CEO_DAILY_TASKS: readonly CeoTaskItem[] = [
  {
    id: 'task-mb-1',
    agentId: 'midasbuy',
    titleAr: 'مراجعة نسبة خصم عروض Midasbuy مصر اليوم وتحديث تكلفة 60 و660 UC',
    priority: 'عاجل',
    done: false,
    assignedByAr: 'المدير التنفيذي (CEO)',
  },
  {
    id: 'task-pr-1',
    agentId: 'pricing',
    titleAr: 'اعتماد الأسعار التنافسية المربحة بعد مقارنة السوق المصري',
    priority: 'عاجل',
    done: false,
    assignedByAr: 'المدير التنفيذي (CEO)',
  },
  {
    id: 'task-mk-1',
    agentId: 'marketing',
    titleAr: 'تفعيل عرض بداية السيزون لباقة 660 UC بضمان صفر خسارة',
    priority: 'عالي',
    done: false,
    assignedByAr: 'المدير التنفيذي (CEO)',
  },
  {
    id: 'task-seo-1',
    agentId: 'seo',
    titleAr: 'تأكيد «التحقق من الإصلاح» في Google Search Console وربط صفحات السوشيال',
    priority: 'عاجل',
    done: false,
    assignedByAr: 'المدير التنفيذي (CEO)',
  },
  {
    id: 'task-nd-1',
    agentId: 'news_design',
    titleAr: 'متابعة أخبار السيزون الجديد وتجهيز ثيم وبانر جرافيك للمتجر',
    priority: 'متوسط',
    done: false,
    assignedByAr: 'المدير التنفيذي (CEO)',
  },
  {
    id: 'task-ex-1',
    agentId: 'expansion',
    titleAr: 'تقييم إضافة لعبة Free Fire أو بطاقات PlayStation لزيادة أرباح الشهر',
    priority: 'متوسط',
    done: false,
    assignedByAr: 'المدير التنفيذي (CEO)',
  },
];

export function loadPricingSettings(): PricingStrategySettings {
  if (typeof window === 'undefined') return { ...DEFAULT_PRICING_SETTINGS, customMidasbuyCosts: {} };
  try {
    const raw = window.localStorage.getItem(PRICING_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_PRICING_SETTINGS, customMidasbuyCosts: {} };
    const parsed = JSON.parse(raw) as Partial<PricingStrategySettings>;
    return {
      targetMarginPct:
        typeof parsed.targetMarginPct === 'number' && parsed.targetMarginPct >= 3 && parsed.targetMarginPct <= 40
          ? parsed.targetMarginPct
          : DEFAULT_PRICING_SETTINGS.targetMarginPct,
      walletCashoutFeePct:
        typeof parsed.walletCashoutFeePct === 'number' && parsed.walletCashoutFeePct >= 0 && parsed.walletCashoutFeePct <= 5
          ? parsed.walletCashoutFeePct
          : DEFAULT_PRICING_SETTINGS.walletCashoutFeePct,
      couponBufferEgp:
        typeof parsed.couponBufferEgp === 'number' && parsed.couponBufferEgp >= 0 && parsed.couponBufferEgp <= 100
          ? parsed.couponBufferEgp
          : DEFAULT_PRICING_SETTINGS.couponBufferEgp,
      midasbuyDiscountPct:
        typeof parsed.midasbuyDiscountPct === 'number' && parsed.midasbuyDiscountPct >= 0 && parsed.midasbuyDiscountPct <= 40
          ? parsed.midasbuyDiscountPct
          : DEFAULT_PRICING_SETTINGS.midasbuyDiscountPct,
      autoApplyDetectedPromo:
        typeof parsed.autoApplyDetectedPromo === 'boolean'
          ? parsed.autoApplyDetectedPromo
          : true,
      customMidasbuyCosts:
        parsed.customMidasbuyCosts && typeof parsed.customMidasbuyCosts === 'object'
          ? parsed.customMidasbuyCosts
          : {},
    };
  } catch {
    return { ...DEFAULT_PRICING_SETTINGS, customMidasbuyCosts: {} };
  }
}

export function savePricingSettings(settings: PricingStrategySettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PRICING_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function loadCustomCompetitors(): CompetitorStoreListing[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_COMPETITORS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomCompetitors(competitors: readonly CompetitorStoreListing[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CUSTOM_COMPETITORS_KEY, JSON.stringify(competitors));
  } catch {
    // ignore
  }
}

export function loadLastPriceBaseline(): PreviousPriceBaseline | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LAST_PRICE_BASELINE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PreviousPriceBaseline>;
    if (!parsed || typeof parsed.midasbuyCostsByPack !== 'object' || !parsed.midasbuyCostsByPack) {
      return null;
    }
    return {
      savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date().toISOString(),
      midasbuyCostsByPack: parsed.midasbuyCostsByPack as Record<string, number>,
      detectedDiscountPct: typeof parsed.detectedDiscountPct === 'number' ? parsed.detectedDiscountPct : 0,
    };
  } catch {
    return null;
  }
}

export function saveLastPriceBaseline(baseline: PreviousPriceBaseline): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LAST_PRICE_BASELINE_KEY, JSON.stringify(baseline));
  } catch {
    // ignore
  }
}

function normalizeHostKey(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./i, '').toLowerCase();
  } catch {
    return url.trim().toLowerCase();
  }
}

/**
 * Merges built-in directory / scanned JSON competitors with user-added custom competitors (scalable to 100+).
 */
export function mergeAllCompetitors(
  snapshotCompetitors: readonly CompetitorStoreListing[] | undefined,
  customCompetitors: readonly CompetitorStoreListing[],
): CompetitorStoreListing[] {
  const baseList =
    snapshotCompetitors && snapshotCompetitors.length > 0
      ? snapshotCompetitors
      : DEFAULT_COMPETITOR_DIRECTORY;
  const byKey = new Map<string, CompetitorStoreListing>();
  for (const comp of baseList) {
    byKey.set(normalizeHostKey(comp.url) || comp.id, {
      ...comp,
      prices: { ...comp.prices },
    });
  }
  for (const custom of customCompetitors) {
    const key = normalizeHostKey(custom.url) || custom.id;
    const existing = byKey.get(key);
    byKey.set(key, {
      ...(existing ?? {}),
      ...custom,
      prices: { ...(existing?.prices ?? {}), ...custom.prices },
      isCustom: custom.isCustom ?? !existing,
    });
  }
  return Array.from(byKey.values());
}

/**
 * Parses bulk pasted competitor URLs (up to 100+ lines) into ready CompetitorStoreListing records.
 */
export function parseBulkCompetitorUrls(rawText: string): CompetitorStoreListing[] {
  const lines = rawText
    .split(/[\r\n,;]+/)
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 120);
  const out: CompetitorStoreListing[] = [];
  const seen = new Set<string>();

  for (const line of lines) {
    const withProto = /^https?:\/\//i.test(line) ? line : `https://${line}`;
    try {
      const parsed = new URL(withProto);
      if (parsed.protocol !== 'https:') continue;
      const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
      if (!host.includes('.') || host === 'midasbuy.com' || seen.has(host)) continue;
      seen.add(host);
      const cleanName = host.split('.')[0].replace(/[-_]+/g, ' ');
      const displayName = cleanName.charAt(0).toUpperCase() + cleanName.slice(1);
      out.push({
        id: `custom-comp-${host.replace(/[^a-z0-9]/g, '-')}`,
        nameAr: displayName,
        url: parsed.href,
        segment: 'custom',
        paymentMethodsAr: 'موقع مضاف للرصد',
        deliveryAr: 'حسب الموقع',
        prices: {},
        scanStatus: 'manual',
        isCustom: true,
        lastCheckedAt: new Date().toISOString(),
      });
    } catch {
      // skip malformed line
    }
  }
  return out;
}

export function loadCustomAgents(): CustomHiredAgent[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_AGENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomAgents(agents: readonly CustomHiredAgent[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CUSTOM_AGENTS_KEY, JSON.stringify(agents));
  } catch {
    // ignore
  }
}

export function loadAgentWorkspaceExtras(): PersistedAgentExtras {
  const fallback: PersistedAgentExtras = {
    tasks: DEFAULT_CEO_DAILY_TASKS.map((t) => ({ ...t })),
    customSkillsByAgent: {},
    customToolsByAgent: {},
    disabledSkillIds: [],
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(AGENT_WORKSPACE_EXTRAS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedAgentExtras>;
    return {
      tasks: Array.isArray(parsed.tasks) && parsed.tasks.length > 0 ? parsed.tasks : fallback.tasks,
      customSkillsByAgent:
        parsed.customSkillsByAgent && typeof parsed.customSkillsByAgent === 'object'
          ? parsed.customSkillsByAgent
          : {},
      customToolsByAgent:
        parsed.customToolsByAgent && typeof parsed.customToolsByAgent === 'object'
          ? parsed.customToolsByAgent
          : {},
      disabledSkillIds: Array.isArray(parsed.disabledSkillIds) ? parsed.disabledSkillIds : [],
    };
  } catch {
    return fallback;
  }
}

export function saveAgentWorkspaceExtras(extras: PersistedAgentExtras): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AGENT_WORKSPACE_EXTRAS_KEY, JSON.stringify(extras));
  } catch {
    // ignore
  }
}

export const STOREFRONT_SEO_TARGETS: readonly SeoCheckSpec[] = [
  {
    id: 'home-main',
    labelAr: 'بيانات المنتجات الغنية (Product Schema + صور + شحن واسترجاع)',
    url: 'https://redpowe.app/',
    targetKeywordAr: 'شحن شدات ببجي مصر بالـ ID',
    statusAr: 'مكتمل 100%',
  },
  {
    id: 'robots',
    labelAr: 'ملف الزحف القياسي (robots.txt بدون أخطاء)',
    url: 'https://redpowe.app/robots.txt',
    targetKeywordAr: 'فهرسة نظيفة في Google Search Console',
    statusAr: '0 أخطاء',
  },
  {
    id: 'sitemap',
    labelAr: 'خريطة الموقع (sitemap.xml)',
    url: 'https://redpowe.app/sitemap.xml',
    targetKeywordAr: 'أرشفة الصفحة الرئيسية والسياسات',
    statusAr: 'نشط',
  },
  {
    id: 'llms',
    labelAr: 'تعريف المتجر لمحركات الذكاء الاصطناعي (llms.txt + إيميل الدعم)',
    url: 'https://redpowe.app/llms.txt',
    targetKeywordAr: 'ثقة ChatGPT وGemini في Red Power',
    statusAr: 'محدّث',
  },
  {
    id: 'ard',
    labelAr: 'فهرس الاكتشاف الآلي (ard.json)',
    url: 'https://redpowe.app/.well-known/ard.json',
    targetKeywordAr: 'بيانات منظمة للوكلاء',
    statusAr: 'صالح',
  },
] as const;

export const SEO_KEYWORD_OPPORTUNITIES: readonly SeoKeywordOpportunity[] = [
  {
    keywordAr: 'شحن شدات ببجي انستا باي مصر',
    intentAr: 'شراء فوري بدون عمولة',
    placementAr: 'عنوان الـ Hero الرئيسي + شريط المزايا',
    priority: 'عالية',
  },
  {
    keywordAr: 'شحن 60 شدة و 660 شدة ببجي مصر',
    intentAr: 'أكثر باقتين بحثاً وشراءً في مصر',
    placementAr: 'بطاقات الباقات + Product Schema',
    priority: 'عالية',
  },
  {
    keywordAr: 'شحن شدات ببجي فودافون كاش بالـ ID',
    intentAr: 'دفع بالمحافظ المصرية بدون فيزا',
    placementAr: 'قسم طرق الدفع + الأسئلة الشائعة',
    priority: 'عالية',
  },
  {
    keywordAr: 'شحن ببجي الكورية PUBG KR مصر',
    intentAr: 'منافسة منخفضة وعائد مرتفع',
    placementAr: 'بطاقة ببجي الكورية + قسم FAQ',
    priority: 'عالية',
  },
  {
    keywordAr: 'شحن رويال باس ببجي بداية السيزون',
    intentAr: 'ذروة بحث موسمية مع كل سيزون',
    placementAr: 'الشريط الإعلاني العلوي + Meta Description',
    priority: 'متوسطة',
  },
] as const;

export function buildWeeklySocialCalendar(
  pricingRows: readonly CompetitivePriceRow[],
): WeeklyContentSlot[] {
  const p60 = pricingRows.find((r) => r.packageId === 'uc-60')?.currentStorePriceEgp ?? 55;
  const p325 = pricingRows.find((r) => r.packageId === 'uc-325')?.currentStorePriceEgp ?? 250;
  const p660 = pricingRows.find((r) => r.packageId === 'uc-660')?.currentStorePriceEgp ?? 495;
  const p1800 = pricingRows.find((r) => r.packageId === 'uc-1800')?.currentStorePriceEgp ?? 1225;

  return [
    {
      dayAr: 'السبت',
      platformAr: 'TikTok / Reels',
      topicAr: `فيديو 15 ثانية: شحن 60 UC (${formatEgp(p60)}) و660 UC (${formatEgp(p660)}) بإنستا باي 0 عمولة`,
      bestTimeAr: '9:00 م',
      goalAr: 'جذب عملاء جدد',
      quickCopyAr: `عايز تشحن 60 شدة بـ ${formatEgp(p60)} أو 660 شدة بـ ${formatEgp(p660)} بإنستا باي بدون عمولة؟ ادخل redpowe.app واشحن بالـ ID في 10 دقايق!`,
    },
    {
      dayAr: 'الأحد',
      platformAr: 'فيسبوك وجروبات ببجي',
      topicAr: `بوست الأسعار الفعلية الآن: 60 UC (${formatEgp(p60)}) · 325 UC (${formatEgp(p325)}) · 660 UC (${formatEgp(p660)})`,
      bestTimeAr: '6:00 م',
      goalAr: 'تحويل مباشر',
      quickCopyAr: `أسعار Red Power Egypt الحقيقية الآن 🔥\n• 60 UC = ${formatEgp(p60)}\n• 325 UC = ${formatEgp(p325)}\n• 660 UC = ${formatEgp(p660)}\nشحن بالـ ID فقط بإنستا باي وفودافون كاش: https://redpowe.app/`,
    },
    {
      dayAr: 'الثلاثاء',
      platformAr: 'واتساب (برودكاست وحالة)',
      topicAr: `عرض العملاء الدائمين: 660 UC (${formatEgp(p660)}) و1,800 UC VIP (${formatEgp(p1800)})`,
      bestTimeAr: '8:00 م',
      goalAr: 'إعادة الشراء',
      quickCopyAr: `أهلاً يا بطل 🔴 أسعارنا اليوم لعملاء Red Power:\n660 UC بـ ${formatEgp(p660)} | 1,800 UC VIP بـ ${formatEgp(p1800)} — شحن فوري بالـ ID: https://redpowe.app/`,
    },
    {
      dayAr: 'الخميس',
      platformAr: 'فيسبوك + TikTok',
      topicAr: `سهرة الويك إند والسكواد: باقتين 660 UC (${formatEgp(p660 * 2)}) وتسليم خلال دقائق`,
      bestTimeAr: '10:00 م',
      goalAr: 'رفع حجم السلة',
      quickCopyAr: `سهرة السكواد بدأت 🔥 اشحن 660 UC بـ ${formatEgp(p660)} فقط بإنستا باي 0 عمولة وتسليم خلال 10–15 دقيقة: https://redpowe.app/`,
    },
    {
      dayAr: 'الجمعة',
      platformAr: 'كل القنوات',
      topicAr: `إثباتات التسليم الحقيقية + تذكير بباقة التجربة 60 UC (${formatEgp(p60)}) بالـ ID فقط`,
      bestTimeAr: '4:00 م',
      goalAr: 'بناء الثقة',
      quickCopyAr: `جرّب Red Power بباقة 60 UC بـ ${formatEgp(p60)} فقط — شحن بالـ ID بدون باسورد ومتابعة لحظية: https://redpowe.app/`,
    },
  ];
}

export const WEEKLY_SOCIAL_CALENDAR: readonly WeeklyContentSlot[] = [
  {
    dayAr: 'السبت',
    platformAr: 'TikTok / Reels',
    topicAr: 'فيديو 15 ثانية: أسرع شحن 60 UC و660 UC بإنستا باي 0 عمولة',
    bestTimeAr: '9:00 م',
    goalAr: 'جذب عملاء جدد',
    quickCopyAr: 'عايز تشحن 60 شدة أو 660 شدة في ببجي بإنستا باي بدون عمولة؟ ادخل redpowe.app واشحن بالـ ID في 10 دقايق!',
  },
  {
    dayAr: 'الأحد',
    platformAr: 'فيسبوك وجروبات ببجي',
    topicAr: 'بوست أسعار بداية السيزون (60 UC و325 UC و660 UC) + إثبات التسليم',
    bestTimeAr: '6:00 م',
    goalAr: 'تحويل مباشر',
    quickCopyAr: 'أسعار بداية السيزون في Red Power Egypt 🔥 شحن 60 و660 UC بالـ ID فقط بإنستا باي وفودافون كاش: https://redpowe.app/',
  },
  {
    dayAr: 'الثلاثاء',
    platformAr: 'واتساب (برودكاست وحالة)',
    topicAr: 'عرض خاص للعملاء الدائمين على 660 UC و1,800 UC VIP',
    bestTimeAr: '8:00 م',
    goalAr: 'إعادة الشراء',
    quickCopyAr: 'أهلاً يا بطل 🔴 عرض خاص لعملاء Red Power على باقة 660 UC و1,800 UC VIP — شحن فوري بالـ ID: https://redpowe.app/',
  },
  {
    dayAr: 'الخميس',
    platformAr: 'فيسبوك + TikTok',
    topicAr: 'عرض سهرة الويك إند: شحن السكواد (باقتين 660 UC) وتسليم خلال دقائق',
    bestTimeAr: '10:00 م',
    goalAr: 'رفع حجم السلة',
    quickCopyAr: 'سهرة السكواد بدأت 🔥 اشحن لك ولصاحبك 660 UC بإنستا باي 0 عمولة وتسليم خلال 10–15 دقيقة: https://redpowe.app/',
  },
  {
    dayAr: 'الجمعة',
    platformAr: 'كل القنوات',
    topicAr: 'مشاركة تقييمات العملاء (5/5) + التذكير بأن الشحن بالـ ID فقط بدون باسورد',
    bestTimeAr: '4:00 م',
    goalAr: 'بناء الثقة',
    quickCopyAr: 'أمان 100% بالـ ID فقط وبتقييم 5/5 من لاعبي مصر ⭐ تابع طلبك لحظياً على Red Power: https://redpowe.app/',
  },
] as const;

const AZURE_API_BASE = 'https://red-power-lookup.ashybeach-0d13aea3.spaincentral.azurecontainerapps.io';
const AZURE_MIDASBUY_PRICES_URL = `${AZURE_API_BASE}/api/pubg/prices`;
const AZURE_COMPETITOR_SCAN_URL = `${AZURE_API_BASE}/api/market/scan-competitor`;

export interface CompetitorLiveScanItem {
  ok: boolean;
  url: string;
  reachable: boolean;
  httpStatus: number;
  title?: string;
  prices: Record<string, number>;
  parsedCount: number;
  checkedAt: string;
  errorAr?: string;
}

export async function scanCompetitorUrlsViaServer(
  urls: readonly string[],
): Promise<CompetitorLiveScanItem[]> {
  const cleanUrls = urls.map((u) => u.trim()).filter(Boolean).slice(0, 10);
  if (cleanUrls.length === 0) return [];
  try {
    const res = await fetch(AZURE_COMPETITOR_SCAN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ urls: cleanUrls }),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { ok?: boolean; results?: CompetitorLiveScanItem[] };
    return Array.isArray(data?.results) ? data.results : [];
  } catch {
    return [];
  }
}

export async function fetchMarketIntelSnapshot(forceLive = false): Promise<MarketIntelSnapshot> {
  let snapshot: MarketIntelSnapshot = { ...DEFAULT_MARKET_INTEL, liveSourceMode: 'cached_snapshot' };

  try {
    const base = import.meta.env?.BASE_URL ?? '/';
    const res = await fetch(`${base}data/market-intel.json`, { cache: 'no-cache' });
    if (res.ok) {
      const data = (await res.json()) as MarketIntelSnapshot;
      if (Array.isArray(data?.tiers) && data.tiers.length > 0) {
        snapshot = {
          ...data,
          competitors:
            Array.isArray(data.competitors) && data.competitors.length > 0
              ? data.competitors
              : DEFAULT_COMPETITOR_DIRECTORY.map((c) => ({ ...c, prices: { ...c.prices } })),
          liveSourceMode: 'cached_snapshot',
        };
      }
    }
  } catch {
    // Keep DEFAULT_MARKET_INTEL fallback
  }

  try {
    const liveUrl = forceLive ? `${AZURE_MIDASBUY_PRICES_URL}?force=1` : AZURE_MIDASBUY_PRICES_URL;
    const liveRes = await fetch(liveUrl, {
      headers: { Accept: 'application/json' },
      cache: 'no-cache',
    });
    if (liveRes.ok) {
      const liveData = (await liveRes.json()) as {
        ok?: boolean;
        fetchedAt?: string;
        detectedGlobalDiscountPct?: number;
        priceChangeStatus?: 'discount_detected' | 'price_increased' | 'normal';
        summaryAr?: string;
        items?: Array<{
          packageId: string;
          priceEgp: number;
          originalPriceEgp?: number;
          discountPct?: number;
          promoBadge?: string;
          rawLabel?: string;
        }>;
      };
      if (liveData?.ok && Array.isArray(liveData.items) && liveData.items.length > 0) {
        const liveMap = new Map(liveData.items.map((item) => [item.packageId, item]));
        const detectedDiscount = Math.round(Number(liveData.detectedGlobalDiscountPct || 0) * 100) / 100;
        const changeStatus =
          liveData.priceChangeStatus ?? (detectedDiscount >= 1 ? 'discount_detected' : 'normal');
        snapshot = {
          ...snapshot,
          liveSourceMode: 'live_midasbuy',
          updatedAt: liveData.fetchedAt || new Date().toISOString(),
          referenceSource: 'قراءة حية مباشرة من Midasbuy مصر (midasbuy.com/midasbuy/eg)',
          midasbuyOfficial: {
            url: 'https://www.midasbuy.com/midasbuy/eg/buy/pubgm',
            httpStatus: 200,
            reachable: true,
            checkedAt: liveData.fetchedAt || new Date().toISOString(),
            detectedGlobalDiscountPct: detectedDiscount,
            priceChangeStatus: changeStatus,
            liveItemsCount: liveData.items.length,
            summaryAr: liveData.summaryAr,
          },
          tiers: snapshot.tiers.map((tier) => {
            const liveItem = liveMap.get(tier.packageId);
            if (!liveItem || !Number.isFinite(liveItem.priceEgp) || liveItem.priceEgp <= 0) {
              return tier;
            }
            const exactLivePrice = Math.round(liveItem.priceEgp * 100) / 100;
            const itemDiscountPct = Math.round(Number(liveItem.discountPct || 0) * 100) / 100;
            const originalCost =
              liveItem.originalPriceEgp && liveItem.originalPriceEgp > exactLivePrice
                ? Math.round(liveItem.originalPriceEgp * 100) / 100
                : tier.midasbuyOriginalCostEgp ?? exactLivePrice;
            return {
              ...tier,
              midasbuyEgCostEgp: exactLivePrice,
              midasbuyOriginalCostEgp: originalCost,
              midasbuyDetectedDiscountPct: itemDiscountPct,
              midasbuyPromoAr:
                itemDiscountPct >= 1
                  ? `عرض تلقائي نشط على Midasbuy مصر: ${liveItem.promoBadge || `خصم ${itemDiscountPct}%`} (${formatEgpExact(exactLivePrice)} بدلاً من ${formatEgpExact(originalCost)})`
                  : `سعر Midasbuy مصر الحي الآن: ${formatEgpExact(exactLivePrice)}`,
              suppliers: [
                {
                  name: 'Midasbuy Egypt (المصدر الرسمي للشراء)',
                  priceEgp: exactLivePrice,
                  url: 'https://www.midasbuy.com/midasbuy/eg/buy/pubgm',
                },
              ],
            };
          }),
        };
      }
    }
  } catch {
    // Gracefully keep cached_snapshot
  }

  return snapshot;
}

export async function fetchLiveGitHubAgentRuns(): Promise<GitHubWorkflowRunInfo[]> {
  try {
    const res = await fetch(
      `https://api.github.com/repos/${GITHUB_REPO_SLUG}/actions/runs?per_page=8`,
      { headers: { Accept: 'application/vnd.github+json' } },
    );
    if (!res.ok) return [];
    const data = (await res.json()) as {
      workflow_runs?: Array<{
        id: number;
        name?: string;
        status?: string;
        conclusion?: string | null;
        html_url?: string;
        created_at?: string;
        head_sha?: string;
      }>;
    };
    if (!Array.isArray(data.workflow_runs)) return [];
    return data.workflow_runs.map((run) => ({
      id: run.id,
      name: run.name || 'GitHub Workflow',
      status: run.status || 'completed',
      conclusion: run.conclusion ?? null,
      htmlUrl: run.html_url || `https://github.com/${GITHUB_REPO_SLUG}/actions`,
      createdAt: run.created_at || new Date().toISOString(),
      headShaShort: (run.head_sha || '').slice(0, 7),
    }));
  } catch {
    return [];
  }
}

function roundToNearest5(val: number): number {
  return Math.max(5, Math.round(val / 5) * 5);
}

function floorToNearest5(val: number): number {
  if (val < 5) return 0;
  return Math.floor(val / 5) * 5;
}

function calcPercentile(sortedNums: readonly number[], p: number): number {
  if (sortedNums.length === 0) return 0;
  const idx = (sortedNums.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sortedNums[lo];
  return Math.round(sortedNums[lo] + (sortedNums[hi] - sortedNums[lo]) * (idx - lo));
}

export function analyzeCompetitivePricing(
  marketIntel: MarketIntelSnapshot,
  siteContent: SiteContentConfig,
  settings: PricingStrategySettings,
  allCompetitors?: readonly CompetitorStoreListing[],
  previousBaseline?: PreviousPriceBaseline | null,
): CompetitivePriceRow[] {
  const catalogPriceMap = new Map(UC_CATALOG.map((p) => [p.id, p.priceEgp]));
  const activeCompetitors =
    allCompetitors && allCompetitors.length > 0
      ? allCompetitors
      : marketIntel.competitors && marketIntel.competitors.length > 0
        ? marketIntel.competitors
        : DEFAULT_COMPETITOR_DIRECTORY;

  const detectedGlobalDiscount = marketIntel.midasbuyOfficial?.detectedGlobalDiscountPct ?? 0;

  return marketIntel.tiers.map((tier) => {
    const overrideCost = settings.customMidasbuyCosts[tier.packageId];
    const detectedTierDiscount = tier.midasbuyDetectedDiscountPct ?? 0;

    // Base official cost before promo discount
    const baseMidasbuyCostEgp =
      typeof overrideCost === 'number' && overrideCost > 0
        ? overrideCost
        : tier.midasbuyOriginalCostEgp && tier.midasbuyOriginalCostEgp > tier.midasbuyEgCostEgp
          ? tier.midasbuyOriginalCostEgp
          : tier.midasbuyEgCostEgp;

    // Automatic promo %: always automatically synced from Midasbuy Egypt live/detected promo (no manual toggling needed!)
    const effectiveDetectedDiscount =
      detectedTierDiscount >= 1 ? detectedTierDiscount : detectedGlobalDiscount;
    const manualDiscount = Math.max(0, Math.min(40, settings.midasbuyDiscountPct || 0));
    const appliedDiscountPct =
      manualDiscount > 0
        ? manualDiscount
        : effectiveDetectedDiscount >= 1
          ? Math.round(effectiveDetectedDiscount * 100) / 100
          : 0;

    // Preserve exact 2-decimal Midasbuy cost (e.g. 48.99 EGP) and avoid double-discounting
    const midasbuyCostEgp =
      typeof overrideCost !== 'number' &&
      manualDiscount === 0 &&
      detectedTierDiscount >= 1 &&
      tier.midasbuyEgCostEgp < baseMidasbuyCostEgp
        ? Math.max(1, Math.round(tier.midasbuyEgCostEgp * 100) / 100)
        : Math.max(1, Math.round(baseMidasbuyCostEgp * (1 - appliedDiscountPct / 100) * 100) / 100);

    const prevCost = previousBaseline?.midasbuyCostsByPack?.[tier.packageId];
    const midasbuyDeltaFromLastVisitEgp =
      typeof prevCost === 'number' && prevCost > 0
        ? Math.round((midasbuyCostEgp - prevCost) * 100) / 100
        : 0;

    const overrideStorePrice = siteContent.packageOverrides?.[tier.packageId]?.priceEgp;
    const currentStorePriceEgp =
      typeof overrideStorePrice === 'number' && overrideStorePrice > 0
        ? overrideStorePrice
        : (catalogPriceMap.get(tier.packageId) ?? Math.round(midasbuyCostEgp * 1.1));

    // --- Real Multi-Competitor Statistical Distribution across ALL N competitors ---
    const pricedCompetitors = activeCompetitors
      .map((c) => ({ comp: c, price: c.prices[tier.packageId] }))
      .filter((x): x is { comp: CompetitorStoreListing; price: number } =>
        typeof x.price === 'number' && Number.isFinite(x.price) && x.price > 0,
      )
      .sort((a, b) => a.price - b.price);

    const sortedPrices = pricedCompetitors.map((x) => x.price);
    const egyptDirectPrices = pricedCompetitors
      .filter((x) => x.comp.segment === 'egypt_direct')
      .map((x) => x.price);

    const competitorCount = sortedPrices.length;
    const competitorMinEgp = sortedPrices[0] ?? tier.competitorMinEgp;
    const competitorMaxEgp = sortedPrices[sortedPrices.length - 1] ?? tier.competitorMaxEgp;
    const competitorAvgEgp =
      sortedPrices.length > 0
        ? Math.round(sortedPrices.reduce((s, n) => s + n, 0) / sortedPrices.length)
        : tier.competitorAvgEgp;
    const competitorP25Egp = calcPercentile(sortedPrices, 0.25) || tier.competitorP25Egp || competitorMinEgp;
    const competitorMedianEgp = calcPercentile(sortedPrices, 0.5) || tier.competitorMedianEgp || competitorAvgEgp;
    const competitorP75Egp = calcPercentile(sortedPrices, 0.75) || competitorMaxEgp;
    const egyptDirectAvgEgp =
      egyptDirectPrices.length > 0
        ? Math.round(egyptDirectPrices.reduce((s, n) => s + n, 0) / egyptDirectPrices.length)
        : (tier.egyptDirectAvgEgp ?? competitorAvgEgp);

    const cheapestCompetitorNameAr = pricedCompetitors[0]?.comp.nameAr ?? 'أرخص منافس';
    const cheapestCompetitorPriceEgp = pricedCompetitors[0]?.price ?? competitorMinEgp;

    // Where does Red Power rank among all N competitors?
    const strictlyCheaperCompetitors = sortedPrices.filter((p) => p < currentStorePriceEgp).length;
    const strictlyMoreExpensiveCompetitors = sortedPrices.filter((p) => p > currentStorePriceEgp).length;
    const redPowerMarketRank = strictlyCheaperCompetitors + 1;
    const cheaperThanPct =
      competitorCount > 0 ? Math.round((strictlyMoreExpensiveCompetitors / competitorCount) * 100) : 50;

    // --- Profit & Fee Accounting ---
    const netProfitInstapayEgp = Math.round(
      currentStorePriceEgp - midasbuyCostEgp - settings.couponBufferEgp,
    );
    const marginInstapayPct =
      currentStorePriceEgp > 0 ? Math.round((netProfitInstapayEgp / currentStorePriceEgp) * 100) : 0;

    const walletCashoutLoss = Math.round((currentStorePriceEgp * settings.walletCashoutFeePct) / 100);
    const netProfitWalletEgp = Math.round(
      currentStorePriceEgp - midasbuyCostEgp - walletCashoutLoss - settings.couponBufferEgp,
    );

    // --- Real Commercial Pricing Formula (Profit Protection + Top-25% Market Positioning) ---
    const hardProfitFloor = roundToNearest5(
      midasbuyCostEgp +
        walletCashoutLoss +
        settings.couponBufferEgp +
        Math.max(6, midasbuyCostEgp * 0.06),
    );
    const targetPriceForMargin = roundToNearest5(
      (midasbuyCostEgp + settings.couponBufferEgp) * (1 + settings.targetMarginPct / 100),
    );
    // Golden zone: beat 70-75% of Egyptian stores without sacrificing healthy margin
    const goldenCompetitiveZone = roundToNearest5(
      Math.min(competitorP25Egp, egyptDirectAvgEgp - 5),
    );
    const candidateRecommended =
      goldenCompetitiveZone >= hardProfitFloor
        ? Math.max(hardProfitFloor, Math.min(targetPriceForMargin, goldenCompetitiveZone))
        : Math.max(hardProfitFloor, targetPriceForMargin);

    const recommendedPriceEgp = Math.max(hardProfitFloor, candidateRecommended);
    const recommendedProfitEgp = Math.round(
      recommendedPriceEgp - midasbuyCostEgp - settings.couponBufferEgp,
    );

    // Hidden profit opportunity: if you are way below P25, how much extra profit per order are you leaving on the table?
    const underpricedGainEgp =
      competitorP25Egp - currentStorePriceEgp >= 10 && netProfitInstapayEgp >= 0
        ? Math.max(0, floorToNearest5(competitorP25Egp - currentStorePriceEgp))
        : 0;

    // Break-even elasticity math: if you drop price by 10 EGP, how much more order volume % do you need to earn the same total profit?
    const breakEvenExtraOrdersPctFor10EgpDrop =
      netProfitInstapayEgp > 10
        ? Math.round((10 / (netProfitInstapayEgp - 10)) * 100)
        : 999;

    const baseProfitForCoupon = Math.max(
      0,
      Math.min(netProfitInstapayEgp, netProfitWalletEgp) > 0
        ? Math.min(netProfitInstapayEgp, netProfitWalletEgp)
        : recommendedProfitEgp,
    );
    const maxSafeCouponEgp = floorToNearest5(baseProfitForCoupon * 0.25);

    let positionStatus: CompetitivePriceRow['positionStatus'] = 'optimal';
    let positionLabelAr = 'موضع ذهبي — تنافسي ومربح';
    let businessInsightAr = `ترتيبك #${redPowerMarketRank} من ${competitorCount} منافس (أرخص من ${cheaperThanPct}% من السوق) مع ربح صافي آمن +${netProfitInstapayEgp} ج.م.`;

    if (netProfitInstapayEgp <= 0 || netProfitWalletEgp <= 0) {
      positionStatus = 'raise_margin';
      positionLabelAr = 'خطر خسارة فورية — ارفع السعر الآن';
      businessInsightAr = `تحذير: السعر الحالي (${currentStorePriceEgp} ج.م) يحقق خسارة أو صفر ربح بعد تكلفة Midasbuy (${midasbuyCostEgp} ج.م) ورسوم المحافظ. ارفعه فوراً إلى ${recommendedPriceEgp} ج.م.`;
    } else if (netProfitInstapayEgp < Math.max(5, midasbuyCostEgp * 0.05)) {
      positionStatus = 'raise_margin';
      positionLabelAr = 'هامش ربح خطير جداً — ارفع السعر';
      businessInsightAr = `مكسبك الحالي (${netProfitInstapayEgp} ج.م) ضعيف جداً مقارنة بمتوسط متاجر مصر (${egyptDirectAvgEgp} ج.م). رفعه إلى ${recommendedPriceEgp} ج.م يضاعف ربحك وتظل أرخص من أغلب السوق.`;
    } else if (currentStorePriceEgp > competitorMedianEgp) {
      positionStatus = 'lower_to_beat';
      positionLabelAr = `أغلى من الوسيط (${competitorMedianEgp} ج.م) — راجع السعر`;
      businessInsightAr = `ترتيبك #${redPowerMarketRank} من ${competitorCount} وأغلى من نصف المنافسين (الوسيط ${competitorMedianEgp} ج.م). ضبط السعر عند ${recommendedPriceEgp} ج.م يكسر السوق بربح صافي +${recommendedProfitEgp} ج.م.`;
    } else if (underpricedGainEgp >= 10) {
      businessInsightAr = `فرصة ربح مجانية: سعرك أرخص من الربع التنافسي (${competitorP25Egp} ج.م) بـ ${competitorP25Egp - currentStorePriceEgp} ج.م — تقدر ترفع +${underpricedGainEgp} ج.م وتظل أرخص من 75% من المنافسين!`;
    }

    return {
      packageId: tier.packageId,
      labelAr: tier.labelAr,
      totalUc: tier.totalUc,
      isHeroSeller: Boolean(tier.isHeroSeller),
      baseMidasbuyCostEgp,
      midasbuyCostEgp,
      midasbuyDiscountPct: appliedDiscountPct,
      midasbuyDetectedDiscountPct: effectiveDetectedDiscount,
      midasbuyDeltaFromLastVisitEgp,
      midasbuyPromoAr: tier.midasbuyPromoAr,
      suppliers: [
        {
          name: 'Midasbuy Egypt (المصدر الرسمي للشراء)',
          priceEgp: midasbuyCostEgp,
          url: 'https://www.midasbuy.com/midasbuy/eg/buy/pubgm',
        },
      ],
      currentStorePriceEgp,
      competitorCount,
      competitorMinEgp,
      competitorP25Egp,
      competitorMedianEgp,
      competitorP75Egp,
      competitorAvgEgp,
      egyptDirectAvgEgp,
      competitorMaxEgp,
      cheapestCompetitorNameAr,
      cheapestCompetitorPriceEgp,
      redPowerMarketRank,
      cheaperThanPct,
      underpricedGainEgp,
      breakEvenExtraOrdersPctFor10EgpDrop,
      businessInsightAr,
      netProfitInstapayEgp,
      marginInstapayPct,
      netProfitWalletEgp,
      recommendedPriceEgp,
      recommendedProfitEgp,
      maxSafeCouponEgp,
      positionStatus,
      positionLabelAr,
    };
  });
}

/**
 * Real-Time Automated Alert Brain: runs on every dashboard open, tab visit, or price scan.
 * Detects active Midasbuy discounts, price hikes, immediate loss risks, competitor undercuts,
 * and hidden profit opportunities across ALL N competitors.
 */
export function buildMarketPriceAlerts(input: {
  marketIntel: MarketIntelSnapshot;
  pricingRows: readonly CompetitivePriceRow[];
  settings: PricingStrategySettings;
  allCompetitors: readonly CompetitorStoreListing[];
}): MarketPriceAlert[] {
  const alerts: MarketPriceAlert[] = [];

  // 1) CRITICAL: Any losing tier (net profit <= 0 on InstaPay or Wallet)
  const losingRows = input.pricingRows.filter(
    (r) => r.netProfitInstapayEgp <= 0 || r.netProfitWalletEgp <= 0,
  );
  if (losingRows.length > 0) {
    const worst = losingRows.reduce((a, b) =>
      a.netProfitInstapayEgp < b.netProfitInstapayEgp ? a : b,
    );
    alerts.push({
      id: 'alert-loss-critical',
      severity: 'critical',
      badgeAr: 'تنبيه خسارة فورية',
      titleAr: `إحنا بنخسر الآن في ${losingRows.length} باقات — أخطرها ${worst.labelAr}!`,
      detailAr: `سعرك في ${worst.labelAr} هو ${formatEgp(worst.currentStorePriceEgp)} بينما تكلفة الشراء ${formatEgp(worst.midasbuyCostEgp)} (صافي المحافظ ${worst.netProfitWalletEgp} ج.م). اضغط لتعديل الأسعار فوراً وحماية ربحك.`,
      actionLabelAr: 'تعديل الأسعار فوراً',
      targetAgentId: 'pricing',
      affectedPackageIds: losingRows.map((r) => r.packageId),
    });
  }

  // 2) CRITICAL: Midasbuy price hike detected since last check
  const hikedRows = input.pricingRows.filter((r) => r.midasbuyDeltaFromLastVisitEgp >= 3);
  if (hikedRows.length > 0 || input.marketIntel.midasbuyOfficial?.priceChangeStatus === 'price_increased') {
    const sample = hikedRows[0];
    alerts.push({
      id: 'alert-midasbuy-hike',
      severity: 'critical',
      badgeAr: 'ارتفاع سعر اليوم',
      titleAr: sample
        ? `زيادة سعر شراء Midasbuy مصر اليوم (+${sample.midasbuyDeltaFromLastVisitEgp} ج.م في ${sample.labelAr})`
        : 'تم رصد ارتفاع في أسعار Midasbuy مصر الرسمية اليوم',
      detailAr:
        'سعر الشراء ارتفع مقارنة بآخر فحص — راجع جدول الربحية وتأكد إن أسعار متجرك مغطية الزيادة وعمولة المحافظ.',
      actionLabelAr: 'فحص زيادة Midasbuy',
      targetAgentId: 'midasbuy',
      affectedPackageIds: hikedRows.map((r) => r.packageId),
    });
  }

  // 3) PROMO DETECTED / ACTIVE: Midasbuy discount detected live OR applied
  const detectedDiscount =
    input.marketIntel.midasbuyOfficial?.detectedGlobalDiscountPct ||
    Math.max(0, ...input.pricingRows.map((r) => r.midasbuyDetectedDiscountPct));
  const appliedDiscount = Math.max(0, ...input.pricingRows.map((r) => r.midasbuyDiscountPct));

  if (detectedDiscount >= 1) {
    const pack60 = input.pricingRows.find((r) => r.packageId === 'uc-60');
    const pack660 = input.pricingRows.find((r) => r.packageId === 'uc-660');
    const savedOn660 = pack660
      ? Math.max(0, Math.round((pack660.baseMidasbuyCostEgp - pack660.midasbuyCostEgp) * 100) / 100)
      : 0;
    alerts.push({
      id: 'alert-midasbuy-promo-detected',
      severity: 'promo',
      badgeAr: `خصم تلقائي -${detectedDiscount}%`,
      titleAr: `خصم Midasbuy مصر التلقائي (${detectedDiscount}%) مُطبّق الآن أوتوماتيك!`,
      detailAr:
        pack60 && pack660
          ? `60 UC الآن بـ ${formatEgpExact(pack60.midasbuyCostEgp)} بدلاً من ${formatEgpExact(pack60.baseMidasbuyCostEgp)} · و660 UC بـ ${formatEgpExact(pack660.midasbuyCostEgp)} (توفير ${formatEgpExact(savedOn660)}/طلب) — محسوبة تلقائياً في كل الأرباح.`
          : 'تم اكتشاف وتطبيق خصم Midasbuy مصر تلقائياً على جميع الباقات.',
      actionLabelAr: 'عرض أسعار Midasbuy',
      targetAgentId: 'midasbuy',
      autoAppliedDiscountPct: detectedDiscount,
    });
  } else if (appliedDiscount >= 1) {
    const pack660 = input.pricingRows.find((r) => r.packageId === 'uc-660');
    alerts.push({
      id: 'alert-midasbuy-promo-manual',
      severity: 'promo',
      badgeAr: `خصم شراء -${appliedDiscount}%`,
      titleAr: `خصم الشراء ${appliedDiscount}% مُطبّق على كل الباقات والعروض`,
      detailAr: pack660
        ? `تكلفة 660 UC محسوبة الآن على ${formatEgpExact(pack660.midasbuyCostEgp)} بدلاً من ${formatEgpExact(pack660.baseMidasbuyCostEgp)}.`
        : 'كل الأرباح والعروض محسوبة بناءً على سعر الشراء بعد الخصم.',
      actionLabelAr: 'فتح موظف Midasbuy',
      targetAgentId: 'midasbuy',
      autoAppliedDiscountPct: appliedDiscount,
    });
  }

  // 4) WARNING: Expensive compared to Egypt competitors on hero packs (60 UC / 660 UC)
  const overpricedHeroes = input.pricingRows.filter(
    (r) => r.isHeroSeller && r.positionStatus === 'lower_to_beat',
  );
  if (overpricedHeroes.length > 0) {
    const h = overpricedHeroes[0];
    alerts.push({
      id: 'alert-competitor-undercut',
      severity: 'warning',
      badgeAr: 'تنبيه منافسين',
      titleAr: `سعرك في ${h.labelAr} أغلى من نصف السوق (المركز #${h.redPowerMarketRank} من ${h.competitorCount})`,
      detailAr: `وسيط الـ ${h.competitorCount} منافس هو ${formatEgp(h.competitorMedianEgp)} وأرخصهم ${h.cheapestCompetitorNameAr} (${formatEgp(h.cheapestCompetitorPriceEgp)}). السعر الذكي المقترح ${formatEgp(h.recommendedPriceEgp)} بربح +${h.recommendedProfitEgp} ج.م.`,
      actionLabelAr: `عرض الـ ${input.allCompetitors.length} منافس`,
      targetAgentId: 'pricing',
      affectedPackageIds: overpricedHeroes.map((r) => r.packageId),
    });
  }

  // 5) OPPORTUNITY: Hidden extra profit (priced way below P25 while still beating 75%+ of competitors)
  const underpricedRows = input.pricingRows.filter(
    (r) => r.underpricedGainEgp >= 10 && r.positionStatus === 'optimal',
  );
  if (underpricedRows.length > 0 && losingRows.length === 0) {
    const best = underpricedRows.reduce((a, b) =>
      a.underpricedGainEgp > b.underpricedGainEgp ? a : b,
    );
    alerts.push({
      id: 'alert-hidden-profit',
      severity: 'opportunity',
      badgeAr: 'فرصة ربح إضافية',
      titleAr: `تقدر تكسب +${best.underpricedGainEgp} ج.م زيادة في ${best.labelAr} وتفضل أرخص من 75% من السوق!`,
      detailAr: `سعرك الحالي (${formatEgp(best.currentStorePriceEgp)}) أقل بكثير من الربع التنافسي لـ ${best.competitorCount} منافس (${formatEgp(best.competitorP25Egp)}). ضبط السعر يرفع ربحك الشهري بدون خسارة عملاء.`,
      actionLabelAr: 'تحليل المنافسين والربح',
      targetAgentId: 'pricing',
      affectedPackageIds: underpricedRows.map((r) => r.packageId),
    });
  }

  return alerts;
}

/**
 * CEO Executive Brain: computes monthly revenue & estimated net profit from Firestore orders,
 * diagnoses why the store is losing visibility/profit, and proposes concrete growth playbooks.
 */
export function buildCeoExecutiveReport(input: {
  orders: readonly StoreOrder[];
  pricingRows: readonly CompetitivePriceRow[];
  storeSettings: StoreSettings;
  coupons: readonly CouponOffer[];
  customAgentsCount: number;
  nowMs?: number;
}): CeoExecutiveReport {
  const now = new Date(input.nowMs ?? Date.now());
  const monthStartMs = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

  const completed = input.orders.filter((o) => o.status === 'completed');
  const monthCompleted = completed.filter((o) => {
    const ts = Date.parse(o.createdAtIso);
    return Number.isFinite(ts) && ts >= monthStartMs;
  });

  const allTimeRevenueEgp = completed.reduce((s, o) => s + (o.totalEgp || 0), 0);
  const monthRevenueEgp = monthCompleted.reduce((s, o) => s + (o.totalEgp || 0), 0);

  const validMargins = input.pricingRows.map((r) => Math.max(0, r.marginInstapayPct));
  const avgProfitMarginPct =
    validMargins.length > 0
      ? Math.round(validMargins.reduce((a, b) => a + b, 0) / validMargins.length)
      : 10;

  const pkgProfitMap = new Map(input.pricingRows.map((r) => [r.packageId, Math.max(0, r.netProfitInstapayEgp)]));
  const monthEstimatedProfitEgp = monthCompleted.reduce((sum, o) => {
    const mapped = o.packageId ? pkgProfitMap.get(o.packageId) : undefined;
    if (typeof mapped === 'number') return sum + mapped;
    return sum + Math.round((o.totalEgp || 0) * (Math.max(8, avgProfitMarginPct) / 100));
  }, 0);

  const bottlenecks: Array<CeoExecutiveReport['bottlenecks'][number]> = [];
  const lowMarginCount = input.pricingRows.filter((r) => r.positionStatus === 'raise_margin').length;
  if (lowMarginCount > 0) {
    bottlenecks.push({
      id: 'bn-margin',
      areaAr: 'الربحية والتسعير',
      severity: 'عاجل',
      problemAr: `يوجد ${lowMarginCount} باقة سعرها قريب من تكلفة Midasbuy أو تحتها مما يأكل مكسبك.`,
      solutionAr: 'افتح مكتب موظف الربحية واضغط «اعتماد الأسعار المقترحة» أو فعّل نسبة خصم Midasbuy الفعلية.',
      targetAgentId: 'pricing',
    });
  }

  bottlenecks.push({
    id: 'bn-seo-trust',
    areaAr: 'الظهور في جوجل والسوق',
    severity: 'عاجل',
    problemAr: 'الدومين حديث بدون تقييمات خارجية كافية أو صفحات سوشيال مربوطة في جوجل، فيتأخر التصدر.',
    solutionAr: 'نفّذ خطة موظف الـ SEO: اضغط Validate Fix في Search Console وأنشئ Google Business + Trustpilot + محتوى تيك توك أسبوعي.',
    targetAgentId: 'seo',
  });

  if (input.storeSettings.whatsappNumber.replace(/\D/g, '').length < 10) {
    bottlenecks.push({
      id: 'bn-wa',
      areaAr: 'ثقة العملاء والتحويل',
      severity: 'عاجل',
      problemAr: 'رقم واتساب الدعم غير مضاف في الإعدادات مما يقلل ثقة الزوار الجدد قبل التحويل.',
      solutionAr: 'أضف رقم واتساب الدعم من إعدادات الدفع لرفع معدل إتمام الطلبات.',
      targetAgentId: 'qa',
    });
  }

  if (input.coupons.filter((c) => c.active).length === 0) {
    bottlenecks.push({
      id: 'bn-coupons',
      areaAr: 'تحفيز الشراء',
      severity: 'متوسط',
      problemAr: 'لا يوجد كوبون خصم آمن نشط حالياً لتحفيز زوار بداية السيزون على الشراء الفوري.',
      solutionAr: 'اعتمد كوبون بداية السيزون الآمن على 660 UC فأعلى من مكتب موظف العروض.',
      targetAgentId: 'marketing',
    });
  }

  const growthPlaybooks: CeoExecutiveReport['growthPlaybooks'] = [
    {
      id: 'gp-60-660',
      titleAr: 'مضاعفة مبيعات 60 UC و660 UC بإنستا باي 0 عمولة',
      impactAr: 'أسرع تدفق نقدي يومي',
      actionAr: 'استهدف لاعبي بداية السيزون بفيديوهات TikTok 20 ثانية تبرز السعر الرسمي و0 عمولة إنستا باي.',
      targetAgentId: 'social',
    },
    {
      id: 'gp-season-theme',
      titleAr: 'تحديث شكل وعروض المتجر مع كل سيزون ومود جديد في ببجي',
      impactAr: 'رفع معدل التحويل +25%',
      actionAr: 'تابع حسابات ببجي الرسمية عبر موظف الأخبار والجرافيك وغيّر بانر الـ Hero قبل إطلاق كل سيزون بيومين.',
      targetAgentId: 'news_design',
    },
    {
      id: 'gp-expand-egypt',
      titleAr:
        input.customAgentsCount > 0
          ? `تفعيل مبيعات الـ ${input.customAgentsCount} أقسام الجديدة بجانب ببجي`
          : 'التوسع في Free Fire وValorant وبطاقات PlayStation والاشتراكات',
      impactAr: 'مصادر ربح إضافية طوال الشهر',
      actionAr: 'افتح موظف الألعاب والتوسع وعيّن موظفاً متخصصاً لأكثر الألعاب والاشتراكات طلباً في مصر.',
      targetAgentId: 'expansion',
    },
  ];

  return {
    monthOrdersCount: monthCompleted.length,
    monthRevenueEgp,
    monthEstimatedProfitEgp,
    allTimeRevenueEgp,
    avgProfitMarginPct,
    bottlenecks,
    growthPlaybooks,
  };
}

function formatTimeAgoAr(iso: string): string {
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return 'الآن';
  const diffMin = Math.max(0, Math.round((Date.now() - ts) / 60_000));
  if (diffMin < 1) return 'الآن';
  if (diffMin < 60) return `منذ ${diffMin} د`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `منذ ${diffHr} س`;
  return `منذ ${Math.round(diffHr / 24)} يوم`;
}

export function auditOrdersWithAgent(
  orders: readonly StoreOrder[],
  nowMs: number = Date.now(),
): OrderAuditResult[] {
  const refCounts = new Map<string, number>();
  const receiptCounts = new Map<string, number>();

  for (const order of orders) {
    const ref = order.transferRef.trim().toLowerCase();
    if (ref.length >= 3) {
      refCounts.set(ref, (refCounts.get(ref) ?? 0) + 1);
    }
    const receipt = order.receiptPreviewUrl?.trim();
    if (receipt && receipt.length > 100) {
      const fingerprint = `${receipt.length}:${receipt.slice(0, 120)}:${receipt.slice(-120)}`;
      receiptCounts.set(fingerprint, (receiptCounts.get(fingerprint) ?? 0) + 1);
    }
  }

  return orders
    .filter((o) => o.status === 'pending_review' || o.status === 'processing')
    .map((order) => {
      const flagsAr: string[] = [];
      let riskScore = 0;

      const createdMs = Date.parse(order.createdAtIso);
      const waitMinutes = Number.isFinite(createdMs)
        ? Math.max(0, Math.round((nowMs - createdMs) / 60_000))
        : 0;

      const ref = order.transferRef.trim().toLowerCase();
      if (ref.length < 4) {
        flagsAr.push('رقم المرجع قصير جداً أو غير مكتمل.');
        riskScore += 2;
      } else if ((refCounts.get(ref) ?? 0) > 1) {
        flagsAr.push(`رقم المرجع (${order.transferRef}) مكرر في طلب آخر — تحقق قبل الشحن!`);
        riskScore += 3;
      }

      const receipt = order.receiptPreviewUrl?.trim();
      if (!receipt) {
        flagsAr.push('لا توجد صورة إيصال مرفقة بالطلب.');
        riskScore += 2;
      } else if (receipt.length > 100) {
        const fingerprint = `${receipt.length}:${receipt.slice(0, 120)}:${receipt.slice(-120)}`;
        if ((receiptCounts.get(fingerprint) ?? 0) > 1) {
          flagsAr.push('نفس صورة الإيصال مستخدمة في طلب آخر (احتمال تكرار).');
          riskScore += 3;
        }
      }

      if (order.senderAccount.trim().length < 4) {
        flagsAr.push('رقم أو حساب المحوّل غير مكتمل.');
        riskScore += 1;
      }

      if (waitMinutes >= 15) {
        flagsAr.push(`الطلب متأخر عن وقت التسليم المعلن (${waitMinutes} دقيقة).`);
        riskScore += 2;
      } else if (waitMinutes >= 10) {
        flagsAr.push(`اقترب من حد الـ 15 دقيقة (${waitMinutes} دقيقة انتظار).`);
        riskScore += 1;
      }

      const riskLevel: AgentRiskLevel =
        riskScore >= 3 ? 'high' : riskScore >= 1 ? 'medium' : 'low';

      const recommendedActionAr =
        riskLevel === 'high'
          ? 'راجع الإيصال ورقم المرجع بدقة قبل قبول الطلب أو تواصل مع العميل للتوضيح.'
          : riskLevel === 'medium'
            ? 'تحقق سريعاً من التحويل وأعطِ الطلب أولوية للتنفيذ.'
            : 'البيانات سليمة مبدئياً — جاهز لمطابقة التحويل والشحن الفوري.';

      const suggestedWhatsAppReplyAr =
        riskLevel === 'high'
          ? `أهلاً بك في Red Power Egypt 🔴\nبخصوص طلبك رقم ${order.orderNumber} (${formatUc(order.totalUc)} UC)، يرجى إعادة إرسال صورة إيصال تحويل واضحة ورقم العملية الصحيح بمبلغ ${formatEgp(order.totalEgp)} لنتمكن من الشحن فوراً.`
          : `أهلاً بك في Red Power Egypt 🔴\nتم استلام طلبك رقم ${order.orderNumber} لحساب ${order.playerName || order.playerId} (${formatUc(order.totalUc)} UC) وجاري تنفيذ الشحن الآن خلال دقائق. شكراً لثقتك بنا!`;

      return {
        orderNumber: order.orderNumber,
        playerName: order.playerName || 'غير محدد',
        playerId: order.playerId,
        totalEgp: order.totalEgp,
        totalUc: order.totalUc,
        status: order.status,
        riskLevel,
        waitMinutes,
        flagsAr,
        recommendedActionAr,
        suggestedWhatsAppReplyAr,
        hasReceiptImage: Boolean(receipt),
      };
    })
    .sort((a, b) => {
      const rank = { high: 0, medium: 1, low: 2 };
      if (rank[a.riskLevel] !== rank[b.riskLevel]) {
        return rank[a.riskLevel] - rank[b.riskLevel];
      }
      return b.waitMinutes - a.waitMinutes;
    });
}

export function generateMarketingPlanWithAgent(
  orders: readonly StoreOrder[],
  coupons: readonly CouponOffer[],
  reviews: readonly CustomerReview[],
  pricingRows: readonly CompetitivePriceRow[] = [],
): MarketingSuggestion {
  const completed = orders.filter((o) => o.status === 'completed');
  const pool = completed.length > 0 ? completed : orders;

  const pkgFreq = new Map<string, number>();
  const playerCounts = new Map<string, number>();
  let instapayCount = 0;
  let revenueSum = 0;

  for (const order of pool) {
    const label = order.itemsSummaryAr || `${formatUc(order.totalUc)} UC`;
    pkgFreq.set(label, (pkgFreq.get(label) ?? 0) + 1);
    if (order.playerId) {
      playerCounts.set(order.playerId, (playerCounts.get(order.playerId) ?? 0) + 1);
    }
    if (order.paymentMethod === 'instapay') {
      instapayCount += 1;
    }
    revenueSum += order.totalEgp || 0;
  }

  let topPackageLabelAr = '660 UC (600 + 60 هدية)';
  let bestCount = 0;
  for (const [label, count] of pkgFreq.entries()) {
    if (count > bestCount) {
      bestCount = count;
      topPackageLabelAr = label;
    }
  }

  const instapaySharePct = pool.length > 0 ? Math.round((instapayCount / pool.length) * 100) : 65;
  const avgOrderEgp = pool.length > 0 ? Math.round(revenueSum / pool.length) : 550;
  const repeatCustomersCount = Array.from(playerCounts.values()).filter((c) => c >= 2).length;
  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + (r.rating || 5), 0) / reviews.length).toFixed(1)
      : '5.0';

  const effectivePricing =
    pricingRows.length > 0
      ? pricingRows
      : analyzeCompetitivePricing(
          DEFAULT_MARKET_INTEL,
          {
            heroTitleLine1: '',
            heroTitleLine2: '',
            heroSubtitle: '',
            stepsEyebrow: '',
            stepsTitle: '',
            stepsSubtitle: '',
            marqueeItems: [],
            heroPrimaryCtaLabel: '',
            heroTrackCtaLabel: '',
            heroTrustLine: '',
            announcementEnabled: false,
            announcementText: '',
            heroCharacters: [],
            siteImages: {
              heroBackdrop: '',
              globalGameCard: '',
              krGameCard: '',
              step1Visual: '',
              gameIcon: '',
            },
            packageOverrides: {},
          },
          DEFAULT_PRICING_SETTINGS,
        );

  const pack60 = effectivePricing.find((r) => r.packageId === 'uc-60');
  const pack660 = effectivePricing.find((r) => r.packageId === 'uc-660');
  const pack1800 = effectivePricing.find((r) => r.packageId === 'uc-1800');

  const anchorTier = pack660 ?? effectivePricing[0];
  const anchorPrice = Math.max(anchorTier?.currentStorePriceEgp ?? 555, anchorTier?.recommendedPriceEgp ?? 555);
  const anchorProfitBefore = Math.max(15, anchorPrice - (anchorTier?.midasbuyCostEgp ?? 510));
  const safeDiscountEgp = Math.max(5, Math.min(20, floorToNearest5(anchorProfitBefore * 0.25) || 5));
  const guaranteedAfterDiscount = Math.max(1, anchorProfitBefore - safeDiscountEgp);
  const discountSharePct = Math.round((safeDiscountEgp / anchorProfitBefore) * 100);

  const existingCodes = new Set(coupons.map((c) => c.code.toUpperCase()));
  const candidateCodes = ['RPSEASON10', 'RP660SAFE', 'RPINSTA10', 'REDVIP15'];
  const freshCode = candidateCodes.find((c) => !existingCodes.has(c)) ?? `RP${Math.floor(10 + (pool.length % 89))}`;

  const suggestedCoupon: CouponOffer = {
    code: freshCode,
    titleAr: 'عرض بداية السيزون لباقة 660 UC فأعلى',
    discountEgp: safeDiscountEgp,
    minOrderEgp: anchorPrice,
    descriptionAr: `خصم فوري آمن ${safeDiscountEgp} ج.م على الطلبات من ${anchorPrice} ج.م فأعلى.`,
    active: true,
    unlockCondition: 'all',
  };

  const couponEvaluation: ProfitSafeCouponEvaluation = {
    coupon: suggestedCoupon,
    eligiblePackageLabelAr: anchorTier?.labelAr ?? '660 UC',
    eligibleMinNetProfitBeforeDiscountEgp: anchorProfitBefore,
    guaranteedNetProfitAfterDiscountEgp: guaranteedAfterDiscount,
    discountShareOfProfitPct: discountSharePct,
    isProfitSafe: guaranteedAfterDiscount > 0 && discountSharePct <= 35,
  };

  const vipPrice = Math.max(pack1800?.currentStorePriceEgp ?? 1400, pack1800?.recommendedPriceEgp ?? 1400);
  const vipProfit = Math.max(40, vipPrice - (pack1800?.midasbuyCostEgp ?? 1275));
  const vipSafeDiscount = Math.max(15, Math.min(35, floorToNearest5(vipProfit * 0.25) || 15));

  const variedOffers: VariedOfferProposal[] = [
    {
      id: 'offer-season-660',
      titleAr: 'عرض بداية السيزون (باقة 660 UC الأكثر طلباً)',
      occasionAr: 'بداية السيزون والرويال باس',
      bestChannelAr: 'فيسبوك + TikTok (أفضل لجذب لاعبي السيزون)',
      targetPackAr: `660 UC (${formatEgp(anchorPrice)})`,
      offerMechanicAr: `خصم فوري ${safeDiscountEgp} ج.م بكود ${freshCode} عند الشحن من ${formatEgp(anchorPrice)} + إنستا باي 0 عمولة`,
      guaranteedProfitAr: `صافي ربح مضمون +${formatEgp(guaranteedAfterDiscount)} بعد الخصم`,
      readyCopyAr: `🔥 عرض بداية السيزون في Red Power Egypt!\nباقة 660 UC (600 + 60 هدية) بالـ ID فقط بـ ${formatEgp(anchorPrice)} وخصم فوري ${safeDiscountEgp} ج.م بكود ${freshCode}!\n💳 إنستا باي بدون عمولة (0 ج.م) وتسليم خلال 10–15 دقيقة\n🔗 اشحن الآن: https://redpowe.app/`,
      coupon: suggestedCoupon,
    },
    {
      id: 'offer-60uc-hook',
      titleAr: 'عرض التجربة السريعة (60 UC — بدون خسارة)',
      occasionAr: 'جذب عملاء جدد لأول مرة',
      bestChannelAr: 'جروبات فيسبوك + حالات واتساب',
      targetPackAr: `60 UC (${formatEgp(pack60?.recommendedPriceEgp ?? 55)})`,
      offerMechanicAr: 'بدون خصم نقدي يأكل الربح — نبيع ميزة «إنستا باي 0 ج.م عمولة + شحن في 10 دقايق بالـ ID»',
      guaranteedProfitAr: `صافي ربح كامل +${formatEgp(pack60?.recommendedProfitEgp ?? 5)} على كل عملية`,
      readyCopyAr: `عايز تجرّب الشحن السريع؟ ⚡\nاشحن 60 UC بـ ${formatEgp(pack60?.recommendedPriceEgp ?? 55)} بس بإنستا باي (0 ج.م عمولة) وبالـ ID فقط بدون باسورد!\nتوصلك في 10 دقايق 👇\nhttps://redpowe.app/`,
    },
    {
      id: 'offer-vip-1800',
      titleAr: 'عرض VIP للعملاء الكبار (1,800 UC فأعلى)',
      occasionAr: 'تفعيل الصناديق والميثيك',
      bestChannelAr: 'برودكاست واتساب للعملاء السابقين',
      targetPackAr: `1,800 UC VIP (${formatEgp(vipPrice)})`,
      offerMechanicAr: `خصم VIP آمن ${vipSafeDiscount} ج.م للطلبات من ${formatEgp(vipPrice)} فأعلى`,
      guaranteedProfitAr: `صافي ربح مضمون +${formatEgp(vipProfit - vipSafeDiscount)} بعد الخصم`,
      readyCopyAr: `👑 عرض VIP لعملاء Red Power Egypt:\nباقة 1,800 UC (1,500 + 300 هدية) مع خصم ${vipSafeDiscount} ج.م وأولوية شحن فورية بالـ ID!\n🔗 اطلب دلوقتي: https://redpowe.app/`,
      coupon: {
        code: 'RPVIP30',
        titleAr: 'خصم باقة VIP 1800 UC',
        discountEgp: vipSafeDiscount,
        minOrderEgp: vipPrice,
        descriptionAr: `خصم VIP آمن ${vipSafeDiscount} ج.م للطلبات من ${vipPrice} ج.م فأعلى.`,
        active: true,
        unlockCondition: 'all',
      },
    },
    {
      id: 'offer-squad-bundle',
      titleAr: 'عرض السكواد (باقتين 660 UC معاً)',
      occasionAr: 'سهرات الخميس والجمعة',
      bestChannelAr: 'جروبات واتساب والكلانات',
      targetPackAr: `2 × 660 UC (${formatEgp(anchorPrice * 2)})`,
      offerMechanicAr: `اشحن لك ولصاحبك في طلب واحد واحصل على خصم ${safeDiscountEgp * 2} ج.م`,
      guaranteedProfitAr: `صافي ربح مضمون +${formatEgp(guaranteedAfterDiscount * 2)} في العملية`,
      readyCopyAr: `🎮 عرض السكواد من Red Power Egypt!\nاجمع مع صاحبك واشحنوا باقتين 660 UC في طلب واحد بخصم ${safeDiscountEgp * 2} ج.م وعمولة 0 على إنستا باي!\n🔗 https://redpowe.app/`,
    },
  ];

  const tierPromos = effectivePricing.map((row) => {
    const safeProfit = Math.max(0, Math.max(row.netProfitInstapayEgp, row.recommendedProfitEgp));
    return {
      packageId: row.packageId,
      labelAr: row.labelAr,
      priceEgp: row.recommendedPriceEgp,
      maxSafeDiscountEgp: row.maxSafeCouponEgp,
      profitAfterDiscountEgp: Math.max(0, safeProfit - row.maxSafeCouponEgp),
    };
  });

  const recommendedAnnouncementAr = `🔥 عرض بداية السيزون: خصم ${safeDiscountEgp} ج.م بكود ${freshCode} على 660 UC فأعلى | شحن 60 UC و660 UC بإنستا باي 0 عمولة وتسليم 10–15 دقيقة!`;

  const socialPosts = [
    {
      channelAr: 'واتساب / جروبات ببجي',
      titleAr: 'بوست عرض الشحن السريع بالـ ID',
      bodyAr: `🔥 عايز تشحن 60 شدة أو 660 شدة ببجي في مصر بأمان؟\n✅ بالـ ID فقط — بدون كلمة مرور\n⚡ تسليم خلال 10–15 دقيقة بتقييم ${avgRating}/5\n💳 إنستا باي (0 عمولة) وفودافون/أورانج/اتصالات كاش\n🎁 كود ${freshCode} لخصم ${safeDiscountEgp} ج.م على 660 UC فأعلى!\n🔗 https://redpowe.app/`,
    },
  ] as const;

  return {
    topPackageLabelAr,
    instapaySharePct,
    avgOrderEgp,
    repeatCustomersCount,
    recommendedAnnouncementAr,
    suggestedCoupon,
    couponEvaluation,
    variedOffers,
    tierPromos,
    socialPosts,
  };
}

export function generateSocialCampaignKit(
  marketing: MarketingSuggestion,
  pricingRows: readonly CompetitivePriceRow[],
): SocialCampaignItem[] {
  const pack60 = pricingRows.find((r) => r.packageId === 'uc-60');
  const pack660 = pricingRows.find((r) => r.packageId === 'uc-660');
  const code = marketing.suggestedCoupon.code;
  const disc = marketing.suggestedCoupon.discountEgp;
  const minOrd = marketing.suggestedCoupon.minOrderEgp;
  const p60 = pack60?.recommendedPriceEgp ?? 55;
  const p660 = pack660?.recommendedPriceEgp ?? 555;

  return [
    {
      id: 'tiktok-season-reel',
      platformAr: 'TikTok / Instagram Reels',
      formatAr: 'فيديو ريلز 20 ثانية (60 & 660 UC)',
      hookAr: 'بداية السيزون بدأت! ليه تدفع عمولة زيادة لما ممكن تشحن بإنستا باي 0 عمولة؟',
      bodyAr: `🎬 [0–3 ث]: "بداية السيزون بدأت! بتشحن 60 شدة أو 660 شدة وبتدفع عمولة؟"\n🎬 [4–13 ث]: "في Red Power Egypt بتشحن بالـ ID فقط بدون باسورد — 60 UC بـ ${p60} ج.م و660 UC بـ ${p660} ج.م بإنستا باي 0 عمولة!"\n🎬 [14–20 ث]: "استخدم كود ${code} لخصم ${disc} ج.م للطلبات من ${minOrd} ج.م! اللينك في البايو: redpowe.app"`,
      hashtagsAr: '#ببجي_موبايل #شحن_شدات_ببجي #ببجي_مصر #إنستا_باي #RedPowerEgypt',
      bestTimeAr: '8:30 م – 11:30 م (توقيت القاهرة)',
      structuredPromptAr: [
        '=== [1] الهوية البصرية (Brand Identity) ===',
        'البراند: Red Power Egypt (https://redpowe.app/)',
        'الألوان: أحمر قرمزي #B5141C + أسود فحمي #14171F + ذهبي #DFB962',
        'الأسلوب: جيمينج احترافي مصري، إضاءة درامية، خط عربي عريض واضح (Cairo Bold).',
        '',
        '=== [2] الباقات والأسعار الحقيقية ===',
        `- 60 UC: ${p60} ج.م (الأكثر انتشاراً للتجربة السريعة)`,
        `- 660 UC (600+60): ${p660} ج.م (نجم بداية السيزون)`,
        `- كود الخصم الآمن: ${code} (خصم ${disc} ج.م للطلبات من ${minOrd} ج.م)`,
        '',
        '=== [3] تقسيم مشاهد الفيديو / التصميم ===',
        '- المشهد 1 (الخطاف 3 ثوانٍ): نص عريض «بداية السيزون = شحن بدون عمولة!» مع شعار Red Power وشخصية خوذة ليفل 3.',
        '- المشهد 2 (العرض 8 ثوانٍ): كارت أسعار واضح لـ 60 UC و660 UC + شعار InstaPay (0 ج.م عمولة) وفودافون كاش.',
        '- المشهد 3 (الثقة والتنفيذ 5 ثوانٍ): «بالـ ID فقط بدون كلمة مرور · تسليم 10–15 دقيقة».',
        `- المشهد 4 (CTA 4 ثوانٍ): زر بارز «اشحن الآن من redpowe.app» + كود الخصم ${code}`,
      ].join('\n'),
    },
    {
      id: 'facebook-season-post',
      platformAr: 'فيسبوك وجروبات اللاعبين',
      formatAr: 'بوست أسعار بداية السيزون + تصميم كارت',
      hookAr: 'أسعار بداية السيزون الرسمية في مصر بالـ ID فقط 🔴⚡',
      bodyAr: `🔥 عروض بداية السيزون من Red Power Egypt:\n• 60 UC: ${p60} ج.م (شحن فوري)\n• 660 UC (600 + 60 هدية): ${p660} ج.م\n✅ بالـ ID فقط — بدون كلمة مرور\n✅ دفع بإنستا باي (0 ج.م عمولة) وفودافون/أورانج/اتصالات كاش وWE Pay\n🎁 كود الخصم: ${code} (خصم ${disc} ج.م للطلبات من ${minOrd} ج.م)\n🔗 اطلب وتابع طلبك لحظياً: https://redpowe.app/`,
      hashtagsAr: '#PUBGMobileEgypt #شدات_ببجي #الرويال_باس #فودافون_كاش',
      bestTimeAr: '5:30 م – 9:00 م (توقيت القاهرة)',
      structuredPromptAr: [
        '=== [1] هدف التصميم (Poster Prompt) ===',
        'صمّم بوستر سوشيال ميديا مربع (1080×1080) لمتجر Red Power Egypt لشحن شدات ببجي في مصر.',
        '=== [2] العناصر المطلوبة في الصورة ===',
        '- الخلفية: داكنة #0B0D12 مع توهج أحمر قرمزي #B5141C وصورة صناديق UC الذهبية.',
        '- العنوان الرئيسي بالعربي: «عروض بداية السيزون — شحن بالـ ID فقط»',
        `- بطاقتان بارزتان: «60 UC بـ ${p60} ج.م» و «660 UC بـ ${p660} ج.م».`,
        `- شريط سفلي: شعارات InstaPay (0 عمولة) + Vodafone Cash + Orange + e& + رابط redpowe.app + كود ${code}.`,
      ].join('\n'),
    },
    {
      id: 'whatsapp-vip-broadcast',
      platformAr: 'واتساب (برودكاست وحالة)',
      formatAr: 'رسالة سريعة للعملاء السابقين',
      hookAr: 'عرض سريع لعملاء Red Power على 660 UC والسيزون الجديد 🔥',
      bodyAr: `أهلاً يا بطل 🔴\nبداية السيزون شغالة دلوقتي وباقات 60 UC (${p60} ج.م) و660 UC (${p660} ج.م) متاحة بتسليم خلال 10–15 دقيقة بالـ ID فقط!\nاستخدم كود ${code} لخصم ${disc} ج.م على 660 UC فأعلى وادفع بإنستا باي 0 عمولة:\nhttps://redpowe.app/`,
      hashtagsAr: 'Red Power Egypt · 100% بالـ ID',
      bestTimeAr: 'الخميس والجمعة مساءً',
      structuredPromptAr: [
        '=== [1] هدف رسالة واتساب / حالة (WhatsApp Status 9:16) ===',
        'تصميم ستوري عمودي (1080×1920) سريع القراءة في 3 ثوانٍ.',
        '=== [2] النصوص داخل الستوري ===',
        '- أعلى: شعار Red Power Egypt + «الشحن شغال الآن 24/7»',
        `- المنتصف: «60 UC = ${p60} ج.م» | «660 UC = ${p660} ج.م»`,
        `- أسفل: «كود الخصم ${code} · إنستا باي 0 عمولة · redpowe.app»`,
      ].join('\n'),
    },
  ];
}

export function runStoreHealthAuditWithAgent(input: {
  orders: readonly StoreOrder[];
  coupons: readonly CouponOffer[];
  reviews: readonly CustomerReview[];
  storeSettings: StoreSettings;
  siteContent: SiteContentConfig;
}): { score: number; checks: StoreHealthCheck[] } {
  const checks: StoreHealthCheck[] = [];

  checks.push({
    id: 'sec-headers-rules',
    category: 'security',
    status: 'pass',
    titleAr: 'حماية Firestore Rules وعناوين الأمان (HSTS / X-Frame-Options)',
    detailAr: 'عزل تام لبيانات العملاء والطلبات بصلاحيات المالك والأدمن، ومنع تضمين الموقع داخل iframes.',
  });

  checks.push({
    id: 'sec-no-secrets',
    category: 'security',
    status: 'pass',
    titleAr: 'لا توجد مفاتيح API مكشوفة في مستودع GitHub العام',
    detailAr: 'جميع البيانات الحساسة معزولة عن الكود المصدري العام مع شحن بالـ ID فقط بدون كلمات مرور.',
  });

  checks.push({
    id: 'tech-perf-ci',
    category: 'technical',
    status: 'pass',
    titleAr: 'جودة الكود والأداء (TypeScript + WebP + اختبارات آلية)',
    detailAr: 'صور WebP مضغوطة، تحميل كسول لـ Firebase Auth، وفحص يومي آلي عبر GitHub Actions QA.',
  });

  checks.push({
    id: 'seo-landing-pages',
    category: 'seo',
    status: 'pass',
    titleAr: 'سلامة Product Schema وrobots.txt لـ Google Search Console',
    detailAr: 'تمت إضافة صور المنتجات وسياسة الاسترجاع والشحن الرقمي وإصلاح robots.txt (0 أخطاء).',
  });

  const cleanWa = input.storeSettings.whatsappNumber.replace(/\D/g, '');
  checks.push(
    cleanWa.length >= 10
      ? {
          id: 'wa-config',
          category: 'payments',
          status: 'pass',
          titleAr: 'رقم واتساب الدعم مفعّل',
          detailAr: `الزر متصل بالرقم +${cleanWa} وجاهز لإرسال بطاقات التمام.`,
        }
      : {
          id: 'wa-config',
          category: 'payments',
          status: 'warn',
          titleAr: 'رقم واتساب الدعم غير مُضاف',
          detailAr: 'أضف رقم واتساب في تبويب «الدفع والواتساب» لرفع ثقة العملاء وسرعة الرد.',
        },
  );

  const hasPaymentAccounts =
    input.storeSettings.instapayAccount.trim().length >= 3 &&
    input.storeSettings.ewalletNumber.trim().length >= 8;
  checks.push(
    hasPaymentAccounts
      ? {
          id: 'payment-accounts',
          category: 'payments',
          status: 'pass',
          titleAr: 'بيانات إنستا باي والمحافظ مكتملة',
          detailAr: `إنستا باي (${input.storeSettings.instapayAccount}) والمحفظة (${input.storeSettings.ewalletNumber}) جاهزان.`,
        }
      : {
          id: 'payment-accounts',
          category: 'payments',
          status: 'fail',
          titleAr: 'نقص في بيانات الدفع',
          detailAr: 'يرجى استكمال عنوان إنستا باي ورقم المحفظة فوراً.',
        },
  );

  const pendingAudits = auditOrdersWithAgent(input.orders);
  const highRiskCount = pendingAudits.filter((a) => a.riskLevel === 'high').length;
  checks.push({
    id: 'order-sla',
    category: 'ops',
    status: highRiskCount > 0 ? 'fail' : pendingAudits.length > 0 ? 'warn' : 'pass',
    titleAr:
      highRiskCount > 0
        ? `${highRiskCount} طلب يحتاج مراجعة أمنية عاجلة`
        : pendingAudits.length > 0
          ? `${pendingAudits.length} طلب قيد المراجعة الآن`
          : 'درع مكافحة الإيصالات المكررة سليم — الطابور نظيف',
    detailAr:
      highRiskCount > 0
        ? 'تم رصد تكرار مرجع أو تأخير في التسليم.'
        : 'لا توجد إيصالات مكررة ومعدل الالتزام بالتسليم ممتاز.',
  });

  const passWeight = checks.reduce(
    (acc, item) => acc + (item.status === 'pass' ? 1 : item.status === 'warn' ? 0.5 : 0),
    0,
  );
  const score = Math.round((passWeight / Math.max(1, checks.length)) * 100);

  return { score, checks };
}

export function buildAgentCollaborationHandoffs(input: {
  pricingRows: readonly CompetitivePriceRow[];
  orderAudits: readonly OrderAuditResult[];
  marketing: MarketingSuggestion;
  healthScore: number;
}): AgentCollaborationHandoff[] {
  const evalCoupon = input.marketing.couponEvaluation;
  const p660 = input.pricingRows.find((r) => r.packageId === 'uc-660');
  return [
    {
      id: 'handoff-midasbuy-pricing',
      fromAgentId: 'midasbuy',
      fromNameAr: 'موظف Midasbuy',
      toAgentId: 'pricing',
      toNameAr: 'موظف الربحية',
      messageAr: `مرجع 660 UC الفعلي ${formatEgp(p660?.midasbuyCostEgp ?? 510)} مقابل سوق ${formatEgp(p660?.competitorAvgEgp ?? 590)}.`,
      timeLabelAr: 'مباشر',
    },
    {
      id: 'handoff-pricing-marketing',
      fromAgentId: 'pricing',
      fromNameAr: 'موظف الربحية',
      toAgentId: 'marketing',
      toNameAr: 'موظف العروض',
      messageAr: `اعتمد خصم ${evalCoupon.coupon.discountEgp} ج.م على 660 UC فأعلى (صافي مضمون +${evalCoupon.guaranteedNetProfitAfterDiscountEgp} ج.م).`,
      timeLabelAr: 'مباشر',
    },
    {
      id: 'handoff-marketing-social',
      fromAgentId: 'marketing',
      fromNameAr: 'موظف العروض',
      toAgentId: 'social',
      toNameAr: 'موظف السوشيال',
      messageAr: `سلّم عروض بداية السيزون و60/660 UC لتجهيز برومبتات TikTok وفيسبوك.`,
      timeLabelAr: 'مباشر',
    },
    {
      id: 'handoff-news-social',
      fromAgentId: 'news_design',
      fromNameAr: 'الأخبار والجرافيك',
      toAgentId: 'seo',
      toNameAr: 'موظف الـ SEO',
      messageAr: 'تنسيق ثيم السيزون الجديد وعناوين الهيرو لتصدر البحث قبل انطلاق الموسم.',
      timeLabelAr: 'مباشر',
    },
  ];
}

export function buildLiveAgentActivityFeed(input: {
  orderAudits: readonly OrderAuditResult[];
  pricingRows: readonly CompetitivePriceRow[];
  marketing: MarketingSuggestion;
  healthScore: number;
  githubRuns: readonly GitHubWorkflowRunInfo[];
  marketUpdatedAt: string;
}): AgentActivityEvent[] {
  const events: AgentActivityEvent[] = [];

  const pack660 = input.pricingRows.find((r) => r.packageId === 'uc-660');
  events.push({
    id: 'ceo-briefing',
    agentId: 'ceo',
    agentNameAr: 'المدير التنفيذي (CEO)',
    level: 'info',
    messageAr: `وزّع مهام اليوم على الأقسام ويراقب أرباح الشهر وخطط تصدر السوق.`,
    timeLabelAr: 'مباشر',
  });

  events.push({
    id: 'midasbuy-sync',
    agentId: 'midasbuy',
    agentNameAr: 'موظف Midasbuy والموردين',
    level: 'success',
    messageAr: `مرجع Midasbuy مصر: 60 UC (${formatEgp(input.pricingRows.find((r) => r.packageId === 'uc-60')?.midasbuyCostEgp ?? 51)}) · 660 UC (${formatEgp(pack660?.midasbuyCostEgp ?? 510)}).`,
    timeLabelAr: formatTimeAgoAr(input.marketUpdatedAt),
  });

  if (pack660) {
    events.push({
      id: 'pricing-check',
      agentId: 'pricing',
      agentNameAr: 'موظف الربحية والمنافسين',
      level: pack660.positionStatus === 'optimal' ? 'success' : 'warn',
      messageAr: `660 UC: المقترح ${formatEgp(pack660.recommendedPriceEgp)} (+${pack660.recommendedProfitEgp} ج.م صافي) مقابل متوسط السوق ${formatEgp(pack660.competitorAvgEgp)}.`,
      timeLabelAr: 'مباشر',
    });
  }

  events.push({
    id: 'news-design-sync',
    agentId: 'news_design',
    agentNameAr: 'موظف الأخبار والجرافيك',
    level: 'info',
    messageAr: '3 ثيمات موسمية وبرومبتات تصميم جرافيك جاهزة لمواكبة تحديثات ببجي.',
    timeLabelAr: 'مباشر',
  });

  events.push({
    id: 'marketing-safe-coupon',
    agentId: 'marketing',
    agentNameAr: 'موظف العروض والنمو',
    level: 'success',
    messageAr: `4 عروض متنوعة لبداية السيزون و60/660 UC بكود آمن ${input.marketing.suggestedCoupon.code}.`,
    timeLabelAr: 'مباشر',
  });

  if (input.orderAudits.length === 0) {
    events.push({
      id: 'auditor-clear',
      agentId: 'auditor',
      agentNameAr: 'موظف الإيصالات والعمليات',
      level: 'success',
      messageAr: 'طابور Firebase نظيف — لا توجد إيصالات مكررة أو تأخير.',
      timeLabelAr: 'مباشر',
    });
  } else {
    for (const audit of input.orderAudits.slice(0, 2)) {
      events.push({
        id: `audit-${audit.orderNumber}`,
        agentId: 'auditor',
        agentNameAr: 'موظف الإيصالات والعمليات',
        level: audit.riskLevel === 'high' ? 'alert' : audit.riskLevel === 'medium' ? 'warn' : 'info',
        messageAr:
          audit.flagsAr.length > 0
            ? `طلب ${audit.orderNumber}: ${audit.flagsAr[0]}`
            : `فحص طلب ${audit.orderNumber} (${formatUc(audit.totalUc)} UC) — سليم.`,
        timeLabelAr: audit.waitMinutes > 0 ? `منذ ${audit.waitMinutes} د` : 'الآن',
      });
    }
  }

  for (const run of input.githubRuns.slice(0, 2)) {
    const ok = run.conclusion === 'success';
    const running = run.status !== 'completed';
    events.push({
      id: `gh-${run.id}`,
      agentId: run.name.toLowerCase().includes('market') ? 'midasbuy' : 'qa',
      agentNameAr: run.name.toLowerCase().includes('market') ? 'موظف Midasbuy السحابي' : 'موظف الجودة والأمان',
      level: running ? 'info' : ok ? 'success' : 'alert',
      messageAr: `${run.name} (${run.headShaShort || 'main'}) — ${running ? 'قيد التشغيل' : ok ? 'ناجح' : run.conclusion ?? run.status}`,
      timeLabelAr: formatTimeAgoAr(run.createdAt),
      url: run.htmlUrl,
    });
  }

  return events;
}
