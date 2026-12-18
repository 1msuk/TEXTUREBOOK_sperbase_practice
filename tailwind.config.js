/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // 남색 계열 브랜드 팔레트
        navy: {
          50: '#F2F4FB',
          100: '#E3E8F7',
          200: '#C6CFEE',
          300: '#9DABDF',
          400: '#6E80CB',
          500: '#4B5DB5',
          600: '#3A4A9A',
          700: '#2F3C7E',
          800: '#243063',
          900: '#1A2349',
          950: '#111733',
        },
        blush: '#FFB8C6', // 마스코트 볼터치 포인트 컬러
      },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"SF Pro Display"',
          'Pretendard',
          '"Apple SD Gothic Neo"',
          'system-ui',
          'sans-serif',
        ],
      },
      borderRadius: {
        '4xl': '2rem',
      },
      boxShadow: {
        soft: '0 1px 2px rgba(17,23,51,0.04), 0 8px 24px rgba(17,23,51,0.06)',
        lift: '0 2px 4px rgba(17,23,51,0.06), 0 16px 40px rgba(17,23,51,0.10)',
      },
      keyframes: {
        pop: {
          '0%': { transform: 'scale(1)' },
          '40%': { transform: 'scale(1.3)' },
          '100%': { transform: 'scale(1)' },
        },
        floaty: {
          '0%,100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        rise: {
          '0%': { opacity: 0, transform: 'translateY(8px)' },
          '100%': { opacity: 1, transform: 'translateY(0)' },
        },
      },
      animation: {
        pop: 'pop 0.35s ease-out',
        floaty: 'floaty 3.2s ease-in-out infinite',
        rise: 'rise 0.4s ease-out both',
      },
    },
  },
  plugins: [],
};
