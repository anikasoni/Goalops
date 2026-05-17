// src/app/admin/escalations/EscalationsClient.tsx
'use client';
import { useState } from 'react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { statusColor } from '@/lib/utils';
import { Search, Save, ShieldAlert } from 'lucide-react';

export default function EscalationsClient({ rules, logs }: { rules: any[]; logs: any[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<Record<string, number>>(
    Object.fromEntries(rules.map(r => [r.id, r.thresholdDays]))
  );

  async function runScan() {
    setBusy(true);
    const res = await fetch('/api/admin/escalations/scan', { method: 'POST' });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) { toast.error('Scan failed'); return; }
    toast.success(`Scan complete: ${data.created ?? 0} issues logged`);
    router.refresh();
  }

  async function saveRule(id: string) {
    setBusy(true);
    const res = await fetch('app/api/admin/escalations/rule', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, thresholdDays: editing[id] })
    });
    setBusy(false);
    if (!res.ok) { toast.error('Update failed'); return; }
    toast.success('Rule updated');
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
          <h2 className="font-semibold text-fg flex items-center gap-2">
            <ShieldAlert size={16} className="text-brand-400" /> Escalation rules
          </h2>
          <button onClick={runScan} className="btn btn-primary" disabled={busy}>
            <Search size={14} /> {busy ? 'Scanning…' : 'Run Escalation Scan'}
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="table-clean">
            <thead>
              <tr>
                <th>Rule</th>
                <th>Threshold (days)</th>
                <th>1st escalation</th>
                <th>2nd escalation</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rules.map(r => (
                <tr key={r.id}>
                  <td>
                    <div className="font-medium text-fg">{r.ruleType}</div>
                    <div className="text-xs text-fg-muted">{r.description}</div>
                  </td>
                  <td>
                    <input
                      className="input w-20"
                      type="number"
                      value={editing[r.id]}
                      onChange={e => setEditing(s => ({ ...s, [r.id]: Number(e.target.value) }))}
                    />
                  </td>
                  <td className="text-xs text-fg-secondary">{r.firstEscalationRole}</td>
                  <td className="text-xs text-fg-secondary">{r.secondEscalationRole}</td>
                  <td>
                    <button className="btn btn-secondary text-xs" onClick={() => saveRule(r.id)}>
                      <Save size={12} /> Save
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card p-6">
        <h2 className="font-semibold mb-3 text-fg">Escalation log</h2>
        {logs.length === 0 ? (
          <p className="text-sm text-fg-muted">No escalations recorded. Run a scan to detect breaches.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-clean">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Employee</th>
                  <th>Issue</th>
                  <th>Escalated to</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {logs.map(l => (
                  <tr key={l.id}>
                    <td className="text-xs text-fg-muted whitespace-nowrap">{new Date(l.createdAt).toLocaleString()}</td>
                    <td className="text-fg">{l.employeeName}</td>
                    <td className="text-xs text-fg-secondary max-w-[360px]">{l.issue}</td>
                    <td className="text-xs text-fg-secondary">{l.escalatedTo}</td>
                    <td><span className={`badge ${statusColor(l.status)}`}>{l.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}