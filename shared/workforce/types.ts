/**
 * Red Power Autonomous Multi-Agent Workforce OS — Core Schemas & Contracts.
 * Shared single source of truth across Express backend (`server.ts`, `server/lookupServer.ts`)
 * and React frontend War Room UI.
 */

export type WorkforceAgentId =
  | 'ceo'
  | 'orchestrator'
  | 'pricing'
  | 'news_radar'
  | 'graphic'
  | 'social'
  | 'accounts'
  | 'seo_geo'
  | 'qa_security';

export type AutonomyTier = 'tier_1_auto' | 'tier_2_approval' | 'tier_3_escalation';

export type TaskPriority = 'critical' | 'high' | 'medium' | 'low';
export type TaskStatus = 'pending' | 'in_progress' | 'awaiting_approval' | 'completed' | 'blocked';

export type PricingStrategyMode = 'acquisition' | 'balanced' | 'max_profit';

export type HeartbeatPhase =
  | 'morning_standup'
  | 'midday_pulse'
  | 'egypt_peak_evening'
  | 'nightly_wrapup';

export type WorkflowChainId =
  | 'midasbuy_promo_to_campaign'
  | 'delayed_order_rescue'
  | 'autonomous_daily_growth_sprint';

export type SkillParamType = 'text' | 'number' | 'select' | 'boolean';

export interface SkillParamSchema {
  key: string;
  labelAr: string;
  type: SkillParamType;
  placeholderAr?: string;
  defaultValue?: string | number | boolean;
  options?: ReadonlyArray<{ value: string; labelAr: string }>;
}

export interface AgentSkillDefinition {
  id: string;
  agentId: WorkforceAgentId;
  nameAr: string;
  categoryAr: string;
  descriptionAr: string;
  autonomyTier: AutonomyTier;
  defaultHandoffTarget?: WorkforceAgentId;
  params: readonly SkillParamSchema[];
}

export interface AgentProfile {
  id: WorkforceAgentId;
  roleTitleAr: string;
  shortTitleAr: string;
  departmentAr: string;
  missionAr: string;
  status: 'active' | 'working' | 'alert';
  autonomyNoteAr: string;
  skills: readonly AgentSkillDefinition[];
  completedTasksCount: number;
  qualityScore: number;
}

export interface WorkforceTask {
  id: string;
  title: string;
  description: string;
  assignedAgent: WorkforceAgentId;
  createdBy: WorkforceAgentId | 'owner';
  priority: TaskPriority;
  status: TaskStatus;
  dependencies: string[];
  expectedKPI: string;
  categoryAr: string;
  skillId?: string;
  outputPayload?: Record<string, unknown> | null;
  handoffTarget?: WorkforceAgentId;
  dueTime: string;
  createdAt: string;
  updatedAt: string;
}

export interface AgentHandoff {
  id: string;
  chainId?: WorkflowChainId;
  fromAgent: WorkforceAgentId;
  toAgent: WorkforceAgentId;
  subjectAr: string;
  summaryAr: string;
  priority: TaskPriority;
  status: 'pending' | 'accepted' | 'completed';
  payload: Record<string, unknown>;
  createdAt: string;
  completedAt?: string;
}

export interface MarketIntelItem {
  id: string;
  sourceAr: string;
  category: 'midasbuy' | 'pubg_news' | 'competitor' | 'owner_update' | 'seasonal';
  titleAr: string;
  detailAr: string;
  urgencyScore: number; // 1-10
  url?: string;
  detectedAt: string;
}

export interface OwnerActivityContext {
  currentFocusAr: string;
  recentActionAr: string;
  activeGoalAr: string;
  updatedAt: string;
}

export interface SkillActionButton {
  id: string;
  labelAr: string;
  kind: 'apply_price' | 'apply_all_prices' | 'apply_banner' | 'handoff' | 'open_whatsapp' | 'copy_text' | 'approve';
  targetAgent?: WorkforceAgentId;
  payload?: Record<string, unknown>;
}

export interface SkillExecutionOutput {
  headlineAr: string;
  summaryAr: string;
  metrics?: Array<{ labelAr: string; valueAr: string; tone?: 'neutral' | 'positive' | 'warn' | 'critical' }>;
  sections?: Array<{
    titleAr: string;
    bodyAr?: string;
    bulletsAr?: string[];
    codeOrPromptAr?: string;
    colorSwatches?: string[];
  }>;
  structuredData?: Record<string, unknown>;
  actions?: SkillActionButton[];
}

export interface SkillExecutionLog {
  id: string;
  agentId: WorkforceAgentId;
  skillId: string;
  skillNameAr: string;
  autonomyTier: AutonomyTier;
  status: 'success' | 'needs_approval' | 'escalated' | 'error';
  qaVerified: boolean;
  qaNoteAr: string;
  latencyMs: number;
  triggeredBy: 'owner' | 'ceo' | 'orchestrator' | 'heartbeat' | 'chain';
  inputParams: Record<string, unknown>;
  output: SkillExecutionOutput;
  approvalState: 'auto_approved' | 'pending_owner' | 'approved' | 'rejected';
  executedAt: string;
}

export interface AgentEvent {
  id: string;
  type:
    | 'MIDASBUY_PRICE_SYNCED'
    | 'MIDASBUY_DISCOUNT_DETECTED'
    | 'MARGIN_ANOMALY_ALERT'
    | 'BREAKING_NEWS_DETECTED'
    | 'DAILY_STANDUP_GENERATED'
    | 'HANDOFF_DISPATCHED'
    | 'HANDOFF_COMPLETED'
    | 'SKILL_EXECUTED'
    | 'SLA_DELAY_DETECTED'
    | 'OWNER_CONTEXT_UPDATED'
    | 'OWNER_APPROVAL_DECISION'
    | 'QA_AUDIT_COMPLETED';
  sourceAgent: WorkforceAgentId | 'owner' | 'system';
  targetAgent?: WorkforceAgentId;
  severity: 'info' | 'success' | 'warn' | 'critical';
  messageAr: string;
  payload?: Record<string, unknown>;
  timestamp: string;
}

export interface PricingEngineTierInput {
  packageId: string;
  ucAmount: number;
  bonusUc: number;
  labelAr: string;
  midasbuyBasePriceEgp: number;
  midasbuyDiscountedCostEgp: number;
  midasbuyDiscountPct: number;
  currentStorePriceEgp: number;
  cheapestCompetitorPriceEgp: number;
  cheapestCompetitorNameAr: string;
  competitorP25Egp: number;
  competitorMedianEgp: number;
  egyptDirectAvgEgp: number;
  competitorCount: number;
  isHeroSeller?: boolean;
}

export interface PricingEngineConfig {
  mode: PricingStrategyMode;
  cardFxFeePct: number; // Hidden card/FX fee shield on Midasbuy purchase (e.g. 0-3%)
  walletCashoutFeePct: number; // Vodafone/Orange/Etisalat Cash fee (e.g. 1%)
  couponBufferEgp: number; // Coupon reserve per order
  minHealthyMarginPct: number; // Alert threshold
}

export interface SideBySidePricingRow {
  packageId: string;
  ucAmount: number;
  bonusUc: number;
  totalUc: number;
  labelAr: string;
  isHeroSeller: boolean;
  midasbuyBasePriceEgp: number;
  midasbuyDiscountedCostEgp: number;
  midasbuyDiscountPct: number;
  effectiveLandedCostEgp: number; // Discounted cost + cardFxFee
  currentStorePriceEgp: number;
  netProfitInstapayEgp: number;
  netProfitWalletEgp: number;
  netMarginPct: number;
  customerSavingsVsBaseEgp: number;
  customerSavingsVsEgyptAvgEgp: number;
  customerSavingsPct: number;
  cheapestCompetitorPriceEgp: number;
  cheapestCompetitorNameAr: string;
  competitorP25Egp: number;
  competitorMedianEgp: number;
  egyptDirectAvgEgp: number;
  competitorCount: number;
  recommendedSellingPriceEgp: number;
  recommendedNetProfitEgp: number;
  recommendedMarginPct: number;
  strategyBadgeAr: string;
  strategyTone: 'acquisition' | 'balanced' | 'max_profit' | 'loss_alert';
  pitchRecommendationAr: string;
  isLossAlert: boolean;
}

export interface PendingApprovalItem {
  id: string;
  agentId: WorkforceAgentId;
  skillId: string;
  titleAr: string;
  detailAr: string;
  autonomyTier: AutonomyTier;
  actionKind: SkillActionButton['kind'];
  payload: Record<string, unknown>;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  resolvedAt?: string;
}

export interface HeartbeatStatus {
  autoEnabled: boolean;
  lastRunAt: string | null;
  lastPhase: HeartbeatPhase | null;
  nextSuggestedPhase: HeartbeatPhase;
  dailyTasksGeneratedCount: number;
  standupRunsToday: number;
}

export interface RuntimeOrderSnapshot {
  orderNumber: string;
  customerName?: string;
  customerPhone?: string;
  createdAtIso: string;
  updatedAtIso?: string;
  gameTitleAr: string;
  playerId: string;
  playerName: string;
  packageId?: string;
  totalUc: number;
  totalEgp: number;
  itemsSummaryAr: string;
  paymentMethod: 'instapay' | 'ewallet';
  walletProvider: string;
  senderAccount: string;
  transferRef: string;
  status: 'pending_review' | 'processing' | 'completed' | 'rejected';
}

export interface LiveStoreContextSnapshot {
  orders: readonly RuntimeOrderSnapshot[];
  couponsCount: number;
  reviewsCount: number;
  avgReviewRating: number;
  whatsappNumber: string;
  instapayAccount: string;
  ewalletNumber: string;
  storePricesByPack: Record<string, number>;
  midasbuyTiers: readonly PricingEngineTierInput[];
  marketUpdatedAt: string;
  competitorsCount: number;
}

export interface SharedWorkspaceState {
  version: number;
  updatedAt: string;
  pricingConfig: PricingEngineConfig;
  ownerContext: OwnerActivityContext;
  heartbeat: HeartbeatStatus;
  tasks: WorkforceTask[];
  handoffs: AgentHandoff[];
  marketIntel: MarketIntelItem[];
  executionLogs: SkillExecutionLog[];
  events: AgentEvent[];
  pendingApprovals: PendingApprovalItem[];
  autoApproveRoutineReassurance: boolean;
  spawnedSquads: Array<{
    id: string;
    nameAr: string;
    goalAr: string;
    members: WorkforceAgentId[];
    createdAt: string;
    active: boolean;
  }>;
}
