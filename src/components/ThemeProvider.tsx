// src/components/ThemeProvider.tsx
'use client';
import { createContext, useContext, useEffect, useState, useCallback } from 'react';

type Theme = 'dark' | 'light';
type Ctx = { theme: Theme; toggle: () => void; setTheme: (t: Theme) => void };

const ThemeCtx = createContext<Ctx | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  // Default to dark; hydrate from storage on first mount.
  const [theme, setThemeState] = useState<Theme>('dark');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      const saved = localStorage.getItem('goalops_theme');
      if (saved === 'light' || saved === 'dark') {
        setThemeState(saved);
      } else if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: light)').matches) {
        setThemeState('light');
      }
    } catch {/* localStorage may be unavailable */}
  }, []);

  // Apply class to <html> and <body> for maximum reach.
  useEffect(() => {
    if (!mounted) return;
    const root = document.documentElement;
    const body = document.body;
    if (theme === 'light') {
      root.classList.add('light-mode');
      body.classList.add('light-mode');
    } else {
      root.classList.remove('light-mode');
      body.classList.remove('light-mode');
    }
    try { localStorage.setItem('goalops_theme', theme); } catch {/* noop */}
  }, [theme, mounted]);

  const toggle = useCallback(() => setThemeState(t => (t === 'dark' ? 'light' : 'dark')), []);
  const setTheme = useCallback((t: Theme) => setThemeState(t), []);

  return (
    <ThemeCtx.Provider value={{ theme, toggle, setTheme }}>
      {children}
    </ThemeCtx.Provider>
  );
}

export function useTheme(): Ctx {
  const c = useContext(ThemeCtx);
  if (!c) {
    // Allow components used outside provider to no-op (e.g. during SSR fallback).
    return { theme: 'dark', toggle: () => {}, setTheme: () => {} };
  }
  return c;
}