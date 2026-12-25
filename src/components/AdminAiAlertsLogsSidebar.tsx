import { useState } from 'react';
import {
  Activity,
  Bell,
  CheckCircle2,
  ExternalLink,
  Terminal,
  X,
} from 'lucide-react';
import type {
  AgentActivityEvent,
  AgentId,
  MarketPriceAlert,
} from '../services/aiAgentsService';

interface AdminAiAlertsLogsSidebarProps {
  alerts: readonly MarketPriceAlert[];
  liveLogs: readonly AgentActivityEvent[];
  competitorsCount: number;
  onDismissAlert: (alertId: string) => void;
  onOpenAgent: (agentId: AgentId) => void;
  onFixLosingPrices: () => void;
}

type SidebarView = 'both' | 'alerts' | 'logs';

export function AdminAiAlertsLogsSidebar({
  alerts,
  liveLogs,
  competitorsCount,
  onDismissAlert,
  onOpenAgent,
  onFixLosingPrices,
}: AdminAiAlertsLogsSidebarProps) {
  const [view, setView] = useState<SidebarView>('both');

  return (
    <aside
      data-testid="ai-top-left-alerts-logs"
      aria-label="الإشعارات وسجل الوكلاء المباشر"
      className="flex flex-col gap-3.5 xl:sticky xl:top-4 xl:self-start"
    >
      <div className="overflow-hidden rounded-[22px] border border-[#14171F]/10 bg-white shadow-sm dark:border-white/[0.08] dark:bg-[#0F131C]">
        {/* Header Bar */}
        <div className="border-b border-[#14171F]/8 bg-gradient-to-l from-[#121620] via-[#161B28] to-[#231015] px-4 py-3 text-white dark:border-white/[0.08]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#B5141C] text-white shadow-[0_0_12px_rgba(181,20,28,0.55)]">
                <Bell className="h-3.5 w-3.5" />
              </span>
              <div>
                <p className="font-display text-xs font-black">الإشعارات واللوجز</p>
                <p className="text-[10px] font-semibold text-white/65">
                  مراقبة حية · {competitorsCount} منافس
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#DFB962]/40 bg-[#DFB962]/15 px-2 py-0.5 text-[9.5px] font-black text-[#FCE7B2]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#DFB962]" />
              LIVE
            </span>
          </div>

          {/* Compact Filter Pills */}
          <div className="mt-2.5 grid grid-cols-3 gap-1 rounded-xl bg-black/30 p-1">
            {(
              [
                { id: 'both', label: 'الكل' },
                { id: 'alerts', label: `إشعارات (${alerts.length})` },
                { id: 'logs', label: `لوجز (${liveLogs.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setView(tab.id)}
                className={`rounded-lg py-1 text-[10px] font-extrabold transition ${
                  view === tab.id
                    ? 'bg-[#B5141C] text-white shadow-xs'
                    : 'text-white/65 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* ALERTS STREAM */}
        {(view === 'both' || view === 'alerts') && (
          <div className="space-y-2 border-b border-[#14171F]/8 p-3.5 dark:border-white/[0.08]">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-black text-[#14171F] dark:text-[#F2F4F8]">
                <Bell className="h-3 w-3 text-[#B5141C]" />
                <span>التنبيهات الذكية</span>
              </span>
              <span className="font-mono-num text-[10px] font-bold text-[#6C7689]">
                {alerts.length} نشط
              </span>
            </div>

            {alerts.length === 0 ? (
              <div className="flex items-center gap-2 rounded-xl border border-[#15803D]/20 bg-[#15803D]/[0.06] px-3 py-2.5 text-[11px] font-bold text-[#15803D] dark:text-[#86EFAC]">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>كل الأسعار والأرباح في الوضع المثالي الآن.</span>
              </div>
            ) : (
              <div className="space-y-2">
                {alerts.map((alert) => {
                  const accentBorder =
                    alert.severity === 'critical'
                      ? 'border-r-[#B5141C]'
                      : alert.severity === 'promo'
                        ? 'border-r-[#15803D]'
                        : alert.severity === 'warning'
                          ? 'border-r-[#DFB962]'
                          : 'border-r-[#6C7689]';
                  const pillCls =
                    alert.severity === 'critical'
                      ? 'bg-[#B5141C] text-white'
                      : alert.severity === 'promo'
                        ? 'bg-[#15803D]/15 text-[#15803D] dark:text-[#86EFAC]'
                        : alert.severity === 'warning'
                          ? 'bg-[#C6932B]/15 text-[#9A6E1B] dark:text-[#DFB962]'
                          : 'bg-[#14171F]/10 text-[#14171F] dark:bg-white/10 dark:text-[#F2F4F8]';

                  return (
                    <div
                      key={alert.id}
                      className={`rounded-xl border border-[#14171F]/8 border-r-[3px] bg-[#F7F8FA] p-2.5 dark:border-white/[0.07] dark:bg-[#151A26] ${accentBorder}`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className={`rounded px-1.5 py-0.5 text-[9.5px] font-extrabold ${pillCls}`}>
                          {alert.badgeAr}
                        </span>
                        <button
                          type="button"
                          onClick={() => onDismissAlert(alert.id)}
                          aria-label="إغلاق التنبيه"
                          className="text-[#6C7689] hover:text-[#14171F] dark:hover:text-white"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                      <p className="font-display mt-1 text-[11px] font-black leading-snug text-[#14171F] dark:text-[#F2F4F8]">
                        {alert.titleAr}
                      </p>
                      <p className="mt-0.5 text-[10.5px] leading-relaxed text-[#475061] dark:text-[#A8B2C4]">
                        {alert.detailAr}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        {alert.id === 'alert-loss-critical' && (
                          <button
                            type="button"
                            onClick={onFixLosingPrices}
                            className="tap-press btn-crimson-gradient rounded-lg px-2.5 py-1 text-[10px] font-bold text-white"
                          >
                            إصلاح الآن
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenAgent(alert.targetAgentId)}
                          className="tap-press rounded-lg border border-[#14171F]/12 bg-white px-2.5 py-1 text-[10px] font-bold text-[#14171F] transition hover:border-[#B5141C]/45 dark:border-white/10 dark:bg-[#0F131C] dark:text-[#F2F4F8]"
                        >
                          {alert.actionLabelAr} ←
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* LIVE AGENT LOGS STREAM */}
        {(view === 'both' || view === 'logs') && (
          <div className="space-y-2 p-3.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-black text-[#14171F] dark:text-[#F2F4F8]">
                <Terminal className="h-3 w-3 text-[#DFB962]" />
                <span>سجل نشاط الوكلاء (Logs)</span>
              </span>
              <Activity className="h-3 w-3 text-[#15803D]" />
            </div>

            <div className="max-h-[380px] space-y-1.5 overflow-y-auto pl-1">
              {liveLogs.map((ev) => {
                const dotColor =
                  ev.level === 'alert'
                    ? 'bg-[#B5141C]'
                    : ev.level === 'warn'
                      ? 'bg-[#DFB962]'
                      : ev.level === 'success'
                        ? 'bg-[#15803D]'
                        : 'bg-[#64748B]';

                return (
                  <div
                    key={ev.id}
                    className="rounded-xl border border-[#14171F]/6 bg-[#F7F8FA]/85 px-2.5 py-2 transition hover:border-[#B5141C]/30 dark:border-white/[0.06] dark:bg-[#151A26]/90"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <button
                        type="button"
                        onClick={() => onOpenAgent(ev.agentId)}
                        className="inline-flex min-w-0 items-center gap-1.5 text-[10.5px] font-extrabold text-[#14171F] hover:text-[#B5141C] dark:text-[#F2F4F8]"
                      >
                        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotColor}`} />
                        <span className="truncate">{ev.agentNameAr}</span>
                      </button>
                      <span className="shrink-0 text-[9.5px] font-semibold text-[#6C7689]">
                        {ev.timeLabelAr}
                      </span>
                    </div>
                    <p className="mt-1 text-[10.5px] leading-relaxed text-[#475061] dark:text-[#A8B2C4]">
                      {ev.messageAr}
                    </p>
                    {ev.url && (
                      <a
                        href={ev.url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-[#B5141C] hover:underline dark:text-[#DFB962]"
                      >
                        <span>تفاصيل التشغيل السحابي</span>
                        <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
