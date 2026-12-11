// ===================================
// 📦 Dashboard — داشبورد اصلی
// ===================================
// صفحۀ اصلی برنامه پس از تکمیل onboarding. این فایل همۀ بخش‌ها را
// به هم وصل می‌کند:
//   - خط زمان روز/هفته
//   - پنل اهداف و پنل کارها
//   - کرنومتر (زمان‌سنج پارت‌ها)
//   - نمایش پیشرفت روزانه
//   - مودال‌های ویرایش کار، رویداد، هدف، تنظیمات
//   - مودال «اتفاق افتاد»
//   - مودال ثبت نتیجۀ پارت (feedback)
//   - صف Undo برای حذف‌ها
//
// کامپوننت‌های داخلی همین فایل:
//   - DailyProgress → دایرۀ پیشرفت روزانه
//   - GoalsPanel    → لیست اهداف با نوار پیشرفت
//   - TasksPanel    → لیست کارها با فیلتر
//   - TaskEditor / FixedEventEditor / GoalEditor / SettingsModal
//   - مودال کرنومتر و مودال بازخورد پارت
//
// state مرکزی از AppContext می‌آید و محاسبات برنامۀ روز از buildSchedule.
// ===================================

// ایمپورت‌های اصلی: هوک‌های ری‌اکت
import React, {
  useEffect, 
  useMemo, 
  useRef,
  useState 
} from 'react';

// ایمپورت آیکون‌ها از lucide-react
import {
  AlertTriangle,
  Calendar,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Clock,
  Home,
  Moon,
  RotateCcw,
  Settings,
  Sun,
  Target,
  CalendarDays,
  Layers,
  Info,
  Pencil,
  Plus,
  Trash2,
  ListChecks,
  Check,
  Circle,
  Play,
  Pause,
  Square,
  Timer,
  CornerDownLeft,
  CalendarX
} from 'lucide-react';

// ایمپورت state مرکزی برنامه
import { useApp } from '../store/AppContext';

// ایمپورت موتور زمان‌بندی
import { buildSchedule } from '../engine/scheduler';

// ایمپورت موتور یادگیری الگوها
import { learnPatterns } from '../engine/learning';

// ایمپورت helperهای تقویم و زمان
import {
  DAY_LABELS,
  addDays,
  dateKeyOf,
  dayKeyOf,
  faNum,
  formatDateFa,
  formatDateFullFa,
  formatDuration,
  isToday,
  parseDateKey,
  sortDays,
  startOfWeek,
  todayKey,
  toHHMM,
  weekKeys,
} from '../engine/time';

// ایمپورت اجزای پایۀ رابط کاربری
import {
  Brand,
  Button,
  Card,
  CardHeader,
  Chip,
  ConfirmDialog,
  EmptyState,
  Field,
  IconButton,
  Input,
  Modal,
  ProgressBar,
  Select,
  Textarea,
  cx,
  goalTone,
} from './ui';

// ایمپورت تشخیص نوع فعالیت
import { detectEventType, TYPE_LABELS, ALL_TYPES } from '../engine/rest';

// ایمپورت کامپوننت‌های خط زمان
import { DayTimeline, TimelineLegend, WeekTimeline } from './Timeline';

// ایمپورت مودال‌های مرتبط
import DisruptionModal from './DisruptionModal';
import FixedEventsManager from './FixedEventsManager';
import JalaliDatePicker from './JalaliDatePicker';
import JalaliTimePicker from './JalaliTimePicker';
import NumberInput from './NumberInput';
import AccountSection from './AccountSection';

// ایمپورت ابزار تولید شناسه
import { uid } from '../lib/utils';

// ===================================
// مقادیر اولیه برای آیتم‌های جدید
// ===================================
// این مقادیر برای مودال‌ها و فرم‌ها استفاده میشن
const EMPTY_TASK = {
  id: '',
  goalId: null,
  title: '',
  estimatedMinutes: 60,
  deadlineDateTime: '',
  energyNeed: 'medium',
  importance: 6,
  flexibility: 'medium',
  status: 'todo',
  plannedDate: '',
  preferredTimeOfDay: null,
};

const EMPTY_EVENT = {
  id: '',
  title: '',
  daysOfWeek: ['sat'],
  startTime: '08:00',
  endTime: '12:00',
  category: 'fixed',
  eventType: null,
};

const EMPTY_GOAL = { 
  id: '',
  title: '',
  priority: 6,
  description: ''
};

// ===================================
// تابع فرمت زمان کرنومتر
// ===================================
// میلی‌ثانیه رو به فرمت 00:00.000 تبدیل می‌کنه
function formatStopwatch(milliseconds) {
  const safeMilliseconds = Math.max(0, Math.floor(milliseconds));
  const totalSeconds = Math.floor(safeMilliseconds / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const millisecondsPart = safeMilliseconds % 1000;
  const pad = (value, length = 2) => String(value).padStart(length, '0');
  const wholeTime = hours > 0
    ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(minutes)}:${pad(seconds)}`;
  return `${wholeTime}.${pad(millisecondsPart, 3)}`;
}

// ===================================
// کامپوننت نمایش پیشرفت روزانه
// ===================================
// یه دایرۀ درصدی که تعداد پارت‌های انجام‌شده، کل پارت‌ها
// و دقیقه‌های ثبت‌شده رو نشون میده
function DailyProgress({ completed, total, focusMinutes }) {
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  const circumference = 2 * Math.PI * 16;
  const offset = circumference * (1 - percent / 100);

  return (
    <div
      className="flex shrink-0 items-center gap-2 rounded-xl border-0 bg-transparent p-0 dark:bg-transparent sm:border sm:border-slate-200 sm:bg-white/80 sm:px-2 sm:py-1.5 sm:dark:border-slate-700 sm:dark:bg-slate-900/80"
      title={`${faNum(completed)} از ${faNum(total)} پارت انجام شده · ${faNum(focusMinutes)} دقیقه ثبت‌شده`}
      aria-label={`پیشرفت امروز: ${faNum(completed)} از ${faNum(total)} پارت، ${faNum(focusMinutes)} دقیقه`}
    >
      <div className="relative h-8 w-8 shrink-0 sm:h-9 sm:w-9">
        <svg viewBox="0 0 40 40" className="h-full w-full -rotate-90" aria-hidden="true">
          <circle cx="20" cy="20" r="16" fill="none" stroke="currentColor" strokeWidth="4" className="text-slate-200 dark:text-slate-700" />
          <circle
            cx="20" cy="20" r="16" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round"
            strokeDasharray={circumference} strokeDashoffset={offset}
            className="text-emerald-500 transition-[stroke-dashoffset] duration-500"
          />
        </svg>
        <span className="absolute inset-0 grid place-items-center text-[9px] font-bold tabular-nums text-slate-700 dark:text-slate-200">
          {faNum(percent)}٪
        </span>
      </div>
      <div className="hidden leading-tight md:block">
        <p className="whitespace-nowrap text-[10px] font-bold text-slate-700 dark:text-slate-200">
          {faNum(completed)} از {faNum(total)} پارت
        </p>
        <p className="mt-0.5 whitespace-nowrap text-[9px] text-slate-400">
          {faNum(focusMinutes)} دقیقه ثبت‌شده
        </p>
      </div>
    </div>
  );
}

// گزینه‌های ترجیح زمانی برای کارها
const PREFERRED_TIME_OPTIONS = [
  { id: '', label: 'فرقی نمی‌کنه' },
  { id: 'morning', label: 'صبح‌ها (۵ تا ۱۲)' },
  { id: 'afternoon', label: 'بعدازظهرها (۱۲ تا ۱۷)' },
  { id: 'evening', label: 'عصرها (۱۷ تا ۲۴)' },
  { id: 'night', label: 'شب‌ها (۰ تا ۵)' },
];

// ===================================
// کامپوننت اصلی داشبورد
// ===================================
// این کامپوننت state، مودال‌ها، کرنومتر و همۀ بخش‌های نمایشی را مدیریت می‌کند
export default function Dashboard({ onHome }) {
  // دسترسی به state مرکزی و dispatch
  const { state, dispatch } = useApp();
  const {
    profile,
    goals,
    tasks,
    fixedEvents,
    disruptions,
    plans,
    settings,
    history,
    workSessions,
    activeWorkSession,
    userPatterns,
  } = state;

  // ===================================
  // stateهای محلی کامپوننت
  // ===================================

  // تاریخ انتخاب‌شده (روز جاری در نمای خط زمان)
  const [anchorDate, setAnchorDate] = useState(todayKey());

  // نمای روز یا هفته
  const [view, setView] = useState('day');

  // مودال‌های باز
  const [taskDraft, setTaskDraft] = useState(null);
  const [eventDraft, setEventDraft] = useState(null);
  const [goalDraft, setGoalDraft] = useState(null);
  const [showDisruption, setShowDisruption] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showEventsManager, setShowEventsManager] = useState(false);

  // فیلتر پنل کارها
  const [taskFilter, setTaskFilter] = useState('today');

  // پیام کوتاه Toast
  const [toast, setToast] = useState(null);

  // ساعت فعلی برای کرنومتر
  const [clockNow, setClockNow] = useState(Date.now());

  // فرم بازخورد بعد از هر پارت
  const [feedbackSession, setFeedbackSession] = useState(null);
  const [feedbackEnergy, setFeedbackEnergy] = useState(null);
  const [feedbackMinutes, setFeedbackMinutes] = useState(1);
  const [deferredFeedbackId, setDeferredFeedbackId] = useState(null);

  // مودال کرنومتر
  const [showStopwatch, setShowStopwatch] = useState(false);
  const [selectedTimerBlock, setSelectedTimerBlock] = useState(null);

  // ذخیرۀ دقیقه‌ای که از اون به بعد باید برنامه دوباره چیده بشه
  const [replanFrom, setReplanFrom] = useState(null);

  // صف آیتم‌های حذف‌شده برای Undo
  const [deletedItems, setDeletedItems] = useState([]);
  const deleteTimers = useRef(new Map());

  // ===================================
  // پاکسازی تایمرها هنگام unmount
  // ===================================
  useEffect(() => () => {
    deleteTimers.current.forEach(({ interval, exit, remove }) => {
      clearInterval(interval);
      clearTimeout(exit);
      clearTimeout(remove);
    });
    deleteTimers.current.clear();
  }, []);

  // ===================================
  // محاسبات پایۀ تاریخ و برنامه
  // ===================================
  const weekStartDay = profile?.weekStartDay || 'sat';
  const anchorDayKey = dayKeyOf(parseDateKey(anchorDate));
  const activePlan = plans[anchorDate];

  // محاسبۀ آخرین پارت ثبت‌شده برای برنامه‌ریزی مجدد
  const recordedWorkEnd = useMemo(
    () => workSessions
      .filter((session) => session.dateKey === anchorDate && session.outcome !== 'unreviewed')
      .reduce((latest, session) => Math.max(latest, Number(session.blockEnd) || 0), 0),
    [workSessions, anchorDate]
  );

  // تعیین دقیقه‌ای که برنامه از اون به بعد باید دوباره چیده بشه
  const plannedFromMinute = Math.max(
    Number(activePlan?.options?.fromMinute) || 0,
    replanFrom?.dateKey === anchorDate ? Number(replanFrom.minute) || 0 : 0,
    recordedWorkEnd
  );

  // استخراج الگوهای زمانی از تاریخچه (برای استفاده در زمان‌بند)
  const patterns = useMemo(() => learnPatterns(history), [history]);

  // ===================================
  // برنامۀ روز انتخاب‌شده
  // ===================================
  // این useMemo برنامۀ روز رو میسازه و پارت‌های ثبت‌شده رو هم بهش اضافه میکنه
  const schedule = useMemo(() => {
    const planned = buildSchedule({
      dateKey: anchorDate,
      dayKey: anchorDayKey,
      profile,
      fixedEvents,
      tasks,
      disruptions,
      patterns,
      userPatterns,
      settings,
      priorities: activePlan?.priorities || {},
      options: {
        ...(activePlan?.options || {}),
        ...(plannedFromMinute > 0 ? { fromMinute: plannedFromMinute } : {}),
      },
    });
    const completedBlocks = workSessions
      .filter((session) =>
        session.dateKey === anchorDate &&
        ['part-completed', 'completed'].includes(session.outcome) &&
        Number.isFinite(Number(session.blockStart)) &&
        Number.isFinite(Number(session.blockEnd))
      )
      .map((session) => ({
        id: `logged-${session.id}`,
        type: 'task',
        refId: session.taskId,
        title: session.totalParts > 1
          ? `${session.taskTitle} (پارت ${session.partIndex}/${session.totalParts})`
          : session.taskTitle,
        baseTitle: session.taskTitle,
        start: Number(session.blockStart),
        end: Number(session.blockEnd),
        partIndex: session.partIndex || 1,
        totalParts: session.totalParts || 1,
        completed: true,
      }));
    const completedIds = new Set(completedBlocks.map((block) => block.id));
    return {
      ...planned,
      blocks: [...planned.blocks.filter((block) => !completedIds.has(block.id)), ...completedBlocks]
        .sort((a, b) => a.start - b.start),
    };
  }, [
    anchorDate,
    anchorDayKey,
    profile,
    fixedEvents,
    tasks,
    disruptions,
    patterns,
    userPatterns,
    settings,
    activePlan,
    replanFrom,
    plannedFromMinute,
    workSessions,
  ]);

  // ===================================
  // برنامۀ هفته (۷ روز)
  // ===================================
  const week = useMemo(
    () =>
      weekKeys(anchorDate, weekStartDay).map((key) => {
        const dayKey = dayKeyOf(parseDateKey(key));
        return {
          dateKey: key,
          dayKey,
          schedule: buildSchedule({
            dateKey: key,
            dayKey,
            profile,
            fixedEvents,
            tasks,
            disruptions,
            patterns,
            userPatterns,
            settings,
            priorities: plans[key]?.priorities || {},
            options: plans[key]?.options || {},
          }),
        };
      }),
    [
      anchorDate,
      weekStartDay,
      profile,
      fixedEvents,
      tasks,
      disruptions,
      patterns,
      userPatterns,
      settings,
      plans,
    ]
  );

  // شناسۀ کارهایی که در برنامۀ روز جاشده‌اند
  const scheduledIds = useMemo(
    () => new Set(schedule.blocks.filter((b) => b.type === 'task').map((b) => b.refId)),
    [schedule]
  );

  // ===================================
  // محاسبۀ پیشرفت روزانه
  // ===================================
  // برای نمایش در دایرۀ بالای هدر (DailyProgress)
  const dailyProgress = useMemo(() => {
    const dateTaskIds = new Set([
      ...scheduledIds,
      ...schedule.unscheduledTaskIds,
      ...workSessions.filter((session) => session.dateKey === anchorDate).map((session) => session.taskId),
      ...tasks.filter((task) =>
        task.plannedDate === anchorDate || task.deadlineDateTime?.slice(0, 10) === anchorDate
      ).map((task) => task.id),
    ]);
    const dailyTasks = tasks.filter((task) => dateTaskIds.has(task.id));
    const partMinutes = Math.max(1, Number(settings?.taskPartMinutes) || 45);
    const progress = dailyTasks.reduce((counts, task) => {
      const estimated = Math.max(1, Number(task.estimatedMinutes) || 30);
      const sessions = workSessions.filter((session) =>
        session.taskId === task.id && session.dateKey === anchorDate &&
        ['part-completed', 'completed'].includes(session.outcome)
      );
      const sessionParts = Math.max(1, ...sessions.map((session) => Number(session.totalParts) || 1));
      const totalParts = task.status === 'done'
        ? Math.max(sessionParts, Math.ceil(estimated / partMinutes))
        : Math.max(Math.ceil(estimated / partMinutes), sessionParts);
      const completedParts = task.status === 'done'
        ? totalParts
        : Math.min(totalParts, new Set(sessions.filter((session) => session.outcome === 'part-completed')
          .map((session) => `${session.partIndex || 1}`)).size);
      counts.completed += completedParts;
      counts.total += totalParts;
      return counts;
    }, { completed: 0, total: 0 });
    const focusMinutes = workSessions
      .filter((session) => session.dateKey === anchorDate && session.outcome !== 'unreviewed' && session.outcome !== 'cancelled')
      .reduce((sum, session) => sum + (Number(session.actualMinutes) || 0), 0);
    return { ...progress, focusMinutes };
  }, [schedule, scheduledIds, tasks, workSessions, anchorDate, settings?.taskPartMinutes]);

  // ===================================
  // فیلتر و مرتب‌سازی کارهای پنل TasksPanel
  // ===================================
  const filteredTasks = useMemo(() => {
    const today = todayKey();
    const now = Date.now();

    const list = tasks.filter((t) => {
      const deadlineKey = t.deadlineDateTime
        ? t.deadlineDateTime.slice(0, 10)
        : null;
      const deadlineTime = t.deadlineDateTime
        ? new Date(t.deadlineDateTime).getTime()
        : null;

      switch (taskFilter) {
        case 'today':
          return (
            t.status !== 'done' &&
            (scheduledIds.has(t.id) ||
              t.plannedDate === today ||
              deadlineKey === today ||
              (deadlineTime && deadlineTime < now))
          );
        case 'week': {
          const weekStart = startOfWeek(today, weekStartDay);
          const weekEnd = addDays(weekStart, 6);
          return (
            (t.plannedDate && t.plannedDate >= weekStart && t.plannedDate <= weekEnd) ||
            (deadlineKey && deadlineKey >= weekStart && deadlineKey <= weekEnd) ||
            scheduledIds.has(t.id)
          );
        }
        case 'overdue':
          return t.status !== 'done' && deadlineTime && deadlineTime < now;
        default:
          return true;
      }
    });

    return list.sort((a, b) => {
      const aDone = a.status === 'done' ? 1 : 0;
      const bDone = b.status === 'done' ? 1 : 0;
      if (aDone !== bDone) return aDone - bDone;

      const importanceDiff =
        (Number(b.importance) || 0) - (Number(a.importance) || 0);
      if (importanceDiff !== 0) return importanceDiff;

      const statusRank = { doing: 0, todo: 1, done: 2 };
      const statusDiff =
        (statusRank[a.status] ?? 1) - (statusRank[b.status] ?? 1);
      if (statusDiff !== 0) return statusDiff;

      return (Number(a.estimatedMinutes) || 0) - (Number(b.estimatedMinutes) || 0);
    });
  }, [tasks, taskFilter, scheduledIds, weekStartDay]);

  // اهداف مرتب‌شده بر اساس اولویت
  const sortedGoals = useMemo(
    () => [...goals].sort((a, b) => (b.priority || 0) - (a.priority || 0)),
    [goals]
  );

  // ===================================
  // توابع کمکی
  // ===================================

  // نمایش پیام Toast برای چند ثانیه
  const showToast = (message, duration = 4200) => {
    setToast(message);
    setTimeout(() => setToast(null), duration);
  };

  // ===================================
  // هشدار کارهای جامانده
  // ===================================
  // اگه بعضی کارها امروز جا نشن، به کاربر اطلاع میده
  useEffect(() => {
    if (!isToday(anchorDate) || schedule.unscheduledTaskIds.length === 0) return;

    const deferred = [...new Set(schedule.unscheduledTaskIds)]
      .map((id) => tasks.find((task) => task.id === id))
      .filter(Boolean);
    if (deferred.length === 0) return;

    const titles = deferred.slice(0, 2).map((task) => `«${task.title}»`).join('، ');
    const extra = deferred.length > 2 ? ` و ${faNum(deferred.length - 2)} کار دیگر` : '';
    showToast(`${titles}${extra} به‌دلیل کمبود وقت در برنامۀ امروز جا نشد.`, 8000);
  }, [anchorDate, schedule.unscheduledTaskIds, tasks]);

  // ===================================
  // محاسبۀ زمان سپری‌شدۀ کرنومتر
  // ===================================
  const elapsedWorkMs = activeWorkSession
    ? (activeWorkSession.elapsedBeforeRunMs || 0) + (
        activeWorkSession.runningSince
          ? Math.max(0, clockNow - activeWorkSession.runningSince)
          : 0
      )
    : 0;

  // به‌روزرسانی ساعت کرنومتر وقتی در حال اجراست
  useEffect(() => {
    if (!activeWorkSession || activeWorkSession.paused) return undefined;
    const interval = window.setInterval(() => setClockNow(Date.now()), 37);
    return () => window.clearInterval(interval);
  }, [activeWorkSession?.id, activeWorkSession?.paused]);

  // ===================================
  // نمایش خودکار فرم بازخورد پارت‌های ثبت‌نشده
  // ===================================
  // اگه پارت ثبت‌نشده‌ای وجود داشته باشه، بعد از رفرش یا بستن مودال دوباره ظاهر میشه
  useEffect(() => {
    if (feedbackSession) return;
    const pending = [...workSessions].reverse().find((session) => session.outcome === 'unreviewed');
    if (pending && pending.id !== deferredFeedbackId) {
      setFeedbackSession({
        id: pending.id,
        title: pending.taskTitle,
        actualMinutes: pending.actualMinutes,
        dateKey: pending.dateKey,
        taskId: pending.taskId,
        plannedMinutes: pending.plannedMinutes,
        partIndex: pending.partIndex,
      });
      setFeedbackMinutes(pending.actualMinutes);
    }
  }, [workSessions, feedbackSession, deferredFeedbackId]);

  // ===================================
  // اعلان پایان زمان پارت
  // ===================================
  // وقتی زمان پارت تموم شد، به کاربر Toast نشون میده
  useEffect(() => {
    if (
      !activeWorkSession || activeWorkSession.paused || activeWorkSession.targetNotified ||
      elapsedWorkMs < activeWorkSession.plannedMinutes * 60000
    ) return;

    dispatch({ type: 'MARK_WORK_SESSION_NOTIFIED' });
    const notice = `زمان پارت «${activeWorkSession.taskTitle}» رسید؛ اگر هنوز مشغولی، ادامه بده.`;
    setToast(notice);
    window.setTimeout(() => setToast((current) => current === notice ? null : current), 6000);
  }, [activeWorkSession, elapsedWorkMs, dispatch]);

  // ===================================
  // توابع مدیریت کرنومتر
  // ===================================

  // شروع کرنومتر برای یک بلوک از برنامه
  const startWorkSession = (block) => {
    if (activeWorkSession) {
      showToast('اول زمان‌سنج فعلی را متوقف کن.');
      return;
    }
    if (!isToday(anchorDate)) {
      showToast('زمان‌سنج فقط برای برنامۀ امروز فعال است.');
      return;
    }
    const task = tasks.find((item) => item.id === block.refId);
    if (!task) return;
    const now = Date.now();
    dispatch({
      type: 'START_WORK_SESSION',
      payload: {
        id: uid(),
        taskId: task.id,
        taskTitle: task.title,
        dateKey: anchorDate,
        partIndex: block.partIndex || 1,
        totalParts: block.totalParts || 1,
        plannedMinutes: Math.max(1, block.end - block.start),
        blockStart: block.start,
        blockEnd: block.end,
        startedAt: new Date(now).toISOString(),
        runningSince: now,
        elapsedBeforeRunMs: 0,
        paused: false,
        targetNotified: false,
      },
    });
    dispatch({ type: 'SET_TASK_STATUS', payload: { id: task.id, status: 'doing' } });
    setClockNow(now);
  };

  // مکث کرنومتر
  const pauseWorkSession = () => dispatch({ type: 'PAUSE_WORK_SESSION' });

  // ادامۀ کرنومتر
  const resumeWorkSession = () => {
    setClockNow(Date.now());
    dispatch({ type: 'RESUME_WORK_SESSION' });
  };

  // توقف کرنومتر و ذخیرۀ زمان واقعی
  const stopWorkSession = () => {
    if (!activeWorkSession) return;
    const now = Date.now();
    const exactElapsed = (activeWorkSession.elapsedBeforeRunMs || 0) + (
      activeWorkSession.runningSince
        ? Math.max(0, now - activeWorkSession.runningSince)
        : 0
    );
    dispatch({ type: 'STOP_WORK_SESSION' });
    setFeedbackEnergy(null);
    setFeedbackSession({
      id: activeWorkSession.id,
      title: activeWorkSession.taskTitle,
      actualMinutes: Math.max(1, Math.round(exactElapsed / 60000)),
      dateKey: activeWorkSession.dateKey,
      taskId: activeWorkSession.taskId,
      plannedMinutes: activeWorkSession.plannedMinutes,
      partIndex: activeWorkSession.partIndex,
    });
    setFeedbackMinutes(Math.max(1, Math.round(exactElapsed / 60000)));
    setShowStopwatch(false);
    if (activeWorkSession.dateKey === todayKey()) {
      const nowDate = new Date(now);
      setReplanFrom({
        dateKey: activeWorkSession.dateKey,
        minute: nowDate.getHours() * 60 + nowDate.getMinutes(),
      });
    }
  };

  // ===================================
  // فرم بازخورد نتیجۀ پارت
  // ===================================
  // بعد از ثبت زمان واقعی یا کلیک روی دکمۀ گزارش، این فرم باز میشه
  const openOutcomeForm = (block) => {
    const task = tasks.find((item) => item.id === block.refId);
    if (!task) return;
    const id = uid();
    const plannedMinutes = Math.max(1, block.end - block.start);
    const session = {
      id,
      taskId: task.id,
      taskTitle: task.title,
      dateKey: anchorDate,
      partIndex: block.partIndex || 1,
      plannedMinutes,
      totalParts: block.totalParts || 1,
      blockStart: block.start,
      blockEnd: block.end,
      actualMinutes: plannedMinutes,
      startedAt: null,
      endedAt: new Date().toISOString(),
      outcome: 'unreviewed',
      energy: null,
    };
    dispatch({ type: 'STORE_WORK_SESSION', payload: session });
    setFeedbackSession({
      id,
      title: task.title,
      actualMinutes: plannedMinutes,
      dateKey: anchorDate,
      taskId: task.id,
      plannedMinutes,
      partIndex: block.partIndex || 1,
    });
    setFeedbackMinutes(plannedMinutes);
    setFeedbackEnergy(null);
  };

  // ثبت نتیجۀ پارت (انجام‌شده، ناقص، لغو)
  const reviewWorkSession = (outcome) => {
    if (!feedbackSession) return;
    dispatch({
      type: 'REVIEW_WORK_SESSION',
      payload: {
        id: feedbackSession.id,
        outcome,
        energy: feedbackEnergy,
        actualMinutes: Math.max(1, Number(feedbackMinutes) || 1),
      },
    });
    if (feedbackSession.dateKey === todayKey()) {
      const nowDate = new Date();
      setReplanFrom({ dateKey: feedbackSession.dateKey, minute: nowDate.getHours() * 60 + nowDate.getMinutes() });
    }
    setFeedbackSession(null);
    const message = outcome === 'completed'
      ? `«${feedbackSession.title}» به‌عنوان کار کامل‌شده ثبت شد.`
      : outcome === 'part-completed'
        ? `این پارت ثبت شد؛ ادامۀ کار در برنامه باقی ماند.`
        : outcome === 'cancelled'
          ? `این پارت برای امروز لغو شد.`
          : `زمان واقعی ثبت شد؛ این پارت برای ادامه در برنامه می‌ماند.`;
    showToast(`${message} برنامۀ باقی‌مانده به‌روز شد.`);
  };

  // بلوک‌های کار برای نمایش در کرنومتر
  const timerBlocks = schedule.blocks.filter((block) => block.type === 'task');

  // باز کردن مودال ویرایش کار
  const openTask = (task) => setTaskDraft({ ...EMPTY_TASK, ...task });

  // باز کردن مودال کار جدید
  const openNewTask = (defaults = {}) =>
    setTaskDraft({ ...EMPTY_TASK, plannedDate: todayKey(), ...defaults });

  // باز کردن مودال ویرایش کار با شناسه
  const openTaskById = (id) => {
    const task = tasks.find((t) => t.id === id);
    if (task) openTask(task);
  };

  // ذخیرۀ کار (جدید یا ویرایش‌شده)
  const saveTask = (task) => {
    const isNew = !tasks.some((existing) => existing.id === task.id);
    dispatch({
      type: 'UPSERT_TASK',
      payload: isNew ? { ...task, createdAt: new Date().toISOString() } : task,
    });
    if (isNew && task.plannedDate === todayKey()) setAnchorDate(todayKey());
    setTaskDraft(null);
  };

  // ===================================
  // مدیریت Undo برای حذف
  // ===================================
  // این تابع یه آیتم رو حذف میکنه و یه صف Undo با شمارش معکوس ۵ ثانیه‌ای نشون میده
  const deleteWithUndo = (entityType, item) => {
    const uniqueId = uid();

    setDeletedItems((prev) => [
      ...prev,
      {
        id: uniqueId,
        entityType,
        item,
        countdown: 5,
        isExiting: false,
      },
    ]);

    dispatch({ type: `DELETE_${entityType}`, payload: item.id });

    const timerRecord = { interval: null, exit: null, remove: null };
    timerRecord.interval = setInterval(() => {
      setDeletedItems((prev) =>
        prev.map((d) =>
          d.id === uniqueId
            ? { ...d, countdown: Math.max(0, d.countdown - 1) }
            : d
        )
      );
    }, 1000);

    timerRecord.exit = setTimeout(() => {
      setDeletedItems((prev) =>
        prev.map((d) => (d.id === uniqueId ? { ...d, isExiting: true } : d))
      );

      timerRecord.remove = setTimeout(() => {
        setDeletedItems((prev) => prev.filter((d) => d.id !== uniqueId));
        deleteTimers.current.delete(uniqueId);
      }, 300);

      clearInterval(timerRecord.interval);
    }, 5000);
    deleteTimers.current.set(uniqueId, timerRecord);
  };

  // بازگردانی آیتم حذف‌شده
  const undoDelete = (uniqueId) => {
    const target = deletedItems.find((d) => d.id === uniqueId);
    if (!target) return;
    const timers = deleteTimers.current.get(uniqueId);
    if (timers) {
      clearInterval(timers.interval);
      clearTimeout(timers.exit);
      clearTimeout(timers.remove);
      deleteTimers.current.delete(uniqueId);
    }

    dispatch({
      type: `UPSERT_${target.entityType}`,
      payload: target.item,
    });

    setDeletedItems((prev) =>
      prev.map((d) => (d.id === uniqueId ? { ...d, isExiting: true } : d))
    );

    const remove = setTimeout(() => {
      setDeletedItems((prev) => prev.filter((d) => d.id !== uniqueId));
    }, 300);
    deleteTimers.current.set(uniqueId, { interval: null, exit: null, remove });
  };

  // تغییر پوسته بین روشن و تاریک
  const toggleTheme = () =>
    dispatch({
      type: 'SET_THEME',
      payload: state.theme === 'dark' ? 'light' : 'dark',
    });

  // چرخۀ وضعیت کار (todo → doing → done → todo)
  const nextTaskStatus = (status) =>
    status === 'todo' ? 'doing' : status === 'doing' ? 'done' : 'todo';

  // ===================================
  // رندر اصلی
  // ===================================
  return (
    <div className="app-visual-shell min-h-app bg-slate-50 dark:bg-slate-950">
      
      {/* ================ هدر بالا ================ */}
      {/* شامل لوگو، پیشرفت روزانه، کرنومتر، ثبت رویداد، تنظیمات */}
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/80 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/80">
        <div className="mx-auto flex h-16 max-w-[1500px] items-center gap-2 px-4">
          <Brand size="sm" />

          <div className="flex-1" />

          <DailyProgress {...dailyProgress} />

          <Button size="sm" variant={activeWorkSession ? 'primary' : 'outline'} aria-label="کرنومتر" onClick={() => setShowStopwatch(true)}>
            <Timer size={15} />
            <span className="hidden sm:inline">کرنومتر</span>
            {activeWorkSession && <span className="font-mono tabular-nums">{formatStopwatch(elapsedWorkMs)}</span>}
          </Button>

          <Button
            size="sm"
            className="hidden sm:inline-flex !bg-rose-600 !text-white hover:!bg-rose-500 shadow-sm shadow-rose-600/25"
            onClick={() => setShowDisruption(true)}
          >
            <AlertTriangle size={15} />
            ثبت رویداد غیرمنتظره
          </Button>

          <IconButton
            label="رویداد غیرمنتظره"
            className="sm:hidden !bg-rose-50 !text-rose-600 hover:!bg-rose-100 dark:!bg-rose-500/10 dark:!text-rose-400"
            onClick={() => setShowDisruption(true)}
          >
            <AlertTriangle size={17} />
          </IconButton>

          {onHome && (
            <Button
              size="sm"
              variant="ghost"
              onClick={onHome}
              className="hidden sm:inline-flex"
            >
              <Home size={15} />
              صفحه اصلی
            </Button>
          )}

          {onHome && (
            <IconButton
              label="صفحه اصلی"
              className="sm:hidden"
              onClick={onHome}
            >
              <Home size={17} />
            </IconButton>
          )}

          <IconButton label="تغییر پوسته" onClick={toggleTheme}>
            {state.theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </IconButton>

          <IconButton label="تنظیمات" onClick={() => setShowSettings(true)}>
            <Settings size={17} />
          </IconButton>
        </div>
      </header>

      {/* ================ محتوای اصلی ================ */}
      <main className="mx-auto max-w-[1500px] space-y-5 px-4 py-6">
        
        {/* بخش خوش‌آمدگویی و آمار روز */}
        <section className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold text-slate-800 dark:text-slate-100 sm:text-2xl">
              سلام {profile?.displayName} 👋
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              امروز {formatDateFullFa(todayKey())} · روز کاری از {profile?.wakeTime} تا{' '}
              {profile?.sleepTime}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Chip tone={schedule.stats.freeMinutes > 120 ? 'emerald' : 'amber'}>
              <Clock size={11} />
              {formatDuration(schedule.stats.freeMinutes)} زمان آزاد
            </Chip>
            <Chip tone="indigo">
              <Layers size={11} />
              {schedule.stats.placedCount} کار جاشده
            </Chip>
            {schedule.stats.unscheduledCount > 0 && (
              <Chip tone="rose">
                <AlertTriangle size={11} />
                {schedule.stats.unscheduledCount} کار جامانده
              </Chip>
            )}
          </div>
        </section>

        {/* پیام Toast */}
        {toast && (
          <div className="animate-in flex items-start gap-2.5 rounded-2xl border border-brand-200 bg-brand-50/70 p-3.5 text-xs leading-6 text-brand-800 dark:border-brand-500/20 dark:bg-brand-500/10 dark:text-brand-200">
            <Info size={15} className="mt-0.5 shrink-0" />
            <span>{toast}</span>
          </div>
        )}

        {/* ================ شبکۀ اصلی سه‌ستونی ================ */}
        {/* ستون ۱: خط زمان، ستون ۲: اهداف، ستون ۳: کارها */}
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          
          {/* ================ ستون خط زمان ================ */}
          {/* شامل انتخاب روز، نمای روز/هفته، و خود خط زمان */}
          <section className="xl:col-span-6">
            <Card>
              <CardHeader
                icon={CalendarDays}
                title="خط زمان"
                subtitle={formatDateFullFa(anchorDate)}
                action={
                <div className="flex items-center gap-1.5">
                    
                    {/* دکمۀ مدیریت رویدادهای ثابت */}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setShowEventsManager(true)}
                      className="hidden sm:inline-flex"
                    >
                      <Calendar size={14} />
                      رویدادها
                    </Button>
                    <IconButton
                      label="رویدادها"
                      className="sm:hidden"
                      onClick={() => setShowEventsManager(true)}
                    >
                      <Calendar size={17} />
                    </IconButton>

                    {/* دکمۀ کار جدید */}
                    <Button size="sm" className="hidden sm:inline-flex" onClick={() => openNewTask()}>
                      <Plus size={14} />
                      کار جدید
                    </Button>
                    <IconButton label="کار جدید" className="sm:hidden" onClick={() => openNewTask()}>
                      <Plus size={17} />
                    </IconButton>

                    {/* سوییچ نمای روز و هفته */}
                    <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-0.5 dark:bg-slate-800">
                      <button
                        onClick={() => setView('day')}
                        className={cx(
                          'rounded-lg px-2.5 py-1 text-[11px] font-bold transition',
                          view === 'day'
                            ? 'bg-white text-slate-700 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                            : 'text-slate-400'
                        )}
                      >
                        روز
                      </button>
                      <button
                        onClick={() => setView('week')}
                        className={cx(
                          'rounded-lg px-2.5 py-1 text-[11px] font-bold transition',
                          view === 'week'
                            ? 'bg-white text-slate-700 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                            : 'text-slate-400'
                        )}
                      >
                        هفته
                      </button>
                    </div>
                  </div>
                }
              />

              {/* نوار انتخاب روزهای هفته */}
              <div className="flex items-center gap-1.5 px-4 pb-3">
                <IconButton
                  label="هفتهٔ قبل"
                  onClick={() => setAnchorDate(addDays(anchorDate, -7))}
                >
                  <ChevronRight size={17} />
                </IconButton>

                <div className="flex flex-1 gap-1 overflow-x-auto">
                  {week.map((day) => {
                    const active = day.dateKey === anchorDate;
                    return (
                      <button
                        key={day.dateKey}
                        onClick={() => setAnchorDate(day.dateKey)}
                        className={cx(
                          'min-w-[54px] flex-1 rounded-xl px-1.5 py-2 text-center transition',
                          active
                            ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/25'
                            : 'bg-slate-50 text-slate-500 hover:bg-slate-100 dark:bg-slate-800/60 dark:text-slate-400 dark:hover:bg-slate-800'
                        )}
                      >
                        <div className="text-[10px] font-bold opacity-80">
                          {DAY_LABELS[day.dayKey].slice(0, 3)}
                        </div>
                        <div className="mt-0.5 text-xs font-extrabold tabular-nums">
                          {parseDateKey(day.dateKey).getDate()}
                        </div>
                        {isToday(day.dateKey) && (
                          <div className="mx-auto mt-0.5 h-1 w-1 rounded-full bg-current opacity-70" />
                        )}
                      </button>
                    );
                  })}
                </div>

                <IconButton
                  label="هفتهٔ بعد"
                  onClick={() => setAnchorDate(addDays(anchorDate, 7))}
                >
                  <ChevronLeft size={17} />
                </IconButton>
              </div>

              {/* بنر سناریوی فعال (اگه سناریویی اعمال شده باشه) */}
              {activePlan && (
                <div className="mx-4 mb-3 flex flex-wrap items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50/60 px-3 py-2 dark:border-amber-500/20 dark:bg-amber-500/5">
                  <Chip tone="amber">سناریو: {activePlan.title}</Chip>
                  <span className="flex-1 text-[11px] text-amber-700 dark:text-amber-300">
                    برنامهٔ این روز بر اساس انتخاب تو بازچینی شده است.
                  </span>
                  <Button
                    size="xs"
                    variant="outline"
                    onClick={() =>
                      dispatch({ type: 'CLEAR_PLAN', payload: { dateKey: anchorDate } })
                    }
                  >
                    <RotateCcw size={12} />
                    بازنشانی
                  </Button>
                </div>
              )}

              {/* خط زمان یا نمای هفته */}
              <div className="px-4 pb-4">
                {view === 'day' ? (
                  <DayTimeline
                    schedule={schedule}
                    goals={goals}
                    onTaskClick={openTaskById}
                    onFreeClick={() => openNewTask({ plannedDate: anchorDate })}
                    onReportTask={openOutcomeForm}
                  />
                ) : (
                  <WeekTimeline
                    days={week}
                    onSelectDay={(key) => {
                      setAnchorDate(key);
                      setView('day');
                    }}
                  />
                )}
              </div>

              {/* راهنمای رنگ‌های خط زمان */}
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 pb-4 pt-2">
                <TimelineLegend />
              </div>
            </Card>
          </section>

          {/* ================ ستون اهداف ================ */}
          <section className="xl:col-span-3">
            <GoalsPanel
              goals={sortedGoals}
              tasks={tasks}
              onAdd={() => setGoalDraft({ ...EMPTY_GOAL })}
              onEdit={(goal) => setGoalDraft({ ...goal })}
              onDelete={(id) => {
                const goal = goals.find((g) => g.id === id);
                if (goal) deleteWithUndo('GOAL', goal);
              }}
              onQuickTask={(goalId, title) => {
                dispatch({
                  type: 'UPSERT_TASK',
                  payload: {
                    ...EMPTY_TASK,
                    id: uid(),
                    goalId,
                    title,
                    estimatedMinutes: settings.defaultTaskMinutes || 60,
                    plannedDate: anchorDate,
                  },
                });
                showToast(`کار «${title}» به هدف اضافه شد.`);
              }}
            />
          </section>

          {/* ================ ستون کارها ================ */}
          <section className="xl:col-span-3">
            <TasksPanel
              tasks={filteredTasks}
              totalOpen={tasks.filter((t) => t.status !== 'done').length}
              goals={goals}
              filter={taskFilter}
              onFilterChange={setTaskFilter}
              onAdd={() => openNewTask()}
              onEdit={openTask}
              onDelete={(id) => {
                const task = tasks.find((t) => t.id === id);
                if (task) deleteWithUndo('TASK', task);
              }}
              onStatus={(id, status) =>
                dispatch({ type: 'SET_TASK_STATUS', payload: { id, status } })
              }
            />
          </section>
        </div>
      </main>

      {/* ================= مودال‌ها ================= */}

      {/* مودال ویرایش کار */}
      <TaskEditor
        open={!!taskDraft}
        initial={taskDraft}
        goals={sortedGoals}
        onClose={() => setTaskDraft(null)}
        onSave={saveTask}
        onDelete={(id) => {
          const task = tasks.find((t) => t.id === id);
          if (task) deleteWithUndo('TASK', task);
          setTaskDraft(null);
        }}
      />

      {/* مودال ویرایش رویداد ثابت */}
      <FixedEventEditor
        open={!!eventDraft}
        initial={eventDraft}
        userPatterns={userPatterns}
        onClose={() => setEventDraft(null)}
        onSave={(event) => {
          if (event.eventType) {
            dispatch({
              type: 'SET_USER_PATTERN',
              payload: {
                title: event.title,
                type: event.eventType,
              },
            });
          }

          dispatch({ type: 'UPSERT_FIXED_EVENT', payload: event });
          setEventDraft(null);
        }}
        onDelete={(id) => {
          const event = fixedEvents.find((e) => e.id === id);
          if (event) deleteWithUndo('FIXED_EVENT', event);
          setEventDraft(null);
        }}
      />

      {/* مودال ویرایش هدف */}
      <GoalEditor
        open={!!goalDraft}
        initial={goalDraft}
        onClose={() => setGoalDraft(null)}
        onSave={(goal) => {
          dispatch({ type: 'UPSERT_GOAL', payload: goal });
          setGoalDraft(null);
        }}
        onDelete={(id) => {
          const goal = goals.find((g) => g.id === id);
          if (goal) deleteWithUndo('GOAL', goal);
          setGoalDraft(null);
        }}
      />

      {/* مودال تنظیمات */}
      <SettingsModal
        open={showSettings}
        onClose={() => setShowSettings(false)}
        profile={profile}
        settings={settings}
        planActive={!!activePlan}
        onClearPlan={() =>
          dispatch({ type: 'CLEAR_PLAN', payload: { dateKey: anchorDate } })
        }
        onSave={({ profile: p, settings: s }) => {
          dispatch({ type: 'SET_PROFILE', payload: p });
          dispatch({ type: 'SET_SETTINGS', payload: s });
          setShowSettings(false);
          showToast('تنظیمات ذخیره شد.');
        }}
        onReset={() => {
          dispatch({ type: 'RESET' });
          setShowSettings(false);
        }}
      />

      {/* مودال «اتفاق افتاد» */}
      <DisruptionModal
        open={showDisruption}
        onClose={() => setShowDisruption(false)}
        defaultDateKey={anchorDate}
        onApplied={(dateKey, scenario) => {
          setAnchorDate(dateKey);
          setView('day');
          showToast(
            `سناریوی «${scenario.title}» اعمال شد. برنامهٔ ${formatDateFullFa(
              dateKey
            )} بازچینی شد.`
          );
        }}
      />

      {/* مودال مدیریت رویدادهای ثابت */}
      <FixedEventsManager
        open={showEventsManager}
        onClose={() => setShowEventsManager(false)}
        events={fixedEvents}
        onAdd={() => {
          setShowEventsManager(false);
          setEventDraft({ ...EMPTY_EVENT });
        }}
        onEdit={(event) => {
          setShowEventsManager(false);
          setEventDraft({ ...event });
        }}
        onDelete={(event) => {
          setShowEventsManager(false);
          deleteWithUndo('FIXED_EVENT', event);
        }}
      />

      {/* ================= مودال کرنومتر ================= */}
      {/* برای شروع/مکث/توقف و ثبت زمان واقعی پارت‌ها */}
      <Modal
        open={showStopwatch}
        onClose={() => setShowStopwatch(false)}
        title="کرنومتر"
        subtitle="یک پارت از برنامۀ امروز انتخاب کن و هر وقت خواستی زمان‌گیری را متوقف کن."
      >
        {activeWorkSession ? (
          <div className="space-y-5 text-center" dir="rtl">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              {activeWorkSession.taskTitle} · پارت {faNum(activeWorkSession.partIndex)}
            </p>
            <p className="font-mono text-4xl font-medium tracking-[0.06em] tabular-nums text-brand-600 dark:text-brand-300 sm:text-5xl">
              {formatStopwatch(elapsedWorkMs).split('.')[0]}
              <span className="text-2xl font-normal tracking-normal text-brand-400 dark:text-brand-400 sm:text-3xl">
                .{formatStopwatch(elapsedWorkMs).split('.')[1]}
              </span>
            </p>
            <p className="text-xs text-slate-500">
              زمان برنامه‌ریزی‌شده: {formatDuration(activeWorkSession.plannedMinutes)}
              {elapsedWorkMs >= activeWorkSession.plannedMinutes * 60000 && ' · زمان پارت گذشته؛ زمان‌گیری ادامه دارد'}
            </p>
            <div className="flex justify-center gap-2">
              <Button variant="outline" onClick={activeWorkSession.paused ? resumeWorkSession : pauseWorkSession}>
                {activeWorkSession.paused ? <Play size={14} fill="currentColor" /> : <Pause size={14} />}
                {activeWorkSession.paused ? 'ادامه' : 'مکث'}
              </Button>
              <Button onClick={stopWorkSession}>
                <Square size={13} fill="currentColor" />
                توقف و ثبت نتیجه
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3" dir="rtl">
            {!isToday(anchorDate) && (
              <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
                برای شروع کرنومتر، روز امروز را در داشبورد انتخاب کن.
              </p>
            )}
            <div className="max-h-72 space-y-2 overflow-y-auto">
              {timerBlocks.map((block) => {
                const selected = selectedTimerBlock?.id === block.id;
                return (
                  <button
                    key={block.id}
                    type="button"
                    onClick={() => setSelectedTimerBlock(block)}
                    className={cx(
                      'flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-right transition',
                      selected
                        ? 'border-brand-400 bg-brand-50 dark:border-brand-500/50 dark:bg-brand-500/10'
                        : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800'
                    )}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {block.baseTitle || block.title}
                      </span>
                      <span className="mt-1 block text-xs text-slate-500">
                        پارت {faNum(block.partIndex || 1)} از {faNum(block.totalParts || 1)} · {toHHMM(block.start)} تا {toHHMM(block.end)}
                      </span>
                    </span>
                    <span className="shrink-0 text-xs text-slate-500">{formatDuration(block.end - block.start)}</span>
                  </button>
                );
              })}
              {timerBlocks.length === 0 && (
                <p className="py-8 text-center text-sm text-slate-500">برای این روز پارت برنامه‌ریزی‌شده‌ای پیدا نشد.</p>
              )}
            </div>
          </div>
        )}
        {!activeWorkSession && (
          <div className="flex justify-end border-t border-slate-100 pt-4 dark:border-slate-800" dir="rtl">
            <Button
              disabled={!selectedTimerBlock || !isToday(anchorDate)}
              onClick={() => selectedTimerBlock && startWorkSession(selectedTimerBlock)}
            >
              <Play size={14} fill="currentColor" />
              شروع کرنومتر
            </Button>
          </div>
        )}
      </Modal>

      {/* ================= مودال بازخورد پارت ================= */}
      {/* بعد از توقف کرنومتر، نتیجۀ پارت (انجام‌شده، ناقص، لغو) ثبت میشه */}
      <Modal
        open={!!feedbackSession}
        onClose={() => {
          setDeferredFeedbackId(feedbackSession?.id || null);
          setFeedbackSession(null);
        }}
        title="این پارت چطور پیش رفت؟"
        subtitle="نتیجه، زمان واقعی و انرژی‌ات را ثبت کن تا برنامه و یادگیری دقیق‌تر شوند."
        footer={
          <div className="grid w-full grid-cols-2 gap-2">
            <Button size="sm" className="min-w-0 whitespace-normal leading-4" onClick={() => reviewWorkSession('part-completed')}><Check size={14} />این پارت انجام شد</Button>
            <Button size="sm" variant="outline" className="min-w-0 whitespace-normal leading-4" onClick={() => reviewWorkSession('completed')}><Check size={14} />کل کار تمام شد</Button>
            <Button size="sm" variant="soft" className="min-w-0 whitespace-normal leading-4" onClick={() => reviewWorkSession('partial')}>کمی مانده / ادامه دارد</Button>
            <Button size="sm" variant="danger" className="min-w-0 whitespace-normal leading-4" onClick={() => reviewWorkSession('cancelled')}>امروز لغو شد</Button>
            <Button size="sm" variant="ghost" className="col-span-2" onClick={() => {
              setDeferredFeedbackId(feedbackSession?.id || null);
              setFeedbackSession(null);
            }}>بعداً ثبت می‌کنم</Button>
          </div>
        }
      >
        {feedbackSession && (
          <div className="space-y-4" dir="rtl">
            <p className="rounded-xl bg-slate-50 p-3 text-sm leading-6 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
              «{feedbackSession.title}» · پارت {faNum(feedbackSession.partIndex || 1)}
            </p>
            <Field label="تقریباً چند دقیقه واقعاً کار کردی؟">
              <NumberInput min={1} max={1440} step={5} value={feedbackMinutes} onChange={setFeedbackMinutes} />
            </Field>
            <fieldset>
              <legend className="mb-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                انرژی‌ات بعد از این پارت چطوره؟ <span className="font-normal text-slate-400">(اختیاری)</span>
              </legend>
              <div className="flex flex-wrap gap-2">
                {[
                  { value: 'lower', label: 'کمتر شده' },
                  { value: 'same', label: 'تقریباً همونه' },
                  { value: 'higher', label: 'بیشتر شده' },
                ].map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={feedbackEnergy === option.value}
                    onClick={() => setFeedbackEnergy(feedbackEnergy === option.value ? null : option.value)}
                    className={cx(
                      'rounded-xl border px-3 py-2 text-xs transition',
                      feedbackEnergy === option.value
                        ? 'border-brand-400 bg-brand-50 text-brand-700 dark:border-brand-500/40 dark:bg-brand-500/10 dark:text-brand-300'
                        : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </fieldset>
          </div>
        )}
      </Modal>

      {/* ================= صف Undo ================= */}
      {/* بعد از حذف، ۵ ثانیه فرصت بازگردانی میده */}
      {deletedItems.length > 0 && (
        <div className="pointer-events-none fixed left-1/2 top-[8vh] z-[60] flex -translate-x-1/2 flex-col items-center gap-2">
          {deletedItems.map((deleted) => (
            <div
              key={deleted.id}
              className={cx(
                'pointer-events-auto transition-all duration-300 ease-out',
                deleted.isExiting
                  ? '-translate-x-32 opacity-0'
                  : 'translate-x-0 opacity-100'
              )}
            >
              <div className="flex items-center gap-3 rounded-2xl border border-white/40 bg-white/70 px-4 py-3 shadow-2xl backdrop-blur-xl dark:border-slate-700/60 dark:bg-slate-800/80">
                
                <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-rose-100 dark:bg-rose-500/20">
                  <Trash2 size={15} className="text-rose-500 dark:text-rose-400" />
                </div>

                <span className="max-w-xs truncate text-xs font-medium text-slate-800 dark:text-slate-100">
                  «{deleted.item.title}» حذف شد
                </span>

                <button
                  onClick={() => undoDelete(deleted.id)}
                  className="shrink-0 rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-brand-400"
                >
                  بازگردان
                </button>

                <div className="relative grid h-8 w-8 shrink-0 place-items-center">
                  <svg className="absolute h-8 w-8 -rotate-90">
                    <circle
                      cx="16"
                      cy="16"
                      r="14"
                      fill="none"
                      stroke="rgb(100 116 139 / 0.2)"
                      strokeWidth="2"
                    />
                    <circle
                      cx="16"
                      cy="16"
                      r="14"
                      fill="none"
                      stroke="rgb(244 63 94)"
                      strokeWidth="2"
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
    </div>
  );
}

// ===================================
// کامپوننت داخلی: پنل اهداف
// ===================================
// لیست اهداف رو با نوار پیشرفت و دکمۀ کار سریع نشون میده
function GoalsPanel({ goals, tasks, onAdd, onEdit, onDelete, onQuickTask }) {
  const [quickFor, setQuickFor] = useState(null);
  const [quickTitle, setQuickTitle] = useState('');

  const submitQuick = (goalId) => {
    const title = quickTitle.trim();
    if (!title) return;
    onQuickTask?.(goalId, title);
    setQuickTitle('');
    setQuickFor(null);
  };

  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        icon={Target}
        title="اهداف"
        subtitle={`${goals.length} هدف فعال`}
        action={
          <IconButton label="افزودن هدف" onClick={onAdd}>
            <Plus size={17} />
          </IconButton>
        }
      />

      <div className="max-h-[600px] flex-1 space-y-2 overflow-y-auto px-4 pb-4">
        {goals.length === 0 && (
          <EmptyState
            icon={Target}
            title="هنوز هدفی نداری"
            description="هدف‌ها به کارهایت معنا می‌دهند. یکی اضافه کن."
            action={
              <Button size="sm" variant="soft" onClick={onAdd}>
                <Plus size={14} />
                هدف جدید
              </Button>
            }
          />
        )}

        {goals.map((goal, index) => {
          const goalTasks = tasks.filter((t) => t.goalId === goal.id);
          const done = goalTasks.filter((t) => t.status === 'done').length;
          const percent = goalTasks.length ? (done / goalTasks.length) * 100 : 0;
          const tone = goalTone(index);

          return (
            <div
              key={goal.id}
              className="group rounded-2xl border border-slate-200/80 bg-slate-50/50 p-3 transition hover:border-brand-200 hover:bg-white dark:border-slate-800 dark:bg-slate-950/40 dark:hover:border-brand-500/30"
            >
              <div className="flex items-start gap-2">
                <Chip tone={tone}>{goal.priority}</Chip>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-slate-700 dark:text-slate-200">
                    {goal.title}
                  </p>
                  {goal.description && (
                    <p className="mt-0.5 line-clamp-2 text-[11px] leading-5 text-slate-400">
                      {goal.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center transition sm:opacity-0 sm:group-hover:opacity-100">
                  <IconButton label="ویرایش" onClick={() => onEdit(goal)}>
                    <Pencil size={14} />
                  </IconButton>
                  <IconButton label="حذف" onClick={() => onDelete(goal.id)}>
                    <Trash2 size={14} />
                  </IconButton>
                </div>
              </div>

              {goalTasks.length > 0 && (
                <div className="mt-2.5">
                  <div className="mb-1 flex items-center justify-between text-[10px] text-slate-400">
                    <span>
                      {done} از {goalTasks.length} کار
                    </span>
                    <span>{Math.round(percent)}٪</span>
                  </div>
                  <ProgressBar
                    value={percent}
                    tone={percent === 100 ? 'bg-emerald-500' : 'bg-brand-500'}
                  />
                </div>
              )}

              {quickFor === goal.id ? (
                <div className="mt-2.5 flex items-center gap-1.5">
                  <Input
                    autoFocus
                    value={quickTitle}
                    onChange={(e) => setQuickTitle(e.target.value)}
                    placeholder="عنوان کار…"
                    className="h-9 text-xs"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') submitQuick(goal.id);
                      if (e.key === 'Escape') setQuickFor(null);
                    }}
                  />
                  <IconButton label="ثبت" onClick={() => submitQuick(goal.id)}>
                    <CornerDownLeft size={15} />
                  </IconButton>
                </div>
              ) : (
                <button
                  onClick={() => {
                    setQuickFor(goal.id);
                    setQuickTitle('');
                  }}
                  className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-semibold text-brand-600 transition hover:text-brand-500 dark:text-brand-400"
                >
                  <Plus size={13} />
                  افزودن کار سریع
                </button>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

// ===================================
// کامپوننت داخلی: پنل کارها
// ===================================
// لیست کارها با فیلتر (امروز، هفته، عقب‌افتاده، همه) و تغییر وضعیت
function TasksPanel({
  tasks,
  totalOpen,
  goals,
  filter,
  onFilterChange,
  onEdit,
  onStatus,
  onDelete,
  onAdd,
}) {
  const FILTERS = [
    { id: 'today', label: 'امروز' },
    { id: 'week', label: 'این هفته' },
    { id: 'overdue', label: 'عقب‌افتاده' },
    { id: 'all', label: 'همه' },
  ];

  const goalMap = useMemo(() => new Map(goals.map((g) => [g.id, g])), [goals]);

  const nextStatus = (status) =>
    status === 'todo' ? 'doing' : status === 'doing' ? 'done' : 'todo';

  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        icon={ListChecks}
        title="کارها"
        subtitle={`${totalOpen} کار باز`}
        action={
          <IconButton label="افزودن کار" onClick={onAdd}>
            <Plus size={17} />
          </IconButton>
        }
      />

      {/* فیلترها */}
      <div className="flex gap-1 px-4 pb-3">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => onFilterChange(f.id)}
            className={cx(
              'flex-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition',
              filter === f.id
                ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/25'
                : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400'
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* لیست کارها */}
      <div className="max-h-[600px] flex-1 space-y-2 overflow-y-auto px-4 pb-4">
        {tasks.length === 0 && (
          <EmptyState
            icon={ListChecks}
            title="چیزی اینجا نیست"
            description="فیلتر دیگری را امتحان کن یا کار جدیدی اضافه کن."
            action={
              <Button size="sm" variant="soft" onClick={onAdd}>
                <Plus size={14} />
                کار جدید
              </Button>
            }
          />
        )}

        {tasks.map((task) => {
          const goal = task.goalId ? goalMap.get(task.goalId) : null;
          const goalIndex = goal ? goals.findIndex((g) => g.id === goal.id) : 0;
          const overdue =
            task.deadlineDateTime &&
            new Date(task.deadlineDateTime).getTime() < Date.now() &&
            task.status !== 'done';

          return (
            <div
              key={task.id}
              className={cx(
                'group rounded-2xl border p-3 transition',
                task.status === 'done'
                  ? 'border-slate-100 bg-slate-50/50 opacity-70 dark:border-slate-800 dark:bg-slate-950/20'
                  : 'border-slate-200/80 bg-white hover:border-brand-200 dark:border-slate-800 dark:bg-slate-950/40 dark:hover:border-brand-500/30'
              )}
            >
              <div className="flex items-start gap-2.5">
                <button
                  onClick={() => onStatus(task.id, nextStatus(task.status))}
                  className={cx(
                    'mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 transition',
                    task.status === 'done'
                      ? 'border-emerald-500 bg-emerald-500 text-white'
                      : task.status === 'doing'
                      ? 'border-brand-500 text-brand-500'
                      : 'border-slate-300 text-transparent hover:border-brand-400 dark:border-slate-600'
                  )}
                  title="تغییر وضعیت"
                >
                  {task.status === 'done' ? (
                    <Check size={11} strokeWidth={3} />
                  ) : task.status === 'doing' ? (
                    <Play size={9} fill="currentColor" />
                  ) : (
                    <Circle size={8} />
                  )}
                </button>

                <div className="min-w-0 flex-1">
                  <p
                    className={cx(
                      'text-xs font-bold text-slate-700 dark:text-slate-200',
                      task.status === 'done' && 'line-through'
                    )}
                  >
                    {task.title}
                  </p>

                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    {goal && <Chip tone={goalTone(goalIndex)}>{goal.title}</Chip>}
                    <Chip tone="slate">{task.estimatedMinutes} دقیقه</Chip>
                    <Chip
                      tone={
                        task.energyNeed === 'high'
                          ? 'rose'
                          : task.energyNeed === 'low'
                          ? 'emerald'
                          : 'amber'
                      }
                    >
                      انرژی{' '}
                      {task.energyNeed === 'high'
                        ? 'زیاد'
                        : task.energyNeed === 'low'
                        ? 'کم'
                        : 'متوسط'}
                    </Chip>
                    {task.deadlineDateTime && (
                      <Chip tone={overdue ? 'rose' : 'sky'}>
                        {overdue && <AlertTriangle size={10} />}
                        {formatDateFa(task.deadlineDateTime.slice(0, 10))}
                      </Chip>
                    )}
                  </div>
                </div>

                <div className="flex items-center transition sm:opacity-0 sm:group-hover:opacity-100">
                  <IconButton label="ویرایش" onClick={() => onEdit(task)}>
                    <Pencil size={14} />
                  </IconButton>
                  <IconButton label="حذف" onClick={() => onDelete(task.id)}>
                    <Trash2 size={14} />
                  </IconButton>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

// ===================================
// مودال ویرایش کار
// ===================================
// فرم ایجاد یا ویرایش یک کار (عنوان، هدف، زمان، مهلت، انرژی و...)
function TaskEditor({ open, initial, goals, onClose, onSave, onDelete }) {
  const [form, setForm] = useState(initial);
  const [rangeError, setRangeError] = useState(false);

  React.useEffect(() => {
    setForm(initial);
    setRangeError(false);
  }, [initial]);

  if (!open || !form) return null;

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const isNew = !initial?.id;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isNew ? 'کار جدید' : 'ویرایش کار'}
      subtitle="هر کار باید روشن، قابل اندازه‌گیری و واقع‌بینانه باشد."
      footer={
        <>
          <Button
            onClick={() => {
              if (!form.title?.trim()) return;
              if (['doing', 'done'].includes(form.status) &&
                  (!form.actualDateKey || !form.actualStartTime || !form.actualEndTime ||
                   form.actualEndTime <= form.actualStartTime)) {
                setRangeError(true);
                return;
              }
              onSave({ ...form, id: form.id || uid(), title: form.title.trim() });
            }}
          >
            ذخیره
          </Button>
          <Button variant="ghost" onClick={onClose}>
            انصراف
          </Button>
          {!isNew && (
            <Button
              variant="danger"
              className="ms-auto"
              onClick={() => onDelete(form.id)}
            >
              <Trash2 size={15} />
              حذف
            </Button>
          )}
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="عنوان کار" className="sm:col-span-2">
          <Input
            autoFocus
            value={form.title || ''}
            onChange={(e) => set({ title: e.target.value })}
            placeholder="مثلاً: مرور فصل سوم"
          />
        </Field>

        <Field label="متصل به هدف">
          <Select
            value={form.goalId || ''}
            onChange={(e) => set({ goalId: e.target.value || null })}
          >
            <option value="">بدون هدف</option>
            {goals.map((g) => (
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
            value={form.estimatedMinutes ?? 60}
            onChange={(val) => set({ estimatedMinutes: val })}
          />
        </Field>

        <Field label="مهلت (اختیاری)" className="sm:col-span-2">
          <div className="space-y-2">
            <JalaliDatePicker
              value={
                form.deadlineDateTime
                  ? form.deadlineDateTime.slice(0, 10)
                  : ''
              }
              onChange={(dateKey) => {
                const time = form.deadlineDateTime
                  ? form.deadlineDateTime.slice(11, 16)
                  : '23:59';
                set({
                  deadlineDateTime: dateKey ? `${dateKey}T${time}` : '',
                });
              }}
              placeholder="انتخاب روز"
            />

            <JalaliTimePicker
              value={
                form.deadlineDateTime
                  ? form.deadlineDateTime.slice(11, 16)
                  : ''
              }
              onChange={(newTime) => {
                const dateKey = form.deadlineDateTime
                  ? form.deadlineDateTime.slice(0, 10)
                  : '';
                if (!dateKey) return;
                set({
                  deadlineDateTime: `${dateKey}T${newTime}`,
                });
              }}
              placeholder="انتخاب ساعت"
              defaultTime="23:59"
            />
          </div>
        </Field>

        <Field label="تاریخ برنامه‌ریزی‌شده (اختیاری)" className="sm:col-span-2">
          <JalaliDatePicker
            value={form.plannedDate || ''}
            onChange={(dateKey) => set({ plannedDate: dateKey })}
            placeholder="انتخاب روز"
          />
        </Field>

        <Field
          label="ترجیح زمانی ⭐"
          hint="اگه بگی، فالگون سعی می‌کنه توی این بازه بذارتش."
        >
          <Select
            value={form.preferredTimeOfDay || ''}
            onChange={(e) => set({ preferredTimeOfDay: e.target.value || null })}
          >
            {PREFERRED_TIME_OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="انرژی لازم">
          <Select
            value={form.energyNeed || 'medium'}
            onChange={(e) => set({ energyNeed: e.target.value })}
          >
            <option value="low">کم</option>
            <option value="medium">متوسط</option>
            <option value="high">زیاد</option>
          </Select>
        </Field>

        <Field label="انعطاف‌پذیری">
          <Select
            value={form.flexibility || 'medium'}
            onChange={(e) => set({ flexibility: e.target.value })}
          >
            <option value="low">کم — جابه‌جا نمی‌شود</option>
            <option value="medium">متوسط</option>
            <option value="high">زیاد — هر وقت شد</option>
          </Select>
        </Field>

        <Field label="وضعیت">
          <Select
            value={form.status || 'todo'}
            onChange={(e) => {
              const status = e.target.value;
              if (['doing', 'done'].includes(status) && !form.actualDateKey) {
                const now = new Date();
                const end = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
                const startDate = new Date(now.getTime() - (Number(form.estimatedMinutes) || 30) * 60000);
                const start = `${String(startDate.getHours()).padStart(2, '0')}:${String(startDate.getMinutes()).padStart(2, '0')}`;
                set({ status, actualDateKey: dateKeyOf(now), actualStartTime: start, actualEndTime: end });
              } else {
                set({ status });
              }
              setRangeError(false);
            }}
          >
            <option value="todo">انجام‌نشده</option>
            <option value="doing">در حال انجام</option>
            <option value="done">انجام‌شده</option>
          </Select>
        </Field>

        {['doing', 'done'].includes(form.status) && (
          <Field label="زمان واقعی انجام" className="sm:col-span-2">
            <div className="grid gap-2 sm:grid-cols-3">
              <JalaliDatePicker
                value={form.actualDateKey || ''}
                onChange={(actualDateKey) => set({ actualDateKey })}
                placeholder="روز انجام"
              />
              <JalaliTimePicker
                value={form.actualStartTime || ''}
                onChange={(actualStartTime) => set({ actualStartTime })}
                placeholder="از ساعت"
              />
              <JalaliTimePicker
                value={form.actualEndTime || ''}
                onChange={(actualEndTime) => set({ actualEndTime })}
                placeholder="تا ساعت"
              />
            </div>
            {rangeError && (
              <p className="mt-1 text-xs text-rose-600">روز و ساعت شروع و پایان را وارد کن؛ پایان باید بعد از شروع باشد.</p>
            )}
          </Field>
        )}

        <Field label={`اهمیت: ${form.importance ?? 5}`} className="sm:col-span-2">
          <input
            type="range"
            min="1"
            max="10"
            dir="ltr"
            value={form.importance ?? 5}
            onChange={(e) => set({ importance: Number(e.target.value) })}
            className="w-full accent-brand-600"
          />
        </Field>
      </div>
    </Modal>
  );
}

// ===================================
// مودال ویرایش رویداد ثابت
// ===================================
// فرم ایجاد یا ویرایش رویداد ثابت هفتگی (مدرسه، کلاس، ورزش)
function FixedEventEditor({ open, initial, onClose, onSave, onDelete, userPatterns = {} }) {
  const [form, setForm] = useState(initial);

  React.useEffect(() => {
    setForm(initial);
  }, [initial]);

  if (!open || !form) return null;

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const isNew = !initial?.id;

  const toggleDay = (key) =>
    set({
      daysOfWeek: form.daysOfWeek.includes(key)
        ? form.daysOfWeek.filter((k) => k !== key)
        : [...form.daysOfWeek, key],
    });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isNew ? 'رویداد ثابت جدید' : 'ویرایش رویداد ثابت'}
      subtitle="این رویدادها قیود سخت برنامه‌اند و همیشه اول جا می‌گیرند."
      footer={
        <>
          <Button
            onClick={() => {
              if (!form.title?.trim() || form.daysOfWeek.length === 0) return;
              onSave({
                ...form,
                id: form.id || uid(),
                category: 'fixed',
                title: form.title.trim(),
                daysOfWeek: sortDays(form.daysOfWeek),
                eventType: form.eventType || null,
              });
            }}
          >
            ذخیره
          </Button>
          <Button variant="ghost" onClick={onClose}>
            انصراف
          </Button>
          {!isNew && (
            <Button
              variant="danger"
              className="ms-auto"
              onClick={() => onDelete(form.id)}
            >
              <Trash2 size={15} />
              حذف
            </Button>
          )}
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="عنوان" className="sm:col-span-2">
          <Input
            autoFocus
            value={form.title || ''}
            onChange={(e) => set({ title: e.target.value })}
            placeholder="مثلاً: مدرسه"
          />
        </Field>

        <Field
          label="📌 دسته‌بندی"
          hint={`پیشنهاد: ${TYPE_LABELS[detectEventType(form.title || '', userPatterns)]}`}
          className="sm:col-span-2"
        >
          <Select
            value={form.eventType || ''}
            onChange={(e) => set({ eventType: e.target.value })}
          >
            <option value="">
              خودکار (پیشنهاد: {TYPE_LABELS[detectEventType(form.title || '', userPatterns)]})
            </option>
            {ALL_TYPES.map((t) => (
              <option key={t} value={t}>
                {TYPE_LABELS[t]}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="از ساعت">
          <JalaliTimePicker
            value={form.startTime}
            onChange={(newTime) => set({ startTime: newTime || '08:00' })}
            placeholder="از ساعت"
            defaultTime="08:00"
          />
        </Field>

        <Field label="تا ساعت">
          <JalaliTimePicker
            value={form.endTime}
            onChange={(newTime) => set({ endTime: newTime || '14:00' })}
            placeholder="تا ساعت"
            defaultTime="14:00"
          />
        </Field>

        <div className="sm:col-span-2">
          <span className="mb-2 block text-xs font-semibold text-slate-600 dark:text-slate-300">
            روزهای هفته
          </span>
          <div className="flex flex-wrap gap-2">
            {['sat', 'sun', 'mon', 'tue', 'wed', 'thu', 'fri'].map((k) => {
              const active = form.daysOfWeek.includes(k);
              const labels = {
                sat: 'ش',
                sun: 'ی',
                mon: 'د',
                tue: 'س',
                wed: 'چ',
                thu: 'پ',
                fri: 'ج',
              };
              const fullLabels = {
                sat: 'شنبه',
                sun: 'یکشنبه',
                mon: 'دوشنبه',
                tue: 'سه‌شنبه',
                wed: 'چهارشنبه',
                thu: 'پنجشنبه',
                fri: 'جمعه',
              };

              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => toggleDay(k)}
                  title={fullLabels[k]}
                  className={cx(
                    'h-10 w-10 rounded-xl text-xs font-bold transition',
                    active
                      ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/25'
                      : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400'
                  )}
                >
                  {labels[k]}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </Modal>
  );
}

// ===================================
// مودال ویرایش هدف
// ===================================
// فرم ایجاد یا ویرایش هدف با اولویت و توضیح
function GoalEditor({ open, initial, onClose, onSave, onDelete }) {
  const [form, setForm] = useState(initial);

  React.useEffect(() => {
    setForm(initial);
  }, [initial]);

  if (!open || !form) return null;

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const isNew = !initial?.id;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isNew ? 'هدف جدید' : 'ویرایش هدف'}
      footer={
        <>
          <Button
            onClick={() => {
              if (!form.title?.trim()) return;
              onSave({ ...form, id: form.id || uid(), title: form.title.trim() });
            }}
          >
            ذخیره
          </Button>
          <Button variant="ghost" onClick={onClose}>
            انصراف
          </Button>
          {!isNew && (
            <Button
              variant="danger"
              className="ms-auto"
              onClick={() => onDelete(form.id)}
            >
              <Trash2 size={15} />
              حذف
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-4">
        <Field label="عنوان هدف">
          <Input
            autoFocus
            value={form.title || ''}
            onChange={(e) => set({ title: e.target.value })}
            placeholder="مثلاً: یادگیری برنامه‌نویسی"
          />
        </Field>

        <Field label={`اولویت: ${form.priority ?? 5}`}>
          <input
            type="range"
            min="1"
            max="10"
            dir="ltr"
            value={form.priority ?? 5}
            onChange={(e) => set({ priority: Number(e.target.value) })}
            className="w-full accent-brand-600"
          />
        </Field>

        <Field label="توضیح (اختیاری)">
          <Textarea
            value={form.description || ''}
            onChange={(e) => set({ description: e.target.value })}
            placeholder="چرا این هدف مهم است؟"
          />
        </Field>
      </div>
    </Modal>
  );
}

// ===================================
// مودال تنظیمات
// ===================================
// تنظیمات پروفایل (نام، ساعت خواب، کرونوتایپ) و پارامترهای سناریوها و پارت‌ها
function SettingsModal({
  open,
  onClose,
  profile,
  settings,
  onSave,
  onReset,
  onClearPlan,
  planActive,
}) {
  const [p, setP] = useState(profile || {});
  const [s, setS] = useState(settings || {});

  // مودال تأیید پاک کردن همۀ داده‌ها
  const [showConfirm, setShowConfirm] = useState(false);

  React.useEffect(() => {
    setP(profile || {});
    setS(settings || {});
  }, [profile, settings, open]);

  if (!open) return null;

  return (
    <>
    <Modal
      open={open}
      onClose={onClose}
      title="تنظیمات"
      subtitle="پروفایل، ساعات روز و پارامترهای سناریوها."
      footer={
        <>
          <Button
            disabled={
              (s.taskPartMinutes === undefined ||
                s.taskPartMinutes === null ||
                s.taskPartMinutes < 15 ||
                s.taskPartMinutes > 120) ||
              (s.breakBetweenParts === undefined ||
                s.breakBetweenParts === null ||
                s.breakBetweenParts < 5 ||
                s.breakBetweenParts > 60) ||
              (s.breakAfterFixed === undefined ||
                s.breakAfterFixed === null ||
                s.breakAfterFixed < 0 ||
                s.breakAfterFixed > 90)
            }
            onClick={() => onSave({ profile: p, settings: s })}
          >
            ذخیره
          </Button>
          <Button variant="ghost" onClick={onClose}>
            انصراف
          </Button>
          <Button
            variant="danger"
            className="ms-auto"
            onClick={() => setShowConfirm(true)}
          >
            <Trash2 size={15} />
            پاک کردن همه
          </Button>
        </>
      }
    >
      <div className="space-y-6">
        <AccountSection />

        {/* بخش پروفایل */}
        <section className="grid gap-4 sm:grid-cols-2">
          <Field label="نام نمایشی" className="sm:col-span-2">
            <Input
              value={p.displayName || ''}
              onChange={(e) => setP({ ...p, displayName: e.target.value })}
            />
          </Field>

          <Field label="ساعت بیداری">
            <JalaliTimePicker
              value={p.wakeTime || '07:00'}
              onChange={(newTime) => setP({ ...p, wakeTime: newTime || '07:00' })}
              placeholder="ساعت بیداری"
              defaultTime="07:00"
            />
          </Field>

          <Field label="ساعت خواب">
            <JalaliTimePicker
              value={p.sleepTime || '23:30'}
              onChange={(newTime) => setP({ ...p, sleepTime: newTime || '23:30' })}
              placeholder="ساعت خواب"
              defaultTime="23:30"
            />
          </Field>

          <Field label="کرونوتایپ (شخصیت انرژی)" className="sm:col-span-2">
            <Select
              value={p.chronotype || 'neutral'}
              onChange={(e) => setP({ ...p, chronotype: e.target.value })}
            >
              <option value="morning">صبح‌گرا</option>
              <option value="neutral">میانه</option>
              <option value="evening">شب‌گرا</option>
            </Select>
          </Field>
        </section>

        {/* بخش پارامترهای سناریوها */}
        <section className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
          <h4 className="mb-3 text-xs font-bold text-slate-600 dark:text-slate-300">
            پارامترهای سناریوها
          </h4>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="حد جابه‌جایی خواب (دقیقه)" hint="سناریوی «شب‌بیداری»">
              <NumberInput
                min={15}
                max={240}
                step={15}
                value={s.sleepBorrowLimitMinutes ?? 90}
                onChange={(val) => setS({ ...s, sleepBorrowLimitMinutes: val })}
              />
            </Field>

            <Field label="درصد فشرده‌سازی" hint="سناریوی «جمع‌وجور»">
              <NumberInput
                min={20}
                max={90}
                step={5}
                value={Math.round((s.compressRatio ?? 0.45) * 100)}
                onChange={(val) => setS({ ...s, compressRatio: val == null ? undefined : val / 100 })}
              />
            </Field>

            <Field label="شیفت سحرگاهی (دقیقه)" hint="سناریوی «شیفت سحرگاهی»">
              <NumberInput
                min={15}
                max={240}
                step={15}
                value={s.dawnShiftMinutes ?? 60}
                onChange={(val) => setS({ ...s, dawnShiftMinutes: val })}
              />
            </Field>
          </div>
        </section>

        {/* بخش تنظیمات پارت و استراحت */}
        <section className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
          <h4 className="mb-3 text-xs font-bold text-slate-600 dark:text-slate-300">
            ⏱ تنظیمات پارت و استراحت
          </h4>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="طول هر پارت (دقیقه)"
              hint="بین ۱۵ تا ۱۲۰ دقیقه"
            >
              <NumberInput
                min={15}
                max={120}
                step={5}
                value={s.taskPartMinutes ?? 45}
                onChange={(val) => setS({ ...s, taskPartMinutes: val })}
                hasError={
                  s.taskPartMinutes !== undefined &&
                  (s.taskPartMinutes < 15 || s.taskPartMinutes > 120)
                }
              />
              {s.taskPartMinutes !== undefined &&
                (s.taskPartMinutes < 15 || s.taskPartMinutes > 120) && (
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
                value={s.breakBetweenParts ?? 15}
                onChange={(val) => setS({ ...s, breakBetweenParts: val })}
                hasError={
                  s.breakBetweenParts !== undefined &&
                  (s.breakBetweenParts < 5 || s.breakBetweenParts > 60)
                }
              />
              {s.breakBetweenParts !== undefined &&
                (s.breakBetweenParts < 5 || s.breakBetweenParts > 60) && (
                  <span className="mt-1 block text-[11px] text-rose-500">
                    ⚠️ باید بین ۵ و ۶۰ باشه
                  </span>
                )}
            </Field>

            <Field
              label="استراحت بعد از فعالیت‌های ثابت"
              hint="۰ = خودکار (حداکثر ۹۰ دقیقه)"
              className="sm:col-span-2"
            >
              <NumberInput
                min={0}
                max={90}
                step={5}
                value={s.breakAfterFixed}
                onChange={(val) => setS({ ...s, breakAfterFixed: val })}
                hasError={
                  s.breakAfterFixed === undefined ||
                  s.breakAfterFixed === null ||
                  s.breakAfterFixed < 0 ||
                  s.breakAfterFixed > 90
                }
              />
              {(s.breakAfterFixed === undefined ||
                s.breakAfterFixed === null ||
                s.breakAfterFixed < 0 ||
                s.breakAfterFixed > 90) && (
                <span className="mt-1 block text-[11px] text-rose-500">
                  ⚠️ باید بین ۰ و ۹۰ باشه
                </span>
              )}
            </Field>
          </div>
        </section>

        {/* بنر سناریوی فعال */}
        {planActive && (
          <section className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50/60 p-4 dark:border-amber-500/20 dark:bg-amber-500/5">
            <Chip tone="amber">سناریوی فعال</Chip>
            <span className="flex-1 text-xs text-amber-700 dark:text-amber-300">
              برای این روز یک سناریو اعمال شده است.
            </span>
            <Button size="sm" variant="outline" onClick={onClearPlan}>
              بازنشانی
            </Button>
          </section>
        )}
      </div>
    </Modal>

    {/* مودال تأیید پاک کردن همۀ داده‌ها */}
    <ConfirmDialog
      open={showConfirm}
      onClose={() => setShowConfirm(false)}
      onConfirm={onReset}
      title="پاک کردن همۀ داده‌ها"
      description="همۀ کارها، اهداف، رویدادها و تاریخچه‌ات پاک میشه. این کار برگشت‌پذیر نیست. مطمئنی؟"
      confirmLabel="پاک کن"
      cancelLabel="انصراف"
      variant="danger"
    />
    </>
  );
}
