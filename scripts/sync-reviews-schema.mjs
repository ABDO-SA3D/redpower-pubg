import fs from 'node:fs';
import path from 'node:path';

const DIST_INDEX_PATH = path.join(process.cwd(), 'dist', 'index.html');
const FIRESTORE_REVIEWS_URL =
  'https://firestore.googleapis.com/v1/projects/red-power-pubg/databases/(default)/documents/reviews?pageSize=50';

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function fetchRealPublishedReviews() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(FIRESTORE_REVIEWS_URL, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) return [];
    const data = await res.json();
    const docs = Array.isArray(data?.documents) ? data.documents : [];
    const reviews = [];

    for (const doc of docs) {
      const f = doc?.fields;
      if (!f) continue;
      const nameAr = String(f.nameAr?.stringValue ?? '').trim();
      const commentAr = String(f.commentAr?.stringValue ?? '').trim();
      const rawRating =
        typeof f.rating?.doubleValue === 'number'
          ? f.rating.doubleValue
          : Number(f.rating?.integerValue ?? 0);
      const rating = Math.round(rawRating);
      if (nameAr.length < 2 || commentAr.length < 4 || !Number.isFinite(rating) || rating < 1 || rating > 5) {
        continue;
      }
      const createdIso = String(f.createdAt?.timestampValue || doc.createTime || '');
      const datePublished = /^\d{4}-\d{2}-\d{2}/.test(createdIso) ? createdIso.slice(0, 10) : undefined;
      reviews.push({
        nameAr: nameAr.slice(0, 60),
        commentAr: commentAr.slice(0, 280),
        rating,
        datePublished,
        sortTs: createdIso ? Date.parse(createdIso) || 0 : 0,
      });
    }

    return reviews.sort((a, b) => b.sortTs - a.sortTs);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  if (!fs.existsSync(DIST_INDEX_PATH)) {
    console.log('[sync-reviews-schema] dist/index.html not found; skipping.');
    return;
  }

  const reviews = await fetchRealPublishedReviews();
  if (reviews.length === 0) {
    console.log('[sync-reviews-schema] No published Firestore reviews fetched; leaving dist/index.html clean.');
    return;
  }

  const html = fs.readFileSync(DIST_INDEX_PATH, 'utf8');
  const scriptRegex =
    /(<script\s+id="rp-structured-data"\s+type="application\/ld\+json">)([\s\S]*?)(<\/script>)/i;
  const match = html.match(scriptRegex);
  if (!match) {
    console.log('[sync-reviews-schema] #rp-structured-data tag not found; skipping.');
    return;
  }

  const jsonLd = JSON.parse(match[2]);
  if (!Array.isArray(jsonLd['@graph'])) return;

  const avg = (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1);
  const aggregateRating = {
    '@type': 'AggregateRating',
    ratingValue: avg,
    reviewCount: String(reviews.length),
    bestRating: '5',
    worstRating: '1',
  };
  const reviewList = reviews.slice(0, 5).map((r) => ({
    '@type': 'Review',
    author: { '@type': 'Person', name: r.nameAr },
    reviewRating: {
      '@type': 'Rating',
      ratingValue: String(r.rating),
      bestRating: '5',
      worstRating: '1',
    },
    ...(r.datePublished ? { datePublished: r.datePublished } : {}),
    reviewBody: r.commentAr,
  }));

  for (const node of jsonLd['@graph']) {
    if (node['@type'] === 'ProductGroup') {
      node.aggregateRating = aggregateRating;
      node.review = reviewList;
    }
  }

  let updatedHtml = html.replace(scriptRegex, `$1\n${JSON.stringify(jsonLd)}\n    $3`);

  // Also mirror the exact real reviews inside <noscript> so non-JS crawlers see matching visible content
  const noscriptReviewsHtml = [
    `<h2>تقييمات العملاء (${reviews.length} تقييم · متوسط ${avg} من 5)</h2>`,
    '<ul>',
    ...reviews
      .slice(0, 5)
      .map(
        (r) =>
          `<li><strong>${escapeHtml(r.nameAr)}</strong> (${r.rating}/5): ${escapeHtml(r.commentAr)}</li>`,
      ),
    '</ul>',
  ].join('');
  updatedHtml = updatedHtml.replace('</main>\n    </noscript>', `${noscriptReviewsHtml}\n      </main>\n    </noscript>`);

  fs.writeFileSync(DIST_INDEX_PATH, updatedHtml, 'utf8');
  console.log(
    `[sync-reviews-schema] Synced ${reviews.length} live Firestore reviews (avg ${avg}/5) into dist/index.html ProductGroup JSON-LD.`,
  );
}

main();
