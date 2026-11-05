import { describe, it, expect } from "vitest";
import {
  generateRandomNickname,
  NICKNAME_PREFIXES,
  NICKNAME_NOUNS,
  NICKNAME_MODIFIERS,
} from "./services/nicknameService";

describe("Slither Arena Nickname Generator (Natural Names without #xx)", () => {
  it("generates a 100% natural name without '#' or numbers", () => {
    for (let i = 0; i < 20; i++) {
      const name = generateRandomNickname();
      expect(name).toBeTruthy();
      expect(name).not.toContain("#");
      expect(name).not.toMatch(/[0-9]/);
      expect(name.split(" ").length).toBeGreaterThanOrEqual(2);
    }
  });

  it("avoids duplicate names provided in exclude list", () => {
    const existingName = "Thần Tốc Long Vương Vô Cực";
    for (let i = 0; i < 20; i++) {
      const generated = generateRandomNickname([existingName]);
      expect(generated.toLowerCase()).not.toBe(existingName.toLowerCase());
    }
  });

  it("provides high entropy across multiple calls without collision", () => {
    const names = new Set<string>();
    for (let i = 0; i < 35; i++) {
      names.add(generateRandomNickname());
    }
    // High probability of distinct names across 35 samples
    expect(names.size).toBeGreaterThanOrEqual(30);
  });

  it("has comprehensive pools for prefixes, nouns and modifiers", () => {
    expect(NICKNAME_PREFIXES.length).toBeGreaterThanOrEqual(40);
    expect(NICKNAME_NOUNS.length).toBeGreaterThanOrEqual(40);
    expect(NICKNAME_MODIFIERS.length).toBeGreaterThanOrEqual(20);
  });
});
