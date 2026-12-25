/**
 * 24/7 Autonomous Cloud Heartbeat Runner for Red Power Workforce OS.
 * Runs via GitHub Actions on Cairo schedule (Morning / Midday / Egypt Peak Evening / Nightly)
 * without requiring the owner's browser to be open.
 *
 * Output: writes non-PII public/workforce-heartbeat.json with live Midasbuy verification,
 * deterministic PricingEngine audit, and Cairo phase summary.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  DEFAULT_MIDASBUY_TIERS,
  DEFAULT_PRICING_ENGINE_CONFIG,
  OperationsOrchestrator,
  PricingEngine,
  createDefaultLiveStoreContext,
  createInitialWorkspaceState,
  getSuggestedCairoHeartbeatPhase,
} from '../shared/workforce/index.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT_PATH = path.resolve(__dirname, '../public/workforce-heartbeat.json');
const AZURE_PRICES_URL =
  process.env.MIDASBUY_PRICES_URL ||
  'https://red-power-lookup.ashybeach-0d13aea3.spaincentral.azurecontainerapps.io/api/pubg/prices';

async function fetchLiveMidasbuySnapshot() {
  try {
    const res = await fetch(AZURE_PRICES_URL, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data || !data.ok || !Array.isArray(data.items) || data.items.length === 0) return null;
    return data;
  } catch {
    return null;
  }
}

async function main() {
  const now = new Date();
  const phase = process.env.WORKFORCE_PHASE || getSuggestedCairoHeartbeatPhase(now);
  const liveRemote = await fetchLiveMidasbuySnapshot();
  const liveMap = new Map(
    (liveRemote?.items ?? []).map((item) => [item.packageId, item]),
  );

  const mergedTiers = DEFAULT_MIDASBUY_TIERS.map((tier) => {
    const hit = liveMap.get(tier.packageId);
    if (!hit || !Number.isFinite(hit.priceEgp) || hit.priceEgp <= 0) return tier;
    const basePrice = Math.max(hit.priceEgp, hit.originalPriceEgp || tier.midasbuyBasePriceEgp);
    const discPct =
      Number.isFinite(hit.discountPct) && hit.discountPct >= 0
        ? hit.discountPct
        : basePrice > hit.priceEgp
          ? Math.round(((basePrice - hit.priceEgp) / basePrice) * 10000) / 100
          : 0;
    return {
      ...tier,
      midasbuyBasePriceEgp: basePrice,
      midasbuyDiscountedCostEgp: hit.priceEgp,
      midasbuyDiscountPct: discPct,
    };
  });

  const liveContext = {
    ...createDefaultLiveStoreContext(),
    midasbuyTiers: mergedTiers,
    marketUpdatedAt: now.toISOString(),
  };

  const matrix = PricingEngine.buildMatrix(mergedTiers, DEFAULT_PRICING_ENGINE_CONFIG);
  const initialState = createInitialWorkspaceState(liveContext);
  const outcome = OperationsOrchestrator.runHeartbeatPhase(initialState, liveContext, phase);

  const p60 = matrix.find((r) => r.packageId === 'uc-60') ?? matrix[0];
  const p660 = matrix.find((r) => r.packageId === 'uc-660') ?? matrix[2];
  const lossAlertsCount = matrix.filter((r) => r.isLossAlert).length;

  const cairoTimeLabel = now.toLocaleString('ar-EG', {
    timeZone: 'Africa/Cairo',
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
  });

  const telemetry = {
    generatedAt: now.toISOString(),
    cairoTimeLabel,
    phase,
    midasbuyLiveReachable: Boolean(liveRemote?.ok),
    detectedDiscountPct: p660.midasbuyDiscountPct,
    lossAlertsCount,
    price60Egp: p60.midasbuyDiscountedCostEgp,
    price660Egp: p660.midasbuyDiscountedCostEgp,
    summaryAr: outcome.summaryAr,
    topPrioritiesAr: outcome.state.tasks.slice(0, 4).map((t) => `${t.title} (${t.dueTime})`),
  };

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, `${JSON.stringify(telemetry, null, 2)}\n`, 'utf-8');
  console.log(
    `[workforce-heartbeat] phase=${phase} midasbuyLive=${telemetry.midasbuyLiveReachable} discount=-${telemetry.detectedDiscountPct}% lossAlerts=${lossAlertsCount}`,
  );
}

main().catch((err) => {
  console.error('[workforce-heartbeat] failed:', err);
  process.exit(1);
});
