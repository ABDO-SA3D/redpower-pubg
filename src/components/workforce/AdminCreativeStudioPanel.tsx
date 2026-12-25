import { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import Chip from '@mui/material/Chip';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import {
  Check,
  Copy,
  Download,
  Palette,
  QrCode,
  Send,
  Sparkles,
  Tag,
} from 'lucide-react';
import {
  PricingEngine,
  type LiveStoreContextSnapshot,
  type PricingEngineConfig,
} from '../../../shared/workforce/index';
import instapayLogo from '../../assets/logos/instapay-1x.webp';
import vodafoneLogo from '../../assets/logos/vodafone.svg';
import orangeLogo from '../../assets/logos/orange.svg';
import eandLogo from '../../assets/logos/eand.svg';
import weLogo from '../../assets/logos/we.svg';
import {
  PUBG_GLOBAL_HELMET_ASSET,
  PUBG_KR_MYTHIC_ASSET,
  PUBG_LOGO_DARK_ASSET,
  PUBG_LOGO_WHITE_ASSET,
  PUBG_OFFICIAL_PHARAOH_ASSET,
  PUBG_OFFICIAL_SQUAD_ASSET,
  PUBG_OFFICIAL_SUBZERO_ASSET,
  RED_POWER_LOGO_ASSET,
  UC_1800_ASSET,
  UC_300_ASSET,
  UC_3850_ASSET,
  UC_600_ASSET,
  UC_60_ASSET,
  UC_8100_ASSET,
  UC_KR_CATALOG,
} from '../../utils/storeData';
import { MagicCard } from '../magicui/magic-card';
import { ShimmerButton } from '../magicui/shimmer-button';

interface AdminCreativeStudioPanelProps {
  liveContext: LiveStoreContextSnapshot;
  pricingConfig: PricingEngineConfig;
  onApplyBanner: (bannerText: string) => void;
  onHandoffToSocial: (summaryAr: string, payload: Record<string, unknown>) => void;
}

type TemplateId = 'coupon_qr' | 'global_prices_qr' | 'kr_prices_qr' | 'hero_qr';
type MoodId = 'redpower_frost' | 'obsidian_gold' | 'pharaoh_navy' | 'emerald_slate';

const TEMPLATES: ReadonlyArray<{ id: TemplateId; labelAr: string; hintAr: string }> = [
  { id: 'coupon_qr', labelAr: 'كارت كوبون QR', hintAr: 'تذكرة خصم مثقّبة + QR + شعارات الدفع' },
  { id: 'global_prices_qr', labelAr: 'أسعار ببجي العالمية + QR', hintAr: '6 باقات حية + الأكثر طلباً + QR' },
  { id: 'kr_prices_qr', labelAr: 'أسعار ببجي الكورية + QR', hintAr: '6 باقات KR + الأكثر طلباً + QR' },
  { id: 'hero_qr', labelAr: 'كارت ترويجي + QR', hintAr: 'شعار ريد باور + كارت المسح السريع' },
];

const MOODS: ReadonlyArray<{
  id: MoodId;
  nameAr: string;
  isLight: boolean;
  bg1: string;
  bg2: string;
  cardBg: string;
  cardBorder: string;
  accent: string;
  gold: string;
  ink: string;
  muted: string;
}> = [
  {
    id: 'redpower_frost',
    nameAr: 'ريد باور الفاتح الرسمي',
    isLight: true,
    bg1: '#EDF1F7',
    bg2: '#F9FBFD',
    cardBg: '#FFFFFF',
    cardBorder: 'rgba(15, 23, 42, 0.08)',
    accent: '#990F17',
    gold: '#9E741F',
    ink: '#0F172A',
    muted: '#64748B',
  },
  {
    id: 'obsidian_gold',
    nameAr: 'أوبسيديان داكن + ذهب ميثيك',
    isLight: false,
    bg1: '#090D16',
    bg2: '#151E32',
    cardBg: '#161C29',
    cardBorder: 'rgba(255, 255, 255, 0.12)',
    accent: '#E03E47',
    gold: '#E5BE67',
    ink: '#F8FAFC',
    muted: '#94A3B8',
  },
  {
    id: 'pharaoh_navy',
    nameAr: 'كحلي فرعوني + ذهبي',
    isLight: false,
    bg1: '#0A1024',
    bg2: '#1B2547',
    cardBg: '#131B36',
    cardBorder: 'rgba(227, 190, 104, 0.22)',
    accent: '#E5BE67',
    gold: '#F5D88E',
    ink: '#FFFFFF',
    muted: '#CBD5E1',
  },
  {
    id: 'emerald_slate',
    nameAr: 'زمردي تكتيكي + فضي',
    isLight: false,
    bg1: '#071318',
    bg2: '#10272E',
    cardBg: '#0E1F26',
    cardBorder: 'rgba(52, 211, 153, 0.22)',
    accent: '#10B981',
    gold: '#FBBF24',
    ink: '#F8FAFC',
    muted: '#94A3B8',
  },
];

const PACK_ART: Readonly<Record<string, string>> = {
  'uc-60': UC_60_ASSET,
  'uc-325': UC_300_ASSET,
  'uc-660': UC_600_ASSET,
  'uc-1800': UC_1800_ASSET,
  'uc-3850': UC_3850_ASSET,
  'uc-8100': UC_8100_ASSET,
};

const imgCache = new Map<string, Promise<HTMLImageElement | null>>();
function loadImg(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  if (!src.startsWith('data:')) {
    const cached = imgCache.get(src);
    if (cached) return cached;
  }
  const p = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
  if (!src.startsWith('data:')) imgCache.set(src, p);
  return p;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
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

  const [templateId, setTemplateId] = useState<TemplateId>('coupon_qr');
  const [moodId, setMoodId] = useState<MoodId>('redpower_frost');
  const [couponCode, setCouponCode] = useState('RP25');
  const [discountEgp, setDiscountEgp] = useState(25);
  const [subtitleText, setSubtitleText] = useState('على شحن شدات ببجي');
  const [useRecommendedPrice, setUseRecommendedPrice] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mood = MOODS.find((m) => m.id === moodId) ?? MOODS[0];
  const safeCode = couponCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '') || 'RP25';

  // Generate real scannable QR code
  useEffect(() => {
    let active = true;
    const url =
      templateId === 'coupon_qr'
        ? `https://redpowe.app/?coupon=${encodeURIComponent(safeCode)}`
        : 'https://redpowe.app/';
    void QRCode.toDataURL(url, {
      width: 420,
      margin: 1,
      color: { dark: '#0F172A', light: '#FFFFFF' },
    })
      .then((data) => {
        if (active) setQrDataUrl(data);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [templateId, safeCode]);

  // Render exact Red Power Signature 1200x630 HD Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cancelled = false;
    const W = 1200;
    const H = 630;
    canvas.width = W;
    canvas.height = H;

    const draw = async () => {
      const [
        rpLogo,
        pubgLogo,
        heroChar,
        cardA,
        cardB,
        cardC,
        ucPile,
        ucSmall,
        qrImg,
        payWe,
        payEand,
        payOrange,
        payVoda,
        payInsta,
      ] = await Promise.all([
        loadImg(RED_POWER_LOGO_ASSET),
        loadImg(mood.isLight ? PUBG_LOGO_DARK_ASSET : PUBG_LOGO_WHITE_ASSET),
        loadImg(templateId === 'kr_prices_qr' ? PUBG_KR_MYTHIC_ASSET : PUBG_GLOBAL_HELMET_ASSET),
        loadImg(PUBG_OFFICIAL_PHARAOH_ASSET),
        loadImg(PUBG_OFFICIAL_SQUAD_ASSET),
        loadImg(PUBG_OFFICIAL_SUBZERO_ASSET),
        loadImg(UC_8100_ASSET),
        loadImg(UC_600_ASSET),
        qrDataUrl ? loadImg(qrDataUrl) : Promise.resolve(null),
        loadImg(weLogo),
        loadImg(eandLogo),
        loadImg(orangeLogo),
        loadImg(vodafoneLogo),
        loadImg(instapayLogo),
      ]);

      if (cancelled) return;

      // 1. Airy Signature Gradient Backdrop
      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, mood.bg1);
      bg.addColorStop(1, mood.bg2);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Soft ambient glow behind hero character
      const glow = ctx.createRadialGradient(255, 360, 20, 255, 360, 340);
      glow.addColorStop(0, mood.isLight ? 'rgba(153, 15, 23, 0.08)' : `${mood.accent}24`);
      glow.addColorStop(1, 'transparent');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 620, H);

      // 2. Top-Left Signature Brand Header Ribbon (RED POWER | PUBG MOBILE)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(42, 24);
      ctx.lineTo(192, 24);
      ctx.lineTo(176, 70);
      ctx.lineTo(26, 70);
      ctx.closePath();
      ctx.fillStyle = '#0E131F';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(42, 24);
      ctx.lineTo(54, 24);
      ctx.lineTo(38, 70);
      ctx.lineTo(26, 70);
      ctx.closePath();
      ctx.fillStyle = '#990F17';
      ctx.fill();
      if (rpLogo) {
        ctx.drawImage(rpLogo, 62, 34, 102, 26);
      } else {
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '900 18px Cairo, sans-serif';
        ctx.fillText('RED POWER', 68, 53);
      }
      ctx.fillStyle = mood.isLight ? 'rgba(15,23,42,0.18)' : 'rgba(255,255,255,0.22)';
      ctx.fillRect(204, 30, 1.5, 34);
      if (pubgLogo) {
        ctx.drawImage(pubgLogo, 220, 30, 50, 34);
      }
      ctx.restore();

      // 3. Left Character + Fanned Cards + UC Coin Stacks Composition
      const drawFannedCard = (
        img: HTMLImageElement | null,
        cx: number,
        cy: number,
        cw: number,
        ch: number,
        angle: number,
      ) => {
        if (!img) return;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angle);
        ctx.shadowColor = 'rgba(15, 23, 42, 0.22)';
        ctx.shadowBlur = 18;
        ctx.shadowOffsetY = 8;
        drawRoundedRect(ctx, -cw / 2, -ch / 2, cw, ch, 18);
        ctx.clip();
        ctx.drawImage(img, -cw / 2, -ch / 2, cw, ch);
        ctx.restore();
      };

      drawFannedCard(cardB, 250, 215, 165, 118, -0.02);
      drawFannedCard(cardA, 128, 308, 134, 198, -0.11);
      drawFannedCard(cardC, 365, 310, 134, 198, 0.1);

      if (heroChar) {
        ctx.save();
        ctx.shadowColor = 'rgba(15,23,42,0.25)';
        ctx.shadowBlur = 24;
        ctx.drawImage(heroChar, 70, 165, 345, 430);
        ctx.restore();
      }
      if (ucPile) {
        ctx.drawImage(ucPile, 28, 438, 152, 148);
        ctx.drawImage(ucPile, 340, 466, 122, 118);
      }
      if (ucSmall) {
        ctx.drawImage(ucSmall, 355, 142, 108, 96);
      }

      // Helper: Payment Logos White Pill Strip
      const drawPaymentStrip = (x: number, y: number, w: number, h: number) => {
        ctx.save();
        ctx.shadowColor = mood.isLight ? 'rgba(15,23,42,0.06)' : 'rgba(0,0,0,0.35)';
        ctx.shadowBlur = 16;
        ctx.shadowOffsetY = 5;
        drawRoundedRect(ctx, x, y, w, h, 18);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = 'rgba(15,23,42,0.08)';
        ctx.lineWidth = 1;
        ctx.stroke();

        const logos = [payWe, payEand, payOrange, payVoda, payInsta];
        const slotW = (w - 28) / logos.length;
        logos.forEach((logo, idx) => {
          if (!logo) return;
          const maxH = h - 18;
          const maxW = slotW - 14;
          const ratio = Math.min(maxW / Math.max(1, logo.width), maxH / Math.max(1, logo.height));
          const dw = logo.width * ratio;
          const dh = logo.height * ratio;
          const lx = x + 14 + idx * slotW + (slotW - dw) / 2;
          const ly = y + (h - dh) / 2;
          ctx.drawImage(logo, lx, ly, dw, dh);
        });
        ctx.restore();
      };

      // Helper: QR Scan Floating Box (matches Images 1, 2, 4)
      const drawQrScanCard = (x: number, y: number, w: number, h: number, subLine: string) => {
        ctx.save();
        ctx.shadowColor = mood.isLight ? 'rgba(15,23,42,0.08)' : 'rgba(0,0,0,0.4)';
        ctx.shadowBlur = 20;
        ctx.shadowOffsetY = 8;
        drawRoundedRect(ctx, x, y, w, h, 22);
        ctx.fillStyle = mood.cardBg;
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = mood.cardBorder;
        ctx.lineWidth = 1.4;
        ctx.stroke();

        const qrSize = h - 22;
        if (qrImg) {
          drawRoundedRect(ctx, x + w - qrSize - 12, y + 11, qrSize, qrSize, 12);
          ctx.fillStyle = '#FFFFFF';
          ctx.fill();
          ctx.drawImage(qrImg, x + w - qrSize - 8, y + 15, qrSize - 8, qrSize - 8);
        }

        ctx.direction = 'rtl';
        ctx.textAlign = 'right';
        const tx = x + w - qrSize - 24;
        ctx.fillStyle = mood.ink;
        ctx.font = '900 18px Cairo, sans-serif';
        ctx.fillText('امسح الكود واشحن فوراً', tx, y + 40);

        ctx.fillStyle = mood.muted;
        ctx.font = '700 13px Cairo, sans-serif';
        ctx.fillText(subLine, tx, y + 66);

        ctx.fillStyle = mood.accent;
        ctx.font = '900 13px Cairo, sans-serif';
        ctx.fillText('Red Power Egypt', tx, y + 90);
        ctx.restore();
      };

      // ================================================================
      // TEMPLATE 1: NOTCHED QR DISCOUNT TICKET (Matches Uploaded Image 3!)
      // ================================================================
      if (templateId === 'coupon_qr') {
        const cx = 568;
        const cy = 78;
        const cw = 576;
        const ch = 472;
        const tearY = cy + ch - 110;

        ctx.save();
        ctx.shadowColor = mood.isLight ? 'rgba(15,23,42,0.10)' : 'rgba(0,0,0,0.45)';
        ctx.shadowBlur = 32;
        ctx.shadowOffsetY = 12;
        drawRoundedRect(ctx, cx, cy, cw, ch, 30);
        ctx.fillStyle = mood.cardBg;
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = mood.cardBorder;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Side semicircular ticket notches
        ctx.fillStyle = mood.bg2;
        ctx.beginPath();
        ctx.arc(cx, tearY, 15, 0, Math.PI * 2);
        ctx.arc(cx + cw, tearY, 15, 0, Math.PI * 2);
        ctx.fill();

        // Dashed ticket divider line
        ctx.strokeStyle = mood.isLight ? 'rgba(15,23,42,0.14)' : 'rgba(255,255,255,0.18)';
        ctx.setLineDash([7, 7]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx + 22, tearY);
        ctx.lineTo(cx + cw - 22, tearY);
        ctx.stroke();
        ctx.setLineDash([]);

        // Center Large QR Box
        const qrBoxSize = 186;
        const qrX = cx + (cw - qrBoxSize) / 2;
        const qrY = cy + 28;
        ctx.shadowColor = 'rgba(15,23,42,0.12)';
        ctx.shadowBlur = 22;
        ctx.shadowOffsetY = 8;
        drawRoundedRect(ctx, qrX, qrY, qrBoxSize, qrBoxSize, 24);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = 'rgba(15,23,42,0.08)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        if (qrImg) {
          ctx.drawImage(qrImg, qrX + 14, qrY + 14, qrBoxSize - 28, qrBoxSize - 28);
        }

        // Bold "خصم 25 ج.م"
        const centerX = cx + cw / 2;
        ctx.direction = 'rtl';
        ctx.textAlign = 'center';
        ctx.font = '900 44px Cairo, sans-serif';
        ctx.fillStyle = mood.ink;
        const w1 = ctx.measureText('خصم ').width;
        const numStr = `${discountEgp} ج.م`;
        const w2 = ctx.measureText(numStr).width;
        const totalW = w1 + w2;
        ctx.textAlign = 'right';
        ctx.fillText('خصم ', centerX + totalW / 2, qrY + qrBoxSize + 52);
        ctx.fillStyle = mood.accent;
        ctx.fillText(numStr, centerX + totalW / 2 - w1, qrY + qrBoxSize + 52);

        // Subtitle
        ctx.textAlign = 'center';
        ctx.fillStyle = mood.muted;
        ctx.font = '700 17px Cairo, sans-serif';
        ctx.fillText(subtitleText.trim() || 'على شحن شدات ببجي', centerX, qrY + qrBoxSize + 82);

        // Code Pill + Label ("كود الخصم  [ RP25 ]")
        const pillW = 132;
        const pillH = 40;
        const pillX = centerX - 102;
        const pillY = qrY + qrBoxSize + 98;
        drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 12);
        ctx.fillStyle = mood.isLight ? 'rgba(153,15,23,0.07)' : 'rgba(224,62,71,0.16)';
        ctx.fill();
        ctx.strokeStyle = mood.isLight ? 'rgba(153,15,23,0.28)' : 'rgba(242,132,137,0.35)';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.direction = 'ltr';
        ctx.textAlign = 'center';
        ctx.fillStyle = mood.accent;
        ctx.font = '900 22px "JetBrains Mono", Cairo, monospace';
        ctx.fillText(safeCode, pillX + pillW / 2, pillY + 28);

        ctx.direction = 'rtl';
        ctx.textAlign = 'right';
        ctx.fillStyle = mood.muted;
        ctx.font = '800 15px Cairo, sans-serif';
        ctx.fillText('كود الخصم', pillX + pillW + 84, pillY + 26);

        // Payment Logos Strip inside bottom ticket stub
        drawPaymentStrip(cx + 34, tearY + 24, cw - 68, 56);
        ctx.restore();
        return;
      }

      // ================================================================
      // TEMPLATE 2 & 3: GLOBAL / KR UC PRICE SHEETS + QR (Matches Images 1 & 2!)
      // ================================================================
      if (templateId === 'global_prices_qr' || templateId === 'kr_prices_qr') {
        const isKr = templateId === 'kr_prices_qr';
        const sheetRight = 1148;
        const sheetLeft = 472;

        ctx.direction = 'rtl';
        ctx.textAlign = 'center';
        const titleCenter = (sheetLeft + sheetRight) / 2;
        ctx.fillStyle = mood.ink;
        ctx.font = '900 40px Cairo, sans-serif';
        const titleHead = 'أسعار شدات ';
        const titleTail = isKr ? 'ببجي الكورية' : 'ببجي العالمية';
        const tw1 = ctx.measureText(titleHead).width;
        const tw2 = ctx.measureText(titleTail).width;
        ctx.textAlign = 'right';
        ctx.fillText(titleHead, titleCenter + (tw1 + tw2) / 2, 68);
        ctx.fillStyle = mood.accent;
        ctx.fillText(titleTail, titleCenter + (tw1 + tw2) / 2 - tw1, 68);

        ctx.textAlign = 'center';
        ctx.fillStyle = mood.muted;
        ctx.font = '700 16px Cairo, sans-serif';
        ctx.fillText(
          isKr
            ? 'شحن مباشر لنسخة PUBG Mobile KR بالـ ID فقط خلال 10–15 دقيقة'
            : 'شحن مباشر بالـ ID فقط · عروض مصر الحصرية بخصم فوري',
          titleCenter,
          100,
        );

        const items = isKr
          ? UC_KR_CATALOG.slice(0, 6).map((p, idx) => ({
              id: p.id,
              ucTitle: p.bonusUc > 0 ? `${p.ucAmount.toLocaleString('en-US')} + ${p.bonusUc} UC` : `${p.ucAmount} UC`,
              sub: p.bonusUc > 0 ? `الإجمالي ${(p.ucAmount + p.bonusUc).toLocaleString('en-US')} UC` : 'باقة البداية KR',
              price: p.priceEgp,
              orig: p.originalPriceEgp ?? 0,
              popular: idx === 2,
              art: p.imageSrc,
            }))
          : matrix.slice(0, 6).map((r) => {
              const p = useRecommendedPrice ? r.recommendedSellingPriceEgp : r.currentStorePriceEgp;
              return {
                id: r.packageId,
                ucTitle:
                  r.bonusUc > 0
                    ? `${r.ucAmount.toLocaleString('en-US')} + ${r.bonusUc} UC`
                    : `${r.ucAmount} UC`,
                sub: r.bonusUc > 0 ? `الإجمالي ${r.totalUc.toLocaleString('en-US')} UC` : 'شحن فوري',
                price: p,
                orig: r.egyptDirectAvgEgp > p ? r.egyptDirectAvgEgp : 0,
                popular: r.packageId === 'uc-660',
                art: PACK_ART[r.packageId] ?? UC_600_ASSET,
              };
            });

        const artImages = await Promise.all(items.map((it) => loadImg(it.art)));
        if (cancelled) return;

        const cols = 2;
        const gapX = 16;
        const gapY = 14;
        const cardW = (sheetRight - sheetLeft - gapX) / cols;
        const cardH = 82;
        const startY = 148;

        items.forEach((it, idx) => {
          const rowIdx = Math.floor(idx / 2);
          // RTL order: even idx on right column, odd idx on left column
          const colIdx = idx % 2 === 0 ? 1 : 0;
          const x = sheetLeft + colIdx * (cardW + gapX);
          const y = startY + rowIdx * (cardH + gapY);

          ctx.save();
          ctx.shadowColor = mood.isLight ? 'rgba(15,23,42,0.06)' : 'rgba(0,0,0,0.35)';
          ctx.shadowBlur = 16;
          ctx.shadowOffsetY = 6;
          drawRoundedRect(ctx, x, y, cardW, cardH, 20);
          ctx.fillStyle = mood.cardBg;
          ctx.fill();
          ctx.shadowColor = 'transparent';
          ctx.strokeStyle = it.popular ? mood.accent : mood.cardBorder;
          ctx.lineWidth = it.popular ? 1.8 : 1.1;
          ctx.stroke();

          if (it.popular) {
            drawRoundedRect(ctx, x + cardW - 96, y - 12, 82, 22, 11);
            ctx.fillStyle = mood.accent;
            ctx.fill();
            ctx.direction = 'rtl';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#FFFFFF';
            ctx.font = '800 11px Cairo, sans-serif';
            ctx.fillText('الأكثر طلباً', x + cardW - 55, y + 3);
          }

          // Price on right inside card
          ctx.direction = 'rtl';
          ctx.textAlign = 'right';
          ctx.fillStyle = mood.accent;
          ctx.font = '900 24px Cairo, sans-serif';
          ctx.fillText(`${it.price.toLocaleString('en-US')} ج.م`, x + cardW - 18, y + 40);

          if (it.orig > it.price) {
            const origStr = `${it.orig.toLocaleString('en-US')} ج.م`;
            ctx.fillStyle = mood.muted;
            ctx.font = '700 12px Cairo, sans-serif';
            ctx.fillText(origStr, x + cardW - 18, y + 62);
            const ow = ctx.measureText(origStr).width;
            ctx.strokeStyle = mood.muted;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(x + cardW - 18, y + 58);
            ctx.lineTo(x + cardW - 18 - ow, y + 58);
            ctx.stroke();
          } else {
            ctx.fillStyle = mood.muted;
            ctx.font = '700 11.5px Cairo, sans-serif';
            ctx.fillText('شحن فوري', x + cardW - 18, y + 62);
          }

          // UC Icon on left + UC Gold label
          const iconImg = artImages[idx];
          if (iconImg) {
            ctx.drawImage(iconImg, x + 12, y + 17, 48, 48);
          }
          ctx.direction = 'ltr';
          ctx.textAlign = 'left';
          ctx.fillStyle = mood.gold;
          ctx.font = '900 16px Cairo, sans-serif';
          ctx.fillText(it.ucTitle, x + 66, y + 38);

          ctx.direction = 'rtl';
          ctx.textAlign = 'left';
          ctx.fillStyle = mood.muted;
          ctx.font = '700 11.5px Cairo, sans-serif';
          ctx.fillText(it.sub, x + 66, y + 59);
          ctx.restore();
        });

        // Bottom Row: Payment Pill (left) + QR Scan Card (right)
        drawPaymentStrip(sheetLeft + 24, 486, 332, 52);
        ctx.direction = 'rtl';
        ctx.textAlign = 'center';
        ctx.fillStyle = mood.muted;
        ctx.font = '700 12.5px Cairo, sans-serif';
        ctx.fillText('تسليم 10–15 دقيقة · بدون كلمة مرور · متابعة لحظية', sheetLeft + 190, 562);

        drawQrScanCard(sheetRight - 294, 474, 294, 112, 'شحن مباشر بالـ ID فقط');
        return;
      }

      // ================================================================
      // TEMPLATE 4: OFFICIAL HERO PROMO + QR CARD (Matches Uploaded Image 4!)
      // ================================================================
      const rightX = 1138;
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.fillStyle = mood.ink;
      ctx.font = '900 50px Cairo, sans-serif';
      ctx.fillText('اشحن شدات ببجي موبايل', rightX, 118);
      ctx.fillStyle = mood.accent;
      ctx.fillText('بأمان تام وبسعر مصر', rightX, 178);
      ctx.fillText('الرسمي', rightX, 236);

      ctx.fillStyle = mood.muted;
      ctx.font = '700 18px Cairo, sans-serif';
      ctx.fillText('شحن مباشر لببجي العالمية والكورية بمعرف اللاعب فقط، مع تتبع', rightX, 282);
      ctx.fillText('فوري لكل طلب ودعم مباشر عبر واتساب.', rightX, 310);

      drawQrScanCard(594, 344, 544, 134, 'الدخول السريع للمتجر من موبايلك');
      drawPaymentStrip(594, 496, 544, 52);

      ctx.textAlign = 'center';
      ctx.fillStyle = mood.muted;
      ctx.font = '700 13px Cairo, sans-serif';
      ctx.fillText('تسليم 10–15 دقيقة · بدون كلمة مرور · إنستا باي والمحافظ المصرية', 866, 574);
    };

    void draw();
    return () => {
      cancelled = true;
    };
  }, [templateId, mood, matrix, couponCode, safeCode, discountEgp, subtitleText, useRecommendedPrice, qrDataUrl]);

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `redpower-${templateId}-${mood.id}.png`;
    a.click();
  };

  const handleCopyPng = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !navigator.clipboard || !('ClipboardItem' in window)) {
      handleDownloadPng();
      return;
    }
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        setCopiedKey('png');
        window.setTimeout(() => setCopiedKey(null), 1800);
      } catch {
        handleDownloadPng();
      }
    }, 'image/png');
  };

  const bannerText =
    templateId === 'coupon_qr'
      ? `🎟️ خصم فوري ${discountEgp} ج.م بكود ${safeCode} ${subtitleText} — اشحن الآن من Red Power Egypt!`
      : `⚡ أسعار شدات ببجي مصر الرسمية — شحن بالـ ID فقط وإنستا باي 0 عمولة · تسليم 10–15 دقيقة!`;

  return (
    <div data-testid="creative-studio-panel" className="mx-auto max-w-5xl space-y-4">
      {/* Centered Template Selector Bar (4 Red Power Signature QR Templates) */}
      <div className="rounded-[22px] border border-[#14171F]/10 bg-white/95 p-3 shadow-xs backdrop-blur-md dark:border-white/10 dark:bg-[#141822]/92">
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="flex items-center gap-2">
            <QrCode className="h-4.5 w-4.5 text-[#990F17] dark:text-[#F28489]" />
            <h3 className="font-display text-sm font-black text-[#0F172A] dark:text-[#F2F4F8]">
              استوديو بوسترات وكروت QR الرسمية (هوية Red Power الحقيقية)
            </h3>
          </div>
          <Tabs
            value={templateId}
            onChange={(_, val: TemplateId) => setTemplateId(val)}
            variant="scrollable"
            scrollButtons="auto"
            allowScrollButtonsMobile
            sx={{ '& .MuiTabs-flexContainer': { justifyContent: 'center' } }}
          >
            {TEMPLATES.map((t) => (
              <Tab key={t.id} value={t.id} label={t.labelAr} />
            ))}
          </Tabs>
        </div>
      </div>

      {/* Main 2-Column Studio (Right: Controls | Left: Live 1200x630 HD Canvas) */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Controls Column (5 cols) */}
        <MagicCard className="xl:col-span-5">
          <div className="space-y-4 p-4 sm:p-5">
            <div className="flex items-center justify-between border-b border-[#14171F]/8 pb-2.5 dark:border-white/10">
              <span className="inline-flex items-center gap-1.5 font-display text-xs font-black">
                <Palette className="h-4 w-4 text-[#990F17]" />
                <span>تخصيص الكارت والعرض</span>
              </span>
              <Chip size="small" color="primary" variant="outlined" label="1200 × 630 HD + QR" />
            </div>

            {templateId === 'coupon_qr' && (
              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="mb-1 block text-[10.5px] font-bold text-[#5B6478]">كود الخصم</span>
                  <input
                    type="text"
                    dir="ltr"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    className="font-mono-num min-h-[38px] w-full rounded-xl border border-[#14171F]/12 bg-[#F4F6FA] px-3 text-center text-xs font-black text-[#990F17] dark:border-white/12 dark:bg-[#1B202D] dark:text-[#F28489]"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[10.5px] font-bold text-[#5B6478]">قيمة الخصم (ج.م)</span>
                  <input
                    type="number"
                    dir="ltr"
                    min={1}
                    value={discountEgp}
                    onChange={(e) => setDiscountEgp(Math.max(1, Number(e.target.value) || 25))}
                    className="font-mono-num min-h-[38px] w-full rounded-xl border border-[#14171F]/12 bg-[#F4F6FA] px-3 text-center text-xs font-black dark:border-white/12 dark:bg-[#1B202D]"
                  />
                </label>
                <label className="col-span-2 block">
                  <span className="mb-1 block text-[10.5px] font-bold text-[#5B6478]">جملة العرض تحت السعر</span>
                  <input
                    type="text"
                    value={subtitleText}
                    onChange={(e) => setSubtitleText(e.target.value)}
                    className="min-h-[38px] w-full rounded-xl border border-[#14171F]/12 bg-[#F4F6FA] px-3 text-xs font-bold dark:border-white/12 dark:bg-[#1B202D]"
                  />
                </label>
              </div>
            )}

            {templateId === 'global_prices_qr' && (
              <label className="flex cursor-pointer items-center gap-2 rounded-2xl border border-[#14171F]/10 bg-[#F4F6FA] p-3 text-xs font-bold dark:border-white/10 dark:bg-[#1B202D]">
                <input
                  type="checkbox"
                  checked={useRecommendedPrice}
                  onChange={(e) => setUseRecommendedPrice(e.target.checked)}
                  className="accent-[#990F17]"
                />
                <span>استخدام الأسعار المقترحة من PricingEngine بدلاً من أسعار المتجر الحالية</span>
              </label>
            )}

            {/* Mood / Theme Selector */}
            <div>
              <span className="mb-2 block text-[10.5px] font-bold text-[#5B6478]">
                ثيم الألوان (الفاتح الرسمي أو الداكن الفاخر)
              </span>
              <div className="grid grid-cols-2 gap-2">
                {MOODS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMoodId(m.id)}
                    className={`tap-press rounded-2xl border p-2.5 text-right transition ${
                      moodId === m.id
                        ? 'border-[#990F17] bg-[#990F17]/[0.06] dark:bg-[#990F17]/20'
                        : 'border-[#14171F]/10 bg-[#F4F6FA] dark:border-white/10 dark:bg-[#1B202D]'
                    }`}
                  >
                    <div className="flex items-center gap-1">
                      {[m.bg1, m.cardBg, m.accent, m.gold].map((hex, i) => (
                        <span
                          key={i}
                          className="h-3.5 w-3.5 rounded-full border border-black/15"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                    <p className="mt-1.5 text-[11px] font-extrabold text-[#0F172A] dark:text-[#F2F4F8]">
                      {m.nameAr}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* Export & Handoff Actions */}
            <div className="grid grid-cols-2 gap-2 border-t border-[#14171F]/8 pt-3 dark:border-white/10">
              <ShimmerButton
                type="button"
                onClick={handleDownloadPng}
                className="col-span-2 min-h-[40px] w-full text-xs"
              >
                <Download className="h-4 w-4" />
                <span>تحميل الكارت HD PNG مع QR</span>
              </ShimmerButton>

              <button
                type="button"
                onClick={() => void handleCopyPng()}
                className="tap-press inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl border border-[#14171F]/12 bg-[#F4F6FA] px-3 text-xs font-extrabold dark:border-white/12 dark:bg-[#1B202D]"
              >
                {copiedKey === 'png' ? <Check className="h-3.5 w-3.5 text-[#15803D]" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedKey === 'png' ? 'تم النسخ!' : 'نسخ للواتساب'}</span>
              </button>

              <button
                type="button"
                onClick={() => onApplyBanner(bannerText)}
                className="tap-press inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl border border-[#14171F]/12 bg-[#F4F6FA] px-3 text-xs font-extrabold dark:border-white/12 dark:bg-[#1B202D]"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#9E741F]" />
                <span>اعتماد كبانر</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onHandoffToSocial(
                    `تسليم تصميم كارت «${TEMPLATES.find((t) => t.id === templateId)?.labelAr}» بالـ QR Code وشعارات الدفع للنشر الفوري.`,
                    { templateId, moodId, couponCode: safeCode, discountEgp },
                  )
                }
                className="tap-press col-span-2 inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl border border-[#15803D]/25 bg-[#15803D]/10 px-3 text-xs font-extrabold text-[#15803D] dark:text-[#86EFAC]"
              >
                <Send className="h-3.5 w-3.5" />
                <span>تسليم التصميم لقسم السوشيال ميديا</span>
              </button>
            </div>
          </div>
        </MagicCard>

        {/* Live 1200×630 HD Preview Column (7 cols) */}
        <MagicCard className="xl:col-span-7">
          <div className="flex h-full flex-col justify-between gap-3 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-display text-xs font-black">
                <Tag className="h-4 w-4 text-[#990F17]" />
                <span>معاينة الكارت النهائية (جاهز للنشر)</span>
              </span>
              <span className="text-[10.5px] font-bold text-[#64748B]">
                QR حقيقي يفتح redpowe.app فوراً
              </span>
            </div>

            <div className="overflow-hidden rounded-2xl border border-[#14171F]/10 bg-[#EDF1F7] shadow-md dark:border-white/12 dark:bg-[#0B0E14]">
              <canvas ref={canvasRef} className="block aspect-[1200/630] w-full object-contain" />
            </div>

            <p className="text-center text-[11px] font-semibold text-[#64748B] dark:text-[#94A0B4]">
              مستوحى مباشرة من هوية Red Power الرسمية: كروت بيضاء نظيفة + شعارات الدفع المصرية + QR Code قابل للمسح.
            </p>
          </div>
        </MagicCard>
      </div>
    </div>
  );
}
