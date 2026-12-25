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
const DEFAULT_DATA_DIR = path.resolve(__dirname, '../data');
const DEFAULT_WORKFORCE_FILE = path.join(DEFAULT_DATA_DIR, 'workforce.json');

let cachedState: SharedWorkspaceState | null = null;
let cachedFilePath: string | null = null;

function resolveWorkforceFilePath(): string {
  const override = (process.env.WORKFORCE_DATA_FILE || '').trim();
  return override ? path.resolve(override) : DEFAULT_WORKFORCE_FILE;
}

function ensureDataDir(filePath: string): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export function resetWorkforceStoreCacheForTest(): void {
  cachedState = null;
  cachedFilePath = null;
}

export function loadWorkforceState(live?: LiveStoreContextSnapshot): SharedWorkspaceState {
  const targetFile = resolveWorkforceFilePath();
  if (cachedState && cachedFilePath === targetFile) return cachedState;

  try {
    if (fs.existsSync(targetFile)) {
      const raw = fs.readFileSync(targetFile, 'utf-8');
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
        cachedFilePath = targetFile;
        return cachedState;
      }
    }
  } catch {
    // Fall through to clean initial seed if JSON is missing or corrupted
  }

  cachedState = createInitialWorkspaceState(live ?? createDefaultLiveStoreContext());
  cachedFilePath = targetFile;
  saveWorkforceState(cachedState);
  return cachedState;
}

export function saveWorkforceState(state: SharedWorkspaceState): SharedWorkspaceState {
  const targetFile = resolveWorkforceFilePath();
  cachedState = state;
  cachedFilePath = targetFile;
  try {
    ensureDataDir(targetFile);
    const tmpFile = `${targetFile}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf-8');
    fs.renameSync(tmpFile, targetFile);
  } catch {
    // Keep in-memory state intact even on read-only filesystems
  }
  return state;
}
