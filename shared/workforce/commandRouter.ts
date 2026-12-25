import { OperationsOrchestrator } from './eventBusAndOrchestrator';
import { WORKFORCE_AGENT_PROFILES } from './agentRoster';
import type {
  LiveStoreContextSnapshot,
  SharedWorkspaceState,
  SkillExecutionLog,
  WorkflowChainId,
  WorkforceAgentId,
} from './types';

export interface CommandRoutingOutcome {
  matchedIntentAr: string;
  routedAgentId: WorkforceAgentId;
  executedKind: 'skill' | 'chain';
  skillId?: string;
  chainId?: WorkflowChainId;
  headlineAr: string;
  summaryAr: string;
  log?: SkillExecutionLog;
  state: SharedWorkspaceState;
}

function detectPackageId(text: string): string {
  if (/8[,.]?100/.test(text)) return 'uc-8100';
  if (/3[,.]?850/.test(text)) return 'uc-3850';
  if (/1[,.]?800/.test(text)) return 'uc-1800';
  if (/660|600|رويال|royal/i.test(text)) return 'uc-660';
  if (/325|300/.test(text)) return 'uc-325';
  if (/\b60\b/.test(text)) return 'uc-60';
  return 'uc-660';
}

function extractCustomPriceEgp(text: string, packageId: string): number | null {
  // Match patterns like "بـ 535", "سعر 540", "535 جنيه", "535 ج.م", "at 535"
  const m = text.match(/(?:بـ|بسعر|سعر|على|at|price)\s*[:=]?\s*(\d{2,5})|(\d{2,5})\s*(?:جنيه|ج\.م|egp)/i);
  const raw = m ? Number(m[1] || m[2]) : NaN;
  if (!Number.isFinite(raw) || raw < 30 || raw > 20000) return null;
  // Avoid confusing the UC amount itself with the selling price
  const ucNums: Record<string, number> = {
    'uc-60': 60,
    'uc-325': 325,
    'uc-660': 660,
    'uc-1800': 1800,
    'uc-3850': 3850,
    'uc-8100': 8100,
  };
  if (raw === ucNums[packageId]) return null;
  return raw;
}

/**
 * Deterministic Arabic/English Executive Command Router.
 * Parses owner commands into real skill executions or multi-agent chains with zero hallucination.
 */
export function executeExecutiveCommand(
  state: SharedWorkspaceState,
  live: LiveStoreContextSnapshot,
  rawCommand: string,
): CommandRoutingOutcome {
  const cmd = rawCommand.trim();
  const lower = cmd.toLowerCase();
  const packageId = detectPackageId(cmd);

  // 1. Multi-Agent Chains
  if (/chain\s*a|حملة\s*كاملة|حملة\s*ميداس|عرض\s*شامل|اطلق\s*حملة|أطلق\s*حملة/i.test(cmd)) {
    const res = OperationsOrchestrator.runWorkflowChain(state, live, 'midasbuy_promo_to_campaign');
    return {
      matchedIntentAr: 'تشغيل سلسلة Chain A (من خصم Midasbuy إلى حملة كاملة)',
      routedAgentId: 'orchestrator',
      executedKind: 'chain',
      chainId: 'midasbuy_promo_to_campaign',
      headlineAr: res.titleAr,
      summaryAr: `تم تنفيذ ${res.executedLogs.length} مهارات عبر 6 أقسام وتجهيز بطاقة موافقة المالك بضغطة زر.`,
      log: res.executedLogs[res.executedLogs.length - 1],
      state: res.state,
    };
  }

  if (/chain\s*b|تأخر|متأخر|متاخر|sla|طمأن|طمن|اعتذار|إنقاذ|انقاذ/i.test(cmd)) {
    const res = OperationsOrchestrator.runWorkflowChain(state, live, 'delayed_order_rescue');
    return {
      matchedIntentAr: 'تشغيل سلسلة Chain B (إنقاذ الطلبات المتأخرة SLA وطمأنة العملاء)',
      routedAgentId: 'accounts',
      executedKind: 'chain',
      chainId: 'delayed_order_rescue',
      headlineAr: res.titleAr,
      summaryAr: `تم فحص كل الطلبات المعلّقة، تجهيز رسائل واتساب للطمأنة، وتحديد أرخص مصدر شراء اليوم.`,
      log: res.executedLogs[0],
      state: res.state,
    };
  }

  if (/chain\s*c|سبرنت|خطة\s*اليوم|مهام\s*اليوم|اجتماع\s*صباح|standup|daily\s*plan/i.test(cmd)) {
    const res = OperationsOrchestrator.runWorkflowChain(state, live, 'autonomous_daily_growth_sprint');
    return {
      matchedIntentAr: 'تشغيل سلسلة Chain C (سبرنت النمو اليومي وتوليد 22 مهمة)',
      routedAgentId: 'ceo',
      executedKind: 'chain',
      chainId: 'autonomous_daily_growth_sprint',
      headlineAr: res.titleAr,
      summaryAr: `تم توليد ${res.state.tasks.length} مهمة موزعة على كل الأقسام الـ 9 وتنفيذ فحوصات Tier-1 التلقائية.`,
      log: res.executedLogs[res.executedLogs.length - 1],
      state: res.state,
    };
  }

  // 2. Custom Price / Margin Simulation
  const customPrice = extractCustomPriceEgp(cmd, packageId);
  if (customPrice !== null && /سعر|ربح|هامش|احسب|جرب|بيع|price|profit/i.test(cmd)) {
    const res = OperationsOrchestrator.executeSkill(state, live, {
      agentId: 'pricing',
      skillId: 'custom_price_profit_and_pitch_advisor',
      params: { packageId, customSellingPriceEgp: customPrice },
      triggeredBy: 'owner',
    });
    return {
      matchedIntentAr: `حاسبة السعر المخصص لباقة ${packageId} عند ${customPrice} ج.م`,
      routedAgentId: 'pricing',
      executedKind: 'skill',
      skillId: 'custom_price_profit_and_pitch_advisor',
      headlineAr: res.log.output.headlineAr,
      summaryAr: res.log.output.summaryAr,
      log: res.log,
      state: res.state,
    };
  }

  // 3. Flash Sale Simulation
  if (/فلاش|خصم\s*مؤقت|flash|discount/i.test(cmd)) {
    const pctMatch = cmd.match(/(\d{1,2})\s*%/);
    const discountPct = pctMatch ? Number(pctMatch[1]) : 5;
    const res = OperationsOrchestrator.executeSkill(state, live, {
      agentId: 'pricing',
      skillId: 'flash_sale_margin_simulator',
      params: { packageId, discountPct, dailyOrders: 12 },
      triggeredBy: 'owner',
    });
    return {
      matchedIntentAr: `محاكاة خصم فلاش -${discountPct}% على ${packageId}`,
      routedAgentId: 'pricing',
      executedKind: 'skill',
      skillId: 'flash_sale_margin_simulator',
      headlineAr: res.log.output.headlineAr,
      summaryAr: res.log.output.summaryAr,
      log: res.log,
      state: res.state,
    };
  }

  // 4. Graphic / Poster / Palette / Prompt
  if (/بوستر|تصميم|صورة|ألوان|الوان|برومبت|جرافيك|poster|design|prompt/i.test(cmd)) {
    const res = OperationsOrchestrator.executeSkill(state, live, {
      agentId: 'graphic',
      skillId: 'hyper_detailed_image_prompt_engineer',
      params: { packageId, mood: 'mythic_obsidian_gold' },
      triggeredBy: 'owner',
    });
    return {
      matchedIntentAr: `تجهيز تصميم وبرومبت احترافي لباقة ${packageId}`,
      routedAgentId: 'graphic',
      executedKind: 'skill',
      skillId: 'hyper_detailed_image_prompt_engineer',
      headlineAr: res.log.output.headlineAr,
      summaryAr: res.log.output.summaryAr,
      log: res.log,
      state: res.state,
    };
  }

  // 5. Reels / Video / TikTok / Social Post
  if (/ريلز|تيك|فيديو|سكريبت|بوست|منشور|سوشيال|واتساب|reels|tiktok|script|post/i.test(cmd)) {
    const isVideo = /ريلز|تيك|فيديو|سكريبت|reels|tiktok|script/i.test(cmd);
    const skillId = isVideo ? 'short_form_video_scriptwriter' : 'instant_offer_to_viral_post';
    const res = OperationsOrchestrator.executeSkill(state, live, {
      agentId: 'social',
      skillId,
      params: isVideo
        ? { topic: cmd }
        : { packageId, platform: /واتس|whatsapp/i.test(cmd) ? 'whatsapp' : 'facebook' },
      triggeredBy: 'owner',
    });
    return {
      matchedIntentAr: isVideo ? 'كتابة سكريبت فيديو قصير (Reels/TikTok)' : 'كتابة منشور فيرال بالمصري',
      routedAgentId: 'social',
      executedKind: 'skill',
      skillId,
      headlineAr: res.log.output.headlineAr,
      summaryAr: res.log.output.summaryAr,
      log: res.log,
      state: res.state,
    };
  }

  // 6. SEO / GEO / Search Console / Google / AI Trust
  if (/سيو|seo|geo|جوجل|بحث|أرشفة|ارشفة|ثقة|schema|llms/i.test(cmd)) {
    const isGeo = /geo|ثقة|llms|ذكاء|غير موثوق/i.test(cmd);
    const skillId = isGeo
      ? 'geo_ai_perception_optimizer'
      : 'google_search_console_and_indexing_auditor';
    const res = OperationsOrchestrator.executeSkill(state, live, {
      agentId: 'seo_geo',
      skillId,
      triggeredBy: 'owner',
    });
    return {
      matchedIntentAr: isGeo ? 'تعزيز ثقة محركات الذكاء الاصطناعي (GEO)' : 'فحص أرشفة Search Console',
      routedAgentId: 'seo_geo',
      executedKind: 'skill',
      skillId,
      headlineAr: res.log.output.headlineAr,
      summaryAr: res.log.output.summaryAr,
      log: res.log,
      state: res.state,
    };
  }

  // 7. Fraud / Security / QA
  if (/احتيال|نصب|مكرر|أمان|امان|حماية|جودة|qa|fraud|security/i.test(cmd)) {
    const skillId = /احتيال|نصب|مكرر|إيصال|ايصال|fraud/i.test(cmd)
      ? 'payment_fraud_and_fake_receipt_checker'
      : 'security_and_rules_auditor';
    const res = OperationsOrchestrator.executeSkill(state, live, {
      agentId: 'qa_security',
      skillId,
      triggeredBy: 'owner',
    });
    return {
      matchedIntentAr: `فحص أمني ورقابي عبر ${WORKFORCE_AGENT_PROFILES.qa_security.shortTitleAr}`,
      routedAgentId: 'qa_security',
      executedKind: 'skill',
      skillId,
      headlineAr: res.log.output.headlineAr,
      summaryAr: res.log.output.summaryAr,
      log: res.log,
      state: res.state,
    };
  }

  // 8. Best Buying Source / Cashflow / Daily Profit
  if (/شراء|مورد|أرخص|ارخص|سيولة|ملخص\s*مالي|مبيعات|كسبنا|مكسب|buy|cashflow/i.test(cmd)) {
    const skillId = /شراء|مورد|أرخص|ارخص|buy/i.test(cmd)
      ? 'daily_best_buy_source_advisor'
      : 'rapid_daily_financial_digest';
    const res = OperationsOrchestrator.executeSkill(state, live, {
      agentId: 'accounts',
      skillId,
      triggeredBy: 'owner',
    });
    return {
      matchedIntentAr: `تحليل مالي وتشغيلي عبر ${WORKFORCE_AGENT_PROFILES.accounts.shortTitleAr}`,
      routedAgentId: 'accounts',
      executedKind: 'skill',
      skillId,
      headlineAr: res.log.output.headlineAr,
      summaryAr: res.log.output.summaryAr,
      log: res.log,
      state: res.state,
    };
  }

  // 9. Pricing / Midasbuy Sync / Margin Guard
  if (/ميداس|midasbuy|أسعار|اسعار|تسعير|منافسين|باقات|combo|باقة/i.test(lower)) {
    const skillId = /combo|باقة\s*مجمع|باقات\s*مجمع|upsell/i.test(lower)
      ? 'bundle_and_upsell_architect'
      : 'render_side_by_side_profit_matrix';
    const res = OperationsOrchestrator.executeSkill(state, live, {
      agentId: 'pricing',
      skillId,
      triggeredBy: 'owner',
    });
    return {
      matchedIntentAr: `تحليل تسعير Midasbuy الحتمي`,
      routedAgentId: 'pricing',
      executedKind: 'skill',
      skillId,
      headlineAr: res.log.output.headlineAr,
      summaryAr: res.log.output.summaryAr,
      log: res.log,
      state: res.state,
    };
  }

  // 10. News / Expansion / Default Executive 60-Second Brief
  if (/أخبار|اخبار|سيزون|تريند|توسع|ألعاب|العاب|news|expansion/i.test(cmd)) {
    const agentId: WorkforceAgentId = /توسع|ألعاب|العاب|expansion/i.test(cmd) ? 'social' : 'news_radar';
    const skillId = agentId === 'social' ? 'macro_expansion_strategist' : 'track_pubg_and_gaming_news';
    const res = OperationsOrchestrator.executeSkill(state, live, {
      agentId,
      skillId,
      triggeredBy: 'owner',
    });
    return {
      matchedIntentAr: `توجيه عبر ${WORKFORCE_AGENT_PROFILES[agentId].shortTitleAr}`,
      routedAgentId: agentId,
      executedKind: 'skill',
      skillId,
      headlineAr: res.log.output.headlineAr,
      summaryAr: res.log.output.summaryAr,
      log: res.log,
      state: res.state,
    };
  }

  const fallback = OperationsOrchestrator.executeSkill(state, live, {
    agentId: 'ceo',
    skillId: 'owner_60sec_executive_brief',
    triggeredBy: 'owner',
  });
  return {
    matchedIntentAr: 'توجيه تنفيذي للمدير العام (ملخص الـ 60 ثانية)',
    routedAgentId: 'ceo',
    executedKind: 'skill',
    skillId: 'owner_60sec_executive_brief',
    headlineAr: fallback.log.output.headlineAr,
    summaryAr: fallback.log.output.summaryAr,
    log: fallback.log,
    state: fallback.state,
  };
}
