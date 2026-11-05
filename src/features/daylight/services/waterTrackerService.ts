export const DEFAULT_TARGET_ML = 2000;
export const DEFAULT_CUP_SIZE_ML = 250;
export const PRESET_CUPS = [150, 200, 250, 300, 350, 400, 500];

const memoryStore = new Map<string, string>();

export function getWaterStorage() {
  if (
    typeof window !== 'undefined' &&
    typeof window.localStorage !== 'undefined' &&
    typeof window.localStorage.getItem === 'function'
  ) {
    return window.localStorage;
  }
  return {
    getItem: (k: string) => memoryStore.get(k) || null,
    setItem: (k: string, v: string) => {
      memoryStore.set(k, String(v));
    },
    removeItem: (k: string) => {
      memoryStore.delete(k);
    },
    clear: () => memoryStore.clear(),
  };
}

export function clearWaterStorage(): void {
  getWaterStorage().clear();
}

export interface WaterRecord {
  date: string;
  ml: number;
}

/**
 * Returns date in YYYY-MM-DD format using local time (avoids UTC timezone day shifting).
 */
export const getTodayKey = (date: Date = new Date()): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Retrieves consumed water for a specific user.
 * If the record is from another date, it resets to 0.
 */
export const getStoredWater = (userId: string, targetDate: string = getTodayKey()): number => {
  try {
    const storage = getWaterStorage();
    const raw = storage.getItem(`daylight_water_user_${userId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.date === targetDate && typeof parsed.ml === 'number') {
        return Math.max(0, parsed.ml);
      }
      return 0; // Different day resets to 0
    }
    // Backward compatibility for guest mode
    if (userId === 'guest') {
      const legacy = storage.getItem('daylight_wellness_water');
      if (legacy) {
        const parsed = JSON.parse(legacy);
        if (parsed && parsed.date === targetDate && typeof parsed.ml === 'number') {
          return Math.max(0, parsed.ml);
        }
      }
    }
  } catch {
    // ignore
  }
  return 0; // Fresh day starts at 0
};

/**
 * Saves consumed water for a specific user and date.
 */
export const setStoredWater = (userId: string, ml: number, targetDate: string = getTodayKey()): number => {
  const val = Math.max(0, Math.min(6000, ml));
  try {
    const storage = getWaterStorage();
    const record: WaterRecord = { date: targetDate, ml: val };
    storage.setItem(`daylight_water_user_${userId}`, JSON.stringify(record));
    if (userId === 'guest') {
      storage.setItem('daylight_wellness_water', JSON.stringify(record));
    }
  } catch {
    // ignore
  }
  return val;
};

/**
 * Retrieves custom cup size for a specific user.
 */
export const getStoredCupSize = (userId: string): number => {
  try {
    const storage = getWaterStorage();
    const saved =
      storage.getItem(`daylight_water_cup_size_${userId}`) ||
      storage.getItem('daylight_water_cup_size');
    if (saved) {
      const val = parseInt(saved, 10);
      if (!isNaN(val) && val >= 50 && val <= 1500) return val;
    }
  } catch {
    // ignore
  }
  return DEFAULT_CUP_SIZE_ML;
};

/**
 * Saves custom cup size for a specific user.
 */
export const setStoredCupSize = (userId: string, cupSize: number): void => {
  try {
    const storage = getWaterStorage();
    storage.setItem(`daylight_water_cup_size_${userId}`, cupSize.toString());
  } catch {
    // ignore
  }
};

/**
 * Retrieves daily target for a specific user.
 */
export const getStoredTarget = (userId: string): number => {
  try {
    const storage = getWaterStorage();
    const saved =
      storage.getItem(`daylight_water_target_ml_${userId}`) ||
      storage.getItem('daylight_water_target_ml');
    if (saved) {
      const val = parseInt(saved, 10);
      if (!isNaN(val) && val >= 500 && val <= 6000) return val;
    }
  } catch {
    // ignore
  }
  return DEFAULT_TARGET_ML;
};

/**
 * Saves daily target for a specific user.
 */
export const setStoredTarget = (userId: string, targetMl: number): void => {
  try {
    const storage = getWaterStorage();
    storage.setItem(`daylight_water_target_ml_${userId}`, targetMl.toString());
  } catch {
    // ignore
  }
};
