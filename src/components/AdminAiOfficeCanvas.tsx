import { motion } from 'motion/react';
import {
  ArrowLeftRight,
  Coins,
  Globe,
  Megaphone,
  Share2,
  ShieldCheck,
  TrendingUp,
  Wrench,
} from 'lucide-react';
import type { AgentCollaborationHandoff, AgentId } from '../services/aiAgentsService';

export interface OfficeDeskStation {
  id: AgentId;
  nameAr: string;
  departmentAr: string;
  liveBubbleAr: string;
  kpiAr: string;
  status: 'active' | 'working' | 'alert';
  wing: 'commercial' | 'operations';
}

interface AdminAiOfficeCanvasProps {
  stations: readonly OfficeDeskStation[];
  handoffs: readonly AgentCollaborationHandoff[];
  selectedAgent: AgentId;
  scanningStage: AgentId | null;
  onSelectAgent: (id: AgentId) => void;
}

function getAgentIcon(id: AgentId) {
  switch (id) {
    case 'midasbuy':
      return Coins;
    case 'pricing':
      return TrendingUp;
    case 'marketing':
      return Megaphone;
    case 'social':
      return Share2;
    case 'auditor':
      return ShieldCheck;
    case 'seo':
      return Globe;
    case 'qa':
      return Wrench;
  }
}

/**
 * Animated SVG employee character sitting at a dual-monitor workstation desk
 * with live typing hands, subtle head/torso motion, and pulsing screen telemetry.
 */
function DeskCharacterSvg({
  agentId,
  selected,
  working,
}: {
  agentId: AgentId;
  selected: boolean;
  working: boolean;
}) {
  const accent = selected ? '#FFFFFF' : '#B5141C';
  const screenGlow = working ? '#DFB962' : selected ? '#F28489' : '#B5141C';
  const shirtColor =
    agentId === 'midasbuy' || agentId === 'pricing'
      ? '#8C0C10'
      : agentId === 'marketing' || agentId === 'social'
        ? '#261A20'
        : '#1F2533';

  return (
    <svg viewBox="0 0 180 108" className="h-[86px] w-full select-none" aria-hidden="true">
      {/* Floor shadow */}
      <ellipse
        cx="90"
        cy="99"
        rx="68"
        ry="6.5"
        fill={selected ? 'rgba(0,0,0,0.28)' : 'rgba(20,23,31,0.12)'}
      />

      {/* Office Chair Back */}
      <rect
        x="70"
        y="24"
        width="40"
        height="34"
        rx="11"
        fill={selected ? 'rgba(255,255,255,0.16)' : '#252B3B'}
      />

      {/* Animated Character Body + Head */}
      <motion.g
        animate={working ? { y: [0, -2.5, 0], rotate: [-1.2, 1.2, -1.2] } : { y: [0, -1.2, 0] }}
        style={{ originX: '90px', originY: '60px' }}
        transition={{ duration: working ? 0.65 : 2.6, repeat: Infinity, ease: 'easeInOut' }}
      >
        <path
          d="M62 66 C62 50, 74 44, 90 44 C106 44, 118 50, 118 66 Z"
          fill={shirtColor}
          stroke={selected ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.12)'}
          strokeWidth="1.2"
        />
        <path d="M86 45 L90 54 L94 45 Z" fill="#DFB962" />

        {/* Head */}
        <circle cx="90" cy="30" r="13.5" fill="#F2D1B3" />
        <path
          d="M76.5 29 C76.5 18.5, 83 14.5, 90 14.5 C97 14.5, 103.5 18.5, 103.5 29 C100.5 23.5, 95 22, 90 22 C85 22, 79.5 23.5, 76.5 29 Z"
          fill="#14171F"
        />
        {/* Comms Headset */}
        <path
          d="M75.5 29 C75.5 19, 104.5 19, 104.5 29"
          fill="none"
          stroke={accent}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <rect x="73.5" y="26" width="3.5" height="7" rx="1.5" fill={accent} />
        <rect x="103" y="26" width="3.5" height="7" rx="1.5" fill={accent} />
        {/* Eyes */}
        <circle cx="85.5" cy="30.5" r="1.4" fill="#14171F" />
        <circle cx="94.5" cy="30.5" r="1.4" fill="#14171F" />
      </motion.g>

      {/* Architectural Desk */}
      <path
        d="M22 66 L158 66 L168 84 L12 84 Z"
        fill={selected ? 'rgba(255,255,255,0.18)' : '#1D2230'}
        stroke={selected ? 'rgba(255,255,255,0.32)' : 'rgba(255,255,255,0.1)'}
        strokeWidth="1.2"
      />
      <rect
        x="12"
        y="84"
        width="156"
        height="7"
        rx="2"
        fill={selected ? 'rgba(0,0,0,0.28)' : '#12151F'}
      />

      {/* Left Monitor */}
      <rect
        x="32"
        y="46"
        width="40"
        height="26"
        rx="4"
        fill="#0F131C"
        stroke={selected ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.18)'}
        strokeWidth="1.2"
      />
      <motion.rect
        x="36"
        y="51"
        width="18"
        height="3"
        rx="1.5"
        fill={screenGlow}
        animate={{ width: working ? [10, 28, 16] : [14, 22, 14] }}
        transition={{ duration: working ? 0.9 : 2.8, repeat: Infinity }}
      />
      <rect x="36" y="57" width="28" height="2.5" rx="1.2" fill="rgba(255,255,255,0.32)" />
      <rect x="36" y="62" width="22" height="2.5" rx="1.2" fill="rgba(255,255,255,0.22)" />
      <rect x="49" y="72" width="6" height="4" fill="#2A3142" />

      {/* Right Monitor */}
      <rect
        x="108"
        y="48"
        width="38"
        height="24"
        rx="4"
        fill="#0F131C"
        stroke={selected ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.18)'}
        strokeWidth="1.2"
      />
      <motion.rect
        x="114"
        y="60"
        width="4.5"
        height="7"
        rx="1"
        fill={screenGlow}
        animate={{ height: working ? [5, 12, 6] : [6, 9, 6], y: working ? [62, 55, 61] : [61, 58, 61] }}
        transition={{ duration: working ? 0.65 : 2.2, repeat: Infinity }}
      />
      <motion.rect
        x="122"
        y="56"
        width="4.5"
        height="11"
        rx="1"
        fill="#DFB962"
        animate={{ height: working ? [11, 5, 13] : [9, 12, 9], y: working ? [56, 62, 54] : [58, 55, 58] }}
        transition={{ duration: working ? 0.8 : 2.5, repeat: Infinity }}
      />
      <motion.rect
        x="130"
        y="54"
        width="4.5"
        height="13"
        rx="1"
        fill={selected ? '#FFFFFF' : '#15803D'}
        animate={{ height: working ? [7, 13, 8] : [11, 8, 11], y: working ? [60, 54, 59] : [56, 59, 56] }}
        transition={{ duration: working ? 0.6 : 2.1, repeat: Infinity }}
      />
      <rect x="124" y="72" width="6" height="4" fill="#2A3142" />

      {/* Keyboard + Animated Typing Hands */}
      <rect
        x="77"
        y="73"
        width="26"
        height="5"
        rx="2"
        fill={selected ? 'rgba(255,255,255,0.35)' : '#2F374A'}
      />
      <motion.circle
        cx="84"
        cy="74"
        r="2.6"
        fill="#F2D1B3"
        animate={{ y: working ? [0, -2.5, 0] : [0, -1, 0] }}
        transition={{ duration: working ? 0.35 : 1.4, repeat: Infinity }}
      />
      <motion.circle
        cx="96"
        cy="74"
        r="2.6"
        fill="#F2D1B3"
        animate={{ y: working ? [-2.5, 0, -2.5] : [-1, 0, -1] }}
        transition={{ duration: working ? 0.35 : 1.4, repeat: Infinity }}
      />

      {/* Status Desk Lamp */}
      <motion.circle
        cx="153"
        cy="75"
        r="3.2"
        fill={working ? '#DFB962' : '#15803D'}
        animate={{ opacity: [1, 0.45, 1] }}
        transition={{ duration: working ? 0.6 : 2.2, repeat: Infinity }}
      />
    </svg>
  );
}

export function AdminAiOfficeCanvas({
  stations,
  handoffs,
  selectedAgent,
  scanningStage,
  onSelectAgent,
}: AdminAiOfficeCanvasProps) {
  const commercialWing = stations.filter((s) => s.wing === 'commercial');
  const operationsWing = stations.filter((s) => s.wing === 'operations');

  const renderWing = (
    titleAr: string,
    subtitleAr: string,
    items: readonly OfficeDeskStation[],
    gridClass: string,
  ) => (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#B5141C]" />
          <p className="font-display text-xs font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
            {titleAr}
          </p>
        </div>
        <span className="text-[11px] font-semibold text-[#6C7689] dark:text-[#848FA3]">
          {subtitleAr}
        </span>
      </div>

      <div className={`grid grid-cols-1 gap-3.5 ${gridClass}`}>
        {items.map((station, idx) => {
          const Icon = getAgentIcon(station.id);
          const selected = selectedAgent === station.id;
          const working = scanningStage === station.id || station.status === 'working';

          return (
            <div key={station.id} className="relative flex items-stretch">
              <button
                type="button"
                onClick={() => onSelectAgent(station.id)}
                data-testid={`office-desk-${station.id}`}
                className={`tap-press group relative flex w-full flex-col justify-between overflow-hidden rounded-[20px] p-3.5 text-right transition-all ${
                  selected
                    ? 'rp-red-glass-card text-white shadow-md'
                    : 'rp-admin-subcard text-[#14171F] hover:border-[#B5141C]/40 dark:text-[#F2F4F8]'
                }`}
              >
                {/* Desk Header */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                        selected
                          ? 'bg-white/20 text-white'
                          : 'bg-[#14171F] text-white dark:bg-[#F2F4F8] dark:text-[#14171F]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" strokeWidth={2.1} />
                    </span>
                    <div className="min-w-0">
                      <p className="font-display truncate text-xs font-black">{station.nameAr}</p>
                      <p
                        className={`truncate text-[10px] font-semibold ${
                          selected ? 'text-white/75' : 'text-[#6C7689] dark:text-[#848FA3]'
                        }`}
                      >
                        {station.departmentAr}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                      selected
                        ? 'bg-white/20 text-white'
                        : station.status === 'alert'
                          ? 'bg-[#B5141C] text-white'
                          : working
                            ? 'bg-[#9A6E1B]/15 text-[#9A6E1B] dark:bg-[#DFB962]/15 dark:text-[#DFB962]'
                            : 'bg-[#15803D]/14 text-[#15803D] dark:bg-[#15803D]/25 dark:text-[#86EFAC]'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${working ? 'animate-ping bg-current' : 'bg-current'}`}
                    />
                    <span>{working ? 'يعمل' : station.status === 'alert' ? 'تنبيه' : 'نشط'}</span>
                  </span>
                </div>

                {/* Live Activity Speech Bubble */}
                <div
                  className={`mt-2 rounded-xl px-2.5 py-1.5 text-[10.5px] font-bold leading-snug ${
                    selected
                      ? 'bg-white/14 text-white'
                      : 'bg-white text-[#2D3545] shadow-2xs dark:bg-[#11151D] dark:text-[#D5DCE8]'
                  }`}
                >
                  {station.liveBubbleAr}
                </div>

                {/* Animated Character & Desk */}
                <div className="my-1">
                  <DeskCharacterSvg agentId={station.id} selected={selected} working={working} />
                </div>

                {/* Bottom KPI */}
                <div
                  className={`flex items-center justify-between border-t pt-2 text-[10px] font-extrabold ${
                    selected
                      ? 'border-white/15 text-white/90'
                      : 'border-[#14171F]/8 text-[#6C7689] dark:border-white/10 dark:text-[#848FA3]'
                  }`}
                >
                  <span className="truncate">{station.kpiAr}</span>
                  <span className="shrink-0">{selected ? 'مفتوح' : 'افتح ←'}</span>
                </div>
              </button>

              {/* Animated Bidirectional Arrow between adjacent desks */}
              {idx < items.length - 1 && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 -left-3 z-10 hidden -translate-y-1/2 xl:flex"
                >
                  <motion.span
                    animate={{ x: [0, -2, 2, 0] }}
                    transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                    className="flex h-5 w-5 items-center justify-center rounded-full border border-[#B5141C]/30 bg-white text-[#B5141C] shadow-xs dark:bg-[#141822]"
                  >
                    <ArrowLeftRight className="h-3 w-3" />
                  </motion.span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="rp-admin-surface relative overflow-hidden rounded-[22px] p-4 sm:p-5">
      {/* Subtle Architectural Floor Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.04] dark:opacity-[0.06]"
        style={{
          backgroundImage:
            'linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

      <div className="relative space-y-5">
        {/* Commercial Wing (4 desks) */}
        {renderWing(
          'جناح السوق والتسعير والسوشيال ميديا',
          'Midasbuy مصر ⇄ تحليل الربحية ⇄ التسويق الآمن ⇄ السوشيال ميديا',
          commercialWing,
          'sm:grid-cols-2 xl:grid-cols-4',
        )}

        {/* CENTRAL BIDIRECTIONAL COLLABORATION HUB RIGHT IN THE MIDDLE */}
        <div className="relative rounded-2xl border border-[#B5141C]/20 bg-[#F7F8FA]/90 px-4 py-3.5 dark:border-[#B5141C]/25 dark:bg-[#11151D]/90">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <motion.span
                animate={{ rotate: [0, 180, 360] }}
                transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
                className="flex h-6 w-6 items-center justify-center rounded-full bg-[#B5141C] text-white"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
              </motion.span>
              <span className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                محور التعاون المباشر بين الموظفين
              </span>
            </div>
            <span className="text-[10.5px] font-bold text-[#B5141C]">
              تزامن حي بين الأسعار والربح والعروض والجودة
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 xl:grid-cols-4">
            {handoffs.map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => onSelectAgent(h.toAgentId)}
                className="tap-press rounded-xl border border-[#14171F]/8 bg-white p-2.5 text-right transition-colors hover:border-[#B5141C]/40 dark:border-white/10 dark:bg-[#161B26]"
              >
                <div className="flex items-center justify-between gap-1 text-[10.5px] font-extrabold">
                  <span className="truncate text-[#B5141C]">{h.fromNameAr}</span>
                  <motion.span
                    animate={{ x: [-1.5, 1.5, -1.5] }}
                    transition={{ duration: 1.6, repeat: Infinity }}
                    className="shrink-0 text-[#9A6E1B] dark:text-[#DFB962]"
                  >
                    <ArrowLeftRight className="h-3 w-3" />
                  </motion.span>
                  <span className="truncate text-[#14171F] dark:text-[#F2F4F8]">{h.toNameAr}</span>
                </div>
                <p className="mt-1 line-clamp-2 text-[10.5px] leading-relaxed text-[#475061] dark:text-[#B4BCCB]">
                  {h.messageAr}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Operations Wing (3 desks) */}
        {renderWing(
          'جناح العمليات وتصدر البحث والجودة',
          'مراجعة الإيصالات ⇄ تصدر بحث جوجل SEO ⇄ فحص الأخطاء QA',
          operationsWing,
          'md:grid-cols-3',
        )}
      </div>
    </div>
  );
}
