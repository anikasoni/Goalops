// src/app/employee/dashboard/page.tsx
import Shell from '@/components/Shell';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { statusColor, progressTone } from '@/lib/utils';
import Link from 'next/link';
import { Target, CheckCircle2, TrendingUp, Activity, ArrowUpRight, Lock, Sparkles } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function EmployeeDashboard() {
  const session = (await getSession())!;
  const sheet = await prisma.goalSheet.findFirst({
    where: { employeeId: session.id },
    orderBy: { createdAt: 'desc' },
    include: { goals: { include: { achievements: true } }, cycle: true, checkIns: true }
  });
  const cycle = await prisma.cycle.findFirst({ where: { isActive: true } });

  const totalGoals = sheet?.goals.length ?? 0;
  const completedAchievements = sheet?.goals.flatMap(g => g.achievements).filter(a => a.status === 'COMPLETED').length ?? 0;

  // Weighted-progress: Σ(latestScore × weight) / Σ(weight). Use .slice() to avoid mutating Prisma arrays.
  const avgProgress = (() => {
    if (!sheet?.goals.length) return 0;
    let num = 0, den = 0;
    for (const g of sheet.goals) {
      const latest = g.achievements.slice().sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())[0];
      if (latest && typeof latest.progressScore === 'number') {
        num += latest.progressScore * Number(g.weightage);
        den += Number(g.weightage);
      }
    }
    return den ? Math.round(num / den) : 0;
  })();

  return (
    <Shell allow={['EMPLOYEE']}>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-fg flex items-center gap-2">
            <Sparkles size={20} className="text-brand-400" />
            Welcome, {session.name.split(' ')[0]}
          </h1>
          <p className="text-fg-muted text-sm">
            Cycle: {cycle?.name ?? 'No active cycle'} · Current phase: <strong className="text-fg-secondary">{cycle?.phase}</strong>
          </p>
        </div>
        {!sheet && (
          <Link href="/employee/goals" className="btn btn-primary">
            Create Goal Sheet <ArrowUpRight size={14} />
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatTile
          icon={<Activity size={16} />}
          label="Goal Sheet Status"
          value={sheet?.status ?? 'NOT_STARTED'}
          badge={statusColor(sheet?.status ?? 'DRAFT')}
        />
        <StatTile icon={<Target size={16} />}        label="Goals"                  value={String(totalGoals)} />
        <StatTile icon={<CheckCircle2 size={16} />}  label="Completed Achievements" value={String(completedAchievements)} />
        <StatTile icon={<TrendingUp size={16} />}    label="Weighted Progress"      value={`${avgProgress}%`} progress={avgProgress} />
      </div>

      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-fg">Your goals</h2>
          {sheet?.status === 'DRAFT' || sheet?.status === 'RETURNED' ? (
            <Link className="btn btn-primary text-sm" href="/employee/goals">Edit goals</Link>
          ) : (
            <Link className="btn btn-secondary text-sm" href="/employee/goals">View goals</Link>
          )}
        </div>
        {!sheet || sheet.goals.length === 0 ? (
          <p className="text-sm text-fg-muted">
            You haven&rsquo;t created any goals yet. Click <em>Create Goal Sheet</em> above to start.
          </p>
        ) : (
          <div className="space-y-2">
            {sheet.goals.map(g => {
              const latest = g.achievements.slice().sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())[0];
              const score = latest?.progressScore ?? 0;
              return (
                <div key={g.id} className="rounded-xl p-3 flex items-center justify-between gap-4" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-card)' }}>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm text-fg flex items-center gap-2 flex-wrap">
                      <span className="truncate">{g.title}</span>
                      {g.isShared && <span className="badge badge-info">Shared KPI</span>}
                    </div>
                    <div className="text-xs text-fg-muted mt-0.5">
                      {g.thrustArea} · Target: {g.target} · Weight: {Number(g.weightage)}%
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="w-28">
                      <div className="progress-track">
                        <div className={`progress-fill ${progressTone(score)}`} style={{ width: `${score}%` }} />
                      </div>
                      <div className="text-[10px] text-fg-muted mt-1 text-right">{score}%</div>
                    </div>
                    <div className="text-xs text-fg-muted">
                      {g.locked ? <span className="inline-flex items-center gap-1"><Lock size={10} /> Locked</span> : 'Editable'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Shell>
  );
}

function StatTile({
  icon, label, value, badge, progress
}: {
  icon?: React.ReactNode;
  label: string;
  value: string;
  badge?: string;
  progress?: number;
}) {
  return (
    <div className="stat-tile">
      <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-fg-muted">
        {icon && <span className="text-fg-secondary">{icon}</span>}
        {label}
      </div>
      <div className="mt-2">
        {badge ? (
          <span className={`badge ${badge} text-sm`}>{value}</span>
        ) : (
          <div className="text-2xl font-bold text-fg">{value}</div>
        )}
      </div>
      {typeof progress === 'number' && (
        <div className="progress-track mt-3">
          <div className={`progress-fill ${progressTone(progress)}`} style={{ width: `${progress}%` }} />
        </div>
      )}
    </div>
  );
}