// src/app/api/employee/goals/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';
import { validateGoalSheet } from '@/lib/scoring';
import { audit, notify } from '@/lib/audit';

export async function POST(req: NextRequest) {
  try {
    const session = await requireRole('EMPLOYEE');
    const { sheetId, goals, submit } = await req.json();

    const sheet = await prisma.goalSheet.findUnique({ where: { id: sheetId }, include: { goals: true } });
    if (!sheet || sheet.employeeId !== session.id) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    if (sheet.status === 'APPROVED' || sheet.status === 'LOCKED' || sheet.status === 'SUBMITTED') {
      return NextResponse.json({ error: 'Sheet locked' }, { status: 400 });
    }
    if (submit) {
      const errs = validateGoalSheet(goals);
      if (errs.length > 0) return NextResponse.json({ error: errs[0].message }, { status: 400 });
    }

    // Replace goals (except locked shared-goal copies)
    await prisma.goal.deleteMany({ where: { goalSheetId: sheetId, locked: false } });
    for (const g of goals) {
      if (g.locked) continue;
      await prisma.goal.create({
        data: {
          goalSheetId: sheetId,
          thrustArea: g.thrustArea, title: g.title, description: g.description || '',
          uomType: g.uomType, direction: g.direction,
          target: Number(g.target), weightage: Number(g.weightage),
          isShared: !!g.isShared
        }
      });
    }

    if (submit) {
      await prisma.goalSheet.update({
        where: { id: sheetId },
        data: { status: 'SUBMITTED', submittedAt: new Date(), returnedReason: null }
      });
      await audit({ actorId: session.id, action: 'SUBMIT_GOAL_SHEET', entityType: 'GoalSheet', entityId: sheetId, newValue: 'SUBMITTED' });
      await notify({
        recipientId: sheet.managerId,
        eventType: 'GOAL_SUBMITTED',
        title: `${session.name} submitted goals`,
        message: `${session.name} submitted goals for your approval.`,
        deepLink: '/manager/approvals'
      });
    } else {
      await audit({ actorId: session.id, action: 'SAVE_DRAFT', entityType: 'GoalSheet', entityId: sheetId });
    }

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}