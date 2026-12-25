import instapayLogo from '../assets/logos/instapay-1x.webp';
import vodafoneLogo from '../assets/logos/vodafone.svg';
import orangeLogo from '../assets/logos/orange.svg';
import eandLogo from '../assets/logos/eand.svg';
import weLogo from '../assets/logos/we.svg';
import {
  PUBG_GLOBAL_CLASSIC_ASSET,
  PUBG_GLOBAL_HELMET_ASSET,
  PUBG_KR_MYTHIC_ASSET,
  PUBG_LOGO_DARK_ASSET,
  PUBG_LOGO_WHITE_ASSET,
  RED_POWER_LIGHT_LOGO_ASSET,
  RED_POWER_LOGO_ASSET,
  formatEgp,
} from '../utils/storeData';

/* =====================================================================
   PROMO CARD DESIGN SYSTEM
   Shared skeleton for every style:
     [ RED POWER + PUBG logos ]
     ────────────── horizontal line (centered) ──────────────
     left: characters mix   |   right: offer card (discount, sentence, code)
   7 color themes × 8 card shapes = 56 ready styles
   ===================================================================== */

export type PromoThemeId =
  | 'redpower_qr'
  | 'crimson'
  | 'gold'
  | 'royal'
  | 'emerald'
  | 'mythic'
  | 'platinum'
  | 'sand';

export type PromoShapeId =
  | 'voucher'
  | 'ticket'
  | 'glass'
  | 'neon'
  | 'blade'
  | 'frame'
  | 'ribbon'
  | 'hud';

export interface PromoTheme {
  id: PromoThemeId;
  labelAr: string;
  swatch: string;
  isLight: boolean;
  bgFrom: string;
  bgTo: string;
  glow: string;
  accent: string;
  accent2: string;
  accentInk: string;
  ink: string;
  muted: string;
  cardFrom: string;
  cardTo: string;
  cardInk: string;
  cardMuted: string;
  cardBorder: string;
  codeBg: string;
  codeInk: string;
  codeBorder: string;
  pattern: string;
  chipBg: string;
  chipBorder: string;
}

export const PROMO_THEMES: readonly PromoTheme[] = [
  {
    id: 'redpower_qr',
    labelAr: 'ريد باور الفاتح + QR الرسمي',
    swatch: 'linear-gradient(135deg, #F4F7FB 0%, #990F17 100%)',
    isLight: true,
    bgFrom: '#EDF1F7',
    bgTo: '#F9FBFD',
    glow: 'rgba(153, 15, 23, 0.10)',
    accent: '#990F17',
    accent2: '#7A0B12',
    accentInk: '#FFFFFF',
    ink: '#0F172A',
    muted: '#64748B',
    cardFrom: '#FFFFFF',
    cardTo: '#FFFFFF',
    cardInk: '#0F172A',
    cardMuted: '#64748B',
    cardBorder: 'rgba(15, 23, 42, 0.09)',
    codeBg: '#FDF2F3',
    codeInk: '#990F17',
    codeBorder: 'rgba(153, 15, 23, 0.28)',
    pattern: 'rgba(15, 23, 42, 0.03)',
    chipBg: 'rgba(15, 23, 42, 0.05)',
    chipBorder: 'rgba(15, 23, 42, 0.12)',
  },
  {
    id: 'crimson',
    labelAr: 'أحمر ريد باور',
    swatch: 'linear-gradient(135deg, #1B0A10 0%, #FF3D4C 100%)',
    isLight: false,
    bgFrom: '#07090F',
    bgTo: '#2B080D',
    glow: 'rgba(255, 61, 76, 0.34)',
    accent: '#FF4655',
    accent2: '#B5141C',
    accentInk: '#1A0407',
    ink: '#FFFFFF',
    muted: '#C3CAD8',
    cardFrom: '#171C28',
    cardTo: '#0D1017',
    cardInk: '#FFFFFF',
    cardMuted: '#C2CAD9',
    cardBorder: 'rgba(255, 255, 255, 0.16)',
    codeBg: '#FFFFFF',
    codeInk: '#8C0C10',
    codeBorder: 'rgba(255, 255, 255, 0.9)',
    pattern: 'rgba(255, 255, 255, 0.05)',
    chipBg: 'rgba(255, 255, 255, 0.09)',
    chipBorder: 'rgba(255, 255, 255, 0.16)',
  },
  {
    id: 'gold',
    labelAr: 'ذهبي ملكي',
    swatch: 'linear-gradient(135deg, #1D1608 0%, #E8BC63 100%)',
    isLight: false,
    bgFrom: '#0B0906',
    bgTo: '#231A09',
    glow: 'rgba(232, 188, 99, 0.26)',
    accent: '#E8BC63',
    accent2: '#B8862B',
    accentInk: '#241804',
    ink: '#FFF8E7',
    muted: '#D8CBAF',
    cardFrom: '#1E1910',
    cardTo: '#110E08',
    cardInk: '#FFF6E2',
    cardMuted: '#DACDB2',
    cardBorder: 'rgba(232, 188, 99, 0.36)',
    codeBg: '#F5D98F',
    codeInk: '#2A1C04',
    codeBorder: '#FFE9B8',
    pattern: 'rgba(255, 225, 160, 0.055)',
    chipBg: 'rgba(232, 188, 99, 0.14)',
    chipBorder: 'rgba(232, 188, 99, 0.32)',
  },
  {
    id: 'royal',
    labelAr: 'أزرق ملكي',
    swatch: 'linear-gradient(135deg, #081226 0%, #6FAEFF 100%)',
    isLight: false,
    bgFrom: '#060A16',
    bgTo: '#0E2148',
    glow: 'rgba(90, 162, 255, 0.30)',
    accent: '#6FAEFF',
    accent2: '#2A66E8',
    accentInk: '#051428',
    ink: '#FFFFFF',
    muted: '#BCCBE6',
    cardFrom: '#111C36',
    cardTo: '#0A1224',
    cardInk: '#FFFFFF',
    cardMuted: '#BCCBE8',
    cardBorder: 'rgba(111, 174, 255, 0.34)',
    codeBg: '#DCEBFF',
    codeInk: '#0D2550',
    codeBorder: '#9AC5FF',
    pattern: 'rgba(140, 190, 255, 0.06)',
    chipBg: 'rgba(111, 174, 255, 0.14)',
    chipBorder: 'rgba(111, 174, 255, 0.32)',
  },
  {
    id: 'emerald',
    labelAr: 'أخضر تكتيكي',
    swatch: 'linear-gradient(135deg, #06160F 0%, #45E6A2 100%)',
    isLight: false,
    bgFrom: '#05100B',
    bgTo: '#0B2A1B',
    glow: 'rgba(59, 227, 155, 0.26)',
    accent: '#45E6A2',
    accent2: '#0E9F6E',
    accentInk: '#032519',
    ink: '#F1FFF8',
    muted: '#B5D6C6',
    cardFrom: '#0E2319',
    cardTo: '#07140E',
    cardInk: '#F2FFF9',
    cardMuted: '#B4D6C5',
    cardBorder: 'rgba(69, 230, 162, 0.30)',
    codeBg: '#D6FFE9',
    codeInk: '#063D28',
    codeBorder: '#76F2C0',
    pattern: 'rgba(120, 255, 190, 0.05)',
    chipBg: 'rgba(69, 230, 162, 0.12)',
    chipBorder: 'rgba(69, 230, 162, 0.30)',
  },
  {
    id: 'mythic',
    labelAr: 'بنفسجي ميثيك',
    swatch: 'linear-gradient(135deg, #150826 0%, #D79BFF 100%)',
    isLight: false,
    bgFrom: '#0B0616',
    bgTo: '#2A0F4A',
    glow: 'rgba(201, 139, 255, 0.30)',
    accent: '#D79BFF',
    accent2: '#8B3DFF',
    accentInk: '#22073D',
    ink: '#FFFFFF',
    muted: '#D3C1EC',
    cardFrom: '#1B1032',
    cardTo: '#0E071D',
    cardInk: '#FFFFFF',
    cardMuted: '#CFBEEA',
    cardBorder: 'rgba(215, 155, 255, 0.34)',
    codeBg: '#F1E2FF',
    codeInk: '#3A1070',
    codeBorder: '#DD9BFF',
    pattern: 'rgba(205, 150, 255, 0.06)',
    chipBg: 'rgba(215, 155, 255, 0.14)',
    chipBorder: 'rgba(215, 155, 255, 0.32)',
  },
  {
    id: 'platinum',
    labelAr: 'بلاتيني فاتح',
    swatch: 'linear-gradient(135deg, #FFFFFF 0%, #C9D2E0 100%)',
    isLight: true,
    bgFrom: '#F8FAFD',
    bgTo: '#DCE3EE',
    glow: 'rgba(194, 23, 31, 0.16)',
    accent: '#C2171F',
    accent2: '#8C0C10',
    accentInk: '#FFFFFF',
    ink: '#111726',
    muted: '#4B566B',
    cardFrom: '#FFFFFF',
    cardTo: '#EEF2F8',
    cardInk: '#0F1420',
    cardMuted: '#4A566C',
    cardBorder: 'rgba(15, 20, 32, 0.16)',
    codeBg: '#151A26',
    codeInk: '#FFFFFF',
    codeBorder: '#151A26',
    pattern: 'rgba(15, 23, 40, 0.05)',
    chipBg: 'rgba(15, 20, 32, 0.06)',
    chipBorder: 'rgba(15, 20, 32, 0.14)',
  },
  {
    id: 'sand',
    labelAr: 'رملي ذهبي فاتح',
    swatch: 'linear-gradient(135deg, #FFF7E6 0%, #C79B4A 100%)',
    isLight: true,
    bgFrom: '#FCF7EC',
    bgTo: '#EADFC6',
    glow: 'rgba(191, 141, 45, 0.22)',
    accent: '#8A5E0D',
    accent2: '#6E4A07',
    accentInk: '#FFFFFF',
    ink: '#241A0A',
    muted: '#5C4B2E',
    cardFrom: '#FFFDF7',
    cardTo: '#F4EAD4',
    cardInk: '#211807',
    cardMuted: '#5A4829',
    cardBorder: 'rgba(138, 94, 13, 0.38)',
    codeBg: '#2B1E06',
    codeInk: '#FFE9B0',
    codeBorder: '#2B1E06',
    pattern: 'rgba(120, 85, 25, 0.06)',
    chipBg: 'rgba(138, 94, 13, 0.08)',
    chipBorder: 'rgba(138, 94, 13, 0.28)',
  },
];

export const PROMO_SHAPES: ReadonlyArray<{
  id: PromoShapeId;
  labelAr: string;
  descAr: string;
}> = [
  { id: 'voucher', labelAr: 'كوبون', descAr: 'قسيمة بجانب مثقّب وخط قطع' },
  { id: 'ticket', labelAr: 'تذكرة', descAr: 'تذكرة بجزء سفلي للكود' },
  { id: 'glass', labelAr: 'زجاجي', descAr: 'بطاقة زجاجية شفافة بلمعة' },
  { id: 'neon', labelAr: 'نيون', descAr: 'حواف مضيئة بتوهج' },
  { id: 'blade', labelAr: 'زاوية حادة', descAr: 'زوايا مشطوفة وحدّ حاد' },
  { id: 'frame', labelAr: 'إطار مزدوج', descAr: 'إطار خارجي وداخلي' },
  { id: 'ribbon', labelAr: 'شريط جانبي', descAr: 'شريط لوني على الجانب' },
  { id: 'hud', labelAr: 'HUD تكتيكي', descAr: 'لوحة تكتيكية بزوايا وأقواس' },
];

export const PROMO_THEME_MAP: Record<PromoThemeId, PromoTheme> = PROMO_THEMES.reduce(
  (acc, t) => {
    acc[t.id] = t;
    return acc;
  },
  {} as Record<PromoThemeId, PromoTheme>,
);

export interface PromoCardParams {
  code: string;
  titleAr: string;
  descriptionAr: string;
  discountEgp: number;
  minOrderEgp: number;
  conditionLabel: string;
  themeId: PromoThemeId;
  shapeId: PromoShapeId;
  artSrc: string;
  companions?: readonly string[];
  includeQr?: boolean;
  qrDataUrl?: string;
}

const W = 1200;
const H = 630;
const CARD = { x: 578, y: 126, w: 594, h: 470 };
const FONT_AR = '"Cairo", "Tajawal", "Segoe UI", sans-serif';
const FONT_MONO = '"JetBrains Mono", "Cairo", monospace';

type Ctx2D = CanvasRenderingContext2D;

const imageCache = new Map<string, Promise<HTMLImageElement | null>>();

function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  if (!src.startsWith('data:')) {
    const cached = imageCache.get(src);
    if (cached) return cached;
  }
  const p = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
  if (!src.startsWith('data:')) imageCache.set(src, p);
  return p;
}

let fontsPromise: Promise<void> | null = null;
function ensureFonts(): Promise<void> {
  if (fontsPromise) return fontsPromise;
  if (typeof document === 'undefined' || !('fonts' in document)) {
    fontsPromise = Promise.resolve();
    return fontsPromise;
  }
  fontsPromise = Promise.all([
    document.fonts.load(`800 60px ${FONT_AR}`),
    document.fonts.load(`700 27px ${FONT_AR}`),
    document.fonts.load(`600 16px ${FONT_AR}`),
    document.fonts.load(`800 30px ${FONT_MONO}`),
    document.fonts.load(`600 13px ${FONT_MONO}`),
  ])
    .then(() => document.fonts.ready)
    .then(() => undefined)
    .catch(() => undefined);
  return fontsPromise;
}

function roundRectPath(ctx: Ctx2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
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

function chamferPath(
  ctx: Ctx2D,
  x: number,
  y: number,
  w: number,
  h: number,
  cuts: { tl?: number; tr?: number; br?: number; bl?: number },
) {
  const tl = cuts.tl ?? 0;
  const tr = cuts.tr ?? 0;
  const br = cuts.br ?? 0;
  const bl = cuts.bl ?? 0;
  ctx.beginPath();
  ctx.moveTo(x + tl, y);
  ctx.lineTo(x + w - tr, y);
  if (tr) ctx.lineTo(x + w, y + tr);
  ctx.lineTo(x + w, y + h - br);
  if (br) ctx.lineTo(x + w - br, y + h);
  ctx.lineTo(x + bl, y + h);
  if (bl) ctx.lineTo(x, y + h - bl);
  ctx.lineTo(x, y + tl);
  if (tl) ctx.lineTo(x + tl, y);
  ctx.closePath();
}

function setFont(ctx: Ctx2D, weight: number, size: number, mono = false) {
  ctx.font = `${weight} ${size}px ${mono ? FONT_MONO : FONT_AR}`;
}

function setLetterSpacing(ctx: Ctx2D, value: string) {
  try {
    (ctx as Ctx2D & { letterSpacing?: string }).letterSpacing = value;
  } catch {
    /* ignore unsupported */
  }
}

function measureCtx(ctx: Ctx2D, text: string): number {
  return ctx.measureText(text).width;
}

function isCutoutSrc(src: string): boolean {
  const s = src.toLowerCase();
  return (
    s.endsWith('.png') ||
    s.endsWith('.webp') ||
    s.startsWith('data:image/png') ||
    s.startsWith('data:image/webp')
  );
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const TICKET_PERF_Y = CARD.y + CARD.h - 96;

/* ------------------------------ BACKGROUND ------------------------------ */

function drawBackground(ctx: Ctx2D, theme: PromoTheme) {
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, theme.bgFrom);
  bg.addColorStop(1, theme.bgTo);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Soft accent glow behind the character zone
  const glowL = ctx.createRadialGradient(290, 372, 24, 290, 372, 450);
  glowL.addColorStop(0, theme.glow);
  glowL.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glowL;
  ctx.fillRect(0, 100, 660, 530);

  // Secondary glow near the card corner
  ctx.save();
  ctx.globalAlpha = 0.5;
  const glowR = ctx.createRadialGradient(1030, 170, 10, 1030, 170, 380);
  glowR.addColorStop(0, theme.glow);
  glowR.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glowR;
  ctx.fillRect(600, 0, 600, 560);
  ctx.restore();

  // Diagonal hatch pattern over the whole canvas
  ctx.save();
  ctx.strokeStyle = theme.pattern;
  ctx.lineWidth = 1.5;
  for (let i = -H; i < W + H; i += 54) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + H, H);
    ctx.stroke();
  }
  ctx.restore();

  // Concentric tactical rings behind the characters
  ctx.save();
  ctx.strokeStyle = theme.pattern;
  ctx.lineWidth = 2;
  [176, 250, 328].forEach((r, i) => {
    ctx.globalAlpha = 1 - i * 0.22;
    ctx.beginPath();
    ctx.arc(292, 382, r, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.restore();

  // Bottom grounding fade
  const fade = ctx.createLinearGradient(0, H - 130, 0, H);
  fade.addColorStop(0, 'rgba(0, 0, 0, 0)');
  fade.addColorStop(
    1,
    theme.isLight ? 'rgba(40, 46, 66, 0.10)' : 'rgba(0, 0, 0, 0.38)',
  );
  ctx.fillStyle = fade;
  ctx.fillRect(0, H - 130, W, 130);
}

/* -------------------------------- HEADER -------------------------------- */

async function drawHeader(ctx: Ctx2D, theme: PromoTheme) {
  const cx = W / 2;
  const centerY = 50;
  const [rpLogo, pubgLogo] = await Promise.all([
    loadImageElement(theme.isLight ? RED_POWER_LIGHT_LOGO_ASSET : RED_POWER_LOGO_ASSET),
    loadImageElement(theme.isLight ? PUBG_LOGO_DARK_ASSET : PUBG_LOGO_WHITE_ASSET),
  ]);

  const rpH = 40;
  const pubgH = 44;
  const gap = 24;
  const divW = 2;
  const rpW = rpLogo ? (rpLogo.width / Math.max(1, rpLogo.height)) * rpH : 150;
  const pubgW = pubgLogo ? (pubgLogo.width / Math.max(1, pubgLogo.height)) * pubgH : 44;
  const totalW = rpW + gap + divW + gap + pubgW;
  const startX = cx - totalW / 2;

  ctx.save();
  ctx.shadowColor = theme.isLight ? 'rgba(255, 255, 255, 0.9)' : 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 3;

  if (rpLogo) {
    ctx.drawImage(rpLogo, startX, centerY - rpH / 2, rpW, rpH);
  }

  // Vertical separator between the two logos
  const divX = startX + rpW + gap;
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = hexToRgba(theme.accent, 0.85);
  roundRectPath(ctx, divX, centerY - 15, divW, 30, 1);
  ctx.fill();

  ctx.shadowColor = theme.isLight ? 'rgba(255, 255, 255, 0.9)' : 'rgba(0, 0, 0, 0.45)';
  if (pubgLogo) {
    ctx.drawImage(pubgLogo, divX + divW + gap, centerY - pubgH / 2, pubgW, pubgH);
  }
  ctx.restore();

  // Centered horizontal gradient line under the logos
  const lineY = 100;
  const lg = ctx.createLinearGradient(56, 0, W - 56, 0);
  lg.addColorStop(0, hexToRgba(theme.accent, 0));
  lg.addColorStop(0.18, hexToRgba(theme.accent, 0.45));
  lg.addColorStop(0.5, hexToRgba(theme.accent, 1));
  lg.addColorStop(0.82, hexToRgba(theme.accent, 0.45));
  lg.addColorStop(1, hexToRgba(theme.accent, 0));
  ctx.save();
  ctx.strokeStyle = lg;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(56, lineY);
  ctx.lineTo(W - 56, lineY);
  ctx.stroke();
  ctx.restore();

  // Center diamond on the line
  ctx.save();
  ctx.translate(cx, lineY);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = theme.accent;
  ctx.fillRect(-6, -6, 12, 12);
  ctx.strokeStyle = theme.isLight ? 'rgba(255, 255, 255, 0.95)' : 'rgba(8, 10, 16, 0.85)';
  ctx.lineWidth = 2;
  ctx.strokeRect(-6, -6, 12, 12);
  ctx.restore();
}

/* ------------------------------ CHARACTERS ------------------------------ */

function drawCharacterContain(
  ctx: Ctx2D,
  img: HTMLImageElement,
  box: { x: number; y: number; w: number; h: number },
  opts: { alpha?: number; flip?: boolean; shadow?: boolean; isLight?: boolean } = {},
) {
  const sc = Math.min(box.w / img.width, box.h / img.height);
  const dw = img.width * sc;
  const dh = img.height * sc;
  ctx.save();
  ctx.globalAlpha = opts.alpha ?? 1;
  if (opts.shadow) {
    ctx.shadowColor = opts.isLight ? 'rgba(24, 32, 52, 0.30)' : 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 34;
    ctx.shadowOffsetY = 14;
  }
  const dx = box.x + (box.w - dw) / 2;
  const dy = box.y + box.h - dh;
  if (opts.flip) {
    ctx.translate(dx + dw / 2, dy + dh / 2);
    ctx.scale(-1, 1);
    ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
  } else {
    ctx.drawImage(img, dx, dy, dw, dh);
  }
  ctx.restore();
}

function drawArtPanel(
  ctx: Ctx2D,
  img: HTMLImageElement,
  box: { x: number; y: number; w: number; h: number },
  theme: PromoTheme,
) {
  const r = 30;
  ctx.save();
  ctx.shadowColor = theme.isLight ? 'rgba(24, 32, 52, 0.28)' : 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 16;
  ctx.fillStyle = '#0B0E15';
  roundRectPath(ctx, box.x, box.y, box.w, box.h, r);
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRectPath(ctx, box.x, box.y, box.w, box.h, r);
  ctx.clip();
  const sc = Math.max(box.w / img.width, box.h / img.height);
  const dw = img.width * sc;
  const dh = img.height * sc;
  ctx.drawImage(img, box.x + (box.w - dw) / 2, box.y + (box.h - dh) / 2, dw, dh);
  const shade = ctx.createLinearGradient(0, box.y, 0, box.y + box.h);
  shade.addColorStop(0, 'rgba(0, 0, 0, 0.06)');
  shade.addColorStop(0.62, 'rgba(0, 0, 0, 0)');
  shade.addColorStop(1, 'rgba(0, 0, 0, 0.48)');
  ctx.fillStyle = shade;
  ctx.fillRect(box.x, box.y, box.w, box.h);
  const topLight = ctx.createLinearGradient(box.x, box.y, box.x + box.w, box.y + box.h);
  topLight.addColorStop(0, hexToRgba(theme.accent, 0.18));
  topLight.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = topLight;
  ctx.fillRect(box.x, box.y, box.w, box.h);
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = hexToRgba(theme.accent, 0.85);
  ctx.lineWidth = 2.5;
  roundRectPath(ctx, box.x + 1, box.y + 1, box.w - 2, box.h - 2, r - 1);
  ctx.stroke();
  ctx.restore();
}

async function drawCharacters(
  ctx: Ctx2D,
  theme: PromoTheme,
  artSrc: string,
  companionSrcs: readonly string[] = [],
) {
  const selected = artSrc || PUBG_GLOBAL_HELMET_ASSET;
  const selectedIsCutout = isCutoutSrc(selected);

  // Build the companion pool (cutout artworks only, never the selected one)
  const pool = [
    ...companionSrcs,
    PUBG_GLOBAL_CLASSIC_ASSET,
    PUBG_KR_MYTHIC_ASSET,
    PUBG_GLOBAL_HELMET_ASSET,
  ].filter((s, idx, arr) => s && isCutoutSrc(s) && s !== selected && arr.indexOf(s) === idx);
  const companions = pool.slice(0, 2);

  const [selImg, c1, c2] = await Promise.all([
    loadImageElement(selected),
    companions[0] ? loadImageElement(companions[0]) : Promise.resolve(null),
    companions[1] ? loadImageElement(companions[1]) : Promise.resolve(null),
  ]);

  // Grounding glow under the character group
  ctx.save();
  ctx.translate(298, 600);
  ctx.scale(1, 0.13);
  const floor = ctx.createRadialGradient(0, 0, 10, 0, 0, 270);
  floor.addColorStop(0, hexToRgba(theme.accent, 0.42));
  floor.addColorStop(1, hexToRgba(theme.accent, 0));
  ctx.fillStyle = floor;
  ctx.beginPath();
  ctx.arc(0, 0, 270, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (selectedIsCutout) {
    if (c1) {
      drawCharacterContain(
        ctx,
        c1,
        { x: 16, y: 292, w: 256, h: 312 },
        { alpha: 0.94, flip: true, shadow: true, isLight: theme.isLight },
      );
    }
    if (c2) {
      drawCharacterContain(
        ctx,
        c2,
        { x: 322, y: 274, w: 252, h: 326 },
        { alpha: 0.94, shadow: true, isLight: theme.isLight },
      );
    }
    if (selImg) {
      drawCharacterContain(
        ctx,
        selImg,
        { x: 96, y: 130, w: 440, h: 480 },
        { alpha: 1, shadow: true, isLight: theme.isLight },
      );
    }
    return;
  }

  // Selected artwork is a JPG scene: show it in a framed glass panel
  if (selImg) {
    drawArtPanel(ctx, selImg, { x: 52, y: 146, w: 490, h: 400 }, theme);
  }
  if (c1) {
    drawCharacterContain(
      ctx,
      c1,
      { x: 6, y: 292, w: 254, h: 322 },
      { alpha: 1, flip: true, shadow: true, isLight: theme.isLight },
    );
  }
  if (c2) {
    drawCharacterContain(
      ctx,
      c2,
      { x: 312, y: 258, w: 266, h: 352 },
      { alpha: 1, shadow: true, isLight: theme.isLight },
    );
  }
  if (!c1 && !c2) return;
}

/* -------------------------------- CARD --------------------------------- */

interface CardBox {
  left: number;
  right: number;
  top: number;
  bottom: number;
  codeInStub?: boolean;
}

function getCardBox(shapeId: PromoShapeId): CardBox {
  const { x, y, w, h } = CARD;
  switch (shapeId) {
    case 'voucher':
      return { left: x + 90, right: x + w - 30, top: y + 28, bottom: y + h - 24 };
    case 'ticket':
      return {
        left: x + 32,
        right: x + w - 32,
        top: y + 28,
        bottom: TICKET_PERF_Y - 20,
        codeInStub: true,
      };
    case 'glass':
      return { left: x + 34, right: x + w - 34, top: y + 34, bottom: y + h - 30 };
    case 'neon':
      return { left: x + 34, right: x + w - 34, top: y + 32, bottom: y + h - 30 };
    case 'blade':
      return { left: x + 46, right: x + w - 32, top: y + 38, bottom: y + h - 34 };
    case 'frame':
      return { left: x + 38, right: x + w - 38, top: y + 38, bottom: y + h - 36 };
    case 'ribbon':
      return { left: x + 46, right: x + w - 32, top: y + 30, bottom: y + h - 28 };
    case 'hud':
    default:
      return { left: x + 36, right: x + w - 34, top: y + 46, bottom: y + h - 32 };
  }
}

function drawCardLayer(theme: PromoTheme, shapeId: PromoShapeId): HTMLCanvasElement {
  const layer = document.createElement('canvas');
  layer.width = W;
  layer.height = H;
  const lc = layer.getContext('2d');
  if (!lc) return layer;

  const { x, y, w, h } = CARD;
  const cardGrad = lc.createLinearGradient(x, y, x + w, y + h);
  cardGrad.addColorStop(0, theme.cardFrom);
  cardGrad.addColorStop(1, theme.cardTo);

  const accentGrad = (x0: number, y0: number, x1: number, y1: number) => {
    const g = lc.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, theme.accent);
    g.addColorStop(1, theme.accent2);
    return g;
  };

  const withShadow = (color: string, blur: number, offsetY: number) => {
    lc.shadowColor = color;
    lc.shadowBlur = blur;
    lc.shadowOffsetY = offsetY;
    lc.shadowOffsetX = 0;
  };
  const resetShadow = () => {
    lc.shadowColor = 'transparent';
    lc.shadowBlur = 0;
    lc.shadowOffsetY = 0;
  };
  const cardShadow = theme.isLight ? 'rgba(18, 26, 46, 0.24)' : 'rgba(0, 0, 0, 0.58)';

  if (shapeId === 'voucher') {
    const stubW = 64;
    const px = x + stubW;
    withShadow(cardShadow, 38, 18);
    roundRectPath(lc, x, y, w, h, 28);
    lc.fillStyle = cardGrad;
    lc.fill();
    resetShadow();

    // Accent stub on the left side
    lc.save();
    roundRectPath(lc, x, y, w, h, 28);
    lc.clip();
    lc.fillStyle = accentGrad(x, y, x + stubW, y + h);
    lc.fillRect(x, y, stubW, h);
    const stubShine = lc.createLinearGradient(x, y, x + stubW, y);
    stubShine.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
    stubShine.addColorStop(1, 'rgba(255, 255, 255, 0)');
    lc.fillStyle = stubShine;
    lc.fillRect(x, y, stubW, h);
    lc.restore();

    // Outline
    lc.save();
    lc.strokeStyle = theme.cardBorder;
    lc.lineWidth = 1.5;
    roundRectPath(lc, x + 0.75, y + 0.75, w - 1.5, h - 1.5, 27);
    lc.stroke();
    lc.restore();

    // Perforation dashed line
    lc.save();
    lc.strokeStyle = hexToRgba(theme.accentInk, 0.55);
    lc.lineWidth = 2;
    lc.setLineDash([7, 7]);
    lc.beginPath();
    lc.moveTo(px, y + 20);
    lc.lineTo(px, y + h - 20);
    lc.stroke();
    lc.restore();

    // Rotated brand text inside the stub
    lc.save();
    lc.translate(x + stubW / 2, y + h / 2);
    lc.rotate(-Math.PI / 2);
    setFont(lc, 800, 12, true);
    setLetterSpacing(lc, '3px');
    lc.fillStyle = theme.accentInk;
    lc.globalAlpha = 0.9;
    lc.textAlign = 'center';
    lc.textBaseline = 'middle';
    lc.fillText('RED POWER', 0, 1);
    setLetterSpacing(lc, '0px');
    lc.restore();

    // Punch the two notches (erase) at the perforation edges
    lc.save();
    lc.globalCompositeOperation = 'destination-out';
    [y, y + h].forEach((ny) => {
      lc.beginPath();
      lc.arc(px, ny, 13, 0, Math.PI * 2);
      lc.fill();
    });
    lc.restore();
  } else if (shapeId === 'ticket') {
    const perfY = TICKET_PERF_Y;
    withShadow(cardShadow, 38, 18);
    roundRectPath(lc, x, y, w, h, 26);
    lc.fillStyle = cardGrad;
    lc.fill();
    resetShadow();

    lc.save();
    roundRectPath(lc, x, y, w, h, 26);
    lc.clip();
    lc.fillStyle = accentGrad(x, perfY, x + w, y + h);
    lc.fillRect(x, perfY, w, y + h - perfY);
    lc.restore();

    lc.save();
    lc.strokeStyle = theme.cardBorder;
    lc.lineWidth = 1.5;
    roundRectPath(lc, x + 0.75, y + 0.75, w - 1.5, h - 1.5, 25);
    lc.stroke();
    lc.restore();

    lc.save();
    lc.strokeStyle = hexToRgba(theme.accentInk, 0.55);
    lc.lineWidth = 2;
    lc.setLineDash([8, 7]);
    lc.beginPath();
    lc.moveTo(x + 22, perfY);
    lc.lineTo(x + w - 22, perfY);
    lc.stroke();
    lc.restore();

    lc.save();
    lc.globalCompositeOperation = 'destination-out';
    [x, x + w].forEach((nx) => {
      lc.beginPath();
      lc.arc(nx, perfY, 13, 0, Math.PI * 2);
      lc.fill();
    });
    lc.restore();
  } else if (shapeId === 'glass') {
    const gTop = theme.isLight ? 'rgba(255, 255, 255, 0.88)' : 'rgba(255, 255, 255, 0.15)';
    const gBot = theme.isLight ? 'rgba(255, 255, 255, 0.54)' : 'rgba(255, 255, 255, 0.035)';
    withShadow(theme.isLight ? 'rgba(18, 26, 46, 0.26)' : theme.glow, 44, 18);
    roundRectPath(lc, x, y, w, h, 36);
    const glassGrad = lc.createLinearGradient(x, y, x + w, y + h);
    glassGrad.addColorStop(0, gTop);
    glassGrad.addColorStop(1, gBot);
    lc.fillStyle = glassGrad;
    lc.fill();
    resetShadow();

    lc.save();
    roundRectPath(lc, x, y, w, h, 36);
    lc.clip();
    // Accent tint in opposing corners
    const tintA = lc.createLinearGradient(x, y, x + w * 0.62, y + h * 0.7);
    tintA.addColorStop(0, hexToRgba(theme.accent, 0.20));
    tintA.addColorStop(1, hexToRgba(theme.accent, 0));
    lc.fillStyle = tintA;
    lc.fillRect(x, y, w, h);
    const tintB = lc.createLinearGradient(x + w, y + h, x + w * 0.35, y + h * 0.3);
    tintB.addColorStop(0, hexToRgba(theme.accent2, 0.16));
    tintB.addColorStop(1, hexToRgba(theme.accent2, 0));
    lc.fillStyle = tintB;
    lc.fillRect(x, y, w, h);
    // Specular diagonal band
    lc.fillStyle = theme.isLight ? 'rgba(255, 255, 255, 0.5)' : 'rgba(255, 255, 255, 0.06)';
    lc.beginPath();
    lc.moveTo(x + 96, y);
    lc.lineTo(x + 230, y);
    lc.lineTo(x + 108, y + h);
    lc.lineTo(x - 26, y + h);
    lc.closePath();
    lc.fill();
    lc.restore();

    // Outer + inner strokes
    lc.save();
    lc.strokeStyle = theme.isLight ? 'rgba(255, 255, 255, 0.95)' : 'rgba(255, 255, 255, 0.42)';
    lc.lineWidth = 2.5;
    roundRectPath(lc, x + 1.25, y + 1.25, w - 2.5, h - 2.5, 35);
    lc.stroke();
    lc.strokeStyle = hexToRgba(theme.accent, 0.38);
    lc.lineWidth = 1.2;
    roundRectPath(lc, x + 11, y + 11, w - 22, h - 22, 27);
    lc.stroke();
    // Top highlight
    lc.strokeStyle = theme.isLight ? 'rgba(255, 255, 255, 0.9)' : 'rgba(255, 255, 255, 0.55)';
    lc.lineWidth = 2;
    lc.lineCap = 'round';
    lc.beginPath();
    lc.moveTo(x + 54, y + 6);
    lc.lineTo(x + w - 64, y + 6);
    lc.stroke();
    lc.restore();
  } else if (shapeId === 'neon') {
    // Dark core with glowing accent border
    const neonFill = lc.createLinearGradient(x, y, x + w, y + h);
    neonFill.addColorStop(0, theme.isLight ? '#FFFFFF' : theme.cardFrom);
    neonFill.addColorStop(1, theme.isLight ? '#F4F6FB' : theme.cardTo);
    roundRectPath(lc, x, y, w, h, 28);
    lc.fillStyle = neonFill;
    lc.fill();

    lc.save();
    roundRectPath(lc, x, y, w, h, 28);
    lc.clip();
    const cornerGlow1 = lc.createRadialGradient(x + w - 40, y + 30, 10, x + w - 40, y + 30, 220);
    cornerGlow1.addColorStop(0, hexToRgba(theme.accent, 0.22));
    cornerGlow1.addColorStop(1, hexToRgba(theme.accent, 0));
    lc.fillStyle = cornerGlow1;
    lc.fillRect(x, y, w, h);
    const cornerGlow2 = lc.createRadialGradient(x + 40, y + h - 30, 10, x + 40, y + h - 30, 200);
    cornerGlow2.addColorStop(0, hexToRgba(theme.accent2, 0.18));
    cornerGlow2.addColorStop(1, hexToRgba(theme.accent2, 0));
    lc.fillStyle = cornerGlow2;
    lc.fillRect(x, y, w, h);
    lc.restore();

    // Neon glow stroke + crisp stroke
    lc.save();
    withShadow(theme.accent, 34, 0);
    lc.strokeStyle = theme.accent;
    lc.lineWidth = 3.5;
    roundRectPath(lc, x + 4, y + 4, w - 8, h - 8, 24);
    lc.stroke();
    resetShadow();
    lc.strokeStyle = theme.accent;
    lc.lineWidth = 2;
    roundRectPath(lc, x + 4, y + 4, w - 8, h - 8, 24);
    lc.stroke();
    lc.strokeStyle = hexToRgba(theme.accent2, 0.55);
    lc.lineWidth = 1.4;
    roundRectPath(lc, x + 13, y + 13, w - 26, h - 26, 18);
    lc.stroke();
    lc.restore();
  } else if (shapeId === 'blade') {
    const cuts = { tl: 46, tr: 10, br: 46, bl: 10 };
    withShadow(cardShadow, 38, 18);
    chamferPath(lc, x, y, w, h, cuts);
    lc.fillStyle = cardGrad;
    lc.fill();
    resetShadow();

    lc.save();
    chamferPath(lc, x, y, w, h, cuts);
    lc.clip();
    // Accent diagonal bars hugging the sharp cut corners
    lc.fillStyle = accentGrad(x, y, x + 120, y + 110);
    lc.beginPath();
    lc.moveTo(x + 46, y);
    lc.lineTo(x + 70, y);
    lc.lineTo(x + 16, y + 54);
    lc.lineTo(x, y + 46);
    lc.lineTo(x, y + 38);
    lc.closePath();
    lc.fill();
    lc.fillStyle = accentGrad(x + w - 120, y + h - 110, x + w, y + h);
    lc.beginPath();
    lc.moveTo(x + w - 46, y + h);
    lc.lineTo(x + w - 70, y + h);
    lc.lineTo(x + w - 16, y + h - 54);
    lc.lineTo(x + w, y + h - 46);
    lc.lineTo(x + w, y + h - 38);
    lc.closePath();
    lc.fill();
    // Speed slashes
    lc.strokeStyle = hexToRgba(theme.accent, 0.32);
    lc.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      lc.beginPath();
      lc.moveTo(x + w - 110 - i * 26, y + h);
      lc.lineTo(x + w - 10 - i * 26, y + h - 100);
      lc.stroke();
    }
    lc.restore();

    lc.save();
    lc.strokeStyle = theme.accent;
    lc.lineWidth = 2.5;
    chamferPath(lc, x + 1.25, y + 1.25, w - 2.5, h - 2.5, cuts);
    lc.stroke();
    lc.restore();
  } else if (shapeId === 'frame') {
    withShadow(cardShadow, 38, 18);
    roundRectPath(lc, x, y, w, h, 22);
    lc.fillStyle = cardGrad;
    lc.fill();
    resetShadow();

    lc.save();
    lc.strokeStyle = theme.accent;
    lc.lineWidth = 3;
    roundRectPath(lc, x + 1.5, y + 1.5, w - 3, h - 3, 21);
    lc.stroke();
    lc.strokeStyle = theme.cardBorder;
    lc.lineWidth = 1.6;
    roundRectPath(lc, x + 14, y + 14, w - 28, h - 28, 12);
    lc.stroke();
    // Inner corner accent dots
    lc.fillStyle = theme.accent;
    [
      [x + 14, y + 14],
      [x + w - 14, y + 14],
      [x + 14, y + h - 14],
      [x + w - 14, y + h - 14],
    ].forEach(([cx, cy]) => {
      lc.beginPath();
      lc.arc(cx, cy, 3.6, 0, Math.PI * 2);
      lc.fill();
    });
    lc.restore();
  } else if (shapeId === 'ribbon') {
    withShadow(cardShadow, 38, 18);
    roundRectPath(lc, x, y, w, h, 26);
    lc.fillStyle = cardGrad;
    lc.fill();
    resetShadow();

    lc.save();
    roundRectPath(lc, x, y, w, h, 26);
    lc.clip();
    // Soft accent wash behind the ribbon
    const wash = lc.createLinearGradient(x, y, x + 130, y);
    wash.addColorStop(0, hexToRgba(theme.accent, 0.16));
    wash.addColorStop(1, hexToRgba(theme.accent, 0));
    lc.fillStyle = wash;
    lc.fillRect(x, y, 130, h);
    // Main vertical ribbon bar + thin companion line
    lc.fillStyle = accentGrad(x, y + 30, x, y + h - 30);
    roundRectPath(lc, x + 18, y + 32, 12, h - 64, 6);
    lc.fill();
    lc.fillStyle = hexToRgba(theme.accent, 0.55);
    roundRectPath(lc, x + 38, y + 32, 3, h - 64, 1.5);
    lc.fill();
    // Ribbon end caps
    lc.fillStyle = theme.accent;
    lc.beginPath();
    lc.arc(x + 24, y + 32, 7, 0, Math.PI * 2);
    lc.fill();
    lc.beginPath();
    lc.arc(x + 24, y + h - 32, 7, 0, Math.PI * 2);
    lc.fill();
    lc.restore();

    lc.save();
    lc.strokeStyle = theme.cardBorder;
    lc.lineWidth = 1.6;
    roundRectPath(lc, x + 0.8, y + 0.8, w - 1.6, h - 1.6, 25);
    lc.stroke();
    lc.restore();
  } else {
    // hud — tactical panel
    const cuts = { tl: 26, tr: 0, br: 26, bl: 0 };
    withShadow(cardShadow, 38, 18);
    chamferPath(lc, x, y, w, h, cuts);
    lc.fillStyle = cardGrad;
    lc.fill();
    resetShadow();

    lc.save();
    chamferPath(lc, x, y, w, h, cuts);
    lc.clip();
    const hudTint = lc.createLinearGradient(x, y, x + w * 0.7, y + h * 0.6);
    hudTint.addColorStop(0, hexToRgba(theme.accent, 0.13));
    hudTint.addColorStop(1, hexToRgba(theme.accent, 0));
    lc.fillStyle = hudTint;
    lc.fillRect(x, y, w, h);
    // Fine horizontal scanlines near the top edge
    lc.strokeStyle = theme.pattern;
    lc.lineWidth = 1;
    for (let ly = y + 62; ly < y + 96; ly += 6) {
      lc.beginPath();
      lc.moveTo(x + 24, ly);
      lc.lineTo(x + w - 14, ly);
      lc.stroke();
    }
    // Edge ticks on the left side
    lc.strokeStyle = hexToRgba(theme.accent, 0.5);
    lc.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const ty = y + 150 + i * 36;
      lc.beginPath();
      lc.moveTo(x, ty);
      lc.lineTo(x + (i % 2 === 0 ? 13 : 7), ty);
      lc.stroke();
    }
    lc.restore();

    lc.save();
    lc.strokeStyle = theme.cardBorder;
    lc.lineWidth = 1.5;
    chamferPath(lc, x + 0.75, y + 0.75, w - 1.5, h - 1.5, cuts);
    lc.stroke();

    // Accent corner brackets
    lc.strokeStyle = theme.accent;
    lc.lineWidth = 4;
    lc.lineCap = 'square';
    lc.lineJoin = 'miter';
    lc.beginPath();
    lc.moveTo(x + w - 48, y + 2);
    lc.lineTo(x + w - 2, y + 2);
    lc.lineTo(x + w - 2, y + 48);
    lc.stroke();
    lc.beginPath();
    lc.moveTo(x + 48, y + h - 2);
    lc.lineTo(x + 2, y + h - 2);
    lc.lineTo(x + 2, y + h - 48);
    lc.stroke();
    lc.beginPath();
    lc.moveTo(x + 26, y + 1.5);
    lc.lineTo(x + 1.5, y + 26);
    lc.stroke();
    lc.beginPath();
    lc.moveTo(x + w - 26, y + h - 1.5);
    lc.lineTo(x + w - 1.5, y + h - 26);
    lc.stroke();

    // Micro mono label
    setFont(lc, 600, 11, true);
    setLetterSpacing(lc, '2px');
    lc.fillStyle = hexToRgba(theme.cardMuted, 0.75);
    lc.textAlign = 'left';
    lc.textBaseline = 'alphabetic';
    lc.fillText('RED POWER // OFFER', x + 36, y + 27);
    setLetterSpacing(lc, '0px');
    lc.restore();
  }

  return layer;
}

/* ---------------------------- CARD CONTENT ----------------------------- */

interface FittedText {
  lines: string[];
  fontSize: number;
  lineHeight: number;
}

function wrapTextLines(ctx: Ctx2D, text: string, maxWidth: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (!current || measureCtx(ctx, candidate) <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function fitWrapped(
  ctx: Ctx2D,
  text: string,
  maxWidth: number,
  opts: { weight: number; maxSize: number; minSize: number; maxLines: number },
): FittedText | null {
  const clean = text.trim();
  if (!clean) return null;
  for (let size = opts.maxSize; size >= opts.minSize; size--) {
    setFont(ctx, opts.weight, size, false);
    const lines = wrapTextLines(ctx, clean, maxWidth);
    if (lines.length <= opts.maxLines && lines.every((l) => measureCtx(ctx, l) <= maxWidth)) {
      return { lines, fontSize: size, lineHeight: Math.round(size * 1.38) };
    }
  }
  setFont(ctx, opts.weight, opts.minSize, false);
  const lines = wrapTextLines(ctx, clean, maxWidth).slice(0, opts.maxLines);
  if (lines.length === opts.maxLines) {
    const last = lines[opts.maxLines - 1];
    let trimmed = last;
    while (trimmed.length > 1 && measureCtx(ctx, `${trimmed}…`) > maxWidth) {
      trimmed = trimmed.slice(0, -1);
    }
    if (trimmed !== last) lines[opts.maxLines - 1] = `${trimmed}…`;
  }
  return { lines, fontSize: opts.minSize, lineHeight: Math.round(opts.minSize * 1.38) };
}

function drawMetaChips(
  ctx: Ctx2D,
  theme: PromoTheme,
  chips: string[],
  right: number,
  left: number,
  y: number,
  h: number,
) {
  if (!chips.length) return;
  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const maxW = right - left;
  let fontSize = 14;
  let widths: number[] = [];
  const compute = (fs: number) => {
    setFont(ctx, 700, fs, false);
    return chips.map((c) => measureCtx(ctx, c) + 26);
  };
  widths = compute(fontSize);
  while (
    fontSize > 11 &&
    widths.reduce((a, b) => a + b, 0) + (chips.length - 1) * 8 > maxW
  ) {
    fontSize -= 1;
    widths = compute(fontSize);
  }
  setFont(ctx, 700, fontSize, false);
  let cursor = right;
  chips.forEach((text, i) => {
    const w = widths[i];
    if (cursor - w < left - 0.5) return;
    const chipX = cursor - w;
    roundRectPath(ctx, chipX, y, w, h, h / 2);
    ctx.fillStyle = theme.chipBg;
    ctx.fill();
    ctx.strokeStyle = theme.chipBorder;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = theme.cardMuted;
    ctx.fillText(text, chipX + w / 2, y + h / 2 + 1);
    cursor -= w + 8;
  });
  ctx.restore();
}

function drawQrBox(
  ctx: Ctx2D,
  qrImg: HTMLImageElement,
  x: number,
  y: number,
  size: number,
  theme: PromoTheme,
) {
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.22)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 5;
  roundRectPath(ctx, x, y, size, size, 14);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = hexToRgba(theme.accent, 0.55);
  ctx.lineWidth = 1.5;
  ctx.stroke();
  const pad = Math.round(size * 0.09);
  ctx.drawImage(qrImg, x + pad, y + pad, size - pad * 2, size - pad * 2);
  ctx.restore();
}

function drawCardContent(
  ctx: Ctx2D,
  theme: PromoTheme,
  params: PromoCardParams,
  box: CardBox,
  qrImg: HTMLImageElement | null,
) {
  const { left, right, top, bottom } = box;
  const cw = right - left;
  const accentGrad = (x0: number, y0: number, x1: number, y1: number) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, theme.accent);
    g.addColorStop(1, theme.accent2);
    return g;
  };

  ctx.save();

  // ---------- 1) Kicker pill + mono caption ----------
  const kickerText = 'خصم حصري';
  const pillH = 30;
  setFont(ctx, 800, 15, false);
  const kickerW = measureCtx(ctx, kickerText) + 30;
  const pillX = right - kickerW;
  roundRectPath(ctx, pillX, top, kickerW, pillH, 15);
  ctx.fillStyle = accentGrad(right, top, pillX, top + pillH);
  ctx.fill();
  ctx.fillStyle = theme.accentInk;
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(kickerText, pillX + kickerW / 2, top + pillH / 2 + 1);

  setFont(ctx, 600, 11.5, true);
  setLetterSpacing(ctx, '2.4px');
  ctx.fillStyle = theme.cardMuted;
  ctx.globalAlpha = 0.82;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('LIMITED OFFER', left + 2, top + pillH / 2 + 1);
  setLetterSpacing(ctx, '0px');
  ctx.globalAlpha = 1;
  ctx.textBaseline = 'alphabetic';

  // ---------- 2) Big discount "خصم X ج.م" ----------
  const discParts = [
    { t: 'خصم ', c: theme.cardInk },
    { t: formatEgp(params.discountEgp), c: theme.accent },
  ];
  let discSize = 74;
  const measureDisc = (size: number) => {
    setFont(ctx, 800, size, false);
    return discParts.reduce((sum, p) => sum + measureCtx(ctx, p.t), 0);
  };
  while (discSize > 36 && measureDisc(discSize) > cw) discSize -= 2;
  setFont(ctx, 800, discSize, false);
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  const discBaseline = top + pillH + 14 + Math.round(discSize * 0.82);
  let cursorX = right;
  for (const part of discParts) {
    ctx.fillStyle = part.c;
    ctx.fillText(part.t, cursorX, discBaseline);
    cursorX -= measureCtx(ctx, part.t);
  }
  const discBottom = discBaseline + Math.round(discSize * 0.3);

  // ---------- 3) Title sentence (wrapped, auto-fit) ----------
  const titleFit = fitWrapped(ctx, params.titleAr, cw, {
    weight: 700,
    maxSize: 28,
    minSize: 19,
    maxLines: 2,
  });
  let cursorY = discBottom + 22;
  if (titleFit) {
    setFont(ctx, 700, titleFit.fontSize, false);
    ctx.fillStyle = theme.cardInk;
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'alphabetic';
    titleFit.lines.forEach((line, i) => {
      ctx.fillText(
        line,
        right,
        cursorY + Math.round(titleFit.fontSize * 0.86) + i * titleFit.lineHeight,
      );
    });
    cursorY += titleFit.lines.length * titleFit.lineHeight + 4;
  }

  // ---------- Bottom block anchor ----------
  const hasQr = Boolean(params.includeQr && qrImg);
  const codeH = 58;
  const metaH = 28;
  const metaGap = 12;
  const metaTop = box.codeInStub ? bottom - metaH : bottom - metaH - metaGap - codeH;

  // ---------- 4) Optional description ----------
  const descClean = params.descriptionAr.trim();
  if (descClean) {
    const descFit = fitWrapped(ctx, descClean, cw, {
      weight: 600,
      maxSize: 17,
      minSize: 13,
      maxLines: 2,
    });
    if (descFit) {
      let lines = descFit.lines;
      let fs = descFit.fontSize;
      let lh = descFit.lineHeight;
      if (cursorY + lines.length * lh > metaTop - 8) {
        lines = lines.slice(0, 1);
        lh = Math.round(fs * 1.38);
      }
      if (lines.length && cursorY + lines.length * lh <= metaTop - 4) {
        setFont(ctx, 600, fs, false);
        ctx.fillStyle = theme.cardMuted;
        ctx.direction = 'rtl';
        ctx.textAlign = 'right';
        lines.forEach((line, i) => {
          ctx.fillText(line, right, cursorY + Math.round(fs * 0.86) + i * lh);
        });
      }
    }
  }

  // ---------- 5) Meta chips ----------
  const chips: string[] = [];
  if (params.conditionLabel.trim()) chips.push(params.conditionLabel.trim());
  if (params.minOrderEgp > 0) chips.push(`حد أدنى ${formatEgp(params.minOrderEgp)}`);

  if (box.codeInStub) {
    // Ticket: code lives in the perforated bottom stub
    drawMetaChips(ctx, theme, chips, right, left, metaTop, metaH);

    let codeCenter = CARD.x + CARD.w / 2;
    if (hasQr && qrImg) {
      drawQrBox(ctx, qrImg, CARD.x + 26, TICKET_PERF_Y + 16, 64, theme);
      codeCenter = (CARD.x + 106 + (CARD.x + CARD.w - 30)) / 2;
    }
    const maxCodeW = hasQr ? CARD.x + CARD.w - 30 - (CARD.x + 106) : CARD.w - 120;
    ctx.save();
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    setFont(ctx, 800, 13, false);
    ctx.fillStyle = theme.accentInk;
    ctx.globalAlpha = 0.82;
    ctx.fillText('كود الخصم', codeCenter, TICKET_PERF_Y + 29);
    ctx.globalAlpha = 1;
    let codeSize = 32;
    const measureCode = (size: number) => {
      setFont(ctx, 800, size, true);
      return measureCtx(ctx, params.code) + params.code.length * 4;
    };
    while (codeSize > 18 && measureCode(codeSize) > maxCodeW) codeSize -= 2;
    setFont(ctx, 800, codeSize, true);
    setLetterSpacing(ctx, '4px');
    ctx.direction = 'ltr';
    ctx.fillStyle = theme.accentInk;
    ctx.fillText(params.code, codeCenter, TICKET_PERF_Y + 68);
    setLetterSpacing(ctx, '0px');
    ctx.restore();
    ctx.restore();
    return;
  }

  // ---------- Non-ticket: meta chips + code pill (optional QR) ----------
  let codeLeft = left;
  if (hasQr && qrImg) {
    const qrSize = 86;
    drawQrBox(ctx, qrImg, left, bottom - qrSize, qrSize, theme);
    codeLeft = left + qrSize + 14;
  }

  drawMetaChips(ctx, theme, chips, right, codeLeft, metaTop, metaH);

  // Code pill
  const pillTop = bottom - codeH;
  const pillW = right - codeLeft;
  ctx.save();
  roundRectPath(ctx, codeLeft, pillTop, pillW, codeH, 16);
  ctx.shadowColor = theme.isLight ? 'rgba(18, 26, 46, 0.16)' : 'rgba(0, 0, 0, 0.35)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 7;
  ctx.fillStyle = theme.codeBg;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = theme.codeBorder;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Caption on the left inside the pill
  const caption = 'كود الخصم';
  setFont(ctx, 800, 14, false);
  const captionW = measureCtx(ctx, caption);
  ctx.direction = 'rtl';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = theme.codeInk;
  ctx.globalAlpha = 0.76;
  ctx.fillText(caption, codeLeft + 20, pillTop + codeH / 2 + 1);
  ctx.globalAlpha = 1;

  // Code on the right inside the pill
  const availCodeW = pillW - 20 - (captionW + 44);
  let codeSize = 28;
  const measureCode = (size: number) => {
    setFont(ctx, 800, size, true);
    return measureCtx(ctx, params.code) + params.code.length * 3;
  };
  while (codeSize > 16 && measureCode(codeSize) > availCodeW) codeSize -= 2;
  setFont(ctx, 800, codeSize, true);
  setLetterSpacing(ctx, '3px');
  ctx.direction = 'ltr';
  ctx.textAlign = 'right';
  ctx.fillStyle = theme.codeInk;
  ctx.fillText(params.code, right - 20, pillTop + codeH / 2 + 1);
  setLetterSpacing(ctx, '0px');
  ctx.restore();

  ctx.restore();
}

/* ------------------------------- RENDERER ------------------------------- */

export async function renderPromoCardCanvasBlob(
  params: PromoCardParams,
): Promise<Blob | null> {
  await ensureFonts();

  const theme = PROMO_THEME_MAP[params.themeId] ?? PROMO_THEMES[0];
  const shapeId: PromoShapeId = params.shapeId ?? 'voucher';

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // 1) Background + header logos + divider line
  drawBackground(ctx, theme);
  await drawHeader(ctx, theme);

  // 2) Character mix on the left
  await drawCharacters(ctx, theme, params.artSrc, params.companions ?? []);

  // 3) Offer card on the right (drawn on a layer so notches can punch through)
  const qrImg =
    params.includeQr && params.qrDataUrl ? await loadImageElement(params.qrDataUrl) : null;

  // Signature Red Power Frost QR Ticket (Matches Official Coupon Ticket Card with Payment Strip!)
  if (theme.id === 'redpower_qr') {
    const [payWe, payEand, payOrange, payVoda, payInsta] = await Promise.all([
      loadImageElement(weLogo),
      loadImageElement(eandLogo),
      loadImageElement(orangeLogo),
      loadImageElement(vodafoneLogo),
      loadImageElement(instapayLogo),
    ]);

    const cx = 568;
    const cy = 96;
    const cw = 576;
    const ch = 486;
    const tearY = cy + ch - 108;

    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.10)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 12;
    roundRectPath(ctx, cx, cy, cw, ch, 30);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.08)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Side notches + dashed tear divider
    ctx.fillStyle = '#F3F6FA';
    ctx.beginPath();
    ctx.arc(cx, tearY, 15, 0, Math.PI * 2);
    ctx.arc(cx + cw, tearY, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
    ctx.setLineDash([7, 7]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + 22, tearY);
    ctx.lineTo(cx + cw - 22, tearY);
    ctx.stroke();
    ctx.setLineDash([]);

    const centerX = cx + cw / 2;
    let cursorY = cy + 28;
    if (qrImg) {
      const qrSize = 182;
      const qx = centerX - qrSize / 2;
      ctx.shadowColor = 'rgba(15, 23, 42, 0.12)';
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 8;
      roundRectPath(ctx, qx, cursorY, qrSize, qrSize, 22);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.08)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.drawImage(qrImg, qx + 14, cursorY + 14, qrSize - 28, qrSize - 28);
      cursorY += qrSize + 48;
    } else {
      cursorY += 108;
    }

    // Bold "خصم X ج.م"
    setFont(ctx, 800, 44, false);
    const p1 = 'خصم ';
    const p2 = formatEgp(params.discountEgp);
    const w1 = measureCtx(ctx, p1);
    const w2 = measureCtx(ctx, p2);
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#0F172A';
    ctx.fillText(p1, centerX + (w1 + w2) / 2, cursorY);
    ctx.fillStyle = '#990F17';
    ctx.fillText(p2, centerX + (w1 + w2) / 2 - w1, cursorY);

    // Title
    ctx.textAlign = 'center';
    setFont(ctx, 700, 18, false);
    ctx.fillStyle = '#64748B';
    ctx.fillText(params.titleAr || 'على شحن شدات ببجي', centerX, cursorY + 32);

    // Code pill + label
    const pillW = 148;
    const pillH = 42;
    const pillX = centerX - 108;
    const pillY = cursorY + 50;
    roundRectPath(ctx, pillX, pillY, pillW, pillH, 12);
    ctx.fillStyle = 'rgba(153, 15, 23, 0.07)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(153, 15, 23, 0.28)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.direction = 'ltr';
    ctx.textAlign = 'center';
    setFont(ctx, 800, 22, true);
    ctx.fillStyle = '#990F17';
    ctx.fillText(params.code, pillX + pillW / 2, pillY + 29);

    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    setFont(ctx, 800, 15, false);
    ctx.fillStyle = '#64748B';
    ctx.fillText('كود الخصم', pillX + pillW + 84, pillY + 27);

    // Payment Logos Strip in bottom stub
    const sx = cx + 34;
    const sy = tearY + 24;
    const sw = cw - 68;
    const sh = 56;
    roundRectPath(ctx, sx, sy, sw, sh, 16);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.08)';
    ctx.lineWidth = 1;
    ctx.stroke();
    const logos = [payWe, payEand, payOrange, payVoda, payInsta];
    const slotW = (sw - 24) / logos.length;
    logos.forEach((logo, i) => {
      if (!logo) return;
      const ratio = Math.min(
        (slotW - 14) / Math.max(1, logo.width),
        (sh - 18) / Math.max(1, logo.height),
      );
      const dw = logo.width * ratio;
      const dh = logo.height * ratio;
      ctx.drawImage(
        logo,
        sx + 12 + i * slotW + (slotW - dw) / 2,
        sy + (sh - dh) / 2,
        dw,
        dh,
      );
    });
    ctx.restore();

    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), 'image/png');
    });
  }

  const cardLayer = drawCardLayer(theme, shapeId);
  ctx.drawImage(cardLayer, 0, 0);

  // 4) Card content (discount, sentence, meta, code, optional QR)
  drawCardContent(ctx, theme, params, getCardBox(shapeId), qrImg);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}


