// src/app/api/admin/cycles/activate/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';
import { audit } from '@/lib/audit';

export async function POST(req: NextRequest) {
  try {
    const session = await requireRole('ADMIN');
    const { id } = await req.json();
    await prisma.cycle.updateMany({ data: { isActive: false } });
    await prisma.cycle.update({ where: { id }, data: { isActive: true } });
    await audit({ actorId: session.id, action: 'ACTIVATE_CYCLE', entityType: 'Cycle', entityId: id });
    return NextResponse.json({ ok: true });
  } catch (e: any) { return NextResponse.json({ error: e.message }, { status: 500 }); }
}