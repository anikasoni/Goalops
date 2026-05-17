// src/app/manager/checkins/page.tsx
import Shell from '@/components/Shell';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import ManagerCheckinsClient from './ManagerCheckinsClient';

export const dynamic = 'force-dynamic';

export default async function ManagerCheckins() {
  const session = (await getSession())!;
  const cycle = await prisma.cycle.findFirst({ where: { isActive: true } });
  const sheets = await prisma.goalSheet.findMany({
    where: { managerId: session.id, status: { in: ['APPROVED', 'LOCKED'] } },
    include: { employee: true, goals: { include: { achievements: true } }, checkIns: true }
  });

  const quarter = (cycle?.phase ?? '') as string;
  const isQuarterPhase = ['Q1', 'Q2', 'Q3', 'Q4'].includes(quarter);

  return (
    <Shell allow={['MANAGER']}>
      <h1 className="text-2xl font-bold mb-1 text-fg">Quarterly Check-ins</h1>
      <p className="text-sm text-fg-muted mb-6">
        Active phase: <strong className="text-fg-secondary">{cycle?.phase ?? '—'}</strong>. Review planned vs actual and add a structured check-in comment.
      </p>
      {!isQuarterPhase ? (
        <div className="card p-6 text-sm text-fg-muted">
          Check-ins are recorded during quarterly phases (Q1–Q4). The cycle is currently in <strong>{cycle?.phase}</strong> phase.
        </div>
      ) : (
        <ManagerCheckinsClient sheets={sheets as any} quarter={quarter} />
      )}
    </Shell>
  );
}