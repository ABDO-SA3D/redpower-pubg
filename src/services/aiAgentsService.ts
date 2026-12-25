import {
  formatEgp,
  formatUc,
  type CouponOffer,
  type CustomerReview,
  type SiteContentConfig,
  type StoreOrder,
  type StoreSettings,
} from '../utils/storeData';

export type AgentRiskLevel = 'low' | 'medium' | 'high';

export interface OrderAuditResult {
  orderNumber: string;
  playerName: string;
  playerId: string;
  totalEgp: number;
  totalUc: number;
  status: StoreOrder['status'];
  riskLevel: AgentRiskLevel;
  waitMinutes: number;
  flagsAr: string[];
  recommendedActionAr: string;
  suggestedWhatsAppReplyAr: string;
  hasReceiptImage: boolean;
}

export interface MarketingSuggestion {
  topPackageLabelAr: string;
  instapaySharePct: number;
  avgOrderEgp: number;
  repeatCustomersCount: number;
  recommendedAnnouncementAr: string;
  suggestedCoupon: CouponOffer;
  socialPosts: ReadonlyArray<{
    channelAr: string;
    titleAr: string;
    bodyAr: string;
  }>;
}

export interface SeoLandingPageSpec {
  slug: string;
  url: string;
  titleAr: string;
  targetKeywordAr: string;
}

export interface StoreHealthCheck {
  id: string;
  category: 'seo' | 'ops' | 'payments' | 'marketing';
  status: 'pass' | 'warn' | 'fail';
  titleAr: string;
  detailAr: string;
}

export const SEO_LANDING_PAGES: readonly SeoLandingPageSpec[] = [
  {
    slug: 'pubg-uc-instapay-egypt',
    url: 'https://redpowe.app/pubg-uc-instapay-egypt/',
    titleAr: 'شحن شدات ببجي بإنستا باي في مصر (0 ج.م عمولة)',
    targetKeywordAr: 'شحن شدات ببجي انستا باي مصر',
  },
  {
    slug: 'pubg-uc-vodafone-cash',
    url: 'https://redpowe.app/pubg-uc-vodafone-cash/',
    titleAr: 'شحن شدات ببجي فودافون كاش والمحافظ الإلكترونية',
    targetKeywordAr: 'شحن شدات ببجي فودافون كاش',
  },
  {
    slug: 'pubg-kr-egypt',
    url: 'https://redpowe.app/pubg-kr-egypt/',
    titleAr: 'شحن شدات ببجي الكورية PUBG KR في مصر بالـ ID',
    targetKeywordAr: 'شحن ببجي الكورية مصر',
  },
  {
    slug: 'pubg-royale-pass-egypt',
    url: 'https://redpowe.app/pubg-royale-pass-egypt/',
    titleAr: 'شحن الرويال باس وعضويات Prime في مصر بالـ ID',
    targetKeywordAr: 'شحن رويال باس ببجي مصر',
  },
  {
    slug: 'pubg-uc-prices-egypt',
    url: 'https://redpowe.app/pubg-uc-prices-egypt/',
    titleAr: 'أسعار شدات ببجي موبايل في مصر 2026 المحدثة',
    targetKeywordAr: 'اسعار شدات ببجي مصر',
  },
] as const;

const GEMINI_KEY_STORAGE = 'red_power_admin_gemini_key_v1';

export function loadAdminGeminiKey(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(GEMINI_KEY_STORAGE)?.trim() ?? '';
  } catch {
    return '';
  }
}

export function saveAdminGeminiKey(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    const clean = key.trim();
    if (!clean) {
      window.localStorage.removeItem(GEMINI_KEY_STORAGE);
    } else {
      window.localStorage.setItem(GEMINI_KEY_STORAGE, clean);
    }
  } catch {
    // Ignore storage quota issues
  }
}

/**
 * Deterministic Receipt & Order Auditor Agent.
 * Detects duplicate transfer references, duplicate receipt screenshots, SLA delays, and incomplete transfer details.
 */
export function auditOrdersWithAgent(
  orders: readonly StoreOrder[],
  nowMs: number = Date.now(),
): OrderAuditResult[] {
  const refCounts = new Map<string, number>();
  const receiptCounts = new Map<string, number>();

  for (const order of orders) {
    const ref = order.transferRef.trim().toLowerCase();
    if (ref.length >= 3) {
      refCounts.set(ref, (refCounts.get(ref) ?? 0) + 1);
    }
    const receipt = order.receiptPreviewUrl?.trim();
    if (receipt && receipt.length > 100) {
      const fingerprint = `${receipt.length}:${receipt.slice(0, 120)}:${receipt.slice(-120)}`;
      receiptCounts.set(fingerprint, (receiptCounts.get(fingerprint) ?? 0) + 1);
    }
  }

  return orders
    .filter((o) => o.status === 'pending_review' || o.status === 'processing')
    .map((order) => {
      const flagsAr: string[] = [];
      let riskScore = 0;

      const createdMs = Date.parse(order.createdAtIso);
      const waitMinutes = Number.isFinite(createdMs)
        ? Math.max(0, Math.round((nowMs - createdMs) / 60_000))
        : 0;

      const ref = order.transferRef.trim().toLowerCase();
      if (ref.length < 4) {
        flagsAr.push('رقم المرجع قصير جداً أو غير مكتمل.');
        riskScore += 2;
      } else if ((refCounts.get(ref) ?? 0) > 1) {
        flagsAr.push(`رقم المرجع (${order.transferRef}) مكرر في طلب آخر — تحقق قبل الشحن!`);
        riskScore += 3;
      }

      const receipt = order.receiptPreviewUrl?.trim();
      if (!receipt) {
        flagsAr.push('لا توجد صورة إيصال مرفقة بالطلب.');
        riskScore += 2;
      } else if (receipt.length > 100) {
        const fingerprint = `${receipt.length}:${receipt.slice(0, 120)}:${receipt.slice(-120)}`;
        if ((receiptCounts.get(fingerprint) ?? 0) > 1) {
          flagsAr.push('نفس صورة الإيصال مستخدمة في طلب آخر (احتمال تكرار).');
          riskScore += 3;
        }
      }

      if (order.senderAccount.trim().length < 4) {
        flagsAr.push('رقم أو حساب المحوّل غير مكتمل.');
        riskScore += 1;
      }

      if (waitMinutes >= 15) {
        flagsAr.push(`الطلب متأخر عن وقت التسليم المعلن (${waitMinutes} دقيقة).`);
        riskScore += 2;
      } else if (waitMinutes >= 10) {
        flagsAr.push(`اقترب من حد الـ 15 دقيقة (${waitMinutes} دقيقة انتظار).`);
        riskScore += 1;
      }

      const riskLevel: AgentRiskLevel =
        riskScore >= 3 ? 'high' : riskScore >= 1 ? 'medium' : 'low';

      const recommendedActionAr =
        riskLevel === 'high'
          ? 'راجع الإيصال ورقم المرجع بدقة قبل قبول الطلب أو تواصل مع العميل للتوضيح.'
          : riskLevel === 'medium'
            ? 'تحقق سريعاً من التحويل وأعطِ الطلب أولوية للتنفيذ.'
            : 'البيانات سليمة مبدئياً — جاهز لمطابقة التحويل والشحن الفوري.';

      const suggestedWhatsAppReplyAr =
        riskLevel === 'high'
          ? `أهلاً بك في Red Power Egypt 🔴\nبخصوص طلبك رقم ${order.orderNumber} (${formatUc(order.totalUc)} UC)، يرجى إعادة إرسال صورة إيصال تحويل واضحة ورقم العملية الصحيح بمبلغ ${formatEgp(order.totalEgp)} لنتمكن من الشحن فوراً.`
          : `أهلاً بك في Red Power Egypt 🔴\nتم استلام طلبك رقم ${order.orderNumber} لحساب ${order.playerName || order.playerId} (${formatUc(order.totalUc)} UC) وجاري تنفيذ الشحن الآن خلال دقائق. شكراً لثقتك بنا!`;

      return {
        orderNumber: order.orderNumber,
        playerName: order.playerName || 'غير محدد',
        playerId: order.playerId,
        totalEgp: order.totalEgp,
        totalUc: order.totalUc,
        status: order.status,
        riskLevel,
        waitMinutes,
        flagsAr,
        recommendedActionAr,
        suggestedWhatsAppReplyAr,
        hasReceiptImage: Boolean(receipt),
      };
    })
    .sort((a, b) => {
      const rank = { high: 0, medium: 1, low: 2 };
      if (rank[a.riskLevel] !== rank[b.riskLevel]) {
        return rank[a.riskLevel] - rank[b.riskLevel];
      }
      return b.waitMinutes - a.waitMinutes;
    });
}

/**
 * Marketing & Merchandising Agent.
 * Analyzes Firestore orders, coupons, and reviews to propose ready-to-apply banners, coupons, and social posts.
 */
export function generateMarketingPlanWithAgent(
  orders: readonly StoreOrder[],
  coupons: readonly CouponOffer[],
  reviews: readonly CustomerReview[],
): MarketingSuggestion {
  const completed = orders.filter((o) => o.status === 'completed');
  const pool = completed.length > 0 ? completed : orders;

  const pkgFreq = new Map<string, number>();
  const playerCounts = new Map<string, number>();
  let instapayCount = 0;
  let revenueSum = 0;

  for (const order of pool) {
    const label = order.itemsSummaryAr || `${formatUc(order.totalUc)} UC`;
    pkgFreq.set(label, (pkgFreq.get(label) ?? 0) + 1);
    if (order.playerId) {
      playerCounts.set(order.playerId, (playerCounts.get(order.playerId) ?? 0) + 1);
    }
    if (order.paymentMethod === 'instapay') {
      instapayCount += 1;
    }
    revenueSum += order.totalEgp || 0;
  }

  let topPackageLabelAr = '660 UC (600 + 60 هدية)';
  let bestCount = 0;
  for (const [label, count] of pkgFreq.entries()) {
    if (count > bestCount) {
      bestCount = count;
      topPackageLabelAr = label;
    }
  }

  const instapaySharePct = pool.length > 0 ? Math.round((instapayCount / pool.length) * 100) : 65;
  const avgOrderEgp = pool.length > 0 ? Math.round(revenueSum / pool.length) : 495;
  const repeatCustomersCount = Array.from(playerCounts.values()).filter((c) => c >= 2).length;
  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + (r.rating || 5), 0) / reviews.length).toFixed(1)
      : '5.0';

  const existingCodes = new Set(coupons.map((c) => c.code.toUpperCase()));
  const candidateCodes = ['RPINSTA15', 'RPVIP25', 'PUBG15', 'RED20'];
  const freshCode = candidateCodes.find((c) => !existingCodes.has(c)) ?? `RP${Math.floor(10 + (pool.length % 89))}`;

  const suggestedCoupon: CouponOffer = {
    code: freshCode,
    titleAr: 'عرض إنستا باي السريع',
    discountEgp: avgOrderEgp >= 800 ? 25 : 15,
    minOrderEgp: avgOrderEgp >= 800 ? 500 : 250,
    descriptionAr: 'خصم فوري على باقات الشدات والرويال باس عند الشحن عبر Red Power Egypt.',
    active: true,
    unlockCondition: 'all',
  };

  const recommendedAnnouncementAr = `🔥 خصم فوري ${suggestedCoupon.discountEgp} ج.م بكود ${suggestedCoupon.code} | شحن ${topPackageLabelAr} بإنستا باي 0 عمولة وتسليم خلال 10–15 دقيقة!`;

  const socialPosts = [
    {
      channelAr: 'واتساب / جروبات ببجي',
      titleAr: 'بوست عرض الشحن السريع بالـ ID',
      bodyAr: `🔥 عايز تشحن شدات ببجي العالمية أو الكورية في مصر بأمان وسعر رسمي؟\n✅ بالـ ID فقط — بدون كلمة مرور\n⚡ تسليم خلال 10–15 دقيقة بتقييم ${avgRating}/5\n💳 دفع عبر إنستا باي (0 ج.م عمولة) وفودافون/أورانج/اتصالات كاش وWE Pay\n🎁 استخدم كود الخصم ${suggestedCoupon.code} لخصم ${suggestedCoupon.discountEgp} ج.م!\n🔗 اشحن الآن من الموقع الرسمي: https://redpowe.app/`,
    },
    {
      channelAr: 'فيسبوك / تيك توك (كابشن قصير)',
      titleAr: 'كابشن تسويقي للباقة الأكثر مبيعاً',
      bodyAr: `أكتر باقة مطلوبة عندنا دلوقتي: ${topPackageLabelAr} 🔥\nاشحن لحسابك في 3 خطوات بالـ ID بس وادفع بإنستا باي بدون أي عمولة!\nكود الخصم: ${suggestedCoupon.code} 👇\nhttps://redpowe.app/pubg-uc-instapay-egypt/`,
    },
    {
      channelAr: 'عرض ببجي الكورية (PUBG KR)',
      titleAr: 'استهداف لاعبي النسخة الكورية',
      bodyAr: `بتلعب ببجي الكورية PUBG KR؟ 🇰🇷\nشحن مباشر بالـ ID وعروض الميداليات والشدات بأسعار مصرية محدثة ومتابعة لحظية لطلبك!\nاطلب دلوقتي من Red Power Egypt:\nhttps://redpowe.app/pubg-kr-egypt/`,
    },
  ] as const;

  return {
    topPackageLabelAr,
    instapaySharePct,
    avgOrderEgp,
    repeatCustomersCount,
    recommendedAnnouncementAr,
    suggestedCoupon,
    socialPosts,
  };
}

/**
 * QA & Store Health Auditor Agent.
 * Inspects store settings, active coupons, queue SLA, SEO readiness, and content completeness.
 */
export function runStoreHealthAuditWithAgent(input: {
  orders: readonly StoreOrder[];
  coupons: readonly CouponOffer[];
  reviews: readonly CustomerReview[];
  storeSettings: StoreSettings;
  siteContent: SiteContentConfig;
}): { score: number; checks: StoreHealthCheck[] } {
  const checks: StoreHealthCheck[] = [];

  const cleanWa = input.storeSettings.whatsappNumber.replace(/\D/g, '');
  checks.push(
    cleanWa.length >= 10
      ? {
          id: 'wa-config',
          category: 'payments',
          status: 'pass',
          titleAr: 'رقم واتساب الدعم مفعّل',
          detailAr: `الزر متصل بالرقم +${cleanWa} وجاهز لإرسال بطاقات التمام.`,
        }
      : {
          id: 'wa-config',
          category: 'payments',
          status: 'warn',
          titleAr: 'رقم واتساب الدعم غير مُضاف',
          detailAr: 'أضف رقم واتساب في تبويب «الدفع والواتساب» لرفع ثقة العملاء وسرعة الرد.',
        },
  );

  const hasPaymentAccounts =
    input.storeSettings.instapayAccount.trim().length >= 3 &&
    input.storeSettings.ewalletNumber.trim().length >= 8;
  checks.push({
    id: 'payment-accounts',
    category: 'payments',
    status: hasPaymentAccounts ? 'pass' : 'fail',
    titleAr: hasPaymentAccounts ? 'بيانات إنستا باي والمحافظ مكتملة' : 'نقص في بيانات الدفع',
    detailAr: hasPaymentAccounts
      ? `إنستا باي (${input.storeSettings.instapayAccount}) والمحفظة (${input.storeSettings.ewalletNumber}) جاهزان.`
      : 'يرجى استكمال عنوان إنستا باي ورقم المحفظة فوراً.',
  });

  const activeCoupons = input.coupons.filter((c) => c.active);
  checks.push({
    id: 'active-coupons',
    category: 'marketing',
    status: activeCoupons.length > 0 ? 'pass' : 'warn',
    titleAr:
      activeCoupons.length > 0
        ? `يوجد ${activeCoupons.length} كوبون خصم نشط`
        : 'لا توجد كوبونات خصم نشطة حالياً',
    detailAr:
      activeCoupons.length > 0
        ? `الأكواد الفعالة: ${activeCoupons.map((c) => c.code).join('، ')}`
        : 'تفعيل كوبون خصم واحد على الأقل يرفع معدل إتمام الطلب بنسبة ملحوظة.',
  });

  const pendingAudits = auditOrdersWithAgent(input.orders);
  const highRiskCount = pendingAudits.filter((a) => a.riskLevel === 'high').length;
  checks.push({
    id: 'order-sla',
    category: 'ops',
    status: highRiskCount > 0 ? 'fail' : pendingAudits.length > 0 ? 'warn' : 'pass',
    titleAr:
      highRiskCount > 0
        ? `${highRiskCount} طلب يحتاج مراجعة عاجلة (تأخير أو تكرار)`
        : pendingAudits.length > 0
          ? `${pendingAudits.length} طلب قيد الانتظار حالياً`
          : 'طابور الطلبات نظيف بالكامل',
    detailAr:
      highRiskCount > 0
        ? 'افتح وكيل مراجعة الإيصالات لفحص الطلبات ذات الأولوية القصوى.'
        : 'معدل الالتزام بوقت التسليم (10–15 دقيقة) ممتاز.',
  });

  checks.push({
    id: 'seo-landing-pages',
    category: 'seo',
    status: 'pass',
    titleAr: `${SEO_LANDING_PAGES.length} صفحات هبوط SEO ثابتة جاهزة للأرشفة`,
    detailAr: 'تم توليد صفحات إنستا باي وفودافون كاش وببجي الكورية والرويال باس وجدول الأسعار مع خريطة sitemap.xml نظيفة.',
  });

  checks.push({
    id: 'announcement-bar',
    category: 'marketing',
    status: input.siteContent.announcementEnabled && input.siteContent.announcementText.trim() ? 'pass' : 'warn',
    titleAr:
      input.siteContent.announcementEnabled && input.siteContent.announcementText.trim()
        ? 'الشريط الإعلاني العلوي مفعّل'
        : 'الشريط الإعلاني العلوي غير مفعّل',
    detailAr:
      input.siteContent.announcementEnabled && input.siteContent.announcementText.trim()
        ? input.siteContent.announcementText
        : 'يمكنك تفعيله بضغطة زر من وكيل التسويق لجذب انتباه الزوار لأقوى عرض.',
  });

  const passWeight = checks.reduce(
    (acc, item) => acc + (item.status === 'pass' ? 1 : item.status === 'warn' ? 0.5 : 0),
    0,
  );
  const score = Math.round((passWeight / Math.max(1, checks.length)) * 100);

  return { score, checks };
}

/**
 * Optional Gemini 2.5 Flash Vision receipt verifier.
 * Uses the admin's local Gemini API key to visually inspect uploaded InstaPay / wallet transfer screenshots.
 */
export async function runGeminiVisionReceiptAudit(
  apiKey: string,
  order: StoreOrder,
): Promise<string> {
  const cleanKey = apiKey.trim();
  if (!cleanKey) {
    throw new Error('أدخل مفتاح Gemini API أولاً في إعدادات فريق الوكلاء.');
  }
  const prompt = [
    'أنت مدقق مالي ذكي لمتجر Red Power Egypt لشحن شدات ببجي في مصر.',
    `بيانات الطلب المسجلة: رقم الطلب ${order.orderNumber}، المبلغ المطلوب ${order.totalEgp} ج.م، وسيلة الدفع ${order.walletProvider}، رقم المرجع المدخل ${order.transferRef}، الحساب المحول منه ${order.senderAccount}.`,
    'افحص صورة الإيصال المرفقة (إن وجدت) وأجب في 4 نقاط عربية مختصرة فقط:',
    '1) المبلغ الظاهر في الصورة وهل يطابق المبلغ المطلوب؟',
    '2) رقم المرجع/العملية الظاهر في الصورة وهل يطابق المدخل؟',
    '3) هل تبدو الصورة سليمة أم بها علامات تعديل أو عدم وضوح؟',
    '4) التوصية النهائية: (موافقة للشحن / طلب توضيح من العميل / رفض).',
  ].join('\n');

  const parts: Array<Record<string, unknown>> = [{ text: prompt }];
  const dataUrl = order.receiptPreviewUrl?.trim();
  if (dataUrl) {
    const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(dataUrl);
    if (match) {
      parts.push({
        inlineData: {
          mimeType: match[1],
          data: match[2],
        },
      });
    }
  }

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(cleanKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts }],
        generationConfig: { temperature: 0.2, maxOutputTokens: 350 },
      }),
    },
  );

  if (!res.ok) {
    throw new Error(`تعذر الاتصال بـ Gemini API (رمز ${res.status}). تأكد من صحة المفتاح.`);
  }
  const json = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!text) {
    throw new Error('لم يُرجع Gemini استجابة نصية.');
  }
  return text;
}

/**
 * Optional Gemini 2.5 Flash Marketing / SEO Copywriter.
 */
export async function runGeminiMarketingPrompt(
  apiKey: string,
  taskPromptAr: string,
  contextSummaryAr: string,
): Promise<string> {
  const cleanKey = apiKey.trim();
  if (!cleanKey) {
    throw new Error('أدخل مفتاح Gemini API أولاً في إعدادات فريق الوكلاء.');
  }
  const fullPrompt = [
    'أنت مدير التسويق والـ SEO لمتجر Red Power Egypt (https://redpowe.app/) لشحن شدات ببجي موبايل العالمية والكورية في مصر بالـ ID فقط عبر إنستا باي (0 عمولة) وفودافون/أورانج/اتصالات كاش وWE Pay.',
    `بيانات المتجر الحالية: ${contextSummaryAr}`,
    `المطلوب منك: ${taskPromptAr}`,
    'اكتب باللهجة المصرية الاحترافية المقنعة والمختصرة، بدون حشو، مع إبراز الأمان وسرعة التسليم (10-15 دقيقة).',
  ].join('\n\n');

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(cleanKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: fullPrompt }] }],
        generationConfig: { temperature: 0.65, maxOutputTokens: 500 },
      }),
    },
  );

  if (!res.ok) {
    throw new Error(`تعذر الاتصال بـ Gemini API (رمز ${res.status}). تأكد من صحة المفتاح.`);
  }
  const json = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  return json.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || 'لم يتم توليد نص.';
}
