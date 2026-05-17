// src/app/api/employee/checkins/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';
import { audit } from '@/lib/audit';

export async function POST(req: NextRequest) {
  try {
    const session = await requireRole('EMPLOYEE');
    const { updates } = await req.json();

    for (const u of updates) {
      const goal = await prisma.goal.findUnique({ where: { id: u.goalId } });
      if (!goal) continue;

      const existing = await prisma.achievement.findUnique({
        where: { goalId_quarter: { goalId: u.goalId, quarter: u.quarter } }
      });
      if (existing) {
        await prisma.achievement.update({
          where: { id: existing.id },
          data: { actual: u.actual, status: u.status, progressScore: u.progressScore, updatedBy: session.id }
        });
        await audit({
          actorId: session.id, action: 'UPDATE_ACHIEVEMENT', entityType: 'Achievement', entityId: existing.id,
          oldValue: JSON.stringify({ actual: existing.actual, status: existing.status }),
          newValue: JSON.stringify({ actual: u.actual, status: u.status })
        });
      } else {
        await prisma.achievement.create({
          data: { goalId: u.goalId, quarter: u.quarter, actual: u.actual, status: u.status, progressScore: u.progressScore, updatedBy: session.id }
        });
      }

      // Sync shared goal — if this is the primary owner, propagate actual+score to linked copies
      if (goal.isShared && goal.isPrimaryOwner && goal.sharedGoalId) {
        const linkedGoals = await prisma.goal.findMany({ where: { sharedGoalId: goal.sharedGoalId, isPrimaryOwner: false } });
        for (const linked of linkedGoals) {
          await prisma.achievement.upsert({
            where: { goalId_quarter: { goalId: linked.id, quarter: u.quarter } },
            create: { goalId: linked.id, quarter: u.quarter, actual: u.actual, status: u.status, progressScore: u.progressScore, updatedBy: session.id },
            update: { actual: u.actual, status: u.status, progressScore: u.progressScore, updatedBy: session.id }
          });
        }
      }
    }

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}