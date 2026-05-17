// src/app/employee/checkins/CheckinForm.tsx
'use client';
import { useState } from 'react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { computeProgressScore } from '@/lib/scoring';
import { progressTone } from '@/lib/utils';
import { Save } from 'lucide-react';

const QUARTERS = ['Q1', 'Q2', 'Q3', 'Q4'] as const;
type Q = typeof QUARTERS[number];

export default function CheckinForm({ sheet, activeQuarter }: { sheet: any; activeQuarter: Q }) {
  const router = useRouter();
  const [quarter, setQuarter] = useState<Q>(activeQuarter);
  const [updates, setUpdates] = useState<Record<string, { actual: number; status: string }>>(() => {
    const init: Record<string, { actual: number; status: string }> = {};
    for (const g of sheet.goals) {
      const a = g.achievements.find((x: any) => x.quarter === quarter);
      init[g.id] = { actual: Number(a?.actual ?? 0), status: a?.status ?? 'NOT_STARTED' };
    }
    return init;
  });
  const [saving, setSaving] = useState(false);

  function onQuarterChange(q: Q) {
    setQuarter(q);
    const init: Record<string, { actual: number; status: string }> = {};
    for (const g of sheet.goals) {
      const a = g.achievements.find((x: any) => x.quarter === q);
      init[g.id] = { actual: Number(a?.actual ?? 0), status: a?.status ?? 'NOT_STARTED' };
    }
    setUpdates(init);
  }

  async function save() {
    setSaving(true);
    const payload = sheet.goals.map((g: any) => ({
      goalId: g.id,
      quarter,
      actual: updates[g.id].actual,
      status: updates[g.id].status,
      progressScore: computeProgressScore(Number(g.target), Number(updates[g.id].actual), g.direction)
    }));
    const res = await fetch('/api/employee/checkins', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ updates: payload })
    });
    setSaving(false);
    if (!res.ok) { toast.error('Save failed'); return; }
    toast.success('Achievements saved');
    router.refresh();
  }

  return (
    <div>
      <div className="flex gap-2 mb-4 flex-wrap">
        {QUARTERS.map(q => (
          <button
            key={q}
            onClick={() => onQuarterChange(q)}
            className={`btn text-sm ${quarter === q ? 'btn-primary' : 'btn-secondary'}`}
          >
            {q} {q === activeQuarter && <span className="text-[10px] opacity-80">(active)</span>}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {sheet.goals.map((g: any) => {
          const score = computeProgressScore(Number(g.target), Number(updates[g.id]?.actual ?? 0), g.direction);
          return (
            <div key={g.id} className="card p-4">
              <div className="flex items-start justify-between mb-3 gap-4 flex-wrap">
                <div className="min-w-0 flex-1">
                  <div className="font-medium text-fg">{g.title}</div>
                  <div className="text-xs text-fg-muted">
                    {g.thrustArea} · {g.uomType} · {g.direction} · Weight {Number(g.weightage)}%
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs text-fg-muted">Progress Score</div>
                  <div className={`text-2xl font-bold ${score >= 80 ? 'text-emerald-400' : score >= 50 ? 'text-amber-400' : 'text-rose-400'}`}>
                    {score}%
                  </div>
                </div>
              </div>
              <div className="progress-track mb-3">
                <div className={`progress-fill ${progressTone(score)}`} style={{ width: `${score}%` }} />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="label">Planned (Target)</label>
                  <input className="input" value={g.target} disabled />
                </div>
                <div>
                  <label className="label">Actual Achievement</label>
                  <input
                    className="input"
                    type="number"
                    value={updates[g.id]?.actual ?? 0}
                    onChange={e => setUpdates(u => ({ ...u, [g.id]: { ...u[g.id], actual: Number(e.target.value) } }))}
                  />
                </div>
                <div>
                  <label className="label">Status</label>
                  <select
                    className="input"
                    value={updates[g.id]?.status}
                    onChange={e => setUpdates(u => ({ ...u, [g.id]: { ...u[g.id], status: e.target.value } }))}
                  >
                    <option value="NOT_STARTED">Not Started</option>
                    <option value="ON_TRACK">On Track</option>
                    <option value="COMPLETED">Completed</option>
                  </select>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex justify-end">
        <button onClick={save} className="btn btn-primary" disabled={saving}>
          <Save size={14} /> {saving ? 'Saving…' : `Save ${quarter} achievements`}
        </button>
      </div>
      <p className="text-xs text-fg-muted mt-3">
        Progress scores are computed per the BRD formulas (Min / Max / Timeline / Zero) and are used for tracking visibility only — not for final ratings.
      </p>
    </div>
  );
}