const API_BASE = 'http://localhost:4000/api';

async function testFullSuite() {
  console.log('--- STARTING CONSULTANTS API TEST SUITE ---');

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

  // 2. Create a new consultant
  const uniqueEmail = `test.user.${Date.now()}@rqsolutions.com`;
  const uniqueFirstName = `Testy${Date.now()}`;
  console.log(`\n[2] Creating test consultant with email: ${uniqueEmail}`);
  const createRes = await fetch(`${API_BASE}/consultants`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${pmoToken}`
    },
    body: JSON.stringify({
      email: uniqueEmail,
      password: 'testPassword123',
      firstName: uniqueFirstName,
      lastName: 'McTester',
      mobile: '9876543210',
      department: 'Engineering',
      designation: 'Staff Engineer',
      ratePerMonth: 15000,
      status: 'Active',
      roles: ['Consultant']
    })
  });

  const createData = await createRes.json();
  console.log('Create response status:', createRes.status);
  console.log('Create response data:', createData);
  if (createRes.status !== 200) throw new Error('Failed to create consultant');

  const createdId = createData.id;

  // 3. Attempt duplicate email creation (should fail)
  console.log(`\n[3] Attempting duplicate creation with email: ${uniqueEmail}`);
  const duplicateRes = await fetch(`${API_BASE}/consultants`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${pmoToken}`
    },
    body: JSON.stringify({
      email: uniqueEmail,
      password: 'anotherPassword',
      firstName: 'DupFirst',
      lastName: 'DupLast',
      status: 'Active',
      roles: ['Consultant']
    })
  });
  console.log('Duplicate response status (expect 400):', duplicateRes.status);
  const dupData = await duplicateRes.json();
  console.log('Duplicate error message:', dupData.error);
  if (duplicateRes.status !== 400) throw new Error('Duplicate creation check failed to return 400');

  // 4. Verification of scoping rules
  // [A] Manager scoping check (should see all consultants)
  console.log('\n[4A] Logging in as Manager (shreyash.sawant@rqsolutions.com)...');
  const managerLoginRes = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'shreyash.sawant@rqsolutions.com', password: 'password123' })
  });
  if (!managerLoginRes.ok) throw new Error('Manager login failed');
  const { token: managerToken } = await managerLoginRes.json();

  console.log('Querying all consultants as Manager...');
  const managerQueryRes = await fetch(`${API_BASE}/consultants`, {
    headers: { 'Authorization': `Bearer ${managerToken}` }
  });
  const managerQueryList = await managerQueryRes.json();
  console.log(`Manager saw ${managerQueryList.length} consultants.`);
  if (managerQueryList.length <= 1) throw new Error('Manager scoping check failed: Manager only saw one record');

  // [B] Consultant scoping check (should only see self)
  console.log('\n[4B] Logging in as newly created Consultant...');
  const consultantLoginRes = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: uniqueEmail, password: 'testPassword123' })
  });
  if (!consultantLoginRes.ok) throw new Error('New consultant login failed');
  const { token: consultantToken } = await consultantLoginRes.json();

  console.log('Querying all consultants as newly created Consultant...');
  const consultantQueryRes = await fetch(`${API_BASE}/consultants`, {
    headers: { 'Authorization': `Bearer ${consultantToken}` }
  });
  const consultantQueryList = await consultantQueryRes.json();
  console.log(`Consultant saw ${consultantQueryList.length} consultants.`);
  console.log('Records returned:', consultantQueryList);
  if (consultantQueryList.length !== 1 || consultantQueryList[0].id !== createdId) {
    throw new Error('Consultant scoping check failed: Consultant saw more than their own profile');
  }

  // 5. Dynamic search filters check
  console.log('\n[5] Dynamic search filter checking as PMO...');
  
  // Status check ACTIVE
  const activeRes = await fetch(`${API_BASE}/consultants?status=ACTIVE`, {
    headers: { 'Authorization': `Bearer ${pmoToken}` }
  });
  const activeList = await activeRes.json();
  console.log(`Active count: ${activeList.length}`);
  
  // Search by Email ID
  const searchByEmailRes = await fetch(`${API_BASE}/consultants?searchBy=Email+ID&query=${uniqueEmail}`, {
    headers: { 'Authorization': `Bearer ${pmoToken}` }
  });
  const searchByEmailList = await searchByEmailRes.json();
  console.log(`Search by Email count (expect 1): ${searchByEmailList.length}`);
  if (searchByEmailList.length !== 1 || searchByEmailList[0].id !== createdId) {
    throw new Error('Search by Email ID filter failed');
  }

  // Search by First Name
  const searchByFirstNameRes = await fetch(`${API_BASE}/consultants?searchBy=First+Name&query=${uniqueFirstName}`, {
    headers: { 'Authorization': `Bearer ${pmoToken}` }
  });
  const searchByFirstNameList = await searchByFirstNameRes.json();
  console.log(`Search by First Name count (expect 1): ${searchByFirstNameList.length}`);
  if (searchByFirstNameList.length !== 1 || searchByFirstNameList[0].id !== createdId) {
    throw new Error('Search by First Name filter failed');
  }

  // 6. Soft delete check
  console.log(`\n[6] Soft deleting newly created consultant ID: ${createdId}`);
  const deleteRes = await fetch(`${API_BASE}/consultants/${createdId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${pmoToken}`
    },
    body: JSON.stringify({
      email: uniqueEmail,
      firstName: uniqueFirstName,
      lastName: 'McTester',
      status: 'Deleted',
      roles: ['Consultant']
    })
  });
  console.log('Soft delete response status:', deleteRes.status);
  const deleteData = await deleteRes.json();
  console.log('Soft delete response data status field:', deleteData.status);
  if (deleteData.status !== 'Deleted') throw new Error('Soft delete failed to set status to Deleted');

  // Verify under DELETED filter
  console.log('Querying under DELETED filter...');
  const deletedQueryRes = await fetch(`${API_BASE}/consultants?status=DELETED`, {
    headers: { 'Authorization': `Bearer ${pmoToken}` }
  });
  const deletedQueryList = await deletedQueryRes.json();
  const foundDeleted = deletedQueryList.find(c => c.id === createdId);
  console.log('Found deleted consultant in DELETED list:', !!foundDeleted);
  if (!foundDeleted) throw new Error('Newly soft-deleted consultant not found in DELETED status filter list');

  console.log('\n--- ALL TESTS COMPLETED SUCCESSFULLY WITH ZERO ERRORS ---');
}

testFullSuite().catch(e => {
  console.error('\n❌ TEST SUITE FAILED WITH ERROR:', e);
  process.exit(1);
});
