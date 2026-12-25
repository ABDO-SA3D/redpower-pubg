import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const PUBLIC_DIR = path.join(ROOT, 'public');
const SITE_ORIGIN = 'https://redpowe.app';
const TODAY = new Date().toISOString().slice(0, 10);

const GLOBAL_PRICES = [
  { pack: '60 UC', bonus: '—', total: '60 UC', priceEgp: 55, note: 'باقة البداية السريعة' },
  { pack: '300 + 25 UC', bonus: '25 UC', total: '325 UC', priceEgp: 250, note: 'الباقة الأساسية' },
  { pack: '600 + 60 UC', bonus: '60 UC', total: '660 UC', priceEgp: 495, note: 'الأكثر طلباً في مصر' },
  { pack: '1,500 + 300 UC', bonus: '300 UC', total: '1,800 UC', priceEgp: 1225, note: 'باقة VIP الذهبية' },
  { pack: '3,000 + 850 UC', bonus: '850 UC', total: '3,850 UC', priceEgp: 2450, note: 'توفير مرتفع للشدات' },
  { pack: '6,000 + 2,100 UC', bonus: '2,100 UC', total: '8,100 UC', priceEgp: 4850, note: 'أفضل قيمة لكل شدة' },
];

const KR_PRICES = [
  { pack: '60 UC كورية', bonus: 'مباشر بالـ ID', total: '60 UC', priceEgp: 65, note: 'ببجي الكورية PUBG KR' },
  { pack: '195 UC كورية', bonus: 'مباشر بالـ ID', total: '195 UC', priceEgp: 195, note: 'باقة سريعة' },
  { pack: '680 UC كورية', bonus: 'الأكثر مبيعاً', total: '680 UC', priceEgp: 545, note: 'شحن فوري' },
  { pack: '1,850 UC كورية', bonus: 'VIP كورية', total: '1,850 UC', priceEgp: 1390, note: 'توفير إضافي' },
];

export const LANDING_PAGES = [
  {
    slug: 'pubg-uc-instapay-egypt',
    title: 'شحن شدات ببجي بإنستا باي في مصر (0 ج.م عمولة) — Red Power Egypt',
    h1: 'شحن شدات ببجي موبايل بإنستا باي في مصر بدون عمولة',
    description:
      'اشحن شدات ببجي العالمية والكورية عبر إنستا باي (InstaPay) بـ 0 ج.م عمولة وبالـ ID فقط بدون كلمة مرور مع تسليم فوري خلال 10–15 دقيقة في مصر.',
    keywords:
      'شحن شدات ببجي انستا باي, شحن ببجي انستا باي مصر, شراء شدات ببجي انستا باي بدون عمولة, Red Power Egypt',
    lead: 'وفّر رسوم التحويل واشحن شدات ببجي موبايل (UC) مباشرة على حسابك بالـ ID فقط باستخدام إنستا باي بعمولة 0 ج.م وتأكيد فوري خلال 10–15 دقيقة.',
    prices: GLOBAL_PRICES,
    steps: [
      'ادخل إلى المتجر الرسمي واختر ببجي العالمية أو الكورية ثم أدخل رقم الـ Player ID فقط.',
      'اختر باقة الشدات المناسبة (مثل 325 UC أو 660 UC الأكثر طلباً أو 1,800 UC VIP).',
      'حوّل المبلغ عبر إنستا باي بدون أي عمولة وارفع صورة الإيصال ليصلك الشحن خلال 10–15 دقيقة.',
    ],
    faqs: [
      {
        q: 'هل يوجد عمولة عند شحن شدات ببجي بإنستا باي في Red Power؟',
        a: 'لا، التحويل عبر إنستا باي (InstaPay) مجاني تماماً بعمولة 0 ج.م على جميع باقات الشدات والرويال باس.',
      },
      {
        q: 'هل أحتاج لمشاركة كلمة مرور حساب ببجي؟',
        a: 'أبداً، جميع عمليات الشحن تتم برقم الـ Player ID فقط لضمان أمان حسابك بنسبة 100%.',
      },
      {
        q: 'كم يستغرق وصول الشدات بعد التحويل؟',
        a: 'يتم التحقق من الإيصال وتنفيذ الشحن خلال 10 إلى 15 دقيقة مع إمكانية متابعة الطلب لحظياً بكود RP-XXXX.',
      },
    ],
  },
  {
    slug: 'pubg-uc-vodafone-cash',
    title: 'شحن شدات ببجي فودافون كاش والمحافظ المصرية بالـ ID — Red Power Egypt',
    h1: 'شحن شدات ببجي فودافون كاش وأورانج واتصالات وWE Pay',
    description:
      'اشحن شدات ببجي موبايل في مصر عبر فودافون كاش وأورانج كاش واتصالات e& وWE Pay بالـ ID فقط بدون فيزا، مع تتبع لحظي وتسليم خلال 10–15 دقيقة.',
    keywords:
      'شحن شدات ببجي فودافون كاش, شحن ببجي اتصالات كاش, شحن شدات ببجي اورانج كاش, شحن ببجي WE Pay مصر',
    lead: 'لا تحتاج لبطاقة بنكية أو فيزا دولية — اشحن شدات ببجي موبايل والرويال باس في مصر عبر فودافون كاش وجميع المحافظ الإلكترونية المصرية بأمان تام.',
    prices: GLOBAL_PRICES,
    steps: [
      'أدخل رقم الـ ID الخاص بك في ببجي وتأكد من ظهور اسم حسابك الصحيح.',
      'اختر الباقة المطلوبة وحدد وسيلة الدفع (فودافون كاش، أورانج كاش، اتصالات كاش، أو WE Pay).',
      'أتمّ التحويل (+5 ج.م رسوم محفظة) وارفع صورة التأكيد لتحصل على كود تتبع فوري وتستلم الشدات خلال دقائق.',
    ],
    faqs: [
      {
        q: 'ما هي المحافظ الإلكترونية المدعومة في مصر؟',
        a: 'ندعم فودافون كاش، أورانج كاش، اتصالات كاش (e& Cash)، وWE Pay بالإضافة إلى إنستا باي بدون عمولة.',
      },
      {
        q: 'كيف أتابع حالة طلبي بعد التحويل؟',
        a: 'تحصل فور تأكيد الطلب على كود تتبع بصيغة RP-XXXX يمكنك إدخاله في صفحة «متابعة طلب» بدون الحاجة لتسجيل حساب.',
      },
    ],
  },
  {
    slug: 'pubg-kr-egypt',
    title: 'شحن شدات ببجي الكورية PUBG KR في مصر بالـ ID — Red Power Egypt',
    h1: 'شحن شدات وعروض ببجي الكورية (PUBG Mobile KR) في مصر',
    description:
      'متجر مصري متخصص لشحن شدات ببجي الكورية PUBG KR والميداليات بالـ ID فقط عبر إنستا باي وفودافون كاش بأسعار مصرية محدثة وتنفيذ سريع.',
    keywords:
      'شحن ببجي الكورية مصر, شدات ببجي الكورية فودافون كاش, شحن PUBG KR انستا باي, اسعار شدات ببجي الكورية',
    lead: 'اشحن حسابك في ببجي الكورية (PUBG Mobile KR) بسهولة تامة من داخل مصر عبر إنستا باي أو فودافون كاش بالـ ID فقط بدون الحاجة لحساب كوري أو فيزا.',
    prices: KR_PRICES,
    steps: [
      'اختر قسم «ببجي الكورية PUBG KR» من صفحة الشحن وأدخل رقم الـ ID الكوري.',
      'اختر باقة الشدات الكورية أو عروض البونص والميداليات المناسبة لك.',
      'ادفع عبر إنستا باي أو المحفظة الإلكترونية واستلم الشدات خلال 10–15 دقيقة.',
    ],
    faqs: [
      {
        q: 'هل الشحن لببجي الكورية آمن ويتم بالـ ID فقط؟',
        a: 'نعم، الشحن يتم برقم معرف اللاعب في ببجي الكورية فقط بدون أي بيانات دخول.',
      },
      {
        q: 'هل تتوفر عروض البونص والميداليات لببجي الكورية؟',
        a: 'نعم، نوفر باقات UC الكورية مع عروض البونص الموسمية المحدثة يومياً.',
      },
    ],
  },
  {
    slug: 'pubg-royale-pass-egypt',
    title: 'شحن الرويال باس وعضويات Prime في ببجي مصر — Red Power Egypt',
    h1: 'شحن الرويال باس (Royale Pass) وعضويات Prime في مصر',
    description:
      'فعّل الرويال باس وعضويات Prime وPrime Plus في ببجي موبايل داخل مصر بالـ ID فقط عبر إنستا باي وفودافون كاش مع تسليم فوري مضمون.',
    keywords:
      'شحن رويال باس ببجي مصر, سعر الرويال باس ببجي مصر, شحن Prime Plus ببجي فودافون كاش, رويال باس انستا باي',
    lead: 'احصل على الرويال باس الجديد وعضويات Prime وPrime Plus بأفضل سعر في مصر مع شحن فوري وآمن بالـ ID خلال 10–15 دقيقة.',
    prices: GLOBAL_PRICES.slice(1, 5),
    steps: [
      'اضغط «اشحن الآن» واختر تبويب الرويال باس أو Prime أو باقة 325 / 660 UC.',
      'أدخل رقم الـ Player ID وتحقق من اسم الحساب داخل اللعبة.',
      'ادفع بإنستا باي (0 عمولة) أو محفظتك الإلكترونية واستمتع بالموسم الجديد فوراً.',
    ],
    faqs: [
      {
        q: 'ما هي أفضل باقة لتفعيل الرويال باس؟',
        a: 'باقة 325 UC أو 660 UC (الأكثر طلباً في مصر) تتيح لك تفعيل الرويال باس الكامل بسهولة.',
      },
      {
        q: 'هل يوجد ضمان استرجاع في حال حدوث مشكلة؟',
        a: 'نعم، نضمن استرداد كامل المبلغ بدون أي خصومات إذا تعذر تنفيذ الشحن خلال 30 دقيقة لأي سبب تقني.',
      },
    ],
  },
  {
    slug: 'pubg-uc-prices-egypt',
    title: 'أسعار شدات ببجي موبايل في مصر 2026 المحدثة — Red Power Egypt',
    h1: 'جدول أسعار شدات ببجي موبايل في مصر (العالمية والكورية)',
    description:
      'اطلع على أحدث أسعار شدات ببجي موبايل في مصر بالجنيه المصري (60 UC حتى 8,100 UC) مع مقارنة إنستا باي وفودافون كاش وكود الخصم الفوري.',
    keywords:
      'اسعار شدات ببجي مصر 2026, سعر 60 شدة ببجي مصر, سعر 660 شدة ببجي مصر, سعر 1800 شدة ببجي مصر',
    lead: 'قائمة الأسعار الرسمية المحدثة لشحن شدات ببجي موبايل في مصر عبر Red Power Egypt — ادفع بالجنيه المصري عبر إنستا باي أو فودافون كاش بالـ ID فقط.',
    prices: GLOBAL_PRICES,
    steps: [
      'قارن باقات الشدات والبونص في الجدول أدناه واختر الباقة الأنسب لميزانيتك.',
      'اضغط «اشحن الآن» للاستفادة من كود الخصم RP10 أو كوبونات العملاء الدائمين.',
      'استلم شداتك خلال 10–15 دقيقة مع بطاقة تأكيد رسمية ومتابعة لحظية.',
    ],
    faqs: [
      {
        q: 'كم سعر 660 شدة ببجي في مصر؟',
        a: 'سعر باقة 660 UC (600 + 60 شدة هدية) هو 495 ج.م عبر إنستا باي بدون عمولة في Red Power Egypt.',
      },
      {
        q: 'كم سعر 1,800 شدة ببجي VIP في مصر؟',
        a: 'سعر باقة 1,800 UC (1,500 + 300 شدة هدية) هو 1,225 ج.م مع أولوية تنفيذ VIP.',
      },
    ],
  },
];

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderLandingPageHtml(page) {
  const canonical = `${SITE_ORIGIN}/${page.slug}/`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Red Power Egypt', item: `${SITE_ORIGIN}/` },
          { '@type': 'ListItem', position: 2, name: page.h1, item: canonical },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: page.faqs.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      },
      {
        '@type': 'ItemList',
        name: page.h1,
        itemListElement: page.prices.map((row, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          item: {
            '@type': 'Product',
            name: `شحن ${row.total} — ${row.note}`,
            brand: { '@type': 'Brand', name: 'PUBG Mobile' },
            offers: {
              '@type': 'Offer',
              priceCurrency: 'EGP',
              price: String(row.priceEgp),
              availability: 'https://schema.org/InStock',
              url: `${SITE_ORIGIN}/`,
            },
          },
        })),
      },
    ],
  };

  const otherLinks = LANDING_PAGES.filter((p) => p.slug !== page.slug)
    .map(
      (p) =>
        `<a href="/${p.slug}/" class="guide-link">${escapeHtml(p.h1)}</a>`,
    )
    .join('\n          ');

  const rowsHtml = page.prices
    .map(
      (row) => `<tr>
            <td><strong>${escapeHtml(row.pack)}</strong></td>
            <td>${escapeHtml(row.bonus)}</td>
            <td class="price">${row.priceEgp.toLocaleString('en-US')} ج.م</td>
            <td>${escapeHtml(row.note)}</td>
          </tr>`,
    )
    .join('\n          ');

  const stepsHtml = page.steps
    .map((step, i) => `<li><span class="step-num">${i + 1}</span><span>${escapeHtml(step)}</span></li>`)
    .join('\n          ');

  const faqsHtml = page.faqs
    .map(
      (f) => `<details class="faq-item">
          <summary>${escapeHtml(f.q)}</summary>
          <p>${escapeHtml(f.a)}</p>
        </details>`,
    )
    .join('\n        ');

  return `<!doctype html>
<html lang="ar" dir="rtl">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#8C0C10" />
    <title>${escapeHtml(page.title)}</title>
    <meta name="description" content="${escapeHtml(page.description)}" />
    <meta name="keywords" content="${escapeHtml(page.keywords)}" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <link rel="canonical" href="${canonical}" />
    <link rel="alternate" hreflang="ar-EG" href="${canonical}" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <meta property="og:site_name" content="Red Power Egypt" />
    <meta property="og:locale" content="ar_EG" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="${canonical}" />
    <meta property="og:title" content="${escapeHtml(page.title)}" />
    <meta property="og:description" content="${escapeHtml(page.description)}" />
    <meta property="og:image" content="${SITE_ORIGIN}/og-cover.png" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(page.title)}" />
    <meta name="twitter:description" content="${escapeHtml(page.description)}" />
    <meta name="twitter:image" content="${SITE_ORIGIN}/og-cover.png" />
    <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
    <style>
      :root { --crimson: #9E0E14; --crimson-dark: #6D080D; --bg: #0B0D12; --card: #141822; --text: #F2F4F8; --muted: #A8B1C2; }
      * { box-sizing: border-box; }
      body { margin: 0; font-family: system-ui, -apple-system, 'Segoe UI', Tahoma, sans-serif; background: var(--bg); color: var(--text); line-height: 1.75; }
      .wrap { max-width: 920px; margin: 0 auto; padding: 24px 18px 64px; }
      header { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-bottom: 18px; border-bottom: 1px solid rgba(255,255,255,.1); }
      .brand { font-weight: 900; font-size: 1.15rem; color: #fff; text-decoration: none; }
      .brand span { color: #EF4444; }
      .btn { display: inline-flex; align-items: center; justify-content: center; padding: 11px 22px; border-radius: 12px; font-weight: 800; text-decoration: none; color: #fff; background: linear-gradient(135deg, #C8141C, #8C0C10); }
      .btn-outline { background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.16); }
      .hero { margin-top: 28px; padding: 28px; border-radius: 22px; background: linear-gradient(145deg, rgba(158,14,20,.28), rgba(20,24,34,.95)); border: 1px solid rgba(239,68,68,.25); }
      h1 { margin: 0 0 12px; font-size: clamp(1.5rem, 3.2vw, 2.2rem); line-height: 1.35; }
      .lead { color: #D7DCE6; margin: 0 0 20px; font-size: 1rem; }
      .cta-row { display: flex; flex-wrap: wrap; gap: 12px; }
      section { margin-top: 28px; padding: 22px; border-radius: 20px; background: var(--card); border: 1px solid rgba(255,255,255,.08); }
      h2 { margin: 0 0 14px; font-size: 1.2rem; }
      table { width: 100%; border-collapse: collapse; font-size: .95rem; }
      th, td { padding: 12px 10px; border-bottom: 1px solid rgba(255,255,255,.08); text-align: right; }
      th { color: var(--muted); font-size: .85rem; }
      .price { color: #4ADE80; font-weight: 900; white-space: nowrap; }
      ol.steps { list-style: none; padding: 0; margin: 0; display: grid; gap: 12px; }
      ol.steps li { display: flex; align-items: flex-start; gap: 12px; background: rgba(255,255,255,.03); padding: 12px 14px; border-radius: 14px; }
      .step-num { width: 28px; height: 28px; border-radius: 8px; background: var(--crimson); color: #fff; font-weight: 900; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
      .faq-item { border: 1px solid rgba(255,255,255,.08); border-radius: 14px; padding: 12px 16px; margin-bottom: 10px; background: rgba(255,255,255,.02); }
      .faq-item summary { cursor: pointer; font-weight: 800; }
      .faq-item p { margin: 8px 0 0; color: var(--muted); font-size: .93rem; }
      .guides-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; }
      .guide-link { display: block; padding: 12px 14px; border-radius: 14px; background: rgba(255,255,255,.04); border: 1px solid rgba(255,255,255,.08); color: #F2F4F8; text-decoration: none; font-weight: 700; font-size: .9rem; }
      .guide-link:hover { border-color: #EF4444; }
      footer { margin-top: 32px; text-align: center; color: var(--muted); font-size: .85rem; }
    </style>
  </head>
  <body>
    <div class="wrap">
      <header>
        <a href="/" class="brand">Red <span>Power</span> Egypt</a>
        <a href="/" class="btn">اشحن الآن بالـ ID</a>
      </header>

      <main>
        <div class="hero">
          <h1>${escapeHtml(page.h1)}</h1>
          <p class="lead">${escapeHtml(page.lead)}</p>
          <div class="cta-row">
            <a href="/" class="btn">ابدأ الشحن الآن (10–15 دقيقة)</a>
            <a href="/#payment-section" class="btn btn-outline">طرق الدفع داخل مصر</a>
          </div>
        </div>

        <section>
          <h2>باقات وأسعار الشحن المحدثة في مصر</h2>
          <div style="overflow-x:auto">
            <table>
              <thead>
                <tr>
                  <th>الباقة</th>
                  <th>البونص / التفاصيل</th>
                  <th>السعر بالجنيه</th>
                  <th>ملاحظات</th>
                </tr>
              </thead>
              <tbody>
                ${rowsHtml}
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h2>خطوات الشحن في 3 خطوات بسيطة</h2>
          <ol class="steps">
            ${stepsHtml}
          </ol>
        </section>

        <section>
          <h2>الأسئلة الشائعة</h2>
          ${faqsHtml}
        </section>

        <section>
          <h2>أدلة شحن أخرى في Red Power Egypt</h2>
          <div class="guides-grid">
            ${otherLinks}
          </div>
        </section>
      </main>

      <footer>
        <p>© ${TODAY.slice(0, 4)} Red Power Egypt — شحن شدات ببجي موبايل بالـ ID فقط في مصر | آخر تحديث: ${TODAY}</p>
      </footer>
    </div>
  </body>
</html>
`;
}

function generateSitemapXml() {
  const urls = [
    { loc: `${SITE_ORIGIN}/`, changefreq: 'daily', priority: '1.0' },
    ...LANDING_PAGES.map((p) => ({
      loc: `${SITE_ORIGIN}/${p.slug}/`,
      changefreq: 'weekly',
      priority: '0.9',
    })),
    { loc: `${SITE_ORIGIN}/privacy.html`, changefreq: 'monthly', priority: '0.5' },
  ];

  const entries = urls
    .map(
      (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${TODAY}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`,
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`;
}

function generateLlmsTxt() {
  const guideLines = LANDING_PAGES.map(
    (p) => `- [${p.h1}](${SITE_ORIGIN}/${p.slug}/): ${p.description}`,
  ).join('\n');

  return `# Red Power Egypt

> Red Power Egypt (redpowe.app) is an Egyptian online store for direct PUBG Mobile Global and PUBG Mobile KR (Korean) UC top-ups, Royale Pass, and Prime/Prime Plus subscriptions using only the Player ID — no account password required. Payments are supported across Egypt via InstaPay (0 EGP fee), Vodafone Cash, Orange Cash, e& Cash, and WE Pay, with 10–15 minute fulfillment and real-time order tracking.

## Core Pages & SEO Landing Guides

- [Home — PUBG Mobile UC Top-Up Egypt](${SITE_ORIGIN}/): Main storefront with live UC offers, instant top-up entry, order tracking, customer reviews, and FAQs.
${guideLines}

## Supported Catalog & Pricing (EGP)

- **PUBG Mobile Global UC**: 60 UC (55 EGP), 325 UC (250 EGP), 660 UC (495 EGP), 1,800 UC (1,225 EGP), 3,850 UC, and 8,100 UC packs, plus Royale Pass and Prime / Prime Plus memberships.
- **PUBG Mobile KR (Korean Version)**: Direct Player ID top-ups including 60, 195, 680, 1,850, 3,950, and 8,300 UC and Korean exclusive offers.

## Policies & Machine-Readable Discovery

- [Privacy Policy](${SITE_ORIGIN}/privacy.html): Data protection and privacy details for Red Power Egypt customers.
- [XML Sitemap](${SITE_ORIGIN}/sitemap.xml): Search engine sitemap for redpowe.app.
- [ARD Manifest](${SITE_ORIGIN}/.well-known/ard.json): Agentic Resource Discovery JSON catalog for redpowe.app.
`;
}

export function runSeoAgent() {
  for (const page of LANDING_PAGES) {
    const dir = path.join(PUBLIC_DIR, page.slug);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), renderLandingPageHtml(page), 'utf8');
  }

  fs.writeFileSync(path.join(PUBLIC_DIR, 'sitemap.xml'), generateSitemapXml(), 'utf8');
  fs.writeFileSync(path.join(PUBLIC_DIR, 'llms.txt'), generateLlmsTxt(), 'utf8');

  console.log(
    `[SEO Agent] Generated ${LANDING_PAGES.length} crawlable SEO landing pages, updated public/sitemap.xml and public/llms.txt (${TODAY}).`,
  );
}

runSeoAgent();
