export interface CloudPlayer {
  id: string;
  username: string;
  email: string;
  display_name: string;
  role?: 'admin' | 'developer' | 'member' | 'owner';
  must_change_password?: boolean;
  starter_claimed?: boolean;
  created_at?: string;
  last_login_at?: string;
}

export interface AuthSaveConflict<TSnapshot = unknown> {
  accountId: string;
  guest: TSnapshot;
  cloud: TSnapshot;
  cloudRevision: number;
}

export type AuthSessionSource = 'login' | 'register' | 'refresh' | 'establish';

export interface AuthSessionReadyContext {
  source?: AuthSessionSource;
}

export interface AuthSessionSyncOutcome {
  syncWarning?: string;
  conflict?: boolean;
}

export type AuthSessionReadyListener = (
  player: CloudPlayer,
  token: string | null,
  context?: AuthSessionReadyContext,
) => void | AuthSessionSyncOutcome | Promise<void | AuthSessionSyncOutcome>;

export type AuthLoggedOutListener = () => void;

export type AuthProfileUpdatedListener = (player: CloudPlayer) => void;

export type AuthSaveConflictListener<TSnapshot = unknown> = (
  conflict: AuthSaveConflict<TSnapshot> | null,
) => void;

const sessionReadyListeners = new Set<AuthSessionReadyListener>();
const loggedOutListeners = new Set<AuthLoggedOutListener>();
const profileUpdatedListeners = new Set<AuthProfileUpdatedListener>();
const saveConflictListeners = new Set<AuthSaveConflictListener<unknown>>();

let latestSaveConflict: AuthSaveConflict<unknown> | null = null;

/** Subscribe to platform authentication readiness events without coupling core auth to feature modules. */
export function onAuthSessionReady(listener: AuthSessionReadyListener): () => void {
  sessionReadyListeners.add(listener);
  return () => {
    sessionReadyListeners.delete(listener);
  };
}

/** Notify feature listeners that an authenticated platform session is ready; listener failures stay isolated. */
export async function emitAuthSessionReady(
  player: CloudPlayer,
  token: string | null = null,
  context?: AuthSessionReadyContext,
): Promise<AuthSessionSyncOutcome> {
  const outcomes = await Promise.allSettled(
    Array.from(sessionReadyListeners).map((listener) =>
      Promise.resolve().then(() => listener(player, token, context)),
    ),
  );

  let syncWarning: string | undefined;
  let conflict = false;
  for (const outcome of outcomes) {
    if (outcome.status === 'fulfilled' && outcome.value) {
      if (!syncWarning && outcome.value.syncWarning) {
        syncWarning = outcome.value.syncWarning;
      }
      if (outcome.value.conflict) {
        conflict = true;
      }
    }
  }

  return {
    ...(syncWarning ? { syncWarning } : {}),
    ...(conflict ? { conflict } : {}),
  };
}

/** Subscribe to platform logout / session revocation events. */
export function onAuthLoggedOut(listener: AuthLoggedOutListener): () => void {
  loggedOutListeners.add(listener);
  return () => {
    loggedOutListeners.delete(listener);
  };
}

/** Notify all listeners that the platform session has ended and clear cached conflict state. */
export function emitAuthLoggedOut(): void {
  latestSaveConflict = null;
  for (const listener of Array.from(loggedOutListeners)) {
    try {
      listener();
    } catch {
      // Feature cleanup errors must never break platform logout.
    }
  }
}

/** Subscribe to profile updates so feature caches can refresh display metadata without full resync. */
export function onAuthProfileUpdated(listener: AuthProfileUpdatedListener): () => void {
  profileUpdatedListeners.add(listener);
  return () => {
    profileUpdatedListeners.delete(listener);
  };
}

/** Notify listeners that the signed-in user's profile fields changed. */
export function emitAuthProfileUpdated(player: CloudPlayer): void {
  for (const listener of Array.from(profileUpdatedListeners)) {
    try {
      listener(player);
    } catch {
      // Ignore isolated listener errors.
    }
  }
}

/** Subscribe to save conflict updates emitted by cloud save sync listeners. */
export function onAuthSaveConflict<TSnapshot = unknown>(
  listener: AuthSaveConflictListener<TSnapshot>,
): () => void {
  const typedListener = listener as AuthSaveConflictListener<unknown>;
  saveConflictListeners.add(typedListener);
  typedListener(latestSaveConflict);
  return () => {
    saveConflictListeners.delete(typedListener);
  };
}

/** Broadcast the active save conflict (or null when resolved/cleared). */
export function emitAuthSaveConflict<TSnapshot = unknown>(
  conflict: AuthSaveConflict<TSnapshot> | null,
): void {
  latestSaveConflict = conflict as AuthSaveConflict<unknown> | null;
  for (const listener of Array.from(saveConflictListeners)) {
    try {
      listener(latestSaveConflict);
    } catch {
      // Ignore isolated listener errors.
    }
  }
}

export function resetAuthEventsForTests(): void {
  sessionReadyListeners.clear();
  loggedOutListeners.clear();
  profileUpdatedListeners.clear();
  saveConflictListeners.clear();
  latestSaveConflict = null;
}
