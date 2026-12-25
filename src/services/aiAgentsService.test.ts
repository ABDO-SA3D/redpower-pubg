import test from 'node:test';
import assert from 'node:assert/strict';
import {
  auditOrdersWithAgent,
  generateMarketingPlanWithAgent,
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

test('generateMarketingPlanWithAgent avoids existing coupon codes and creates actionable posts', () => {
  const plan = generateMarketingPlanWithAgent(
    [makeOrder({ status: 'completed', totalEgp: 1225, itemsSummaryAr: '1,800 UC' })],
    [
      {
        code: 'RPINSTA15',
        titleAr: 'Existing',
        discountEgp: 15,
        minOrderEgp: 250,
        descriptionAr: 'Existing coupon',
        active: true,
        unlockCondition: 'all',
      },
    ],
    [],
  );

  assert.notEqual(plan.suggestedCoupon.code, 'RPINSTA15');
  assert.equal(plan.topPackageLabelAr, '1,800 UC');
  assert.ok(plan.socialPosts.length >= 3);
  assert.ok(plan.recommendedAnnouncementAr.includes(plan.suggestedCoupon.code));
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
