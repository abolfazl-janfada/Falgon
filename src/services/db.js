// لایه‌ی «دیتابیس» محلی روی localStorage.
// همه‌ی دسترسی‌ها به حساب‌ها و نشست از همین‌جا رد می‌شود تا بعداً
// با یک API واقعی جایگزین شود، بدون تغییر در رابط کاربری.

const DB_KEY = 'falgon:db:v1';
const GUEST_STATE_KEY = 'falgon:state:v1';
const STATE_KEY_PREFIX = 'falgon:state:v1:';

const emptyDb = () => ({ users: [], session: null });

function readDb() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) return emptyDb();
    const parsed = JSON.parse(raw);
    return {
      users: Array.isArray(parsed?.users) ? parsed.users : [],
      session: parsed?.session || null,
    };
  } catch {
    return emptyDb();
  }
}

function writeDb(db) {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch {
    // ذخیره‌سازی در دسترس نیست؛ رفتار برنامه نباید بشکند.
  }
}

function makeId() {
  return `u_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

export function validateUsername(value) {
  if (!value) return 'نام کاربری را وارد کن.';
  if (value.length < 3) return 'نام کاربری باید حداقل ۳ کاراکتر باشد.';
  if (value.length > 20) return 'نام کاربری حداکثر ۲۰ کاراکتر است.';
  if (!/^[A-Za-z0-9_]+$/.test(value)) return 'فقط حروف انگلیسی، عدد و زیرخط مجاز است.';
  if (value.startsWith('_')) return 'نام کاربری نمی‌تواند با زیرخط شروع شود.';
  return '';
}

export function listUsers() {
  return readDb().users;
}

export function findUserByUsername(username) {
  const needle = String(username || '').trim().toLowerCase();
  if (!needle) return null;
  return readDb().users.find((user) => user.usernameLower === needle) || null;
}

export function getCurrentUser() {
  const db = readDb();
  if (!db.session) return null;
  return db.users.find((user) => user.id === db.session.userId) || null;
}

export function signUp({ username, password }) {
  const clean = String(username || '').trim();
  const usernameError = validateUsername(clean);
  if (usernameError) return { ok: false, error: usernameError };
  if (findUserByUsername(clean)) return { ok: false, error: 'این نام کاربری قبلاً ثبت شده است.' };

  const user = {
    id: makeId(),
    username: clean,
    usernameLower: clean.toLowerCase(),
    password,
    role: 'user',
    createdAt: new Date().toISOString(),
  };

  const db = readDb();
  db.users.push(user);
  db.session = { userId: user.id, username: user.username, loginAt: new Date().toISOString() };
  writeDb(db);
  return { ok: true, user };
}

export function signIn({ username, password }) {
  const user = findUserByUsername(username);
  if (!user) return { ok: false, error: 'کاربری با این نام کاربری پیدا نشد.' };
  if (user.password !== password) return { ok: false, error: 'رمز عبور اشتباه است.' };

  const db = readDb();
  db.session = { userId: user.id, username: user.username, loginAt: new Date().toISOString() };
  writeDb(db);
  return { ok: true, user };
}

export function signOut() {
  const db = readDb();
  db.session = null;
  writeDb(db);
}

export function changeUsername(userId, nextUsername) {
  const clean = String(nextUsername || '').trim();
  const usernameError = validateUsername(clean);
  if (usernameError) return { ok: false, error: usernameError };

  const db = readDb();
  const user = db.users.find((item) => item.id === userId);
  if (!user) return { ok: false, error: 'حساب پیدا نشد.' };

  const taken = db.users.some(
    (item) => item.id !== userId && item.usernameLower === clean.toLowerCase()
  );
  if (taken) return { ok: false, error: 'این نام کاربری قبلاً ثبت شده است.' };

  user.username = clean;
  user.usernameLower = clean.toLowerCase();
  if (db.session && db.session.userId === userId) db.session.username = clean;
  writeDb(db);
  return { ok: true, user };
}

export function changePassword(userId, oldPassword, newPassword) {
  const db = readDb();
  const user = db.users.find((item) => item.id === userId);
  if (!user) return { ok: false, error: 'حساب پیدا نشد.' };
  if (user.password !== oldPassword) return { ok: false, error: 'رمز عبور فعلی اشتباه است.' };

  user.password = newPassword;
  writeDb(db);
  return { ok: true, user };
}

export function stateKeyFor(userId) {
  return userId ? `${STATE_KEY_PREFIX}${userId}` : GUEST_STATE_KEY;
}

export function currentStateKey() {
  const session = readDb().session;
  return stateKeyFor(session?.userId);
}

export function readUserState(userId) {
  try {
    const raw = localStorage.getItem(stateKeyFor(userId));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function claimGuestState(userId) {
  try {
    const raw = localStorage.getItem(GUEST_STATE_KEY);
    if (!raw) return null;
    localStorage.setItem(stateKeyFor(userId), raw);
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
