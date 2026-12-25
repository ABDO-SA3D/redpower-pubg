import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_MIDASBUY_TIERS,
  DEFAULT_PRICING_ENGINE_CONFIG,
  OperationsOrchestrator,
  PricingEngine,
  WORKFORCE_AGENT_ORDER,
  WORKFORCE_AGENT_PROFILES,
  WorkforceAnalyticsEngine,
  createDefaultLiveStoreContext,
  createInitialWorkspaceState,
  executeExecutiveCommand,
  generateAutonomousCeoMasterPlan,
  getTotalExecutableSkillsCount,
  hasExecutableHandler,
} from './index';

test('Workforce OS roster has 9 core agents, each with 8-10 real executable skills (83 total)', () => {
  assert.equal(WORKFORCE_AGENT_ORDER.length, 9);
  assert.equal(getTotalExecutableSkillsCount(), 83);

  const live = createDefaultLiveStoreContext();
  const state = createInitialWorkspaceState(live);

  for (const agentId of WORKFORCE_AGENT_ORDER) {
    const profile = WORKFORCE_AGENT_PROFILES[agentId];
    assert.ok(
      profile.skills.length >= 8 && profile.skills.length <= 10,
      `Expected ${agentId} to have 8-10 skills, got ${profile.skills.length}`,
    );

    for (const skill of profile.skills) {
      assert.equal(
        hasExecutableHandler(skill.id),
        true,
        `Missing executable handler for ${agentId}/${skill.id}`,
      );
      const { log } = OperationsOrchestrator.executeSkill(state, live, {
        agentId,
        skillId: skill.id,
        triggeredBy: 'owner',
      });
      assert.ok(log.output.headlineAr.trim().length > 3, `Empty headline for ${skill.id}`);
      assert.ok(log.output.summaryAr.trim().length > 3, `Empty summary for ${skill.id}`);
    }
  }
});

test('PricingEngine computes 100% deterministic costs, profits, savings, loss alerts, and flash sales', () => {
  const tier660 = DEFAULT_MIDASBUY_TIERS.find((t) => t.packageId === 'uc-660')!;
  assert.ok(tier660);

  // Exact landed cost with 2% card FX fee
  assert.equal(PricingEngine.computeEffectiveCost(479.99, 2), 489.59);

  // Exact InstaPay & Wallet net profit at 530 EGP (0% card FX, 1% wallet fee)
  const row530 = PricingEngine.computeRow(tier660, DEFAULT_PRICING_ENGINE_CONFIG, 530);
  assert.equal(row530.effectiveLandedCostEgp, 479.99);
  assert.equal(row530.netProfitInstapayEgp, 50.01);
  assert.equal(row530.netProfitWalletEgp, 44.71);
  assert.equal(row530.customerSavingsVsEgyptAvgEgp, 60);
  assert.equal(row530.isLossAlert, false);

  // Loss detection when price drops below Midasbuy cost
  const lossRow = PricingEngine.computeRow(tier660, DEFAULT_PRICING_ENGINE_CONFIG, 470);
  assert.equal(lossRow.isLossAlert, true);
  assert.equal(lossRow.strategyTone, 'loss_alert');
  assert.ok(lossRow.netProfitInstapayEgp < 0);

  // Strategic modes ordering: acquisition <= balanced <= max_profit
  const acq = PricingEngine.computeRow(tier660, { ...DEFAULT_PRICING_ENGINE_CONFIG, mode: 'acquisition' });
  const bal = PricingEngine.computeRow(tier660, { ...DEFAULT_PRICING_ENGINE_CONFIG, mode: 'balanced' });
  const max = PricingEngine.computeRow(tier660, { ...DEFAULT_PRICING_ENGINE_CONFIG, mode: 'max_profit' });
  assert.ok(acq.recommendedSellingPriceEgp <= bal.recommendedSellingPriceEgp);
  assert.ok(bal.recommendedSellingPriceEgp <= max.recommendedSellingPriceEgp);

  // Flash sale simulator rejects loss-making 20% discount on 495 EGP
  const badSim = PricingEngine.simulateFlashSale(row530, 20, 10);
  assert.equal(badSim.isSafe, false);
  assert.ok(badSim.promoNetProfitEgp < 0);

  // Flash sale simulator accepts modest 3% discount on 530 EGP
  const okSim = PricingEngine.simulateFlashSale(row530, 3, 10);
  assert.equal(okSim.isSafe, true);
  assert.ok(okSim.promoNetProfitEgp > 0);

  // Bundles are positive-margin
  const matrix = PricingEngine.buildMatrix(DEFAULT_MIDASBUY_TIERS, DEFAULT_PRICING_ENGINE_CONFIG);
  const bundles = PricingEngine.recommendBestBundles(matrix);
  assert.ok(bundles.length >= 3);
  for (const b of bundles) {
    assert.ok(b.netProfitEgp > 0);
  }

  // Coupon Safety Engine blocks loss-making 25 EGP discount on low minOrder (50 EGP)
  const unsafeCoupon = PricingEngine.evaluateCouponSafety(matrix, 25, 50);
  assert.equal(unsafeCoupon.isSafe, false);
  assert.ok(unsafeCoupon.worstNetProfitWalletEgp < 0);
  assert.ok(unsafeCoupon.recommendedMinOrderEgp >= 1000);

  // Coupon Safety Engine blocks loss-making 15 EGP discount on 1,800 UC (wallet profit = 12.76 EGP)
  const tightCoupon = PricingEngine.evaluateCouponSafety(matrix, 15, 1200);
  assert.equal(tightCoupon.isSafe, false);
  assert.ok(tightCoupon.worstNetProfitWalletEgp < 0);

  // Coupon Safety Engine approves 15 EGP discount on 3,850+ UC (minOrder 2400 EGP)
  const safeCoupon = PricingEngine.evaluateCouponSafety(matrix, 15, 2400);
  assert.equal(safeCoupon.isSafe, true);
  assert.ok(safeCoupon.worstNetProfitWalletEgp >= 0);
});

test('CEO autonomously generates 20+ concrete daily tasks distributed across all departments', () => {
  const live = createDefaultLiveStoreContext();
  const tasks = generateAutonomousCeoMasterPlan(live, DEFAULT_PRICING_ENGINE_CONFIG, 'growth_and_profit', 22);
  assert.ok(tasks.length >= 18 && tasks.length <= 30, `Expected 18-30 tasks, got ${tasks.length}`);

  const departments = new Set(tasks.map((t) => t.assignedAgent));
  assert.ok(departments.size >= 8, `Expected tasks across at least 8 agents, got ${departments.size}`);
  for (const task of tasks) {
    assert.ok(task.skillId && hasExecutableHandler(task.skillId));
    assert.ok(task.expectedKPI.trim().length > 0);
  }
});

test('End-to-End Multi-Agent Chains A, B, C and all 4 Heartbeat phases succeed cleanly', () => {
  const delayedCreatedIso = new Date(Date.now() - 25 * 60_000).toISOString();
  const live = {
    ...createDefaultLiveStoreContext(),
    orders: [
      {
        orderNumber: 'RP-TEST-901',
        customerName: 'كريم محمود',
        customerPhone: '01099887766',
        createdAtIso: delayedCreatedIso,
        gameTitleAr: 'ببجي العالمية',
        playerId: '5123456789',
        playerName: 'KareemPRO',
        packageId: 'uc-660',
        totalUc: 660,
        totalEgp: 530,
        itemsSummaryAr: '660 UC',
        paymentMethod: 'instapay' as const,
        walletProvider: 'إنستا باي',
        senderAccount: '01099887766',
        transferRef: 'REF-1001',
        status: 'pending_review' as const,
      },
      {
        orderNumber: 'RP-TEST-902',
        customerName: 'أحمد هشام',
        customerPhone: '01011223344',
        createdAtIso: delayedCreatedIso,
        gameTitleAr: 'ببجي العالمية',
        playerId: '5987654321',
        playerName: 'AhmedVIP',
        packageId: 'uc-60',
        totalUc: 60,
        totalEgp: 55,
        itemsSummaryAr: '60 UC',
        paymentMethod: 'ewallet' as const,
        walletProvider: 'فودافون كاش',
        senderAccount: '01011223344',
        transferRef: 'REF-1001', // Intentional duplicate ref to verify fraud detector!
        status: 'processing' as const,
      },
    ],
  };

  let state = createInitialWorkspaceState(live);

  // Chain A: Midasbuy Discount -> Pricing -> QA -> Graphic -> Social -> SEO -> Owner Approval
  const chainA = OperationsOrchestrator.runWorkflowChain(state, live, 'midasbuy_promo_to_campaign');
  assert.ok(chainA.executedLogs.length >= 8);
  assert.ok(chainA.handoffsCreated >= 4);
  assert.ok(chainA.state.pendingApprovals.some((a) => a.status === 'pending'));
  state = chainA.state;

  // Chain B: Delayed Order Rescue (SLA Watchdog + WhatsApp Reassurance + Fraud Detector + CEO Log)
  const chainB = OperationsOrchestrator.runWorkflowChain(state, live, 'delayed_order_rescue');
  const slaLog = chainB.executedLogs.find((l) => l.skillId === 'sla_delay_watchdog');
  assert.ok(slaLog);
  assert.equal(slaLog.status, 'escalated');
  assert.ok(slaLog.output.actions?.some((a) => a.kind === 'open_whatsapp'));
  const fraudLog = chainB.executedLogs.find((l) => l.skillId === 'payment_fraud_and_fake_receipt_checker');
  assert.ok(fraudLog);
  assert.equal(fraudLog.status, 'escalated');
  state = chainB.state;

  // Chain C: Autonomous Daily Growth Sprint
  const chainC = OperationsOrchestrator.runWorkflowChain(state, live, 'autonomous_daily_growth_sprint');
  assert.ok(chainC.state.tasks.length >= 20);
  assert.ok(chainC.executedLogs.length >= 8);
  state = chainC.state;

  // All 4 Heartbeat Phases
  for (const phase of ['morning_standup', 'midday_pulse', 'egypt_peak_evening', 'nightly_wrapup'] as const) {
    const hb = OperationsOrchestrator.runHeartbeatPhase(state, live, phase);
    assert.ok(hb.executedLogs.length >= 4);
    assert.equal(hb.state.heartbeat.lastPhase, phase);
    state = hb.state;
  }
});

test('WorkforceAnalyticsEngine computes exact P&L, repeat rate, and CSV injection-safe export', () => {
  const nowIso = new Date().toISOString();
  const live = {
    ...createDefaultLiveStoreContext(),
    orders: [
      {
        orderNumber: 'RP-AN-001',
        customerName: 'كريم',
        createdAtIso: nowIso,
        gameTitleAr: 'ببجي العالمية',
        playerId: '5111222333',
        playerName: '=SUM(A1:A2)',
        packageId: 'uc-660',
        totalUc: 660,
        totalEgp: 530,
        itemsSummaryAr: '660 UC',
        paymentMethod: 'instapay' as const,
        walletProvider: 'إنستا باي',
        senderAccount: 'kareem@instapay',
        transferRef: 'IP-101',
        status: 'completed' as const,
      },
      {
        orderNumber: 'RP-AN-002',
        customerName: 'كريم',
        createdAtIso: nowIso,
        gameTitleAr: 'ببجي العالمية',
        playerId: '5111222333',
        playerName: 'Kareem',
        packageId: 'uc-60',
        totalUc: 60,
        totalEgp: 60,
        itemsSummaryAr: '60 UC',
        paymentMethod: 'ewallet' as const,
        walletProvider: 'فودافون كاش',
        senderAccount: '01012345678',
        transferRef: 'VF-102',
        status: 'completed' as const,
      },
    ],
  };

  const report = WorkforceAnalyticsEngine.buildReport(live, DEFAULT_PRICING_ENGINE_CONFIG);
  assert.equal(report.completedOrders, 2);
  assert.equal(report.grossRevenueEgp, 590);
  assert.equal(report.estimatedMidasbuySpendEgp, 527.98); // 479.99 + 47.99
  assert.equal(report.walletFeesEgp, 0.6); // 1% of 60 EGP
  assert.equal(report.netProfitEgp, 61.42); // 590 - 527.98 - 0.60
  assert.equal(report.uniquePlayersCount, 1);
  assert.equal(report.repeatPlayersCount, 1);
  assert.equal(report.repeatRatePct, 100);
  assert.equal(report.last7Days.length, 7);

  const csv = WorkforceAnalyticsEngine.buildAccountingCsv(live, DEFAULT_PRICING_ENGINE_CONFIG);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes('"\'=SUM(A1:A2)"'), 'Formula injection prefix must be neutralized');
});

test('Executive Command Router dispatches Arabic/English directives to exact agents and chains', () => {
  const live = createDefaultLiveStoreContext();
  let state = createInitialWorkspaceState(live);

  const rPrice = executeExecutiveCommand(state, live, 'احسب ربح 660 UC بسعر 535 جنيه');
  assert.equal(rPrice.routedAgentId, 'pricing');
  assert.equal(rPrice.skillId, 'custom_price_profit_and_pitch_advisor');
  assert.ok(rPrice.headlineAr.includes('535'));
  state = rPrice.state;

  const rChainA = executeExecutiveCommand(state, live, 'أطلق حملة كاملة على 660 UC');
  assert.equal(rChainA.executedKind, 'chain');
  assert.equal(rChainA.chainId, 'midasbuy_promo_to_campaign');
  state = rChainA.state;

  const rSla = executeExecutiveCommand(state, live, 'افحص الطلبات المتأخرة SLA وطمئن العملاء');
  assert.equal(rSla.executedKind, 'chain');
  assert.equal(rSla.chainId, 'delayed_order_rescue');
  state = rSla.state;

  const rPoster = executeExecutiveCommand(state, live, 'صمم بوستر لباقة 1800 UC');
  assert.equal(rPoster.routedAgentId, 'graphic');
  assert.equal(rPoster.skillId, 'hyper_detailed_image_prompt_engineer');
});
