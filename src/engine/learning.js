// نتیجۀ ثبت‌شدۀ کارها را به ترجیح زمانی قابل استفاده برای زمان‌بند تبدیل می‌کند.
// برای جلوگیری از نتیجه‌گیری زودهنگام، الگو فقط با چند نمونۀ تکرارشده و غالب ساخته می‌شود؛
// این فایل داده را ذخیره نمی‌کند و فقط از تاریخچۀ ورودی نتیجۀ قابل استفاده می‌سازد.

const PATTERN_THRESHOLD = 3;

// ساعت را در یکی از چهار بازۀ کلی روز قرار می‌دهد تا نمونه‌ها قابل مقایسه شوند.
export function timeOfDayOf(hour) {
  const h = ((hour % 24) + 24) % 24;
  if (h >= 5 && h < 12) return 'morning';
  if (h >= 12 && h < 17) return 'afternoon';
  if (h >= 17 && h < 24) return 'evening';
  return 'night';
}

// یک ثبت سبک از انجام کار می‌سازد؛ دادۀ آن بعداً برای یادگیری زمان‌های ترجیحی استفاده می‌شود.
export function buildCompletionRecord(task, completedAt = new Date()) {
  const hour = completedAt.getHours();
  const dayOfWeek = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][completedAt.getDay()];

  return {
    taskId: task.id,
    taskTitle: task.title,
    completedAt: completedAt.toISOString(),
    hour,
    dayOfWeek,
    timeOfDay: timeOfDayOf(hour),
  };
}

// ===================================
// استخراج الگو از سابقه
// ===================================
// الگوهای تکرارشوندۀ زمانی را از تاریخچۀ کاربر استخراج می‌کند.
export function learnPatterns(history) {
  if (!Array.isArray(history) || history.length === 0) return {};

const grouped = {};
  history.forEach((record) => {
    if (!grouped[record.taskId]) grouped[record.taskId] = [];
    grouped[record.taskId].push(record);
  });

  const patterns = {};

  Object.entries(grouped).forEach(([taskId, records]) => {
    
    if (records.length < PATTERN_THRESHOLD) return;

const timeOfDayCount = { morning: 0, afternoon: 0, evening: 0, night: 0 };
    let hourSum = 0;

    records.forEach((r) => {
      timeOfDayCount[r.timeOfDay] = (timeOfDayCount[r.timeOfDay] || 0) + 1;
      hourSum += r.hour;
    });

const sortedTimes = Object.entries(timeOfDayCount).sort((a, b) => b[1] - a[1]);
    const [dominantTime, dominantCount] = sortedTimes[0];

const confidence = dominantCount / records.length;

if (confidence < 0.6) return;

    patterns[taskId] = {
      taskId,
      taskTitle: records[0].taskTitle,
      preferredTimeOfDay: dominantTime,
      confidence: Math.round(confidence * 100) / 100,
      samples: records.length,
      averageHour: Math.round(hourSum / records.length),
    };
  });

  return patterns;
}

// ===================================
// امتیازدهی گزینه‌های زمانی
// ===================================
// میزان انطباق یک بازه با الگوی آموخته‌شده را محاسبه می‌کند.
export function patternScore(taskId, slotStart, patterns) {
  if (!patterns || !patterns[taskId]) return 0;

  const pattern = patterns[taskId];
  const slotHour = Math.floor((((slotStart % 1440) + 1440) % 1440) / 60);
  const slotTimeOfDay = timeOfDayOf(slotHour);

if (slotTimeOfDay === pattern.preferredTimeOfDay) {
    
    return Math.round(20 * pattern.confidence);
  }

  return 0;
}

// تناسب بازۀ زمانی را با ترجیح و الگوی کاربر امتیازدهی می‌کند.
export function preferenceScore(task, slotStart, patterns = {}, chronotype = 'neutral') {
  let score = 0;

  const slotHour = Math.floor((((slotStart % 1440) + 1440) % 1440) / 60);
  const slotTimeOfDay = timeOfDayOf(slotHour);

if (task.preferredTimeOfDay && task.preferredTimeOfDay === slotTimeOfDay) {
    score += 50;
  }

score += patternScore(task.id, slotStart, patterns);

const chronotypeEnergy = energyFromChronotype(chronotype, slotHour);
  const taskEnergyRank = { low: 0, medium: 1, high: 2 };
  const match =
    2 - Math.abs(taskEnergyRank[chronotypeEnergy] - taskEnergyRank[task.energyNeed || 'medium']);
  score += match * 7.5; 

  return Math.round(score);
}

function energyFromChronotype(chronotype, hour) {
  const h = ((hour % 24) + 24) % 24;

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

export function averageHourFor(taskId, history) {
  if (!Array.isArray(history)) return null;
  const records = history.filter((r) => r.taskId === taskId);
  if (records.length === 0) return null;

  const sum = records.reduce((acc, r) => acc + r.hour, 0);
  return Math.round(sum / records.length);
}

export function patternDescription(pattern) {
  if (!pattern) return '';

  const labels = {
    morning: 'صبح‌ها',
    afternoon: 'بعدازظهرها',
    evening: 'عصرها',
    night: 'شب‌ها',
  };

  const timeLabel = labels[pattern.preferredTimeOfDay] || '';
  const confidence = Math.round(pattern.confidence * 100);

  return `به‌نظر می‌رسد این کار را ${timeLabel} دوست داری (${confidence}٪ اطمینان از ${pattern.samples} نمونه)`;
}
