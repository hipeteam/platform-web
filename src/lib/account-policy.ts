export interface RegistrationInput {
  username: string;
  displayName: string;
  email: string;
  password: string;
  confirmPassword?: string;
}

export interface RegistrationValue {
  username: string;
  displayName: string;
  email: string;
  password: string;
}

const USERNAME_PATTERN = /^[a-z0-9_]{3,32}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESERVED_USERNAMES = new Set(['demo', 'admin', 'guest', 'root', 'system', 'support']);
const COMMON_PASSWORDS = new Set([
  '12345678',
  '123456789',
  'password',
  'password1',
  'qwerty123',
  '11111111',
  'abcd1234',
  'demo1234',
]);

export function validateProfile(input: { displayName: string; email: string }): { ok: true; value: { displayName: string; email: string } } | { ok: false; message: string } {
  const email = input.email.trim().toLowerCase();
  const displayName = input.displayName.trim().replace(/\s+/g, ' ');
  if (displayName.length < 2 || displayName.length > 48 || /[<>]/.test(displayName)) {
    return { ok: false, message: 'Tên hiển thị cần 2–48 ký tự và không chứa < hoặc >.' };
  }
  if (email.length > 120 || !EMAIL_PATTERN.test(email)) {
    return { ok: false, message: 'Email không hợp lệ.' };
  }
  return { ok: true, value: { displayName, email } };
}

export function validateRegistration(input: RegistrationInput): { ok: true; value: RegistrationValue } | { ok: false; message: string } {
  const username = input.username.trim().toLowerCase();
  const email = input.email.trim().toLowerCase();
  const displayName = input.displayName.trim().replace(/\s+/g, ' ');
  const password = input.password;

  if (!USERNAME_PATTERN.test(username)) {
    return { ok: false, message: 'Tên đăng nhập chỉ gồm chữ thường, số và dấu _, dài 3–32 ký tự.' };
  }
  if (RESERVED_USERNAMES.has(username)) {
    return { ok: false, message: 'Tên đăng nhập này không dùng được.' };
  }
  if (displayName.length < 2 || displayName.length > 48 || /[<>]/.test(displayName)) {
    return { ok: false, message: 'Tên hiển thị cần 2–48 ký tự và không chứa < hoặc >.' };
  }
  if (email.length > 120 || !EMAIL_PATTERN.test(email)) {
    return { ok: false, message: 'Email không hợp lệ.' };
  }
  if (input.confirmPassword !== undefined && input.confirmPassword !== password) {
    return { ok: false, message: 'Mật khẩu nhập lại chưa khớp.' };
  }
  if (password.length < 8 || password.length > 128) {
    return { ok: false, message: 'Mật khẩu phải từ 8 đến 128 ký tự.' };
  }
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return { ok: false, message: 'Mật khẩu cần có cả chữ và số.' };
  }
  const lowered = password.toLowerCase();
  if (COMMON_PASSWORDS.has(lowered) || lowered === username || lowered === email) {
    return { ok: false, message: 'Mật khẩu quá dễ đoán. Hãy chọn mật khẩu khác.' };
  }
  return { ok: true, value: { username, displayName, email, password } };
}
