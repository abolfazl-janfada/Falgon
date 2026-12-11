// لایه‌ی ارتباط با سرور فالگون.
// در حالت توسعه، آدرس سرور از روی همان هاست و پورت 8787 ساخته می‌شود
// تا از گوشی یا لپ‌تاپ دیگر در همان شبکه هم قابل دسترسی باشد.

const SERVER_PORT = '8787';

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function apiBase() {
  const configured = import.meta.env.VITE_API_URL;
  if (configured) return configured.replace(/\/$/, '');
  const { protocol, hostname, port } = window.location;
  if (port === SERVER_PORT) return '';
  return `${protocol}//${hostname}:${SERVER_PORT}`;
}

export async function request(path, { method = 'GET', body, token } = {}) {
  let response;
  try {
    response = await fetch(`${apiBase()}${path}`, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('سرور در دسترس نیست. اتصال شبکه را بررسی کن.', 0);
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(data.error || 'خطای سرور', response.status);
  return data;
}
