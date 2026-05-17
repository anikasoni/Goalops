// prisma/seed.ts
import { PrismaClient, Role, GoalSheetStatus, UomType, Direction, Quarter, AchievementStatus, NotificationChannel } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding...');

  // Wipe in order
  await prisma.escalationLog.deleteMany();
  await prisma.escalationRule.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.checkIn.deleteMany();
  await prisma.achievement.deleteMany();
  await prisma.goal.deleteMany();
  await prisma.sharedGoal.deleteMany();
  await prisma.goalSheet.deleteMany();
  await prisma.cycle.deleteMany();
  await prisma.user.deleteMany();

  const password = await bcrypt.hash('demo123', 10);

  // Admin
  const anita = await prisma.user.create({
    data: { name: 'Anita Sharma', email: 'admin@demo.com', password, role: Role.ADMIN, department: 'HR' }
  });

  // Managers
  const rahul = await prisma.user.create({
    data: { name: 'Rahul Mehta', email: 'manager@demo.com', password, role: Role.MANAGER, department: 'Sales' }
  });
  const sneha = await prisma.user.create({
    data: { name: 'Sneha Kapoor', email: 'sneha.manager@demo.com', password, role: Role.MANAGER, department: 'Operations' }
  });

  // Employees
  const aarav = await prisma.user.create({
    data: { name: 'Aarav Singh', email: 'employee@demo.com', password, role: Role.EMPLOYEE, department: 'Sales', managerId: rahul.id }
  });
  const priya = await prisma.user.create({
    data: { name: 'Priya Iyer', email: 'priya@demo.com', password, role: Role.EMPLOYEE, department: 'Operations', managerId: sneha.id }
  });
  const vikram = await prisma.user.create({
    data: { name: 'Vikram Rao', email: 'vikram@demo.com', password, role: Role.EMPLOYEE, department: 'Sales', managerId: rahul.id }
  });
  const meera = await prisma.user.create({
    data: { name: 'Meera Joshi', email: 'meera@demo.com', password, role: Role.EMPLOYEE, department: 'Operations', managerId: sneha.id }
  });

  // Cycles
  const currentCycle = await prisma.cycle.create({
    data: {
      name: 'FY 2025-26 Annual Cycle',
      year: 2025,
      phase: 'Q2',
      opensAt: new Date('2025-05-01'),
      closesAt: new Date('2026-04-30'),
      isActive: true
    }
  });

  // Shared goal pushed by admin
  const sharedKpi = await prisma.sharedGoal.create({
    data: {
      title: 'Reduce customer turnaround time by 15%',
      description: 'Department-wide initiative to improve customer experience by reducing average TAT.',
      thrustArea: 'Customer Excellence',
      target: 15,
      uomType: UomType.PERCENT,
      direction: Direction.MIN,
      department: 'Sales',
      ownerId: aarav.id
    }
  });

  // === Aarav: APPROVED + LOCKED sheet with Q1 data filled in ===
  const aaravSheet = await prisma.goalSheet.create({
    data: {
      employeeId: aarav.id,
      managerId: rahul.id,
      cycleId: currentCycle.id,
      status: GoalSheetStatus.LOCKED,
      submittedAt: new Date('2025-05-15'),
      approvedAt: new Date('2025-05-20'),
      lockedAt: new Date('2025-05-20')
    }
  });

  const aaravGoal1 = await prisma.goal.create({
    data: {
      goalSheetId: aaravSheet.id,
      thrustArea: 'Revenue Growth',
      title: 'Achieve Q4 sales quota',
      description: 'Hit assigned regional sales target for the financial year.',
      uomType: UomType.NUMERIC,
      direction: Direction.MIN,
      target: 5000000,
      weightage: 40,
      locked: true
    }
  });
  const aaravGoal2 = await prisma.goal.create({
    data: {
      goalSheetId: aaravSheet.id,
      thrustArea: 'Customer Excellence',
      title: 'Reduce customer turnaround time by 15%',
      description: 'Department-wide initiative.',
      uomType: UomType.PERCENT,
      direction: Direction.MIN,
      target: 15,
      weightage: 30,
      isShared: true,
      sharedGoalId: sharedKpi.id,
      isPrimaryOwner: true,
      locked: true
    }
  });
  const aaravGoal3 = await prisma.goal.create({
    data: {
      goalSheetId: aaravSheet.id,
      thrustArea: 'Compliance',
      title: 'Zero compliance incidents',
      description: 'Maintain zero regulatory or compliance violations.',
      uomType: UomType.ZERO,
      direction: Direction.ZERO,
      target: 0,
      weightage: 30,
      locked: true
    }
  });

  // Q1 achievements
  await prisma.achievement.create({
    data: { goalId: aaravGoal1.id, quarter: Quarter.Q1, actual: 1100000, status: AchievementStatus.ON_TRACK, progressScore: 88, updatedBy: aarav.id }
  });
  await prisma.achievement.create({
    data: { goalId: aaravGoal2.id, quarter: Quarter.Q1, actual: 8, status: AchievementStatus.ON_TRACK, progressScore: 53, updatedBy: aarav.id }
  });
  await prisma.achievement.create({
    data: { goalId: aaravGoal3.id, quarter: Quarter.Q1, actual: 0, status: AchievementStatus.COMPLETED, progressScore: 100, updatedBy: aarav.id }
  });

  // Q1 check-in
  await prisma.checkIn.create({
    data: {
      goalSheetId: aaravSheet.id, quarter: Quarter.Q1, managerId: rahul.id,
      comment: 'Strong start. Pipeline looks healthy. Focus on TAT improvements in Q2 — currently behind target.'
    }
  });

  // === Priya: SUBMITTED, pending manager approval ===
  const priyaSheet = await prisma.goalSheet.create({
    data: {
      employeeId: priya.id, managerId: sneha.id, cycleId: currentCycle.id,
      status: GoalSheetStatus.SUBMITTED, submittedAt: new Date()
    }
  });
  await prisma.goal.create({
    data: {
      goalSheetId: priyaSheet.id, thrustArea: 'Operational Efficiency',
      title: 'Reduce order processing time', description: 'Bring average processing time below 24 hours.',
      uomType: UomType.NUMERIC, direction: Direction.MAX, target: 24, weightage: 50
    }
  });
  await prisma.goal.create({
    data: {
      goalSheetId: priyaSheet.id, thrustArea: 'Quality',
      title: 'Maintain 99% accuracy', description: 'Keep order accuracy above 99%.',
      uomType: UomType.PERCENT, direction: Direction.MIN, target: 99, weightage: 50
    }
  });

  // === Vikram: DRAFT (will be used to demo create flow during demo if needed) ===

  // === Meera: APPROVED with Q1 + Q2 history (for analytics) ===
  const meeraSheet = await prisma.goalSheet.create({
    data: {
      employeeId: meera.id, managerId: sneha.id, cycleId: currentCycle.id,
      status: GoalSheetStatus.LOCKED,
      submittedAt: new Date('2025-05-10'), approvedAt: new Date('2025-05-12'), lockedAt: new Date('2025-05-12')
    }
  });
  const mGoal1 = await prisma.goal.create({
    data: {
      goalSheetId: meeraSheet.id, thrustArea: 'Operational Efficiency',
      title: 'Improve warehouse throughput', description: '',
      uomType: UomType.PERCENT, direction: Direction.MIN, target: 20, weightage: 60, locked: true
    }
  });
  const mGoal2 = await prisma.goal.create({
    data: {
      goalSheetId: meeraSheet.id, thrustArea: 'Safety',
      title: 'Zero workplace incidents', description: '',
      uomType: UomType.ZERO, direction: Direction.ZERO, target: 0, weightage: 40, locked: true
    }
  });
  await prisma.achievement.create({ data: { goalId: mGoal1.id, quarter: Quarter.Q1, actual: 12, status: AchievementStatus.ON_TRACK, progressScore: 60, updatedBy: meera.id } });
  await prisma.achievement.create({ data: { goalId: mGoal1.id, quarter: Quarter.Q2, actual: 18, status: AchievementStatus.ON_TRACK, progressScore: 90, updatedBy: meera.id } });
  await prisma.achievement.create({ data: { goalId: mGoal2.id, quarter: Quarter.Q1, actual: 0, status: AchievementStatus.COMPLETED, progressScore: 100, updatedBy: meera.id } });
  await prisma.achievement.create({ data: { goalId: mGoal2.id, quarter: Quarter.Q2, actual: 0, status: AchievementStatus.COMPLETED, progressScore: 100, updatedBy: meera.id } });

  await prisma.checkIn.create({ data: { goalSheetId: meeraSheet.id, quarter: Quarter.Q1, managerId: sneha.id, comment: 'Excellent progress on throughput. Continue safety vigilance.' } });
  await prisma.checkIn.create({ data: { goalSheetId: meeraSheet.id, quarter: Quarter.Q2, managerId: sneha.id, comment: 'On track for annual target. Keep momentum.' } });

  // Escalation rules
  await prisma.escalationRule.createMany({
    data: [
      { ruleType: 'GOAL_NOT_SUBMITTED', description: 'Employee has not submitted goals after cycle open', thresholdDays: 7, firstEscalationRole: Role.EMPLOYEE, secondEscalationRole: Role.MANAGER, active: true },
      { ruleType: 'APPROVAL_PENDING', description: 'Manager has not approved goals after submission', thresholdDays: 3, firstEscalationRole: Role.MANAGER, secondEscalationRole: Role.ADMIN, active: true },
      { ruleType: 'CHECKIN_INCOMPLETE', description: 'Quarterly check-in not completed within window', thresholdDays: 14, firstEscalationRole: Role.MANAGER, secondEscalationRole: Role.ADMIN, active: true }
    ]
  });

  // Sample notifications for the employee
  await prisma.notification.createMany({
    data: [
      { recipientId: aarav.id, eventType: 'GOAL_APPROVED', channel: NotificationChannel.IN_APP, title: 'Your goals are approved', message: 'Rahul Mehta approved your FY 2025-26 goal sheet. It is now locked.', deepLink: '/employee/goals', status: 'READ' },
      { recipientId: rahul.id, eventType: 'GOAL_SUBMITTED', channel: NotificationChannel.IN_APP, title: 'Priya submitted goals', message: 'Priya Iyer submitted goals for your review.', deepLink: '/manager/approvals', status: 'PENDING' },
      { recipientId: aarav.id, eventType: 'Q2_REMINDER', channel: NotificationChannel.IN_APP, title: 'Q2 check-in window open', message: 'Update your Q2 achievements before 31 October.', deepLink: '/employee/checkins', status: 'PENDING' }
    ]
  });

  // Audit log entries
  await prisma.auditLog.create({ data: { actorId: rahul.id, action: 'APPROVE_GOAL_SHEET', entityType: 'GoalSheet', entityId: aaravSheet.id, newValue: 'APPROVED', reason: 'All goals meet criteria.' } });
  await prisma.auditLog.create({ data: { actorId: rahul.id, action: 'EDIT_WEIGHTAGE', entityType: 'Goal', entityId: aaravGoal1.id, oldValue: '35', newValue: '40', reason: 'Aligned with regional revenue priority.' } });

  console.log('✅ Seed complete');
  console.log('Login: employee@demo.com / manager@demo.com / admin@demo.com — password: demo123');
}

main().catch(e => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());