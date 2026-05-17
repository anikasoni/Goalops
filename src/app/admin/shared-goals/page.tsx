// src/app/admin/shared-goals/page.tsx
import Shell from '@/components/Shell';
import { prisma } from '@/lib/prisma';
import SharedGoalsClient from './SharedGoalsClient';

export const dynamic = 'force-dynamic';

export default async function AdminSharedGoals() {
  const sharedGoals = await prisma.sharedGoal.findMany({
    include: { goals: { include: { goalSheet: { include: { employee: true } } } } },
    orderBy: { createdAt: 'desc' }
  });
  const employees = await prisma.user.findMany({
    where: { role: 'EMPLOYEE' },
    select: { id: true, name: true, department: true }
  });
  return (
    <Shell allow={['ADMIN']}>
      <h1 className="text-2xl font-bold mb-1 text-fg">Shared Departmental KPIs</h1>
      <p className="text-sm text-fg-muted mb-6">
        Push a single KPI to multiple employees. Title and target are read-only for recipients; achievement updates by the primary owner sync to all linked copies.
      </p>
      <SharedGoalsClient existing={sharedGoals as any} employees={employees as any} />
    </Shell>
  );
}