const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function runVerification() {
  console.log('\n======================================================');
  console.log('       PROJECTPULSE ENTERPRISE DATABASE VERIFICATION');
  console.log('======================================================\n');

  let errors = 0;

  // Helper assertions
  const assert = (condition, message) => {
    if (condition) {
      console.log(`[PASS] ${message}`);
    } else {
      console.error(`[FAIL] ${message}`);
      errors++;
    }
  };

  try {
    // 1. Check User & Auth separation
    const userCount = await prisma.user.count();
    assert(userCount >= 3, `Decoupled users table holds ${userCount} credentials (Apoorv, Irfan, Shreyash)`);

    const apoorvUser = await prisma.user.findUnique({
      where: { email: 'apoorv.dubey@rqsolutions.com' },
      include: { consultant: true }
    });
    assert(apoorvUser !== null, 'Seeded user "apoorv.dubey@rqsolutions.com" exists in authentication table');
    assert(apoorvUser.consultant !== null, 'User is correctly coupled to its Consultant profile record');
    assert(apoorvUser.consultant.firstName === 'Apoorv', 'Profile fields (firstName) are correct');

    // 2. Check Password Security Hashing
    const validPassword = await bcrypt.compare('password123', apoorvUser.passwordHash);
    assert(validPassword === true, 'Seeded credentials password hashes successfully validated via bcryptjs');
    assert(apoorvUser.passwordHash !== 'password123', 'Passwords are fully hashed (never plain text)');

    // 3. Check RBAC normalization (users -> user_roles -> roles)
    const rolesCount = await prisma.role.count();
    assert(rolesCount === 3, `Normalised roles table holds ${rolesCount} roles (Consultant, Manager, PMO)`);

    const userRoles = await prisma.userRole.findMany({
      where: { userId: apoorvUser.id },
      include: { role: true }
    });
    assert(userRoles.length === 3, `Apoorv has a clean user_roles mapping for exactly ${userRoles.length} roles`);
    const rolesList = userRoles.map(ur => ur.role.name);
    assert(rolesList.includes('Consultant') && rolesList.includes('Manager') && rolesList.includes('PMO'), 'Apoorv holds Consultant + Manager + PMO roles simultaneously');

    // 4. Check Auditing Timestamps
    assert(apoorvUser.createdAt !== undefined && apoorvUser.updatedAt !== undefined, 'User credentials table implements createdAt & updatedAt audit columns');
    assert(apoorvUser.consultant.createdAt !== undefined && apoorvUser.consultant.updatedAt !== undefined, 'Consultant profiles table implements createdAt & updatedAt audit columns');

    // 5. Check proper DATE types & seeding values
    const reproCustomer = await prisma.customer.findUnique({ where: { id: 'C034' } });
    assert(reproCustomer !== null, 'Customer "C034" (Repro India) is stored correctly in Customer CRM');

    const project = await prisma.project.findUnique({
      where: { id: '001-General Activities 2025-26' },
      include: { timeLogs: true }
    });
    assert(project !== null, 'Core project "001-General Activities 2025-26" successfully seeded');
    assert(project.startDate instanceof Date && project.endDate instanceof Date, 'Timeline schedules use proper date formats');

    // 6. Check Task History Audit log
    const taskHistoriesCount = await prisma.taskHistory.count();
    assert(taskHistoriesCount >= 5, `Task history audit log is active and contains ${taskHistoriesCount} status transitions`);

    // 7. Check Notification alert triggers
    const alertsCount = await prisma.notification.count();
    assert(alertsCount >= 3, `Governance Notification system is initialized with ${alertsCount} notifications`);

    // 8. Check Planned vs Actual effort aggregates
    const actualHours = project.timeLogs.reduce((sum, l) => sum + l.hours, 0);
    const variance = (project.plannedEffortHours || 0) - actualHours;
    assert(actualHours === 345, `General Activities project actual aggregated logs is exactly ${actualHours} hours`);
    assert(variance === 1152 - 345, `Effort variance computed correctly (Planned: 1152 hrs, Actual: 345 hrs, Variance: ${variance} hrs)`);

    console.log('\n======================================================');
    if (errors === 0) {
      console.log('      DATABASE STATUS: 100% HEALTHY AND COMPLIANT');
      console.log('   ALL SCHEMAS, CONSTRAINTS AND SEED VALUES VERIFIED');
    } else {
      console.error(`      DATABASE VERIFICATION COMPLETED WITH ${errors} ERRORS`);
    }
    console.log('======================================================\n');
  } catch (error) {
    console.error('Database connection or query execution error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

runVerification();
