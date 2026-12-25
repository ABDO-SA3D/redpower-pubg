import { DEFAULT_PRICING_ENGINE_CONFIG, PricingEngine } from './pricingEngine';
import { DEFAULT_MIDASBUY_TIERS } from './skillExecutors';
import type {
  LiveStoreContextSnapshot,
  PricingEngineConfig,
  RuntimeOrderSnapshot,
  SideBySidePricingRow,
} from './types';

export interface DailyRevenuePoint {
  dateKey: string;
  labelAr: string;
  ordersCount: number;
  revenueEgp: number;
  costEgp: number;
  netProfitEgp: number;
}

export interface PackageSalesBreakdown {
  labelAr: string;
  ucAmount: number;
  ordersCount: number;
  revenueEgp: number;
  estimatedProfitEgp: number;
}

export interface ChannelBreakdownItem {
  channelId: 'instapay' | 'ewallet';
  labelAr: string;
  ordersCount: number;
  revenueEgp: number;
  feeCostEgp: number;
  sharePct: number;
}

export interface ExecutiveAnalyticsReport {
  generatedAt: string;
  totalOrders: number;
  completedOrders: number;
  pendingOrders: number;
  rejectedOrders: number;
  completionRatePct: number;
  grossRevenueEgp: number;
  estimatedMidasbuySpendEgp: number;
  walletFeesEgp: number;
  netProfitEgp: number;
  netMarginPct: number;
  averageOrderValueEgp: number;
  uniquePlayersCount: number;
  repeatPlayersCount: number;
  repeatRatePct: number;
  last7Days: DailyRevenuePoint[];
  channels: ChannelBreakdownItem[];
  topPackages: PackageSalesBreakdown[];
  cairoPeakHours: Array<{ hour: number; labelAr: string; ordersCount: number }>;
}

function round2(n: number): number {
  return Math.round((Number.isFinite(n) ? n : 0) * 100) / 100;
}

function estimateOrderLandedCost(
  order: RuntimeOrderSnapshot,
  matrix: readonly SideBySidePricingRow[],
): number {
  if (order.packageId) {
    const exact = matrix.find((r) => r.packageId === order.packageId);
    if (exact) return exact.effectiveLandedCostEgp;
  }
  const byUc = matrix.find((r) => r.totalUc === order.totalUc || r.ucAmount === order.totalUc);
  if (byUc) return byUc.effectiveLandedCostEgp;
  return round2(order.totalEgp * 0.92);
}

function csvCell(value: string | number): string {
  const s = String(value ?? '');
  // Guard against spreadsheet formula injection (+, -, =, @)
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * 100% deterministic Executive Revenue, Profit, Channel & Demand Analytics Engine.
 */
export class WorkforceAnalyticsEngine {
  static buildReport(
    live: LiveStoreContextSnapshot,
    config: PricingEngineConfig = DEFAULT_PRICING_ENGINE_CONFIG,
    now = new Date(),
  ): ExecutiveAnalyticsReport {
    const tiers = live.midasbuyTiers.length > 0 ? live.midasbuyTiers : DEFAULT_MIDASBUY_TIERS;
    const matrix = PricingEngine.buildMatrix(
      tiers.map((t) => ({
        ...t,
        currentStorePriceEgp: live.storePricesByPack[t.packageId] ?? t.currentStorePriceEgp,
      })),
      config,
    );

    const orders = live.orders;
    const completed = orders.filter((o) => o.status === 'completed');
    const pending = orders.filter(
      (o) => o.status === 'pending_review' || o.status === 'processing',
    );
    const rejected = orders.filter((o) => o.status === 'rejected');

    let grossRevenueEgp = 0;
    let estimatedMidasbuySpendEgp = 0;
    let walletFeesEgp = 0;
    let instaOrders = 0;
    let instaRevenue = 0;
    let walletOrders = 0;
    let walletRevenue = 0;

    const playerCounts = new Map<string, number>();
    const packMap = new Map<string, PackageSalesBreakdown>();
    const hourBuckets = new Array<number>(24).fill(0);

    // Seed last 7 calendar days (UTC+2 Cairo date keys)
    const dayMap = new Map<string, DailyRevenuePoint>();
    const dayKeys: string[] = [];
    for (let offset = 6; offset >= 0; offset -= 1) {
      const d = new Date(now.getTime() - offset * 86_400_000 + 2 * 3_600_000);
      const key = d.toISOString().slice(0, 10);
      dayKeys.push(key);
      dayMap.set(key, {
        dateKey: key,
        labelAr: `${key.slice(8, 10)}/${key.slice(5, 7)}`,
        ordersCount: 0,
        revenueEgp: 0,
        costEgp: 0,
        netProfitEgp: 0,
      });
    }

    for (const o of orders) {
      if (o.status !== 'rejected') {
        playerCounts.set(o.playerId, (playerCounts.get(o.playerId) ?? 0) + 1);
        const ts = Date.parse(o.createdAtIso);
        if (Number.isFinite(ts)) {
          const cairoDate = new Date(ts + 2 * 3_600_000);
          hourBuckets[cairoDate.getUTCHours()] += 1;
        }
      }
    }

    for (const o of completed) {
      const cost = estimateOrderLandedCost(o, matrix);
      const fee =
        o.paymentMethod === 'ewallet'
          ? round2((o.totalEgp * Math.max(0, config.walletCashoutFeePct)) / 100)
          : 0;
      const profit = round2(o.totalEgp - cost - fee);

      grossRevenueEgp += o.totalEgp;
      estimatedMidasbuySpendEgp += cost;
      walletFeesEgp += fee;

      if (o.paymentMethod === 'instapay') {
        instaOrders += 1;
        instaRevenue += o.totalEgp;
      } else {
        walletOrders += 1;
        walletRevenue += o.totalEgp;
      }

      const packKey = o.totalUc > 0 ? `${o.totalUc} UC` : o.itemsSummaryAr || 'أخرى';
      const existingPack = packMap.get(packKey) ?? {
        labelAr: packKey,
        ucAmount: o.totalUc,
        ordersCount: 0,
        revenueEgp: 0,
        estimatedProfitEgp: 0,
      };
      existingPack.ordersCount += 1;
      existingPack.revenueEgp = round2(existingPack.revenueEgp + o.totalEgp);
      existingPack.estimatedProfitEgp = round2(existingPack.estimatedProfitEgp + profit);
      packMap.set(packKey, existingPack);

      const ts = Date.parse(o.createdAtIso);
      if (Number.isFinite(ts)) {
        const key = new Date(ts + 2 * 3_600_000).toISOString().slice(0, 10);
        const dp = dayMap.get(key);
        if (dp) {
          dp.ordersCount += 1;
          dp.revenueEgp = round2(dp.revenueEgp + o.totalEgp);
          dp.costEgp = round2(dp.costEgp + cost + fee);
          dp.netProfitEgp = round2(dp.netProfitEgp + profit);
        }
      }
    }

    grossRevenueEgp = round2(grossRevenueEgp);
    estimatedMidasbuySpendEgp = round2(estimatedMidasbuySpendEgp);
    walletFeesEgp = round2(walletFeesEgp);
    const netProfitEgp = round2(grossRevenueEgp - estimatedMidasbuySpendEgp - walletFeesEgp);
    const netMarginPct = grossRevenueEgp > 0 ? round2((netProfitEgp / grossRevenueEgp) * 100) : 0;
    const averageOrderValueEgp =
      completed.length > 0 ? Math.round(grossRevenueEgp / completed.length) : 0;
    const completionRatePct =
      orders.length > 0 ? Math.round((completed.length / orders.length) * 100) : 100;

    const uniquePlayersCount = playerCounts.size;
    const repeatPlayersCount = Array.from(playerCounts.values()).filter((c) => c >= 2).length;
    const repeatRatePct =
      uniquePlayersCount > 0 ? Math.round((repeatPlayersCount / uniquePlayersCount) * 100) : 0;

    const totalChannelRev = Math.max(1, instaRevenue + walletRevenue);
    const channels: ChannelBreakdownItem[] = [
      {
        channelId: 'instapay',
        labelAr: 'إنستا باي (0% عمولة)',
        ordersCount: instaOrders,
        revenueEgp: round2(instaRevenue),
        feeCostEgp: 0,
        sharePct: completed.length > 0 ? Math.round((instaRevenue / totalChannelRev) * 100) : 0,
      },
      {
        channelId: 'ewallet',
        labelAr: 'المحافظ الإلكترونية (فودافون/أورنج/اتصالات)',
        ordersCount: walletOrders,
        revenueEgp: round2(walletRevenue),
        feeCostEgp: walletFeesEgp,
        sharePct: completed.length > 0 ? Math.round((walletRevenue / totalChannelRev) * 100) : 0,
      },
    ];

    const topPackages = Array.from(packMap.values())
      .sort((a, b) => b.revenueEgp - a.revenueEgp)
      .slice(0, 6);

    const cairoPeakHours = hourBuckets.map((count, hour) => ({
      hour,
      labelAr:
        hour === 0
          ? '12 ص'
          : hour < 12
            ? `${hour} ص`
            : hour === 12
              ? '12 م'
              : `${hour - 12} م`,
      ordersCount: count,
    }));

    return {
      generatedAt: now.toISOString(),
      totalOrders: orders.length,
      completedOrders: completed.length,
      pendingOrders: pending.length,
      rejectedOrders: rejected.length,
      completionRatePct,
      grossRevenueEgp,
      estimatedMidasbuySpendEgp,
      walletFeesEgp,
      netProfitEgp,
      netMarginPct,
      averageOrderValueEgp,
      uniquePlayersCount,
      repeatPlayersCount,
      repeatRatePct,
      last7Days: dayKeys.map((k) => dayMap.get(k)!),
      channels,
      topPackages,
      cairoPeakHours,
    };
  }

  /**
   * Generates a UTF-8 BOM Excel-compatible accounting CSV for Egyptian Arabic.
   */
  static buildAccountingCsv(
    live: LiveStoreContextSnapshot,
    config: PricingEngineConfig = DEFAULT_PRICING_ENGINE_CONFIG,
  ): string {
    const tiers = live.midasbuyTiers.length > 0 ? live.midasbuyTiers : DEFAULT_MIDASBUY_TIERS;
    const matrix = PricingEngine.buildMatrix(
      tiers.map((t) => ({
        ...t,
        currentStorePriceEgp: live.storePricesByPack[t.packageId] ?? t.currentStorePriceEgp,
      })),
      config,
    );

    const header = [
      'رقم الطلب',
      'التاريخ',
      'الحالة',
      'معرف اللاعب ID',
      'اسم اللاعب',
      'الباقة',
      'الشدات UC',
      'طريقة الدفع',
      'مرجع التحويل',
      'المبلغ المدفوع (ج.م)',
      'تكلفة Midasbuy التقديرية (ج.م)',
      'عمولة المحفظة (ج.م)',
      'صافي الربح (ج.م)',
    ];

    const rows = live.orders.map((o) => {
      const cost = estimateOrderLandedCost(o, matrix);
      const fee =
        o.paymentMethod === 'ewallet'
          ? round2((o.totalEgp * Math.max(0, config.walletCashoutFeePct)) / 100)
          : 0;
      const profit = o.status === 'rejected' ? 0 : round2(o.totalEgp - cost - fee);
      return [
        o.orderNumber,
        o.createdAtIso.slice(0, 16).replace('T', ' '),
        o.status,
        o.playerId,
        o.playerName || '—',
        o.itemsSummaryAr,
        o.totalUc,
        o.paymentMethod === 'instapay' ? 'إنستا باي' : o.walletProvider,
        o.transferRef || '—',
        o.totalEgp,
        o.status === 'rejected' ? 0 : cost,
        o.status === 'rejected' ? 0 : fee,
        profit,
      ]
        .map(csvCell)
        .join(',');
    });

    return `\uFEFF${[header.map(csvCell).join(','), ...rows].join('\r\n')}\r\n`;
  }
}
