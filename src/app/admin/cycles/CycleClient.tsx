// src/app/admin/cycles/CycleClient.tsx
'use client';
import { useState } from 'react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { Calendar, Zap } from 'lucide-react';

export default function CycleClient({ initial }: { initial: any[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);

  async function setActive(id: string) {
    setBusy(id);
    const res = await fetch('/api/admin/cycles/activate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id })
    });
    setBusy(null);
    if (!res.ok) { toast.error('Failed'); return; }
    toast.success('Cycle activated');
    router.refresh();
  }
  async function setPhase(id: string, phase: string) {
    setBusy(id);
    const res = await fetch('/api/admin/cycles/phase', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, phase })
    });
    setBusy(null);
    if (!res.ok) { toast.error('Failed'); return; }
    toast.success(`Phase set to ${phase}`);
    router.refresh();
  }

  return (
    <div className="space-y-3">
      {initial.length === 0 && (
        <div className="card p-6 text-sm text-fg-muted">No cycles configured.</div>
      )}
      {initial.map(c => (
        <div key={c.id} className="card p-4 flex items-center justify-between flex-wrap gap-3 card-interactive">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl grid place-items-center logo-mark shrink-0">
              <Calendar size={16} />
            </div>
            <div className="min-w-0">
              <div className="font-medium text-fg truncate">{c.name}</div>
              <div className="text-xs text-fg-muted">
                {new Date(c.opensAt).toLocaleDateString()} → {new Date(c.closesAt).toLocaleDateString()}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <select className="input w-44" value={c.phase} onChange={e => setPhase(c.id, e.target.value)}>
              <option value="GOAL_SETTING">Phase 1 — Goal Setting</option>
              <option value="Q1">Q1 (July)</option>
              <option value="Q2">Q2 (October)</option>
              <option value="Q3">Q3 (January)</option>
              <option value="Q4">Q4 (Mar/Apr)</option>
            </select>
            {c.isActive ? (
              <span className="badge badge-success inline-flex items-center gap-1">
                <Zap size={11} /> Active
              </span>
            ) : (
              <button onClick={() => setActive(c.id)} disabled={busy === c.id} className="btn btn-secondary text-xs">
                Set active
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}