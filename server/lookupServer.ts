import express from 'express';
import {
  PUBG_ID_RE,
  lookupCustomWrapperApi,
  midasbuyKrWorker,
  midasbuyWorker,
  scanCompetitorUrlLive,
} from './midasbuyLookup.ts';
import {
  DEFAULT_MIDASBUY_TIERS,
  createDefaultLiveStoreContext,
  type LiveStoreContextSnapshot,
} from '../shared/workforce/index.ts';
import {
  createWorkforceRouter,
  mergeLiveMidasbuyIntoTiers,
  startWorkforceHeartbeatScheduler,
  verifyFirebaseAdminBearerToken,
} from './workforce/workforceRoutes.ts';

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

const DEFAULT_ORIGINS = [
  'https://redpowe.app',
  'https://www.redpowe.app',
  'https://abdo-sa3d.github.io',
  'http://localhost:3000',
  'http://localhost:5173',
];

const extraOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

const ALLOWED_ORIGINS = new Set([...DEFAULT_ORIGINS, ...extraOrigins]);

// حماية ضد التكرار المفرط: 25 طلب في الدقيقة لكل IP
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 25;
const rateBuckets = new Map<string, number[]>();

function isRateLimited(ipKey: string): boolean {
  const now = Date.now();
  const safeKey = ipKey.slice(0, 64);
  const prev = rateBuckets.get(safeKey) ?? [];
  const fresh = prev.filter((ts) => now - ts < RATE_WINDOW_MS);
  if (fresh.length >= RATE_MAX_REQUESTS) {
    rateBuckets.set(safeKey, fresh);
    return true;
  }
  fresh.push(now);
  rateBuckets.set(safeKey, fresh);
  if (rateBuckets.size > 500) {
    for (const [key, stamps] of rateBuckets) {
      if (stamps.every((ts) => now - ts >= RATE_WINDOW_MS)) {
        rateBuckets.delete(key);
      }
    }
  }
  return false;
}

const app = express();
const port = Number(process.env.PORT) || 8080;

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use('/api/workforce', express.json({ limit: '256kb' }));
app.use(express.json({ limit: '32kb' }));

// إعدادات CORS للسماح لموقع Red Power فقط
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method === 'OPTIONS') {
    res.sendStatus(204);
    return;
  }
  next();
});

app.get(['/', '/health'], (_req, res) => {
  res.json({ ok: true, service: 'red-power-lookup' });
});

app.post('/api/pubg/warm', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/pubg/prices', async (req, res) => {
  const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
  if (isRateLimited(clientIp)) {
    res.status(429).json({
      ok: false,
      source: 'midasbuy_live',
      currency: 'EGP',
      fetchedAt: new Date().toISOString(),
      detectedGlobalDiscountPct: 0,
      priceChangeStatus: 'normal',
      items: [],
      errorAr: 'تم إرسال عدة طلبات متتالية — انتظر دقيقة وحاول مجدداً.',
    });
    return;
  }

  const forceRefresh = req.query.force === '1' || req.query.force === 'true';
  const outcome = await midasbuyWorker.fetchLivePrices(forceRefresh);
  res.status(outcome.ok ? 200 : 503).json(outcome);
});

app.post('/api/market/scan-competitor', async (req, res) => {
  const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
  if (isRateLimited(clientIp)) {
    res.status(429).json({
      ok: false,
      results: [],
      errorAr: 'تم إرسال عدة طلبات فحص متتالية — انتظر دقيقة وحاول مجدداً.',
    });
    return;
  }

  const body = (req.body ?? {}) as { url?: unknown; urls?: unknown };
  const rawUrls: string[] = [];
  if (typeof body.url === 'string' && body.url.trim()) {
    rawUrls.push(body.url.trim());
  }
  if (Array.isArray(body.urls)) {
    for (const u of body.urls) {
      if (typeof u === 'string' && u.trim()) rawUrls.push(u.trim());
    }
  }
  const uniqueUrls = Array.from(new Set(rawUrls)).slice(0, 10);
  if (uniqueUrls.length === 0) {
    res.status(400).json({ ok: false, results: [], errorAr: 'أرسل رابط موقع منافس واحد على الأقل.' });
    return;
  }

  const results = await Promise.all(uniqueUrls.map((u) => scanCompetitorUrlLive(u)));
  res.json({ ok: true, results });
});

app.get('/api/pubg/lookup', async (req, res) => {
  const rawGame = typeof req.query.game === 'string' ? req.query.game : 'pubg-global';
  if (rawGame !== 'pubg-global' && rawGame !== 'pubg-kr') {
    res.status(400).json({ ok: false, errorAr: 'نسخة اللعبة غير صالحة.' });
    return;
  }

  const isKr = rawGame === 'pubg-kr';
  const serverLabel = isKr ? 'ببجي الكورية · KR/JP' : 'ببجي العالمية · Global';
  const clientIp = req.ip || req.socket.remoteAddress || 'unknown';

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

// Autonomous Multi-Agent Workforce OS API (Admin Firebase Bearer Protected)
const buildLookupServerWorkforceContext = async (
  clientOverlay?: Partial<LiveStoreContextSnapshot>,
): Promise<LiveStoreContextSnapshot> => {
  const defaults = createDefaultLiveStoreContext();
  let liveItems: Array<{
    packageId: string;
    costEgp: number;
    originalPriceEgp?: number;
    discountPct?: number;
  }> = [];
  try {
    const mRes = await midasbuyWorker.fetchLivePrices(false);
    if (mRes.ok && mRes.items.length > 0) {
      liveItems = mRes.items.map((item) => ({
        packageId: item.packageId,
        costEgp: item.priceEgp,
        originalPriceEgp: item.originalPriceEgp,
        discountPct: item.discountPct,
      }));
    }
  } catch {
    // Keep deterministic baseline when Midasbuy times out
  }
  const storePrices = {
    ...defaults.storePricesByPack,
    ...(clientOverlay?.storePricesByPack ?? {}),
  };
  const tiers =
    clientOverlay?.midasbuyTiers && clientOverlay.midasbuyTiers.length > 0
      ? clientOverlay.midasbuyTiers
      : mergeLiveMidasbuyIntoTiers(DEFAULT_MIDASBUY_TIERS, liveItems, storePrices);

  return {
    ...defaults,
    ...(clientOverlay ?? {}),
    storePricesByPack: storePrices,
    midasbuyTiers: tiers,
    marketUpdatedAt: clientOverlay?.marketUpdatedAt || new Date().toISOString(),
  };
};

app.use(
  '/api/workforce',
  createWorkforceRouter({
    verifyAdminRequest: async (req) => verifyFirebaseAdminBearerToken(req.headers.authorization),
    getLiveStoreContext: buildLookupServerWorkforceContext,
  }),
);

startWorkforceHeartbeatScheduler(() => buildLookupServerWorkforceContext());

app.listen(port, '0.0.0.0', () => {
  console.log(`Red Power lookup service listening on http://0.0.0.0:${port}`);
});
