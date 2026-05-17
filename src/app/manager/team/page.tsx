// src/app/manager/team/page.tsx
import Shell from '@/components/Shell';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { statusColor, progressTone } from '@/lib/utils';
import { User } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function ManagerTeam() {
  const session = (await getSession())!;
  const team = await prisma.user.findMany({
    where: { managerId: session.id },
    include: { goalSheets: { include: { goals: { include: { achievements: true } }, checkIns: true } } }
  });

  return (
    <Shell allow={['MANAGER']}>
      <h1 className="text-2xl font-bold mb-6 text-fg">My Team</h1>
      <div className="space-y-3">
        {team.length === 0 && (
          <div className="card p-6 text-sm text-fg-muted">No direct reports.</div>
        )}
        {team.map(emp => {
          const sheet = emp.goalSheets[0];
          // Correct weighted avg: Σ(score × weight) / Σ(weight). Use .slice() to avoid mutating Prisma arrays.
          let num = 0, den = 0;
          if (sheet?.goals.length) {
            for (const g of sheet.goals) {
              const latest = g.achievements.slice().sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())[0];
              if (latest && typeof latest.progressScore === 'number') {
                num += latest.progressScore * Number(g.weightage);
                den += Number(g.weightage);
              }
            }
          }
          const weightedProgress = den ? Math.round(num / den) : 0;

          return (
            <div key={emp.id} className="card p-4 flex items-center justify-between gap-4 flex-wrap card-interactive">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full grid place-items-center logo-mark text-sm shrink-0">
                  {emp.name.split(' ').map(p => p[0]).slice(0, 2).join('')}
                </div>
                <div className="min-w-0">
                  <div className="font-medium text-fg truncate">{emp.name}</div>
                  <div className="text-xs text-fg-muted truncate">{emp.department} · {emp.email}</div>
                </div>
              </div>
              <div className="flex items-center gap-6 flex-wrap">
                <div>
                  <div className="text-xs text-fg-muted uppercase tracking-wider">Goal Sheet</div>
                  <span className={`badge ${statusColor(sheet?.status ?? 'DRAFT')}`}>{sheet?.status ?? 'NOT_STARTED'}</span>
                </div>
                <div>
                  <div className="text-xs text-fg-muted uppercase tracking-wider">Goals</div>
                  <div className="font-medium text-fg">{sheet?.goals.length ?? 0}</div>
                </div>
                <div className="min-w-[140px]">
                  <div className="text-xs text-fg-muted uppercase tracking-wider mb-1">Weighted Progress</div>
                  <div className="flex items-center gap-2">
                    <div className="progress-track w-24">
                      <div className={`progress-fill ${progressTone(weightedProgress)}`} style={{ width: `${weightedProgress}%` }} />
                    </div>
                    <span className={`font-bold text-sm ${weightedProgress >= 80 ? 'text-emerald-400' : weightedProgress >= 50 ? 'text-amber-400' : 'text-rose-400'}`}>
                      {weightedProgress}%
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Shell>
  );
}