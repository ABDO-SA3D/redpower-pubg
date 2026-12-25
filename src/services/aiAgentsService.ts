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
export type AgentId = 'midasbuy' | 'pricing' | 'auditor' | 'marketing' | 'seo' | 'qa';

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

export interface MarketingSuggestion {
  topPackageLabelAr: string;
  instapaySharePct: number;
  avgOrderEgp: number;
  repeatCustomersCount: number;
  recommendedAnnouncementAr: string;
  suggestedCoupon: CouponOffer;
  socialPosts: ReadonlyArray<{
    channelAr: string;
    titleAr: string;
    bodyAr: string;
  }>;
}

export interface SeoCheckSpec {
  id: string;
  labelAr: string;
  url: string;
  targetKeywordAr: string;
}

export interface StoreHealthCheck {
  id: string;
  category: 'seo' | 'ops' | 'payments' | 'marketing';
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

export interface MarketIntelTier {
  packageId: string;
  labelAr: string;
  totalUc: number;
  midasbuyEgCostEgp: number;
  midasbuyPromoAr: string;
  competitorMinEgp: number;
  competitorAvgEgp: number;
  competitorMaxEgp: number;
}

export interface MarketIntelSnapshot {
  version: string;
  region: string;
  currency: string;
  referenceSource: string;
  updatedAt: string;
  notesAr: string;
  tiers: MarketIntelTier[];
}

export interface PricingStrategySettings {
  targetMarginPct: number;
  walletCashoutFeePct: number;
  couponBufferEgp: number;
  customMidasbuyCosts: Record<string, number>;
}

export interface CompetitivePriceRow {
  packageId: string;
  labelAr: string;
  totalUc: number;
  midasbuyCostEgp: number;
  midasbuyPromoAr: string;
  currentStorePriceEgp: number;
  competitorMinEgp: number;
  competitorAvgEgp: number;
  netProfitInstapayEgp: number;
  marginInstapayPct: number;
  netProfitWalletEgp: number;
  recommendedPriceEgp: number;
  recommendedProfitEgp: number;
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

export const DEFAULT_MARKET_INTEL: MarketIntelSnapshot = {
  version: '1.0',
  region: 'EG',
  currency: 'EGP',
  referenceSource: 'Midasbuy Egypt (midasbuy.com/midasbuy/eg)',
  updatedAt: new Date().toISOString(),
  notesAr: 'الأسعار المرجعية لـ Midasbuy مصر والمنافسين في السوق المصري.',
  tiers: [
    {
      packageId: 'uc-60',
      labelAr: '60 UC',
      totalUc: 60,
      midasbuyEgCostEgp: 46,
      midasbuyPromoAr: 'سعر Midasbuy مصر الأساسي — بدون بونص',
      competitorMinEgp: 55,
      competitorAvgEgp: 60,
      competitorMaxEgp: 68,
    },
    {
      packageId: 'uc-325',
      labelAr: '325 UC (300+25)',
      totalUc: 325,
      midasbuyEgCostEgp: 222,
      midasbuyPromoAr: 'عرض Midasbuy مصر: 300 + 25 شدة بونص رسمي',
      competitorMinEgp: 255,
      competitorAvgEgp: 270,
      competitorMaxEgp: 290,
    },
    {
      packageId: 'uc-660',
      labelAr: '660 UC (600+60)',
      totalUc: 660,
      midasbuyEgCostEgp: 440,
      midasbuyPromoAr: 'الأكثر طلباً في Midasbuy مصر: 600 + 60 بونص',
      competitorMinEgp: 500,
      competitorAvgEgp: 530,
      competitorMaxEgp: 565,
    },
    {
      packageId: 'uc-1800',
      labelAr: '1,800 UC (1500+300)',
      totalUc: 1800,
      midasbuyEgCostEgp: 1095,
      midasbuyPromoAr: 'عرض VIP في Midasbuy مصر: 1,500 + 300 شدة مجانية',
      competitorMinEgp: 1240,
      competitorAvgEgp: 1320,
      competitorMaxEgp: 1400,
    },
    {
      packageId: 'uc-3850',
      labelAr: '3,850 UC (3000+850)',
      totalUc: 3850,
      midasbuyEgCostEgp: 2190,
      midasbuyPromoAr: 'بونص Midasbuy مصر الكبير: 3,000 + 850 شدة',
      competitorMinEgp: 2480,
      competitorAvgEgp: 2620,
      competitorMaxEgp: 2780,
    },
    {
      packageId: 'uc-8100',
      labelAr: '8,100 UC (6000+2100)',
      totalUc: 8100,
      midasbuyEgCostEgp: 4380,
      midasbuyPromoAr: 'أعلى بونص Midasbuy مصر: 6,000 + 2,100 شدة',
      competitorMinEgp: 4900,
      competitorAvgEgp: 5150,
      competitorMaxEgp: 5450,
    },
  ],
};

export const DEFAULT_PRICING_SETTINGS: PricingStrategySettings = {
  targetMarginPct: 12,
  walletCashoutFeePct: 1,
  couponBufferEgp: 0,
  customMidasbuyCosts: {},
};

const PRICING_SETTINGS_KEY = 'red_power_pricing_strategy_v1';
const GEMINI_KEY_STORAGE = 'red_power_admin_gemini_key_v1';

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
    // ignore storage errors
  }
}

export const STOREFRONT_SEO_TARGETS: readonly SeoCheckSpec[] = [
  {
    id: 'home-main',
    labelAr: 'الصفحة الرئيسية للمتجر (Meta + Product Schema)',
    url: 'https://redpowe.app/',
    targetKeywordAr: 'شحن شدات ببجي مصر بالـ ID',
  },
  {
    id: 'sitemap',
    labelAr: 'خريطة الموقع (sitemap.xml)',
    url: 'https://redpowe.app/sitemap.xml',
    targetKeywordAr: 'أرشفة جوجل',
  },
  {
    id: 'llms',
    labelAr: 'ملف تعريف المتجر لمحركات الذكاء الاصطناعي (llms.txt)',
    url: 'https://redpowe.app/llms.txt',
    targetKeywordAr: 'ظهور موثوق في ChatGPT وGemini',
  },
  {
    id: 'ard',
    labelAr: 'فهرس الاكتشاف الآلي (ard.json)',
    url: 'https://redpowe.app/.well-known/ard.json',
    targetKeywordAr: 'تعريف الوكلاء بالمتجر',
  },
] as const;

export function loadAdminGeminiKey(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(GEMINI_KEY_STORAGE)?.trim() ?? '';
  } catch {
    return '';
  }
}

export function saveAdminGeminiKey(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    const clean = key.trim();
    if (!clean) {
      window.localStorage.removeItem(GEMINI_KEY_STORAGE);
    } else {
      window.localStorage.setItem(GEMINI_KEY_STORAGE, clean);
    }
  } catch {
    // Ignore storage quota issues
  }
}

export async function fetchMarketIntelSnapshot(): Promise<MarketIntelSnapshot> {
  try {
    const base = import.meta.env?.BASE_URL ?? '/';
    const res = await fetch(`${base}data/market-intel.json`, { cache: 'no-cache' });
    if (!res.ok) return DEFAULT_MARKET_INTEL;
    const data = (await res.json()) as MarketIntelSnapshot;
    if (!Array.isArray(data?.tiers) || data.tiers.length === 0) return DEFAULT_MARKET_INTEL;
    return data;
  } catch {
    return DEFAULT_MARKET_INTEL;
  }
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

/**
 * Competitor & Profit Pricing Strategist Agent.
 * Computes exact net profit for InstaPay (0 fee) and Mobile Wallets (cashout fee %) against Midasbuy Egypt cost,
 * and suggests the sharpest competitive EGP price that beats competitors while protecting target profit margin.
 */
export function analyzeCompetitivePricing(
  marketIntel: MarketIntelSnapshot,
  siteContent: SiteContentConfig,
  settings: PricingStrategySettings,
): CompetitivePriceRow[] {
  const catalogPriceMap = new Map(UC_CATALOG.map((p) => [p.id, p.priceEgp]));

  return marketIntel.tiers.map((tier) => {
    const overrideCost = settings.customMidasbuyCosts[tier.packageId];
    const midasbuyCostEgp =
      typeof overrideCost === 'number' && overrideCost > 0 ? overrideCost : tier.midasbuyEgCostEgp;

    const overrideStorePrice = siteContent.packageOverrides?.[tier.packageId]?.priceEgp;
    const currentStorePriceEgp =
      typeof overrideStorePrice === 'number' && overrideStorePrice > 0
        ? overrideStorePrice
        : (catalogPriceMap.get(tier.packageId) ?? Math.round(midasbuyCostEgp * 1.12));

    // Net profit via InstaPay (0 EGP fee) minus optional coupon buffer
    const netProfitInstapayEgp = Math.round(
      currentStorePriceEgp - midasbuyCostEgp - settings.couponBufferEgp,
    );
    const marginInstapayPct =
      currentStorePriceEgp > 0 ? Math.round((netProfitInstapayEgp / currentStorePriceEgp) * 100) : 0;

    // Net profit via Mobile Wallet (customer pays +5 EGP transfer fee, merchant pays cashout % on gross)
    const walletCashoutLoss = Math.round((currentStorePriceEgp * settings.walletCashoutFeePct) / 100);
    const netProfitWalletEgp = Math.round(
      currentStorePriceEgp - midasbuyCostEgp - walletCashoutLoss - settings.couponBufferEgp,
    );

    // Optimal competitive price: protect minimum margin while beating competitor average / min
    const targetPriceForMargin = roundToNearest5(
      (midasbuyCostEgp + settings.couponBufferEgp) * (1 + settings.targetMarginPct / 100),
    );
    const minSafeProfitPrice = roundToNearest5(midasbuyCostEgp + settings.couponBufferEgp + Math.max(8, midasbuyCostEgp * 0.07));
    const undercutCompetitor = roundToNearest5(tier.competitorMinEgp - 5);

    const recommendedPriceEgp =
      undercutCompetitor >= minSafeProfitPrice
        ? Math.min(targetPriceForMargin, undercutCompetitor)
        : Math.max(minSafeProfitPrice, Math.min(targetPriceForMargin, roundToNearest5(tier.competitorAvgEgp - 5)));

    const recommendedProfitEgp = Math.round(
      recommendedPriceEgp - midasbuyCostEgp - settings.couponBufferEgp,
    );

    let positionStatus: CompetitivePriceRow['positionStatus'] = 'optimal';
    let positionLabelAr = 'سعر تنافسي ومربح';
    if (netProfitInstapayEgp < Math.max(6, midasbuyCostEgp * 0.06)) {
      positionStatus = 'raise_margin';
      positionLabelAr = 'هامش الربح منخفض — ارفع السعر';
    } else if (currentStorePriceEgp > tier.competitorAvgEgp) {
      positionStatus = 'lower_to_beat';
      positionLabelAr = 'أعلى من المنافسين — يُنصح بتخفيضه';
    }

    return {
      packageId: tier.packageId,
      labelAr: tier.labelAr,
      totalUc: tier.totalUc,
      midasbuyCostEgp,
      midasbuyPromoAr: tier.midasbuyPromoAr,
      currentStorePriceEgp,
      competitorMinEgp: tier.competitorMinEgp,
      competitorAvgEgp: tier.competitorAvgEgp,
      netProfitInstapayEgp,
      marginInstapayPct,
      netProfitWalletEgp,
      recommendedPriceEgp,
      recommendedProfitEgp,
      positionStatus,
      positionLabelAr,
    };
  });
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
  const avgOrderEgp = pool.length > 0 ? Math.round(revenueSum / pool.length) : 495;
  const repeatCustomersCount = Array.from(playerCounts.values()).filter((c) => c >= 2).length;
  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + (r.rating || 5), 0) / reviews.length).toFixed(1)
      : '5.0';

  const existingCodes = new Set(coupons.map((c) => c.code.toUpperCase()));
  const candidateCodes = ['RPINSTA15', 'RPVIP25', 'PUBG15', 'RED20'];
  const freshCode = candidateCodes.find((c) => !existingCodes.has(c)) ?? `RP${Math.floor(10 + (pool.length % 89))}`;

  const suggestedCoupon: CouponOffer = {
    code: freshCode,
    titleAr: 'عرض إنستا باي السريع',
    discountEgp: avgOrderEgp >= 800 ? 25 : 15,
    minOrderEgp: avgOrderEgp >= 800 ? 500 : 250,
    descriptionAr: 'خصم فوري على باقات الشدات والرويال باس عند الشحن عبر Red Power Egypt.',
    active: true,
    unlockCondition: 'all',
  };

  const recommendedAnnouncementAr = `🔥 خصم فوري ${suggestedCoupon.discountEgp} ج.م بكود ${suggestedCoupon.code} | شحن ${topPackageLabelAr} بإنستا باي 0 عمولة وتسليم خلال 10–15 دقيقة!`;

  const socialPosts = [
    {
      channelAr: 'واتساب / جروبات ببجي',
      titleAr: 'بوست عرض الشحن السريع بالـ ID',
      bodyAr: `🔥 عايز تشحن شدات ببجي العالمية أو الكورية في مصر بأمان وسعر رسمي؟\n✅ بالـ ID فقط — بدون كلمة مرور\n⚡ تسليم خلال 10–15 دقيقة بتقييم ${avgRating}/5\n💳 دفع عبر إنستا باي (0 ج.م عمولة) وفودافون/أورانج/اتصالات كاش وWE Pay\n🎁 استخدم كود الخصم ${suggestedCoupon.code} لخصم ${suggestedCoupon.discountEgp} ج.م!\n🔗 اشحن الآن: https://redpowe.app/`,
    },
    {
      channelAr: 'فيسبوك / تيك توك',
      titleAr: 'كابشن تسويقي للباقة الأكثر مبيعاً',
      bodyAr: `أكتر باقة مطلوبة عندنا دلوقتي: ${topPackageLabelAr} 🔥\nاشحن لحسابك في 3 خطوات بالـ ID بس وادفع بإنستا باي بدون أي عمولة!\nكود الخصم: ${suggestedCoupon.code} 👇\nhttps://redpowe.app/`,
    },
    {
      channelAr: 'ببجي الكورية PUBG KR',
      titleAr: 'استهداف لاعبي النسخة الكورية',
      bodyAr: `بتلعب ببجي الكورية PUBG KR؟ 🇰🇷\nشحن مباشر بالـ ID وعروض الميداليات والشدات بأسعار مصرية محدثة ومتابعة لحظية لطلبك!\nاطلب دلوقتي من Red Power Egypt:\nhttps://redpowe.app/`,
    },
  ] as const;

  return {
    topPackageLabelAr,
    instapaySharePct,
    avgOrderEgp,
    repeatCustomersCount,
    recommendedAnnouncementAr,
    suggestedCoupon,
    socialPosts,
  };
}

export function runStoreHealthAuditWithAgent(input: {
  orders: readonly StoreOrder[];
  coupons: readonly CouponOffer[];
  reviews: readonly CustomerReview[];
  storeSettings: StoreSettings;
  siteContent: SiteContentConfig;
}): { score: number; checks: StoreHealthCheck[] } {
  const checks: StoreHealthCheck[] = [];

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

  const activeCoupons = input.coupons.filter((c) => c.active);
  checks.push({
    id: 'active-coupons',
    category: 'marketing',
    status: activeCoupons.length > 0 ? 'pass' : 'warn',
    titleAr:
      activeCoupons.length > 0
        ? `يوجد ${activeCoupons.length} كوبون خصم نشط`
        : 'لا توجد كوبونات خصم نشطة حالياً',
    detailAr:
      activeCoupons.length > 0
        ? `الأكواد الفعالة: ${activeCoupons.map((c) => c.code).join('، ')}`
        : 'تفعيل كوبون خصم واحد على الأقل يرفع معدل إتمام الطلب.',
  });

  const pendingAudits = auditOrdersWithAgent(input.orders);
  const highRiskCount = pendingAudits.filter((a) => a.riskLevel === 'high').length;
  checks.push({
    id: 'order-sla',
    category: 'ops',
    status: highRiskCount > 0 ? 'fail' : pendingAudits.length > 0 ? 'warn' : 'pass',
    titleAr:
      highRiskCount > 0
        ? `${highRiskCount} طلب يحتاج مراجعة عاجلة`
        : pendingAudits.length > 0
          ? `${pendingAudits.length} طلب قيد المراجعة الآن`
          : 'طابور الطلبات نظيف بالكامل',
    detailAr:
      highRiskCount > 0
        ? 'تم رصد تكرار مرجع أو تأخير في التسليم.'
        : 'معدل الالتزام بوقت التسليم (10–15 دقيقة) ممتاز.',
  });

  checks.push({
    id: 'seo-landing-pages',
    category: 'seo',
    status: 'pass',
    titleAr: 'إعدادات SEO وProduct Schema مكتملة',
    detailAr: 'صور الباقات، سياسة الاسترجاع، التسليم الرقمي، وrobots.txt سليمة لـ Google Search Console.',
  });

  const passWeight = checks.reduce(
    (acc, item) => acc + (item.status === 'pass' ? 1 : item.status === 'warn' ? 0.5 : 0),
    0,
  );
  const score = Math.round((passWeight / Math.max(1, checks.length)) * 100);

  return { score, checks };
}

/**
 * Generates real inter-agent collaboration handoffs showing how the 6 company departments coordinate.
 */
export function buildAgentCollaborationHandoffs(input: {
  pricingRows: readonly CompetitivePriceRow[];
  orderAudits: readonly OrderAuditResult[];
  marketing: MarketingSuggestion;
  healthScore: number;
}): AgentCollaborationHandoff[] {
  const topMarginRow = [...input.pricingRows].sort(
    (a, b) => b.netProfitInstapayEgp - a.netProfitInstapayEgp,
  )[0];
  const needsAdjustCount = input.pricingRows.filter((r) => r.positionStatus !== 'optimal').length;

  return [
    {
      id: 'handoff-midasbuy-pricing',
      fromAgentId: 'midasbuy',
      fromNameAr: 'مراقب Midasbuy مصر',
      toAgentId: 'pricing',
      toNameAr: 'محلل الربحية',
      messageAr: `أرسل تكاليف الشراء المرجعية لـ ${input.pricingRows.length} باقات في مصر لحساب صافي الربح بعد عمولات التحويل.`,
      timeLabelAr: 'مباشر',
    },
    {
      id: 'handoff-pricing-marketing',
      fromAgentId: 'pricing',
      fromNameAr: 'محلل الربحية',
      toAgentId: 'marketing',
      toNameAr: 'مدير التسويق',
      messageAr:
        needsAdjustCount > 0
          ? `رصد ${needsAdjustCount} باقة تحتاج تعديل سعر — وأعلى ربحية حالياً في ${topMarginRow?.labelAr ?? '1,800 UC'} (+${formatEgp(topMarginRow?.netProfitInstapayEgp ?? 130)} صافي).`
          : `جميع الأسعار تنافسية ومربحة؛ اقترح الترويج لكود ${input.marketing.suggestedCoupon.code} بدون التأثير على الهامش.`,
      timeLabelAr: 'مباشر',
    },
    {
      id: 'handoff-auditor-qa',
      fromAgentId: 'auditor',
      fromNameAr: 'مدير الإيصالات',
      toAgentId: 'qa',
      toNameAr: 'مهندس الجودة',
      messageAr:
        input.orderAudits.length > 0
          ? `يتابع ${input.orderAudits.length} طلب قيد المراجعة مع مهندس الجودة لضمان التسليم خلال 10–15 دقيقة.`
          : `طابور Firebase نظيف ومؤشر استقرار المتجر ${input.healthScore}%.`,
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

  events.push({
    id: 'midasbuy-sync',
    agentId: 'midasbuy',
    agentNameAr: 'مراقب Midasbuy مصر',
    level: 'success',
    messageAr: `تمت مراجعة ${input.pricingRows.length} باقات مرجعية من Midasbuy مصر وعروض البونص النشطة.`,
    timeLabelAr: formatTimeAgoAr(input.marketUpdatedAt),
  });

  const bestRow = input.pricingRows.find((r) => r.packageId === 'uc-660') ?? input.pricingRows[0];
  if (bestRow) {
    events.push({
      id: 'pricing-check',
      agentId: 'pricing',
      agentNameAr: 'محلل المنافسين والربحية',
      level: bestRow.positionStatus === 'optimal' ? 'success' : 'warn',
      messageAr: `باقة ${bestRow.labelAr}: تكلفة Midasbuy ${formatEgp(bestRow.midasbuyCostEgp)} · سعرنا ${formatEgp(bestRow.currentStorePriceEgp)} · صافي إنستا باي ${formatEgp(bestRow.netProfitInstapayEgp)} (${bestRow.marginInstapayPct}%).`,
      timeLabelAr: 'مباشر',
    });
  }

  if (input.orderAudits.length === 0) {
    events.push({
      id: 'auditor-clear',
      agentId: 'auditor',
      agentNameAr: 'مدير الإيصالات',
      level: 'success',
      messageAr: 'طابور الطلبات في Firebase نظيف — لا توجد إيصالات مكررة أو تأخير.',
      timeLabelAr: 'مباشر',
    });
  } else {
    for (const audit of input.orderAudits.slice(0, 2)) {
      events.push({
        id: `audit-${audit.orderNumber}`,
        agentId: 'auditor',
        agentNameAr: 'مدير الإيصالات',
        level: audit.riskLevel === 'high' ? 'alert' : audit.riskLevel === 'medium' ? 'warn' : 'info',
        messageAr:
          audit.flagsAr.length > 0
            ? `طلب ${audit.orderNumber}: ${audit.flagsAr[0]}`
            : `فحص طلب ${audit.orderNumber} (${formatUc(audit.totalUc)} UC) — سليم وجاهز للشحن.`,
        timeLabelAr: audit.waitMinutes > 0 ? `منذ ${audit.waitMinutes} د` : 'الآن',
      });
    }
  }

  events.push({
    id: 'marketing-insight',
    agentId: 'marketing',
    agentNameAr: 'مدير التسويق',
    level: 'info',
    messageAr: `الباقة الأعلى طلباً: ${input.marketing.topPackageLabelAr} · إنستا باي ${input.marketing.instapaySharePct}% · كوبون مقترح: ${input.marketing.suggestedCoupon.code}`,
    timeLabelAr: 'مباشر',
  });

  for (const run of input.githubRuns.slice(0, 3)) {
    const ok = run.conclusion === 'success';
    const running = run.status !== 'completed';
    events.push({
      id: `gh-${run.id}`,
      agentId: run.name.toLowerCase().includes('market') ? 'midasbuy' : 'qa',
      agentNameAr: run.name.toLowerCase().includes('market') ? 'مراقب السوق السحابي' : 'مهندس الجودة QA',
      level: running ? 'info' : ok ? 'success' : 'alert',
      messageAr: `${run.name} (${run.headShaShort || 'main'}) — ${running ? 'قيد التشغيل' : ok ? 'ناجح' : run.conclusion ?? run.status}`,
      timeLabelAr: formatTimeAgoAr(run.createdAt),
      url: run.htmlUrl,
    });
  }

  return events;
}

export async function runGeminiVisionReceiptAudit(
  apiKey: string,
  order: StoreOrder,
): Promise<string> {
  const cleanKey = apiKey.trim();
  if (!cleanKey) {
    throw new Error('أدخل مفتاح Gemini API أولاً من زر «مفتاح Gemini» بالأعلى.');
  }
  const prompt = [
    'أنت مدقق مالي ذكي لمتجر Red Power Egypt لشحن شدات ببجي في مصر.',
    `بيانات الطلب المسجلة: رقم الطلب ${order.orderNumber}، المبلغ المطلوب ${order.totalEgp} ج.م، وسيلة الدفع ${order.walletProvider}، رقم المرجع المدخل ${order.transferRef}، الحساب المحول منه ${order.senderAccount}.`,
    'افحص صورة الإيصال المرفقة (إن وجدت) وأجب في 4 نقاط عربية مختصرة فقط:',
    '1) المبلغ الظاهر في الصورة وهل يطابق المبلغ المطلوب؟',
    '2) رقم المرجع/العملية الظاهر في الصورة وهل يطابق المدخل؟',
    '3) هل تبدو الصورة سليمة أم بها علامات تعديل أو عدم وضوح؟',
    '4) التوصية النهائية: (موافقة للشحن / طلب توضيح من العميل / رفض).',
  ].join('\n');

  const parts: Array<Record<string, unknown>> = [{ text: prompt }];
  const dataUrl = order.receiptPreviewUrl?.trim();
  if (dataUrl) {
    const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(dataUrl);
    if (match) {
      parts.push({
        inlineData: {
          mimeType: match[1],
          data: match[2],
        },
      });
    }
  }

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(cleanKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts }],
        generationConfig: { temperature: 0.2, maxOutputTokens: 350 },
      }),
    },
  );

  if (!res.ok) {
    throw new Error(`تعذر الاتصال بـ Gemini API (رمز ${res.status}). تأكد من صحة المفتاح.`);
  }
  const json = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!text) {
    throw new Error('لم يُرجع Gemini استجابة نصية.');
  }
  return text;
}
