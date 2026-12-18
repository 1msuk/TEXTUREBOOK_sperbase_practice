import { useCallback, useEffect, useState } from 'react';

const KEY = 'tb-theme';

function systemPrefersDark() {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
}

function readInitial() {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    /* 사생활 보호 모드 등에서 localStorage 접근 실패 → 시스템 설정 사용 */
  }
  return systemPrefersDark() ? 'dark' : 'light';
}

/**
 * 라이트 / 다크 모드.
 * - 사용자가 고른 값은 localStorage 에 저장, 고른 적이 없으면 OS 설정을 따릅니다.
 * - 첫 화면 깜빡임 방지는 index.html 의 인라인 스크립트가 담당합니다.
 */
export function useTheme() {
  const [theme, setTheme] = useState(readInitial);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'dark' ? '#181715' : '#FAF9F6');
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(KEY, next);
      } catch {
        /* 저장 실패해도 현재 화면에는 적용 */
      }
      return next;
    });
  }, []);

  return { theme, toggleTheme };
}
