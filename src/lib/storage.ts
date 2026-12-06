export type PredictionRecord = {
  id: string;
  symbol: string;
  name: string;
  direction: 'up' | 'down';
  horizon: 7 | 30;
  prob: number;
  priceAtSave: number;
  currency: string;
  createdAt: number;
  dueAt: number;
  checkedAt?: number;
  priceAtCheck?: number;
  result?: 'hit' | 'miss';
};

export type Settings = {
  lastSymbol: string;
  lastHorizon: 'short' | 'mid';
  lastPeriod: Period;
};

export type Period = '1d' | '1w' | '1m' | '3m' | '1y';

export type Store = {
  version: 1;
  records: PredictionRecord[];
  settings: Settings;
};

const KEY = 'pulse:v1';
// 이전 이름(시그널픽) 시절에 저장된 예측 기록을 그대로 이어 쓰기 위한 키
const LEGACY_KEYS = ['signalpick:v1'];

const DEFAULT: Store = {
  version: 1,
  records: [],
  settings: { lastSymbol: '005930.KS', lastHorizon: 'short', lastPeriod: '1m' },
};

function emptyStore(): Store {
  return { ...DEFAULT, records: [], settings: { ...DEFAULT.settings } };
}

function parseStore(raw: string | null): Store | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Store;
    if (!parsed || parsed.version !== 1) return null;
    return {
      version: 1,
      records: Array.isArray(parsed.records) ? parsed.records : [],
      settings: { ...DEFAULT.settings, ...(parsed.settings || {}) },
    };
  } catch {
    return null;
  }
}

export function loadStore(): Store {
  try {
    const current = parseStore(localStorage.getItem(KEY));
    if (current) return current;

    for (const legacyKey of LEGACY_KEYS) {
      const legacy = parseStore(localStorage.getItem(legacyKey));
      if (legacy) {
        // 새 키로 복사해 두고, 기존 키는 지우지 않고 백업으로 남긴다.
        saveStore(legacy);
        return legacy;
      }
    }

    return emptyStore();
  } catch {
    return emptyStore();
  }
}

export function saveStore(store: Store) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...store, version: 1 }));
    return true;
  } catch {
    return false;
  }
}

export function addRecord(store: Store, rec: PredictionRecord): Store {
  const next = { ...store, records: [rec, ...store.records].slice(0, 200) };
  saveStore(next);
  return next;
}

export function removeRecord(store: Store, id: string): Store {
  const next = { ...store, records: store.records.filter((r) => r.id !== id) };
  saveStore(next);
  return next;
}

export function updateRecord(store: Store, id: string, patch: Partial<PredictionRecord>): Store {
  const next = {
    ...store,
    records: store.records.map((r) => (r.id === id ? { ...r, ...patch } : r)),
  };
  saveStore(next);
  return next;
}

export function updateSettings(store: Store, patch: Partial<Settings>): Store {
  const next = { ...store, settings: { ...store.settings, ...patch } };
  saveStore(next);
  return next;
}

export function score(records: PredictionRecord[]) {
  const judged = records.filter((r) => r.result);
  const hits = judged.filter((r) => r.result === 'hit').length;
  return { judged: judged.length, hits, rate: judged.length ? Math.round((hits / judged.length) * 100) : null };
}
