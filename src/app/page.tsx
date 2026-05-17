// src/app/page.tsx
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import LoginForm from './LoginForm';
import ThemeToggle from '@/components/ThemeToggle';

export default async function HomePage() {
  const session = await getSession();
  if (session) {
    if (session.role === 'EMPLOYEE') redirect('/employee/dashboard');
    if (session.role === 'MANAGER')  redirect('/manager/dashboard');
    if (session.role === 'ADMIN')    redirect('/admin/dashboard');
  }

  return (
    <main className="aurora-hero min-h-screen flex items-center justify-center p-6">
      <div className="absolute top-5 right-5 z-10">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-md relative animate-slide-up">
        <div className="text-center mb-8">
          <div className="logo-mark inline-flex items-center justify-center w-16 h-16 rounded-2xl text-3xl font-bold mb-4">
            G
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-fg">GoalOps</h1>
          <p className="text-fg-muted mt-1">Goal Setting &amp; Tracking Portal</p>
        </div>

        <LoginForm />

        <p className="text-center text-[11px] text-fg-dim mt-6">
          Audit-ready · Entra-ID compatible · Built for the AtomQuest Hackathon 1.0
        </p>
      </div>
    </main>
  );
}