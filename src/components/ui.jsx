// ===================================
// 📦 ui — اجزای پایۀ رابط کاربری
// ===================================
// این فایل مجموعۀ کامپوننت‌های مشترک و بی‌حالت (stateless) را نگه می‌دارد
// که تقریباً همۀ صفحات فالگون از آن‌ها استفاده می‌کنند.
//
// اجزای اصلی:
//   - Brand         → لوگو و نام برند
//   - Card / CardHeader → کارت و هدر کارت
//   - Button / IconButton → دکمه‌های استاندارد با variant و size
//   - Chip          → برچسب کوچک رنگی
//   - Modal         → مودال پایه (هدر، بدنه، فوتر، پشتیبان کلیک بیرون)
//   - ConfirmDialog → مودال تأیید سفارشی (جای confirm مرورگر)
//   - Field / Input / Select / Textarea → اجزای فرم
//   - EmptyState / ProgressBar → حالت خالی و نوار پیشرفت
//
// توابع کمکی:
//   - cx           → ادغام کلاس‌های Tailwind
//   - goalTone     → چرخۀ رنگ بر اساس ایندکس هدف
//
// هیچ state یا منطق دامنه‌ای در این فایل نیست؛ این اجزا فقط ظاهر و رفتار
// پایه را تأمین می‌کنند و به logic برنامه وابسته نیستند.
// ===================================

import React from 'react';
import { X, AlertTriangle, Moon, Sun } from 'lucide-react';
import { useApp } from '../store/AppContext';

// ===================================
// کلاس‌های مشترک و نشان برند
// ===================================
export const cx = (...classes) => classes.filter(Boolean).join(' ');

export function Brand({ size = 'md', className }) {
  const sizes = {
    sm: { box: 'h-8 w-8 rounded-xl', text: 'text-base' },
    md: { box: 'h-10 w-10 rounded-2xl', text: 'text-lg' },
    lg: { box: 'h-14 w-14 rounded-3xl', text: 'text-2xl' },
  }[size];

  return (
    <div className={cx('flex items-center gap-3', className)}>
      <div
        className={cx(
          sizes.box,
          'grid place-items-center bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-lg shadow-brand-600/25'
        )}
      >
        <img src="/Falgon/favicon.png" alt="" className="h-full w-full rounded-[40%] object-cover" />
      </div>
      <div className="leading-tight">
        <div className={cx('font-extrabold tracking-tight', sizes.text)}>فالگون</div>
        <div className="text-[10px] font-medium uppercase tracking-[0.2em] text-slate-400">
          Falgon
        </div>
      </div>
    </div>
  );
}

export function Card({ className, children, ...rest }) {
  return (
    <div
      className={cx(
        'falgon-app-card rounded-3xl border border-slate-200/80 bg-white/95 shadow-soft dark:border-slate-700/80 dark:bg-slate-900/90',
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, icon: Icon, action, className }) {
  return (
    <div className={cx('flex items-start gap-3 p-4 pb-3', className)}>
      {Icon && (
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300">
          <Icon size={17} />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <h3 className="truncate text-sm font-bold text-slate-800 dark:text-slate-100">
          {title}
        </h3>
        {subtitle && <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Button({ variant = 'primary', size = 'md', className, children, ...rest }) {
const base =
   'no-hover-border inline-flex select-none items-center justify-center gap-2 rounded-xl font-medium transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400/60 disabled:cursor-not-allowed disabled:opacity-50'; 

  const sizes = {
    xs: 'h-7 px-2.5 text-[11px]',
    sm: 'h-9 px-3 text-xs',
    md: 'h-10 px-4 text-sm',
    lg: 'h-12 px-6 text-base',
  };

  const variants = {
    primary:
      'bg-brand-600 text-white shadow-sm shadow-brand-600/25 hover:bg-brand-500 active:scale-[.98]',
    soft: 'bg-brand-50 text-brand-700 hover:bg-brand-100 dark:bg-brand-500/10 dark:text-brand-300 dark:hover:bg-brand-500/20',
    outline:
      'border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800',
    ghost:
      'text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200',
    danger:
      'bg-rose-50 text-rose-600 hover:bg-rose-100 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20',
  };

  return (
    <button className={cx(base, sizes[size], variants[variant], className)} {...rest}>
      {children}
    </button>
  );
}

export function IconButton({ className, children, label, ...rest }) {
  return (
    <button
      aria-label={label}
      title={label}
      className={cx(
        'no-hover-border grid h-9 w-9 place-items-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200', 
        className
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

export function ThemeToggle({ className }) {
  const { state, dispatch } = useApp();
  const isDark = state.theme === 'dark';

  return (
    <IconButton
      label={isDark ? 'تغییر به پوسته روشن' : 'تغییر به پوسته تیره'}
      className={className}
      onClick={() => dispatch({ type: 'SET_THEME', payload: isDark ? 'light' : 'dark' })}
    >
      {isDark ? <Sun size={17} /> : <Moon size={17} />}
    </IconButton>
  );
}

// ===================================
// برچسب و پنجرۀ مودال
// ===================================
export function Chip({ children, tone = 'slate', className }) {
  const tones = {
    slate: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    indigo: 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300',
    emerald: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
    amber: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
    rose: 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
    sky: 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
    violet: 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
  };

  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-semibold',
        tones[tone] || tones.slate,
        className
      )}
    >
      {children}
    </span>
  );
}

export function Modal({ open, onClose, title, subtitle, children, footer, size = 'md' }) {
  if (!open) return null;

  const sizes = {
    sm: 'sm:max-w-md',
    md: 'sm:max-w-lg',
    lg: 'sm:max-w-3xl',
    xl: 'sm:max-w-6xl',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      
      <div
        className="absolute inset-0 animate-fade bg-slate-900/40 backdrop-blur-sm"
        onClick={onClose}
      />

<div
        className={cx(
          'relative flex max-h-modal w-full animate-pop flex-col overflow-hidden rounded-t-3xl border border-slate-200/90 bg-white shadow-2xl dark:border-slate-700/80 dark:bg-slate-900 sm:rounded-3xl',
          sizes[size]
        )}
      >
        
        <div className="flex items-start gap-3 border-b border-slate-100 p-5 dark:border-slate-800">
          <div className="min-w-0 flex-1">
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">{title}</h3>
            {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
          </div>
          <IconButton onClick={onClose} label="بستن">
            <X size={18} />
          </IconButton>
        </div>

<div className="flex-1 overflow-y-auto p-5">{children}</div>

{footer && (
          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 p-4 dark:border-slate-800">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

// ===================================
// اجزای فرم
// ===================================
const fieldClasses =
  'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-brand-400 focus:ring-4 focus:ring-brand-100 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:ring-brand-500/20';

export function Field({ label, hint, children, className }) {
  return (
    <label className={cx('block', className)}>
      {label && (
        <span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
          {label}
        </span>
      )}
      {children}
      {hint && <span className="mt-1 block text-[11px] text-slate-400">{hint}</span>}
    </label>
  );
}

export const Input = ({ className, ...rest }) => (
  <input className={cx(fieldClasses, 'h-10', className)} {...rest} />
);

export const Select = ({ className, children, ...rest }) => (
  <select className={cx(fieldClasses, 'h-10', className)} {...rest}>
    {children}
  </select>
);

export const Textarea = ({ className, ...rest }) => (
  <textarea className={cx(fieldClasses, 'min-h-[80px] resize-y', className)} {...rest} />
);

// ===================================
// حالت خالی و نمایش پیشرفت
// ===================================
export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 px-4 py-8 text-center dark:border-slate-800">
      {Icon && (
        <div className="mb-3 grid h-11 w-11 place-items-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
          <Icon size={20} />
        </div>
      )}
      <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">{title}</p>
      {description && <p className="mt-1 text-xs leading-5 text-slate-400">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ProgressBar({ value, className, tone = 'bg-brand-500' }) {
  return (
    <div
      className={cx(
        'h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800',
        className
      )}
    >
      <div
        className={cx('h-full rounded-full transition-all duration-500', tone)}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}

export const GOAL_TONES = ['indigo', 'emerald', 'amber', 'sky', 'rose', 'violet'];

export const goalTone = (index) => GOAL_TONES[Math.abs(index) % GOAL_TONES.length];

// تأییدهای حساس با پنجرۀ داخل برنامه نشان داده می‌شوند تا از confirm مرورگر استفاده نشود.
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'تأیید',
  cancelLabel = 'انصراف',
  variant = 'danger',   
}) {
  if (!open) return null;

  const isDanger = variant === 'danger';

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-4">
      
      <div
        className="absolute inset-0 animate-fade bg-slate-900/40 backdrop-blur-sm"
        onClick={onClose}
      />

<div className="relative flex w-full animate-pop flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:max-w-md sm:rounded-3xl">
        <div className="flex items-start gap-3 p-5">
          
          <div
            className={cx(
              'grid h-11 w-11 shrink-0 place-items-center rounded-2xl',
              isDanger
                ? 'bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400'
                : 'bg-brand-100 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400'
            )}
          >
            <AlertTriangle size={20} />
          </div>

<div className="min-w-0 flex-1">
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">
              {title}
            </h3>
            {description && (
              <p className="mt-1.5 text-sm leading-6 text-slate-500 dark:text-slate-400">
                {description}
              </p>
            )}
          </div>
        </div>

<div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 p-4 dark:border-slate-800">
          <Button variant="ghost" onClick={onClose}>
            {cancelLabel}
          </Button>
          <Button
            variant={isDanger ? 'danger' : 'primary'}
            onClick={() => {
              onConfirm?.();
              onClose?.();
            }}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}


