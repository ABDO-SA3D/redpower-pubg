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
  personaNameAr: string;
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
 * Renders 7 completely distinct illustrated employee avatars + custom desk props
 * so every department head has a unique visual identity matching Red Power's palette.
 */
function UniqueAgentCharacterSvg({
  agentId,
  selected,
  working,
}: {
  agentId: AgentId;
  selected: boolean;
  working: boolean;
}) {
  const accent = selected ? '#FFFFFF' : '#B5141C';
  const gold = '#DFB962';
  const screenGlow = working ? gold : selected ? '#F28489' : '#B5141C';

  const renderCharacterHeadAndOutfit = () => {
    switch (agentId) {
      case 'midasbuy':
        // Male procurement specialist with rectangular glasses + comms headset + crimson blazer
        return (
          <>
            <path d="M62 66 C62 50, 74 44, 90 44 C106 44, 118 50, 118 66 Z" fill="#8C0C10" />
            <path d="M85 45 L90 54 L95 45 Z" fill="#FFFFFF" opacity="0.9" />
            <circle cx="90" cy="30" r="13.5" fill="#F2D1B3" />
            <path d="M76.5 28 C77 17, 84 14, 91 14 C98 14, 103 18, 103.5 28 C100 22, 81 22, 76.5 28 Z" fill="#14171F" />
            {/* Rectangular Analyst Glasses */}
            <rect x="81" y="28" width="7.5" height="5" rx="1.2" fill="none" stroke="#14171F" strokeWidth="1.5" />
            <rect x="91.5" y="28" width="7.5" height="5" rx="1.2" fill="none" stroke="#14171F" strokeWidth="1.5" />
            <line x1="88.5" y1="30.5" x2="91.5" y2="30.5" stroke="#14171F" strokeWidth="1.4" />
            {/* Single-ear radar headset */}
            <path d="M75.5 29 C75.5 18, 104.5 18, 104.5 29" fill="none" stroke={gold} strokeWidth="2" />
            <rect x="103" y="26" width="3.5" height="7" rx="1.5" fill={gold} />
          </>
        );

      case 'pricing':
        // Executive CFO in obsidian suit + gold tie + sharp parted hair
        return (
          <>
            <path d="M60 66 C60 49, 73 43, 90 43 C107 43, 120 49, 120 66 Z" fill="#14171F" />
            <path d="M84 44 L90 57 L96 44 Z" fill="#FFFFFF" />
            <path d="M88.2 46 L90 58 L91.8 46 Z" fill={gold} />
            <circle cx="90" cy="29.5" r="13.5" fill="#EAC3A2" />
            <path d="M76.5 27 C76.5 16, 85 13, 94 14.5 C101 15.5, 103.5 21, 103.5 28 C99 22, 83 20, 76.5 27 Z" fill="#1B202C" />
            <circle cx="85.5" cy="30.5" r="1.4" fill="#14171F" />
            <circle cx="94.5" cy="30.5" r="1.4" fill="#14171F" />
            <path d="M86.5 36 Q90 38.5 93.5 36" fill="none" stroke="#8C5A3C" strokeWidth="1.3" strokeLinecap="round" />
          </>
        );

      case 'marketing':
        // Female Growth Director with elegant crimson hijab + ivory collar
        return (
          <>
            <path d="M63 66 C63 50, 75 44, 90 44 C105 44, 117 50, 117 66 Z" fill="#1F2533" />
            {/* Hijab drape */}
            <path d="M73 30 C73 16, 81 12, 90 12 C99 12, 107 16, 107 30 L109 48 C102 52, 78 52, 71 48 Z" fill="#8C0C10" />
            <circle cx="90" cy="30" r="11.5" fill="#F4D4B8" />
            <circle cx="86" cy="30" r="1.35" fill="#14171F" />
            <circle cx="94" cy="30" r="1.35" fill="#14171F" />
            <path d="M87 35 Q90 37.2 93 35" fill="none" stroke="#9E4A4A" strokeWidth="1.2" strokeLinecap="round" />
            {/* Gold lapel pin */}
            <circle cx="100" cy="53" r="2.2" fill={gold} />
          </>
        );

      case 'social':
        // Creative Social Media Director with backward crimson cap + over-ear studio headphones + hoodie
        return (
          <>
            <path d="M62 66 C62 50, 74 44, 90 44 C106 44, 118 50, 118 66 Z" fill="#2A1B22" />
            <path d="M82 46 L82 58 M98 46 L98 58" stroke="rgba(255,255,255,0.45)" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="90" cy="30" r="13.2" fill="#E8BE9B" />
            {/* Stylish Cap */}
            <path d="M76 26 C76 16, 83 13, 90 13 C97 13, 104 16, 104 26 Z" fill="#B5141C" />
            <rect x="98" y="22.5" width="12" height="3.5" rx="1.7" fill="#8C0C10" />
            {/* Studio Headphones */}
            <rect x="73" y="25" width="4.5" height="9" rx="2" fill="#14171F" stroke={gold} strokeWidth="1" />
            <rect x="102.5" y="25" width="4.5" height="9" rx="2" fill="#14171F" stroke={gold} strokeWidth="1" />
            <circle cx="85.5" cy="31" r="1.4" fill="#14171F" />
            <circle cx="94.5" cy="31" r="1.4" fill="#14171F" />
          </>
        );

      case 'auditor':
        // Operations & Fraud Auditor with crisp collared uniform + tactical earpiece + sharp beard
        return (
          <>
            <path d="M62 66 C62 49, 74 44, 90 44 C106 44, 118 49, 118 66 Z" fill="#1D2433" />
            <path d="M76 46 L82 54 M104 46 L98 54" stroke={gold} strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="90" cy="30" r="13.2" fill="#E6BC98" />
            <path d="M76.5 27 C77 17, 83 14, 90 14 C97 14, 103 17, 103.5 27 C99 22, 81 22, 76.5 27 Z" fill="#14171F" />
            {/* Neat beard */}
            <path d="M79 34 C81 42, 99 42, 101 34 C96 38, 84 38, 79 34 Z" fill="#1E222D" />
            <circle cx="85.5" cy="30" r="1.4" fill="#14171F" />
            <circle cx="94.5" cy="30" r="1.4" fill="#14171F" />
          </>
        );

      case 'seo':
        // Female SEO Strategist with sleek top bun + round intellect glasses + dark blazer
        return (
          <>
            <circle cx="90" cy="12" r="5.5" fill="#14171F" />
            <path d="M64 66 C64 50, 75 44, 90 44 C105 44, 116 50, 116 66 Z" fill="#2A2F3D" />
            <path d="M84 45 L90 53 L96 45 Z" fill="#B5141C" />
            <circle cx="90" cy="30" r="13" fill="#F4D5BA" />
            <path d="M76.5 30 C76.5 18, 83 14.5, 90 14.5 C97 14.5, 103.5 18, 103.5 30 C100 23, 80 23, 76.5 30 Z" fill="#14171F" />
            {/* Round glasses */}
            <circle cx="85" cy="30.5" r="3.6" fill="none" stroke={gold} strokeWidth="1.4" />
            <circle cx="95" cy="30.5" r="3.6" fill="none" stroke={gold} strokeWidth="1.4" />
            <line x1="88.6" y1="30.5" x2="91.4" y2="30.5" stroke={gold} strokeWidth="1.3" />
          </>
        );

      case 'qa':
        // Cybersecurity & QA Engineer with dark hoodie + visor shades + glowing shield badge
        return (
          <>
            <path d="M60 66 C60 48, 72 41, 90 41 C108 41, 120 48, 120 66 Z" fill="#11151E" stroke={accent} strokeWidth="1.1" />
            <circle cx="90" cy="30" r="13" fill="#E8C2A2" />
            <path d="M76 28 C76 16, 83 13, 90 13 C97 13, 104 16, 104 28 C100 21, 80 21, 76 28 Z" fill="#11151E" />
            {/* Cyber shades */}
            <rect x="80" y="27.5" width="20" height="5.2" rx="2.2" fill="#14171F" stroke={gold} strokeWidth="1.1" />
            <line x1="83" y1="30" x2="88" y2="30" stroke="#F28489" strokeWidth="1.1" />
          </>
        );
    }
  };

  const renderUniqueDeskProp = () => {
    switch (agentId) {
      case 'midasbuy':
        // Gold UC Coin stack on left edge
        return (
          <g>
            <ellipse cx="26" cy="76" rx="6" ry="2.5" fill={gold} />
            <ellipse cx="26" cy="73" rx="6" ry="2.5" fill="#F0CF7A" />
          </g>
        );
      case 'pricing':
        // Executive coffee mug
        return (
          <g>
            <rect x="20" y="69" width="9" height="9" rx="2" fill="#FFFFFF" />
            <path d="M29 71 C32 71, 32 76, 29 76" fill="none" stroke="#FFFFFF" strokeWidth="1.5" />
          </g>
        );
      case 'social':
        // Vertical Smartphone on tripod for Reels/TikTok
        return (
          <g>
            <rect x="148" y="54" width="11" height="20" rx="2.2" fill="#0F131C" stroke={gold} strokeWidth="1.2" />
            <rect x="150.5" y="57" width="6" height="12" rx="1" fill="#B5141C" />
            <line x1="153.5" y1="74" x2="153.5" y2="79" stroke="#9CA6B8" strokeWidth="1.5" />
          </g>
        );
      case 'qa':
        // Security Shield hologram on desk
        return (
          <path
            d="M153 64 L160 66.5 L160 72 C160 76, 156.5 78.5, 153 79.5 C149.5 78.5, 146 76, 146 72 L146 66.5 Z"
            fill="#15803D"
            stroke="#FFFFFF"
            strokeWidth="1"
          />
        );
      default:
        return (
          <motion.circle
            cx="153"
            cy="75"
            r="3.2"
            fill={working ? gold : '#15803D'}
            animate={{ opacity: [1, 0.45, 1] }}
            transition={{ duration: working ? 0.6 : 2.2, repeat: Infinity }}
          />
        );
    }
  };

  return (
    <svg viewBox="0 0 180 108" className="h-[88px] w-full select-none" aria-hidden="true">
      <ellipse
        cx="90"
        cy="99"
        rx="68"
        ry="6.5"
        fill={selected ? 'rgba(0,0,0,0.28)' : 'rgba(20,23,31,0.12)'}
      />

      {/* Office Chair */}
      <rect
        x="70"
        y="24"
        width="40"
        height="34"
        rx="11"
        fill={selected ? 'rgba(255,255,255,0.16)' : '#252B3B'}
      />

      {/* Animated Character */}
      <motion.g
        animate={working ? { y: [0, -2.5, 0], rotate: [-1.1, 1.1, -1.1] } : { y: [0, -1.2, 0] }}
        style={{ originX: '90px', originY: '60px' }}
        transition={{ duration: working ? 0.65 : 2.6, repeat: Infinity, ease: 'easeInOut' }}
      >
        {renderCharacterHeadAndOutfit()}
      </motion.g>

      {/* Architectural Desk */}
      <path
        d="M18 66 L162 66 L170 84 L10 84 Z"
        fill={selected ? 'rgba(255,255,255,0.18)' : '#1D2230'}
        stroke={selected ? 'rgba(255,255,255,0.32)' : 'rgba(255,255,255,0.1)'}
        strokeWidth="1.2"
      />
      <rect
        x="10"
        y="84"
        width="160"
        height="7"
        rx="2"
        fill={selected ? 'rgba(0,0,0,0.28)' : '#12151F'}
      />

      {/* Left Monitor */}
      <rect
        x="34"
        y="46"
        width="39"
        height="25"
        rx="4"
        fill="#0F131C"
        stroke={selected ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.18)'}
        strokeWidth="1.2"
      />
      <motion.rect
        x="38"
        y="51"
        width="18"
        height="3"
        rx="1.5"
        fill={screenGlow}
        animate={{ width: working ? [10, 28, 16] : [14, 22, 14] }}
        transition={{ duration: working ? 0.9 : 2.8, repeat: Infinity }}
      />
      <rect x="38" y="57" width="27" height="2.4" rx="1.2" fill="rgba(255,255,255,0.32)" />
      <rect x="38" y="62" width="21" height="2.4" rx="1.2" fill="rgba(255,255,255,0.22)" />
      <rect x="50" y="71" width="6" height="4" fill="#2A3142" />

      {/* Right Monitor */}
      <rect
        x="107"
        y="48"
        width="37"
        height="23"
        rx="4"
        fill="#0F131C"
        stroke={selected ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.18)'}
        strokeWidth="1.2"
      />
      <motion.rect
        x="113"
        y="59"
        width="4.5"
        height="7"
        rx="1"
        fill={screenGlow}
        animate={{ height: working ? [5, 11, 6] : [6, 9, 6], y: working ? [61, 55, 60] : [60, 57, 60] }}
        transition={{ duration: working ? 0.65 : 2.2, repeat: Infinity }}
      />
      <motion.rect
        x="121"
        y="55"
        width="4.5"
        height="11"
        rx="1"
        fill={gold}
        animate={{ height: working ? [11, 5, 12] : [9, 12, 9], y: working ? [55, 61, 54] : [57, 54, 57] }}
        transition={{ duration: working ? 0.8 : 2.5, repeat: Infinity }}
      />
      <motion.rect
        x="129"
        y="54"
        width="4.5"
        height="12"
        rx="1"
        fill={selected ? '#FFFFFF' : '#15803D'}
        animate={{ height: working ? [7, 12, 8] : [10, 8, 10], y: working ? [59, 54, 58] : [56, 58, 56] }}
        transition={{ duration: working ? 0.6 : 2.1, repeat: Infinity }}
      />
      <rect x="122" y="71" width="6" height="4" fill="#2A3142" />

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

      {/* Unique Desk Prop per Employee */}
      {renderUniqueDeskProp()}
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
                      <p className="font-display truncate text-xs font-black">
                        {station.personaNameAr} · {station.nameAr}
                      </p>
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

                <div
                  className={`mt-2 rounded-xl px-2.5 py-1.5 text-[10.5px] font-bold leading-snug ${
                    selected
                      ? 'bg-white/14 text-white'
                      : 'bg-white text-[#2D3545] shadow-2xs dark:bg-[#11151D] dark:text-[#D5DCE8]'
                  }`}
                >
                  {station.liveBubbleAr}
                </div>

                <div className="my-1">
                  <UniqueAgentCharacterSvg agentId={station.id} selected={selected} working={working} />
                </div>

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
          'جناح السوق والتسعير والسوشيال ميديا',
          'سالم (Midasbuy) ⇄ طارق (الربحية) ⇄ مريم (العروض) ⇄ يوسف (السوشيال)',
          commercialWing,
          'sm:grid-cols-2 xl:grid-cols-4',
        )}

        {/* Central Bidirectional Collaboration Hub */}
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
              كل قسم يغذي القسم التالي بالبيانات الحية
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

        {renderWing(
          'جناح العمليات وتصدر البحث والأمان',
          'كريم (الإيصالات) ⇄ نور (الـ SEO) ⇄ عمر (الجودة والأمان)',
          operationsWing,
          'md:grid-cols-3',
        )}
      </div>
    </div>
  );
}
