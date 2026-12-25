import { useEffect, useMemo, useState, type ReactNode } from 'react';
import Chip from '@mui/material/Chip';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Tooltip from '@mui/material/Tooltip';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  History,
  Inbox,
  Layers,
  Play,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { MagicCard } from '../magicui/magic-card';
import { ShimmerButton } from '../magicui/shimmer-button';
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
    cls: 'bg-[#9E741F]/12 text-[#9E741F] dark:bg-[#E3BE68]/20 dark:text-[#E3BE68]',
  },
  tier_3_escalation: {
    labelAr: 'تصعيد عاجل (Tier 3)',
    cls: 'bg-[#990F17]/12 text-[#990F17] dark:bg-[#E03E47]/25 dark:text-[#F28489]',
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

  // Side Drawer for Skill Output (prevents page jump / vertical bloat!)
  const [drawerSkillId, setDrawerSkillId] = useState<string | null>(null);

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

  const activeDrawerLog = drawerSkillId ? latestLogBySkill.get(drawerSkillId) ?? null : null;
  const activeDrawerSkill = drawerSkillId
    ? profile.skills.find((s) => s.id === drawerSkillId) ?? null
    : null;

  // Keep drawer synced if a skill finishes running
  useEffect(() => {
    if (!drawerSkillId) return;
    // drawer automatically reflects latestLogBySkill.get(drawerSkillId)
  }, [drawerSkillId, latestLogBySkill]);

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
      {/* BALANCED 3-ZONE MATERIAL UI HEADER: Back RIGHT | Identity + Tabs CENTER | Controls LEFT */}
      <div className="overflow-hidden rounded-[24px] border border-[#14171F]/10 bg-white/95 p-4 shadow-xs backdrop-blur-md sm:p-5 dark:border-white/10 dark:bg-[#141822]/92">
        <div className="grid grid-cols-1 items-center gap-3 border-b border-[#14171F]/8 pb-4 md:grid-cols-12 dark:border-white/10">
          {/* RIGHT ZONE (Start in RTL): Back Button ALWAYS on the Right */}
          <div className="flex items-center justify-start gap-2 md:col-span-3">
            <button
              type="button"
              onClick={onBackToHq}
              className="tap-press inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#14171F]/12 bg-[#F4F6FA] px-3.5 text-xs font-extrabold text-[#0F172A] transition hover:border-[#990F17]/45 hover:text-[#990F17] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
            >
              <ArrowRight className="h-3.5 w-3.5 text-[#990F17] dark:text-[#F28489]" />
              <span>رجوع للمقر</span>
            </button>
          </div>

          {/* CENTER ZONE: Agent Avatar + Role Title + Department */}
          <div className="flex flex-col items-center text-center md:col-span-6">
            <div className="flex items-center justify-center gap-2.5">
              <div className="flex h-11 w-13 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#14171F]/8 bg-[#F4F6FA] shadow-2xs dark:border-white/10 dark:bg-[#1B202D]">
                <UniqueAgentAvatarSvg agentId={agentId} sizeClass="h-10 w-12" />
              </div>
              <div className="text-right">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h2 className="font-display text-sm font-black text-[#0F172A] sm:text-base dark:text-[#F2F4F8]">
                    {profile.roleTitleAr}
                  </h2>
                  <Chip
                    size="small"
                    color="primary"
                    variant="outlined"
                    label={`${profile.skills.length} مهارة`}
                    sx={{ height: 20, fontSize: '0.64rem' }}
                  />
                </div>
                <p className="mt-0.5 text-[11px] font-semibold text-[#5B6478] dark:text-[#94A0B4]">
                  {profile.departmentAr} · {profile.autonomyNoteAr}
                </p>
              </div>
            </div>
          </div>

          {/* LEFT ZONE (End in RTL): AI Enhance + Refresh */}
          <div className="flex items-center justify-end gap-2 md:col-span-3">
            {serverAiReady && (
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#15803D]/25 bg-[#15803D]/8 px-2.5 py-1.5 text-[10.5px] font-extrabold text-[#15803D] dark:text-[#86EFAC]">
                <input
                  type="checkbox"
                  checked={enhanceWithAi}
                  onChange={(e) => setEnhanceWithAi(e.target.checked)}
                  className="accent-[#15803D]"
                />
                <span>Gemini AI</span>
              </label>
            )}
            <Tooltip title="تحديث بيانات القسم">
              <button
                type="button"
                onClick={onRefresh}
                disabled={loadingCloud}
                className="tap-press inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#14171F]/12 bg-[#F4F6FA] px-3 text-xs font-extrabold text-[#0F172A] transition hover:border-[#990F17]/45 hover:text-[#990F17] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 text-[#990F17] dark:text-[#F28489] ${loadingCloud ? 'animate-spin' : ''}`}
                />
                <span>تحديث</span>
              </button>
            </Tooltip>
          </div>
        </div>

        {/* CENTERED MATERIAL UI TABS BAR */}
        <div className="mt-2.5 flex justify-center">
          <Tabs
            value={activeTab}
            onChange={(_, val: AgentViewTab) => setActiveTab(val)}
            variant="scrollable"
            scrollButtons="auto"
            allowScrollButtonsMobile
            aria-label="تبويبات مساحة الوكيل"
            sx={{ '& .MuiTabs-flexContainer': { justifyContent: 'center' } }}
          >
            {specializedWorkspace && (
              <Tab
                value="workspace"
                icon={<Sparkles className="h-3.5 w-3.5" />}
                iconPosition="start"
                label="استوديو القسم"
              />
            )}
            <Tab
              value="skills"
              icon={<Wrench className="h-3.5 w-3.5" />}
              iconPosition="start"
              label={`المهارات (${profile.skills.length})`}
            />
            <Tab
              value="incoming"
              icon={<Inbox className="h-3.5 w-3.5" />}
              iconPosition="start"
              label={
                <span className="inline-flex items-center gap-1.5">
                  <span>الواردة ({incomingHandoffs.length})</span>
                  {pendingIncomingCount > 0 && (
                    <Chip
                      size="small"
                      color="error"
                      label={pendingIncomingCount}
                      sx={{ height: 18, fontSize: '0.62rem', '& .MuiChip-label': { px: 0.7 } }}
                    />
                  )}
                </span>
              }
            />
            <Tab
              value="sent"
              icon={<Send className="h-3.5 w-3.5" />}
              iconPosition="start"
              label={`الصادرة (${sentHandoffs.length})`}
            />
            <Tab
              value="tasks"
              icon={<ClipboardCheck className="h-3.5 w-3.5" />}
              iconPosition="start"
              label={`المهام (${openTasksCount}/${agentTasks.length})`}
            />
            <Tab
              value="history"
              icon={<History className="h-3.5 w-3.5" />}
              iconPosition="start"
              label={`السجل (${agentExecutionHistory.length})`}
            />
          </Tabs>
        </div>

        {/* Compact Centered Shared Brain Awareness Ribbon */}
        <div className="mt-2.5 flex items-center justify-center gap-2 rounded-xl bg-[#F4F6FA] px-3 py-1.5 text-center text-[11px] text-[#475569] dark:bg-[#0E1118] dark:text-[#C4CCDA]">
          <RoleIcon className="h-3.5 w-3.5 shrink-0 text-[#990F17] dark:text-[#F28489]" />
          <span className="truncate">
            <strong className="text-[#0F172A] dark:text-white">الوعي المشترك:</strong>{' '}
            {state.ownerContext.currentFocusAr}
          </span>
        </div>
      </div>

      {/* TAB 1: Specialized Workspace */}
      {activeTab === 'workspace' && specializedWorkspace && <div>{specializedWorkspace}</div>}

      {/* TAB 2: CATEGORIZED SKILLS GRID (Clean Sections + Side Drawer Results — Zero Page Jump!) */}
      {activeTab === 'skills' && (
        <div className="space-y-4">
          {/* Centered Category Tabs + Compact Search */}
          <div className="rounded-[22px] border border-[#14171F]/10 bg-white/95 p-3.5 shadow-2xs backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/90">
            <div className="flex flex-col items-center gap-3">
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <Chip
                  clickable
                  size="small"
                  icon={<Layers className="h-3.5 w-3.5" />}
                  color={selectedCategory === 'all' ? 'primary' : 'default'}
                  variant={selectedCategory === 'all' ? 'filled' : 'outlined'}
                  label={`كل الأقسام (${profile.skills.length})`}
                  onClick={() => setSelectedCategory('all')}
                  sx={{ fontSize: '0.72rem', px: 0.5 }}
                />
                {categories.map((cat) => {
                  const count = profile.skills.filter((s) => s.categoryAr === cat).length;
                  const active = selectedCategory === cat;
                  return (
                    <Chip
                      key={cat}
                      clickable
                      size="small"
                      color={active ? 'primary' : 'default'}
                      variant={active ? 'filled' : 'outlined'}
                      label={`${cat} (${count})`}
                      onClick={() => setSelectedCategory(cat)}
                      sx={{ fontSize: '0.72rem', px: 0.5 }}
                    />
                  );
                })}
              </div>

              <div className="relative w-full max-w-md">
                <Search className="pointer-events-none absolute top-1/2 right-3 h-3.5 w-3.5 -translate-y-1/2 text-[#6C7689]" />
                <input
                  type="text"
                  value={skillQuery}
                  onChange={(e) => setSkillQuery(e.target.value)}
                  placeholder="ابحث داخل مهارات القسم..."
                  className="min-h-[36px] w-full rounded-xl border border-[#14171F]/10 bg-[#F4F6FA] pr-9 pl-3 text-xs font-semibold outline-none focus:border-[#990F17]/45 dark:border-white/10 dark:bg-[#0E1118]"
                />
              </div>
            </div>
          </div>

          {/* Categorized Skill Sections */}
          {groupedSkills.map(([categoryAr, skills]) => (
            <section
              key={categoryAr}
              className="rounded-[22px] border border-[#14171F]/8 bg-white/75 p-4 backdrop-blur-sm dark:border-white/8 dark:bg-[#121620]/75"
            >
              <div className="mb-3 flex items-center justify-between border-b border-[#14171F]/8 pb-2.5 dark:border-white/10">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#990F17] dark:bg-[#E03E47]" />
                  <h3 className="font-display text-xs font-black text-[#0F172A] sm:text-sm dark:text-[#F2F4F8]">
                    {categoryAr}
                  </h3>
                </div>
                <Chip
                  size="small"
                  label={`${skills.length} مهارات`}
                  variant="outlined"
                  sx={{ height: 22, fontSize: '0.66rem' }}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                {skills.map((skill) => {
                  const tier = TIER_BADGE[skill.autonomyTier];
                  const running = busyKey === `skill-${agentId}-${skill.id}`;
                  const lastLog = latestLogBySkill.get(skill.id);

                  return (
                    <MagicCard key={skill.id} className="h-full">
                      <div className="flex h-full flex-col justify-between gap-3 p-4">
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className={`rounded-lg px-2 py-0.5 text-[10px] font-extrabold ${tier.cls}`}>
                              {tier.labelAr}
                            </span>
                            {skill.defaultHandoffTarget && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#64748B]">
                                <span>يسلّم إلى:</span>
                                <ArrowLeft className="h-2.5 w-2.5" />
                                <strong className="text-[#0F172A] dark:text-[#F2F4F8]">
                                  {WORKFORCE_AGENT_PROFILES[skill.defaultHandoffTarget].shortTitleAr}
                                </strong>
                              </span>
                            )}
                          </div>

                          <h4 className="font-display mt-2 text-xs font-black text-[#0F172A] sm:text-[13px] dark:text-[#F2F4F8]">
                            {skill.nameAr}
                          </h4>
                          <p className="mt-1 text-[11px] leading-relaxed text-[#5B6478] dark:text-[#A4AEBF]">
                            {skill.descriptionAr}
                          </p>

                          {/* Interactive Skill Parameters */}
                          {skill.params.length > 0 && (
                            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                              {skill.params.map((p) => {
                                const val = getParamValue(skill, p.key, p.defaultValue);
                                return (
                                  <label key={p.key} className="block">
                                    <span className="mb-1 block text-[10px] font-bold text-[#64748B] dark:text-[#8E98AC]">
                                      {p.labelAr}
                                    </span>
                                    {p.type === 'select' && p.options ? (
                                      <select
                                        value={String(val)}
                                        onChange={(e) => setParamValue(skill.id, p.key, e.target.value)}
                                        className="min-h-[34px] w-full rounded-xl border border-[#14171F]/12 bg-[#F4F6FA] px-2.5 text-[11.5px] font-bold dark:border-white/12 dark:bg-[#1B202D]"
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
                                        className="min-h-[34px] w-full rounded-xl border border-[#14171F]/12 bg-[#F4F6FA] px-2.5 text-[11.5px] font-semibold dark:border-white/12 dark:bg-[#1B202D]"
                                      />
                                    )}
                                  </label>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {/* Compact Action Footer (Result Opens in Side Drawer — No Vertical Sprawl!) */}
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#14171F]/8 pt-2.5 dark:border-white/10">
                          <div className="flex items-center gap-2">
                            {lastLog ? (
                              <button
                                type="button"
                                onClick={() => setDrawerSkillId(skill.id)}
                                className="tap-press inline-flex items-center gap-1 rounded-xl border border-[#15803D]/25 bg-[#15803D]/10 px-2.5 py-1 text-[10.5px] font-extrabold text-[#15803D] transition hover:bg-[#15803D]/18 dark:text-[#86EFAC]"
                              >
                                <Eye className="h-3 w-3" />
                                <span>عرض النتيجة ({lastLog.latencyMs}ms)</span>
                              </button>
                            ) : (
                              <span className="text-[10px] font-semibold text-[#64748B]">
                                جاهز للتشغيل المباشر
                              </span>
                            )}
                          </div>

                          <ShimmerButton
                            type="button"
                            disabled={busyKey !== null}
                            onClick={() => {
                              const collected: Record<string, unknown> = {};
                              for (const p of skill.params) {
                                collected[p.key] = getParamValue(skill, p.key, p.defaultValue);
                              }
                              setDrawerSkillId(skill.id);
                              onExecuteSkill(agentId, skill.id, collected, enhanceWithAi);
                            }}
                            className="min-h-[32px] px-3.5 text-[11.5px]"
                          >
                            {running ? (
                              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Play className="h-3.5 w-3.5" />
                            )}
                            <span>{running ? 'جاري التنفيذ...' : 'تشغيل'}</span>
                          </ShimmerButton>
                        </div>
                      </div>
                    </MagicCard>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* TAB 3: Incoming Handoffs */}
      {activeTab === 'incoming' && (
        <div className="rounded-[22px] border border-[#14171F]/10 bg-white/95 p-4 backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/90">
          <h3 className="font-display text-center text-xs font-black text-[#0F172A] dark:text-[#F2F4F8]">
            التسليمات الواردة من الأقسام الأخرى ({incomingHandoffs.length})
          </h3>
          {incomingHandoffs.length === 0 ? (
            <p className="mt-3 text-center text-xs text-[#64748B]">
              لا توجد تسليمات واردة حالياً لهذا القسم.
            </p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {incomingHandoffs.map((h) => (
                <div
                  key={h.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#14171F]/8 bg-[#F4F6FA] p-3.5 dark:border-white/10 dark:bg-[#1B202D]"
                >
                  <div className="min-w-0">
                    <span className="text-[10px] font-extrabold text-[#990F17] dark:text-[#F28489]">
                      من: {WORKFORCE_AGENT_PROFILES[h.fromAgent].shortTitleAr}
                    </span>
                    <p className="font-display text-xs font-black text-[#0F172A] dark:text-[#F2F4F8]">
                      {h.subjectAr}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#5B6478] dark:text-[#A4AEBF]">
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
                      <Chip size="small" color="success" label="مكتمل" sx={{ height: 22 }} />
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
          <div className="rounded-[22px] border border-[#14171F]/10 bg-white/95 p-4 backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/90">
            <h3 className="font-display text-center text-xs font-black text-[#0F172A] dark:text-[#F2F4F8]">
              إرسال تسليم جديد (Handoff) لقسم آخر
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-12">
              <select
                value={handoffTarget}
                onChange={(e) => setHandoffTarget(e.target.value as WorkforceAgentId)}
                className="min-h-[38px] rounded-xl border border-[#14171F]/12 bg-[#F4F6FA] px-2.5 text-xs font-bold sm:col-span-3 dark:border-white/12 dark:bg-[#1B202D]"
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
                className="min-h-[38px] rounded-xl border border-[#14171F]/12 bg-[#F4F6FA] px-3 text-xs font-semibold sm:col-span-4 dark:border-white/12 dark:bg-[#1B202D]"
              />
              <input
                type="text"
                value={handoffSummary}
                onChange={(e) => setHandoffSummary(e.target.value)}
                placeholder="التفاصيل والبيانات المطلوب تنفيذها..."
                className="min-h-[38px] rounded-xl border border-[#14171F]/12 bg-[#F4F6FA] px-3 text-xs font-semibold sm:col-span-3 dark:border-white/12 dark:bg-[#1B202D]"
              />
              <button
                type="button"
                onClick={handleSendHandoff}
                className="tap-press btn-crimson-gradient inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-extrabold text-white sm:col-span-2"
              >
                <Send className="h-3.5 w-3.5" />
                <span>تسليم</span>
              </button>
            </div>
          </div>

          <div className="rounded-[22px] border border-[#14171F]/10 bg-white/95 p-4 backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/90">
            <h3 className="font-display text-center text-xs font-black text-[#0F172A] dark:text-[#F2F4F8]">
              التسليمات الصادرة من هذا القسم ({sentHandoffs.length})
            </h3>
            {sentHandoffs.length === 0 ? (
              <p className="mt-2 text-center text-xs text-[#64748B]">
                لم يصدر هذا القسم تسليمات بعد.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {sentHandoffs.map((h) => (
                  <div key={h.id} className="rounded-2xl bg-[#F4F6FA] p-3.5 dark:bg-[#1B202D]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10.5px] font-extrabold text-[#15803D] dark:text-[#86EFAC]">
                        إلى: {WORKFORCE_AGENT_PROFILES[h.toAgent].shortTitleAr}
                      </span>
                      <Chip
                        size="small"
                        color={h.status === 'completed' ? 'success' : 'default'}
                        label={h.status === 'completed' ? 'مكتمل' : 'قيد المعالجة'}
                        sx={{ height: 20, fontSize: '0.62rem' }}
                      />
                    </div>
                    <p className="font-display mt-1 text-xs font-black text-[#0F172A] dark:text-[#F2F4F8]">
                      {h.subjectAr}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#5B6478] dark:text-[#A4AEBF]">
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
        <div className="rounded-[22px] border border-[#14171F]/10 bg-white/95 p-4 backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/90">
          <h3 className="font-display text-center text-xs font-black text-[#0F172A] dark:text-[#F2F4F8]">
            مهام القسم المسندة من المدير التنفيذي ({agentTasks.length})
          </h3>
          <div className="mt-3 space-y-2">
            {agentTasks.map((t) => {
              const done = t.status === 'completed';
              return (
                <div
                  key={t.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#F4F6FA] p-3.5 dark:bg-[#1B202D]"
                >
                  <div className="min-w-0">
                    <p
                      className={`font-display text-xs font-black ${
                        done ? 'text-[#15803D] line-through dark:text-[#86EFAC]' : 'text-[#0F172A] dark:text-white'
                      }`}
                    >
                      {t.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#5B6478] dark:text-[#A4AEBF]">
                      {t.description} · <span className="font-bold">KPI: {t.expectedKPI}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {t.skillId && !done && (
                      <button
                        type="button"
                        disabled={busyKey !== null}
                        onClick={() => onExecuteTaskSkill(t)}
                        className="tap-press inline-flex items-center gap-1 rounded-xl bg-[#990F17]/10 px-2.5 py-1 text-[11px] font-extrabold text-[#990F17] dark:text-[#F28489]"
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
        <div className="rounded-[22px] border border-[#14171F]/10 bg-white/95 p-4 backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/90">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-xs font-black text-[#0F172A] dark:text-[#F2F4F8]">
              سجل تنفيذ المهارات الكامل لهذا القسم ({agentExecutionHistory.length})
            </h3>
            <span className="text-[10.5px] font-bold text-[#64748B]">مرتب من الأحدث للأقدم</span>
          </div>

          {agentExecutionHistory.length === 0 ? (
            <p className="mt-3 text-center text-xs text-[#64748B]">
              لم تُشغّل أي مهارة لهذا القسم بعد — افتح تبويب «المهارات» وشغّل أي مهارة لتظهر نتيجتها جانبياً وهنا.
            </p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {agentExecutionHistory.map((log) => (
                <div
                  key={log.id}
                  className="rounded-2xl border border-[#14171F]/8 bg-[#F4F6FA] p-3.5 dark:border-white/10 dark:bg-[#1B202D]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-display text-xs font-black text-[#0F172A] dark:text-[#F2F4F8]">
                        {log.skillNameAr}
                      </span>
                      <Chip
                        size="small"
                        label={
                          log.triggeredBy === 'chain'
                            ? 'سلسلة مترابطة'
                            : log.triggeredBy === 'heartbeat'
                              ? 'نبض تلقائي'
                              : log.triggeredBy === 'ceo'
                                ? 'المدير التنفيذي'
                                : 'تشغيل مباشر'
                        }
                        sx={{ height: 20, fontSize: '0.62rem' }}
                      />
                      {log.qaVerified && (
                        <Chip
                          size="small"
                          color="success"
                          icon={<ShieldCheck className="h-3 w-3" />}
                          label="مدقق QA"
                          sx={{ height: 20, fontSize: '0.62rem' }}
                        />
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-[10px] font-bold text-[#64748B]">
                      <span className="font-mono-num inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {new Date(log.executedAt).toLocaleTimeString('ar-EG', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}{' '}
                        · {log.latencyMs}ms
                      </span>
                      <button
                        type="button"
                        onClick={() => setDrawerSkillId(log.skillId)}
                        className="tap-press inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 text-[10px] font-extrabold text-[#0F172A] dark:bg-[#141822] dark:text-white"
                      >
                        <Eye className="h-2.5 w-2.5" />
                        <span>التفاصيل</span>
                      </button>
                    </div>
                  </div>
                  <p className="mt-1.5 text-xs font-bold text-[#0F172A] dark:text-white">
                    {log.output.headlineAr}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-[#5B6478] dark:text-[#A4AEBF]">
                    {log.output.summaryAr}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MATERIAL UI SIDE DRAWER FOR SKILL RESULTS (Appears on the side — NEVER jumps scroll or stretches cards!) */}
      <Drawer
        anchor="left"
        open={drawerSkillId !== null}
        onClose={() => setDrawerSkillId(null)}
        slotProps={{
          paper: {
            sx: {
              width: { xs: '92vw', sm: 460 },
              p: 0,
            },
          },
        }}
      >
        <div dir="rtl" className="flex h-full flex-col">
          <div className="flex items-center justify-between gap-2 border-b border-[#14171F]/10 px-5 py-4 dark:border-white/10">
            <div className="min-w-0">
              <span className="text-[10px] font-extrabold text-[#990F17] dark:text-[#F28489]">
                مخرجات المهارة التنفيذية
              </span>
              <h3 className="font-display truncate text-sm font-black text-[#0F172A] dark:text-white">
                {activeDrawerSkill?.nameAr ?? 'تفاصيل النتيجة'}
              </h3>
            </div>
            <IconButton size="small" onClick={() => setDrawerSkillId(null)} aria-label="إغلاق اللوحة">
              <X className="h-4 w-4" />
            </IconButton>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-5">
            {busyKey === `skill-${agentId}-${drawerSkillId}` ? (
              <div className="flex min-h-[200px] flex-col items-center justify-center gap-2 text-center">
                <RefreshCw className="h-6 w-6 animate-spin text-[#990F17]" />
                <p className="font-display text-xs font-black">جاري تشغيل المهارة وتدقيق QA...</p>
              </div>
            ) : !activeDrawerLog ? (
              <div className="rounded-2xl bg-[#F4F6FA] p-6 text-center text-xs font-bold text-[#64748B] dark:bg-[#1B202D]">
                اضغط «تشغيل» لتنفيذ المهارة وعرض مخرجاتها الكاملة هنا فوراً.
              </div>
            ) : (
              <>
                <div className="rounded-2xl border border-[#14171F]/10 bg-[#F4F6FA] p-4 dark:border-white/10 dark:bg-[#1B202D]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-display text-xs font-black text-[#0F172A] dark:text-white">
                      {activeDrawerLog.output.headlineAr}
                    </p>
                    {activeDrawerLog.qaVerified && (
                      <Chip
                        size="small"
                        color="success"
                        icon={<ShieldCheck className="h-3 w-3" />}
                        label="مدقق QA"
                        sx={{ height: 20, fontSize: '0.62rem' }}
                      />
                    )}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#475569] dark:text-[#C4CCDA]">
                    {activeDrawerLog.output.summaryAr}
                  </p>
                </div>

                {activeDrawerLog.output.metrics && activeDrawerLog.output.metrics.length > 0 && (
                  <div className="grid grid-cols-2 gap-2">
                    {activeDrawerLog.output.metrics.map((m, i) => (
                      <div
                        key={i}
                        className="rounded-2xl border border-[#14171F]/8 bg-white p-3 text-center shadow-2xs dark:border-white/10 dark:bg-[#171C27]"
                      >
                        <span className="block text-[10px] font-bold text-[#64748B]">
                          {m.labelAr}
                        </span>
                        <span
                          className={`font-mono-num mt-0.5 block text-sm font-black ${
                            m.tone === 'critical'
                              ? 'text-[#990F17] dark:text-[#F28489]'
                              : m.tone === 'positive'
                                ? 'text-[#15803D] dark:text-[#86EFAC]'
                                : m.tone === 'warn'
                                  ? 'text-[#9E741F] dark:text-[#E3BE68]'
                                  : 'text-[#0F172A] dark:text-[#F2F4F8]'
                          }`}
                        >
                          {m.valueAr}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {activeDrawerLog.output.sections?.map((sec, idx) => (
                  <div
                    key={idx}
                    className="space-y-2 rounded-2xl border border-[#14171F]/8 bg-white p-3.5 shadow-2xs dark:border-white/10 dark:bg-[#171C27]"
                  >
                    <p className="font-display text-xs font-black text-[#0F172A] dark:text-white">
                      {sec.titleAr}
                    </p>
                    {sec.colorSwatches && sec.colorSwatches.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {sec.colorSwatches.map((hex) => (
                          <span
                            key={hex}
                            className="font-mono-num inline-flex items-center gap-1 rounded-md border border-[#14171F]/10 px-1.5 py-0.5 text-[10px] font-bold"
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
                      <p className="text-xs leading-relaxed text-[#475569] dark:text-[#A4AEBF]">
                        {sec.bodyAr}
                      </p>
                    )}
                    {sec.bulletsAr && sec.bulletsAr.length > 0 && (
                      <ul className="space-y-1.5 text-xs leading-relaxed text-[#334155] dark:text-[#C4CCDA]">
                        {sec.bulletsAr.map((b, bi) => (
                          <li key={bi} className="flex items-start gap-2">
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#990F17]" />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {sec.codeOrPromptAr && (
                      <div>
                        <pre className="max-h-48 overflow-auto whitespace-pre-wrap rounded-xl bg-[#F4F6FA] p-3 text-[11px] leading-relaxed text-[#0F172A] dark:bg-[#0B0E14] dark:text-[#E2E8F0]">
                          {sec.codeOrPromptAr}
                        </pre>
                        <button
                          type="button"
                          onClick={() => handleCopy(`${activeDrawerLog.id}-${idx}`, sec.codeOrPromptAr!)}
                          className="tap-press mt-2 inline-flex items-center gap-1 rounded-xl bg-[#14171F]/8 px-3 py-1.5 text-[11px] font-bold dark:bg-white/10"
                        >
                          {copiedId === `${activeDrawerLog.id}-${idx}` ? (
                            <Check className="h-3.5 w-3.5 text-[#15803D]" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          <span>
                            {copiedId === `${activeDrawerLog.id}-${idx}` ? 'تم النسخ' : 'نسخ النص'}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                ))}

                {activeDrawerLog.output.actions && activeDrawerLog.output.actions.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {activeDrawerLog.output.actions.map((act) =>
                      act.kind === 'open_whatsapp' && typeof act.payload?.url === 'string' ? (
                        <a
                          key={act.id}
                          href={act.payload.url}
                          target="_blank"
                          rel="noreferrer"
                          className="tap-press inline-flex items-center gap-1.5 rounded-xl bg-[#15803D] px-3.5 py-2 text-xs font-extrabold text-white"
                        >
                          <span>{act.labelAr}</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      ) : (
                        <button
                          key={act.id}
                          type="button"
                          onClick={() => onActionTrigger(act, agentId)}
                          className="tap-press btn-crimson-gradient inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold text-white"
                        >
                          <span>{act.labelAr}</span>
                        </button>
                      ),
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </Drawer>
    </div>
  );
}
