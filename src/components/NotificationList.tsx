// src/components/NotificationList.tsx
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import { ArrowUpRight, Mail, MessageSquare, MonitorSmartphone } from 'lucide-react';

function channelIcon(channel: string) {
  if (channel === 'EMAIL') return <Mail size={12} />;
  if (channel === 'TEAMS') return <MessageSquare size={12} />;
  return <MonitorSmartphone size={12} />;
}

export default async function NotificationList() {
  const session = (await getSession())!;
  const items = await prisma.notification.findMany({
    where: { recipientId: session.id },
    orderBy: { createdAt: 'desc' },
    take: 50
  });

  if (items.length === 0) {
    return <div className="card p-6 text-sm text-fg-muted">No notifications yet.</div>;
  }

  return (
    <div className="space-y-3">
      {/* Teams adaptive card preview demonstration */}
      <details className="card p-4">
        <summary className="cursor-pointer text-sm font-medium text-fg-secondary hover:text-fg">
          📨 Preview a Teams adaptive card
        </summary>
        <div className="mt-3 max-w-md rounded-xl overflow-hidden border" style={{ borderColor: 'var(--border-strong)' }}>
          <div className="p-3" style={{ background: 'linear-gradient(135deg, #7c3aed 0%, #2563eb 100%)', color: 'white' }}>
            <div className="text-xs opacity-80">GoalOps Bot</div>
            <div className="font-semibold">Goal approval pending</div>
          </div>
          <div className="p-3" style={{ background: 'var(--bg-card-solid)' }}>
            <div className="text-sm text-fg"><strong>Priya Iyer</strong> submitted goals for your review.</div>
            <div className="text-xs text-fg-muted mt-1">Department: Operations · 3 goals · Submitted just now</div>
            <button className="mt-3 btn-primary text-xs">Review goal sheet →</button>
          </div>
        </div>
        <p className="text-xs text-fg-muted mt-2">
          Adaptive cards are rendered in the manager&rsquo;s Teams channel with a deep-link directly to the approval page. Schema includes <code className="px-1 rounded bg-white/5">deepLink</code> for routing.
        </p>
      </details>

      {items.map(n => (
        <div key={n.id} className="card p-4 animate-fade-in">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="badge badge-slate inline-flex items-center gap-1">
                  {channelIcon(n.channel)}
                  {n.channel}
                </span>
                <span className="text-xs text-fg-muted">{n.eventType}</span>
                {n.status === 'PENDING' && (
                  <span className="badge badge-info inline-flex items-center gap-1.5">
                    <span className="unread-dot" /> New
                  </span>
                )}
              </div>
              <div className="font-medium mt-1.5 text-fg">{n.title}</div>
              <div className="text-sm text-fg-secondary">{n.message}</div>
              <div className="text-xs text-fg-dim mt-1">{formatDistanceToNow(n.createdAt, { addSuffix: true })}</div>
            </div>
            {n.deepLink && (
              <Link href={n.deepLink} className="btn-secondary text-xs shrink-0">
                Open <ArrowUpRight size={12} />
              </Link>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}