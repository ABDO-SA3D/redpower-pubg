import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Cloud,
  Radio,
  RefreshCw,
  ShieldCheck,
  Workflow,
  Zap,
} from 'lucide-react';
import {
  WORKFORCE_AGENT_PROFILES,
  getSuggestedCairoHeartbeatPhase,
  type HeartbeatPhase,
  type SharedWorkspaceState,
  type WorkflowChainId,
  type WorkforceAgentId,
} from '../../../shared/workforce/index';
import type { CloudHeartbeatTelemetry } from '../../services/workforceCloudSync';

interface AdminLiveMeshVisualizerProps {
  state: SharedWorkspaceState;
  cloudTelemetry: CloudHeartbeatTelemetry | null;
  firestoreSynced: boolean;
  backendConnected: boolean;
  autoSlaWatchEnabled: boolean;
  activeChainProgress: {
    chainId: WorkflowChainId;
    titleAr: string;
    steps: ReadonlyArray<{ agentId: WorkforceAgentId; labelAr: string; done: boolean }>;
  } | null;
  onToggleAutoSlaWatch: (enabled: boolean) => void;
  onRunChain: (chainId: WorkflowChainId) => void;
  onOpenAgent: (agentId: WorkforceAgentId) => void;
}

const PHASE_LABELS: Record<HeartbeatPhase, { titleAr: string; windowAr: string }> = {
  morning_standup: { titleAr: 'الاجتماع الصباحي', windowAr: '09:00 ص القاهرة' },
  midday_pulse: { titleAr: 'نبضة منتصف اليوم', windowAr: '02:00 م القاهرة' },
  egypt_peak_evening: { titleAr: 'ذروة المساء (مصر)', windowAr: '08:30 م القاهرة' },
  nightly_wrapup: { titleAr: 'ملخص نهاية اليوم', windowAr: '11:30 م القاهرة' },
};

const MESH_PIPELINE_A: readonly WorkforceAgentId[] = [
  'news_radar',
  'pricing',
  'qa_security',
  'graphic',
  'social',
  'seo_geo',
];

const MESH_PIPELINE_B: readonly WorkforceAgentId[] = [
  'accounts',
  'qa_security',
  'orchestrator',
  'ceo',
];

export function AdminLiveMeshVisualizer({
  state,
  cloudTelemetry,
  firestoreSynced,
  backendConnected,
  autoSlaWatchEnabled,
  activeChainProgress,
  onToggleAutoSlaWatch,
  onRunChain,
  onOpenAgent,
}: AdminLiveMeshVisualizerProps) {
  const [cairoClock, setCairoClock] = useState(() =>
    new Date().toLocaleTimeString('ar-EG', {
      timeZone: 'Africa/Cairo',
      hour: '2-digit',
      minute: '2-digit',
    }),
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setCairoClock(
        new Date().toLocaleTimeString('ar-EG', {
          timeZone: 'Africa/Cairo',
          hour: '2-digit',
          minute: '2-digit',
        }),
      );
    }, 30_000);
    return () => window.clearInterval(id);
  }, []);

  const currentCairoPhase = useMemo(() => getSuggestedCairoHeartbeatPhase(), []);

  const activeEdges = useMemo(() => {
    const set = new Set<string>();
    for (const h of state.handoffs.slice(0, 12)) {
      set.add(`${h.fromAgent}->${h.toAgent}`);
    }
    return set;
  }, [state.handoffs]);

  const countRuns = (id: WorkforceAgentId) =>
    state.executionLogs.filter((l) => l.agentId === id).length;

  const renderPipelineRow = (
    titleAr: string,
    chainId: WorkflowChainId,
    nodes: readonly WorkforceAgentId[],
  ) => (
    <div className="rounded-2xl border border-[#14171F]/8 bg-[#F7F8FA]/85 p-3 dark:border-white/10 dark:bg-[#0E1118]/80">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-black text-[#14171F] dark:text-[#F2F4F8]">{titleAr}</span>
        <button
          type="button"
          onClick={() => onRunChain(chainId)}
          className="tap-press inline-flex items-center gap-1 rounded-lg bg-[#B5141C]/10 px-2.5 py-1 text-[10.5px] font-extrabold text-[#B5141C] transition hover:bg-[#B5141C] hover:text-white dark:text-[#F28489]"
        >
          <Zap className="h-3 w-3" />
          <span>تشغيل المسار</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {nodes.map((agentId, idx) => {
          const nextId = nodes[idx + 1];
          const edgeActive = nextId ? activeEdges.has(`${agentId}->${nextId}`) : false;
          const runs = countRuns(agentId);
          return (
            <div key={`${titleAr}-${agentId}`} className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onOpenAgent(agentId)}
                className={`tap-press inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-extrabold transition ${
                  runs > 0
                    ? 'border-[#15803D]/35 bg-white text-[#14171F] shadow-2xs dark:border-[#86EFAC]/30 dark:bg-[#171E2E] dark:text-white'
                    : 'border-[#14171F]/10 bg-white/80 text-[#5A6476] hover:border-[#B5141C]/40 dark:border-white/10 dark:bg-[#141822] dark:text-[#A4AEBF]'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${runs > 0 ? 'bg-[#15803D]' : 'bg-[#9CA3AF]'}`}
                />
                <span>{WORKFORCE_AGENT_PROFILES[agentId].shortTitleAr}</span>
                {runs > 0 && (
                  <span className="font-mono-num rounded bg-[#15803D]/12 px-1 text-[9.5px] text-[#15803D] dark:text-[#86EFAC]">
                    {runs}
                  </span>
                )}
              </button>
              {nextId && (
                <ArrowLeft
                  className={`h-3.5 w-3.5 shrink-0 ${
                    edgeActive ? 'text-[#B5141C]' : 'text-[#9CA3AF] dark:text-[#4B5563]'
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div
      data-testid="live-mesh-visualizer"
      className="rounded-[22px] border border-[#14171F]/10 bg-white/85 p-4 shadow-2xs backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/85"
    >
      {/* Top Status Bar: Cloud Sync + 24/7 Cairo Heartbeat + Auto-SLA Watchdog */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#14171F]/8 pb-3 dark:border-white/10">
        <div className="flex items-center gap-2">
          <Workflow className="h-4 w-4 text-[#B5141C]" />
          <div>
            <h3 className="font-display text-xs font-black text-[#14171F] sm:text-sm dark:text-[#F2F4F8]">
              شبكة التدفق الحية بين الوكلاء (Agent Mesh) والنبض السحابي 24/7
            </h3>
            <p className="text-[10.5px] text-[#5A6476] dark:text-[#94A0B4]">
              توقيت القاهرة الآن: <strong className="font-mono-num">{cairoClock}</strong> · النافذة الحالية:{' '}
              <strong>{PHASE_LABELS[currentCairoPhase].titleAr}</strong>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[10.5px] font-extrabold ${
              firestoreSynced
                ? 'bg-[#15803D]/12 text-[#15803D] dark:bg-[#15803D]/25 dark:text-[#86EFAC]'
                : 'bg-[#14171F]/[0.06] text-[#5A6476] dark:bg-white/10 dark:text-[#A4AEBF]'
            }`}
          >
            <Cloud className="h-3 w-3" />
            <span>{firestoreSynced ? 'Firestore Shared Brain حي' : 'مزامنة محلية + سحابية'}</span>
          </span>

          <span
            className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[10.5px] font-extrabold ${
              backendConnected
                ? 'bg-[#0369A1]/12 text-[#0369A1] dark:bg-[#38BDF8]/20 dark:text-[#7DD3FC]'
                : 'bg-[#14171F]/[0.06] text-[#5A6476] dark:bg-white/10 dark:text-[#A4AEBF]'
            }`}
          >
            <Radio className="h-3 w-3" />
            <span>{backendConnected ? 'Backend API متصل' : 'محرك حتمي مباشر'}</span>
          </span>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#14171F]/10 bg-[#F7F8FA] px-2.5 py-1 text-[10.5px] font-extrabold text-[#374151] dark:border-white/10 dark:bg-[#1B202D] dark:text-[#D1D8E4]">
            <input
              type="checkbox"
              checked={autoSlaWatchEnabled}
              onChange={(e) => onToggleAutoSlaWatch(e.target.checked)}
              className="accent-[#B5141C]"
            />
            <span>مراقبة SLA تلقائية كل 60ث</span>
          </label>
        </div>
      </div>

      {/* Live Step-by-Step Chain Progress Ribbon (Shown when a Chain just executed or is running) */}
      {activeChainProgress && (
        <div className="mt-3 rounded-2xl border border-[#15803D]/25 bg-[#15803D]/[0.06] p-3 dark:border-[#86EFAC]/25 dark:bg-[#15803D]/12">
          <div className="flex items-center gap-2 text-xs font-black text-[#15803D] dark:text-[#86EFAC]">
            <Activity className="h-4 w-4" />
            <span>مسار التنفيذ المباشر: {activeChainProgress.titleAr}</span>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {activeChainProgress.steps.map((s, idx) => (
              <span
                key={`${s.agentId}-${idx}`}
                className="inline-flex items-center gap-1 rounded-lg bg-white/90 px-2 py-1 text-[10.5px] font-extrabold text-[#14171F] shadow-2xs dark:bg-[#141822] dark:text-[#F2F4F8]"
              >
                {s.done ? (
                  <CheckCircle2 className="h-3 w-3 text-[#15803D]" />
                ) : (
                  <RefreshCw className="h-3 w-3 animate-spin text-[#B5141C]" />
                )}
                <span>{WORKFORCE_AGENT_PROFILES[s.agentId].shortTitleAr}: {s.labelAr}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Visual Mesh Pipelines */}
      <div className="mt-3 grid grid-cols-1 gap-2.5 xl:grid-cols-2">
        {renderPipelineRow(
          'مسار A: من رصد خصم Midasbuy ← حملة كاملة وموافقة المالك',
          'midasbuy_promo_to_campaign',
          MESH_PIPELINE_A,
        )}
        {renderPipelineRow(
          'مسار B: إنقاذ الطلبات المتأخرة (SLA) والشراء الذكي والأمان',
          'delayed_order_rescue',
          MESH_PIPELINE_B,
        )}
      </div>

      {/* 24/7 Cloud Heartbeat Telemetry Strip */}
      {cloudTelemetry && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#14171F]/8 bg-[#F4F6F9] px-3.5 py-2.5 text-[11px] dark:border-white/10 dark:bg-[#0E1118]">
          <div className="flex flex-wrap items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#15803D]" />
            <span className="font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
              آخر نبض سحابي 24/7 ({cloudTelemetry.cairoTimeLabel}):
            </span>
            <span className="text-[#5A6476] dark:text-[#A4AEBF]">{cloudTelemetry.summaryAr}</span>
          </div>
          <div className="flex items-center gap-2 font-mono-num text-[10.5px] font-bold">
            <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 text-[#15803D] dark:bg-[#171E2E] dark:text-[#86EFAC]">
              <Clock className="h-3 w-3" />
              Midasbuy: 60UC={cloudTelemetry.price60Egp} · 660UC={cloudTelemetry.price660Egp} (-
              {cloudTelemetry.detectedDiscountPct}%)
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
