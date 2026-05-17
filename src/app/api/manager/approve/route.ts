// src/app/api/manager/approve/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';
import { audit, notify } from '@/lib/audit';

export async function POST(req: NextRequest) {
  try {
    const session = await requireRole('MANAGER');
    const { sheetId, goals } = await req.json();
    const sheet = await prisma.goalSheet.findUnique({ where: { id: sheetId }, include: { goals: true, employee: true } });
    if (!sheet || sheet.managerId !== session.id) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    for (const g of goals) {
      const existing = sheet.goals.find(x => x.id === g.id);
      if (!existing) continue;
      if (Number(existing.target) !== Number(g.target) || Number(existing.weightage) !== Number(g.weightage)) {
        await prisma.goal.update({ where: { id: g.id }, data: { target: Number(g.target), weightage: Number(g.weightage), locked: true } });
        await audit({
          actorId: session.id, action: 'INLINE_EDIT_GOAL', entityType: 'Goal', entityId: g.id,
          oldValue: JSON.stringify({ target: existing.target, weightage: existing.weightage }),
          newValue: JSON.stringify({ target: g.target, weightage: g.weightage }),
          reason: 'Manager inline edit during approval'
        });
      } else {
        await prisma.goal.update({ where: { id: g.id }, data: { locked: true } });
      }
    }

    await prisma.goalSheet.update({
      where: { id: sheetId },
      data: { status: 'LOCKED', approvedAt: new Date(), lockedAt: new Date() }
    });
    await audit({ actorId: session.id, action: 'APPROVE_GOAL_SHEET', entityType: 'GoalSheet', entityId: sheetId, newValue: 'LOCKED' });
    await notify({
      recipientId: sheet.employeeId, eventType: 'GOAL_APPROVED',
      title: 'Your goals are approved', message: `${session.name} approved your goal sheet. It is now locked.`,
      deepLink: '/employee/goals'
    });

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}