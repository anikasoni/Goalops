// src/app/admin/cycles/page.tsx
import Shell from '@/components/Shell';
import { prisma } from '@/lib/prisma';
import CycleClient from './CycleClient';

export const dynamic = 'force-dynamic';

export default async function AdminCycles() {
  const cycles = await prisma.cycle.findMany({ orderBy: { opensAt: 'desc' } });
  return (
    <Shell allow={['ADMIN']}>
      <h1 className="text-2xl font-bold mb-1 text-fg">Cycle Management</h1>
      <p className="text-sm text-fg-muted mb-6">
        Configure annual cycles with BRD quarterly windows: Phase 1 May · Q1 July · Q2 October · Q3 January · Q4 March/April.
      </p>
      <CycleClient initial={cycles as any} />
    </Shell>
  );
}