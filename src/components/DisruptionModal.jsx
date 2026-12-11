// ===================================
// 📦 DisruptionModal — مودال «اتفاق افتاد»
// ===================================
// وقتی یک رویداد غیرمنتظره پیش می‌آید، کاربر این مودال را باز می‌کند:
//   ۱. زمان از دست رفته را وارد می‌کند (تاریخ، ساعت شروع/پایان، یادداشت)
//   ۲. برای هر کار ناتمام، ترجیح تعیین می‌کند (بهترین فرصت / اولین فرصت)
//   ۳. سناریوهای پیشنهادی موتور زمان‌بندی را می‌بیند
//   ۴. یکی را انتخاب می‌کند (یا به مرحلۀ قبل برمی‌گردد)
//   ۵. پیام دوستانۀ سایت را می‌بیند
//
// ساختار سه مرحله‌ای: فرم → سناریوها → تأیید انتخاب.
// منطق سناریو از engine/scenarios (buildScenarios) می‌آید و تغییر
// state از طریق dispatch در AppContext انجام می‌شود.
// ===================================

import React, { useState } from 'react';
import { Button, Chip, Field, Input, Modal, Select, Textarea, cx } from './ui';
import JalaliDatePicker from './JalaliDatePicker';
import JalaliTimePicker from './JalaliTimePicker';
import { buildScenarios, MENTOR_MESSAGES } from '../engine/scenarios';
import {
  addDays,
  dayKeyOf,
  formatDateFullFa,
  formatDuration,
  parseDateKey,
  todayKey,
} from '../engine/time';
import { useApp } from '../store/AppContext';
import { uid } from '../lib/utils';
import { learnPatterns } from '../engine/learning';
import {
  AlertTriangle,
  ArrowLeft,
  Moon,
  Scissors,
  Sunrise,
  CheckCircle2,
  Clock,
  Sparkles,
  Shuffle,
} from 'lucide-react';

const ICONS = {
  Moon,       
  Scissors,   
  Sunrise,    
  Sparkles,   
};

const ACCENTS = {
  indigo: {
    ring: 'hover:border-brand-300 dark:hover:border-brand-500/40',
    icon: 'bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300',
    bar: 'bg-brand-500',
  },
  amber: {
    ring: 'hover:border-amber-300 dark:hover:border-amber-500/40',
    icon: 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300',
    bar: 'bg-amber-500',
  },
  emerald: {
    ring: 'hover:border-emerald-300 dark:hover:border-emerald-500/40',
    icon: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300',
    bar: 'bg-emerald-500',
  },
  sky: {
    ring: 'hover:border-sky-300 dark:hover:border-sky-500/40',
    icon: 'bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-300',
    bar: 'bg-sky-500',
  },
};

export default function DisruptionModal({ open, onClose, defaultDateKey, onApplied }) {
  // ورودی اتفاق، اولویت کارها و انتخاب سناریو تا وقتی کاربر پنجره را می‌بندد در state محلی می‌مانند.
  const { state, dispatch } = useApp();

const [step, setStep] = useState(1);

const [form, setForm] = useState({
    dateKey: defaultDateKey || todayKey(),
    startTime: '10:00',
    endTime: '12:00',
    note: '',
    urgentTaskId: '',
  });

const [priorities, setPriorities] = useState({});

const [scenarios, setScenarios] = useState([]);

const [chosen, setChosen] = useState(null);

// پاک‌کردن مرحله و انتخاب‌های قبلی باعث می‌شود دفعۀ بعد فرم از ابتدا باز شود.
const reset = () => {
    setStep(1);
    setChosen(null);
    setScenarios([]);
    setPriorities({});   
    setForm({
      dateKey: defaultDateKey || todayKey(),
      startTime: '10:00',
      endTime: '12:00',
      note: '',
      urgentTaskId: '',
    });
  };

const close = () => {
    onClose();
    setTimeout(reset, 250);
  };

// ثبت بازۀ ازدست‌رفته و ساخت گزینه‌های تازه با اطلاعات فعلی کاربر.
const submit = () => {
    const disruption = { id: uid(), ...form };

let nextTasks = state.tasks;
    if (form.urgentTaskId) {
      const urgentTask = state.tasks.find((t) => t.id === form.urgentTaskId);
      if (!urgentTask) {
        setForm((current) => ({ ...current, urgentTaskId: '' }));
      } else {
      const tomorrow = addDays(form.dateKey, 1);
      nextTasks = state.tasks.map((t) =>
        t.id === form.urgentTaskId
          ? {
              ...t,
              deadlineDateTime: `${tomorrow}T23:59`,
              importance: Math.max(Number(t.importance) || 5, 9),
            }
          : t
      );
      dispatch({
        type: 'UPSERT_TASK',
        payload: {
          ...urgentTask,
          deadlineDateTime: `${tomorrow}T23:59`,
          importance: Math.max(Number(urgentTask.importance) || 5, 9),
        },
      });
      }
    }

dispatch({ type: 'ADD_DISRUPTION', payload: disruption });

const patterns = learnPatterns(state.history);

const list = buildScenarios({
      dateKey: form.dateKey,
      dayKey: dayKeyOf(parseDateKey(form.dateKey)),
      profile: state.profile,
      fixedEvents: state.fixedEvents,
      tasks: nextTasks,
      disruptions: [...state.disruptions, disruption],
      patterns,
      settings: state.settings,
      priorities,   
    });

    setScenarios(list);
    setStep(2);
  };

// فقط سناریویی که کاربر انتخاب می‌کند در برنامۀ روز ذخیره می‌شود.
const apply = (scenario) => {
    dispatch({
      type: 'SET_PLAN',
      payload: {
        dateKey: form.dateKey,
        plan: {
          scenarioId: scenario.id,
          title: scenario.title,
          options: scenario.options,
          priorities,   
        },
      },
    });
    setChosen(scenario);
    onApplied?.(form.dateKey, scenario);
  };

const openTasks = state.tasks.filter((t) => t.status !== 'done');

  // محتوای مودال بر اساس step عوض می‌شود: ابتدا فرم، سپس مقایسۀ سناریوها و در پایان نتیجه.
  return (
    <Modal
      open={open}
      onClose={close}
      size={step === 2 ? 'lg' : 'md'}
      title={step === 1 ? 'اتفاق افتاد' : 'سه راه پیشِ رو'}
      subtitle={
        step === 1
          ? 'زمانی از دست رفت. بگو کِی و چقدر، تا برنامه را دوباره بچینیم.'
          : 'فالگون تصمیم نمی‌گیرد. یکی را انتخاب کن — هر انتخابی هزینهٔ خودش را دارد.'
      }
      footer={
        step === 1 ? (
          <>
            <Button onClick={submit}>
              <Sparkles size={16} />
              نمایش سناریو ها
            </Button>
            <Button variant="ghost" onClick={close}>
              انصراف
            </Button>
          </>
        ) : chosen ? (
          <Button onClick={close}>
            <CheckCircle2 size={16} />
            باشه، متوجه شدم
          </Button>
        ) : (
          <Button variant="ghost" onClick={() => setStep(1)}>
            <ArrowLeft size={16} />
            بازگشت
          </Button>
        )
      }
    >
      
      {step === 1 && (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50/60 p-3 dark:border-rose-500/20 dark:bg-rose-500/5">
            <AlertTriangle size={17} className="mt-0.5 text-rose-500" />
            <p className="text-xs leading-6 text-rose-700 dark:text-rose-300">
              این کار برنامه را خراب نمی‌کند؛ فقط بازچینی می‌کند. مهم این است که واقعیت را ثبت
              کنی، نه اینکه خودت را سرزنش کنی.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="کدام روز؟" className="sm:col-span-2">
              <JalaliDatePicker
                value={form.dateKey}
                onChange={(dateKey) => setForm({ ...form, dateKey: dateKey || todayKey() })}
                placeholder="انتخاب روز"
              />
            </Field>

            <Field label="از ساعت">
              <JalaliTimePicker
                value={form.startTime}
                onChange={(newTime) => setForm({ ...form, startTime: newTime || '10:00' })}
                placeholder="از ساعت"
                defaultTime="10:00"
              />
            </Field>

            <Field label="تا ساعت">
              <JalaliTimePicker
                value={form.endTime}
                onChange={(newTime) => setForm({ ...form, endTime: newTime || '12:00' })}
                placeholder="تا ساعت"
                defaultTime="12:00"
              />
            </Field>

            <Field label="یادداشت (اختیاری)" className="sm:col-span-2">
              <Textarea
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
                placeholder="مثلاً: مهمون آمد / قطعی برق / حال نداشتم"
              />
            </Field>

            <Field
              label="یک کار را فوری کن (اختیاری)"
              hint="مهلتش به فردا شب تغییر می‌کند و اهمیتش بالا می‌رود."
              className="sm:col-span-2"
            >
              <Select
                value={form.urgentTaskId}
                onChange={(e) => setForm({ ...form, urgentTaskId: e.target.value })}
              >
                <option value="">— هیچ‌کدام —</option>
                {openTasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

{openTasks.length > 0 && (
            <div className="space-y-3">
              <div>
                <h4 className="text-sm font-bold text-slate-700 dark:text-slate-200">
                  کارهای ناتموم
                </h4>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  برای هر کار انتخاب کن که چطور برنامه‌ریزی بشه.
                </p>
              </div>

              <div className="space-y-2">
                {openTasks.map((task) => {
                  const currentPriority = priorities[task.id] || 'best';

                  return (
                    <div
                      key={task.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 dark:border-slate-800 dark:bg-slate-950/40"
                    >
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-bold text-slate-700 dark:text-slate-200">
                          {task.title}
                        </span>
                        <span className="shrink-0 text-[10px] text-slate-400">
                          {task.estimatedMinutes} دقیقه
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setPriorities({
                              ...priorities,
                              [task.id]: 'best',
                            })
                          }
                          className={cx(
                            'rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition',
                            currentPriority === 'best'
                              ? 'border-brand-400 bg-brand-50 text-brand-700 dark:border-brand-500/40 dark:bg-brand-500/10 dark:text-brand-300'
                              : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400'
                          )}
                        >
                          بهترین فرصت
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPriorities({
                              ...priorities,
                              [task.id]: 'earliest',
                            })
                          }
                          className={cx(
                            'rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition',
                            currentPriority === 'earliest'
                              ? 'border-brand-400 bg-brand-50 text-brand-700 dark:border-brand-500/40 dark:bg-brand-500/10 dark:text-brand-300'
                              : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400'
                          )}
                        >
                          در اولین فرصت
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

{step === 2 && !chosen && (
        <div
          className={cx(
            'grid gap-4',
            scenarios.length === 1 && 'mx-auto max-w-md grid-cols-1',
            scenarios.length === 2 && 'mx-auto max-w-2xl sm:grid-cols-2',
            scenarios.length >= 3 && 'sm:grid-cols-2 md:grid-cols-3'
          )}
        >
          {scenarios.map((scenario, i) => {
            const Icon = ICONS[scenario.icon] || Sparkles;
            const accent = ACCENTS[scenario.accent] || ACCENTS.indigo;

            return (
              <div
                key={scenario.id}
                className={cx(
                  'animate-in flex flex-col rounded-2xl border border-slate-200 bg-white p-4 transition dark:border-slate-800 dark:bg-slate-900',
                  accent.ring
                )}
                style={{ animationDelay: `${i * 70}ms` }}
              >
                <div className={cx('grid h-10 w-10 place-items-center rounded-2xl', accent.icon)}>
                  <Icon size={18} />
                </div>

                <h4 className="mt-3 text-sm font-extrabold text-slate-800 dark:text-slate-100">
                  {scenario.title}
                </h4>

                <p className="mt-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {scenario.tagline}
                </p>

                <p className="mt-2 flex-1 text-[11px] leading-6 text-slate-500 dark:text-slate-400">
                  {scenario.description}
                </p>

<div className="mt-3 space-y-2 rounded-xl bg-slate-50 p-2.5 dark:bg-slate-950/50">
                  <Row label="کارهای جاشده" value={`${scenario.metrics.placed}`} />
                  <Row
                    label="کارهای جامانده"
                    value={`${scenario.metrics.unscheduled}`}
                    tone={scenario.metrics.unscheduled > 0 ? 'rose' : 'emerald'}
                  />
                  <Row label="زمان آزاد" value={formatDuration(scenario.metrics.free)} />
                  <Row label="بازهٔ روز" value={scenario.windowLabel} />
                </div>

<p className="mt-3 text-[10px] leading-5 text-amber-600 dark:text-amber-400">
                  ⚖️ {scenario.tradeoff}
                </p>

                <Button className="mt-3 w-full" size="sm" onClick={() => apply(scenario)}>
                  انتخاب این سناریو
                </Button>
              </div>
            );
          })}
        </div>
      )}

{step === 2 && chosen && (
        <div className="animate-in space-y-4">
          <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3 dark:border-emerald-500/20 dark:bg-emerald-500/5">
            <CheckCircle2 size={18} className="text-emerald-500" />
            <div>
              <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                سناریوی «{chosen.title}» اعمال شد
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-600/80 dark:text-emerald-400/80">
                {formatDateFullFa(form.dateKey)} · {chosen.windowLabel}
              </p>
            </div>
          </div>

<div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/40">
            <div className="mb-2 flex items-center gap-2">
              <Sparkles size={15} className="text-brand-500" />
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                یک نکته از فالگون
              </span>
            </div>
            <p className="text-xs leading-7 text-slate-600 dark:text-slate-300">
              {MENTOR_MESSAGES[chosen.id]}
            </p>
          </div>

<div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
            <p className="mb-2 text-xs font-bold text-slate-600 dark:text-slate-300">
              برنامهٔ جدید این روز
            </p>
            <div className="max-h-56 space-y-1.5 overflow-y-auto">
              {chosen.schedule.blocks
                .filter((b) => b.type !== 'free')
                .map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] dark:bg-slate-950/50"
                  >
                    <Clock size={12} className="text-slate-400" />
                    <span className="tabular-nums text-slate-400">
                      {String(Math.floor((b.start % 1440) / 60)).padStart(2, '0')}:
                      {String(b.start % 60).padStart(2, '0')}
                    </span>
                    <span className="flex-1 truncate font-semibold text-slate-600 dark:text-slate-300">
                      {b.title}
                    </span>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}

// یک ردیف خلاصه برای نمایش مدت یا شاخص سناریوها، با رنگ متناسب با همان شاخص.
function Row({ label, value, tone }) {
  return (
    <div className="flex items-center justify-between text-[11px]">
      <span className="text-slate-400">{label}</span>
      <span
        className={cx(
          'font-bold tabular-nums',
          tone === 'rose'
            ? 'text-rose-500'
            : tone === 'emerald'
            ? 'text-emerald-500'
            : 'text-slate-600 dark:text-slate-300'
        )}
      >
        {value}
      </span>
    </div>
  );
}
