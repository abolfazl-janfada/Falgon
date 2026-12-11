// نیاز به استراحت را از نوع فعالیت، انرژی لازم و مدت کار برآورد می‌کند.
// زمان‌بند از این توابع برای قرار دادن وقفه میان پارت‌ها و پس از رویدادهای ثابت کمک می‌گیرد.
// نتیجه‌ها در بازه‌های زمانی مشخص گرد می‌شوند تا برنامه زمان‌های قابل‌خواندن داشته باشد.

// ===================================
// تنظیمات و نگاشت نوع فعالیت
// ===================================
// ضرایب پایه در پایین با انرژی، ساعت روز و نوع فعالیت ترکیب می‌شوند.
const REST_PERCENT = 0.25;         
const MIN_REST = 5;                
const MAX_REST = 25;               
const MAX_REST_FIXED = 45;         
const ROUND_TO = 5;                

const ENERGY_BONUS = {
  low: 0,
  medium: 2,
  high: 3,
};

const TIME_OF_DAY_BONUS = {
  morning: 0,     
  afternoon: 1,   
  evening: 2,     
  night: 3,       
};

// عنوان رویداد برای پیشنهاد نوع اولیه بررسی می‌شود؛ کاربر می‌تواند الگوی شخصی دقیق‌تری ثبت کند.
const BASE_KEYWORDS = {
  rest: [
    'خواب', 'چرت', 'استراحت', 'تنفس', 'نفس‌گیری', 'آفلاین',
    'لم دادن', 'دراز کشیدن', 'وقفه', 'ریست', 'بی‌کاری',
    'تفریح', 'سرگرمی', 'گیم', 'فیلم', 'سریال', 'موبایل',
    'شبکه اجتماعی', 'استراحت کوتاه',
  ],
  food: [
    'ناهار', 'شام', 'صبحانه', 'غذا', 'میان‌وعده', 'خوردن',
    'نوشیدن', 'چای', 'قهوه', 'دسر', 'میوه', 'خوراکی',
    'پذیرایی', 'سفره',
  ],
  commute: [
    'مسیر', 'رفتن', 'آمدن', 'ماشین', 'اتوبوس', 'مترو',
    'تاکسی', 'پیاده', 'دوچرخه', 'سفر', 'جاده', 'رانندگی',
    'اسنپ', 'تپسی', 'حمل و نقل', 'سرویس',
  ],
  sport: [
    'ورزش', 'باشگاه', 'دویدن', 'شنا', 'فوتبال', 'والیبال',
    'بسکتبال', 'بدنسازی', 'یوگا', 'پیاده‌روی', 'کوهنوردی',
    'تنیس', 'بدمینتون', 'رزمی', 'کاراته', 'جودو', 'ایروبیک',
    'پیلاتس', 'کراس‌فیت', 'تمرین ورزشی',
  ],
  education: [
    'مدرسه', 'دانشگاه', 'کلاس', 'درس', 'آموزش', 'مطالعه',
    'کتاب', 'جزوه', 'حل تمرین', 'آزمون', 'امتحان', 'کنکور',
    'المپیاد', 'تدریس', 'یادگیری', 'دوره', 'کارگاه', 'سمینار',
    'زبان', 'ریاضی', 'فیزیک', 'شیمی', 'زیست', 'ادبیات',
  ],
  work: [
    'اداره', 'کار', 'شیفت', 'جلسه', 'پروژه', 'تسک',
    'وظیفه', 'مصاحبه', 'قرارداد', 'مشتری', 'گزارش',
    'پریزنت', 'دفتر', 'شرکت',
  ],
  art: [
    'هنر', 'نقاشی', 'موسیقی', 'تئاتر', 'سینما', 'عکاسی',
    'خطاطی', 'دست‌ساز', 'صنایع‌دستی', 'طراحی', 'گرافیک',
    'مجسمه', 'سفال', 'گلیم', 'فرش', 'خیاطی', 'گلدوزی',
    'بافتنی', 'ساز',
  ],
  social: [
    'مهمانی', 'دورهمی', 'دوست', 'خانواده', 'فامیل',
    'مهمان', 'قرار', 'ملاقات', 'عروسی', 'تولد', 'جشن',
    'مهمونی', 'دیدن',
  ],
};

const TYPE_BASE_BREAK = {
  sport: 20,        
  education: 15,    
  work: 15,         
  art: 8,           
  social: 8,        
  rest: 0,          
  food: 0,          
  commute: 0,       
  other: 10,        
};

export const TYPE_LABELS = {
  rest: 'استراحت',
  food: 'غذا',
  commute: 'رفت‌وآمد',
  sport: 'ورزش',
  education: 'آموزشی',
  work: 'کاری',
  art: 'هنری',
  social: 'اجتماعی',
  other: 'سایر',
};

export const ALL_TYPES = [
  'education',
  'work',
  'sport',
  'art',
  'social',
  'rest',
  'food',
  'commute',
  'other',
];

// ===================================
// ابزارهای کوچک محاسباتی
// ===================================
function roundTo(value, step = ROUND_TO) {
  return Math.round(value / step) * step;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function timeOfDayFromHour(hour) {
  const h = ((hour % 24) + 24) % 24;
  if (h >= 6 && h < 12) return 'morning';
  if (h >= 12 && h < 17) return 'afternoon';
  if (h >= 17 && h < 22) return 'evening';
  return 'night';
}

function faTimeLabel(timeOfDay) {
  const labels = {
    morning: 'صبح',
    afternoon: 'بعدازظهر',
    evening: 'عصر',
    night: 'شب',
  };
  return labels[timeOfDay] || '';
}

// نوع فعالیت را از الگوی شخصی یا واژه‌های عنوان تشخیص می‌دهد.
export function detectEventType(title, userPatterns = {}) {
  if (!title || typeof title !== 'string') return 'other';

  const t = title.trim().toLowerCase();
  if (!t) return 'other';

if (userPatterns && userPatterns[t]) {
    return userPatterns[t];
  }

for (const [type, keywords] of Object.entries(BASE_KEYWORDS)) {
    for (const keyword of keywords) {
      if (t.includes(keyword.toLowerCase())) {
        return type;
      }
    }
  }

return 'other';
}

// مدت استراحت میان پارت‌های کار را با توجه به شرایط محاسبه می‌کند.
export function calculatePartBreak({
  userSetting = 0,
  partMinutes = 45,
  taskEnergy = 'medium',
  hour = 12,
  chronotype = 'neutral',
} = {}) {
  const reasons = [];

const baseRest = partMinutes * REST_PERCENT;
  reasons.push(`۲۵٪ از ${partMinutes} دقیقه = ${Math.round(baseRest)}`);

const energyBonus = ENERGY_BONUS[taskEnergy] || 0;
  if (energyBonus > 0) {
    reasons.push(`انرژی ${taskEnergy === 'high' ? 'زیاد' : 'متوسط'}: +${energyBonus}`);
  }

const timeOfDay = timeOfDayFromHour(hour);
  const timeBonus = TIME_OF_DAY_BONUS[timeOfDay] || 0;
  if (timeBonus > 0) {
    reasons.push(`زمان ${faTimeLabel(timeOfDay)}: +${timeBonus}`);
  }

let total = baseRest + energyBonus + timeBonus;

const beforeClamp = total;
  total = clamp(total, MIN_REST, MAX_REST);
  if (total !== beforeClamp) {
    if (total === MIN_REST) reasons.push(`→ حداقل ${MIN_REST} دقیقه`);
    if (total === MAX_REST) reasons.push(`→ حداکثر ${MAX_REST} دقیقه`);
  }

const beforeRound = total;
  total = roundTo(total);
  if (total !== beforeRound) {
    reasons.push(`رُند به ${total} دقیقه`);
  }

if (userSetting > 0 && total < userSetting) {
    reasons.push(`حداقل کاربر: ${userSetting} دقیقه`);
    total = userSetting;
  }

  return {
    minutes: total,
    reasons,
  };
}

// مدت استراحت پس از رویداد ثابت را محاسبه می‌کند.
export function calculateFixedEventBreak({
  userSetting = 0,
  eventTitle = '',
  duration = 60,
  hour = 14,
  chronotype = 'neutral',
  userPatterns = {},     
} = {}) {
  const reasons = [];

const eventType = detectEventType(eventTitle, userPatterns);
  reasons.push(`نوع: ${TYPE_LABELS[eventType]}`);

if (eventType === 'rest' || eventType === 'food' || eventType === 'commute') {
    return {
      minutes: 0,
      reasons: [
        `نوع: ${TYPE_LABELS[eventType]}`,
        'این فعالیت خودش استراحت است → بدون استراحت بعد از آن',
      ],
      eventType,
    };
  }

let total = TYPE_BASE_BREAK[eventType] || 10;
  reasons.push(`پایه (${TYPE_LABELS[eventType]}): ${total} دقیقه`);

const durationBonus = Math.floor(duration / 60) * 5;
  if (durationBonus > 0) {
    reasons.push(`مدت ${Math.round(duration / 60)} ساعته: +${durationBonus}`);
    total += durationBonus;
  }

const timeOfDay = timeOfDayFromHour(hour);
  const timeBonus = TIME_OF_DAY_BONUS[timeOfDay] || 0;
  if (timeBonus > 0) {
    reasons.push(`زمان ${faTimeLabel(timeOfDay)}: +${timeBonus}`);
    total += timeBonus;
  }

const beforeClamp = total;
  total = clamp(total, MIN_REST, MAX_REST_FIXED);
  if (total !== beforeClamp && total === MAX_REST_FIXED) {
    reasons.push(`→ حداکثر ${MAX_REST_FIXED} دقیقه`);
  }

const beforeRound = total;
  total = roundTo(total);
  if (total !== beforeRound) {
    reasons.push(`رُند به ${total} دقیقه`);
  }

if (userSetting > 0 && total < userSetting) {
    reasons.push(`حداقل کاربر: ${userSetting} دقیقه`);
    total = userSetting;
  }

  return {
    minutes: total,
    reasons,
    eventType,
  };
}

// محاسبۀ مناسب استراحت را بر اساس نوع بلوک انتخاب می‌کند.
export function calculateBreak(block, context = {}) {
  const {
    userPartBreak = 0,
    userFixedBreak = 0,
    chronotype = 'neutral',
    userPatterns = {},   
  } = context;

  if (block.type === 'task') {
    const hour = Math.floor((block.end % 1440) / 60);
    const partMinutes = block.end - block.start;

    return calculatePartBreak({
      userSetting: userPartBreak,
      partMinutes,
      taskEnergy: block.energyNeed || 'medium',
      hour,
      chronotype,
    });
  }

  if (block.type === 'fixed') {
    const hour = Math.floor((block.end % 1440) / 60);
    const duration = block.end - block.start;

    return calculateFixedEventBreak({
      userSetting: userFixedBreak,
      eventTitle: block.title,
      duration,
      hour,
      chronotype,
      userPatterns,   
    });
  }

  return { minutes: 0, reasons: [], eventType: null };
}
