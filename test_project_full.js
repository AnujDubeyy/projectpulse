const API_BASE = 'http://localhost:4000/api';

async function testProjectsSuite() {
  console.log('--- STARTING PROJECTS API TEST SUITE ---');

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
  const shreyash = consultants.find(c => c.email === 'shreyash.sawant@rqsolutions.com');
  const apoorv = consultants.find(c => c.email === 'apoorv.dubey@rqsolutions.com');
  const managerId = shreyash ? shreyash.id : (consultants[0] ? consultants[0].id : 1);
  const actingManagerId = apoorv ? apoorv.id : (consultants[0] ? consultants[0].id : 1);

  // 2. Create a new project
  const uniqueProjId = `PROJ-TEST-${Date.now()}`;
  console.log(`\n[2] Creating test project with ID: ${uniqueProjId}`);
  const createRes = await fetch(`${API_BASE}/projects`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${pmoToken}`
    },
    body: JSON.stringify({
      id: uniqueProjId,
      name: 'E2E Testing Project Name',
      customerId: 'C034',
      startDate: '2026-04-01T00:00:00.000Z',
      endDate: '2026-09-30T00:00:00.000Z',
      billingType: 'Billable',
      projectType: 'CSMP',
      status: 'Active',
      managerId, // Shreyash (Manager)
      actingManagerId, // Apoorv (Manager/PMO)
      plannedEffortHours: 100,
      salesOrderNumber: 'SO-TEST-123',
      overheadPerPersonMonth: 200,
      description: 'Dynamic testing description'
    })
  });

  const createData = await createRes.json();
  console.log('Create response status:', createRes.status);
  console.log('Create response data name:', createData.name);
  if (createRes.status !== 200) throw new Error('Failed to create project');

  // 3. Attempt duplicate project ID creation (should return 400)
  console.log(`\n[3] Attempting duplicate creation with same ID: ${uniqueProjId}`);
  const duplicateRes = await fetch(`${API_BASE}/projects`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${pmoToken}`
    },
    body: JSON.stringify({
      id: uniqueProjId,
      name: 'Duplicate project',
      customerId: 'C034',
      startDate: '2026-04-01T00:00:00.000Z',
      endDate: '2026-09-30T00:00:00.000Z',
      billingType: 'Billable',
      projectType: 'CSMP',
      status: 'Active',
      managerId
    })
  });
  console.log('Duplicate response status (expect 400):', duplicateRes.status);
  const dupData = await duplicateRes.json();
  console.log('Duplicate error message:', dupData.error);
  if (duplicateRes.status !== 400) throw new Error('Duplicate creation check failed to return 400');

  // 4. Verification of PMO editing authorization
  console.log(`\n[4] Editing project as PMO...`);
  const pmoEditRes = await fetch(`${API_BASE}/projects/${encodeURIComponent(uniqueProjId)}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${pmoToken}`
    },
    body: JSON.stringify({
      name: 'E2E Testing Project Name - Edited by PMO',
      customerId: 'C034',
      billingType: 'Billable',
      projectType: 'CSMP',
      status: 'Inactive',
      managerId,
      plannedEffortHours: 150
    })
  });
  console.log('PMO edit response status:', pmoEditRes.status);
  const pmoEditData = await pmoEditRes.json();
  console.log('PMO edit response data name:', pmoEditData.name);
  console.log('PMO edit response data status:', pmoEditData.status);
  console.log('PMO edit response data planned effort:', pmoEditData.plannedEffortHours);
  if (pmoEditRes.status !== 200 || pmoEditData.status !== 'Inactive') {
    throw new Error('PMO edit check failed');
  }

  // 5. Verification of Manager editing authorization
  console.log('\n[5] Logging in as Manager (shreyash.sawant@rqsolutions.com)...');
  const managerLoginRes = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'shreyash.sawant@rqsolutions.com', password: 'password123' })
  });
  if (!managerLoginRes.ok) throw new Error('Manager login failed');
  const { token: managerToken } = await managerLoginRes.json();

  console.log('Editing project as Manager...');
  const managerEditRes = await fetch(`${API_BASE}/projects/${encodeURIComponent(uniqueProjId)}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${managerToken}`
    },
    body: JSON.stringify({
      name: 'E2E Testing Project Name - Edited by Manager',
      customerId: 'C034',
      billingType: 'Billable',
      projectType: 'CSMP',
      status: 'Active',
      managerId
    })
  });
  console.log('Manager edit response status:', managerEditRes.status);
  const managerEditData = await managerEditRes.json();
  console.log('Manager edit response data status:', managerEditData.status);
  if (managerEditRes.status !== 200 || managerEditData.status !== 'Active') {
    throw new Error('Manager edit check failed');
  }

  // 6. Dynamic search filters check
  console.log('\n[6] Dynamic search filter checking...');
  const listActiveRes = await fetch(`${API_BASE}/projects?status=ACTIVE`, {
    headers: { 'Authorization': `Bearer ${pmoToken}` }
  });
  const listActive = await listActiveRes.json();
  const foundInActive = listActive.find(proj => proj.id === uniqueProjId);
  console.log(`Querying status ACTIVE. Found test project:`, !!foundInActive);
  if (!foundInActive) throw new Error('Failed to find created active project in list query with status=ACTIVE');

  // Change project to CLOSED and query under CLOSED filter
  console.log('Setting project status to Closed...');
  await fetch(`${API_BASE}/projects/${encodeURIComponent(uniqueProjId)}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${pmoToken}`
    },
    body: JSON.stringify({
      name: 'E2E Testing Project Name',
      customerId: 'C034',
      billingType: 'Billable',
      projectType: 'CSMP',
      status: 'Closed',
      managerId
    })
  });

  const listClosedRes = await fetch(`${API_BASE}/projects?status=CLOSED`, {
    headers: { 'Authorization': `Bearer ${pmoToken}` }
  });
  const listClosed = await listClosedRes.json();
  const foundInClosed = listClosed.find(proj => proj.id === uniqueProjId);
  console.log(`Querying status CLOSED. Found test project:`, !!foundInClosed);
  if (!foundInClosed) throw new Error('Failed to find project in status=CLOSED filter list');

  console.log('\n--- ALL PROJECTS API TESTS COMPLETED SUCCESSFULLY WITH ZERO ERRORS ---');
}

testProjectsSuite().catch(e => {
  console.error('\n❌ PROJECTS API TEST SUITE FAILED WITH ERROR:', e);
  process.exit(1);
});
