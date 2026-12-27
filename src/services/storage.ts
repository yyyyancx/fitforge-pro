import { LOCKED_4ON_1OFF_PLAN } from '../data/activePlan';
import { createSeedAppState } from '../data/nutrition';
import {
  applyTrainingPlanReset,
  migrateFromV2ToV3,
  migrateFromV3ToV4,
  validateAppStateV3,
  validateAppStateV4,
  validateTrainingPlanSafety,
} from '../engine/algorithms';
import type {
  ActiveSession,
  ActiveTrainingPlan,
  AppStateV4,
  ExportEnvelopeV4,
} from '../types/schema';

export const STORAGE_STATE_KEY = 'fitforge_state_v4';
export const LEGACY_STORAGE_STATE_KEY_V3 = 'fitforge_state_v3';
export const ACTIVE_SESSION_KEY = 'fitforge_active_session_v3';
const IDB_NAME = 'fitforge_pro_v3_db';
const IDB_STORE = 'kv_store';

function openIdb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbSet(key: string, value: unknown): Promise<void> {
  const db = await openIdb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function idbGet<T>(key: string): Promise<T | null> {
  const db = await openIdb();
  if (!db) return null;
  return new Promise<T | null>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbDelete(key: string): Promise<void> {
  const db = await openIdb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

/**
 * 双层持久化写入（localStorage + IndexedDB，schemaVersion: 4）
 */
export async function saveAppState(state: AppStateV4): Promise<void> {
  try {
    localStorage.setItem(STORAGE_STATE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota/private-mode storage failure
  }
  await idbSet(STORAGE_STATE_KEY, state);
  if (state.activeSession) {
    await saveActiveSessionSnapshot(state.activeSession);
  }
}

export async function saveActiveSessionSnapshot(session: ActiveSession | null): Promise<void> {
  if (!session) {
    try {
      localStorage.removeItem(ACTIVE_SESSION_KEY);
    } catch {
      // ignore
    }
    await idbDelete(ACTIVE_SESSION_KEY);
    return;
  }
  try {
    localStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(session));
  } catch {
    // ignore
  }
  await idbSet(ACTIVE_SESSION_KEY, session);
}

export async function loadActiveSessionSnapshot(): Promise<ActiveSession | null> {
  try {
    const raw = localStorage.getItem(ACTIVE_SESSION_KEY);
    if (raw) {
      return JSON.parse(raw) as ActiveSession;
    }
  } catch {
    // fallback to IDB
  }
  return idbGet<ActiveSession>(ACTIVE_SESSION_KEY);
}

function upgradeRawRecordToV4(parsed: Record<string, unknown> | null): AppStateV4 | null {
  if (!parsed) return null;
  if (parsed.schemaVersion === 4 && validateAppStateV4(parsed).valid) {
    return parsed as unknown as AppStateV4;
  }
  if (parsed.schemaVersion === 3 && validateAppStateV3(parsed).valid) {
    return migrateFromV3ToV4(parsed);
  }
  if (parsed.schemaVersion === 2) {
    return migrateFromV3ToV4(migrateFromV2ToV3(parsed));
  }
  return null;
}

export async function loadAppState(): Promise<{
  state: AppStateV4;
  recoveredSession: ActiveSession | null;
}> {
  let loaded: AppStateV4 | null = null;
  let migrated = false;

  for (const key of [STORAGE_STATE_KEY, LEGACY_STORAGE_STATE_KEY_V3]) {
    if (loaded) break;
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, unknown>;
        const up = upgradeRawRecordToV4(parsed);
        if (up) {
          loaded = up;
          if (parsed.schemaVersion !== 4) migrated = true;
        }
      }
    } catch {
      // ignore and try next source
    }
  }

  for (const key of [STORAGE_STATE_KEY, LEGACY_STORAGE_STATE_KEY_V3]) {
    if (loaded) break;
    const idbData = await idbGet<Record<string, unknown>>(key);
    const up = upgradeRawRecordToV4(idbData);
    if (up) {
      loaded = up;
      if (idbData?.schemaVersion !== 4) migrated = true;
    }
  }

  if (!loaded) {
    loaded = createSeedAppState();
    await saveAppState(loaded);
  } else {
    if (!loaded.activeTrainingPlan) {
      loaded = applyTrainingPlanReset(loaded, LOCKED_4ON_1OFF_PLAN);
      migrated = true;
    }
    if (migrated) {
      await saveAppState(loaded);
    }
  }

  const snapshot = await loadActiveSessionSnapshot();
  const recoveredSession = snapshot ?? loaded.activeSession ?? null;

  return { state: loaded, recoveredSession };
}

/**
 * Pure JS SHA-256 fallback when crypto.subtle is unavailable (e.g. non-secure context)
 */
function sha256Fallback(str: string): string {
  const bytes = new TextEncoder().encode(str);
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  const H = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ];
  const bitLen = bytes.length * 8;
  const padLen = ((bytes.length + 9 + 63) >> 6) << 6;
  const padded = new Uint8Array(padLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(padLen - 4, bitLen >>> 0, false);
  view.setUint32(padLen - 8, Math.floor(bitLen / 0x100000000), false);

  const W = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < padLen; offset += 64) {
    for (let i = 0; i < 16; i++) W[i] = view.getUint32(offset + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3);
      const s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + W[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }
    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }
  return H.map((v) => v.toString(16).padStart(8, '0')).join('');
}

export async function sha256Hex(text: string): Promise<string> {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const buf = new TextEncoder().encode(text);
      const hash = await crypto.subtle.digest('SHA-256', buf);
      return Array.from(new Uint8Array(hash))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // fallback below
  }
  return sha256Fallback(text);
}

export async function buildExportJson(state: AppStateV4): Promise<string> {
  const payloadStr = JSON.stringify(state);
  const sha256 = await sha256Hex(payloadStr);
  const envelope: ExportEnvelopeV4 = {
    schemaVersion: 4,
    exportedAt: new Date().toISOString(),
    sha256,
    payload: state,
  };
  return JSON.stringify(envelope, null, 2);
}

export function buildWorkoutsCsv(state: AppStateV4): string {
  const header = 'date,dayType,readiness,exerciseId,setNumber,type,weightKg,addedLoadKg,reps,rir,completed';
  const rows: string[] = [header];
  for (const w of state.workouts) {
    for (const ex of w.exerciseLogs) {
      for (const s of ex.sets) {
        rows.push(
          [
            w.date,
            w.dayType,
            w.readinessStatus,
            ex.exerciseId,
            s.setNumber,
            s.type,
            s.weightKg,
            s.addedLoadKg ?? '',
            s.reps,
            s.rir,
            s.completed,
          ].join(',')
        );
      }
    }
  }
  return '\uFEFF' + rows.join('\n');
}

export function buildNutritionCsv(state: AppStateV4): string {
  const header =
    'date,isTrainingDay,dayMode,proteinG,caloriesKcal,leafyGreensG,fishServing,calciumSeparated,vitCWithBeef,iodineSource,sodiumControlled,steps,sleepHours';
  const rows: string[] = [header];
  for (const n of state.nutritionLogs) {
    rows.push(
      [
        n.date,
        n.isTrainingDay,
        n.dayMode ?? 'quick_warm',
        n.proteinG,
        n.caloriesKcal,
        n.leafyGreensG,
        n.fishServing,
        n.calciumSeparated,
        n.vitCWithBeef,
        n.iodineSource,
        n.sodiumControlled,
        n.steps,
        n.sleepHours,
      ].join(',')
    );
  }
  return '\uFEFF' + rows.join('\n');
}

export interface ImportDiffPreview {
  valid: boolean;
  errors: string[];
  migratedFromLegacy: boolean;
  checksumVerified: boolean | null;
  candidateState?: AppStateV4;
  summary?: {
    workoutsCount: number;
    workoutsDelta: number;
    nutritionCount: number;
    nutritionDelta: number;
    metricsCount: number;
    metricsDelta: number;
  };
}

export async function parseAndDiffImport(
  rawJson: string,
  currentState: AppStateV4
): Promise<ImportDiffPreview> {
  try {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    let payload: Record<string, unknown> = parsed;
    let checksumVerified: boolean | null = null;

    if (parsed.payload && typeof parsed.payload === 'object') {
      payload = parsed.payload as Record<string, unknown>;
      if (typeof parsed.sha256 === 'string') {
        const expected = await sha256Hex(JSON.stringify(payload));
        checksumVerified = expected === parsed.sha256;
        if (!checksumVerified) {
          return {
            valid: false,
            errors: ['SHA-256 校验和不匹配，备份文件可能已被篡改或损坏'],
            migratedFromLegacy: false,
            checksumVerified: false,
          };
        }
      }
    }

    if (payload.payloadType === 'active_training_plan_reset') {
      const planCandidate = payload as unknown as ActiveTrainingPlan;
      const safety = validateTrainingPlanSafety(planCandidate);
      if (!safety.valid) {
        return {
          valid: false,
          errors: safety.errors,
          migratedFromLegacy: false,
          checksumVerified,
        };
      }
      const candidate = applyTrainingPlanReset(currentState, planCandidate);
      return {
        valid: true,
        errors: [],
        migratedFromLegacy: false,
        checksumVerified,
        candidateState: candidate,
        summary: {
          workoutsCount: candidate.workouts.length,
          workoutsDelta: 0,
          nutritionCount: candidate.nutritionLogs.length,
          nutritionDelta: 0,
          metricsCount: candidate.bodyMetrics.length,
          metricsDelta: 0,
        },
      };
    }

    let migratedFromLegacy = false;
    let candidate: AppStateV4;
    if (payload.schemaVersion === 2) {
      candidate = migrateFromV3ToV4(migrateFromV2ToV3(payload));
      migratedFromLegacy = true;
    } else if (payload.schemaVersion === 3) {
      const checkV3 = validateAppStateV3(payload);
      if (!checkV3.valid) {
        return {
          valid: false,
          errors: checkV3.errors,
          migratedFromLegacy: false,
          checksumVerified,
        };
      }
      candidate = migrateFromV3ToV4(payload);
      migratedFromLegacy = true;
    } else {
      const checkV4 = validateAppStateV4(payload);
      if (!checkV4.valid) {
        return {
          valid: false,
          errors: checkV4.errors,
          migratedFromLegacy: false,
          checksumVerified,
        };
      }
      candidate = payload as unknown as AppStateV4;
    }

    return {
      valid: true,
      errors: [],
      migratedFromLegacy,
      checksumVerified,
      candidateState: candidate,
      summary: {
        workoutsCount: candidate.workouts.length,
        workoutsDelta: candidate.workouts.length - currentState.workouts.length,
        nutritionCount: candidate.nutritionLogs.length,
        nutritionDelta: candidate.nutritionLogs.length - currentState.nutritionLogs.length,
        metricsCount: candidate.bodyMetrics.length,
        metricsDelta: candidate.bodyMetrics.length - currentState.bodyMetrics.length,
      },
    };
  } catch (err) {
    return {
      valid: false,
      errors: [`JSON 解析失败: ${err instanceof Error ? err.message : String(err)}`],
      migratedFromLegacy: false,
      checksumVerified: null,
    };
  }
}
