// این فایل نقطۀ تصمیم‌گیری بین صفحه‌های اصلی برنامه است. ابتدا وضعیت کاربر را از Context می‌خواند
// و بعد مشخص می‌کند صفحۀ آغاز، معرفی، راه‌اندازی یا داشبورد دیده شود. دادۀ هر صفحه اینجا
// نگهداری نمی‌شود؛ این فایل فقط صفحۀ مناسب را انتخاب می‌کند و جابه‌جایی را انیمیشنی نشان می‌دهد.

import React, { lazy, Suspense, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from './store/AppContext';
import AuthModal from './components/AuthModal';
import { claimGuestState, readUserState } from './services/db';
import { getCurrentUser, pullState } from './services/account';
// صفحه‌ها جداگانه بارگذاری می‌شوند تا کاربر در ورود اولیه کد داشبورد را هم‌زمان دریافت نکند.
const PreLanding = lazy(() => import('./components/PreLanding'));
const Landing = lazy(() => import('./components/Landing'));
const Onboarding = lazy(() => import('./components/Onboarding'));
const Dashboard = lazy(() => import('./components/Dashboard'));

// این کلید فقط وضعیت دیده‌شدن معرفی اولیه را نگه می‌دارد؛ دادۀ اصلی کاربر در AppContext است.
const PRE_LANDING_KEY = 'falgon:seen-prelaunch';

// مسیر نمایش صفحۀ مناسب را با توجه به وضعیت راه‌اندازی کاربر تعیین می‌کند.
export default function App() {
  // stateهای این کامپوننت مسیر فعلی را کنترل می‌کنند و با کلیک‌ها بین صفحه‌ها جابه‌جا می‌شوند.
  const { state, dispatch } = useApp();

const [seenPreLanding, setSeenPreLanding] = useState(() => {
    try {
      return localStorage.getItem(PRE_LANDING_KEY) === 'true';
    } catch {
      return false;
    }
  });

  // اگر نشست فعالی وجود دارد ولی پروفایل کامل نشده، مستقیم به راه‌اندازی می‌رویم.
  const [wizard, setWizard] = useState(() => Boolean(getCurrentUser()) && !state.profile);
  const [showLanding, setShowLanding] = useState(false);
  const [showPreLanding, setShowPreLanding] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);

  // بعد از پایان یا رد معرفی، هم مرورگر به‌روز می‌شود و هم معرفی در همین بارگذاری بسته می‌شود.
  const markPreLandingSeen = () => {
    try {
      localStorage.setItem(PRE_LANDING_KEY, 'true');
    } catch {
      
    }
    setSeenPreLanding(true);
    setShowPreLanding(false);
  };

  const finish = (payload) => {
    dispatch({ type: 'COMPLETE_ONBOARDING', payload });
    setWizard(false);
  };

  const goHome = () => {
    setShowLanding(true);
    setWizard(false);
  };

  const openAuth = () => setAuthOpen(true);

  // «ادامه بدون حساب» همان مسیر قبلی است و مستقیم به راه‌اندازی می‌رود.
  const continueAsGuest = () => {
    setAuthOpen(false);
    setShowLanding(false);
    setWizard(true);
  };

  // پس از ثبت‌نام یا ورود، داده‌ی همان حساب از سرور خوانده می‌شود.
  const handleAuthenticated = async ({ user, isNew }) => {
    const remote = await pullState();
    if (isNew) claimGuestState(user.id);
    const saved = remote || readUserState(user.id);
    dispatch({ type: 'LOAD_ACCOUNT_STATE', payload: saved });
    setAuthOpen(false);
    setShowLanding(false);
    setWizard(!(saved && saved.profile));
  };

  // ابتدا صفحه و شناسۀ آن را مشخص می‌کنیم؛ شناسۀ ثابت باعث می‌شود AnimatePresence انتقال را اجرا کند.
let screen = 'dashboard';
  let page;

if (!seenPreLanding || showPreLanding) {
    screen = 'prelanding';
    page = (
      <PreLanding
        onComplete={markPreLandingSeen}
        onSkip={markPreLandingSeen}
      />
    );
  } else if (showLanding) {
    screen = 'landing';
    page = <Landing onStart={openAuth} onShowPreLanding={() => setShowPreLanding(true)} />;
  } else if (!state.profile && wizard) {
    screen = 'onboarding';
    page = <Onboarding onFinish={finish} onCancel={() => setWizard(false)} />;
  } else if (!state.profile) {
    screen = 'landing';
    page = <Landing onStart={openAuth} onShowPreLanding={() => setShowPreLanding(true)} />;
  } else {
    page = <Dashboard onHome={goHome} />;
  }

  // AnimatePresence خروج صفحۀ قبلی را تمام می‌کند و سپس صفحۀ تازه را وارد می‌کند.
  return (
    <>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={screen}
          className="min-h-app"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        >
          <Suspense fallback={<div className="min-h-app bg-[#070b13]" aria-busy="true" />}>
            {page}
          </Suspense>
        </motion.div>
      </AnimatePresence>

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onGuest={continueAsGuest}
        onAuthenticated={handleAuthenticated}
      />
    </>
  );
}
