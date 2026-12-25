import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SITE_CONTENT,
  GAME_ITEMS,
  INITIAL_SAMPLE_ORDERS,
  STORE_COUPONS,
  UC_CATALOG,
  UC_KR_CATALOG,
  addCartItem,
  applyCouponDiscount,
  buildWhatsAppUrl,
  calculateOrderTotals,
  evaluateCouponEligibility,
  filterOrders,
  filterPackagesByCategory,
  generateOrderNumber,
  getCartSummary,
  getCatalogForGame,
  getOrderStatusMeta,
  getPaymentProviders,
  getProviderFeeEgp,
  loadStoredCoupons,
  lookupPubgPlayer,
  mergeCloudAndLocalOrders,
  restoreOriginalHeroIfSeoOverride,
  sanitizePubgId,
  updateCartQuantity,
  validateTransferProof,
} from './storeData';

test('UC catalog covers UC, Royale Pass, Prime, Prime Plus, and WOW with official PNGs', () => {
  const ucOnly = filterPackagesByCategory('uc');
  assert.equal(ucOnly[0].ucAmount, 60);
  const lastUc = ucOnly[ucOnly.length - 1];
  assert.equal(lastUc.ucAmount + lastUc.bonusUc, 8100);
  const pack325 = ucOnly.find((p) => p.id === 'uc-325')!;
  assert.equal(pack325.ucAmount, 300);
  assert.equal(pack325.bonusUc, 25);
  assert.equal(pack325.ucAmount + pack325.bonusUc, 325);
  const pack660 = ucOnly.find((p) => p.id === 'uc-660')!;
  assert.equal(pack660.ucAmount, 600);
  assert.equal(pack660.bonusUc, 60);
  assert.equal(pack660.ucAmount + pack660.bonusUc, 660);
  assert.equal(ucOnly.length, 6);
  assert.equal(filterPackagesByCategory('prime').length, 3);
  assert.equal(filterPackagesByCategory('prime_plus').length, 3);
  assert.equal(filterPackagesByCategory('wow').length, 3);
  for (const pkg of UC_CATALOG) {
    assert.match(pkg.imageSrc, /^\/assets\/opt\/\d+uc-\d+w\.webp$/);
  }
});

test('payment provider fees and coupon discounts calculate final EGP accurately', () => {
  assert.equal(getProviderFeeEgp('instapay'), 0);
  assert.equal(getProviderFeeEgp('vodafone'), 5);
  assert.equal(getProviderFeeEgp('orange'), 5);
  assert.equal(getProviderFeeEgp('etisalat'), 5);
  assert.equal(getProviderFeeEgp('wepay'), 5);

  const insta = calculateOrderTotals(480, 'instapay');
  assert.deepEqual(insta, { baseEgp: 480, discountEgp: 0, feeEgp: 0, finalEgp: 480 });

  const vf = calculateOrderTotals(480, 'vodafone');
  assert.deepEqual(vf, { baseEgp: 480, discountEgp: 0, feeEgp: 5, finalEgp: 485 });

  const couponOk = applyCouponDiscount(480, 'rp10', STORE_COUPONS, INITIAL_SAMPLE_ORDERS);
  assert.equal(couponOk.errorAr, null);
  assert.equal(couponOk.discountEgp, 10);
  assert.equal(calculateOrderTotals(480, 'vodafone', couponOk.discountEgp).finalEgp, 475);

  // Condition-based unlock: PRIME5 unlocked after 1 completed order, VIP50 locked until 1,000 EGP completed
  const primeCoupon = STORE_COUPONS.find((c) => c.code === 'PRIME5')!;
  const vipCoupon = STORE_COUPONS.find((c) => c.code === 'VIP50')!;
  assert.equal(evaluateCouponEligibility(primeCoupon, INITIAL_SAMPLE_ORDERS).unlocked, true);
  assert.equal(evaluateCouponEligibility(primeCoupon, []).unlocked, false);
  assert.equal(evaluateCouponEligibility(vipCoupon, INITIAL_SAMPLE_ORDERS).unlocked, false);

  const couponMinErr = applyCouponDiscount(48, 'RP10', STORE_COUPONS, INITIAL_SAMPLE_ORDERS);
  assert.ok(couponMinErr.errorAr);
  assert.equal(couponMinErr.discountEgp, 0);
});

test('lookupPubgPlayer validates numeric ID length and returns Level-3 helmet player card', () => {
  const invalid = lookupPubgPlayer('12345');
  assert.equal(invalid.player, null);
  assert.ok(invalid.errorAr);

  const valid = lookupPubgPlayer('514-890-23112');
  assert.equal(valid.errorAr, null);
  assert.equal(valid.player?.playerId, '51489023112');
  assert.ok(valid.player?.helmetImageSrc.includes('pubg_global_lvl3_cutout'));
});

test('validateTransferProof enforces senderAccount, transferRef, and receiptName', () => {
  assert.ok(
    validateTransferProof({ senderAccount: '', transferRef: 'TX123', receiptName: 'a.jpg' }),
  );
  assert.ok(
    validateTransferProof({ senderAccount: '01099998888', transferRef: '1', receiptName: 'a.jpg' }),
  );
  assert.ok(
    validateTransferProof({ senderAccount: '01099998888', transferRef: 'TX123', receiptName: '' }),
  );
  assert.equal(
    validateTransferProof({
      senderAccount: '01099998888',
      transferRef: 'VF-778899',
      receiptName: 'receipt.png',
    }),
    null,
  );
});

test('cart totals compute UC, bonus UC, and EGP accurately', () => {
  let cart = addCartItem([], 'uc-60');
  cart = addCartItem(cart, 'uc-660');
  cart = updateCartQuantity(cart, 'uc-60', 1);

  const summary = getCartSummary(cart);
  assert.equal(summary.totalItems, 3);
  assert.equal(summary.totalEgp, 55 * 2 + 495);
  assert.equal(summary.totalUc, 60 * 2 + 660);
});

test('order tracking search, merging, and status metadata handle all lifecycle states', () => {
  assert.equal(sanitizePubgId('ab514890231129999'), '514890231129');
  assert.match(generateOrderNumber(4231), /^RP-\d{4}$/);

  const matchesByRef = filterOrders(INITIAL_SAMPLE_ORDERS, 'IPN-884120');
  assert.equal(matchesByRef.length, 1);
  assert.equal(matchesByRef[0].orderNumber, 'RP-9042');

  const cloudOverride = {
    ...INITIAL_SAMPLE_ORDERS[1],
    status: 'completed' as const,
    source: 'cloud' as const,
  };
  const merged = mergeCloudAndLocalOrders([cloudOverride], INITIAL_SAMPLE_ORDERS);
  const updated = merged.find((o) => o.orderNumber === 'RP-9108');
  assert.equal(updated?.status, 'completed');

  assert.ok(getOrderStatusMeta('pending_review').labelAr.includes('المراجعة'));
  assert.ok(getOrderStatusMeta('processing').labelAr.includes('جاري'));
  assert.ok(getOrderStatusMeta('completed').labelAr.includes('تم الشحن'));
  assert.ok(getOrderStatusMeta('rejected').labelAr.includes('مرفوض'));
});

test('generateOrderNumber defaults to 8-digit collision-resistant RP codes', () => {
  const code = generateOrderNumber();
  assert.match(code, /^RP-\d{8}$/);
});

test('buildWhatsAppUrl formats Egyptian numbers and validates length', () => {
  assert.equal(buildWhatsAppUrl(''), null);
  assert.equal(buildWhatsAppUrl('12345'), null);
  assert.equal(buildWhatsAppUrl('01098452130'), 'https://wa.me/201098452130');
  assert.equal(
    buildWhatsAppUrl('201098452130', 'مرحبا'),
    'https://wa.me/201098452130?text=%D9%85%D8%B1%D8%AD%D8%A8%D8%A7',
  );
});

test('getPaymentProviders applies dynamic store settings overrides', () => {
  const providers = getPaymentProviders({
    whatsappNumber: '201012345678',
    instapayAccount: 'custom@instapay',
    instapayRecipient: 'Custom Store',
    ewalletNumber: '01122334455',
    ewalletRecipient: 'Custom Wallet',
  });
  const insta = providers.find((p) => p.providerId === 'instapay')!;
  const vf = providers.find((p) => p.providerId === 'vodafone')!;
  assert.equal(insta.accountValue, 'custom@instapay');
  assert.equal(insta.secondaryAccountValue, '01122334455');
  assert.equal(insta.recipientNameAr, 'Custom Store');
  assert.equal(vf.accountValue, '01122334455');
  assert.equal(vf.recipientNameAr, 'Custom Wallet');

  const defaults = getPaymentProviders();
  const defaultInsta = defaults.find((p) => p.providerId === 'instapay')!;
  const defaultVf = defaults.find((p) => p.providerId === 'vodafone')!;
  assert.equal(defaultInsta.accountValue, 'redpower15@instapay');
  assert.equal(defaultInsta.secondaryAccountValue, '01002349665');
  assert.equal(defaultVf.accountValue, '01002349665');
});

test('PUBG Mobile KR catalog is enabled with KR UC tiers and KR exclusive offers (no Prime/WOW)', () => {
  const krGame = GAME_ITEMS.find((g) => g.id === 'pubg-kr')!;
  assert.equal(krGame.available, true);
  assert.equal(getCatalogForGame('pubg-kr'), UC_KR_CATALOG);
  assert.equal(filterPackagesByCategory('uc', UC_KR_CATALOG).length, 6);
  assert.equal(filterPackagesByCategory('kr_offers', UC_KR_CATALOG).length, 6);
  assert.equal(filterPackagesByCategory('prime', UC_KR_CATALOG).length, 0);
  assert.equal(filterPackagesByCategory('wow', UC_KR_CATALOG).length, 0);
});

test('deleted or disabled coupons (like RP10) never resurrect or apply discounts', () => {
  assert.deepEqual(loadStoredCoupons(), []);

  // Empty active list (deleted in admin / empty Firestore) must reject RP10
  const deletedRes = applyCouponDiscount(495, 'RP10', [], INITIAL_SAMPLE_ORDERS);
  assert.equal(deletedRes.coupon, null);
  assert.equal(deletedRes.discountEgp, 0);
  assert.ok(deletedRes.errorAr);

  // Default call without coupons arg must not fall back to hardcoded RP10
  const defaultRes = applyCouponDiscount(495, 'RP10');
  assert.equal(defaultRes.coupon, null);
  assert.equal(defaultRes.discountEgp, 0);
  assert.ok(defaultRes.errorAr);

  // Disabled coupon (active: false) must be rejected
  const disabledList = STORE_COUPONS.map((c) => (c.code === 'RP10' ? { ...c, active: false } : c));
  const disabledRes = applyCouponDiscount(495, 'RP10', disabledList, INITIAL_SAMPLE_ORDERS);
  assert.equal(disabledRes.coupon, null);
  assert.equal(disabledRes.discountEgp, 0);
  assert.ok(disabledRes.errorAr);
});

test('restoreOriginalHeroIfSeoOverride restores baseline hero copy while preserving custom edits', () => {
  const seoOverwritten = {
    ...DEFAULT_SITE_CONTENT,
    heroTitleLine1: 'شحن شدات ببجي موبايل مصر بالـ ID',
    heroTitleLine2: 'إنستا باي 0 عمولة وفودافون كاش',
    heroSubtitle: 'أسرع متجر مصري لشحن 60 و660 شدة ببجي العالمية والكورية والرويال باس بالـ ID فقط.',
    announcementText: 'عرض تجريبي',
  };
  const restored = restoreOriginalHeroIfSeoOverride(seoOverwritten);
  assert.equal(restored.restored, true);
  assert.equal(restored.config.heroTitleLine1, DEFAULT_SITE_CONTENT.heroTitleLine1);
  assert.equal(restored.config.heroTitleLine2, DEFAULT_SITE_CONTENT.heroTitleLine2);
  assert.equal(restored.config.heroSubtitle, DEFAULT_SITE_CONTENT.heroSubtitle);
  assert.equal(restored.config.announcementText, 'عرض تجريبي');

  const custom = {
    ...DEFAULT_SITE_CONTENT,
    heroTitleLine1: 'عنوان مخصص من الاستوديو',
    heroTitleLine2: 'سطر ثاني مخصص',
  };
  const kept = restoreOriginalHeroIfSeoOverride(custom);
  assert.equal(kept.restored, false);
  assert.equal(kept.config.heroTitleLine1, 'عنوان مخصص من الاستوديو');
});

