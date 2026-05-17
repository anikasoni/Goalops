// src/lib/audit.ts
import { prisma } from './prisma';

export async function audit(opts: {
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  oldValue?: string | null;
  newValue?: string | null;
  reason?: string | null;
}) {
  return prisma.auditLog.create({ data: opts });
}

export async function notify(opts: {
  recipientId: string;
  eventType: string;
  title: string;
  message: string;
  deepLink?: string;
  channel?: 'IN_APP' | 'EMAIL' | 'TEAMS';
}) {
  return prisma.notification.create({
    data: {
      recipientId: opts.recipientId,
      eventType: opts.eventType,
      title: opts.title,
      message: opts.message,
      deepLink: opts.deepLink,
      channel: opts.channel ?? 'IN_APP'
    }
  });
}