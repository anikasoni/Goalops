// src/components/Shell.tsx
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import LogoutButton from './LogoutButton';
import ThemeToggle from './ThemeToggle';
import SidebarNav from './SidebarNav';
import { Role } from '@prisma/client';
import {
  LayoutDashboard, Target, ClipboardCheck, Bell, Users, FileCheck2, Repeat,
  Share2, AlertTriangle, ScrollText, Download, BarChart3, Network
} from 'lucide-react';

export type NavItem = { href: string; label: string; icon: string };

// Icon names are looked up client-side; keep them as strings here so Shell can stay a server component.
const NAV: Record<Role, NavItem[]> = {
  EMPLOYEE: [
    { href: '/employee/dashboard',     label: 'Dashboard',          icon: 'LayoutDashboard' },
    { href: '/employee/goals',         label: 'My Goals',           icon: 'Target' },
    { href: '/employee/checkins',      label: 'Quarterly Check-ins', icon: 'ClipboardCheck' },
    { href: '/employee/notifications', label: 'Notifications',      icon: 'Bell' }
  ],
  MANAGER: [
    { href: '/manager/dashboard',     label: 'Dashboard',         icon: 'LayoutDashboard' },
    { href: '/manager/approvals',     label: 'Pending Approvals', icon: 'FileCheck2' },
    { href: '/manager/team',          label: 'My Team',           icon: 'Users' },
    { href: '/manager/checkins',      label: 'Check-ins',         icon: 'ClipboardCheck' },
    { href: '/manager/notifications', label: 'Notifications',     icon: 'Bell' }
  ],
  ADMIN: [
    { href: '/admin/dashboard',     label: 'Dashboard',           icon: 'LayoutDashboard' },
    { href: '/admin/cycles',        label: 'Cycle Management',    icon: 'Repeat' },
    { href: '/admin/shared-goals',  label: 'Shared Goals',        icon: 'Share2' },
    { href: '/admin/escalations',   label: 'Escalations',         icon: 'AlertTriangle' },
    { href: '/admin/audit',         label: 'Audit Trail',         icon: 'ScrollText' },
    { href: '/admin/reports',       label: 'Reports',             icon: 'Download' },
    { href: '/admin/analytics',     label: 'Executive Analytics', icon: 'BarChart3' },
    { href: '/admin/architecture',  label: 'Architecture & Cost', icon: 'Network' }
  ]
};

export default async function Shell({ children, allow }: { children: React.ReactNode; allow: Role[] }) {
  const session = await getSession();
  if (!session) redirect('/');
  if (!allow.includes(session.role)) redirect('/');

  const nav = NAV[session.role];

  // Pull unread notification count + active cycle for the topbar (kept cheap).
  const [unread, activeCycle] = await Promise.all([
    prisma.notification.count({ where: { recipientId: session.id, status: 'PENDING' } }),
    prisma.cycle.findFirst({ where: { isActive: true }, select: { name: true, phase: true } })
  ]);

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <aside
        className="w-64 shrink-0 flex flex-col"
        style={{
          background: 'var(--bg-sidebar)',
          borderRight: '1px solid var(--border-card)',
          backdropFilter: 'blur(14px) saturate(140%)'
        }}
      >
        <div className="px-5 py-5" style={{ borderBottom: '1px solid var(--border-card)' }}>
          <div className="flex items-center gap-3">
            <div className="logo-mark w-9 h-9 rounded-xl grid place-items-center font-bold tracking-tight">G</div>
            <div>
              <div className="font-bold leading-tight text-fg">GoalOps</div>
              <div className="text-[10px] uppercase tracking-[0.14em] text-fg-muted">{session.role}</div>
            </div>
          </div>
        </div>

        <SidebarNav nav={nav} />

        <div className="px-4 py-4" style={{ borderTop: '1px solid var(--border-card)' }}>
          <div className="text-sm font-medium text-fg truncate">{session.name}</div>
          <div className="text-xs text-fg-muted truncate">{session.email}</div>
          <div className="text-xs text-fg-muted">{session.department}</div>
          <LogoutButton />
        </div>
      </aside>

      {/* Main column */}
      <main className="flex-1 overflow-x-hidden min-w-0">
        <div className="topbar sticky top-0 z-30">
          <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between gap-4">
            <div className="text-xs text-fg-muted truncate">
              {activeCycle ? (
                <>
                  <span className="text-fg-secondary">Active cycle:</span> <span className="font-medium text-fg">{activeCycle.name}</span>
                  <span className="mx-2 text-fg-dim">·</span>
                  <span className="text-fg-secondary">Phase:</span> <span className="font-medium text-fg">{activeCycle.phase}</span>
                </>
              ) : (
                <span className="text-fg-muted">No active cycle</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Link
                href={`/${session.role.toLowerCase()}/notifications`}
                className="relative w-9 h-9 inline-flex items-center justify-center rounded-full border transition-colors"
                style={{ borderColor: 'var(--border-strong)', background: 'var(--bg-input)', color: 'var(--fg-secondary)' }}
                title="Notifications"
              >
                <Bell size={16} />
                {unread > 0 && (
                  <span className="absolute top-1.5 right-1.5">
                    <span className="unread-dot" />
                  </span>
                )}
              </Link>
              <ThemeToggle compact />
            </div>
          </div>
        </div>

        <div className="px-6 md:px-8 py-6 max-w-7xl mx-auto animate-fade-in">{children}</div>
      </main>
    </div>
  );
}