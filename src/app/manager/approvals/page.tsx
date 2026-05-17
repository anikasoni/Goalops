// src/app/manager/approvals/page.tsx
import Shell from '@/components/Shell';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import ApprovalsClient from './ApprovalsClient';

export const dynamic = 'force-dynamic';

export default async function ManagerApprovals() {
  const session = (await getSession())!;
  const sheets = await prisma.goalSheet.findMany({
    where: { managerId: session.id, status: 'SUBMITTED' },
    include: { employee: true, goals: { orderBy: { createdAt: 'asc' } } }
  });
  return (
    <Shell allow={['MANAGER']}>
      <h1 className="text-2xl font-bold mb-1 text-fg">Pending Approvals</h1>
      <p className="text-sm text-fg-muted mb-6">
        Review submitted goal sheets, edit targets/weightages inline, then approve or return for rework.
      </p>
      <ApprovalsClient initial={sheets as any} />
    </Shell>
  );
}