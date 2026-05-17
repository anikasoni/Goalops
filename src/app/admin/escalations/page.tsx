// src/app/admin/escalations/page.tsx
import Shell from '@/components/Shell';
import { prisma } from '@/lib/prisma';
import EscalationsClient from './EscalationsClient';

export const dynamic = 'force-dynamic';

export default async function AdminEscalations() {
  const [rules, logs] = await Promise.all([
    prisma.escalationRule.findMany({ orderBy: { createdAt: 'asc' } }),
    prisma.escalationLog.findMany({ orderBy: { createdAt: 'desc' }, take: 50, include: { rule: true } })
  ]);
  return (
    <Shell allow={['ADMIN']}>
      <h1 className="text-2xl font-bold mb-1 text-fg">Escalation Engine</h1>
      <p className="text-sm text-fg-muted mb-6">
        Rule-based escalation per BRD section 5.3. Configure thresholds and run a scan to detect breaches across all goal sheets.
      </p>
      <EscalationsClient rules={rules as any} logs={logs as any} />
    </Shell>
  );
}