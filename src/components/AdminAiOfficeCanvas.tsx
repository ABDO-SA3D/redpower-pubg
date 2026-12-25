import { motion } from 'motion/react';
import {
  ArrowLeft,
  Coins,
  Globe,
  Megaphone,
  ShieldCheck,
  TrendingUp,
  Wrench,
} from 'lucide-react';
import type { AgentId } from '../services/aiAgentsService';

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
    case 'auditor':
      return ShieldCheck;
    case 'seo':
      return Globe;
    case 'qa':
      return Wrench;
  }
}

/**
 * Custom editorial SVG character sitting at an architectural workstation desk.
 * Strictly uses Red Power's crimson, obsidian, ivory, and warm gold palette.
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
      : agentId === 'marketing' || agentId === 'seo'
        ? '#1F2533'
        : '#2C181C';

  return (
    <svg
      viewBox="0 0 180 108"
      className="h-[88px] w-full select-none"
      aria-hidden="true"
    >
      {/* Subtle floor shadow */}
      <ellipse
        cx="90"
        cy="98"
        rx="68"
        ry="7"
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

      {/* Character Torso & Shoulders */}
      <motion.g
        animate={working ? { y: [0, -2.2, 0] } : { y: [0, -0.8, 0] }}
        transition={{ duration: working ? 0.65 : 2.8, repeat: Infinity, ease: 'easeInOut' }}
      >
        <path
          d="M62 66 C62 50, 74 44, 90 44 C106 44, 118 50, 118 66 Z"
          fill={shirtColor}
          stroke={selected ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.12)'}
          strokeWidth="1.2"
        />
        {/* Tie / Collar detail */}
        <path d="M86 45 L90 54 L94 45 Z" fill="#DFB962" />

        {/* Head */}
        <circle cx="90" cy="30" r="13.5" fill="#F2D1B3" />
        {/* Hair / Headset Silhouette */}
        <path
          d="M76.5 29 C76.5 18.5, 83 14.5, 90 14.5 C97 14.5, 103.5 18.5, 103.5 29 C100.5 23.5, 95 22, 90 22 C85 22, 79.5 23.5, 76.5 29 Z"
          fill="#14171F"
        />
        {/* Headset arc for active comms */}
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

      {/* Architectural Desk Surface */}
      <path
        d="M22 66 L158 66 L168 84 L12 84 Z"
        fill={selected ? 'rgba(255,255,255,0.18)' : '#1D2230'}
        stroke={selected ? 'rgba(255,255,255,0.32)' : 'rgba(255,255,255,0.1)'}
        strokeWidth="1.2"
      />
      {/* Desk Front Edge */}
      <rect
        x="12"
        y="84"
        width="156"
        height="7"
        rx="2"
        fill={selected ? 'rgba(0,0,0,0.28)' : '#12151F'}
      />

      {/* Left Monitor (Live Telemetry Screen) */}
      <rect
        x="34"
        y="46"
        width="40"
        height="26"
        rx="4"
        fill="#0F131C"
        stroke={selected ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.18)'}
        strokeWidth="1.2"
      />
      <rect x="38" y="51" width="16" height="3" rx="1.5" fill={screenGlow} />
      <rect x="38" y="57" width="28" height="2.5" rx="1.2" fill="rgba(255,255,255,0.32)" />
      <rect x="38" y="62" width="22" height="2.5" rx="1.2" fill="rgba(255,255,255,0.22)" />
      <rect x="51" y="72" width="6" height="4" fill="#2A3142" />

      {/* Right Monitor / Laptop */}
      <rect
        x="108"
        y="48"
        width="36"
        height="24"
        rx="4"
        fill="#0F131C"
        stroke={selected ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.18)'}
        strokeWidth="1.2"
      />
      {/* Animated chart bars on right screen */}
      <motion.rect
        x="114"
        y="60"
        width="4"
        height="7"
        rx="1"
        fill={screenGlow}
        animate={working ? { height: [5, 11, 6], y: [62, 56, 61] } : undefined}
        transition={{ duration: 0.7, repeat: Infinity }}
      />
      <motion.rect
        x="121"
        y="56"
        width="4"
        height="11"
        rx="1"
        fill="#DFB962"
        animate={working ? { height: [11, 6, 12], y: [56, 61, 55] } : undefined}
        transition={{ duration: 0.85, repeat: Infinity }}
      />
      <motion.rect
        x="128"
        y="54"
        width="4"
        height="13"
        rx="1"
        fill={selected ? '#FFFFFF' : '#15803D'}
        animate={working ? { height: [8, 13, 7], y: [59, 54, 60] } : undefined}
        transition={{ duration: 0.6, repeat: Infinity }}
      />
      <rect x="123" y="72" width="6" height="4" fill="#2A3142" />

      {/* Keyboard */}
      <rect
        x="78"
        y="72"
        width="24"
        height="5"
        rx="2"
        fill={selected ? 'rgba(255,255,255,0.35)' : '#2F374A'}
      />

      {/* Status Desk Lamp Dot */}
      <circle
        cx="151"
        cy="75"
        r="3.2"
        fill={working ? '#DFB962' : '#15803D'}
      />
    </svg>
  );
}

export function AdminAiOfficeCanvas({
  stations,
  selectedAgent,
  scanningStage,
  onSelectAgent,
}: AdminAiOfficeCanvasProps) {
  const commercialWing = stations.filter((s) => s.wing === 'commercial');
  const operationsWing = stations.filter((s) => s.wing === 'operations');

  const renderWing = (titleAr: string, subtitleAr: string, items: readonly OfficeDeskStation[]) => (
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

      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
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
                className={`tap-press group relative flex w-full flex-col justify-between overflow-hidden rounded-[20px] p-4 text-right transition-all ${
                  selected
                    ? 'rp-red-glass-card text-white shadow-md'
                    : 'rp-admin-subcard text-[#14171F] hover:border-[#B5141C]/40 dark:text-[#F2F4F8]'
                }`}
              >
                {/* Desk Header: Role + Live Status Dot */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-lg ${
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
                      className={`h-1.5 w-1.5 rounded-full ${
                        working
                          ? 'animate-ping bg-current'
                          : 'bg-current'
                      }`}
                    />
                    <span>{working ? 'يعمل' : station.status === 'alert' ? 'تنبيه' : 'نشط'}</span>
                  </span>
                </div>

                {/* Live Speech Bubble showing real task */}
                <div
                  className={`mt-2.5 rounded-xl px-2.5 py-1.5 text-[11px] font-bold leading-snug ${
                    selected
                      ? 'bg-white/14 text-white'
                      : 'bg-white text-[#2D3545] shadow-2xs dark:bg-[#11151D] dark:text-[#D5DCE8]'
                  }`}
                >
                  {station.liveBubbleAr}
                </div>

                {/* Visual Animated Desk + Character */}
                <div className="my-1.5">
                  <DeskCharacterSvg
                    agentId={station.id}
                    selected={selected}
                    working={working}
                  />
                </div>

                {/* Bottom KPI strip */}
                <div
                  className={`flex items-center justify-between border-t pt-2 text-[10.5px] font-extrabold ${
                    selected
                      ? 'border-white/15 text-white/90'
                      : 'border-[#14171F]/8 text-[#6C7689] dark:border-white/10 dark:text-[#848FA3]'
                  }`}
                >
                  <span className="truncate">{station.kpiAr}</span>
                  <span className="shrink-0">{selected ? 'المكتب مفتوح' : 'افتح المكتب ←'}</span>
                </div>
              </button>

              {/* Collaboration Flow Arrow between adjacent desks on desktop */}
              {idx < items.length - 1 && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 -left-3 z-10 hidden -translate-y-1/2 md:flex"
                >
                  <span className="flex h-5 w-5 items-center justify-center rounded-full border border-[#14171F]/12 bg-white text-[#B5141C] shadow-xs dark:border-white/15 dark:bg-[#141822]">
                    <ArrowLeft className="h-3 w-3" />
                  </span>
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
      {/* Subtle Architectural Floor Grid Pattern */}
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
        {renderWing(
          'جناح السوق والتسعير والمبيعات',
          'Midasbuy مصر ← تحليل المنافسين والربحية ← العروض والتسويق',
          commercialWing,
        )}

        <div className="border-t border-dashed border-[#14171F]/12 dark:border-white/12" />

        {renderWing(
          'جناح العمليات والـ SEO والجودة',
          'مراجعة الإيصالات ← تصدر بحث جوجل ← فحص الأخطاء السحابي',
          operationsWing,
        )}
      </div>
    </div>
  );
}
