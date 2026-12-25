import { useMemo, useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  ExternalLink,
  History,
  Inbox,
  Play,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';
import {
  WORKFORCE_AGENT_ORDER,
  WORKFORCE_AGENT_PROFILES,
  type AgentHandoff,
  type AgentSkillDefinition,
  type SharedWorkspaceState,
  type SkillActionButton,
  type SkillExecutionLog,
  type TaskStatus,
  type WorkforceAgentId,
  type WorkforceTask,
} from '../../../shared/workforce/index';
import { UniqueAgentAvatarSvg, getRoleIcon } from '../AdminAiOfficeCanvas';

interface AdminWorkforceAgentViewProps {
  agentId: WorkforceAgentId;
  state: SharedWorkspaceState;
  busyKey: string | null;
  loadingCloud: boolean;
  serverAiReady: boolean;
  specializedWorkspace?: ReactNode;
  onRefresh: () => void;
  onBackToHq: () => void;
  onExecuteSkill: (
    agentId: WorkforceAgentId,
    skillId: string,
    params: Record<string, unknown>,
    enhanceWithAi: boolean,
  ) => void;
  onActionTrigger: (action: SkillActionButton, fromAgent: WorkforceAgentId) => void;
  onDispatchHandoff: (toAgent: WorkforceAgentId, subjectAr: string, summaryAr: string) => void;
  onUpdateHandoffStatus: (handoffId: string, status: AgentHandoff['status']) => void;
  onToggleTaskStatus: (taskId: string, nextStatus: TaskStatus) => void;
  onExecuteTaskSkill: (task: WorkforceTask) => void;
}

type AgentViewTab = 'workspace' | 'skills' | 'incoming' | 'sent' | 'tasks' | 'history';

const TIER_BADGE = {
  tier_1_auto: {
    labelAr: 'تلقائي (Tier 1)',
    cls: 'bg-[#15803D]/12 text-[#15803D] dark:bg-[#15803D]/25 dark:text-[#86EFAC]',
  },
  tier_2_approval: {
    labelAr: 'موافقة المالك (Tier 2)',
    cls: 'bg-[#9A6E1B]/12 text-[#9A6E1B] dark:bg-[#DFB962]/20 dark:text-[#DFB962]',
  },
  tier_3_escalation: {
    labelAr: 'تصعيد عاجل (Tier 3)',
    cls: 'bg-[#B5141C]/12 text-[#B5141C] dark:bg-[#B5141C]/25 dark:text-[#F28489]',
  },
} as const;

export function AdminWorkforceAgentView({
  agentId,
  state,
  busyKey,
  loadingCloud,
  serverAiReady,
  specializedWorkspace,
  onRefresh,
  onBackToHq,
  onExecuteSkill,
  onActionTrigger,
  onDispatchHandoff,
  onUpdateHandoffStatus,
  onToggleTaskStatus,
  onExecuteTaskSkill,
}: AdminWorkforceAgentViewProps) {
  const profile = WORKFORCE_AGENT_PROFILES[agentId];
  const [activeTab, setActiveTab] = useState<AgentViewTab>(
    specializedWorkspace ? 'workspace' : 'skills',
  );
  const [paramDrafts, setParamDrafts] = useState<Record<string, Record<string, unknown>>>({});
  const [enhanceWithAi, setEnhanceWithAi] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [skillQuery, setSkillQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Handoff composer state
  const [handoffTarget, setHandoffTarget] = useState<WorkforceAgentId>(
    agentId === 'pricing' ? 'graphic' : agentId === 'graphic' ? 'social' : 'orchestrator',
  );
  const [handoffSubject, setHandoffSubject] = useState('');
  const [handoffSummary, setHandoffSummary] = useState('');

  const RoleIcon = getRoleIcon(agentId);

  const categories = useMemo(
    () => Array.from(new Set(profile.skills.map((s) => s.categoryAr))),
    [profile.skills],
  );

  const groupedSkills = useMemo(() => {
    const q = skillQuery.trim().toLowerCase();
    const groups = new Map<string, AgentSkillDefinition[]>();
    for (const s of profile.skills) {
      if (selectedCategory !== 'all' && s.categoryAr !== selectedCategory) continue;
      if (
        q &&
        !s.nameAr.toLowerCase().includes(q) &&
        !s.descriptionAr.toLowerCase().includes(q) &&
        !s.id.toLowerCase().includes(q)
      ) {
        continue;
      }
      const list = groups.get(s.categoryAr) ?? [];
      list.push(s);
      groups.set(s.categoryAr, list);
    }
    return Array.from(groups.entries());
  }, [profile.skills, selectedCategory, skillQuery]);

  const agentExecutionHistory = useMemo(
    () => state.executionLogs.filter((l) => l.agentId === agentId),
    [state.executionLogs, agentId],
  );

  const latestLogBySkill = useMemo(() => {
    const map = new Map<string, SkillExecutionLog>();
    for (const log of state.executionLogs) {
      if (log.agentId === agentId && !map.has(log.skillId)) {
        map.set(log.skillId, log);
      }
    }
    return map;
  }, [state.executionLogs, agentId]);

  const incomingHandoffs = useMemo(
    () => state.handoffs.filter((h) => h.toAgent === agentId),
    [state.handoffs, agentId],
  );
  const sentHandoffs = useMemo(
    () => state.handoffs.filter((h) => h.fromAgent === agentId),
    [state.handoffs, agentId],
  );
  const agentTasks = useMemo(
    () =>
      agentId === 'ceo'
        ? state.tasks
        : state.tasks.filter((t) => t.assignedAgent === agentId),
    [state.tasks, agentId],
  );

  const getParamValue = (skill: AgentSkillDefinition, key: string, defaultValue: unknown) => {
    const draft = paramDrafts[skill.id];
    if (draft && key in draft) return draft[key];
    return defaultValue ?? '';
  };

  const setParamValue = (skillId: string, key: string, value: unknown) => {
    setParamDrafts((prev) => ({
      ...prev,
      [skillId]: { ...(prev[skillId] ?? {}), [key]: value },
    }));
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1400);
  };

  const handleSendHandoff = () => {
    const cleanSubj = handoffSubject.trim();
    if (!cleanSubj) return;
    onDispatchHandoff(handoffTarget, cleanSubj, handoffSummary.trim() || cleanSubj);
    setHandoffSubject('');
    setHandoffSummary('');
  };

  const pendingIncomingCount = incomingHandoffs.filter((h) => h.status !== 'completed').length;
  const openTasksCount = agentTasks.filter((t) => t.status !== 'completed').length;

  return (
    <div data-testid={`workforce-agent-view-${agentId}`} className="space-y-4">
      {/* Clean Light/Dark Glassmorphism Contextual Header (Back on RIGHT, Refresh on LEFT) */}
      <div className="rounded-[22px] border border-[#14171F]/10 bg-white/85 p-4 shadow-2xs backdrop-blur-md sm:p-5 dark:border-white/10 dark:bg-[#141822]/85">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#14171F]/8 pb-3.5 dark:border-white/10">
          {/* RIGHT in RTL: Back Button + Agent Avatar & Title */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onBackToHq}
              className="tap-press inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3.5 text-xs font-extrabold text-[#14171F] transition hover:border-[#B5141C]/45 hover:text-[#B5141C] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
            >
              <ArrowRight className="h-3.5 w-3.5 text-[#B5141C]" />
              <span>رجوع</span>
            </button>

            <span className="hidden h-6 w-px bg-[#14171F]/10 sm:block dark:bg-white/10" />

            <div className="flex h-10 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#F4F6F9] dark:bg-[#1B202D]">
              <UniqueAgentAvatarSvg agentId={agentId} sizeClass="h-10 w-12" />
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-sm font-black text-[#14171F] sm:text-base dark:text-[#F2F4F8]">
                  {profile.roleTitleAr}
                </h2>
                <span className="rounded-lg bg-[#14171F]/[0.06] px-2 py-0.5 text-[10px] font-extrabold text-[#5A6476] dark:bg-white/10 dark:text-[#A4AEBF]">
                  {profile.skills.length} مهارة تنفيذية
                </span>
              </div>
              <p className="mt-0.5 text-[11.5px] text-[#5A6476] dark:text-[#94A0B4]">
                {profile.departmentAr} · {profile.autonomyNoteAr}
              </p>
            </div>
          </div>

          {/* LEFT in RTL: Refresh Button */}
          <button
            type="button"
            onClick={onRefresh}
            disabled={loadingCloud}
            className="tap-press inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3.5 text-xs font-extrabold text-[#14171F] transition hover:border-[#B5141C]/45 hover:text-[#B5141C] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-[#B5141C] ${loadingCloud ? 'animate-spin' : ''}`} />
            <span>تحديث</span>
          </button>
        </div>

        {/* Shared Brain Awareness Strip */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#F4F6F9]/90 px-3.5 py-2 text-[11px] dark:bg-[#0E1118]/90">
          <div className="flex items-center gap-2 text-[#374151] dark:text-[#C4CCDA]">
            <RoleIcon className="h-3.5 w-3.5 shrink-0 text-[#B5141C]" />
            <span>
              <strong className="text-[#14171F] dark:text-white">الوعي المشترك:</strong>{' '}
              {state.ownerContext.currentFocusAr}
            </span>
          </div>
          {serverAiReady && (
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-[10.5px] font-bold text-[#15803D] dark:text-[#86EFAC]">
              <input
                type="checkbox"
                checked={enhanceWithAi}
                onChange={(e) => setEnhanceWithAi(e.target.checked)}
                className="accent-[#15803D]"
              />
              <span>إثراء السيرفر بـ Gemini AI</span>
            </label>
          )}
        </div>

        {/* Navigation Tabs */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {specializedWorkspace && (
            <button
              type="button"
              onClick={() => setActiveTab('workspace')}
              className={`tap-press inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-extrabold transition ${
                activeTab === 'workspace'
                  ? 'btn-crimson-gradient text-white'
                  : 'bg-[#F4F6F9] text-[#5A6476] hover:text-[#14171F] dark:bg-[#1B202D] dark:text-[#A4AEBF]'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>مساحة القسم الحية</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setActiveTab('skills')}
            className={`tap-press inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-extrabold transition ${
              activeTab === 'skills'
                ? 'btn-crimson-gradient text-white'
                : 'bg-[#F4F6F9] text-[#5A6476] hover:text-[#14171F] dark:bg-[#1B202D] dark:text-[#A4AEBF]'
            }`}
          >
            <Wrench className="h-3.5 w-3.5" />
            <span>المهارات التنفيذية ({profile.skills.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('incoming')}
            className={`tap-press inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-extrabold transition ${
              activeTab === 'incoming'
                ? 'btn-crimson-gradient text-white'
                : 'bg-[#F4F6F9] text-[#5A6476] hover:text-[#14171F] dark:bg-[#1B202D] dark:text-[#A4AEBF]'
            }`}
          >
            <Inbox className="h-3.5 w-3.5" />
            <span>التسليمات الواردة ({incomingHandoffs.length})</span>
            {pendingIncomingCount > 0 && (
              <span className="rounded-md bg-white/25 px-1.5 text-[10px]">{pendingIncomingCount}</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('sent')}
            className={`tap-press inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-extrabold transition ${
              activeTab === 'sent'
                ? 'btn-crimson-gradient text-white'
                : 'bg-[#F4F6F9] text-[#5A6476] hover:text-[#14171F] dark:bg-[#1B202D] dark:text-[#A4AEBF]'
            }`}
          >
            <Send className="h-3.5 w-3.5" />
            <span>التسليمات الصادرة ({sentHandoffs.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('tasks')}
            className={`tap-press inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-extrabold transition ${
              activeTab === 'tasks'
                ? 'btn-crimson-gradient text-white'
                : 'bg-[#F4F6F9] text-[#5A6476] hover:text-[#14171F] dark:bg-[#1B202D] dark:text-[#A4AEBF]'
            }`}
          >
            <ClipboardCheck className="h-3.5 w-3.5" />
            <span>المهام ({openTasksCount}/{agentTasks.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`tap-press inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-extrabold transition ${
              activeTab === 'history'
                ? 'btn-crimson-gradient text-white'
                : 'bg-[#F4F6F9] text-[#5A6476] hover:text-[#14171F] dark:bg-[#1B202D] dark:text-[#A4AEBF]'
            }`}
          >
            <History className="h-3.5 w-3.5" />
            <span>سجل التشغيل ({agentExecutionHistory.length})</span>
          </button>
        </div>
      </div>

      {/* TAB 1: Specialized Workspace (Pricing Studio / Accounts SLA / CEO Mission Board) */}
      {activeTab === 'workspace' && specializedWorkspace && <div>{specializedWorkspace}</div>}

      {/* TAB 2: ALL 8–10 REAL EXECUTABLE SKILLS (Grouped by Category + Search/Filter) */}
      {activeTab === 'skills' && (
        <div className="space-y-4">
          {/* Quick Skill Search & Category Filter */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#14171F]/8 bg-white/85 p-3 backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/85">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute top-1/2 right-3 h-3.5 w-3.5 -translate-y-1/2 text-[#6C7689]" />
              <input
                type="text"
                value={skillQuery}
                onChange={(e) => setSkillQuery(e.target.value)}
                placeholder="ابحث داخل مهارات القسم..."
                className="min-h-[34px] w-full rounded-xl border border-[#14171F]/10 bg-[#F7F8FA] pr-8 pl-3 text-xs font-semibold outline-none focus:border-[#B5141C]/45 dark:border-white/10 dark:bg-[#0E1118]"
              />
            </div>
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`rounded-xl px-2.5 py-1.5 text-[11px] font-extrabold ${
                  selectedCategory === 'all'
                    ? 'bg-[#B5141C] text-white'
                    : 'bg-[#F4F6F9] text-[#5A6476] dark:bg-[#1B202D] dark:text-[#A4AEBF]'
                }`}
              >
                الكل ({profile.skills.length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-xl px-2.5 py-1.5 text-[11px] font-extrabold ${
                    selectedCategory === cat
                      ? 'bg-[#B5141C] text-white'
                      : 'bg-[#F4F6F9] text-[#5A6476] dark:bg-[#1B202D] dark:text-[#A4AEBF]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {groupedSkills.map(([categoryAr, skills]) => (
            <div key={categoryAr} className="space-y-2.5">
              <div className="flex items-center gap-2 px-1">
                <span className="h-2 w-2 rounded-full bg-[#B5141C]" />
                <h3 className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                  {categoryAr} ({skills.length})
                </h3>
              </div>

              <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                {skills.map((skill) => {
                  const tier = TIER_BADGE[skill.autonomyTier];
                  const running = busyKey === `skill-${agentId}-${skill.id}`;
                  const lastLog = latestLogBySkill.get(skill.id);

                  return (
                    <div
                      key={skill.id}
                      className="flex flex-col justify-between gap-3 rounded-[20px] border border-[#14171F]/10 bg-white/85 p-4 backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/85"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold ${tier.cls}`}>
                            {tier.labelAr}
                          </span>
                          {skill.defaultHandoffTarget && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#6C7689]">
                              <span>يسلّم إلى:</span>
                              <ArrowLeft className="h-2.5 w-2.5" />
                              <strong className="text-[#14171F] dark:text-[#F2F4F8]">
                                {WORKFORCE_AGENT_PROFILES[skill.defaultHandoffTarget].shortTitleAr}
                              </strong>
                            </span>
                          )}
                        </div>

                        <h4 className="font-display mt-2 text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                          {skill.nameAr}
                        </h4>
                        <p className="mt-1 text-[11px] leading-relaxed text-[#5A6476] dark:text-[#A4AEBF]">
                          {skill.descriptionAr}
                        </p>

                        {/* Interactive Skill Input Parameters */}
                        {skill.params.length > 0 && (
                          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {skill.params.map((p) => {
                              const val = getParamValue(skill, p.key, p.defaultValue);
                              return (
                                <label key={p.key} className="block">
                                  <span className="mb-1 block text-[10px] font-bold text-[#6C7689] dark:text-[#8E98AC]">
                                    {p.labelAr}
                                  </span>
                                  {p.type === 'select' && p.options ? (
                                    <select
                                      value={String(val)}
                                      onChange={(e) => setParamValue(skill.id, p.key, e.target.value)}
                                      className="min-h-[34px] w-full rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-2.5 text-[11.5px] font-bold dark:border-white/12 dark:bg-[#1B202D]"
                                    >
                                      {p.options.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                          {opt.labelAr}
                                        </option>
                                      ))}
                                    </select>
                                  ) : (
                                    <input
                                      type={p.type === 'number' ? 'number' : 'text'}
                                      dir={p.type === 'number' ? 'ltr' : 'rtl'}
                                      value={String(val)}
                                      placeholder={p.placeholderAr}
                                      onChange={(e) =>
                                        setParamValue(
                                          skill.id,
                                          p.key,
                                          p.type === 'number' ? Number(e.target.value) : e.target.value,
                                        )
                                      }
                                      className="min-h-[34px] w-full rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-2.5 text-[11.5px] font-semibold dark:border-white/12 dark:bg-[#1B202D]"
                                    />
                                  )}
                                </label>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Run Skill Button */}
                      <div className="flex items-center justify-between gap-2 border-t border-[#14171F]/8 pt-2.5 dark:border-white/10">
                        <span className="font-mono-num text-[10px] text-[#6C7689]">
                          {lastLog ? `آخر تشغيل: ${lastLog.latencyMs}ms` : 'جاهز للتشغيل المباشر'}
                        </span>
                        <button
                          type="button"
                          disabled={busyKey !== null}
                          onClick={() => {
                            const collected: Record<string, unknown> = {};
                            for (const p of skill.params) {
                              collected[p.key] = getParamValue(skill, p.key, p.defaultValue);
                            }
                            onExecuteSkill(agentId, skill.id, collected, enhanceWithAi);
                          }}
                          className="tap-press btn-crimson-gradient inline-flex min-h-[32px] items-center gap-1.5 rounded-xl px-3.5 text-[11.5px] font-extrabold text-white"
                        >
                          {running ? (
                            <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Play className="h-3.5 w-3.5" />
                          )}
                          <span>{running ? 'جاري التنفيذ...' : 'تشغيل المهارة'}</span>
                        </button>
                      </div>

                      {/* Rich Structured Execution Output (Rendered Inline After Running) */}
                      {lastLog && (
                        <div className="space-y-2.5 rounded-2xl border border-[#14171F]/10 bg-[#F7F8FA]/95 p-3 dark:border-white/10 dark:bg-[#0E1118]/95">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                              {lastLog.output.headlineAr}
                            </p>
                            {lastLog.qaVerified && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-[#15803D]/12 px-1.5 py-0.5 text-[9.5px] font-extrabold text-[#15803D] dark:text-[#86EFAC]">
                                <ShieldCheck className="h-3 w-3" />
                                <span>مدقق QA</span>
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] leading-relaxed text-[#5A6476] dark:text-[#A4AEBF]">
                            {lastLog.output.summaryAr}
                          </p>

                          {lastLog.output.metrics && lastLog.output.metrics.length > 0 && (
                            <div className="grid grid-cols-2 gap-1.5">
                              {lastLog.output.metrics.map((m, i) => (
                                <div
                                  key={i}
                                  className="rounded-xl bg-white px-2.5 py-1.5 text-center dark:bg-[#171C27]"
                                >
                                  <span className="block text-[9.5px] font-bold text-[#6C7689]">
                                    {m.labelAr}
                                  </span>
                                  <span
                                    className={`font-mono-num text-[11.5px] font-black ${
                                      m.tone === 'critical'
                                        ? 'text-[#B5141C] dark:text-[#F28489]'
                                        : m.tone === 'positive'
                                          ? 'text-[#15803D] dark:text-[#86EFAC]'
                                          : m.tone === 'warn'
                                            ? 'text-[#9A6E1B] dark:text-[#DFB962]'
                                            : 'text-[#14171F] dark:text-[#F2F4F8]'
                                    }`}
                                  >
                                    {m.valueAr}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}

                          {lastLog.output.sections?.map((sec, idx) => (
                            <div
                              key={idx}
                              className="space-y-1.5 rounded-xl border border-[#14171F]/6 bg-white p-2.5 dark:border-white/8 dark:bg-[#141822]"
                            >
                              <p className="text-[11px] font-black text-[#14171F] dark:text-[#F2F4F8]">
                                {sec.titleAr}
                              </p>
                              {sec.colorSwatches && sec.colorSwatches.length > 0 && (
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {sec.colorSwatches.map((hex) => (
                                    <span
                                      key={hex}
                                      className="inline-flex items-center gap-1 rounded-md border border-[#14171F]/10 px-1.5 py-0.5 text-[9.5px] font-mono-num font-bold"
                                    >
                                      <span
                                        className="h-3 w-3 rounded-sm border border-black/15"
                                        style={{ backgroundColor: hex }}
                                      />
                                      {hex}
                                    </span>
                                  ))}
                                </div>
                              )}
                              {sec.bodyAr && (
                                <p className="text-[11px] leading-relaxed text-[#5A6476] dark:text-[#A4AEBF]">
                                  {sec.bodyAr}
                                </p>
                              )}
                              {sec.bulletsAr && sec.bulletsAr.length > 0 && (
                                <ul className="space-y-1 text-[11px] leading-relaxed text-[#374151] dark:text-[#C4CCDA]">
                                  {sec.bulletsAr.map((b, bi) => (
                                    <li key={bi} className="flex items-start gap-1.5">
                                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#B5141C]" />
                                      <span>{b}</span>
                                    </li>
                                  ))}
                                </ul>
                              )}
                              {sec.codeOrPromptAr && (
                                <div className="relative">
                                  <pre className="max-h-40 overflow-auto whitespace-pre-wrap rounded-xl bg-[#F4F6F9] p-2.5 text-[10.5px] leading-relaxed text-[#14171F] dark:bg-[#0B0E14] dark:text-[#E2E8F0]">
                                    {sec.codeOrPromptAr}
                                  </pre>
                                  <button
                                    type="button"
                                    onClick={() => handleCopy(`${lastLog.id}-${idx}`, sec.codeOrPromptAr!)}
                                    className="tap-press mt-1 inline-flex items-center gap-1 rounded-lg bg-[#14171F]/8 px-2 py-1 text-[10px] font-bold dark:bg-white/10"
                                  >
                                    {copiedId === `${lastLog.id}-${idx}` ? (
                                      <Check className="h-3 w-3 text-[#15803D]" />
                                    ) : (
                                      <Copy className="h-3 w-3" />
                                    )}
                                    <span>{copiedId === `${lastLog.id}-${idx}` ? 'تم النسخ' : 'نسخ النص'}</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          ))}

                          {lastLog.output.actions && lastLog.output.actions.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                              {lastLog.output.actions.map((act) =>
                                act.kind === 'open_whatsapp' && typeof act.payload?.url === 'string' ? (
                                  <a
                                    key={act.id}
                                    href={act.payload.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="tap-press inline-flex items-center gap-1 rounded-xl bg-[#15803D] px-2.5 py-1.5 text-[10.5px] font-extrabold text-white"
                                  >
                                    <span>{act.labelAr}</span>
                                    <ExternalLink className="h-3 w-3" />
                                  </a>
                                ) : (
                                  <button
                                    key={act.id}
                                    type="button"
                                    onClick={() => onActionTrigger(act, agentId)}
                                    className="tap-press inline-flex items-center gap-1 rounded-xl border border-[#B5141C]/25 bg-[#B5141C]/10 px-2.5 py-1.5 text-[10.5px] font-extrabold text-[#B5141C] transition hover:bg-[#B5141C] hover:text-white dark:text-[#F28489]"
                                  >
                                    <span>{act.labelAr}</span>
                                  </button>
                                ),
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: Incoming Handoffs */}
      {activeTab === 'incoming' && (
        <div className="rounded-[22px] border border-[#14171F]/10 bg-white/85 p-4 backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/85">
          <h3 className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
            التسليمات الواردة من الأقسام الأخرى ({incomingHandoffs.length})
          </h3>
          {incomingHandoffs.length === 0 ? (
            <p className="mt-3 text-xs text-[#6C7689]">لا توجد تسليمات واردة حالياً لهذا القسم.</p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {incomingHandoffs.map((h) => (
                <div
                  key={h.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#14171F]/8 bg-[#F7F8FA] p-3 dark:border-white/10 dark:bg-[#1B202D]"
                >
                  <div className="min-w-0">
                    <span className="text-[10px] font-extrabold text-[#B5141C] dark:text-[#F28489]">
                      من: {WORKFORCE_AGENT_PROFILES[h.fromAgent].shortTitleAr}
                    </span>
                    <p className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                      {h.subjectAr}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#5A6476] dark:text-[#A4AEBF]">
                      {h.summaryAr}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {h.status !== 'completed' ? (
                      <button
                        type="button"
                        onClick={() => onUpdateHandoffStatus(h.id, 'completed')}
                        className="tap-press inline-flex items-center gap-1 rounded-xl bg-[#15803D] px-3 py-1.5 text-[11px] font-extrabold text-white"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>تأكيد الاستلام والتنفيذ</span>
                      </button>
                    ) : (
                      <span className="rounded-lg bg-[#15803D]/12 px-2 py-1 text-[10.5px] font-extrabold text-[#15803D] dark:text-[#86EFAC]">
                        مكتمل
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: Sent Handoffs + Composer */}
      {activeTab === 'sent' && (
        <div className="space-y-4">
          <div className="rounded-[22px] border border-[#14171F]/10 bg-white/85 p-4 backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/85">
            <h3 className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
              إرسال تسليم جديد (Handoff) لقسم آخر
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-12">
              <select
                value={handoffTarget}
                onChange={(e) => setHandoffTarget(e.target.value as WorkforceAgentId)}
                className="min-h-[36px] rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-2.5 text-xs font-bold sm:col-span-3 dark:border-white/12 dark:bg-[#1B202D]"
              >
                {WORKFORCE_AGENT_ORDER.filter((id) => id !== agentId).map((id) => (
                  <option key={id} value={id}>
                    إلى: {WORKFORCE_AGENT_PROFILES[id].shortTitleAr}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={handoffSubject}
                onChange={(e) => setHandoffSubject(e.target.value)}
                placeholder="عنوان التسليم..."
                className="min-h-[36px] rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-xs font-semibold sm:col-span-4 dark:border-white/12 dark:bg-[#1B202D]"
              />
              <input
                type="text"
                value={handoffSummary}
                onChange={(e) => setHandoffSummary(e.target.value)}
                placeholder="التفاصيل والبيانات المطلوب تنفيذها..."
                className="min-h-[36px] rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-xs font-semibold sm:col-span-3 dark:border-white/12 dark:bg-[#1B202D]"
              />
              <button
                type="button"
                onClick={handleSendHandoff}
                className="tap-press btn-crimson-gradient inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-extrabold text-white sm:col-span-2"
              >
                <Send className="h-3.5 w-3.5" />
                <span>تسليم</span>
              </button>
            </div>
          </div>

          <div className="rounded-[22px] border border-[#14171F]/10 bg-white/85 p-4 backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/85">
            <h3 className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
              التسليمات الصادرة من هذا القسم ({sentHandoffs.length})
            </h3>
            {sentHandoffs.length === 0 ? (
              <p className="mt-2 text-xs text-[#6C7689]">لم يصدر هذا القسم تسليمات بعد.</p>
            ) : (
              <div className="mt-3 space-y-2">
                {sentHandoffs.map((h) => (
                  <div
                    key={h.id}
                    className="rounded-2xl bg-[#F7F8FA] p-3 dark:bg-[#1B202D]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10.5px] font-extrabold text-[#15803D] dark:text-[#86EFAC]">
                        إلى: {WORKFORCE_AGENT_PROFILES[h.toAgent].shortTitleAr}
                      </span>
                      <span className="text-[10px] font-bold text-[#6C7689]">
                        {h.status === 'completed' ? 'مكتمل' : 'قيد المعالجة'}
                      </span>
                    </div>
                    <p className="font-display mt-1 text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                      {h.subjectAr}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#5A6476] dark:text-[#A4AEBF]">
                      {h.summaryAr}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: Agent Tasks */}
      {activeTab === 'tasks' && (
        <div className="rounded-[22px] border border-[#14171F]/10 bg-white/85 p-4 backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/85">
          <h3 className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
            مهام القسم المسندة من المدير التنفيذي ({agentTasks.length})
          </h3>
          <div className="mt-3 space-y-2">
            {agentTasks.map((t) => {
              const done = t.status === 'completed';
              return (
                <div
                  key={t.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#F7F8FA] p-3 dark:bg-[#1B202D]"
                >
                  <div className="min-w-0">
                    <p
                      className={`font-display text-xs font-black ${
                        done ? 'text-[#15803D] line-through dark:text-[#86EFAC]' : 'text-[#14171F] dark:text-white'
                      }`}
                    >
                      {t.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#5A6476] dark:text-[#A4AEBF]">
                      {t.description} · <span className="font-bold">KPI: {t.expectedKPI}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {t.skillId && !done && (
                      <button
                        type="button"
                        disabled={busyKey !== null}
                        onClick={() => onExecuteTaskSkill(t)}
                        className="tap-press inline-flex items-center gap-1 rounded-xl bg-[#B5141C]/10 px-2.5 py-1 text-[11px] font-extrabold text-[#B5141C] dark:text-[#F28489]"
                      >
                        <Play className="h-3 w-3" />
                        <span>تشغيل</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onToggleTaskStatus(t.id, done ? 'pending' : 'completed')}
                      className="tap-press inline-flex items-center gap-1 rounded-xl border border-[#14171F]/12 bg-white px-2.5 py-1 text-[11px] font-bold dark:border-white/12 dark:bg-[#141822]"
                    >
                      <CheckCircle2 className="h-3 w-3 text-[#15803D]" />
                      <span>{done ? 'مكتمل' : 'إتمام'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 6: FULL SKILL EXECUTION HISTORY TIMELINE */}
      {activeTab === 'history' && (
        <div className="rounded-[22px] border border-[#14171F]/10 bg-white/85 p-4 backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/85">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
              سجل تنفيذ المهارات الكامل لهذا القسم ({agentExecutionHistory.length})
            </h3>
            <span className="text-[10.5px] font-bold text-[#6C7689]">
              مرتب من الأحدث للأقدم
            </span>
          </div>

          {agentExecutionHistory.length === 0 ? (
            <p className="mt-3 text-xs text-[#6C7689]">
              لم تُشغّل أي مهارة لهذا القسم بعد — افتح تبويب «المهارات التنفيذية» وشغّل أي مهارة لتظهر هنا.
            </p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {agentExecutionHistory.map((log) => (
                <div
                  key={log.id}
                  className="rounded-2xl border border-[#14171F]/8 bg-[#F7F8FA] p-3.5 dark:border-white/10 dark:bg-[#1B202D]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                        {log.skillNameAr}
                      </span>
                      <span className="rounded-md bg-[#14171F]/[0.07] px-1.5 py-0.5 text-[10px] font-bold text-[#5A6476] dark:bg-white/10 dark:text-[#A4AEBF]">
                        {log.triggeredBy === 'chain'
                          ? 'سلسلة مترابطة'
                          : log.triggeredBy === 'heartbeat'
                            ? 'نبض تلقائي'
                            : log.triggeredBy === 'ceo'
                              ? 'المدير التنفيذي'
                              : 'تشغيل مباشر'}
                      </span>
                      {log.qaVerified && (
                        <span className="inline-flex items-center gap-0.5 rounded-md bg-[#15803D]/12 px-1.5 py-0.5 text-[10px] font-extrabold text-[#15803D] dark:text-[#86EFAC]">
                          <ShieldCheck className="h-3 w-3" />
                          <span>مدقق QA</span>
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-[10px] font-bold text-[#6C7689]">
                      <span className="inline-flex items-center gap-1 font-mono-num">
                        <Clock className="h-3 w-3" />
                        {new Date(log.executedAt).toLocaleTimeString('ar-EG', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}{' '}
                        · {log.latencyMs}ms
                      </span>
                      <button
                        type="button"
                        disabled={busyKey !== null}
                        onClick={() =>
                          onExecuteSkill(agentId, log.skillId, log.inputParams, enhanceWithAi)
                        }
                        className="tap-press inline-flex items-center gap-1 rounded-lg bg-[#B5141C]/10 px-2 py-1 text-[10px] font-extrabold text-[#B5141C] dark:text-[#F28489]"
                      >
                        <Play className="h-2.5 w-2.5" />
                        <span>إعادة تشغيل</span>
                      </button>
                    </div>
                  </div>
                  <p className="mt-1.5 text-xs font-bold text-[#14171F] dark:text-white">
                    {log.output.headlineAr}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-[#5A6476] dark:text-[#A4AEBF]">
                    {log.output.summaryAr}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
