// src/app/api/admin/escalations/scan/route.ts
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';
import { audit, notify } from '@/lib/audit';

/**
 * Scans every active rule against the current cycle's state and creates
 * EscalationLog rows for breaches. Idempotent within a 24-hour window:
 * a (ruleId, employeeId) pair that already has an OPEN/ESCALATED log
 * created in the last 24 hours is skipped.
 */
export async function POST() {
  try {
    const session = await requireRole('ADMIN');
    const cycle = await prisma.cycle.findFirst({ where: { isActive: true } });
    if (!cycle) {
      return NextResponse.json({ error: 'No active cycle to scan' }, { status: 400 });
    }

    const rules = await prisma.escalationRule.findMany({ where: { active: true } });
    const now = new Date();
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    let created = 0;
    const summary: { ruleType: string; breaches: number }[] = [];

    for (const rule of rules) {
      let breaches = 0;

      async function alreadyLogged(employeeId: string) {
        const existing = await prisma.escalationLog.findFirst({
          where: {
            ruleId: rule.id,
            employeeId,
            status: { in: ['OPEN', 'ESCALATED'] },
            createdAt: { gte: oneDayAgo }
          }
        });
        return !!existing;
      }

      function targetFor(roleTier: 'first' | 'second', employeeName: string) {
        const role = roleTier === 'first' ? rule.firstEscalationRole : rule.secondEscalationRole;
        return `${role} (${employeeName})`;
      }

      if (rule.ruleType === 'GOAL_NOT_SUBMITTED') {
        const cycleStart = cycle.opensAt ?? cycle.createdAt;
        const daysSinceStart = Math.floor((now.getTime() - cycleStart.getTime()) / (1000 * 60 * 60 * 24));
        if (daysSinceStart < rule.thresholdDays) {
          summary.push({ ruleType: rule.ruleType, breaches: 0 });
          continue;
        }

        const employees = await prisma.user.findMany({
          where: { role: 'EMPLOYEE' },
          include: { goalSheets: { where: { cycleId: cycle.id } }, manager: true }
        });

        for (const emp of employees) {
          const hasActive = emp.goalSheets.some(s =>
            ['SUBMITTED', 'APPROVED', 'LOCKED'].includes(s.status)
          );
          if (hasActive) continue;
          if (await alreadyLogged(emp.id)) continue;

          await prisma.escalationLog.create({
            data: {
              ruleId: rule.id,
              employeeId: emp.id,
              employeeName: emp.name,
              issue: `Goal sheet not submitted ${daysSinceStart} days after cycle "${cycle.name}" opened (threshold: ${rule.thresholdDays} days).`,
              escalatedTo: targetFor('first', emp.manager?.name ?? '—'),
              status: 'OPEN'
            }
          });

          if (emp.managerId) {
            await notify({
              recipientId: emp.managerId,
              eventType: 'ESCALATION_GOAL_NOT_SUBMITTED',
              title: `Escalation: ${emp.name} has not submitted goals`,
              message: `${daysSinceStart} days since cycle opened (threshold ${rule.thresholdDays}).`,
              deepLink: '/manager/team'
            });
          }
          breaches++;
          created++;
        }
      }

      if (rule.ruleType === 'APPROVAL_PENDING') {
        const pending = await prisma.goalSheet.findMany({
          where: { status: 'SUBMITTED', cycleId: cycle.id, submittedAt: { not: null } },
          include: { employee: true, manager: true }
        });

        for (const sheet of pending) {
          const submittedAt = sheet.submittedAt!;
          const daysPending = Math.floor((now.getTime() - submittedAt.getTime()) / (1000 * 60 * 60 * 24));
          if (daysPending < rule.thresholdDays) continue;
          if (await alreadyLogged(sheet.employeeId)) continue;

          await prisma.escalationLog.create({
            data: {
              ruleId: rule.id,
              employeeId: sheet.employeeId,
              employeeName: sheet.employee.name,
              issue: `Goal sheet has been awaiting manager approval for ${daysPending} days (threshold: ${rule.thresholdDays}).`,
              escalatedTo: targetFor('second', sheet.manager.name),
              status: 'ESCALATED'
            }
          });

          await notify({
            recipientId: sheet.managerId,
            eventType: 'ESCALATION_APPROVAL_OVERDUE',
            title: 'Escalation: pending approval overdue',
            message: `${sheet.employee.name}'s goal sheet has been awaiting your approval for ${daysPending} days.`,
            deepLink: '/manager/approvals'
          });
          breaches++;
          created++;
        }
      }

      if (rule.ruleType === 'CHECKIN_INCOMPLETE') {
        const phase = cycle.phase as string;
        if (!['Q1', 'Q2', 'Q3', 'Q4'].includes(phase)) {
          summary.push({ ruleType: rule.ruleType, breaches: 0 });
          continue;
        }
        const phaseStart = cycle.opensAt ?? cycle.createdAt;
        const daysIntoPhase = Math.floor((now.getTime() - phaseStart.getTime()) / (1000 * 60 * 60 * 24));
        if (daysIntoPhase < rule.thresholdDays) {
          summary.push({ ruleType: rule.ruleType, breaches: 0 });
          continue;
        }

        const sheets = await prisma.goalSheet.findMany({
          where: {
            cycleId: cycle.id,
            status: { in: ['APPROVED', 'LOCKED'] }
          },
          include: { employee: true, manager: true, checkIns: true }
        });

        for (const sheet of sheets) {
          const hasCheckIn = sheet.checkIns.some(c => c.quarter === phase);
          if (hasCheckIn) continue;
          if (await alreadyLogged(sheet.employeeId)) continue;

          await prisma.escalationLog.create({
            data: {
              ruleId: rule.id,
              employeeId: sheet.employeeId,
              employeeName: sheet.employee.name,
              issue: `${phase} check-in not completed — ${daysIntoPhase} days into the phase (threshold: ${rule.thresholdDays}).`,
              escalatedTo: targetFor('first', sheet.manager.name),
              status: 'OPEN'
            }
          });
          await notify({
            recipientId: sheet.managerId,
            eventType: 'ESCALATION_CHECKIN_OVERDUE',
            title: `Escalation: ${phase} check-in overdue for ${sheet.employee.name}`,
            message: `${daysIntoPhase} days into ${phase} with no check-in recorded.`,
            deepLink: '/manager/checkins'
          });
          breaches++;
          created++;
        }
      }

      summary.push({ ruleType: rule.ruleType, breaches });
    }

    await audit({
      actorId: session.id,
      action: 'RUN_ESCALATION_SCAN',
      entityType: 'EscalationRule',
      entityId: 'ALL',
      newValue: JSON.stringify(summary),
      reason: `Created ${created} log(s)`
    });

    return NextResponse.json({ ok: true, created, summary });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

// Allow GET so Vercel Cron can hit it
export async function GET() {
  return POST();
}