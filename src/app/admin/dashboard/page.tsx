// src/app/admin/dashboard/page.tsx
import Shell from '@/components/Shell';
import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import { statusColor } from '@/lib/utils';
import { Users, FileText, Clock, CheckCircle2, RotateCcw, AlertTriangle, Download } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminDashboard() {
  const [totalEmployees, totalSheets, submitted, approved, locked, returnedCount, recentSheets, escalations] = await Promise.all([
    prisma.user.count({ where: { role: 'EMPLOYEE' } }),
    prisma.goalSheet.count(),
    prisma.goalSheet.count({ where: { status: 'SUBMITTED' } }),
    prisma.goalSheet.count({ where: { status: 'APPROVED' } }),
    prisma.goalSheet.count({ where: { status: 'LOCKED' } }),
    prisma.goalSheet.count({ where: { status: 'RETURNED' } }),
    prisma.goalSheet.findMany({ take: 8, orderBy: { updatedAt: 'desc' }, include: { employee: true, manager: true } }),
    prisma.escalationLog.count({ where: { status: { in: ['OPEN', 'ESCALATED'] } } })
  ]);
  const cycle = await prisma.cycle.findFirst({ where: { isActive: true } });

  return (
    <Shell allow={['ADMIN']}>
      <h1 className="text-2xl font-bold mb-1 text-fg">Admin Dashboard</h1>
      <p className="text-sm text-fg-muted mb-6">
        Active cycle: <strong className="text-fg-secondary">{cycle?.name ?? '—'}</strong> · Phase: <strong className="text-fg-secondary">{cycle?.phase ?? '—'}</strong>
      </p>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Stat icon={<Users size={16} />}        label="Employees"          value={String(totalEmployees)} />
        <Stat icon={<FileText size={16} />}     label="Total Goal Sheets"  value={String(totalSheets)} />
        <Stat icon={<Clock size={16} />}        label="Pending Approvals"  value={String(submitted)} accent={submitted > 0 ? 'badge-warn' : undefined} />
        <Stat icon={<CheckCircle2 size={16} />} label="Approved + Locked"  value={String(approved + locked)} accent="badge-success" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <Stat icon={<RotateCcw size={16} />}      label="Returned for rework" value={String(returnedCount)} />
        <Stat icon={<AlertTriangle size={16} />}  label="Open escalations"    value={String(escalations)} accent={escalations > 0 ? 'badge-danger' : undefined} />
        <Link href="/admin/reports" className="stat-tile flex items-center justify-between card-interactive">
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-fg-muted">
              <Download size={16} className="text-fg-secondary" />
              Exports
            </div>
            <div className="text-lg font-bold mt-2 text-fg">Download CSV →</div>
          </div>
        </Link>
      </div>

      <div className="card p-6">
        <h2 className="font-semibold mb-3 text-fg">Recent activity</h2>
        <div className="overflow-x-auto">
          <table className="table-clean">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Manager</th>
                <th>Status</th>
                <th>Updated</th>
              </tr>
            </thead>
            <tbody>
              {recentSheets.map(s => (
                <tr key={s.id}>
                  <td className="font-medium text-fg">{s.employee.name}</td>
                  <td className="text-fg-secondary">{s.manager.name}</td>
                  <td><span className={`badge ${statusColor(s.status)}`}>{s.status}</span></td>
                  <td className="text-xs text-fg-muted">{new Date(s.updatedAt).toLocaleString()}</td>
                </tr>
              ))}
              {recentSheets.length === 0 && (
                <tr><td colSpan={4} className="text-center py-6 text-fg-muted">No activity yet.</td></tr>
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