const GUEST_ID_KEY = "anima_arena_guest_id";
const ACTIVE_ACCOUNT_GUEST_KEY = "anima_active_account_id";
const GUEST_LINKED_ACCOUNT_KEY = "anima_arena_linked_account";
const DISPLAY_NAME_KEY = "anima_arena_display_name";

const memoryStore = new Map<string, string>();

function getStorage() {
  if (
    typeof window !== "undefined" &&
    window.localStorage &&
    typeof window.localStorage.getItem === "function"
  ) {
    return window.localStorage;
  }
  return {
    getItem: (k: string) => memoryStore.get(k) || null,
    setItem: (k: string, v: string) => memoryStore.set(k, v),
    removeItem: (k: string) => memoryStore.delete(k),
    clear: () => memoryStore.clear(),
  };
}

export interface GuestProfile {
  guestId: string;
  displayName: string;
  linkedEmail?: string;
  isLinked: boolean;
  createdAt: string;
}

export function setActiveAccountGuestId(accountId: string | null): void {
  const storage = getStorage();
  if (accountId) storage.setItem(ACTIVE_ACCOUNT_GUEST_KEY, accountId);
  else storage.removeItem(ACTIVE_ACCOUNT_GUEST_KEY);
}

export function getOrCreateGuestId(): string {
  const storage = getStorage();
  const accountGuestId = storage.getItem(ACTIVE_ACCOUNT_GUEST_KEY);
  if (accountGuestId) return accountGuestId;
  let guestId = storage.getItem(GUEST_ID_KEY);
  if (!guestId) {
    const randomHex = Math.random().toString(36).substring(2, 10) + Date.now().toString(36).substring(4);
    guestId = `guest_${randomHex}`;
    storage.setItem(GUEST_ID_KEY, guestId);
  }
  return guestId;
}

export function getGuestProfile(): GuestProfile {
  const storage = getStorage();
  const guestId = getOrCreateGuestId();
  const linkedData = storage.getItem(GUEST_LINKED_ACCOUNT_KEY);
  
  let linkedEmail: string | undefined;
  if (linkedData) {
    try {
      const parsed = JSON.parse(linkedData);
      linkedEmail = parsed.email;
    } catch {
      // ignore
    }
  }

  const storedName = storage.getItem(DISPLAY_NAME_KEY)?.trim();

  return {
    guestId,
    displayName: storedName && storedName.length >= 2 ? storedName : `Tamer ${guestId.slice(-4).toUpperCase()}`,
    linkedEmail,
    isLinked: Boolean(linkedEmail),
    createdAt: new Date().toISOString(),
  };
}

export function resolveTrainerName(accountDisplayName?: string | null): string {
  const fromAccount = accountDisplayName?.trim();
  if (fromAccount && fromAccount.length >= 2) {
    const saved = setGuestDisplayName(fromAccount);
    return saved.displayName;
  }
  return getGuestProfile().displayName;
}

export function setGuestDisplayName(name: string): { success: boolean; message: string; displayName: string } {
  const cleaned = name.trim().replace(/\s+/g, " ").slice(0, 24);
  if (cleaned.length < 2) {
    return { success: false, message: "Tên 2–24 ký tự.", displayName: getGuestProfile().displayName };
  }
  getStorage().setItem(DISPLAY_NAME_KEY, cleaned);
  return { success: true, message: "Đã lưu tên.", displayName: cleaned };
}

export function linkGuestAccount(email: string): { success: boolean; message: string } {
  if (!email || !email.includes("@")) {
    return { success: false, message: "Email không hợp lệ" };
  }

  const storage = getStorage();
  // Preserve guest data without clobbering inventory
  storage.setItem(
    GUEST_LINKED_ACCOUNT_KEY,
    JSON.stringify({
      email,
      linkedAt: new Date().toISOString(),
      preservedGuestId: getOrCreateGuestId(),
    })
  );

  return {
    success: true,
    message: `Đã liên kết ${email}.`,
  };
}

export function clearGuestSession(): void {
  const storage = getStorage();
  if (typeof storage.clear === "function") {
    storage.clear();
  }
}

