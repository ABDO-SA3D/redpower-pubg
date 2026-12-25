import { useState } from 'react';
import { motion } from 'motion/react';
import {
  Bell,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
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

type LeftPanelTab = 'alerts' | 'logs';

export function AdminAiAlertsLogsSidebar({
  alerts,
  liveLogs,
  competitorsCount,
  onDismissAlert,
  onOpenAgent,
  onFixLosingPrices,
}: AdminAiAlertsLogsSidebarProps) {
  const [activeTab, setActiveTab] = useState<LeftPanelTab>('alerts');

  return (
    <aside
      data-testid="ai-top-left-alerts-logs"
      aria-label="قائمة الإشعارات والسجل"
      className="xl:sticky xl:top-4 xl:self-start"
    >
      <div className="overflow-hidden rounded-[20px] border border-[#14171F]/10 bg-white shadow-2xs dark:border-white/10 dark:bg-[#141822]">
        {/* Clean Light/Dark Adaptive Top Switcher: الإشعارات + السجل */}
        <div className="border-b border-[#14171F]/8 p-3 dark:border-white/10">
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#F4F6F9] p-1 dark:bg-[#0E1118]">
            <button
              type="button"
              onClick={() => setActiveTab('alerts')}
              className={`tap-press inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-extrabold transition-all ${
                activeTab === 'alerts'
                  ? 'bg-white text-[#14171F] shadow-2xs dark:bg-[#1B202D] dark:text-[#F2F4F8]'
                  : 'text-[#5A6476] hover:text-[#14171F] dark:text-[#94A0B4] dark:hover:text-[#F2F4F8]'
              }`}
            >
              <Bell
                className={`h-3.5 w-3.5 ${activeTab === 'alerts' ? 'text-[#B5141C]' : ''}`}
                strokeWidth={2.1}
              />
              <span>الإشعارات</span>
              {alerts.length > 0 && (
                <span className="font-mono-num rounded-md bg-[#B5141C]/12 px-1.5 py-0.5 text-[10px] font-black text-[#B5141C] dark:bg-[#B5141C]/25 dark:text-[#F28489]">
                  {alerts.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('logs')}
              className={`tap-press inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-extrabold transition-all ${
                activeTab === 'logs'
                  ? 'bg-white text-[#14171F] shadow-2xs dark:bg-[#1B202D] dark:text-[#F2F4F8]'
                  : 'text-[#5A6476] hover:text-[#14171F] dark:text-[#94A0B4] dark:hover:text-[#F2F4F8]'
              }`}
            >
              <ClipboardList
                className={`h-3.5 w-3.5 ${activeTab === 'logs' ? 'text-[#B5141C]' : ''}`}
                strokeWidth={2.1}
              />
              <span>السجل</span>
              <span className="font-mono-num rounded-md bg-[#14171F]/[0.06] px-1.5 py-0.5 text-[10px] font-bold text-[#5A6476] dark:bg-white/10 dark:text-[#94A0B4]">
                {liveLogs.length}
              </span>
            </button>
          </div>

          <p className="mt-2 text-center text-[10.5px] font-semibold text-[#6C7689] dark:text-[#848FA3]">
            مزامنة تلقائية · Midasbuy + {competitorsCount} منافس
          </p>
        </div>

        {/* PANEL BODY */}
        <div className="max-h-[620px] overflow-y-auto p-3">
          {activeTab === 'alerts' ? (
            alerts.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl bg-[#F7F8FA] px-4 py-8 text-center dark:bg-[#1B202D]">
                <CheckCircle2 className="h-7 w-7 text-[#15803D]" strokeWidth={2} />
                <p className="font-display mt-2 text-xs font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                  الوضع مستقر تماماً
                </p>
                <p className="mt-1 text-[11px] text-[#5A6476] dark:text-[#94A0B4]">
                  لا توجد خسائر أو تغيّرات طارئة في الأسعار حالياً.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {alerts.map((alert, idx) => {
                  const badgeCls =
                    alert.severity === 'critical'
                      ? 'bg-[#B5141C]/12 text-[#B5141C] dark:bg-[#B5141C]/25 dark:text-[#F28489]'
                      : alert.severity === 'promo'
                        ? 'bg-[#15803D]/12 text-[#15803D] dark:bg-[#15803D]/25 dark:text-[#86EFAC]'
                        : alert.severity === 'warning'
                          ? 'bg-[#9A6E1B]/12 text-[#9A6E1B] dark:bg-[#DFB962]/18 dark:text-[#DFB962]'
                          : 'bg-[#14171F]/[0.07] text-[#14171F] dark:bg-white/10 dark:text-[#F2F4F8]';

                  return (
                    <motion.div
                      key={alert.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2, delay: idx * 0.04 }}
                      className="rounded-2xl border border-[#14171F]/8 bg-[#F7F8FA] p-3.5 text-center transition-colors hover:border-[#14171F]/16 dark:border-white/10 dark:bg-[#1A1F2B] dark:hover:border-white/20"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold ${badgeCls}`}>
                          {alert.badgeAr}
                        </span>
                        <button
                          type="button"
                          onClick={() => onDismissAlert(alert.id)}
                          aria-label="إغلاق الإشعار"
                          className="rounded-md p-0.5 text-[#6C7689] transition hover:bg-[#14171F]/8 hover:text-[#14171F] dark:hover:bg-white/10 dark:hover:text-white"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <p className="font-display mt-2 text-xs font-black leading-snug text-[#14171F] dark:text-[#F2F4F8]">
                        {alert.titleAr}
                      </p>
                      <p className="mt-1 text-[11px] leading-relaxed text-[#5A6476] dark:text-[#A4AEBF]">
                        {alert.detailAr}
                      </p>

                      {/* Centered Action Buttons */}
                      <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                        {alert.id === 'alert-loss-critical' && (
                          <button
                            type="button"
                            onClick={onFixLosingPrices}
                            className="tap-press btn-crimson-gradient rounded-xl px-3.5 py-1.5 text-[11px] font-bold text-white"
                          >
                            إصلاح الأسعار فوراً
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenAgent(alert.targetAgentId)}
                          className="tap-press rounded-xl border border-[#14171F]/12 bg-white px-3.5 py-1.5 text-[11px] font-bold text-[#14171F] transition hover:border-[#B5141C]/40 hover:text-[#B5141C] dark:border-white/12 dark:bg-[#141822] dark:text-[#F2F4F8]"
                        >
                          {alert.actionLabelAr}
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )
          ) : (
            <div className="space-y-2.5">
              {liveLogs.map((ev, idx) => {
                const dotColor =
                  ev.level === 'alert'
                    ? 'bg-[#B5141C]'
                    : ev.level === 'warn'
                      ? 'bg-[#C6932B]'
                      : ev.level === 'success'
                        ? 'bg-[#15803D]'
                        : 'bg-[#6C7689]';

                return (
                  <motion.div
                    key={ev.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.18, delay: idx * 0.03 }}
                    className="rounded-2xl border border-[#14171F]/8 bg-[#F7F8FA] p-3 text-center transition-colors hover:border-[#14171F]/16 dark:border-white/10 dark:bg-[#1A1F2B]"
                  >
                    <div className="flex items-center justify-between gap-2 text-[10.5px]">
                      <span className="inline-flex min-w-0 items-center gap-1.5 font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotColor}`} />
                        <span className="truncate">{ev.agentNameAr}</span>
                      </span>
                      <span className="shrink-0 font-semibold text-[#6C7689] dark:text-[#848FA3]">
                        {ev.timeLabelAr}
                      </span>
                    </div>

                    <p className="mt-1.5 text-[11px] leading-relaxed text-[#5A6476] dark:text-[#A4AEBF]">
                      {ev.messageAr}
                    </p>

                    <div className="mt-2.5 flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenAgent(ev.agentId)}
                        className="tap-press rounded-lg border border-[#14171F]/10 bg-white px-3 py-1 text-[10.5px] font-bold text-[#14171F] transition hover:border-[#B5141C]/40 hover:text-[#B5141C] dark:border-white/10 dark:bg-[#141822] dark:text-[#F2F4F8]"
                      >
                        فتح القسم
                      </button>
                      {ev.url && (
                        <a
                          href={ev.url}
                          target="_blank"
                          rel="noreferrer"
                          className="tap-press inline-flex items-center gap-1 rounded-lg border border-[#14171F]/10 bg-white px-2.5 py-1 text-[10.5px] font-bold text-[#5A6476] hover:text-[#B5141C] dark:border-white/10 dark:bg-[#141822] dark:text-[#A4AEBF]"
                        >
                          <span>التفاصيل</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
