// بخش «حساب من» در تنظیمات: تغییر نام کاربری، تغییر رمز عبور و خروج.

import React, { useEffect, useState } from 'react';
import { LogOut, UserRound } from 'lucide-react';
import { Button, Field, Input } from './ui';
import PasswordMeter from './PasswordMeter';
import PasswordInput from './PasswordInput';
import { validatePassword } from '../lib/password';
import {
  changePassword,
  changeUsername,
  checkUsernameAvailable,
  getCurrentUser,
  signOut,
  validateUsername,
} from '../services/account';

function Notice({ tone, children }) {
  const tones = {
    ok: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300',
    error: 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300',
  };
  return (
    <p className={`rounded-xl px-3 py-2 text-[11px] leading-5 ${tones[tone]}`}>{children}</p>
  );
}

export default function AccountSection() {
  const [user, setUser] = useState(() => getCurrentUser());

  const [nextUsername, setNextUsername] = useState(user?.username || '');
  const [usernameMessage, setUsernameMessage] = useState(null);

  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [passwordMessage, setPasswordMessage] = useState(null);
  const [busyName, setBusyName] = useState(false);
  const [busyPassword, setBusyPassword] = useState(false);
  const [nextUsernameTaken, setNextUsernameTaken] = useState(false);

  // یکتایی نام کاربری از سرور پرسیده می‌شود؛ با تأخیر کوتاه تا هر حرف یک درخواست نسازد.
  useEffect(() => {
    const trimmed = nextUsername.trim();
    const changed = Boolean(user) && trimmed !== user.username;
    if (!changed || !trimmed || validateUsername(trimmed)) {
      setNextUsernameTaken(false);
      return undefined;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      const available = await checkUsernameAvailable(trimmed);
      if (!cancelled) setNextUsernameTaken(!available);
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [nextUsername, user]);

  if (!user) {
    return (
      <section className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
        <h4 className="mb-2 text-xs font-bold text-slate-600 dark:text-slate-300">حساب من</h4>
        <p className="text-[11px] leading-5 text-slate-400">
          در حال حاضر بدون حساب استفاده می‌کنی؛ داده‌ها فقط روی همین مرورگر ذخیره می‌شوند.
        </p>
      </section>
    );
  }

  const submitUsername = async (event) => {
    event.preventDefault();
    if (busyName) return;
    setBusyName(true);
    const result = await changeUsername(nextUsername);
    setBusyName(false);
    if (!result.ok) {
      setUsernameMessage({ tone: 'error', text: result.error });
      return;
    }
    setUser(result.user);
    setNextUsername(result.user.username);
    setUsernameMessage({ tone: 'ok', text: 'نام کاربری تغییر کرد.' });
  };

  const submitPassword = async (event) => {
    event.preventDefault();
    if (busyPassword) return;
    if (!oldPassword) {
      setPasswordMessage({ tone: 'error', text: 'رمز عبور فعلی را وارد کن.' });
      return;
    }
    const passwordError = validatePassword(newPassword);
    if (passwordError) {
      setPasswordMessage({ tone: 'error', text: passwordError });
      return;
    }
    if (newPassword !== confirm) {
      setPasswordMessage({ tone: 'error', text: 'تکرار رمز با رمز جدید یکسان نیست.' });
      return;
    }

    setBusyPassword(true);
    const result = await changePassword(oldPassword, newPassword);
    setBusyPassword(false);
    if (!result.ok) {
      setPasswordMessage({ tone: 'error', text: result.error });
      return;
    }
    setOldPassword('');
    setNewPassword('');
    setConfirm('');
    setPasswordMessage({ tone: 'ok', text: 'رمز عبور تغییر کرد.' });
  };

  const logout = async () => {
    await signOut();
    window.location.reload();
  };

  // بازخورد زنده برای نام کاربری و رمز جدید، پیش از زدن دکمه.
  const trimmedNext = nextUsername.trim();
  const usernameChanged = trimmedNext !== user.username;
  const nextUsernameError = usernameChanged && trimmedNext ? validateUsername(trimmedNext) : '';
  const usernameReady = usernameChanged && !nextUsernameError && !nextUsernameTaken;

  const passwordError = newPassword ? validatePassword(newPassword) : '';
  const confirmError = confirm && confirm !== newPassword ? 'رمزها یکسان نیستند.' : '';
  const passwordReady = Boolean(oldPassword) && !passwordError && Boolean(confirm) && !confirmError;

  return (
    <section className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300">
            <UserRound size={16} />
          </span>
          <div>
            <h4 className="text-xs font-bold text-slate-600 dark:text-slate-300">حساب من</h4>
            <p className="mt-0.5 text-[11px] text-slate-400" dir="ltr">
              {user.username}
            </p>
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={logout}>
          <LogOut size={14} />
          خروج
        </Button>
      </div>

      <form onSubmit={submitUsername} className="space-y-3">
        <Field label="تغییر نام کاربری" hint="حروف انگلیسی، عدد و زیرخط؛ ۳ تا ۲۰ کاراکتر">
          <Input
            value={nextUsername}
            onChange={(event) => {
              setNextUsername(event.target.value);
              setUsernameMessage(null);
            }}
            dir="ltr"
            className="text-left"
            spellCheck={false}
          />
        </Field>
        {nextUsernameError && (
          <span className="block text-[11px] text-rose-500">{nextUsernameError}</span>
        )}
        {!nextUsernameError && nextUsernameTaken && (
          <span className="block text-[11px] text-rose-500">این نام کاربری قبلاً ثبت شده است.</span>
        )}
        {usernameReady && (
          <span className="block text-[11px] text-emerald-600">این نام کاربری آزاد است.</span>
        )}
        {usernameMessage && <Notice tone={usernameMessage.tone}>{usernameMessage.text}</Notice>}
        <Button type="submit" size="sm" variant="soft" disabled={!usernameReady || busyName}>
          {busyName ? 'در حال ذخیره...' : 'ذخیره‌ی نام کاربری'}
        </Button>
      </form>

      <div className="my-4 border-t border-slate-100 dark:border-slate-800" />

      <form onSubmit={submitPassword} className="space-y-3">
        <Field label="رمز عبور فعلی">
          <PasswordInput
            value={oldPassword}
            onChange={(event) => {
              setOldPassword(event.target.value);
              setPasswordMessage(null);
            }}
            autoComplete="current-password"
            placeholder="••••••••"
          />
        </Field>

        <Field label="رمز عبور جدید">
          <PasswordInput
            value={newPassword}
            onChange={(event) => {
              setNewPassword(event.target.value);
              setPasswordMessage(null);
            }}
            autoComplete="new-password"
            placeholder="••••••••"
          />
        </Field>
        <PasswordMeter password={newPassword} />
        {passwordError && (
          <span className="block text-[11px] text-rose-500">{passwordError}</span>
        )}

        <Field label="تکرار رمز جدید">
          <PasswordInput
            value={confirm}
            onChange={(event) => {
              setConfirm(event.target.value);
              setPasswordMessage(null);
            }}
            autoComplete="new-password"
            placeholder="••••••••"
          />
        </Field>
        {confirm && (
          <span className={confirmError ? 'block text-[11px] text-rose-500' : 'block text-[11px] text-emerald-600'}>
            {confirmError || 'رمزها یکسان هستند.'}
          </span>
        )}

        {passwordMessage && <Notice tone={passwordMessage.tone}>{passwordMessage.text}</Notice>}

        <Button type="submit" size="sm" variant="soft" disabled={!passwordReady || busyPassword}>
          {busyPassword ? 'در حال ذخیره...' : 'تغییر رمز عبور'}
        </Button>
      </form>
    </section>
  );
}
