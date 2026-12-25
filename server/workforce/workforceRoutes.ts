import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  DEFAULT_MIDASBUY_TIERS,
  OperationsOrchestrator,
  PricingEngine,
  WORKFORCE_AGENT_ORDER,
  WORKFORCE_AGENT_PROFILES,
  WorkforceAnalyticsEngine,
  createDefaultLiveStoreContext,
  executeExecutiveCommand,
  getSuggestedCairoHeartbeatPhase,
  getTotalExecutableSkillsCount,
  type HeartbeatPhase,
  type LiveStoreContextSnapshot,
  type PricingEngineTierInput,
  type TaskStatus,
  type WorkflowChainId,
  type WorkforceAgentId,
} from '../../shared/workforce/index.ts';
import {
  isServerGeminiConfigured,
  maybeEnhanceSkillOutputWithGemini,
} from './geminiBackendAdapter.ts';
import { loadWorkforceState, saveWorkforceState } from './workforceStore.ts';

export interface AdminAuthCheckResult {
  ok: boolean;
  email?: string;
  errorAr?: string;
}

export interface WorkforceRouterDependencies {
  verifyAdminRequest: (req: express.Request) => Promise<AdminAuthCheckResult>;
  getLiveStoreContext: (
    clientOverlay?: Partial<LiveStoreContextSnapshot>,
  ) => Promise<LiveStoreContextSnapshot>;
}

const VALID_AGENTS = new Set<string>(WORKFORCE_AGENT_ORDER);
const VALID_PHASES = new Set<HeartbeatPhase>([
  'morning_standup',
  'midday_pulse',
  'egypt_peak_evening',
  'nightly_wrapup',
]);
const VALID_CHAINS = new Set<WorkflowChainId>([
  'midasbuy_promo_to_campaign',
  'delayed_order_rescue',
  'autonomous_daily_growth_sprint',
]);
const VALID_TASK_STATUSES = new Set<TaskStatus>([
  'pending',
  'in_progress',
  'awaiting_approval',
  'completed',
  'blocked',
]);

let cachedPublicFirebaseApiKey: string | null | undefined;

function resolveFirebaseWebApiKey(): string {
  const fromEnv = (process.env.FIREBASE_WEB_API_KEY || '').trim();
  if (fromEnv) return fromEnv;
  if (cachedPublicFirebaseApiKey !== undefined) return cachedPublicFirebaseApiKey ?? '';
  try {
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);
    const cfgPath = path.resolve(__dirname, '../../firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf-8')) as { apiKey?: string };
      cachedPublicFirebaseApiKey = (parsed.apiKey || '').trim() || null;
      return cachedPublicFirebaseApiKey ?? '';
    }
  } catch {
    // Ignore missing config file
  }
  cachedPublicFirebaseApiKey = null;
  return '';
}

/**
 * Shared Firebase ID Token verifier for Express backends that authenticate the
 * admin via `Authorization: Bearer <firebaseIdToken>`.
 */
export async function verifyFirebaseAdminBearerToken(
  authHeader: string | undefined,
  allowedAdminEmail = 'saadabdo380@gmail.com',
): Promise<AdminAuthCheckResult> {
  const raw = (authHeader || '').trim();
  if (!raw.toLowerCase().startsWith('bearer ')) {
    return { ok: false, errorAr: 'تسجيل دخول الأدمن مطلوب للوصول لنظام الوكلاء.' };
  }
  const idToken = raw.slice(7).trim();
  if (!idToken || idToken.length > 8192) {
    return { ok: false, errorAr: 'رمز الجلسة غير صالح.' };
  }

  const firebaseApiKey = resolveFirebaseWebApiKey();
  if (!firebaseApiKey) {
    return { ok: false, errorAr: 'مصادقة Firebase غير مهيأة على هذا الخادم.' };
  }

  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(5000),
        body: JSON.stringify({ idToken }),
      },
    );
    if (!res.ok) {
      return { ok: false, errorAr: 'انتهت صلاحية جلسة الأدمن — أعد تسجيل الدخول.' };
    }
    const payload = (await res.json()) as {
      users?: Array<{ email?: string; emailVerified?: boolean }>;
    };
    const email = (payload.users?.[0]?.email || '').trim().toLowerCase();
    const expected = (process.env.ADMIN_EMAIL || allowedAdminEmail).trim().toLowerCase();
    if (!email || email !== expected) {
      return { ok: false, errorAr: 'هذا الحساب غير مصرح له بإدارة القوة العاملة.' };
    }
    return { ok: true, email };
  } catch {
    return { ok: false, errorAr: 'تعذر التحقق من جلسة الأدمن حالياً.' };
  }
}

export function mergeLiveMidasbuyIntoTiers(
  baseTiers: readonly PricingEngineTierInput[],
  liveItems?: ReadonlyArray<{
    packageId: string;
    costEgp: number;
    originalPriceEgp?: number;
    discountPct?: number;
  }>,
  storePricesByPack?: Record<string, number>,
): PricingEngineTierInput[] {
  const map = new Map((liveItems ?? []).map((item) => [item.packageId, item]));
  return baseTiers.map((tier) => {
    const live = map.get(tier.packageId);
    const liveCost =
      live && Number.isFinite(live.costEgp) && live.costEgp > 0
        ? live.costEgp
        : tier.midasbuyDiscountedCostEgp;
    const liveBase =
      live && Number.isFinite(live.originalPriceEgp) && (live.originalPriceEgp ?? 0) >= liveCost
        ? (live.originalPriceEgp as number)
        : Math.max(tier.midasbuyBasePriceEgp, liveCost);
    const liveDisc =
      live && Number.isFinite(live.discountPct)
        ? (live.discountPct as number)
        : liveBase > liveCost
          ? Math.round(((liveBase - liveCost) / liveBase) * 10000) / 100
          : 0;
    const storePrice = storePricesByPack?.[tier.packageId];
    return {
      ...tier,
      midasbuyBasePriceEgp: liveBase,
      midasbuyDiscountedCostEgp: liveCost,
      midasbuyDiscountPct: liveDisc,
      currentStorePriceEgp:
        typeof storePrice === 'number' && Number.isFinite(storePrice) && storePrice > 0
          ? storePrice
          : tier.currentStorePriceEgp,
    };
  });
}

export function createWorkforceRouter(deps: WorkforceRouterDependencies): express.Router {
  const router = express.Router();

  // Protect EVERY /api/workforce/* endpoint with existing admin auth
  router.use(async (req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    const auth = await deps.verifyAdminRequest(req);
    if (!auth.ok) {
      res.status(401).json({
        ok: false,
        errorAr: auth.errorAr || 'صلاحية الأدمن مطلوبة.',
      });
      return;
    }
    next();
  });

  router.get('/state', async (_req, res) => {
    const live = await deps.getLiveStoreContext();
    const state = loadWorkforceState(live);
    const matrix = PricingEngine.buildMatrix(
      live.midasbuyTiers.length > 0 ? live.midasbuyTiers : DEFAULT_MIDASBUY_TIERS,
      state.pricingConfig,
    );
    res.json({
      ok: true,
      state,
      matrix,
      roster: WORKFORCE_AGENT_ORDER.map((id) => WORKFORCE_AGENT_PROFILES[id]),
      totalSkillsCount: getTotalExecutableSkillsCount(),
      serverAiReady: isServerGeminiConfigured(),
    });
  });

  router.post('/standup', async (req, res) => {
    const body = (req.body ?? {}) as {
      focusGoal?: string;
      taskCount?: number;
      liveContext?: Partial<LiveStoreContextSnapshot>;
    };
    const live = await deps.getLiveStoreContext(body.liveContext);
    const current = loadWorkforceState(live);
    const { state, log } = OperationsOrchestrator.executeSkill(current, live, {
      agentId: 'ceo',
      skillId: 'generate_daily_master_plan',
      params: {
        focusGoal: typeof body.focusGoal === 'string' ? body.focusGoal : 'growth_and_profit',
        taskCount: typeof body.taskCount === 'number' ? body.taskCount : 22,
      },
      triggeredBy: 'owner',
    });
    saveWorkforceState(state);
    res.json({ ok: true, state, log });
  });

  router.post('/heartbeat', async (req, res) => {
    const body = (req.body ?? {}) as {
      phase?: HeartbeatPhase;
      liveContext?: Partial<LiveStoreContextSnapshot>;
    };
    const phase: HeartbeatPhase =
      body.phase && VALID_PHASES.has(body.phase)
        ? body.phase
        : getSuggestedCairoHeartbeatPhase();
    const live = await deps.getLiveStoreContext(body.liveContext);
    const current = loadWorkforceState(live);
    const outcome = OperationsOrchestrator.runHeartbeatPhase(current, live, phase);
    saveWorkforceState(outcome.state);
    res.json({
      ok: true,
      phase,
      summaryAr: outcome.summaryAr,
      executedCount: outcome.executedLogs.length,
      state: outcome.state,
    });
  });

  router.post('/skills/execute', async (req, res) => {
    const body = (req.body ?? {}) as {
      agentId?: string;
      skillId?: string;
      params?: Record<string, unknown>;
      enhanceWithAi?: boolean;
      liveContext?: Partial<LiveStoreContextSnapshot>;
    };
    if (!body.agentId || !VALID_AGENTS.has(body.agentId) || !body.skillId) {
      res.status(400).json({ ok: false, errorAr: 'بيانات الوكيل أو المهارة غير صالحة.' });
      return;
    }
    const agentId = body.agentId as WorkforceAgentId;
    const live = await deps.getLiveStoreContext(body.liveContext);
    const current = loadWorkforceState(live);

    try {
      const exec = OperationsOrchestrator.executeSkill(current, live, {
        agentId,
        skillId: body.skillId,
        params: body.params ?? {},
        triggeredBy: 'owner',
      });

      const enhancedOutput = await maybeEnhanceSkillOutputWithGemini({
        agentId,
        skillId: body.skillId,
        skillNameAr: exec.log.skillNameAr,
        state: exec.state,
        output: exec.log.output,
        enabled: Boolean(body.enhanceWithAi),
      });

      const finalLog = { ...exec.log, output: enhancedOutput };
      const finalState = {
        ...exec.state,
        executionLogs: [
          finalLog,
          ...exec.state.executionLogs.filter((l) => l.id !== finalLog.id),
        ],
      };
      saveWorkforceState(finalState);
      res.json({ ok: true, log: finalLog, state: finalState });
    } catch (err) {
      res.status(400).json({
        ok: false,
        errorAr: err instanceof Error ? err.message : 'تعذر تنفيذ المهارة.',
      });
    }
  });

  router.post('/chains/run', async (req, res) => {
    const body = (req.body ?? {}) as {
      chainId?: WorkflowChainId;
      liveContext?: Partial<LiveStoreContextSnapshot>;
    };
    if (!body.chainId || !VALID_CHAINS.has(body.chainId)) {
      res.status(400).json({ ok: false, errorAr: 'معرف السلسلة غير صالح.' });
      return;
    }
    const live = await deps.getLiveStoreContext(body.liveContext);
    const current = loadWorkforceState(live);
    const outcome = OperationsOrchestrator.runWorkflowChain(current, live, body.chainId);
    saveWorkforceState(outcome.state);
    res.json({
      ok: true,
      chainId: outcome.chainId,
      titleAr: outcome.titleAr,
      executedCount: outcome.executedLogs.length,
      handoffsCreated: outcome.handoffsCreated,
      state: outcome.state,
    });
  });

  router.post('/handoffs', async (req, res) => {
    const body = (req.body ?? {}) as {
      fromAgent?: string;
      toAgent?: string;
      subjectAr?: string;
      summaryAr?: string;
      priority?: 'critical' | 'high' | 'medium' | 'low';
      payload?: Record<string, unknown>;
    };
    if (
      !body.fromAgent ||
      !body.toAgent ||
      !VALID_AGENTS.has(body.fromAgent) ||
      !VALID_AGENTS.has(body.toAgent) ||
      !body.subjectAr?.trim()
    ) {
      res.status(400).json({ ok: false, errorAr: 'بيانات التسليم بين الوكلاء غير مكتملة.' });
      return;
    }
    const current = loadWorkforceState();
    const { state, handoff } = OperationsOrchestrator.dispatchHandoff(current, {
      fromAgent: body.fromAgent as WorkforceAgentId,
      toAgent: body.toAgent as WorkforceAgentId,
      subjectAr: body.subjectAr.trim(),
      summaryAr: (body.summaryAr || '').trim() || body.subjectAr.trim(),
      priority: body.priority ?? 'high',
      payload: body.payload ?? {},
    });
    saveWorkforceState(state);
    res.json({ ok: true, handoff, state });
  });

  router.patch('/handoffs/:id', (req, res) => {
    const id = req.params.id;
    const status = (req.body as { status?: string })?.status;
    if (status !== 'pending' && status !== 'accepted' && status !== 'completed') {
      res.status(400).json({ ok: false, errorAr: 'حالة التسليم غير صالحة.' });
      return;
    }
    const current = loadWorkforceState();
    const state = OperationsOrchestrator.updateHandoffStatus(current, id, status);
    saveWorkforceState(state);
    res.json({ ok: true, state });
  });

  router.patch('/tasks/:id', (req, res) => {
    const id = req.params.id;
    const status = (req.body as { status?: TaskStatus })?.status;
    if (!status || !VALID_TASK_STATUSES.has(status)) {
      res.status(400).json({ ok: false, errorAr: 'حالة المهمة غير صالحة.' });
      return;
    }
    const current = loadWorkforceState();
    const state = OperationsOrchestrator.updateTaskStatus(current, id, status);
    saveWorkforceState(state);
    res.json({ ok: true, state });
  });

  router.post('/pricing/simulate', async (req, res) => {
    const body = (req.body ?? {}) as {
      pricingConfig?: Partial<ReturnType<typeof loadWorkforceState>['pricingConfig']>;
      priceOverrides?: Record<string, number>;
      liveContext?: Partial<LiveStoreContextSnapshot>;
    };
    const live = await deps.getLiveStoreContext(body.liveContext);
    let current = loadWorkforceState(live);
    if (body.pricingConfig) {
      current = OperationsOrchestrator.updatePricingConfig(current, body.pricingConfig);
      saveWorkforceState(current);
    }
    const matrix = PricingEngine.buildMatrix(
      live.midasbuyTiers.length > 0 ? live.midasbuyTiers : DEFAULT_MIDASBUY_TIERS,
      current.pricingConfig,
      body.priceOverrides,
    );
    const bundles = PricingEngine.recommendBestBundles(matrix);
    res.json({ ok: true, matrix, bundles, pricingConfig: current.pricingConfig, state: current });
  });

  router.post('/owner-context', (req, res) => {
    const body = (req.body ?? {}) as {
      currentFocusAr?: string;
      recentActionAr?: string;
      activeGoalAr?: string;
    };
    const current = loadWorkforceState();
    const state = OperationsOrchestrator.updateOwnerContext(current, {
      ...(body.currentFocusAr ? { currentFocusAr: body.currentFocusAr.trim() } : {}),
      ...(body.recentActionAr ? { recentActionAr: body.recentActionAr.trim() } : {}),
      ...(body.activeGoalAr ? { activeGoalAr: body.activeGoalAr.trim() } : {}),
    });
    saveWorkforceState(state);
    res.json({ ok: true, state });
  });

  router.post('/approvals/:id', (req, res) => {
    const id = req.params.id;
    const decision = (req.body as { decision?: string })?.decision;
    if (decision !== 'approved' && decision !== 'rejected') {
      res.status(400).json({ ok: false, errorAr: 'قرار الموافقة غير صالح.' });
      return;
    }
    const current = loadWorkforceState();
    const state = OperationsOrchestrator.resolveApproval(current, id, decision);
    saveWorkforceState(state);
    res.json({ ok: true, state });
  });

  router.patch('/settings', (req, res) => {
    const body = (req.body ?? {}) as {
      autoApproveRoutineReassurance?: boolean;
      heartbeatAutoEnabled?: boolean;
    };
    const current = loadWorkforceState();
    const next = saveWorkforceState({
      ...current,
      updatedAt: new Date().toISOString(),
      autoApproveRoutineReassurance:
        typeof body.autoApproveRoutineReassurance === 'boolean'
          ? body.autoApproveRoutineReassurance
          : current.autoApproveRoutineReassurance,
      heartbeat: {
        ...current.heartbeat,
        autoEnabled:
          typeof body.heartbeatAutoEnabled === 'boolean'
            ? body.heartbeatAutoEnabled
            : current.heartbeat.autoEnabled,
      },
    });
    res.json({ ok: true, state: next });
  });

  router.get('/analytics', async (_req, res) => {
    const live = await deps.getLiveStoreContext();
    const state = loadWorkforceState(live);
    const report = WorkforceAnalyticsEngine.buildReport(live, state.pricingConfig);
    res.json({ ok: true, report });
  });

  router.post('/analytics', async (req, res) => {
    const body = (req.body ?? {}) as { liveContext?: Partial<LiveStoreContextSnapshot> };
    const live = await deps.getLiveStoreContext(body.liveContext);
    const state = loadWorkforceState(live);
    const report = WorkforceAnalyticsEngine.buildReport(live, state.pricingConfig);
    res.json({ ok: true, report });
  });

  router.post('/command', async (req, res) => {
    const body = (req.body ?? {}) as {
      command?: string;
      liveContext?: Partial<LiveStoreContextSnapshot>;
    };
    const cmd = typeof body.command === 'string' ? body.command.trim() : '';
    if (!cmd || cmd.length > 500) {
      res.status(400).json({ ok: false, errorAr: 'اكتب أمراً تنفيذياً واضحاً (حتى 500 حرف).' });
      return;
    }
    const live = await deps.getLiveStoreContext(body.liveContext);
    const current = loadWorkforceState(live);
    const outcome = executeExecutiveCommand(current, live, cmd);
    saveWorkforceState(outcome.state);
    res.json({
      ok: true,
      matchedIntentAr: outcome.matchedIntentAr,
      routedAgentId: outcome.routedAgentId,
      executedKind: outcome.executedKind,
      skillId: outcome.skillId,
      chainId: outcome.chainId,
      headlineAr: outcome.headlineAr,
      summaryAr: outcome.summaryAr,
      log: outcome.log,
      state: outcome.state,
    });
  });

  return router;
}

/**
 * Autonomous background Heartbeat scheduler on the Express server.
 * Runs non-blocking every 15 minutes and triggers each Cairo window once per day.
 */
export function startWorkforceHeartbeatScheduler(
  getLiveStoreContext: () => Promise<LiveStoreContextSnapshot>,
): () => void {
  const ranPhaseOnDay = new Map<HeartbeatPhase, string>();

  const tick = async () => {
    try {
      const state = loadWorkforceState();
      if (!state.heartbeat.autoEnabled) return;
      const now = new Date();
      const dayKey = now.toISOString().slice(0, 10);
      const phase = getSuggestedCairoHeartbeatPhase(now);
      if (ranPhaseOnDay.get(phase) === dayKey) return;
      ranPhaseOnDay.set(phase, dayKey);
      const live = await getLiveStoreContext();
      const outcome = OperationsOrchestrator.runHeartbeatPhase(state, live, phase);
      saveWorkforceState(outcome.state);
    } catch {
      // Never crash the Express server from background pulse
    }
  };

  const timer = setInterval(() => {
    void tick();
  }, 15 * 60_000);
  timer.unref?.();

  return () => clearInterval(timer);
}

export { createDefaultLiveStoreContext };
