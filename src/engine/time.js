// ابزارهای مشترک تاریخ و ساعت برنامه اینجا قرار دارند تا رابط و زمان‌بند محاسبات یکسانی داشته باشند.
// تاریخ داخلی به شکل کلید میلادی نگهداری می‌شود؛ توابع این فایل تبدیل شمسی، نام روزها، نمایش فارسی
// و محاسبۀ دقیقه‌های روز را فراهم می‌کنند.

import { toJalaali, toGregorian, isLeapJalaaliYear } from 'jalaali-js';

// ===================================
// نام روزها و اعداد فارسی
// ===================================
// کلیدهای روز با ترتیب هفتۀ ایران نگهداری می‌شوند؛ برچسب‌ها برای نمایش رابط هستند.
export const DAY_KEYS = ['sat', 'sun', 'mon', 'tue', 'wed', 'thu', 'fri'];

export const sortDays = (days) => {
  if (!Array.isArray(days)) return [];
  return [...days].sort((a, b) => DAY_KEYS.indexOf(a) - DAY_KEYS.indexOf(b));
};

export const DAY_LABELS = {
  sat: 'شنبه',
  sun: 'یکشنبه',
  mon: 'دوشنبه',
  tue: 'سه‌شنبه',
  wed: 'چهارشنبه',
  thu: 'پنجشنبه',
  fri: 'جمعه',
};

export const DAY_SHORT = {
  sat: 'ش',
  sun: 'ی',
  mon: 'د',
  tue: 'س',
  wed: 'چ',
  thu: 'پ',
  fri: 'ج',
};

const JS_DAY_TO_KEY = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

export const JALALI_MONTHS = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
];

export const FA_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export const faNum = (value) =>
  String(value ?? '').replace(/\d/g, (d) => FA_DIGITS[Number(d)]);

// ===================================
// تبدیل ساعت و تاریخ میلادی
// ===================================
// ساعت متنی را به تعداد دقیقه از ابتدای روز تبدیل می‌کند.
export const toMinutes = (hhmm) => {
  if (!hhmm || typeof hhmm !== 'string') return 0;
  const [h, m] = hhmm.split(':').map(Number);
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
};

export const toHHMM = (minutes) => {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  return `${String(h).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

export const formatTime = (minutes) => toHHMM(minutes);

// تاریخ را به کلید میلادی محلی با قالب YYYY-MM-DD تبدیل می‌کند.
export const dateKeyOf = (date) => {
  const d = date instanceof Date ? date : new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
};

export const parseDateKey = (key) => {
  const [y, m, d] = String(key).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};

export const dayKeyOf = (date) => JS_DAY_TO_KEY[new Date(date).getDay()];

export const todayKey = () => dateKeyOf(new Date());

export const addDays = (key, n) => {
  const d = parseDateKey(key);
  d.setDate(d.getDate() + n);
  return dateKeyOf(d);
};

export const startOfWeek = (key, weekStartDay = 'sat') => {
  const targetIndex =
    DAY_KEYS.indexOf(weekStartDay) === -1 ? 0 : DAY_KEYS.indexOf(weekStartDay);
  const d = parseDateKey(key);
  for (let i = 0; i < 7; i += 1) {
    if (DAY_KEYS.indexOf(dayKeyOf(d)) === targetIndex) return dateKeyOf(d);
    d.setDate(d.getDate() - 1);
  }
  return dateKeyOf(d);
};

export const weekKeys = (key, weekStartDay = 'sat') => {
  const start = startOfWeek(key, weekStartDay);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
};

// کلید تاریخ میلادی را برای نمایش به تاریخ شمسی تبدیل می‌کند.
// ===================================
// تبدیل و نمایش تقویم شمسی
// ===================================
// تبدیل تاریخ داخلی به شمسی فقط برای نمایش است؛ کلید ذخیره‌شده همچنان میلادی باقی می‌ماند.
export const toJalali = (dateKey) => {
  const d = typeof dateKey === 'string' ? parseDateKey(dateKey) : dateKey;
  return toJalaali(
    d.getFullYear(),
    d.getMonth() + 1,
    d.getDate()
  );
};

export const fromJalali = (jy, jm, jd) => {
  const { gy, gm, gd } = toGregorian(jy, jm, jd);
  return `${gy}-${String(gm).padStart(2, '0')}-${String(gd).padStart(2, '0')}`;
};

export const jalaliMonthName = (jm) => JALALI_MONTHS[(jm - 1 + 12) % 12] || '';

export const isJalaliLeap = (jy) => isLeapJalaaliYear(jy);

export const jalaliMonthDays = (jy, jm) => {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  
  return isJalaliLeap(jy) ? 30 : 29;
};

export const jalaliMonthFirstDayKey = (jy, jm) => {
  const dateKey = fromJalali(jy, jm, 1);
  const dk = dayKeyOf(parseDateKey(dateKey));
  return DAY_KEYS.indexOf(dk);   
};

// مدت را به متن کوتاه و فارسی برای رابط تبدیل می‌کند.
export const formatDuration = (minutes) => {
  const total = Math.max(0, Math.round(minutes));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h && m) return `${faNum(h)} ساعت و ${faNum(m)} دقیقه`;
  if (h) return `${faNum(h)} ساعت`;
  return `${faNum(m)} دقیقه`;
};

// ===================================
// قالب‌بندی برای رابط کاربری
// ===================================
export const formatDateFa = (dateKey, opts = {}) => {
  const { withWeekday = false, withYear = false, shortMonth = false } = opts;

  try {
    const { jy, jm, jd } = toJalali(dateKey);
    const monthName = jalaliMonthName(jm);
    const monthLabel = shortMonth ? monthName.slice(0, 3) : monthName;

    let result = `${faNum(jd)} ${monthLabel}`;

    if (withYear) {
      result += ` ${faNum(jy)}`;
    }

    if (withWeekday) {
      const dk = dayKeyOf(parseDateKey(dateKey));
      result = `${DAY_LABELS[dk]} ${result}`;
    }

    return result;
  } catch (e) {
    console.warn('[falgon] خطا در فرمت تاریخ', dateKey, e);
    return dateKey;
  }
};

export const formatDateFullFa = (dateKey) =>
  formatDateFa(dateKey, { withWeekday: true, withYear: true });

export const formatDateWithYearFa = (dateKey) =>
  formatDateFa(dateKey, { withYear: true });

export const formatDateShortFa = (dateKey) => formatDateFa(dateKey);

export const isToday = (key) => key === todayKey();

// ===================================
// بررسی هم‌پوشانی رویدادها
// ===================================
// بازه‌ها نیمه‌باز در نظر گرفته می‌شوند؛ یعنی پایان یک رویداد می‌تواند با شروع بعدی برابر باشد.
export const hasTimeOverlap = (start1, end1, start2, end2) => {
  const s1 = toMinutes(start1);
  const e1 = toMinutes(end1);
  const s2 = toMinutes(start2);
  const e2 = toMinutes(end2);

const e1n = e1 <= s1 ? e1 + 1440 : e1;
  const e2n = e2 <= s2 ? e2 + 1440 : e2;

return s1 < e2n && s2 < e1n;
};

export const findConflictingEvents = (newEvent, events, excludeId = null) => {
  if (!newEvent?.daysOfWeek || !newEvent?.startTime || !newEvent?.endTime) {
    return [];
  }

  return events.filter((e) => {
    
    if (e.id === excludeId) return false;

const sharedDays = (e.daysOfWeek || []).some((d) =>
      newEvent.daysOfWeek.includes(d)
    );
    if (!sharedDays) return false;

return hasTimeOverlap(
      newEvent.startTime,
      newEvent.endTime,
      e.startTime,
      e.endTime
    );
  });
};
