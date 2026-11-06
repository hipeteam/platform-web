const STORAGE_KEY = 'anima_beasts_pick_win_v1';

export interface SpeciesTelemetry {
  speciesId: string;
  picks: number;
  wins: number;
}

interface TelemetryStore {
  bySpecies: Record<string, { picks: number; wins: number }>;
}

function emptyStore(): TelemetryStore {
  return { bySpecies: {} };
}

function readStore(): TelemetryStore {
  try {
    if (typeof localStorage === 'undefined') return emptyStore();
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw) as TelemetryStore;
    if (!parsed?.bySpecies || typeof parsed.bySpecies !== 'object') return emptyStore();
    return parsed;
  } catch {
    return emptyStore();
  }
}

function writeStore(store: TelemetryStore): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore
  }
}

function bump(speciesIds: string[], field: 'picks' | 'wins'): void {
  const store = readStore();
  speciesIds.forEach((speciesId) => {
    if (!speciesId) return;
    const current = store.bySpecies[speciesId] || { picks: 0, wins: 0 };
    current[field] += 1;
    store.bySpecies[speciesId] = current;
  });
  writeStore(store);
}

export function recordTeamPick(speciesIds: string[]): void {
  bump(speciesIds, 'picks');
}

export function recordTeamWin(speciesIds: string[]): void {
  bump(speciesIds, 'wins');
}

export function getTopWinSpecies(limit = 3): SpeciesTelemetry[] {
  return Object.entries(readStore().bySpecies)
    .map(([speciesId, stats]) => ({ speciesId, picks: stats.picks, wins: stats.wins }))
    .sort((a, b) => b.wins - a.wins || b.picks - a.picks)
    .slice(0, limit);
}

export function resetTelemetryForTests(): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
