const TOKEN_KEY = 'token';
const USER_KEY = 'user';

// Dikirim oleh interceptor axios saat server menolak token (401).
export const AUTH_EXPIRED_EVENT = 'auth:expired';

const stores = () => [localStorage, sessionStorage];

// Storage mana yang saat ini menyimpan sesi (yang berisi token).
const findStore = () => stores().find((s) => s.getItem(TOKEN_KEY)) ?? null;

export function getToken() {
  return findStore()?.getItem(TOKEN_KEY) ?? null;
}

export function getUser() {
  const raw = findStore()?.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

// Simpan sesi baru dan bersihkan sisa sesi lama di kedua storage.
export function saveSession(token, user, remember) {
  clearSession();
  const target = remember ? localStorage : sessionStorage;
  target.setItem(TOKEN_KEY, token);
  target.setItem(USER_KEY, JSON.stringify(user));
}

// Perbarui data user di storage yang sama dengan token (sesi tidak dipindah).
export function updateStoredUser(user) {
  findStore()?.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  stores().forEach((s) => {
    s.removeItem(TOKEN_KEY);
    s.removeItem(USER_KEY);
  });
}