// ===================================
// 📦 Landing — صفحۀ معرفی اصلی
// ===================================
// این فایل صفحۀ اول محصول رو پس از PreLanding نشان می‌دهد و کاربر
// از اینجا می‌تواند مسیرش رو انتخاب کند:
//   - «شروع کنیم»: رفتن به onboarding
//   - «معرفی اولیه»: دیدن دوبارۀ PreLanding
//
// بخش‌های تصویری و نمایشی (HeroCard و DisruptionDemo) داخل همین فایل‌اند
// و state یا دادۀ اصلی برنامه رو تغییر نمی‌دهند تا منطق ذخیره‌سازی
// در AppContext جدا بماند.
// ===================================

import React, { useState } from 'react';
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'framer-motion';
import {
  ArrowLeft,
  ArrowUpLeft,
  BrainCircuit,
  CalendarClock,
  CalendarPlus,
  Check,
  ChevronDown,
  Clock3,
  Focus,
  ListChecks,
  Moon,
  MousePointer2,
  Play,
  RotateCcw,
  Scissors,
  ShieldCheck,
  Sparkles,
  Sunrise,
  Target,
  UserRound,
  Zap,
} from 'lucide-react';
import { Brand, Button, ThemeToggle, cx } from './ui';
import { useApp } from '../store/AppContext';

const schedule = [
  { time: '۰۸:۰۰', title: 'مدرسه', meta: 'رویداد ثابت', kind: 'fixed', duration: 'تا ۱۴:۰۰' },
  { time: '۱۵:۰۰', title: 'مطالعۀ زیست', meta: 'پارت ۱ از ۲', kind: 'focus', duration: '۴۵ دقیقه' },
  { time: '۱۵:۴۵', title: 'استراحت کوتاه', meta: 'بازیابی انرژی', kind: 'break', duration: '۱۵ دقیقه' },
  { time: '۱۶:۰۰', title: 'تمرین زبان', meta: 'پارت ۱ از ۱', kind: 'learn', duration: '۳۰ دقیقه' },
  { time: '۱۶:۳۰', title: 'مرور زیست', meta: 'پارت ۲ از ۲', kind: 'focus', duration: '۲۰ دقیقه' },
  { time: '۱۷:۰۰', title: 'آماده‌سازی فردا', meta: 'کار کوتاه', kind: 'learn', duration: '۱۵ دقیقه' },
];

const steps = [
  { icon: UserRound, title: 'شرایطت رو می‌شناسد', desc: 'زمان خواب، درس و تعهدهای ثابتت رو وارد می‌کنی.' },
  { icon: CalendarPlus, title: 'روزت رو می‌چینه', desc: 'کارها رو با زمان و انرژی واقعی تو هماهنگ می‌کنه.' },
  { icon: Target, title: 'هدف‌ها رو روشن می‌کنه', desc: 'هر کار می‌تونه بخشی از یک هدف بزرگ‌تر باشد.' },
  { icon: ListChecks, title: 'با روزت همراه می‌مونه', desc: 'پیشرفتت رو ثبت می‌کنی و برنامه رو بازبینی می‌کنی.' },
];

const features = [
  { icon: CalendarClock, code: '01', title: 'برنامه‌ای که جا باز می‌کند', desc: 'درس، کلاس و استراحت رو کنار هم می‌چیند تا برنامه با زندگی واقعی قابل اجرا بماند.', accent: 'cyan', visual: 'timeline' },
  { icon: BrainCircuit, code: '02', title: 'هماهنگ با انرژی تو', desc: 'برای کارها پارت می‌سازد و بین تلاش و بازیابی، تعادل نگه می‌دارد.', accent: 'blue', visual: 'energy' },
  { icon: Focus, code: '03', title: 'پیشرفت قابل دیدن', desc: 'نتیجۀ هر پارت رو ثبت کن تا تصویر دقیق‌تری از روندت داشته باشی.', accent: 'purple', visual: 'progress' },
  { icon: ShieldCheck, code: '04', title: 'انتخاب با خودت است', desc: 'وقتی برنامه تغییر می‌کنه، گزینه‌ها رو می‌بینی و خودت تصمیم می‌گیری.', accent: 'cyan', visual: 'choices' },
];

// مختصات اشاره‌گر روی خود کارت نگه داشته می‌شود تا Spotlight بدون رندر دوباره جابه‌جا شود.
function updateSpotlight(event) {
  const bounds = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty('--spot-x', `${((event.clientX - bounds.left) / bounds.width) * 100}%`);
  event.currentTarget.style.setProperty('--spot-y', `${((event.clientY - bounds.top) / bounds.height) * 100}%`);
}

// در کارت‌ها نور و چرخش محدود با اشاره‌گر حرکت می‌کند؛ دامنۀ کم مانع سرگیجه و لرزش می‌شود.
function updateCardInteraction(event) {
  updateSpotlight(event);
  if (event.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const bounds = event.currentTarget.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width - 0.5;
  const y = (event.clientY - bounds.top) / bounds.height - 0.5;
  event.currentTarget.style.setProperty('--tilt-x', `${x * 2.4}deg`);
  event.currentTarget.style.setProperty('--tilt-y', `${-y * 2.4}deg`);
  event.currentTarget.style.setProperty('--card-lift', '-4px');
}

function resetCardInteraction(event) {
  event.currentTarget.style.setProperty('--tilt-x', '0deg');
  event.currentTarget.style.setProperty('--tilt-y', '0deg');
  event.currentTarget.style.setProperty('--card-lift', '0px');
}

function MagneticButton({ children, className, ...props }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const reduceMotion = useReducedMotion();
  const springX = useSpring(x, { stiffness: 260, damping: 18 });
  const springY = useSpring(y, { stiffness: 260, damping: 18 });

  const move = (event) => {
    if (reduceMotion || event.pointerType !== 'mouse') return;
    const rect = event.currentTarget.getBoundingClientRect();
    x.set(((event.clientX - rect.left) / rect.width - 0.5) * 7);
    y.set(((event.clientY - rect.top) / rect.height - 0.5) * 5);
  };
  const reset = () => { x.set(0); y.set(0); };

  return (
    <motion.div style={{ x: springX, y: springY }} onPointerMove={move} onPointerLeave={reset}>
      <Button className={className} {...props}>{children}</Button>
    </motion.div>
  );
}

function ProductScene() {
  const reduceMotion = useReducedMotion();
  const rotateXValue = useMotionValue(0);
  const rotateYValue = useMotionValue(0);
  const rotateX = useSpring(rotateXValue, { stiffness: 140, damping: 24 });
  const rotateY = useSpring(rotateYValue, { stiffness: 140, damping: 24 });
  const handlePointerMove = (event) => {
    if (event.pointerType !== 'mouse' || reduceMotion) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;
    event.currentTarget.style.setProperty('--spot-x', `${x * 100}%`);
    event.currentTarget.style.setProperty('--spot-y', `${y * 100}%`);
    rotateXValue.set((0.5 - y) * 5);
    rotateYValue.set((x - 0.5) * 7);
  };

  const resetTilt = () => { rotateXValue.set(0); rotateYValue.set(0); };
  return (
    <div className="scene-stage relative mx-auto w-full max-w-[700px] [perspective:1400px]">
      <div className="scene-orbit scene-orbit-one" aria-hidden="true" />
      <div className="scene-orbit scene-orbit-two" aria-hidden="true" />
      <motion.div
        className="product-scene relative mx-auto w-full max-w-[620px]"
        style={{ rotateX, rotateY }}
        animate={reduceMotion ? undefined : { y: [0, -3, 0] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        onPointerMove={handlePointerMove}
        onPointerLeave={resetTilt}
        data-cursor="interactive"
      >
        <div className="scene-window-top">
          <div className="flex items-center gap-2">
            <span className="scene-live-dot" />
            <span className="text-xs font-semibold text-slate-300">برنامۀ امروز</span>
          </div>
          <span className="scene-date">نمای نمونه</span>
        </div>

        <div className="scene-summary">
          <div>
            <p className="text-xs text-slate-400">یک قدم در هر نوبت</p>
            <p className="mt-1 text-xl font-extrabold text-white">روزت مسیر دارد<span className="text-cyan-300">...</span></p>
          </div>
          <div className="scene-progress-ring"><span>۶۵٪</span></div>
        </div>

        <div className="scene-timeline">
          <div className="scene-time-rail" aria-hidden="true">
            <span>۱۴:۰۰</span><span>۱۵:۰۰</span><span>۱۶:۰۰</span><span>۱۷:۰۰</span>
          </div>
          <div className="scene-activity-list">
            {schedule.map((item, index) => (
              <motion.div
                key={item.title}
                className={`scene-activity scene-activity-${item.kind}`}
                initial={reduceMotion ? false : { opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: reduceMotion ? 0 : 0.2 + index * 0.12, duration: 0.5 }}
              >
                <span className="scene-activity-time">{item.time}</span>
                <span className="scene-activity-mark" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-white">{item.title}</span>
                  <span className="mt-1 block text-[10px] text-slate-400">{item.meta}</span>
                </span>
                <span className="hidden shrink-0 text-[10px] text-slate-400 sm:block">{item.duration}</span>
              </motion.div>
            ))}
          </div>
        </div>

        <div className="scene-bottomline">
          <div className="flex items-center gap-2"><Sparkles size={14} className="text-cyan-300" /><span>برنامه با زمان استراحت هماهنگ شده</span></div>
          <span className="scene-bottom-badge"><Check size={12} /> متعادل</span>
        </div>
      </motion.div>

      <motion.div className="scene-float-card scene-float-card-top" animate={reduceMotion ? undefined : { y: [0, -11, 0] }} transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}>
        <span className="scene-float-icon"><Target size={16} /></span>
        <span><strong>هدف امروز</strong><small>۳ پارت برنامه‌ریزی شد</small></span>
      </motion.div>
      <motion.div className="scene-float-card scene-float-card-bottom" animate={reduceMotion ? undefined : { y: [0, 11, 0] }} transition={{ duration: 5.3, repeat: Infinity, ease: 'easeInOut' }}>
        <span className="scene-float-icon scene-float-icon-green"><Clock3 size={16} /></span>
        <span><strong>زمان آزاد</strong><small>۴۵ دقیقه برای خودت</small></span>
      </motion.div>

    </div>
  );
}

function FeatureVisual({ type }) {
  return (
    <div className="feature-visual" aria-hidden="true">
      {type === 'timeline' && <div className="mini-timeline"><span className="mini-timeline-label">۱۴:۰۰</span><i /><b /><i /><b /><i /></div>}
      {type === 'energy' && <div className="mini-energy"><span style={{ height: '35%' }} /><span style={{ height: '60%' }} /><span style={{ height: '44%' }} /><span style={{ height: '82%' }} /><span style={{ height: '55%' }} /><span style={{ height: '70%' }} /></div>}
      {type === 'progress' && <div className="mini-progress"><div className="mini-progress-ring"><Check size={16} /></div><span><b>پارت ۲</b><i><em /></i></span></div>}
      {type === 'choices' && <div className="mini-choices"><span><Moon size={15} /> شب‌بیداری</span><span><Scissors size={15} /> جمع‌وجور</span><span><Sunrise size={15} /> سحرخیزی</span></div>}
    </div>
  );
}

function ScheduleSimulator() {
  const [delay, setDelay] = useState(120);
  const [isReplanned, setIsReplanned] = useState(false);
  const [choice, setChoice] = useState('');
  const options = [
    { id: 'keep', label: 'حفظ کارها', icon: ShieldCheck, detail: 'کارها می‌مونن؛ پایان روز کمی دیرتر میشه.' },
    { id: 'compact', label: 'جمع‌وجور کردن', icon: Scissors, detail: 'کارهای انعطاف‌پذیر کوتاه‌تر میشن.' },
    { id: 'move', label: 'انتقال یک کار', icon: CalendarPlus, detail: 'یک کار به زمان دیگری منتقل میشه.' },
  ];

  const recalculate = (minutes) => {
    setDelay(minutes);
    setIsReplanned(false);
    setChoice('');
  };

  const choose = (option) => {
    setChoice(option.id);
    setIsReplanned(true);
  };

  const timeOffsets = choice === 'compact'
    ? [0, 35, 50, 65]
    : choice === 'move'
      ? [0, 60, null, 80]
      : [0, 60, 105, 120];
  const times = timeOffsets.map((offset) => {
    if (offset === null) return '—';
    const total = (15 * 60) + (isReplanned ? delay : 0) + offset;
    const hour = String(Math.floor(total / 60) % 24).padStart(2, '0');
    const minute = String(total % 60).padStart(2, '0');
    return `${hour}:${minute}`.replace(/[0-9]/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);
  });

  return (
    <div className="simulator-card">
      <div className="simulator-heading">
        <div className="simulator-icon"><RotateCcw size={17} /></div>
        <div><p className="text-sm font-bold text-white">از برنامه عقب افتادم</p><p className="mt-1 text-xs text-slate-400">ببینیم ادامۀ روز چه شکلی میشه</p></div>
      </div>

      <div className="simulator-controls" aria-label="میزان تأخیر">
        {[30, 60, 120].map((minutes) => (
          <button key={minutes} className={cx('simulator-delay', delay === minutes && 'simulator-delay-active')} onClick={() => recalculate(minutes)}>
            {minutes === 120 ? '۲ ساعت' : `${minutes} دقیقه`}
          </button>
        ))}
      </div>

      <div className="simulator-workspace">
        <div className="simulator-list">
          {[
            { title: 'مطالعۀ زیست', kind: 'focus' },
            { title: 'استراحت', kind: 'break' },
            { title: 'تمرین زبان', kind: 'learn' },
            { title: 'مرور ریاضی', kind: 'soft' },
          ].map((item, index) => (
            <motion.div key={item.title} layout className={`simulator-task simulator-task-${item.kind} ${isReplanned && choice === 'move' && index === 2 ? 'simulator-task-moved' : ''}`}>
              <span className="simulator-task-time">{times[index]}</span>
              <span className="simulator-task-dot" />
              <span className="min-w-0 flex-1 truncate">{item.title}</span>
              {isReplanned && index === 2 && choice === 'move' && <span className="simulator-moved-tag">منتقل شد</span>}
            </motion.div>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {delay > 0 && !isReplanned && (
            <motion.div key="choices" className="simulator-options" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }}>
              <span className="simulator-options-label">کدام راه رو ترجیح می‌دهی؟</span>
              {options.map((option) => (
                <button key={option.id} onClick={() => choose(option)} className="simulator-option">
                  <option.icon size={14} /><span>{option.label}</span><ArrowUpLeft size={13} className="mr-auto opacity-45" />
                </button>
              ))}
            </motion.div>
          )}
          {isReplanned && (
            <motion.div key="result" className="simulator-result" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <span className="simulator-result-check"><Check size={15} /></span>
              <div><strong>برنامه دوباره چیده شد</strong><p>{options.find((option) => option.id === choice)?.detail}</p></div>
              <button aria-label="شروع دوبارۀ شبیه‌سازی" onClick={() => recalculate(0)}><RotateCcw size={14} /></button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <p className="simulator-note"><Sparkles size={13} /> این یک شبیه‌سازی نمایشی است؛ برنامۀ ذخیره‌شده تغییر نمی‌کند.</p>
    </div>
  );
}

export default function Landing({ onStart, onShowPreLanding }) {
  const { state } = useApp();
  const reduceMotion = useReducedMotion();
  const reveal = reduceMotion
    ? { initial: false, whileInView: { opacity: 1, y: 0 } }
    : { initial: { opacity: 0, y: 22 }, whileInView: { opacity: 1, y: 0 } };

  return (
    <div className={cx('falgon-marketing min-h-app overflow-x-clip bg-[#070b13] text-slate-100', state.theme === 'light' && 'falgon-marketing-light')}>
      <div className="marketing-grid" aria-hidden="true" />
      <div className="marketing-glow marketing-glow-top" aria-hidden="true" />
      <div className="marketing-glow marketing-glow-middle" aria-hidden="true" />

      <header className="marketing-header sticky top-0 z-40">
        <div className="mx-auto grid max-w-7xl grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2 px-4 py-2 sm:px-8 lg:gap-x-5 lg:py-3">
          <a href="#top" aria-label="فالگون، رفتن به بالای صفحه" className="col-start-1 row-start-1 rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300"><img src="/Falgon/logo.png" alt="فالگون" className="h-12 w-12 object-contain sm:h-14 sm:w-14" /></a>
          <nav className="marketing-nav col-span-3 row-start-2 flex min-w-0 flex-wrap items-center justify-start gap-x-5 gap-y-1 py-1 text-sm font-semibold text-slate-400 sm:gap-x-7 lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:flex-nowrap lg:justify-self-center lg:gap-6" aria-label="ناوبری اصلی">
            <a href="#top" className="marketing-nav-link">خانه</a>
            <a href="#how-it-works" className="marketing-nav-link">روش کار</a>
            <a href="#features" className="marketing-nav-link">قابلیت‌ها</a>
            <a href="#recovery" className="marketing-nav-link">بازچینی برنامه</a>
            <a href="#start" className="marketing-nav-link">شروع</a>
          </nav>
          <div className="col-start-3 row-start-1 flex items-center gap-2">
            <ThemeToggle className="marketing-theme-toggle" />
            <MagneticButton size="sm" className="marketing-header-cta" onClick={onStart}>ورود به برنامه <ArrowLeft size={14} /></MagneticButton>
          </div>
        </div>
      </header>

      <main id="top" className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8">
        <section className="marketing-hero grid items-center gap-14 py-16 sm:py-20 lg:min-h-[690px] lg:grid-cols-[0.92fr_1.08fr] lg:gap-10 lg:py-24">
          <motion.div className="relative z-10" {...reveal} transition={{ duration: 0.65 }}>
            <div className="hero-eyebrow"><span className="hero-eyebrow-pulse"><Sparkles size={13} /></span> برنامه‌ریزی همراه با زندگی واقعی</div>
            <h1 className="hero-title mt-6 text-[2.55rem] font-extrabold leading-[1.28] tracking-tight sm:text-5xl lg:text-[3.7rem]">
              برای روزهایی که
              <br />
              <span>طبق برنامه</span> پیش نمی‌روند.
            </h1>
            <p className="mt-6 max-w-xl text-sm leading-8 text-slate-400 sm:text-base">
              فالگون به اندازۀ وقت و انرژی واقعی‌ات برنامه می‌چینه؛ و اگر روز عوض شد، کمک می‌کنه از نو مسیرت رو پیدا کنی.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <MagneticButton size="lg" className="marketing-primary-cta" onClick={onStart}>برنامۀ خودت رو بساز <ArrowLeft size={17} /></MagneticButton>
              <Button size="lg" variant="outline" className="marketing-secondary-cta" onClick={onShowPreLanding}>معرفی اولیه <Sparkles size={16} /></Button>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1.5"><ShieldCheck size={13} className="text-cyan-300" /> بدون ثبت‌نام</span>
              <span className="inline-flex items-center gap-1.5"><ShieldCheck size={13} className="text-cyan-300" /> اطلاعات روی دستگاه خودت</span>
            </div>
            <a href="#how-it-works" className="hero-scroll-hint mt-12 inline-flex items-center gap-2 text-xs text-slate-500">با فالگون آشنا شو <ChevronDown size={14} /></a>
          </motion.div>

          <motion.div className="relative py-6 sm:px-5 lg:px-0" initial={reduceMotion ? false : { opacity: 0, scale: 0.94, x: -18 }} animate={{ opacity: 1, scale: 1, x: 0 }} transition={{ duration: 0.8, delay: 0.16 }}>
            <ProductScene />
          </motion.div>
        </section>

        <section id="how-it-works" className="marketing-section border-t border-white/[0.07] py-20 sm:py-24">
          <motion.div className="mx-auto max-w-2xl text-center" {...reveal} transition={{ duration: 0.6 }}>
            <span className="section-kicker">یک شروع ساده</span>
            <h2 className="section-title mt-4">از شناخت روزت تا یک برنامۀ شدنی</h2>
            <p className="section-description mt-3">تو شرایطت رو میگی؛ فالگون کمک می‌کنه قدم بعدیت روشن‌تر بشه.</p>
          </motion.div>
          <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((item, index) => (
              <motion.article key={item.title} className="step-card spotlight-card" onPointerMove={updateCardInteraction} onPointerLeave={resetCardInteraction} {...reveal} transition={{ duration: 0.5, delay: index * 0.08 }} whileHover={reduceMotion ? undefined : { y: -4 }}>
                <div className="step-card-inner">
                <div className="step-card-top"><span className="step-number">{['۰۱', '۰۲', '۰۳', '۰۴'][index]}</span><span className="step-icon"><item.icon size={17} /></span></div>
                <h3 className="mt-7 text-sm font-bold text-white">{item.title}</h3>
                <p className="mt-2 text-xs leading-6 text-slate-400">{item.desc}</p>
                </div>
              </motion.article>
            ))}
          </div>
        </section>

        <section id="features" className="marketing-section border-t border-white/[0.07] py-20 sm:py-24">
          <motion.div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end" {...reveal} transition={{ duration: 0.55 }}>
            <div><span className="section-kicker">طراحی‌شده برای روزهای واقعی</span><h2 className="section-title mt-4 max-w-2xl">یک برنامۀ روزانه، با جا برای خود زندگی</h2></div>
            <p className="max-w-sm text-sm leading-7 text-slate-400">درس و مسئولیت مهم‌اند؛ استراحت و اتفاق‌های پیش‌بینی‌نشده هم بخشی از روزند.</p>
          </motion.div>
          <div className="mt-10 grid gap-4 md:grid-cols-2">
            {features.map((feature, index) => (
              <motion.article key={feature.code} className={`feature-card feature-card-${feature.accent} spotlight-card`} onPointerMove={updateCardInteraction} onPointerLeave={resetCardInteraction} {...reveal} transition={{ duration: 0.55, delay: index * 0.08 }} whileHover={reduceMotion ? undefined : { y: -4 }}>
                <div className="feature-card-inner">
                <div className="feature-card-copy">
                  <div className="feature-icon"><feature.icon size={19} /></div>
                  <span className="feature-code">{feature.code}</span>
                  <h3 className="mt-5 text-base font-bold text-white">{feature.title}</h3>
                  <p className="mt-2 max-w-sm text-xs leading-6 text-slate-400">{feature.desc}</p>
                </div>
                <FeatureVisual type={feature.visual} />
                </div>
              </motion.article>
            ))}
          </div>
        </section>

        <section id="recovery" className="marketing-section border-t border-white/[0.07] py-20 sm:py-24">
          <div className="grid items-center gap-10 lg:grid-cols-[0.78fr_1.22fr] lg:gap-16">
            <motion.div {...reveal} transition={{ duration: 0.6 }}>
              <span className="section-kicker"><Zap size={12} /> وقتی روز از مسیرش خارج میشه</span>
              <h2 className="section-title mt-5">برنامۀ خوب، بلده دوباره تنظیم بشه.</h2>
              <p className="mt-4 text-sm leading-8 text-slate-400">از برنامه عقب افتادی؟ لازم نیست کل روز رو کنار بگذاری. یکی از راه‌ها رو انتخاب کن و ببین ادامۀ روز چطور تغییر می‌کند.</p>
              <div className="mt-6 space-y-3 text-xs text-slate-400">
                <div className="flex items-center gap-2"><span className="check-mark"><Check size={11} /></span> زمان تازه رو در نظر بگیر</div>
                <div className="flex items-center gap-2"><span className="check-mark"><Check size={11} /></span> بین چند راه خودت انتخاب کن</div>
                <div className="flex items-center gap-2"><span className="check-mark"><Check size={11} /></span> تغییر برنامه رو همان‌جا ببین</div>
              </div>
            </motion.div>
            <motion.div {...reveal} transition={{ duration: 0.6, delay: 0.1 }}><ScheduleSimulator /></motion.div>
          </div>
        </section>

        <section id="start" className="marketing-final-cta my-10 overflow-hidden rounded-[2rem] border border-cyan-300/15 px-6 py-14 text-center sm:px-12 sm:py-16">
          <div className="final-cta-glow" aria-hidden="true" />
          <motion.div className="relative z-10 mx-auto max-w-2xl" {...reveal} transition={{ duration: 0.6 }}>
            <span className="final-cta-icon"><MousePointer2 size={18} /></span>
            <h2 className="section-title mt-5">شروع برنامه‌ریزی، از شناخت روز خودت</h2>
            <p className="mt-3 text-sm leading-7 text-slate-400">چند دقیقه برای گفتن شرایطت؛ بعدش می‌توانی برنامه‌ات رو ببینی و تغییرش بدهی.</p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <MagneticButton size="lg" className="marketing-primary-cta" onClick={onStart}>شروع کنیم <ArrowLeft size={17} /></MagneticButton>
              <Button size="lg" variant="outline" className="marketing-secondary-cta" onClick={onShowPreLanding}>دیدن معرفی اولیه <Play size={15} /></Button>
            </div>
          </motion.div>
        </section>
      </main>

      <footer className="relative z-10 mt-16 border-t border-white/[0.07]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-5 py-7 text-xs text-slate-500 sm:flex-row sm:px-8">
          <Brand className="marketing-brand" size="sm" />
          <span>فالگون؛ برنامه‌ای برای زندگی واقعی.</span>
          <a href="#top" className="marketing-nav-link inline-flex items-center gap-1.5">بازگشت به بالا <ArrowUpLeft size={13} /></a>
        </div>
      </footer>
    </div>
  );
}


