import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { buildLiveReviewsSchemaPayload } from './seo';
import { parseFirestoreReviewsRestPayload } from '../services/reviewsPublicApi';

const ROOT = process.cwd();

test('public/llms.txt is valid Markdown conforming to llms.txt audit rules', () => {
  const llmsPath = path.join(ROOT, 'public', 'llms.txt');
  assert.equal(fs.existsSync(llmsPath), true, 'public/llms.txt must exist');

  const content = fs.readFileSync(llmsPath, 'utf8').trim();
  assert.ok(content.length >= 50, 'llms.txt must be at least 50 characters');
  assert.equal(/^\s*<!doctype|^\s*<html/i.test(content), false, 'llms.txt must not be HTML');
  assert.match(content, /^#\s+\S+/m, 'llms.txt must contain an H1 heading');
  assert.match(content, /\[[^\]]+\]\(https?:\/\/[^)]+\)/, 'llms.txt must contain at least one Markdown link');
});

test('public/.well-known/ard.json is a valid ARD v1.0 JSON manifest', () => {
  const ardPath = path.join(ROOT, 'public', '.well-known', 'ard.json');
  assert.equal(fs.existsSync(ardPath), true, 'public/.well-known/ard.json must exist');

  const raw = fs.readFileSync(ardPath, 'utf8');
  assert.equal(/^\s*<!doctype|^\s*<html/i.test(raw), false, 'ard.json must not be HTML');

  const manifest = JSON.parse(raw) as {
    specVersion?: string;
    host?: { displayName?: string; url?: string };
    entries?: Array<{
      identifier?: string;
      displayName?: string;
      type?: string;
      url?: string;
      inline?: unknown;
      representativeQueries?: string[];
    }>;
  };

  assert.equal(manifest.specVersion, '1.0');
  assert.ok(manifest.host?.displayName && manifest.host?.url?.startsWith('https://'));
  assert.ok(Array.isArray(manifest.entries) && manifest.entries.length >= 1, 'ARD must have at least one entry');

  for (const entry of manifest.entries) {
    assert.match(entry.identifier || '', /^urn:air:[a-z0-9.-]+:[a-z0-9._-]+:[a-z0-9._-]+$/i);
    assert.ok(entry.displayName && entry.displayName.length > 0);
    assert.ok(entry.type && entry.type.includes('/'));
    assert.ok(Boolean(entry.url) !== Boolean(entry.inline), 'Entry must specify url or inline, mutually exclusive');
    assert.ok(
      Array.isArray(entry.representativeQueries) &&
        entry.representativeQueries.length >= 2 &&
        entry.representativeQueries.length <= 5,
      'representativeQueries should have 2 to 5 entries'
    );
  }
});

test('robots.txt, index.html, and firebase.json expose ARD and llms.txt properly', () => {
  const robots = fs.readFileSync(path.join(ROOT, 'public', 'robots.txt'), 'utf8');
  assert.match(robots, /^Sitemap:\s+https:\/\/redpowe\.app\/sitemap\.xml$/m);
  assert.equal(/^Agentmap:/m.test(robots), false, 'robots.txt must not use non-standard Agentmap directive that Google Search Console flags');

  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.match(indexHtml, /<link\s+rel="ard"\s+href="\/\.well-known\/ard\.json"/i);

  const firebaseJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'firebase.json'), 'utf8')) as {
    hosting?: {
      ignore?: string[];
      headers?: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
    };
  };

  assert.ok(
    firebaseJson.hosting?.ignore?.includes('!**/.well-known/**'),
    'firebase.json must not ignore .well-known dotfiles'
  );
  const sources = (firebaseJson.hosting?.headers || []).map((h) => h.source);
  assert.ok(sources.includes('/llms.txt'), 'firebase.json should set headers for /llms.txt');
  assert.ok(sources.includes('/.well-known/ard.json'), 'firebase.json should set headers for /.well-known/ard.json');
});

test('index.html ProductGroup JSON-LD is valid and live reviews schema computes real ratings only', () => {
  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const match = indexHtml.match(
    /<script\s+id="rp-structured-data"\s+type="application\/ld\+json">([\s\S]*?)<\/script>/i,
  );
  assert.ok(match && match[1], 'index.html must include #rp-structured-data JSON-LD script');

  const jsonLd = JSON.parse(match[1]) as { '@graph': Array<Record<string, unknown>> };
  const productGroup = jsonLd['@graph'].find((n) => n['@type'] === 'ProductGroup');
  assert.ok(productGroup, 'JSON-LD @graph must include ProductGroup');
  const variants = productGroup.hasVariant as Array<{
    '@type'?: string;
    sku?: string;
    image?: string;
    description?: string;
    offers?: { price?: string; priceCurrency?: string };
  }>;
  assert.equal(Array.isArray(variants), true);
  assert.equal(variants.length, 12);
  const expectedSkus = [
    'RP-UC-60',
    'RP-UC-325',
    'RP-UC-660',
    'RP-UC-1800',
    'RP-UC-3850',
    'RP-UC-8100',
    'RP-KR-60',
    'RP-KR-195',
    'RP-KR-680',
    'RP-KR-1850',
    'RP-KR-3950',
    'RP-KR-8300',
  ];
  assert.deepEqual(
    variants.map((v) => v.sku),
    expectedSkus,
  );
  for (const variant of variants) {
    assert.equal(variant['@type'], 'Product');
    assert.ok(variant.sku && variant.image && variant.description && variant.offers);
    assert.equal(variant.offers?.priceCurrency, 'EGP');
    assert.match(variant.offers?.price || '', /^[0-9]+$/);
  }

  // Ensure llms.txt includes explicit EGP prices for all 12 Global & KR UC packs
  const llmsContent = fs.readFileSync(path.join(ROOT, 'public', 'llms.txt'), 'utf8');
  for (const expectedPrice of [
    '55 EGP',
    '250 EGP',
    '495 EGP',
    '1,225 EGP',
    '2,450 EGP',
    '4,900 EGP',
    '60 EGP',
    '155 EGP',
    '499 EGP',
    '1,225 EGP',
    '2,399 EGP',
    '4,750 EGP',
  ]) {
    assert.ok(llmsContent.includes(expectedPrice), `public/llms.txt must include ${expectedPrice}`);
  }

  // Empty reviews must never emit fake ratings
  assert.equal(buildLiveReviewsSchemaPayload([]), null);

  // Real reviews emit exact live average and count
  const livePayload = buildLiveReviewsSchemaPayload([
    {
      id: 'r1',
      nameAr: 'محمود',
      cityAr: 'مصر',
      packAr: '660 UC',
      deliveryMinutes: 10,
      commentAr: 'التجربة مضمونة وأسعار ممتازة',
      rating: 5,
      verifiedDateAr: 'اليوم',
    },
    {
      id: 'r2',
      nameAr: 'ابو علي',
      cityAr: 'مصر',
      packAr: '1,800 UC',
      deliveryMinutes: 10,
      commentAr: 'موقع ممتاز وسريع جداً',
      rating: 4,
      verifiedDateAr: 'اليوم',
    },
  ]);
  assert.ok(livePayload);
  assert.equal(livePayload.aggregateRating.ratingValue, '4.5');
  assert.equal(livePayload.aggregateRating.reviewCount, '2');
  assert.equal(livePayload.review.length, 2);

  // Fast REST parser extracts real Firestore review documents accurately
  const parsedRest = parseFirestoreReviewsRestPayload({
    documents: [
      {
        name: 'projects/red-power-pubg/databases/(default)/documents/reviews/doc1',
        fields: {
          nameAr: { stringValue: 'محمود' },
          commentAr: { stringValue: 'شحن ممتاز وسريع' },
          rating: { integerValue: '5' },
          packAr: { stringValue: '660 UC' },
          deliveryMinutes: { integerValue: '10' },
          createdAt: { timestampValue: '2026-12-25T03:54:16.205Z' },
        },
      },
    ],
  });
  assert.equal(parsedRest.length, 1);
  assert.equal(parsedRest[0].id, 'doc1');
  assert.equal(parsedRest[0].rating, 5);
});
