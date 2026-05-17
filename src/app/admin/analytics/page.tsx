// src/app/admin/analytics/page.tsx
import Shell from '@/components/Shell';
import { prisma } from '@/lib/prisma';
import AnalyticsCharts from './AnalyticsCharts';
import { Users, CheckCircle2, TrendingUp, Repeat } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminAnalytics() {
  const [sheets, allCycles, allAchievements, allGoals] = await Promise.all([
    prisma.goalSheet.findMany({
      include: {
        employee: { select: { id: true, name: true, department: true } },
        goals: { include: { achievements: true } },
        cycle: true
      }
    }),
    prisma.cycle.findMany({ orderBy: { createdAt: 'asc' } }),
    prisma.achievement.findMany({
      include: { goal: { include: { goalSheet: { include: { cycle: true } } } } }
    }),
    prisma.goal.findMany({
      select: { id: true, thrustArea: true, weightage: true, achievements: { select: { progressScore: true, updatedAt: true } } }
    })
  ]);

  // --- 1. Completion-by-department: correct weighted avg = Σ(score × weight) / Σ(weight) ---
  type DeptAgg = { department: string; weightedSum: number; weightTotal: number; employees: Set<string>; locked: number };
  const deptMap = new Map<string, DeptAgg>();
  for (const s of sheets) {
    if (!deptMap.has(s.employee.department)) {
      deptMap.set(s.employee.department, {
        department: s.employee.department,
        weightedSum: 0,
        weightTotal: 0,
        employees: new Set(),
        locked: 0
      });
    }
    const d = deptMap.get(s.employee.department)!;
    d.employees.add(s.employee.id);
    if (s.status === 'LOCKED' || s.status === 'APPROVED') d.locked++;
    for (const g of s.goals) {
      const latest = g.achievements
        .slice()
        .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())[0];
      if (latest && typeof latest.progressScore === 'number') {
        d.weightedSum += latest.progressScore * Number(g.weightage);
        d.weightTotal += Number(g.weightage);
      }
    }
  }
  const completionByDept = Array.from(deptMap.values()).map(d => ({
    department: d.department,
    avgProgress: d.weightTotal ? Math.round((d.weightedSum / d.weightTotal) * 10) / 10 : 0,
    employees: d.employees.size,
    locked: d.locked
  }));

  // --- 2. Status distribution ---
  const statusMap = new Map<string, number>();
  for (const s of sheets) {
    statusMap.set(s.status, (statusMap.get(s.status) ?? 0) + 1);
  }
  const statusDistribution = Array.from(statusMap.entries()).map(([status, count]) => ({ status, count }));

  // --- 3. QoQ trend: weighted avg per (cycle, quarter) using Σ(score × weight) / Σ(weight) ---
  type QKey = string;
  const trendMap = new Map<QKey, { weightedSum: number; weightTotal: number; cycle: string; quarter: string; ord: number }>();
  for (const a of allAchievements) {
    if (typeof a.progressScore !== 'number') continue;
    const cycleName = a.goal.goalSheet.cycle.name;
    const cycleOrd = allCycles.findIndex(c => c.id === a.goal.goalSheet.cycleId);
    const qOrd = { Q1: 1, Q2: 2, Q3: 3, Q4: 4 }[a.quarter] ?? 0;
    const ord = cycleOrd * 10 + qOrd;
    const key = `${cycleName} ${a.quarter}`;
    const w = Number(a.goal.weightage);
    if (!trendMap.has(key)) trendMap.set(key, { weightedSum: 0, weightTotal: 0, cycle: cycleName, quarter: a.quarter, ord });
    const e = trendMap.get(key)!;
    e.weightedSum += a.progressScore * w;
    e.weightTotal += w;
  }
  const qoqTrend = Array.from(trendMap.values())
    .sort((a, b) => a.ord - b.ord)
    .map(e => ({
      period: `${e.cycle} ${e.quarter}`,
      avgProgress: e.weightTotal ? Math.round((e.weightedSum / e.weightTotal) * 10) / 10 : 0
    }));

  // --- 4. Thrust-area breakdown ---
  type ThrustAgg = { thrustArea: string; totalWeight: number; goalCount: number; weightedSum: number; weightTotal: number };
  const thrustMap = new Map<string, ThrustAgg>();
  for (const g of allGoals) {
    if (!thrustMap.has(g.thrustArea)) {
      thrustMap.set(g.thrustArea, { thrustArea: g.thrustArea, totalWeight: 0, goalCount: 0, weightedSum: 0, weightTotal: 0 });
    }
    const t = thrustMap.get(g.thrustArea)!;
    t.totalWeight += Number(g.weightage);
    t.goalCount += 1;
    const latest = g.achievements
      .slice()
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())[0];
    if (latest && typeof latest.progressScore === 'number') {
      t.weightedSum += latest.progressScore * Number(g.weightage);
      t.weightTotal += Number(g.weightage);
    }
  }
  const thrustBreakdown = Array.from(thrustMap.values()).map(t => ({
    thrustArea: t.thrustArea,
    totalWeight: t.totalWeight,
    goalCount: t.goalCount,
    avgProgress: t.weightTotal ? Math.round((t.weightedSum / t.weightTotal) * 10) / 10 : 0
  }));

  // --- Headline stats: org-wide weighted progress = Σ across all dept aggregates ---
  const totalEmployees = new Set(sheets.map(s => s.employee.id)).size;
  const lockedCount = sheets.filter(s => s.status === 'LOCKED' || s.status === 'APPROVED').length;
  const aggWeighted = Array.from(deptMap.values()).reduce((s, d) => s + d.weightedSum, 0);
  const aggWeight   = Array.from(deptMap.values()).reduce((s, d) => s + d.weightTotal, 0);
  const orgWideProgress = aggWeight ? Math.round((aggWeighted / aggWeight) * 10) / 10 : 0;

  return (
    <Shell allow={['ADMIN']}>
      <h1 className="text-2xl font-bold mb-1 text-fg">Executive Analytics</h1>
      <p className="text-sm text-fg-muted mb-6">
        Org-wide performance view (BRD §6.1). All numbers are computed live from goal sheets, achievements, and check-ins.
      </p>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Headline icon={<Users size={16} />}        label="Employees on system"        value={String(totalEmployees)} />
        <Headline icon={<CheckCircle2 size={16} />} label="Approved + Locked sheets"   value={String(lockedCount)} accent="text-emerald-400" />
        <Headline icon={<TrendingUp size={16} />}   label="Org-wide weighted progress" value={`${orgWideProgress}%`} accent="text-brand-400" />
        <Headline icon={<Repeat size={16} />}       label="Active cycles tracked"      value={String(allCycles.length)} />
      </div>

      <AnalyticsCharts
        completionByDept={completionByDept}
        statusDistribution={statusDistribution}
        qoqTrend={qoqTrend}
        thrustBreakdown={thrustBreakdown}
      />
    </Shell>
  );
}

function Headline({ icon, label, value, accent }: { icon?: React.ReactNode; label: string; value: string; accent?: string }) {
  return (
    <div className="stat-tile">
      <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-fg-muted">
        {icon && <span className="text-fg-secondary">{icon}</span>}
        {label}
      </div>
      <div className={`text-2xl font-bold mt-2 ${accent ?? 'text-fg'}`}>{value}</div>
    </div>
  );
}