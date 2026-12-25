import { useMemo } from 'react';
import {
  BarChart3,
  Clock,
  Download,
  Repeat,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  WorkforceAnalyticsEngine,
  type LiveStoreContextSnapshot,
  type PricingEngineConfig,
} from '../../../shared/workforce/index';

interface AdminExecutiveAnalyticsPanelProps {
  liveContext: LiveStoreContextSnapshot;
  pricingConfig: PricingEngineConfig;
}

function fmt(n: number): string {
  return Number.isInteger(n) ? n.toLocaleString('en-US') : n.toFixed(2);
}

export function AdminExecutiveAnalyticsPanel({
  liveContext,
  pricingConfig,
}: AdminExecutiveAnalyticsPanelProps) {
  const report = useMemo(
    () => WorkforceAnalyticsEngine.buildReport(liveContext, pricingConfig),
    [liveContext, pricingConfig],
  );

  const maxDailyRev = Math.max(100, ...report.last7Days.map((d) => d.revenueEgp));
  const topPeakHours = useMemo(() => {
    const busy = report.cairoPeakHours.filter((h) => h.ordersCount > 0);
    if (busy.length > 0) return busy.sort((a, b) => b.ordersCount - a.ordersCount).slice(0, 6);
    // Egypt reference peak slots when orders are empty
    return [
      { hour: 21, labelAr: '9 م', ordersCount: 0 },
      { hour: 22, labelAr: '10 م', ordersCount: 0 },
      { hour: 23, labelAr: '11 م', ordersCount: 0 },
      { hour: 17, labelAr: '5 م', ordersCount: 0 },
    ];
  }, [report.cairoPeakHours]);

  const handleExportCsv = () => {
    const csv = WorkforceAnalyticsEngine.buildAccountingCsv(liveContext, pricingConfig);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `redpower-accounting-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div
      data-testid="executive-analytics-panel"
      className="rounded-[22px] border border-[#14171F]/10 bg-white/85 p-4 shadow-2xs backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/85"
    >
      {/* Header + 1-Click Excel Accounting Export */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#14171F]/8 pb-3 dark:border-white/10">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-4.5 w-4.5 text-[#B5141C]" />
          <div>
            <h3 className="font-display text-sm font-black text-[#14171F] dark:text-[#F2F4F8]">
              التحليلات المالية والتشغيلية التنفيذية (P&L · قنوات الدفع · الذروة)
            </h3>
            <p className="text-[11px] text-[#5A6476] dark:text-[#94A0B4]">
              حساب حتمي 100% لإيرادات {report.completedOrders} طلب مكتمل وتكاليف Midasbuy وعمولات المحافظ.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="tap-press inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-xs font-extrabold text-[#14171F] transition hover:border-[#B5141C]/45 hover:text-[#B5141C] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
        >
          <Download className="h-3.5 w-3.5 text-[#15803D]" />
          <span>تصدير تقرير المحاسبة Excel (CSV)</span>
        </button>
      </div>

      {/* Top KPI Row */}
      <div className="mt-3 grid grid-cols-2 gap-2.5 lg:grid-cols-5">
        <div className="rounded-2xl bg-[#F4F6F9] p-3 text-center dark:bg-[#0E1118]">
          <span className="block text-[10px] font-bold text-[#6C7689]">إجمالي المبيعات</span>
          <span className="font-mono-num text-sm font-black text-[#14171F] dark:text-white">
            {fmt(report.grossRevenueEgp)} ج.م
          </span>
        </div>
        <div className="rounded-2xl bg-[#15803D]/10 p-3 text-center dark:bg-[#15803D]/20">
          <span className="block text-[10px] font-bold text-[#15803D] dark:text-[#86EFAC]">
            صافي الربح الصافي
          </span>
          <span className="font-mono-num text-sm font-black text-[#15803D] dark:text-[#86EFAC]">
            +{fmt(report.netProfitEgp)} ج.م ({report.netMarginPct}%)
          </span>
        </div>
        <div className="rounded-2xl bg-[#F4F6F9] p-3 text-center dark:bg-[#0E1118]">
          <span className="block text-[10px] font-bold text-[#6C7689]">متوسط قيمة الطلب AOV</span>
          <span className="font-mono-num text-sm font-black text-[#9A6E1B] dark:text-[#DFB962]">
            {fmt(report.averageOrderValueEgp)} ج.م
          </span>
        </div>
        <div className="rounded-2xl bg-[#F4F6F9] p-3 text-center dark:bg-[#0E1118]">
          <span className="block text-[10px] font-bold text-[#6C7689]">نسبة الإتمام</span>
          <span className="font-mono-num text-sm font-black text-[#0369A1] dark:text-[#7DD3FC]">
            {report.completionRatePct}%
          </span>
        </div>
        <div className="col-span-2 rounded-2xl bg-[#F4F6F9] p-3 text-center lg:col-span-1 dark:bg-[#0E1118]">
          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#6C7689]">
            <Repeat className="h-3 w-3" />
            العملاء المتكررون
          </span>
          <span className="font-mono-num block text-sm font-black text-[#14171F] dark:text-white">
            {report.repeatPlayersCount} / {report.uniquePlayersCount} ({report.repeatRatePct}%)
          </span>
        </div>
      </div>

      {/* Charts & Breakdowns */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* 7-Day Revenue & Profit Bar Chart */}
        <div className="rounded-2xl border border-[#14171F]/8 bg-[#F7F8FA]/80 p-3.5 lg:col-span-7 dark:border-white/10 dark:bg-[#0E1118]/80">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
              <TrendingUp className="h-3.5 w-3.5 text-[#15803D]" />
              مبيعات وأرباح آخر 7 أيام (بتوقيت القاهرة)
            </span>
            <span className="text-[10px] font-bold text-[#6C7689]">العمود: المبيعات · الأخضر: الربح</span>
          </div>

          <div className="mt-4 grid grid-cols-7 items-end gap-2" style={{ height: '140px' }}>
            {report.last7Days.map((day) => {
              const revPct = Math.max(6, Math.round((day.revenueEgp / maxDailyRev) * 100));
              const profPct =
                day.netProfitEgp > 0
                  ? Math.max(6, Math.round((day.netProfitEgp / maxDailyRev) * 100))
                  : 0;
              return (
                <div key={day.dateKey} className="flex h-full flex-col items-center justify-end gap-1">
                  <span className="font-mono-num text-[9.5px] font-bold text-[#6C7689]">
                    {day.revenueEgp > 0 ? `${Math.round(day.revenueEgp)}` : '0'}
                  </span>
                  <div className="flex h-[92px] w-full items-end justify-center gap-1">
                    <div
                      className="w-3 rounded-t-md bg-[#14171F]/25 transition-all dark:bg-white/25"
                      style={{ height: `${revPct}%` }}
                      title={`مبيعات: ${day.revenueEgp} ج.م`}
                    />
                    {profPct > 0 && (
                      <div
                        className="w-3 rounded-t-md bg-[#15803D] transition-all dark:bg-[#4ADE80]"
                        style={{ height: `${profPct}%` }}
                        title={`صافي ربح: +${day.netProfitEgp} ج.م`}
                      />
                    )}
                  </div>
                  <span className="font-mono-num text-[9.5px] font-extrabold text-[#5A6476] dark:text-[#94A0B4]">
                    {day.labelAr}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Channel Split + Peak Hours */}
        <div className="space-y-3 lg:col-span-5">
          <div className="rounded-2xl border border-[#14171F]/8 bg-[#F7F8FA]/80 p-3.5 dark:border-white/10 dark:bg-[#0E1118]/80">
            <span className="inline-flex items-center gap-1.5 text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
              <Wallet className="h-3.5 w-3.5 text-[#9A6E1B]" />
              توزيع قنوات الدفع وتوفير العمولات
            </span>
            <div className="mt-2.5 space-y-2.5">
              {report.channels.map((ch) => (
                <div key={ch.channelId}>
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="text-[#14171F] dark:text-[#F2F4F8]">{ch.labelAr}</span>
                    <span className="font-mono-num text-[#5A6476] dark:text-[#A4AEBF]">
                      {fmt(ch.revenueEgp)} ج.م ({ch.sharePct}%)
                    </span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[#14171F]/10 dark:bg-white/10">
                    <div
                      className={`h-full rounded-full ${
                        ch.channelId === 'instapay' ? 'bg-[#15803D]' : 'bg-[#B5141C]'
                      }`}
                      style={{ width: `${Math.max(4, ch.sharePct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#14171F]/8 bg-[#F7F8FA]/80 p-3.5 dark:border-white/10 dark:bg-[#0E1118]/80">
            <span className="inline-flex items-center gap-1.5 text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
              <Clock className="h-3.5 w-3.5 text-[#0369A1]" />
              ساعات ذروة الطلب في مصر (توقيت القاهرة)
            </span>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {topPeakHours.map((h) => (
                <span
                  key={h.hour}
                  className="inline-flex items-center gap-1 rounded-xl bg-white px-2.5 py-1 text-[10.5px] font-extrabold text-[#14171F] shadow-2xs dark:bg-[#171E2E] dark:text-[#F2F4F8]"
                >
                  <span>{h.labelAr}</span>
                  <span className="font-mono-num text-[#B5141C] dark:text-[#F28489]">
                    ({h.ordersCount})
                  </span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Top Selling UC Tiers */}
      {report.topPackages.length > 0 && (
        <div className="mt-3 rounded-2xl border border-[#14171F]/8 bg-[#F7F8FA]/80 p-3 dark:border-white/10 dark:bg-[#0E1118]/80">
          <p className="mb-2 text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
            الباقات الأعلى مبيعاً وربحاً
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {report.topPackages.map((p) => (
              <div
                key={p.labelAr}
                className="flex items-center justify-between rounded-xl bg-white px-3 py-2 text-xs dark:bg-[#141822]"
              >
                <div>
                  <p className="font-black text-[#14171F] dark:text-white">{p.labelAr}</p>
                  <p className="text-[10px] text-[#6C7689]">{p.ordersCount} طلب مكتمل</p>
                </div>
                <div className="text-left font-mono-num">
                  <p className="font-black text-[#14171F] dark:text-white">{fmt(p.revenueEgp)} ج.م</p>
                  <p className="text-[10px] font-bold text-[#15803D] dark:text-[#86EFAC]">
                    +{fmt(p.estimatedProfitEgp)} ج.م
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
