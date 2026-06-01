const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding ProjectPulse database...');

  // 1. Clean existing data
  await prisma.notification.deleteMany({});
  await prisma.taskHistory.deleteMany({});
  await prisma.timeLog.deleteMany({});
  await prisma.task.deleteMany({});
  await prisma.sprint.deleteMany({});
  await prisma.projectConsultant.deleteMany({});
  await prisma.project.deleteMany({});
  await prisma.customerConsultant.deleteMany({});
  await prisma.customer.deleteMany({});
  await prisma.consultant.deleteMany({});
  await prisma.userRole.deleteMany({});
  await prisma.role.deleteMany({});
  await prisma.user.deleteMany({});

  console.log('Cleared existing data.');

  // 2. Seed Roles
  const consultantRole = await prisma.role.create({ data: { name: 'Consultant' } });
  const managerRole = await prisma.role.create({ data: { name: 'Manager' } });
  const pmoRole = await prisma.role.create({ data: { name: 'PMO' } });

  console.log('Created roles.');

  const defaultPasswordHash = await bcrypt.hash('password123', 10);

  // 3. Seed Users & Consultants
  // Apoorv Dubey (Manager + PMO + Consultant)
  const userApoorv = await prisma.user.create({
    data: {
      email: 'apoorv.dubey@rqsolutions.com',
      passwordHash: defaultPasswordHash,
      status: 'Active',
    }
  });

  const consultantApoorv = await prisma.consultant.create({
    data: {
      userId: userApoorv.id,
      firstName: 'Apoorv',
      lastName: 'Dubey',
      mobile: '9820699192',
      department: 'Consulting',
      designation: 'Service Delivery Head',
      ratePerMonth: 12000.0,
      profileImage: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&h=200&q=80',
    }
  });

  await prisma.userRole.createMany({
    data: [
      { userId: userApoorv.id, roleId: consultantRole.id },
      { userId: userApoorv.id, roleId: managerRole.id },
      { userId: userApoorv.id, roleId: pmoRole.id },
    ]
  });

  // Irfan Mansoori (Consultant)
  const userIrfan = await prisma.user.create({
    data: {
      email: 'irfan.mansoori@rqsolutions.com',
      passwordHash: defaultPasswordHash,
      status: 'Active',
    }
  });

  const consultantIrfan = await prisma.consultant.create({
    data: {
      userId: userIrfan.id,
      firstName: 'Irfan',
      lastName: 'Mansoori',
      mobile: '9619257545',
      department: 'Consulting',
      designation: 'Project Delivery Intern',
      ratePerMonth: 4000.0,
      profileImage: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&h=200&q=80',
    }
  });

  await prisma.userRole.create({
    data: { userId: userIrfan.id, roleId: consultantRole.id }
  });

  // Shreyash Sawant (Manager + Consultant)
  const userShreyash = await prisma.user.create({
    data: {
      email: 'shreyash.sawant@rqsolutions.com',
      passwordHash: defaultPasswordHash,
      status: 'Active',
    }
  });

  const consultantShreyash = await prisma.consultant.create({
    data: {
      userId: userShreyash.id,
      firstName: 'Shreyash',
      lastName: 'Sawant',
      mobile: '8010693950',
      department: 'Consulting',
      designation: 'Team Lead',
      ratePerMonth: 8000.0,
      profileImage: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&h=200&q=80',
    }
  });

  await prisma.userRole.createMany({
    data: [
      { userId: userShreyash.id, roleId: consultantRole.id },
      { userId: userShreyash.id, roleId: managerRole.id },
    ]
  });

  console.log('Created users and consultants.');

  // 4. Seed Customers
  const customerC034 = await prisma.customer.create({
    data: {
      id: 'C034',
      name: 'Repro India',
      category: 'IT',
      contactPerson: 'Chiranjit Bhadra',
      email: 'chiranjit.b@reproindialtd.com',
      mobile: '9820699192',
      country: 'India',
      state: 'Maharashtra',
      city: 'Mumbai',
      address: '123 Repro House, Lower Parel',
      status: 'Active',
      description: 'Major printing and publishing technology client.',
    }
  });

  const customerC032 = await prisma.customer.create({
    data: {
      id: 'C032',
      name: 'CONTINUITY & RESILIENCE',
      category: 'IT',
      contactPerson: 'Akhil Maheshwari',
      email: 'akhil.m@continuity.com',
      mobile: '8010693950',
      country: 'India',
      state: 'Maharashtra',
      city: 'Mumbai',
      status: 'Active',
    }
  });

  const customerC031 = await prisma.customer.create({
    data: {
      id: 'C031',
      name: 'Cygeniq INC',
      category: 'IT',
      contactPerson: 'Ashwini Phulkar',
      email: 'ashwini.p@cygeniq.com',
      country: 'India',
      state: 'Maharashtra',
      city: 'Mumbai',
      status: 'Active',
    }
  });

  const customerC029 = await prisma.customer.create({
    data: {
      id: 'C029',
      name: 'HDFC BANK',
      category: 'Banking',
      country: 'India',
      state: 'Maharashtra',
      city: 'Mumbai',
      status: 'Active',
    }
  });

  const customerC028 = await prisma.customer.create({
    data: {
      id: 'C028',
      name: 'CYBERCONS INFOSEC PRIVATE LIMITED',
      category: 'IT',
      contactPerson: 'Shrey Sagar',
      email: 'shrey.s@cybercons.com',
      mobile: '9619257545',
      country: 'India',
      state: 'Maharashtra',
      city: 'Mumbai',
      status: 'Active',
    }
  });

  const customerC027 = await prisma.customer.create({
    data: {
      id: 'C027',
      name: 'DDC ( Digital Developer of Cyber Security) KSA',
      category: 'IT',
      contactPerson: 'Sayed Shakeel',
      status: 'Active',
    }
  });

  const customerC024 = await prisma.customer.create({
    data: {
      id: 'C024',
      name: 'Fedbank Financial Services Limited',
      category: 'Finance',
      contactPerson: 'Harshal Harbak',
      mobile: '9773036144',
      city: 'Powai',
      status: 'Active',
    }
  });

  const customerC023 = await prisma.customer.create({
    data: {
      id: 'C023',
      name: 'Atomic Capital',
      category: 'Finance',
      contactPerson: 'Apoorv Gautam',
      mobile: '9654502795',
      city: 'Mumbai',
      status: 'Active',
    }
  });

  const customerC021 = await prisma.customer.create({
    data: {
      id: 'C021',
      name: 'L & T',
      category: 'Engineering',
      contactPerson: 'Vinit Mathur',
      mobile: '7276099423',
      city: 'Mumbai',
      status: 'Active',
    }
  });

  const customerC020 = await prisma.customer.create({
    data: {
      id: 'C020',
      name: 'CIRL',
      category: 'IT',
      contactPerson: 'Nirav Hiradhar',
      mobile: '9825290848',
      city: 'Parel',
      status: 'Active',
    }
  });

  console.log('Created customers.');

  // Create Customer-Consultant mapping (for Screenshot 5)
  await prisma.customerConsultant.createMany({
    data: [
      { customerId: 'C034', consultantId: consultantApoorv.id },
      { customerId: 'C034', consultantId: consultantIrfan.id },
    ]
  });

  // 5. Seed Projects
  const p001 = await prisma.project.create({
    data: {
      id: '001-General Activities 2025-26',
      name: '001-General Activities 2025-26',
      customerId: customerC034.id,
      startDate: new Date('2025-04-01'),
      endDate: new Date('2026-03-31'),
      billingType: 'Billable',
      projectType: 'CSMP',
      status: 'Active',
      managerId: consultantShreyash.id,
      actingManagerId: consultantApoorv.id,
      plannedEffortHours: 1152,
      salesOrderNumber: 'SO/25-26/0001',
      overheadPerPersonMonth: 0,
      description: 'Standard operational support and consulting delivery.',
    }
  });

  const p002 = await prisma.project.create({
    data: {
      id: '002-RQ ISMS Re-certification 2025-26',
      name: '002-RQ ISMS Re-certification 2025-26',
      customerId: customerC031.id,
      startDate: new Date('2025-06-01'),
      endDate: new Date('2026-05-31'),
      billingType: 'Non-Billable',
      projectType: 'Audit',
      status: 'Active',
      managerId: consultantApoorv.id,
      plannedEffortHours: 200,
      salesOrderNumber: 'SO/25-26/0002',
      overheadPerPersonMonth: 0,
      description: 'Internal security and certification audit operations.',
    }
  });

  const p249 = await prisma.project.create({
    data: {
      id: '249-Mahanagar-Gas-Limited-VCISO-SO/24-25/0020',
      name: '249-Mahanagar-Gas-Limited-VCISO-SO/24-25/0020',
      customerId: customerC032.id,
      startDate: new Date('2025-05-01'),
      endDate: new Date('2026-04-30'),
      billingType: 'Billable',
      projectType: 'Others',
      status: 'Active',
      managerId: consultantShreyash.id,
      plannedEffortHours: 500,
      salesOrderNumber: 'SO/24-25/0020',
      overheadPerPersonMonth: 0,
      description: 'Virtual CISO services mapping and advisory.',
    }
  });

  const p257 = await prisma.project.create({
    data: {
      id: '257-Srijan-CSMP(Material Plus)-SO/25-26/0018',
      name: '257-Srijan-CSMP(Material Plus)-SO/25-26/0018',
      customerId: customerC028.id,
      startDate: new Date('2025-09-01'),
      endDate: new Date('2026-08-31'),
      billingType: 'Billable',
      projectType: 'CSMP',
      status: 'Active',
      managerId: consultantApoorv.id,
      plannedEffortHours: 800,
      salesOrderNumber: 'SO/25-26/0018',
      overheadPerPersonMonth: 0,
      description: 'Comprehensive Security Management Program.',
    }
  });

  const p256 = await prisma.project.create({
    data: {
      id: '256-Cybercons-VAPT-SO/25-26/017',
      name: '256-Cybercons-VAPT-SO/25-26/017',
      customerId: customerC028.id,
      startDate: new Date('2026-05-01'),
      endDate: new Date('2026-05-15'),
      billingType: 'Billable',
      projectType: 'VA-PT',
      status: 'Active',
      managerId: consultantApoorv.id,
      plannedEffortHours: 400,
      salesOrderNumber: 'SO/25-26/017',
      overheadPerPersonMonth: 0,
      description: 'Vulnerability Assessment and Penetration Testing.',
    }
  });

  const p260 = await prisma.project.create({
    data: {
      id: '260-BLIC-BCMS Surveillance Audit- SO/25-26/021',
      name: '260-BLIC-BCMS Surveillance Audit- SO/25-26/021',
      customerId: customerC029.id,
      startDate: new Date('2025-10-01'),
      endDate: new Date('2026-09-30'),
      billingType: 'Billable',
      projectType: 'Audit',
      status: 'Active',
      managerId: consultantShreyash.id,
      plannedEffortHours: 350,
      salesOrderNumber: 'SO/25-26/021',
      overheadPerPersonMonth: 0,
      description: 'Business Continuity Management System Audit.',
    }
  });

  console.log('Created projects.');

  // Link Project Consultants
  await prisma.projectConsultant.createMany({
    data: [
      { projectId: p001.id, consultantId: consultantApoorv.id },
      { projectId: p001.id, consultantId: consultantShreyash.id },
      { projectId: p001.id, consultantId: consultantIrfan.id },
      { projectId: p257.id, consultantId: consultantApoorv.id },
      { projectId: p260.id, consultantId: consultantShreyash.id },
      { projectId: p249.id, consultantId: consultantShreyash.id },
      { projectId: p256.id, consultantId: consultantApoorv.id },
      { projectId: p256.id, consultantId: consultantShreyash.id },
    ]
  });

  // 6. Seed Sprints
  const sprint1 = await prisma.sprint.create({
    data: {
      name: 'Backlog Sprint',
      sprintCode: 'S001',
      projectId: p001.id,
      startDate: new Date('2025-04-01'),
      endDate: new Date('2025-04-15'),
      status: 'Closed',
    }
  });

  const sprint2 = await prisma.sprint.create({
    data: {
      name: 'Sprint 1',
      sprintCode: 'S002',
      projectId: p001.id,
      startDate: new Date('2025-04-16'),
      endDate: new Date('2025-04-30'),
      status: 'In Progress',
    }
  });

  const sprint3 = await prisma.sprint.create({
    data: {
      name: 'Sprint 1',
      sprintCode: 'S003',
      projectId: p257.id,
      startDate: new Date('2025-09-01'),
      endDate: new Date('2025-09-15'),
      status: 'Closed',
    }
  });

  const sprint4 = await prisma.sprint.create({
    data: {
      name: 'Sprint 2',
      sprintCode: 'S004',
      projectId: p257.id,
      startDate: new Date('2025-09-16'),
      endDate: new Date('2025-09-30'),
      status: 'In Progress',
    }
  });

  const sprint5 = await prisma.sprint.create({
    data: {
      name: '14-256-Cybercons-VAPT-SO/25-26/017-01May-15May',
      sprintCode: 'S005',
      projectId: p256.id,
      startDate: new Date('2026-05-01'),
      endDate: new Date('2026-05-15'),
      status: 'In Progress',
    }
  });

  console.log('Created sprints.');

  // 7. Seed Tasks
  const task1 = await prisma.task.create({
    data: {
      taskCode: 'P43958712',
      name: 'General Activities',
      projectId: p001.id,
      sprintId: sprint2.id,
      assignedConsultantId: consultantApoorv.id,
      startDate: new Date('2025-04-16'),
      endDate: new Date('2025-04-30'),
      status: 'IN PROGRESS',
      description: 'Managing operations and consulting tasks.',
    }
  });

  const task2 = await prisma.task.create({
    data: {
      taskCode: 'P43958713',
      name: 'RART Material Plus',
      projectId: p001.id,
      sprintId: sprint2.id,
      assignedConsultantId: consultantIrfan.id,
      startDate: new Date('2025-04-16'),
      endDate: new Date('2025-04-30'),
      status: 'IN PROGRESS',
      description: 'Risk Assessment and Remediation Tracking.',
    }
  });

  const task3 = await prisma.task.create({
    data: {
      taskCode: 'P43958714',
      name: 'VAPT Activity',
      projectId: p257.id,
      sprintId: sprint4.id,
      assignedConsultantId: consultantApoorv.id,
      startDate: new Date('2025-09-16'),
      endDate: new Date('2025-09-30'),
      status: 'IN PROGRESS',
      description: 'Vulnerability Assessment and Penetration Testing.',
    }
  });

  const task4 = await prisma.task.create({
    data: {
      taskCode: 'P43958715',
      name: 'Testing Task',
      projectId: p257.id,
      sprintId: sprint4.id,
      assignedConsultantId: consultantShreyash.id,
      startDate: new Date('2025-09-16'),
      endDate: new Date('2025-09-30'),
      status: 'IN PROGRESS',
      description: 'Validation testing of controls.',
    }
  });

  const task5 = await prisma.task.create({
    data: {
      taskCode: 'P43958716',
      name: 'Control Assessment',
      projectId: p260.id,
      assignedConsultantId: consultantShreyash.id,
      startDate: new Date('2025-10-01'),
      endDate: new Date('2025-10-15'),
      status: 'IN PROGRESS',
      description: 'Audit control checklists.',
    }
  });

  const task6 = await prisma.task.create({
    data: {
      taskCode: 'P42226556',
      name: 'Narayan Bhargava Group - VAPT & Reporting',
      projectId: p256.id,
      sprintId: sprint5.id,
      assignedConsultantId: consultantApoorv.id,
      startDate: new Date('2026-05-01'),
      endDate: new Date('2026-05-15'),
      status: 'TO DO',
      description: 'Narayan Bhargava Group - VAPT & Reporting task for Cybercons.',
      taskType: 'External',
      billingType: 'Billable',
      plannedEffort: 0,
      actualEffort: 0,
      totalEffort: 0,
      completedEffort: 0,
      priority: '',
      category: ''
    }
  });

  console.log('Created tasks.');

  // Create Task Histories
  await prisma.taskHistory.createMany({
    data: [
      { taskId: task1.id, oldStatus: 'TO DO', newStatus: 'IN PROGRESS', changedById: userApoorv.id, changedAt: new Date('2025-04-16') },
      { taskId: task2.id, oldStatus: 'TO DO', newStatus: 'IN PROGRESS', changedById: userShreyash.id, changedAt: new Date('2025-04-16') },
      { taskId: task3.id, oldStatus: 'TO DO', newStatus: 'IN PROGRESS', changedById: userApoorv.id, changedAt: new Date('2025-09-16') },
      { taskId: task4.id, oldStatus: 'TO DO', newStatus: 'IN PROGRESS', changedById: userShreyash.id, changedAt: new Date('2025-09-16') },
      { taskId: task5.id, oldStatus: 'TO DO', newStatus: 'IN PROGRESS', changedById: userShreyash.id, changedAt: new Date('2025-10-01') },
      { taskId: task6.id, oldStatus: 'NONE', newStatus: 'TO DO', changedById: userApoorv.id, changedAt: new Date('2026-05-01') },
    ]
  });

  // 8. Seed Time Logs
  // Org totals needed: General Activities = 345, Material Plus = 37, BCMS Audit = 50, Mahanagar Gas = 1.
  // Apoorv (logged-in Manager) personal total needed: 48 Hours.
  // Apoorv personal split: 37 hours on Material Plus (Project 257) and 11 hours on General Activities (Project 001).
  // Total Apoorv = 48 Hours.
  // The remaining hours are logged by Irfan and Shreyash:
  // General Activities (Project 001): 345 hours total. Apoorv logged 11. Irfan logged 334.
  // Material Plus (Project 257): 37 hours total. Apoorv logged 37.
  // BCMS Audit (Project 260): 50 hours total. Shreyash logged 50.
  // Mahanagar Gas (Project 249): 1 hour total. Shreyash logged 1.
  
  await prisma.timeLog.createMany({
    data: [
      // Apoorv personal logs (Total = 48)
      { projectId: p257.id, sprintId: sprint4.id, taskId: task3.id, consultantId: consultantApoorv.id, hours: 37.0, logDate: new Date('2025-09-20'), description: 'VAPT Execution and documentation.' },
      { projectId: p001.id, sprintId: sprint2.id, taskId: task1.id, consultantId: consultantApoorv.id, hours: 11.0, logDate: new Date('2025-04-20'), description: 'Initial governance meetings.' },
      
      // Irfan logs (to fulfill General Activities = 345 total. Apoorv 11 + Irfan 334 = 345)
      { projectId: p001.id, sprintId: sprint2.id, taskId: task2.id, consultantId: consultantIrfan.id, hours: 150.0, logDate: new Date('2025-04-22'), description: 'Risk assessment mapping.' },
      { projectId: p001.id, sprintId: sprint2.id, taskId: task2.id, consultantId: consultantIrfan.id, hours: 184.0, logDate: new Date('2025-04-25'), description: 'Audit support and follow-ups.' },

      // Shreyash logs (BCMS Audit = 50, Mahanagar Gas = 1)
      { projectId: p260.id, taskId: task5.id, consultantId: consultantShreyash.id, hours: 50.0, logDate: new Date('2025-10-05'), description: 'Surveillance Audit and checklists.' },
      { projectId: p249.id, consultantId: consultantShreyash.id, hours: 1.0, logDate: new Date('2025-05-15'), description: 'Brief virtual CISO call.' },
    ]
  });

  // 9. Seed Notifications
  await prisma.notification.createMany({
    data: [
      { userId: userApoorv.id, message: 'You have been assigned to project: 257-Srijan-CSMP(Material Plus)', readStatus: false },
      { userId: userApoorv.id, message: 'Task "VAPT Activity" status changed to IN PROGRESS', readStatus: false },
      { userId: userIrfan.id, message: 'Task "RART Material Plus" assigned to you by Shreyash Sawant', readStatus: false },
    ]
  });

  console.log('Seeded time logs and notifications successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
