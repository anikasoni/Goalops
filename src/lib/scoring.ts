// src/lib/scoring.ts
import { Direction } from '@prisma/client';

/**
 * Compute progress score 0-100 per BRD section 2.2.
 * Handles divide-by-zero and clamps to [0, 100].
 *
 * @param target  planned target
 * @param actual  achievement
 * @param direction MIN | MAX | TIMELINE | ZERO
 */
export function computeProgressScore(
  target: number,
  actual: number,
  direction: Direction
): number {
  switch (direction) {
    case 'MIN': // higher is better — Sales Revenue, Throughput
      if (target <= 0) return 0;
      return clamp((actual / target) * 100);

    case 'MAX': // lower is better — TAT, Cost
      if (actual <= 0) return target > 0 ? 100 : 0; // beating zero is perfect
      return clamp((target / actual) * 100);

    case 'TIMELINE':
      // convention: actual >= 0 means on/before deadline (days early), < 0 means late
      if (actual >= 0) return 100;
      // penalty: each day late costs 10 points
      return clamp(100 + actual * 10);

    case 'ZERO':
      return actual === 0 ? 100 : 0;

    default:
      return 0;
  }
}

function clamp(n: number) {
  if (isNaN(n) || !isFinite(n)) return 0;
  return Math.max(0, Math.min(100, Math.round(n)));
}

export function totalWeightage(goals: { weightage: number }[]): number {
  return goals.reduce((sum, g) => sum + (Number(g.weightage) || 0), 0);
}

export type ValidationError = { code: string; message: string };

export function validateGoalSheet(goals: {
  title: string;
  target: number | string;
  weightage: number;
}[]): ValidationError[] {
  const errors: ValidationError[] = [];

  if (goals.length === 0) {
    errors.push({ code: 'EMPTY', message: 'Add at least one goal.' });
    return errors;
  }
  if (goals.length > 8) {
    errors.push({ code: 'MAX_GOALS', message: `Maximum 8 goals allowed. You have ${goals.length}.` });
  }
  goals.forEach((g, i) => {
    if (!g.title || !String(g.title).trim()) errors.push({ code: 'EMPTY_TITLE', message: `Goal ${i + 1}: title is required.` });
    if (g.target === '' || g.target === null || g.target === undefined) errors.push({ code: 'EMPTY_TARGET', message: `Goal ${i + 1}: target is required.` });
    if (Number(g.weightage) < 10) errors.push({ code: 'MIN_WEIGHT', message: `Goal ${i + 1}: minimum 10% weightage (currently ${g.weightage}%).` });
  });
  const total = totalWeightage(goals);
  if (total !== 100) {
    errors.push({ code: 'TOTAL_WEIGHT', message: `Total weightage must equal 100%. Currently ${total}%.` });
  }
  return errors;
}