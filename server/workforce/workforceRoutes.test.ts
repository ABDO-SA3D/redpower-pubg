import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import express from 'express';
import {
  createDefaultLiveStoreContext,
  createWorkforceRouter,
} from './workforceRoutes.ts';
import { resetWorkforceStoreCacheForTest } from './workforceStore.ts';

async function withTestWorkforceServer(
  run: (baseUrl: string) => Promise<void>,
): Promise<void> {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rp-workforce-test-'));
  const tmpFile = path.join(tmpDir, 'workforce.json');
  const prevEnv = process.env.WORKFORCE_DATA_FILE;
  process.env.WORKFORCE_DATA_FILE = tmpFile;
  resetWorkforceStoreCacheForTest();

  const delayedIso = new Date(Date.now() - 25 * 60_000).toISOString();
  const app = express();
  app.use(express.json({ limit: '256kb' }));
  app.use(
    '/api/workforce',
    createWorkforceRouter({
      verifyAdminRequest: async (req) =>
        req.headers['x-test-admin'] === 'authorized'
          ? { ok: true, email: 'saadabdo380@gmail.com' }
          : { ok: false, errorAr: 'صلاحية الأدمن مطلوبة.' },
      getLiveStoreContext: async (overlay) => ({
        ...createDefaultLiveStoreContext(),
        orders: [
          {
            orderNumber: 'RP-E2E-101',
            customerName: 'يوسف طارق',
            customerPhone: '01099112233',
            createdAtIso: delayedIso,
            gameTitleAr: 'ببجي العالمية',
            playerId: '5123456789',
            playerName: 'YoussefEG',
            packageId: 'uc-660',
            totalUc: 660,
            totalEgp: 530,
            itemsSummaryAr: '660 UC',
            paymentMethod: 'instapay',
            walletProvider: 'إنستا باي',
            senderAccount: '01099112233',
            transferRef: 'DUP-REF-77',
            status: 'pending_review',
          },
          {
            orderNumber: 'RP-E2E-102',
            customerName: 'أحمد هشام',
            customerPhone: '01088776655',
            createdAtIso: delayedIso,
            gameTitleAr: 'ببجي العالمية',
            playerId: '5987654321',
            playerName: 'AhmedEG',
            packageId: 'uc-60',
            totalUc: 60,
            totalEgp: 60,
            itemsSummaryAr: '60 UC',
            paymentMethod: 'ewallet',
            walletProvider: 'فودافون كاش',
            senderAccount: '01088776655',
            transferRef: 'DUP-REF-77',
            status: 'completed',
          },
        ],
        ...(overlay ?? {}),
      }),
    }),
  );

  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  try {
    const addr = server.address();
    assert.ok(addr && typeof addr === 'object');
    await run(`http://127.0.0.1:${addr.port}/api/workforce`);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    resetWorkforceStoreCacheForTest();
    if (prevEnv === undefined) delete process.env.WORKFORCE_DATA_FILE;
    else process.env.WORKFORCE_DATA_FILE = prevEnv;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

test('Express /api/workforce/* enforces strict admin RBAC, input validation, and full E2E operations', async () => {
  await withTestWorkforceServer(async (baseUrl) => {
    const adminHeaders = {
      'Content-Type': 'application/json',
      'x-test-admin': 'authorized',
    };

    // 1. Unauthenticated access MUST be blocked with 401 + no-store
    const unauth = await fetch(`${baseUrl}/state`);
    assert.equal(unauth.status, 401);
    assert.ok((unauth.headers.get('cache-control') || '').includes('no-store'));

    // 2. Authorized GET /state returns 9 agents, 83 skills, 22 tasks, deterministic matrix
    const stateRes = await fetch(`${baseUrl}/state`, { headers: adminHeaders });
    assert.equal(stateRes.status, 200);
    const stateJson = (await stateRes.json()) as {
      ok: boolean;
      roster: unknown[];
      totalSkillsCount: number;
      matrix: unknown[];
      state: { tasks: Array<{ id: string }>; handoffs: Array<{ id: string }> };
    };
    assert.equal(stateJson.ok, true);
    assert.equal(stateJson.roster.length, 9);
    assert.equal(stateJson.totalSkillsCount, 83);
    assert.equal(stateJson.matrix.length, 6);
    assert.ok(stateJson.state.tasks.length >= 20);

    // 3. Invalid inputs return 400 cleanly
    const badSkill = await fetch(`${baseUrl}/skills/execute`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({ agentId: 'unknown_agent', skillId: 'nope' }),
    });
    assert.equal(badSkill.status, 400);

    const badChain = await fetch(`${baseUrl}/chains/run`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({ chainId: 'invalid_chain' }),
    });
    assert.equal(badChain.status, 400);

    // 4. Execute Pricing Custom Price Advisor skill -> deterministic profit + pending Tier-2 approval
    const execRes = await fetch(`${baseUrl}/skills/execute`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        agentId: 'pricing',
        skillId: 'custom_price_profit_and_pitch_advisor',
        params: { packageId: 'uc-660', customSellingPriceEgp: 535 },
      }),
    });
    assert.equal(execRes.status, 200);
    const execJson = (await execRes.json()) as {
      ok: boolean;
      log: { qaVerified: boolean; output: { headlineAr: string } };
      state: { pendingApprovals: Array<{ id: string; status: string }> };
    };
    assert.equal(execJson.ok, true);
    assert.equal(execJson.log.qaVerified, true);
    assert.ok(execJson.log.output.headlineAr.includes('535'));
    const pendingApproval = execJson.state.pendingApprovals.find((a) => a.status === 'pending');
    assert.ok(pendingApproval);

    // 5. Approve Tier-2 decision via POST /approvals/:id
    const apprRes = await fetch(`${baseUrl}/approvals/${pendingApproval.id}`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({ decision: 'approved' }),
    });
    assert.equal(apprRes.status, 200);

    // 6. Run Chain A, Chain B, and Chain C end-to-end
    for (const chainId of [
      'midasbuy_promo_to_campaign',
      'delayed_order_rescue',
      'autonomous_daily_growth_sprint',
    ]) {
      const cRes = await fetch(`${baseUrl}/chains/run`, {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({ chainId }),
      });
      assert.equal(cRes.status, 200);
      const cJson = (await cRes.json()) as { ok: boolean; executedCount: number };
      assert.equal(cJson.ok, true);
      assert.ok(cJson.executedCount >= 5);
    }

    // 7. Create & complete Handoff + update Task + update Owner Context + Simulate Pricing
    const hoRes = await fetch(`${baseUrl}/handoffs`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        fromAgent: 'pricing',
        toAgent: 'graphic',
        subjectAr: 'تسليم اختبار نهاية إلى نهاية',
        summaryAr: 'تصميم عرض 660 UC',
      }),
    });
    assert.equal(hoRes.status, 200);
    const hoJson = (await hoRes.json()) as { handoff: { id: string } };
    const hoPatch = await fetch(`${baseUrl}/handoffs/${hoJson.handoff.id}`, {
      method: 'PATCH',
      headers: adminHeaders,
      body: JSON.stringify({ status: 'completed' }),
    });
    assert.equal(hoPatch.status, 200);

    const taskPatch = await fetch(`${baseUrl}/tasks/${stateJson.state.tasks[0].id}`, {
      method: 'PATCH',
      headers: adminHeaders,
      body: JSON.stringify({ status: 'completed' }),
    });
    assert.equal(taskPatch.status, 200);

    const ctxRes = await fetch(`${baseUrl}/owner-context`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({ currentFocusAr: 'مضاعفة شحن 660 UC في ذروة المساء' }),
    });
    assert.equal(ctxRes.status, 200);

    const simRes = await fetch(`${baseUrl}/pricing/simulate`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({ pricingConfig: { mode: 'max_profit', cardFxFeePct: 1.5 } }),
    });
    assert.equal(simRes.status, 200);

    // 8. Run Heartbeat, Standup, Analytics, and Executive Command Console
    const hbRes = await fetch(`${baseUrl}/heartbeat`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({ phase: 'egypt_peak_evening' }),
    });
    assert.equal(hbRes.status, 200);

    const standupRes = await fetch(`${baseUrl}/standup`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({ focusGoal: 'season_launch', taskCount: 22 }),
    });
    assert.equal(standupRes.status, 200);

    const analyticsRes = await fetch(`${baseUrl}/analytics`, { headers: adminHeaders });
    assert.equal(analyticsRes.status, 200);
    const analyticsJson = (await analyticsRes.json()) as {
      ok: boolean;
      report: { completedOrders: number; grossRevenueEgp: number };
    };
    assert.equal(analyticsJson.ok, true);
    assert.equal(analyticsJson.report.completedOrders, 1);
    assert.equal(analyticsJson.report.grossRevenueEgp, 60);

    const cmdRes = await fetch(`${baseUrl}/command`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({ command: 'افحص الطلبات المتأخرة SLA وطمئن العملاء' }),
    });
    assert.equal(cmdRes.status, 200);
    const cmdJson = (await cmdRes.json()) as { ok: boolean; chainId: string };
    assert.equal(cmdJson.ok, true);
    assert.equal(cmdJson.chainId, 'delayed_order_rescue');
  });
});
