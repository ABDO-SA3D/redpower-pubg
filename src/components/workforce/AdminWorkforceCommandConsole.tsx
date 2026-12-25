import { useState } from 'react';
import {
  ArrowLeft,
  RefreshCw,
  Send,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import {
  WORKFORCE_AGENT_PROFILES,
  type CommandRoutingOutcome,
  type WorkforceAgentId,
} from '../../../shared/workforce/index';

interface AdminWorkforceCommandConsoleProps {
  busy: boolean;
  lastOutcome: Omit<CommandRoutingOutcome, 'state'> | null;
  onSubmitCommand: (command: string) => void;
  onOpenAgent: (agentId: WorkforceAgentId) => void;
}

const QUICK_COMMANDS = [
  'أطلق حملة كاملة على 660 UC',
  'افحص الطلبات المتأخرة SLA وطمئن العملاء',
  'احسب ربح 660 UC بسعر 535 جنيه',
  'اعمل خطة اليوم 22 مهمة',
  'صمم بوستر لباقة 1800 UC',
  'اكتب سكريبت ريلز مقارنة سعر 660 UC',
  'افحص الأمان وتكرار الإيصالات',
  'ما أرخص مصدر شراء اليوم؟',
] as const;

export function AdminWorkforceCommandConsole({
  busy,
  lastOutcome,
  onSubmitCommand,
  onOpenAgent,
}: AdminWorkforceCommandConsoleProps) {
  const [input, setInput] = useState('');

  const handleRun = (text?: string) => {
    const clean = (text ?? input).trim();
    if (!clean || busy) return;
    onSubmitCommand(clean);
    if (!text) setInput('');
  };

  return (
    <div
      data-testid="workforce-command-console"
      className="rounded-[22px] border border-[#14171F]/10 bg-white/85 p-4 shadow-2xs backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/85"
    >
      <div className="flex items-center gap-2">
        <Terminal className="h-4 w-4 text-[#B5141C]" />
        <div>
          <h3 className="font-display text-xs font-black text-[#14171F] sm:text-sm dark:text-[#F2F4F8]">
            وحدة الأوامر التنفيذية الموحّدة (توجيه تلقائي للوكيل الأنسب من الـ 9)
          </h3>
          <p className="text-[10.5px] text-[#5A6476] dark:text-[#94A0B4]">
            اكتب أي توجيه بالعربي أو الإنجليزي ليوجّهه منسق العمليات فوراً للقسم والمهارة المناسبة وينفّذه بالأرقام الحقيقية.
          </p>
        </div>
      </div>

      {/* Input Row */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleRun();
        }}
        className="mt-3 flex flex-col gap-2 sm:flex-row"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="مثال: احسب ربح 660 UC بسعر 540 جنيه، أو أطلق حملة كاملة، أو افحص الطلبات المتأخرة..."
          className="min-h-[40px] flex-1 rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3.5 text-xs font-semibold outline-none focus:border-[#B5141C]/50 dark:border-white/12 dark:bg-[#0E1118]"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="tap-press btn-crimson-gradient inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-extrabold text-white disabled:opacity-50"
        >
          {busy ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
          <span>تنفيذ الأمر</span>
        </button>
      </form>

      {/* One-Tap Quick Command Chips */}
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        {QUICK_COMMANDS.map((cmd) => (
          <button
            key={cmd}
            type="button"
            disabled={busy}
            onClick={() => handleRun(cmd)}
            className="tap-press rounded-xl border border-[#14171F]/10 bg-[#F7F8FA] px-2.5 py-1 text-[10.5px] font-bold text-[#374151] transition hover:border-[#B5141C]/40 hover:text-[#B5141C] dark:border-white/10 dark:bg-[#1B202D] dark:text-[#C4CCDA]"
          >
            {cmd}
          </button>
        ))}
      </div>

      {/* Structured Execution Response Card */}
      {lastOutcome && (
        <div className="mt-3 rounded-2xl border border-[#15803D]/25 bg-[#F7F8FA]/95 p-3.5 dark:border-[#86EFAC]/25 dark:bg-[#0E1118]/95">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-md bg-[#15803D]/12 px-2 py-0.5 text-[10px] font-extrabold text-[#15803D] dark:text-[#86EFAC]">
                <ShieldCheck className="h-3 w-3" />
                <span>{WORKFORCE_AGENT_PROFILES[lastOutcome.routedAgentId].shortTitleAr}</span>
              </span>
              <span className="text-[10.5px] font-bold text-[#6C7689]">
                {lastOutcome.matchedIntentAr}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onOpenAgent(lastOutcome.routedAgentId)}
              className="tap-press inline-flex items-center gap-1 text-[11px] font-extrabold text-[#B5141C] hover:underline dark:text-[#F28489]"
            >
              <span>فتح مكتب القسم</span>
              <ArrowLeft className="h-3 w-3" />
            </button>
          </div>
          <p className="font-display mt-2 text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
            {lastOutcome.headlineAr}
          </p>
          <p className="mt-0.5 text-[11.5px] leading-relaxed text-[#5A6476] dark:text-[#A4AEBF]">
            {lastOutcome.summaryAr}
          </p>
        </div>
      )}
    </div>
  );
}
