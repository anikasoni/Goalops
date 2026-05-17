// src/app/api/manager/return/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';
import { audit, notify } from '@/lib/audit';

export async function POST(req: NextRequest) {
  try {
    const session = await requireRole('MANAGER');
    const { sheetId, reason } = await req.json();
    const sheet = await prisma.goalSheet.findUnique({ where: { id: sheetId } });
    if (!sheet || sheet.managerId !== session.id) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    await prisma.goalSheet.update({ where: { id: sheetId }, data: { status: 'RETURNED', returnedReason: reason } });
    await audit({ actorId: session.id, action: 'RETURN_GOAL_SHEET', entityType: 'GoalSheet', entityId: sheetId, newValue: 'RETURNED', reason });
    await notify({
      recipientId: sheet.employeeId, eventType: 'GOAL_RETURNED',
      title: 'Goals returned for rework',
      message: `${session.name} returned your goals: "${reason}"`,
      deepLink: '/employee/goals'
    });
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}