import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CORE_AGENT_DEFINITIONS,
  DEFAULT_MARKET_INTEL,
  DEFAULT_PRICING_SETTINGS,
  EGYPT_EXPANSION_BLUEPRINTS,
  PUBG_OFFICIAL_NEWS_SOURCES,
  SEASON_DESIGN_THEMES,
  analyzeCompetitivePricing,
  auditOrdersWithAgent,
  buildAgentCollaborationHandoffs,
  buildCeoExecutiveReport,
  generateMarketingPlanWithAgent,
  generateSocialCampaignKit,
  runStoreHealthAuditWithAgent,
} from './aiAgentsService';
import { DEFAULT_SITE_CONTENT, DEFAULT_STORE_SETTINGS, type StoreOrder } from '../utils/storeData';

function makeOrder(overrides: Partial<StoreOrder>): StoreOrder {
  return {
    orderNumber: 'RP-1001',
    createdAtIso: new Date(Date.now() - 4 * 60_000).toISOString(),
    gameId: 'pubg-global',
    gameTitleAr: 'ببجي العالمية',
    playerId: '5123456789',
    playerName: 'Ahmed_EGY',
    totalUc: 660,
    totalEgp: 495,
    itemsSummaryAr: '660 UC',
    paymentMethod: 'instapay',
    walletProvider: 'InstaPay',
    senderAccount: 'ahmed@instapay',
    transferRef: 'REF-998877',
    receiptName: 'receipt.jpg',
    receiptPreviewUrl: `data:image/jpeg;base64,${'A'.repeat(260)}`,
    status: 'pending_review',
    ...overrides,
  };
}

test('auditOrdersWithAgent flags duplicate transfer references and SLA delays as high risk', () => {
  const now = Date.now();
  const orders: StoreOrder[] = [
    makeOrder({ orderNumber: 'RP-1001', transferRef: 'DUP-5555', createdAtIso: new Date(now - 20 * 60_000).toISOString() }),
    makeOrder({ orderNumber: 'RP-1002', transferRef: 'DUP-5555', status: 'completed' }),
    makeOrder({
      orderNumber: 'RP-1003',
      transferRef: 'UNIQUE-1234',
      receiptPreviewUrl: `data:image/jpeg;base64,${'B'.repeat(260)}`,
      createdAtIso: new Date(now - 2 * 60_000).toISOString(),
    }),
  ];

  const audits = auditOrdersWithAgent(orders, now);
  assert.equal(audits.length, 2);
  assert.equal(audits[0].orderNumber, 'RP-1001');
  assert.equal(audits[0].riskLevel, 'high');
  assert.ok(audits[0].flagsAr.some((f) => f.includes('مكرر')));
  assert.equal(audits[1].orderNumber, 'RP-1003');
  assert.equal(audits[1].riskLevel, 'low');
});

test('generateMarketingPlanWithAgent guarantees profit-safe discounts synchronized with pricing', () => {
  const pricingRows = analyzeCompetitivePricing(
    DEFAULT_MARKET_INTEL,
    DEFAULT_SITE_CONTENT,
    DEFAULT_PRICING_SETTINGS,
  );
  const plan = generateMarketingPlanWithAgent(
    [makeOrder({ status: 'completed', totalEgp: 495, itemsSummaryAr: '660 UC' })],
    [
      {
        code: 'RPINSTA10',
        titleAr: 'Existing',
        discountEgp: 10,
        minOrderEgp: 495,
        descriptionAr: 'Existing coupon',
        active: true,
        unlockCondition: 'all',
      },
    ],
    [],
    pricingRows,
  );

  assert.notEqual(plan.suggestedCoupon.code, 'RPINSTA10');
  assert.equal(plan.couponEvaluation.isProfitSafe, true);
  assert.ok(
    plan.couponEvaluation.guaranteedNetProfitAfterDiscountEgp > 0,
    'Net profit after coupon discount must always remain strictly positive',
  );
  assert.ok(
    plan.suggestedCoupon.discountEgp <= plan.couponEvaluation.eligibleMinNetProfitBeforeDiscountEgp * 0.35,
    'Coupon discount must never exceed safe margin cap',
  );

  const socialKit = generateSocialCampaignKit(plan, pricingRows);
  assert.equal(socialKit.length, 3);
  assert.ok(socialKit[0].bodyAr.includes(plan.suggestedCoupon.code));
});

test('analyzeCompetitivePricing computes net profit for InstaPay and Wallets and protects margin', () => {
  const rows = analyzeCompetitivePricing(
    DEFAULT_MARKET_INTEL,
    DEFAULT_SITE_CONTENT,
    {
      ...DEFAULT_PRICING_SETTINGS,
      targetMarginPct: 12,
      walletCashoutFeePct: 1,
      couponBufferEgp: 10,
    },
  );

  assert.equal(rows.length, 6);
  const pack660 = rows.find((r) => r.packageId === 'uc-660');
  assert.ok(pack660);
  assert.ok(pack660.netProfitInstapayEgp > pack660.netProfitWalletEgp, 'InstaPay net profit should exceed wallet net profit after cashout fee');
  assert.ok(pack660.recommendedPriceEgp > pack660.midasbuyCostEgp, 'Recommended price must always protect profit above Midasbuy cost');

  // Verify Midasbuy 10% promo discount reduces effective cost & increases net profit
  const promoRows = analyzeCompetitivePricing(DEFAULT_MARKET_INTEL, DEFAULT_SITE_CONTENT, {
    ...DEFAULT_PRICING_SETTINGS,
    midasbuyDiscountPct: 10,
  });
  const promo660 = promoRows.find((r) => r.packageId === 'uc-660');
  assert.ok(promo660);
  assert.equal(promo660.midasbuyCostEgp, Math.round(promo660.baseMidasbuyCostEgp * 0.9));
  assert.ok(promo660.netProfitInstapayEgp > pack660.netProfitInstapayEgp);
});

test('buildAgentCollaborationHandoffs links Midasbuy -> Pricing -> Marketing -> QA departments', () => {
  const pricingRows = analyzeCompetitivePricing(DEFAULT_MARKET_INTEL, DEFAULT_SITE_CONTENT, DEFAULT_PRICING_SETTINGS);
  const marketing = generateMarketingPlanWithAgent([], [], []);
  const handoffs = buildAgentCollaborationHandoffs({
    pricingRows,
    orderAudits: [],
    marketing,
    healthScore: 95,
  });

  assert.equal(handoffs.length, 4);
  assert.equal(handoffs[0].fromAgentId, 'midasbuy');
  assert.equal(handoffs[0].toAgentId, 'pricing');
  assert.equal(handoffs[1].fromAgentId, 'pricing');
  assert.equal(handoffs[1].toAgentId, 'marketing');
  assert.equal(handoffs[2].fromAgentId, 'marketing');
  assert.equal(handoffs[2].toAgentId, 'social');
  assert.equal(handoffs[3].fromAgentId, 'news_design');
  assert.equal(handoffs[3].toAgentId, 'seo');
});

test('buildCeoExecutiveReport calculates monthly P&L, bottlenecks, and growth playbooks', () => {
  const now = Date.now();
  const pricingRows = analyzeCompetitivePricing(DEFAULT_MARKET_INTEL, DEFAULT_SITE_CONTENT, {
    ...DEFAULT_PRICING_SETTINGS,
    midasbuyDiscountPct: 10,
  });
  const report = buildCeoExecutiveReport({
    orders: [
      makeOrder({ status: 'completed', totalEgp: 560, createdAtIso: new Date(now - 3600_000).toISOString() }),
      makeOrder({ status: 'completed', totalEgp: 60, createdAtIso: new Date(now - 7200_000).toISOString() }),
      makeOrder({ status: 'pending_review', totalEgp: 560, createdAtIso: new Date(now - 1800_000).toISOString() }),
    ],
    pricingRows,
    storeSettings: { ...DEFAULT_STORE_SETTINGS, whatsappNumber: '' },
    coupons: [],
    customAgentsCount: 0,
    nowMs: now,
  });

  assert.equal(report.monthOrdersCount, 2);
  assert.equal(report.monthRevenueEgp, 620);
  assert.ok(report.monthEstimatedProfitEgp > 0, 'Estimated monthly profit should be positive');
  assert.ok(report.bottlenecks.some((b) => b.id === 'bn-seo-trust'));
  assert.ok(report.bottlenecks.some((b) => b.id === 'bn-wa'));
  assert.ok(report.bottlenecks.some((b) => b.id === 'bn-coupons'));
  assert.equal(report.growthPlaybooks.length, 3);
});

test('CORE_AGENT_DEFINITIONS, news sources, seasonal themes, and Egypt expansion blueprints are complete', () => {
  const roles = Object.values(CORE_AGENT_DEFINITIONS);
  assert.equal(roles.length, 10);
  assert.equal(CORE_AGENT_DEFINITIONS.ceo.id, 'ceo');
  for (const role of roles) {
    assert.ok(role.defaultSkills.length >= 2, `${role.id} must have default skills`);
    assert.ok(role.defaultTools.length >= 1, `${role.id} must have default tools`);
  }
  assert.ok(PUBG_OFFICIAL_NEWS_SOURCES.length >= 4);
  assert.ok(SEASON_DESIGN_THEMES.length >= 3);
  assert.ok(EGYPT_EXPANSION_BLUEPRINTS.length >= 4);
});

test('runStoreHealthAuditWithAgent computes a valid health score between 0 and 100', () => {
  const result = runStoreHealthAuditWithAgent({
    orders: [],
    coupons: [],
    reviews: [],
    storeSettings: { ...DEFAULT_STORE_SETTINGS, whatsappNumber: '201002349665' },
    siteContent: DEFAULT_SITE_CONTENT,
  });

  assert.ok(result.score >= 0 && result.score <= 100);
  assert.ok(result.checks.some((c) => c.id === 'seo-landing-pages' && c.status === 'pass'));
});
