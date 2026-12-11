// پنل شروع: معرفی مزایای حساب، ثبت‌نام و ورود.
// ثبت‌نام اختیاری است و «ادامه بدون حساب» همیشه در دسترس می‌ماند.

import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  History,
  KeyRound,
  MonitorSmartphone,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Button, Field, Input, Modal, cx } from './ui';
import PasswordMeter from './PasswordMeter';
import PasswordInput from './PasswordInput';
import { validatePassword } from '../lib/password';
import { checkUsernameAvailable, signIn, signUp, validateUsername } from '../services/account';

const BENEFITS = [
  {
    icon: MonitorSmartphone,
    title: 'برنامه‌ات را روی دستگاه‌های دیگر هم داشته باش',
    desc: 'با ورود روی لپ‌تاپ یا گوشی، همان برنامه و تاریخچه‌ات را می‌بینی.',
    soon: true,
  },
  {
    icon: ShieldCheck,
    title: 'داده‌هایت با رمز محافظت می‌شود',
    desc: 'هر بار که وارد می‌شوی، برنامه‌ی خودت بارگذاری می‌شود.',
  },
  {
    icon: History,
    title: 'تاریخچه و الگوهای یادگیری حفظ می‌شود',
    desc: 'نتیجه‌ی پارت‌ها و عادت‌هایت جمع می‌شوند و برنامه دقیق‌تر می‌شود.',
  },
  {
    icon: KeyRound,
    title: 'بدون حساب هم همه‌چیز کار می‌کند',
    desc: 'حساب فقط برای نگه‌داشتن و انتقال داده است؛ اجباری نیست.',
  },
];

export default function AuthModal({ open, onClose, onGuest, onAuthenticated }) {
  const [view, setView] = useState('benefits');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [usernameTaken, setUsernameTaken] = useState(false);

  useEffect(() => {
    if (!open) return;
    setView('benefits');
    setUsername('');
    setPassword('');
    setConfirm('');
    setError('');
  }, [open]);

  const goTo = (next) => {
    setError('');
    setPassword('');
    setConfirm('');
    setView(next);
  };

  const submitSignup = async (event) => {
    event.preventDefault();
    if (busy) return;
    const usernameError = validateUsername(username.trim());
    if (usernameError) return setError(usernameError);

    const passwordIssue = validatePassword(password);
    if (passwordIssue) return setError(passwordIssue);
    if (password !== confirm) return setError('تکرار رمز با رمز عبور یکسان نیست.');

    setBusy(true);
    const result = await signUp({ username: username.trim(), password });
    if (!result.ok) {
      setBusy(false);
      return setError(result.error);
    }

    await onAuthenticated?.({ user: result.user, isNew: true });
    setBusy(false);
  };

  const submitLogin = async (event) => {
    event.preventDefault();
    if (busy) return;
    if (!username.trim()) return setError('نام کاربری را وارد کن.');
    if (!password) return setError('رمز عبور را وارد کن.');

    setBusy(true);
    const result = await signIn({ username: username.trim(), password });
    if (!result.ok) {
      setBusy(false);
      return setError(result.error);
    }

    await onAuthenticated?.({ user: result.user, isNew: false });
    setBusy(false);
  };

  const title = view === 'benefits' ? 'حساب کاربری' : view === 'signup' ? 'ساخت حساب' : 'ورود';
  const subtitle = view === 'benefits'
    ? 'حساب بساز تا داده‌هایت جای امنی داشته باشند.'
    : view === 'signup'
      ? 'نام کاربری و رمز عبور را انتخاب کن.'
      : 'نام کاربری و رمز عبورت را وارد کن.';

  // اعتبارسنجی زنده‌ی فرم ثبت‌نام؛ پیام‌ها همان لحظه‌ی تایپ نمایش داده می‌شوند.
  const trimmedUsername = username.trim();
  const usernameFormatError = trimmedUsername ? validateUsername(trimmedUsername) : '';
  const passwordError = password ? validatePassword(password) : '';
  const confirmError = confirm && confirm !== password ? 'رمزها یکسان نیستند.' : '';
  const signupReady = Boolean(trimmedUsername)
    && !usernameFormatError
    && !usernameTaken
    && !passwordError
    && Boolean(confirm)
    && !confirmError;

  // یکتایی نام کاربری از سرور پرسیده می‌شود؛ با تأخیر کوتاه تا هر حرف یک درخواست نسازد.
  useEffect(() => {
    if (view !== 'signup' || !trimmedUsername || usernameFormatError) {
      setUsernameTaken(false);
      return undefined;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      const available = await checkUsernameAvailable(trimmedUsername);
      if (!cancelled) setUsernameTaken(!available);
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [view, trimmedUsername, usernameFormatError]);

  // کلید روی view باعث می‌شود دکمه‌ها دوباره ساخته شوند؛ وگرنه تغییر type
  // روی همان گره می‌تواند همان کلیک را به ارسال فرم تبدیل کند.
  const footer = (
    <div key={view} className="flex w-full flex-col gap-2">
      {view === 'benefits' ? (
        <>
          <Button type="button" onClick={() => goTo('signup')}>
            <Sparkles size={15} />
            ساخت حساب
          </Button>
          <Button type="button" variant="ghost" onClick={onGuest}>
            ادامه بدون حساب
          </Button>
          <button
            type="button"
            onClick={() => goTo('login')}
            className="text-[11px] text-slate-400 underline-offset-4 hover:text-slate-600 hover:underline dark:hover:text-slate-200"
          >
            قبلاً حساب ساخته‌ام
          </button>
        </>
      ) : (
        <div className="flex w-full items-center gap-2">
          <Button
            type="submit"
            form={view === 'signup' ? 'signup-form' : 'login-form'}
            disabled={busy || (view === 'signup' && !signupReady)}
          >
            {busy ? 'در حال اتصال...' : view === 'signup' ? 'ساخت حساب' : 'ورود'}
            <ArrowLeft size={15} />
          </Button>
          <Button type="button" variant="ghost" onClick={() => goTo('benefits')}>
            بازگشت
          </Button>
        </div>
      )}
    </div>
  );

  return (
    <Modal open={open} onClose={onClose} title={title} subtitle={subtitle} footer={footer} size="sm">
      {view === 'benefits' && (
        <div className="space-y-3">
          {BENEFITS.map((benefit) => (
            <div key={benefit.title} className="flex items-start gap-3 rounded-2xl border border-slate-100 p-3 dark:border-slate-800">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300">
                <benefit.icon size={17} />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <p className="text-xs font-bold leading-5 text-slate-700 dark:text-slate-100">
                    {benefit.title}
                  </p>
                  {benefit.soon && (
                    <span className="shrink-0 rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold leading-4 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400">
                      به‌زودی
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[11px] leading-5 text-slate-400">{benefit.desc}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {view === 'signup' && (
        <form id="signup-form" onSubmit={submitSignup} className="space-y-4">
          <Field label="نام کاربری" hint="حروف انگلیسی، عدد و زیرخط؛ ۳ تا ۲۰ کاراکتر">
            <Input
              value={username}
              onChange={(event) => {
                setUsername(event.target.value);
                setError('');
              }}
              autoComplete="username"
              dir="ltr"
              className="text-left"
              placeholder="falgon_user"
              spellCheck={false}
            />
          </Field>
          {usernameFormatError && (
            <span className="block text-[11px] text-rose-500">{usernameFormatError}</span>
          )}
          {!usernameFormatError && usernameTaken && (
            <span className="block text-[11px] text-rose-500">این نام کاربری قبلاً ثبت شده است.</span>
          )}
          {!usernameFormatError && !usernameTaken && trimmedUsername && (
            <span className="block text-[11px] text-emerald-600">این نام کاربری آزاد است.</span>
          )}

          <Field label="رمز عبور">
            <PasswordInput
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setError('');
              }}
              autoComplete="new-password"
              placeholder="••••••••"
            />
          </Field>
          <PasswordMeter password={password} />
          {passwordError && (
            <span className="block text-[11px] text-rose-500">{passwordError}</span>
          )}

          <Field label="تکرار رمز عبور">
            <PasswordInput
              value={confirm}
              onChange={(event) => {
                setConfirm(event.target.value);
                setError('');
              }}
              autoComplete="new-password"
              placeholder="••••••••"
            />
          </Field>
          {confirm && (
            <span
              className={cx(
                'block text-[11px]',
                confirmError ? 'text-rose-500' : 'text-emerald-600'
              )}
            >
              {confirmError || 'رمزها یکسان هستند.'}
            </span>
          )}

          {error && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-[11px] leading-5 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300">
              {error}
            </p>
          )}
        </form>
      )}

      {view === 'login' && (
        <form id="login-form" onSubmit={submitLogin} className="space-y-4">
          <Field label="نام کاربری">
            <Input
              value={username}
              onChange={(event) => {
                setUsername(event.target.value);
                setError('');
              }}
              autoComplete="username"
              dir="ltr"
              className="text-left"
              placeholder="falgon_user"
              spellCheck={false}
            />
          </Field>

          <Field label="رمز عبور">
            <PasswordInput
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setError('');
              }}
              autoComplete="current-password"
              placeholder="••••••••"
            />
          </Field>

          {error && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-[11px] leading-5 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300">
              {error}
            </p>
          )}
        </form>
      )}
    </Modal>
  );
}
