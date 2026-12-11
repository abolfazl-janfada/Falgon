// مرورگر این فایل را پس از بارگذاری صفحه اجرا می‌کند. در اینجا ریشۀ React ساخته می‌شود
// و AppProvider دور کل برنامه قرار می‌گیرد تا صفحه‌ها به دادۀ مشترک دسترسی داشته باشند.
// stylesheet سراسری نیز همین‌جا وارد می‌شود تا قواعد پایه روی همۀ صفحه‌ها اعمال شوند.

import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import { AppProvider } from './store/AppContext.jsx';
import './index.css';

// کل رابط زیر Provider قرار می‌گیرد تا هر صفحه بتواند state مشترک را با useApp بخواند.
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AppProvider>
      <App />
    </AppProvider>
  </React.StrictMode>
);
