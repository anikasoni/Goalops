// src/components/SidebarNav.tsx
'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, Target, ClipboardCheck, Bell, Users, FileCheck2, Repeat,
  Share2, AlertTriangle, ScrollText, Download, BarChart3, Network, type LucideIcon
} from 'lucide-react';

const ICONS: Record<string, LucideIcon> = {
  LayoutDashboard, Target, ClipboardCheck, Bell, Users, FileCheck2, Repeat,
  Share2, AlertTriangle, ScrollText, Download, BarChart3, Network
};

type Item = { href: string; label: string; icon: string };

export default function SidebarNav({ nav }: { nav: Item[] }) {
  const pathname = usePathname() || '';
  return (
    <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto custom-scrollbar">
      {nav.map(item => {
        const Icon = ICONS[item.icon] ?? Target;
        const active = pathname === item.href || pathname.startsWith(item.href + '/');
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`nav-link ${active ? 'active' : ''}`}
          >
            <Icon size={16} className="shrink-0" />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}