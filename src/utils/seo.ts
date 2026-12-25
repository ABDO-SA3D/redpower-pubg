import type { CustomerReview, PolicyKey } from './storeData';

export type SeoViewKey = 'home' | 'topup' | 'track' | 'account' | 'admin' | 'policy';

interface ViewSeoConfig {
  title: string;
  description: string;
  robots: string;
  canonicalPath?: string;
}

const POLICY_SEO_MAP: Record<PolicyKey, { title: string; description: string }> = {
  faq: {
    title: 'الأسئلة الشائعة عن شحن شدات ببجي مصر — Red Power Egypt',
    description:
      'إجابات شاملة حول شحن شدات ببجي موبايل العالمية والكورية بالـ ID، مدة التسليم، إنستا باي وفودافون كاش ومتابعة الطلبات.',
  },
  refund: {
    title: 'سياسة الاسترداد والإلغاء — Red Power Egypt',
    description:
      'سياسة الاسترداد ومراجعة التحويلات في متجر Red Power Egypt لشحن شدات ببجي موبايل.',
  },
  terms: {
    title: 'الشروط والأحكام — Red Power Egypt',
    description: 'شروط استخدام متجر Red Power Egypt لشحن شدات ببجي موبايل والرويال باس داخل مصر.',
  },
  privacy: {
    title: 'سياسة الخصوصية وحماية البيانات — Red Power Egypt',
    description:
      'كيف نحمي بياناتك وإيصالات التحويل في Red Power Egypt — شحن بالـ ID فقط بدون كلمة مرور.',
  },
};

function getSeoForView(view: SeoViewKey, policyKey?: PolicyKey): ViewSeoConfig {
  switch (view) {
    case 'topup':
      return {
        title: 'اشحن شدات ببجي موبايل الآن بالـ ID — Red Power Egypt',
        description:
          'اختر نسخة ببجي العالمية أو الكورية، أدخل رقم الـ ID واختر باقة الشدات وادفع بإنستا باي أو المحافظ المصرية مع تنفيذ خلال 10–15 دقيقة.',
        robots: 'index, follow',
        canonicalPath: '/',
      };
    case 'track':
      return {
        title: 'متابعة حالة طلب شحن شدات ببجي — Red Power Egypt',
        description:
          'تابع حالة طلب شحن شدات ببجي موبايل لحظة بلحظة باستخدام كود العملية (RP-XXXX) أو مسح الـ QR Code.',
        robots: 'index, follow',
        canonicalPath: '/',
      };
    case 'account':
      return {
        title: 'حسابي وطلباتي — Red Power Egypt',
        description: 'إدارة طلبات شحن ببجي موبايل والكوبونات الخاصة بك في متجر Red Power Egypt.',
        robots: 'noindex, follow',
        canonicalPath: '/',
      };
    case 'admin':
      return {
        title: 'لوحة الإدارة — Red Power',
        description: 'لوحة إدارة الطلبات والمتجر.',
        robots: 'noindex, nofollow',
      };
    case 'policy': {
      const key = policyKey ?? 'faq';
      const policy = POLICY_SEO_MAP[key];
      return {
        title: policy.title,
        description: policy.description,
        robots: 'index, follow',
        canonicalPath: `/#policy-${key}`,
      };
    }
    default:
      return {
        title: 'Red Power Egypt — شحن شدات ببجي موبايل مصر بالـ ID | إنستا باي وفودافون كاش',
        description:
          'اشحن شدات ببجي موبايل العالمية والكورية (PUBG Mobile UC) في مصر عبر Red Power بالـ ID فقط بدون كلمة مرور. دفع فوري عبر إنستا باي وفودافون كاش وأورانج واتصالات وWE Pay مع متابعة لحظية وتسليم خلال 10–15 دقيقة.',
        robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
        canonicalPath: '/',
      };
  }
}

function setMetaContent(selector: string, content: string): void {
  const el = document.querySelector<HTMLMetaElement>(selector);
  if (el) el.setAttribute('content', content);
}

export function applyViewSeo(view: SeoViewKey, policyKey?: PolicyKey): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  const cfg = getSeoForView(view, policyKey);

  document.title = cfg.title;
  setMetaContent('meta[name="description"]', cfg.description);
  setMetaContent('meta[name="robots"]', cfg.robots);
  setMetaContent('meta[property="og:title"]', cfg.title);
  setMetaContent('meta[property="og:description"]', cfg.description);
  setMetaContent('meta[name="twitter:title"]', cfg.title);
  setMetaContent('meta[name="twitter:description"]', cfg.description);

  const origin = window.location.origin;
  if (cfg.canonicalPath) {
    const canonicalUrl = `${origin}${cfg.canonicalPath}`;
    const linkCanonical = document.getElementById('link-canonical') as HTMLLinkElement | null;
    if (linkCanonical) linkCanonical.href = canonicalUrl;
  }
}

export interface LiveReviewsSchemaPayload {
  aggregateRating: {
    '@type': 'AggregateRating';
    ratingValue: string;
    reviewCount: string;
    bestRating: string;
    worstRating: string;
  };
  review: Array<{
    '@type': 'Review';
    author: { '@type': 'Person'; name: string };
    reviewRating: {
      '@type': 'Rating';
      ratingValue: string;
      bestRating: string;
      worstRating: string;
    };
    reviewBody: string;
  }>;
}

/**
 * Builds Schema.org `aggregateRating` & `review` strictly from live published
 * customer reviews displayed on the page. Returns `null` when no real reviews exist.
 */
export function buildLiveReviewsSchemaPayload(
  reviews: readonly CustomerReview[],
): LiveReviewsSchemaPayload | null {
  const valid = reviews.filter(
    (r) =>
      typeof r.rating === 'number' &&
      Number.isFinite(r.rating) &&
      r.rating >= 1 &&
      r.rating <= 5 &&
      r.nameAr.trim().length > 0 &&
      r.commentAr.trim().length > 0,
  );
  if (valid.length === 0) return null;

  const avg = valid.reduce((sum, r) => sum + r.rating, 0) / valid.length;
  return {
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: avg.toFixed(1),
      reviewCount: String(valid.length),
      bestRating: '5',
      worstRating: '1',
    },
    review: valid.slice(0, 5).map((r) => ({
      '@type': 'Review',
      author: {
        '@type': 'Person',
        name: r.nameAr.trim().slice(0, 60),
      },
      reviewRating: {
        '@type': 'Rating',
        ratingValue: String(Math.round(r.rating)),
        bestRating: '5',
        worstRating: '1',
      },
      reviewBody: r.commentAr.trim().slice(0, 280),
    })),
  };
}

/**
 * Dynamically synchronizes live Firestore reviews into the homepage ProductGroup JSON-LD
 * using Googlebot-recommended fresh `<script>` replacement (`createElement` + `replaceWith`)
 * so crawlers always parse exact parity between visible reviews and structured data.
 */
export function syncReviewsStructuredData(reviews: readonly CustomerReview[]): void {
  if (typeof document === 'undefined') return;
  const scriptEl = document.getElementById('rp-structured-data');
  if (!scriptEl?.textContent) return;

  try {
    const parsed = JSON.parse(scriptEl.textContent) as {
      '@graph'?: Array<Record<string, unknown>>;
    };
    if (!Array.isArray(parsed['@graph'])) return;

    const payload = buildLiveReviewsSchemaPayload(reviews);
    let updated = false;

    for (const node of parsed['@graph']) {
      if (node['@type'] === 'ProductGroup') {
        if (payload) {
          node.aggregateRating = payload.aggregateRating;
          node.review = payload.review;
        } else {
          delete node.aggregateRating;
          delete node.review;
        }
        updated = true;
      }
    }

    if (updated) {
      const freshScript = document.createElement('script');
      freshScript.id = 'rp-structured-data';
      freshScript.type = 'application/ld+json';
      freshScript.textContent = JSON.stringify(parsed);
      scriptEl.replaceWith(freshScript);
    }
  } catch {
    // Keep existing static JSON-LD untouched if malformed
  }
}
