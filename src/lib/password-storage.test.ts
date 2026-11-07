import { describe, expect, it } from 'vitest';
import { hashNewPassword, upgradedPasswordHash, verifyStoredPassword } from './password-storage';

function legacyHash(password: string): string {
  let hash = 0;
  for (let i = 0; i < password.length; i += 1) {
    hash = (hash << 5) - hash + password.charCodeAt(i);
    hash |= 0;
  }
  return `hash_${Math.abs(hash).toString(36)}_${password.length}`;
}

describe('password storage', () => {
  it('accepts a current hash and rejects the wrong password', async () => {
    const stored = await hashNewPassword('correct-horse');
    expect(stored.startsWith('pbkdf2$')).toBe(true);
    expect(await verifyStoredPassword('correct-horse', stored)).toBe(true);
    expect(await verifyStoredPassword('wrong-horse', stored)).toBe(false);
    expect(await upgradedPasswordHash('correct-horse', stored)).toBeNull();
  });

  it('accepts a legacy hash once and replaces it with a current hash', async () => {
    const legacy = legacyHash('old-password');
    expect(await verifyStoredPassword('old-password', legacy)).toBe(true);
    expect(await verifyStoredPassword('other', legacy)).toBe(false);
    const upgraded = await upgradedPasswordHash('old-password', legacy);
    expect(upgraded?.startsWith('pbkdf2$')).toBe(true);
    expect(await verifyStoredPassword('old-password', upgraded || '')).toBe(true);
    expect(await upgradedPasswordHash('old-password', upgraded || '')).toBeNull();
  });

  it('rejects stored values that are not a current or legacy hash', async () => {
    expect(await verifyStoredPassword('password', 'password')).toBe(false);
    expect(await verifyStoredPassword('password', 'hash_not_legacy')).toBe(false);
    expect(await upgradedPasswordHash('password', 'plain-text')).toBeNull();
  });
});
