// حساب کاربری روی سرور: ثبت‌نام، ورود، تغییر نام کاربری و رمز، و همگام‌سازی داده.
// نشست در مرورگر کش می‌شود تا اجرای بعدی بدون انتظار برای شبکه بالا بیاید.

import { ApiError, request } from './api';
import { stateKeyFor, validateUsername } from './db';

const TOKEN_KEY = 'falgon:token:v1';
const USER_KEY = 'falgon:user:v1';

function readJson(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ذخیره‌سازی در دسترس نیست؛ رفتار برنامه نباید بشکند.
  }
}

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function getCurrentUser() {
  return readJson(USER_KEY);
}

export function isLoggedIn() {
  return Boolean(getToken());
}

export function currentStateKey() {
  return stateKeyFor(getCurrentUser()?.id);
}

function saveSession(token, user) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    // نادیده گرفته می‌شود.
  }
  writeJson(USER_KEY, user);
}

function clearSession() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    // نادیده گرفته می‌شود.
  }
}

const failure = (error) => ({
  ok: false,
  error: error instanceof ApiError ? error.message : 'خطای نامشخص رخ داد.',
});

export async function signUp({ username, password }) {
  try {
    const data = await request('/api/auth/signup', { method: 'POST', body: { username, password } });
    saveSession(data.token, data.user);
    return { ok: true, user: data.user };
  } catch (error) {
    return failure(error);
  }
}

export async function signIn({ username, password }) {
  try {
    const data = await request('/api/auth/login', { method: 'POST', body: { username, password } });
    saveSession(data.token, data.user);
    return { ok: true, user: data.user };
  } catch (error) {
    return failure(error);
  }
}

export async function signOut() {
  const token = getToken();
  clearSession();
  if (!token) return;
  try {
    await request('/api/auth/logout', { method: 'POST', token });
  } catch {
    // سرور در دسترس نیست؛ نشست محلی به‌هرحال پاک شد.
  }
}

export async function changeUsername(nextUsername) {
  try {
    const data = await request('/api/account/username', {
      method: 'PATCH',
      token: getToken(),
      body: { username: nextUsername },
    });
    writeJson(USER_KEY, data.user);
    return { ok: true, user: data.user };
  } catch (error) {
    return failure(error);
  }
}

export async function changePassword(oldPassword, newPassword) {
  try {
    await request('/api/account/password', {
      method: 'PATCH',
      token: getToken(),
      body: { oldPassword, newPassword },
    });
    return { ok: true };
  } catch (error) {
    return failure(error);
  }
}

export async function checkUsernameAvailable(username) {
  try {
    const data = await request(`/api/auth/available?username=${encodeURIComponent(username)}`);
    return Boolean(data.available);
  } catch {
    return true;
  }
}

export async function pullState() {
  if (!isLoggedIn()) return null;
  try {
    const data = await request('/api/state', { token: getToken() });
    return data.state || null;
  } catch {
    return null;
  }
}

// ارسال داده با تأخیر کوتاه تا هر تغییر کوچک یک درخواست جدا نسازد.
let pushTimer = null;

export function schedulePush(state) {
  if (!isLoggedIn()) return;
  clearTimeout(pushTimer);
  pushTimer = setTimeout(() => {
    request('/api/state', { method: 'PUT', token: getToken(), body: { state } }).catch(() => {});
  }, 1200);
}

export { validateUsername };
