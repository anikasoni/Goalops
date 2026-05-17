// src/lib/utils.ts
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(n: number) {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 1_000) return (n / 1_000).toFixed(1) + 'k';
  return String(n);
}

/**
 * Maps any status string to a theme-aware badge class.
 * Pairs with .badge-* utilities defined in globals.css.
 */
export function statusColor(status: string) {
  const map: Record<string, string> = {
    DRAFT:        'badge-slate',
    SUBMITTED:    'badge-warn',
    RETURNED:     'badge-danger',
    APPROVED:     'badge-success',
    LOCKED:       'badge-info',
    NOT_STARTED:  'badge-slate',
    ON_TRACK:     'badge-info',
    COMPLETED:    'badge-success',
    OPEN:         'badge-warn',
    ESCALATED:    'badge-danger',
    RESOLVED:     'badge-success',
    PENDING:      'badge-warn',
    SENT:         'badge-info',
    READ:         'badge-slate'
  };
  return map[status] || 'badge-slate';
}

export function progressTone(score: number): 'good' | 'warn' | 'bad' {
  if (score >= 80) return 'good';
  if (score >= 50) return 'warn';
  return 'bad';
}