// src/components/ThemeToggle.tsx
'use client';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from './ThemeProvider';

export default function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { theme, toggle } = useTheme();
  const isLight = theme === 'light';
  return (
    <button
      onClick={toggle}
      title={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
      aria-label="Toggle theme"
      className={
        compact
          ? 'w-9 h-9 inline-flex items-center justify-center rounded-full border border-card-strong bg-card text-fg-secondary hover:text-fg transition-colors'
          : 'inline-flex items-center gap-2 px-3 py-2 rounded-full border text-sm font-medium transition-colors hover:bg-white/5'
      }
      style={
        compact
          ? { borderColor: 'var(--border-strong)', background: 'var(--bg-input)', color: 'var(--fg-secondary)' }
          : { borderColor: 'var(--border-strong)', background: 'var(--bg-input)', color: 'var(--fg-primary)' }
      }
    >
      {isLight ? <Moon size={16} /> : <Sun size={16} />}
      {!compact && <span>{isLight ? 'Dark' : 'Light'}</span>}
    </button>
  );
}