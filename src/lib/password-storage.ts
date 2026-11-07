const LEGACY_HASH = /^hash_[0-9a-z]+_\d+$/;

function legacyHash(password: string): string {
  let hash = 0;
  for (let i = 0; i < password.length; i += 1) {
    hash = (hash << 5) - hash + password.charCodeAt(i);
    hash |= 0;
  }
  return `hash_${Math.abs(hash).toString(36)}_${password.length}`;
}

function timingSafeEqual(left: string, right: string): boolean {
  const length = Math.max(left.length, right.length);
  let diff = left.length ^ right.length;
  for (let i = 0; i < length; i += 1) {
    diff |= (left.charCodeAt(i) || 0) ^ (right.charCodeAt(i) || 0);
  }
  return diff === 0;
}

function toHex(bytes: ArrayBuffer | Uint8Array): string {
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  return Array.from(view, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function fromHex(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

export async function hashNewPassword(password: string): Promise<string> {
  if (!globalThis.crypto?.subtle) {
    throw new Error('Trình duyệt không hỗ trợ lưu mật khẩu an toàn.');
  }
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: 120_000, hash: 'SHA-256' },
    key,
    256,
  );
  return `pbkdf2$${toHex(salt)}$${toHex(bits)}`;
}

export async function verifyStoredPassword(password: string, stored: string): Promise<boolean> {
  if (!stored.startsWith('pbkdf2$')) {
    if (!LEGACY_HASH.test(stored)) return false;
    return timingSafeEqual(stored, legacyHash(password));
  }
  if (!globalThis.crypto?.subtle) return false;
  const [, saltHex, digestHex] = stored.split('$');
  if (!saltHex || !digestHex) return false;
  const salt = fromHex(saltHex);
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: 120_000, hash: 'SHA-256' },
    key,
    256,
  );
  return timingSafeEqual(toHex(bits), digestHex);
}

/** Replaces a weak legacy hash after a successful login. Current hashes stay put. */
export async function upgradedPasswordHash(password: string, stored: string): Promise<string | null> {
  if (!LEGACY_HASH.test(stored)) return null;
  if (!timingSafeEqual(stored, legacyHash(password))) return null;
  return hashNewPassword(password);
}
