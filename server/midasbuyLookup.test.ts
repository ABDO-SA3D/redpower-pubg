import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isSafeExternalLookupUrl,
  isValidPubgId,
  parseMidasbuyGetCharacResponse,
  parseMidasbuyPriceCardsFromText,
  sanitizeMidasbuyNickname,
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

test('parseMidasbuyPriceCardsFromText extracts live Midasbuy Egypt UC packages and EGP prices', () => {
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
      ['uc-60', 51],
      ['uc-325', 255],
      ['uc-660', 510],
      ['uc-1800', 1275],
    ],
  );
});
