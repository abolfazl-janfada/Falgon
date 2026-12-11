// ===================================
// 📦 PreLanding — اسلایدشوی معرفی اولیه
// ===================================
// این فایل یک اسلایدشوی ۷ مرحله‌ای است که پیش از ورود به Landing اصلی
// نمایش داده می‌شود. هر اسلاید یک «سؤال» دارد و پس از ۵ ثانیه (یا کلیک بعدی)
// «ادعا/پاسخ» و انیمیشن راه‌حل مربوط به آن را نشان می‌دهد.
//
// ساختار اسلایدها:
//   ۱. قلاب (قبل/بعدِ فالگون)
//   ۲ تا ۶. پنج جفت سؤال/ادعا (قیود ثابت، اتفاق غیرمنتظره، سرگردانی،
//            بی‌هدفی، حریم خصوصی)
//   ۷. CTA نهایی (ورود به Landing اصلی)
//
// state محلی:
//   - slide: شمارۀ اسلاید جاری
//   - showClaim: آیا ادعا/انیمیشن راه‌حل هر اسلاید نمایش داده شده یا نه
//
// متحرک‌ها (before-after، breaking-program، scattered-blocks، …) داخل همین
// فایل تعریف شده‌اند و از framer-motion استفاده می‌کنند. تصمیمِ نمایش یا
// عدم نمایش PreLanding و ذخیرۀ وضعیت آن در App.jsx / localStorage است.
// ===================================

import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft, ArrowRight, X, Sparkles, Lock, Unlock, Target, Brain,
  Shuffle, Check, Zap, CircleDot, AlertTriangle,
  TrendingUp, TrendingDown, CalendarDays,
} from 'lucide-react';
import { Brand, Button, Chip, ThemeToggle, cx } from './ui';
import { faNum } from '../engine/time';

// ترتیب این داده‌ها ترتیب نمایش معرفی را تعیین می‌کند؛ تصویر مسئله و راه‌حل با شناسۀ هر اسلاید وصل می‌شوند.
const SLIDES = [
  {
    id: 'hook',
    question: 'برنامه‌ریزی، قبل و بعد از فالگون',
    claim: 'فالگون از همون روز اول برنامه رو واقع‌بینانه می‌چینه',
    icon: Sparkles,
    accent: 'brand',
    problemAnimation: 'before-after',
    solutionAnimation: null,
    isBeforeAfter: true,
  },
  {
    id: 'q1',
    question: 'تا حالا با کلی انگیزه برنامه ریختی ولی بعد سه چهار روز ولش کرده باشی؟',
    claim: 'فالگون کارهای بزرگ رو به قدم‌های کوچیک می‌شکنه',
    icon: Zap,
    accent: 'amber',
    problemAnimation: 'fading-calendar',
    solutionAnimation: 'splitting-task',
  },
  {
    id: 'q2',
    question: 'وقتی یه اتفاق غیرمنتظره پیش اومد، کل برنامه‌ت به‌هم ریخت؟',
    claim: 'فالگون زمان اتفاق را در نظر می‌گیره و کارهای باقی‌مانده را دوباره می‌چینه؛ انتخاب با توست.',
    icon: Shuffle,
    accent: 'rose',
    problemAnimation: 'disrupted-schedule',
    solutionAnimation: 'replanned-schedule',
  },
  {
    id: 'q3',
    question: 'شده سردرگم بشی که الان دقیقاً چی‌کار کنی؟',
    claim: 'هوشمندانه می‌چینه',
    icon: Brain,
    accent: 'sky',
    problemAnimation: 'question-marks',
    solutionAnimation: 'smart-arrange',
  },
  {
    id: 'q4',
    question: 'شده کارها رو انجام بدی ولی حس کنی بی‌هدفن؟',
    claim: 'هر کار به یه هدف وصل میشه',
    icon: Target,
    accent: 'emerald',
    problemAnimation: 'orphan-tasks',
    solutionAnimation: 'connecting-goals',
  },
  {
    id: 'q5',
    question: 'نگران این بودی که داده‌هات کجا ذخیره میشه؟',
    claim: 'پیش خودت می‌مونه',
    icon: Lock,
    accent: 'violet',
    problemAnimation: 'open-lock',
    solutionAnimation: 'closing-lock',
  },
  {
    id: 'cta',
    question: 'حاضری شروع کنیم؟',
    claim: null,
    accent: 'brand',
    problemAnimation: null,
    solutionAnimation: 'complete-timeline',
    isCTA: true,
  },
];

// رنگ پس‌زمینه و متن هر اسلاید بر اساس accent انتخاب می‌شود تا متن و ظاهر به هم گره نخورند.
const ACCENT_BG = {
  brand: 'from-brand-50 via-slate-50 to-brand-50/50 dark:from-brand-950/30 dark:via-slate-950 dark:to-brand-950/20',
  amber: 'from-amber-50 via-slate-50 to-amber-50/50 dark:from-amber-950/20 dark:via-slate-950 dark:to-amber-950/10',
  rose: 'from-rose-50 via-slate-50 to-rose-50/50 dark:from-rose-950/20 dark:via-slate-950 dark:to-rose-950/10',
  sky: 'from-sky-50 via-slate-50 to-sky-50/50 dark:from-sky-950/20 dark:via-slate-950 dark:to-sky-950/10',
  emerald: 'from-emerald-50 via-slate-50 to-emerald-50/50 dark:from-emerald-950/20 dark:via-slate-950 dark:to-emerald-950/10',
  violet: 'from-violet-50 via-slate-50 to-violet-50/50 dark:from-violet-950/20 dark:via-slate-950 dark:to-violet-950/10',
};

const ACCENT_TEXT = {
  brand: 'text-brand-600 dark:text-brand-400',
  amber: 'text-amber-600 dark:text-amber-400',
  rose: 'text-rose-600 dark:text-rose-400',
  sky: 'text-sky-600 dark:text-sky-400',
  emerald: 'text-emerald-600 dark:text-emerald-400',
  violet: 'text-violet-600 dark:text-violet-400',
};

// پس‌زمینۀ تزئینی مشترک اسلایدهاست و به محتوای معرفی یا state کاربر وابستگی ندارد.
function FloatingParticles() {
  const particles = Array.from({ length: 60 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: Math.random() * 6 + 2,
    duration: Math.random() * 10 + 5,
    delay: Math.random() * 4,
    isDot: Math.random() > 0.6,
  }));

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {particles.map((p) => (
        <motion.div
          key={p.id}
          className={cx(
            'absolute',
            p.isDot
              ? 'rounded-full bg-brand-400/40 dark:bg-brand-300/30'
              : 'rounded-sm bg-slate-400/30 dark:bg-slate-300/20'
          )}
          style={{
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: p.size,
            height: p.size,
          }}
          animate={{
            y: [0, -60, 0],
            x: [0, 30, -20, 0],
            opacity: [0.2, 0.8, 0.2],
            scale: [1, 1.8, 1],
            rotate: p.isDot ? [0, 180, 360] : [0, 0, 0],
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
      ))}
    </div>
  );
}

// انیمیشن‌های زیر هرکدام یک تصویر مستقل‌اند؛ انتخاب تصویر مناسب پایین فایل انجام می‌شود.
function BeforeAfterAnimation() {
  const beforeBlocks = ['کار ۱', 'کار ۲', 'کار ۳', 'کار ۴', 'کار ۵'];
  const afterBlocks = ['مدرسه', 'کار ۱', 'استراحت', 'کار ۲', 'کار ۳'];

  return (
    <div className="relative mx-auto grid w-full max-w-2xl grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6">
      
      <motion.div
        initial={{ opacity: 0, x: 30 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.6 }}
      >
        <div className="rounded-2xl border-2 border-rose-200 bg-rose-50/40 p-3 dark:border-rose-500/20 dark:bg-rose-950/20">
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[11px] font-bold text-rose-600 dark:text-rose-400">
              <TrendingDown size={13} /> قبل
            </span>
            <span className="text-[10px] text-rose-400">۱۹٪</span>
          </div>
          <div className="space-y-1">
            {beforeBlocks.map((b, i) => (
              <motion.div
                key={i}
                className="flex items-center gap-2 rounded-lg bg-white px-2 py-1.5 shadow-sm dark:bg-slate-900"
                animate={{
                  x: [0, 6, -4, 6, 0],
                  rotate: [0, 1.5, -1.5, 1.5, 0],
                }}
                transition={{
                  duration: 0.6,
                  delay: 0.3 + i * 0.15,
                  repeat: Infinity,
                  repeatDelay: 2,
                }}
              >
                <div className="h-1.5 w-1.5 rounded-full bg-rose-400" />
                <span className="text-[10px] font-medium text-slate-600 dark:text-slate-300">{b}</span>
                <motion.span
                  className="ml-auto text-[9px] text-rose-400"
                  animate={{ opacity: [0.3, 1, 0.3] }}
                  transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.1 }}
                >
                  ✕
                </motion.span>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.div>

<div className="pointer-events-none absolute left-1/2 top-1/2 z-10 hidden -translate-x-1/2 -translate-y-1/2 sm:block">
        <motion.div
          className="grid h-10 w-10 place-items-center rounded-full bg-brand-500 text-white shadow-lg shadow-brand-500/40"
          animate={{
            scale: [1, 1.15, 1],
            boxShadow: [
              '0 0 20px rgba(99,102,241,0.4)',
              '0 0 40px rgba(99,102,241,0.7)',
              '0 0 20px rgba(99,102,241,0.4)',
            ],
          }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          <ArrowLeft size={18} />
        </motion.div>
      </div>

<motion.div
        initial={{ opacity: 0, x: -30 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.6, delay: 0.3 }}
      >
        <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/40 p-3 dark:border-emerald-500/20 dark:bg-emerald-950/20">
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
              <TrendingUp size={13} /> بعد
            </span>
            <span className="text-[10px] text-emerald-500">۸۶٪</span>
          </div>
          <div className="space-y-1">
            {afterBlocks.map((b, i) => (
              <motion.div
                key={i}
                className="flex items-center gap-2 rounded-lg bg-white px-2 py-1.5 shadow-sm dark:bg-slate-900"
                initial={{ x: 20, y: 8, opacity: 0, scale: 0.9 }}
                animate={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                transition={{
                  type: 'spring',
                  stiffness: 200,
                  damping: 15,
                  delay: 0.8 + i * 0.15,
                }}
              >
                <div className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                <span className="text-[10px] font-medium text-slate-600 dark:text-slate-300">{b}</span>
                <motion.div
                  className="ml-auto grid h-3.5 w-3.5 place-items-center rounded-full bg-emerald-500 text-white"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 1.3 + i * 0.15, type: 'spring' }}
                >
                  <Check size={8} strokeWidth={3} />
                </motion.div>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );
}

// صحنۀ به‌هم‌ریختن برنامه، مسئلۀ نداشتن فضای کافی و جابه‌جایی کارها را تصویر می‌کند.
function BreakingProgram() {
  const blocks = ['کار ۱', 'کار ۲', 'کار ۳', 'کار ۴', 'کار ۵'];
  return (
    <div className="mx-auto w-full max-w-sm space-y-1.5">
      {blocks.map((b, i) => {
        const willBreak = i >= 2;
        return (
          <motion.div
            key={b}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white p-2 dark:border-slate-800 dark:bg-slate-900"
            initial={{ x: 0, rotate: 0, opacity: 1, scale: 1 }}
            animate={
              willBreak
                ? { x: [0, 80, 160], y: [0, -20, 80], rotate: [0, 25, 180], opacity: [1, 0.6, 0], scale: [1, 1.1, 0.6] }
                : { x: [0, -3, 3, -2, 0], rotate: [0, -2, 2, -1, 0] }
            }
            transition={{
              duration: willBreak ? 1.2 : 0.5,
              delay: willBreak ? 1 + i * 0.2 : i * 0.1,
              ease: 'easeIn',
              repeat: willBreak ? 0 : Infinity,
              repeatDelay: 1,
            }}
          >
            <div className="h-2 w-2 rounded-full bg-brand-500" />
            <span className="text-xs text-slate-600 dark:text-slate-300">{b}</span>
            {willBreak && (
              <motion.span
                className="ml-auto text-[10px] text-rose-500"
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 1, 0] }}
                transition={{ delay: 1 + i * 0.2, duration: 0.8 }}
              >
                ✕
              </motion.span>
            )}
          </motion.div>
        );
      })}
    </div>
  );
}

function FadingCalendar() {
  const [cycle, setCycle] = useState(0);
  const days = [
    { name: 'شنبه', status: 'done', tasks: [{ title: 'تکلیف زبان', done: true }] },
    { name: 'یکشنبه', status: 'done', tasks: [{ title: 'درس چهار عربی', done: true }, { title: 'حل تمرین ریاضی', done: true }] },
    { name: 'دوشنبه', status: 'partial', tasks: [{ title: 'مرور زیست', done: true }, { title: 'تست فیزیک', done: false }] },
    { name: 'سه‌شنبه', status: 'partial', tasks: [{ title: 'مرور ادبیات', done: false }, { title: 'تست شیمی', done: true}, { title: 'تست فیزیک', done: true }] },
    { name: 'چهارشنبه', status: 'missed', tasks: [{ title: 'آزمون مطالعات', done: false }, { title: 'مرور زیست', done: false }] },
    { name: 'پنجشنبه', status: 'missed', tasks: [{ title: 'مطالعۀ ادواری', done: true }, { title: 'تکلیف زبان', done: false }, { title: 'مرور زیست', done: false }] },
    { name: 'جمعه', status: 'missed', tasks: [{ title: 'حل تمرین', done: false }, { title: 'مرور لغت', done: false }, { title: 'مطالعۀ زیست', done: false }] },
  ];

  useEffect(() => {
    const timer = window.setInterval(() => setCycle((current) => current + 1), 8500);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="mx-auto flex h-56 w-full max-w-sm items-center justify-center">
      <AnimatePresence mode="wait">
        <motion.div
          key={cycle}
          className="relative w-full rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-4"
          initial={{ opacity: 0, y: -12, rotate: -2 }}
          animate={{ opacity: 1, y: 0, rotate: 0 }}
          exit={{ opacity: 0, y: 110, rotate: -9 }}
          transition={{ duration: 1.6, ease: [0.4, 0, 0.2, 1] }}
        >
        <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
          <span className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200"><CalendarDays size={14} className="text-brand-500" /> برنامۀ این هفته</span>
          <span className="text-[10px] text-slate-400">۷ روز</span>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {days.map((day, i) => (
            <motion.div
              key={day.name}
              className="flex min-h-[3.5rem] min-w-0 flex-col gap-1 rounded-lg border border-slate-100 bg-slate-50 p-1.5 dark:border-slate-800 dark:bg-slate-800/60 sm:p-2"
              initial={{ opacity: 0, y: -5, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: 0.35 + i * 0.72, duration: 0.7 + i * 0.08, ease: 'easeOut' }}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="truncate text-[9px] font-semibold text-slate-600 dark:text-slate-300">{day.name}</span>
                <span className={cx(
                  'grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] font-bold text-white',
                  day.status === 'done' ? 'bg-emerald-500' : day.status === 'partial' ? 'bg-amber-400' : 'bg-rose-500'
                )}>
                  {day.status === 'done' ? '✓' : day.status === 'partial' ? '~' : '×'}
                </span>
              </div>
              <div className="min-w-0 space-y-0.5">
                {day.tasks.map((task, taskIndex) => (
                  <motion.span
                    key={task.title}
                    className={cx(
                      'block truncate text-[8px] font-medium leading-tight sm:text-[9px]',
                      task.done
                        ? 'text-slate-500 dark:text-slate-400'
                        : 'text-rose-500 line-through decoration-rose-400 dark:text-rose-300'
                    )}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      delay: 0.55 + i * 0.72 + taskIndex * 0.24,
                      duration: 0.55 + i * 0.04,
                      ease: 'easeOut',
                    }}
                  >
                    {task.title}
                  </motion.span>
                ))}
              </div>
            </motion.div>
          ))}
        </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function SplittingTask() {
  return (
    <div className="mx-auto flex h-40 w-full max-w-md flex-col items-center justify-center gap-2">
      <motion.div
        className="relative flex min-h-10 w-full items-center justify-center rounded-xl bg-rose-100 px-3 py-2 text-sm font-bold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.45, type: 'spring', stiffness: 150, damping: 18 }}
      >
        <span>کار بزرگ · ۹۰ دقیقه</span>
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute -left-2 -right-2 top-1/2 h-[3px] origin-left -rotate-[12deg] rounded-full bg-rose-600 dark:bg-rose-300"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ delay: 1.45, duration: 0.8, ease: 'easeOut' }}
        />
      </motion.div>
      <motion.span
        className="text-[10px] font-semibold text-slate-500 dark:text-slate-400"
        initial={{ opacity: 0, y: -4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.85, duration: 0.35 }}
      >
        تقسیم به سه پارت کوتاه‌تر
      </motion.span>
      <div className="flex w-full gap-2">
        {[1, 2, 3].map((part, i) => (
          <motion.div
            key={part}
            className="flex min-h-11 flex-1 flex-col items-center justify-center rounded-xl bg-emerald-100 px-2 py-2 text-xs font-bold text-emerald-700 shadow-sm dark:bg-emerald-500/20 dark:text-emerald-300"
            initial={{ scale: 0, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={{ delay: 2.2 + i * 0.32, type: 'spring', stiffness: 170, damping: 16 }}
          >
            <span>پارت {faNum(part)}</span>
            <span className="text-[10px] opacity-80">۳۰ دقیقه</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

// بلوک‌های پراکنده نشان می‌دهند یک اتفاق پیش‌بینی‌نشده چطور برنامۀ قبلی را مختل می‌کند.
function DisruptedSchedule() {
  const tasks = [
    { time: '۱۵:۰۰', title: 'مطالعۀ زیست', tone: 'border-brand-200 bg-brand-50 dark:border-brand-500/20 dark:bg-brand-500/10' },
    { time: '۱۶:۰۰', updatedTime: '۱۶:۳۰', title: 'تمرین زبان', tone: 'border-sky-200 bg-sky-50 dark:border-sky-500/20 dark:bg-sky-500/10' },
    { time: '۱۷:۰۰', updatedTime: '۱۷:۳۰', title: 'مرور درس‌ها', tone: 'border-violet-200 bg-violet-50 dark:border-violet-500/20 dark:bg-violet-500/10' },
  ];
  return (
    <div className="mx-auto w-full max-w-sm rounded-2xl border border-slate-200 bg-white/90 p-3 shadow-soft dark:border-slate-800 dark:bg-slate-900/80">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">برنامۀ امروز</span>
        <Chip tone="rose"><AlertTriangle size={12} /> مهمان رسید؛ ۱۵:۳۰</Chip>
      </div>
      <div className="space-y-1.5">
        {tasks.map((task, index) => (
          <motion.div
            key={task.title}
            className={cx('flex items-center gap-2 rounded-lg border px-2.5 py-1.5', task.tone)}
            initial={{ opacity: 0, x: 0 }}
            animate={{ opacity: [0.72, 1, 0.72] }}
            transition={{ delay: index * 0.2, duration: 1.8, repeat: Infinity }}
          >
            <span className="flex w-11 shrink-0 flex-col text-[9px] font-semibold leading-3 text-slate-500" dir="ltr">
              <span className={index > 0 ? 'line-through opacity-60' : ''}>{task.time}</span>
              {task.updatedTime && <motion.span className="text-rose-600 dark:text-rose-300" initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 1] }} transition={{ delay: 1 + index * 0.3, duration: 0.4 }}>{task.updatedTime}</motion.span>}
            </span>
            <span className="min-w-0 flex-1 truncate text-[11px] font-semibold text-slate-700 dark:text-slate-200">{task.title}</span>
            {index > 0 && <span className="shrink-0 text-[9px] text-rose-500">زمان جابه‌جا شد</span>}
          </motion.div>
        ))}
      </div>
      <motion.p
        className="mt-2 flex items-center justify-center gap-1 text-[10px] font-medium text-rose-600 dark:text-rose-300"
        animate={{ opacity: [0.55, 1, 0.55] }}
        transition={{ duration: 1.8, repeat: Infinity }}
      >
        <AlertTriangle size={12} /> زمان‌بندی قبلی دیگر با اتفاق جدید جور نیست
      </motion.p>
    </div>
  );
}

// این گروه از انیمیشن‌ها به سردرگمی، کارهای بی‌هدف و نیاز به حفظ برنامۀ ثابت می‌پردازند.
function QuestionMarks() {
  const questions = [
    { x: -70, y: -30, delay: 0, size: 'text-4xl' },
    { x: 70, y: -40, delay: 0.2, size: 'text-5xl' },
    { x: -60, y: 40, delay: 0.4, size: 'text-3xl' },
    { x: 80, y: 50, delay: 0.6, size: 'text-4xl' },
    { x: 0, y: 0, delay: 0.8, size: 'text-6xl' },
  ];

  return (
    <div className="relative mx-auto h-48 w-full max-w-sm">
      
      {questions.map((q, i) => (
        <motion.div
          key={i}
          className={cx('absolute font-black text-sky-400/80', q.size)}
          style={{ left: '50%', top: '40%' }}
          initial={{ x: 0, y: 0, scale: 0, opacity: 0, rotate: 0 }}
          animate={{
            x: q.x,
            y: q.y,
            scale: [0, 1.4, 1],
            opacity: [0, 1, 0.8],
            rotate: [0, 15, -15, 0],
          }}
          transition={{ delay: q.delay, duration: 0.8, ease: 'backOut' }}
        >
          ?
        </motion.div>
      ))}

<motion.p
        className="absolute inset-x-0 bottom-0 text-center text-[14px] font-semibold text-sky-600 dark:text-sky-400"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.6, duration: 0.5 }}
      >
        از کجا شروع کنم؟
      </motion.p>
      
    </div>
  );
}

function OrphanTasks() {
  const tasks = ['ورزش', 'مطالعه', 'پروژه', 'زبان'];
  return (
    <div className="mx-auto w-full max-w-sm space-y-1.5">
      {tasks.map((t, i) => (
        <motion.div
          key={t}
          className="flex items-center gap-2 rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 p-2 dark:border-slate-700 dark:bg-slate-900/50"
          initial={{ opacity: 0, x: -30, rotate: -3 }}
          animate={{
            opacity: 1,
            x: [0, -4, 4, -3, 3, 0],
            rotate: [-3, 2, -2, 1, 0],
          }}
          transition={{
            delay: i * 0.15,
            duration: 0.6,
            x: { delay: i * 0.15 + 0.4, duration: 2, repeat: Infinity, repeatDelay: 1 },
          }}
        >
          <CircleDot size={13} className="text-slate-400" />
          <span className="text-[11px] text-slate-500">{t}</span>
          <span className="ml-auto text-[10px] text-slate-400">؟</span>
        </motion.div>
      ))}
    </div>
  );
}

function OpenLock() {
  return (
    <motion.div
      className="relative mx-auto flex items-center justify-center"
      animate={{ rotate: [-8, 8, -8] }}
      transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
    >
      <motion.div
        animate={{
          scale: [1, 1.05, 1],
          filter: [
            'drop-shadow(0 0 0px rgba(244,63,94,0))',
            'drop-shadow(0 0 25px rgba(244,63,94,0.6))',
            'drop-shadow(0 0 0px rgba(244,63,94,0))',
          ],
        }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        <Unlock size={90} className="text-rose-400" strokeWidth={1.5} />
      </motion.div>
      <motion.div
        className="absolute -right-2 -top-2 rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-bold text-white shadow-lg"
        animate={{ scale: [1, 1.15, 1] }}
        transition={{ duration: 1.5, repeat: Infinity }}
      >
        ناامن
      </motion.div>
    </motion.div>
  );
}

// از این بخش به بعد تصویرهای راه‌حل معرفی می‌شوند؛ هر کامپوننت یک ادعای اسلاید را نشان می‌دهد.
function LockingFixed() {
  const dayPlan = [
    { time: '۰۸:۰۰–۱۴:۰۰', title: 'مدرسه', label: 'تعهد ثابت', fixed: true },
    { time: '۱۵:۰۰–۱۵:۴۵', title: 'مطالعه زیست', label: 'در زمان آزاد', fixed: false },
    { time: '۱۶:۰۰–۱۷:۰۰', title: 'کلاس زبان', label: 'تعهد ثابت', fixed: true },
    { time: '۱۷:۳۰–۱۸:۰۰', title: 'مرور درس', label: 'در زمان آزاد', fixed: false },
  ];
  return (
    <div className="mx-auto w-full max-w-sm rounded-2xl border border-slate-200 bg-white/90 p-3 shadow-soft dark:border-slate-800 dark:bg-slate-900/90">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">برنامه روزانه</span>
        <motion.span className="flex items-center gap-1 text-[9px] font-semibold text-emerald-700 dark:text-emerald-300" initial={{ opacity: 0, y: -3 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.3 }}>
          <Lock size={10} /> تعهدهای ثابت حفظ شدند
        </motion.span>
      </div>
      <div className="space-y-1.5">
      {dayPlan.map((item, i) => (
        <motion.div
          key={item.title}
          className={cx('flex min-w-0 items-center gap-2 rounded-lg border px-2 py-1.5', item.fixed ? 'border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800' : 'border-cyan-200/70 bg-cyan-50 dark:border-cyan-900/70 dark:bg-cyan-950/40')}
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.35 + i * 0.18, duration: 0.35 }}
        >
          <span className={cx('h-6 w-1 shrink-0 rounded-full', item.fixed ? 'bg-slate-400' : 'bg-cyan-500')} />
          <span className="min-w-0 flex-1 truncate text-[10px] font-bold text-slate-700 dark:text-slate-100">{item.title}</span>
          <span dir="ltr" className="shrink-0 text-[9px] tabular-nums text-slate-500 dark:text-slate-400">{item.time}</span>
          <span className={cx('hidden shrink-0 text-[8px] sm:inline', item.fixed ? 'text-slate-500' : 'text-cyan-700 dark:text-cyan-300')}>{item.label}</span>
        </motion.div>
      ))}
      </div>
    </div>
  );
}

// برنامۀ باقی‌مانده را بعد از یک وقفه، با زمان‌های تازه و حفظ حق انتخاب کاربر نمایش می‌دهد.
function ReplannedSchedule() {
  const tasks = [
    { oldTime: '۱۶:۰۰', newTime: '۱۶:۳۰', title: 'تمرین زبان', tone: 'bg-sky-500' },
    { oldTime: '۱۷:۰۰', newTime: '۱۷:۳۰', title: 'مرور درس‌ها', tone: 'bg-violet-500' },
  ];
  return (
    <div className="mx-auto w-full max-w-sm rounded-2xl border border-slate-200 bg-white/90 p-3 shadow-soft dark:border-slate-800 dark:bg-slate-900/80">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">برنامۀ پیشنهادی</span>
        <Chip tone="emerald"><Check size={12} /> قابل تغییر</Chip>
      </div>
      <div className="space-y-1.5">
        {tasks.map((task, i) => (
        <motion.div
          key={task.title}
          className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 dark:border-slate-700 dark:bg-slate-800/70"
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.25, duration: 0.45 }}
        >
          <span className={cx('h-7 w-1.5 shrink-0 rounded-full', task.tone)} />
          <span className="min-w-0 flex-1 truncate text-[11px] font-semibold text-slate-700 dark:text-slate-200">{task.title}</span>
          <span className="flex shrink-0 items-center gap-1 text-[9px] text-slate-500" dir="ltr">
            <span className="line-through opacity-60">{task.oldTime}</span>
            <ArrowRight size={10} />
            <strong className="text-brand-700 dark:text-brand-300">{task.newTime}</strong>
          </span>
        </motion.div>
      ))}
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
        <Chip tone="sky"><Check size={11} /> جابه‌جایی کارها</Chip>
        <Chip tone="violet">انتقال یک کار به فردا</Chip>
        <span className="text-[9px] text-slate-500">تصمیم با توست</span>
      </div>
    </div>
  );
}

function SmartArrange() {
  const blocks = [
    { color: 'bg-rose-400', w: '100%' },
    { color: 'bg-amber-400', w: '85%' },
    { color: 'bg-emerald-400', w: '75%' },
    { color: 'bg-rose-400', w: '95%' },
    { color: 'bg-amber-400', w: '80%' },
  ];
  return (
    <div className="mx-auto w-full max-w-sm space-y-1.5">
      {blocks.map((b, i) => (
        <motion.div
          key={i}
          className={cx('h-7 rounded-lg shadow-sm', b.color)}
          style={{ width: b.w }}
          initial={{ x: -40, opacity: 0, rotate: -5 }}
          animate={{ x: 0, opacity: 1, rotate: 0 }}
          transition={{ delay: i * 0.12, duration: 0.5, type: 'spring', stiffness: 200 }}
        />
      ))}
      <motion.p
        className="pt-1 text-center text-[10px] font-semibold text-emerald-600"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
      >
        ✓ بر اساس انرژی چیده شد
      </motion.p>
    </div>
  );
}

// نمایش اتصال کارهای روزانه به هدف‌های بزرگ‌تر.
function ConnectingGoals() {
  const containerRef = useRef(null);
  const goalRefs = useRef([]);
  const taskRefs = useRef([]);
  const [geometry, setGeometry] = useState({ width: 0, height: 0, lines: [] });

const links = [
    { task: 0, goal: 0 },
    { task: 2, goal: 0 },
    { task: 3, goal: 1 },
    { task: 1, goal: 1 },
  ];

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const measure = () => {
      const bounds = container.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;

      const lines = links.map(({ task, goal }) => {
        const taskRect = taskRefs.current[task]?.getBoundingClientRect();
        const goalRect = goalRefs.current[goal]?.getBoundingClientRect();
        if (!taskRect || !goalRect) return null;

const taskCenter = {
          x: taskRect.left + taskRect.width / 2 - bounds.left,
          y: taskRect.top + taskRect.height / 2 - bounds.top,
        };
        const goalCenter = {
          x: goalRect.left + goalRect.width / 2 - bounds.left,
          y: goalRect.top + goalRect.height / 2 - bounds.top,
        };

const dx = goalCenter.x - taskCenter.x;
        const dy = goalCenter.y - taskCenter.y;
        const length = Math.hypot(dx, dy) || 1;
        const ux = dx / length;
        const uy = dy / length;

const taskEdge = {
          x: taskCenter.x,
          y: taskCenter.y - taskRect.height / 2,
        };

const goalEdge = {
          x: goalCenter.x,
          y: goalCenter.y,
        };

const angle = Math.abs(Math.atan2(dy, dx));
        const isMostlyHorizontal = angle < Math.PI / 6 || angle > (5 * Math.PI) / 6;

        if (isMostlyHorizontal) {
          const dirX = Math.sign(dx) || 1;
          return {
            x1: taskCenter.x + dirX * (taskRect.width / 2),
            y1: taskCenter.y,
            x2: goalCenter.x - dirX * (goalRect.width / 2),
            y2: goalCenter.y,
          };
        }

return {
          x1: taskEdge.x,
          y1: taskEdge.y,
          x2: goalEdge.x,
          y2: goalEdge.y,
        };
      });

      setGeometry({ width: bounds.width, height: bounds.height, lines });
    };

const initialMeasure = window.setTimeout(measure, 800);

const observer = new ResizeObserver(measure);
    observer.observe(container);
    goalRefs.current.forEach((element) => element && observer.observe(element));
    taskRefs.current.forEach((element) => element && observer.observe(element));

    window.addEventListener('resize', measure);

    return () => {
      observer.disconnect();
      window.clearTimeout(initialMeasure);
      window.removeEventListener('resize', measure);
    };
  }, []);

  return (
    <div ref={containerRef} className="relative mx-auto h-40 w-full max-w-sm">
      
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox={`0 0 ${geometry.width || 1} ${geometry.height || 1}`}
        preserveAspectRatio="none"
      >
        {geometry.lines.map((line, i) => {
          if (!line) return null;
          return (
            <motion.line
              key={i}
              x1={line.x1}
              y1={line.y1}
              x2={line.x2}
              y2={line.y2}
              stroke="rgb(99 102 241)"
              strokeWidth="2"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 0.62 }}
              transition={{ delay: 0.55 + i * 0.15, duration: 0.55 }}
            />
          );
        })}
      </svg>

<div className="absolute inset-x-0 top-0 flex justify-around px-8">
        {['هدف ۱', 'هدف ۲'].map((g, i) => (
          <motion.div
            ref={(element) => {
              goalRefs.current[i] = element;
            }}
            key={g}
            className="grid h-11 w-11 place-items-center rounded-full bg-brand-500 text-[9px] font-bold text-white shadow-lg shadow-brand-500/40"
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ delay: i * 0.2, type: 'spring', stiffness: 200 }}
          >
            {g}
          </motion.div>
        ))}
      </div>

<div className="absolute inset-x-0 bottom-0 flex justify-around px-1">
        {[0, 1, 2, 3].map((i) => (
          <motion.div
            ref={(element) => {
              taskRefs.current[i] = element;
            }}
            key={i}
            className="h-7 w-10 rounded-lg bg-emerald-500 shadow-md"
            initial={{ y: 30, opacity: 0, scale: 0.5 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.12, type: 'spring', stiffness: 200 }}
          />
        ))}
      </div>
    </div>
  );
}

// پایان‌بندی معرفی: دادۀ شخصی در اختیار خود کاربر می‌ماند.
function ClosingLock() {
  return (
    <motion.div
      className="relative mx-auto flex items-center justify-center"
      initial={{ rotate: -15, scale: 0.8 }}
      animate={{ rotate: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 150, damping: 12 }}
    >
      <motion.div
        animate={{
          filter: [
            'drop-shadow(0 0 0px rgba(16,185,129,0))',
            'drop-shadow(0 0 30px rgba(16,185,129,0.6))',
            'drop-shadow(0 0 0px rgba(16,185,129,0))',
          ],
        }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        <Lock size={90} className="text-emerald-500" strokeWidth={1.5} />
      </motion.div>
      <motion.div
        className="absolute -right-2 -top-2 rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-bold text-white shadow-lg"
        initial={{ scale: 0, rotate: -180 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ delay: 0.5, type: 'spring', stiffness: 200 }}
      >
        ✓ امن
      </motion.div>
    </motion.div>
  );
}

// تصویر نهایی خط زمان کامل را برای اسلاید دعوت به شروع می‌سازد.
function CompleteTimeline() {
  const blocks = [
    { color: 'bg-slate-400', h: 28 },
    { color: 'bg-brand-500', h: 24 },
    { color: 'bg-sky-300', h: 14 },
    { color: 'bg-brand-500', h: 24 },
    { color: 'bg-emerald-500', h: 18 },
  ];
  return (
    <motion.div
      className="mx-auto w-full max-w-xs rounded-2xl border border-slate-200 bg-white p-3 shadow-3d dark:border-slate-800 dark:bg-slate-900"
      initial={{ rotateX: 12, rotateY: -12 }}
      animate={{ rotateX: [12, 0, 12], rotateY: [-12, 12, -12] }}
      transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
    >
      <div className="space-y-1">
        {blocks.map((b, i) => (
          <motion.div
            key={i}
            className={cx('rounded-lg shadow-sm', b.color)}
            style={{ height: b.h }}
            initial={{ scaleX: 0, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{ delay: i * 0.1, duration: 0.5, ease: 'easeOut' }}
          />
        ))}
      </div>
      <motion.div
        className="mt-2 flex items-center gap-1.5 text-[10px] font-bold text-emerald-600"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1 }}
      >
        <Check size={11} /> برنامۀ واقعی، ساخته شد
      </motion.div>
    </motion.div>
  );
}

// این دو نگاشت، نام‌های ثبت‌شده در SLIDES را به کامپوننت تصویر مربوط تبدیل می‌کنند.
function ProblemAnimation({ type }) {
  switch (type) {
    case 'before-after': return <BeforeAfterAnimation />;
    case 'breaking-program': return <BreakingProgram />;
    case 'fading-calendar': return <FadingCalendar />;
    case 'disrupted-schedule': return <DisruptedSchedule />;
    case 'question-marks': return <QuestionMarks />;
    case 'orphan-tasks': return <OrphanTasks />;
    case 'open-lock': return <OpenLock />;
    default: return null;
  }
}

function SolutionAnimation({ type }) {
  switch (type) {
    case 'locking-fixed': return <LockingFixed />;
    case 'splitting-task': return <SplittingTask />;
    case 'replanned-schedule': return <ReplannedSchedule />;
    case 'smart-arrange': return <SmartArrange />;
    case 'connecting-goals': return <ConnectingGoals />;
    case 'closing-lock': return <ClosingLock />;
    case 'complete-timeline': return <CompleteTimeline />;
    default: return null;
  }
}

// معرفی مرحله‌ای محصول را پیش از ورود به صفحۀ اصلی نمایش می‌دهد.
export default function PreLanding({ onComplete, onSkip }) {
  // slide شمارۀ صفحۀ جاری است و showClaim پاسخ آن صفحه را پس از مکث نشان می‌دهد.
  const [slide, setSlide] = useState(0);
  const [showClaim, setShowClaim] = useState(false);

  const currentSlide = SLIDES[slide];
  const isLast = slide === SLIDES.length - 1;
  const hasClaim = !!currentSlide.claim;

  // برای هر اسلاید زمان‌سنج جدا ساخته می‌شود؛ تغییر اسلاید، زمان‌سنج قبلی را پاک می‌کند.
  useEffect(() => {
    setShowClaim(false);
    if (!currentSlide.claim) return;
    const timer = setTimeout(() => setShowClaim(true), 5000);
    return () => clearTimeout(timer);
  }, [slide, currentSlide.claim]);

  // در اسلاید پایانی، ادامه‌دادن معرفی را تمام می‌کند؛ در بقیۀ اسلایدها فقط شماره جلو می‌رود.
  const next = () => isLast ? onComplete() : setSlide(slide + 1);
  const prev = () => slide > 0 && setSlide(slide - 1);

  return (
    <div
      className={cx(
        'app-visual-shell app-intro-shell relative flex h-app flex-col overflow-hidden bg-gradient-to-br transition-colors duration-700',
        ACCENT_BG[currentSlide.accent]
      )}
    >
      <FloatingParticles />

<header className="relative z-10 mx-auto flex w-full max-w-5xl shrink-0 items-center justify-between px-4 py-2 sm:px-5 sm:py-3">
        <Brand size="sm" />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <span className="text-xs text-slate-400">
            {slide + 1} از {SLIDES.length}
          </span>
          <Button variant="ghost" size="sm" onClick={onSkip} className="!text-slate-400">
            <X size={14} />
            رد کردن
          </Button>
        </div>
      </header>

<main className="relative z-10 flex min-h-0 flex-1 items-center justify-center overflow-hidden px-4 py-2 sm:px-5 sm:py-3">
        <AnimatePresence mode="wait">
          <motion.div
            key={slide}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.4, ease: [0.2, 0.8, 0.2, 1] }}
            className="mx-auto w-full max-w-2xl py-1"
          >
            <div className="flex flex-col items-center text-center">
              
              <motion.h1
                className="text-2xl font-extrabold leading-tight tracking-tight text-slate-900 dark:text-white sm:text-3xl md:text-4xl"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1, duration: 0.5 }}
              >
                {currentSlide.question}
              </motion.h1>

<div className="mt-3 flex justify-center gap-1.5">
                {SLIDES.map((_, i) => (
                  <motion.div
                    key={i}
                    className={cx(
                      'h-1 rounded-full transition-all',
                      i === slide ? 'w-8 bg-brand-500' : i < slide ? 'w-1.5 bg-brand-400/60' : 'w-1.5 bg-slate-300/60'
                    )}
                    layout
                  />
                ))}
              </div>

<div className="mt-4 flex w-full items-center justify-center">
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.25, duration: 0.5 }}
                  className="prelanding-visual prelanding-problem-visual flex w-full justify-center"
                >
                  <ProblemAnimation type={currentSlide.problemAnimation} />
                </motion.div>
              </div>

{hasClaim && !showClaim && (
                <motion.p
                  className="mt-4 text-[11px] text-slate-400"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0.4, 1, 0.4] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  ⏱ یک لحظه صبر کن…
                </motion.p>
              )}

<AnimatePresence>
                {hasClaim && showClaim && (
                  <motion.div
                    initial={{ opacity: 0, y: 20, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}
                    className="mt-3 w-full"
                  >
                    <div className="mx-auto max-w-md rounded-2xl border-2 border-dashed border-slate-200 bg-white/80 p-4 text-center shadow-3d backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80">
                      <motion.div
                        className={cx(
                          'mx-auto mb-2 grid h-10 w-10 place-items-center rounded-2xl bg-slate-100 dark:bg-slate-800',
                          ACCENT_TEXT[currentSlide.accent]
                        )}
                        initial={{ scale: 0, rotate: -180 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{ type: 'spring', stiffness: 200 }}
                      >
                        {currentSlide.icon && <currentSlide.icon size={18} />}
                      </motion.div>

                      <p className="text-sm font-extrabold text-slate-800 dark:text-slate-100 sm:text-base">
                        {currentSlide.claim}
                      </p>

                        <div className="prelanding-visual prelanding-solution-visual mt-2 flex justify-center">
                        <SolutionAnimation type={currentSlide.solutionAnimation} />
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </AnimatePresence>
      </main>

<div className="relative z-10 mx-auto flex w-full max-w-3xl shrink-0 items-center justify-between px-4 py-2 sm:px-5 sm:py-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={prev}
          disabled={slide === 0}
          className={slide === 0 ? 'invisible' : ''}
        >
          <ArrowRight size={14} />
          قبلی
        </Button>

        <Button
          size="lg"
          onClick={next}
          className={cx('min-w-[140px]', isLast && 'bg-emerald-600 hover:bg-emerald-500 shadow-glow')}
        >
          {isLast ? (
            <>
              <Sparkles size={18} />
              بزن بریم
            </>
          ) : (
            <>
              بعدی
              <ArrowLeft size={16} />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
