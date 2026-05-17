// src/app/employee/goals/GoalsEditor.tsx
'use client';
import { useState } from 'react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { validateGoalSheet, totalWeightage } from '@/lib/scoring';
import { statusColor } from '@/lib/utils';
import { Plus, Trash2, Save, Send, AlertTriangle, Lock, RotateCcw } from 'lucide-react';

type Goal = {
  id?: string;
  thrustArea: string;
  title: string;
  description: string;
  uomType: 'NUMERIC' | 'PERCENT' | 'TIMELINE' | 'ZERO';
  direction: 'MIN' | 'MAX' | 'TIMELINE' | 'ZERO';
  target: number;
  weightage: number;
  locked?: boolean;
  isShared?: boolean;
};

const THRUST_AREAS = ['Revenue Growth', 'Operational Efficiency', 'Customer Excellence', 'Quality', 'Compliance', 'Safety', 'Innovation', 'People Development'];

export default function GoalsEditor({ sheet }: { sheet: any }) {
  const router = useRouter();
  const readOnly = sheet.status === 'APPROVED' || sheet.status === 'LOCKED' || sheet.status === 'SUBMITTED';

  const [goals, setGoals] = useState<Goal[]>(
    sheet.goals.length > 0
      ? sheet.goals.map((g: any) => ({ ...g, target: Number(g.target), weightage: Number(g.weightage) }))
      : []
  );
  const [saving, setSaving] = useState(false);

  function update(i: number, patch: Partial<Goal>) {
    setGoals(gs => gs.map((g, idx) => (idx === i ? { ...g, ...patch } : g)));
  }
  function add() {
    if (goals.length >= 8) { toast.error('Max 8 goals reached'); return; }
    setGoals(gs => [...gs, { thrustArea: 'Revenue Growth', title: '', description: '', uomType: 'NUMERIC', direction: 'MIN', target: 0, weightage: 0 }]);
  }
  function remove(i: number) {
    if (goals[i].locked) { toast.error('Goal is locked'); return; }
    setGoals(gs => gs.filter((_, idx) => idx !== i));
  }

  const errors = validateGoalSheet(goals);
  const total = totalWeightage(goals);
  const weightOk = total === 100;

  async function save(submit: boolean) {
    if (submit && errors.length > 0) {
      toast.error(errors[0].message);
      return;
    }
    setSaving(true);
    const res = await fetch('/api/employee/goals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sheetId: sheet.id, goals, submit })
    });
    setSaving(false);
    if (!res.ok) { toast.error('Save failed'); return; }
    toast.success(submit ? 'Submitted for manager approval' : 'Saved as draft');
    router.refresh();
    if (submit) router.push('/employee/dashboard');
  }

  return (
    <div>
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <span className={`badge ${statusColor(sheet.status)}`}>{sheet.status}</span>
        <span className="text-xs text-fg-muted">
          Total weightage: <strong className={weightOk ? 'text-emerald-400' : 'text-amber-400'}>{total}%</strong>
        </span>
        <span className="text-xs text-fg-muted">Goals: <strong className="text-fg-secondary">{goals.length}/8</strong></span>

        <div className="flex-1 min-w-[120px] max-w-xs">
          <div className="progress-track">
            <div className={`progress-fill ${weightOk ? 'good' : total > 100 ? 'bad' : 'warn'}`} style={{ width: `${Math.min(100, total)}%` }} />
          </div>
        </div>
      </div>

      {sheet.status === 'RETURNED' && sheet.returnedReason && (
        <div className="card p-4 mb-4 animate-fade-in" style={{ borderColor: 'var(--danger)', background: 'var(--danger-soft)' }}>
          <div className="text-sm font-medium flex items-center gap-2" style={{ color: 'var(--danger)' }}>
            <RotateCcw size={14} /> Returned for rework
          </div>
          <div className="text-sm mt-1" style={{ color: 'var(--fg-primary)' }}>{sheet.returnedReason}</div>
        </div>
      )}

      {errors.length > 0 && !readOnly && (
        <div className="card p-4 mb-4 animate-fade-in" style={{ borderColor: 'var(--warn)', background: 'var(--warn-soft)' }}>
          <div className="text-sm font-medium flex items-center gap-2 mb-1" style={{ color: 'var(--warn)' }}>
            <AlertTriangle size={14} /> Fix before submitting:
          </div>
          <ul className="text-sm list-disc ml-5" style={{ color: 'var(--fg-primary)' }}>
            {errors.map((e, i) => <li key={i}>{e.message}</li>)}
          </ul>
        </div>
      )}

      <div className="space-y-3 mb-4">
        {goals.map((g, i) => (
          <div key={i} className={`card p-4 ${g.locked ? 'opacity-90' : ''}`} style={g.locked ? { background: 'var(--bg-input)' } : {}}>
            <div className="flex items-start gap-3 mb-3">
              <div className="flex-shrink-0 w-7 h-7 rounded-full logo-mark grid place-items-center text-xs font-bold">{i + 1}</div>
              <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="label">Thrust Area</label>
                  <select disabled={readOnly || g.locked} className="input" value={g.thrustArea} onChange={e => update(i, { thrustArea: e.target.value })}>
                    {THRUST_AREAS.map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Goal Title</label>
                  <input disabled={readOnly || g.locked} className="input" value={g.title} onChange={e => update(i, { title: e.target.value })} placeholder="e.g. Achieve Q4 sales quota" />
                </div>
              </div>
              {!readOnly && !g.locked && (
                <button onClick={() => remove(i)} className="btn btn-ghost text-xs" title="Remove goal" style={{ color: 'var(--danger)' }}>
                  <Trash2 size={14} />
                </button>
              )}
              {g.locked && (
                <span className="badge badge-info inline-flex items-center gap-1"><Lock size={10} /> Locked</span>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:ml-10">
              <div className="md:col-span-2">
                <label className="label">Description</label>
                <input disabled={readOnly || g.locked} className="input" value={g.description} onChange={e => update(i, { description: e.target.value })} placeholder="Brief description" />
              </div>
              <div>
                <label className="label">Unit of Measurement</label>
                <select disabled={readOnly || g.locked} className="input" value={g.uomType} onChange={e => {
                  const u = e.target.value as Goal['uomType'];
                  const d: Goal['direction'] = u === 'TIMELINE' ? 'TIMELINE' : u === 'ZERO' ? 'ZERO' : 'MIN';
                  update(i, { uomType: u, direction: d });
                }}>
                  <option value="NUMERIC">Numeric</option>
                  <option value="PERCENT">Percent (%)</option>
                  <option value="TIMELINE">Timeline</option>
                  <option value="ZERO">Zero-based</option>
                </select>
              </div>
              <div>
                <label className="label">Direction</label>
                <select disabled={readOnly || g.locked || g.uomType === 'TIMELINE' || g.uomType === 'ZERO'} className="input" value={g.direction} onChange={e => update(i, { direction: e.target.value as Goal['direction'] })}>
                  <option value="MIN">Higher is better (e.g. Revenue)</option>
                  <option value="MAX">Lower is better (e.g. TAT, Cost)</option>
                  <option value="TIMELINE">Timeline</option>
                  <option value="ZERO">Zero</option>
                </select>
              </div>
              <div>
                <label className="label">Target</label>
                <input disabled={readOnly || g.locked} className="input" type="number" value={g.target} onChange={e => update(i, { target: Number(e.target.value) })} />
              </div>
              <div>
                <label className="label">Weightage (%)</label>
                <input disabled={readOnly || g.locked} className="input" type="number" value={g.weightage} onChange={e => update(i, { weightage: Number(e.target.value) })} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {!readOnly && (
        <div className="flex items-center gap-3 flex-wrap">
          <button onClick={add} className="btn btn-secondary" disabled={goals.length >= 8}>
            <Plus size={14} /> Add goal
          </button>
          <div className="flex-1" />
          <button onClick={() => save(false)} className="btn btn-secondary" disabled={saving}>
            <Save size={14} /> Save as draft
          </button>
          <button onClick={() => save(true)} className="btn btn-primary" disabled={saving || errors.length > 0}>
            <Send size={14} /> Submit for approval
          </button>
        </div>
      )}
      {readOnly && (
        <div className="card p-4 text-sm flex items-start gap-2" style={{ background: 'var(--bg-input)' }}>
          <Lock size={14} className="mt-0.5 text-fg-muted" />
          <div className="text-fg-secondary">
            This goal sheet is <strong className="text-fg">{sheet.status.toLowerCase()}</strong>. Post-lock changes require admin intervention and will be recorded in the audit trail.
          </div>
        </div>
      )}
    </div>
  );
}