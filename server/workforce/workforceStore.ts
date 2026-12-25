import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  createDefaultLiveStoreContext,
  createInitialWorkspaceState,
  type LiveStoreContextSnapshot,
  type SharedWorkspaceState,
} from '../../shared/workforce/index.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data');
const WORKFORCE_FILE = path.join(DATA_DIR, 'workforce.json');

let cachedState: SharedWorkspaceState | null = null;

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadWorkforceState(live?: LiveStoreContextSnapshot): SharedWorkspaceState {
  if (cachedState) return cachedState;

  try {
    if (fs.existsSync(WORKFORCE_FILE)) {
      const raw = fs.readFileSync(WORKFORCE_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<SharedWorkspaceState>;
      if (
        parsed &&
        typeof parsed === 'object' &&
        Array.isArray(parsed.tasks) &&
        Array.isArray(parsed.handoffs) &&
        parsed.pricingConfig &&
        parsed.ownerContext
      ) {
        const base = createInitialWorkspaceState(live ?? createDefaultLiveStoreContext());
        cachedState = {
          ...base,
          ...parsed,
          pricingConfig: { ...base.pricingConfig, ...parsed.pricingConfig },
          ownerContext: { ...base.ownerContext, ...parsed.ownerContext },
          heartbeat: { ...base.heartbeat, ...(parsed.heartbeat ?? {}) },
          tasks: parsed.tasks.length >= 15 ? parsed.tasks : base.tasks,
          handoffs: parsed.handoffs,
          marketIntel: Array.isArray(parsed.marketIntel) ? parsed.marketIntel : base.marketIntel,
          executionLogs: Array.isArray(parsed.executionLogs) ? parsed.executionLogs : [],
          events: Array.isArray(parsed.events) ? parsed.events : base.events,
          pendingApprovals: Array.isArray(parsed.pendingApprovals) ? parsed.pendingApprovals : [],
          spawnedSquads: Array.isArray(parsed.spawnedSquads) ? parsed.spawnedSquads : [],
        };
        return cachedState;
      }
    }
  } catch {
    // Fall through to clean initial seed if JSON is missing or corrupted
  }

  cachedState = createInitialWorkspaceState(live ?? createDefaultLiveStoreContext());
  saveWorkforceState(cachedState);
  return cachedState;
}

export function saveWorkforceState(state: SharedWorkspaceState): SharedWorkspaceState {
  cachedState = state;
  try {
    ensureDataDir();
    const tmpFile = `${WORKFORCE_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf-8');
    fs.renameSync(tmpFile, WORKFORCE_FILE);
  } catch {
    // Keep in-memory state intact even on read-only filesystems
  }
  return state;
}
