// منطق سنجه‌ی قدرت رمز و اعتبارسنجی رمز عبور.
// این فایل خالص است و به رابط یا ذخیره‌سازی وابسته نیست.

const COMMON_PASSWORDS = new Set([
  '123456', 'password', '12345678', 'qwerty', '123456789', '12345',
  '1234', '111111', '1234567', 'dragon', '123123', 'abc123',
  'iloveyou', 'admin', 'letmein', 'welcome', 'monkey', 'login',
  '000000', 'password1', 'qwerty123', 'passw0rd', '1q2w3e4r',
  'iloveyou1', '1234567890', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm',
]);

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const toFa = (value) => String(value).replace(/[0-9]/g, (digit) => FA_DIGITS[Number(digit)]);

export const PASSWORD_MIN_LENGTH = 8;

export function isCommonPassword(password) {
  return Boolean(password) && COMMON_PASSWORDS.has(password.toLowerCase());
}

export function scorePassword(password) {
  if (!password) return { score: 0, checks: {} };

  const checks = {
    len: password.length >= PASSWORD_MIN_LENGTH,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    num: /[0-9]/.test(password),
    sym: /[^A-Za-z0-9]/.test(password),
  };

  let score = 0;
  score += Math.min(password.length, 20) * 4;

  if (checks.upper) score += 10;
  if (checks.lower) score += 10;
  if (checks.num) score += 10;
  if (checks.sym) score += 15;

  if (password.length >= 12) score += 15;
  if (password.length >= 16) score += 15;

  if (isCommonPassword(password)) score = Math.min(score, 5);

  let repeatedPenalty = 0;
  for (let index = 0; index < password.length - 2; index += 1) {
    if (password[index] === password[index + 1] && password[index + 1] === password[index + 2]) {
      repeatedPenalty += 8;
    }
  }
  score -= repeatedPenalty;

  return { score: Math.max(0, Math.min(100, score)), checks };
}

export function strengthLabel(score, common = false) {
  if (common) return { text: 'رمز خیلی رایج', tone: 'rose' };
  if (!score) return { text: 'هنوز چیزی ننوشتی', tone: 'slate' };
  if (score < 25) return { text: 'خیلی ضعیف', tone: 'rose' };
  if (score < 50) return { text: 'ضعیف', tone: 'amber' };
  if (score < 75) return { text: 'متوسط', tone: 'amber' };
  if (score < 90) return { text: 'قوی', tone: 'emerald' };
  return { text: 'خیلی قوی', tone: 'emerald' };
}

export function crackTimeText(password) {
  if (!password) return '';
  if (isCommonPassword(password)) return 'کمتر از ۱ ثانیه (در فهرست رمزهای رایج است)';

  let poolSize = 0;
  if (/[a-z]/.test(password)) poolSize += 26;
  if (/[A-Z]/.test(password)) poolSize += 26;
  if (/[0-9]/.test(password)) poolSize += 10;
  if (/[^A-Za-z0-9]/.test(password)) poolSize += 32;
  if (!poolSize) poolSize = 10;

  const combinations = Math.pow(poolSize, password.length);
  const guessesPerSecond = 1e9;
  const seconds = combinations / guessesPerSecond / 2;

  if (seconds < 1) return 'کمتر از ۱ ثانیه';
  if (seconds < 60) return `${toFa(Math.round(seconds))} ثانیه`;
  if (seconds < 3600) return `${toFa(Math.round(seconds / 60))} دقیقه`;
  if (seconds < 86400) return `${toFa(Math.round(seconds / 3600))} ساعت`;
  if (seconds < 31536000) return `${toFa(Math.round(seconds / 86400))} روز`;
  if (seconds < 31536000 * 1000) return `${toFa(Math.round(seconds / 31536000))} سال`;
  return 'میلیون‌ها سال';
}

export function validatePassword(password) {
  if (!password) return 'رمز عبور را وارد کن.';
  if (password.length < PASSWORD_MIN_LENGTH) return `رمز عبور باید حداقل ${toFa(PASSWORD_MIN_LENGTH)} کاراکتر باشد.`;
  if (!/^[\x21-\x7E]+$/.test(password)) return 'فقط حروف انگلیسی، عدد و علامت‌های مجاز؛ بدون فاصله و حرف فارسی.';
  if (!/[A-Za-z]/.test(password)) return 'رمز عبور باید حداقل یک حرف انگلیسی داشته باشد.';
  if (!/[0-9]/.test(password)) return 'رمز عبور باید حداقل یک عدد داشته باشد.';
  return '';
}
