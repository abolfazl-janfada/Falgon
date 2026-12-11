// ===================================
// 📦 JalaliDatePicker — انتخاب‌گر تاریخ شمسی
// ===================================
// این کامپوننت یک تقویم ماهانۀ شمسی را در قالب دکمه‌ای بازشو نشان می‌دهد.
// ورودی و خروجی آن یک کلید تاریخ میلادی است (مثل '2026-09-22')، اما کاربر
// روز/ماه/سال را به شمسی می‌بیند.
//
// state محلی:
//   - open: باز/بسته بودن پنل تقویم
//   - viewYear / viewMonth: ماهی که کاربر در تقویم می‌بیند
//   (مقدار تاریخ انتخاب‌شده state محلی نیست و از prop «value» می‌آید)
//
// قابلیت‌ها: ناوبری ماه قبل/بعد، انتخاب سال و ماه، دکمۀ «برو به امروز»،
// پاک کردن مقدار، بستن با کلیک بیرون و Escape.
// ===================================

import React, { useState, useRef, useEffect } from 'react';
import { Calendar, ChevronRight, ChevronLeft, X } from 'lucide-react';
import {
  DAY_SHORT,
  DAY_KEYS,
  faNum,
  fromJalali,
  jalaliMonthDays,
  jalaliMonthFirstDayKey,
  jalaliMonthName,
  parseDateKey,
  toJalali,
  todayKey,
} from '../engine/time';
import { cx } from './ui';

const buildYearList = (centerYear, range = 10) => {
  const years = [];
  for (let i = centerYear - range; i <= centerYear + range; i += 1) {
    years.push(i);
  }
  return years;
};

export default function JalaliDatePicker({
  value,          
  onChange,       
  placeholder = 'انتخاب تاریخ',
  className = '',
  disabled = false,
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

// value تاریخ انتخاب‌شده است؛ viewYear و viewMonth فقط مشخص می‌کنند کاربر کدام صفحۀ تقویم را می‌بیند.
const initialDate = value ? toJalali(value) : toJalali(todayKey());
  const [viewYear, setViewYear] = useState(initialDate.jy);
  const [viewMonth, setViewMonth] = useState(initialDate.jm);

// اگر والد تاریخ را عوض کند، تقویم هم به ماه همان تاریخ می‌رود تا نمایش از مقدار واقعی عقب نماند.
useEffect(() => {
    if (value) {
      const { jy, jm } = toJalali(value);
      setViewYear(jy);
      setViewMonth(jm);
    }
  }, [value]);

// کلیک بیرون یا Escape پنل را می‌بندد؛ listenerها فقط هنگام بازبودن تقویم فعال‌اند.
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

useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };

    if (open) {
      document.addEventListener('keydown', handleEscape);
      return () => document.removeEventListener('keydown', handleEscape);
    }
  }, [open]);

// این توابع فقط ماهِ در حال مشاهده را عوض می‌کنند؛ تاریخ انتخاب‌شده تا کلیک روی روز ثابت می‌ماند.
const goPrevMonth = () => {
    if (viewMonth === 1) {
      setViewMonth(12);
      setViewYear(viewYear - 1);
    } else {
      setViewMonth(viewMonth - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 12) {
      setViewMonth(1);
      setViewYear(viewYear + 1);
    } else {
      setViewMonth(viewMonth + 1);
    }
  };

  const goToday = () => {
    const today = toJalali(todayKey());
    setViewYear(today.jy);
    setViewMonth(today.jm);
  };

// انتخاب روز، تاریخ شمسی دیده‌شده را به کلید میلادی مورد انتظار فرم تبدیل می‌کند.
const selectDay = (jd) => {
    const dateKey = fromJalali(viewYear, viewMonth, jd);
    onChange?.(dateKey);
    setOpen(false);
  };

  const clearDate = (e) => {
    e.stopPropagation();
    onChange?.('');
  };

// سلول‌های خالی ابتدای ماه، جای روز اول را با روز هفتۀ درست هماهنگ می‌کنند.
const daysInMonth = jalaliMonthDays(viewYear, viewMonth);
  const firstDayIndex = jalaliMonthFirstDayKey(viewYear, viewMonth); 

  const days = [];
  
  for (let i = 0; i < firstDayIndex; i += 1) {
    days.push(null);
  }
  
  for (let d = 1; d <= daysInMonth; d += 1) {
    days.push(d);
  }

const selectedJalali = value ? toJalali(value) : null;
  const todayJalali = toJalali(todayKey());

const displayText = value
    ? `${faNum(selectedJalali.jd)} ${jalaliMonthName(selectedJalali.jm)} ${faNum(
        selectedJalali.jy
      )}`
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
          <Calendar size={15} className="text-slate-400" />
          <span className={cx('text-sm', value && 'text-slate-800 dark:text-slate-100')}>
            {displayText}
          </span>
        </span>

        {value && !disabled && (
          <span
            onClick={clearDate}
            className="grid h-5 w-5 place-items-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
            title="پاک کردن"
          >
            <X size={12} />
          </span>
        )}
      </button>

{open && (
        <div className="absolute right-0 top-full z-50 mt-1 w-[calc(100vw-2rem)] max-w-72 animate-in rounded-2xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-700 dark:bg-slate-900">
          
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              onClick={goPrevMonth}
              className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              title="ماه قبل"
            >
              <ChevronRight size={16} />
            </button>

            <div className="flex items-center gap-1">
              
              <select
                value={viewMonth}
                onChange={(e) => setViewMonth(Number(e.target.value))}
                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-bold text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                  <option key={m} value={m}>
                    {jalaliMonthName(m)}
                  </option>
                ))}
              </select>

<select
                value={viewYear}
                onChange={(e) => setViewYear(Number(e.target.value))}
                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-bold tabular-nums text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              >
                {buildYearList(viewYear).map((y) => (
                  <option key={y} value={y}>
                    {faNum(y)}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={goNextMonth}
              className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              title="ماه بعد"
            >
              <ChevronLeft size={16} />
            </button>
          </div>

<div className="mb-1 grid grid-cols-7 gap-1">
            {DAY_KEYS.map((dk) => (
              <div
                key={dk}
                className="text-center text-[10px] font-bold text-slate-400"
              >
                {DAY_SHORT[dk]}
              </div>
            ))}
          </div>

<div className="grid grid-cols-7 gap-1">
            {days.map((d, idx) => {
              if (d === null) {
                return <div key={`empty-${idx}`} className="h-8" />;
              }

              const isSelected =
                selectedJalali &&
                selectedJalali.jy === viewYear &&
                selectedJalali.jm === viewMonth &&
                selectedJalali.jd === d;

              const isToday =
                todayJalali.jy === viewYear &&
                todayJalali.jm === viewMonth &&
                todayJalali.jd === d;

              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => selectDay(d)}
                  className={cx(
                    'grid h-8 place-items-center rounded-lg text-xs font-medium tabular-nums transition',
                    isSelected
                      ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/30'
                      : isToday
                      ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                  )}
                >
                  {faNum(d)}
                </button>
              );
            })}
          </div>

<div className="mt-2 flex justify-center border-t border-slate-100 pt-2 dark:border-slate-800">
            <button
              type="button"
              onClick={goToday}
              className="rounded-lg px-3 py-1 text-xs font-semibold text-brand-600 hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-brand-500/10"
            >
              برو به امروز
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
