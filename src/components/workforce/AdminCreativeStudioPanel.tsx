import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Palette,
  Send,
  Sparkles,
} from 'lucide-react';
import {
  PricingEngine,
  type LiveStoreContextSnapshot,
  type PricingEngineConfig,
} from '../../../shared/workforce/index';

interface AdminCreativeStudioPanelProps {
  liveContext: LiveStoreContextSnapshot;
  pricingConfig: PricingEngineConfig;
  onApplyBanner: (bannerText: string) => void;
  onHandoffToSocial: (summaryAr: string, payload: Record<string, unknown>) => void;
}

type PosterFormatId = 'square' | 'story' | 'banner';

const FORMAT_SPECS: Record<
  PosterFormatId,
  { labelAr: string; width: number; height: number; aspectCls: string }
> = {
  square: { labelAr: 'فيسبوك / إنستجرام (1:1)', width: 1080, height: 1080, aspectCls: 'aspect-square max-w-[380px]' },
  story: { labelAr: 'ريلز / تيك توك / واتساب (9:16)', width: 1080, height: 1920, aspectCls: 'aspect-[9/16] max-w-[270px]' },
  banner: { labelAr: 'بانر موقع / يوتيوب (16:9)', width: 1600, height: 900, aspectCls: 'aspect-video max-w-[520px]' },
};

const PALETTES = [
  {
    id: 'obsidian_gold',
    nameAr: 'أوبسيديان + ذهب ميثيك + سيان',
    bg1: '#090D16',
    bg2: '#131C30',
    accent: '#EAB308',
    secondary: '#38BDF8',
    text: '#F8FAFC',
    muted: '#94A3B8',
    badgeBg: 'rgba(56, 189, 248, 0.16)',
  },
  {
    id: 'emerald_slate',
    nameAr: 'سلايت ليلي + زمردي + فضي',
    bg1: '#0B1320',
    bg2: '#13262F',
    accent: '#10B981',
    secondary: '#F59E0B',
    text: '#F8FAFC',
    muted: '#94A3B8',
    badgeBg: 'rgba(16, 185, 129, 0.18)',
  },
  {
    id: 'pharaoh_navy',
    nameAr: 'فرعوني ذهبي + كحلي ملكي',
    bg1: '#0A1024',
    bg2: '#1B2547',
    accent: '#DFB962',
    secondary: '#F4D58D',
    text: '#FFFFFF',
    muted: '#CBD5E1',
    badgeBg: 'rgba(223, 185, 98, 0.18)',
  },
  {
    id: 'arctic_frost',
    nameAr: 'جليدي إرانجل + أزرق ثلجي',
    bg1: '#07243A',
    bg2: '#0E4870',
    accent: '#7DD3FC',
    secondary: '#FDE047',
    text: '#F8FAFC',
    muted: '#BAE6FD',
    badgeBg: 'rgba(125, 211, 252, 0.18)',
  },
] as const;

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function AdminCreativeStudioPanel({
  liveContext,
  pricingConfig,
  onApplyBanner,
  onHandoffToSocial,
}: AdminCreativeStudioPanelProps) {
  const matrix = useMemo(
    () => PricingEngine.buildMatrix(liveContext.midasbuyTiers, pricingConfig),
    [liveContext.midasbuyTiers, pricingConfig],
  );

  const [packId, setPackId] = useState('uc-660');
  const [formatId, setFormatId] = useState<PosterFormatId>('square');
  const [paletteId, setPaletteId] = useState<(typeof PALETTES)[number]['id']>('obsidian_gold');
  const [useRecommendedPrice, setUseRecommendedPrice] = useState(true);
  const [customTagline, setCustomTagline] = useState('إنستا باي 0 عمولة · تسليم 10 دقائق بالـ ID فقط');
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const row = matrix.find((r) => r.packageId === packId) ?? matrix[2] ?? matrix[0];
  const palette = PALETTES.find((p) => p.id === paletteId) ?? PALETTES[0];
  const spec = FORMAT_SPECS[formatId];
  const displayPrice = useRecommendedPrice ? row.recommendedSellingPriceEgp : row.currentStorePriceEgp;
  const savings = Math.max(0, Math.round(row.egyptDirectAvgEgp - displayPrice));

  const aiPrompt = `Commercial esports digital top-up poster for PUBG Mobile ${row.totalUc} UC, color palette ${palette.bg1}, ${palette.bg2}, ${palette.accent}, ${palette.secondary} (NO flat red wall), 3D golden UC coin stacks with crisp studio rim lighting, frosted glassmorphism price showcase, tactical gaming energy, 8k clean composition, negative space for Arabic typography --no blurry text, messy neon spam, watermark`;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width: W, height: H } = spec;
    canvas.width = W;
    canvas.height = H;

    // 1. Rich Multi-Stop Gaming Backdrop (Non-Monochrome Red!)
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, palette.bg1);
    grad.addColorStop(1, palette.bg2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Subtle radial spotlight behind focal price
    const spot = ctx.createRadialGradient(W * 0.72, H * 0.32, 40, W * 0.72, H * 0.32, W * 0.65);
    spot.addColorStop(0, `${palette.accent}33`);
    spot.addColorStop(0.55, `${palette.secondary}14`);
    spot.addColorStop(1, 'transparent');
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, W, H);

    // Architectural grid lines (clean luxury feel)
    ctx.strokeStyle = 'rgba(255,255,255,0.045)';
    ctx.lineWidth = 1.5;
    const step = Math.round(W / 12);
    for (let x = step; x < W; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = step; y < H; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // 2. Frosted Glassmorphism Main Card
    const pad = Math.round(W * 0.065);
    const cardX = pad;
    const cardY = formatId === 'story' ? Math.round(H * 0.14) : pad;
    const cardW = W - pad * 2;
    const cardH = formatId === 'story' ? Math.round(H * 0.72) : H - pad * 2;

    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 44);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Accent corner bar
    drawRoundedRect(ctx, cardX + cardW - 220, cardY + 42, 175, 10, 5);
    ctx.fillStyle = palette.accent;
    ctx.fill();

    // 3. Brand Header Badge
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    const rightX = cardX + cardW - 56;

    ctx.fillStyle = palette.secondary;
    ctx.font = `800 ${Math.round(W * 0.026)}px Cairo, "Segoe UI", sans-serif`;
    ctx.fillText('RED POWER EGYPT · redpowe.app', rightX, cardY + 95);

    // 4. Big UC Tier Headline
    ctx.fillStyle = palette.text;
    ctx.font = `900 ${Math.round(W * (formatId === 'banner' ? 0.062 : 0.088))}px Cairo, "Segoe UI", sans-serif`;
    ctx.fillText(`${row.totalUc.toLocaleString('en-US')} UC`, rightX, cardY + (formatId === 'banner' ? 210 : 250));

    ctx.fillStyle = palette.muted;
    ctx.font = `700 ${Math.round(W * 0.028)}px Cairo, "Segoe UI", sans-serif`;
    ctx.fillText(
      row.bonusUc > 0
        ? `باقة ${row.ucAmount} + ${row.bonusUc} شدة هدية · شحن رسمي بالـ ID`
        : 'شحن ببجي موبايل الرسمي مصر · بالـ ID فقط',
      rightX,
      cardY + (formatId === 'banner' ? 270 : 320),
    );

    // 5. Glass Price Pedestal (Side-by-Side Current Price + Strikethrough Market Avg)
    const priceBoxY = cardY + (formatId === 'banner' ? 320 : formatId === 'story' ? 430 : 395);
    const priceBoxH = formatId === 'banner' ? 210 : 260;
    drawRoundedRect(ctx, cardX + 48, priceBoxY, cardW - 96, priceBoxH, 32);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fill();
    ctx.strokeStyle = `${palette.accent}66`;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Hero Gold Price
    ctx.fillStyle = palette.accent;
    ctx.font = `900 ${Math.round(W * (formatId === 'banner' ? 0.07 : 0.1))}px Cairo, "Segoe UI", sans-serif`;
    ctx.fillText(`${displayPrice} ج.م`, rightX - 24, priceBoxY + Math.round(priceBoxH * 0.52));

    // Strikethrough Market Reference & Savings Pill
    if (savings > 0) {
      const refText = `متوسط مصر: ${row.egyptDirectAvgEgp} ج.م`;
      ctx.fillStyle = palette.muted;
      ctx.font = `700 ${Math.round(W * 0.026)}px Cairo, "Segoe UI", sans-serif`;
      const refY = priceBoxY + Math.round(priceBoxH * 0.8);
      ctx.fillText(refText, rightX - 24, refY);
      const metrics = ctx.measureText(refText);
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(rightX - 24, refY - 9);
      ctx.lineTo(rightX - 24 - metrics.width, refY - 9);
      ctx.stroke();

      // Savings pill on left of price box
      const pillW = Math.round(W * 0.28);
      const pillH = 66;
      const pillX = cardX + 76;
      const pillY = priceBoxY + Math.round((priceBoxH - pillH) / 2);
      drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 20);
      ctx.fillStyle = palette.badgeBg;
      ctx.fill();
      ctx.strokeStyle = palette.secondary;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = palette.secondary;
      ctx.font = `900 ${Math.round(W * 0.028)}px Cairo, "Segoe UI", sans-serif`;
      ctx.fillText(`وفّر ${savings} ج.م`, pillX + pillW / 2, pillY + 44);
      ctx.textAlign = 'right';
    }

    // 6. Bottom Trust & CTA Strip
    const footerY = cardY + cardH - 96;
    ctx.fillStyle = palette.text;
    ctx.font = `800 ${Math.round(W * 0.026)}px Cairo, "Segoe UI", sans-serif`;
    ctx.fillText(customTagline.slice(0, 65), rightX, footerY);

    ctx.fillStyle = palette.accent;
    ctx.font = `800 ${Math.round(W * 0.024)}px Cairo, "Segoe UI", sans-serif`;
    ctx.fillText('اطلب الآن: https://redpowe.app/  ·  بدون كلمة مرور 100%', rightX, footerY + 46);
  }, [spec, palette, row, displayPrice, savings, customTagline, formatId]);

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `redpower-${row.packageId}-${formatId}-${palette.id}.png`;
    a.click();
  };

  const handleCopyPrompt = () => {
    navigator.clipboard?.writeText(aiPrompt).catch(() => {});
    setCopiedPrompt(true);
    window.setTimeout(() => setCopiedPrompt(false), 1500);
  };

  const bannerText = `⚡ عرض Red Power: ${row.totalUc} UC بـ ${displayPrice} ج.م فقط${savings > 0 ? ` (وفّر ${savings} ج.م)` : ''} · ${customTagline}`;

  return (
    <div data-testid="creative-studio-panel" className="space-y-4">
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Controls Column */}
        <div className="space-y-3 rounded-[22px] border border-[#14171F]/10 bg-white/85 p-4 backdrop-blur-md xl:col-span-6 dark:border-white/10 dark:bg-[#141822]/85">
          <div className="flex items-center gap-2">
            <Palette className="h-4.5 w-4.5 text-[#B5141C]" />
            <div>
              <h3 className="font-display text-sm font-black text-[#14171F] dark:text-[#F2F4F8]">
                استوديو تصميم البوسترات المباشر (HD PNG · بدون رتابة الأحمر)
              </h3>
              <p className="text-[11px] text-[#5A6476] dark:text-[#94A0B4]">
                يسحب الأرقام الحقيقية من PricingEngine ويولّد بوستر جاهز للنشر بضغطة زر.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-[10.5px] font-bold text-[#6C7689]">الباقة المستهدفة</span>
              <select
                value={packId}
                onChange={(e) => setPackId(e.target.value)}
                className="min-h-[36px] w-full rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-xs font-bold dark:border-white/12 dark:bg-[#1B202D]"
              >
                {matrix.map((r) => (
                  <option key={r.packageId} value={r.packageId}>
                    {r.labelAr} ({r.recommendedSellingPriceEgp} ج.م)
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1 block text-[10.5px] font-bold text-[#6C7689]">مقاس المنصة</span>
              <select
                value={formatId}
                onChange={(e) => setFormatId(e.target.value as PosterFormatId)}
                className="min-h-[36px] w-full rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-xs font-bold dark:border-white/12 dark:bg-[#1B202D]"
              >
                {Object.entries(FORMAT_SPECS).map(([id, s]) => (
                  <option key={id} value={id}>
                    {s.labelAr}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* 4 Smart Non-Red Color Palettes */}
          <div>
            <span className="mb-1.5 block text-[10.5px] font-bold text-[#6C7689]">
              باليت الألوان الذكية (عالية التحويل)
            </span>
            <div className="grid grid-cols-2 gap-2">
              {PALETTES.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPaletteId(p.id)}
                  className={`tap-press rounded-2xl border p-2.5 text-right transition ${
                    paletteId === p.id
                      ? 'border-[#B5141C] bg-[#B5141C]/[0.06] dark:bg-[#B5141C]/18'
                      : 'border-[#14171F]/10 bg-[#F7F8FA] dark:border-white/10 dark:bg-[#1B202D]'
                  }`}
                >
                  <div className="flex items-center gap-1">
                    {[p.bg1, p.bg2, p.accent, p.secondary].map((hex) => (
                      <span
                        key={hex}
                        className="h-3.5 w-3.5 rounded-full border border-white/30"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <p className="mt-1.5 text-[11px] font-extrabold text-[#14171F] dark:text-[#F2F4F8]">
                    {p.nameAr}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <label className="block">
            <span className="mb-1 block text-[10.5px] font-bold text-[#6C7689]">سطر الثقة أسفل البوستر</span>
            <input
              type="text"
              value={customTagline}
              onChange={(e) => setCustomTagline(e.target.value)}
              className="min-h-[36px] w-full rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-xs font-semibold dark:border-white/12 dark:bg-[#1B202D]"
            />
          </label>

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-[#5A6476] dark:text-[#A4AEBF]">
            <input
              type="checkbox"
              checked={useRecommendedPrice}
              onChange={(e) => setUseRecommendedPrice(e.target.checked)}
              className="accent-[#B5141C]"
            />
            <span>
              استخدام السعر المقترح من PricingEngine ({row.recommendedSellingPriceEgp} ج.م بدلاً من{' '}
              {row.currentStorePriceEgp} ج.م)
            </span>
          </label>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 border-t border-[#14171F]/8 pt-3 dark:border-white/10">
            <button
              type="button"
              onClick={handleDownloadPng}
              className="tap-press btn-crimson-gradient inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-4 text-xs font-extrabold text-white"
            >
              <Download className="h-3.5 w-3.5" />
              <span>تحميل البوستر HD PNG</span>
            </button>

            <button
              type="button"
              onClick={() => onApplyBanner(bannerText)}
              className="tap-press inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#14171F]/12 bg-[#F7F8FA] px-3 text-xs font-extrabold text-[#14171F] hover:border-[#B5141C]/45 dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F2F4F8]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#9A6E1B]" />
              <span>اعتماد كبانر للمتجر</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onHandoffToSocial(
                  `تسليم بوستر ${row.labelAr} (${displayPrice} ج.م · باليت ${palette.nameAr}) للنشر الفوري في ذروة المساء.`,
                  { packageId: row.packageId, priceEgp: displayPrice, formatId, paletteId },
                )
              }
              className="tap-press inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#15803D]/25 bg-[#15803D]/10 px-3 text-xs font-extrabold text-[#15803D] dark:text-[#86EFAC]"
            >
              <Send className="h-3.5 w-3.5" />
              <span>تسليم للسوشيال</span>
            </button>
          </div>

          {/* Copyable AI Image Prompt */}
          <div className="rounded-2xl bg-[#F4F6F9] p-3 dark:bg-[#0E1118]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] font-black text-[#14171F] dark:text-[#F2F4F8]">
                برومبت Midjourney / Flux / Gemini Imagen
              </span>
              <button
                type="button"
                onClick={handleCopyPrompt}
                className="tap-press inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 text-[10px] font-extrabold dark:bg-[#1B202D]"
              >
                {copiedPrompt ? <Check className="h-3 w-3 text-[#15803D]" /> : <Copy className="h-3 w-3" />}
                <span>{copiedPrompt ? 'تم النسخ' : 'نسخ'}</span>
              </button>
            </div>
            <p className="mt-1.5 text-[10.5px] leading-relaxed text-[#5A6476] dark:text-[#94A0B4]" dir="ltr">
              {aiPrompt}
            </p>
          </div>
        </div>

        {/* Live Rendered Canvas Preview Column */}
        <div className="flex flex-col items-center justify-center rounded-[22px] border border-[#14171F]/10 bg-white/85 p-4 backdrop-blur-md xl:col-span-6 dark:border-white/10 dark:bg-[#141822]/85">
          <p className="mb-3 text-xs font-black text-[#5A6476] dark:text-[#94A0B4]">
            معاينة حية ({spec.width}×{spec.height} px)
          </p>
          <div className={`w-full overflow-hidden rounded-2xl shadow-xl ${spec.aspectCls}`}>
            <canvas ref={canvasRef} className="h-full w-full object-contain" />
          </div>
        </div>
      </div>
    </div>
  );
}
