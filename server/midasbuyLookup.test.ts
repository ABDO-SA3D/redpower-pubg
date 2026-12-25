import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isSafeExternalLookupUrl,
  isValidPubgId,
  parseCompetitorHtmlPrices,
  parseMidasbuyGetCharacResponse,
  parseMidasbuyPriceCardsFromText,
  sanitizeMidasbuyNickname,
  summarizeMidasbuyLiveItems,
} from './midasbuyLookup';

test('isValidPubgId enforces 8 to 12 ASCII digits only', () => {
  assert.equal(isValidPubgId('5120366199'), true);
  assert.equal(isValidPubgId('51489023112'), true);
  assert.equal(isValidPubgId('1234567'), false);
  assert.equal(isValidPubgId('1234567890123'), false);
  assert.equal(isValidPubgId('5120366199;rm'), false);
});

test('sanitizeMidasbuyNickname decodes URL-encoded Arabic/symbols and strips control chars', () => {
  assert.equal(sanitizeMidasbuyNickname('%27%27%27%27ACE%27%27%27Ai'), "''''ACE'''Ai");
  assert.equal(sanitizeMidasbuyNickname('%D8%B3%D8%B9%D8%AF%20PUBG'), 'سعد PUBG');
  assert.equal(sanitizeMidasbuyNickname('  DOvilla\u0000\u0007  '), 'DOvilla');
  assert.equal(sanitizeMidasbuyNickname('100%Pro'), '100%Pro');
});

test('parseMidasbuyGetCharacResponse maps found, not_found, and risk_retry accurately', () => {
  const found = parseMidasbuyGetCharacResponse({
    ret: 0,
    info: {
      zoneid: '1',
      openid: '7028455678281000',
      charac_name: '%27%27%27%27ACE%27%27%27Ai',
      is_ban: false,
    },
  });
  assert.equal(found.status, 'found');
  assert.equal(found.playerName, "''''ACE'''Ai");
  assert.equal(found.zoneId, '1');

  const notFound = parseMidasbuyGetCharacResponse({
    ret: 1,
    err_code: 1,
    msg: 'game response no data,head.code:1,head.msg:not found',
  });
  assert.equal(notFound.status, 'not_found');
  assert.ok(notFound.errorAr && notFound.errorAr.includes('العالمية'));

  const notFoundKr = parseMidasbuyGetCharacResponse(
    { ret: 1, err_code: 1, msg: 'not found' },
    'ببجي موبايل الكورية',
  );
  assert.equal(notFoundKr.status, 'not_found');
  assert.ok(notFoundKr.errorAr && notFoundKr.errorAr.includes('الكورية'));
  assert.ok(!notFoundKr.errorAr.includes('العالمية'));

  const risk = parseMidasbuyGetCharacResponse({
    ret: 1101,
    err_code: 1101,
    msg: 'risk verify required',
  });
  assert.equal(risk.status, 'risk_retry');
});

test('isSafeExternalLookupUrl blocks localhost, private ranges, and non-HTTPS URLs', () => {
  assert.equal(isSafeExternalLookupUrl('https://api.example.com/pubg?id={id}'), true);
  assert.equal(isSafeExternalLookupUrl('http://api.example.com/pubg?id={id}'), false);
  assert.equal(isSafeExternalLookupUrl('https://127.0.0.1/admin'), false);
  assert.equal(isSafeExternalLookupUrl('https://localhost:8080/test'), false);
  assert.equal(isSafeExternalLookupUrl('https://169.254.169.254/latest/meta-data/'), false);
  assert.equal(isSafeExternalLookupUrl('https://192.168.1.10/api'), false);
  assert.equal(isSafeExternalLookupUrl('https://10.0.0.5/api'), false);
});

test('parseMidasbuyPriceCardsFromText extracts exact live Midasbuy Egypt UC prices, 5.88% promo discounts, and RTL cards', () => {
  const parsed = parseMidasbuyPriceCardsFromText([
    '60 UC EGP 50.99',
    '300 + 25 UC EGP 254.99',
    '600 + 60 UC 509.99 EGP',
    '1500 + 300 UC 1,274.99 ج.م',
  ]);

  assert.equal(parsed.length, 4);
  assert.deepEqual(
    parsed.map((p) => [p.packageId, p.priceEgp]),
    [
      ['uc-60', 50.99],
      ['uc-325', 254.99],
      ['uc-660', 509.99],
      ['uc-1800', 1274.99],
    ],
  );
  assert.equal(summarizeMidasbuyLiveItems(parsed).priceChangeStatus, 'normal');

  // Verify exact real Midasbuy Egypt live promo (47.99 EGP off 50.99 EGP = -5.88%, including RTL order)
  const discounted = parseMidasbuyPriceCardsFromText([
    '60 UC الحد الأدنى 47.99 EGP 50.99 EGP -5.88%',
    '60 + 600 UC الحد الأدنى 479.99 EGP 509.99 EGP -5.88%',
  ]);
  assert.equal(discounted.length, 2);
  assert.equal(discounted[0].priceEgp, 47.99);
  assert.equal(discounted[0].originalPriceEgp, 50.99);
  assert.equal(discounted[0].discountPct, 5.88);
  assert.equal(discounted[1].packageId, 'uc-660');
  assert.equal(discounted[1].priceEgp, 479.99);
  const promoSummary = summarizeMidasbuyLiveItems(discounted);
  assert.equal(promoSummary.priceChangeStatus, 'discount_detected');
  assert.equal(promoSummary.detectedGlobalDiscountPct, 5.88);
});

test('parseCompetitorHtmlPrices extracts EGP UC prices from competitor JSON-LD and HTML text', () => {
  const sampleHtml = `
    <html><head>
      <script type="application/ld+json">
        {"@type":"Product","name":"PUBG Mobile 660 UC Egypt","offers":{"price":"585","priceCurrency":"EGP"}}
      </script>
    </head><body>
      <div class="card">شحن 60 شدة ببجي مصر بسعر 62 جنيه فودافون كاش</div>
      <div class="card">325 UC instant top up - 295 EGP</div>
    </body></html>
  `;
  const prices = parseCompetitorHtmlPrices(sampleHtml);
  assert.equal(prices['uc-660'], 585);
  assert.equal(prices['uc-60'], 62);
  assert.equal(prices['uc-325'], 295);
});
