// src/app/employee/checkins/page.tsx
import Shell from '@/components/Shell';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import CheckinForm from './CheckinForm';

export const dynamic = 'force-dynamic';

export default async function EmployeeCheckins() {
  const session = (await getSession())!;
  const cycle = await prisma.cycle.findFirst({ where: { isActive: true } });
  const sheet = await prisma.goalSheet.findFirst({
    where: { employeeId: session.id, cycleId: cycle?.id },
    include: { goals: { include: { achievements: true } } }
  });

  // Bug fix: original used `!sheet || sheet.status !== 'LOCKED' && sheet.status !== 'APPROVED'`
  // which is fragile due to && binding tighter than ||. Make it explicit.
  const canCheckin = !!sheet && (sheet.status === 'LOCKED' || sheet.status === 'APPROVED');

  return (
    <Shell allow={['EMPLOYEE']}>
      <h1 className="text-2xl font-bold mb-1 text-fg">Quarterly Check-ins</h1>
      <p className="text-sm text-fg-muted mb-6">
        Active phase: <strong className="text-fg-secondary">{cycle?.phase ?? '—'}</strong>. Enter actual achievement for each goal.
      </p>
      {!canCheckin ? (
        <div className="card p-6 text-sm text-fg-secondary">
          Your goal sheet must be approved before you can enter quarterly check-ins.
        </div>
      ) : (
        <CheckinForm sheet={sheet as any} activeQuarter={(cycle!.phase as 'Q1' | 'Q2' | 'Q3' | 'Q4')} />
      )}
    </Shell>
  );
}