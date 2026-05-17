// src/app/api/admin/reports/csv/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';
import { audit } from '@/lib/audit';

/**
 * CSV export endpoint. ?type= selects the report and the rest of the
 * query string applies filters. All exports are returned as text/csv with
 * a Content-Disposition that triggers a browser download.
 */
export async function GET(req: NextRequest) {
  try {
    const session = await requireRole('ADMIN');
    const { searchParams } = new URL(req.url);
    const type = searchParams.get('type') ?? '';
    const cycleId = searchParams.get('cycleId') ?? undefined;
    const quarter = searchParams.get('quarter') ?? undefined;
    const escStatus = searchParams.get('status') ?? undefined;

    let rows: any[][] = [];
    let filename = `${type}-${new Date().toISOString().slice(0, 10)}.csv`;

    if (type === 'achievements') {
      const where: any = { goal: { goalSheet: {} } };
      if (cycleId) where.goal.goalSheet.cycleId = cycleId;
      if (quarter) where.quarter = quarter;
      const achievements = await prisma.achievement.findMany({
        where,
        include: {
          goal: {
            include: {
              goalSheet: { include: { employee: true, manager: true, cycle: true } }
            }
          }
        },
        orderBy: { updatedAt: 'desc' }
      });

      rows.push([
        'Cycle', 'Employee', 'Department', 'Manager', 'Thrust Area', 'Goal Title',
        'UoM', 'Direction', 'Target', 'Weightage %', 'Quarter', 'Actual',
        'Progress Score %', 'Weighted Contribution', 'Status', 'Updated At'
      ]);
      for (const a of achievements) {
        const g = a.goal;
        const s = g.goalSheet;
        const weighted = ((Number(a.progressScore ?? 0)) * Number(g.weightage)) / 100;
        rows.push([
          s.cycle.name, s.employee.name, s.employee.department, s.manager.name,
          g.thrustArea, g.title, g.uomType, g.direction, g.target, g.weightage,
          a.quarter, a.actual, a.progressScore ?? '', weighted.toFixed(2),
          a.status, a.updatedAt.toISOString()
        ]);
      }
    }

    else if (type === 'goalsheets') {
      const where: any = {};
      if (cycleId) where.cycleId = cycleId;
      const sheets = await prisma.goalSheet.findMany({
        where,
        include: { employee: true, manager: true, cycle: true, goals: true }
      });
      rows.push([
        'Cycle', 'Employee', 'Email', 'Department', 'Manager', 'Status',
        '# Goals', 'Total Weightage', '# Shared', 'Submitted At', 'Approved At',
        'Locked At', 'Returned Reason'
      ]);
      for (const s of sheets) {
        const totalW = s.goals.reduce((sum, g) => sum + Number(g.weightage), 0);
        const sharedCount = s.goals.filter(g => g.isShared).length;
        rows.push([
          s.cycle.name, s.employee.name, s.employee.email, s.employee.department,
          s.manager.name, s.status, s.goals.length, totalW, sharedCount,
          s.submittedAt?.toISOString() ?? '', s.approvedAt?.toISOString() ?? '',
          s.lockedAt?.toISOString() ?? '', s.returnedReason ?? ''
        ]);
      }
    }

    else if (type === 'department') {
      const where: any = {};
      if (cycleId) where.cycleId = cycleId;
      const sheets = await prisma.goalSheet.findMany({
        where,
        include: {
          employee: true,
          goals: { include: { achievements: true } }
        }
      });
      // Correct weighted average: Σ(score × weight) / Σ(weight), not Σ/count
      const byDept = new Map<string, { employees: number; goals: number; weightedSum: number; weightTotal: number; locked: number }>();
      for (const s of sheets) {
        const dept = s.employee.department;
        if (!byDept.has(dept)) byDept.set(dept, { employees: 0, goals: 0, weightedSum: 0, weightTotal: 0, locked: 0 });
        const entry = byDept.get(dept)!;
        entry.employees++;
        entry.goals += s.goals.length;
        if (s.status === 'LOCKED' || s.status === 'APPROVED') entry.locked++;
        for (const g of s.goals) {
          const latest = g.achievements
            .slice()
            .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())[0];
          if (latest && typeof latest.progressScore === 'number') {
            entry.weightedSum += latest.progressScore * Number(g.weightage);
            entry.weightTotal += Number(g.weightage);
          }
        }
      }
      rows.push(['Department', '# Employees', '# Goals', '# Locked/Approved', 'Avg Weighted Progress %', 'Locked %']);
      for (const [dept, v] of byDept.entries()) {
        const avg = v.weightTotal ? (v.weightedSum / v.weightTotal) : 0;
        const lockedPct = v.employees ? (v.locked / v.employees) * 100 : 0;
        rows.push([dept, v.employees, v.goals, v.locked, avg.toFixed(2), lockedPct.toFixed(1)]);
      }
    }

    else if (type === 'audit') {
      const logs = await prisma.auditLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 1000,
        include: { actor: { select: { name: true, role: true, email: true } } }
      });
      rows.push(['Timestamp', 'Actor', 'Actor Email', 'Actor Role', 'Action', 'Entity Type', 'Entity ID', 'Old Value', 'New Value', 'Reason']);
      for (const l of logs) {
        rows.push([
          l.createdAt.toISOString(),
          l.actor?.name ?? '', l.actor?.email ?? '', l.actor?.role ?? '',
          l.action, l.entityType, l.entityId,
          l.oldValue ?? '', l.newValue ?? '', l.reason ?? ''
        ]);
      }
    }

    else if (type === 'escalations') {
      const where: any = {};
      if (escStatus) where.status = escStatus;
      const logs = await prisma.escalationLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        include: { rule: true }
      });
      rows.push(['Created', 'Rule Type', 'Threshold (days)', 'Employee', 'Issue', 'Escalated To', 'Status']);
      for (const l of logs) {
        rows.push([
          l.createdAt.toISOString(), l.rule.ruleType, l.rule.thresholdDays,
          l.employeeName, l.issue, l.escalatedTo, l.status
        ]);
      }
    }

    else if (type === 'shared') {
      const shared = await prisma.sharedGoal.findMany({
        include: { goals: { include: { goalSheet: { include: { employee: true } } } } },
        orderBy: { createdAt: 'desc' }
      });
      rows.push(['Title', 'Department', 'Thrust Area', 'UoM', 'Direction', 'Target', '# Recipients', 'Recipients']);
      for (const sg of shared) {
        const recipients = sg.goals.map(g => g.goalSheet.employee.name).join('; ');
        rows.push([
          sg.title, sg.department, sg.thrustArea, sg.uomType, sg.direction,
          sg.target, sg.goals.length, recipients
        ]);
      }
    }

    else {
      return NextResponse.json({ error: 'Unknown report type' }, { status: 400 });
    }

    const csv = rows.map(row => row.map(csvEscape).join(',')).join('\r\n');

    await audit({
      actorId: session.id,
      action: 'EXPORT_CSV',
      entityType: 'Report',
      entityId: type,
      newValue: filename,
      reason: `cycleId=${cycleId ?? '-'} quarter=${quarter ?? '-'} status=${escStatus ?? '-'}`
    });

    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store'
      }
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

function csvEscape(value: any): string {
  if (value === null || value === undefined) return '';
  let s = String(value);
  if (/[",\r\n]/.test(s)) {
    s = '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}