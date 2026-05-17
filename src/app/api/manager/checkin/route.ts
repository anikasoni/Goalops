// src/app/api/manager/checkin/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';
import { audit, notify } from '@/lib/audit';

export async function POST(req: NextRequest) {
  try {
    const session = await requireRole('MANAGER');
    const { sheetId, quarter, comment } = await req.json();
    const sheet = await prisma.goalSheet.findUnique({ where: { id: sheetId } });
    if (!sheet || sheet.managerId !== session.id) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    const ci = await prisma.checkIn.upsert({
      where: { goalSheetId_quarter: { goalSheetId: sheetId, quarter } },
      create: { goalSheetId: sheetId, quarter, managerId: session.id, comment },
      update: { comment, completedAt: new Date() }
    });
    await audit({ actorId: session.id, action: 'COMPLETE_CHECKIN', entityType: 'CheckIn', entityId: ci.id, newValue: quarter, reason: 'Manager check-in' });
    await notify({
      recipientId: sheet.employeeId, eventType: 'CHECKIN_COMPLETED',
      title: `${quarter} check-in completed`, message: `Your manager added a ${quarter} check-in comment.`,
      deepLink: '/employee/checkins'
    });
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}