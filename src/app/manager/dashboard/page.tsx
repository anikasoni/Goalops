// src/app/manager/dashboard/page.tsx
import Shell from '@/components/Shell';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { statusColor } from '@/lib/utils';
import Link from 'next/link';
import { Users, FileCheck2, CheckCircle2, ClipboardCheck, ArrowUpRight } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function ManagerDashboard() {
  const session = (await getSession())!;
  const teamSheets = await prisma.goalSheet.findMany({
    where: { managerId: session.id },
    include: { employee: true, goals: true, checkIns: true }
  });
  const pendingApprovals = teamSheets.filter(s => s.status === 'SUBMITTED').length;
  const approvedCount = teamSheets.filter(s => s.status === 'APPROVED' || s.status === 'LOCKED').length;
  const totalEmployees = await prisma.user.count({ where: { managerId: session.id } });
  const cycle = await prisma.cycle.findFirst({ where: { isActive: true } });
  const currentQ = cycle?.phase ?? '';
  const isQuarterPhase = ['Q1', 'Q2', 'Q3', 'Q4'].includes(currentQ);
  const checkinsCompleted = isQuarterPhase
    ? teamSheets.filter(s => s.checkIns.some(c => c.quarter === currentQ)).length
    : 0;

  return (
    <Shell allow={['MANAGER']}>
      <h1 className="text-2xl font-bold mb-1 text-fg">Manager Dashboard</h1>
      <p className="text-sm text-fg-muted mb-6">
        Hi {session.name.split(' ')[0]} · {totalEmployees} direct reports · Cycle phase: <strong className="text-fg-secondary">{cycle?.phase ?? '—'}</strong>
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Stat icon={<Users size={16} />}          label="Direct Reports"    value={String(totalEmployees)} />
        <Stat icon={<FileCheck2 size={16} />}     label="Pending Approvals" value={String(pendingApprovals)} accent={pendingApprovals > 0 ? 'badge-warn' : undefined} />
        <Stat icon={<CheckCircle2 size={16} />}   label="Approved Sheets"   value={String(approvedCount)} />
        <Stat icon={<ClipboardCheck size={16} />} label={isQuarterPhase ? `${currentQ} Check-ins Done` : 'Check-ins Done'} value={isQuarterPhase ? `${checkinsCompleted} / ${approvedCount}` : '—'} />
      </div>

      <div className="card p-6">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
          <h2 className="font-semibold text-fg">Team status</h2>
          <Link href="/manager/approvals" className="btn btn-primary text-sm">
            View pending approvals <ArrowUpRight size={14} />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="table-clean">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Department</th>
                <th>Status</th>
                <th>Goals</th>
                <th>{isQuarterPhase ? `${currentQ} Check-in` : 'Check-in'}</th>
              </tr>
            </thead>
            <tbody>
              {teamSheets.map(s => (
                <tr key={s.id}>
                  <td className="font-medium text-fg">{s.employee.name}</td>
                  <td className="text-fg-secondary">{s.employee.department}</td>
                  <td><span className={`badge ${statusColor(s.status)}`}>{s.status}</span></td>
                  <td className="text-fg-secondary">{s.goals.length}</td>
                  <td>
                    {isQuarterPhase
                      ? (s.checkIns.some(c => c.quarter === currentQ) ? '✅ Done' : '⏳ Pending')
                      : <span className="text-fg-muted">—</span>}
                  </td>
                </tr>
              ))}
              {teamSheets.length === 0 && (
                <tr><td colSpan={5} className="text-fg-muted text-center py-6">No team data yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </Shell>
  );
}

function Stat({ icon, label, value, accent }: { icon?: React.ReactNode; label: string; value: string; accent?: string }) {
  return (
    <div className="stat-tile">
      <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-fg-muted">
        {icon && <span className="text-fg-secondary">{icon}</span>}
        {label}
      </div>
      <div className="mt-2">
        {accent ? <span className={`badge ${accent} text-sm`}>{value}</span> : <div className="text-2xl font-bold text-fg">{value}</div>}
      </div>
    </div>
  );
}