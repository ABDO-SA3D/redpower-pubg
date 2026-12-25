import { motion } from 'motion/react';
import Chip from '@mui/material/Chip';
import Tooltip from '@mui/material/Tooltip';
import {
  Activity,
  ArrowLeft,
  BadgeDollarSign,
  Coins,
  Crown,
  Gamepad2,
  Globe,
  Megaphone,
  Palette,
  Plus,
  Radar,
  Share2,
  ShieldCheck,
  TrendingUp,
  Wallet,
  Workflow,
  Wrench,
} from 'lucide-react';
import { BorderBeam } from './magicui/border-beam';
import { DotPattern } from './magicui/dot-pattern';
import { MagicCard } from './magicui/magic-card';
import { NumberTicker } from './magicui/number-ticker';

export interface OfficeDeskStation {
  id: string;
  roleTitleAr: string;
  departmentAr: string;
  liveBubbleAr: string;
  kpiAr: string;
  openTasksCount: number;
  status: 'active' | 'working' | 'alert';
  wing: 'executive' | 'commercial' | 'operations';
}

export interface OfficeHandoffCard {
  id: string;
  fromNameAr: string;
  toNameAr: string;
  toAgentId: string;
  messageAr: string;
}

interface AdminAiOfficeCanvasProps {
  ceoStation: OfficeDeskStation;
  stations: readonly OfficeDeskStation[];
  handoffs: readonly OfficeHandoffCard[];
  totalSkillsCount?: number;
  midasbuyDiscountPct?: number;
  delayedOrdersCount?: number;
  onOpenAgent: (id: string) => void;
  onOpenHireModal: () => void;
  onJumpToMeshTab?: () => void;
}

export function getRoleIcon(id: string) {
  switch (id) {
    case 'ceo':
      return Crown;
    case 'orchestrator':
      return Workflow;
    case 'midasbuy':
      return Coins;
    case 'pricing':
      return BadgeDollarSign;
    case 'news_radar':
      return Radar;
    case 'graphic':
    case 'news_design':
      return Palette;
    case 'marketing':
      return Megaphone;
    case 'social':
      return Share2;
    case 'accounts':
      return Wallet;
    case 'expansion':
      return Gamepad2;
    case 'auditor':
      return ShieldCheck;
    case 'seo':
    case 'seo_geo':
      return Globe;
    case 'qa':
    case 'qa_security':
      return ShieldCheck;
    default:
      return Gamepad2;
  }
}

const ROLE_VISUAL_ACCENT: Record<
  string,
  { ring: string; bg: string; iconCls: string; code: string }
> = {
  ceo: {
    ring: 'border-[#B5141C]/25 dark:border-[#F28489]/30',
    bg: 'bg-gradient-to-br from-[#B5141C]/12 via-[#DFB962]/10 to-transparent',
    iconCls: 'text-[#B5141C] dark:text-[#F28489]',
    code: 'EXEC-01',
  },
  orchestrator: {
    ring: 'border-[#9A6E1B]/25 dark:border-[#DFB962]/30',
    bg: 'bg-gradient-to-br from-[#9A6E1B]/12 to-transparent',
    iconCls: 'text-[#9A6E1B] dark:text-[#DFB962]',
    code: 'OPS-SYNC',
  },
  pricing: {
    ring: 'border-[#15803D]/25 dark:border-[#4ADE80]/30',
    bg: 'bg-gradient-to-br from-[#15803D]/12 to-transparent',
    iconCls: 'text-[#15803D] dark:text-[#86EFAC]',
    code: 'PRICING',
  },
  news_radar: {
    ring: 'border-[#0369A1]/25 dark:border-[#38BDF8]/30',
    bg: 'bg-gradient-to-br from-[#0369A1]/12 to-transparent',
    iconCls: 'text-[#0369A1] dark:text-[#7DD3FC]',
    code: 'RADAR',
  },
  graphic: {
    ring: 'border-[#B5141C]/25 dark:border-[#F28489]/30',
    bg: 'bg-gradient-to-br from-[#B5141C]/12 to-transparent',
    iconCls: 'text-[#B5141C] dark:text-[#F28489]',
    code: 'STUDIO',
  },
  social: {
    ring: 'border-[#0369A1]/25 dark:border-[#38BDF8]/30',
    bg: 'bg-gradient-to-br from-[#0369A1]/12 to-transparent',
    iconCls: 'text-[#0369A1] dark:text-[#7DD3FC]',
    code: 'GROWTH',
  },
  accounts: {
    ring: 'border-[#9A6E1B]/25 dark:border-[#DFB962]/30',
    bg: 'bg-gradient-to-br from-[#9A6E1B]/12 to-transparent',
    iconCls: 'text-[#9A6E1B] dark:text-[#DFB962]',
    code: 'FIN-SLA',
  },
  seo_geo: {
    ring: 'border-[#15803D]/25 dark:border-[#4ADE80]/30',
    bg: 'bg-gradient-to-br from-[#15803D]/12 to-transparent',
    iconCls: 'text-[#15803D] dark:text-[#86EFAC]',
    code: 'SEO-GEO',
  },
  qa_security: {
    ring: 'border-[#14171F]/20 dark:border-white/20',
    bg: 'bg-gradient-to-br from-[#14171F]/8 to-transparent dark:from-white/10',
    iconCls: 'text-[#14171F] dark:text-[#F2F4F8]',
    code: 'QA-SEC',
  },
};

/**
 * Sleek, crisp vector department emblem (replaces clunky AI-looking cartoon faces).
 */
export function UniqueAgentAvatarSvg({
  agentId,
  working = false,
  sizeClass = 'h-12 w-12',
}: {
  agentId: string;
  highlighted?: boolean;
  working?: boolean;
  sizeClass?: string;
}) {
  const Icon = getRoleIcon(agentId);
  const style = ROLE_VISUAL_ACCENT[agentId] ?? {
    ring: 'border-[#B5141C]/20',
    bg: 'bg-[#B5141C]/10',
    iconCls: 'text-[#B5141C] dark:text-[#F28489]',
    code: 'DEPT',
  };

  return (
    <div
      className={`relative flex items-center justify-center rounded-2xl border ${style.ring} ${style.bg} ${sizeClass}`}
      aria-hidden="true"
    >
      <Icon className={`h-5 w-5 ${style.iconCls}`} strokeWidth={2} />
      {working && (
        <span className="absolute -top-1 -left-1 flex h-2.5 w-2.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#15803D] opacity-75" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#15803D]" />
        </span>
      )}
    </div>
  );
}

export function AdminAiOfficeCanvas({
  ceoStation,
  stations,
  handoffs,
  totalSkillsCount = 83,
  midasbuyDiscountPct = 5.88,
  delayedOrdersCount = 0,
  onOpenAgent,
  onOpenHireModal,
  onJumpToMeshTab,
}: AdminAiOfficeCanvasProps) {
  return (
    <div className="relative overflow-hidden rounded-[26px] border border-[#14171F]/10 bg-white/85 p-4 shadow-xs backdrop-blur-md sm:p-5 dark:border-white/10 dark:bg-[#11151E]/88">
      <DotPattern
        width={22}
        height={22}
        cr={1}
        className="[mask-image:radial-gradient(640px_circle_at_center,white,transparent)] opacity-55"
      />

      <div className="relative z-10 space-y-5">
        {/* Top KPI Strip (Magic UI NumberTicker) */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-[#14171F]/8 bg-[#F7F8FA]/90 px-4 py-3 text-center dark:border-white/8 dark:bg-[#171C28]/90">
            <span className="block text-[10.5px] font-bold text-[#6C7689] dark:text-[#8E98AC]">
              إجمالي القوة العاملة
            </span>
            <p className="mt-0.5 text-xl font-black text-[#14171F] dark:text-white">
              <NumberTicker value={stations.length + 1} />{' '}
              <span className="text-[11px] font-bold text-[#6C7689]">أقسام نشطة</span>
            </p>
          </div>

          <div className="rounded-2xl border border-[#14171F]/8 bg-[#F7F8FA]/90 px-4 py-3 text-center dark:border-white/8 dark:bg-[#171C28]/90">
            <span className="block text-[10.5px] font-bold text-[#6C7689] dark:text-[#8E98AC]">
              مهارات تنفيذية حقيقية
            </span>
            <p className="mt-0.5 text-xl font-black text-[#B5141C] dark:text-[#F28489]">
              <NumberTicker value={totalSkillsCount} />{' '}
              <span className="text-[11px] font-bold text-[#6C7689]">مهارة</span>
            </p>
          </div>

          <div className="rounded-2xl border border-[#14171F]/8 bg-[#F7F8FA]/90 px-4 py-3 text-center dark:border-white/8 dark:bg-[#171C28]/90">
            <span className="block text-[10.5px] font-bold text-[#6C7689] dark:text-[#8E98AC]">
              مهام اليوم المفتوحة
            </span>
            <p className="mt-0.5 text-xl font-black text-[#9A6E1B] dark:text-[#DFB962]">
              <NumberTicker value={ceoStation.openTasksCount} />{' '}
              <span className="text-[11px] font-bold text-[#6C7689]">مهمة</span>
            </p>
          </div>

          <div className="rounded-2xl border border-[#14171F]/8 bg-[#F7F8FA]/90 px-4 py-3 text-center dark:border-white/8 dark:bg-[#171C28]/90">
            <span className="block text-[10.5px] font-bold text-[#6C7689] dark:text-[#8E98AC]">
              {delayedOrdersCount > 0 ? 'تنبيه تأخير SLA' : 'خصم Midasbuy الحي'}
            </span>
            <p
              className={`mt-0.5 text-xl font-black ${
                delayedOrdersCount > 0
                  ? 'text-[#B5141C] dark:text-[#F28489]'
                  : 'text-[#15803D] dark:text-[#86EFAC]'
              }`}
            >
              {delayedOrdersCount > 0 ? (
                <>
                  <NumberTicker value={delayedOrdersCount} />{' '}
                  <span className="text-[11px] font-bold">طلب متأخر</span>
                </>
              ) : (
                <>
                  -<NumberTicker value={midasbuyDiscountPct} decimalPlaces={2} suffix="%" />
                </>
              )}
            </p>
          </div>
        </div>

        {/* HERO CEO EXECUTIVE CARD (MagicCard + BorderBeam + Crisp Vector Emblem) */}
        <MagicCard
          testId="office-desk-ceo"
          onClick={() => onOpenAgent('ceo')}
          gradientFrom="#B5141C"
          gradientTo="#DFB962"
          gradientColor="rgba(181, 20, 28, 0.08)"
          className="shadow-sm hover:-translate-y-0.5"
        >
          <BorderBeam size={120} duration={10} colorFrom="#B5141C" colorTo="#DFB962" borderWidth={1.6} />
          <div className="flex flex-col items-center gap-4 p-4 sm:flex-row sm:p-5">
            <UniqueAgentAvatarSvg agentId="ceo" working sizeClass="h-16 w-16 shrink-0" />

            <div className="min-w-0 flex-1 space-y-2 text-center sm:text-right">
              <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-display text-sm font-black text-[#14171F] sm:text-base dark:text-[#F2F4F8]">
                    {ceoStation.roleTitleAr}
                  </span>
                  <span className="font-mono-num rounded-md bg-[#14171F]/[0.06] px-2 py-0.5 text-[10px] font-bold text-[#5A6476] dark:bg-white/10 dark:text-[#A4AEBF]">
                    EXEC-01
                  </span>
                </div>
                <Chip
                  size="small"
                  color="primary"
                  variant="outlined"
                  label="القيادة العامة والتحليلات"
                  sx={{ fontSize: '0.68rem', height: 24 }}
                />
              </div>

              <p className="line-clamp-2 text-xs font-semibold leading-relaxed text-[#475061] dark:text-[#B4BCCB]">
                {ceoStation.liveBubbleAr}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3 border-t border-[#14171F]/8 pt-2.5 text-[11px] font-extrabold sm:justify-between dark:border-white/10">
                <span className="inline-flex items-center gap-1.5 text-[#6C7689] dark:text-[#8E98AC]">
                  <Activity className="h-3.5 w-3.5 text-[#15803D]" />
                  <span>{ceoStation.kpiAr}</span>
                </span>
                <span className="inline-flex items-center gap-1 text-[#B5141C] dark:text-[#F28489]">
                  <span>فتح مكتب المدير التنفيذي</span>
                  <ArrowLeft className="h-3.5 w-3.5" />
                </span>
              </div>
            </div>
          </div>
        </MagicCard>

        {/* SYMMETRICAL 4-COLUMN AGENT BENTO GRID (Sleek Vector Emblems — Zero Cartoon Avatars) */}
        <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          {stations.map((station, idx) => {
            const working = station.status === 'working';
            const isAlert = station.status === 'alert';
            const style = ROLE_VISUAL_ACCENT[station.id];

            return (
              <motion.div
                key={station.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: idx * 0.025 }}
                className="h-full"
              >
                <MagicCard
                  testId={`office-desk-${station.id}`}
                  onClick={() => onOpenAgent(station.id)}
                  gradientFrom={isAlert ? '#B5141C' : '#9A6E1B'}
                  gradientTo={isAlert ? '#F28489' : '#38BDF8'}
                  gradientColor={isAlert ? 'rgba(181, 20, 28, 0.09)' : 'rgba(20, 23, 31, 0.04)'}
                  className="h-full hover:-translate-y-0.5"
                >
                  <div className="flex h-full min-h-[188px] flex-col justify-between p-4 text-right">
                    {/* Top Row: Sleek Vector Emblem + Status Chip */}
                    <div className="flex items-start justify-between gap-2">
                      <UniqueAgentAvatarSvg
                        agentId={station.id}
                        working={working}
                        sizeClass="h-11 w-11 shrink-0"
                      />

                      <div className="flex flex-col items-end gap-1">
                        <Tooltip title={isAlert ? 'يحتاج مراجعة سريعة' : 'القسم يعمل بنشاط'}>
                          <Chip
                            size="small"
                            label={isAlert ? 'تنبيه' : 'نشط'}
                            color={isAlert ? 'error' : 'success'}
                            variant="filled"
                            sx={{
                              height: 20,
                              fontSize: '0.62rem',
                              '& .MuiChip-label': { px: 1 },
                            }}
                          />
                        </Tooltip>
                        {style?.code && (
                          <span className="font-mono-num text-[9.5px] font-bold tracking-wider text-[#8E98AC]">
                            {style.code}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Title + Department + Live Activity */}
                    <div className="my-3">
                      <p className="font-display truncate text-xs font-black text-[#14171F] sm:text-[13px] dark:text-[#F2F4F8]">
                        {station.roleTitleAr}
                      </p>
                      <p className="truncate text-[10.5px] font-semibold text-[#6C7689] dark:text-[#8E98AC]">
                        {station.departmentAr}
                      </p>
                      <p className="mt-2 line-clamp-2 min-h-[32px] text-[11px] font-medium leading-relaxed text-[#475061] dark:text-[#B4BCCB]">
                        {station.liveBubbleAr}
                      </p>
                    </div>

                    {/* Clean Footer */}
                    <div className="flex items-center justify-between gap-2 border-t border-[#14171F]/8 pt-2.5 text-[10.5px] font-extrabold dark:border-white/10">
                      <span className="truncate text-[#6C7689] dark:text-[#8E98AC]">
                        {station.kpiAr}
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-0.5 text-[#B5141C] dark:text-[#F28489]">
                        <span>{station.openTasksCount > 0 ? `${station.openTasksCount} مهام` : 'دخول'}</span>
                        <ArrowLeft className="h-3 w-3" />
                      </span>
                    </div>
                  </div>
                </MagicCard>
              </motion.div>
            );
          })}
        </section>

        {/* BALANCED COMPACT FOOTER BAR */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={onOpenHireModal}
            className="tap-press flex items-center justify-between gap-3 rounded-2xl border-2 border-dashed border-[#B5141C]/30 bg-[#F7F8FA]/80 px-4 py-3 text-right transition hover:border-[#B5141C] hover:bg-[#B5141C]/[0.04] dark:bg-[#171C28]/80"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#B5141C]/12 text-[#B5141C]">
                <Plus className="h-4.5 w-4.5" />
              </span>
              <div>
                <p className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                  إضافة موظف أو لعبة أو اشتراك جديد
                </p>
                <p className="text-[10.5px] text-[#6C7689] dark:text-[#8E98AC]">
                  Free Fire · Valorant · PSN · اشتراكات مصرية
                </p>
              </div>
            </div>
            <ArrowLeft className="h-4 w-4 shrink-0 text-[#B5141C]" />
          </button>

          {onJumpToMeshTab && (
            <button
              type="button"
              onClick={onJumpToMeshTab}
              className="tap-press flex items-center justify-between gap-3 rounded-2xl border border-[#14171F]/10 bg-[#F7F8FA]/80 px-4 py-3 text-right transition hover:border-[#9A6E1B]/50 dark:border-white/10 dark:bg-[#171C28]/80"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#9A6E1B]/12 text-[#9A6E1B] dark:text-[#DFB962]">
                  <Workflow className="h-4.5 w-4.5" />
                </span>
                <div>
                  <p className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                    خريطة التدفق الحي والسلاسل ({handoffs.length} تسليمات)
                  </p>
                  <p className="text-[10.5px] text-[#6C7689] dark:text-[#8E98AC]">
                    افتح تبويب التدفق لمشاهدة الروابط الحية وتشغيل Chain A/B/C
                  </p>
                </div>
              </div>
              <ArrowLeft className="h-4 w-4 shrink-0 text-[#9A6E1B] dark:text-[#DFB962]" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
