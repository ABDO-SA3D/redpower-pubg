import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { createPortal } from 'react-dom';
import { MotionConfig } from 'motion/react';
import {
  Download,
  Monitor,
  Moon,
  Plus,
  RotateCcw,
  Save,
  Smartphone,
  Sun,
  Trash2,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import { HeroSection } from './HeroSection';
import { AnnouncementBar } from './AnnouncementBar';
import { HowItWorksSection } from './HowItWorksSection';
import { PaymentLogosStrip } from './PaymentLogosStrip';
import { SiteHeader } from './SiteHeader';
import { StoreFooter } from './StoreFooter';
import {
  DEFAULT_SITE_CONTENT,
  PUBG_OFFICIAL_BATTLEGROUNDS_ASSET,
  PUBG_OFFICIAL_PHARAOH_ASSET,
  PUBG_OFFICIAL_SUBZERO_ASSET,
  loadSiteContentConfigFromDefaults,
  type HeroCharacterItem,
  type SiteContentConfig,
} from '../utils/storeData';

type StudioTab = 'copy' | 'characters' | 'slots';
type PreviewDevice = 'desktop' | 'mobile';

async function fileToSafeDataUrl(file: File, maxDim = 900): Promise<string | null> {
  if (!file.type.startsWith('image/')) return null;
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onerror = () => resolve(null);
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(null);
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const isPng = file.type === 'image/png' || file.type === 'image/webp';
        let out = isPng ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.82);
        if (out.length > 520000) {
          out = canvas.toDataURL('image/jpeg', 0.72);
        }
        resolve(out.length <= 540000 ? out : null);
      };
      img.src = String(reader.result ?? '');
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Clones parent document stylesheets (<link rel="stylesheet"> & <style>) into the srcDoc
 * preview iframe so Tailwind v4 styles & Google Fonts render identically inside the isolated
 * Mobile (390px) and Desktop (1280px) viewport without ever being blocked by X-Frame-Options.
 */
function syncParentStylesIntoIframe(iframeDoc: Document): void {
  const head = iframeDoc.head;
  if (!head) return;

  // Remove previously cloned nodes before syncing fresh ones (supports Vite dev HMR too)
  head.querySelectorAll('[data-rp-studio-style="1"]').forEach((node) => node.remove());

  const parentNodes = document.head.querySelectorAll('link[rel="stylesheet"], style');
  parentNodes.forEach((node) => {
    if (node.tagName === 'LINK') {
      const linkEl = node as HTMLLinkElement;
      if (!linkEl.href) return;
      const clone = iframeDoc.createElement('link');
      clone.rel = 'stylesheet';
      clone.href = linkEl.href;
      clone.setAttribute('data-rp-studio-style', '1');
      head.appendChild(clone);
    } else if (node.tagName === 'STYLE') {
      const clone = iframeDoc.createElement('style');
      clone.textContent = node.textContent;
      clone.setAttribute('data-rp-studio-style', '1');
      head.appendChild(clone);
    }
  });
}

const SITE_IMAGE_SLOTS: ReadonlyArray<{
  key: keyof SiteContentConfig['siteImages'];
  titleAr: string;
  descAr: string;
}> = [
  { key: 'heroBackdrop', titleAr: 'خلفية الهيرو الرئيسية', descAr: 'الصورة الخلفية الهادئة خلف الواجهة' },
  { key: 'globalGameCard', titleAr: 'كارت ببجي العالمية', descAr: 'يظهر في خطوة اختيار نسخة اللعبة' },
  { key: 'krGameCard', titleAr: 'كارت ببجي الكورية', descAr: 'يظهر في خطوة اختيار نسخة اللعبة' },
  { key: 'step1Visual', titleAr: 'صورة خطوة تأكيد الـ ID', descAr: 'تظهر في كارت الخطوة الأولى' },
  { key: 'gameIcon', titleAr: 'أيقونة ببجي المصغّرة', descAr: 'تظهر بجانب اسم اللاعب والإيصال' },
];

interface AdminWebStudioProps {
  siteContent: SiteContentConfig;
  whatsappNumber?: string;
  defaultDarkPreview?: boolean;
  onSaveSiteContent: (next: SiteContentConfig) => void;
}

export function AdminWebStudio({
  siteContent,
  whatsappNumber = '',
  defaultDarkPreview = false,
  onSaveSiteContent,
}: AdminWebStudioProps) {
  const [studioTab, setStudioTab] = useState<StudioTab>('copy');
  const [device, setDevice] = useState<PreviewDevice>('desktop');
  const [previewDark, setPreviewDark] = useState<boolean>(defaultDarkPreview);

  useEffect(() => {
    setPreviewDark(defaultDarkPreview);
  }, [defaultDarkPreview]);

  const [draft, setDraft] = useState<SiteContentConfig>(() => ({
    ...siteContent,
    marqueeItems: [...siteContent.marqueeItems],
    heroCharacters: siteContent.heroCharacters.map((c) => ({ ...c })),
    siteImages: { ...siteContent.siteImages },
  }));
  const [newMarqueeDraft, setNewMarqueeDraft] = useState('');
  const [newCharLabel, setNewCharLabel] = useState('');
  const [newCharUrl, setNewCharUrl] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  // Bulletproof srcDoc + React Portal iframe (immune to X-Frame-Options: DENY & triggers real Mobile/Desktop media queries)
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [portalRoot, setPortalRoot] = useState<HTMLElement | null>(null);
  const [stageSize, setStageSize] = useState<{ w: number; h: number }>({ w: 680, h: 500 });

  const iframeSrcDoc = useMemo(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const baseTag = origin ? `<base href="${origin}/" />` : '';
    return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" />${baseTag}<style id="rp-studio-base">html,body{margin:0;padding:0;overflow-x:hidden;scroll-behavior:smooth;}::-webkit-scrollbar{width:5px;height:5px;}::-webkit-scrollbar-track{background:transparent;}::-webkit-scrollbar-thumb{background:rgba(120,130,150,0.34);border-radius:999px;}</style></head><body><div id="rp-studio-portal-root"></div></body></html>`;
  }, []);

  const mountIframePortal = useCallback(() => {
    const doc = iframeRef.current?.contentDocument;
    if (!doc) return;
    const root = doc.getElementById('rp-studio-portal-root');
    if (!root) return;
    syncParentStylesIntoIframe(doc);
    doc.documentElement.setAttribute('lang', 'ar');
    doc.documentElement.setAttribute('dir', 'rtl');
    doc.documentElement.classList.toggle('dark', previewDark);
    setPortalRoot(root);
  }, [previewDark]);

  // Measure preview stage accurately across resizes without triggering forced reflows
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver((entries) => {
        const rect = entries[0]?.contentRect;
        if (!rect) return;
        setStageSize({
          w: Math.max(260, Math.floor(rect.width) - 24),
          h: Math.max(360, Math.floor(rect.height) - 24),
        });
      });
      ro.observe(el);
      return () => ro.disconnect();
    }
    const rafId = window.requestAnimationFrame(() => {
      setStageSize({
        w: Math.max(260, Math.floor(el.clientWidth) - 24),
        h: Math.max(360, Math.floor(el.clientHeight) - 24),
      });
    });
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  // Fallback check if srcDoc already finished parsing before onLoad attached
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (!portalRoot) {
        mountIframePortal();
      }
    }, 60);
    return () => window.clearTimeout(timer);
  }, [portalRoot, mountIframePortal]);

  // Keep preview dark/light theme synced with iframe <html>
  useEffect(() => {
    const doc = portalRoot?.ownerDocument;
    if (!doc) return;
    doc.documentElement.classList.toggle('dark', previewDark);
  }, [previewDark, portalRoot]);

  // Re-sync stylesheets if parent <head> updates (e.g. Vite HMR)
  useEffect(() => {
    const doc = portalRoot?.ownerDocument;
    if (!doc || typeof MutationObserver === 'undefined') return;
    const observer = new MutationObserver(() => {
      syncParentStylesIntoIframe(doc);
    });
    observer.observe(document.head, { childList: true, subtree: false });
    return () => observer.disconnect();
  }, [portalRoot]);

  const hasUnsavedChanges = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(siteContent),
    [draft, siteContent],
  );

  const enabledCharsCount = useMemo(
    () => draft.heroCharacters.filter((c) => c.enabled && c.src).length,
    [draft.heroCharacters],
  );

  const handlePublish = () => {
    const cleanMarquee = draft.marqueeItems.map((s) => s.trim()).filter(Boolean);
    const finalized: SiteContentConfig = {
      ...draft,
      heroTitleLine1: draft.heroTitleLine1.trim() || DEFAULT_SITE_CONTENT.heroTitleLine1,
      heroTitleLine2: draft.heroTitleLine2.trim() || DEFAULT_SITE_CONTENT.heroTitleLine2,
      heroSubtitle: draft.heroSubtitle.trim() || DEFAULT_SITE_CONTENT.heroSubtitle,
      heroPrimaryCtaLabel:
        draft.heroPrimaryCtaLabel.trim() || DEFAULT_SITE_CONTENT.heroPrimaryCtaLabel,
      heroTrackCtaLabel: draft.heroTrackCtaLabel.trim() || DEFAULT_SITE_CONTENT.heroTrackCtaLabel,
      heroTrustLine: draft.heroTrustLine.trim() || DEFAULT_SITE_CONTENT.heroTrustLine,
      stepsEyebrow: draft.stepsEyebrow.trim() || DEFAULT_SITE_CONTENT.stepsEyebrow,
      stepsTitle: draft.stepsTitle.trim() || DEFAULT_SITE_CONTENT.stepsTitle,
      stepsSubtitle: draft.stepsSubtitle.trim() || DEFAULT_SITE_CONTENT.stepsSubtitle,
      marqueeItems: cleanMarquee.length > 0 ? cleanMarquee : [...DEFAULT_SITE_CONTENT.marqueeItems],
    };
    setDraft(finalized);
    onSaveSiteContent(finalized);
    setNotice('تم نشر التعديلات على الموقع بنجاح.');
  };

  const handleDiscard = () => {
    setDraft({
      ...siteContent,
      marqueeItems: [...siteContent.marqueeItems],
      heroCharacters: siteContent.heroCharacters.map((c) => ({ ...c })),
      siteImages: { ...siteContent.siteImages },
    });
    setNotice('تم التراجع عن التعديلات غير المحفوظة.');
  };

  const handleResetDefaults = () => {
    const defaults = loadSiteContentConfigFromDefaults();
    setDraft({
      ...defaults,
      packageOverrides: siteContent.packageOverrides,
      customPackages: siteContent.customPackages ?? [],
    });
    setNotice('تمت استعادة النصوص والصور الافتراضية في المعاينة — اضغط «نشر للموقع» لاعتمادها.');
  };

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `redpower-studio-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAddMarqueeItem = () => {
    const clean = newMarqueeDraft.trim();
    if (!clean) return;
    setDraft((prev) => ({ ...prev, marqueeItems: [...prev.marqueeItems, clean.slice(0, 80)] }));
    setNewMarqueeDraft('');
    setNotice(null);
  };

  const handleRemoveMarqueeItem = (idx: number) => {
    if (draft.marqueeItems.length <= 1) return;
    setDraft((prev) => ({
      ...prev,
      marqueeItems: prev.marqueeItems.filter((_, i) => i !== idx),
    }));
    setNotice(null);
  };

  const handleUploadNewCharacter = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await fileToSafeDataUrl(file, 720);
    e.target.value = '';
    if (!dataUrl) {
      setNotice('تعذر رفع الصورة — يرجى اختيار صورة PNG/JPG مناسبة.');
      return;
    }
    const item: HeroCharacterItem = {
      id: `custom-${Date.now()}`,
      labelAr: newCharLabel.trim() || file.name.replace(/\.[^.]+$/, '').slice(0, 40),
      src: dataUrl,
      enabled: true,
    };
    setNewCharLabel('');
    setDraft((prev) => ({ ...prev, heroCharacters: [item, ...prev.heroCharacters] }));
    setNotice('تمت إضافة الصورة للمعاينة — اضغط «نشر للموقع» لحفظها.');
  };

  const handleAddCharByUrl = () => {
    const url = newCharUrl.trim();
    if (!url.startsWith('https://') && !url.startsWith('/')) {
      setNotice('أدخل رابط صورة يبدأ بـ https:// أو مساراً محلياً صالحاً.');
      return;
    }
    const item: HeroCharacterItem = {
      id: `url-${Date.now()}`,
      labelAr: newCharLabel.trim() || 'صورة ببجي مخصصة',
      src: url,
      enabled: true,
    };
    setNewCharLabel('');
    setNewCharUrl('');
    setDraft((prev) => ({ ...prev, heroCharacters: [item, ...prev.heroCharacters] }));
    setNotice('تمت إضافة الصورة بالرابط في المعاينة.');
  };

  const handleToggleChar = (id: string) => {
    const enabledCount = draft.heroCharacters.filter((c) => c.enabled).length;
    const target = draft.heroCharacters.find((c) => c.id === id);
    if (target?.enabled && enabledCount <= 1) {
      setNotice('يجب إبقاء صورة واحدة على الأقل مفعّلة في الهيرو.');
      return;
    }
    setDraft((prev) => ({
      ...prev,
      heroCharacters: prev.heroCharacters.map((c) =>
        c.id === id ? { ...c, enabled: !c.enabled } : c,
      ),
    }));
  };

  const handleDeleteChar = (id: string) => {
    if (draft.heroCharacters.length <= 1) return;
    setDraft((prev) => {
      const next = prev.heroCharacters.filter((c) => c.id !== id);
      if (!next.some((c) => c.enabled)) next[0] = { ...next[0], enabled: true };
      return { ...prev, heroCharacters: next };
    });
  };

  const handleUploadSiteImage = async (
    key: keyof SiteContentConfig['siteImages'],
    e: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await fileToSafeDataUrl(file, 900);
    e.target.value = '';
    if (!dataUrl) {
      setNotice('تعذر تجهيز الصورة — يرجى اختيار صورة PNG/JPG أصغر حجماً.');
      return;
    }
    setDraft((prev) => ({
      ...prev,
      siteImages: { ...prev.siteImages, [key]: dataUrl },
    }));
    setNotice('تم تحديث الصورة في المعاينة الحية.');
  };

  // True iframe viewport dimensions: Desktop 1280x820, Mobile 390x780
  const iframeW = device === 'desktop' ? 1280 : 390;
  const iframeH = device === 'desktop' ? 820 : 780;
  const scale = Math.max(0.25, Math.min(1, stageSize.w / iframeW, stageSize.h / iframeH));
  const frameBoxW = Math.round(iframeW * scale);
  const frameBoxH = Math.round(iframeH * scale);

  return (
    <section data-testid="admin-web-studio" className="space-y-3.5 text-right">
      {/* TOP VISUAL PUBG STUDIO MODE CARDS (CLEAN — NO EXTRA ICONS) */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {(
          [
            {
              id: 'copy',
              title: 'النصوص والشريط المتحرك',
              subtitle: 'تعديل عناوين الواجهة والخطوات وشريط العروض',
              badge: `${draft.marqueeItems.length} عبارة`,
              bg: PUBG_OFFICIAL_BATTLEGROUNDS_ASSET,
            },
            {
              id: 'characters',
              title: 'صور الهيرو',
              subtitle: 'إضافة وتبديل صور العرض الرئيسية في الصفحة',
              badge: `${enabledCharsCount} مفعّلة`,
              bg: PUBG_OFFICIAL_PHARAOH_ASSET,
            },
            {
              id: 'slots',
              title: 'صور أقسام المتجر',
              subtitle: 'خلفية الواجهة وكروت العالمية والكورية والأيقونة',
              badge: '5 صور',
              bg: PUBG_OFFICIAL_SUBZERO_ASSET,
            },
          ] as const
        ).map((card) => {
          const active = studioTab === card.id;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => setStudioTab(card.id)}
              className={`tap-press relative flex items-center justify-between gap-3 overflow-hidden rounded-[20px] px-4 py-3.5 text-right transition-all ${
                active
                  ? 'rp-red-glass-card text-white'
                  : 'rp-glass-stage-idle text-[#14171F] hover:border-[#8C0C10]/35 dark:text-[#F2F4F8]'
              }`}
            >
              <img
                src={card.bg}
                alt=""
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 h-full w-full object-cover ${
                  active ? 'opacity-[0.18]' : 'opacity-[0.11] dark:opacity-[0.16]'
                }`}
              />
              <div className="relative z-10 min-w-0">
                <p className="font-display truncate text-sm font-extrabold">{card.title}</p>
                <p
                  className={`mt-0.5 truncate text-[11px] ${
                    active ? 'text-white/82' : 'text-[#6C7689] dark:text-[#848FA3]'
                  }`}
                >
                  {card.subtitle}
                </p>
              </div>
              <span
                className={`relative z-10 shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-extrabold ${
                  active
                    ? 'bg-white/20 text-white'
                    : 'bg-[#14171F]/[0.06] text-[#14171F] dark:bg-white/10 dark:text-[#F2F4F8]'
                }`}
              >
                {card.badge}
              </span>
            </button>
          );
        })}
      </div>

      {/* FIXED STUDIO COCKPIT */}
      <div className="grid grid-cols-1 gap-4 xl:h-[calc(100vh-225px)] xl:min-h-[540px] xl:max-h-[760px] xl:grid-cols-12 xl:overflow-hidden">
        {/* RIGHT EDITOR RAIL */}
        <div className="rp-thin-scroll flex flex-col gap-3 xl:col-span-5 xl:h-full xl:overflow-y-auto xl:pl-1.5">
          {/* Publish Controls Strip */}
          <div className="rp-admin-surface flex flex-wrap items-center justify-between gap-2 rounded-[16px] px-3.5 py-2.5">
            <div className="flex items-center gap-1.5">
              {hasUnsavedChanges ? (
                <span className="rounded-md bg-[#B8862B]/15 px-2 py-0.5 text-[10.5px] font-bold text-[#8A6116] dark:text-[#DFB962]">
                  مسودة غير منشورة
                </span>
              ) : (
                <span className="text-[11px] font-bold text-[#6C7689] dark:text-[#848FA3]">
                  كل التعديلات منشورة
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handleExportBackup}
                title="نسخة JSON"
                className="tap-press flex h-8 w-8 items-center justify-center rounded-lg border border-[#14171F]/12 bg-white text-[#475061] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#B4BCCB]"
              >
                <Download className="h-3.5 w-3.5" />
              </button>
              {hasUnsavedChanges && (
                <button
                  type="button"
                  onClick={handleDiscard}
                  title="تراجع"
                  className="tap-press flex h-8 w-8 items-center justify-center rounded-lg border border-[#14171F]/12 bg-white text-[#475061] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#B4BCCB]"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={handleResetDefaults}
                title="الافتراضي"
                className="tap-press flex h-8 w-8 items-center justify-center rounded-lg border border-[#14171F]/12 bg-white text-[#475061] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#B4BCCB]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handlePublish}
                data-testid="admin-studio-publish-btn"
                className="tap-press btn-crimson-gradient inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold text-white"
              >
                <Save className="h-3.5 w-3.5" />
                <span>نشر للموقع</span>
              </button>
            </div>
          </div>

          {notice && (
            <p className="rounded-xl bg-[#14171F] px-3.5 py-2 text-[11.5px] font-bold text-white dark:bg-[#F2F4F8] dark:text-[#14171F]">
              {notice}
            </p>
          )}

          {studioTab === 'copy' && (
            <>
              <div className="rp-admin-surface rounded-[18px] p-4">
                <h3 className="font-display border-b border-[#14171F]/8 pb-2.5 text-xs font-extrabold text-[#14171F] dark:border-white/10 dark:text-[#F2F4F8]">
                  نصوص الواجهة الرئيسية (الهيرو)
                </h3>
                <div className="mt-3 space-y-2.5">
                  <div>
                    <label className="block text-[10.5px] font-bold text-[#6C7689] dark:text-[#848FA3]">
                      السطر الأول
                    </label>
                    <input
                      type="text"
                      value={draft.heroTitleLine1}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, heroTitleLine1: e.target.value }))
                      }
                      className="mt-1 min-h-[38px] w-full rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-xs font-bold text-[#14171F] focus-visible:border-[#8C0C10] focus-visible:outline-none dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-bold text-[#6C7689] dark:text-[#848FA3]">
                      السطر الثاني (الأحمر)
                    </label>
                    <input
                      type="text"
                      value={draft.heroTitleLine2}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, heroTitleLine2: e.target.value }))
                      }
                      className="mt-1 min-h-[38px] w-full rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-xs font-bold text-[#8C0C10] focus-visible:border-[#8C0C10] focus-visible:outline-none dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F28489]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-bold text-[#6C7689] dark:text-[#848FA3]">
                      الوصف التوضيحي
                    </label>
                    <textarea
                      rows={2}
                      value={draft.heroSubtitle}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, heroSubtitle: e.target.value }))
                      }
                      className="mt-1 w-full resize-none rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] p-2.5 text-xs font-semibold text-[#14171F] focus-visible:border-[#8C0C10] focus-visible:outline-none dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                    />
                  </div>
                </div>
              </div>

              <div className="rp-admin-surface rounded-[18px] p-4">
                <h3 className="font-display border-b border-[#14171F]/8 pb-2.5 text-xs font-extrabold text-[#14171F] dark:border-white/10 dark:text-[#F2F4F8]">
                  قسم خطوات الشحن
                </h3>
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={draft.stepsEyebrow}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, stepsEyebrow: e.target.value }))
                    }
                    placeholder="العنوان المصغّر"
                    className="min-h-[36px] rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-xs font-bold text-[#14171F] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                  />
                  <input
                    type="text"
                    value={draft.stepsTitle}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, stepsTitle: e.target.value }))
                    }
                    placeholder="عنوان القسم"
                    className="min-h-[36px] rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-xs font-bold text-[#14171F] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                  />
                </div>
                <input
                  type="text"
                  value={draft.stepsSubtitle}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, stepsSubtitle: e.target.value }))
                  }
                  placeholder="وصف الخطوات"
                  className="mt-2.5 min-h-[36px] w-full rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-xs font-semibold text-[#14171F] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                />
              </div>

              <div className="rp-admin-surface rounded-[18px] p-4">
                <div className="flex items-center justify-between border-b border-[#14171F]/8 pb-2.5 dark:border-white/10">
                  <h3 className="font-display text-xs font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                    شريط إعلان أعلى الموقع
                  </h3>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={draft.announcementEnabled}
                    aria-label="تفعيل شريط الإعلان"
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, announcementEnabled: !prev.announcementEnabled }))
                    }
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                      draft.announcementEnabled ? 'bg-[#8C0C10]' : 'bg-[#CBD5E1] dark:bg-white/20'
                    }`}
                  >
                    <span
                      className={`h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                        draft.announcementEnabled ? '-translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
                <input
                  type="text"
                  value={draft.announcementText}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, announcementText: e.target.value.slice(0, 160) }))
                  }
                  placeholder="مثال: خصم خاص لمدة 24 ساعة — استخدم كود RP25"
                  className="mt-3 min-h-[38px] w-full rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-xs font-semibold text-[#14171F] focus-visible:border-[#8C0C10] focus-visible:outline-none dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                />
              </div>

              <div className="rp-admin-surface rounded-[18px] p-4">
                <h3 className="font-display border-b border-[#14171F]/8 pb-2.5 text-xs font-extrabold text-[#14171F] dark:border-white/10 dark:text-[#F2F4F8]">
                  أزرار الهيرو وسطر الثقة
                </h3>
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={draft.heroPrimaryCtaLabel}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, heroPrimaryCtaLabel: e.target.value.slice(0, 30) }))
                    }
                    placeholder="نص الزر الرئيسي"
                    className="min-h-[36px] rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-xs font-bold text-[#14171F] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                  />
                  <input
                    type="text"
                    value={draft.heroTrackCtaLabel}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, heroTrackCtaLabel: e.target.value.slice(0, 30) }))
                    }
                    placeholder="نص زر المتابعة"
                    className="min-h-[36px] rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-xs font-bold text-[#14171F] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                  />
                </div>
                <input
                  type="text"
                  value={draft.heroTrustLine}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, heroTrustLine: e.target.value.slice(0, 140) }))
                  }
                  placeholder="سطر الثقة تحت الأزرار"
                  className="mt-2.5 min-h-[36px] w-full rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-xs font-semibold text-[#14171F] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                />
              </div>

              <div className="rp-admin-surface rounded-[18px] p-4">
                <h3 className="font-display border-b border-[#14171F]/8 pb-2.5 text-xs font-extrabold text-[#14171F] dark:border-white/10 dark:text-[#F2F4F8]">
                  الشريط المتحرك ({draft.marqueeItems.length})
                </h3>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {draft.marqueeItems.map((item, idx) => (
                    <span
                      key={`${item}-${idx}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#14171F]/10 bg-[#F7F8FA] px-2.5 py-1 text-[11px] font-semibold text-[#14171F] dark:border-white/10 dark:bg-[#1B202D] dark:text-[#E2E8F0]"
                    >
                      <span>{item}</span>
                      {draft.marqueeItems.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveMarqueeItem(idx)}
                          aria-label={`حذف ${item}`}
                          className="text-[#6C7689] hover:text-[#B5141C]"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </span>
                  ))}
                </div>
                <div className="mt-2.5 flex gap-2">
                  <input
                    type="text"
                    value={newMarqueeDraft}
                    onChange={(e) => setNewMarqueeDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddMarqueeItem();
                      }
                    }}
                    placeholder="أضف عبارة جديدة..."
                    className="min-h-[36px] flex-1 rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-xs font-semibold text-[#14171F] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                  />
                  <button
                    type="button"
                    onClick={handleAddMarqueeItem}
                    className="tap-press inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-[#14171F] px-3 text-xs font-bold text-white dark:bg-[#F2F4F8] dark:text-[#14171F]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>إضافة</span>
                  </button>
                </div>
              </div>
            </>
          )}

          {studioTab === 'characters' && (
            <div className="space-y-3">
              <div className="rp-admin-surface rounded-[18px] p-4">
                <div className="flex items-center justify-between border-b border-[#14171F]/8 pb-2.5 dark:border-white/10">
                  <h3 className="font-display text-xs font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                    إضافة صورة جديدة للهيرو
                  </h3>
                  <span className="rounded-md bg-[#14171F]/[0.06] px-2 py-0.5 text-[10.5px] font-bold text-[#475061] dark:bg-white/10 dark:text-[#B4BCCB]">
                    {enabledCharsCount} / {draft.heroCharacters.length} مفعّلة
                  </span>
                </div>
                <div className="mt-3 space-y-2.5">
                  <input
                    type="text"
                    value={newCharLabel}
                    onChange={(e) => setNewCharLabel(e.target.value)}
                    placeholder="اسم الصورة (مثال: سيزون جديد)"
                    className="min-h-[38px] w-full rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-xs font-semibold text-[#14171F] focus-visible:border-[#8C0C10] focus-visible:outline-none dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                  />
                  <div className="flex gap-2">
                    <input
                      type="url"
                      dir="ltr"
                      value={newCharUrl}
                      onChange={(e) => setNewCharUrl(e.target.value)}
                      placeholder="https://... رابط صورة مباشر"
                      className="min-h-[38px] flex-1 rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-left text-xs text-[#14171F] focus-visible:border-[#8C0C10] focus-visible:outline-none dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                    />
                    <button
                      type="button"
                      onClick={handleAddCharByUrl}
                      className="tap-press inline-flex min-h-[38px] items-center justify-center rounded-xl border border-[#14171F]/14 bg-white px-3 text-xs font-bold text-[#14171F] dark:border-white/14 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
                    >
                      إضافة رابط
                    </button>
                  </div>
                  <label className="tap-press btn-crimson-gradient flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 text-xs font-bold text-white">
                    <Upload className="h-3.5 w-3.5" />
                    <span>رفع صورة من الجهاز</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => void handleUploadNewCharacter(e)}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {draft.heroCharacters.map((ch) => (
                  <article
                    key={ch.id}
                    className={`rp-admin-surface rounded-[16px] p-2.5 text-center transition-opacity ${
                      ch.enabled ? '' : 'opacity-55'
                    }`}
                  >
                    <div className="rp-admin-subcard aspect-[16/10] w-full overflow-hidden rounded-xl p-1">
                      <img
                        src={ch.src}
                        alt={ch.labelAr}
                        className="h-full w-full rounded-lg object-cover"
                      />
                    </div>
                    <p className="mt-2 truncate text-[11px] font-bold text-[#14171F] dark:text-[#F2F4F8]">
                      {ch.labelAr}
                    </p>
                    <div className="mt-2 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleToggleChar(ch.id)}
                        className={`tap-press flex-1 rounded-lg py-1.5 text-[10.5px] font-bold ${
                          ch.enabled
                            ? 'bg-[#14171F] text-white dark:bg-[#F2F4F8] dark:text-[#14171F]'
                            : 'bg-[#EAEDF2] text-[#6C7689] dark:bg-white/10 dark:text-[#848FA3]'
                        }`}
                      >
                        {ch.enabled ? 'مفعّلة' : 'موقوفة'}
                      </button>
                      {draft.heroCharacters.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleDeleteChar(ch.id)}
                          aria-label="حذف الصورة"
                          className="tap-press flex h-7 w-7 items-center justify-center rounded-lg bg-[#14171F]/[0.06] text-[#B5141C] dark:bg-white/10 dark:text-[#F28489]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {studioTab === 'slots' && (
            <div className="space-y-2.5">
              {SITE_IMAGE_SLOTS.map((slot) => (
                <article
                  key={slot.key}
                  className="rp-admin-surface flex items-center justify-between gap-3 rounded-[16px] p-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="rp-admin-subcard flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl p-1">
                      <img
                        src={draft.siteImages[slot.key]}
                        alt={slot.titleAr}
                        className="max-h-full max-w-full rounded-lg object-contain"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[#14171F] dark:text-[#F2F4F8]">
                        {slot.titleAr}
                      </p>
                      <p className="mt-0.5 text-[10.5px] text-[#6C7689] dark:text-[#848FA3]">
                        {slot.descAr}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <label className="tap-press inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-lg bg-[#14171F] px-2.5 text-[11px] font-bold text-white dark:bg-[#F2F4F8] dark:text-[#14171F]">
                      <Upload className="h-3 w-3" />
                      <span>تغيير</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => void handleUploadSiteImage(slot.key, e)}
                        className="sr-only"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          siteImages: {
                            ...prev.siteImages,
                            [slot.key]: DEFAULT_SITE_CONTENT.siteImages[slot.key],
                          },
                        }))
                      }
                      title="استعادة الافتراضي"
                      className="tap-press flex h-[32px] w-[32px] items-center justify-center rounded-lg border border-[#14171F]/12 text-[#6C7689] dark:border-white/12 dark:text-[#A8B0BE]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        {/* LEFT FIXED LIVE PREVIEW STAGE — BULLETPROOF srcDoc + PORTAL IFRAME */}
        <aside className="xl:col-span-7 xl:h-full">
          <div className="rp-admin-surface flex h-full flex-col overflow-hidden rounded-[22px]">
            {/* Clean Studio Viewport Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#14171F]/8 bg-[#F7F8FA]/80 px-4 py-2.5 dark:border-white/10 dark:bg-[#11151D]">
              <span className="font-display text-xs font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                معاينة الموقع الحية
              </span>

              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-xl border border-[#14171F]/10 bg-white p-0.5 dark:border-white/10 dark:bg-[#1B202D]">
                  <button
                    type="button"
                    data-testid="studio-device-desktop"
                    onClick={() => setDevice('desktop')}
                    className={`tap-press inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-all ${
                      device === 'desktop'
                        ? 'rp-red-glass-card text-white'
                        : 'text-[#6C7689] hover:text-[#14171F] dark:text-[#A8B0BE]'
                    }`}
                  >
                    <Monitor className="h-3.5 w-3.5" />
                    <span>ديسكتوب</span>
                  </button>
                  <button
                    type="button"
                    data-testid="studio-device-mobile"
                    onClick={() => setDevice('mobile')}
                    className={`tap-press inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-all ${
                      device === 'mobile'
                        ? 'rp-red-glass-card text-white'
                        : 'text-[#6C7689] hover:text-[#14171F] dark:text-[#A8B0BE]'
                    }`}
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                    <span>موبايل</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setPreviewDark((prev) => !prev)}
                  aria-label="تبديل وضع المعاينة"
                  className="tap-press flex h-8 w-8 items-center justify-center rounded-xl border border-[#14171F]/10 bg-white text-[#475061] dark:border-white/10 dark:bg-[#1B202D] dark:text-[#B4BCCB]"
                >
                  {previewDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            {/* Real Scaled Isolated Viewport Stage (Genuine Mobile 390px & Desktop 1280px Media Queries + Native Scroll) */}
            <div
              ref={stageRef}
              className="flex h-[520px] flex-1 items-center justify-center overflow-hidden bg-[#EAEDF2]/80 p-3 xl:h-auto xl:min-h-[460px] dark:bg-[#080A0F]"
            >
              <div
                dir="ltr"
                style={{ width: frameBoxW, height: frameBoxH }}
                className={`relative shrink-0 overflow-hidden transition-[width,height] duration-300 ${
                  device === 'mobile'
                    ? 'rounded-[32px] border-[7px] border-[#14171F] bg-[#0B0D12] shadow-[0_24px_60px_-22px_rgba(15,19,28,0.5)] dark:border-[#2A3142]'
                    : 'rounded-2xl border border-[#14171F]/14 bg-white shadow-[0_20px_50px_-24px_rgba(15,19,28,0.3)] dark:border-white/12 dark:bg-[#0B0D12]'
                }`}
              >
                <iframe
                  ref={iframeRef}
                  srcDoc={iframeSrcDoc}
                  title="معاينة حية لموقع Red Power"
                  onLoad={mountIframePortal}
                  style={{
                    width: iframeW,
                    height: iframeH,
                    transform: `scale(${scale})`,
                    transformOrigin: 'top left',
                    border: 0,
                  }}
                  className="absolute top-0 left-0 bg-[#F3F5F8] dark:bg-[#0B0D12]"
                />
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Live React Portal Rendered Directly Inside the Isolated Responsive Iframe */}
      {portalRoot &&
        createPortal(
          <MotionConfig reducedMotion="user">
            <div
              dir="rtl"
              className="relative min-h-screen w-full max-w-full overflow-x-clip bg-[#F3F5F8] text-[#14171F] transition-colors duration-200 dark:bg-[#0B0D12] dark:text-[#F2F4F8]"
            >
              <AnnouncementBar enabled={draft.announcementEnabled} text={draft.announcementText} />
              <SiteHeader
                notifications={[]}
                unreadNotifications={0}
                activeOrdersCount={0}
                userDisplayName={null}
                isAdmin={false}
                isDark={previewDark}
                onToggleTheme={() => setPreviewDark((prev) => !prev)}
                onMarkNotificationsRead={() => {}}
                onOpenAccount={() => {}}
                onOpenAdmin={() => {}}
                onScrollTop={() => {}}
              />
              <main>
                <HeroSection
                  whatsappNumber={whatsappNumber}
                  siteContent={draft}
                  onStartTopUp={() => {}}
                  onOpenTrack={() => {}}
                />
                <HowItWorksSection siteContent={draft} />
                <PaymentLogosStrip />
              </main>
              <StoreFooter
                whatsappNumber={whatsappNumber}
                onStartTopUp={() => {}}
                onOpenTrack={() => {}}
                onOpenAccount={() => {}}
                onOpenPolicy={() => {}}
              />
            </div>
          </MotionConfig>,
          portalRoot,
        )}
    </section>
  );
}
