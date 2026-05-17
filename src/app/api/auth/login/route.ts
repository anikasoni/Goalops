// src/app/api/auth/login/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { signToken, setSessionCookie } from '@/lib/auth';
import bcrypt from 'bcryptjs';

export async function POST(req: NextRequest) {
  const { email, password } = await req.json();
  if (!email || !password) return NextResponse.json({ error: 'Missing fields' }, { status: 400 });

  const user = await prisma.user.findUnique({ where: { email: String(email).toLowerCase() } });
  if (!user) return NextResponse.json({ error: 'Invalid' }, { status: 401 });

  const ok = await bcrypt.compare(password, user.password);
  if (!ok) return NextResponse.json({ error: 'Invalid' }, { status: 401 });

  const token = signToken({
    id: user.id, email: user.email, name: user.name, role: user.role,
    department: user.department, managerId: user.managerId
  });
  await setSessionCookie(token);

  const redirect =
    user.role === 'EMPLOYEE' ? '/employee/dashboard' :
    user.role === 'MANAGER'  ? '/manager/dashboard'  : '/admin/dashboard';

  return NextResponse.json({ user: { name: user.name, role: user.role }, redirect });
}