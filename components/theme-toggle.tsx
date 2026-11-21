'use client';

import { useEffect, useState } from 'react';

type Theme = 'light' | 'dark';
const KEY = 'cv-theme';

function current(): Theme {
  if (typeof document === 'undefined') return 'light';
  const set = document.documentElement.dataset.theme;
  if (set === 'dark' || set === 'light') return set;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

// Switches night mode on and off. The choice is saved in this browser and shared with the study page.
export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>('light');
  useEffect(() => setTheme(current()), []);

  function toggle() {
    const next: Theme = current() === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(KEY, next);
    } catch {}
    setTheme(next);
  }

  return (
    <button type="button" className="btn btn-ghost btn-sm theme-toggle" onClick={toggle} aria-pressed={theme === 'dark'}>
      {theme === 'dark' ? '☀️ Light mode' : '🌙 Night mode'}
    </button>
  );
}
