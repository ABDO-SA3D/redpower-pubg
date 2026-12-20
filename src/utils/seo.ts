import type { PolicyKey } from './storeData';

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
