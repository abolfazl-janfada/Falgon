// تنظیمات Tailwind: مسیر فایل‌هایی که کلاس‌های CSS از آن‌ها خوانده می‌شوند، حالت تاریک،
// و مقادیر افزوده‌شده به ظاهر پروژه مثل رنگ‌ها و قلم‌ها در این فایل قرار دارند.
/** @type {import('tailwindcss').Config} */
export default {
  // کلاس dark به عنصر ریشه افزوده می‌شود و حالت رنگ اجزا را کنترل می‌کند.
  darkMode: 'class',
  // Tailwind فقط این فایل‌ها را می‌خواند تا کلاس‌هایی که واقعاً استفاده شده‌اند تولید شوند.
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      // قلم و رنگ برند در همۀ صفحه‌ها از همین توکن‌های مشترک استفاده می‌کنند.
      fontFamily: {
        sans: ['Meem', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#ecfeff', 100: '#cffafe', 200: '#a5f3fc', 300: '#67e8f9',
          400: '#22d3ee', 500: '#06b6d4', 600: '#0891b2', 700: '#0e7490',
          800: '#155e75', 900: '#164e63', 950: '#083344',
        },
      },
      boxShadow: {
        soft: '0 1px 2px rgba(15,23,42,.04), 0 8px 24px -12px rgba(15,23,42,.12)',
        '3d': '0 25px 50px -12px rgba(15,23,42,.25), 0 12px 24px -8px rgba(15,23,42,.15)',
        '3d-lg': '0 35px 70px -15px rgba(15,23,42,.35), 0 18px 36px -10px rgba(15,23,42,.2)',
        glow: '0 0 40px rgba(6,182,212,.28)',
        'glow-lg': '0 0 60px rgba(6,182,212,.4)',
      },
      animation: {
        'float-slow': 'float 8s ease-in-out infinite',
        'float-medium': 'float 6s ease-in-out infinite',
        'float-fast': 'float 4s ease-in-out infinite',
        'spin-slow': 'spin 20s linear infinite',
        'pulse-glow': 'pulseGlow 3s ease-in-out infinite',
        'gradient-shift': 'gradientShift 8s ease infinite',
        'shimmer': 'shimmer 2.5s linear infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px) rotate(0deg)' },
          '50%': { transform: 'translateY(-20px) rotate(2deg)' },
        },
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 40px rgba(99,102,241,.35)' },
          '50%': { boxShadow: '0 0 60px rgba(99,102,241,.6)' },
        },
        gradientShift: {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
    },
  },
  plugins: [],
};
