// وقتی برنامه با کمبود زمان روبه‌رو است، چند راه بازچینی را با همان زمان‌بند محاسبه می‌کند.
// هر گزینه همراه برنامۀ پیشنهادی، توضیح و شاخص‌های خلاصه برمی‌گردد تا کاربر پیامدش را ببیند؛
// این فایل گزینه‌ها را آماده می‌کند و اعمال نهایی انتخاب کاربر در رابط انجام می‌شود.

import { buildSchedule } from './scheduler';
import { formatDuration, toHHMM } from './time';

// ===================================
// انتخاب و ساخت سناریوها
// ===================================
// گزینه‌های بازچینی برنامه را همراه با زمان‌بندی و شاخص‌های هر گزینه می‌سازد.
export function buildScenarios({
  dateKey,
  dayKey,
  profile,
  fixedEvents,
  tasks,
  disruptions,
  patterns = {},
  settings,
  priorities = {},   
}) {
  const common = {
    dateKey,
    dayKey,
    profile,
    fixedEvents,
    tasks,
    disruptions,
    patterns,
    settings,
    priorities,   
  };

const plainSchedule = buildSchedule({ ...common, options: {} });

if (plainSchedule.stats.unscheduledCount === 0) {
    return [buildPlainScenario(plainSchedule)];
  }

const borrowOptions = {
    sleepBorrow: settings?.sleepBorrowLimitMinutes ?? 90,
  };
  const compressOptions = {
    compressRatio: settings?.compressRatio ?? 0.45,
  };
  const dawnOptions = {
    wakeShift: settings?.dawnShiftMinutes ?? 60,
  };

  const borrowSchedule = buildSchedule({ ...common, options: borrowOptions });
  const compressSchedule = buildSchedule({ ...common, options: compressOptions });
  const dawnSchedule = buildSchedule({ ...common, options: dawnOptions });

  return [
    buildBorrowScenario(borrowSchedule, borrowOptions),
    buildCompressScenario(compressSchedule, compressOptions),
    buildDawnScenario(dawnSchedule, dawnOptions),
  ];
}

// برنامۀ عادی را هم به شکل سناریو برمی‌گرداند تا رابط فقط با یک قالب داده کار کند.
function buildPlainScenario(schedule) {
  return {
    id: 'plain',
    title: 'وقت اضافه',
    icon: 'Sparkles',
    accent: 'emerald',
    options: {},
    tagline: 'وقتت اضافه‌ست، نگران نباش',
    description:
      'زمان کافی داری. برنامه رو دوباره می‌چینم بدون اینکه چیزی رو عوض کنم.',
    tradeoff: 'هیچ تغییری لازم نیست — نه خواب، نه کارها.',
    windowLabel: formatWindow(schedule),
    schedule,
    metrics: buildMetrics(schedule),
  };
}

// هر سازنده، نتیجۀ زمان‌بند را با توضیح و هزینۀ احتمالی همان انتخاب همراه می‌کند.
function buildBorrowScenario(schedule, options) {
  return {
    id: 'borrow',
    title: 'شب‌بیداری',
    icon: 'Moon',
    accent: 'indigo',
    options,
    tagline: `${formatDuration(options.sleepBorrow)} از خواب امشب قرض می‌گیری`,
    description:
      'امشب کمی دیرتر می‌خوابی. فردا شب جبرانش کن. کارها همه جا می‌شن.',
    tradeoff: 'خواب کمتر → تمرکز فردا کمی پایین‌تر.',
    windowLabel: formatWindow(schedule),
    schedule,
    metrics: buildMetrics(schedule),
  };
}

function buildCompressScenario(schedule, options) {
  const percent = Math.round((options.compressRatio || 0.45) * 100);

  return {
    id: 'compress',
    title: 'جمع‌وجور',
    icon: 'Scissors',
    accent: 'amber',
    options,
    tagline: `کارها به ${percent}٪ زمان اصلی کوتاه می‌شن`,
    description:
      'به‌جای همۀ کار، هر کدوم رو کوتاه‌تر انجام می‌دی. اصل کار باقی می‌مونه.',
    tradeoff: 'جزئیات کمتر، اما کارها همه انجام می‌شن.',
    windowLabel: formatWindow(schedule),
    schedule,
    metrics: buildMetrics(schedule),
  };
}

function buildDawnScenario(schedule, options) {
  return {
    id: 'dawn',
    title: 'سحرخیزی',
    icon: 'Sunrise',
    accent: 'sky',
    options,
    tagline: `${formatDuration(options.wakeShift)} زودتر بیدار می‌شی`,
    description:
      'سحرگاه آرام‌ترین ساعت روزه. خوابت دست‌نخورده می‌مونه و کار رو جلو می‌ندازی.',
    tradeoff: 'باید زودتر بیدار شی.',
    windowLabel: formatWindow(schedule),
    schedule,
    metrics: buildMetrics(schedule),
  };
}

// اطلاعات تکراری سناریوها در دو تابع پایانی به قالب نمایش و آمار خلاصه تبدیل می‌شود.
function formatWindow(schedule) {
  return `${toHHMM(schedule.windowStart)} تا ${toHHMM(schedule.windowEnd % 1440)}`;
}

function buildMetrics(schedule) {
  return {
    placed: schedule.stats.placedCount,
    unscheduled: schedule.stats.unscheduledCount,
    free: schedule.stats.freeMinutes,
    compressed: schedule.stats.compressedCount,
  };
}

// متن کوتاه هر پیام بر اساس شناسۀ سناریویی که کاربر انتخاب کرده نمایش داده می‌شود.
export const MENTOR_MESSAGES = {
  plain:
    'وقتت کافی بود و هیچ کاری عقب نیفتاد. گاهی زندگی بهت فرصت می‌ده — استفاده کن.',
  borrow:
    'امشب کمی از خوابت قرض گرفتی. مهم نیست چقدر جلو رفتی؛ مهم اینه که فردا شب حساب رو صاف کنی. بدن می‌بخشه ولی فراموش نمی‌کنه.',
  compress:
    'کارها رو کوتاه‌تر کردی، ولی رهاشون نکردی. این تفاوت یه آدم منظم با یه آدم شلوغه.',
  dawn:
    'سحرگاه آرام‌ترین ساعت روزه. خوابت رو حفظ کردی و کار رو جلو انداختی — این بهترین معامله‌ست.',
};
