import { useState, type ReactNode } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Newspaper,
  Plus,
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
import { UniqueAgentAvatarSvg } from './AdminAiOfficeCanvas';

interface AdminAgentDetailPageProps {
  agentId: AgentId;
  customAgent?: CustomHiredAgent;
  skills: readonly AgentSkillItem[];
  tools: readonly AgentToolLink[];
  tasks: readonly CeoTaskItem[];
  liveEvents: readonly AgentActivityEvent[];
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
      {/* Top Breadcrumb Back to HQ */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBackToHq}
          className="rp-admin-surface tap-press inline-flex min-h-[38px] items-center gap-2 rounded-xl px-4 text-xs font-extrabold text-[#14171F] hover:border-[#B5141C]/40 dark:text-[#F2F4F8]"
        >
          <ArrowRight className="h-4 w-4 text-[#B5141C]" />
          <span>العودة إلى مقر الشركة وكل الموظفين</span>
        </button>

        {customAgent && onDeleteCustomAgent && (
          <button
            type="button"
            onClick={() => onDeleteCustomAgent(customAgent.id)}
            className="tap-press inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#B5141C]/12 px-3 text-xs font-bold text-[#8C0C10] hover:bg-[#B5141C] hover:text-white dark:text-[#F28489]"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>إنهاء خدمة هذا الموظف</span>
          </button>
        )}
      </div>

      {/* Dedicated Agent Executive Profile Header */}
      <div className="rp-admin-surface overflow-hidden rounded-[22px] p-4 sm:p-5">
        <div className="flex flex-col items-center gap-4 sm:flex-row">
          <div className="w-36 shrink-0 rounded-2xl bg-[#F7F8FA] p-2 dark:bg-[#11151D]">
            <UniqueAgentAvatarSvg agentId={agentId} working sizeClass="h-[88px] w-full" />
          </div>

          <div className="min-w-0 flex-1 text-center sm:text-right">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <h2 className="font-display text-base font-black text-[#14171F] sm:text-lg dark:text-[#F2F4F8]">
                {roleTitleAr}
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#15803D]/15 px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#15803D] dark:text-[#86EFAC]">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />
                LIVE · متصل بالمتجر
              </span>
            </div>
            <p className="mt-0.5 text-xs font-bold text-[#B5141C]">{departmentAr}</p>
            <p className="mt-1.5 text-xs leading-relaxed text-[#475061] dark:text-[#B4BCCB]">
              {missionAr}
            </p>

            {/* 4 Clean Sub-Page Tabs */}
            <div className="mt-3.5 flex flex-wrap justify-center gap-2 sm:justify-start">
              {(
                [
                  { id: 'workspace', label: 'المكتب والأدوات الحية', icon: Sparkles },
                  { id: 'tasks', label: `المهام (${openTasks})`, icon: ClipboardCheck },
                  { id: 'skills', label: `المهارات والأدوات (${enabledSkills})`, icon: Wrench },
                  { id: 'news', label: 'النشاط والأخبار (Live)', icon: Newspaper },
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
                        ? 'btn-crimson-gradient text-white shadow-xs'
                        : 'bg-[#F7F8FA] text-[#475061] hover:text-[#14171F] dark:bg-[#1B202D] dark:text-[#B4BCCB]'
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
        <div className="rp-admin-surface rounded-[22px] p-5">{workspaceContent}</div>
      )}

      {/* TAB 2: ASSIGNED TASKS FROM CEO */}
      {activeTab === 'tasks' && (
        <div className="rp-admin-surface space-y-4 rounded-[22px] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#14171F]/8 pb-3 dark:border-white/10">
            <div>
              <h3 className="font-display text-sm font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                مهام القسم المكلّف بها من المدير التنفيذي
              </h3>
              <p className="text-[11px] text-[#6C7689]">
                تابع تنفيذ مهام اليوم أو أضف تكليفاً جديداً لهذا الموظف
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="اكتب مهمة جديدة لهذا الموظف..."
              className="min-h-[40px] flex-1 rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3.5 text-xs font-semibold text-[#14171F] focus-visible:border-[#8C0C10] focus-visible:outline-none dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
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
              <div className="rp-admin-subcard rounded-2xl py-8 text-center text-xs text-[#6C7689]">
                لا توجد مهام مسجلة حالياً لهذا الموظف — أضف أول مهمة بالأعلى.
              </div>
            ) : (
              tasks.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => onToggleTask(task.id)}
                  className="rp-admin-subcard tap-press flex w-full items-center justify-between gap-3 rounded-2xl p-3.5 text-right"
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
                    className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-extrabold ${
                      task.priority === 'عاجل'
                        ? 'bg-[#B5141C] text-white'
                        : task.priority === 'عالي'
                          ? 'bg-[#9A6E1B]/15 text-[#9A6E1B] dark:bg-[#DFB962]/15 dark:text-[#DFB962]'
                          : 'bg-[#14171F]/10 text-[#475061] dark:bg-white/10 dark:text-[#B4BCCB]'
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
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Skills Column */}
          <div className="rp-admin-surface space-y-4 rounded-[22px] p-5">
            <div className="border-b border-[#14171F]/8 pb-3 dark:border-white/10">
              <h3 className="font-display text-sm font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                مهارات الموظف (Skills)
              </h3>
              <p className="text-[11px] text-[#6C7689]">فعّل أو أضف مهارات جديدة يتقنها هذا القسم</p>
            </div>

            <div className="space-y-2.5">
              {skills.map((skill) => (
                <div
                  key={skill.id}
                  className="rp-admin-subcard flex items-start justify-between gap-3 rounded-2xl p-3.5"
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
                        ? 'bg-[#15803D] text-white'
                        : 'bg-[#14171F]/10 text-[#6C7689] dark:bg-white/10'
                    }`}
                  >
                    {skill.enabled ? 'مفعّلة' : 'متوقفة'}
                  </button>
                </div>
              ))}
            </div>

            <div className="space-y-2 border-t border-[#14171F]/8 pt-3 dark:border-white/10">
              <p className="text-xs font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                + إضافة مهارة جديدة (Add Skill)
              </p>
              <input
                type="text"
                value={newSkillName}
                onChange={(e) => setNewSkillName(e.target.value)}
                placeholder="اسم المهارة (مثلاً: مراقبة أسعار Codashop)"
                className="min-h-[38px] w-full rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-xs text-[#14171F] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
              />
              <input
                type="text"
                value={newSkillDesc}
                onChange={(e) => setNewSkillDesc(e.target.value)}
                placeholder="وصف مختصر للمهارة..."
                className="min-h-[38px] w-full rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-xs text-[#14171F] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
              />
              <button
                type="button"
                onClick={handleSubmitSkill}
                className="tap-press btn-crimson-gradient inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>إضافة المهارة للموظف</span>
              </button>
            </div>
          </div>

          {/* Helper Tools Column */}
          <div className="rp-admin-surface space-y-4 rounded-[22px] p-5">
            <div className="border-b border-[#14171F]/8 pb-3 dark:border-white/10">
              <h3 className="font-display text-sm font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                الأدوات المساعدة المربوطة بالقسم (Tools)
              </h3>
              <p className="text-[11px] text-[#6C7689]">أدوات سريعة يستخدمها الموظف — ويمكنك إضافة أدواتك الخاصة</p>
            </div>

            <div className="space-y-2.5">
              {tools.map((tool) => (
                <div
                  key={tool.id}
                  className="rp-admin-subcard flex items-center justify-between gap-3 rounded-2xl p-3.5"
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
                      className="tap-press inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#14171F] px-3 py-1.5 text-[11px] font-bold text-white dark:bg-[#F2F4F8] dark:text-[#14171F]"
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
                + ربط أداة مساعدة جديدة (Add Tool)
              </p>
              <input
                type="text"
                value={newToolName}
                onChange={(e) => setNewToolName(e.target.value)}
                placeholder="اسم الأداة (مثلاً: CapCut أو صفحة مورد)"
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
                <span>حفظ الأداة للقسم</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: LIVE ACTIVITY & NEWS FEED */}
      {activeTab === 'news' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="rp-admin-surface space-y-3 rounded-[22px] p-5">
            <h3 className="font-display border-b border-[#14171F]/8 pb-2.5 text-sm font-extrabold text-[#14171F] dark:border-white/10 dark:text-[#F2F4F8]">
              السجل المباشر لهذا الموظف (Live Log)
            </h3>
            {liveEvents.length === 0 ? (
              <div className="rp-admin-subcard flex flex-col items-center rounded-2xl py-8 text-center">
                <CheckCircle2 className="h-7 w-7 text-[#15803D]" />
                <p className="mt-2 text-xs font-bold text-[#6C7689]">القسم يعمل بسلاسة دون تنبيهات.</p>
              </div>
            ) : (
              liveEvents.map((ev) => (
                <div key={ev.id} className="rp-admin-subcard rounded-2xl p-3.5">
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

          <div className="rp-admin-surface space-y-3 rounded-[22px] p-5">
            <h3 className="font-display border-b border-[#14171F]/8 pb-2.5 text-sm font-extrabold text-[#14171F] dark:border-white/10 dark:text-[#F2F4F8]">
              مصادر أخبار ببجي والتحديثات الرسمية
            </h3>
            {PUBG_OFFICIAL_NEWS_SOURCES.map((src) => (
              <a
                key={src.id}
                href={src.url}
                target="_blank"
                rel="noreferrer"
                className="rp-admin-subcard flex items-start justify-between gap-3 rounded-2xl p-3.5 transition-colors hover:border-[#B5141C]/40"
              >
                <div>
                  <span className="rounded bg-[#B5141C]/12 px-2 py-0.5 text-[10px] font-extrabold text-[#B5141C]">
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
