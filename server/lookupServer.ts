import express from 'express';
import {
  PUBG_ID_RE,
  lookupCustomWrapperApi,
  midasbuyKrWorker,
  midasbuyWorker,
} from './midasbuyLookup.ts';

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

// إعدادات CORS للسماح لموقع Red Power فقط
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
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
      items: [],
      errorAr: 'تم إرسال عدة طلبات متتالية — انتظر دقيقة وحاول مجدداً.',
    });
    return;
  }

  const outcome = await midasbuyWorker.fetchLivePrices();
  res.status(outcome.ok ? 200 : 503).json(outcome);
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

app.listen(port, '0.0.0.0', () => {
  console.log(`Red Power lookup service listening on http://0.0.0.0:${port}`);
});
