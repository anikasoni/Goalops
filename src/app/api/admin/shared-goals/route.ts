// src/app/api/admin/shared-goals/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';
import { audit, notify } from '@/lib/audit';

export async function POST(req: NextRequest) {
  try {
    const session = await requireRole('ADMIN');
    const body = await req.json();
    const cycle = await prisma.cycle.findFirst({ where: { isActive: true } });
    if (!cycle) return NextResponse.json({ error: 'No active cycle' }, { status: 400 });

    const shared = await prisma.sharedGoal.create({
      data: {
        title: body.title, description: body.description || '', target: Number(body.target),
        thrustArea: body.thrustArea, uomType: body.uomType, direction: body.direction,
        department: body.department, ownerId: body.primaryOwnerId
      }
    });

    for (const empId of body.recipientIds) {
      const emp = await prisma.user.findUnique({ where: { id: empId } });
      if (!emp) continue;
      let sheet = await prisma.goalSheet.findFirst({ where: { employeeId: empId, cycleId: cycle.id } });
      if (!sheet) {
        sheet = await prisma.goalSheet.create({ data: { employeeId: empId, managerId: emp.managerId!, cycleId: cycle.id, status: 'DRAFT' } });
      }
      await prisma.goal.create({
        data: {
          goalSheetId: sheet.id, thrustArea: body.thrustArea, title: body.title, description: body.description || '',
          uomType: body.uomType, direction: body.direction, target: Number(body.target),
          weightage: Number(body.weightage ?? 20),
          isShared: true, sharedGoalId: shared.id,
          isPrimaryOwner: empId === body.primaryOwnerId
        }
      });
      await notify({
        recipientId: empId, eventType: 'SHARED_KPI_PUSHED',
        title: 'A shared KPI was added to your goal sheet',
        message: `${shared.title} — title/target are read-only; you can adjust weightage only.`,
        deepLink: '/employee/goals'
      });
    }
    await audit({ actorId: session.id, action: 'CREATE_SHARED_GOAL', entityType: 'SharedGoal', entityId: shared.id, newValue: shared.title, reason: `Pushed to ${body.recipientIds.length} employees` });
    return NextResponse.json({ ok: true });
  } catch (e: any) { return NextResponse.json({ error: e.message }, { status: 500 }); }
}