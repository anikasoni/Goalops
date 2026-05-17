// src/lib/auth.ts
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { prisma } from './prisma';
import { Role } from '@prisma/client';

const SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';
const COOKIE_NAME = 'goalops_token';

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
  department: string;
  managerId: string | null;
};

export function signToken(user: SessionUser) {
  return jwt.sign(user, SECRET, { expiresIn: '7d' });
}

export async function setSessionCookie(token: string) {
  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export async function getSession(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const payload = jwt.verify(token, SECRET) as SessionUser;
    const user = await prisma.user.findUnique({ where: { id: payload.id } });
    if (!user) return null;
    return { id: user.id, email: user.email, name: user.name, role: user.role, department: user.department, managerId: user.managerId };
  } catch {
    return null;
  }
}

export async function requireRole(...roles: Role[]) {
  const session = await getSession();
  if (!session) throw new Error('UNAUTHENTICATED');
  if (!roles.includes(session.role)) throw new Error('FORBIDDEN');
  return session;
}