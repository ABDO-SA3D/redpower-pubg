import { useEffect, useMemo, useRef, useState } from 'react';
import Chip from '@mui/material/Chip';
import FormControlLabel from '@mui/material/FormControlLabel';
import Switch from '@mui/material/Switch';
import {
  Activity,
  ArrowLeftRight,
  CheckCircle2,
  Clock,
  Cloud,
  Crown,
  Play,
  Radio,
  RefreshCw,
  ShieldCheck,
  Workflow,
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
import { getRoleIcon } from '../AdminAiOfficeCanvas';
import { AnimatedBeam } from '../magicui/animated-beam';
import { BorderBeam } from '../magicui/border-beam';
import { DotPattern } from '../magicui/dot-pattern';
import { MagicCard } from '../magicui/magic-card';
import { ShimmerButton } from '../magicui/shimmer-button';

interface AdminLiveMeshVisualizerProps {
  state: SharedWorkspaceState;
  cloudTelemetry: CloudHeartbeatTelemetry | null;
  firestoreSynced: boolean;
  backendConnected: boolean;
  autoSlaWatchEnabled: boolean;
  busyKey?: string | null;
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

export function AdminLiveMeshVisualizer({
  state,
  cloudTelemetry,
  firestoreSynced,
  backendConnected,
  autoSlaWatchEnabled,
  busyKey = null,
  activeChainProgress,
  onToggleAutoSlaWatch,
  onRunChain,
  onOpenAgent,
}: AdminLiveMeshVisualizerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const centerHubRef = useRef<HTMLButtonElement>(null);
  const newsRef = useRef<HTMLButtonElement>(null);
  const pricingRef = useRef<HTMLButtonElement>(null);
  const accountsRef = useRef<HTMLButtonElement>(null);
  const graphicRef = useRef<HTMLButtonElement>(null);
  const socialRef = useRef<HTMLButtonElement>(null);
  const seoRef = useRef<HTMLButtonElement>(null);
  const qaRef = useRef<HTMLButtonElement>(null);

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

  const countRuns = (id: WorkforceAgentId) =>
    state.executionLogs.filter((l) => l.agentId === id).length;

  const renderNode = (
    agentId: WorkforceAgentId,
    ref: React.RefObject<HTMLButtonElement | null>,
    tone: 'input' | 'output',
  ) => {
    const Icon = getRoleIcon(agentId);
    const runs = countRuns(agentId);
    return (
      <button
        ref={ref}
        type="button"
        onClick={() => onOpenAgent(agentId)}
        className="tap-press relative z-20 flex w-full max-w-[200px] items-center justify-between gap-2 rounded-2xl border border-[#14171F]/12 bg-white px-3 py-2.5 text-right shadow-sm transition hover:-translate-y-0.5 hover:border-[#B5141C]/50 dark:border-white/12 dark:bg-[#171C28]"
      >
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
              tone === 'input'
                ? 'bg-[#B5141C]/12 text-[#B5141C] dark:text-[#F28489]'
                : 'bg-[#15803D]/12 text-[#15803D] dark:text-[#86EFAC]'
            }`}
          >
            <Icon className="h-4 w-4" />
          </span>
          <span className="font-display truncate text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
            {WORKFORCE_AGENT_PROFILES[agentId].shortTitleAr}
          </span>
        </div>
        {runs > 0 && (
          <span className="font-mono-num shrink-0 rounded-md bg-[#15803D]/12 px-1.5 py-0.5 text-[10px] font-black text-[#15803D] dark:text-[#86EFAC]">
            {runs}
          </span>
        )}
      </button>
    );
  };

  return (
    <div data-testid="live-mesh-visualizer" className="space-y-4">
      {/* Top Status Strip with Material UI Chips & Switch */}
      <div className="rounded-[24px] border border-[#14171F]/10 bg-white/85 p-4 shadow-xs backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/85">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#B5141C]/12 text-[#B5141C] dark:text-[#F28489]">
              <Workflow className="h-4.5 w-4.5" />
            </span>
            <div>
              <h3 className="font-display text-sm font-black text-[#14171F] dark:text-[#F2F4F8]">
                خريطة التدفق الحي بين الوكلاء (Magic UI Animated Beams)
              </h3>
              <p className="text-[11px] text-[#5A6476] dark:text-[#94A0B4]">
                توقيت القاهرة: <strong className="font-mono-num">{cairoClock}</strong> · النافذة الحالية:{' '}
                <strong>{PHASE_LABELS[currentCairoPhase].titleAr}</strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Chip
              size="small"
              icon={<Cloud className="h-3.5 w-3.5" />}
              color={firestoreSynced ? 'success' : 'default'}
              variant="outlined"
              label={firestoreSynced ? 'Firestore حي' : 'تخزين محلي + سحابي'}
              sx={{ fontSize: '0.68rem' }}
            />
            <Chip
              size="small"
              icon={<Radio className="h-3.5 w-3.5" />}
              color={backendConnected ? 'primary' : 'default'}
              variant="outlined"
              label={backendConnected ? 'Backend API متصل' : 'محرك حتمي مباشر'}
              sx={{ fontSize: '0.68rem' }}
            />
            <FormControlLabel
              control={
                <Switch
                  size="small"
                  checked={autoSlaWatchEnabled}
                  onChange={(_, checked) => onToggleAutoSlaWatch(checked)}
                />
              }
              label={<span className="text-[11px] font-extrabold">مراقبة SLA كل 60ث</span>}
              sx={{ mr: 0, ml: 0 }}
            />
          </div>
        </div>

        {/* MAGIC UI ANIMATED BEAM HUB-AND-SPOKE VISUALIZER */}
        <div
          ref={containerRef}
          className="relative mt-4 overflow-hidden rounded-[22px] border border-[#14171F]/8 bg-[#F7F8FA]/85 p-5 sm:p-7 dark:border-white/10 dark:bg-[#0D1119]/90"
        >
          <DotPattern
            width={20}
            height={20}
            cr={1}
            className="[mask-image:radial-gradient(500px_circle_at_center,white,transparent)] opacity-70"
          />

          <div className="relative z-10 grid grid-cols-1 items-center gap-6 md:grid-cols-3">
            {/* Column 1 (Right in RTL): Inputs & Intelligence */}
            <div className="flex flex-col items-center gap-3.5 md:items-start">
              {renderNode('news_radar', newsRef, 'input')}
              {renderNode('pricing', pricingRef, 'input')}
              {renderNode('accounts', accountsRef, 'input')}
            </div>

            {/* Center Hub: Shared Brain + Orchestrator + CEO */}
            <div className="flex flex-col items-center justify-center">
              <button
                ref={centerHubRef}
                type="button"
                onClick={() => onOpenAgent('orchestrator')}
                className="tap-press relative z-20 flex h-28 w-28 flex-col items-center justify-center gap-1 rounded-[28px] border border-[#B5141C]/35 bg-white text-center shadow-lg transition hover:scale-105 dark:bg-[#161B26]"
              >
                <BorderBeam size={80} duration={6} colorFrom="#B5141C" colorTo="#DFB962" borderWidth={2} />
                <Crown className="h-6 w-6 text-[#B5141C] dark:text-[#F28489]" />
                <span className="font-display text-xs font-black text-[#14171F] dark:text-white">
                  Shared Brain
                </span>
                <span className="text-[9.5px] font-bold text-[#6C7689]">
                  CEO + منسق العمليات
                </span>
              </button>
            </div>

            {/* Column 3 (Left in RTL): Creative, Social, SEO & QA */}
            <div className="flex flex-col items-center gap-3 md:items-end">
              {renderNode('graphic', graphicRef, 'output')}
              {renderNode('social', socialRef, 'output')}
              {renderNode('seo_geo', seoRef, 'output')}
              {renderNode('qa_security', qaRef, 'output')}
            </div>
          </div>

          {/* 7 Real Animated SVG Curved Light Beams */}
          <AnimatedBeam
            containerRef={containerRef}
            fromRef={newsRef}
            toRef={centerHubRef}
            curvature={-28}
            duration={4.2}
            gradientStartColor="#B5141C"
            gradientStopColor="#DFB962"
          />
          <AnimatedBeam
            containerRef={containerRef}
            fromRef={pricingRef}
            toRef={centerHubRef}
            curvature={0}
            duration={3.6}
            delay={0.4}
            gradientStartColor="#DFB962"
            gradientStopColor="#15803D"
          />
          <AnimatedBeam
            containerRef={containerRef}
            fromRef={accountsRef}
            toRef={centerHubRef}
            curvature={28}
            duration={4.5}
            delay={0.8}
            gradientStartColor="#B5141C"
            gradientStopColor="#38BDF8"
          />

          <AnimatedBeam
            containerRef={containerRef}
            fromRef={centerHubRef}
            toRef={graphicRef}
            curvature={-34}
            duration={4}
            delay={0.2}
            gradientStartColor="#DFB962"
            gradientStopColor="#38BDF8"
          />
          <AnimatedBeam
            containerRef={containerRef}
            fromRef={centerHubRef}
            toRef={socialRef}
            curvature={-12}
            duration={3.8}
            delay={0.6}
            gradientStartColor="#B5141C"
            gradientStopColor="#DFB962"
          />
          <AnimatedBeam
            containerRef={containerRef}
            fromRef={centerHubRef}
            toRef={seoRef}
            curvature={12}
            duration={4.3}
            delay={1.0}
            gradientStartColor="#38BDF8"
            gradientStopColor="#15803D"
          />
          <AnimatedBeam
            containerRef={containerRef}
            fromRef={centerHubRef}
            toRef={qaRef}
            curvature={34}
            duration={4.6}
            delay={1.3}
            gradientStartColor="#15803D"
            gradientStopColor="#DFB962"
          />
        </div>

        {/* Live Step-by-Step Chain Progress Ribbon */}
        {activeChainProgress && (
          <div className="mt-3.5 rounded-2xl border border-[#15803D]/25 bg-[#15803D]/[0.06] p-3 dark:border-[#86EFAC]/25 dark:bg-[#15803D]/12">
            <div className="flex items-center gap-2 text-xs font-black text-[#15803D] dark:text-[#86EFAC]">
              <Activity className="h-4 w-4" />
              <span>التنفيذ المباشر: {activeChainProgress.titleAr}</span>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {activeChainProgress.steps.map((s, idx) => (
                <span
                  key={`${s.agentId}-${idx}`}
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[10.5px] font-extrabold text-[#14171F] shadow-2xs dark:bg-[#141822] dark:text-[#F2F4F8]"
                >
                  {s.done ? (
                    <CheckCircle2 className="h-3 w-3 text-[#15803D]" />
                  ) : (
                    <RefreshCw className="h-3 w-3 animate-spin text-[#B5141C]" />
                  )}
                  <span>
                    {WORKFORCE_AGENT_PROFILES[s.agentId].shortTitleAr}: {s.labelAr}
                  </span>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* 24/7 Cloud Heartbeat Telemetry Strip */}
        {cloudTelemetry && (
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#14171F]/8 bg-[#F4F6F9] px-3.5 py-2.5 text-[11px] dark:border-white/10 dark:bg-[#0E1118]">
            <div className="flex flex-wrap items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#15803D]" />
              <span className="font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                آخر نبض سحابي 24/7 ({cloudTelemetry.cairoTimeLabel}):
              </span>
              <span className="text-[#5A6476] dark:text-[#A4AEBF]">{cloudTelemetry.summaryAr}</span>
            </div>
            <span className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 font-mono-num text-[10.5px] font-bold text-[#15803D] dark:bg-[#171E2E] dark:text-[#86EFAC]">
              <Clock className="h-3 w-3" />
              60UC={cloudTelemetry.price60Egp} · 660UC={cloudTelemetry.price660Egp} (-
              {cloudTelemetry.detectedDiscountPct}%)
            </span>
          </div>
        )}
      </div>

      {/* 3 One-Click Multi-Agent Chains (MagicCard + ShimmerButton) */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {(
          [
            {
              id: 'midasbuy_promo_to_campaign' as WorkflowChainId,
              badge: 'Chain A',
              title: 'خصم Midasbuy ← حملة كاملة',
              desc: 'الأخبار ← التسعير ← تدقيق QA ← الجرافيك ← السوشيال ← SEO ← موافقة بضغطة زر',
            },
            {
              id: 'delayed_order_rescue' as WorkflowChainId,
              badge: 'Chain B',
              title: 'إنقاذ الطلبات المتأخرة والشراء الذكي',
              desc: 'مراقب SLA ← طمأنة واتساب ← أرخص مصدر شراء ← فحص الاحتيال ← تقرير الـ CEO',
            },
            {
              id: 'autonomous_daily_growth_sprint' as WorkflowChainId,
              badge: 'Chain C',
              title: 'سبرنت النمو اليومي الذاتي (22 مهمة)',
              desc: 'الاجتماع الصباحي ← توليد 22 مهمة موزعة ← ترتيب الاعتماديات ← تنفيذ Tier-1',
            },
          ] as const
        ).map((chain) => {
          const running = busyKey === `chain-${chain.id}`;
          return (
            <MagicCard key={chain.id} className="h-full">
              <div className="flex h-full flex-col justify-between gap-3 p-4 text-right">
                <div>
                  <Chip
                    size="small"
                    color="primary"
                    label={chain.badge}
                    sx={{ height: 22, fontSize: '0.66rem' }}
                  />
                  <h4 className="font-display mt-2 text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                    {chain.title}
                  </h4>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#5A6476] dark:text-[#94A0B4]">
                    {chain.desc}
                  </p>
                </div>

                <ShimmerButton
                  type="button"
                  disabled={busyKey !== null}
                  onClick={() => onRunChain(chain.id)}
                  className="w-full"
                >
                  {running ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
                  <span>{running ? 'جاري تشغيل السلسلة...' : 'تشغيل السلسلة الآن'}</span>
                </ShimmerButton>
              </div>
            </MagicCard>
          );
        })}
      </div>

      {/* Live Inter-Agent Handoffs Bridge (Cleanly housed INSIDE Tab 3!) */}
      <div className="rounded-[24px] border border-[#14171F]/10 bg-white/85 p-4 backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/85">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="h-4 w-4 text-[#B5141C]" />
            <h4 className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
              آخر التسليمات المباشرة بين الأقسام ({state.handoffs.length})
            </h4>
          </div>
          <span className="text-[10.5px] font-bold text-[#6C7689]">اضغط على أي تسليم لفتح القسم المستلم</span>
        </div>

        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {state.handoffs.slice(0, 6).map((h) => (
            <button
              key={h.id}
              type="button"
              onClick={() => onOpenAgent(h.toAgent)}
              className="tap-press rounded-2xl border border-[#14171F]/8 bg-[#F7F8FA] p-3 text-right transition hover:border-[#B5141C]/45 dark:border-white/10 dark:bg-[#1B202D]"
            >
              <div className="flex items-center justify-between gap-2 text-[10.5px] font-extrabold">
                <span className="text-[#B5141C] dark:text-[#F28489]">
                  {WORKFORCE_AGENT_PROFILES[h.fromAgent].shortTitleAr}
                </span>
                <ArrowLeftRight className="h-3 w-3 text-[#9A6E1B] dark:text-[#DFB962]" />
                <span className="text-[#14171F] dark:text-[#F2F4F8]">
                  {WORKFORCE_AGENT_PROFILES[h.toAgent].shortTitleAr}
                </span>
              </div>
              <p className="font-display mt-1 text-xs font-black text-[#14171F] dark:text-white">
                {h.subjectAr}
              </p>
              <p className="mt-0.5 line-clamp-2 text-[10.5px] text-[#5A6476] dark:text-[#A4AEBF]">
                {h.summaryAr}
              </p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
