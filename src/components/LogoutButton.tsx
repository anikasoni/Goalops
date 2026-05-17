// src/components/LogoutButton.tsx
'use client';
import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';

export default function LogoutButton() {
  const router = useRouter();
  return (
    <button
      onClick={async () => {
        await fetch('/api/auth/logout', { method: 'POST' });
        router.push('/');
        router.refresh();
      }}
      className="mt-3 w-full inline-flex items-center justify-center gap-2 text-xs px-3 py-2 rounded-lg border transition-colors"
      style={{ borderColor: 'var(--border-input)', color: 'var(--fg-secondary)', background: 'var(--bg-input)' }}
    >
      <LogOut size={13} />
      Sign out
    </button>
  );
}