// ===================================
// 📦 Timeline — نمایش بصری برنامه
// ===================================
// این فایل سه بخش اصلی دارد:
//   ۱. DayTimeline    → خط زمان عمودی یک روز (از بیداری تا خواب)
//   ۲. WeekTimeline   → نمای فشردۀ هفت‌روزه
//   ۳. TimelineLegend → راهنمای رنگ‌ها و نوع بلوک‌ها
//
// DayTimeline بلوک‌های برنامه (ثابت، کار، استراحت، زمان آزاد، اتفاق) را
// با ارتفاع متناسب با مدت‌شان روی محور زمانی می‌چیند و بر اساس ارتفاع
// بلوک، اندازۀ فونت و محتوای داخل آن را تنظیم می‌کند. خط «اکنون» فقط
// در روز جاری نمایش داده می‌شود.
//
// WeekTimeline همان بلوک‌ها را در هفت ستون فشرده نشان می‌دهد.
//
// دادۀ ورودی این کامپوننت‌ها از خروجی buildSchedule می‌آید و هیچ‌کدام
// state یا منطق زمان‌بندی ندارند؛ فقط نمایشی هستند.
// ===================================

import React from 'react';
import { ClipboardCheck } from 'lucide-react';
import { cx } from './ui';
import {
  DAY_LABELS,
  DAY_SHORT,
  formatDuration,
  formatTime,
  isToday,
  toHHMM,
} from '../engine/time';

// ===================================
// اندازه‌ها و ظاهر بلوک‌ها
// ===================================
// ارتفاع خط زمان بر پایۀ دقیقه محاسبه می‌شود؛ این مقدارها همچنین حداقل محتوای قابل نمایش را تعیین می‌کنند.
const PX_PER_MIN = 2;

const BLOCK_GAP = 2;

const MIN_BLOCK_HEIGHT = 8;

const BLANK_THRESHOLD = 14;

const FONT_RATIO = 3;

const MAX_FONT_SIZE = 13;

const MIN_FONT_SIZE = 7;

const BLOCK_STYLES = {
  fixed:
    'bg-slate-100 border-slate-300 text-slate-700 dark:bg-slate-800/80 dark:border-slate-700 dark:text-slate-200',
  task:
    'bg-gradient-to-l from-brand-500 to-brand-600 border-brand-700 text-white shadow-sm shadow-brand-600/20',
  break:
    'bg-sky-50 border-sky-300 border-dashed text-sky-700 dark:bg-sky-500/10 dark:border-sky-700 dark:text-sky-300',
  free:
    'bg-emerald-50/70 border-emerald-300 border-dashed text-emerald-700 dark:bg-emerald-500/5 dark:border-emerald-800 dark:text-emerald-300',
  disruption:
    'bg-rose-50 border-rose-300 text-rose-700 dark:bg-rose-500/10 dark:border-rose-800 dark:text-rose-300',
};

// آیکون هر نوع بلوک در یک نگاشت مشترک قرار دارد تا در رندر روز و هفته یکسان بماند.
const BLOCK_ICONS = {
  task: '📌',
  break: '☕',
  fixed: '📚',
  free: '✨',
  disruption: '⚠️',
};

// ===================================
// ابزارهای ساخت نمای زمان
// ===================================
function HourGrid({ windowStart, windowEnd }) {
  const hours = [];

  for (let m = Math.ceil(windowStart / 60) * 60; m <= windowEnd; m += 60) {
    hours.push(m);
  }

  return (
    <>
      {hours.map((h) => (
        <div
          key={h}
          className="pointer-events-none absolute inset-x-0 border-t border-slate-100 dark:border-slate-800/70"
          style={{ top: (h - windowStart) * PX_PER_MIN }}
        />
      ))}
    </>
  );
}

function fontSizeFor(blockHeight) {
  const raw = blockHeight / FONT_RATIO;
  return Math.max(MIN_FONT_SIZE, Math.min(MAX_FONT_SIZE, raw));
}

// فاصله‌های خالی میان بلوک‌ها را نیز می‌سازد تا هر دقیقۀ روز در خط زمان قابل تشخیص باشد.
function fillFreeGaps(blocks, windowStart, windowEnd, keyPrefix) {
  const ordered = blocks
    .filter((block) => Number.isFinite(block.start) && Number.isFinite(block.end) && block.end > block.start)
    .slice()
    .sort((a, b) => a.start - b.start || a.end - b.end);
  const result = [];
  let cursor = windowStart;
  let gapIndex = 0;

  ordered.forEach((block) => {
    const start = Math.max(windowStart, block.start);
    const end = Math.min(windowEnd, block.end);
    if (end <= start) return;

    if (start > cursor) {
      result.push({
        id: `${keyPrefix}-gap-${gapIndex++}`,
        type: 'free',
        title: 'زمان آزاد',
        start: cursor,
        end: start,
      });
    }

    result.push(block);
    cursor = Math.max(cursor, end);
  });

  if (cursor < windowEnd) {
    result.push({
      id: `${keyPrefix}-gap-${gapIndex}`,
      type: 'free',
      title: 'زمان آزاد',
      start: cursor,
      end: windowEnd,
    });
  }

  return result.sort((a, b) => a.start - b.start || a.end - b.end);
}

// برنامۀ یک روز را روی خط زمان قابل تعامل نمایش می‌دهد.
export function DayTimeline({ schedule, goals, onTaskClick, onFreeClick, onReportTask }) {
  // خروجی زمان‌بند ممکن است فقط بلوک‌های مشغول را داشته باشد؛ فاصله‌ها برای نمایش کامل روز افزوده می‌شوند.
  const { windowStart, windowEnd, blocks, dateKey } = schedule;
  const displayBlocks = fillFreeGaps(blocks, windowStart, windowEnd, `day-${dateKey}`);

  const height = Math.max(240, (windowEnd - windowStart) * PX_PER_MIN);
  const goalMap = new Map(goals.map((g) => [g.id, g]));

  const hours = [];
  for (let m = Math.ceil(windowStart / 60) * 60; m <= windowEnd; m += 60) {
    hours.push(m);
  }

const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const showNow =
    isToday(dateKey) && nowMinutes >= windowStart && nowMinutes <= windowEnd;

  // بلوک‌ها با top و height از دقیقه به پیکسل تبدیل می‌شوند و روی یک محور مشترک قرار می‌گیرند.
  return (
    <div className="flex gap-2" style={{ minHeight: height }}>
      
      <div className="relative w-12 shrink-0" style={{ height }}>
        {hours.map((h) => (
          <div
            key={h}
            className="absolute right-0 -translate-y-1/2 text-[11px] font-medium tabular-nums text-slate-400"
            style={{ top: (h - windowStart) * PX_PER_MIN }}
          >
            {toHHMM(h)}
          </div>
        ))}
      </div>

<div
        className="relative flex-1 overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-950/40"
        style={{ height }}
      >
        <HourGrid windowStart={windowStart} windowEnd={windowEnd} />

{showNow && (
          <div
            className="pointer-events-none absolute inset-x-0 z-30 flex items-center"
            style={{ top: (nowMinutes - windowStart) * PX_PER_MIN }}
          >
            <span className="h-2 w-2 rounded-full bg-rose-500 shadow" />
            <span className="h-px flex-1 bg-rose-400/70" />
          </div>
        )}

{displayBlocks.map((block) => {
          const top = (block.start - windowStart) * PX_PER_MIN;
          const rawHeight = (block.end - block.start) * PX_PER_MIN;
          const blockHeight = Math.max(
            MIN_BLOCK_HEIGHT,
            rawHeight - BLOCK_GAP
          );

const blank = blockHeight < BLANK_THRESHOLD;

const fontSize = fontSizeFor(blockHeight);
          
          const iconSize = fontSize * 1.1;

          const isTask = block.type === 'task';
          const isFree = block.type === 'free';
          const showReportButton = isTask && !block.completed;
          const tinyTaskBlock = blockHeight < 14;
          const compactTaskBlock = blockHeight < 24;
          const shortTaskBlock = isTask && block.end - block.start <= 20;
          const icon = BLOCK_ICONS[block.type] || '';

          return (
            <div
              key={block.id}
              className={cx(
                'timeline-block animate-in absolute left-1 right-1 rounded-md border text-right',
                'overflow-hidden',
                BLOCK_STYLES[block.type] || BLOCK_STYLES.fixed,
                block.completed && 'ring-2 ring-emerald-400/70 opacity-80',
                isTask && block.partIndex > 1 && 'border-t-2 border-t-dashed border-t-brand-700 dark:border-t-brand-300',
                (isTask || isFree) && 'hover:brightness-[1.05] hover:shadow-md'
              )}
              style={{
                top,
                height: blockHeight,
                
                padding: Math.max(1, fontSize * 0.15),
              }}
              title={`${block.title} · ${toHHMM(block.start)}–${toHHMM(block.end)}`}
            >
              <div
                role={isTask || isFree ? 'button' : undefined}
                tabIndex={isTask || isFree ? 0 : undefined}
                onClick={() => {
                  if (isTask) onTaskClick?.(block.refId, block);
                  if (isFree) onFreeClick?.(block);
                }}
                onKeyDown={(event) => {
                  if ((event.key === 'Enter' || event.key === ' ') && (isTask || isFree)) {
                    event.preventDefault();
                    if (isTask) onTaskClick?.(block.refId, block);
                    if (isFree) onFreeClick?.(block);
                  }
                }}
                className={cx('h-full w-full', (isTask || isFree) && 'cursor-pointer')}
                aria-label={`${block.title}، ${toHHMM(block.start)} تا ${toHHMM(block.end)}`}
              >
              {(!blank || shortTaskBlock) && (
                <div
                  dir="rtl"
                  className={cx(
                    'h-full w-full items-center',
                    shortTaskBlock && 'px-2',
                    showReportButton ? 'grid grid-cols-[minmax(0,1fr)_56px_auto]' : 'flex justify-between'
                  )}
                  style={{ gap: shortTaskBlock ? 2 : fontSize * 0.25, lineHeight: 1 }}
                >
                  
                  <div
                    className="flex min-w-0 items-center"
                    style={{ gap: fontSize * 0.2 }}
                  >
                    
                    <span
                      className="shrink-0"
                      style={{ fontSize: iconSize }}
                      aria-hidden="true"
                    >
                      {icon}
                    </span>

<span
                      className="truncate font-bold"
                      style={{ fontSize: shortTaskBlock ? 8 : fontSize }}
                    >
                      {block.title}
                    </span>

                    {isTask && block.totalParts > 1 && blockHeight > 34 && (
                      <span className="shrink-0 text-[9px] font-semibold opacity-75">
                        {block.partIndex}/{block.totalParts}
                      </span>
                    )}

{block.compressed && blockHeight > 40 && (
                      <span
                        className="shrink-0 rounded bg-white/25 font-bold"
                        style={{
                          fontSize: fontSize * 0.75,
                          padding: `0 ${fontSize * 0.3}px`,
                        }}
                      >
                        فشرده
                      </span>
                    )}
                  </div>

{showReportButton && <span className="h-full w-full" aria-hidden="true" />}

                  <div
                    className={cx(
                      'shrink-0 whitespace-nowrap tabular-nums font-semibold opacity-95',
                      isTask && 'rounded-md bg-black/10 px-1.5 py-0.5'
                    )}
                    style={{ fontSize: shortTaskBlock ? 8 : fontSize }}
                  >
                    {toHHMM(block.start)}
                    <span
                      className="opacity-60"
                      style={{ margin: `0 ${fontSize * 0.1}px` }}
                    >
                      –
                    </span>
                    {toHHMM(block.end)}
                    
                    <span
                      className="opacity-70"
                      style={{ marginRight: fontSize * 0.4 }}
                    >
                      · {formatDuration(block.end - block.start)}
                    </span>
                  </div>
                </div>
              )}
              </div>
              {showReportButton && (
                <button
                  type="button"
                  aria-label={`ثبت نتیجه ${block.baseTitle || block.title}، پارت ${block.partIndex}`}
                  title="ثبت نتیجۀ این پارت"
                  onClick={() => onReportTask?.(block)}
                  className={cx(
                    'absolute left-1/2 top-1/2 z-20 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center gap-1 rounded-md border border-emerald-200 bg-white text-emerald-700 shadow-sm transition hover:bg-emerald-50 dark:border-emerald-800 dark:bg-slate-950 dark:text-emerald-300 dark:hover:bg-slate-900',
                    shortTaskBlock ? 'h-3 w-3' : tinyTaskBlock ? 'h-2 w-2' : compactTaskBlock ? 'h-3.5 w-3.5' : 'h-6 px-1.5'
                  )}
                >
                  <ClipboardCheck size={shortTaskBlock ? 8 : tinyTaskBlock ? 6 : compactTaskBlock ? 9 : 12} />
                  {blockHeight >= 34 && <span className="text-[9px] font-bold">ثبت</span>}
                </button>
              )}
            </div>
          );
        })}

{blocks.length === 0 && (
          <div className="absolute inset-0 grid place-items-center text-xs text-slate-400">
            چیزی برای نمایش نیست
          </div>
        )}
      </div>
    </div>
  );
}

// برنامۀ چند روز را در نمای فشردۀ هفتگی نشان می‌دهد.
export function WeekTimeline({ days, onSelectDay }) {
  const globalStart = Math.min(...days.map((d) => d.schedule.windowStart));
  const globalEnd = Math.max(...days.map((d) => d.schedule.windowEnd));
  const span = Math.max(1, globalEnd - globalStart);

  const HEIGHT = 520;

  return (
    <div className="flex gap-2 overflow-x-auto pb-1">
      {days.map((day) => {
        const isCurrent = isToday(day.dateKey);
        const displayBlocks = fillFreeGaps(
          day.schedule.blocks,
          day.schedule.windowStart,
          day.schedule.windowEnd,
          `week-${day.dateKey}`
        );

        return (
          <div key={day.dateKey} className="min-w-[92px] flex-1">
            <button
              onClick={() => onSelectDay?.(day.dateKey)}
              className={cx(
                'mb-2 w-full rounded-xl px-2 py-1.5 text-center transition',
                isCurrent
                  ? 'bg-brand-600 text-white'
                  : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400'
              )}
            >
              <div className="text-[11px] font-bold">{DAY_LABELS[day.dayKey]}</div>
              <div className="text-[10px] opacity-80">{DAY_SHORT[day.dayKey]}</div>
            </button>

            <div
              className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-950/40"
              style={{ height: HEIGHT }}
            >
              {displayBlocks.map((block) => {
                const top = ((block.start - globalStart) / span) * HEIGHT;
                const h = Math.max(3, ((block.end - block.start) / span) * HEIGHT - 1);

                return (
                  <div
                    key={block.id}
                    title={`${block.title} · ${formatTime(block.start)}–${formatTime(
                      block.end
                    )}`}
                    className={cx(
                      'timeline-block absolute left-1 right-1 rounded-md border',
                      BLOCK_STYLES[block.type] || BLOCK_STYLES.fixed
                    )}
                    style={{ top, height: h }}
                  />
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// معنای رنگ‌های استفاده‌شده در خط زمان را توضیح می‌دهد.
export function TimelineLegend() {
  const items = [
    { label: 'ثابت', cls: 'bg-slate-200 dark:bg-slate-700', icon: '📚' },
    { label: 'کار', cls: 'bg-brand-500', icon: '📌' },
    { label: 'استراحت', cls: 'bg-sky-300 dark:bg-sky-700', icon: '☕' },
    { label: 'زمان آزاد', cls: 'bg-emerald-200 dark:bg-emerald-800', icon: '✨' },
    { label: 'اتفاق غیرمنتظره', cls: 'bg-rose-300 dark:bg-rose-800', icon: '⚠️' },
  ];

  return (
    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
      {items.map((i) => (
        <span key={i.label} className="inline-flex items-center gap-1.5">
          <span className={cx('h-2.5 w-2.5 rounded', i.cls)} />
          <span className="text-[10px]">{i.icon}</span>
          {i.label}
        </span>
      ))}
    </div>
  );
}
