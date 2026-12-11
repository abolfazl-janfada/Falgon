// این فایل داده‌های مشترک برنامه را نگه می‌دارد: مشخصات کاربر، کارها، هدف‌ها، رویدادها و تاریخچه.
// صفحه‌ها داده را از useApp می‌خوانند و برای تغییرش با dispatch درخواست می‌فرستند؛ reducer درخواست
// را اعمال می‌کند و effect نسخۀ تازه را در localStorage می‌نویسد تا پس از بستن مرورگر هم بماند.

import React, { createContext, useContext, useEffect, useMemo, useReducer } from 'react';
import { addDays } from '../engine/time';
import { currentStateKey, schedulePush } from '../services/account';

// شکل پایۀ state را مشخص می‌کند. این مقدارها برای کاربر تازه و نیز پرکردن فیلدهایی که
// در نسخه‌های قدیمی‌تر ذخیره نشده‌اند استفاده می‌شوند.
const initialState = {
  version: 1,

profile: null,

fixedEvents: [],

goals: [],

tasks: [],

history: [],
  
  workSessions: [],
  activeWorkSession: null,

disruptions: [],

userPatterns: {},

plans: {},

settings: {
    
    taskPartMinutes: 45,
    breakBetweenParts: 15,
    breakAfterFixed: 0,

sleepBorrowLimitMinutes: 90,
    compressRatio: 0.45,
    dawnShiftMinutes: 60,
    defaultTaskMinutes: 60,
  },

theme: 'dark',
};

// کلید ذخیره‌سازی به‌ازای هر حساب جداگانه است؛ مهمان کلید پایه را دارد.
const MAX_HISTORY_RECORDS = 500;
const MAX_WORK_SESSIONS = 1000;

// برای کارهای بدون تاریخ، زمان ثبت را به‌عنوان مرجع نگه می‌دارد.
function normalizeTaskCreationDates(tasks) {
  const fallbackCreatedAt = new Date().toISOString();
  return (Array.isArray(tasks) ? tasks : []).map((task) => (
    !task.plannedDate && !task.createdAt
      ? { ...task, createdAt: fallbackCreatedAt }
      : task
  ));
}

// دادۀ localStorage ممکن است از نسخۀ قدیمی یا ناقص باشد. این تابع آن را با پیش‌فرض‌ها
// ترکیب می‌کند تا کامپوننت‌ها همیشه آرایه‌ها و تنظیمات مورد انتظارشان را دریافت کنند.
function migrateState(persisted, defaults = initialState) {
  if (!persisted || typeof persisted !== 'object') return defaults;

  return {
    ...defaults,
    ...persisted,
    version: defaults.version,
    profile: persisted.profile
      ? { ...defaults.profile, ...persisted.profile, chronotype: persisted.profile.chronotype || 'neutral' }
      : null,
    fixedEvents: Array.isArray(persisted.fixedEvents) ? persisted.fixedEvents : [],
    goals: Array.isArray(persisted.goals) ? persisted.goals : [],
    tasks: normalizeTaskCreationDates(persisted.tasks),
    disruptions: Array.isArray(persisted.disruptions) ? persisted.disruptions : [],
    history: (Array.isArray(persisted.history) ? persisted.history : []).slice(-MAX_HISTORY_RECORDS),
    workSessions: (Array.isArray(persisted.workSessions) ? persisted.workSessions : []).slice(-MAX_WORK_SESSIONS),
    activeWorkSession: persisted.activeWorkSession && typeof persisted.activeWorkSession === 'object'
      ? persisted.activeWorkSession
      : null,
    userPatterns: persisted.userPatterns && typeof persisted.userPatterns === 'object' ? persisted.userPatterns : {},
    plans: persisted.plans && typeof persisted.plans === 'object' ? persisted.plans : {},
    settings: { ...defaults.settings, ...(persisted.settings || {}) },
    theme: persisted.theme === 'light' ? 'light' : 'dark',
  };
}

// ===================================
// خواندن و نوشتن داده‌های مرورگر
// ===================================
// localStorage ممکن است در بعضی محیط‌ها در دسترس نباشد؛ خطاها گرفته می‌شوند تا برنامه از کار نیفتد.
const storage = {
  load() {
    try {
      const raw = localStorage.getItem(currentStateKey());
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      console.warn('[falgon] بارگذاری state با خطا مواجه شد', e);
      return null;
    }
  },
  save(state) {
    try {
      localStorage.setItem(currentStateKey(), JSON.stringify(state));
    } catch (e) {
      console.warn('[falgon] ذخیرۀ state با خطا مواجه شد', e);
    }
  },
  clear() {
    try {
      localStorage.removeItem(currentStateKey());
    } catch {
      
    }
  },
};

// آیتم را با شناسۀ یکسان اضافه یا جایگزین می‌کند.
function upsert(list, item) {
  const index = list.findIndex((x) => x.id === item.id);
  if (index === -1) return [...list, item];

  const next = [...list];
  next[index] = { ...next[index], ...item };
  return next;
}

// ===================================
// تغییرهای مجاز state
// ===================================
// هر action نوعی درخواست تغییر از رابط است؛ مثلاً افزودن کار یا ثبت نتیجۀ یک پارت.
// reducer بر اساس نوع درخواست state تازه می‌سازد و مقدار قبلی را مستقیم تغییر نمی‌دهد.
function reducer(state, action) {
  switch (action.type) {

    // پروفایل و ثبت اطلاعاتی که از راه‌اندازی اولیه آمده‌اند.
    case 'SET_PROFILE':
      return { ...state, profile: { ...state.profile, ...action.payload } };

    case 'COMPLETE_ONBOARDING':
      return {
        ...state,
        profile: {
          displayName: 'کاربر',
          wakeTime: '07:00',
          sleepTime: '23:30',
          weekStartDay: 'sat',
          chronotype: 'neutral',
          ...action.payload.profile,
        },
        
        settings: {
          ...state.settings,
          ...(action.payload.settings || {}),
        },
        fixedEvents: action.payload.fixedEvents || [],
        goals: action.payload.goals || [],
        tasks: normalizeTaskCreationDates(action.payload.tasks),
      };

    // عملیات افزودن، ویرایش یا حذف رویدادها و هدف‌ها.
    case 'UPSERT_FIXED_EVENT':
      return { ...state, fixedEvents: upsert(state.fixedEvents, action.payload) };

    case 'DELETE_FIXED_EVENT':
      return {
        ...state,
        fixedEvents: state.fixedEvents.filter((e) => e.id !== action.payload),
      };

case 'UPSERT_GOAL':
      return { ...state, goals: upsert(state.goals, action.payload) };

    case 'DELETE_GOAL':
      return {
        ...state,
        goals: state.goals.filter((g) => g.id !== action.payload),
        
        tasks: state.tasks.map((t) =>
          t.goalId === action.payload ? { ...t, goalId: null } : t
        ),
      };

    // عملیات کارها؛ ثبت وضعیت انجام می‌تواند تاریخچۀ یادگیری را هم به‌روز کند.
    case 'UPSERT_TASK': {
      const isNew = !state.tasks.some((task) => task.id === action.payload.id);
      const item = isNew
        ? { ...action.payload, createdAt: action.payload.createdAt || new Date().toISOString() }
        : action.payload;
      return { ...state, tasks: upsert(state.tasks, item) };
    }

    case 'DELETE_TASK':
      return {
        ...state,
        tasks: state.tasks.filter((t) => t.id !== action.payload),
      };

    case 'SET_TASK_STATUS': {
      const { id, status } = action.payload;
      const task = state.tasks.find((t) => t.id === id);

if (status === 'done' && task && task.status !== 'done') {
        const now = new Date();
        const hour = now.getHours();
        const dayOfWeek = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][now.getDay()];

let timeOfDay = 'night';
        if (hour >= 5 && hour < 12) timeOfDay = 'morning';
        else if (hour >= 12 && hour < 17) timeOfDay = 'afternoon';
        else if (hour >= 17 && hour < 24) timeOfDay = 'evening';

        const record = {
          taskId: task.id,
          taskTitle: task.title,
          completedAt: now.toISOString(),
          hour,
          dayOfWeek,
          timeOfDay,
        };

        return {
          ...state,
          tasks: state.tasks.map((t) =>
            t.id === id ? { ...t, status: 'done' } : t
          ),
          history: [...(state.history || []), record].slice(-MAX_HISTORY_RECORDS),
        };
      }

return {
        ...state,
        tasks: state.tasks.map((t) =>
          t.id === id ? { ...t, status } : t
        ),
      };
    }

    // وضعیت زندۀ کرنومتر در state مشترک می‌ماند تا با جابه‌جایی صفحه از بین نرود.
    case 'START_WORK_SESSION':
      if (state.activeWorkSession) return state;
      return { ...state, activeWorkSession: action.payload };

    case 'PAUSE_WORK_SESSION': {
      const session = state.activeWorkSession;
      if (!session || session.paused || !session.runningSince) return state;
      return {
        ...state,
        activeWorkSession: {
          ...session,
          elapsedBeforeRunMs: (session.elapsedBeforeRunMs || 0) + Math.max(0, Date.now() - session.runningSince),
          runningSince: null,
          paused: true,
        },
      };
    }

    case 'RESUME_WORK_SESSION': {
      const session = state.activeWorkSession;
      if (!session || !session.paused) return state;
      return {
        ...state,
        activeWorkSession: { ...session, runningSince: Date.now(), paused: false },
      };
    }

    case 'MARK_WORK_SESSION_NOTIFIED':
      if (!state.activeWorkSession || state.activeWorkSession.targetNotified) return state;
      return {
        ...state,
        activeWorkSession: { ...state.activeWorkSession, targetNotified: true },
      };

    case 'STOP_WORK_SESSION': {
      const session = state.activeWorkSession;
      if (!session) return state;
      const elapsedMs = (session.elapsedBeforeRunMs || 0) + (
        session.runningSince ? Math.max(0, Date.now() - session.runningSince) : 0
      );
      const record = {
        id: session.id,
        taskId: session.taskId,
        taskTitle: session.taskTitle,
        dateKey: session.dateKey,
        partIndex: session.partIndex,
        totalParts: session.totalParts || 1,
        plannedMinutes: session.plannedMinutes,
        blockStart: session.blockStart,
        blockEnd: session.blockEnd,
        actualMinutes: Math.max(1, Math.round(elapsedMs / 60000)),
        startedAt: session.startedAt,
        endedAt: new Date().toISOString(),
        outcome: 'unreviewed',
        energy: null,
      };
      return {
        ...state,
        activeWorkSession: null,
        workSessions: [...state.workSessions, record].slice(-MAX_WORK_SESSIONS),
      };
    }

    case 'STORE_WORK_SESSION':
      return {
        ...state,
        workSessions: [...state.workSessions, action.payload].slice(-MAX_WORK_SESSIONS),
      };

    // نتیجۀ نشست، زمان انجام‌شده و وضعیت کار را با هم هماهنگ می‌کند.
    case 'REVIEW_WORK_SESSION':
      {
        const session = state.workSessions.find((item) => item.id === action.payload.id);
        const task = session && state.tasks.find((item) => item.id === session.taskId);
        const nextCompletedMinutes = task
          ? Math.min(
              Number(task.estimatedMinutes) || 30,
              (Number(task.completedMinutes) || 0) + (Number(session?.plannedMinutes) || 0)
            )
          : 0;
        const completedPart = action.payload.outcome === 'part-completed' && session && task;
        const completed = action.payload.outcome === 'completed' && session && task;
        const cancelled = action.payload.outcome === 'cancelled' && session && task;
        const wholeTaskDone = completed || (completedPart && nextCompletedMinutes >= (Number(task.estimatedMinutes) || 30));
        const endedAt = session?.endedAt || new Date().toISOString();
        const endedDate = new Date(endedAt);
        const record = wholeTaskDone
          ? {
              taskId: session.taskId,
              taskTitle: session.taskTitle,
              completedAt: endedAt,
              hour: endedDate.getHours(),
              dayOfWeek: ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][endedDate.getDay()],
              timeOfDay: endedDate.getHours() >= 5 && endedDate.getHours() < 12
                ? 'morning'
                : endedDate.getHours() < 17 && endedDate.getHours() >= 12
                  ? 'afternoon'
                  : endedDate.getHours() >= 17
                    ? 'evening'
                    : 'night',
            }
          : null;

        return {
          ...state,
          tasks: completedPart
            ? state.tasks.map((item) => item.id === session.taskId
                ? {
                    ...item,
                    completedMinutes: nextCompletedMinutes,
                    status: wholeTaskDone ? 'done' : 'doing',
                  }
                : item)
              : completed
                ? state.tasks.map((item) => item.id === session.taskId ? { ...item, status: 'done' } : item)
                : cancelled
                  ? state.tasks.map((item) => item.id === session.taskId
                      ? { ...item, cancelledDates: [...new Set([...(item.cancelledDates || []), session.dateKey])] }
                      : item)
                  : state.tasks,
          history: record ? [...state.history, record].slice(-MAX_HISTORY_RECORDS) : state.history,
          workSessions: state.workSessions.map((item) =>
            item.id === action.payload.id
              ? {
                  ...item,
                  outcome: action.payload.outcome,
                  energy: action.payload.energy || null,
                  actualMinutes: Math.max(1, Number(action.payload.actualMinutes) || Number(item.actualMinutes) || 1),
                }
              : item
          ),
        };
      }

    // اتفاق‌های پیش‌بینی‌نشده و الگوهایی که کاربر برای تشخیص نوع فعالیت اصلاح می‌کند.
    case 'ADD_DISRUPTION':
      return { ...state, disruptions: [...state.disruptions, action.payload] };

    case 'DELETE_DISRUPTION':
      return {
        ...state,
        disruptions: state.disruptions.filter((d) => d.id !== action.payload),
      };

case 'SET_USER_PATTERN': {
      const { title, type } = action.payload || {};
      if (!title || !type) return state;

const key = String(title).trim().toLowerCase();
      if (!key) return state;

      return {
        ...state,
        userPatterns: {
          ...state.userPatterns,
          [key]: type,
        },
      };
    }

    case 'DELETE_USER_PATTERN': {
      const key = String(action.payload || '').trim().toLowerCase();
      if (!key) return state;

      const next = { ...state.userPatterns };
      delete next[key];
      return { ...state, userPatterns: next };
    }

    case 'CLEAR_USER_PATTERNS':
      return { ...state, userPatterns: {} };

    // برنامۀ جایگزین هر روز، تنظیمات کلی و پوستۀ ظاهری.
    case 'SET_PLAN':
      return {
        ...state,
        plans: {
          ...state.plans,
          [action.payload.dateKey]: {
            ...action.payload.plan,
            appliedAt: Date.now(),
          },
        },
      };

    case 'CLEAR_PLAN': {
      const next = { ...state.plans };
      delete next[action.payload.dateKey];
      return { ...state, plans: next };
    }

case 'SET_SETTINGS':
      return { ...state, settings: { ...state.settings, ...action.payload } };

case 'SET_THEME':
      return { ...state, theme: action.payload };

    // هنگام ورود یا خروج، state همان حساب از ذخیره‌سازی خوانده و جایگزین می‌شود.
    case 'LOAD_ACCOUNT_STATE': {
      if (!action.payload) return { ...initialState, theme: state.theme };
      return migrateState(action.payload, initialState);
    }

case 'RESET':
      storage.clear();
      return { ...initialState, theme: state.theme };

    default:
      return state;
  }
}

const AppContext = createContext(null);

// Provider یک‌بار برای کل برنامه ساخته می‌شود: state را بارگذاری می‌کند، ذخیره را همگام نگه می‌دارد
// و state و dispatch را از راه Context به همۀ صفحه‌های فرزند می‌رساند.
export function AppProvider({ children }) {
  // useReducer یک state مشترک و یک dispatch می‌دهد؛ مقدار اولیه ابتدا از مرورگر بارگذاری و سپس اصلاح می‌شود.
  const [state, dispatch] = useReducer(reducer, initialState, (init) => {
    const persisted = storage.load();
    return migrateState(persisted, init);
  });

// هر بار state عوض شود، نسخۀ تازه‌اش ذخیره می‌شود؛ هنگام بارگذاری اولیه نیز مقدار اصلاح‌شده نوشته می‌شود.
useEffect(() => {
    storage.save(state);
    schedulePush(state);
  }, [state]);

// کلاس dark روی عنصر ریشه قرار می‌گیرد تا CSS بتواند ظاهر همۀ صفحه‌ها را هماهنگ عوض کند.
useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
  }, [state.theme]);

  const value = useMemo(() => ({ state, dispatch }), [state]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

// به اجزای رابط امکان دسترسی به state و عملیات برنامه را می‌دهد.
export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp باید داخل <AppProvider> استفاده بشه');
  return ctx;
}
