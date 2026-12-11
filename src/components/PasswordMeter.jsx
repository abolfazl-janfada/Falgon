// نمایش قدرت رمز: نوار امتیاز، برچسب، تخمین زمان شکستن و شرط‌ها.

import React from 'react';
import { cx } from './ui';
import {
  crackTimeText,
  isCommonPassword,
  scorePassword,
  strengthLabel,
} from '../lib/password';

const TONES = {
  slate: 'bg-slate-300 dark:bg-slate-600',
  rose: 'bg-rose-500',
  amber: 'bg-amber-400',
  emerald: 'bg-emerald-500',
};

const LABEL_TONES = {
  slate: 'text-slate-400 border-slate-200 dark:border-slate-700',
  rose: 'text-rose-500 border-rose-200 dark:border-rose-500/40',
  amber: 'text-amber-500 border-amber-200 dark:border-amber-500/40',
  emerald: 'text-emerald-600 border-emerald-200 dark:border-emerald-500/40',
};

const TIPS = [
  { key: 'len', label: 'حداقل ۸ کاراکتر' },
  { key: 'upper', label: 'حرف بزرگ' },
  { key: 'lower', label: 'حرف کوچک' },
  { key: 'num', label: 'عدد' },
  { key: 'sym', label: 'نماد' },
];

export default function PasswordMeter({ password }) {
  const { score, checks } = scorePassword(password);
  const common = isCommonPassword(password);
  const label = strengthLabel(score, common);
  const crack = crackTimeText(password);

  return (
    <div className="mt-2">
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div
          className={cx('h-full rounded-full transition-all duration-300', TONES[label.tone])}
          style={{ width: `${score}%` }}
        />
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <span
          className={cx(
            'rounded-lg border px-2 py-0.5 text-[11px] font-semibold',
            LABEL_TONES[label.tone]
          )}
        >
          {label.text}
        </span>
        {crack && (
          <span className="text-[11px] text-slate-400">
            تخمین نمایشی شکستن: <b className="text-slate-600 dark:text-slate-300">{crack}</b>
          </span>
        )}
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5">
        {TIPS.map((tip) => (
          <span
            key={tip.key}
            className={cx(
              'rounded-md border px-1.5 py-0.5 text-[10px] transition-colors',
              checks[tip.key]
                ? 'border-emerald-200 bg-emerald-50 text-emerald-600 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-400'
                : 'border-slate-200 text-slate-400 dark:border-slate-700'
            )}
          >
            {tip.label}
          </span>
        ))}
      </div>
    </div>
  );
}
