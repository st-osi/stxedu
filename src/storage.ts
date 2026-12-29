import type { PersistedState, SessionRecord } from './types';
import { createInitialState } from './progress';

const DB_NAME = 'stxedu-db';
const DB_VERSION = 1;
const STORE_NAME = 'kv';
const ROOT_KEY = 'root-state-v1';
const LS_KEY = 'stxedu-state-v1';

export type StorageBackend = 'indexeddb' | 'localstorage';

let idbAvailable = true;
let currentBackend: StorageBackend = 'indexeddb';

export function getStorageBackend(): StorageBackend {
  return currentBackend;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
    req.onblocked = () => reject(new Error('IndexedDB blocked'));
  });
}

async function idbGet(): Promise<PersistedState | null> {
  const db = await openDb();
  try {
    return await new Promise<PersistedState | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(ROOT_KEY);
      req.onsuccess = () => resolve((req.result?.value as PersistedState | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}

async function idbPut(state: PersistedState): Promise<void> {
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      // Structured clone (plain JSON-safe data)
      const copy = JSON.parse(JSON.stringify(state)) as PersistedState;
      store.put({ key: ROOT_KEY, value: copy });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Write failed'));
      tx.onabort = () => reject(tx.error ?? new Error('Write aborted'));
    });
  } finally {
    db.close();
  }
}

function lsGet(): PersistedState | null {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? (JSON.parse(raw) as PersistedState) : null;
  } catch {
    return null;
  }
}

function lsPut(state: PersistedState): void {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(state));
  } catch {
    // Quota or private mode — IndexedDB copy remains primary.
  }
}

function sanitizeState(raw: Partial<PersistedState> | null | undefined): PersistedState {
  const base = createInitialState();
  if (!raw || typeof raw !== 'object') return base;
  const learners = Array.isArray(raw.learners)
    ? raw.learners.filter((l) => l && typeof l.id === 'string' && typeof l.name === 'string')
    : [];
  return {
    version: 1,
    learners: learners.map((l) => ({
      ...l,
      grade: l.grade === 2 ? 2 : 1,
      dailyGoalMinutes: typeof l.dailyGoalMinutes === 'number' ? l.dailyGoalMinutes : 10,
    })),
    activeLearnerId:
      raw.activeLearnerId && learners.some((l) => l.id === raw.activeLearnerId)
        ? raw.activeLearnerId
        : learners[0]?.id ?? null,
    progressByLearner: raw.progressByLearner && typeof raw.progressByLearner === 'object' ? raw.progressByLearner : {},
    factsByLearner: raw.factsByLearner && typeof raw.factsByLearner === 'object' ? raw.factsByLearner : {},
    sessions: Array.isArray(raw.sessions) ? raw.sessions : [],
    preferences: {
      sound: raw.preferences?.sound ?? base.preferences.sound,
      fluencySeconds: raw.preferences?.fluencySeconds ?? base.preferences.fluencySeconds,
      sessionSeconds: raw.preferences?.sessionSeconds ?? base.preferences.sessionSeconds,
    },
  };
}

function capSessions(state: PersistedState): PersistedState {
  // Keep newest 160 sessions per learner so long-term local storage stays tiny.
  const byLearner = new Map<string, SessionRecord[]>();
  for (const s of state.sessions) {
    const list = byLearner.get(s.learnerId) ?? [];
    list.push(s);
    byLearner.set(s.learnerId, list);
  }
  const kept: SessionRecord[] = [];
  for (const list of byLearner.values()) {
    list.sort((a, b) => b.endedAt - a.endedAt);
    kept.push(...list.slice(0, 160));
  }
  kept.sort((a, b) => a.endedAt - b.endedAt);
  return { ...state, sessions: kept };
}

export async function loadPersistedState(): Promise<PersistedState> {
  let loaded: PersistedState | null = null;
  if (idbAvailable) {
    try {
      loaded = await idbGet();
      currentBackend = 'indexeddb';
    } catch {
      idbAvailable = false;
      currentBackend = 'localstorage';
    }
  }
  const fallback = lsGet();
  if (loaded) {
    const clean = sanitizeState(loaded);
    // If localStorage happens to contain a newer snapshot (e.g. after an abrupt close), prefer newer max endedAt.
    const idbLatest = clean.sessions.reduce((m, s) => Math.max(m, s.endedAt), 0);
    const lsLatest = (fallback?.sessions ?? []).reduce((m, s) => Math.max(m, s.endedAt), 0);
    if (fallback && lsLatest > idbLatest) {
      currentBackend = idbAvailable ? 'indexeddb' : 'localstorage';
      return sanitizeState(capSessions(fallback));
    }
    return clean;
  }
  if (fallback) {
    currentBackend = idbAvailable ? 'indexeddb' : 'localstorage';
    return sanitizeState(fallback);
  }
  return createInitialState();
}

export async function savePersistedState(state: PersistedState): Promise<void> {
  const capped = capSessions(state);
  // Always keep localStorage snapshot for synchronous pagehide flush + redundancy.
  lsPut(capped);
  if (idbAvailable) {
    try {
      await idbPut(capped);
      currentBackend = 'indexeddb';
    } catch {
      idbAvailable = false;
      currentBackend = 'localstorage';
    }
  } else {
    currentBackend = 'localstorage';
  }
}

export function saveSyncToLocalStorage(state: PersistedState): void {
  lsPut(capSessions(state));
}

export async function clearPersistedState(): Promise<void> {
  try {
    localStorage.removeItem(LS_KEY);
  } catch {
    // ignore
  }
  if (!idbAvailable) return;
  try {
    const db = await openDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(ROOT_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    db.close();
  } catch {
    // ignore
  }
}

export function exportJson(state: PersistedState): string {
  return JSON.stringify({ app: 'stxedu', exportedAt: new Date().toISOString(), data: state }, null, 2);
}

export function parseImportedJson(text: string): PersistedState {
  const parsed = JSON.parse(text) as { app?: string; data?: PersistedState } | PersistedState;
  const candidate = (parsed as { data?: PersistedState }).data ?? (parsed as PersistedState);
  if (!candidate || !Array.isArray(candidate.learners)) {
    throw new Error('That file does not look like an stxedu backup.');
  }
  return sanitizeState(candidate);
}
