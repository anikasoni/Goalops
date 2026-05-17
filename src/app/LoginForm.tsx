// src/app/LoginForm.tsx
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Loader2, LogIn, Mail, Lock } from 'lucide-react';

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function login(em: string, pw: string) {
    setLoading(true);
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: em, password: pw })
    });
    setLoading(false);
    if (!res.ok) {
      toast.error('Invalid credentials');
      return;
    }
    const data = await res.json();
    toast.success(`Welcome, ${data.user.name}`);
    router.push(data.redirect);
    router.refresh();
  }

  return (
    <div className="card p-6">
      <h2 className="text-lg font-semibold mb-4 text-fg">Sign in</h2>
      <form
        onSubmit={(e) => { e.preventDefault(); login(email, password); }}
        className="space-y-3"
      >
        <div>
          <label className="label">Email</label>
          <div className="relative">
            <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-dim pointer-events-none" />
            <input
              className="input pl-9"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              required
              autoComplete="email"
            />
          </div>
        </div>
        <div>
          <label className="label">Password</label>
          <div className="relative">
            <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-dim pointer-events-none" />
            <input
              className="input pl-9"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              autoComplete="current-password"
            />
          </div>
        </div>
        <button className="btn btn-primary w-full" disabled={loading}>
          {loading ? <Loader2 size={15} className="animate-spin" /> : <LogIn size={15} />}
          {loading ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

      <div className="my-5 flex items-center gap-2">
        <div className="flex-1 h-px" style={{ background: 'var(--border-card)' }} />
        <span className="text-[11px] uppercase tracking-wider text-fg-dim">Demo quick-login</span>
        <div className="flex-1 h-px" style={{ background: 'var(--border-card)' }} />
      </div>

      <div className="grid grid-cols-3 gap-2">
        <button className="btn btn-secondary text-xs" onClick={() => login('employee@demo.com', 'demo123')} disabled={loading}>Employee</button>
        <button className="btn btn-secondary text-xs" onClick={() => login('manager@demo.com',  'demo123')} disabled={loading}>Manager</button>
        <button className="btn btn-secondary text-xs" onClick={() => login('admin@demo.com',    'demo123')} disabled={loading}>Admin</button>
      </div>

      <p className="mt-4 text-[11px] text-fg-dim leading-relaxed">
        <strong className="text-fg-secondary">Production note:</strong> This portal is wired for Microsoft Entra ID SSO via the schema fields <code className="px-1 rounded bg-white/5">entraObjectId</code> and <code className="px-1 rounded bg-white/5">entraGroup</code>. Quick-login is enabled in demo mode only.
      </p>
    </div>
  );
}