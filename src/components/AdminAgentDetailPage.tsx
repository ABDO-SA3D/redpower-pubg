import { useState, type ReactNode } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Newspaper,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Wrench,
} from 'lucide-react';
import {
  CORE_AGENT_DEFINITIONS,
  PUBG_OFFICIAL_NEWS_SOURCES,
  type AgentActivityEvent,
  type AgentId,
  type AgentSkillItem,
  type AgentToolLink,
  type CeoTaskItem,
  type CustomHiredAgent,
} from '../services/aiAgentsService';
import { UniqueAgentAvatarSvg, getRoleIcon } from './AdminAiOfficeCanvas';

interface AdminAgentDetailPageProps {
  agentId: AgentId;
  customAgent?: CustomHiredAgent;
  skills: readonly AgentSkillItem[];
  tools: readonly AgentToolLink[];
  tasks: readonly CeoTaskItem[];
  liveEvents: readonly AgentActivityEvent[];
  loadingCloud?: boolean;
  onRefresh?: () => void;
  onBackToHq: () => void;
  onToggleSkill: (skillId: string) => void;
  onAddCustomSkill: (nameAr: string, descriptionAr: string) => void;
  onAddCustomTool: (nameAr: string, purposeAr: string, url?: string) => void;
  onToggleTask: (taskId: string) => void;
  onAddTask: (titleAr: string, priority: CeoTaskItem['priority']) => void;
  onDeleteCustomAgent?: (id: `custom-${string}`) => void;
  workspaceContent: ReactNode;
}

type DetailTab = 'workspace' | 'tasks' | 'skills' | 'news';

export function AdminAgentDetailPage({
  agentId,
  customAgent,
  skills,
  tools,
  tasks,
  liveEvents,
  loadingCloud = false,
  onRefresh,
  onBackToHq,
  onToggleSkill,
  onAddCustomSkill,
  onAddCustomTool,
  onToggleTask,
  onAddTask,
  onDeleteCustomAgent,
  workspaceContent,
}: AdminAgentDetailPageProps) {
  const [activeTab, setActiveTab] = useState<DetailTab>('workspace');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<CeoTaskItem['priority']>('عالي');
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillDesc, setNewSkillDesc] = useState('');
  const [newToolName, setNewToolName] = useState('');
  const [newToolPurpose, setNewToolPurpose] = useState('');
  const [newToolUrl, setNewToolUrl] = useState('');

  const coreDef =
    !agentId.startsWith('custom-')
      ? CORE_AGENT_DEFINITIONS[agentId as keyof typeof CORE_AGENT_DEFINITIONS]
      : undefined;

  const RoleIcon = getRoleIcon(agentId);
  const roleTitleAr = customAgent?.roleTitleAr ?? coreDef?.roleTitleAr ?? 'موظف متخصص';
  const departmentAr = customAgent?.departmentAr ?? coreDef?.departmentAr ?? 'قسم التوسع';
  const missionAr =
    customAgent?.notesAr ??
    coreDef?.missionAr ??
    'إدارة التسعير والعروض والمحتوى لهذا القسم داخل Red Power Egypt.';

  const openTasks = tasks.filter((t) => !t.done).length;
  const enabledSkills = skills.filter((s) => s.enabled).length;

  const handleSubmitTask = () => {
    const clean = newTaskTitle.trim();
    if (!clean) return;
    onAddTask(clean, newTaskPriority);
    setNewTaskTitle('');
  };

  const handleSubmitSkill = () => {
    const cleanName = newSkillName.trim();
    if (!cleanName) return;
    onAddCustomSkill(cleanName, newSkillDesc.trim() || 'مهارة مضافة يدوياً لهذا الموظف.');
    setNewSkillName('');
    setNewSkillDesc('');
  };

  const handleSubmitTool = () => {
    const cleanName = newToolName.trim();
    if (!cleanName) return;
    onAddCustomTool(
      cleanName,
      newToolPurpose.trim() || 'أداة مساعدة لتسريع عمل القسم.',
      newToolUrl.trim() || undefined,
    );
    setNewToolName('');
    setNewToolPurpose('');
    setNewToolUrl('');
  };

  return (
    <div data-testid={`agent-detail-page-${agentId}`} className="space-y-4">
      {/* Clean Light/Dark Adaptive Contextual Header Bar (Current Page Title + Back + Refresh + Tabs) */}
      <div className="rounded-[20px] border border-[#14171F]/10 bg-white p-4 shadow-2xs sm:p-5 dark:border-white/10 dark:bg-[#141822]">
        {/* Top Row: Clear Breadcrumb/Page Name on Right + Back & Refresh Distributed on Left */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#14171F]/8 pb-3.5 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F4F6F9] text-[#B5141C] dark:bg-[#1B202D]">
              <RoleIcon className="h-4.5 w-4.5" strokeWidth={2.1} />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-[#6C7689] dark:text-[#848FA3]">
                <button
                  type="button"
                  onClick={onBackToHq}
                  className="hover:text-[#B5141C] hover:underline"
                >
                  فريق الوكلاء
                </button>
                <span>/</span>
                <span className="text-[#B5141C]">{departmentAr}</span>
              </div>
              <h2 className="font-display text-base font-black text-[#14171F] sm:text-lg dark:text-[#F2F4F8]">
                {roleTitleAr}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                disabled={loadingCloud}
                className="tap-press inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#14171F]/10 bg-[#F7F8FA] px-3 text-xs font-bold text-[#475061] transition hover:text-[#14171F] dark:border-white/10 dark:bg-[#1B202D] dark:text-[#B4BCCB] dark:hover:text-white"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingCloud ? 'animate-spin' : ''}`} />
                <span>تحديث</span>
              </button>
            )}
            {customAgent && onDeleteCustomAgent && (
              <button
                type="button"
                onClick={() => onDeleteCustomAgent(customAgent.id)}
                className="tap-press inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#B5141C]/20 bg-[#B5141C]/8 px-3 text-xs font-bold text-[#B5141C] transition hover:bg-[#B5141C] hover:text-white dark:text-[#F28489]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>حذف</span>
              </button>
            )}
            <button
              type="button"
              onClick={onBackToHq}
              className="tap-press inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#14171F]/12 bg-white px-3.5 text-xs font-extrabold text-[#14171F] transition hover:border-[#B5141C]/45 hover:text-[#B5141C] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
            >
              <ArrowRight className="h-3.5 w-3.5 text-[#B5141C]" />
              <span>رجوع</span>
            </button>
          </div>
        </div>

        {/* Clean Balanced Profile Row + Distributed Tabs */}
        <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row">
          <div className="w-32 shrink-0 rounded-2xl border border-[#14171F]/8 bg-[#F7F8FA] p-2 dark:border-white/10 dark:bg-[#0E1118]">
            <UniqueAgentAvatarSvg agentId={agentId} working sizeClass="h-[78px] w-full" />
          </div>

          <div className="min-w-0 flex-1 text-center sm:text-right">
            <p className="text-xs leading-relaxed font-medium text-[#475061] dark:text-[#A8B2C4]">
              {missionAr}
            </p>

            {/* Clean Adaptive Navigation Tabs */}
            <div className="mt-3.5 flex flex-wrap justify-center gap-2 sm:justify-start">
              {(
                [
                  { id: 'workspace', label: 'البيانات والعمل الحي', icon: Sparkles },
                  { id: 'tasks', label: `المهام (${openTasks})`, icon: ClipboardCheck },
                  { id: 'skills', label: `المهارات والأدوات (${enabledSkills})`, icon: Wrench },
                  { id: 'news', label: 'الأخبار والتحديثات', icon: Newspaper },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`tap-press inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition-colors ${
                      active
                        ? 'btn-crimson-gradient text-white shadow-2xs'
                        : 'border border-[#14171F]/8 bg-[#F7F8FA] text-[#475061] hover:border-[#14171F]/20 hover:text-[#14171F] dark:border-white/10 dark:bg-[#1B202D] dark:text-[#B4BCCB] dark:hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* TAB 1: DEDICATED LIVE WORKSPACE */}
      {activeTab === 'workspace' && (
        <div className="rounded-[20px] border border-[#14171F]/10 bg-white p-5 shadow-2xs dark:border-white/10 dark:bg-[#141822]">
          {workspaceContent}
        </div>
      )}

      {/* TAB 2: ASSIGNED TASKS */}
      {activeTab === 'tasks' && (
        <div className="space-y-4 rounded-[20px] border border-[#14171F]/10 bg-white p-5 shadow-2xs dark:border-white/10 dark:bg-[#141822]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#14171F]/8 pb-3 dark:border-white/10">
            <div>
              <h3 className="font-display text-sm font-black text-[#14171F] dark:text-[#F2F4F8]">
                مهام القسم ({openTasks} مفتوحة)
              </h3>
              <p className="text-[11px] text-[#6C7689]">
                تابع تنفيذ المهام الموكلة أو أضف مهمة جديدة لهذا القسم
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="اكتب مهمة جديدة..."
              className="min-h-[40px] flex-1 rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3.5 text-xs font-semibold text-[#14171F] focus-visible:border-[#B5141C] focus-visible:outline-none dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
            />
            <select
              value={newTaskPriority}
              onChange={(e) => setNewTaskPriority(e.target.value as CeoTaskItem['priority'])}
              className="min-h-[40px] rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-xs font-bold text-[#14171F] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
            >
              <option value="عاجل">أولوية عاجلة</option>
              <option value="عالي">أولوية عالية</option>
              <option value="متوسط">أولوية متوسطة</option>
            </select>
            <button
              type="button"
              onClick={handleSubmitTask}
              className="tap-press btn-crimson-gradient inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>إسناد مهمة</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {tasks.length === 0 ? (
              <div className="rounded-2xl bg-[#F7F8FA] py-8 text-center text-xs text-[#6C7689] dark:bg-[#1B202D]">
                لا توجد مهام مسجلة حالياً — أضف أول مهمة بالأعلى.
              </div>
            ) : (
              tasks.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => onToggleTask(task.id)}
                  className="tap-press flex w-full items-center justify-between gap-3 rounded-2xl border border-[#14171F]/8 bg-[#F7F8FA] p-3.5 text-right transition hover:border-[#B5141C]/35 dark:border-white/10 dark:bg-[#1A1F2B]"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                        task.done
                          ? 'border-[#15803D] bg-[#15803D] text-white'
                          : 'border-[#14171F]/25 dark:border-white/25'
                      }`}
                    >
                      {task.done && <Check className="h-3.5 w-3.5" />}
                    </span>
                    <div>
                      <p
                        className={`text-xs font-extrabold ${
                          task.done
                            ? 'text-[#6C7689] line-through'
                            : 'text-[#14171F] dark:text-[#F2F4F8]'
                        }`}
                      >
                        {task.titleAr}
                      </p>
                      <p className="mt-0.5 text-[10.5px] text-[#6C7689]">بواسطة: {task.assignedByAr}</p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-md px-2.5 py-0.5 text-[10px] font-extrabold ${
                      task.priority === 'عاجل'
                        ? 'bg-[#B5141C]/12 text-[#B5141C] dark:bg-[#B5141C]/25 dark:text-[#F28489]'
                        : task.priority === 'عالي'
                          ? 'bg-[#9A6E1B]/12 text-[#9A6E1B] dark:bg-[#DFB962]/15 dark:text-[#DFB962]'
                          : 'bg-[#14171F]/8 text-[#475061] dark:bg-white/10 dark:text-[#B4BCCB]'
                    }`}
                  >
                    {task.priority}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 3: SKILLS & ADDABLE HELPER TOOLS */}
      {activeTab === 'skills' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="space-y-4 rounded-[20px] border border-[#14171F]/10 bg-white p-5 shadow-2xs dark:border-white/10 dark:bg-[#141822]">
            <div className="border-b border-[#14171F]/8 pb-3 dark:border-white/10">
              <h3 className="font-display text-sm font-black text-[#14171F] dark:text-[#F2F4F8]">
                مهارات الموظف (Skills)
              </h3>
              <p className="text-[11px] text-[#6C7689]">فعّل أو أضف مهارات جديدة يتقنها هذا القسم</p>
            </div>

            <div className="space-y-2.5">
              {skills.map((skill) => (
                <div
                  key={skill.id}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-[#14171F]/8 bg-[#F7F8FA] p-3.5 dark:border-white/10 dark:bg-[#1A1F2B]"
                >
                  <div>
                    <p className="text-xs font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                      {skill.nameAr}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#6C7689] dark:text-[#848FA3]">
                      {skill.descriptionAr}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleSkill(skill.id)}
                    className={`tap-press shrink-0 rounded-lg px-2.5 py-1 text-[10.5px] font-extrabold ${
                      skill.enabled
                        ? 'bg-[#15803D]/12 text-[#15803D] dark:bg-[#15803D]/25 dark:text-[#86EFAC]'
                        : 'bg-[#14171F]/8 text-[#6C7689] dark:bg-white/10'
                    }`}
                  >
                    {skill.enabled ? 'مفعّلة' : 'متوقفة'}
                  </button>
                </div>
              ))}
            </div>

            <div className="space-y-2 border-t border-[#14171F]/8 pt-3 dark:border-white/10">
              <p className="text-xs font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                + إضافة مهارة جديدة
              </p>
              <input
                type="text"
                value={newSkillName}
                onChange={(e) => setNewSkillName(e.target.value)}
                placeholder="اسم المهارة..."
                className="min-h-[38px] w-full rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-xs text-[#14171F] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
              />
              <input
                type="text"
                value={newSkillDesc}
                onChange={(e) => setNewSkillDesc(e.target.value)}
                placeholder="وصف مختصر..."
                className="min-h-[38px] w-full rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-xs text-[#14171F] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
              />
              <button
                type="button"
                onClick={handleSubmitSkill}
                className="tap-press btn-crimson-gradient inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>إضافة المهارة</span>
              </button>
            </div>
          </div>

          <div className="space-y-4 rounded-[20px] border border-[#14171F]/10 bg-white p-5 shadow-2xs dark:border-white/10 dark:bg-[#141822]">
            <div className="border-b border-[#14171F]/8 pb-3 dark:border-white/10">
              <h3 className="font-display text-sm font-black text-[#14171F] dark:text-[#F2F4F8]">
                الأدوات المساعدة (Tools)
              </h3>
              <p className="text-[11px] text-[#6C7689]">أدوات سريعة يستخدمها الموظف ويمكنك إضافة غيرها</p>
            </div>

            <div className="space-y-2.5">
              {tools.map((tool) => (
                <div
                  key={tool.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#14171F]/8 bg-[#F7F8FA] p-3.5 dark:border-white/10 dark:bg-[#1A1F2B]"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-[#14171F] dark:text-[#F2F4F8]">{tool.nameAr}</p>
                    <p className="mt-0.5 text-[11px] text-[#6C7689] dark:text-[#848FA3]">{tool.purposeAr}</p>
                  </div>
                  {tool.url && (
                    <a
                      href={tool.url}
                      target="_blank"
                      rel="noreferrer"
                      className="tap-press inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#14171F]/12 bg-white px-3 py-1.5 text-[11px] font-bold text-[#14171F] hover:border-[#B5141C]/45 hover:text-[#B5141C] dark:border-white/12 dark:bg-[#141822] dark:text-[#F2F4F8]"
                    >
                      <span>فتح</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              ))}
            </div>

            <div className="space-y-2 border-t border-[#14171F]/8 pt-3 dark:border-white/10">
              <p className="text-xs font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                + ربط أداة مساعدة جديدة
              </p>
              <input
                type="text"
                value={newToolName}
                onChange={(e) => setNewToolName(e.target.value)}
                placeholder="اسم الأداة..."
                className="min-h-[38px] w-full rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-xs text-[#14171F] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
              />
              <input
                type="text"
                value={newToolPurpose}
                onChange={(e) => setNewToolPurpose(e.target.value)}
                placeholder="دور الأداة..."
                className="min-h-[38px] w-full rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-xs text-[#14171F] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
              />
              <input
                type="url"
                dir="ltr"
                value={newToolUrl}
                onChange={(e) => setNewToolUrl(e.target.value)}
                placeholder="https://... (اختياري)"
                className="min-h-[38px] w-full rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-left text-xs text-[#14171F] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
              />
              <button
                type="button"
                onClick={handleSubmitTool}
                className="tap-press btn-crimson-gradient inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>حفظ الأداة</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: NEWS & LIVE ACTIVITY */}
      {activeTab === 'news' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="space-y-3 rounded-[20px] border border-[#14171F]/10 bg-white p-5 shadow-2xs dark:border-white/10 dark:bg-[#141822]">
            <h3 className="font-display border-b border-[#14171F]/8 pb-2.5 text-sm font-black text-[#14171F] dark:border-white/10 dark:text-[#F2F4F8]">
              آخر نشاط القسم
            </h3>
            {liveEvents.length === 0 ? (
              <div className="flex flex-col items-center rounded-2xl bg-[#F7F8FA] py-8 text-center dark:bg-[#1B202D]">
                <CheckCircle2 className="h-7 w-7 text-[#15803D]" />
                <p className="mt-2 text-xs font-bold text-[#6C7689]">القسم يعمل بسلاسة دون تنبيهات.</p>
              </div>
            ) : (
              liveEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-2xl border border-[#14171F]/8 bg-[#F7F8FA] p-3.5 dark:border-white/10 dark:bg-[#1A1F2B]"
                >
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="text-[#14171F] dark:text-[#F2F4F8]">{ev.agentNameAr}</span>
                    <span className="text-[#6C7689]">{ev.timeLabelAr}</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#475061] dark:text-[#B4BCCB]">
                    {ev.messageAr}
                  </p>
                </div>
              ))
            )}
          </div>

          <div className="space-y-3 rounded-[20px] border border-[#14171F]/10 bg-white p-5 shadow-2xs dark:border-white/10 dark:bg-[#141822]">
            <h3 className="font-display border-b border-[#14171F]/8 pb-2.5 text-sm font-black text-[#14171F] dark:border-white/10 dark:text-[#F2F4F8]">
              مصادر أخبار ببجي الرسمية
            </h3>
            {PUBG_OFFICIAL_NEWS_SOURCES.map((src) => (
              <a
                key={src.id}
                href={src.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-start justify-between gap-3 rounded-2xl border border-[#14171F]/8 bg-[#F7F8FA] p-3.5 transition-colors hover:border-[#B5141C]/40 dark:border-white/10 dark:bg-[#1A1F2B]"
              >
                <div>
                  <span className="rounded bg-[#B5141C]/10 px-2 py-0.5 text-[10px] font-extrabold text-[#B5141C]">
                    {src.channelAr}
                  </span>
                  <p className="mt-1 text-xs font-extrabold text-[#14171F] dark:text-[#F2F4F8]">{src.titleAr}</p>
                  <p className="mt-0.5 text-[11px] text-[#6C7689]">{src.whatToWatchAr}</p>
                </div>
                <ExternalLink className="h-4 w-4 shrink-0 text-[#6C7689]" />
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
