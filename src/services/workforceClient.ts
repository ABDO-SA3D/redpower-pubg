import {
  DEFAULT_MIDASBUY_TIERS,
  OperationsOrchestrator,
  PricingEngine,
  createInitialWorkspaceState,
  executeExecutiveCommand,
  type AgentHandoff,
  type CommandRoutingOutcome,
  type HeartbeatPhase,
  type LiveStoreContextSnapshot,
  type PricingEngineConfig,
  type PricingEngineTierInput,
  type RuntimeOrderSnapshot,
  type SharedWorkspaceState,
  type SideBySidePricingRow,
  type SkillExecutionLog,
  type TaskStatus,
  type WorkflowChainId,
  type WorkforceAgentId,
} from '../../shared/workforce/index';
import { getCurrentFirebaseIdToken } from '../lib/firebase';
import { isLocalBackendAvailable } from './localApi';
import { saveWorkforceCloudState } from './workforceCloudSync';
import type {
  CompetitorStoreListing,
  MarketIntelSnapshot,
  PricingStrategySettings,
} from './aiAgentsService';
import type {
  CouponOffer,
  CustomerReview,
  StoreOrder,
  StoreSettings,
} from '../utils/storeData';

const STORAGE_KEY = 'rp_workforce_os_state_v2';
const AZURE_WORKFORCE_BASE_URL =
  'https://red-power-lookup.ashybeach-0d13aea3.spaincentral.azurecontainerapps.io';
let backendCircuitOpen = false;

function resolveWorkforceBaseUrl(hasFirebaseToken: boolean): string | null {
  if (backendCircuitOpen) return null;
  if (isLocalBackendAvailable()) {
    const configured = ((import.meta.env?.VITE_API_BASE_URL as string | undefined) ?? '').trim();
    return configured ? configured.replace(/\/+$/, '') : '';
  }
  const explicit = ((import.meta.env?.VITE_WORKFORCE_API_URL as string | undefined) ?? '').trim();
  if (explicit) return explicit.replace(/\/+$/, '');
  if (hasFirebaseToken) return AZURE_WORKFORCE_BASE_URL;
  return null;
}

function loadLocalFallbackState(live: LiveStoreContextSnapshot): SharedWorkspaceState {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SharedWorkspaceState>;
        if (parsed && Array.isArray(parsed.tasks) && parsed.tasks.length >= 15 && parsed.pricingConfig) {
          const base = createInitialWorkspaceState(live);
          return {
            ...base,
            ...parsed,
            pricingConfig: { ...base.pricingConfig, ...parsed.pricingConfig },
            ownerContext: { ...base.ownerContext, ...(parsed.ownerContext ?? {}) },
            heartbeat: { ...base.heartbeat, ...(parsed.heartbeat ?? {}) },
            tasks: parsed.tasks,
            handoffs: Array.isArray(parsed.handoffs) ? parsed.handoffs : base.handoffs,
            marketIntel: Array.isArray(parsed.marketIntel) ? parsed.marketIntel : base.marketIntel,
            executionLogs: Array.isArray(parsed.executionLogs) ? parsed.executionLogs : [],
            events: Array.isArray(parsed.events) ? parsed.events : base.events,
            pendingApprovals: Array.isArray(parsed.pendingApprovals) ? parsed.pendingApprovals : [],
            spawnedSquads: Array.isArray(parsed.spawnedSquads) ? parsed.spawnedSquads : [],
          };
        }
      }
    }
  } catch {
    // Ignore storage read failures
  }
  const fresh = createInitialWorkspaceState(live);
  saveLocalFallbackState(fresh, false);
  return fresh;
}

function saveLocalFallbackState(state: SharedWorkspaceState, syncCloud = true): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    // Ignore quota errors
  }
  if (syncCloud) {
    void saveWorkforceCloudState(state);
  }
}

async function callBackendApi<T>(
  path: string,
  init?: RequestInit,
): Promise<{ ok: true; data: T } | { ok: false }> {
  const token = await getCurrentFirebaseIdToken();
  const base = resolveWorkforceBaseUrl(Boolean(token));
  if (base === null) return { ok: false };

  try {
    const isCrossOrigin = /^https?:\/\//i.test(base);
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
    const res = await fetch(`${base}/api/workforce${path}`, {
      credentials: isCrossOrigin ? 'omit' : 'same-origin',
      signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(7000) : undefined,
      ...init,
      headers: { ...headers, ...(init?.headers as Record<string, string> | undefined) },
    });
    const ct = res.headers.get('content-type') ?? '';
    if (res.status === 404 || res.status === 401 || !ct.includes('application/json')) {
      if (res.status === 404 || !ct.includes('application/json')) {
        backendCircuitOpen = true;
      }
      return { ok: false };
    }
    const json = (await res.json()) as T & { ok?: boolean };
    if (!res.ok || json.ok === false) return { ok: false };
    return { ok: true, data: json };
  } catch {
    return { ok: false };
  }
}

export function buildLiveStoreContextFromAdmin(input: {
  orders: readonly StoreOrder[];
  coupons: readonly CouponOffer[];
  reviews: readonly CustomerReview[];
  storeSettings: StoreSettings;
  marketIntel: MarketIntelSnapshot;
  pricingSettings: PricingStrategySettings;
  allCompetitors: readonly CompetitorStoreListing[];
  storePricesByPack: Record<string, number>;
}): LiveStoreContextSnapshot {
  const runtimeOrders: RuntimeOrderSnapshot[] = input.orders.slice(0, 120).map((o) => ({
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
  }));

  const tiers: PricingEngineTierInput[] = DEFAULT_MIDASBUY_TIERS.map((fallbackTier) => {
    const liveTier = input.marketIntel.tiers.find((t) => t.packageId === fallbackTier.packageId);
    const compPrices = input.allCompetitors
      .map((c) => ({ name: c.nameAr, price: c.prices[fallbackTier.packageId], segment: c.segment }))
      .filter(
        (x): x is { name: string; price: number; segment: CompetitorStoreListing['segment'] } =>
          typeof x.price === 'number' && Number.isFinite(x.price) && x.price > 0,
      )
      .sort((a, b) => a.price - b.price);

    const egyptPrices = compPrices
      .filter((c) => c.segment === 'egypt_direct' || c.segment === 'egypt_platform')
      .map((c) => c.price);
    const allPrices = compPrices.map((c) => c.price);

    const cheapest = compPrices[0];
    const p25 =
      allPrices.length > 0
        ? allPrices[Math.max(0, Math.floor(allPrices.length * 0.25))]
        : fallbackTier.competitorP25Egp;
    const median =
      allPrices.length > 0
        ? allPrices[Math.floor(allPrices.length / 2)]
        : fallbackTier.competitorMedianEgp;
    const egyptAvg =
      egyptPrices.length > 0
        ? Math.round(egyptPrices.reduce((s, p) => s + p, 0) / egyptPrices.length)
        : fallbackTier.egyptDirectAvgEgp;

    const discountedCost = liveTier?.midasbuyEgCostEgp ?? fallbackTier.midasbuyDiscountedCostEgp;
    const basePrice = Math.max(
      discountedCost,
      liveTier?.midasbuyOriginalCostEgp ?? fallbackTier.midasbuyBasePriceEgp,
    );
    const discPct =
      liveTier?.midasbuyDetectedDiscountPct ??
      (basePrice > discountedCost
        ? Math.round(((basePrice - discountedCost) / basePrice) * 10000) / 100
        : 0);

    return {
      ...fallbackTier,
      midasbuyBasePriceEgp: basePrice,
      midasbuyDiscountedCostEgp: discountedCost,
      midasbuyDiscountPct: discPct,
      currentStorePriceEgp:
        input.storePricesByPack[fallbackTier.packageId] ?? fallbackTier.currentStorePriceEgp,
      cheapestCompetitorPriceEgp: cheapest?.price ?? fallbackTier.cheapestCompetitorPriceEgp,
      cheapestCompetitorNameAr: cheapest?.name ?? fallbackTier.cheapestCompetitorNameAr,
      competitorP25Egp: p25,
      competitorMedianEgp: median,
      egyptDirectAvgEgp: egyptAvg,
      competitorCount: Math.max(compPrices.length, input.allCompetitors.length),
    };
  });

  const avgReviewRating =
    input.reviews.length > 0
      ? Math.round((input.reviews.reduce((s, r) => s + r.rating, 0) / input.reviews.length) * 10) / 10
      : 4.7;

  return {
    orders: runtimeOrders,
    couponsCount: input.coupons.length,
    reviewsCount: Math.max(input.reviews.length, 3),
    avgReviewRating,
    whatsappNumber: input.storeSettings.whatsappNumber,
    instapayAccount: input.storeSettings.instapayAccount,
    ewalletNumber: input.storeSettings.ewalletNumber,
    storePricesByPack: input.storePricesByPack,
    midasbuyTiers: tiers,
    marketUpdatedAt: input.marketIntel.updatedAt,
    competitorsCount: input.allCompetitors.length,
  };
}

export interface WorkforceClientResponse<T = Record<string, unknown>> {
  state: SharedWorkspaceState;
  backendConnected: boolean;
  serverAiReady?: boolean;
  extra?: T;
}

export async function fetchWorkforceState(
  live: LiveStoreContextSnapshot,
): Promise<WorkforceClientResponse> {
  const remote = await callBackendApi<{
    state: SharedWorkspaceState;
    serverAiReady: boolean;
  }>('/state', { method: 'GET' });
  if (remote.ok) {
    saveLocalFallbackState(remote.data.state, false);
    return {
      state: remote.data.state,
      backendConnected: true,
      serverAiReady: remote.data.serverAiReady,
    };
  }
  return {
    state: loadLocalFallbackState(live),
    backendConnected: false,
    serverAiReady: false,
  };
}

export async function executeWorkforceSkill(
  current: SharedWorkspaceState,
  live: LiveStoreContextSnapshot,
  input: {
    agentId: WorkforceAgentId;
    skillId: string;
    params?: Record<string, unknown>;
    enhanceWithAi?: boolean;
  },
): Promise<WorkforceClientResponse<{ log: SkillExecutionLog }>> {
  const remote = await callBackendApi<{
    state: SharedWorkspaceState;
    log: SkillExecutionLog;
  }>('/skills/execute', {
    method: 'POST',
    body: JSON.stringify({ ...input, liveContext: live }),
  });
  if (remote.ok) {
    saveLocalFallbackState(remote.data.state);
    return {
      state: remote.data.state,
      backendConnected: true,
      extra: { log: remote.data.log },
    };
  }
  const local = OperationsOrchestrator.executeSkill(current, live, {
    agentId: input.agentId,
    skillId: input.skillId,
    params: input.params ?? {},
    triggeredBy: 'owner',
  });
  saveLocalFallbackState(local.state);
  return {
    state: local.state,
    backendConnected: false,
    extra: { log: local.log },
  };
}

export async function runWorkforceChain(
  current: SharedWorkspaceState,
  live: LiveStoreContextSnapshot,
  chainId: WorkflowChainId,
): Promise<WorkforceClientResponse<{ titleAr: string; executedCount: number; handoffsCreated: number }>> {
  const remote = await callBackendApi<{
    state: SharedWorkspaceState;
    titleAr: string;
    executedCount: number;
    handoffsCreated: number;
  }>('/chains/run', {
    method: 'POST',
    body: JSON.stringify({ chainId, liveContext: live }),
  });
  if (remote.ok) {
    saveLocalFallbackState(remote.data.state);
    return {
      state: remote.data.state,
      backendConnected: true,
      extra: {
        titleAr: remote.data.titleAr,
        executedCount: remote.data.executedCount,
        handoffsCreated: remote.data.handoffsCreated,
      },
    };
  }
  const local = OperationsOrchestrator.runWorkflowChain(current, live, chainId);
  saveLocalFallbackState(local.state);
  return {
    state: local.state,
    backendConnected: false,
    extra: {
      titleAr: local.titleAr,
      executedCount: local.executedLogs.length,
      handoffsCreated: local.handoffsCreated,
    },
  };
}

export async function runWorkforceHeartbeat(
  current: SharedWorkspaceState,
  live: LiveStoreContextSnapshot,
  phase: HeartbeatPhase,
): Promise<WorkforceClientResponse<{ summaryAr: string; executedCount: number }>> {
  const remote = await callBackendApi<{
    state: SharedWorkspaceState;
    summaryAr: string;
    executedCount: number;
  }>('/heartbeat', {
    method: 'POST',
    body: JSON.stringify({ phase, liveContext: live }),
  });
  if (remote.ok) {
    saveLocalFallbackState(remote.data.state);
    return {
      state: remote.data.state,
      backendConnected: true,
      extra: { summaryAr: remote.data.summaryAr, executedCount: remote.data.executedCount },
    };
  }
  const local = OperationsOrchestrator.runHeartbeatPhase(current, live, phase);
  saveLocalFallbackState(local.state);
  return {
    state: local.state,
    backendConnected: false,
    extra: { summaryAr: local.summaryAr, executedCount: local.executedLogs.length },
  };
}

export async function regenerateDailyStandupTasks(
  current: SharedWorkspaceState,
  live: LiveStoreContextSnapshot,
  focusGoal = 'growth_and_profit',
  taskCount = 22,
): Promise<WorkforceClientResponse> {
  const remote = await callBackendApi<{ state: SharedWorkspaceState }>('/standup', {
    method: 'POST',
    body: JSON.stringify({ focusGoal, taskCount, liveContext: live }),
  });
  if (remote.ok) {
    saveLocalFallbackState(remote.data.state);
    return { state: remote.data.state, backendConnected: true };
  }
  const local = OperationsOrchestrator.executeSkill(current, live, {
    agentId: 'ceo',
    skillId: 'generate_daily_master_plan',
    params: { focusGoal, taskCount },
    triggeredBy: 'owner',
  });
  saveLocalFallbackState(local.state);
  return { state: local.state, backendConnected: false };
}

export async function updateWorkforceTaskStatus(
  current: SharedWorkspaceState,
  taskId: string,
  status: TaskStatus,
): Promise<WorkforceClientResponse> {
  const remote = await callBackendApi<{ state: SharedWorkspaceState }>(
    `/tasks/${encodeURIComponent(taskId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    },
  );
  if (remote.ok) {
    saveLocalFallbackState(remote.data.state);
    return { state: remote.data.state, backendConnected: true };
  }
  const next = OperationsOrchestrator.updateTaskStatus(current, taskId, status);
  saveLocalFallbackState(next);
  return { state: next, backendConnected: false };
}

export async function dispatchWorkforceHandoff(
  current: SharedWorkspaceState,
  input: {
    fromAgent: WorkforceAgentId;
    toAgent: WorkforceAgentId;
    subjectAr: string;
    summaryAr: string;
    payload?: Record<string, unknown>;
  },
): Promise<WorkforceClientResponse<{ handoff: AgentHandoff }>> {
  const remote = await callBackendApi<{ state: SharedWorkspaceState; handoff: AgentHandoff }>(
    '/handoffs',
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
  );
  if (remote.ok) {
    saveLocalFallbackState(remote.data.state);
    return { state: remote.data.state, backendConnected: true, extra: { handoff: remote.data.handoff } };
  }
  const local = OperationsOrchestrator.dispatchHandoff(current, input);
  saveLocalFallbackState(local.state);
  return { state: local.state, backendConnected: false, extra: { handoff: local.handoff } };
}

export async function updateWorkforceHandoffStatus(
  current: SharedWorkspaceState,
  handoffId: string,
  status: AgentHandoff['status'],
): Promise<WorkforceClientResponse> {
  const remote = await callBackendApi<{ state: SharedWorkspaceState }>(
    `/handoffs/${encodeURIComponent(handoffId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    },
  );
  if (remote.ok) {
    saveLocalFallbackState(remote.data.state);
    return { state: remote.data.state, backendConnected: true };
  }
  const next = OperationsOrchestrator.updateHandoffStatus(current, handoffId, status);
  saveLocalFallbackState(next);
  return { state: next, backendConnected: false };
}

export async function resolveWorkforceApproval(
  current: SharedWorkspaceState,
  approvalId: string,
  decision: 'approved' | 'rejected',
): Promise<WorkforceClientResponse> {
  const remote = await callBackendApi<{ state: SharedWorkspaceState }>(
    `/approvals/${encodeURIComponent(approvalId)}`,
    {
      method: 'POST',
      body: JSON.stringify({ decision }),
    },
  );
  if (remote.ok) {
    saveLocalFallbackState(remote.data.state);
    return { state: remote.data.state, backendConnected: true };
  }
  const next = OperationsOrchestrator.resolveApproval(current, approvalId, decision);
  saveLocalFallbackState(next);
  return { state: next, backendConnected: false };
}

export async function updateWorkforcePricingConfig(
  current: SharedWorkspaceState,
  live: LiveStoreContextSnapshot,
  patch: Partial<PricingEngineConfig>,
): Promise<WorkforceClientResponse<{ matrix: SideBySidePricingRow[] }>> {
  const remote = await callBackendApi<{
    state: SharedWorkspaceState;
    matrix: SideBySidePricingRow[];
  }>('/pricing/simulate', {
    method: 'POST',
    body: JSON.stringify({ pricingConfig: patch, liveContext: live }),
  });
  if (remote.ok) {
    saveLocalFallbackState(remote.data.state);
    return { state: remote.data.state, backendConnected: true, extra: { matrix: remote.data.matrix } };
  }
  const next = OperationsOrchestrator.updatePricingConfig(current, patch);
  saveLocalFallbackState(next);
  const matrix = PricingEngine.buildMatrix(
    live.midasbuyTiers.length > 0 ? live.midasbuyTiers : DEFAULT_MIDASBUY_TIERS,
    next.pricingConfig,
  );
  return { state: next, backendConnected: false, extra: { matrix } };
}

export async function updateWorkforceOwnerContext(
  current: SharedWorkspaceState,
  patch: Partial<SharedWorkspaceState['ownerContext']>,
): Promise<WorkforceClientResponse> {
  const remote = await callBackendApi<{ state: SharedWorkspaceState }>('/owner-context', {
    method: 'POST',
    body: JSON.stringify(patch),
  });
  if (remote.ok) {
    saveLocalFallbackState(remote.data.state);
    return { state: remote.data.state, backendConnected: true };
  }
  const next = OperationsOrchestrator.updateOwnerContext(current, patch);
  saveLocalFallbackState(next);
  return { state: next, backendConnected: false };
}

export async function updateWorkforceSettings(
  current: SharedWorkspaceState,
  patch: { autoApproveRoutineReassurance?: boolean; heartbeatAutoEnabled?: boolean },
): Promise<WorkforceClientResponse> {
  const remote = await callBackendApi<{ state: SharedWorkspaceState }>('/settings', {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
  if (remote.ok) {
    saveLocalFallbackState(remote.data.state);
    return { state: remote.data.state, backendConnected: true };
  }
  const next: SharedWorkspaceState = {
    ...current,
    updatedAt: new Date().toISOString(),
    autoApproveRoutineReassurance:
      typeof patch.autoApproveRoutineReassurance === 'boolean'
        ? patch.autoApproveRoutineReassurance
        : current.autoApproveRoutineReassurance,
    heartbeat: {
      ...current.heartbeat,
      autoEnabled:
        typeof patch.heartbeatAutoEnabled === 'boolean'
          ? patch.heartbeatAutoEnabled
          : current.heartbeat.autoEnabled,
    },
  };
  saveLocalFallbackState(next);
  return { state: next, backendConnected: false };
}

export async function runWorkforceExecutiveCommand(
  current: SharedWorkspaceState,
  live: LiveStoreContextSnapshot,
  command: string,
): Promise<WorkforceClientResponse<{ outcome: Omit<CommandRoutingOutcome, 'state'> }>> {
  const remote = await callBackendApi<CommandRoutingOutcome>('/command', {
    method: 'POST',
    body: JSON.stringify({ command, liveContext: live }),
  });
  if (remote.ok) {
    saveLocalFallbackState(remote.data.state);
    const { state, ...rest } = remote.data;
    return { state, backendConnected: true, extra: { outcome: rest } };
  }
  const local = executeExecutiveCommand(current, live, command);
  saveLocalFallbackState(local.state);
  const { state, ...rest } = local;
  return { state, backendConnected: false, extra: { outcome: rest } };
}
