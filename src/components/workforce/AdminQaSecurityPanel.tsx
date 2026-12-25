import { useMemo } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import {
  PricingEngine,
  type LiveStoreContextSnapshot,
  type PricingEngineConfig,
} from '../../../shared/workforce/index';
import type { GitHubWorkflowRunInfo } from '../../services/aiAgentsService';
import type { StoreOrder } from '../../utils/storeData';

interface AdminQaSecurityPanelProps {
  orders: readonly StoreOrder[];
  liveContext: LiveStoreContextSnapshot;
  pricingConfig: PricingEngineConfig;
  githubRuns: readonly GitHubWorkflowRunInfo[];
  onJumpToOrder: (order: StoreOrder) => void;
  onFixAllPrices: () => void;
}

export function AdminQaSecurityPanel({
  orders,
  liveContext,
  pricingConfig,
  githubRuns,
  onJumpToOrder,
  onFixAllPrices,
}: AdminQaSecurityPanelProps) {
  const matrix = useMemo(
    () => PricingEngine.buildMatrix(liveContext.midasbuyTiers, pricingConfig),
    [liveContext.midasbuyTiers, pricingConfig],
  );

  const losingRows = matrix.filter((r) => r.netProfitInstapayEgp <= 0 || r.netProfitWalletEgp < 0);
  const thinRows = matrix.filter((r) => r.isLossAlert && !losingRows.includes(r));

  const fraudFindings = useMemo(() => {
    const refMap = new Map<string, StoreOrder[]>();
    const items: Array<{ order: StoreOrder; reasonAr: string; severity: 'high' | 'medium' }> = [];

    for (const o of orders) {
      const ref = (o.transferRef || '').trim().toLowerCase();
      if (ref) {
        const list = refMap.get(ref) ?? [];
        list.push(o);
        refMap.set(ref, list);
      } else if (o.status !== 'rejected') {
        items.push({ order: o, reasonAr: 'طلب بدون رقم مرجع تحويل (transferRef فارغ)', severity: 'medium' });
      }
      if (!/^\d{8,12}$/.test((o.playerId || '').replace(/\D/g, ''))) {
        items.push({
          order: o,
          reasonAr: `معرف لاعب غير قياسي (${o.playerId}) — راجع الـ ID قبل الشحن`,
          severity: 'high',
        });
      }
    }

    for (const [ref, list] of refMap.entries()) {
      if (list.length > 1) {
        for (const o of list) {
          items.push({
            order: o,
            reasonAr: `مرجع تحويل مكرر «${ref}» في ${list.length} طلبات! تحقق من الإيصال قبل الشحن`,
            severity: 'high',
          });
        }
      }
    }
    return items;
  }, [orders]);

  const score = Math.max(
    40,
    100 - losingRows.length * 15 - thinRows.length * 4 - fraudFindings.filter((f) => f.severity === 'high').length * 10,
  );

  return (
    <div data-testid="qa-security-studio-panel" className="space-y-4">
      {/* Top Security & Math Integrity Scorecard */}
      <div className="rounded-[22px] border border-[#14171F]/10 bg-white/85 p-4 backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/85">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#15803D]/12 text-[#15803D] dark:text-[#86EFAC]">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <h3 className="font-display text-sm font-black text-[#14171F] dark:text-[#F2F4F8]">
                مركز فحص الجودة والأسعار ومكافحة الاحتيال (QA & Security)
              </h3>
              <p className="text-[11px] text-[#5A6476] dark:text-[#94A0B4]">
                تقييم السلامة اللحظي: <strong className="font-mono-num text-[#15803D] dark:text-[#86EFAC]">{score}/100</strong> · فحص {matrix.length} باقات و{orders.length} طلب
              </p>
            </div>
          </div>

          {(losingRows.length > 0 || thinRows.length > 0) && (
            <button
              type="button"
              onClick={onFixAllPrices}
              className="tap-press btn-crimson-gradient rounded-xl px-3.5 py-2 text-xs font-extrabold text-white"
            >
              إصلاح الهوامش الضعيفة الآن ({losingRows.length + thinRows.length})
            </button>
          )}
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="rounded-2xl bg-[#F4F6F9] p-3 text-center dark:bg-[#0E1118]">
            <span className="block text-[10px] font-bold text-[#6C7689]">باقات بخسارة مباشرة</span>
            <span
              className={`font-mono-num text-lg font-black ${
                losingRows.length > 0 ? 'text-[#B5141C]' : 'text-[#15803D] dark:text-[#86EFAC]'
              }`}
            >
              {losingRows.length}
            </span>
          </div>
          <div className="rounded-2xl bg-[#F4F6F9] p-3 text-center dark:bg-[#0E1118]">
            <span className="block text-[10px] font-bold text-[#6C7689]">إشارات احتيال / مراجع مكررة</span>
            <span
              className={`font-mono-num text-lg font-black ${
                fraudFindings.length > 0 ? 'text-[#B5141C]' : 'text-[#15803D] dark:text-[#86EFAC]'
              }`}
            >
              {fraudFindings.length}
            </span>
          </div>
          <div className="rounded-2xl bg-[#F4F6F9] p-3 text-center dark:bg-[#0E1118]">
            <span className="block text-[10px] font-bold text-[#6C7689]">حماية RBAC والأسرار</span>
            <span className="inline-flex items-center gap-1 text-xs font-black text-[#15803D] dark:text-[#86EFAC]">
              <Lock className="h-3.5 w-3.5" />
              Admin Only (0 أسرار بالمتصفح)
            </span>
          </div>
        </div>
      </div>

      {/* Fraud & Duplicate Receipt Live Scanner */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-[22px] border border-[#14171F]/10 bg-white/85 p-4 backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/85">
          <h4 className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
            كاشف الاحتيال وتكرار مراجع التحويل ({fraudFindings.length})
          </h4>
          {fraudFindings.length === 0 ? (
            <div className="mt-3 flex items-center gap-2 rounded-2xl bg-[#15803D]/[0.08] p-3 text-xs font-bold text-[#15803D] dark:text-[#86EFAC]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>لا توجد مراجع تحويل مكررة أو معرفات مريبة في الطلبات الحالية.</span>
            </div>
          ) : (
            <div className="mt-3 space-y-2">
              {fraudFindings.slice(0, 6).map((f, idx) => (
                <div
                  key={`${f.order.orderNumber}-${idx}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#B5141C]/25 bg-[#B5141C]/[0.05] p-3"
                >
                  <div className="min-w-0">
                    <p className="inline-flex items-center gap-1 text-xs font-black text-[#B5141C] dark:text-[#F28489]">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      <span>#{f.order.orderNumber}</span>
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#374151] dark:text-[#D5DCE8]">
                      {f.reasonAr}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onJumpToOrder(f.order)}
                    className="tap-press rounded-xl border border-[#14171F]/12 bg-white px-2.5 py-1 text-[11px] font-extrabold dark:border-white/12 dark:bg-[#141822]"
                  >
                    فحص الطلب
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Cloud CI / GitHub Actions Verification Feed */}
        <div className="rounded-[22px] border border-[#14171F]/10 bg-white/85 p-4 backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/85">
          <h4 className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
            سجل الفحص السحابي والنشر التلقائي (GitHub Actions)
          </h4>
          {githubRuns.length === 0 ? (
            <p className="mt-3 text-xs text-[#6C7689]">اضغط «تحديث» بالأعلى لجلب أحدث تشغيلات GitHub Actions.</p>
          ) : (
            <div className="mt-3 space-y-2">
              {githubRuns.slice(0, 5).map((run) => (
                <a
                  key={run.id}
                  href={run.htmlUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="tap-press flex items-center justify-between gap-2 rounded-2xl bg-[#F7F8FA] px-3 py-2.5 transition hover:border-[#B5141C]/40 dark:bg-[#1B202D]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                      {run.name}
                    </p>
                    <p className="font-mono-num text-[10px] text-[#6C7689]">
                      #{run.headShaShort} · {run.conclusion || run.status}
                    </p>
                  </div>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#B5141C]" />
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
