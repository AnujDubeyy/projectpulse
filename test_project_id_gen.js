const API_BASE = 'http://localhost:4000/api';
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function runTests() {
  console.log('--- STARTING PROJECT ID GEN & SO VALIDATION TESTS ---');

  // Set PMO user password in database to ensure it's password123
  console.log('Setting PMO user password in database...');
  const hash = await bcrypt.hash('password123', 10);
  await prisma.user.update({
    where: { email: 'apoorv.dubey@rqsolutions.com' },
    data: { passwordHash: hash }
  });

  // 1. Log in as PMO
  console.log('\n[1] Logging in as PMO (apoorv.dubey@rqsolutions.com)...');
  const pmoLoginRes = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'apoorv.dubey@rqsolutions.com', password: 'password123' })
  });
  if (!pmoLoginRes.ok) throw new Error('PMO login failed');
  const { token: pmoToken } = await pmoLoginRes.json();
  console.log('PMO login success!');

  // Fetch consultants dynamically to get valid manager/actingManager IDs
  const consultantsRes = await fetch(`${API_BASE}/consultants`, {
    headers: { 'Authorization': `Bearer ${pmoToken}` }
  });
  const consultants = await consultantsRes.json();
  const apoorv = consultants.find(c => c.email === 'apoorv.dubey@rqsolutions.com');
  const managerId = apoorv ? apoorv.id : (consultants[0] ? consultants[0].id : 26);
  const actingManagerId = apoorv ? apoorv.id : (consultants[0] ? consultants[0].id : 26);

  // 2. Create a Billable project without Sales Order Number (should return 400)
  console.log('\n[2] Testing Billable project creation without SO Number (expecting 400)...');
  const createBillableNoSoRes = await fetch(`${API_BASE}/projects`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${pmoToken}`
    },
    body: JSON.stringify({
      name: 'Billable Proj No SO',
      customerId: 'C001',
      startDate: '2026-06-09T00:00:00.000Z',
      endDate: '2026-07-03T00:00:00.000Z',
      billingType: 'Billable',
      projectType: 'CSMP',
      status: 'Active',
      managerId,
      actingManagerId
    })
  });
  console.log('Response status:', createBillableNoSoRes.status);
  const createBillableNoSoData = await createBillableNoSoRes.json();
  console.log('Response data:', createBillableNoSoData);
  if (createBillableNoSoRes.status !== 400) {
    throw new Error('Expected 400 for Billable project creation without SO Number');
  }

  // 3. Create a Billable project with Sales Order Number
  console.log('\n[3] Testing Billable project creation with SO Number (expecting 200)...');
  const createBillableRes = await fetch(`${API_BASE}/projects`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${pmoToken}`
    },
    body: JSON.stringify({
      name: 'Billable Proj With SO',
      customerId: 'C001',
      startDate: '2026-06-09T00:00:00.000Z',
      endDate: '2026-07-03T00:00:00.000Z',
      billingType: 'Billable',
      projectType: 'CSMP',
      status: 'Active',
      managerId,
      actingManagerId,
      salesOrderNumber: 'SO-101-BILLABLE'
    })
  });
  console.log('Response status:', createBillableRes.status);
  const billableProj = await createBillableRes.json();
  console.log('Created project details:', billableProj);
  if (createBillableRes.status !== 200) {
    throw new Error('Expected 200 for Billable project creation');
  }
  if (!billableProj.id.match(/^P\d+/)) {
    throw new Error(`Expected generated project ID starting with P. Got: ${billableProj.id}`);
  }
  if (billableProj.salesOrderNumber !== 'SO-101-BILLABLE') {
    throw new Error(`Expected salesOrderNumber to be "SO-101-BILLABLE". Got: ${billableProj.salesOrderNumber}`);
  }

  // Extract counter from the generated ID
  const billableCounter = parseInt(billableProj.id.match(/^P(\d+)/)[1], 10);
  console.log('Generated counter for billable project:', billableCounter);

  // 4. Create a Non-Billable project (expecting 200)
  console.log('\n[4] Testing Non-Billable project creation (expecting 200)...');
  const createNonBillableRes = await fetch(`${API_BASE}/projects`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${pmoToken}`
    },
    body: JSON.stringify({
      name: 'Non-Billable Test Proj',
      customerId: 'C001',
      startDate: '2026-06-09T00:00:00.000Z',
      endDate: '2026-07-03T00:00:00.000Z',
      billingType: 'Non-Billable',
      projectType: 'CSMP',
      status: 'Active',
      managerId,
      actingManagerId
    })
  });
  console.log('Response status:', createNonBillableRes.status);
  const nonBillableProj = await createNonBillableRes.json();
  console.log('Created project details:', nonBillableProj);
  if (createNonBillableRes.status !== 200) {
    throw new Error('Expected 200 for Non-Billable project creation');
  }
  const nonBillableCounter = parseInt(nonBillableProj.id.match(/^P(\d+)/)[1], 10);
  console.log('Generated counter for non-billable project:', nonBillableCounter);
  if (nonBillableProj.salesOrderNumber !== `Non-Billable${nonBillableCounter}`) {
    throw new Error(`Expected salesOrderNumber to be "Non-Billable${nonBillableCounter}". Got: ${nonBillableProj.salesOrderNumber}`);
  }

  // 5. Test updating Billable project with invalid SO number (expecting 400)
  console.log('\n[5] Testing Billable project update with empty/null SO Number (expecting 400)...');
  const updateBillableRes = await fetch(`${API_BASE}/projects/${billableProj.id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${pmoToken}`
    },
    body: JSON.stringify({
      salesOrderNumber: ''
    })
  });
  console.log('Response status:', updateBillableRes.status);
  if (updateBillableRes.status !== 400) {
    throw new Error('Expected 400 when updating Billable project to empty Sales Order Number');
  }

  // 6. Test updating Billable project to Non-Billable (should auto-generate Non-Billable+counter as SO Number)
  console.log('\n[6] Testing project update from Billable to Non-Billable (expecting SO number to auto-generate)...');
  const updateToNonBillableRes = await fetch(`${API_BASE}/projects/${billableProj.id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${pmoToken}`
    },
    body: JSON.stringify({
      billingType: 'Non-Billable'
    })
  });
  console.log('Response status:', updateToNonBillableRes.status);
  const updatedProj = await updateToNonBillableRes.json();
  console.log('Updated project details:', updatedProj);
  if (updateToNonBillableRes.status !== 200) {
    throw new Error('Expected 200 when updating billing type');
  }
  if (updatedProj.salesOrderNumber !== `Non-Billable${billableCounter}`) {
    throw new Error(`Expected updated salesOrderNumber to be "Non-Billable${billableCounter}". Got: ${updatedProj.salesOrderNumber}`);
  }

  // 7. Cleanup
  console.log('\n[7] Cleaning up test projects...');
  await prisma.sprint.deleteMany({
    where: { projectId: { in: [billableProj.id, nonBillableProj.id] } }
  });
  await prisma.project.deleteMany({
    where: { id: { in: [billableProj.id, nonBillableProj.id] } }
  });
  console.log('Database cleaned!');

  console.log('\n✅ ALL INTEGRATION TESTS PASSED SUCCESSFULLY! ✅');
}

runTests().catch(e => {
  console.error('\n❌ TEST SUITE FAILED WITH ERROR:', e);
  process.exit(1);
}).finally(() => prisma.$disconnect());
