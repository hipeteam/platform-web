/**
 * Manages unique, persistent Guest Identity for Virtual Pet World.
 * Ensures player progress persists across browser reloads without requiring registration.
 */

const GUEST_ID_KEY = 'devnexus_pet_guest_id';

export function getOrCreateGuestId(): string {
  if (typeof localStorage === 'undefined') {
    return 'default_guest_player';
  }
  let guestId = localStorage.getItem(GUEST_ID_KEY);
  if (!guestId) {
    const randomHex = Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
    guestId = `guest_${randomHex}`;
    localStorage.setItem(GUEST_ID_KEY, guestId);
  }
  return guestId;
}

export function resetGuestIdentity(): string {
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(GUEST_ID_KEY);
  }
  return getOrCreateGuestId();
}
