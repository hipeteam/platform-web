import { describe, it, expect, beforeEach } from "vitest";
import { getOrCreateGuestId, getGuestProfile, linkGuestAccount, clearGuestSession, setGuestDisplayName, resolveTrainerName } from "./guest-auth";

describe("Anima Arena Guest Auth Unit Tests", () => {
  beforeEach(() => {
    clearGuestSession();
  });

  it("generates a valid guest ID and persists it in localStorage", () => {
    const guestId = getOrCreateGuestId();
    expect(guestId).toMatch(/^guest_[a-z0-9]+/);
    // Second call should return the exact same guest ID
    const secondCall = getOrCreateGuestId();
    expect(secondCall).toBe(guestId);
  });

  it("retrieves a structured guest profile", () => {
    const profile = getGuestProfile();
    expect(profile.guestId).toBeDefined();
    expect(profile.displayName).toMatch(/^Tamer /);
    expect(profile.isLinked).toBe(false);
  });

  it("links guest account safely without losing player progress", () => {
    const guestId = getOrCreateGuestId();
    const result = linkGuestAccount("tamer_hero@example.com");

    expect(result.success).toBe(true);
    expect(result.message).toContain("tamer_hero@example.com");

    const profile = getGuestProfile();
    expect(profile.isLinked).toBe(true);
    expect(profile.linkedEmail).toBe("tamer_hero@example.com");
    expect(profile.guestId).toBe(guestId); // Preserved!
  });

  it("saves a custom display name without requiring registration", () => {
    const result = setGuestDisplayName("  Hiệp  ");
    expect(result.success).toBe(true);
    expect(getGuestProfile().displayName).toBe("Hiệp");
  });

  it("rejects invalid email formats during account linking", () => {
    const result = linkGuestAccount("not-an-email");
    expect(result.success).toBe(false);
  });

  it("prefers the logged-in account display name", () => {
    expect(resolveTrainerName("HiepNC")).toBe("HiepNC");
    expect(getGuestProfile().displayName).toBe("HiepNC");
  });
});
