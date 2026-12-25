import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Crown,
  Flame,
  Play,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Sun,
  Sunset,
  Moon,
  X,
  Zap,
} from 'lucide-react';
import {
  WORKFORCE_AGENT_ORDER,
  WORKFORCE_AGENT_PROFILES,
  type HeartbeatPhase,
  type PendingApprovalItem,
  type SharedWorkspaceState,
  type TaskPriority,
  type TaskStatus,
  type WorkflowChainId,
  type WorkforceAgentId,
  type WorkforceTask,
} from '../../../shared/workforce/index';

interface AdminCeoMissionBoardProps {
  state: SharedWorkspaceState;
  busyKey: string | null;
  backendConnected: boolean;
  onRunStandup: (focusGoal: string, taskCount: number) => void;
  onRunHeartbeat: (phase: HeartbeatPhase) => void;
  onRunChain: (chainId: WorkflowChainId) => void;
  onExecuteTaskSkill: (task: WorkforceTask) => void;
  onToggleTaskStatus: (taskId: string, nextStatus: TaskStatus) => void;
  onResolveApproval: (item: PendingApprovalItem, decision: 'approved' | 'rejected') => void;
  onUpdateOwnerFocus: (focusAr: string, goalAr: string) => void;
  onOpenAgent: (agentId: WorkforceAgentId) => void;
}

const PRIORITY_STYLE: Record<TaskPriority, { labelAr: string; cls: string }> = {
  critical: {
    labelAr: 'عاجل',
    cls: 'bg-[#B5141C]/12 text-[#B5141C] dark:bg-[#B5141C]/25 dark:text-[#F28489]',
  },
  high: {
    labelAr: 'عالي',
    cls: 'bg-[#9A6E1B]/12 text-[#9A6E1B] dark:bg-[#DFB962]/20 dark:text-[#DFB962]',
  },
  medium: {
    labelAr: 'متوسط',
    cls: 'bg-[#0369A1]/12 text-[#0369A1] dark:bg-[#38BDF8]/20 dark:text-[#7DD3FC]',
  },
  low: {
    labelAr: 'عادي',
    cls: 'bg-[#14171F]/8 text-[#5A6476] dark:bg-white/10 dark:text-[#A4AEBF]',
  },
};

export function AdminCeoMissionBoard({
  state,
  busyKey,
  backendConnected,
  onRunStandup,
  onRunHeartbeat,
  onRunChain,
  onExecuteTaskSkill,
  onToggleTaskStatus,
  onResolveApproval,
  onUpdateOwnerFocus,
  onOpenAgent,
}: AdminCeoMissionBoardProps) {
  const [agentFilter, setAgentFilter] = useState<WorkforceAgentId | 'all'>('all');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'completed'>('all');
  const [focusGoal, setFocusGoal] = useState('growth_and_profit');
  const [ownerFocusDraft, setOwnerFocusDraft] = useState(state.ownerContext.currentFocusAr);
  const [ownerGoalDraft, setOwnerGoalDraft] = useState(state.ownerContext.activeGoalAr);

  const pendingApprovals = state.pendingApprovals.filter((a) => a.status === 'pending');

  const filteredTasks = state.tasks.filter((task) => {
    if (agentFilter !== 'all' && task.assignedAgent !== agentFilter) return false;
    if (priorityFilter !== 'all' && task.priority !== priorityFilter) return false;
    if (statusFilter === 'open' && task.status === 'completed') return false;
    if (statusFilter === 'completed' && task.status !== 'completed') return false;
    return true;
  });

  const completedCount = state.tasks.filter((t) => t.status === 'completed').length;

  return (
    <div data-testid="ceo-mission-board" className="space-y-4">
      {/* Row 1: Autonomous Heartbeat + 3 Multi-Agent Chains (Clean Glassmorphism) */}
      <div className="rounded-[22px] border border-[#14171F]/10 bg-white/85 p-4 shadow-2xs backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/85">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#14171F]/8 pb-3 dark:border-white/10">
          <div className="flex items-center gap-2">
            <Crown className="h-4.5 w-4.5 text-[#B5141C]" />
            <div>
              <h3 className="font-display text-sm font-black text-[#14171F] dark:text-[#F2F4F8]">
                غرفة القيادة الذاتية — السلاسل المترابطة والنبض اليومي
              </h3>
              <p className="text-[11px] text-[#5A6476] dark:text-[#94A0B4]">
                9 وكلاء متخصصين · 83 مهارة حقيقية · {backendConnected ? 'متصل بالسيرفر الخلفي المحمي' : 'يعمل بالمحرك الحتمي المتزامن'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { phase: 'morning_standup', labelAr: 'الصباحي', Icon: Sun },
                { phase: 'midday_pulse', labelAr: 'الظهر', Icon: Flame },
                { phase: 'egypt_peak_evening', labelAr: 'ذروة المساء', Icon: Sunset },
                { phase: 'nightly_wrapup', labelAr: 'ملخص الليل', Icon: Moon },
              ] as const
            ).map(({ phase, labelAr, Icon }) => (
              <button
                key={phase}
                type="button"
                disabled={busyKey !== null}
                onClick={() => onRunHeartbeat(phase)}
                className={`tap-press inline-flex min-h-[32px] items-center gap-1 rounded-xl border px-2.5 text-[11px] font-extrabold transition ${
                  state.heartbeat.lastPhase === phase
                    ? 'border-[#B5141C]/40 bg-[#B5141C]/10 text-[#B5141C] dark:text-[#F28489]'
                    : 'border-[#14171F]/10 bg-[#F7F8FA] text-[#374151] hover:border-[#B5141C]/35 dark:border-white/10 dark:bg-[#1B202D] dark:text-[#D1D8E4]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{labelAr}</span>
              </button>
            ))}
          </div>
        </div>

        {/* 3 Mandatory Multi-Agent Workflow Chains */}
        <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-3">
          {(
            [
              {
                id: 'midasbuy_promo_to_campaign' as WorkflowChainId,
                badgeAr: 'Chain A',
                titleAr: 'خصم Midasbuy ← حملة كاملة',
                flowAr: 'الأخبار ← التسعير ← QA ← الجرافيك ← السوشيال ← SEO',
              },
              {
                id: 'delayed_order_rescue' as WorkflowChainId,
                badgeAr: 'Chain B',
                titleAr: 'إنقاذ الطلبات المتأخرة والشراء الذكي',
                flowAr: 'SLA ← طمأنة واتساب ← أرخص شراء ← QA ← CEO',
              },
              {
                id: 'autonomous_daily_growth_sprint' as WorkflowChainId,
                badgeAr: 'Chain C',
                titleAr: 'سبرنت النمو اليومي الذاتي (22 مهمة)',
                flowAr: 'الصباحي ← 22 مهمة ← تنسيق ← تشغيل Tier-1',
              },
            ] as const
          ).map((chain) => {
            const running = busyKey === `chain-${chain.id}`;
            return (
              <button
                key={chain.id}
                type="button"
                disabled={busyKey !== null}
                onClick={() => onRunChain(chain.id)}
                className="tap-press group flex flex-col justify-between rounded-2xl border border-[#14171F]/10 bg-[#F7F8FA]/90 p-3 text-right transition hover:border-[#B5141C]/45 hover:bg-white dark:border-white/10 dark:bg-[#1B202D]/85 dark:hover:bg-[#1F2535]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-[#B5141C]/12 px-2 py-0.5 text-[10px] font-black text-[#B5141C] dark:bg-[#B5141C]/25 dark:text-[#F28489]">
                    {chain.badgeAr}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10.5px] font-extrabold text-[#15803D] dark:text-[#86EFAC]">
                    {running ? <RefreshCw className="h-3 w-3 animate-spin" /> : <Play className="h-3 w-3" />}
                    <span>{running ? 'جاري التنفيذ...' : 'تشغيل الآن'}</span>
                  </span>
                </div>
                <p className="font-display mt-2 text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                  {chain.titleAr}
                </p>
                <p className="mt-1 text-[10.5px] leading-relaxed text-[#5A6476] dark:text-[#94A0B4]">
                  {chain.flowAr}
                </p>
              </button>
            );
          })}
        </div>

        {/* Owner Shared Brain Context Sync */}
        <div className="mt-3 grid grid-cols-1 gap-2 border-t border-[#14171F]/8 pt-3 md:grid-cols-12 dark:border-white/10">
          <input
            type="text"
            value={ownerFocusDraft}
            onChange={(e) => setOwnerFocusDraft(e.target.value)}
            placeholder="تركيز المالك الآن (يُبث لكل الوكلاء الـ 9)..."
            className="min-h-[36px] rounded-xl border border-[#14171F]/10 bg-[#F7F8FA] px-3 text-xs font-semibold md:col-span-5 dark:border-white/10 dark:bg-[#0E1118]"
          />
          <input
            type="text"
            value={ownerGoalDraft}
            onChange={(e) => setOwnerGoalDraft(e.target.value)}
            placeholder="الهدف الاستراتيجي النشط..."
            className="min-h-[36px] rounded-xl border border-[#14171F]/10 bg-[#F7F8FA] px-3 text-xs font-semibold md:col-span-5 dark:border-white/10 dark:bg-[#0E1118]"
          />
          <button
            type="button"
            onClick={() => onUpdateOwnerFocus(ownerFocusDraft, ownerGoalDraft)}
            className="tap-press inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl border border-[#14171F]/12 bg-white px-3 text-xs font-extrabold text-[#14171F] hover:border-[#B5141C]/40 hover:text-[#B5141C] md:col-span-2 dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
          >
            <Zap className="h-3.5 w-3.5 text-[#B5141C]" />
            <span>مزامنة السياق</span>
          </button>
        </div>
      </div>

      {/* Row 2: Tier-2 One-Click Owner Approval Cards (Only shown when pending) */}
      {pendingApprovals.length > 0 && (
        <div className="rounded-[22px] border border-[#9A6E1B]/30 bg-white/90 p-4 backdrop-blur-md dark:border-[#DFB962]/30 dark:bg-[#181713]/85">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-[#9A6E1B] dark:text-[#DFB962]" />
            <h4 className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
              قرارات جاهزة بانتظار موافقتك بضغطة زر ({pendingApprovals.length})
            </h4>
          </div>
          <div className="mt-2.5 grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {pendingApprovals.slice(0, 6).map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-2 rounded-2xl border border-[#14171F]/8 bg-[#F7F8FA] p-3 dark:border-white/10 dark:bg-[#1B202D]"
              >
                <div>
                  <span className="text-[10px] font-extrabold text-[#9A6E1B] dark:text-[#DFB962]">
                    {WORKFORCE_AGENT_PROFILES[item.agentId]?.shortTitleAr}
                  </span>
                  <p className="font-display mt-0.5 text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                    {item.titleAr}
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#5A6476] dark:text-[#A4AEBF]">
                    {item.detailAr}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onResolveApproval(item, 'approved')}
                    className="tap-press inline-flex items-center gap-1 rounded-xl bg-[#15803D] px-3 py-1.5 text-[11px] font-extrabold text-white"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>اعتماد وتنفيذ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onResolveApproval(item, 'rejected')}
                    className="tap-press inline-flex items-center gap-1 rounded-xl border border-[#14171F]/12 bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#5A6476] dark:border-white/12 dark:bg-[#141822]"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>تجاهل</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Row 3: CEO Daily Mission Board (15–30+ Concrete Auto-Generated Tasks) */}
      <div className="rounded-[22px] border border-[#14171F]/10 bg-white/85 p-4 shadow-2xs backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/85">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-sm font-black text-[#14171F] dark:text-[#F2F4F8]">
              لوحة مهام المدير التنفيذي اليومية ({state.tasks.length} مهمة · {completedCount} مكتملة)
            </h3>
            <p className="mt-0.5 text-[11px] text-[#5A6476] dark:text-[#94A0B4]">
              كل مهمة مربوطة بمهارة تنفيذية حقيقية وKPI محدد ومسار تسليم — اضغط «تنفيذ» لتشغيلها فوراً.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={focusGoal}
              onChange={(e) => setFocusGoal(e.target.value)}
              className="min-h-[34px] rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-2.5 text-[11.5px] font-bold dark:border-white/12 dark:bg-[#1B202D]"
            >
              <option value="growth_and_profit">هدف: نمو + أقصى ربح</option>
              <option value="customer_acquisition">هدف: جذب عملاء جدد</option>
              <option value="season_launch">هدف: إطلاق سيزون / RP</option>
              <option value="seo_and_trust">هدف: تصدر البحث والثقة</option>
            </select>
            <button
              type="button"
              disabled={busyKey !== null}
              onClick={() => onRunStandup(focusGoal, 22)}
              className="tap-press btn-crimson-gradient inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-extrabold text-white"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>توليد خطة يومية جديدة (22 مهمة)</span>
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="mt-3 flex flex-wrap items-center gap-2 border-y border-[#14171F]/8 py-2.5 dark:border-white/10">
          <select
            value={agentFilter}
            onChange={(e) => setAgentFilter(e.target.value as WorkforceAgentId | 'all')}
            className="min-h-[32px] rounded-xl border border-[#14171F]/10 bg-[#F7F8FA] px-2.5 text-[11px] font-bold dark:border-white/10 dark:bg-[#1B202D]"
          >
            <option value="all">كل الأقسام ({state.tasks.length})</option>
            {WORKFORCE_AGENT_ORDER.map((id) => (
              <option key={id} value={id}>
                {WORKFORCE_AGENT_PROFILES[id].shortTitleAr} (
                {state.tasks.filter((t) => t.assignedAgent === id).length})
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | 'all')}
            className="min-h-[32px] rounded-xl border border-[#14171F]/10 bg-[#F7F8FA] px-2.5 text-[11px] font-bold dark:border-white/10 dark:bg-[#1B202D]"
          >
            <option value="all">كل الأولويات</option>
            <option value="critical">عاجل</option>
            <option value="high">عالي</option>
            <option value="medium">متوسط</option>
          </select>

          <div className="flex items-center gap-1 rounded-xl bg-[#F4F6F9] p-0.5 dark:bg-[#0E1118]">
            {(
              [
                { id: 'all', label: 'الكل' },
                { id: 'open', label: 'نشط' },
                { id: 'completed', label: 'مكتمل' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStatusFilter(opt.id)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold ${
                  statusFilter === opt.id
                    ? 'bg-white text-[#14171F] shadow-2xs dark:bg-[#1B202D] dark:text-white'
                    : 'text-[#5A6476] dark:text-[#94A0B4]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Task Cards Grid */}
        <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {filteredTasks.map((task) => {
            const done = task.status === 'completed';
            const prio = PRIORITY_STYLE[task.priority];
            const running = busyKey === `task-${task.id}`;
            return (
              <div
                key={task.id}
                className={`flex flex-col justify-between gap-2.5 rounded-2xl border p-3 transition ${
                  done
                    ? 'border-[#15803D]/20 bg-[#15803D]/[0.04] opacity-85 dark:border-[#86EFAC]/15'
                    : 'border-[#14171F]/8 bg-[#F7F8FA]/80 hover:border-[#14171F]/18 dark:border-white/10 dark:bg-[#1B202D]/75'
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-extrabold ${prio.cls}`}>
                        {prio.labelAr}
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenAgent(task.assignedAgent)}
                        className="rounded-md bg-white px-2 py-0.5 text-[10px] font-extrabold text-[#14171F] hover:text-[#B5141C] dark:bg-[#141822] dark:text-[#F2F4F8]"
                      >
                        {WORKFORCE_AGENT_PROFILES[task.assignedAgent].shortTitleAr}
                      </button>
                      {task.handoffTarget && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#6C7689]">
                          <ArrowLeft className="h-2.5 w-2.5" />
                          {WORKFORCE_AGENT_PROFILES[task.handoffTarget].shortTitleAr}
                        </span>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#6C7689]">
                      <Clock className="h-3 w-3" />
                      {task.dueTime}
                    </span>
                  </div>

                  <p
                    className={`font-display mt-2 text-xs font-black leading-snug ${
                      done
                        ? 'text-[#15803D] line-through dark:text-[#86EFAC]'
                        : 'text-[#14171F] dark:text-[#F2F4F8]'
                    }`}
                  >
                    {task.title}
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#5A6476] dark:text-[#A4AEBF]">
                    {task.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#14171F]/8 pt-2 dark:border-white/10">
                  <span className="text-[10px] font-bold text-[#6C7689] dark:text-[#8E98AC]">
                    KPI: {task.expectedKPI}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {task.skillId && !done && (
                      <button
                        type="button"
                        disabled={busyKey !== null}
                        onClick={() => onExecuteTaskSkill(task)}
                        className="tap-press inline-flex items-center gap-1 rounded-lg bg-[#B5141C]/10 px-2.5 py-1 text-[10.5px] font-extrabold text-[#B5141C] transition hover:bg-[#B5141C] hover:text-white dark:text-[#F28489]"
                      >
                        {running ? <RefreshCw className="h-3 w-3 animate-spin" /> : <Play className="h-3 w-3" />}
                        <span>تنفيذ</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onToggleTaskStatus(task.id, done ? 'pending' : 'completed')}
                      className={`tap-press inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-bold ${
                        done
                          ? 'bg-[#15803D]/15 text-[#15803D] dark:text-[#86EFAC]'
                          : 'border border-[#14171F]/10 bg-white text-[#5A6476] dark:border-white/10 dark:bg-[#141822]'
                      }`}
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      <span>{done ? 'مكتمل' : 'تحديد كمنجز'}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
