import { useEffect, useState } from 'react';
import { LS_THEME } from '../lib/helpers';
import type { ThemeMode } from '../types';

export function useTheme() {
  const [mode, setModeState] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem(LS_THEME);
      return saved === 'light' || saved === 'dark' ? saved : 'system';
    } catch {
      return 'system';
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');

    const apply = () => {
      const isDark = mode === 'dark' || (mode === 'system' && mq.matches);
      root.classList.toggle('dark', isDark);
    };

    apply();
    if (mode === 'system') {
      mq.addEventListener('change', apply);
      return () => mq.removeEventListener('change', apply);
    }
  }, [mode]);

  const setMode = (next: ThemeMode) => {
    setModeState(next);
    try {
      localStorage.setItem(LS_THEME, next);
    } catch {
      // ignore storage failure
    }
  };

  return { mode, setMode };
}
