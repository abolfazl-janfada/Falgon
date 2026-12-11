// ===================================
// 📦 Onboarding — ویزارد راه‌اندازی اولیه
// ===================================
// این صفحه اطلاعات لازم برای ساخت اولین برنامه را در چهار مرحله جمع می‌کند:
//   ۱. پروفایل (نام، ساعت بیداری/خواب، شروع هفته، کرونوتایپ، تنظیمات پارت)
//   ۲. رویدادهای ثابت هفتگی (مدرسه، کلاس، ورزش …)
//   ۳. اهداف با اولویت
//   ۴. کارهای اولیه
//
// فرم‌های هر مرحله ابتدا در state محلی همین صفحه نگه داشته می‌شوند
// تا کاربر بتواند بین مرحله‌ها رفت‌وبرگشت کند و داده‌ی نیمه‌کاره از دست نرود.
// در پایان مرحله‌ی چهارم، همه‌ی داده‌ها یک‌جا با onFinish به AppContext
// فرستاده و برنامه‌ی اصلی ساخته می‌شود.
// ===================================

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarPlus,
  Check,
  Clock,
  ListChecks,
  Moon,
  Pencil,
  Plus,
  Sun,
  Sunrise,
  Target,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { Button, Chip, Field, Input, Select, Textarea, cx, Brand, ThemeToggle } from './ui';
import JalaliTimePicker from './JalaliTimePicker';
import NumberInput from './NumberInput';
import { DAY_KEYS, DAY_LABELS, DAY_SHORT, faNum, findConflictingEvents, sortDays } from '../engine/time';
import { ALL_TYPES, TYPE_LABELS } from '../engine/rest';
import { uid } from '../lib/utils';
import { useAutoClear } from '../lib/useAutoClear';

const STEPS = [
  { id: 0, title: 'پروفایل', icon: User },
  { id: 1, title: 'برنامهٔ ثابت', icon: CalendarPlus },
  { id: 2, title: 'اهداف', icon: Target },
  { id: 3, title: 'کارها', icon: ListChecks },
];

const TASK_TIME_OPTIONS = [
  { value: '', label: 'فرقی نمی‌کند' },
  { value: 'morning', label: 'صبح‌ها (۵ تا ۱۲)' },
  { value: 'afternoon', label: 'بعدازظهرها (۱۲ تا ۱۷)' },
  { value: 'evening', label: 'عصرها (۱۷ تا ۲۴)' },
  { value: 'night', label: 'شب‌ها (۰ تا ۵)' },
];

const CHRONOTYPES = [
  {
    id: 'morning',
    title: 'صبح‌گرا',
    icon: Sunrise,
    desc: 'صبح‌ها پرانرژی‌ام، شب‌ها زود خسته می‌شم',
  },
  {
    id: 'neutral',
    title: 'میانه',
    icon: Sun,
    desc: 'معمولاً متعادل‌ام، فرق چندانی نمی‌کنه',
  },
  {
    id: 'evening',
    title: 'شب‌گرا',
    icon: Moon,
    desc: 'صبح‌ها خواب‌آلودم، شب‌ها پرانرژی',
  },
];

const ENERGY_LABELS = {
  low: 'کم',
  medium: 'متوسط',
  high: 'زیاد',
};

// ===================================
// state فرم و اعتبارسنجی مرحله‌ها
// ===================================
export default function Onboarding({ onFinish, onCancel }) {
  // داده‌های هر مرحله تا زمان پایان در همین صفحه می‌مانند تا کاربر بتواند بین مرحله‌ها رفت‌وبرگشت کند.
  // در پایان همه‌ی آن‌ها با هم به برنامه‌ی اصلی تحویل داده می‌شوند.
  const [step, setStep] = useState(0);
  const [deletedItems, setDeletedItems] = useState([]);
  const deleteTimers = useRef(new Map());

  const [profile, setProfile] = useState({
    displayName: '',
    wakeTime: '07:00',
    sleepTime: '23:30',
    weekStartDay: 'sat',
    chronotype: 'neutral',
    taskPartMinutes: 45,
    breakBetweenParts: 15,
    breakAfterFixed: 0,
  });

const [events, setEvents] = useState([]);
  const [eventDraft, setEventDraft] = useState({
    title: '',
    daysOfWeek: ['sat', 'mon', 'wed'],
    startTime: '08:00',
    endTime: '14:00',
  });
  const [eventError, setEventError] = useState('');
  const [eventWarning, setEventWarning] = useState('');
  const [editingEvent, setEditingEvent] = useState(null);

  const { isExiting: eventErrorExiting } = useAutoClear(
    eventError,
    () => setEventError('')
  );
  const { isExiting: eventWarningExiting } = useAutoClear(
    eventWarning,
    () => setEventWarning('')
  );

const [goals, setGoals] = useState([]);
  const [goalDraft, setGoalDraft] = useState({
    title: '',
    priority: 7,
    description: '',
  });
  const [goalError, setGoalError] = useState('');
  const [goalWarning, setGoalWarning] = useState('');
  const [editingGoal, setEditingGoal] = useState(null);

  const { isExiting: goalErrorExiting } = useAutoClear(
    goalError,
    () => setGoalError('')
  );
  const { isExiting: goalWarningExiting } = useAutoClear(
    goalWarning,
    () => setGoalWarning('')
  );

const [tasks, setTasks] = useState([]);
  const [taskDraft, setTaskDraft] = useState({
    title: '',
    goalId: '',
    estimatedMinutes: 60,
    energyNeed: 'medium',
    importance: 6,
    flexibility: 'medium',
  });
  const [taskError, setTaskError] = useState('');
  const [taskWarning, setTaskWarning] = useState('');
  const [editingTask, setEditingTask] = useState(null);

  const { isExiting: taskErrorExiting } = useAutoClear(
    taskError,
    () => setTaskError('')
  );
  const { isExiting: taskWarningExiting } = useAutoClear(
    taskWarning,
    () => setTaskWarning('')
  );

  // پاک‌سازی زمان‌سنج‌ها هنگام خروج از راه‌اندازی، تا callback قدیمی بعداً state را تغییر ندهد.
  useEffect(() => () => {
    deleteTimers.current.forEach(({ interval, exit, remove }) => {
      clearInterval(interval);
      clearTimeout(exit);
      clearTimeout(remove);
    });
    deleteTimers.current.clear();
  }, []);

  // حذف موقت است: نسخه و جایگاه اصلی آیتم نگه داشته می‌شود تا در پنجره‌ی پنج‌ثانیه‌ای برگردد.
  const removeWithUndo = (entityType, item, list, setList) => {
    const index = list.findIndex((entry) => entry.id === item.id);
    if (index < 0) return;

    const id = uid();
    setDeletedItems((previous) => [
      ...previous,
      { id, entityType, item, index, countdown: 5, isExiting: false },
    ]);
    setList((previous) => previous.filter((entry) => entry.id !== item.id));

    const timer = { interval: null, exit: null, remove: null };
    timer.interval = setInterval(() => {
      setDeletedItems((previous) => previous.map((deleted) => (
        deleted.id === id
          ? { ...deleted, countdown: Math.max(0, deleted.countdown - 1) }
          : deleted
      )));
    }, 1000);
    timer.exit = setTimeout(() => {
      setDeletedItems((previous) => previous.map((deleted) => (
        deleted.id === id ? { ...deleted, isExiting: true } : deleted
      )));
      timer.remove = setTimeout(() => {
        setDeletedItems((previous) => previous.filter((deleted) => deleted.id !== id));
        deleteTimers.current.delete(id);
      }, 300);
      clearInterval(timer.interval);
    }, 5000);
    deleteTimers.current.set(id, timer);
  };

  const undoDelete = (id) => {
    const deleted = deletedItems.find((entry) => entry.id === id);
    if (!deleted) return;

    const timer = deleteTimers.current.get(id);
    if (timer) {
      clearInterval(timer.interval);
      clearTimeout(timer.exit);
      clearTimeout(timer.remove);
      deleteTimers.current.delete(id);
    }

    const setters = { event: setEvents, goal: setGoals, task: setTasks };
    setters[deleted.entityType]((previous) => {
      if (previous.some((entry) => entry.id === deleted.item.id)) return previous;
      const restored = [...previous];
      restored.splice(Math.min(deleted.index, restored.length), 0, deleted.item);
      return restored;
    });
    setDeletedItems((previous) => previous.map((entry) => (
      entry.id === id ? { ...entry, isExiting: true } : entry
    )));
    const remove = setTimeout(() => {
      setDeletedItems((previous) => previous.filter((entry) => entry.id !== id));
      deleteTimers.current.delete(id);
    }, 300);
    deleteTimers.current.set(id, { interval: null, exit: null, remove });
  };

// تا وقتی فیلدهای پایه‌ی پروفایل معتبر نشده‌اند، عبور از مرحله‌ی اول غیرفعال می‌ماند.
const canNext = useMemo(() => {
    if (step === 0) {
      if (profile.displayName.trim().length === 0) return false;

      if (
        profile.taskPartMinutes === undefined ||
        profile.taskPartMinutes === null ||
        profile.taskPartMinutes < 15 ||
        profile.taskPartMinutes > 120
      ) {
        return false;
      }

      if (
        profile.breakBetweenParts === undefined ||
        profile.breakBetweenParts === null ||
        profile.breakBetweenParts < 5 ||
        profile.breakBetweenParts > 60
      ) {
        return false;
      }

      return true;
    }

    return true;
  }, [step, profile]);

const sortedGoals = useMemo(
    () => [...goals].sort((a, b) => (b.priority || 0) - (a.priority || 0)),
    [goals]
  );

// ===================================
// افزودن و ویرایش داده‌های اولیه
// ===================================
// روزهای انتخاب‌شده‌ی رویداد را بدون تغییر بقیه‌ی فیلدهای فرم روشن یا خاموش می‌کند.
const toggleDay = (key) =>
    setEventDraft((d) => ({
      ...d,
      daysOfWeek: d.daysOfWeek.includes(key)
        ? d.daysOfWeek.filter((k) => k !== key)
        : [...d.daysOfWeek, key],
    }));

// رویدادها پیش از افزودن از نظر عنوان تکراری و هم‌پوشانی زمانی بررسی می‌شوند.
const addEvent = () => {
    const title = eventDraft.title.trim();
    if (!title || eventDraft.daysOfWeek.length === 0) return;

    const isDuplicate = events.some(
      (e) => e.title.trim().toLowerCase() === title.toLowerCase()
    );

    if (isDuplicate) {
      setEventError('این اسم قبلاً استفاده شده. یه اسم دیگه انتخاب کن.');
      setEventWarning('');
      return;
    }

    const conflicts = findConflictingEvents({ ...eventDraft, title }, events);

    if (conflicts.length > 0) {
      const conflictNames = conflicts.map((c) => `«${c.title}»`).join('، ');
      setEventWarning(
        `این رویداد با ${conflictNames} هم‌پوشانی زمانی داره. اشکالی نداره، ولی حواست باشه.`
      );
    } else {
      setEventWarning('');
    }

    setEvents((prev) => [
      ...prev,
      {
        id: uid(),
        category: 'fixed',
        ...eventDraft,
        title,
        daysOfWeek: sortDays(eventDraft.daysOfWeek),
      },
    ]);

    setEventDraft((d) => ({ ...d, title: '' }));
    setEventError('');
  };

const saveEventEdit = (editedEvent) => {
    const isDuplicate = events.some(
      (e) =>
        e.id !== editedEvent.id &&
        e.title.trim().toLowerCase() === editedEvent.title.trim().toLowerCase()
    );

    if (isDuplicate) {
      return { success: false, warning: null };
    }

    const conflicts = findConflictingEvents(editedEvent, events, editedEvent.id);

    setEvents((prev) =>
      prev.map((e) => (e.id === editedEvent.id ? { ...e, ...editedEvent } : e))
    );

    return {
      success: true,
      warning:
        conflicts.length > 0
          ? `این رویداد با ${conflicts
              .map((c) => `«${c.title}»`)
              .join('، ')} هم‌پوشانی زمانی داره. اشکالی نداره، ولی خواستم بدونی.`
          : null,
    };
  };

// هدف و کار در همین state محلی ساخته می‌شوند و تا پایان onboarding ذخیره‌ی نهایی نمی‌شوند.
const addGoal = () => {
    const title = goalDraft.title.trim();
    if (!title) return;

    const isDuplicate = goals.some(
      (g) => g.title.trim().toLowerCase() === title.toLowerCase()
    );

    if (isDuplicate) {
      setGoalError('این اسم قبلاً استفاده شده. یه اسم دیگه انتخاب کن.');
      setGoalWarning('');
      return;
    }

    const priority = Number(goalDraft.priority) || 5;
    const hasSamePriority = goals.some((g) => Number(g.priority) === priority);

    if (hasSamePriority) {
      setGoalWarning(
        `یه هدف دیگه هم با اولویت ${priority} داری. اگه بخوای می‌تونی عوض کنی، ولی اشکالی هم نداره.`
      );
    } else {
      setGoalWarning('');
    }

    setGoals((prev) => [
      ...prev,
      {
        id: uid(),
        title,
        priority,
        description: goalDraft.description.trim(),
      },
    ]);

    setGoalDraft({ title: '', priority: 7, description: '' });
    setGoalError('');
  };

const saveGoalEdit = (editedGoal) => {
    const isDuplicate = goals.some(
      (g) =>
        g.id !== editedGoal.id &&
        g.title.trim().toLowerCase() === editedGoal.title.trim().toLowerCase()
    );

    if (isDuplicate) {
      return { success: false, warning: null };
    }

    const hasSamePriority = goals.some(
      (g) =>
        g.id !== editedGoal.id &&
        Number(g.priority) === Number(editedGoal.priority)
    );

    setGoals((prev) =>
      prev.map((g) => (g.id === editedGoal.id ? { ...g, ...editedGoal } : g))
    );

    return {
      success: true,
      warning: hasSamePriority
        ? `یه هدف دیگه هم با اولویت ${editedGoal.priority} هست. اشکالی نداره، ولی خواستم بدونی.`
        : null,
    };
  };

const addTask = () => {
    const title = taskDraft.title.trim();
    if (!title) return;

    const isDuplicate = tasks.some(
      (t) => t.title.trim().toLowerCase() === title.toLowerCase()
    );

    if (isDuplicate) {
      setTaskError('این اسم قبلاً استفاده شده. یه اسم دیگه انتخاب کن.');
      setTaskWarning('');
      return;
    }

    setTasks((prev) => [
      ...prev,
      {
        id: uid(),
        goalId: taskDraft.goalId || null,
        title,
        estimatedMinutes: Number(taskDraft.estimatedMinutes) || 30,
        deadlineDateTime: '',
        energyNeed: taskDraft.energyNeed,
        importance: Number(taskDraft.importance) || 5,
        flexibility: taskDraft.flexibility,
        status: 'todo',
        plannedDate: '',
        preferredTimeOfDay: null,
      },
    ]);

    setTaskDraft((d) => ({ ...d, title: '' }));
    setTaskError('');
  };

const saveTaskEdit = (editedTask) => {
    const isDuplicate = tasks.some(
      (t) =>
        t.id !== editedTask.id &&
        t.title.trim().toLowerCase() === editedTask.title.trim().toLowerCase()
    );

    if (isDuplicate) {
      return { success: false, warning: null };
    }

    setTasks((prev) =>
      prev.map((t) => (t.id === editedTask.id ? { ...t, ...editedTask } : t))
    );

    return { success: true, warning: null };
  };

// داده‌های جمع‌شده را یک‌جا به والد می‌فرستد تا Context آن‌ها را ثبت کند.
const finish = () =>
    onFinish({
      profile: { ...profile, displayName: profile.displayName.trim() },
      fixedEvents: events,
      goals,
      tasks,
      settings: {
        taskPartMinutes: Math.max(15, Math.min(120, Number(profile.taskPartMinutes) || 45)),
        breakBetweenParts: Math.max(5, Math.min(60, Number(profile.breakBetweenParts) || 15)),
        breakAfterFixed: Math.max(0, Math.min(90, Number(profile.breakAfterFixed) || 0)),
      },
    });

// ===================================
// رندر مرحله‌ی فعال و اجزای ویرایش
// ===================================
return (
    <div className="app-visual-shell min-h-app bg-slate-50 dark:bg-slate-950">
      
      <header className="border-b border-slate-200/70 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-4">
          <Brand size="sm" />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button variant="ghost" size="sm" onClick={onCancel}>
              <X size={15} />
              انصراف
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 py-8">
        
        <div className="mb-8 flex items-center gap-1 sm:gap-2">
          {STEPS.map((s, i) => (
            <React.Fragment key={s.id}>
              <button
                onClick={() => i <= step && setStep(i)}
                className={cx(
                  'flex items-center gap-2 rounded-2xl px-2 py-2 text-xs font-semibold transition sm:px-3',
                  i === step
                    ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/25'
                    : i < step
                    ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300'
                    : 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500'
                )}
              >
                <s.icon size={14} />
                <span className="hidden sm:inline">{s.title}</span>
              </button>
              {i < STEPS.length - 1 && (
                <div
                  className={cx(
                    'h-px flex-1 rounded-full',
                    i < step ? 'bg-brand-300' : 'bg-slate-200 dark:bg-slate-800'
                  )}
                />
              )}
            </React.Fragment>
          ))}
        </div>

<div className="animate-in rounded-3xl border border-slate-200/80 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900">
          
          {step === 0 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-extrabold text-slate-800 dark:text-slate-100">
                  خوش آمدی 👋
                </h2>
                <p className="mt-1 text-sm leading-7 text-slate-500">
                  اول باید بدانیم تو کی هستی و روزت از چه ساعتی شروع و تمام می‌شود.
                </p>
              </div>

              <Field label="اسمت را چه صدا کنم؟">
                <Input
                  autoFocus
                  value={profile.displayName}
                  onChange={(e) =>
                    setProfile({ ...profile, displayName: e.target.value })
                  }
                  placeholder="مثلاً: پارسا"
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="ساعت بیداری">
                  <JalaliTimePicker
                    value={profile.wakeTime}
                    onChange={(newTime) =>
                      setProfile({ ...profile, wakeTime: newTime || '07:00' })
                    }
                    placeholder="ساعت بیداری"
                    defaultTime="07:00"
                  />
                </Field>

                <Field label="ساعت خواب">
                  <JalaliTimePicker
                    value={profile.sleepTime}
                    onChange={(newTime) =>
                      setProfile({ ...profile, sleepTime: newTime || '23:30' })
                    }
                    placeholder="ساعت خواب"
                    defaultTime="23:30"
                  />
                </Field>

                <Field label="شروع هفته">
                  <Select
                    value={profile.weekStartDay}
                    onChange={(e) =>
                      setProfile({ ...profile, weekStartDay: e.target.value })
                    }
                  >
                    {DAY_KEYS.map((k) => (
                      <option key={k} value={k}>
                        {DAY_LABELS[k]}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>

<div>
                <span className="mb-2 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  کِی پرانرژی‌تری؟
                </span>
                <p className="mb-3 text-[11px] leading-5 text-slate-400">
                  این کمک می‌کند برنامه را بر اساس ریتم طبیعی بدنت بچینیم.
                </p>

                <div className="grid gap-2 sm:grid-cols-3">
                  {CHRONOTYPES.map((c) => {
                    const active = profile.chronotype === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() =>
                          setProfile({ ...profile, chronotype: c.id })
                        }
                        className={cx(
                          'flex flex-col items-start gap-2 rounded-2xl border p-3 text-right transition',
                          active
                            ? 'border-brand-400 bg-brand-50 dark:border-brand-500/40 dark:bg-brand-500/10'
                            : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-950/40 dark:hover:border-slate-600'
                        )}
                      >
                        <div
                          className={cx(
                            'grid h-9 w-9 place-items-center rounded-xl',
                            active
                              ? 'bg-brand-600 text-white'
                              : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                          )}
                        >
                          <c.icon size={16} />
                        </div>
                        <div className="min-w-0">
                          <p
                            className={cx(
                              'text-sm font-bold',
                              active
                                ? 'text-brand-700 dark:text-brand-300'
                                : 'text-slate-700 dark:text-slate-200'
                            )}
                          >
                            {c.title}
                          </p>
                          <p className="mt-0.5 text-[10px] leading-4 text-slate-500 dark:text-slate-400">
                            {c.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

<div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-950/40">
                <div className="mb-3 flex items-start gap-2">
                  <span className="text-lg">⏱</span>
                  <div>
                    <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">
                      چطور کار می‌کنی؟
                    </h3>
                    <p className="mt-0.5 text-[11px] leading-5 text-slate-500 dark:text-slate-400">
                      این تنظیمات کمک می‌کنه برنامه‌ات واقع‌بینانه‌تر بشه.
                    </p>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Field
                    label="طول هر پارت (دقیقه)"
                    hint="بین ۱۵ تا ۱۲۰ دقیقه"
                  >
                    <NumberInput
                      min={15}
                      max={120}
                      step={5}
                      value={profile.taskPartMinutes}
                      onChange={(val) =>
                        setProfile({ ...profile, taskPartMinutes: val })
                      }
                      hasError={
                        profile.taskPartMinutes !== undefined &&
                        (profile.taskPartMinutes < 15 || profile.taskPartMinutes > 120)
                      }
                    />
                    {profile.taskPartMinutes !== undefined &&
                      (profile.taskPartMinutes < 15 || profile.taskPartMinutes > 120) && (
                        <span className="mt-1 block text-[11px] text-rose-500">
                          ⚠️ باید بین ۱۵ و ۱۲۰ باشه
                        </span>
                      )}
                  </Field>

                  <Field
                    label="استراحت بین پارت‌ها (دقیقه)"
                    hint="بین ۵ تا ۶۰ دقیقه"
                  >
                    <NumberInput
                      min={5}
                      max={60}
                      step={5}
                      value={profile.breakBetweenParts}
                      onChange={(val) =>
                        setProfile({ ...profile, breakBetweenParts: val })
                      }
                      hasError={
                        profile.breakBetweenParts !== undefined &&
                        (profile.breakBetweenParts < 5 || profile.breakBetweenParts > 60)
                      }
                    />
                    {profile.breakBetweenParts !== undefined &&
                      (profile.breakBetweenParts < 5 || profile.breakBetweenParts > 60) && (
                        <span className="mt-1 block text-[11px] text-rose-500">
                          ⚠️ باید بین ۵ و ۶۰ باشه
                        </span>
                      )}
                  </Field>
                </div>

                <div className="mt-3">
                  <Field label="استراحت بعد از فعالیت‌های ثابت">
                    <Select
                      value={profile.breakAfterFixed}
                      onChange={(e) =>
                        setProfile({
                          ...profile,
                          breakAfterFixed: Number(e.target.value),
                        })
                      }
                    >
                      <option value={0}>خودکار (بر اساس نوع فعالیت)</option>
                      <option value={10}>۱۰ دقیقه</option>
                      <option value={15}>۱۵ دقیقه</option>
                      <option value={20}>۲۰ دقیقه</option>
                      <option value={30}>۳۰ دقیقه</option>
                      <option value={45}>۴۵ دقیقه</option>
                      <option value={60}>۱ ساعت</option>
                    </Select>
                  </Field>
                  <p className="mt-1 text-[11px] text-slate-400">
                    «خودکار» یعنی فالگون با توجه به نوع و مدت فعالیت، استراحت رو حساب می‌کنه.
                  </p>
                </div>
              </div>
            </div>
          )}

{step === 1 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-extrabold text-slate-800 dark:text-slate-100">
                  چه چیزهایی ثابت و تغییرناپذیرند؟
                </h2>
                <p className="mt-1 text-sm leading-7 text-slate-500">
                  مدرسه، دانشگاه، کلاس زبان، تمرین ورزشی… این‌ها قیود سخت برنامه‌اند.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="عنوان" className="sm:col-span-2">
                    <Input
                      value={eventDraft.title}
                      onChange={(e) => {
                        setEventDraft({ ...eventDraft, title: e.target.value });
                        if (eventError) setEventError('');
                        if (eventWarning) setEventWarning('');
                      }}
                      placeholder="مثلاً: کلاس زبان"
                      onKeyDown={(e) => e.key === 'Enter' && addEvent()}
                      className={
                        eventError
                          ? '!border-rose-300 !ring-rose-100 dark:!ring-rose-500/20'
                          : ''
                      }
                    />
                  </Field>

                  <Field label="از ساعت">
                    <JalaliTimePicker
                      value={eventDraft.startTime}
                      onChange={(newTime) => {
                        setEventDraft({
                          ...eventDraft,
                          startTime: newTime || '08:00',
                        });
                        if (eventWarning) setEventWarning('');
                      }}
                      placeholder="از ساعت"
                      defaultTime="08:00"
                    />
                  </Field>

                  <Field label="تا ساعت">
                    <JalaliTimePicker
                      value={eventDraft.endTime}
                      onChange={(newTime) => {
                        setEventDraft({
                          ...eventDraft,
                          endTime: newTime || '14:00',
                        });
                        if (eventWarning) setEventWarning('');
                      }}
                      placeholder="تا ساعت"
                      defaultTime="14:00"
                    />
                  </Field>
                </div>

                <div className="mt-3">
                  <span className="mb-2 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    روزهای هفته
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {DAY_KEYS.map((k) => {
                      const active = eventDraft.daysOfWeek.includes(k);
                      return (
                        <button
                          key={k}
                          type="button"
                          onClick={() => toggleDay(k)}
                          className={cx(
                            'h-9 w-9 rounded-xl text-xs font-bold transition',
                            active
                              ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/25'
                              : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400'
                          )}
                          title={DAY_LABELS[k]}
                        >
                          {DAY_SHORT[k]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <Button className="mt-4 w-full" variant="soft" onClick={addEvent}>
                  <Plus size={16} />
                  افزودن به برنامهٔ ثابت
                </Button>

                {eventError && (
                  <div
                    className={cx(
                      'mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 dark:border-rose-500/20 dark:bg-rose-500/5',
                      eventErrorExiting ? 'alert-exit' : 'alert-enter'
                    )}
                  >
                    <span className="mt-0.5 text-sm text-rose-500">⚠️</span>
                    <p className="text-xs leading-5 text-rose-700 dark:text-rose-300">
                      {eventError}
                    </p>
                  </div>
                )}

                {eventWarning && !eventError && (
                  <div
                    className={cx(
                      'mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-500/20 dark:bg-amber-500/5',
                      eventWarningExiting ? 'alert-exit' : 'alert-enter'
                    )}
                  >
                    <span className="mt-0.5 text-sm text-amber-500">💡</span>
                    <p className="text-xs leading-5 text-amber-700 dark:text-amber-300">
                      {eventWarning}
                    </p>
                  </div>
                )}
              </div>

<div className="space-y-2">
                {events.length === 0 && (
                  <p className="rounded-2xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400 dark:border-slate-800">
                    هنوز چیزی اضافه نکرده‌ای. می‌توانی این مرحله را رد کنی.
                  </p>
                )}

                {events.map((e) => (
                  <div
                    key={e.id}
                    className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/50 p-3 transition hover:border-brand-200 hover:bg-white dark:border-slate-800 dark:bg-slate-950/40 dark:hover:border-brand-500/30"
                  >
                    
                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-slate-500 shadow-sm dark:bg-slate-900 dark:text-slate-400">
                      <Clock size={17} />
                    </div>

<div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-slate-700 dark:text-slate-200">
                        {e.title}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-slate-400">
                        {e.startTime} – {e.endTime} ·{' '}
                        {sortDays(e.daysOfWeek)
                          .map((d) => DAY_LABELS[d])
                          .join('، ')}
                      </p>
                    </div>

<div className="flex items-center gap-1">
                      <IconButton
                        label="ویرایش"
                        onClick={() => setEditingEvent({ ...e })}
                      >
                        <Pencil size={15} />
                      </IconButton>
                      <IconButton
                        label="حذف"
                        onClick={() =>
                          removeWithUndo('event', e, events, setEvents)
                        }
                      >
                        <Trash2 size={15} />
                      </IconButton>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

{step === 2 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-extrabold text-slate-800 dark:text-slate-100">
                  اهدافت چیست؟
                </h2>
                <p className="mt-1 text-sm leading-7 text-slate-500">
                  هدف‌ها قطب‌نمای کارها هستند. اولویت ۱۰ یعنی «مهم‌ترین».
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                <div className="grid gap-3 sm:grid-cols-3">
                  <Field label="عنوان هدف" className="sm:col-span-2">
                    <Input
                      value={goalDraft.title}
                      onChange={(e) => {
                        setGoalDraft({ ...goalDraft, title: e.target.value });
                        if (goalError) setGoalError('');
                        if (goalWarning) setGoalWarning('');
                      }}
                      placeholder="مثلاً: قبولی در آزمون زبان"
                      onKeyDown={(e) => e.key === 'Enter' && addGoal()}
                      className={
                        goalError
                          ? '!border-rose-300 !ring-rose-100 dark:!ring-rose-500/20'
                          : ''
                      }
                    />
                  </Field>

                  <Field label={`اولویت: ${goalDraft.priority}`}>
                    <input
                      type="range"
                      min="1"
                      max="10"
                      dir="ltr"
                      value={goalDraft.priority}
                      onChange={(e) => {
                        setGoalDraft({
                          ...goalDraft,
                          priority: Number(e.target.value),
                        });
                        if (goalWarning) setGoalWarning('');
                      }}
                      className="mt-3 w-full accent-brand-600"
                    />
                  </Field>

                  <Field label="توضیح (اختیاری)" className="sm:col-span-3">
                    <Textarea
                      value={goalDraft.description}
                      onChange={(e) =>
                        setGoalDraft({
                          ...goalDraft,
                          description: e.target.value,
                        })
                      }
                      placeholder="چرا این هدف برات مهمه؟"
                    />
                  </Field>
                </div>

                <Button className="mt-4 w-full" variant="soft" onClick={addGoal}>
                  <Plus size={16} />
                  افزودن هدف
                </Button>

                {goalError && (
                  <div
                    className={cx(
                      'mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 dark:border-rose-500/20 dark:bg-rose-500/5',
                      goalErrorExiting ? 'alert-exit' : 'alert-enter'
                    )}
                  >
                    <span className="mt-0.5 text-sm text-rose-500">⚠️</span>
                    <p className="text-xs leading-5 text-rose-700 dark:text-rose-300">
                      {goalError}
                    </p>
                  </div>
                )}

                {goalWarning && !goalError && (
                  <div
                    className={cx(
                      'mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-500/20 dark:bg-amber-500/5',
                      goalWarningExiting ? 'alert-exit' : 'alert-enter'
                    )}
                  >
                    <span className="mt-0.5 text-sm text-amber-500">💡</span>
                    <p className="text-xs leading-5 text-amber-700 dark:text-amber-300">
                      {goalWarning}
                    </p>
                  </div>
                )}
              </div>

<div className="space-y-2">
                {sortedGoals.length === 0 && (
                  <p className="rounded-2xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400 dark:border-slate-800">
                    هنوز هدفی نداری. می‌تونی بعداً هم اضافه کنی.
                  </p>
                )}

                {sortedGoals.map((g) => (
                  <div
                    key={g.id}
                    className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/50 p-3 transition hover:border-brand-200 hover:bg-white dark:border-slate-800 dark:bg-slate-950/40 dark:hover:border-brand-500/30"
                  >
                    
                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-slate-500 shadow-sm dark:bg-slate-900 dark:text-slate-400">
                      <Target size={17} />
                    </div>

<div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-slate-700 dark:text-slate-200">
                        {g.title}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-slate-400">
                        {g.description || 'بدون توضیح'}
                      </p>
                    </div>

<Chip tone="indigo">{g.priority}</Chip>

<div className="flex items-center gap-1">
                      <IconButton
                        label="ویرایش"
                        onClick={() => setEditingGoal({ ...g })}
                      >
                        <Pencil size={15} />
                      </IconButton>
                      <IconButton
                        label="حذف"
                        onClick={() =>
                          removeWithUndo('goal', g, goals, setGoals)
                        }
                      >
                        <Trash2 size={15} />
                      </IconButton>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

{step === 3 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-extrabold text-slate-800 dark:text-slate-100">
                  حالا کارهای واقعی
                </h2>
                <p className="mt-1 text-sm leading-7 text-slate-500">
                  چند کار که این هفته باید انجام شوند. هر کدام را به یک هدف وصل کن.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="عنوان کار" className="sm:col-span-2">
                    <Input
                      value={taskDraft.title}
                      onChange={(e) => {
                        setTaskDraft({ ...taskDraft, title: e.target.value });
                        if (taskError) setTaskError('');
                        if (taskWarning) setTaskWarning('');
                      }}
                      placeholder="مثلاً: تمرین مکالمه درس ۳"
                      onKeyDown={(e) => e.key === 'Enter' && addTask()}
                      className={
                        taskError
                          ? '!border-rose-300 !ring-rose-100 dark:!ring-rose-500/20'
                          : ''
                      }
                    />
                  </Field>

                  <Field label="متصل به هدف">
                    <Select
                      value={taskDraft.goalId}
                      onChange={(e) =>
                        setTaskDraft({ ...taskDraft, goalId: e.target.value })
                      }
                    >
                      <option value="">بدون هدف</option>
                      {sortedGoals.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.title}
                        </option>
                      ))}
                    </Select>
                  </Field>

                  <Field label="زمان تخمینی (دقیقه)">
                    <NumberInput
                      min={10}
                      step={5}
                      value={taskDraft.estimatedMinutes}
                      onChange={(val) => setTaskDraft({ ...taskDraft, estimatedMinutes: val })}
                    />
                  </Field>

                  <Field label="انرژی لازم">
                    <Select
                      value={taskDraft.energyNeed}
                      onChange={(e) =>
                        setTaskDraft({
                          ...taskDraft,
                          energyNeed: e.target.value,
                        })
                      }
                    >
                      <option value="low">کم</option>
                      <option value="medium">متوسط</option>
                      <option value="high">زیاد</option>
                    </Select>
                  </Field>

                  <Field label="انعطاف‌پذیری">
                    <Select
                      value={taskDraft.flexibility}
                      onChange={(e) =>
                        setTaskDraft({
                          ...taskDraft,
                          flexibility: e.target.value,
                        })
                      }
                    >
                      <option value="low">کم — جابه‌جا نمی‌شود</option>
                      <option value="medium">متوسط</option>
                      <option value="high">زیاد — هر وقت شد</option>
                    </Select>
                  </Field>

                  <Field
                    label={`اهمیت: ${taskDraft.importance}`}
                    className="sm:col-span-2"
                  >
                    <input
                      type="range"
                      min="1"
                      max="10"
                      dir="ltr"
                      value={taskDraft.importance}
                      onChange={(e) =>
                        setTaskDraft({
                          ...taskDraft,
                          importance: Number(e.target.value),
                        })
                      }
                      className="w-full accent-brand-600"
                    />
                  </Field>
                </div>

                <Button className="mt-4 w-full" variant="soft" onClick={addTask}>
                  <Plus size={16} />
                  افزودن کار
                </Button>

                {taskError && (
                  <div
                    className={cx(
                      'mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 dark:border-rose-500/20 dark:bg-rose-500/5',
                      taskErrorExiting ? 'alert-exit' : 'alert-enter'
                    )}
                  >
                    <span className="mt-0.5 text-sm text-rose-500">⚠️</span>
                    <p className="text-xs leading-5 text-rose-700 dark:text-rose-300">
                      {taskError}
                    </p>
                  </div>
                )}

                {taskWarning && !taskError && (
                  <div
                    className={cx(
                      'mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-500/20 dark:bg-amber-500/5',
                      taskWarningExiting ? 'alert-exit' : 'alert-enter'
                    )}
                  >
                    <span className="mt-0.5 text-sm text-amber-500">💡</span>
                    <p className="text-xs leading-5 text-amber-700 dark:text-amber-300">
                      {taskWarning}
                    </p>
                  </div>
                )}
              </div>

<div className="space-y-2">
                {tasks.length === 0 && (
                  <p className="rounded-2xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400 dark:border-slate-800">
                    هنوز کاری اضافه نکرده‌ای.
                  </p>
                )}

                {tasks.map((t) => {
                  const goal = sortedGoals.find((g) => g.id === t.goalId);

                  return (
                    <div
                      key={t.id}
                      className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/50 p-3 transition hover:border-brand-200 hover:bg-white dark:border-slate-800 dark:bg-slate-950/40 dark:hover:border-brand-500/30"
                    >
                      
                      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-slate-500 shadow-sm dark:bg-slate-900 dark:text-slate-400">
                        <ListChecks size={17} />
                      </div>

<div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-slate-700 dark:text-slate-200">
                          {t.title}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-slate-400">
                          {t.estimatedMinutes} دقیقه
                          {goal && ` · ${goal.title}`}
                          {` · انرژی ${ENERGY_LABELS[t.energyNeed]}`}
                        </p>
                      </div>

<Chip tone="indigo">{t.importance}</Chip>

<div className="flex items-center gap-1">
                        <IconButton
                          label="ویرایش"
                          onClick={() => setEditingTask({ ...t })}
                        >
                          <Pencil size={15} />
                        </IconButton>
                        <IconButton
                          label="حذف"
                          onClick={() =>
                            removeWithUndo('task', t, tasks, setTasks)
                          }
                        >
                          <Trash2 size={15} />
                        </IconButton>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

<div className="mt-6 flex items-center justify-between">
          <Button
            variant="outline"
            onClick={() => (step === 0 ? onCancel() : setStep(step - 1))}
          >
            <ArrowRight size={16} />
            {step === 0 ? 'بازگشت' : 'مرحلهٔ قبل'}
          </Button>

          {step < STEPS.length - 1 ? (
            <Button disabled={!canNext} onClick={() => setStep(step + 1)}>
              مرحلهٔ بعد
              <ArrowLeft size={16} />
            </Button>
          ) : (
            <Button
              disabled={
                profile.taskPartMinutes === undefined ||
                profile.taskPartMinutes === null ||
                profile.taskPartMinutes < 15 ||
                profile.taskPartMinutes > 120 ||
                profile.breakBetweenParts === undefined ||
                profile.breakBetweenParts === null ||
                profile.breakBetweenParts < 5 ||
                profile.breakBetweenParts > 60
              }
              onClick={finish}
            >
              <Check size={16} />
              ورود به داشبورد
            </Button>
          )}
        </div>
      </main>

{deletedItems.length > 0 && (
        <div className="pointer-events-none fixed left-1/2 top-[8vh] z-[60] flex -translate-x-1/2 flex-col items-center gap-2">
          {deletedItems.map((deleted) => (
            <div
              key={deleted.id}
              className={cx(
                'pointer-events-auto transition-all duration-300 ease-out',
                deleted.isExiting ? '-translate-x-32 opacity-0' : 'translate-x-0 opacity-100'
              )}
            >
              <div className="flex items-center gap-3 rounded-2xl border border-white/40 bg-white/80 px-4 py-3 shadow-2xl backdrop-blur-xl dark:border-slate-700/60 dark:bg-slate-800/90">
                <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-rose-100 dark:bg-rose-500/20">
                  <Trash2 size={15} className="text-rose-500 dark:text-rose-400" />
                </div>
                <span className="max-w-xs truncate text-xs font-medium text-slate-800 dark:text-slate-100">
                  {deleted.entityType === 'event' ? 'رویداد' : deleted.entityType === 'goal' ? 'هدف' : 'کار'} «{deleted.item.title}» حذف شد
                </span>
                <button
                  type="button"
                  onClick={() => undoDelete(deleted.id)}
                  className="shrink-0 rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-brand-400"
                >
                  بازگردان
                </button>
                <div className="relative grid h-8 w-8 shrink-0 place-items-center">
                  <svg className="absolute h-8 w-8 -rotate-90" aria-hidden="true">
                    <circle cx="16" cy="16" r="14" fill="none" stroke="rgb(100 116 139 / 0.2)" strokeWidth="2" />
                    <circle
                      cx="16" cy="16" r="14" fill="none" stroke="rgb(244 63 94)" strokeWidth="2"
                      strokeDasharray={`${(deleted.countdown / 5) * 88} 88`}
                      strokeLinecap="round"
                      className="transition-all duration-1000"
                    />
                  </svg>
                  <span className="relative text-[10px] font-bold tabular-nums text-slate-700 dark:text-white">
                    {faNum(deleted.countdown)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

<GoalEditModal
        goal={editingGoal}
        onClose={() => setEditingGoal(null)}
        onSave={saveGoalEdit}
      />

<EventEditModal
        event={editingEvent}
        onClose={() => setEditingEvent(null)}
        onSave={saveEventEdit}
        allEvents={events}
      />

<TaskEditModal
        task={editingTask}
        goals={sortedGoals}
        onClose={() => setEditingTask(null)}
        onSave={saveTaskEdit}
      />
    </div>
  );
}

// دکمه‌ی آیکونی محلی برای ردیف‌های هدف، کار و رویداد در فرم راه‌اندازی.
function IconButton({ label, onClick, children, className }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cx(
        'grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200',
        className
      )}
    >
      {children}
    </button>
  );
}

// مودال هدف، ورودی‌های هدف را جدا از فهرست نگه می‌دارد و پس از اعتبارسنجی با onSave تحویل می‌دهد.
function GoalEditModal({ goal, onClose, onSave }) {
  const [form, setForm] = React.useState(goal);
  const [error, setError] = React.useState('');
  const [warning, setWarning] = React.useState('');

  const { isExiting: errorExiting } = useAutoClear(error, () => setError(''));
  const { isExiting: warningExiting } = useAutoClear(warning, () => setWarning(''));

  React.useEffect(() => {
    setForm(goal);
    setError('');
    setWarning('');
  }, [goal]);

  if (!goal || !form) return null;

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const handleSave = () => {
    const title = form.title?.trim();
    if (!title) return;

    const result = onSave({
      ...form,
      title,
      priority: Number(form.priority) || 5,
      description: form.description?.trim() || '',
    });

    if (result?.success === false) {
      setError('این اسم قبلاً استفاده شده. یه اسم دیگه انتخاب کن.');
      setWarning('');
      return;
    }

    if (result?.warning) {
      setWarning(result.warning);
      setTimeout(onClose, 2500);
      return;
    }

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div
        className="absolute inset-0 animate-fade bg-slate-900/40 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="relative flex max-h-modal w-full animate-pop flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:max-w-lg sm:rounded-3xl">
        <div className="flex items-start gap-3 border-b border-slate-100 p-5 dark:border-slate-800">
          <div className="min-w-0 flex-1">
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">
              ویرایش هدف
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              هر چی می‌خوای عوض کن، بعد ذخیره بزن.
            </p>
          </div>
          <button
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              عنوان هدف
            </label>
            <input
              autoFocus
              value={form.title || ''}
              onChange={(e) => {
                set({ title: e.target.value });
                if (error) setError('');
                if (warning) setWarning('');
              }}
              placeholder="مثلاً: رتبه‌ی اول خوارزمی"
              className={
                'w-full rounded-xl border bg-white px-3 py-2 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 dark:bg-slate-950 dark:text-slate-100 ' +
                (error
                  ? 'border-rose-300 focus:border-rose-400 focus:ring-4 focus:ring-rose-100 dark:border-rose-500/40 dark:focus:ring-rose-500/20'
                  : 'border-slate-200 focus:border-brand-400 focus:ring-4 focus:ring-brand-100 dark:border-slate-700')
              }
            />

            {error && (
              <div
                className={cx(
                  'mt-2 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-2.5 dark:border-rose-500/20 dark:bg-rose-500/5',
                  errorExiting ? 'alert-exit' : 'alert-enter'
                )}
              >
                <span className="mt-0.5 text-xs text-rose-500">⚠️</span>
                <p className="text-[11px] leading-5 text-rose-700 dark:text-rose-300">
                  {error}
                </p>
              </div>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              اولویت: {form.priority}
            </label>
            <input
              type="range"
              min="1"
              max="10"
              dir="ltr"
              value={form.priority || 5}
              onChange={(e) => {
                set({ priority: Number(e.target.value) });
                if (warning) setWarning('');
              }}
              className="w-full accent-brand-600"
            />
            <div className="mt-1 flex justify-between text-[10px] text-slate-400">
              <span>خیلی مهم</span>
              <span>کم‌اهمیت</span>
            </div>

            {warning && (
              <div
                className={cx(
                  'mt-2 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-2.5 dark:border-amber-500/20 dark:bg-amber-500/5',
                  warningExiting ? 'alert-exit' : 'alert-enter'
                )}
              >
                <span className="mt-0.5 text-xs text-amber-500">💡</span>
                <p className="text-[11px] leading-5 text-amber-700 dark:text-amber-300">
                  {warning}
                </p>
              </div>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              توضیح (اختیاری)
            </label>
            <textarea
              value={form.description || ''}
              onChange={(e) => set({ description: e.target.value })}
              placeholder="چرا این هدف برایت مهم است؟"
              className="min-h-[80px] w-full resize-y rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-brand-400 focus:ring-4 focus:ring-brand-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 p-4 dark:border-slate-800">
          <button
            onClick={handleSave}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 text-sm font-medium text-white shadow-sm shadow-brand-600/25 transition hover:bg-brand-500 active:scale-[.98]"
          >
            <Check size={16} />
            ذخیره
          </button>
          <button
            onClick={onClose}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            انصراف
          </button>
        </div>
      </div>
    </div>
  );
}

// رویداد ثابت علاوه بر عنوان و زمان، روزهای تکرار دارد؛ تداخل‌ها هنگام ذخیره به والد گزارش می‌شوند.
function EventEditModal({ event, onClose, onSave, allEvents }) {
  const [form, setForm] = React.useState(event);
  const [error, setError] = React.useState('');
  const [warning, setWarning] = React.useState('');

  const { isExiting: errorExiting } = useAutoClear(error, () => setError(''));
  const { isExiting: warningExiting } = useAutoClear(warning, () => setWarning(''));

  React.useEffect(() => {
    setForm(event);
    setError('');
    setWarning('');
  }, [event]);

  if (!event || !form) return null;

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const toggleDay = (key) =>
    set({
      daysOfWeek: form.daysOfWeek.includes(key)
        ? form.daysOfWeek.filter((k) => k !== key)
        : [...form.daysOfWeek, key],
    });

  const handleSave = () => {
    const title = form.title?.trim();
    if (!title || form.daysOfWeek.length === 0) return;

    const result = onSave({
      ...form,
      title,
      daysOfWeek: sortDays(form.daysOfWeek),
    });

    if (result?.success === false) {
      setError('این اسم قبلاً استفاده شده. یه اسم دیگه انتخاب کن.');
      setWarning('');
      return;
    }

    if (result?.warning) {
      setWarning(result.warning);
      setTimeout(onClose, 2500);
      return;
    }

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div
        className="absolute inset-0 animate-fade bg-slate-900/40 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="relative flex max-h-modal w-full animate-pop flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:max-w-lg sm:rounded-3xl">
        <div className="flex items-start gap-3 border-b border-slate-100 p-5 dark:border-slate-800">
          <div className="min-w-0 flex-1">
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">
              ویرایش رویداد ثابت
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              هر چی می‌خوای عوض کن، بعد ذخیره بزن.
            </p>
          </div>
          <button
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              عنوان
            </label>
            <input
              autoFocus
              value={form.title || ''}
              onChange={(e) => {
                set({ title: e.target.value });
                if (error) setError('');
                if (warning) setWarning('');
              }}
              placeholder="مثلاً: کلاس زبان"
              className={
                'w-full rounded-xl border bg-white px-3 py-2 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 dark:bg-slate-950 dark:text-slate-100 ' +
                (error
                  ? 'border-rose-300 focus:border-rose-400 focus:ring-4 focus:ring-rose-100 dark:border-rose-500/40 dark:focus:ring-rose-500/20'
                  : 'border-slate-200 focus:border-brand-400 focus:ring-4 focus:ring-brand-100 dark:border-slate-700')
              }
            />

            {error && (
              <div
                className={cx(
                  'mt-2 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-2.5 dark:border-rose-500/20 dark:bg-rose-500/5',
                  errorExiting ? 'alert-exit' : 'alert-enter'
                )}
              >
                <span className="mt-0.5 text-xs text-rose-500">⚠️</span>
                <p className="text-[11px] leading-5 text-rose-700 dark:text-rose-300">
                  {error}
                </p>
              </div>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                از ساعت
              </label>
              <JalaliTimePicker
                value={form.startTime}
                onChange={(newTime) => {
                  set({ startTime: newTime || '08:00' });
                  if (warning) setWarning('');
                }}
                placeholder="از ساعت"
                defaultTime="08:00"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                تا ساعت
              </label>
              <JalaliTimePicker
                value={form.endTime}
                onChange={(newTime) => {
                  set({ endTime: newTime || '14:00' });
                  if (warning) setWarning('');
                }}
                placeholder="تا ساعت"
                defaultTime="14:00"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              دسته‌بندی رویداد
            </label>
            <select
              value={form.eventType || ''}
              onChange={(e) => set({ eventType: e.target.value || null })}
              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-brand-400 focus:ring-4 focus:ring-brand-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="">خودکار</option>
              {ALL_TYPES.map((type) => (
                <option key={type} value={type}>{TYPE_LABELS[type]}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              روزهای هفته
            </label>
            <div className="flex flex-wrap gap-2">
              {DAY_KEYS.map((k) => {
                const active = form.daysOfWeek.includes(k);
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => {
                      toggleDay(k);
                      if (warning) setWarning('');
                    }}
                    title={DAY_LABELS[k]}
                    className={
                      'h-10 w-10 rounded-xl text-xs font-bold transition ' +
                      (active
                        ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/25'
                        : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400')
                    }
                  >
                    {DAY_SHORT[k]}
                  </button>
                );
              })}
            </div>
          </div>

          {warning && (
            <div
              className={cx(
                'flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-2.5 dark:border-amber-500/20 dark:bg-amber-500/5',
                warningExiting ? 'alert-exit' : 'alert-enter'
              )}
            >
              <span className="mt-0.5 text-xs text-amber-500">💡</span>
              <p className="text-[11px] leading-5 text-amber-700 dark:text-amber-300">
                {warning}
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 p-4 dark:border-slate-800">
          <button
            onClick={handleSave}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 text-sm font-medium text-white shadow-sm shadow-brand-600/25 transition hover:bg-brand-500 active:scale-[.98]"
          >
            <Check size={16} />
            ذخیره
          </button>
          <button
            onClick={onClose}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            انصراف
          </button>
        </div>
      </div>
    </div>
  );
}

// فرم کار گزینه‌های هدف را از والد می‌گیرد تا کار جدید بتواند به یکی از هدف‌ها وصل شود.
function TaskEditModal({ task, goals, onClose, onSave }) {
  const [form, setForm] = React.useState(task);
  const [error, setError] = React.useState('');

  const { isExiting: errorExiting } = useAutoClear(error, () => setError(''));

  React.useEffect(() => {
    setForm(task);
    setError('');
  }, [task]);

  if (!task || !form) return null;

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const handleSave = () => {
    const title = form.title?.trim();
    if (!title) return;

    const result = onSave({
      ...form,
      title,
      estimatedMinutes: Number(form.estimatedMinutes) || 30,
      importance: Number(form.importance) || 5,
    });

    if (result?.success === false) {
      setError('این اسم قبلاً استفاده شده. یه اسم دیگه انتخاب کن.');
      return;
    }

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div
        className="absolute inset-0 animate-fade bg-slate-900/40 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="relative flex max-h-modal w-full animate-pop flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:max-w-lg sm:rounded-3xl">
        <div className="flex items-start gap-3 border-b border-slate-100 p-5 dark:border-slate-800">
          <div className="min-w-0 flex-1">
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">
              ویرایش کار
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              هر چی می‌خوای عوض کن، بعد ذخیره بزن.
            </p>
          </div>
          <button
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              عنوان کار
            </label>
            <input
              autoFocus
              value={form.title || ''}
              onChange={(e) => {
                set({ title: e.target.value });
                if (error) setError('');
              }}
              placeholder="مثلاً: تمرین مکالمه"
              className={
                'w-full rounded-xl border bg-white px-3 py-2 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 dark:bg-slate-950 dark:text-slate-100 ' +
                (error
                  ? 'border-rose-300 focus:border-rose-400 focus:ring-4 focus:ring-rose-100 dark:border-rose-500/40 dark:focus:ring-rose-500/20'
                  : 'border-slate-200 focus:border-brand-400 focus:ring-4 focus:ring-brand-100 dark:border-slate-700')
              }
            />

            {error && (
              <div
                className={cx(
                  'mt-2 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-2.5 dark:border-rose-500/20 dark:bg-rose-500/5',
                  errorExiting ? 'alert-exit' : 'alert-enter'
                )}
              >
                <span className="mt-0.5 text-xs text-rose-500">⚠️</span>
                <p className="text-[11px] leading-5 text-rose-700 dark:text-rose-300">
                  {error}
                </p>
              </div>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                متصل به هدف
              </label>
              <select
                value={form.goalId || ''}
                onChange={(e) => set({ goalId: e.target.value || null })}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-brand-400 focus:ring-4 focus:ring-brand-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="">بدون هدف</option>
                {goals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                زمان تخمینی (دقیقه)
              </label>
              <NumberInput
                min={10}
                step={5}
                value={form.estimatedMinutes ?? 60}
                onChange={(val) => set({ estimatedMinutes: val })}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                ترجیح زمانی
              </label>
              <select
                value={form.preferredTimeOfDay || ''}
                onChange={(e) => set({ preferredTimeOfDay: e.target.value || null })}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-brand-400 focus:ring-4 focus:ring-brand-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {TASK_TIME_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                انرژی لازم
              </label>
              <select
                value={form.energyNeed || 'medium'}
                onChange={(e) => set({ energyNeed: e.target.value })}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-brand-400 focus:ring-4 focus:ring-brand-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="low">کم</option>
                <option value="medium">متوسط</option>
                <option value="high">زیاد</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                انعطاف‌پذیری
              </label>
              <select
                value={form.flexibility || 'medium'}
                onChange={(e) => set({ flexibility: e.target.value })}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-brand-400 focus:ring-4 focus:ring-brand-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="low">کم — جابه‌جا نمی‌شود</option>
                <option value="medium">متوسط</option>
                <option value="high">زیاد — هر وقت شد</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                اهمیت: {form.importance || 5}
              </label>
              <input
                type="range"
                min="1"
                max="10"
                dir="ltr"
                value={form.importance || 5}
                onChange={(e) => set({ importance: Number(e.target.value) })}
                className="w-full accent-brand-600"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 p-4 dark:border-slate-800">
          <button
            onClick={handleSave}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 text-sm font-medium text-white shadow-sm shadow-brand-600/25 transition hover:bg-brand-500 active:scale-[.98]"
          >
            <Check size={16} />
            ذخیره
          </button>
          <button
            onClick={onClose}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            انصراف
          </button>
        </div>
      </div>
    </div>
  );
}
