import { useEffect } from 'react';
import { type AccentTheme, type ThemeMode } from '../types/health';

export function useThemeSync(theme: ThemeMode, accent: AccentTheme, fontScale: number) {
  useEffect(() => {
    const root = document.documentElement;
    const apply = (mode: ThemeMode) => {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const shouldBeDark = mode === 'dark' || (mode === 'system' && prefersDark);
      root.classList.toggle('dark', shouldBeDark);
      const themeMeta = document.querySelector('meta[name="theme-color"]');
      if (themeMeta) {
        themeMeta.setAttribute('content', shouldBeDark ? '#0B1117' : '#0D9468');
      }
    };

    apply(theme);
    root.setAttribute('data-accent', accent);
    root.style.setProperty('--font-scale', String(Math.max(0.9, Math.min(1.18, fontScale || 1))));

    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = () => {
      if (theme === 'system') apply('system');
    };
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, [theme, accent, fontScale]);
}
