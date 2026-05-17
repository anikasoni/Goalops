// src/app/api/admin/cycles/phase/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';
import { audit } from '@/lib/audit';

export async function POST(req: NextRequest) {
  try {
    const session = await requireRole('ADMIN');
    const { id, phase } = await req.json();
    const old = await prisma.cycle.findUnique({ where: { id } });
    await prisma.cycle.update({ where: { id }, data: { phase } });
    await audit({ actorId: session.id, action: 'UPDATE_CYCLE_PHASE', entityType: 'Cycle', entityId: id, oldValue: old?.phase, newValue: phase });
    return NextResponse.json({ ok: true });
  } catch (e: any) { return NextResponse.json({ error: e.message }, { status: 500 }); }
}