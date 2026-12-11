// تنظیمات Vite برای اجرای سرور توسعه و ساخت فایل‌های نهایی برنامه را نگه می‌دارد.
// افزونۀ React پشتیبانی تبدیل JSX و به‌روزرسانی سریع صفحه هنگام توسعه را فراهم می‌کند.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // این افزونه JSX را می‌شناسد و تغییرات فایل را در سرور توسعه سریع نمایش می‌دهد.
  plugins: [react()],
  // تنظیمات فقط مربوط به اجرای محلی توسعه هستند.
  server: {
    port: 5173,
    open: true,
  },
});
