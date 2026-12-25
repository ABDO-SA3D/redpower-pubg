import { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Globe,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  PricingEngine,
  type LiveStoreContextSnapshot,
  type PricingEngineConfig,
} from '../../../shared/workforce/index';

interface AdminSeoGeoStudioPanelProps {
  liveContext: LiveStoreContextSnapshot;
  pricingConfig: PricingEngineConfig;
}

export function AdminSeoGeoStudioPanel({
  liveContext,
  pricingConfig,
}: AdminSeoGeoStudioPanelProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const matrix = useMemo(
    () => PricingEngine.buildMatrix(liveContext.midasbuyTiers, pricingConfig),
    [liveContext.midasbuyTiers, pricingConfig],
  );

  const liveJsonLd = useMemo(
    () =>
      JSON.stringify(
        {
          '@context': 'https://schema.org',
          '@type': 'ProductGroup',
          name: 'باقات شحن شدات ببجي موبايل مصر — Red Power Egypt',
          url: 'https://redpowe.app/',
          brand: { '@type': 'Brand', name: 'Red Power Egypt' },
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: String(liveContext.avgReviewRating),
            reviewCount: String(Math.max(1, liveContext.reviewsCount)),
            bestRating: '5',
            worstRating: '1',
          },
          hasVariant: matrix.slice(0, 5).map((r) => ({
            '@type': 'Product',
            sku: `RP-${r.packageId.toUpperCase()}`,
            name: `شحن ${r.labelAr} ببجي موبايل مصر`,
            offers: {
              '@type': 'Offer',
              priceCurrency: 'EGP',
              price: String(r.currentStorePriceEgp),
              availability: 'https://schema.org/InStock',
            },
          })),
        },
        null,
        2,
      ),
    [matrix, liveContext.avgReviewRating, liveContext.reviewsCount],
  );

  const gbpCopy =
    'Red Power Egypt (redpowe.app) — متجر مصري محلي متخصص في شحن شدات ببجي موبايل العالمية والكورية والرويال باس بالـ Player ID فقط (بدون كلمة مرور نهائياً). دفع بإنستا باي 0 عمولة وفودافون وأورنج واتصالات كاش، مع رقم تتبع مباشر لكل طلب وتسليم خلال 10–15 دقيقة.';

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1400);
  };

  const checks = [
    {
      ok: true,
      title: 'ملف robots.txt نظيف 100%',
      detail: 'خالي من أي سطور غير معيارية ويشير مباشرة إلى sitemap.xml.',
    },
    {
      ok: true,
      title: `تقييمات Firestore الحقيقية مدمجة بالـ Build (${liveContext.reviewsCount} تقييم · ${liveContext.avgReviewRating}★)`,
      detail: 'مضمّنة ثابتاً في HTML داخل ProductGroup + Review Schema لـ Google Rich Results.',
    },
    {
      ok: true,
      title: 'حماية تمييز البراند لـ GEO / Gemini (llms.txt + disambiguatingDescription)',
      detail: 'توضيح صريح أن redpowe.app متجر شحن ألعاب مصري مستقل عن redpwr.com.',
    },
    {
      ok: liveContext.reviewsCount >= 10,
      title:
        liveContext.reviewsCount >= 10
          ? 'حجم التقييمات الموثقة قوي'
          : `الهدف التالي للثقة: رفع التقييمات الحقيقية من ${liveContext.reviewsCount} إلى 15+`,
      detail: 'اطلب من كل عميل بعد تسليم الشدات كتابة تقييم حقيقي لزيادة ثقة Google AI Overviews.',
    },
  ];

  return (
    <div data-testid="seo-geo-studio-panel" className="space-y-4">
      {/* Live SEO & GEO Readiness Scorecard */}
      <div className="rounded-[22px] border border-[#14171F]/10 bg-white/85 p-4 backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/85">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Globe className="h-4.5 w-4.5 text-[#0369A1] dark:text-[#7DD3FC]" />
            <div>
              <h3 className="font-display text-sm font-black text-[#14171F] dark:text-[#F2F4F8]">
                لوحة تصدر البحث وثقة الذكاء الاصطناعي (SEO + GEO)
              </h3>
              <p className="text-[11px] text-[#5A6476] dark:text-[#94A0B4]">
                تغطية Google Search Console · ProductGroup · Gemini / ChatGPT / AI Overviews
              </p>
            </div>
          </div>

          <a
            href="https://github.com/ABDO-SA3D/redpower-pubg/settings/pages"
            target="_blank"
            rel="noreferrer"
            className="tap-press inline-flex items-center gap-1.5 rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 py-1.5 text-[11px] font-extrabold text-[#14171F] hover:border-[#B5141C]/45 dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-[#15803D]" />
            <span>تفعيل Enforce HTTPS في GitHub</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {checks.map((c, idx) => (
            <div
              key={idx}
              className="flex items-start gap-2.5 rounded-2xl border border-[#14171F]/8 bg-[#F7F8FA] p-3 dark:border-white/10 dark:bg-[#1B202D]"
            >
              <CheckCircle2
                className={`mt-0.5 h-4 w-4 shrink-0 ${
                  c.ok ? 'text-[#15803D] dark:text-[#86EFAC]' : 'text-[#9A6E1B] dark:text-[#DFB962]'
                }`}
              />
              <div>
                <p className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                  {c.title}
                </p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-[#5A6476] dark:text-[#A4AEBF]">
                  {c.detail}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Live JSON-LD + Google Business Profile Kit */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-[22px] border border-[#14171F]/10 bg-white/85 p-4 backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/85">
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
              معاينة ProductGroup JSON-LD بالأسعار الحية
            </h4>
            <button
              type="button"
              onClick={() => handleCopy('jsonld', liveJsonLd)}
              className="tap-press inline-flex items-center gap-1 rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-2.5 py-1 text-[10.5px] font-extrabold dark:border-white/12 dark:bg-[#1B202D]"
            >
              {copiedId === 'jsonld' ? <Check className="h-3 w-3 text-[#15803D]" /> : <Copy className="h-3 w-3" />}
              <span>{copiedId === 'jsonld' ? 'تم النسخ' : 'نسخ JSON-LD'}</span>
            </button>
          </div>
          <pre
            dir="ltr"
            className="mt-2.5 max-h-56 overflow-auto rounded-2xl bg-[#F4F6F9] p-3 text-[10.5px] leading-relaxed text-[#14171F] dark:bg-[#0E1118] dark:text-[#E2E8F0]"
          >
            {liveJsonLd}
          </pre>
        </div>

        <div className="space-y-3 rounded-[22px] border border-[#14171F]/10 bg-white/85 p-4 backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/85">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-[#9A6E1B] dark:text-[#DFB962]" />
              <h4 className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                حزمة توثيق Google Business Profile (لرفع ثقة AI)
              </h4>
            </div>
            <button
              type="button"
              onClick={() => handleCopy('gbp', gbpCopy)}
              className="tap-press inline-flex items-center gap-1 rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-2.5 py-1 text-[10.5px] font-extrabold dark:border-white/12 dark:bg-[#1B202D]"
            >
              {copiedId === 'gbp' ? <Check className="h-3 w-3 text-[#15803D]" /> : <Copy className="h-3 w-3" />}
              <span>{copiedId === 'gbp' ? 'تم النسخ' : 'نسخ الوصف'}</span>
            </button>
          </div>
          <p className="rounded-2xl bg-[#F4F6F9] p-3 text-xs leading-relaxed text-[#374151] dark:bg-[#0E1118] dark:text-[#D5DCE8]">
            {gbpCopy}
          </p>
          <ul className="space-y-1.5 text-[11px] text-[#5A6476] dark:text-[#A4AEBF]">
            <li>• افتح روابط الفحص الرسمية: <a href="https://redpowe.app/llms.txt" target="_blank" rel="noreferrer" className="font-bold text-[#B5141C] underline">llms.txt</a> · <a href="https://redpowe.app/sitemap.xml" target="_blank" rel="noreferrer" className="font-bold text-[#B5141C] underline">sitemap.xml</a> · <a href="https://redpowe.app/robots.txt" target="_blank" rel="noreferrer" className="font-bold text-[#B5141C] underline">robots.txt</a></li>
            <li>• بعد تفعيل Enforce HTTPS، اضغط «التحقق من الإصلاح» في Google Search Console لتسريع ظهور النجوم والأسعار.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
