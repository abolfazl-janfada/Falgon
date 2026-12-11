// سرور فالگون: API حساب‌ها و ذخیره‌ی داده‌ی هر کاربر، به‌همراه سرو کردن نسخه‌ی ساخته‌شده.
// بدون وابستگی بیرونی اجرا می‌شود: node server/index.mjs

import http from 'node:http';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt);

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA_DIR = path.join(ROOT, 'server', 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const DIST_DIR = path.join(ROOT, 'dist');
const PORT = Number(process.env.PORT) || 8787;
const SESSION_DAYS = 30;

// ===================================
// دیتابیس فایل‌محور
// ===================================
let db = { users: [], states: {}, sessions: [] };
let writeChain = Promise.resolve();

async function loadDb() {
  try {
    const raw = await readFile(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    db = {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      states: parsed.states && typeof parsed.states === 'object' ? parsed.states : {},
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
    };
  } catch {
    db = { users: [], states: {}, sessions: [] };
  }
}

// نوشتن ترتیبی و اتمیک تا فایل نیمه‌کاره روی دیسک نماند.
function saveDb() {
  writeChain = writeChain
    .then(async () => {
      await mkdir(DATA_DIR, { recursive: true });
      const tmp = `${DB_FILE}.tmp`;
      await writeFile(tmp, JSON.stringify(db, null, 1), 'utf8');
      await rename(tmp, DB_FILE);
    })
    .catch((error) => console.error('[db] ذخیره ناموفق:', error.message));
  return writeChain;
}

// ===================================
// رمز عبور و نشست
// ===================================
async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const derived = await scryptAsync(password, salt, 64);
  return { salt, hash: derived.toString('hex') };
}

async function verifyPassword(password, user) {
  const derived = await scryptAsync(password, user.salt, 64);
  const expected = Buffer.from(user.passwordHash, 'hex');
  return expected.length === derived.length && timingSafeEqual(expected, derived);
}

function createSession(userId) {
  const token = randomBytes(32).toString('hex');
  const expiresAt = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  db.sessions = db.sessions.filter((session) => session.expiresAt > Date.now());
  db.sessions.push({ token, userId, expiresAt });
  return token;
}

function publicUser(user) {
  return { id: user.id, username: user.username, role: user.role };
}

function tokenFromRequest(req) {
  const header = req.headers.authorization || '';
  return header.startsWith('Bearer ') ? header.slice(7) : '';
}

function userFromRequest(req) {
  const token = tokenFromRequest(req);
  if (!token) return null;
  const session = db.sessions.find((item) => item.token === token && item.expiresAt > Date.now());
  if (!session) return null;
  return db.users.find((user) => user.id === session.userId) || null;
}

// ===================================
// اعتبارسنجی ورودی (همان قواعد سمت کلاینت)
// ===================================
function validateUsername(value) {
  if (!value) return 'نام کاربری را وارد کن.';
  if (value.length < 3) return 'نام کاربری باید حداقل ۳ کاراکتر باشد.';
  if (value.length > 20) return 'نام کاربری حداکثر ۲۰ کاراکتر است.';
  if (!/^[A-Za-z0-9_]+$/.test(value)) return 'فقط حروف انگلیسی، عدد و آندرلاین مجاز است.';
  if (value.startsWith('_')) return 'نام کاربری نمی‌تواند با آندرلاین شروع شود.';
  return '';
}

function validatePassword(value) {
  if (!value) return 'رمز عبور را وارد کن.';
  if (value.length < 8) return 'رمز عبور باید حداقل ۸ کاراکتر باشد.';
  if (!/^[\x21-\x7E]+$/.test(value)) return 'فقط حروف انگلیسی، عدد و علامت‌های مجاز؛ بدون فاصله و حرف فارسی.';
  if (!/[A-Za-z]/.test(value)) return 'رمز عبور باید حداقل یک حرف انگلیسی داشته باشد.';
  if (!/[0-9]/.test(value)) return 'رمز عبور باید حداقل یک عدد داشته باشد.';
  return '';
}

const findUser = (username) =>
  db.users.find((user) => user.usernameLower === String(username || '').trim().toLowerCase());

// ===================================
// محدودیت ساده‌ی تلاش ورود
// ===================================
const attempts = new Map();

function tooManyAttempts(ip) {
  const now = Date.now();
  const record = attempts.get(ip);
  if (!record || record.resetAt < now) {
    attempts.set(ip, { count: 1, resetAt: now + 5 * 60 * 1000 });
    return false;
  }
  record.count += 1;
  return record.count > 30;
}

// ===================================
// کمکی‌های HTTP
// ===================================
function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 4 * 1024 * 1024) {
        reject(new Error('حجم داده بیش از حد مجاز است.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new Error('بدنه‌ی درخواست JSON معتبر نیست.'));
      }
    });
    req.on('error', reject);
  });
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
};

async function serveStatic(res, pathname) {
  const safePath = path.normalize(decodeURIComponent(pathname)).replace(/^(\.\.[/\\])+/, '');
  const filePath = path.join(DIST_DIR, safePath);
  if (!filePath.startsWith(DIST_DIR)) return sendJson(res, 403, { error: 'دسترسی مجاز نیست.' });

  try {
    const data = await readFile(filePath);
    res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
    res.end(data);
    return;
  } catch {
    // مسیرهای SPA به index.html برمی‌گردند.
  }

  try {
    const index = await readFile(path.join(DIST_DIR, 'index.html'));
    res.writeHead(200, { 'Content-Type': MIME['.html'] });
    res.end(index);
  } catch {
    sendJson(res, 503, { error: 'نسخه‌ی ساخته‌شده پیدا نشد. اول npm run build را اجرا کن.' });
  }
}

// ===================================
// مسیرهای API
// ===================================
async function handleApi(req, res, pathname) {
  const ip = req.socket.remoteAddress || 'unknown';

  if (pathname === '/api/health') return sendJson(res, 200, { ok: true });

  if (pathname === '/api/auth/available' && req.method === 'GET') {
    const username = String(new URL(req.url, 'http://localhost').searchParams.get('username') || '').trim();
    if (validateUsername(username)) return sendJson(res, 200, { available: false });
    return sendJson(res, 200, { available: !findUser(username) });
  }

  if (pathname === '/api/auth/signup' && req.method === 'POST') {
    if (tooManyAttempts(ip)) return sendJson(res, 429, { error: 'تلاش‌های زیاد؛ چند دقیقه بعد دوباره امتحان کن.' });
    const body = await readBody(req);
    const username = String(body.username || '').trim();
    const usernameError = validateUsername(username);
    if (usernameError) return sendJson(res, 400, { error: usernameError });
    const passwordError = validatePassword(body.password);
    if (passwordError) return sendJson(res, 400, { error: passwordError });
    if (findUser(username)) return sendJson(res, 409, { error: 'این نام کاربری قبلاً ثبت شده است.' });

    const { salt, hash } = await hashPassword(body.password);
    const user = {
      id: `u_${randomBytes(8).toString('hex')}`,
      username,
      usernameLower: username.toLowerCase(),
      role: 'user',
      salt,
      passwordHash: hash,
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
    const token = createSession(user.id);
    await saveDb();
    return sendJson(res, 201, { token, user: publicUser(user) });
  }

  if (pathname === '/api/auth/login' && req.method === 'POST') {
    if (tooManyAttempts(ip)) return sendJson(res, 429, { error: 'تلاش‌های زیاد؛ چند دقیقه بعد دوباره امتحان کن.' });
    const body = await readBody(req);
    const user = findUser(body.username);
    if (!user) return sendJson(res, 401, { error: 'کاربری با این نام کاربری پیدا نشد.' });
    if (!(await verifyPassword(String(body.password || ''), user))) {
      return sendJson(res, 401, { error: 'رمز عبور اشتباه است.' });
    }
    const token = createSession(user.id);
    await saveDb();
    return sendJson(res, 200, { token, user: publicUser(user) });
  }

  if (pathname === '/api/auth/logout' && req.method === 'POST') {
    const token = tokenFromRequest(req);
    db.sessions = db.sessions.filter((session) => session.token !== token);
    await saveDb();
    return sendJson(res, 200, { ok: true });
  }

  const user = userFromRequest(req);

  if (pathname === '/api/auth/me' && req.method === 'GET') {
    if (!user) return sendJson(res, 401, { error: 'نشست معتبر نیست.' });
    return sendJson(res, 200, { user: publicUser(user) });
  }

  if (pathname === '/api/account/username' && req.method === 'PATCH') {
    if (!user) return sendJson(res, 401, { error: 'نشست معتبر نیست.' });
    const body = await readBody(req);
    const username = String(body.username || '').trim();
    const usernameError = validateUsername(username);
    if (usernameError) return sendJson(res, 400, { error: usernameError });
    const taken = findUser(username);
    if (taken && taken.id !== user.id) return sendJson(res, 409, { error: 'این نام کاربری قبلاً ثبت شده است.' });
    user.username = username;
    user.usernameLower = username.toLowerCase();
    await saveDb();
    return sendJson(res, 200, { user: publicUser(user) });
  }

  if (pathname === '/api/account/password' && req.method === 'PATCH') {
    if (!user) return sendJson(res, 401, { error: 'نشست معتبر نیست.' });
    const body = await readBody(req);
    if (!(await verifyPassword(String(body.oldPassword || ''), user))) {
      return sendJson(res, 400, { error: 'رمز عبور فعلی اشتباه است.' });
    }
    const passwordError = validatePassword(body.newPassword);
    if (passwordError) return sendJson(res, 400, { error: passwordError });
    const { salt, hash } = await hashPassword(body.newPassword);
    user.salt = salt;
    user.passwordHash = hash;
    await saveDb();
    return sendJson(res, 200, { ok: true });
  }

  if (pathname === '/api/state' && req.method === 'GET') {
    if (!user) return sendJson(res, 401, { error: 'نشست معتبر نیست.' });
    return sendJson(res, 200, { state: db.states[user.id] || null });
  }

  if (pathname === '/api/state' && req.method === 'PUT') {
    if (!user) return sendJson(res, 401, { error: 'نشست معتبر نیست.' });
    const body = await readBody(req);
    if (!body.state || typeof body.state !== 'object') {
      return sendJson(res, 400, { error: 'داده‌ی برنامه معتبر نیست.' });
    }
    db.states[user.id] = { ...body.state, updatedAt: new Date().toISOString() };
    await saveDb();
    return sendJson(res, 200, { ok: true });
  }

  return sendJson(res, 404, { error: 'مسیر پیدا نشد.' });
}

// ===================================
// سرور
// ===================================
const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', req.headers.origin || '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  res.setHeader('Vary', 'Origin');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }

  const { pathname } = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

  try {
    if (pathname.startsWith('/api/')) return await handleApi(req, res, pathname);
    return await serveStatic(res, pathname === '/' ? '/index.html' : pathname);
  } catch (error) {
    console.error('[server]', error);
    return sendJson(res, 500, { error: 'خطای داخلی سرور.' });
  }
});

await loadDb();
server.listen(PORT, '0.0.0.0', () => {
  const addresses = Object.values(os.networkInterfaces())
    .flat()
    .filter((item) => item && item.family === 'IPv4' && !item.internal)
    .map((item) => `http://${item.address}:${PORT}`);
  console.log(`فالگون روی http://localhost:${PORT} بالا آمد`);
  addresses.forEach((address) => console.log(`از دستگاه‌های دیگر: ${address}`));
  console.log(`فایل دیتابیس: ${DB_FILE}`);
});
