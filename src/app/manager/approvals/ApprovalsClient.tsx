// src/app/manager/approvals/ApprovalsClient.tsx
'use client';
import { useState } from 'react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { totalWeightage } from '@/lib/scoring';
import { Check, RotateCcw, Inbox } from 'lucide-react';

export default function ApprovalsClient({ initial }: { initial: any[] }) {
  const router = useRouter();
  if (initial.length === 0) {
    return (
      <div className="card p-8 text-center">
        <Inbox size={32} className="mx-auto mb-3 text-fg-dim" />
        <div className="text-sm text-fg-muted">No pending approvals.</div>
      </div>
    );
  }
  return (
    <div className="space-y-6">
      {initial.map(s => <SheetCard key={s.id} sheet={s} onAction={() => router.refresh()} />)}
    </div>
  );
}

function SheetCard({ sheet, onAction }: { sheet: any; onAction: () => void }) {
  const [goals, setGoals] = useState<any[]>(sheet.goals);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const total = totalWeightage(goals);

  async function approve() {
    if (total !== 100) { toast.error('Total weightage must be 100% before approval'); return; }
    setBusy(true);
    const res = await fetch('/api/manager/approve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sheetId: sheet.id, goals: goals.map(g => ({ id: g.id, target: Number(g.target), weightage: Number(g.weightage) })) })
    });
    setBusy(false);
    if (!res.ok) { toast.error('Approval failed'); return; }
    toast.success('Goals approved and locked');
    onAction();
  }

  async function returnSheet() {
    if (!reason.trim()) { toast.error('Provide a reason for rework'); return; }
    setBusy(true);
    const res = await fetch('/api/manager/return', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sheetId: sheet.id, reason })
    });
    setBusy(false);
    if (!res.ok) { toast.error('Return failed'); return; }
    toast.success('Returned for rework');
    onAction();
  }

  return (
    <div className="card p-6 animate-fade-in">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <div>
          <div className="font-semibold text-fg">{sheet.employee.name}</div>
          <div className="text-xs text-fg-muted">
            {sheet.employee.department} · Submitted {sheet.submittedAt ? new Date(sheet.submittedAt).toLocaleString() : '—'}
          </div>
        </div>
        <div className="text-sm">
          Total weight:{' '}
          <strong className={total === 100 ? 'text-emerald-400' : 'text-amber-400'}>{total}%</strong>
        </div>
      </div>

      <div className="overflow-x-auto mb-4">
        <table className="table-clean">
          <thead>
            <tr>
              <th>Goal</th>
              <th>Thrust</th>
              <th>UoM</th>
              <th>Target</th>
              <th>Weight %</th>
            </tr>
          </thead>
          <tbody>
            {goals.map((g, i) => (
              <tr key={g.id}>
                <td className="font-medium text-fg">{g.title}</td>
                <td className="text-fg-muted text-xs">{g.thrustArea}</td>
                <td className="text-xs text-fg-secondary">{g.uomType} · {g.direction}</td>
                <td>
                  <input
                    className="input w-28"
                    value={g.target}
                    onChange={e => setGoals(gs => gs.map((x, idx) => idx === i ? { ...x, target: e.target.value } : x))}
                  />
                </td>
                <td>
                  <input
                    className="input w-24"
                    type="number"
                    value={g.weightage}
                    onChange={e => setGoals(gs => gs.map((x, idx) => idx === i ? { ...x, weightage: e.target.value } : x))}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <input
          className="input flex-1 min-w-[200px]"
          placeholder="Reason for return (required if returning)"
          value={reason}
          onChange={e => setReason(e.target.value)}
        />
        <button className="btn btn-danger" onClick={returnSheet} disabled={busy}>
          <RotateCcw size={14} /> Return for rework
        </button>
        <button className="btn btn-success" onClick={approve} disabled={busy || total !== 100}>
          <Check size={14} /> Approve &amp; lock
        </button>
      </div>
    </div>
  );
}