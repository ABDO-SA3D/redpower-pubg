import type { CustomerReview } from '../utils/storeData';

const FIRESTORE_REVIEWS_REST_URL =
  'https://firestore.googleapis.com/v1/projects/red-power-pubg/databases/(default)/documents/reviews?pageSize=50';

interface FirestoreRestValue {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  timestampValue?: string;
}

interface FirestoreRestDoc {
  name?: string;
  createTime?: string;
  fields?: Record<string, FirestoreRestValue>;
}

function readStr(fields: Record<string, FirestoreRestValue> | undefined, key: string, fallback = ''): string {
  const val = fields?.[key]?.stringValue;
  return typeof val === 'string' ? val : fallback;
}

function readNum(fields: Record<string, FirestoreRestValue> | undefined, key: string, fallback: number): number {
  const f = fields?.[key];
  if (!f) return fallback;
  if (typeof f.doubleValue === 'number' && Number.isFinite(f.doubleValue)) return f.doubleValue;
  if (typeof f.integerValue === 'string') {
    const n = Number(f.integerValue);
    if (Number.isFinite(n)) return n;
  }
  return fallback;
}

function formatRestDateAr(iso?: string): string {
  if (!iso) return 'حديثاً';
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return 'حديثاً';
  const diffDays = Math.floor((Date.now() - ts) / 86_400_000);
  if (diffDays <= 0) return 'اليوم';
  if (diffDays === 1) return 'أمس';
  return new Date(ts).toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' });
}

export function parseFirestoreReviewsRestPayload(raw: unknown): CustomerReview[] {
  const docs = (raw as { documents?: FirestoreRestDoc[] } | null)?.documents;
  if (!Array.isArray(docs)) return [];

  const parsed: Array<CustomerReview & { _sortTs: number }> = [];
  for (const doc of docs) {
    const fields = doc.fields;
    if (!fields) continue;
    const id = doc.name ? doc.name.slice(doc.name.lastIndexOf('/') + 1) : '';
    const nameAr = readStr(fields, 'nameAr').trim();
    const commentAr = readStr(fields, 'commentAr').trim();
    const rating = Math.max(1, Math.min(5, Math.round(readNum(fields, 'rating', 5))));
    if (!id || nameAr.length < 2 || commentAr.length < 4) continue;

    const createdIso = fields.createdAt?.timestampValue || doc.createTime || '';
    const sortTs = createdIso ? Date.parse(createdIso) || 0 : 0;

    parsed.push({
      id,
      authorUid: readStr(fields, 'authorUid') || undefined,
      nameAr,
      cityAr: readStr(fields, 'cityAr', 'مصر') || 'مصر',
      packAr: readStr(fields, 'packAr', 'شدات UC') || 'شدات UC',
      deliveryMinutes: Math.max(1, Math.min(60, Math.round(readNum(fields, 'deliveryMinutes', 10)))),
      commentAr,
      rating,
      verifiedDateAr: formatRestDateAr(createdIso),
      source: 'cloud',
      _sortTs: sortTs,
    });
  }

  return parsed
    .sort((a, b) => b._sortTs - a._sortTs)
    .map(({ _sortTs: _unused, ...review }) => review);
}

/**
 * Lightweight zero-SDK Firestore REST fetcher (~80ms) for public `/reviews`.
 * Hydrates visible reviews & JSON-LD structured data immediately for both users and Googlebot
 * without waiting on the 418 kB Firebase Firestore SDK bundle.
 */
export async function fetchPublicReviewsFast(timeoutMs = 4500): Promise<CustomerReview[] | null> {
  if (typeof fetch === 'undefined') return null;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const res = await fetch(FIRESTORE_REVIEWS_REST_URL, {
      headers: { Accept: 'application/json' },
      signal: controller?.signal,
    });
    if (!res.ok) return null;
    const json = (await res.json()) as unknown;
    return parseFirestoreReviewsRestPayload(json);
  } catch {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}
