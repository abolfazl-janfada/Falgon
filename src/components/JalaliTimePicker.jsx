// ===================================
// 📦 JalaliTimePicker — انتخاب‌گر ساعت
// ===================================
// یک انتخاب‌گر ساعت دوسطونی (ساعت / دقیقه) با اسکرول مستقل.
// مقدار خروجی رشتۀ «HH:mm» است و از طریق prop «value» می‌آید و با
// «onChange» به والد گزارش می‌شود.
//
// state محلی:
//   - open: باز/بسته بودن پنل
//   - viewHour / viewMinute: ساعتی که در فهرست دیده می‌شود
//   (مقدار انتخاب‌شدۀ نهایی state محلی نیست و از prop «value» می‌آید)
//
// قابلیت‌ها: اسکرول خودکار به آیتم انتخاب‌شده، نمایش زندۀ ساعت بالای پنل،
// پاک کردن مقدار، بستن با کلیک بیرون و Escape.
// ===================================

import React, { useState, useRef, useEffect } from 'react';
import { Clock, X } from 'lucide-react';
import { faNum, toHHMM, toMinutes } from '../engine/time';
import { cx } from './ui';

const HOURS = Array.from({ length: 24 }, (_, i) => i);
// گام پنج‌دقیقه‌ای با دقت زمانی خط برنامه هماهنگ است.
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);   

const LIST_HEIGHT = 200;

export default function JalaliTimePicker({
  value = '',
  onChange,
  placeholder = 'انتخاب ساعت',
  className = '',
  disabled = false,
  defaultTime = '12:00',
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const hourListRef = useRef(null);
  const minuteListRef = useRef(null);

// مقدار انتخاب‌شده از والد می‌آید؛ viewHour و viewMinute فقط برای پیمایش دو فهرست‌اند.
const currentTime = value || defaultTime;
  const currentMinutes = toMinutes(currentTime);
  const currentHour = Math.floor(currentMinutes / 60);
  const currentMinute = currentMinutes % 60;

  const [viewHour, setViewHour] = useState(currentHour);
  const [viewMinute, setViewMinute] = useState(currentMinute);
  const minuteOptions = Array.from(new Set([...MINUTES, currentMinute])).sort((a, b) => a - b);

useEffect(() => {
    if (value) {
      const m = toMinutes(value);
      const h = Math.floor(m / 60);
      const min = m % 60;
      setViewHour(h);
       setViewMinute(min);
    }
  }, [value]);

// کلیک بیرون یا Escape پنل انتخاب را می‌بندد و listenerها پس از بسته‌شدن پاک می‌شوند.
useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };

    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [open]);

// هنگام بازشدن، گزینۀ فعلی در هر دو فهرست به مرکز دید منتقل می‌شود.
useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };

    if (open) {
      document.addEventListener('keydown', handleEscape);
      return () => document.removeEventListener('keydown', handleEscape);
    }
  }, [open]);

useEffect(() => {
    if (open) {
      
      if (hourListRef.current) {
        const selected = hourListRef.current.querySelector('[data-selected="true"]');
        if (selected) {
          
          const targetScroll =
            selected.offsetTop - LIST_HEIGHT / 2 + selected.clientHeight / 2;
          hourListRef.current.scrollTop = Math.max(0, targetScroll);
        }
      }

if (minuteListRef.current) {
        const selected = minuteListRef.current.querySelector('[data-selected="true"]');
        if (selected) {
          const targetScroll =
            selected.offsetTop - LIST_HEIGHT / 2 + selected.clientHeight / 2;
          minuteListRef.current.scrollTop = Math.max(0, targetScroll);
        }
      }
    }
  }, [open, viewHour, viewMinute]);

// با تغییر هر ستون، یک رشتۀ ساعت کامل ساخته و به فرم والد تحویل داده می‌شود.
const selectHour = (h) => {
    setViewHour(h);
    const newTime = toHHMM(h * 60 + viewMinute);
    onChange?.(newTime);
  };

const selectMinute = (m) => {
    setViewMinute(m);
    const newTime = toHHMM(viewHour * 60 + m);
    onChange?.(newTime);
  };

  const clearTime = (e) => {
    e.stopPropagation();
    onChange?.('');
  };

const displayText = value
    ? `${faNum(currentHour)}:${faNum(String(currentMinute).padStart(2, '0'))}`
    : placeholder;

  return (
    <div ref={containerRef} className={cx('relative', className)}>
      
      <button
        type="button"
        onClick={() => !disabled && setOpen((o) => !o)}
        disabled={disabled}
        className={cx(
          'flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-right text-sm transition',
          'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-950',
          'focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-100 dark:focus:ring-brand-500/20',
          disabled && 'cursor-not-allowed opacity-60',
          !value && 'text-slate-400'
        )}
      >
        <span className="flex items-center gap-2">
          <Clock size={15} className="text-slate-400" />
          <span
            dir="ltr"
            className={cx(
              'text-sm tabular-nums',
              value && 'text-slate-800 dark:text-slate-100'
            )}
          >
            {displayText}
          </span>
        </span>

        {value && !disabled && (
          <span
            onClick={clearTime}
            className="grid h-5 w-5 place-items-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
            title="پاک کردن"
          >
            <X size={12} />
          </span>
        )}
      </button>

{open && (
        <div className="absolute right-0 top-full z-50 mt-1 w-[calc(100vw-2rem)] max-w-64 animate-in overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
          
          <div className="border-b border-slate-100 bg-slate-50 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-950/50">
            <div
              dir="ltr"
              className="flex items-center justify-center gap-1 font-bold tabular-nums text-brand-600 dark:text-brand-400"
            >
              <span className="text-2xl">{faNum(viewHour)}</span>
              <span className="text-lg opacity-60">:</span>
              <span className="text-2xl">{faNum(String(viewMinute).padStart(2, '0'))}</span>
            </div>
          </div>

<div className="grid grid-cols-2 divide-x divide-slate-100 dark:divide-slate-800">
            
            <div className="flex flex-col">
              <div className="border-b border-slate-100 px-2 py-1.5 text-center text-[10px] font-bold text-slate-400 dark:border-slate-800">
                دقیقه
              </div>
              <div
                ref={minuteListRef}
                className="overflow-y-auto overscroll-contain"
                style={{ height: LIST_HEIGHT }}
              >
                {minuteOptions.map((m) => (
                  <button
                    key={m}
                    type="button"
                    data-selected={viewMinute === m}
                    onClick={() => selectMinute(m)}
                    className={cx(
                      'flex h-9 w-full items-center justify-center text-sm font-semibold tabular-nums transition',
                      viewMinute === m
                        ? 'bg-brand-600 text-white'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                    )}
                  >
                    {faNum(String(m).padStart(2, '0'))}
                  </button>
                ))}
              </div>
            </div>

<div className="flex flex-col">
              <div className="border-b border-slate-100 px-2 py-1.5 text-center text-[10px] font-bold text-slate-400 dark:border-slate-800">
                ساعت
              </div>
              <div
                ref={hourListRef}
                className="overflow-y-auto overscroll-contain"
                style={{ height: LIST_HEIGHT }}
              >
                {HOURS.map((h) => (
                  <button
                    key={h}
                    type="button"
                    data-selected={viewHour === h}
                    onClick={() => selectHour(h)}
                    className={cx(
                      'flex h-9 w-full items-center justify-center text-sm font-semibold tabular-nums transition',
                      viewHour === h
                        ? 'bg-brand-600 text-white'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                    )}
                  >
                    {faNum(h)}
                  </button>
                ))}
              </div>
            </div>
          </div>

<div className="border-t border-slate-100 p-2 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="w-full rounded-lg bg-brand-600 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-500"
            >
              تأیید
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
