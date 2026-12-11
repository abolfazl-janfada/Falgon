// این هوک پیام موقتی را پس از یک مکث از صفحه پاک می‌کند: ابتدا حالت خروج انیمیشن را فعال
// می‌کند و سپس clearFn را صدا می‌زند. اگر پیام عوض شود یا کامپوننت بسته شود، زمان‌سنج قبلی
// پاک می‌شود تا پیام تازه به‌اشتباه حذف نشود.

import { useEffect, useState, useRef } from 'react';

export function useAutoClear(value, clearFn, delay = 4000) {
  // isExiting برای شروع انیمیشن محوشدن است؛ مقدار پیام را کامپوننت والد نگه می‌دارد.
  const [isExiting, setIsExiting] = useState(false);
  const prevValueRef = useRef(value);

  // با هر پیام تازه، زمان‌سنج قبلی پاک و زمان‌بندی انیمیشن و حذف از نو تنظیم می‌شود.
  useEffect(() => {
    
    if (!value) {
      setIsExiting(false);
      prevValueRef.current = value;
      return;
    }

if (prevValueRef.current !== value) {
      setIsExiting(false);
    }
    prevValueRef.current = value;

const exitTimer = setTimeout(() => {
      setIsExiting(true);
    }, Math.max(0, delay - 300));

const clearTimer = setTimeout(() => {
      clearFn();
      setIsExiting(false);
    }, delay);

    return () => {
      clearTimeout(exitTimer);
      clearTimeout(clearTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, delay]);

  return { isExiting };
}
