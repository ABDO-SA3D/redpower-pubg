import {
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { SharedWorkspaceState } from '../../shared/workforce/index';

const WORKFORCE_DOC_REF = () => doc(db, 'workforce', 'shared_brain');
const MAX_STATE_JSON_LEN = 650_000;

function trimStateForCloud(state: SharedWorkspaceState): SharedWorkspaceState {
  return {
    ...state,
    tasks: state.tasks.slice(0, 40),
    handoffs: state.handoffs.slice(0, 50),
    marketIntel: state.marketIntel.slice(0, 30),
    executionLogs: state.executionLogs.slice(0, 45),
    events: state.events.slice(0, 60),
    pendingApprovals: state.pendingApprovals.slice(0, 30),
    spawnedSquads: state.spawnedSquads.slice(0, 12),
  };
}

export function subscribeWorkforceCloudState(
  onUpdate: (state: SharedWorkspaceState) => void,
  onStatus?: (connected: boolean) => void,
): Unsubscribe {
  try {
    return onSnapshot(
      WORKFORCE_DOC_REF(),
      (snap) => {
        onStatus?.(true);
        if (!snap.exists()) return;
        const data = snap.data() as { stateJson?: unknown };
        if (typeof data.stateJson !== 'string' || !data.stateJson.trim()) return;
        try {
          const parsed = JSON.parse(data.stateJson) as Partial<SharedWorkspaceState>;
          if (
            parsed &&
            Array.isArray(parsed.tasks) &&
            parsed.tasks.length >= 15 &&
            parsed.pricingConfig &&
            parsed.ownerContext
          ) {
            onUpdate(parsed as SharedWorkspaceState);
          }
        } catch {
          // Ignore malformed cloud JSON safely
        }
      },
      () => {
        // Permission denied (e.g. rules not yet deployed or not admin) -> degrade silently
        onStatus?.(false);
      },
    );
  } catch {
    onStatus?.(false);
    return () => {};
  }
}

export async function saveWorkforceCloudState(
  state: SharedWorkspaceState,
  updatedBy = 'admin',
): Promise<boolean> {
  try {
    const trimmed = trimStateForCloud(state);
    let serialized = JSON.stringify(trimmed);
    if (serialized.length > MAX_STATE_JSON_LEN) {
      serialized = JSON.stringify({
        ...trimmed,
        executionLogs: trimmed.executionLogs.slice(0, 15),
        events: trimmed.events.slice(0, 25),
      });
    }
    if (serialized.length > MAX_STATE_JSON_LEN) return false;

    await setDoc(
      WORKFORCE_DOC_REF(),
      {
        version: Math.max(1, Math.min(100, Math.round(trimmed.version || 2))),
        stateJson: serialized,
        updatedBy: updatedBy.slice(0, 120),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
    return true;
  } catch {
    return false;
  }
}

export interface CloudHeartbeatTelemetry {
  generatedAt: string;
  cairoTimeLabel: string;
  phase: 'morning_standup' | 'midday_pulse' | 'egypt_peak_evening' | 'nightly_wrapup';
  midasbuyLiveReachable: boolean;
  detectedDiscountPct: number;
  lossAlertsCount: number;
  price60Egp: number;
  price660Egp: number;
  summaryAr: string;
  topPrioritiesAr: string[];
}

export async function fetchLatestCloudHeartbeatTelemetry(): Promise<CloudHeartbeatTelemetry | null> {
  try {
    const res = await fetch('/workforce-heartbeat.json', {
      cache: 'no-store',
      signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(4000) : undefined,
    });
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') ?? '';
    if (!ct.includes('json')) return null;
    const data = (await res.json()) as Partial<CloudHeartbeatTelemetry>;
    if (!data || typeof data.generatedAt !== 'string' || typeof data.summaryAr !== 'string') {
      return null;
    }
    return data as CloudHeartbeatTelemetry;
  } catch {
    return null;
  }
}
