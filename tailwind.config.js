/** @type {import('tailwindcss').Config} */

// 색은 src/index.css 의 CSS 변수(RGB 값)에서 가져옵니다.
// 라이트/다크 모드는 <html class="dark"> 여부에 따라 변수만 바뀌므로, 컴포넌트는 같은 클래스를 그대로 씁니다.
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        paper: v('paper'), // 배경 (미색 종이)
        surface: v('surface'), // 카드
        subtle: v('subtle'), // 입력창 / 옅은 면
        ink: v('ink'), // 본문 (먹색)
        muted: v('muted'), // 보조 텍스트
        faint: v('faint'), // 날짜 등 가장 옅은 텍스트
        line: v('line'), // 얇은 테두리
        accent: v('accent'), // 포인트 (책갈피 갈색)
        danger: v('danger'),
      },
      fontFamily: {
        sans: [
          'Pretendard',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Apple SD Gothic Neo"',
          'system-ui',
          'sans-serif',
        ],
        serif: ['"Noto Serif KR"', '"Nanum Myeongjo"', 'serif'],
      },
      boxShadow: {
        paper: '0 1px 2px rgba(30, 25, 20, 0.04), 0 4px 16px rgba(30, 25, 20, 0.04)',
        lift: '0 2px 4px rgba(30, 25, 20, 0.06), 0 12px 32px rgba(30, 25, 20, 0.08)',
      },
      keyframes: {
        pop: {
          '0%': { transform: 'scale(1)' },
          '40%': { transform: 'scale(1.25)' },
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
