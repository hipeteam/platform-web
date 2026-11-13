import { describe, expect, it } from 'vitest';
import { validateRegistration, validateProfile } from './account-policy';

describe('validateRegistration', () => {
  it('accepts a valid registration', () => {
    const result = validateRegistration({
      username: 'alex_dev',
      displayName: 'Alex Dev',
      email: 'alex@example.com',
      password: 'Password123',
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.username).toBe('alex_dev');
      expect(result.value.email).toBe('alex@example.com');
    }
  });

  it('rejects username shorter than 3 chars', () => {
    const result = validateRegistration({
      username: 'ab',
      displayName: 'Test',
      email: 'test@example.com',
      password: 'Password123',
    });
    expect(result.ok).toBe(false);
  });

  it('rejects username longer than 32 chars', () => {
    const result = validateRegistration({
      username: 'a'.repeat(33),
      displayName: 'Test',
      email: 'test@example.com',
      password: 'Password123',
    });
    expect(result.ok).toBe(false);
  });

  it('rejects reserved usernames', () => {
    for (const reserved of ['admin', 'demo', 'guest', 'root', 'system', 'support']) {
      const result = validateRegistration({
        username: reserved,
        displayName: 'Test',
        email: 'test@example.com',
        password: 'Password123',
      });
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.message).toContain('không dùng được');
      }
    }
  });

  it('accepts and normalizes uppercase usernames to lowercase', () => {
    const result = validateRegistration({
      username: 'Alex_Dev',
      displayName: 'Alex Dev',
      email: 'alex@example.com',
      password: 'Password123',
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.username).toBe('alex_dev');
    }
  });

  it('rejects invalid email', () => {
    const result = validateRegistration({
      username: 'alex_dev',
      displayName: 'Alex Dev',
      email: 'not-an-email',
      password: 'Password123',
    });
    expect(result.ok).toBe(false);
  });

  it('rejects email longer than 120 chars', () => {
    const result = validateRegistration({
      username: 'alex_dev',
      displayName: 'Alex Dev',
      email: `${'a'.repeat(111)}@example.com`,
      password: 'Password123',
    });
    expect(result.ok).toBe(false);
  });

  it('rejects password shorter than 8 chars', () => {
    const result = validateRegistration({
      username: 'alex_dev',
      displayName: 'Alex Dev',
      email: 'alex@example.com',
      password: 'short',
    });
    expect(result.ok).toBe(false);
  });

  it('rejects password without letter or digit', () => {
    const result = validateRegistration({
      username: 'alex_dev',
      displayName: 'Alex Dev',
      email: 'alex@example.com',
      password: '!!!!!!!!',
    });
    expect(result.ok).toBe(false);
  });

  it('rejects common passwords', () => {
    const result = validateRegistration({
      username: 'alex_dev',
      displayName: 'Alex Dev',
      email: 'alex@example.com',
      password: 'password1',
    });
    expect(result.ok).toBe(false);
  });

  it('rejects password equal to username or email', () => {
    const result = validateRegistration({
      username: 'alex_dev',
      displayName: 'Alex Dev',
      email: 'alex@example.com',
      password: 'alex_dev',
    });
    expect(result.ok).toBe(false);

    const result2 = validateRegistration({
      username: 'alex_dev',
      displayName: 'Alex Dev',
      email: 'Password123',
      password: 'Password123',
    });
    expect(result2.ok).toBe(false);
  });

  it('rejects mismatched confirm password', () => {
    const result = validateRegistration({
      username: 'alex_dev',
      displayName: 'Alex Dev',
      email: 'alex@example.com',
      password: 'Password123',
      confirmPassword: 'Different123',
    });
    expect(result.ok).toBe(false);
  });
});

describe('validateProfile', () => {
  it('accepts a valid profile update', () => {
    const result = validateProfile({
      displayName: 'Alex Dev',
      email: 'alex@example.com',
    });
    expect(result.ok).toBe(true);
  });

  it('rejects short display name', () => {
    const result = validateProfile({ displayName: 'A', email: 'alex@example.com' });
    expect(result.ok).toBe(false);
  });

  it('rejects long display name', () => {
    const result = validateProfile({
      displayName: 'A'.repeat(49),
      email: 'alex@example.com',
    });
    expect(result.ok).toBe(false);
  });

  it('rejects invalid email', () => {
    const result = validateProfile({ displayName: 'Alex Dev', email: 'bad-email' });
    expect(result.ok).toBe(false);
  });
});
