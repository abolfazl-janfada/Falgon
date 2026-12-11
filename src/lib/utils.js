// چند تابع کوچک و مستقل که در چند بخش برنامه تکرار می‌شوند در این فایل جمع شده‌اند.
// uid شناسه می‌سازد و clamp عدد را در محدودۀ کمینه و بیشینه نگه می‌دارد.

// شناسۀ تصادفی می‌سازد؛ در مرورگرهای پشتیبان، از API استاندارد UUID استفاده می‌شود.
export const uid = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;

// مقدار را داخل محدوده نگه می‌دارد؛ اگر از مرزها بیرون باشد به نزدیک‌ترین مرز برمی‌گردد.
export const clamp = (n, min, max) => Math.min(Math.max(n, min), max);
