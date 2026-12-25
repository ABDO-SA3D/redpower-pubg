import type {
  PricingEngineConfig,
  PricingEngineTierInput,
  PricingStrategyMode,
  SideBySidePricingRow,
} from './types';

export const DEFAULT_PRICING_ENGINE_CONFIG: PricingEngineConfig = {
  mode: 'balanced',
  cardFxFeePct: 0,
  walletCashoutFeePct: 1,
  couponBufferEgp: 0,
  minHealthyMarginPct: 4,
};

function round2(n: number): number {
  return Math.round((Number.isFinite(n) ? n : 0) * 100) / 100;
}

function roundToFriendlyEgp(raw: number): number {
  if (!Number.isFinite(raw) || raw <= 0) return 55;
  if (raw < 100) return Math.ceil(raw);
  return Math.ceil(raw / 5) * 5;
}

/**
 * 100% deterministic financial & pricing math engine.
 * NEVER lets an LLM invent arithmetic — computes exact landed cost, net profit,
 * margins, customer savings, strategic target prices, and actionable pitch tips.
 */
export class PricingEngine {
  static computeEffectiveCost(
    discountedMidasbuyCost: number,
    cardFxFeePct: number,
  ): number {
    const safeCost = Math.max(0, Number(discountedMidasbuyCost) || 0);
    const safeFee = Math.max(0, Math.min(20, Number(cardFxFeePct) || 0));
    return round2(safeCost * (1 + safeFee / 100));
  }

  static computeRow(
    tier: PricingEngineTierInput,
    config: PricingEngineConfig = DEFAULT_PRICING_ENGINE_CONFIG,
    overrideSellingPrice?: number,
  ): SideBySidePricingRow {
    const sellingPrice =
      typeof overrideSellingPrice === 'number' &&
      Number.isFinite(overrideSellingPrice) &&
      overrideSellingPrice > 0
        ? Math.round(overrideSellingPrice)
        : Math.round(tier.currentStorePriceEgp);

    const effectiveLandedCost = this.computeEffectiveCost(
      tier.midasbuyDiscountedCostEgp,
      config.cardFxFeePct,
    );
    const walletFeeEgp = round2((sellingPrice * Math.max(0, config.walletCashoutFeePct)) / 100);
    const couponBuf = Math.max(0, config.couponBufferEgp);

    const netProfitInstapayEgp = round2(sellingPrice - effectiveLandedCost - couponBuf);
    const netProfitWalletEgp = round2(sellingPrice - effectiveLandedCost - walletFeeEgp - couponBuf);
    const netMarginPct =
      sellingPrice > 0 ? round2((netProfitInstapayEgp / sellingPrice) * 100) : 0;

    // Customer savings compared to Egypt direct competitor average & Midasbuy base price
    const customerSavingsVsBaseEgp = round2(tier.midasbuyBasePriceEgp - sellingPrice);
    const customerSavingsVsEgyptAvgEgp = round2(tier.egyptDirectAvgEgp - sellingPrice);
    const customerSavingsPct =
      tier.egyptDirectAvgEgp > 0
        ? round2((customerSavingsVsEgyptAvgEgp / tier.egyptDirectAvgEgp) * 100)
        : 0;

    // Strategic mode target price calculation (deterministic & market-aware)
    const isEntryHook = tier.ucAmount <= 325;
    const isWhaleTier = tier.ucAmount >= 1800;

    const targetMarginPct = this.getTargetMarginPct(config.mode, isEntryHook, isWhaleTier);
    const floorProfitEgp = isEntryHook ? 5 : tier.ucAmount === 660 ? 25 : isWhaleTier ? 80 : 15;
    const costBasedPrice = roundToFriendlyEgp(
      Math.max(
        effectiveLandedCost + floorProfitEgp + couponBuf,
        (effectiveLandedCost + couponBuf) / (1 - targetMarginPct / 100),
      ),
    );

    const marketCeiling =
      config.mode === 'acquisition'
        ? Math.max(costBasedPrice, Math.min(tier.cheapestCompetitorPriceEgp - 5, tier.competitorP25Egp - 5))
        : config.mode === 'max_profit'
          ? Math.max(costBasedPrice, Math.round(tier.egyptDirectAvgEgp - 5))
          : Math.max(costBasedPrice, Math.min(tier.competitorP25Egp - 5, tier.competitorMedianEgp - 10));

    const recommendedSellingPriceEgp = roundToFriendlyEgp(
      Math.max(costBasedPrice, Math.min(marketCeiling, tier.egyptDirectAvgEgp)),
    );
    const recommendedNetProfitEgp = round2(
      recommendedSellingPriceEgp - effectiveLandedCost - couponBuf,
    );
    const recommendedMarginPct =
      recommendedSellingPriceEgp > 0
        ? round2((recommendedNetProfitEgp / recommendedSellingPriceEgp) * 100)
        : 0;

    const isLossAlert =
      netProfitInstapayEgp <= 0 ||
      netProfitWalletEgp < 0 ||
      netMarginPct < config.minHealthyMarginPct;

    let strategyBadgeAr: string;
    let strategyTone: SideBySidePricingRow['strategyTone'];

    if (isLossAlert) {
      strategyBadgeAr =
        netProfitInstapayEgp <= 0
          ? 'خطر خسارة فورية — ارفع السعر'
          : 'هامش منخفض جداً — راجع السعر';
      strategyTone = 'loss_alert';
    } else if (config.mode === 'acquisition' || (isEntryHook && customerSavingsVsEgyptAvgEgp >= 10)) {
      strategyBadgeAr = 'سعر جذب عملاء جدد (Acquisition)';
      strategyTone = 'acquisition';
    } else if (config.mode === 'max_profit' || netMarginPct >= 10) {
      strategyBadgeAr = 'تعظيم صافي الربح (Max Profit)';
      strategyTone = 'max_profit';
    } else {
      strategyBadgeAr = 'توازن ذكي (سعر تنافسي + ربح آمن)';
      strategyTone = 'balanced';
    }

    const pitchRecommendationAr = this.buildPitchAdvice({
      labelAr: tier.labelAr,
      ucAmount: tier.ucAmount,
      sellingPrice,
      netProfitInstapayEgp,
      netMarginPct,
      customerSavingsVsEgyptAvgEgp,
      customerSavingsPct,
      egyptDirectAvgEgp: tier.egyptDirectAvgEgp,
      recommendedSellingPriceEgp,
      recommendedNetProfitEgp,
      midasbuyDiscountPct: tier.midasbuyDiscountPct,
      mode: config.mode,
      isLossAlert,
    });

    return {
      packageId: tier.packageId,
      ucAmount: tier.ucAmount,
      bonusUc: tier.bonusUc,
      totalUc: tier.ucAmount + tier.bonusUc,
      labelAr: tier.labelAr,
      isHeroSeller: Boolean(tier.isHeroSeller),
      midasbuyBasePriceEgp: round2(tier.midasbuyBasePriceEgp),
      midasbuyDiscountedCostEgp: round2(tier.midasbuyDiscountedCostEgp),
      midasbuyDiscountPct: round2(tier.midasbuyDiscountPct),
      effectiveLandedCostEgp: effectiveLandedCost,
      currentStorePriceEgp: sellingPrice,
      netProfitInstapayEgp,
      netProfitWalletEgp,
      netMarginPct,
      customerSavingsVsBaseEgp,
      customerSavingsVsEgyptAvgEgp,
      customerSavingsPct,
      cheapestCompetitorPriceEgp: Math.round(tier.cheapestCompetitorPriceEgp),
      cheapestCompetitorNameAr: tier.cheapestCompetitorNameAr,
      competitorP25Egp: Math.round(tier.competitorP25Egp),
      competitorMedianEgp: Math.round(tier.competitorMedianEgp),
      egyptDirectAvgEgp: Math.round(tier.egyptDirectAvgEgp),
      competitorCount: tier.competitorCount,
      recommendedSellingPriceEgp,
      recommendedNetProfitEgp,
      recommendedMarginPct,
      strategyBadgeAr,
      strategyTone,
      pitchRecommendationAr,
      isLossAlert,
    };
  }

  static buildMatrix(
    tiers: readonly PricingEngineTierInput[],
    config: PricingEngineConfig = DEFAULT_PRICING_ENGINE_CONFIG,
    priceOverrides?: Record<string, number>,
  ): SideBySidePricingRow[] {
    return tiers.map((tier) =>
      this.computeRow(tier, config, priceOverrides?.[tier.packageId]),
    );
  }

  static getTargetMarginPct(
    mode: PricingStrategyMode,
    isEntryHook: boolean,
    isWhaleTier: boolean,
  ): number {
    if (mode === 'acquisition') {
      return isEntryHook ? 5.5 : isWhaleTier ? 8 : 6.5;
    }
    if (mode === 'max_profit') {
      return isEntryHook ? 12 : isWhaleTier ? 12 : 13;
    }
    // balanced
    return isEntryHook ? 8.5 : isWhaleTier ? 9.5 : 10;
  }

  static simulateFlashSale(
    row: SideBySidePricingRow,
    discountPct: number,
    baselineDailyOrders: number,
  ): {
    promoPriceEgp: number;
    promoNetProfitEgp: number;
    profitDropPerOrderEgp: number;
    isSafe: boolean;
    requiredDailyOrdersForSameProfit: number;
    extraOrdersNeededPct: number;
    verdictAr: string;
  } {
    const safePct = Math.max(0, Math.min(40, Number(discountPct) || 0));
    const safeOrders = Math.max(1, Math.round(Number(baselineDailyOrders) || 10));
    const promoPriceEgp = Math.round(row.currentStorePriceEgp * (1 - safePct / 100));
    const promoNetProfitEgp = round2(promoPriceEgp - row.effectiveLandedCostEgp);
    const profitDropPerOrderEgp = round2(row.netProfitInstapayEgp - promoNetProfitEgp);
    const currentDailyProfit = Math.max(0, row.netProfitInstapayEgp * safeOrders);

    if (promoNetProfitEgp <= 0) {
      return {
        promoPriceEgp,
        promoNetProfitEgp,
        profitDropPerOrderEgp,
        isSafe: false,
        requiredDailyOrdersForSameProfit: 9999,
        extraOrdersNeededPct: 999,
        verdictAr: `مرفوض مالياً: خصم ${safePct}% ينزّل السعر إلى ${promoPriceEgp} ج.م ويحقق خسارة (${promoNetProfitEgp} ج.م) في كل طلب!`,
      };
    }

    const requiredDailyOrdersForSameProfit = Math.ceil(currentDailyProfit / promoNetProfitEgp);
    const extraOrdersNeededPct = Math.max(
      0,
      Math.round(((requiredDailyOrdersForSameProfit - safeOrders) / safeOrders) * 100),
    );
    const isSafe = promoNetProfitEgp >= 5 && extraOrdersNeededPct <= 80;

    return {
      promoPriceEgp,
      promoNetProfitEgp,
      profitDropPerOrderEgp,
      isSafe,
      requiredDailyOrdersForSameProfit,
      extraOrdersNeededPct,
      verdictAr: isSafe
        ? `عرض آمن: بخصم ${safePct}% يصبح السعر ${promoPriceEgp} ج.م بربح +${promoNetProfitEgp} ج.م/طلب، وتحتاج ${requiredDailyOrdersForSameProfit} طلب/يوم (+${extraOrdersNeededPct}%) فقط لتجاوز ربحك اليومي.`
        : `تحذير ضغط هامش: ستحتاج زيادة المبيعات بنسبة +${extraOrdersNeededPct}% (${requiredDailyOrdersForSameProfit} طلب/يوم) لتعويض الخصم — يُفضل استبداله بكوبون مشروط بحد أدنى.`,
    };
  }

  static recommendBestBundles(rows: readonly SideBySidePricingRow[]): Array<{
    id: string;
    titleAr: string;
    includedAr: string;
    costEgp: number;
    bundlePriceEgp: number;
    netProfitEgp: number;
    customerSaveAr: string;
    pitchAr: string;
  }> {
    const p60 = rows.find((r) => r.packageId === 'uc-60');
    const p325 = rows.find((r) => r.packageId === 'uc-325');
    const p660 = rows.find((r) => r.packageId === 'uc-660');
    const p1800 = rows.find((r) => r.packageId === 'uc-1800');
    const bundles: Array<{
      id: string;
      titleAr: string;
      includedAr: string;
      costEgp: number;
      bundlePriceEgp: number;
      netProfitEgp: number;
      customerSaveAr: string;
      pitchAr: string;
    }> = [];

    if (p660 && p60) {
      const cost = round2(p660.effectiveLandedCostEgp + p60.effectiveLandedCostEgp);
      const price = roundToFriendlyEgp(
        Math.max(cost + 35, p660.recommendedSellingPriceEgp + p60.currentStorePriceEgp - 10),
      );
      const marketRef = p660.egyptDirectAvgEgp + p60.egyptDirectAvgEgp;
      bundles.push({
        id: 'bundle-rp-starter',
        titleAr: 'باقة انطلاقة السيزون (720 UC)',
        includedAr: '660 UC للرويال باس + 60 UC إضافية للسبين اليومي',
        costEgp: cost,
        bundlePriceEgp: price,
        netProfitEgp: round2(price - cost),
        customerSaveAr: `توفير ${Math.max(15, marketRef - price)} ج.م عن متوسط مصر`,
        pitchAr: `اشحن الرويال باس ومعاه 60 شدة هدية للسبين بـ ${price} ج.م فقط — أرخص من أي متجر مصري وبإنستا باي 0 عمولة!`,
      });
    }

    if (p325 && p60) {
      const cost = round2(p325.effectiveLandedCostEgp + p60.effectiveLandedCostEgp);
      const price = roundToFriendlyEgp(
        Math.max(cost + 20, p325.recommendedSellingPriceEgp + p60.currentStorePriceEgp - 5),
      );
      const marketRef = p325.egyptDirectAvgEgp + p60.egyptDirectAvgEgp;
      bundles.push({
        id: 'bundle-385-fast',
        titleAr: 'باقة السكواد الاقتصادية (385 UC)',
        includedAr: '325 UC + 60 UC تسليم واحد فوري',
        costEgp: cost,
        bundlePriceEgp: price,
        netProfitEgp: round2(price - cost),
        customerSaveAr: `توفير ${Math.max(10, marketRef - price)} ج.م`,
        pitchAr: `مثالية لتكملة الرويال باس أو فتح بكج 10 سحبات بـ ${price} ج.م فقط بدون كلمة مرور.`,
      });
    }

    if (p1800 && p660) {
      const cost = round2(p1800.effectiveLandedCostEgp + p660.effectiveLandedCostEgp);
      const price = roundToFriendlyEgp(
        Math.max(cost + 110, p1800.recommendedSellingPriceEgp + p660.recommendedSellingPriceEgp - 25),
      );
      const marketRef = p1800.egyptDirectAvgEgp + p660.egyptDirectAvgEgp;
      bundles.push({
        id: 'bundle-vip-2460',
        titleAr: 'باقة النخبة VIP (2,460 UC)',
        includedAr: '1,800 UC VIP + 660 UC بأولوية شحن خلال 5–10 دقائق',
        costEgp: cost,
        bundlePriceEgp: price,
        netProfitEgp: round2(price - cost),
        customerSaveAr: `توفير ${Math.max(40, marketRef - price)} ج.م عن السوق`,
        pitchAr: `أعلى باقة قيمة للاعبي الكريت والبدل الميثيك بـ ${price} ج.م — ربح ممتاز لمتجرك وتوفير ضخم للعميل.`,
      });
    }

    return bundles;
  }

  /**
   * 100% deterministic coupon margin guard — prevents profit-destroying discounts
   * (e.g. 25 EGP off on a 60 UC pack whose profit is only 7 EGP).
   */
  static evaluateCouponSafety(
    rows: readonly SideBySidePricingRow[],
    discountEgp: number,
    minOrderEgp: number,
  ): {
    isSafe: boolean;
    affectedCount: number;
    worstNetProfitInstapayEgp: number;
    worstNetProfitWalletEgp: number;
    worstPackLabelAr: string;
    recommendedMinOrderEgp: number;
    verdictAr: string;
  } {
    const safeDisc = Math.max(1, Math.round(Number(discountEgp) || 10));
    const safeMin = Math.max(0, Math.round(Number(minOrderEgp) || 0));
    const eligible = rows.filter((r) => r.currentStorePriceEgp >= safeMin);

    if (eligible.length === 0) {
      return {
        isSafe: true,
        affectedCount: 0,
        worstNetProfitInstapayEgp: 0,
        worstNetProfitWalletEgp: 0,
        worstPackLabelAr: '—',
        recommendedMinOrderEgp: safeMin,
        verdictAr: `الحد الأدنى (${safeMin} ج.م) أعلى من كل الباقات الحالية — لن يتأثر هامش الربح.`,
      };
    }

    let worst = eligible[0];
    let worstInsta = round2(worst.netProfitInstapayEgp - safeDisc);
    let worstWallet = round2(worst.netProfitWalletEgp - safeDisc);

    for (const r of eligible) {
      const pi = round2(r.netProfitInstapayEgp - safeDisc);
      const pw = round2(r.netProfitWalletEgp - safeDisc);
      if (pw < worstWallet) {
        worst = r;
        worstInsta = pi;
        worstWallet = pw;
      }
    }

    // Find lowest package price where profit after discount stays >= 10 EGP on Wallet
    const safeTier = [...rows]
      .sort((a, b) => a.currentStorePriceEgp - b.currentStorePriceEgp)
      .find((r) => r.netProfitWalletEgp - safeDisc >= 10);
    const recommendedMinOrderEgp = safeTier ? safeTier.currentStorePriceEgp : Math.max(safeMin, 1200);
    const isSafe = worstInsta >= 5 && worstWallet >= 0;

    return {
      isSafe,
      affectedCount: eligible.length,
      worstNetProfitInstapayEgp: worstInsta,
      worstNetProfitWalletEgp: worstWallet,
      worstPackLabelAr: worst.labelAr,
      recommendedMinOrderEgp,
      verdictAr: isSafe
        ? `كوبون آمن 100%: حتى مع خصم ${safeDisc} ج.م يظل صافي ربح أقل باقة مؤهلة (${worst.labelAr}) موجباً (+${worstInsta} ج.م إنستا باي / +${worstWallet} ج.م محفظة).`
        : `تحذير خسارة: خصم ${safeDisc} ج.م عند حد أدنى ${safeMin} ج.م يجعل باقة ${worst.labelAr} تحقق ${worstWallet} ج.م بالمحفظة! ارفع الحد الأدنى إلى ${recommendedMinOrderEgp} ج.م لحماية ربحك.`,
    };
  }

  private static buildPitchAdvice(input: {
    labelAr: string;
    ucAmount: number;
    sellingPrice: number;
    netProfitInstapayEgp: number;
    netMarginPct: number;
    customerSavingsVsEgyptAvgEgp: number;
    customerSavingsPct: number;
    egyptDirectAvgEgp: number;
    recommendedSellingPriceEgp: number;
    recommendedNetProfitEgp: number;
    midasbuyDiscountPct: number;
    mode: PricingStrategyMode;
    isLossAlert: boolean;
  }): string {
    if (input.netProfitInstapayEgp <= 0) {
      return `تنبيه عاجل: البيع بسعر ${input.sellingPrice} ج.م يحقق خسارة (${input.netProfitInstapayEgp} ج.م). ارفعه فوراً إلى ${input.recommendedSellingPriceEgp} ج.م لتحقيق ربح +${input.recommendedNetProfitEgp} ج.م.`;
    }
    if (input.isLossAlert) {
      return `الهامش الحالي (${input.netMarginPct}%) ضعيف؛ لو رفعت ${input.labelAr} إلى ${input.recommendedSellingPriceEgp} ج.م ستربح +${input.recommendedNetProfitEgp} ج.م وتظل أرخص من متوسط متاجر مصر (${input.egyptDirectAvgEgp} ج.م).`;
    }
    if (input.customerSavingsVsEgyptAvgEgp >= 15) {
      return `زاوية بيع قوية: اعرضها بعنوان «وفّر ${Math.round(input.customerSavingsVsEgyptAvgEgp)} ج.م عن متوسط السوق المصري (${input.egyptDirectAvgEgp} ج.م) — ${input.labelAr} بـ ${input.sellingPrice} ج.م فقط بإنستا باي 0 عمولة» مع هامش آمن ${input.netMarginPct}%.`;
    }
    if (input.midasbuyDiscountPct >= 1) {
      return `استغل خصم Midasbuy الحالي (-${input.midasbuyDiscountPct}%) وروّج لها كـ «عرض موسمي محدود بالـ ID فقط» بهامش ربح ${input.netMarginPct}% (+${input.netProfitInstapayEgp} ج.م).`;
    }
    return `سعر متوازن (${input.sellingPrice} ج.م · ربح +${input.netProfitInstapayEgp} ج.م): ركّز في العرض على «تسليم 10 دقائق بالـ ID فقط + متابعة فورية».`;
  }
}
