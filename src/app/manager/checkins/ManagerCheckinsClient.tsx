// src/app/manager/checkins/ManagerCheckinsClient.tsx
'use client';
import { useState } from 'react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Save } from 'lucide-react';

export default function ManagerCheckinsClient({ sheets, quarter }: { sheets: any[]; quarter: string }) {
  const router = useRouter();
  const [comments, setComments] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);

  async function submit(sheetId: string) {
    const comment = comments[sheetId];
    if (!comment?.trim()) { toast.error('Comment required'); return; }
    setBusy(sheetId);
    const res = await fetch('/api/manager/checkin', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sheetId, quarter, comment })
    });
    setBusy(null);
    if (!res.ok) { toast.error('Failed'); return; }
    toast.success('Check-in saved');
    router.refresh();
  }

  if (sheets.length === 0) {
    return <div className="card p-6 text-sm text-fg-muted">No approved goal sheets to check in on yet.</div>;
  }

  return (
    <div className="space-y-4">
      {sheets.map(s => {
        const existing = s.checkIns.find((c: any) => c.quarter === quarter);
        return (
          <div key={s.id} className="card p-5 animate-fade-in">
            <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
              <div>
                <div className="font-semibold text-fg">{s.employee.name}</div>
                <div className="text-xs text-fg-muted">{s.employee.department}</div>
              </div>
              {existing && (
                <span className="badge badge-success inline-flex items-center gap-1">
                  <CheckCircle2 size={11} /> {quarter} Done
                </span>
              )}
            </div>
            <div className="overflow-x-auto mb-4">
              <table className="table-clean text-xs">
                <thead>
                  <tr>
                    <th>Goal</th>
                    <th className="text-right">Target</th>
                    <th className="text-right">Actual ({quarter})</th>
                    <th className="text-right">Score</th>
                    <th className="text-right">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {s.goals.map((g: any) => {
                    const a = g.achievements.find((x: any) => x.quarter === quarter);
                    return (
                      <tr key={g.id}>
                        <td className="text-fg">{g.title}</td>
                        <td className="text-right text-fg-secondary">{g.target}</td>
                        <td className="text-right text-fg-secondary">{a?.actual ?? '—'}</td>
                        <td className="text-right font-medium text-fg">{a ? `${a.progressScore}%` : '—'}</td>
                        <td className="text-right text-fg-secondary">{a?.status ?? '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {existing ? (
              <div className="text-sm p-3 rounded-lg" style={{ background: 'var(--bg-input)' }}>
                <strong className="text-fg-secondary">Your {quarter} comment:</strong> <span className="text-fg">{existing.comment}</span>
              </div>
            ) : (
              <div className="flex gap-2 flex-wrap">
                <input
                  className="input flex-1 min-w-[200px]"
                  placeholder="Structured check-in comment (planned vs actual, blockers, next steps)"
                  value={comments[s.id] ?? ''}
                  onChange={e => setComments(c => ({ ...c, [s.id]: e.target.value }))}
                />
                <button className="btn btn-primary" onClick={() => submit(s.id)} disabled={busy === s.id}>
                  <Save size={14} /> Save {quarter} check-in
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}