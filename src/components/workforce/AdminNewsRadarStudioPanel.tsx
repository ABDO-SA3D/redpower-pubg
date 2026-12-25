import { useState } from 'react';
import {
  BellRing,
  ExternalLink,
  Flame,
  Newspaper,
  Send,
} from 'lucide-react';
import type { SharedWorkspaceState } from '../../../shared/workforce/index';

interface AdminNewsRadarStudioPanelProps {
  state: SharedWorkspaceState;
  busyKey: string | null;
  onBroadcastBreakingNews: (title: string, urgency: number) => void;
}

const OFFICIAL_SOURCES = [
  {
    nameAr: 'Midasbuy Egypt الرسمي (أسعار الشدات)',
    url: 'https://www.midasbuy.com/midasbuy/eg/buy/pubgm',
    hintAr: 'المصدر المرجعي للتكلفة والخصومات والبونص',
  },
  {
    nameAr: 'أخبار ببجي موبايل الرسمية (Royale Pass & Events)',
    url: 'https://www.pubgmobile.com/en-US/news.shtml',
    hintAr: 'مواعيد السيزون الجديد والبدلات الميثيك',
  },
  {
    nameAr: 'ببجي موبايل الشرق الأوسط (فيسبوك)',
    url: 'https://www.facebook.com/PUBGMOBILE.MENA.OFFICIAL',
    hintAr: 'أقوى تريندات اللاعبين في مصر والخليج',
  },
];

export function AdminNewsRadarStudioPanel({
  state,
  busyKey,
  onBroadcastBreakingNews,
}: AdminNewsRadarStudioPanelProps) {
  const [titleDraft, setTitleDraft] = useState('');
  const [urgencyDraft, setUrgencyDraft] = useState(9);

  const handleBroadcast = () => {
    const clean = titleDraft.trim();
    if (!clean) return;
    onBroadcastBreakingNews(clean, urgencyDraft);
    setTitleDraft('');
  };

  return (
    <div data-testid="news-radar-studio-panel" className="mx-auto max-w-5xl space-y-4">
      {/* Breaking Event Trigger Broadcaster */}
      <div className="rounded-[24px] border border-[#14171F]/10 bg-white/95 p-4 shadow-xs backdrop-blur-md sm:p-5 dark:border-white/10 dark:bg-[#141822]/92">
        <div className="flex flex-col items-center gap-1 text-center">
          <div className="flex items-center justify-center gap-2">
            <BellRing className="h-4.5 w-4.5 text-[#990F17]" />
            <h3 className="font-display text-sm font-black text-[#0F172A] dark:text-[#F2F4F8]">
              بث حدث سوقي / خبر عاجل لكل الوكلاء (Event Trigger)
            </h3>
          </div>
          <p className="text-[11px] text-[#5B6478] dark:text-[#94A0B4]">
            أي خبر أو عرض تضيفه هنا يُبث فوراً للـ CEO والتسعير والجرافيك والسوشيال لتجهيز رد فوري.
          </p>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-12">
          <input
            type="text"
            value={titleDraft}
            onChange={(e) => setTitleDraft(e.target.value)}
            placeholder="مثال: نزول بدلة X-Suit الجديدة + خصم 10% على Midasbuy مصر..."
            className="min-h-[38px] rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-xs font-semibold sm:col-span-8 dark:border-white/12 dark:bg-[#1B202D]"
          />
          <select
            value={urgencyDraft}
            onChange={(e) => setUrgencyDraft(Number(e.target.value))}
            className="min-h-[38px] rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-2.5 text-xs font-bold sm:col-span-2 dark:border-white/12 dark:bg-[#1B202D]"
          >
            <option value={10}>أهمية 10/10</option>
            <option value={9}>أهمية 9/10</option>
            <option value={8}>أهمية 8/10</option>
            <option value={7}>أهمية 7/10</option>
          </select>
          <button
            type="button"
            disabled={busyKey !== null || !titleDraft.trim()}
            onClick={handleBroadcast}
            className="tap-press btn-crimson-gradient inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-extrabold text-white disabled:opacity-50 sm:col-span-2"
          >
            <Send className="h-3.5 w-3.5" />
            <span>بث للكل</span>
          </button>
        </div>
      </div>

      {/* Live Market Intelligence Feed + Official Watchlist */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-[22px] border border-[#14171F]/10 bg-white/85 p-4 backdrop-blur-md lg:col-span-7 dark:border-white/10 dark:bg-[#141822]/85">
          <div className="flex items-center gap-2">
            <Flame className="h-4 w-4 text-[#9A6E1B] dark:text-[#DFB962]" />
            <h4 className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
              تغذية الاستخبارات السوقية الحية ({state.marketIntel.length})
            </h4>
          </div>
          <div className="mt-3 space-y-2.5">
            {state.marketIntel.slice(0, 8).map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-[#14171F]/8 bg-[#F7F8FA] p-3 dark:border-white/10 dark:bg-[#1B202D]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10px] font-extrabold text-[#B5141C] dark:text-[#F28489]">
                    {item.sourceAr}
                  </span>
                  <span className="font-mono-num rounded-md bg-[#9A6E1B]/12 px-1.5 py-0.5 text-[10px] font-black text-[#9A6E1B] dark:text-[#DFB962]">
                    أهمية {item.urgencyScore}/10
                  </span>
                </div>
                <p className="font-display mt-1 text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                  {item.titleAr}
                </p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-[#5A6476] dark:text-[#A4AEBF]">
                  {item.detailAr}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[22px] border border-[#14171F]/10 bg-white/85 p-4 backdrop-blur-md lg:col-span-5 dark:border-white/10 dark:bg-[#141822]/85">
          <div className="flex items-center gap-2">
            <Newspaper className="h-4 w-4 text-[#0369A1] dark:text-[#7DD3FC]" />
            <h4 className="font-display text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
              مصادر الرصد الرسمية المعتمدة
            </h4>
          </div>
          <div className="mt-3 space-y-2">
            {OFFICIAL_SOURCES.map((src) => (
              <a
                key={src.url}
                href={src.url}
                target="_blank"
                rel="noreferrer"
                className="tap-press flex items-center justify-between gap-2 rounded-2xl border border-[#14171F]/8 bg-[#F7F8FA] p-3 transition hover:border-[#B5141C]/45 dark:border-white/10 dark:bg-[#1B202D]"
              >
                <div className="min-w-0">
                  <p className="font-display truncate text-xs font-black text-[#14171F] dark:text-[#F2F4F8]">
                    {src.nameAr}
                  </p>
                  <p className="mt-0.5 text-[10.5px] text-[#5A6476] dark:text-[#94A0B4]">
                    {src.hintAr}
                  </p>
                </div>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#B5141C]" />
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
