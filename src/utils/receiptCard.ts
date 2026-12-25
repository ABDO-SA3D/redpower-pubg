import QRCode from 'qrcode';
import instapayLogo from '../assets/logos/instapay.png';
import vodafoneLogo from '../assets/logos/vodafone.svg';
import orangeLogo from '../assets/logos/orange.svg';
import eandLogo from '../assets/logos/eand.svg';
import weLogo from '../assets/logos/we.svg';
import {
  PUBG_GAME_ICON_ASSET,
  PUBG_HERO_ERANGEL_ASSET,
  PUBG_LOGO_DARK_ASSET,
  RED_POWER_LOGO_ASSET,
  UC_1800_ASSET,
  UC_300_ASSET,
  UC_3850_ASSET,
  UC_600_ASSET,
  UC_60_ASSET,
  UC_8100_ASSET,
  buildWhatsAppUrl,
  formatEgp,
  formatUc,
  type OrderStatus,
  type StoreOrder,
} from './storeData';

const LRI = '\u2066';
const PDI = '\u2069';

function formatOrderDateAr(iso?: string): string {
  const target = iso || new Date().toISOString();
  try {
    return new Date(target).toLocaleString('ar-EG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function buildOrderTrackingUrl(orderNumber: string): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}/?track=${encodeURIComponent(orderNumber)}`;
  }
  return `/?track=${encodeURIComponent(orderNumber)}`;
}

/**
 * Formats the clean golden UC headline for the receipt card:
 * e.g. "600 + 60 UC" when the package includes bonus UC, or "660 UC" otherwise.
 * Strips promo marketing text like "الأكثر مبيعاً في مصر".
 */
function formatReceiptUcHeadline(order: StoreOrder): string {
  const match = order.itemsSummaryAr.match(/(\d[\d,]*)\s*\+\s*(\d[\d,]*)\s*UC/i);
  if (match) {
    return `${match[1]} + ${match[2]} UC`;
  }
  return `${formatUc(order.totalUc)} UC`;
}

function resolveProviderLogoSrc(order: StoreOrder): string {
  const label = `${order.paymentMethod || ''} ${order.walletProvider || ''}`.toLowerCase();
  if (label.includes('vodafone') || label.includes('فودافون')) return vodafoneLogo;
  if (label.includes('orange') || label.includes('أورانج')) return orangeLogo;
  if (label.includes('etisalat') || label.includes('e&') || label.includes('اتصالات')) return eandLogo;
  if (label.includes('we')) return weLogo;
  return instapayLogo;
}

/**
 * Clean, emoji-free, bilingual (Arabic + English) structured order summary
 * designed for instant readability by store admins on WhatsApp.
 */
export function buildWhatsAppOrderMessage(order: StoreOrder, trackUrl: string): string {
  const safeName = order.playerName.trim() || '-';
  const safeRef = order.transferRef.trim() || '-';
  const safeSender = order.senderAccount.trim() || '-';
  const dateLabel = formatOrderDateAr(order.updatedAtIso || order.createdAtIso);

  return [
    'Red Power Egypt - New Order',
    '---------------------------',
    `Order Code / كود الطلب: ${LRI}${order.orderNumber}${PDI}`,
    `Game / النسخة: ${order.gameTitleAr}`,
    `Player Name / اسم اللاعب: ${LRI}${safeName}${PDI}`,
    `Player ID / المعرف: ${LRI}${order.playerId}${PDI}`,
    '---------------------------',
    `UC / الشدات: ${LRI}${formatReceiptUcHeadline(order)}${PDI}`,
    `Total UC / الإجمالي: ${LRI}${formatUc(order.totalUc)} UC${PDI}`,
    `Amount / المبلغ المحول: ${formatEgp(order.totalEgp)}`,
    `Payment / وسيلة الدفع: ${order.walletProvider}`,
    `Sender / المحول منه: ${LRI}${safeSender}${PDI}`,
    `Transfer Ref / رقم المرجع: ${LRI}${safeRef}${PDI}`,
    `Date / التاريخ: ${dateLabel}`,
    '---------------------------',
    `Track / المتابعة: ${LRI}${trackUrl}${PDI}`,
  ].join('\n');
}

function getUcAssetForAmount(totalUc: number): string {
  if (totalUc >= 5000) return UC_8100_ASSET;
  if (totalUc >= 2500) return UC_3850_ASSET;
  if (totalUc >= 1200) return UC_1800_ASSET;
  if (totalUc >= 500) return UC_600_ASSET;
  if (totalUc >= 180) return UC_300_ASSET;
  return UC_60_ASSET;
}

function getReceiptStatusMeta(status: OrderStatus): {
  titleAr: string;
  color: string;
} {
  switch (status) {
    case 'completed':
      return { titleAr: 'تم الشحن بنجاح', color: '#15803D' };
    case 'processing':
      return { titleAr: 'جاري تنفيذ الشحن', color: '#B45309' };
    case 'rejected':
      return { titleAr: 'تم رفض الطلب', color: '#B91C1C' };
    default:
      return { titleAr: 'قيد المراجعة', color: '#8C0C10' };
  }
}

function fitTextToWidth(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  const clean = text.trim();
  if (!clean || ctx.measureText(clean).width <= maxWidth) return clean;
  let out = clean;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out}…`;
}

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
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  alignTop = false,
) {
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  if (!iw || !ih) return;
  const scale = Math.max(dw / iw, dh / ih);
  const sw = dw / scale;
  const sh = dh / scale;
  const sx = (iw - sw) / 2;
  const sy = alignTop ? 0 : (ih - sh) / 2;
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function renderQrCanvas(url: string, pixelSize: number): Promise<HTMLCanvasElement | null> {
  try {
    const qrCanvas = document.createElement('canvas');
    await QRCode.toCanvas(qrCanvas, url, {
      width: pixelSize,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#14171F',
        light: '#FFFFFF',
      },
    });
    return qrCanvas;
  } catch {
    return null;
  }
}

function drawRedPowerRibbon(
  ctx: CanvasRenderingContext2D,
  logoImg: HTMLImageElement | null,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  ctx.save();
  const slant = 14;

  // Crimson Left Accent Slash
  ctx.beginPath();
  ctx.moveTo(x + slant - 4, y);
  ctx.lineTo(x + slant + 10, y);
  ctx.lineTo(x + 10, y + h);
  ctx.lineTo(x - 4, y + h);
  ctx.closePath();
  ctx.fillStyle = '#8C0C10';
  ctx.fill();

  // Dark Carbon Slanted Parallelogram
  ctx.beginPath();
  ctx.moveTo(x + slant, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w - slant, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  const ribGrad = ctx.createLinearGradient(x, y, x + w, y + h);
  ribGrad.addColorStop(0, '#121620');
  ribGrad.addColorStop(1, '#1C2232');
  ctx.fillStyle = ribGrad;
  ctx.fill();

  if (logoImg && logoImg.naturalWidth > 0 && logoImg.naturalHeight > 0) {
    const targetH = h * 0.56;
    const targetW = Math.min(w - 36, (logoImg.naturalWidth / logoImg.naturalHeight) * targetH);
    const drawX = x + (w - targetW) / 2 + 2;
    const drawY = y + (h - targetH) / 2;
    ctx.drawImage(logoImg, drawX, drawY, targetW, targetH);
  } else {
    ctx.direction = 'ltr';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 15px Outfit, Cairo, sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('RED POWER', x + w / 2, y + h / 2 + 1);
  }
  ctx.restore();
}

function drawCheckmark(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  ctx.save();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - size * 0.45, cy + size * 0.02);
  ctx.lineTo(cx - size * 0.12, cy + size * 0.36);
  ctx.lineTo(cx + size * 0.48, cy - size * 0.34);
  ctx.stroke();
  ctx.restore();
}

function drawTruckGlyph(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  color: string,
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.9;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Cargo box (right in RTL)
  ctx.strokeRect(cx - 2, cy - 6, 10, 9);
  // Cab (left)
  ctx.beginPath();
  ctx.moveTo(cx - 2, cy - 3);
  ctx.lineTo(cx - 7, cy - 3);
  ctx.lineTo(cx - 9, cy + 0.5);
  ctx.lineTo(cx - 9, cy + 3);
  ctx.lineTo(cx - 2, cy + 3);
  ctx.stroke();
  // Wheels
  ctx.beginPath();
  ctx.arc(cx - 5.5, cy + 5.2, 2.2, 0, Math.PI * 2);
  ctx.arc(cx + 4.5, cy + 5.2, 2.2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/**
 * Generates a Vertical Mobile-Friendly Order Receipt Card PNG:
 * 1. Smooth full-width fading PUBG Erangel backdrop behind top hero & frameless Account row
 * 2. Red Power Ribbon (left) + PUBG Mobile Logo (right)
 * 3. Official UC pack artwork + golden metallic UC headline (e.g. "600 + 60 UC")
 * 4. Frameless Player Account (PUBG icon + Name + ID + Game Edition) sitting directly on the fading backdrop
 * 5. Side-by-side Status (Right, with delivery truck icon) & Order Code (Left)
 * 6. Total EGP (Right) + Official Payment Method Logo (Left)
 * 7. Split 2-column row: Date (Right) | Transfer Ref (Left)
 * 8. Large scannable QR Code at bottom for instant tracking
 */
export async function renderOrderReceiptCardBlob(
  order: StoreOrder,
  trackUrl?: string,
): Promise<Blob | null> {
  if (typeof document === 'undefined') return null;

  try {
    if (document.fonts?.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => window.setTimeout(resolve, 700)),
      ]);
    }
  } catch {
    // Continue with system fallback fonts if font loading fails
  }

  const resolvedTrackUrl = trackUrl || buildOrderTrackingUrl(order.orderNumber);
  const width = 560;
  const height = 824;
  const dpr = 2;
  const canvas = document.createElement('canvas');
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.scale(dpr, dpr);

  const [erangelImg, ucImg, redPowerImg, pubgLogoImg, pubgIconImg, providerLogoImg, qrCanvas] =
    await Promise.all([
      loadImageElement(PUBG_HERO_ERANGEL_ASSET),
      loadImageElement(getUcAssetForAmount(order.totalUc)),
      loadImageElement(RED_POWER_LOGO_ASSET),
      loadImageElement(PUBG_LOGO_DARK_ASSET),
      loadImageElement(PUBG_GAME_ICON_ASSET),
      loadImageElement(resolveProviderLogoSrc(order)),
      renderQrCanvas(resolvedTrackUrl, 360),
    ]);

  // 1. Soft Outer Canvas Backdrop
  const outerBg = ctx.createLinearGradient(0, 0, 0, height);
  outerBg.addColorStop(0, '#EDF1F6');
  outerBg.addColorStop(1, '#E4E9F1');
  ctx.fillStyle = outerBg;
  ctx.fillRect(0, 0, width, height);

  // 2. Main Vertical Receipt Card Surface
  const cardX = 20;
  const cardY = 20;
  const cardW = width - 40;
  const cardH = height - 40;
  const cardR = 28;
  const padX = 28;
  const innerLeft = cardX + padX;
  const innerRight = cardX + cardW - padX;

  ctx.save();
  ctx.shadowColor = 'rgba(15, 19, 28, 0.14)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 14;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, cardR);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  // Clip all interior layers cleanly inside the rounded vertical card
  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, cardR);
  ctx.clip();

  // 3. Full-Width Smooth Fading PUBG Erangel Artwork Flowing Down Behind Top + Frameless Account Row
  if (erangelImg && erangelImg.naturalWidth > 0) {
    const backdropH = 358;
    ctx.save();
    ctx.globalAlpha = 0.46;
    drawCoverImage(ctx, erangelImg, cardX, cardY, cardW, backdropH, true);
    ctx.globalAlpha = 1;

    const fadeGrad = ctx.createLinearGradient(0, cardY, 0, cardY + backdropH);
    fadeGrad.addColorStop(0, 'rgba(255, 255, 255, 0.12)');
    fadeGrad.addColorStop(0.45, 'rgba(255, 255, 255, 0.42)');
    fadeGrad.addColorStop(0.8, 'rgba(255, 255, 255, 0.88)');
    fadeGrad.addColorStop(1, '#FFFFFF');
    ctx.fillStyle = fadeGrad;
    ctx.fillRect(cardX, cardY, cardW, backdropH + 4);
    ctx.restore();
  }

  // 4. Dual Brand Header Bar: Red Power Ribbon (Left) + PUBG Mobile Logo (Right)
  drawRedPowerRibbon(ctx, redPowerImg, cardX + 26, cardY + 22, 152, 36);

  if (pubgLogoImg && pubgLogoImg.naturalWidth > 0 && pubgLogoImg.naturalHeight > 0) {
    const pH = 26;
    const pW = Math.min(130, (pubgLogoImg.naturalWidth / pubgLogoImg.naturalHeight) * pH);
    ctx.drawImage(pubgLogoImg, cardX + cardW - 26 - pW, cardY + 27, pW, pH);
  } else {
    ctx.direction = 'ltr';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.font = '800 16px Outfit, sans-serif';
    ctx.fillStyle = '#14171F';
    ctx.fillText('PUBG MOBILE', cardX + cardW - 26, cardY + 40);
  }

  // 5. TOP HERO: Official UC Pack Graphic + Golden Metallic UC Headline (e.g. "600 + 60 UC")
  if (ucImg && ucImg.naturalWidth > 0 && ucImg.naturalHeight > 0) {
    ctx.save();
    ctx.shadowColor = 'rgba(15, 19, 28, 0.28)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 12;
    const ucH = 110;
    const ucW = Math.min(186, (ucImg.naturalWidth / ucImg.naturalHeight) * ucH);
    ctx.drawImage(ucImg, width / 2 - ucW / 2, cardY + 74, ucW, ucH);
    ctx.restore();
  }

  const ucHeadline = formatReceiptUcHeadline(order);
  ctx.textBaseline = 'middle';
  ctx.direction = 'ltr';
  ctx.textAlign = 'center';
  ctx.font = '900 32px Outfit, "JetBrains Mono", sans-serif';
  const goldGrad = ctx.createLinearGradient(
    width / 2 - 120,
    cardY + 190,
    width / 2 + 120,
    cardY + 230,
  );
  goldGrad.addColorStop(0, '#8E6215');
  goldGrad.addColorStop(0.42, '#C18D2A');
  goldGrad.addColorStop(0.65, '#DDB760');
  goldGrad.addColorStop(1, '#996C1A');
  ctx.fillStyle = goldGrad;
  ctx.fillText(ucHeadline, width / 2, cardY + 210);

  // 6. FRAMELESS PLAYER ACCOUNT ROW (No Box — Sits Cleanly Over the Soft Fading PUBG Backdrop)
  const accMidY = cardY + 282;

  // Right side: Game Edition
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.font = '600 12px Cairo, Tajawal, sans-serif';
  ctx.fillStyle = '#525D70';
  ctx.fillText('الحساب', innerRight, accMidY - 12);

  ctx.font = '800 15.5px Cairo, Tajawal, sans-serif';
  ctx.fillStyle = '#14171F';
  ctx.fillText(order.gameTitleAr, innerRight, accMidY + 11);

  // Left side: PUBG Icon (Far Left) + Player Name + Player ID
  const iconSize = 52;
  const iconX = innerLeft;
  const iconY = accMidY - iconSize / 2;
  if (pubgIconImg && pubgIconImg.naturalWidth > 0) {
    ctx.save();
    ctx.shadowColor = 'rgba(15, 19, 28, 0.18)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    drawRoundedRect(ctx, iconX, iconY, iconSize, iconSize, 13);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.restore();

    ctx.save();
    drawRoundedRect(ctx, iconX, iconY, iconSize, iconSize, 13);
    ctx.clip();
    drawCoverImage(ctx, pubgIconImg, iconX, iconY, iconSize, iconSize);
    ctx.restore();

    drawRoundedRect(ctx, iconX, iconY, iconSize, iconSize, 13);
    ctx.strokeStyle = 'rgba(20, 23, 31, 0.12)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  const playerTextX = iconX + iconSize + 12;
  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.font = '800 17px Outfit, Cairo, sans-serif';
  ctx.fillStyle = '#14171F';
  const safePlayerName = fitTextToWidth(ctx, order.playerName || '—', 210);
  ctx.fillText(safePlayerName, playerTextX, accMidY - 10);

  ctx.font = '800 13px "JetBrains Mono", monospace';
  ctx.fillStyle = '#475061';
  ctx.fillText(`ID: ${order.playerId}`, playerTextX, accMidY + 12);

  // Helper for crisp horizontal row separators
  const drawRowDivider = (yPos: number, full = false) => {
    ctx.strokeStyle = 'rgba(20, 23, 31, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(full ? cardX : innerLeft, yPos);
    ctx.lineTo(full ? cardX + cardW : innerRight, yPos);
    ctx.stroke();
  };

  // 7. SIDE-BY-SIDE ROW: Status ("قيد المراجعة") on RIGHT + Order Code on LEFT
  let curY = cardY + 332;
  drawRowDivider(curY, true);
  const statusCodeRowH = 78;
  const scMidY = curY + statusCodeRowH / 2;

  const statusMeta = getReceiptStatusMeta(order.status);

  // Right side: Status Label + Delivery Truck / Check Icon + Status Text
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.font = '600 12px Cairo, Tajawal, sans-serif';
  ctx.fillStyle = '#6C7689';
  ctx.fillText('حالة الطلب', innerRight, scMidY - 14);

  // Draw crisp glyph on the far right next to status label
  const glyphX = innerRight - 10;
  const glyphY = scMidY + 12;
  if (order.status === 'completed') {
    ctx.beginPath();
    ctx.arc(glyphX, glyphY, 9, 0, Math.PI * 2);
    ctx.fillStyle = statusMeta.color;
    ctx.fill();
    drawCheckmark(ctx, glyphX, glyphY, 9);
  } else {
    drawTruckGlyph(ctx, glyphX, glyphY, statusMeta.color);
  }

  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.font = '800 16px Cairo, Tajawal, sans-serif';
  ctx.fillStyle = statusMeta.color;
  ctx.fillText(statusMeta.titleAr, innerRight - 26, scMidY + 13);

  // Left side: Order Code Label + Bold Monospace Code
  ctx.direction = 'rtl';
  ctx.textAlign = 'left';
  ctx.font = '600 12px Cairo, Tajawal, sans-serif';
  ctx.fillStyle = '#6C7689';
  ctx.fillText('كود الطلب', innerLeft, scMidY - 14);

  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.font = '800 25px "JetBrains Mono", Outfit, monospace';
  ctx.fillStyle = '#14171F';
  ctx.fillText(order.orderNumber, innerLeft, scMidY + 13);

  curY += statusCodeRowH;
  drawRowDivider(curY);

  // 8. TOTAL AMOUNT (RIGHT) + OFFICIAL PAYMENT METHOD LOGO (LEFT)
  const totalRowH = 72;
  const totalMidY = curY + totalRowH / 2;

  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.font = '600 12px Cairo, Tajawal, sans-serif';
  ctx.fillStyle = '#6C7689';
  ctx.fillText('الإجمالي المدفوع', innerRight, totalMidY - 13);

  ctx.font = '900 23px Cairo, Tajawal, sans-serif';
  ctx.fillStyle = '#8C0C10';
  ctx.fillText(formatEgp(order.totalEgp), innerRight, totalMidY + 13);

  // Left side: Official Payment Logo (InstaPay / Vodafone / etc.) + Name
  if (providerLogoImg && providerLogoImg.naturalWidth > 0 && providerLogoImg.naturalHeight > 0) {
    const maxLogoH = 34;
    const maxLogoW = 92;
    const ratio = providerLogoImg.naturalWidth / providerLogoImg.naturalHeight;
    let drawW = maxLogoH * ratio;
    let drawH = maxLogoH;
    if (drawW > maxLogoW) {
      drawW = maxLogoW;
      drawH = maxLogoW / ratio;
    }
    ctx.drawImage(providerLogoImg, innerLeft, totalMidY - drawH / 2, drawW, drawH);

    if (order.walletProvider) {
      ctx.direction = 'ltr';
      ctx.textAlign = 'left';
      ctx.font = '700 13px Outfit, Cairo, sans-serif';
      ctx.fillStyle = '#475061';
      ctx.fillText(order.walletProvider, innerLeft + drawW + 10, totalMidY + 1);
    }
  } else {
    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.font = '800 15px Outfit, Cairo, sans-serif';
    ctx.fillStyle = '#14171F';
    ctx.fillText(order.walletProvider || 'InstaPay', innerLeft, totalMidY);
  }

  curY += totalRowH;
  drawRowDivider(curY);

  // 9. SPLIT 2-COLUMN ROW: Date (Right) | Transfer Reference (Left)
  const splitRowH = 74;
  const splitMidY = curY + splitRowH / 2;

  // Vertical hairline separator in center
  ctx.strokeStyle = 'rgba(20, 23, 31, 0.08)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(width / 2, curY + 14);
  ctx.lineTo(width / 2, curY + splitRowH - 14);
  ctx.stroke();

  // Right Column: التاريخ
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.font = '600 12px Cairo, Tajawal, sans-serif';
  ctx.fillStyle = '#6C7689';
  ctx.fillText('التاريخ', innerRight, splitMidY - 12);

  const dateText = formatOrderDateAr(order.updatedAtIso || order.createdAtIso);
  ctx.font = '700 13.5px Cairo, Tajawal, sans-serif';
  ctx.fillStyle = '#14171F';
  ctx.fillText(fitTextToWidth(ctx, dateText, width / 2 - padX - 28), innerRight, splitMidY + 12);

  // Left Column: رقم المرجع
  ctx.direction = 'rtl';
  ctx.textAlign = 'left';
  ctx.font = '600 12px Cairo, Tajawal, sans-serif';
  ctx.fillStyle = '#6C7689';
  ctx.fillText('رقم المرجع', innerLeft, splitMidY - 12);

  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.font = '700 14px "JetBrains Mono", monospace';
  ctx.fillStyle = '#14171F';
  const refValue = order.transferRef?.trim() || '—';
  ctx.fillText(fitTextToWidth(ctx, refValue, width / 2 - padX - 28), innerLeft, splitMidY + 12);

  curY += splitRowH;

  // 10. LARGE SCANNABLE QR CODE SECTION AT BOTTOM
  const qrSectionH = cardY + cardH - curY;
  ctx.fillStyle = '#F6F8FB';
  ctx.fillRect(cardX, curY, cardW, qrSectionH);
  drawRowDivider(curY, true);

  const qrBoxSize = 176;
  const qrBoxX = innerLeft;
  const qrBoxY = curY + (qrSectionH - qrBoxSize) / 2;

  ctx.save();
  ctx.shadowColor = 'rgba(15, 19, 28, 0.09)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 5;
  drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 18);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 18);
  ctx.strokeStyle = 'rgba(20, 23, 31, 0.12)';
  ctx.lineWidth = 1.25;
  ctx.stroke();

  if (qrCanvas) {
    ctx.drawImage(qrCanvas, qrBoxX + 8, qrBoxY + 8, qrBoxSize - 16, qrBoxSize - 16);
  }

  // Right-side Arabic Scan Guide Next to Large QR Code
  const qrMidY = curY + qrSectionH / 2;
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.font = '800 18px Cairo, Tajawal, sans-serif';
  ctx.fillStyle = '#14171F';
  ctx.fillText('امسح الـ QR Code', innerRight, qrMidY - 34);

  ctx.font = '700 15px Cairo, Tajawal, sans-serif';
  ctx.fillStyle = '#14171F';
  ctx.fillText('لمتابعة طلبك في أي وقت', innerRight, qrMidY - 8);

  ctx.font = '600 13px Cairo, Tajawal, sans-serif';
  ctx.fillStyle = '#525D70';
  ctx.fillText('وجّه كاميرا موبايلك على الكود مباشرةً', innerRight, qrMidY + 20);

  ctx.direction = 'ltr';
  ctx.textAlign = 'right';
  ctx.font = '700 11.5px "JetBrains Mono", Outfit, sans-serif';
  ctx.fillStyle = '#8C0C10';
  ctx.fillText('Red Power Egypt · Official Receipt', innerRight, qrMidY + 52);

  // Restore clip & draw crisp outer card border
  ctx.restore();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, cardR);
  ctx.strokeStyle = 'rgba(20, 23, 31, 0.1)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}

function triggerBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/**
 * Always saves/downloads the vertical order receipt card PNG (with QR Code) directly to the device.
 */
export async function shareOrDownloadReceiptCard(
  order: StoreOrder,
  trackUrl?: string,
): Promise<'shared' | 'downloaded' | 'error'> {
  const blob = await renderOrderReceiptCardBlob(order, trackUrl);
  if (!blob) return 'error';
  triggerBlobDownload(blob, `redpower-${order.orderNumber}.png`);
  return 'downloaded';
}

/**
 * Sends the vertical receipt card image TOGETHER with the clean emoji-free message:
 * - On Mobile browsers supporting Web Share Level 2 (`navigator.canShare({ files })`):
 *   opens the native share sheet with BOTH the PNG image file and the text message so the
 *   customer picks WhatsApp and sends them together in one tap.
 * - On Desktop / unsupported browsers:
 *   downloads the receipt card PNG automatically AND opens WhatsApp (`waUrl`) with the
 *   clean message pre-filled so the customer can attach the saved PNG right away.
 */
export async function sendOrderCardViaWhatsApp(
  order: StoreOrder,
  trackUrl: string,
  waUrl: string,
): Promise<'shared' | 'opened_with_download' | 'cancelled' | 'error'> {
  const waMessage = buildWhatsAppOrderMessage(order, trackUrl);
  const blob = await renderOrderReceiptCardBlob(order, trackUrl);
  if (!blob) {
    window.open(waUrl, '_blank', 'noopener,noreferrer');
    return 'error';
  }

  const fileName = `redpower-${order.orderNumber}.png`;
  const file = new File([blob], fileName, { type: 'image/png' });

  navigator.clipboard?.writeText(waMessage).catch(() => {});

  const nav = typeof navigator !== 'undefined' ? navigator : undefined;
  if (nav && typeof nav.share === 'function' && typeof nav.canShare === 'function') {
    try {
      if (nav.canShare({ files: [file] })) {
        await nav.share({
          files: [file],
          title: `Red Power - ${order.orderNumber}`,
          text: waMessage,
        });
        return 'shared';
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'cancelled';
      }
    }
  }

  triggerBlobDownload(blob, fileName);
  window.open(waUrl, '_blank', 'noopener,noreferrer');
  return 'opened_with_download';
}

/**
 * Simple, friendly Arabic confirmation message sent by the Admin to the customer's WhatsApp
 * right after completing a top-up.
 */
export function buildCustomerCompletedWhatsAppMessage(
  order: StoreOrder,
  trackUrl?: string,
): string {
  const resolvedTrackUrl = trackUrl || buildOrderTrackingUrl(order.orderNumber);
  const safeName = order.playerName.trim() || 'حسابك';
  const ucHeadline = formatReceiptUcHeadline(order);

  return [
    'تم الشحن بنجاح — Red Power',
    '',
    `كود الطلب: ${LRI}${order.orderNumber}${PDI}`,
    `الحساب: ${LRI}${safeName}${PDI} (ID: ${LRI}${order.playerId}${PDI})`,
    `الشحنة: ${LRI}${ucHeadline}${PDI}`,
    '',
    `متابعة الفاتورة على الموقع: ${LRI}${resolvedTrackUrl}${PDI}`,
    '',
    'لو تجربتك معنا عجبتك، يسعدنا تقييمك الصادق في 10 ثوانٍ على الموقع:',
    `${LRI}https://redpowe.app/#reviews-section${PDI}`,
    'أو على Trustpilot المستقل:',
    `${LRI}https://www.trustpilot.com/review/redpowe.app${PDI}`,
    '',
    'شكراً لاختيارك Red Power!',
  ].join('\n');
}

/**
 * Resolves the best available customer phone number from an order
 * (explicit `customerPhone` first, or numeric Egyptian mobile in `senderAccount`).
 */
export function resolveOrderCustomerPhone(order: StoreOrder): string {
  if (order.customerPhone && order.customerPhone.replace(/\D/g, '').length >= 10) {
    return order.customerPhone.trim();
  }
  const senderDigits = (order.senderAccount || '').replace(/\D/g, '');
  if (senderDigits.length >= 10 && senderDigits.length <= 15 && !order.senderAccount.includes('@')) {
    return senderDigits;
  }
  return '';
}

/**
 * Generates the official receipt PNG stamped as "تم الشحن بنجاح" (completed),
 * copies the PNG directly to the clipboard (or downloads it as fallback),
 * and opens WhatsApp directly to the customer's chat with the confirmation message pre-filled.
 */
export async function sendCompletedReceiptToCustomer(
  order: StoreOrder,
  rawCustomerPhone: string,
): Promise<{
  outcome: 'copied_and_opened' | 'downloaded_and_opened' | 'invalid_phone' | 'error';
  waUrl: string | null;
}> {
  const completedOrder: StoreOrder = {
    ...order,
    status: 'completed',
    updatedAtIso: order.updatedAtIso || new Date().toISOString(),
  };
  const trackUrl = buildOrderTrackingUrl(completedOrder.orderNumber);
  const message = buildCustomerCompletedWhatsAppMessage(completedOrder, trackUrl);
  const waUrl = buildWhatsAppUrl(rawCustomerPhone, message);

  if (!waUrl) {
    return { outcome: 'invalid_phone', waUrl: null };
  }

  const blob = await renderOrderReceiptCardBlob(completedOrder, trackUrl);
  if (!blob) {
    window.open(waUrl, '_blank', 'noopener,noreferrer');
    return { outcome: 'error', waUrl };
  }

  const fileName = `redpower-completed-${completedOrder.orderNumber}.png`;
  let copiedImage = false;

  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.write === 'function' &&
    typeof ClipboardItem !== 'undefined'
  ) {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      copiedImage = true;
    } catch {
      copiedImage = false;
    }
  }

  // Always save a local copy when clipboard image write is unavailable
  if (!copiedImage) {
    triggerBlobDownload(blob, fileName);
  }

  window.open(waUrl, '_blank', 'noopener,noreferrer');
  return {
    outcome: copiedImage ? 'copied_and_opened' : 'downloaded_and_opened',
    waUrl,
  };
}
