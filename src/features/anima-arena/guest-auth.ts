const GUEST_ID_KEY = "anima_arena_guest_id";
const GUEST_LINKED_ACCOUNT_KEY = "anima_arena_linked_account";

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

export function getOrCreateGuestId(): string {
  const storage = getStorage();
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

  return {
    guestId,
    displayName: `Tamer ${guestId.slice(-4).toUpperCase()}`,
    linkedEmail,
    isLinked: Boolean(linkedEmail),
    createdAt: new Date().toISOString(),
  };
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
    message: `Đã liên kết an toàn tài khoản với email ${email}. Toàn bộ Linh thú và điểm đấu trường được bảo lưu!`,
  };
}

export function clearGuestSession(): void {
  const storage = getStorage();
  if (typeof storage.clear === "function") {
    storage.clear();
  }
}

