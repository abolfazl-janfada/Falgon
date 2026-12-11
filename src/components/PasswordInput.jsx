// ورودی رمز مشترک: جهت لاتین، جای‌نگهدار نقطه‌ای و دکمه‌ی نمایش رمز.
// دکمه‌ی چشم فقط وقتی داخل فیلد چیزی نوشته شده باشد نمایش داده می‌شود.

import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Input, cx } from './ui';

export default function PasswordInput({
  value,
  onChange,
  autoComplete,
  placeholder = '••••••••',
  disabled,
  id,
}) {
  const [visible, setVisible] = useState(false);
  const hasValue = Boolean(value);

  return (
    <div className="relative">
      <Input
        id={id}
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        placeholder={placeholder}
        disabled={disabled}
        dir="ltr"
        className={cx('text-left', hasValue && '!pr-10')}
        spellCheck={false}
      />
      {hasValue && (
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? 'پنهان‌کردن رمز' : 'نمایش رمز'}
          title={visible ? 'پنهان‌کردن رمز' : 'نمایش رمز'}
          className="absolute inset-y-0 right-1 my-auto grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
        >
          {visible ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      )}
    </div>
  );
}
