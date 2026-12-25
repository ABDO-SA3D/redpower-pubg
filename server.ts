import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import zlib from 'zlib';
import { createServer as createViteServer } from 'vite';
import {
  PUBG_ID_RE,
  lookupCustomWrapperApi,
  midasbuyKrWorker,
  midasbuyWorker,
} from './server/midasbuyLookup.ts';
import {
  DEFAULT_MIDASBUY_TIERS,
  createDefaultLiveStoreContext,
  type LiveStoreContextSnapshot,
  type RuntimeOrderSnapshot,
} from './shared/workforce/index.ts';
import {
  createWorkforceRouter,
  mergeLiveMidasbuyIntoTiers,
  startWorkforceHeartbeatScheduler,
  verifyFirebaseAdminBearerToken,
} from './server/workforce/workforceRoutes.ts';
import {
  addStoredReview,
  adminCreateAccount,
  adminDeleteAccount,
  adminUpdateAccountRole,
  authenticateAdmin,
  createClearSessionCookieHeader,
  createSessionCookieHeader,
  createStoredOrder,
  deleteStoredCoupon,
  deleteStoredReview,
  getOrdersForSession,
  getSessionFromCookieHeader,
  getStoreSettings,
  getStoredCoupons,
  getStoredReviews,
  isEmailAuthorizedAdmin,
  listAllAccounts,
  loginCustomerAccount,
  lookupPublicStoredOrder,
  registerCustomerAccount,
  saveStoreSettings,
  updateStoredOrderStatus,
  upsertStoredCoupon,
  type StoredCoupon,
  type StoredOrder,
  type StoredStoreSettings,
} from './server/localStore.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface LiveLookupResult {
  ok: boolean;
  playerId: string;
  playerName: string;
  serverAr: string;
  source: 'midasbuy' | 'id_verified';
  notFound?: boolean;
  cached?: boolean;
  errorAr?: string;
}

// Per-IP sliding window rate limiters (lookup: 25/min, warm: 6/min, auth: 15/min, orders: 20/min)
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 25;
const WARM_MAX_REQUESTS = 6;
const AUTH_MAX_REQUESTS = 15;
const ORDER_POST_MAX_REQUESTS = 20;
const rateBuckets = new Map<string, number[]>();
const warmBuckets = new Map<string, number[]>();
const authBuckets = new Map<string, number[]>();
const orderPostBuckets = new Map<string, number[]>();

function isBucketRateLimited(
  buckets: Map<string, number[]>,
  ipKey: string,
  maxRequests: number,
): boolean {
  const now = Date.now();
  const safeKey = ipKey.slice(0, 64);
  const prev = buckets.get(safeKey) ?? [];
  const fresh = prev.filter((ts) => now - ts < RATE_WINDOW_MS);
  if (fresh.length >= maxRequests) {
    buckets.set(safeKey, fresh);
    return true;
  }
  fresh.push(now);
  buckets.set(safeKey, fresh);
  if (buckets.size > 500) {
    for (const [key, stamps] of buckets) {
      if (stamps.every((ts) => now - ts >= RATE_WINDOW_MS)) {
        buckets.delete(key);
      }
    }
    while (buckets.size > 1000) {
      const oldest = buckets.keys().next().value;
      if (!oldest) break;
      buckets.delete(oldest);
    }
  }
  return false;
}

function isRateLimited(ipKey: string): boolean {
  return isBucketRateLimited(rateBuckets, ipKey, RATE_MAX_REQUESTS);
}

function getClientIp(req: express.Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim().slice(0, 64);
  }
  return (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 64);
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use('/api/orders', express.json({ limit: '400kb' }));
  app.use('/api/workforce', express.json({ limit: '256kb' }));
  app.use(express.json({ limit: '64kb' }));

  // Defensive HTTP Security Headers & Strict Secret/Dotfile Blocking on every response
  app.use((req, res, next) => {
    const reqPath = (req.path || '').toLowerCase();
    const isViteDevDep = !isProd && reqPath.startsWith('/node_modules/.vite/');
    if (
      (!isViteDevDep && /(^|\/)\.(?!well-known(\/|$))/.test(reqPath)) ||
      reqPath.includes('.env') ||
      reqPath.startsWith('/server/') ||
      reqPath === '/server.ts' ||
      (isProd && reqPath === '/firebase-applet-config.json') ||
      reqPath === '/package.json' ||
      reqPath === '/package-lock.json'
    ) {
      res.status(404).end();
      return;
    }

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', isProd ? 'DENY' : 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    const frameAncestorsDirective = isProd ? "frame-ancestors 'none'; " : '';
    const devConnectExtra = isProd ? '' : ' ws://localhost:* ws://127.0.0.1:*';
    res.setHeader(
      'Content-Security-Policy-Report-Only',
      `default-src 'self'; script-src 'self' https://apis.google.com https://*.firebaseapp.com https://*.googleapis.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https:; connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://*.azurecontainerapps.io wss://*.firebaseio.com${devConnectExtra}; frame-src 'self' https://*.firebaseapp.com https://accounts.google.com; object-src 'none'; base-uri 'self'; ${frameAncestorsDirective}require-trusted-types-for 'script'`,
    );
    if (reqPath.startsWith('/api/auth/') || reqPath.startsWith('/api/admin/')) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
      res.setHeader('Pragma', 'no-cache');
    }
    if (reqPath.startsWith('/api/') || reqPath.startsWith('/rp-admin')) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    }
    if (isProd || req.secure || req.headers['x-forwarded-proto'] === 'https') {
      res.setHeader('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
    }
    next();
  });

  app.get('/healthz', (_req, res) => {
    res.status(200).json({ ok: true });
  });

  // Dynamic SEO endpoints using live deployed origin (or SITE_URL env var)
  const resolveSiteBaseUrl = (req: express.Request): string => {
    const configured = process.env.SITE_URL?.trim().replace(/\/+$/, '');
    if (configured && /^https?:\/\//i.test(configured)) return configured;
    const proto =
      (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim() ||
      req.protocol ||
      'https';
    const host = req.get('host') || 'redpower.store';
    return `${proto}://${host}`;
  };

  app.get('/robots.txt', (req, res) => {
    const base = resolveSiteBaseUrl(req);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /rp-admin',
        'Disallow: /api/',
        '',
        `Sitemap: ${base}/sitemap.xml`,
        `Agentmap: ${base}/.well-known/ard.json`,
        '',
      ].join('\n'),
    );
  });

  app.get('/llms.txt', (_req, res) => {
    const candidates = [
      path.resolve(__dirname, 'dist', 'llms.txt'),
      path.resolve(__dirname, 'public', 'llms.txt'),
    ];
    const target = candidates.find((p) => fs.existsSync(p));
    if (!target) {
      res.status(404).type('text/plain').send('Not found');
      return;
    }
    res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.sendFile(target);
  });

  app.get('/.well-known/ard.json', (_req, res) => {
    const candidates = [
      path.resolve(__dirname, 'dist', '.well-known', 'ard.json'),
      path.resolve(__dirname, 'public', '.well-known', 'ard.json'),
    ];
    const target = candidates.find((p) => fs.existsSync(p));
    if (!target) {
      res.status(404).type('application/json').json({ error: 'Not found' });
      return;
    }
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.sendFile(target);
  });

  app.get('/sitemap.xml', (req, res) => {
    const base = resolveSiteBaseUrl(req);
    const today = new Date().toISOString().slice(0, 10);
    const urls = [
      { loc: `${base}/`, changefreq: 'daily', priority: '1.0' },
      { loc: `${base}/#policy-faq`, changefreq: 'weekly', priority: '0.7' },
      { loc: `${base}/#policy-refund`, changefreq: 'monthly', priority: '0.5' },
      { loc: `${base}/#policy-terms`, changefreq: 'monthly', priority: '0.5' },
      { loc: `${base}/#policy-privacy`, changefreq: 'monthly', priority: '0.5' },
    ];
    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...urls.map(
        (u) =>
          `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`,
      ),
      '</urlset>',
      '',
    ].join('\n');
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(xml);
  });

  // ---------------- Local Auth & Hidden Admin Session API ----------------
  const isSecureReq = (req: express.Request) =>
    isProd || req.secure || req.headers['x-forwarded-proto'] === 'https';

  app.get('/api/auth/me', (req, res) => {
    const user = getSessionFromCookieHeader(req.headers.cookie);
    res.json({
      user,
      isAdmin: user?.role === 'admin',
    });
  });

  app.post('/api/auth/register', (req, res) => {
    const clientIp = getClientIp(req);
    if (isBucketRateLimited(authBuckets, clientIp, AUTH_MAX_REQUESTS)) {
      res.status(429).json({ ok: false, errorAr: 'محاولات كثيرة جداً — انتظر دقيقة وحاول مجدداً.' });
      return;
    }
    const { name, email, password } = (req.body ?? {}) as Record<string, unknown>;
    const outcome = registerCustomerAccount(
      typeof name === 'string' ? name : '',
      typeof email === 'string' ? email : '',
      typeof password === 'string' ? password : '',
    );
    if (!outcome.ok) {
      res.status(400).json(outcome);
      return;
    }
    res.setHeader('Set-Cookie', createSessionCookieHeader(outcome.user, isSecureReq(req)));
    res.status(201).json({ ok: true, user: outcome.user, isAdmin: false });
  });

  app.post('/api/auth/login', (req, res) => {
    const clientIp = getClientIp(req);
    if (isBucketRateLimited(authBuckets, clientIp, AUTH_MAX_REQUESTS)) {
      res.status(429).json({ ok: false, errorAr: 'محاولات كثيرة جداً — انتظر دقيقة وحاول مجدداً.' });
      return;
    }
    const { email, password } = (req.body ?? {}) as Record<string, unknown>;
    const outcome = loginCustomerAccount(
      typeof email === 'string' ? email : '',
      typeof password === 'string' ? password : '',
    );
    if (!outcome.ok) {
      res.status(401).json(outcome);
      return;
    }
    res.setHeader('Set-Cookie', createSessionCookieHeader(outcome.user, isSecureReq(req)));
    res.json({ ok: true, user: outcome.user, isAdmin: false });
  });

  app.post('/api/auth/admin/login', (req, res) => {
    const clientIp = getClientIp(req);
    if (isBucketRateLimited(authBuckets, clientIp, AUTH_MAX_REQUESTS)) {
      res.status(429).json({ ok: false, errorAr: 'محاولات كثيرة جداً — انتظر دقيقة وحاول مجدداً.' });
      return;
    }
    const { username, password } = (req.body ?? {}) as Record<string, unknown>;
    const outcome = authenticateAdmin(
      typeof username === 'string' ? username : '',
      typeof password === 'string' ? password : '',
    );
    if (!outcome.ok) {
      res.status(401).json(outcome);
      return;
    }
    res.setHeader('Set-Cookie', createSessionCookieHeader(outcome.user, isSecureReq(req)));
    res.json({ ok: true, user: outcome.user, isAdmin: true });
  });

  app.post('/api/auth/logout', (req, res) => {
    res.setHeader('Set-Cookie', createClearSessionCookieHeader(isSecureReq(req)));
    res.json({ ok: true });
  });

  // Verify a Firebase Google ID token via Identity Toolkit and mint an HttpOnly session cookie
  let cachedFirebaseApiKey: string | null = null;
  const getFirebaseApiKey = (): string => {
    if (cachedFirebaseApiKey !== null) return cachedFirebaseApiKey;
    const fromEnv = process.env.FIREBASE_WEB_API_KEY?.trim();
    if (fromEnv) {
      cachedFirebaseApiKey = fromEnv;
      return cachedFirebaseApiKey;
    }
    try {
      const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
      const raw = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as { apiKey?: string };
      cachedFirebaseApiKey = typeof raw.apiKey === 'string' ? raw.apiKey.trim() : '';
    } catch {
      cachedFirebaseApiKey = '';
    }
    return cachedFirebaseApiKey;
  };

  app.post('/api/auth/firebase-sync', async (req, res) => {
    const clientIp = getClientIp(req);
    if (isBucketRateLimited(authBuckets, clientIp, AUTH_MAX_REQUESTS)) {
      res.status(429).json({ ok: false, errorAr: 'محاولات كثيرة جداً — انتظر دقيقة وحاول مجدداً.' });
      return;
    }
    const { idToken } = (req.body ?? {}) as Record<string, unknown>;
    if (typeof idToken !== 'string' || idToken.trim().length < 20 || idToken.length > 8192) {
      res.status(400).json({ ok: false, errorAr: 'رمز الجلسة غير صالح.' });
      return;
    }
    const apiKey = getFirebaseApiKey();
    if (!apiKey) {
      res.status(503).json({ ok: false, errorAr: 'إعدادات Firebase غير متوفرة على الخادم.' });
      return;
    }

    try {
      const verifyRes = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken: idToken.trim() }),
        },
      );
      if (!verifyRes.ok) {
        res.status(401).json({ ok: false, errorAr: 'تعذر التحقق من جلسة Google.' });
        return;
      }
      const data = (await verifyRes.json()) as {
        users?: Array<{
          localId?: string;
          email?: string;
          emailVerified?: boolean;
          displayName?: string;
        }>;
      };
      const fbUser = data.users?.[0];
      if (!fbUser?.localId || !fbUser.email || !fbUser.emailVerified) {
        res.status(401).json({ ok: false, errorAr: 'الحساب غير موثّق البريد الإلكتروني.' });
        return;
      }
      const email = fbUser.email.trim().toLowerCase();
      const admin = isEmailAuthorizedAdmin(email);
      const sessionUser = {
        uid: fbUser.localId,
        displayName: (fbUser.displayName || email.split('@')[0] || 'مستخدم').trim().slice(0, 80),
        email,
        emailVerified: true,
        role: admin ? ('admin' as const) : ('customer' as const),
        provider: admin ? ('admin' as const) : ('local' as const),
      };
      res.setHeader('Set-Cookie', createSessionCookieHeader(sessionUser, isSecureReq(req)));
      res.json({ ok: true, user: sessionUser, isAdmin: admin });
    } catch {
      res.status(503).json({ ok: false, errorAr: 'تعذر الاتصال بخدمة التحقق من الحساب.' });
    }
  });

  // ---------------- Admin Account & Subscriber Management ----------------
  app.get('/api/admin/accounts', (req, res) => {
    const session = getSessionFromCookieHeader(req.headers.cookie);
    if (session?.role !== 'admin') {
      res.status(403).json({ ok: false, errorAr: 'يتطلب صلاحية الأدمن.' });
      return;
    }
    res.json({ ok: true, accounts: listAllAccounts() });
  });

  app.post('/api/admin/accounts', (req, res) => {
    const session = getSessionFromCookieHeader(req.headers.cookie);
    if (session?.role !== 'admin') {
      res.status(403).json({ ok: false, errorAr: 'يتطلب صلاحية الأدمن.' });
      return;
    }
    const { name, email, password, role } = (req.body ?? {}) as Record<string, unknown>;
    const outcome = adminCreateAccount(
      typeof name === 'string' ? name : '',
      typeof email === 'string' ? email : '',
      typeof password === 'string' ? password : '',
      role === 'admin' ? 'admin' : 'customer',
    );
    if (!outcome.ok) {
      res.status(400).json(outcome);
      return;
    }
    res.status(201).json({ ok: true, account: outcome.account, accounts: listAllAccounts() });
  });

  app.delete('/api/admin/accounts/:uid', (req, res) => {
    const session = getSessionFromCookieHeader(req.headers.cookie);
    if (session?.role !== 'admin') {
      res.status(403).json({ ok: false, errorAr: 'يتطلب صلاحية الأدمن.' });
      return;
    }
    const accounts = adminDeleteAccount(String(req.params.uid ?? ''));
    res.json({ ok: true, accounts });
  });

  app.patch('/api/admin/accounts/:uid/role', (req, res) => {
    const session = getSessionFromCookieHeader(req.headers.cookie);
    if (session?.role !== 'admin') {
      res.status(403).json({ ok: false, errorAr: 'يتطلب صلاحية الأدمن.' });
      return;
    }
    const { role } = (req.body ?? {}) as Record<string, unknown>;
    const nextRole = role === 'admin' ? 'admin' : 'customer';
    const accounts = adminUpdateAccountRole(String(req.params.uid ?? ''), nextRole);
    res.json({ ok: true, accounts });
  });

  // ---------------- Store Settings, Orders, Coupons & Reviews API ----------------
  app.get('/api/store/settings', (_req, res) => {
    res.json({ ok: true, settings: getStoreSettings() });
  });

  app.put('/api/store/settings', (req, res) => {
    const session = getSessionFromCookieHeader(req.headers.cookie);
    if (session?.role !== 'admin') {
      res.status(403).json({ ok: false, errorAr: 'يتطلب صلاحية الأدمن.' });
      return;
    }
    const saved = saveStoreSettings((req.body ?? {}) as StoredStoreSettings);
    res.json({ ok: true, settings: saved });
  });

  app.get('/api/orders', (req, res) => {
    const session = getSessionFromCookieHeader(req.headers.cookie);
    res.json({ ok: true, orders: getOrdersForSession(session) });
  });

  app.get('/api/orders/track/:orderNumber', (req, res) => {
    const code = String(req.params.orderNumber ?? '').trim().toUpperCase();
    if (!/^RP-[0-9]{4,10}$/.test(code)) {
      res.status(400).json({ ok: false, errorAr: 'كود الطلب غير صالح.' });
      return;
    }
    const record = lookupPublicStoredOrder(code);
    if (!record) {
      res.status(200).json({ ok: true, found: false, record: null });
      return;
    }
    res.json({ ok: true, record });
  });

  app.post('/api/orders', (req, res) => {
    const clientIp = getClientIp(req);
    if (isBucketRateLimited(orderPostBuckets, clientIp, ORDER_POST_MAX_REQUESTS)) {
      res.status(429).json({ ok: false, errorAr: 'طلبات كثيرة جداً — انتظر دقيقة وحاول مجدداً.' });
      return;
    }

    const session = getSessionFromCookieHeader(req.headers.cookie);
    const body = (req.body ?? {}) as Partial<StoredOrder> & { isGuest?: boolean };
    const orderNumber = String(body.orderNumber ?? '').trim().toUpperCase();
    if (!/^RP-[0-9]{4,10}$/.test(orderNumber)) {
      res.status(400).json({ ok: false, errorAr: 'رقم الطلب غير صالح.' });
      return;
    }

    const cleanPlayerId = String(body.playerId ?? '').replace(/\D/g, '').slice(0, 12);
    if (!PUBG_ID_RE.test(cleanPlayerId)) {
      res.status(400).json({ ok: false, errorAr: 'رقم الـ ID غير صالح.' });
      return;
    }

    const isGuestOrder = !session;
    const receiptPreview =
      typeof body.receiptPreviewUrl === 'string' &&
      /^data:image\/(png|jpe?g|webp);base64,/i.test(body.receiptPreviewUrl) &&
      body.receiptPreviewUrl.length <= 220000
        ? body.receiptPreviewUrl
        : undefined;

    const created = createStoredOrder({
      orderNumber,
      ownerUid: session ? session.uid : undefined,
      customerName: session ? session.displayName : 'ضيف Red Power',
      customerPhone:
        typeof body.customerPhone === 'string'
          ? body.customerPhone.replace(/[^0-9+ ]/g, '').trim().slice(0, 24)
          : undefined,
      createdAtIso: new Date().toISOString(),
      gameId: body.gameId === 'pubg-kr' ? 'pubg-kr' : 'pubg-global',
      gameTitleAr: String(body.gameTitleAr ?? 'ببجي العالمية').slice(0, 60),
      playerId: cleanPlayerId,
      playerName: String(body.playerName ?? '').slice(0, 64),
      packageId: String(body.packageId ?? 'uc-660').slice(0, 32),
      totalUc: Math.max(0, Math.min(200000, Math.round(Number(body.totalUc) || 0))),
      totalEgp: Math.max(0, Math.min(500000, Math.round(Number(body.totalEgp) || 0))),
      itemsSummaryAr: String(body.itemsSummaryAr ?? '').slice(0, 140),
      paymentMethod: body.paymentMethod === 'ewallet' ? 'ewallet' : 'instapay',
      walletProvider: String(body.walletProvider ?? 'InstaPay').slice(0, 40),
      senderAccount: String(body.senderAccount ?? '').slice(0, 80),
      transferRef: String(body.transferRef ?? '').slice(0, 80),
      receiptName: String(body.receiptName ?? 'receipt.jpg').slice(0, 140),
      receiptPreviewUrl: receiptPreview,
      status: 'pending_review',
      adminNote: '',
      source: isGuestOrder ? 'local' : 'cloud',
    });
    res.status(201).json({ ok: true, order: created });
  });

  app.patch('/api/orders/:orderNumber', (req, res) => {
    const session = getSessionFromCookieHeader(req.headers.cookie);
    if (session?.role !== 'admin') {
      res.status(403).json({ ok: false, errorAr: 'يتطلب صلاحية الأدمن.' });
      return;
    }
    const orderNumber = String(req.params.orderNumber ?? '').trim().toUpperCase();
    const { status, adminNote } = (req.body ?? {}) as Record<string, unknown>;
    if (
      status !== 'pending_review' &&
      status !== 'processing' &&
      status !== 'completed' &&
      status !== 'rejected'
    ) {
      res.status(400).json({ ok: false, errorAr: 'حالة الطلب غير صالحة.' });
      return;
    }
    const updated = updateStoredOrderStatus(
      orderNumber,
      status,
      typeof adminNote === 'string' ? adminNote : '',
    );
    if (!updated) {
      res.status(404).json({ ok: false, errorAr: 'الطلب غير موجود.' });
      return;
    }
    res.json({ ok: true, order: updated });
  });

  app.get('/api/coupons', (_req, res) => {
    res.json({ ok: true, coupons: getStoredCoupons() });
  });

  app.put('/api/coupons', (req, res) => {
    const session = getSessionFromCookieHeader(req.headers.cookie);
    if (session?.role !== 'admin') {
      res.status(403).json({ ok: false, errorAr: 'يتطلب صلاحية الأدمن.' });
      return;
    }
    const coupons = upsertStoredCoupon((req.body ?? {}) as StoredCoupon);
    res.json({ ok: true, coupons });
  });

  app.delete('/api/coupons/:code', (req, res) => {
    const session = getSessionFromCookieHeader(req.headers.cookie);
    if (session?.role !== 'admin') {
      res.status(403).json({ ok: false, errorAr: 'يتطلب صلاحية الأدمن.' });
      return;
    }
    const coupons = deleteStoredCoupon(String(req.params.code ?? ''));
    res.json({ ok: true, coupons });
  });

  app.get('/api/reviews', (_req, res) => {
    res.json({ ok: true, reviews: getStoredReviews() });
  });

  app.post('/api/reviews', (req, res) => {
    const session = getSessionFromCookieHeader(req.headers.cookie);
    if (!session) {
      res.status(401).json({ ok: false, errorAr: 'سجّل دخولك أولاً لإضافة تقييم.' });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const nameAr = String(body.nameAr ?? '').trim();
    const commentAr = String(body.commentAr ?? '').trim();
    if (nameAr.length < 2 || commentAr.length < 8) {
      res.status(400).json({ ok: false, errorAr: 'يرجى كتابة الاسم وتعليق لا يقل عن 8 أحرف.' });
      return;
    }
    const review = addStoredReview({
      authorUid: session.uid,
      nameAr,
      cityAr: String(body.cityAr ?? 'مصر'),
      packAr: String(body.packAr ?? '660 UC'),
      deliveryMinutes: Number(body.deliveryMinutes ?? 10),
      commentAr,
      rating: Number(body.rating ?? 5),
    });
    res.status(201).json({ ok: true, review });
  });

  app.delete('/api/reviews/:id', (req, res) => {
    const session = getSessionFromCookieHeader(req.headers.cookie);
    if (session?.role !== 'admin') {
      res.status(403).json({ ok: false, errorAr: 'يتطلب صلاحية الأدمن.' });
      return;
    }
    const reviews = deleteStoredReview(String(req.params.id ?? ''));
    res.json({ ok: true, reviews });
  });

  // Background warm-up trigger (rate-limited per IP to prevent browser-spawn DoS)
  app.post('/api/pubg/warm', (req, res) => {
    const clientIp = getClientIp(req);
    if (isBucketRateLimited(warmBuckets, clientIp, WARM_MAX_REQUESTS)) {
      res.status(429).json({ ok: false });
      return;
    }
    midasbuyWorker.warmUp();
    res.json({ ok: true });
  });

  // Live PUBG Mobile Player ID Lookup via Midasbuy script (Global & KR)
  app.get('/api/pubg/lookup', async (req, res) => {
    const rawGame = typeof req.query.game === 'string' ? req.query.game : 'pubg-global';
    if (rawGame !== 'pubg-global' && rawGame !== 'pubg-kr') {
      res.status(400).json({ ok: false, errorAr: 'نسخة اللعبة غير صالحة.' });
      return;
    }
    const isKr = rawGame === 'pubg-kr';
    const serverLabel = isKr ? 'ببجي الكورية · KR/JP' : 'ببجي العالمية · Global';
    const clientIp = getClientIp(req);
    if (isRateLimited(clientIp)) {
      const body: LiveLookupResult = {
        ok: false,
        playerId: '',
        playerName: '',
        serverAr: serverLabel,
        source: 'midasbuy',
        errorAr: 'تم إرسال عدة طلبات تحقق متتالية — انتظر دقيقة وحاول مجدداً.',
      };
      res.status(429).json(body);
      return;
    }

    const rawParam = typeof req.query.id === 'string' ? req.query.id : '';
    const rawId = rawParam.length <= 32 ? rawParam.replace(/\D/g, '') : '';
    if (!PUBG_ID_RE.test(rawId)) {
      const body: LiveLookupResult = {
        ok: false,
        playerId: rawId,
        playerName: '',
        serverAr: serverLabel,
        source: 'midasbuy',
        errorAr: 'أدخل رقم ID صحيح مكوّن من 8 إلى 12 رقماً.',
      };
      res.status(400).json(body);
      return;
    }

    if (!isKr) {
      const customOutcome = await lookupCustomWrapperApi(rawId);
      if (customOutcome && customOutcome.status === 'found' && customOutcome.playerName) {
        const body: LiveLookupResult = {
          ok: true,
          playerId: rawId,
          playerName: customOutcome.playerName,
          serverAr: serverLabel,
          source: 'midasbuy',
        };
        res.json(body);
        return;
      }
    }

    const worker = isKr ? midasbuyKrWorker : midasbuyWorker;
    const outcome = await worker.lookup(rawId);

    if (outcome.status === 'found' && outcome.playerName) {
      const body: LiveLookupResult = {
        ok: true,
        playerId: rawId,
        playerName: outcome.playerName,
        serverAr: serverLabel,
        source: 'midasbuy',
        cached: outcome.cached,
      };
      res.json(body);
      return;
    }

    if (outcome.status === 'not_found') {
      const body: LiveLookupResult = {
        ok: false,
        playerId: rawId,
        playerName: '',
        serverAr: serverLabel,
        source: 'midasbuy',
        notFound: true,
        errorAr:
          outcome.errorAr ||
          `رقم الـ ID غير موجود في ${isKr ? 'ببجي الكورية' : 'ببجي موبايل العالمية'} — تأكد من الرقم وحاول مرة أخرى.`,
      };
      res.status(404).json(body);
      return;
    }

    const body: LiveLookupResult = {
      ok: false,
      playerId: rawId,
      playerName: '',
      serverAr: serverLabel,
      source: 'midasbuy',
      errorAr: outcome.errorAr || 'تعذر التحقق من الاسم حالياً — حاول مرة أخرى بعد لحظات.',
    };
    res.status(503).json(body);
  });

  // Autonomous Multi-Agent Workforce OS Backend Routes (Admin-Protected)
  const buildServerLiveWorkforceContext = async (
    clientOverlay?: Partial<LiveStoreContextSnapshot>,
  ): Promise<LiveStoreContextSnapshot> => {
    const defaults = createDefaultLiveStoreContext();
    const settings = getStoreSettings();
    const reviews = getStoredReviews();
    const coupons = getStoredCoupons();
    const localOrders = getOrdersForSession({
      uid: 'system-admin',
      displayName: 'Admin',
      email: 'saadabdo380@gmail.com',
      emailVerified: true,
      role: 'admin',
      provider: 'admin',
    });

    const mapOrder = (o: StoredOrder): RuntimeOrderSnapshot => ({
      orderNumber: o.orderNumber,
      customerName: o.customerName,
      customerPhone: o.senderAccount,
      createdAtIso: o.createdAtIso,
      updatedAtIso: o.updatedAtIso,
      gameTitleAr: o.gameTitleAr,
      playerId: o.playerId,
      playerName: o.playerName,
      totalUc: o.totalUc,
      totalEgp: o.totalEgp,
      itemsSummaryAr: o.itemsSummaryAr,
      paymentMethod: o.paymentMethod,
      walletProvider: o.walletProvider,
      senderAccount: o.senderAccount,
      transferRef: o.transferRef,
      status: o.status,
    });

    let liveMidasbuyItems: Array<{
      packageId: string;
      costEgp: number;
      originalPriceEgp?: number;
      discountPct?: number;
    }> = [];
    try {
      const mRes = await midasbuyWorker.fetchLivePrices(false);
      if (mRes.ok && mRes.items.length > 0) {
        liveMidasbuyItems = mRes.items.map((item) => ({
          packageId: item.packageId,
          costEgp: item.priceEgp,
          originalPriceEgp: item.originalPriceEgp,
          discountPct: item.discountPct,
        }));
      }
    } catch {
      // Fallback to deterministic defaults if Midasbuy is temporarily unreachable
    }

    const storePrices = {
      ...defaults.storePricesByPack,
      ...(clientOverlay?.storePricesByPack ?? {}),
    };
    const tiers =
      clientOverlay?.midasbuyTiers && clientOverlay.midasbuyTiers.length > 0
        ? clientOverlay.midasbuyTiers
        : mergeLiveMidasbuyIntoTiers(DEFAULT_MIDASBUY_TIERS, liveMidasbuyItems, storePrices);

    const avgRating =
      reviews.length > 0
        ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10
        : defaults.avgReviewRating;

    return {
      ...defaults,
      orders:
        clientOverlay?.orders && clientOverlay.orders.length > 0
          ? clientOverlay.orders
          : localOrders.map(mapOrder),
      couponsCount: clientOverlay?.couponsCount ?? coupons.length,
      reviewsCount: clientOverlay?.reviewsCount ?? Math.max(reviews.length, defaults.reviewsCount),
      avgReviewRating: clientOverlay?.avgReviewRating ?? avgRating,
      whatsappNumber: clientOverlay?.whatsappNumber || settings.whatsappNumber || defaults.whatsappNumber,
      instapayAccount: clientOverlay?.instapayAccount || settings.instapayAccount || defaults.instapayAccount,
      ewalletNumber: clientOverlay?.ewalletNumber || settings.ewalletNumber || defaults.ewalletNumber,
      storePricesByPack: storePrices,
      midasbuyTiers: tiers,
      marketUpdatedAt: clientOverlay?.marketUpdatedAt || new Date().toISOString(),
      competitorsCount: clientOverlay?.competitorsCount ?? defaults.competitorsCount,
    };
  };

  app.use(
    '/api/workforce',
    createWorkforceRouter({
      verifyAdminRequest: async (req) => {
        const session = getSessionFromCookieHeader(req.headers.cookie);
        if (session && (session.role === 'admin' || isEmailAuthorizedAdmin(session.email))) {
          return { ok: true, email: session.email };
        }
        return verifyFirebaseAdminBearerToken(req.headers.authorization);
      },
      getLiveStoreContext: buildServerLiveWorkforceContext,
    }),
  );

  startWorkforceHeartbeatScheduler(() => buildServerLiveWorkforceContext());

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const compressedAssetCache = new Map<string, Buffer>();
    const COMPRESSIBLE_MIME: Record<string, string> = {
      '.js': 'application/javascript; charset=utf-8',
      '.mjs': 'application/javascript; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.html': 'text/html; charset=utf-8',
      '.svg': 'image/svg+xml; charset=utf-8',
      '.json': 'application/json; charset=utf-8',
      '.xml': 'application/xml; charset=utf-8',
      '.txt': 'text/plain; charset=utf-8',
      '.webmanifest': 'application/manifest+json; charset=utf-8',
    };

    const sendCompressedFile = (
      req: express.Request,
      res: express.Response,
      filePath: string,
      cacheControl: string,
    ): boolean => {
      const ext = path.extname(filePath).toLowerCase();
      const mime = COMPRESSIBLE_MIME[ext];
      if (!mime) return false;
      const acceptEncoding = String(req.headers['accept-encoding'] || '');
      const encoding = acceptEncoding.includes('br')
        ? 'br'
        : acceptEncoding.includes('gzip')
          ? 'gzip'
          : null;
      if (!encoding) return false;
      if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) return false;

      const cacheKey = `${filePath}:${encoding}`;
      let payload = compressedAssetCache.get(cacheKey);
      if (!payload) {
        const raw = fs.readFileSync(filePath);
        payload =
          encoding === 'br'
            ? zlib.brotliCompressSync(raw, {
                params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 },
              })
            : zlib.gzipSync(raw, { level: 6 });
        if (compressedAssetCache.size < 250) {
          compressedAssetCache.set(cacheKey, payload);
        }
      }

      res.setHeader('Content-Type', mime);
      res.setHeader('Content-Encoding', encoding);
      res.setHeader('Vary', 'Accept-Encoding');
      res.setHeader('Cache-Control', cacheControl);
      res.setHeader('Content-Length', String(payload.length));
      res.status(200).send(payload);
      return true;
    };

    // Fast Brotli/Gzip responder for static text assets in dist/
    app.use((req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        next();
        return;
      }
      const cleanRel = req.path.replace(/^\/+/, '');
      if (!cleanRel || cleanRel.includes('..') || cleanRel.startsWith('.')) {
        next();
        return;
      }
      const candidate = path.resolve(distDir, cleanRel);
      if (!candidate.startsWith(distDir + path.sep)) {
        next();
        return;
      }
      const cacheControl = candidate.endsWith('.html')
        ? 'no-cache'
        : candidate.includes(`${path.sep}assets${path.sep}`)
          ? 'public, max-age=31536000, immutable'
          : 'public, max-age=3600';
      if (sendCompressedFile(req, res, candidate, cacheControl)) {
        return;
      }
      next();
    });

    app.use(
      express.static(distDir, {
        dotfiles: 'deny',
        index: false,
        setHeaders(res, filePath) {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          } else if (
            filePath.includes(`${path.sep}assets${path.sep}`) ||
            /\.(?:js|css|map|webp|avif|png|jpe?g|svg|woff2|ico)$/i.test(filePath)
          ) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      }),
    );
    app.get('*', (req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        if (sendCompressedFile(req, res, indexFile, 'no-cache')) {
          return;
        }
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Not found');
      }
    });
  }

  app.use((err: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    const status =
      typeof (err as { status?: number })?.status === 'number'
        ? (err as { status: number }).status
        : 400;
    res.status(status >= 400 && status < 600 ? status : 500).json({
      ok: false,
      errorAr: 'حدث خطأ غير متوقع في معالجة الطلب.',
    });
  });

  app.listen(port, '0.0.0.0', () => {
    console.log(`Red Power server listening on http://0.0.0.0:${port}`);
    setTimeout(() => midasbuyWorker.warmUp(), 1500).unref?.();
  });
}

void startServer();
