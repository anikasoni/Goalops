// src/app/employee/goals/page.tsx
import Shell from '@/components/Shell';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import GoalsEditor from './GoalsEditor';

export const dynamic = 'force-dynamic';

export default async function EmployeeGoals() {
  const session = (await getSession())!;
  const cycle = await prisma.cycle.findFirst({ where: { isActive: true } });
  let sheet = await prisma.goalSheet.findFirst({
    where: { employeeId: session.id, cycleId: cycle?.id },
    include: { goals: { orderBy: { createdAt: 'asc' } } }
  });
  if (!sheet && cycle) {
    sheet = await prisma.goalSheet.create({
      data: { employeeId: session.id, managerId: session.managerId!, cycleId: cycle.id, status: 'DRAFT' },
      include: { goals: true }
    });
  }
  return (
    <Shell allow={['EMPLOYEE']}>
      <h1 className="text-2xl font-bold mb-1 text-fg">My Goal Sheet</h1>
      <p className="text-sm text-fg-muted mb-6">
        BRD rules: total weightage must equal 100%, minimum 10% per goal, maximum 8 goals.
      </p>
      {sheet ? <GoalsEditor sheet={sheet as any} /> : (
        <div className="card p-6 text-sm text-fg-muted">No active cycle. Please contact your admin.</div>
      )}
    </Shell>
  );
}