// ===================================
// 📦 NumberInput — ورودی عددی
// ===================================
// یک ورودی مشترک برای اعداد صحیح (مدت‌ها، پارامترهای تنظیمات و…).
// - فقط ارقام را نگه می‌دارد (ارقام فارسی/عربی هم به انگلیسی تبدیل می‌شوند)
// - هنگام تایپ می‌تواند موقتاً خالی باشد
// - پس از blur مقدار با min/max هماهنگ می‌شود
// - ArrowUp / ArrowDown مقدار را به اندازۀ step تغییر می‌دهند
// - Enter باعث blur می‌شود
//
// state محلی localValue متن در حال تایپ را نگه می‌دارد؛
// مقدار نهایی از طریق onChange به فرم والد می‌رود و از آنجا با prop
// «value» برمی‌گردد. حالت hasError برای نمایش قرمز مرز استفاده می‌شود.
// ===================================

import React, { useState, useEffect } from 'react';
import { cx } from './ui';

export default function NumberInput({
  value,
  onChange,
  min,
  max,
  step = 1,
  className = '',
  disabled = false,
  placeholder = '',
  hasError = false,
}) {
  // localValue نگه‌دارندۀ متن در حال تایپ است، چون ممکن است کاربر موقتاً ورودی را خالی کند.
  // value همچنان مقدار نهایی والد است و بعد از ویرایش، این ورودی را با آن هماهنگ می‌کنیم.
  const [localValue, setLocalValue] = useState(
    value !== undefined && value !== null ? String(value) : ''
  );

// اگر مقدار از بیرون تغییر کند، مثلاً با دکمۀ بالا/پایین یا بازشدن دوبارۀ فرم، متن هم به‌روز می‌شود.
// همگام‌سازی با والد زمانی لازم است که مقدار از بیرون فرم تغییر کند.
useEffect(() => {
    const currentNum = Number(localValue);
    const newNum = value !== undefined && value !== null ? Number(value) : NaN;
    if (newNum !== currentNum) {
      setLocalValue(value !== undefined && value !== null ? String(value) : '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  // ورودی متن فارسی و عربی را به رقم قابل محاسبه تبدیل می‌کند و فقط رقم را نگه می‌دارد.
  const handleChange = (e) => {
    const val = e.target.value;

const normalized = val.replace(/[۰-۹٠-٩]/g, (digit) => {
      const code = digit.charCodeAt(0);
      return String(code >= 1776 ? code - 1776 : code - 1632);
    });
    const filtered = normalized.replace(/\D/g, '');

    setLocalValue(filtered);

if (filtered === '') {
      onChange(undefined);
      return;
    }

const num = parseInt(filtered, 10);
    if (!isNaN(num)) {
      onChange(num);
    }
  };

  // هنگام خروج از فیلد، مقدار خالی یا بیرون از محدوده به مقدار مجاز تبدیل می‌شود.
  const handleBlur = () => {
    
    if (localValue === '') {
      const fallback = value ?? min ?? 0;
      setLocalValue(String(fallback));
      onChange(fallback);
      return;
    }

    const parsed = Number(localValue);
    const bounded = Math.min(max ?? Infinity, Math.max(min ?? -Infinity, parsed));
    if (bounded !== parsed) {
      setLocalValue(String(bounded));
      onChange(bounded);
    }
  };

  // کلیدهای Enter و جهت بالا/پایین همان رفتارهای سریع ویرایش عدد را فراهم می‌کنند.
  const handleKeyDown = (e) => {
    
    if (e.key === 'Enter') {
      e.target.blur();
      return;
    }

if (e.key === 'ArrowUp') {
      e.preventDefault();
      const current = Number(localValue) || 0;
      const newVal = Math.min(max ?? Infinity, Math.max(min ?? -Infinity, current + step));
      setLocalValue(String(newVal));
      onChange(newVal);
      return;
    }

if (e.key === 'ArrowDown') {
      e.preventDefault();
      const current = Number(localValue) || 0;
      const newVal = Math.max(min ?? 0, current - step);
      setLocalValue(String(newVal));
      onChange(newVal);
    }
  };

  return (
    <input
      type="text"
      inputMode="numeric"
      pattern="[0-9]*"
      value={localValue}
      onChange={handleChange}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      disabled={disabled}
      placeholder={placeholder}
      className={cx(
        'w-full rounded-xl border bg-white px-3 py-2 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 dark:bg-slate-950 dark:text-slate-100 h-10',
        hasError
          ? 'border-rose-300 focus:border-rose-400 focus:ring-4 focus:ring-rose-100 dark:border-rose-500/40 dark:focus:ring-rose-500/20'
          : 'border-slate-200 focus:border-brand-400 focus:ring-4 focus:ring-brand-100 dark:border-slate-700 dark:focus:ring-brand-500/20',
        disabled && 'cursor-not-allowed opacity-60',
        className
      )}
    />
  );
}
