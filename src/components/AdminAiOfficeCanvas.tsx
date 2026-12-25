import { motion } from 'motion/react';
import {
  ArrowDown,
  ArrowLeftRight,
  Coins,
  Crown,
  Gamepad2,
  Globe,
  Megaphone,
  Palette,
  Plus,
  RefreshCw,
  Share2,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wrench,
} from 'lucide-react';
import type { AgentCollaborationHandoff, AgentId } from '../services/aiAgentsService';

export interface OfficeDeskStation {
  id: AgentId;
  roleTitleAr: string;
  departmentAr: string;
  liveBubbleAr: string;
  kpiAr: string;
  openTasksCount: number;
  status: 'active' | 'working' | 'alert';
  wing: 'executive' | 'commercial' | 'operations';
}

interface AdminAiOfficeCanvasProps {
  ceoStation: OfficeDeskStation;
  stations: readonly OfficeDeskStation[];
  handoffs: readonly AgentCollaborationHandoff[];
  loadingCloud?: boolean;
  onRefresh?: () => void;
  onOpenAgent: (id: AgentId) => void;
  onOpenHireModal: () => void;
}

export function getRoleIcon(id: AgentId) {
  switch (id) {
    case 'ceo':
      return Crown;
    case 'midasbuy':
      return Coins;
    case 'pricing':
      return TrendingUp;
    case 'marketing':
      return Megaphone;
    case 'social':
      return Share2;
    case 'news_design':
      return Palette;
    case 'expansion':
      return Gamepad2;
    case 'auditor':
      return ShieldCheck;
    case 'seo':
      return Globe;
    case 'qa':
      return Wrench;
    default:
      return Sparkles;
  }
}

/**
 * Renders distinct illustrated SVG employee avatars + desk props for each department role.
 */
export function UniqueAgentAvatarSvg({
  agentId,
  highlighted = false,
  working = false,
  sizeClass = 'h-[82px] w-full',
}: {
  agentId: AgentId;
  highlighted?: boolean;
  working?: boolean;
  sizeClass?: string;
}) {
  const accent = highlighted ? '#FFFFFF' : '#B5141C';
  const gold = '#DFB962';
  const screenGlow = working ? gold : highlighted ? '#F28489' : '#B5141C';

  const renderCharacter = () => {
    switch (agentId) {
      case 'ceo':
        return (
          <>
            <path d="M56 66 C56 47, 71 41, 90 41 C109 41, 124 47, 124 66 Z" fill="#14171F" stroke={gold} strokeWidth="1.2" />
            <path d="M83 42 L90 57 L97 42 Z" fill="#FFFFFF" />
            <path d="M87.8 44 L90 59 L92.2 44 Z" fill="#B5141C" />
            <circle cx="90" cy="28.5" r="13.8" fill="#EDC8A7" />
            <path d="M76 26 C76.5 16, 84 13, 90 13 C96 13, 103.5 16, 104 26 C100 20.5, 80 20.5, 76 26 Z" fill="#14171F" />
            <path d="M83 12 L85 7 L90 10 L95 7 L97 12 Z" fill={gold} />
            <circle cx="85.5" cy="29.5" r="1.4" fill="#14171F" />
            <circle cx="94.5" cy="29.5" r="1.4" fill="#14171F" />
            <path d="M86 35 Q90 37.5 94 35" fill="none" stroke="#8C5A3C" strokeWidth="1.3" strokeLinecap="round" />
          </>
        );
      case 'midasbuy':
        return (
          <>
            <path d="M62 66 C62 50, 74 44, 90 44 C106 44, 118 50, 118 66 Z" fill="#8C0C10" />
            <path d="M85 45 L90 54 L95 45 Z" fill="#FFFFFF" opacity="0.9" />
            <circle cx="90" cy="30" r="13.5" fill="#F2D1B3" />
            <path d="M76.5 28 C77 17, 84 14, 91 14 C98 14, 103 18, 103.5 28 C100 22, 81 22, 76.5 28 Z" fill="#14171F" />
            <rect x="81" y="28" width="7.5" height="5" rx="1.2" fill="none" stroke="#14171F" strokeWidth="1.5" />
            <rect x="91.5" y="28" width="7.5" height="5" rx="1.2" fill="none" stroke="#14171F" strokeWidth="1.5" />
            <line x1="88.5" y1="30.5" x2="91.5" y2="30.5" stroke="#14171F" strokeWidth="1.4" />
            <path d="M75.5 29 C75.5 18, 104.5 18, 104.5 29" fill="none" stroke={gold} strokeWidth="2" />
            <rect x="103" y="26" width="3.5" height="7" rx="1.5" fill={gold} />
          </>
        );
      case 'pricing':
        return (
          <>
            <path d="M60 66 C60 49, 73 43, 90 43 C107 43, 120 49, 120 66 Z" fill="#14171F" />
            <path d="M84 44 L90 57 L96 44 Z" fill="#FFFFFF" />
            <path d="M88.2 46 L90 58 L91.8 46 Z" fill={gold} />
            <circle cx="90" cy="29.5" r="13.5" fill="#EAC3A2" />
            <path d="M76.5 27 C76.5 16, 85 13, 94 14.5 C101 15.5, 103.5 21, 103.5 28 C99 22, 83 20, 76.5 27 Z" fill="#1B202C" />
            <circle cx="85.5" cy="30.5" r="1.4" fill="#14171F" />
            <circle cx="94.5" cy="30.5" r="1.4" fill="#14171F" />
          </>
        );
      case 'marketing':
        return (
          <>
            <path d="M63 66 C63 50, 75 44, 90 44 C105 44, 117 50, 117 66 Z" fill="#1F2533" />
            <path d="M73 30 C73 16, 81 12, 90 12 C99 12, 107 16, 107 30 L109 48 C102 52, 78 52, 71 48 Z" fill="#8C0C10" />
            <circle cx="90" cy="30" r="11.5" fill="#F4D4B8" />
            <circle cx="86" cy="30" r="1.35" fill="#14171F" />
            <circle cx="94" cy="30" r="1.35" fill="#14171F" />
            <circle cx="100" cy="53" r="2.2" fill={gold} />
          </>
        );
      case 'social':
        return (
          <>
            <path d="M62 66 C62 50, 74 44, 90 44 C106 44, 118 50, 118 66 Z" fill="#2A1B22" />
            <path d="M82 46 L82 58 M98 46 L98 58" stroke="rgba(255,255,255,0.45)" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="90" cy="30" r="13.2" fill="#E8BE9B" />
            <path d="M76 26 C76 16, 83 13, 90 13 C97 13, 104 16, 104 26 Z" fill="#B5141C" />
            <rect x="98" y="22.5" width="12" height="3.5" rx="1.7" fill="#8C0C10" />
            <rect x="73" y="25" width="4.5" height="9" rx="2" fill="#14171F" stroke={gold} strokeWidth="1" />
            <rect x="102.5" y="25" width="4.5" height="9" rx="2" fill="#14171F" stroke={gold} strokeWidth="1" />
            <circle cx="85.5" cy="31" r="1.4" fill="#14171F" />
            <circle cx="94.5" cy="31" r="1.4" fill="#14171F" />
          </>
        );
      case 'news_design':
        return (
          <>
            <path d="M62 66 C62 49, 74 44, 90 44 C106 44, 118 49, 118 66 Z" fill="#261C24" />
            <path d="M78 46 Q90 54 102 46" fill="none" stroke={gold} strokeWidth="2.2" />
            <circle cx="90" cy="30" r="13.2" fill="#F3D2B6" />
            <path d="M74 25 C75 15, 84 11, 95 13 C103 14.5, 107 20, 104 25 Z" fill="#14171F" />
            <circle cx="85.5" cy="31" r="1.4" fill="#14171F" />
            <circle cx="94.5" cy="31" r="1.4" fill="#14171F" />
            <circle cx="77" cy="54" r="2.2" fill="#B5141C" />
            <circle cx="83" cy="54" r="2.2" fill={gold} />
          </>
        );
      case 'expansion':
        return (
          <>
            <path d="M60 66 C60 49, 73 43, 90 43 C107 43, 120 49, 120 66 Z" fill="#1B2230" />
            <rect x="82" y="49" width="16" height="8" rx="3" fill="#B5141C" />
            <circle cx="90" cy="30" r="13.2" fill="#E8C09E" />
            <path d="M76 28 C76 16, 83 13, 90 13 C97 13, 104 16, 104 28 Z" fill="#252B3B" />
            <rect x="78" y="21" width="24" height="3.2" rx="1.5" fill={gold} />
            <circle cx="85.5" cy="31" r="1.4" fill="#14171F" />
            <circle cx="94.5" cy="31" r="1.4" fill="#14171F" />
          </>
        );
      case 'auditor':
        return (
          <>
            <path d="M62 66 C62 49, 74 44, 90 44 C106 44, 118 49, 118 66 Z" fill="#1D2433" />
            <path d="M76 46 L82 54 M104 46 L98 54" stroke={gold} strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="90" cy="30" r="13.2" fill="#E6BC98" />
            <path d="M76.5 27 C77 17, 83 14, 90 14 C97 14, 103 17, 103.5 27 C99 22, 81 22, 76.5 27 Z" fill="#14171F" />
            <path d="M79 34 C81 42, 99 42, 101 34 C96 38, 84 38, 79 34 Z" fill="#1E222D" />
            <circle cx="85.5" cy="30" r="1.4" fill="#14171F" />
            <circle cx="94.5" cy="30" r="1.4" fill="#14171F" />
          </>
        );
      case 'seo':
        return (
          <>
            <circle cx="90" cy="12" r="5.5" fill="#14171F" />
            <path d="M64 66 C64 50, 75 44, 90 44 C105 44, 116 50, 116 66 Z" fill="#2A2F3D" />
            <path d="M84 45 L90 53 L96 45 Z" fill="#B5141C" />
            <circle cx="90" cy="30" r="13" fill="#F4D5BA" />
            <path d="M76.5 30 C76.5 18, 83 14.5, 90 14.5 C97 14.5, 103.5 18, 103.5 30 C100 23, 80 23, 76.5 30 Z" fill="#14171F" />
            <circle cx="85" cy="30.5" r="3.6" fill="none" stroke={gold} strokeWidth="1.4" />
            <circle cx="95" cy="30.5" r="3.6" fill="none" stroke={gold} strokeWidth="1.4" />
            <line x1="88.6" y1="30.5" x2="91.4" y2="30.5" stroke={gold} strokeWidth="1.3" />
          </>
        );
      case 'qa':
        return (
          <>
            <path d="M60 66 C60 48, 72 41, 90 41 C108 41, 120 48, 120 66 Z" fill="#11151E" stroke={accent} strokeWidth="1.1" />
            <circle cx="90" cy="30" r="13" fill="#E8C2A2" />
            <path d="M76 28 C76 16, 83 13, 90 13 C97 13, 104 16, 104 28 C100 21, 80 21, 76 28 Z" fill="#11151E" />
            <rect x="80" y="27.5" width="20" height="5.2" rx="2.2" fill="#14171F" stroke={gold} strokeWidth="1.1" />
            <line x1="83" y1="30" x2="88" y2="30" stroke="#F28489" strokeWidth="1.1" />
          </>
        );
      default:
        return (
          <>
            <path d="M61 66 C61 49, 74 43, 90 43 C106 43, 119 49, 119 66 Z" fill="#8C0C10" stroke={gold} strokeWidth="1.1" />
            <circle cx="90" cy="30" r="13.2" fill="#F0CAA8" />
            <path d="M76 27 C77 16, 84 14, 90 14 C96 14, 103 16, 104 27 Z" fill="#14171F" />
            <circle cx="85.5" cy="30.5" r="1.4" fill="#14171F" />
            <circle cx="94.5" cy="30.5" r="1.4" fill="#14171F" />
            <polygon points="90,48 92,53 97,53 93,56 94.5,61 90,58 85.5,61 87,56 83,53 88,53" fill={gold} />
          </>
        );
    }
  };

  const renderProp = () => {
    switch (agentId) {
      case 'ceo':
        return (
          <g>
            <rect x="19" y="72" width="18" height="7" rx="2" fill={gold} />
            <circle cx="152" cy="75" r="3.5" fill="#15803D" />
          </g>
        );
      case 'midasbuy':
        return (
          <g>
            <ellipse cx="25" cy="76" rx="6" ry="2.5" fill={gold} />
            <ellipse cx="25" cy="73" rx="6" ry="2.5" fill="#F0CF7A" />
          </g>
        );
      case 'pricing':
        return (
          <g>
            <rect x="20" y="69" width="9" height="9" rx="2" fill="#FFFFFF" />
            <path d="M29 71 C32 71, 32 76, 29 76" fill="none" stroke="#FFFFFF" strokeWidth="1.5" />
          </g>
        );
      case 'social':
        return (
          <g>
            <rect x="148" y="54" width="11" height="20" rx="2.2" fill="#0F131C" stroke={gold} strokeWidth="1.2" />
            <rect x="150.5" y="57" width="6" height="12" rx="1" fill="#B5141C" />
            <line x1="153.5" y1="74" x2="153.5" y2="79" stroke="#9CA6B8" strokeWidth="1.5" />
          </g>
        );
      case 'news_design':
        return (
          <g>
            <rect x="18" y="70" width="16" height="10" rx="2" fill="#0F131C" stroke={gold} strokeWidth="1.1" />
            <line x1="21" y1="77" x2="31" y2="72" stroke="#F28489" strokeWidth="1.6" strokeLinecap="round" />
          </g>
        );
      case 'expansion':
        return (
          <g>
            <rect x="145" y="70" width="16" height="9" rx="4" fill="#B5141C" stroke="#FFFFFF" strokeWidth="0.9" />
            <circle cx="150" cy="74.5" r="1.4" fill="#FFFFFF" />
            <circle cx="156" cy="74.5" r="1.4" fill={gold} />
          </g>
        );
      case 'qa':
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
          <circle
            cx="153"
            cy="75"
            r="3.2"
            fill={working ? gold : '#15803D'}
          />
        );
    }
  };

  return (
    <svg viewBox="0 0 180 108" className={`${sizeClass} select-none`} aria-hidden="true">
      <ellipse
        cx="90"
        cy="99"
        rx="68"
        ry="6.5"
        fill={highlighted ? 'rgba(0,0,0,0.22)' : 'rgba(20,23,31,0.09)'}
      />
      <rect
        x="70"
        y="24"
        width="40"
        height="34"
        rx="11"
        fill={highlighted ? 'rgba(255,255,255,0.16)' : '#252B3B'}
      />

      <motion.g
        animate={working ? { y: [0, -2, 0] } : { y: [0, -1, 0] }}
        style={{ originX: '90px', originY: '60px' }}
        transition={{ duration: working ? 0.9 : 2.8, repeat: Infinity, ease: 'easeInOut' }}
      >
        {renderCharacter()}
      </motion.g>

      <path
        d="M18 66 L162 66 L170 84 L10 84 Z"
        fill={highlighted ? 'rgba(255,255,255,0.18)' : '#232837'}
        stroke={highlighted ? 'rgba(255,255,255,0.32)' : 'rgba(255,255,255,0.1)'}
        strokeWidth="1.2"
      />
      <rect
        x="10"
        y="84"
        width="160"
        height="7"
        rx="2"
        fill={highlighted ? 'rgba(0,0,0,0.28)' : '#161A24'}
      />

      {/* Left Monitor */}
      <rect
        x="36"
        y="46"
        width="38"
        height="25"
        rx="4"
        fill="#141822"
        stroke={highlighted ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.18)'}
        strokeWidth="1.2"
      />
      <motion.rect
        x="40"
        y="51"
        width="18"
        height="3"
        rx="1.5"
        fill={screenGlow}
        animate={{ width: working ? [12, 24, 15] : [14, 20, 14] }}
        transition={{ duration: working ? 1.1 : 3, repeat: Infinity }}
      />
      <rect x="40" y="57" width="26" height="2.4" rx="1.2" fill="rgba(255,255,255,0.32)" />
      <rect x="40" y="62" width="20" height="2.4" rx="1.2" fill="rgba(255,255,255,0.22)" />
      <rect x="52" y="71" width="6" height="4" fill="#2A3142" />

      {/* Right Monitor */}
      <rect
        x="106"
        y="48"
        width="37"
        height="23"
        rx="4"
        fill="#141822"
        stroke={highlighted ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.18)'}
        strokeWidth="1.2"
      />
      <motion.rect
        x="112"
        y="59"
        width="4.5"
        height="7"
        rx="1"
        fill={screenGlow}
        animate={{ height: working ? [5, 10, 6] : [6, 9, 6], y: working ? [61, 56, 60] : [60, 57, 60] }}
        transition={{ duration: working ? 0.9 : 2.5, repeat: Infinity }}
      />
      <motion.rect
        x="120"
        y="55"
        width="4.5"
        height="11"
        rx="1"
        fill={gold}
        animate={{ height: working ? [11, 6, 12] : [9, 11, 9], y: working ? [55, 60, 54] : [57, 55, 57] }}
        transition={{ duration: working ? 1.0 : 2.8, repeat: Infinity }}
      />
      <motion.rect
        x="128"
        y="54"
        width="4.5"
        height="12"
        rx="1"
        fill={highlighted ? '#FFFFFF' : '#15803D'}
        animate={{ height: working ? [7, 11, 8] : [10, 8, 10], y: working ? [59, 55, 58] : [56, 58, 56] }}
        transition={{ duration: working ? 0.85 : 2.4, repeat: Infinity }}
      />
      <rect x="121" y="71" width="6" height="4" fill="#2A3142" />

      {/* Keyboard + Typing Hands */}
      <rect
        x="77"
        y="73"
        width="26"
        height="5"
        rx="2"
        fill={highlighted ? 'rgba(255,255,255,0.35)' : '#2F374A'}
      />
      <motion.circle
        cx="84"
        cy="74"
        r="2.6"
        fill="#F2D1B3"
        animate={{ y: working ? [0, -2, 0] : [0, -0.8, 0] }}
        transition={{ duration: working ? 0.45 : 1.6, repeat: Infinity }}
      />
      <motion.circle
        cx="96"
        cy="74"
        r="2.6"
        fill="#F2D1B3"
        animate={{ y: working ? [-2, 0, -2] : [-0.8, 0, -0.8] }}
        transition={{ duration: working ? 0.45 : 1.6, repeat: Infinity }}
      />

      {renderProp()}
    </svg>
  );
}

export function AdminAiOfficeCanvas({
  ceoStation,
  stations,
  handoffs,
  loadingCloud = false,
  onRefresh,
  onOpenAgent,
  onOpenHireModal,
}: AdminAiOfficeCanvasProps) {
  const commercialWing = stations.filter((s) => s.wing === 'commercial');
  const operationsWing = stations.filter((s) => s.wing === 'operations');

  const renderDeskCard = (station: OfficeDeskStation, idx: number) => {
    const Icon = getRoleIcon(station.id);
    const working = station.status === 'working';

    return (
      <motion.button
        key={station.id}
        type="button"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, delay: idx * 0.03 }}
        whileHover={{ y: -2 }}
        onClick={() => onOpenAgent(station.id)}
        data-testid={`office-desk-${station.id}`}
        className="tap-press group flex w-full flex-col justify-between overflow-hidden rounded-[18px] border border-[#14171F]/10 bg-[#F7F8FA] p-4 text-right text-[#14171F] transition-colors hover:border-[#B5141C]/40 hover:shadow-sm dark:border-white/10 dark:bg-[#1A1F2B] dark:text-[#F2F4F8] dark:hover:border-[#B5141C]/45"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#14171F]/8 bg-white text-[#14171F] transition-colors group-hover:border-[#B5141C]/25 group-hover:text-[#B5141C] dark:border-white/10 dark:bg-[#141822] dark:text-[#F2F4F8]">
              <Icon className="h-4 w-4" strokeWidth={2} />
            </span>
            <div className="min-w-0">
              <p className="font-display truncate text-xs font-black">{station.roleTitleAr}</p>
              <p className="truncate text-[10.5px] font-semibold text-[#6C7689] dark:text-[#848FA3]">
                {station.departmentAr}
              </p>
            </div>
          </div>

          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-extrabold ${
              station.status === 'alert'
                ? 'bg-[#B5141C]/12 text-[#B5141C] dark:bg-[#B5141C]/25 dark:text-[#F28489]'
                : working
                  ? 'bg-[#9A6E1B]/12 text-[#9A6E1B] dark:bg-[#DFB962]/15 dark:text-[#DFB962]'
                  : 'bg-[#15803D]/10 text-[#15803D] dark:bg-[#15803D]/22 dark:text-[#86EFAC]'
            }`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
            <span>{station.status === 'alert' ? 'تنبيه' : 'نشط'}</span>
          </span>
        </div>

        <div className="mt-2.5 rounded-xl border border-[#14171F]/6 bg-white px-3 py-2 text-[11px] font-semibold leading-relaxed text-[#475061] dark:border-white/[0.06] dark:bg-[#141822] dark:text-[#B4BCCB]">
          {station.liveBubbleAr}
        </div>

        <div className="my-2 rounded-xl border border-[#14171F]/6 bg-white py-1 dark:border-white/[0.06] dark:bg-[#141822]">
          <UniqueAgentAvatarSvg agentId={station.id} working={working} />
        </div>

        <div className="flex items-center justify-between border-t border-[#14171F]/8 pt-2.5 text-[10.5px] font-bold text-[#6C7689] dark:border-white/10 dark:text-[#848FA3]">
          <span className="truncate">{station.kpiAr}</span>
          <span className="shrink-0 font-extrabold text-[#B5141C]">
            {station.openTasksCount > 0 ? `${station.openTasksCount} مهام ←` : 'دخول ←'}
          </span>
        </div>
      </motion.button>
    );
  };

  return (
    <div className="rounded-[20px] border border-[#14171F]/10 bg-white p-4 shadow-2xs sm:p-5 dark:border-white/10 dark:bg-[#141822]">
      <div className="space-y-6">
        {/* TOP ROW: CEO TITLE ON TOP + COMPACT REFRESH BUTTON BESIDE IT */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#14171F]/8 pb-3 dark:border-white/10">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F4F6F9] text-[#B5141C] dark:bg-[#1B202D]">
                <Crown className="h-4 w-4" strokeWidth={2.1} />
              </span>
              <div>
                <h2 className="font-display text-sm font-black text-[#14171F] dark:text-[#F2F4F8]">
                  {ceoStation.roleTitleAr}
                </h2>
                <p className="text-[11px] font-semibold text-[#6C7689] dark:text-[#848FA3]">
                  اضغط على المدير التنفيذي لفتح الإحصائيات والتقارير، أو اختر أي موظف بالأسفل
                </p>
              </div>
            </div>

            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                disabled={loadingCloud}
                className="tap-press inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#14171F]/10 bg-[#F7F8FA] px-3.5 text-xs font-bold text-[#475061] transition hover:border-[#14171F]/20 hover:text-[#14171F] dark:border-white/10 dark:bg-[#1B202D] dark:text-[#B4BCCB] dark:hover:text-white"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingCloud ? 'animate-spin' : ''}`} />
                <span>تحديث</span>
              </button>
            )}
          </div>

          {/* CENTERED CEO CARD (Clean Light/Dark Adaptive — Zero Dark Block in Light Mode) */}
          <div className="mx-auto max-w-3xl">
            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              onClick={() => onOpenAgent('ceo')}
              data-testid="office-desk-ceo"
              className="tap-press group flex w-full flex-col items-center gap-4 rounded-[20px] border border-[#14171F]/10 bg-[#F7F8FA] p-4 text-right text-[#14171F] transition-colors hover:border-[#B5141C]/45 hover:shadow-sm sm:flex-row sm:p-5 dark:border-white/10 dark:bg-[#1A1F2B] dark:text-[#F2F4F8]"
            >
              <div className="w-36 shrink-0 rounded-2xl border border-[#14171F]/8 bg-white p-1.5 dark:border-white/10 dark:bg-[#141822]">
                <UniqueAgentAvatarSvg agentId="ceo" sizeClass="h-[88px] w-full" />
              </div>

              <div className="min-w-0 flex-1 space-y-2 text-center sm:text-right">
                <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-between">
                  <div className="flex items-center gap-2">
                    <Crown className="h-4 w-4 text-[#B5141C]" />
                    <span className="font-display text-sm font-black">{ceoStation.roleTitleAr}</span>
                  </div>
                  <span className="rounded-md bg-[#B5141C]/10 px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#B5141C] dark:bg-[#B5141C]/20 dark:text-[#F28489]">
                    المشرف العام والإحصائيات
                  </span>
                </div>

                <p className="text-xs font-medium leading-relaxed text-[#475061] dark:text-[#B4BCCB]">
                  {ceoStation.liveBubbleAr}
                </p>

                <div className="flex flex-wrap items-center justify-center gap-3 border-t border-[#14171F]/8 pt-2.5 text-[11px] font-extrabold sm:justify-between dark:border-white/10">
                  <span className="text-[#6C7689] dark:text-[#848FA3]">{ceoStation.kpiAr}</span>
                  <span className="text-[#B5141C]">فتح لوحة المدير التنفيذي والإحصائيات ←</span>
                </div>
              </div>
            </motion.button>

            <div className="flex justify-center pt-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#14171F]/10 bg-[#F7F8FA] px-3 py-1 text-[10.5px] font-bold text-[#5A6476] dark:border-white/10 dark:bg-[#1A1F2B] dark:text-[#94A0B4]">
                <ArrowDown className="h-3 w-3 text-[#B5141C]" />
                <span>الأقسام والموظفون بالترتيب</span>
              </span>
            </div>
          </div>
        </div>

        {/* SECTION 1: COMMERCIAL, PRICING, MARKETING & DESIGN WING (Centered & Symmetrical) */}
        <section className="space-y-3">
          <div className="text-center">
            <h3 className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
              جناح السوق والربحية والمحتوى والجرافيك
            </h3>
            <p className="mt-0.5 text-[11px] font-medium text-[#6C7689] dark:text-[#848FA3]">
              اختر أي موظف لفتح صفحته وبياناته المستقلة
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {commercialWing.map((station, idx) => renderDeskCard(station, idx))}
          </div>
        </section>

        {/* SECTION 2: BALANCED COLLABORATION BRIDGE */}
        <section className="rounded-[18px] border border-[#14171F]/10 bg-[#F7F8FA] p-4 dark:border-white/10 dark:bg-[#1A1F2B]">
          <div className="mb-3 flex flex-col items-center justify-center gap-1 text-center">
            <div className="inline-flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#B5141C]/10 text-[#B5141C]">
                <ArrowLeftRight className="h-3.5 w-3.5" />
              </span>
              <span className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                التنسيق المباشر بين الأقسام
              </span>
            </div>
            <p className="text-[10.5px] font-medium text-[#6C7689] dark:text-[#848FA3]">
              تبادل فوري لبيانات الأسعار والعروض والأمان
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {handoffs.map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => onOpenAgent(h.toAgentId)}
                className="tap-press rounded-xl border border-[#14171F]/8 bg-white p-3 text-right transition-colors hover:border-[#B5141C]/40 dark:border-white/10 dark:bg-[#141822]"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold">
                  <span className="truncate text-[#B5141C] dark:text-[#F28489]">{h.fromNameAr}</span>
                  <ArrowLeftRight className="h-3 w-3 shrink-0 text-[#6C7689]" />
                  <span className="truncate text-[#14171F] dark:text-[#F2F4F8]">{h.toNameAr}</span>
                </div>
                <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-[#5A6476] dark:text-[#A4AEBF]">
                  {h.messageAr}
                </p>
              </button>
            ))}
          </div>
        </section>

        {/* SECTION 3: OPERATIONS, EXPANSION, SEO & SECURITY WING (Centered & Symmetrical) */}
        <section className="space-y-3">
          <div className="text-center">
            <h3 className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
              جناح العمليات والتوسع والـ SEO والأمان
            </h3>
            <p className="mt-0.5 text-[11px] font-medium text-[#6C7689] dark:text-[#848FA3]">
              مراجعة الطلبات، تصدر البحث، الجودة والأمان، وتوسع الألعاب
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {operationsWing.map((station, idx) => renderDeskCard(station, idx))}
          </div>
        </section>

        {/* SECTION 4: DEDICATED CENTERED BOTTOM CARD — ADD NEW AGENT / GAME / SUBSCRIPTION */}
        <section className="border-t border-[#14171F]/8 pt-5 dark:border-white/10">
          <button
            type="button"
            onClick={onOpenHireModal}
            className="tap-press flex w-full flex-col items-center justify-center gap-2 rounded-[18px] border border-dashed border-[#14171F]/20 bg-[#F7F8FA] px-5 py-5 text-center transition-all hover:border-[#B5141C]/50 hover:bg-[#B5141C]/[0.03] dark:border-white/15 dark:bg-[#1A1F2B] dark:hover:border-[#B5141C]/50"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#B5141C]/20 bg-white text-[#B5141C] dark:bg-[#141822]">
              <Plus className="h-5 w-5" />
            </span>
            <p className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
              إضافة موظف أو لعبة أو اشتراك جديد
            </p>
            <p className="text-[11px] font-medium text-[#6C7689] dark:text-[#848FA3]">
              ببجي العالمية والكورية · Free Fire · Valorant · بطاقات PSN · اشتراكات رقمية
            </p>
          </button>
        </section>
      </div>
    </div>
  );
}
