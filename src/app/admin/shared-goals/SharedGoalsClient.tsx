// src/app/admin/shared-goals/SharedGoalsClient.tsx
'use client';
import { useState } from 'react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { Share2, Send, Users } from 'lucide-react';

export default function SharedGoalsClient({ existing, employees }: { existing: any[]; employees: any[] }) {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [target, setTarget] = useState(0);
  const [thrust, setThrust] = useState('Customer Excellence');
  const [uom, setUom] = useState('PERCENT');
  const [direction, setDirection] = useState('MIN');
  const [department, setDepartment] = useState('Sales');
  const [primary, setPrimary] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  async function create() {
    if (!title || !primary || selected.length === 0) {
      toast.error('Fill title, primary owner, and at least one recipient');
      return;
    }
    setBusy(true);
    const res = await fetch('/api/admin/shared-goals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title, description: desc, target: Number(target),
        thrustArea: thrust, uomType: uom, direction, department,
        primaryOwnerId: primary, recipientIds: selected, weightage: 20
      })
    });
    setBusy(false);
    if (!res.ok) { toast.error('Failed'); return; }
    toast.success('Shared KPI pushed to ' + selected.length + ' employees');
    setTitle(''); setDesc(''); setTarget(0); setSelected([]); setPrimary('');
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="card p-6">
        <h2 className="font-semibold mb-3 text-fg flex items-center gap-2">
          <Share2 size={16} className="text-brand-400" /> Create new shared KPI
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="md:col-span-2">
            <label className="label">Title</label>
            <input className="input" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Reduce customer turnaround time by 15%" />
          </div>
          <div className="md:col-span-2">
            <label className="label">Description</label>
            <input className="input" value={desc} onChange={e => setDesc(e.target.value)} />
          </div>
          <div>
            <label className="label">Thrust Area</label>
            <input className="input" value={thrust} onChange={e => setThrust(e.target.value)} />
          </div>
          <div>
            <label className="label">Department</label>
            <input className="input" value={department} onChange={e => setDepartment(e.target.value)} />
          </div>
          <div>
            <label className="label">UoM</label>
            <select className="input" value={uom} onChange={e => setUom(e.target.value)}>
              <option>NUMERIC</option><option>PERCENT</option><option>TIMELINE</option><option>ZERO</option>
            </select>
          </div>
          <div>
            <label className="label">Direction</label>
            <select className="input" value={direction} onChange={e => setDirection(e.target.value)}>
              <option>MIN</option><option>MAX</option><option>TIMELINE</option><option>ZERO</option>
            </select>
          </div>
          <div>
            <label className="label">Target</label>
            <input className="input" type="number" value={target} onChange={e => setTarget(Number(e.target.value))} />
          </div>
          <div>
            <label className="label">Primary Owner (achievement source)</label>
            <select className="input" value={primary} onChange={e => setPrimary(e.target.value)}>
              <option value="">— pick owner —</option>
              {employees.map(e => <option key={e.id} value={e.id}>{e.name} ({e.department})</option>)}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="label">Push to employees (achievement will auto-sync from primary owner)</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 max-h-44 overflow-y-auto p-2 rounded-lg" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-card)' }}>
              {employees.map(e => (
                <label key={e.id} className="flex items-center gap-2 text-sm px-2 py-1 rounded hover:bg-white/5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selected.includes(e.id)}
                    onChange={() => setSelected(s => s.includes(e.id) ? s.filter(x => x !== e.id) : [...s, e.id])}
                  />
                  <span className="text-fg">{e.name}</span>
                  <span className="text-xs text-fg-muted">· {e.department}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-4 flex justify-end">
          <button className="btn btn-primary" onClick={create} disabled={busy}>
            <Send size={14} /> Push KPI to selected employees
          </button>
        </div>
      </div>

      <div className="card p-6">
        <h2 className="font-semibold mb-3 text-fg flex items-center gap-2">
          <Users size={16} className="text-brand-400" /> Existing shared KPIs
        </h2>
        {existing.length === 0 ? (
          <p className="text-sm text-fg-muted">None yet.</p>
        ) : (
          <div className="space-y-3">
            {existing.map(sg => (
              <div key={sg.id} className="rounded-xl p-3" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-card)' }}>
                <div className="font-medium text-fg">{sg.title}</div>
                <div className="text-xs text-fg-muted mb-2">
                  {sg.thrustArea} · {sg.uomType} · Target {sg.target} · {sg.department}
                </div>
                <div className="text-xs text-fg-secondary">
                  Pushed to: {sg.goals.map((g: any) => g.goalSheet.employee.name).join(', ') || 'No recipients yet'}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}