// این فایل منطق زمان‌بندی را جدا از ظاهر صفحه نگه می‌دارد. buildSchedule مشخصات روز، کارها و
// رویدادهای ثابت را می‌گیرد، بازه‌های در دسترس را پیدا می‌کند، کارها را به پارت تقسیم می‌کند
// و برای هر پارت جای مناسب و استراحت لازم را می‌سنجد. خروجی آن بلوک‌های خط زمان و آمار برنامه است.
// اگر بخشی از کار در زمان موجود جا نشود، شناسه‌اش در اطلاعات کارهای زمان‌بندی‌نشده برمی‌گردد.

import { dateKeyOf, toMinutes } from './time';
import { preferenceScore, timeOfDayOf } from './learning';
import { calculateBreak, detectEventType } from './rest';

// ===================================
// وزن‌ها و تنظیمات زمان‌بند
// ===================================
// این مقدارها روی اولویت انتخاب زمان و سقف استراحت اثر می‌گذارند.
const MAX_BREAK = 45;
const roundUpToFive = (minute) => Math.ceil(Number(minute || 0) / 5) * 5;
const roundToFive = (minute) => Math.round(Number(minute || 0) / 5) * 5;

const ENERGY_RANK = { low: 0, medium: 1, high: 2 };

const ENERGY_MATCH_SCORES = {
  
  'high-high': 30,
  'high-medium': 10,
  'high-low': -20,
  
  'medium-medium': 20,
  'medium-high': 10,
  'medium-low': 0,
  
  'low-low': 15,
  'low-medium': 5,
  'low-high': -15,
};

const TIME_OF_DAY_RANGES = {
  morning: [5 * 60, 12 * 60],
  afternoon: [12 * 60, 17 * 60],
  evening: [17 * 60, 22 * 60],
  night: [22 * 60, 24 * 60 + 5 * 60],
};

// انرژی تقریبی را از ساعت روز و الگوی صبح‌گرا/شب‌گرا تخمین می‌زند.
export function energyAt(minute, chronotype = 'neutral') {
  const h = Math.floor((((minute % 1440) + 1440) % 1440) / 60);

  if (chronotype === 'morning') {
    if (h >= 6 && h < 12) return 'high';
    if (h >= 12 && h < 18) return 'medium';
    return 'low';
  }

  if (chronotype === 'evening') {
    if (h >= 6 && h < 11) return 'low';
    if (h >= 11 && h < 16) return 'medium';
    if (h >= 16 && h < 24) return 'high';
    return 'low';
  }

if (h >= 5 && h < 11) return 'high';
  if (h >= 11 && h < 21) return 'medium';
  return 'low';
}

// امتیاز بالاتر یعنی این کار زودتر بررسی می‌شود؛ این امتیاز به‌تنهایی ساعت شروع را تعیین نمی‌کند.
// ساعت شروع بعداً با توجه به بازه‌های آزاد، انرژی، ترجیح زمانی و الگوهای ثبت‌شده انتخاب می‌شود.
function taskScore(task, dateKey) {
  let score = 0;

  score += (Number(task.importance) || 5) * 2;
  score += task.energyNeed === 'high' ? 6 : task.energyNeed === 'medium' ? 3 : 0;

  const flex = task.flexibility || 'medium';
  score += flex === 'low' ? 8 : flex === 'medium' ? 4 : 0;

  if (task.plannedDate === dateKey) score += 25;
  if (task.status === 'doing') score += 6;

  if (task.deadlineDateTime) {
    const dl = new Date(task.deadlineDateTime).getTime();
    if (!Number.isNaN(dl)) {
      const ref = new Date(`${dateKey}T23:59:00`).getTime();
      const hours = (dl - ref) / 36e5;

      if (hours < 0) score += 45;
      else if (hours <= 24) score += 30;
      else if (hours <= 72) score += 16;
      else if (hours <= 168) score += 7;
    }
  }

  return score;
}

// مدت کار را به پارت‌های قابل برنامه‌ریزی تقسیم می‌کند.
// اگر زمان باقی‌مانده در یک پارت جا نشود، آن را به چند پارت با اندازۀ نزدیک تقسیم می‌کند.
function splitTaskIntoParts(task, partMinutes) {
  const estimatedMinutes = Number(task.estimatedMinutes) || 30;
  const completedMinutes = Math.max(0, Number(task.completedMinutes) || 0);
  const totalMinutes = Math.max(10, estimatedMinutes - completedMinutes);

  if (totalMinutes <= partMinutes) {
    return [{ minutes: totalMinutes, index: 0, total: 1 }];
  }

  const numParts = Math.ceil(totalMinutes / partMinutes);
  const remainder = totalMinutes - (numParts - 1) * partMinutes;
  const MERGE_THRESHOLD_INNER = partMinutes * 0.5;

  if (remainder < MERGE_THRESHOLD_INNER) {
    return splitEqually(totalMinutes, numParts);
  }

  const parts = [];
  for (let i = 0; i < numParts; i += 1) {
    const isLast = i === numParts - 1;
    parts.push({
      minutes: isLast ? remainder : partMinutes,
      index: i,
      total: numParts,
    });
  }

  return parts;
}

function splitEqually(totalMinutes, numParts) {
  const baseSize = Math.floor(totalMinutes / numParts / 5) * 5;
  const size = Math.max(5, baseSize);

  const parts = [];
  let remaining = totalMinutes;

  for (let i = 0; i < numParts; i += 1) {
    const isLast = i === numParts - 1;
    const thisPart = isLast ? remaining : Math.min(size, remaining);

    parts.push({
      minutes: thisPart,
      index: i,
      total: numParts,
    });

    remaining -= thisPart;
  }

  return parts;
}

// برای هر بازه چند نقطۀ شروع می‌سازد تا زمان‌بند فقط به ابتدای بازه محدود نشود.
function getCandidateStarts(slot, duration, task) {
  const candidates = new Set();

candidates.add(slot.start);

if (slot.end - duration >= slot.start) {
    candidates.add(slot.end - duration);
  }

if (task.preferredTimeOfDay) {
    const range = TIME_OF_DAY_RANGES[task.preferredTimeOfDay];
    if (range) {
      const [prefStart, prefEnd] = range;
      const overlapStart = Math.max(slot.start, prefStart);
      const overlapEnd = Math.min(slot.end, prefEnd);

      if (overlapEnd - overlapStart >= duration) {
        candidates.add(overlapStart);
      }
    }
  }

if (task.preferredTimeOfDay) {
    const range = TIME_OF_DAY_RANGES[task.preferredTimeOfDay];
    if (range) {
      const [prefStart, prefEnd] = range;
      const mid = Math.floor((prefStart + prefEnd) / 2);
      const midStart = Math.max(slot.start, mid - Math.floor(duration / 2));
      if (midStart + duration <= slot.end) {
        candidates.add(midStart);
      }
    }
  }

const mid = Math.floor((slot.start + slot.end) / 2);
  const midStart = Math.max(slot.start, mid - Math.floor(duration / 2));
  if (midStart + duration <= slot.end) {
    candidates.add(midStart);
  }

  return Array.from(candidates, roundUpToFive).filter(
    (s) => s >= slot.start && s + duration <= slot.end
  );
}

// مناسب‌ترین بازۀ آزاد را با توجه به مدت و ترجیح کار پیدا می‌کند.
function findSlot(
  slots,
  duration,
  task,
  patterns,
  chronotype,
  usageBySlot,
  taskContext,
  prioritization = 'best'   
) {
  const taskEnergy = ENERGY_RANK[task.energyNeed || 'medium'] ?? 1;
  const taskEnergyKey = task.energyNeed || 'medium';

  let best = null;

  slots.forEach((slot, index) => {
    if (slot.end - slot.start < duration) return;

    const candidates = getCandidateStarts(slot, duration, task);

    candidates.forEach((candidateStart) => {

let score = -candidateStart * (prioritization === 'earliest' ? 1.25 : 0.75);

      if (prioritization !== 'earliest') {
        const slotEnergy = energyAt(candidateStart, chronotype) || 'medium';
        const energyMatchKey = `${taskEnergyKey}-${slotEnergy}`;
        score += (ENERGY_MATCH_SCORES[energyMatchKey] ?? 0) * 0.25;
      }

const candidateHour = Math.floor((candidateStart % 1440) / 60);
      const candidateTimeOfDay = timeOfDayOf(candidateHour);

      if (task.preferredTimeOfDay && task.preferredTimeOfDay === candidateTimeOfDay) {
        score += 10;
      }

score += preferenceScore(task, candidateStart, patterns, chronotype) * 0.15;

const usage = usageBySlot?.get(candidateStart) || 0;
      score -= usage * 0.3;

score -= index * 0.3;

      if (!best || score > best.score) {
        best = {
          index,
          score,
          start: candidateStart,
        };
      }
    });
  });

  return best;
}

// بخش استفاده‌شده را از بازۀ آزاد کم می‌کند.
// پس از انتخاب پارت، بخش اشغال‌شده از بازه کم می‌شود و باقی‌مانده‌ها برای کارهای بعدی می‌مانند.
function takeSlot(slots, index, duration, usageBySlot, startOverride) {
  const slot = slots[index];
  const start = startOverride ?? slot.start;
  const end = start + duration;

  if (usageBySlot) {
    usageBySlot.set(start, (usageBySlot.get(start) || 0) + duration);
  }

if (start === slot.start && end >= slot.end) {
    slots.splice(index, 1);
  } else if (start === slot.start) {
    slots[index] = { start: end, end: slot.end };
  } else if (end >= slot.end) {
    slots[index] = { start: slot.start, end: start };
  } else {
    
    slots.splice(
      index,
      1,
      { start: slot.start, end: start },
      { start: end, end: slot.end }
    );
  }

  return { start, end };
}

// پس از یک بلوک، استراحت را در صورت وجود فضای کافی ثبت می‌کند.
function addBreakAfter(block, slots, breakMinutes, dateKey, blockIndex) {
  if (breakMinutes <= 0) return null;

  const slotIndex = slots.findIndex(
    (s) => s.start <= block.end && block.end < s.end
  );

  if (slotIndex === -1) return null;

  const slot = slots[slotIndex];

  const actualBreak = Math.floor(Math.min(breakMinutes, slot.end - block.end) / 5) * 5;

  if (actualBreak < 5) return null;

  slots[slotIndex] = { start: block.end + actualBreak, end: slot.end };

  return {
    id: `br-${dateKey}-${blockIndex}`,
    type: 'break',
    title: 'استراحت',
    start: block.end,
    end: block.end + actualBreak,
    duration: actualBreak,
  };
}

// برنامۀ یک روز را با رعایت رویدادها، استراحت‌ها و اولویت کارها می‌سازد.
export function buildSchedule({
  dateKey,
  dayKey,
  profile,
  fixedEvents = [],
  tasks = [],
  disruptions = [],
  patterns = {},
  userPatterns = {},
  settings = {},
  priorities = {},   
  options = {},
}) {
  // گزینه‌ها فقط برای همین نوبت زمان‌بندی‌اند؛ تنظیمات اصلی کاربر جداگانه در state می‌مانند.
  const opt = {
    sleepBorrow: 0,
    wakeShift: 0,
    compressRatio: 1,
    ...options,
  };

  const taskPartMinutes = settings?.taskPartMinutes || 45;
  const userBreakBetweenParts = settings?.breakBetweenParts || 0;
  const userBreakAfterFixed = settings?.breakAfterFixed || 0;

  const chronotype = profile?.chronotype || 'neutral';

  const wakeBase = toMinutes(profile?.wakeTime || '07:00');
  const sleepBase = toMinutes(profile?.sleepTime || '23:30');

  // محدودۀ روز از خواب و بیداری ساخته می‌شود و سناریو می‌تواند شروع یا پایان آن را جابه‌جا کند.
  const dayWindowStart = Math.max(0, wakeBase - (opt.wakeShift || 0));
  let windowEnd = sleepBase <= wakeBase ? sleepBase + 1440 : sleepBase;
  windowEnd += opt.sleepBorrow || 0;
  const planningStart = roundUpToFive(Math.max(
    dayWindowStart,
    Math.min(windowEnd, Number(opt.fromMinute) || 0)
  ));

const windowStart = dayWindowStart;

  // رویدادهای ثابت و اتفاق‌های ثبت‌شده ابتدا به یک قالب بلوک مشترک تبدیل می‌شوند.
  const raw = [];

  fixedEvents.forEach((event) => {
    if (!(event.daysOfWeek || []).includes(dayKey)) return;

    const start = toMinutes(event.startTime);
    let end = toMinutes(event.endTime);
    if (end <= start) end += 1440;

    const eventType = detectEventType(event.title, userPatterns);

    raw.push({
      id: `fx-${event.id}`,
      refId: event.id,
      type: 'fixed',
      title: event.title,
      start,
      end,
      eventType,
    });
  });

  disruptions.forEach((d) => {
    if (d.dateKey !== dateKey) return;

    const start = toMinutes(d.startTime);
    let end = toMinutes(d.endTime);
    if (end <= start) end += 1440;

    raw.push({
      id: `dz-${d.id}`,
      refId: d.id,
      type: 'disruption',
      title: d.note || 'رویداد غیرمنتظره',
      start,
      end,
    });
  });

  // بلوک‌های مشغول از پنجرۀ بیداری تا خواب بریده می‌شوند؛ بیرون این محدوده وارد برنامه نمی‌شوند.
  const busy = raw
    .map((b) => ({
      ...b,
      start: Math.max(b.start, windowStart),
      end: Math.min(b.end, windowEnd),
    }))
    .filter((b) => b.end > b.start)
    .sort((a, b) => a.start - b.start);

  // فاصلۀ میان بلوک‌های مشغول، تنها بازه‌هایی هستند که می‌توان کارها را در آن‌ها قرار داد.
  const slots = [];
  let cursor = planningStart;

  busy.forEach((b) => {
    if (b.start > cursor) slots.push({ start: cursor, end: b.start });
    cursor = Math.max(cursor, b.end);
  });

  if (cursor < windowEnd) slots.push({ start: cursor, end: windowEnd });

  // کارهای انجام‌شده، لغوشده یا مربوط به روز دیگر کنار گذاشته و بقیه بر اساس اولویت مرتب می‌شوند.
  const candidates = tasks
    .filter((t) => {
      if (t.status === 'done') return false;
      if (Array.isArray(t.cancelledDates) && t.cancelledDates.includes(dateKey)) return false;
      if (t.plannedDate && t.plannedDate !== dateKey) return false;

if (!t.plannedDate && t.createdAt) {
        const createdAt = new Date(t.createdAt);
        if (!Number.isNaN(createdAt.getTime()) && dateKeyOf(createdAt) !== dateKey) return false;
      }
      return true;
    })
    .map((t) => ({ task: t, score: taskScore(t, dateKey) }))
    .sort((a, b) => b.score - a.score || String(a.task.id).localeCompare(String(b.task.id)));

const working = slots.map((s) => ({ ...s }));
  const placedBlocks = [];
  const breaksAfterFixed = [];
  const unscheduledTaskIds = [];

  const usageBySlot = new Map();

  // استراحت پس از رویدادهای ثابت پیش از چیدن کارها از ظرفیت آزاد کم می‌شود.
  busy.forEach((fixedBlock, idx) => {
    if (fixedBlock.type !== 'fixed') return;

    const hour = Math.floor((fixedBlock.end % 1440) / 60);
    const duration = fixedBlock.end - fixedBlock.start;

    const breakInfo = calculateBreak(fixedBlock, {
      userFixedBreak: userBreakAfterFixed,
      chronotype,
      userPatterns,
    });

    if (breakInfo.minutes > 0) {
      const brk = addBreakAfter(
        fixedBlock,
        working,
        breakInfo.minutes,
        dateKey,
        `fixed-${idx}`
      );
      if (brk) {
        brk.reasons = breakInfo.reasons;
        brk.afterTitle = fixedBlock.title;
        breaksAfterFixed.push(brk);
      }
    }
  });

  // هر کار به پارت شکسته می‌شود؛ برای هر پارت بازۀ مناسب امتیازدهی و انتخاب می‌شود.
  const totalCandidates = candidates.length;

  candidates.forEach(({ task }, taskIndex) => {
    const parts = splitTaskIntoParts(task, taskPartMinutes);
    const totalParts = parts.length;

    const isLastTask = taskIndex === totalCandidates - 1;
    const createdAt = task.createdAt ? new Date(task.createdAt) : null;
    const earliestStart = createdAt && !Number.isNaN(createdAt.getTime()) && dateKeyOf(createdAt) === dateKey
      ? roundUpToFive(createdAt.getHours() * 60 + createdAt.getMinutes())
      : null;
    parts.forEach((part, partIndex) => {

const taskWorking = earliestStart === null
        ? working
        : working.map((slot) => ({ ...slot, start: Math.max(slot.start, earliestStart) }));
      const isLastPart = partIndex === totalParts - 1;
      const duration = Math.max(5, roundToFive(part.minutes));

const taskContext = {
        taskIndex,
        totalTasks: totalCandidates,
        windowStart: planningStart,
        windowEnd,
        partIndex,
        totalParts,
      };

const taskPriority = priorities[task.id] || 'best';

      let slot = findSlot(
        taskWorking,
        duration,
        task,
        patterns,
        chronotype,
        usageBySlot,
        taskContext,
        taskPriority   
      );

      if (!slot && opt.compressRatio < 1) {
        const compressedDuration = Math.max(
          10,
          Math.round((duration * opt.compressRatio) / 5) * 5
        );

        if (compressedDuration < duration) {
          slot = findSlot(
            taskWorking,
            compressedDuration,
            task,
            patterns,
            chronotype,
            usageBySlot,
            taskContext,
            taskPriority   
          );
          if (slot) {
            part.minutes = compressedDuration;
            part.compressed = true;
          }
        }
      }

      if (!slot) {
        if (partIndex === 0) {
          unscheduledTaskIds.push(task.id);
        }
        return;
      }

      const { start, end } = takeSlot(
        working,
        slot.index,
        part.minutes,
        usageBySlot,
        slot.start
      );

      const titleSuffix =
        totalParts > 1 ? ` (پارت ${partIndex + 1}/${totalParts})` : '';

      placedBlocks.push({
        id: `tk-${task.id}-p${partIndex}`,
        refId: task.id,
        type: 'task',
        title: task.title + titleSuffix,
        baseTitle: task.title,
        partIndex: partIndex + 1,
        totalParts,
        start,
        end,
        goalId: task.goalId,
        energyNeed: task.energyNeed,
        importance: task.importance,
        compressed: part.compressed || false,
        originalMinutes: part.minutes,
        timeOfDay: timeOfDayOf(Math.floor(start / 60)),
      });

const shouldAddBreak =
        !isLastPart || (!isLastTask && totalParts >= 1);

      if (shouldAddBreak) {
        let breakMinutes;

        if (!isLastPart) {
          breakMinutes = calculateBreak(
            { ...placedBlocks[placedBlocks.length - 1] },
            {
              userPartBreak: userBreakBetweenParts,
              chronotype,
              userPatterns,
            }
          ).minutes;
        } else {
          breakMinutes = userBreakBetweenParts > 0 ? userBreakBetweenParts : 10;
        }

        const brk = addBreakAfter(
          placedBlocks[placedBlocks.length - 1],
          working,
          breakMinutes,
          dateKey,
          `task-${task.id}-p${partIndex}`
        );

        if (brk) {
          brk.afterTitle = task.title;
          placedBlocks.push(brk);
        }
      }
    });
  });

  // در پایان، بازه‌های باقی‌مانده به عنوان زمان آزاد و آمار نهایی به رابط برگردانده می‌شوند.
  const freeBlocks = working
    .filter((s) => s.end - s.start >= 15)
    .map((s, i) => ({
      id: `fr-${dateKey}-${i}`,
      type: 'free',
      title: 'زمان آزاد',
      start: s.start,
      end: s.end,
    }));

const allBlocks = [
    ...busy,
    ...breaksAfterFixed,
    ...placedBlocks,
    ...freeBlocks,
  ].sort((a, b) => a.start - b.start);

const sum = (arr, fn) => arr.reduce((acc, item) => acc + (fn(item) || 0), 0);

  const taskBlocks = placedBlocks.filter((b) => b.type === 'task');
  const breakBlocks = [
    ...placedBlocks.filter((b) => b.type === 'break'),
    ...breaksAfterFixed,
  ];

  return {
    dateKey,
    dayKey,
    windowStart,
    windowEnd,
    chronotype,
    blocks: allBlocks,
    unscheduledTaskIds,
    stats: {
      capacityMinutes: windowEnd - planningStart,
      busyMinutes: sum(busy, (b) => b.end - b.start),
      taskMinutes: sum(taskBlocks, (b) => b.end - b.start),
      breakMinutes: sum(breakBlocks, (b) => b.end - b.start),
      freeMinutes: sum(freeBlocks, (b) => b.end - b.start),
      placedCount: taskBlocks.length,
      breakCount: breakBlocks.length,
      unscheduledCount: unscheduledTaskIds.length,
      compressedCount: taskBlocks.filter((b) => b.compressed).length,
    },
  };
}
