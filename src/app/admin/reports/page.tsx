// src/app/admin/reports/page.tsx
import Shell from '@/components/Shell';
import { prisma } from '@/lib/prisma';
import { Download, FileSpreadsheet } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminReports() {
  const [cycles, depts, sheetSummary] = await Promise.all([
    prisma.cycle.findMany({ orderBy: { createdAt: 'desc' } }),
    prisma.user.findMany({
      where: { role: 'EMPLOYEE' },
      select: { department: true },
      distinct: ['department']
    }),
    prisma.goalSheet.groupBy({
      by: ['status'],
      _count: { _all: true }
    })
  ]);

  const activeCycle = cycles.find(c => c.isActive) ?? cycles[0];

  return (
    <Shell allow={['ADMIN']}>
      <h1 className="text-2xl font-bold mb-1 text-fg">Reports &amp; Exports</h1>
      <p className="text-sm text-fg-muted mb-6">
        Audit-ready CSV exports for HR, finance, and leadership consumption. All exports respect the active cycle by default and capture immutable post-lock data.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <ReportCard
          title="Achievement Register"
          description="Per-goal achievement records: thrust area, UoM, target, actual, weighted progress, quarter. Used for appraisal calibration."
          downloads={[
            { label: 'All quarters (current cycle)', href: `/api/admin/reports/csv?type=achievements&cycleId=${activeCycle?.id ?? ''}` },
            { label: 'Q1 only', href: `/api/admin/reports/csv?type=achievements&cycleId=${activeCycle?.id ?? ''}&quarter=Q1` },
            { label: 'Q2 only', href: `/api/admin/reports/csv?type=achievements&cycleId=${activeCycle?.id ?? ''}&quarter=Q2` }
          ]}
        />

        <ReportCard
          title="Goal Sheet Status"
          description="One row per employee × cycle: status, submission date, approval date, total weightage, manager. Useful for HR to chase pending sheets."
          downloads={[
            { label: 'Current cycle', href: `/api/admin/reports/csv?type=goalsheets&cycleId=${activeCycle?.id ?? ''}` },
            { label: 'All cycles',    href: `/api/admin/reports/csv?type=goalsheets` }
          ]}
        />

        <ReportCard
          title="Department Roll-up"
          description="Aggregated departmental progress (weighted avg across employees, count of goals, count of escalations, completion rate)."
          downloads={[
            { label: 'Current cycle', href: `/api/admin/reports/csv?type=department&cycleId=${activeCycle?.id ?? ''}` }
          ]}
        />

        <ReportCard
          title="Audit Trail Export"
          description="Full audit log — every action, actor, before/after value. Required for SOX-style change-management evidence."
          downloads={[
            { label: 'Full audit trail (last 1000)', href: `/api/admin/reports/csv?type=audit` }
          ]}
        />

        <ReportCard
          title="Escalation Log"
          description="All escalation entries with rule, escalated-to, status, age."
          downloads={[
            { label: 'All escalations', href: `/api/admin/reports/csv?type=escalations` },
            { label: 'Open only',       href: `/api/admin/reports/csv?type=escalations&status=OPEN` }
          ]}
        />

        <ReportCard
          title="Shared KPI Coverage"
          description="Departmental shared KPIs and which employees they have been pushed to. Used to verify uniform thrust-area cascade."
          downloads={[
            { label: 'Current shared KPIs', href: `/api/admin/reports/csv?type=shared` }
          ]}
        />
      </div>

      <div className="card p-5">
        <h2 className="font-semibold mb-3 text-fg">Snapshot</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
          <div>
            <div className="text-xs uppercase text-fg-muted tracking-wider">Active cycle</div>
            <div className="font-medium text-fg mt-1">{activeCycle?.name ?? '—'}</div>
          </div>
          <div>
            <div className="text-xs uppercase text-fg-muted tracking-wider">Phase</div>
            <div className="font-medium text-fg mt-1">{activeCycle?.phase ?? '—'}</div>
          </div>
          <div>
            <div className="text-xs uppercase text-fg-muted tracking-wider">Departments</div>
            <div className="font-medium text-fg mt-1">{depts.length}</div>
          </div>
          <div>
            <div className="text-xs uppercase text-fg-muted tracking-wider">Status breakdown</div>
            <div className="text-xs mt-1 text-fg-secondary">
              {sheetSummary.map(s => (
                <span key={s.status} className="mr-2">
                  {s.status}: <strong className="text-fg">{s._count._all}</strong>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Shell>
  );
}

function ReportCard({
  title,
  description,
  downloads
}: {
  title: string;
  description: string;
  downloads: { label: string; href: string }[];
}) {
  return (
    <div className="card p-5 card-interactive">
      <h3 className="font-semibold mb-1 text-fg flex items-center gap-2">
        <FileSpreadsheet size={15} className="text-brand-400" />
        {title}
      </h3>
      <p className="text-xs text-fg-muted mb-3">{description}</p>
      <div className="flex flex-wrap gap-2">
        {downloads.map(d => (
          <a
            key={d.href}
            href={d.href}
            download
            className="btn btn-secondary text-xs"
          >
            <Download size={12} /> {d.label}
          </a>
        ))}
      </div>
    </div>
  );
}