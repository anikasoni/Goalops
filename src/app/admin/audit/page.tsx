// src/app/admin/audit/page.tsx
import Shell from '@/components/Shell';
import { prisma } from '@/lib/prisma';
import { Filter, X } from 'lucide-react';

export const dynamic = 'force-dynamic';

const ACTION_TONE: Record<string, string> = {
  LOGIN: 'badge-slate',
  SUBMIT_GOAL_SHEET: 'badge-info',
  APPROVE_GOAL_SHEET: 'badge-success',
  RETURN_GOAL_SHEET: 'badge-warn',
  INLINE_EDIT_GOAL: 'badge-info',
  EDIT_WEIGHTAGE: 'badge-info',
  CREATE_SHARED_GOAL: 'badge-info',
  ACTIVATE_CYCLE: 'badge-info',
  UPDATE_CYCLE_PHASE: 'badge-info',
  UPDATE_ESCALATION_RULE: 'badge-warn',
  RUN_ESCALATION_SCAN: 'badge-warn',
  COMPLETE_CHECKIN: 'badge-success',
  EXPORT_CSV: 'badge-slate',
  UPDATE_ACHIEVEMENT: 'badge-info',
  SAVE_DRAFT: 'badge-slate'
};

function tone(action: string) {
  return ACTION_TONE[action] ?? 'badge-slate';
}

function fmt(v: string | null | undefined) {
  if (!v) return '—';
  try {
    const parsed = JSON.parse(v);
    return JSON.stringify(parsed, null, 0);
  } catch {
    return v;
  }
}

export default async function AdminAudit({
  searchParams
}: {
  searchParams: Promise<{ action?: string; entity?: string; q?: string }>;
}) {
  const sp = await searchParams;
  const where: any = {};
  if (sp.action) where.action = sp.action;
  if (sp.entity) where.entityType = sp.entity;
  if (sp.q) {
    where.OR = [
      { reason: { contains: sp.q, mode: 'insensitive' } },
      { newValue: { contains: sp.q, mode: 'insensitive' } },
      { oldValue: { contains: sp.q, mode: 'insensitive' } },
      { entityId: { contains: sp.q, mode: 'insensitive' } }
    ];
  }

  const [entries, distinctActions, distinctEntities] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 250,
      include: { actor: { select: { name: true, email: true, role: true } } }
    }),
    prisma.auditLog.findMany({ distinct: ['action'], select: { action: true }, orderBy: { action: 'asc' } }),
    prisma.auditLog.findMany({ distinct: ['entityType'], select: { entityType: true }, orderBy: { entityType: 'asc' } })
  ]);

  return (
    <Shell allow={['ADMIN']}>
      <div className="flex items-center justify-between mb-1 flex-wrap gap-2">
        <h1 className="text-2xl font-bold text-fg">Audit Trail</h1>
        <span className="text-xs text-fg-muted">Showing latest {entries.length} of all events</span>
      </div>
      <p className="text-sm text-fg-muted mb-6">
        Immutable record of every state change (BRD §6.2). Every edit, approval, escalation, and rule change is captured here with actor, before/after values, and reason.
      </p>

      <form className="card p-4 mb-4 flex flex-wrap gap-3 items-end">
        <div>
          <label className="label">Action</label>
          <select name="action" defaultValue={sp.action ?? ''} className="input">
            <option value="">All actions</option>
            {distinctActions.map(a => (
              <option key={a.action} value={a.action}>{a.action}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Entity</label>
          <select name="entity" defaultValue={sp.entity ?? ''} className="input">
            <option value="">All entities</option>
            {distinctEntities.map(e => (
              <option key={e.entityType} value={e.entityType}>{e.entityType}</option>
            ))}
          </select>
        </div>
        <div className="flex-1 min-w-[200px]">
          <label className="label">Search reason / value / entity id</label>
          <input name="q" defaultValue={sp.q ?? ''} className="input w-full" placeholder="e.g. weightage, RETURNED, sheet id…" />
        </div>
        <button className="btn btn-primary" type="submit">
          <Filter size={14} /> Apply filters
        </button>
        <a href="/admin/audit" className="btn btn-secondary text-sm">
          <X size={14} /> Clear
        </a>
      </form>

      <div className="card overflow-hidden">
        {entries.length === 0 ? (
          <div className="p-6 text-sm text-fg-muted">No audit entries match these filters.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-clean">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Actor</th>
                  <th>Action</th>
                  <th>Entity</th>
                  <th>Before → After</th>
                  <th>Reason</th>
                </tr>
              </thead>
              <tbody>
                {entries.map(e => (
                  <tr key={e.id}>
                    <td className="text-xs whitespace-nowrap text-fg-muted">{new Date(e.createdAt).toLocaleString()}</td>
                    <td>
                      <div className="font-medium text-fg">{e.actor?.name ?? '—'}</div>
                      <div className="text-[11px] text-fg-muted">{e.actor?.role ?? ''}</div>
                    </td>
                    <td><span className={`badge ${tone(e.action)}`}>{e.action}</span></td>
                    <td className="text-xs">
                      <div className="text-fg-secondary">{e.entityType}</div>
                      <div className="text-fg-dim font-mono text-[10px] break-all">{e.entityId}</div>
                    </td>
                    <td className="text-xs max-w-[300px]">
                      {e.oldValue || e.newValue ? (
                        <div className="space-y-1">
                          {e.oldValue && (
                            <div className="line-clamp-2">
                              <span className="text-rose-400">−</span>{' '}
                              <span className="font-mono text-fg-secondary">{fmt(e.oldValue)}</span>
                            </div>
                          )}
                          {e.newValue && (
                            <div className="line-clamp-2">
                              <span className="text-emerald-400">+</span>{' '}
                              <span className="font-mono text-fg-secondary">{fmt(e.newValue)}</span>
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-fg-dim">—</span>
                      )}
                    </td>
                    <td className="text-xs max-w-[240px]">
                      <div className="line-clamp-3 text-fg-secondary">{e.reason ?? '—'}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Shell>
  );
}