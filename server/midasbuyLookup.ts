import { spawn, type ChildProcess } from 'child_process';
import fs from 'fs';

export const PUBG_ID_RE = /^[0-9]{8,12}$/;

const MIDASBUY_PUBGM_URL = 'https://www.midasbuy.com/midasbuy/eg/buy/pubgm';
const MIDASBUY_PUBGM_KR_URL = 'https://www.midasbuy.com/midasbuy/kr/buy/pubgm';
const IDLE_SHUTDOWN_MS = 30 * 60 * 1000;
const CACHE_FOUND_TTL_MS = 10 * 60 * 1000;
const CACHE_NOT_FOUND_TTL_MS = 90 * 1000;
const MAX_CACHE_ENTRIES = 1000;

export interface MidasbuyLookupOutcome {
  status: 'found' | 'not_found' | 'error';
  playerId: string;
  playerName?: string;
  zoneId?: string;
  isBanned?: boolean;
  source: 'midasbuy' | 'custom_api';
  errorAr?: string;
  cached?: boolean;
}

export interface MidasbuyLivePriceItem {
  packageId: string;
  totalUc: number;
  baseUc: number;
  bonusUc: number;
  priceEgp: number;
  originalPriceEgp?: number;
  discountPct: number;
  promoBadge?: string;
  rawLabel: string;
}

export interface MidasbuyLivePricesOutcome {
  ok: boolean;
  source: 'midasbuy_live';
  currency: 'EGP';
  fetchedAt: string;
  cached?: boolean;
  detectedGlobalDiscountPct: number;
  priceChangeStatus: 'discount_detected' | 'price_increased' | 'normal';
  summaryAr?: string;
  items: MidasbuyLivePriceItem[];
  errorAr?: string;
}

export interface CompetitorLiveScanResult {
  ok: boolean;
  url: string;
  reachable: boolean;
  httpStatus: number;
  title?: string;
  prices: Record<string, number>;
  parsedCount: number;
  checkedAt: string;
  errorAr?: string;
}

const KNOWN_UC_TOTAL_TO_PACKAGE_ID: Readonly<Record<number, string>> = {
  60: 'uc-60',
  325: 'uc-325',
  660: 'uc-660',
  1800: 'uc-1800',
  3850: 'uc-3850',
  8100: 'uc-8100',
};

const OFFICIAL_EGYPT_BASELINE_EGP: Readonly<Record<string, number>> = {
  'uc-60': 50.99,
  'uc-325': 254.99,
  'uc-660': 509.99,
  'uc-1800': 1274.99,
  'uc-3850': 2549.99,
  'uc-8100': 5099.99,
};

const SANE_EGP_BOUNDS_BY_PACK: Readonly<Record<string, [number, number]>> = {
  'uc-60': [30, 120],
  'uc-325': [150, 480],
  'uc-660': [300, 950],
  'uc-1800': [800, 2400],
  'uc-3850': [1600, 4500],
  'uc-8100': [3200, 9000],
};

export function parseMidasbuyPriceCardsFromText(
  rawCards: readonly string[],
): MidasbuyLivePriceItem[] {
  const byPackage = new Map<string, MidasbuyLivePriceItem>();

  for (const raw of rawCards) {
    const clean = raw.replace(/\s+/g, ' ').trim();
    if (!clean || clean.length > 180) continue;

    // Extract ALL EGP prices in the card (supports strikethrough original + discounted sale price!)
    const priceRegex =
      /(?:EGP|ج\.م|LE)\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)|([0-9][0-9,]*(?:\.[0-9]{1,2})?)\s*(?:EGP|ج\.م|LE)/gi;
    const matchedPrices: number[] = [];
    let stripped = clean;
    let m: RegExpExecArray | null;
    while ((m = priceRegex.exec(clean)) !== null) {
      const rawPriceNum = (m[1] || m[2] || '').replace(/,/g, '');
      const val = Math.round(Number(rawPriceNum) * 100) / 100;
      if (Number.isFinite(val) && val >= 20 && val <= 25000) {
        matchedPrices.push(val);
        stripped = stripped.replace(m[0], ' ');
      }
    }
    if (matchedPrices.length === 0) continue;

    // If multiple prices exist (e.g., original strikethrough 52.05 + discounted 48.99), lower is active price
    const sortedPrices = [...matchedPrices].sort((a, b) => a - b);
    const priceEgp = sortedPrices[0];
    let originalPriceEgp =
      sortedPrices.length > 1 && sortedPrices[sortedPrices.length - 1] > priceEgp
        ? sortedPrices[sortedPrices.length - 1]
        : undefined;

    // Detect explicit promo badge like "-5.88%", "-10%", "10% OFF", "خصم 5.88%"
    const promoMatch =
      /(?:-\s*(\d{1,2}(?:\.\d{1,2})?)\s*%|(\d{1,2}(?:\.\d{1,2})?)\s*%\s*(?:OFF|خصم|تخفيض)|(?:OFF|خصم|تخفيض)\s*(\d{1,2}(?:\.\d{1,2})?)\s*%)/i.exec(
        stripped,
      );
    const explicitDiscountPct = promoMatch
      ? Math.round(Number(promoMatch[1] || promoMatch[2] || promoMatch[3] || 0) * 100) / 100
      : 0;
    const promoBadge = promoMatch ? promoMatch[0].trim() : undefined;

    const plusMatch = /(\d{2,5})\s*\+\s*(\d{1,5})/.exec(stripped);
    let baseUc = 0;
    let bonusUc = 0;
    if (plusMatch) {
      // Handle both LTR ("600 + 60") and RTL ("60 + 600") ordering cleanly
      const a = Number(plusMatch[1]);
      const b = Number(plusMatch[2]);
      baseUc = Math.max(a, b);
      bonusUc = Math.min(a, b);
    } else {
      const singleMatch = /\b(60|300|325|600|660|1500|1800|3000|3850|6000|8100)\b/.exec(
        stripped,
      );
      if (!singleMatch) continue;
      baseUc = Number(singleMatch[1]);
      bonusUc = 0;
    }

    const totalUc = baseUc + bonusUc;
    const packageId = KNOWN_UC_TOTAL_TO_PACKAGE_ID[totalUc];
    if (!packageId) continue;

    const bounds = SANE_EGP_BOUNDS_BY_PACK[packageId];
    if (bounds && (priceEgp < bounds[0] || priceEgp > bounds[1])) continue;

    const baseline = OFFICIAL_EGYPT_BASELINE_EGP[packageId];
    if (!originalPriceEgp && baseline && priceEgp <= baseline * 0.985) {
      originalPriceEgp = baseline;
    }

    const computedDiscountPct =
      originalPriceEgp && originalPriceEgp > priceEgp
        ? Math.round(((originalPriceEgp - priceEgp) / originalPriceEgp) * 10000) / 100
        : 0;
    const discountPct = Math.max(
      0,
      Math.min(45, explicitDiscountPct > 0 ? explicitDiscountPct : computedDiscountPct),
    );

    if (!byPackage.has(packageId)) {
      byPackage.set(packageId, {
        packageId,
        totalUc,
        baseUc,
        bonusUc,
        priceEgp,
        originalPriceEgp,
        discountPct,
        promoBadge: promoBadge || (discountPct >= 1 ? `خصم ${discountPct}%` : undefined),
        rawLabel: clean.slice(0, 90),
      });
    }
  }

  return Array.from(byPackage.values()).sort((a, b) => a.totalUc - b.totalUc);
}

export function summarizeMidasbuyLiveItems(items: readonly MidasbuyLivePriceItem[]): {
  detectedGlobalDiscountPct: number;
  priceChangeStatus: 'discount_detected' | 'price_increased' | 'normal';
  summaryAr: string;
} {
  if (items.length === 0) {
    return {
      detectedGlobalDiscountPct: 0,
      priceChangeStatus: 'normal',
      summaryAr: 'لم يتم استخراج باقات بعد.',
    };
  }

  const positiveDiscounts = items.map((i) => i.discountPct).filter((d) => d >= 1).sort((a, b) => a - b);
  const detectedGlobalDiscountPct =
    positiveDiscounts.length > 0
      ? positiveDiscounts[Math.floor(positiveDiscounts.length / 2)]
      : 0;

  const increasedCount = items.filter((item) => {
    const base = OFFICIAL_EGYPT_BASELINE_EGP[item.packageId];
    return Boolean(base && item.priceEgp >= Math.round(base * 1.04 * 100) / 100);
  }).length;

  if (detectedGlobalDiscountPct >= 1) {
    return {
      detectedGlobalDiscountPct,
      priceChangeStatus: 'discount_detected',
      summaryAr: `تم اكتشاف خصم تلقائي بنسبة ${detectedGlobalDiscountPct}% على Midasbuy مصر (${positiveDiscounts.length} باقات مخفضة الآن).`,
    };
  }

  if (increasedCount > 0) {
    return {
      detectedGlobalDiscountPct: 0,
      priceChangeStatus: 'price_increased',
      summaryAr: `تنبيه: ارتفع سعر Midasbuy الرسمي في ${increasedCount} باقات فوق المرجع السابق — راجع هامش الربح فوراً.`,
    };
  }

  return {
    detectedGlobalDiscountPct: 0,
    priceChangeStatus: 'normal',
    summaryAr: `الأسعار الرسمية في Midasbuy مصر مستقرة (${items.length} باقات مقروءة حياً).`,
  };
}

export function parseCompetitorHtmlPrices(html: string): Record<string, number> {
  const prices: Record<string, number> = {};
  if (!html || html.length < 30) return prices;

  const packMatchers: Array<{ id: string; re: RegExp }> = [
    { id: 'uc-60', re: /\b60\s*(?:uc\b|شدة|شده|شدات)/i },
    { id: 'uc-325', re: /\b(?:325|300\s*\+\s*25)\s*(?:uc\b|شدة|شده|شدات)/i },
    { id: 'uc-660', re: /\b(?:660|600\s*\+\s*60)\s*(?:uc\b|شدة|شده|شدات)/i },
    { id: 'uc-1800', re: /\b(?:1,?800|1,?500\s*\+\s*300)\s*(?:uc\b|شدة|شده|شدات)/i },
    { id: 'uc-3850', re: /\b(?:3,?850|3,?000\s*\+\s*850)\s*(?:uc\b|شدة|شده|شدات)/i },
    { id: 'uc-8100', re: /\b(?:8,?100|6,?000\s*\+\s*2,?100)\s*(?:uc\b|شدة|شده|شدات)/i },
  ];

  // 1) Parse JSON-LD Product/Offer snippets
  const ldRegex = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let ldMatch: RegExpExecArray | null;
  while ((ldMatch = ldRegex.exec(html)) !== null) {
    try {
      const parsed = JSON.parse(ldMatch[1].trim());
      const nodes = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.['@graph'])
          ? parsed['@graph']
          : [parsed];
      for (const node of nodes) {
        if (!node || typeof node !== 'object') continue;
        const name = String(node.name ?? '');
        const offers = Array.isArray(node.offers) ? node.offers[0] : node.offers;
        const currency = String(offers?.priceCurrency ?? '').toUpperCase();
        const rawPrice = Number(String(offers?.price ?? offers?.lowPrice ?? '').replace(/,/g, ''));
        if (!name || !Number.isFinite(rawPrice) || (currency && currency !== 'EGP')) continue;
        for (const pm of packMatchers) {
          if (pm.re.test(name)) {
            const [minB, maxB] = SANE_EGP_BOUNDS_BY_PACK[pm.id];
            const rounded = Math.round(rawPrice);
            if (rounded >= minB && rounded <= maxB && !prices[pm.id]) {
              prices[pm.id] = rounded;
            }
          }
        }
      }
    } catch {
      // Ignore malformed JSON-LD
    }
  }

  // 2) Scan visible HTML text windows around each UC amount for nearby EGP prices
  const plain = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ');

  for (const pm of packMatchers) {
    if (prices[pm.id]) continue;
    const globalRe = new RegExp(pm.re.source, 'gi');
    let m: RegExpExecArray | null;
    while ((m = globalRe.exec(plain)) !== null && !prices[pm.id]) {
      const afterWindow = plain.slice(m.index, m.index + 120);
      const beforeWindow = plain.slice(Math.max(0, m.index - 45), m.index);
      for (const windowText of [afterWindow, beforeWindow]) {
        const pRe =
          /(?:EGP|ج\.م|جنيه|LE)\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)|([0-9][0-9,]*(?:\.[0-9]{1,2})?)\s*(?:EGP|ج\.م|جنيه|LE)/gi;
        let pMatch: RegExpExecArray | null;
        while ((pMatch = pRe.exec(windowText)) !== null) {
          const val = Math.round(Number((pMatch[1] || pMatch[2] || '').replace(/,/g, '')));
          const [minB, maxB] = SANE_EGP_BOUNDS_BY_PACK[pm.id];
          if (Number.isFinite(val) && val >= minB && val <= maxB) {
            prices[pm.id] = val;
            break;
          }
        }
        if (prices[pm.id]) break;
      }
    }
  }

  return prices;
}

export async function scanCompetitorUrlLive(rawUrl: string): Promise<CompetitorLiveScanResult> {
  const checkedAt = new Date().toISOString();
  if (!isSafeExternalLookupUrl(rawUrl)) {
    return {
      ok: false,
      url: rawUrl,
      reachable: false,
      httpStatus: 0,
      prices: {},
      parsedCount: 0,
      checkedAt,
      errorAr: 'الرابط غير صالح أو غير مسموح به — يجب أن يبدأ بـ https:// لدومين عام.',
    };
  }

  try {
    const res = await fetch(rawUrl, {
      method: 'GET',
      redirect: 'follow',
      signal: AbortSignal.timeout(7000),
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8',
        'Accept-Language': 'ar-EG,ar;q=0.9,en;q=0.8',
      },
    });
    const html = await res.text();
    const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
    const title = titleMatch ? titleMatch[1].replace(/\s+/g, ' ').trim().slice(0, 80) : undefined;
    const prices = parseCompetitorHtmlPrices(html.slice(0, 400_000));
    const parsedCount = Object.keys(prices).length;
    return {
      ok: res.ok,
      url: rawUrl,
      reachable: res.ok,
      httpStatus: res.status,
      title,
      prices,
      parsedCount,
      checkedAt,
    };
  } catch {
    return {
      ok: false,
      url: rawUrl,
      reachable: false,
      httpStatus: 0,
      prices: {},
      parsedCount: 0,
      checkedAt,
      errorAr: 'تعذر الوصول للموقع أو الموقع محمي ضد السحب الآلي — يمكنك إدخال أسعاره يدوياً للمقارنة.',
    };
  }
}

export interface ParsedGetCharac {
  status: 'found' | 'not_found' | 'risk_retry' | 'error';
  playerName?: string;
  zoneId?: string;
  isBanned?: boolean;
  errorAr?: string;
}

export function sanitizeMidasbuyNickname(raw: string): string {
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    decoded = raw;
  }
  // Strip ASCII control characters while preserving Arabic/Latin/symbols
  return decoded
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, 64);
}

export function isValidPubgId(raw: string): boolean {
  return PUBG_ID_RE.test(raw);
}

export function isSafeExternalLookupUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.replace('{id}', '5120366199'));
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host === '[::1]' ||
      host.startsWith('127.') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      host.endsWith('.local') ||
      host.endsWith('.internal')
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function parseMidasbuyGetCharacResponse(
  raw: unknown,
  editionLabelAr = 'ببجي موبايل العالمية',
): ParsedGetCharac {
  if (!raw || typeof raw !== 'object') {
    return {
      status: 'error',
      errorAr: 'استجابة غير متوقعة من خادم التحقق. حاول مرة أخرى.',
    };
  }

  const obj = raw as {
    ret?: number | string;
    err_code?: number | string;
    msg?: string;
    info?: {
      charac_name?: string;
      user_name?: string;
      zoneid?: string | number;
      is_ban?: boolean;
    };
    charac_name?: string;
  };

  const ret = typeof obj.ret === 'string' ? Number(obj.ret) : obj.ret;
  const errCode = typeof obj.err_code === 'string' ? Number(obj.err_code) : obj.err_code;
  const msg = typeof obj.msg === 'string' ? obj.msg.toLowerCase() : '';

  if (ret === 0) {
    const rawName = obj.info?.charac_name || obj.info?.user_name || obj.charac_name || '';
    const cleaned = sanitizeMidasbuyNickname(String(rawName));
    if (cleaned.length > 0) {
      return {
        status: 'found',
        playerName: cleaned,
        zoneId: obj.info?.zoneid !== undefined ? String(obj.info.zoneid) : '1',
        isBanned: Boolean(obj.info?.is_ban),
      };
    }
    return {
      status: 'not_found',
      errorAr: `لم يتم العثور على اسم حساب مرتبط بهذا الـ ID في ${editionLabelAr}.`,
    };
  }

  if (ret === 1101 || errCode === 1101 || ret === 6 || msg.includes('risk') || msg.includes('ctoken')) {
    return { status: 'risk_retry' };
  }

  if (
    ret === 1 ||
    ret === 2 ||
    ret === 1001 ||
    ret === 1002 ||
    errCode === 1 ||
    msg.includes('not found') ||
    msg.includes('no data') ||
    msg.includes('load role') ||
    msg.includes('invalid') ||
    msg.includes('openid') ||
    msg.includes('charac') ||
    msg.includes('role')
  ) {
    return {
      status: 'not_found',
      errorAr: `رقم الـ ID غير موجود في ${editionLabelAr} — تأكد من الرقم وحاول مرة أخرى.`,
    };
  }

  return {
    status: 'error',
    errorAr: 'تعذر التحقق من الحساب حالياً — حاول مرة أخرى بعد لحظات.',
  };
}

function findChromeBinary(): string | null {
  const candidates = [
    process.env.MIDASBUY_CHROME_PATH?.trim(),
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell',
    '/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-linux64/chrome-headless-shell',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
  ].filter((p): p is string => Boolean(p));

  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) return candidate;
    } catch {
      // Ignore permission errors
    }
  }
  return null;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

interface PendingCommand {
  resolve: (value: unknown) => void;
  reject: (err: Error) => void;
  timer: NodeJS.Timeout;
}

class SimpleCdpClient {
  private ws: WebSocket;
  private nextId = 1;
  private pending = new Map<number, PendingCommand>();
  private eventListeners = new Map<string, Set<(params: Record<string, unknown>, sessionId?: string) => void>>();
  public closed = false;

  private constructor(ws: WebSocket) {
    this.ws = ws;
    ws.addEventListener('message', (event) => {
      try {
        const msg = JSON.parse(String(event.data)) as {
          id?: number;
          result?: unknown;
          error?: { message?: string };
          method?: string;
          params?: Record<string, unknown>;
          sessionId?: string;
        };
        if (typeof msg.id === 'number') {
          const item = this.pending.get(msg.id);
          if (item) {
            clearTimeout(item.timer);
            this.pending.delete(msg.id);
            if (msg.error) {
              item.reject(new Error(msg.error.message || 'CDP command failed'));
            } else {
              item.resolve(msg.result);
            }
          }
        } else if (msg.method) {
          const listeners = this.eventListeners.get(msg.method);
          if (listeners) {
            for (const fn of listeners) {
              try {
                fn(msg.params ?? {}, msg.sessionId);
              } catch {
                // Ignore listener error
              }
            }
          }
        }
      } catch {
        // Ignore malformed frame
      }
    });

    ws.addEventListener('close', () => {
      this.closed = true;
      for (const [, item] of this.pending) {
        clearTimeout(item.timer);
        item.reject(new Error('CDP connection closed'));
      }
      this.pending.clear();
    });
  }

  static connect(wsUrl: string, timeoutMs = 8000): Promise<SimpleCdpClient> {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(wsUrl);
      const timer = setTimeout(() => {
        try {
          ws.close();
        } catch {
          // ignore
        }
        reject(new Error('CDP connect timeout'));
      }, timeoutMs);

      ws.addEventListener('open', () => {
        clearTimeout(timer);
        resolve(new SimpleCdpClient(ws));
      });
      ws.addEventListener('error', () => {
        clearTimeout(timer);
        reject(new Error('CDP WebSocket error'));
      });
    });
  }

  on(method: string, handler: (params: Record<string, unknown>, sessionId?: string) => void): void {
    let set = this.eventListeners.get(method);
    if (!set) {
      set = new Set();
      this.eventListeners.set(method, set);
    }
    set.add(handler);
  }

  send<T = Record<string, unknown>>(
    method: string,
    params: Record<string, unknown> = {},
    sessionId?: string,
    timeoutMs = 10000,
  ): Promise<T> {
    if (this.closed) {
      return Promise.reject(new Error('CDP client is closed'));
    }
    const id = this.nextId++;
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP timeout on ${method}`));
      }, timeoutMs);
      this.pending.set(id, {
        resolve: resolve as (v: unknown) => void,
        reject,
        timer,
      });
      const payload: Record<string, unknown> = { id, method, params };
      if (sessionId) payload.sessionId = sessionId;
      this.ws.send(JSON.stringify(payload));
    });
  }

  async evaluate<T = unknown>(
    expression: string,
    sessionId?: string,
    timeoutMs = 10000,
  ): Promise<T> {
    const res = await this.send<{
      result?: { value?: T; description?: string };
      exceptionDetails?: { text?: string; exception?: { description?: string } };
    }>(
      'Runtime.evaluate',
      {
        expression,
        returnByValue: true,
        awaitPromise: true,
      },
      sessionId,
      timeoutMs,
    );
    if (res.exceptionDetails) {
      throw new Error(
        res.exceptionDetails.exception?.description ||
          res.exceptionDetails.text ||
          'Runtime.evaluate exception',
      );
    }
    return res.result?.value as T;
  }

  close(): void {
    this.closed = true;
    try {
      this.ws.close();
    } catch {
      // ignore
    }
  }
}

interface CacheEntry {
  outcome: MidasbuyLookupOutcome;
  expiresAt: number;
}

class MidasbuyBrowserWorker {
  private readonly targetUrl: string;
  private readonly editionLabelAr: string;
  private proc: ChildProcess | null = null;
  private cdp: SimpleCdpClient | null = null;
  private replayReady = false;
  private warming = false;
  private idleTimer: NodeJS.Timeout | null = null;
  private queue: Promise<unknown> = Promise.resolve();
  private cache = new Map<string, CacheEntry>();

  constructor(targetUrl = MIDASBUY_PUBGM_URL, editionLabelAr = 'ببجي موبايل العالمية') {
    this.targetUrl = targetUrl;
    this.editionLabelAr = editionLabelAr;
    const cleanup = () => {
      this.destroy();
    };
    process.once('SIGINT', cleanup);
    process.once('SIGTERM', cleanup);
    process.once('exit', cleanup);
  }

  private setCache(playerId: string, entry: CacheEntry): void {
    if (this.cache.size >= MAX_CACHE_ENTRIES) {
      const now = Date.now();
      for (const [key, val] of this.cache) {
        if (val.expiresAt <= now) {
          this.cache.delete(key);
        }
      }
      if (this.cache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = this.cache.keys().next().value;
        if (oldestKey) this.cache.delete(oldestKey);
      }
    }
    this.cache.set(playerId, entry);
  }

  private resetIdleTimer(): void {
    if (this.idleTimer) clearTimeout(this.idleTimer);
    this.idleTimer = setTimeout(() => {
      this.destroy();
    }, IDLE_SHUTDOWN_MS);
    this.idleTimer.unref?.();
  }

  public destroy(): void {
    if (this.idleTimer) {
      clearTimeout(this.idleTimer);
      this.idleTimer = null;
    }
    this.replayReady = false;
    if (this.cdp) {
      this.cdp.close();
      this.cdp = null;
    }
    if (this.proc) {
      try {
        this.proc.kill('SIGKILL');
      } catch {
        // ignore
      }
      this.proc = null;
    }
  }

  private async launchAndConnect(): Promise<void> {
    const chromePath = findChromeBinary();
    if (!chromePath) {
      throw new Error('Headless Chromium binary not available');
    }

    this.destroy();

    const isHeadlessShell = chromePath.includes('headless-shell');
    const args = [
      ...(isHeadlessShell ? [] : ['--headless=new']),
      '--remote-debugging-port=0',
      '--remote-debugging-address=127.0.0.1',
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-gpu',
      '--disable-dev-shm-usage',
      '--disable-background-networking',
      '--disable-default-apps',
      '--disable-extensions',
      '--blink-settings=imagesEnabled=false',
      '--disable-features=Translate,BackForwardCache',
      '--mute-audio',
      '--window-size=1280,900',
      '--user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      'about:blank',
    ];

    const child = spawn(chromePath, args, {
      stdio: ['ignore', 'ignore', 'pipe'],
      shell: false,
    });
    this.proc = child;

    const port = await new Promise<number>((resolve, reject) => {
      let buffer = '';
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          reject(new Error('Chromium startup timeout'));
        }
      }, 10000);

      child.stderr?.on('data', (chunk: Buffer) => {
        if (settled) return;
        buffer += chunk.toString('utf8');
        const match = buffer.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//);
        if (match) {
          settled = true;
          clearTimeout(timer);
          resolve(Number(match[1]));
        }
      });

      child.once('exit', (code) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          reject(new Error(`Chromium exited prematurely (${code ?? 'unknown'})`));
        }
      });
    });

    const listRes = await fetch(`http://127.0.0.1:${port}/json/list`, {
      signal: AbortSignal.timeout(4000),
    });
    const targets = (await listRes.json()) as Array<{
      type?: string;
      webSocketDebuggerUrl?: string;
    }>;
    const pageTarget = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
    if (!pageTarget?.webSocketDebuggerUrl) {
      throw new Error('No page target found in Chromium');
    }

    const cdp = await SimpleCdpClient.connect(pageTarget.webSocketDebuggerUrl, 8000);
    this.cdp = cdp;

    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Network.enable').catch(() => {});
    await cdp
      .send('Network.setBlockedURLs', {
        urls: [
          '*.png',
          '*.jpg',
          '*.jpeg',
          '*.webp',
          '*.gif',
          '*.mp4',
          '*.webm',
          '*.woff',
          '*.woff2',
          '*googletagmanager.com*',
          '*google-analytics.com*',
          '*doubleclick.net*',
          '*connect.facebook.net*',
          '*analytics.tiktok.com*',
        ],
      })
      .catch(() => {});
    await cdp.send('Page.navigate', { url: this.targetUrl });

    // Wait for Midasbuy's player ID trigger button to render and open the same-origin playerid_enter iframe
    let triggerClicked = false;
    for (let i = 0; i < 80; i++) {
      await sleep(120);
      const found = await cdp
        .evaluate<boolean>(
          `(() => {
            const cookie = Array.from(document.querySelectorAll('button, div')).find(el => {
              const t = (el.textContent || '').trim();
              return t.includes('قبول جميع ملفات تعريف الارتباط') || t === 'Accept All' || t.includes('모두 동의');
            });
            if (cookie && cookie.offsetParent !== null) {
              cookie.click();
            }
            const btn = document.querySelector('[class*="user_tab_box"]');
            if (btn) {
              btn.click();
              return true;
            }
            return false;
          })()`,
        )
        .catch(() => false);
      if (found) {
        triggerClicked = true;
        break;
      }
    }

    if (!triggerClicked) {
      throw new Error('Midasbuy PUBG page did not render player trigger in time');
    }

    // Wait for the same-origin playerid_enter iframe to finish mounting input + xMidas + xMidasToken
    let iframeReady = false;
    for (let i = 0; i < 90; i++) {
      await sleep(100);
      const ready = await cdp
        .evaluate<boolean>(
          `(() => {
            const iframe = document.querySelector('iframe[src*="playerid_enter"]');
            if (!iframe) return false;
            try {
              const win = iframe.contentWindow;
              const doc = iframe.contentDocument;
              if (!win || !doc) return false;
              const inp = doc.querySelector('input[type="text"], input[type="tel"], input[placeholder*="معرف"], input[placeholder*="ID"], input[placeholder*="플레이어"]');
              const token = doc.getElementById('xMidasToken')?.value;
              return Boolean(inp && typeof win.xMidas === 'function' && token);
            } catch {
              return false;
            }
          })()`,
        )
        .catch(() => false);

      if (ready) {
        iframeReady = true;
        break;
      }

      if (i === 8 || i === 18) {
        await cdp
          .evaluate(
            `(() => {
              const btn = document.querySelector('[class*="user_tab_box"]');
              if (btn) btn.click();
            })()`,
          )
          .catch(() => {});
      }
    }

    if (!iframeReady) {
      throw new Error('Midasbuy playerid_enter iframe did not initialize');
    }
  }

  private async bootstrapWithFirstLookup(playerId: string): Promise<ParsedGetCharac> {
    if (!this.cdp) {
      throw new Error('CDP session not ready');
    }

    const safeIdJson = JSON.stringify(playerId);

    const rawResp = await this.cdp.evaluate<unknown>(
      `(async () => {
        const targetId = ${safeIdJson};
        const iframe = document.querySelector('iframe[src*="playerid_enter"]');
        if (!iframe || !iframe.contentWindow || !iframe.contentDocument) {
          return { resp: null, hasBase: false };
        }
        const win = iframe.contentWindow;
        const doc = iframe.contentDocument;

        if (!win.__rpHooksInstalled) {
          win.__rpHooksInstalled = true;
          win.__rpBasePayload = null;
          win.__rpLastResp = null;

          const origXMidas = win.xMidas;
          win.xMidas = function(arg) {
            try {
              if (arg && typeof arg.d === 'string' && arg.d.includes('"openid"')) {
                const parsed = JSON.parse(arg.d);
                if (parsed && parsed.appid && parsed.openid) {
                  win.__rpBasePayload = parsed;
                }
              }
            } catch {}
            return origXMidas.apply(this, arguments);
          };

          const origXhrOpen = win.XMLHttpRequest.prototype.open;
          const origXhrSend = win.XMLHttpRequest.prototype.send;
          win.XMLHttpRequest.prototype.open = function(method, url) {
            this.__rpUrl = String(url || '');
            return origXhrOpen.apply(this, arguments);
          };
          win.XMLHttpRequest.prototype.send = function() {
            if (this.__rpUrl && this.__rpUrl.includes('getCharac')) {
              this.addEventListener('load', () => {
                try {
                  win.__rpLastResp = JSON.parse(this.responseText);
                } catch {}
              });
            }
            return origXhrSend.apply(this, arguments);
          };

          const origFetch = win.fetch.bind(win);
          win.fetch = async function(input, init) {
            const url = typeof input === 'string' ? input : (input && input.url) || '';
            const res = await origFetch(input, init);
            if (url.includes('getCharac')) {
              try {
                const clone = res.clone();
                win.__rpLastResp = await clone.json();
              } catch {}
            }
            return res;
          };

          win.__rpReplayLookup = async function(openid) {
            if (!win.__rpBasePayload) {
              return { __rpMissingBase: true };
            }
            const token = doc.getElementById('xMidasToken')?.value || '';
            const ver = doc.getElementById('xMidasVersion')?.value || '1.0.1';
            if (!token || typeof origXMidas !== 'function') {
              return { __rpMissingBase: true };
            }
            const obj = {
              ...win.__rpBasePayload,
              openid: String(openid),
              _id: Math.random(),
            };
            const hex = origXMidas({ d: JSON.stringify(obj) });
            if (!hex || typeof hex !== 'string') {
              return { __rpMissingBase: true };
            }
            const bytes = (hex.match(/../g) || []).map(h => parseInt(h, 16));
            const encrypt_msg = win.btoa(String.fromCharCode(...bytes));
            const res = await origFetch('/interface/getCharac', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json, text/plain, */*',
              },
              body: JSON.stringify({ encrypt_msg, ctoken_ver: ver, ctoken: token }),
            });
            return await res.json();
          };
        }

        win.__rpLastResp = null;
        const inp = doc.querySelector('input[type="text"], input[type="tel"], input[placeholder*="معرف"], input[placeholder*="ID"], input[placeholder*="플레이어"]');
        if (!inp) return { resp: null, hasBase: false };

        const nativeSetter = Object.getOwnPropertyDescriptor(win.HTMLInputElement.prototype, 'value')?.set;
        if (nativeSetter) {
          nativeSetter.call(inp, targetId);
        } else {
          inp.value = targetId;
        }
        inp.dispatchEvent(new win.Event('input', { bubbles: true }));
        inp.dispatchEvent(new win.Event('change', { bubbles: true }));

        await new Promise(r => setTimeout(r, 60));

        const confirmEls = Array.from(doc.querySelectorAll('button, div')).filter(el =>
          /^(حسناً|حسنا|موافق|تأكيد|OK|확인)$/i.test((el.textContent || '').trim())
        );
        if (confirmEls.length > 0) {
          confirmEls[confirmEls.length - 1].click();
        } else {
          inp.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        }

        for (let i = 0; i < 100; i++) {
          if (win.__rpLastResp) {
            return { resp: win.__rpLastResp, hasBase: Boolean(win.__rpBasePayload) };
          }
          await new Promise(r => setTimeout(r, 60));
        }
        return { resp: null, hasBase: Boolean(win.__rpBasePayload) };
      })()`,
      undefined,
      14000,
    );

    const wrapped = rawResp as { resp?: unknown; hasBase?: boolean } | null;
    if (wrapped?.hasBase) {
      this.replayReady = true;
    }
    return parseMidasbuyGetCharacResponse(wrapped?.resp, this.editionLabelAr);
  }

  private async replayLookup(playerId: string): Promise<ParsedGetCharac | 'needs_bootstrap'> {
    if (!this.cdp || !this.replayReady || this.cdp.closed) {
      return 'needs_bootstrap';
    }
    const safeIdJson = JSON.stringify(playerId);
    const raw = await this.cdp.evaluate<unknown>(
      `(async () => {
        const iframe = document.querySelector('iframe[src*="playerid_enter"]');
        const win = iframe?.contentWindow;
        if (!win || typeof win.__rpReplayLookup !== 'function') {
          return { __rpMissingBase: true };
        }
        return await win.__rpReplayLookup(${safeIdJson});
      })()`,
      undefined,
      8000,
    );

    if (raw && typeof raw === 'object' && '__rpMissingBase' in (raw as Record<string, unknown>)) {
      return 'needs_bootstrap';
    }
    return parseMidasbuyGetCharacResponse(raw, this.editionLabelAr);
  }

  private pricesCache: { outcome: MidasbuyLivePricesOutcome; fetchedAtMs: number; expiresAt: number } | null = null;

  public fetchLivePrices(forceRefresh = false): Promise<MidasbuyLivePricesOutcome> {
    const now = Date.now();
    if (
      this.pricesCache &&
      ((!forceRefresh && this.pricesCache.expiresAt > now) ||
        (forceRefresh && now - this.pricesCache.fetchedAtMs < 60_000))
    ) {
      return Promise.resolve({ ...this.pricesCache.outcome, cached: true });
    }

    const task = this.queue.then(async (): Promise<MidasbuyLivePricesOutcome> => {
      const currentNow = Date.now();
      if (
        this.pricesCache &&
        ((!forceRefresh && this.pricesCache.expiresAt > currentNow) ||
          (forceRefresh && currentNow - this.pricesCache.fetchedAtMs < 60_000))
      ) {
        return { ...this.pricesCache.outcome, cached: true };
      }

      this.resetIdleTimer();

      try {
        if (!this.cdp || this.cdp.closed) {
          await this.launchAndConnect();
          await this.cdp!.send('Page.navigate', { url: this.targetUrl });
        }

        const cdp = this.cdp!;
        let rawCards: string[] = [];

        for (let i = 0; i < 45; i++) {
          await sleep(180);
          const extracted = await cdp
            .evaluate<string[]>(
              `(() => {
                const nodes = Array.from(document.querySelectorAll('li, div, button, a'));
                const out = [];
                for (const el of nodes) {
                  const text = (el.innerText || '').replace(/\\s+/g, ' ').trim();
                  if (!text || text.length < 6 || text.length > 160) continue;
                  if (/(EGP|ج\\.م)/i.test(text) && /\\b(60|300|325|600|660|1500|1800|3000|3850|6000|8100)\\b/.test(text)) {
                    out.push(text);
                  }
                }
                return Array.from(new Set(out)).slice(0, 80);
              })()`,
            )
            .catch(() => []);

          if (Array.isArray(extracted) && extracted.length >= 3) {
            rawCards = extracted;
            break;
          }
        }

        const items = parseMidasbuyPriceCardsFromText(rawCards);
        if (items.length > 0) {
          const summary = summarizeMidasbuyLiveItems(items);
          const outcome: MidasbuyLivePricesOutcome = {
            ok: true,
            source: 'midasbuy_live',
            currency: 'EGP',
            fetchedAt: new Date().toISOString(),
            detectedGlobalDiscountPct: summary.detectedGlobalDiscountPct,
            priceChangeStatus: summary.priceChangeStatus,
            summaryAr: summary.summaryAr,
            items,
          };
          this.pricesCache = {
            outcome,
            fetchedAtMs: Date.now(),
            expiresAt: Date.now() + 20 * 60 * 1000,
          };
          return outcome;
        }
      } catch {
        this.destroy();
      }

      return {
        ok: false,
        source: 'midasbuy_live',
        currency: 'EGP',
        fetchedAt: new Date().toISOString(),
        detectedGlobalDiscountPct: 0,
        priceChangeStatus: 'normal',
        items: [],
        errorAr: 'تعذر قراءة أسعار Midasbuy مصر الحية حالياً — جاري استخدام آخر مرجع محفوظ.',
      };
    });

    this.queue = task.catch(() => {});
    return task;
  }

  public warmUp(): void {
    if (this.warming) return;
    if (this.replayReady && this.cdp && !this.cdp.closed) {
      this.resetIdleTimer();
      return;
    }
    this.warming = true;
    void this.lookup('5120366199')
      .catch(() => {})
      .finally(() => {
        this.warming = false;
      });
  }

  public lookup(playerId: string): Promise<MidasbuyLookupOutcome> {
    if (!isValidPubgId(playerId)) {
      return Promise.resolve({
        status: 'error',
        playerId,
        source: 'midasbuy',
        errorAr: 'أدخل رقم ID صحيح مكوّن من 8 إلى 12 رقماً.',
      });
    }

    const now = Date.now();
    const hit = this.cache.get(playerId);
    if (hit && hit.expiresAt > now) {
      return Promise.resolve({ ...hit.outcome, cached: true });
    }

    const task = this.queue.then(async (): Promise<MidasbuyLookupOutcome> => {
      const queuedHit = this.cache.get(playerId);
      if (queuedHit && queuedHit.expiresAt > Date.now()) {
        return { ...queuedHit.outcome, cached: true };
      }

      this.resetIdleTimer();

      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          let parsed: ParsedGetCharac | 'needs_bootstrap' = 'needs_bootstrap';

          if (this.replayReady && this.cdp && !this.cdp.closed) {
            parsed = await this.replayLookup(playerId).catch(() => 'needs_bootstrap');
          }

          if (parsed === 'needs_bootstrap' || parsed.status === 'risk_retry') {
            await this.launchAndConnect();
            parsed = await this.bootstrapWithFirstLookup(playerId);
          }

          if (parsed.status === 'risk_retry') {
            this.destroy();
            continue;
          }

          if (parsed.status === 'found' && parsed.playerName) {
            const outcome: MidasbuyLookupOutcome = {
              status: 'found',
              playerId,
              playerName: parsed.playerName,
              zoneId: parsed.zoneId,
              isBanned: parsed.isBanned,
              source: 'midasbuy',
            };
            this.setCache(playerId, {
              outcome,
              expiresAt: Date.now() + CACHE_FOUND_TTL_MS,
            });
            return outcome;
          }

          if (parsed.status === 'not_found') {
            const outcome: MidasbuyLookupOutcome = {
              status: 'not_found',
              playerId,
              source: 'midasbuy',
              errorAr: `رقم الـ ID غير موجود في ${this.editionLabelAr} — تأكد من الرقم وحاول مرة أخرى.`,
            };
            this.setCache(playerId, {
              outcome,
              expiresAt: Date.now() + CACHE_NOT_FOUND_TTL_MS,
            });
            return outcome;
          }

          this.destroy();
        } catch {
          this.destroy();
        }
      }

      return {
        status: 'error',
        playerId,
        source: 'midasbuy',
        errorAr: 'تعذر الاتصال بخادم التحقق الآن — حاول مرة أخرى بعد لحظات.',
      };
    });

    this.queue = task.catch(() => {});
    return task;
  }
}

export const midasbuyWorker = new MidasbuyBrowserWorker(
  MIDASBUY_PUBGM_URL,
  'ببجي موبايل العالمية',
);

export const midasbuyKrWorker = new MidasbuyBrowserWorker(
  MIDASBUY_PUBGM_KR_URL,
  'ببجي موبايل الكورية',
);

export async function lookupCustomWrapperApi(playerId: string): Promise<MidasbuyLookupOutcome | null> {
  const customUrl = process.env.MIDASBUY_LOOKUP_URL?.trim();
  const customApiKey = process.env.MIDASBUY_API_KEY?.trim();
  if (!customUrl || !isSafeExternalLookupUrl(customUrl)) {
    return null;
  }

  try {
    const targetUrl = customUrl.includes('{id}')
      ? customUrl.replace('{id}', encodeURIComponent(playerId))
      : `${customUrl}${customUrl.includes('?') ? '&' : '?'}id=${encodeURIComponent(playerId)}`;
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'User-Agent': 'RedPowerEgypt/1.0',
    };
    if (customApiKey) {
      headers['X-Api-Key'] = customApiKey;
      headers['Authorization'] = `Bearer ${customApiKey}`;
    }
    const res = await fetch(targetUrl, {
      headers,
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Record<string, unknown>;
    const nested = (data.data ?? data.result ?? data.player ?? {}) as Record<string, unknown>;
    const rawName =
      data.charac_name ??
      data.nickname ??
      data.username ??
      data.playerName ??
      nested.charac_name ??
      nested.nickname ??
      nested.username ??
      nested.name;
    if (typeof rawName === 'string' && rawName.trim().length > 0) {
      return {
        status: 'found',
        playerId,
        playerName: sanitizeMidasbuyNickname(rawName),
        source: 'custom_api',
      };
    }
  } catch {
    // Fall through to Midasbuy live browser lookup
  }

  return null;
}
