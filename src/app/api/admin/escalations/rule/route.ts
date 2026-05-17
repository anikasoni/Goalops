// src/app/api/admin/escalations/rule/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';
import { audit } from '@/lib/audit';

/**
 * Update an escalation rule (threshold, escalation roles, active flag).
 * Used by the EscalationsClient inline editor. Only ADMIN may modify rules.
 */
export async function POST(req: NextRequest) {
  try {
    const session = await requireRole('ADMIN');
    const body = await req.json();
    const { id, thresholdDays, firstEscalationRole, secondEscalationRole, active, description } = body;

    if (!id) return NextResponse.json({ error: 'Rule id required' }, { status: 400 });

    const existing = await prisma.escalationRule.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: 'Rule not found' }, { status: 404 });

    if (thresholdDays !== undefined) {
      const t = Number(thresholdDays);
      if (!Number.isFinite(t) || t < 1 || t > 365) {
        return NextResponse.json({ error: 'thresholdDays must be 1-365' }, { status: 400 });
      }
    }

    const data: any = {};
    if (thresholdDays !== undefined) data.thresholdDays = Number(thresholdDays);
    if (firstEscalationRole !== undefined) data.firstEscalationRole = firstEscalationRole;
    if (secondEscalationRole !== undefined) data.secondEscalationRole = secondEscalationRole;
    if (active !== undefined) data.active = !!active;
    if (description !== undefined) data.description = String(description);

    const updated = await prisma.escalationRule.update({ where: { id }, data });

    await audit({
      actorId: session.id,
      action: 'UPDATE_ESCALATION_RULE',
      entityType: 'EscalationRule',
      entityId: id,
      oldValue: JSON.stringify({
        thresholdDays: existing.thresholdDays,
        firstEscalationRole: existing.firstEscalationRole,
        secondEscalationRole: existing.secondEscalationRole,
        active: existing.active
      }),
      newValue: JSON.stringify({
        thresholdDays: updated.thresholdDays,
        firstEscalationRole: updated.firstEscalationRole,
        secondEscalationRole: updated.secondEscalationRole,
        active: updated.active
      }),
      reason: 'Admin edit'
    });

    return NextResponse.json({ ok: true, rule: updated });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}