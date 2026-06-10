const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
const path = require('path');

const prisma = new PrismaClient();
const app = express();
const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'projectpulse_secret_key_2026';

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Serve local third-party vendor assets from node_modules
app.use('/vendor/react', express.static(path.join(__dirname, 'node_modules/react/umd')));
app.use('/vendor/react-dom', express.static(path.join(__dirname, 'node_modules/react-dom/umd')));
app.use('/vendor/htm', express.static(path.join(__dirname, 'node_modules/htm/dist')));
app.use('/vendor/lucide', express.static(path.join(__dirname, 'node_modules/lucide/dist/umd')));

app.use(express.static(path.join(__dirname, 'public')));

// Authentication Middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) return res.status(401).json({ error: 'Access token missing' });

  jwt.verify(token, JWT_SECRET, async (err, decoded) => {
    if (err) return res.status(403).json({ error: 'Invalid or expired token' });
    try {
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId }
      });
      if (!user || user.status !== 'Active') {
        return res.status(401).json({ error: 'User session has expired or is invalid. Please log in again.' });
      }
      req.user = decoded;
      next();
    } catch (e) {
      return res.status(500).json({ error: 'Authentication database error' });
    }
  });
};

// --- AUTHENTICATION ROUTES ---

// Login API
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        roles: { include: { role: true } },
        consultant: true,
      },
    });

    if (!user || user.status !== 'Active') {
      return res.status(401).json({ error: 'Invalid email credentials or inactive account' });
    }

    const validPassword = await bcrypt.compare(password, user.passwordHash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid password' });
    }

    // Map roles list
    const rolesList = user.roles.map(ur => ur.role.name);
    
    // Sign JWT
    const token = jwt.sign(
      {
        userId: user.id,
        email: user.email,
        roles: rolesList,
        consultantId: user.consultant ? user.consultant.id : null,
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        roles: rolesList,
        consultant: user.consultant ? {
          id: user.consultant.id,
          firstName: user.consultant.firstName,
          lastName: user.consultant.lastName,
          mobile: user.consultant.mobile,
          department: user.consultant.department,
          designation: user.consultant.designation,
          ratePerMonth: user.consultant.ratePerMonth,
          profileImage: user.consultant.profileImage,
        } : null,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server authentication error' });
  }
});

// --- DASHBOARD ANALYTICS ---
app.get('/api/dashboard', authenticateToken, async (req, res) => {
  try {
    const activeRole = req.query.role || req.user.roles[0];
    const consultantId = req.user.consultantId;

    let projectCount = 0;
    let sprintCount = 0;
    let taskCount = 0;
    let totalHoursLogged = 0;
    let taskStatusCounts = { 'TO DO': 0, 'IN PROGRESS': 0, 'DONE': 0 };
    let projectVsTime = [];

    if (activeRole === 'Consultant' && consultantId) {
      // Consultant sees only their assigned metrics
      projectCount = await prisma.project.count({
        where: { consultants: { some: { consultantId } } }
      });
      sprintCount = await prisma.sprint.count({
        where: { project: { consultants: { some: { consultantId } } } }
      });
      taskCount = await prisma.task.count({
        where: { assignedConsultantId: consultantId }
      });
      
      const hoursAgg = await prisma.timeLog.aggregate({
        _sum: { hours: true },
        where: { consultantId }
      });
      totalHoursLogged = hoursAgg._sum.hours || 0;

      // Task status count for personal tasks
      const personalTasks = await prisma.task.groupBy({
        by: ['status'],
        _count: true,
        where: { assignedConsultantId: consultantId }
      });
      personalTasks.forEach(g => {
        const s = g.status.toUpperCase();
        if (taskStatusCounts[s] !== undefined) {
          taskStatusCounts[s] = g._count;
        }
      });

      // Project Vs Time for active projects the consultant is involved in
      const activeProjects = await prisma.project.findMany({
        where: {
          status: 'Active',
          consultants: { some: { consultantId } }
        },
        include: {
          customer: true,
          consultants: {
            include: {
              consultant: {
                include: {
                  user: true
                }
              }
            }
          },
          timeLogs: true
        }
      });

      projectVsTime = activeProjects.map(p => {
        const totalHours = p.timeLogs.reduce((sum, l) => sum + l.hours, 0);
        const myHours = p.timeLogs
          .filter(l => l.consultantId === consultantId)
          .reduce((sum, l) => sum + l.hours, 0);

        const consultantsInvolved = p.consultants.map(pc => ({
          id: pc.consultant.id,
          firstName: pc.consultant.firstName,
          lastName: pc.consultant.lastName,
          email: pc.consultant.user.email,
          designation: pc.consultant.designation || 'Consultant'
        }));

        return {
          projectId: p.id,
          projectName: p.name,
          startDate: p.startDate,
          endDate: p.endDate,
          hours: totalHours,
          totalHours,
          myHours,
          consultants: consultantsInvolved,
          customerSignOff: p.customer ? p.customer.signOff : 'No'
        };
      });

    } else {
      // Managers and PMO see global org metrics
      projectCount = await prisma.project.count();
      sprintCount = await prisma.sprint.count();
      taskCount = await prisma.task.count();

      const hoursAgg = await prisma.timeLog.aggregate({
        _sum: { hours: true }
      });
      totalHoursLogged = hoursAgg._sum.hours || 0;

      // Task status counts global
      const globalTasks = await prisma.task.groupBy({
        by: ['status'],
        _count: true
      });
      globalTasks.forEach(g => {
        const s = g.status.toUpperCase();
        if (taskStatusCounts[s] !== undefined) {
          taskStatusCounts[s] = g._count;
        }
      });

      // Global Project Vs Time (every active project's sum)
      const allActiveProjects = await prisma.project.findMany({
        where: { status: 'Active' },
        include: {
          customer: true,
          consultants: {
            include: {
              consultant: {
                include: {
                  user: true
                }
              }
            }
          },
          timeLogs: true
        }
      });
      
      projectVsTime = allActiveProjects.map(p => {
        const totalHours = p.timeLogs.reduce((sum, l) => sum + l.hours, 0);
        const myHours = p.timeLogs
          .filter(l => l.consultantId === consultantId)
          .reduce((sum, l) => sum + l.hours, 0);

        const consultantsInvolved = p.consultants.map(pc => ({
          id: pc.consultant.id,
          firstName: pc.consultant.firstName,
          lastName: pc.consultant.lastName,
          email: pc.consultant.user.email,
          designation: pc.consultant.designation || 'Consultant'
        }));

        return {
          projectId: p.id,
          projectName: p.name,
          startDate: p.startDate,
          endDate: p.endDate,
          hours: totalHours,
          totalHours,
          myHours,
          consultants: consultantsInvolved,
          customerSignOff: p.customer ? p.customer.signOff : 'No'
        };
      });
    }

    res.json({
      projects: projectCount,
      sprints: sprintCount,
      tasks: taskCount,
      timeSpent: totalHoursLogged,
      projectVsTime,
      taskStatus: [
        { status: 'TO DO', count: taskStatusCounts['TO DO'] },
        { status: 'IN PROGRESS', count: taskStatusCounts['IN PROGRESS'] },
        { status: 'DONE', count: taskStatusCounts['DONE'] },
      ]
    });
  } catch (error) {
    console.error('Dashboard analytical error:', error);
    res.status(500).json({ error: 'Server database aggregation error' });
  }
});

// --- CUSTOMER MODULE ROUTES ---

// List Customers with Filters
app.get('/api/customers', authenticateToken, async (req, res) => {
  const { status, searchBy, query } = req.query;
  const isPMO = req.user.roles.includes('PMO');
  let whereClause = {};
  
  if (status && status !== 'ALL') {
    if (status.toUpperCase() === 'ACTIVE') {
      whereClause.status = 'Active';
    } else if (status.toUpperCase() === 'INACTIVE') {
      whereClause.status = 'Inactive';
    } else if (status.toUpperCase() === 'DELETED') {
      whereClause.status = 'Deleted';
    } else {
      whereClause.status = status;
    }
  }

  if (query && searchBy) {
    const qStr = String(query).toLowerCase();
    if (searchBy === 'Customer ID') {
      whereClause.id = { contains: qStr };
    } else if (searchBy === 'Customer Name') {
      whereClause.name = { contains: qStr };
    } else if (searchBy === 'Contact Person') {
      whereClause.contactPerson = { contains: qStr };
    } else if (searchBy === 'All') {
      whereClause.OR = [
        { id: { contains: qStr } },
        { name: { contains: qStr } },
        { contactPerson: { contains: qStr } },
      ];
    }
  }

  // Security bounds for non-PMO users (Managers & Consultants)
  if (!isPMO) {
    try {
      const staffedProjects = await prisma.projectConsultant.findMany({
        where: { consultantId: req.user.consultantId },
        select: { projectId: true }
      });
      const managedProjects = await prisma.project.findMany({
        where: {
          OR: [
            { managerId: req.user.consultantId },
            { actingManagerId: req.user.consultantId }
          ]
        },
        select: { id: true }
      });
      const projectIds = Array.from(new Set([
        ...staffedProjects.map(p => p.projectId),
        ...managedProjects.map(p => p.id)
      ]));

      const activeProjects = await prisma.project.findMany({
        where: { id: { in: projectIds } },
        select: { customerId: true }
      });
      const allowedCustomerIds = Array.from(new Set(activeProjects.map(p => p.customerId)));

      // Scoping filter
      whereClause.id = { in: allowedCustomerIds };
    } catch (err) {
      console.error('Customer scoping resolution error:', err);
      return res.status(500).json({ error: 'Authorization resolution failed' });
    }
  }

  try {
    const list = await prisma.customer.findMany({
      where: whereClause,
      orderBy: { id: 'asc' }
    });
    res.json(list);
  } catch (error) {
    console.error('List customers error:', error);
    res.status(500).json({ error: 'Server listing database error' });
  }
});

// View Customer Details
app.get('/api/customers/:id', authenticateToken, async (req, res) => {
  const isPMO = req.user.roles.includes('PMO');

  try {
    const customer = await prisma.customer.findUnique({
      where: { id: req.params.id }
    });
    if (!customer) return res.status(404).json({ error: 'Customer not found' });

    // Scoping check for non-PMO
    if (!isPMO) {
      const staffedProjects = await prisma.projectConsultant.findMany({
        where: { consultantId: req.user.consultantId },
        select: { projectId: true }
      });
      const managedProjects = await prisma.project.findMany({
        where: {
          OR: [
            { managerId: req.user.consultantId },
            { actingManagerId: req.user.consultantId }
          ]
        },
        select: { id: true }
      });
      const projectIds = Array.from(new Set([
        ...staffedProjects.map(p => p.projectId),
        ...managedProjects.map(p => p.id)
      ]));

      const activeProjects = await prisma.project.findMany({
        where: { id: { in: projectIds } },
        select: { customerId: true }
      });
      const allowedCustomerIds = Array.from(new Set(activeProjects.map(p => p.customerId)));

      if (!allowedCustomerIds.includes(req.params.id)) {
        return res.status(403).json({ error: 'Unauthorized. You can only view customers for whom you are working.' });
      }
    }

    res.json(customer);
  } catch (error) {
    res.status(500).json({ error: 'Server fetching error' });
  }
});

// View Customer Consultant List Tab mapping
app.get('/api/customers/:id/consultants', authenticateToken, async (req, res) => {
  try {
    const mappings = await prisma.customerConsultant.findMany({
      where: { customerId: req.params.id },
      include: {
        consultant: {
          include: {
            user: true
          }
        }
      }
    });

    const consultants = mappings.map(m => ({
      id: m.consultant.id,
      email: m.consultant.user.email,
      firstName: m.consultant.firstName,
      lastName: m.consultant.lastName,
      designation: m.consultant.designation,
      department: m.consultant.department,
      status: m.consultant.status
    }));

    res.json(consultants);
  } catch (error) {
    console.error('Customer consultants mapping error:', error);
    res.status(500).json({ error: 'Server mapping fetch error' });
  }
});

// Create Customer (PMO only)
app.post('/api/customers', authenticateToken, async (req, res) => {
  if (!req.user.roles.includes('PMO')) {
    return res.status(403).json({ error: 'Unauthorized. PMO role required.' });
  }

  const { id, name, category, contactPerson, email, mobile, country, state, city, address, status, description, consultantIds, signOff } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'Customer Name is required' });
  }

  if (id && id.trim().toUpperCase() === 'RAPIDO') {
    return res.status(400).json({ error: 'Customer ID cannot be RAPIDO.' });
  }

  if (!consultantIds || !Array.isArray(consultantIds) || consultantIds.length === 0) {
    return res.status(400).json({ error: 'Every customer must be matched with at least one consultant' });
  }

  try {
    let generatedId = '';
    if (id && id.trim()) {
      const trimmedId = id.trim();
      const existing = await prisma.customer.findUnique({ where: { id: trimmedId } });
      if (existing) {
        return res.status(400).json({ error: 'Customer ID is already in use' });
      }
      generatedId = trimmedId;
    } else {
      // Generate unique Customer ID by the site itself (e.g. C035)
      const customers = await prisma.customer.findMany({
        select: { id: true }
      });

      let maxNum = 0;
      customers.forEach(c => {
        if (c.id && c.id.startsWith('C')) {
          const numStr = c.id.slice(1);
          const parsed = parseInt(numStr, 10);
          if (!isNaN(parsed) && parsed > maxNum) {
            maxNum = parsed;
          }
        }
      });

      const nextNum = maxNum + 1;
      generatedId = `C${String(nextNum).padStart(3, '0')}`;
    }

    const created = await prisma.$transaction(async (tx) => {
      const cust = await tx.customer.create({
        data: {
          id: generatedId,
          name,
          category: category || null,
          contactPerson: contactPerson || null,
          email: email || null,
          mobile: mobile || null,
          country: country || null,
          state: state || null,
          city: city || null,
          address: address || null,
          status: status || 'Active',
          description: description || null,
          signOff: signOff || 'No'
        }
      });

      if (consultantIds && Array.isArray(consultantIds)) {
        for (const cid of consultantIds) {
          const parsedCid = parseInt(cid);
          if (!isNaN(parsedCid)) {
            await tx.customerConsultant.create({
              data: {
                customerId: generatedId,
                consultantId: parsedCid
              }
            });
          }
        }
      }
      return cust;
    });

    res.json(created);
  } catch (error) {
    console.error('Create customer error:', error);
    res.status(500).json({ error: 'Failed to create customer' });
  }
});

// Update Customer (PMO only)
app.put('/api/customers/:id', authenticateToken, async (req, res) => {
  if (!req.user.roles.includes('PMO')) {
    return res.status(403).json({ error: 'Unauthorized. PMO role required.' });
  }

  const { id, name, category, contactPerson, email, mobile, country, state, city, address, status, description, consultantIds, signOff } = req.body;

  if (req.params.id && req.params.id.trim().toUpperCase() === 'RAPIDO') {
    return res.status(400).json({ error: 'Customer ID cannot be RAPIDO.' });
  }

  if (id && id.trim().toUpperCase() === 'RAPIDO') {
    return res.status(400).json({ error: 'Customer ID cannot be RAPIDO.' });
  }

  if (consultantIds !== undefined) {
    if (!Array.isArray(consultantIds) || consultantIds.length === 0) {
      return res.status(400).json({ error: 'Every customer must be matched with at least one consultant' });
    }
  }

  try {
    // Aligns with DB field mapping
    let dataUpdate = {};
    if (name !== undefined) dataUpdate.name = name;
    if (category !== undefined) dataUpdate.category = category;
    if (contactPerson !== undefined) dataUpdate.contactPerson = contactPerson;
    if (email !== undefined) dataUpdate.email = email;
    if (mobile !== undefined) dataUpdate.mobile = mobile;
    if (country !== undefined) dataUpdate.country = country;
    if (state !== undefined) dataUpdate.state = state;
    if (city !== undefined) dataUpdate.city = city;
    if (address !== undefined) dataUpdate.address = address;
    if (status !== undefined) dataUpdate.status = status;
    if (description !== undefined) dataUpdate.description = description;
    if (signOff !== undefined) dataUpdate.signOff = signOff;

    const updated = await prisma.$transaction(async (tx) => {
      const cust = await tx.customer.update({
        where: { id: req.params.id },
        data: dataUpdate
      });

      if (consultantIds !== undefined && Array.isArray(consultantIds)) {
        // Delete existing mappings
        await tx.customerConsultant.deleteMany({
          where: { customerId: req.params.id }
        });

        // Insert new mappings
        for (const cid of consultantIds) {
          const parsedCid = parseInt(cid);
          if (!isNaN(parsedCid)) {
            await tx.customerConsultant.create({
              data: {
                customerId: req.params.id,
                consultantId: parsedCid
              }
            });
          }
        }
      }

      return cust;
    });

    res.json(updated);
  } catch (error) {
    console.error('Update customer error:', error);
    res.status(500).json({ error: 'Update failed' });
  }
});

// --- CONSULTANT MODULE ROUTES ---

// List Consultants
app.get('/api/consultants', authenticateToken, async (req, res) => {
  const { query, status, searchBy } = req.query;
  const isPMO = req.user.roles.includes('PMO');
  const isManager = req.user.roles.includes('Manager');
  let whereClause = {};

  if (status && status !== 'ALL') {
    if (status.toUpperCase() === 'ACTIVE') {
      whereClause.status = 'Active';
    } else if (status.toUpperCase() === 'INACTIVE') {
      whereClause.status = 'Inactive';
    } else if (status.toUpperCase() === 'DELETED') {
      whereClause.status = 'Deleted';
    } else {
      whereClause.status = status;
    }
  }

  if (query) {
    const qStr = String(query).toLowerCase();
    if (searchBy === 'Email ID') {
      whereClause.user = { email: { contains: qStr } };
    } else if (searchBy === 'First Name') {
      whereClause.firstName = { contains: qStr };
    } else if (searchBy === 'Last Name') {
      whereClause.lastName = { contains: qStr };
    } else if (searchBy === 'Designation') {
      whereClause.designation = { contains: qStr };
    } else if (searchBy === 'Department') {
      whereClause.department = { contains: qStr };
    } else if (searchBy === 'Role') {
      whereClause.user = { roles: { some: { role: { name: { contains: qStr } } } } };
    } else {
      whereClause.OR = [
        { firstName: { contains: qStr } },
        { lastName: { contains: qStr } },
        { designation: { contains: qStr } },
        { department: { contains: qStr } },
        { user: { email: { contains: qStr } } }
      ];
    }
  }

  // Security restrictions: PMO and Manager see all; Consultant only sees self.
  if (!isPMO && !isManager) {
    if (whereClause.OR) {
      whereClause = {
        AND: [
          { OR: whereClause.OR },
          { id: req.user.consultantId }
        ]
      };
    } else {
      whereClause.id = req.user.consultantId;
    }
  }

  try {
    const list = await prisma.consultant.findMany({
      where: whereClause,
      include: {
        user: {
          include: {
            roles: { include: { role: true } }
          }
        }
      },
      orderBy: { firstName: 'asc' }
    });

    const mapped = list.map(c => ({
      id: c.id,
      email: c.user.email,
      firstName: c.firstName,
      lastName: c.lastName,
      mobile: c.mobile,
      designation: c.designation,
      department: c.department,
      ratePerMonth: c.ratePerMonth,
      status: c.status,
      profileImage: c.profileImage,
      roles: c.user.roles.map(ur => ur.role.name)
    }));

    res.json(mapped);
  } catch (error) {
    console.error('List consultants error:', error);
    res.status(500).json({ error: 'Server fetch error' });
  }
});

// Fetch Single Consultant
app.get('/api/consultants/:id', authenticateToken, async (req, res) => {
  const isPMO = req.user.roles.includes('PMO');
  const isManager = req.user.roles.includes('Manager');
  const targetId = parseInt(req.params.id);

  try {
    const consultant = await prisma.consultant.findUnique({
      where: { id: targetId },
      include: { user: { include: { roles: { include: { role: true } } } } }
    });

    if (!consultant) return res.status(404).json({ error: 'Consultant not found' });

    // Scoping check
    if (!isPMO) {
      if (isManager) {
        const isSelf = targetId === req.user.consultantId;
        const isStaffedOnManaged = await prisma.projectConsultant.findFirst({
          where: {
            consultantId: targetId,
            project: {
              OR: [
                { managerId: req.user.consultantId },
                { actingManagerId: req.user.consultantId }
              ]
            }
          }
        });
        if (!isSelf && !isStaffedOnManaged) {
          return res.status(403).json({ error: 'Unauthorized. You can only view consultants working under your managed projects.' });
        }
      } else {
        if (targetId !== req.user.consultantId) {
          return res.status(403).json({ error: 'Unauthorized. You can only view your own consultant profile.' });
        }
      }
    }

    res.json({
      id: consultant.id,
      email: consultant.user.email,
      firstName: consultant.firstName,
      lastName: consultant.lastName,
      mobile: consultant.mobile,
      designation: consultant.designation,
      department: consultant.department,
      ratePerMonth: consultant.ratePerMonth,
      status: consultant.status,
      profileImage: consultant.profileImage,
      roles: consultant.user.roles.map(ur => ur.role.name)
    });
  } catch (error) {
    res.status(500).json({ error: 'Fetch failed' });
  }
});

// Update Consultant (PMO only, Password Reset: Denied for PMO)
app.put('/api/consultants/:id', authenticateToken, async (req, res) => {
  if (!req.user.roles.includes('PMO')) {
    return res.status(403).json({ error: 'Unauthorized. PMO role required.' });
  }

  const { email, firstName, lastName, mobile, department, designation, ratePerMonth, status, roles, password, profileImage } = req.body;
  const targetId = parseInt(req.params.id);

  // 1. Password Reset Permission Check: PMO is Denied
  if (password !== undefined && password !== '') {
    return res.status(403).json({ error: 'Unauthorized. PMO is not allowed to reset passwords.' });
  }

  if (!email || !firstName || !lastName || !status) {
    return res.status(400).json({ error: 'Email, First Name, Last Name, and Status are required' });
  }

  if (profileImage && profileImage.length > 3 * 1024 * 1024) {
    return res.status(400).json({ error: 'Profile image size must be less than 2MB' });
  }

  try {
    const consultant = await prisma.consultant.findUnique({
      where: { id: targetId },
      include: { user: true }
    });

    if (!consultant) return res.status(404).json({ error: 'Consultant not found' });

    // 2. Email Uniqueness check if updated
    if (email !== consultant.user.email) {
      const existingUser = await prisma.user.findUnique({ where: { email } });
      if (existingUser) {
        return res.status(400).json({ error: 'Email ID is already registered by another user' });
      }
    }

    // 3. Database Transaction Updates
    const updatedConsultant = await prisma.$transaction(async (tx) => {
      // Update User credentials
      await tx.user.update({
        where: { id: consultant.userId },
        data: {
          email,
          status
        }
      });

      // Update Consultant profile details
      const profile = await tx.consultant.update({
        where: { id: targetId },
        data: {
          firstName,
          lastName,
          mobile: mobile || null,
          department: department || null,
          designation: designation || null,
          ratePerMonth: ratePerMonth ? parseFloat(ratePerMonth) : null,
          status,
          profileImage: profileImage !== undefined ? profileImage : undefined
        },
        include: { user: { include: { roles: { include: { role: true } } } } }
      });

      // Update roles if provided
      if (roles && Array.isArray(roles)) {
        const allowedRoles = ['Consultant', 'Manager', 'PMO'];
        const filteredRoles = roles.filter(r => allowedRoles.includes(r));

        // Fetch target Role entities to map IDs
        const dbRoles = await tx.role.findMany({
          where: { name: { in: filteredRoles } }
        });

        // Delete existing roles
        await tx.userRole.deleteMany({
          where: { userId: consultant.userId }
        });

        // Add new roles
        for (const role of dbRoles) {
          await tx.userRole.create({
            data: {
              userId: consultant.userId,
              roleId: role.id
            }
          });
        }
      }

      return profile;
    });

    // Fetch fresh complete details
    const freshConsultant = await prisma.consultant.findUnique({
      where: { id: targetId },
      include: { user: { include: { roles: { include: { role: true } } } } }
    });

    res.json({
      id: freshConsultant.id,
      email: freshConsultant.user.email,
      firstName: freshConsultant.firstName,
      lastName: freshConsultant.lastName,
      mobile: freshConsultant.mobile,
      designation: freshConsultant.designation,
      department: freshConsultant.department,
      ratePerMonth: freshConsultant.ratePerMonth,
      status: freshConsultant.status,
      profileImage: freshConsultant.profileImage,
      roles: freshConsultant.user.roles.map(ur => ur.role.name)
    });

  } catch (error) {
    console.error('Update consultant error:', error);
    res.status(500).json({ error: 'Failed to update consultant details' });
  }
});

// Create Consultant (PMO only)
app.post('/api/consultants', authenticateToken, async (req, res) => {
  if (!req.user.roles.includes('PMO')) {
    return res.status(403).json({ error: 'Unauthorized. PMO role required.' });
  }

  const { email, password, firstName, lastName, mobile, department, designation, ratePerMonth, status, roles } = req.body;

  if (!email || !password || !firstName || !lastName || !status) {
    return res.status(400).json({ error: 'Email, Password, First Name, Last Name, and Status are required' });
  }

  try {
    // Check if email already registered
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ error: 'Email ID is already registered by another user' });
    }

    const defaultProfileImage = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&h=200&q=80';
    const bcrypt = require('bcryptjs');
    const passwordHash = await bcrypt.hash(password, 10);

    const createdConsultant = await prisma.$transaction(async (tx) => {
      // 1. Create User
      const user = await tx.user.create({
        data: {
          email,
          passwordHash,
          status
        }
      });

      // 2. Map UserRoles
      const assignedRoles = (roles && Array.isArray(roles) && roles.length > 0) ? roles : ['Consultant'];
      const dbRoles = await tx.role.findMany({
        where: { name: { in: assignedRoles } }
      });

      for (const role of dbRoles) {
        await tx.userRole.create({
          data: {
            userId: user.id,
            roleId: role.id
          }
        });
      }

      // 3. Create Consultant profile
      const profile = await tx.consultant.create({
        data: {
          userId: user.id,
          firstName,
          lastName,
          mobile: mobile || null,
          department: department || null,
          designation: designation || null,
          ratePerMonth: ratePerMonth ? parseFloat(ratePerMonth) : null,
          status,
          profileImage: defaultProfileImage
        },
        include: { user: { include: { roles: { include: { role: true } } } } }
      });

      return profile;
    });

    res.json({
      id: createdConsultant.id,
      email: createdConsultant.user.email,
      firstName: createdConsultant.firstName,
      lastName: createdConsultant.lastName,
      mobile: createdConsultant.mobile,
      designation: createdConsultant.designation,
      department: createdConsultant.department,
      ratePerMonth: createdConsultant.ratePerMonth,
      status: createdConsultant.status,
      profileImage: createdConsultant.profileImage,
      roles: createdConsultant.user.roles.map(ur => ur.role.name)
    });

  } catch (error) {
    console.error('Create consultant error:', error);
    res.status(500).json({ error: 'Failed to create consultant' });
  }
});

// View Consultant Project Mapping Tab
app.get('/api/consultants/:id/projects', authenticateToken, async (req, res) => {
  try {
    const mappings = await prisma.projectConsultant.findMany({
      where: { consultantId: parseInt(req.params.id) },
      include: { project: true }
    });

    const projects = mappings.map(m => m.project);
    res.json(projects);
  } catch (error) {
    res.status(500).json({ error: 'Fetch mapping failed' });
  }
});

// --- PROJECT MODULE ROUTES ---

// List Projects
app.get('/api/projects', authenticateToken, async (req, res) => {
  const { status, searchBy, query } = req.query;
  const isPMO = req.user.roles.includes('PMO');
  const isManager = req.user.roles.includes('Manager');
  let whereClause = {};

  if (status && status.toUpperCase() !== 'ALL') {
    if (status.toUpperCase() === 'ACTIVE') {
      whereClause.status = 'Active';
    } else if (status.toUpperCase() === 'INACTIVE') {
      whereClause.status = 'Inactive';
    } else if (status.toUpperCase() === 'CLOSED') {
      whereClause.status = 'Closed';
    } else if (status.toUpperCase() === 'DELETED') {
      whereClause.status = 'Deleted';
    } else {
      whereClause.status = status;
    }
  }

  if (query && searchBy) {
    const qStr = String(query).toLowerCase();
    if (searchBy === 'Project ID') {
      whereClause.id = { contains: qStr };
    } else if (searchBy === 'Project Name') {
      whereClause.name = { contains: qStr };
    } else if (searchBy === 'Customer Name') {
      whereClause.customer = { name: { contains: qStr } };
    } else if (searchBy === 'All') {
      whereClause.OR = [
        { id: { contains: qStr } },
        { name: { contains: qStr } },
        { customer: { name: { contains: qStr } } }
      ];
    }
  }

  // Security bounds filtering
  let roleFilter = {};
  if (!isPMO) {
    if (isManager) {
      roleFilter = {
        OR: [
          { managerId: req.user.consultantId },
          { actingManagerId: req.user.consultantId }
        ]
      };
    } else {
      roleFilter = {
        consultants: {
          some: { consultantId: req.user.consultantId }
        }
      };
    }
  }

  const finalWhere = {
    AND: [
      whereClause,
      roleFilter
    ]
  };

  try {
    const list = await prisma.project.findMany({
      where: finalWhere,
      include: { customer: true },
      orderBy: { id: 'asc' }
    });
    res.json(list);
  } catch (error) {
    console.error('List projects error:', error);
    res.status(500).json({ error: 'Server fetch projects error' });
  }
});

// Project Details
app.get('/api/projects/:id', authenticateToken, async (req, res) => {
  const isPMO = req.user.roles.includes('PMO');
  const isManager = req.user.roles.includes('Manager');

  try {
    const project = await prisma.project.findUnique({
      where: { id: req.params.id },
      include: {
        customer: true,
        manager: true,
        actingManager: true,
        timeLogs: true,
        consultants: true
      }
    });

    if (!project) return res.status(404).json({ error: 'Project not found' });

    // Scoping check for non-PMO
    if (!isPMO) {
      if (isManager) {
        const isAssigned = project.managerId === req.user.consultantId || project.actingManagerId === req.user.consultantId;
        if (!isAssigned) {
          return res.status(403).json({ error: 'Unauthorized. You can only view projects where you are assigned as a manager.' });
        }
      } else {
        const isStaffed = project.consultants.some(c => c.consultantId === req.user.consultantId);
        if (!isStaffed) {
          return res.status(403).json({ error: 'Unauthorized. You can only view projects where you are assigned as a consultant.' });
        }
      }
    }

    // Aggregate actual hours
    const actualHours = project.timeLogs.reduce((sum, log) => sum + log.hours, 0);
    const variance = (project.plannedEffortHours || 0) - actualHours;

    res.json({
      ...project,
      actualEffortHours: actualHours,
      varianceHours: variance
    });
  } catch (error) {
    console.error('Project details error:', error);
    res.status(500).json({ error: 'Server fetch failed' });
  }
});

// Project Sprints list tab
app.get('/api/projects/:id/sprints', authenticateToken, async (req, res) => {
  try {
    const list = await prisma.sprint.findMany({
      where: { projectId: req.params.id },
      include: { project: { include: { customer: true } } },
      orderBy: { id: 'asc' }
    });

    const mapped = list.map(s => ({
      id: s.id,
      sprintCode: s.sprintCode,
      customer: s.project.customer.name,
      name: s.name,
      startDate: s.startDate,
      endDate: s.endDate,
      status: s.status
    }));

    res.json(mapped);
  } catch (error) {
    res.status(500).json({ error: 'Fetch sprints failed' });
  }
});

// Project Staffing Consultant List tab
app.get('/api/projects/:id/consultants', authenticateToken, async (req, res) => {
  try {
    const mappings = await prisma.projectConsultant.findMany({
      where: { projectId: req.params.id },
      include: { consultant: { include: { user: true } } }
    });

    const list = mappings.map(m => ({
      id: m.consultant.id,
      email: m.consultant.user.email,
      firstName: m.consultant.firstName,
      lastName: m.consultant.lastName,
      designation: m.consultant.designation,
      department: m.consultant.department,
      status: m.consultant.status
    }));

    res.json(list);
  } catch (error) {
    res.status(500).json({ error: 'Fetch staffing failed' });
  }
});

// Create Project (PMO only)
app.post('/api/projects', authenticateToken, async (req, res) => {
  if (!req.user.roles.includes('PMO')) {
    return res.status(403).json({ error: 'Unauthorized. PMO role required to create projects.' });
  }

  const { name, customerId, startDate, endDate, billingType, projectType, status, actingManagerId, managerId, plannedEffortHours, salesOrderNumber, overheadPerPersonMonth, description } = req.body;

  if (!name || !customerId || !startDate || !endDate || !billingType || !projectType || !status || !managerId) {
    return res.status(400).json({ error: 'Project Name, Customer, Start Date, End Date, Billing Type, Type, Status, and Manager are required.' });
  }

  try {
    // 1. Fetch all projects to compute next project counter
    const projects = await prisma.project.findMany({ select: { id: true } });
    let maxCounter = 0;
    for (const p of projects) {
      const match = p.id.match(/^[pP](\d+)/);
      if (match) {
        const num = parseInt(match[1], 10);
        if (num > maxCounter) {
          maxCounter = num;
        }
      }
    }
    const nextCounter = Math.max(projects.length + 1, maxCounter + 1);

    // 2. Validate / auto-generate Sales Order (SO) Number
    let soNum = salesOrderNumber || null;
    if (billingType === 'Billable') {
      if (!soNum || !soNum.trim()) {
        return res.status(400).json({ error: 'Sales Order (SO) Number is required for Billable projects.' });
      }
      soNum = soNum.trim();
    } else if (billingType === 'Non-Billable') {
      soNum = `Non-Billable${nextCounter}`;
    }

    // 3. Construct generated Project ID
    const generatedId = `P${nextCounter}`;

    const existing = await prisma.project.findUnique({ where: { id: generatedId } });
    if (existing) {
      return res.status(400).json({ error: `Project ID ${generatedId} is already in use.` });
    }

    const dataCreate = {
      id: generatedId,
      name,
      customerId,
      billingType,
      projectType,
      status: status || 'Active',
      startDate: startDate ? new Date(startDate) : null,
      endDate: endDate ? new Date(endDate) : null,
      description: description || null,
      salesOrderNumber: soNum,
    };

    if (actingManagerId !== undefined) {
      const parsed = parseInt(actingManagerId);
      dataCreate.actingManagerId = (!isNaN(parsed) && parsed !== null) ? parsed : null;
    }
    if (managerId !== undefined) {
      const parsed = parseInt(managerId);
      dataCreate.managerId = (!isNaN(parsed) && parsed !== null) ? parsed : null;
    }
    if (plannedEffortHours !== undefined) {
      const parsed = parseFloat(plannedEffortHours);
      dataCreate.plannedEffortHours = (!isNaN(parsed) && parsed !== null) ? parsed : null;
    }
    if (overheadPerPersonMonth !== undefined) {
      const parsed = parseFloat(overheadPerPersonMonth);
      dataCreate.overheadPerPersonMonth = (!isNaN(parsed) && parsed !== null) ? parsed : null;
    }

    const newProject = await prisma.$transaction(async (tx) => {
      const proj = await tx.project.create({
        data: dataCreate,
        include: { customer: true }
      });

      if (proj.startDate && proj.endDate) {
        const pStart = new Date(proj.startDate.getTime());
        pStart.setUTCHours(0, 0, 0, 0);
        const pEnd = new Date(proj.endDate.getTime());
        pEnd.setUTCHours(0, 0, 0, 0);

        let sprintNo = 1;
        let currentStart = new Date(pStart.getTime());
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

        while (currentStart <= pEnd) {
          const currentYear = currentStart.getUTCFullYear();
          const currentMonth = currentStart.getUTCMonth();
          const currentDay = currentStart.getUTCDate();

          let naturalSprintEnd;
          if (currentDay <= 15) {
            naturalSprintEnd = new Date(Date.UTC(currentYear, currentMonth, 15));
          } else {
            naturalSprintEnd = new Date(Date.UTC(currentYear, currentMonth + 1, 0));
          }

          const actualSprintEnd = new Date(Math.min(naturalSprintEnd.getTime(), pEnd.getTime()));

          const startDay = currentStart.getUTCDate();
          const startMonth = months[currentStart.getUTCMonth()];
          const endDay = actualSprintEnd.getUTCDate();
          const endMonth = months[actualSprintEnd.getUTCMonth()];
          const endYear = String(actualSprintEnd.getUTCFullYear()).slice(-2);

          const sprintCode = `${proj.id}-SP-${sprintNo}`;
          const generatedName = `${sprintNo}-${proj.id}-${startDay}${startMonth}-${endDay}${endMonth}${endYear}`;

          await tx.sprint.create({
            data: {
              sprintCode,
              name: generatedName,
              projectId: proj.id,
              startDate: currentStart,
              endDate: actualSprintEnd,
              status: 'NEW'
            }
          });

          // Move currentStart to actualSprintEnd + 1 day
          currentStart = new Date(actualSprintEnd.getTime());
          currentStart.setUTCDate(currentStart.getUTCDate() + 1);
          sprintNo++;
        }
      }
      return proj;
    });

    res.json(newProject);
  } catch (error) {
    console.error('Create project error:', error);
    res.status(500).json({ error: 'Failed to create project.' });
  }
});

// Update Project Details (PMO or Manager)
app.put('/api/projects/:id', authenticateToken, async (req, res) => {
  const isManager = req.user.roles.includes('Manager');

  const { name, customerId, startDate, endDate, billingType, projectType, status, actingManagerId, managerId, plannedEffortHours, description, salesOrderNumber, overheadPerPersonMonth } = req.body;

  try {
    const project = await prisma.project.findUnique({
      where: { id: req.params.id }
    });

    if (!project) return res.status(404).json({ error: 'Project not found' });

    // Authorization: PMO or assigned Manager allowed
    const isPMO = req.user.roles.includes('PMO');
    const isAssignedManager = isManager && (project.managerId === req.user.consultantId || project.actingManagerId === req.user.consultantId);
    if (!isPMO && !isAssignedManager) {
      return res.status(403).json({ error: 'Unauthorized. Only the Portfolio Management Office (PMO) or the assigned Project Manager can edit this project.' });
    }

    const effectiveBillingType = billingType !== undefined ? billingType : project.billingType;
    let effectiveSalesOrderNumber = salesOrderNumber !== undefined ? salesOrderNumber : project.salesOrderNumber;

    if (effectiveBillingType === 'Billable') {
      if (!effectiveSalesOrderNumber || !effectiveSalesOrderNumber.trim()) {
        return res.status(400).json({ error: 'Sales Order (SO) Number is required for Billable projects.' });
      }
      effectiveSalesOrderNumber = effectiveSalesOrderNumber.trim();
    } else if (effectiveBillingType === 'Non-Billable') {
      let counter = 1;
      const match = project.id.match(/^[pP](\d+)/);
      if (match) {
        counter = parseInt(match[1], 10);
      } else {
        const numMatch = project.id.match(/\d+/);
        if (numMatch) {
          counter = parseInt(numMatch[0], 10);
        }
      }
      effectiveSalesOrderNumber = `Non-Billable${counter}`;
    }

    let dataUpdate = {};
    if (name !== undefined) dataUpdate.name = name;
    if (customerId !== undefined) dataUpdate.customerId = customerId;
    if (startDate !== undefined) dataUpdate.startDate = startDate ? new Date(startDate) : null;
    if (endDate !== undefined) dataUpdate.endDate = endDate ? new Date(endDate) : null;
    dataUpdate.billingType = effectiveBillingType;
    dataUpdate.salesOrderNumber = effectiveSalesOrderNumber;
    if (projectType !== undefined) dataUpdate.projectType = projectType;
    if (status !== undefined) dataUpdate.status = status;
    
    if (actingManagerId !== undefined) {
      const parsed = parseInt(actingManagerId);
      dataUpdate.actingManagerId = (!isNaN(parsed) && parsed !== null) ? parsed : null;
    }
    if (managerId !== undefined) {
      const parsed = parseInt(managerId);
      dataUpdate.managerId = (!isNaN(parsed) && parsed !== null) ? parsed : null;
    }
    if (plannedEffortHours !== undefined) {
      const parsed = parseFloat(plannedEffortHours);
      dataUpdate.plannedEffortHours = (!isNaN(parsed) && parsed !== null) ? parsed : null;
    }
    if (overheadPerPersonMonth !== undefined) {
      const parsed = parseFloat(overheadPerPersonMonth);
      dataUpdate.overheadPerPersonMonth = (!isNaN(parsed) && parsed !== null) ? parsed : null;
    }
    if (description !== undefined) dataUpdate.description = description;

    const updated = await prisma.project.update({
      where: { id: req.params.id },
      data: dataUpdate
    });
    res.json(updated);
  } catch (error) {
    console.error('Update project error:', error);
    res.status(500).json({ error: 'Failed to update project' });
  }
});

// Staff a Consultant to a Project (PMO or Project Manager)
app.post('/api/projects/:id/consultants', authenticateToken, async (req, res) => {
  const isPMO = req.user.roles.includes('PMO');
  const isManager = req.user.roles.includes('Manager');
  const { consultantId } = req.body;
  if (!consultantId) return res.status(400).json({ error: 'Consultant ID is required' });

  try {
    const project = await prisma.project.findUnique({
      where: { id: req.params.id }
    });

    if (!project) return res.status(404).json({ error: 'Project not found' });

    const isAssignedManager = isManager && (project.managerId === req.user.consultantId || project.actingManagerId === req.user.consultantId);

    if (!isPMO && !isAssignedManager) {
      return res.status(403).json({ error: 'Unauthorized. Only PMO or the assigned Project Manager can staff consultants.' });
    }

    const existing = await prisma.projectConsultant.findUnique({
      where: {
        projectId_consultantId: {
          projectId: req.params.id,
          consultantId: parseInt(consultantId)
        }
      }
    });

    if (existing) return res.status(400).json({ error: 'Consultant is already staffed on this project' });

    const created = await prisma.projectConsultant.create({
      data: {
        projectId: req.params.id,
        consultantId: parseInt(consultantId)
      }
    });
    res.json(created);
  } catch (error) {
    console.error('Staff consultant error:', error);
    res.status(500).json({ error: 'Failed to staff consultant' });
  }
});

// Remove staffed Consultant from a Project (Project Manager only, PMO Denied)
app.delete('/api/projects/:id/consultants/:consultantId', authenticateToken, async (req, res) => {
  const isManager = req.user.roles.includes('Manager');

  try {
    const project = await prisma.project.findUnique({
      where: { id: req.params.id }
    });

    if (!project) return res.status(404).json({ error: 'Project not found' });

    const isAssignedManager = isManager && (project.managerId === req.user.consultantId || project.actingManagerId === req.user.consultantId);

    if (!isAssignedManager) {
      return res.status(403).json({ error: 'Unauthorized. Only the assigned Project Manager can remove staffed consultants (PMO is denied).' });
    }

    await prisma.projectConsultant.delete({
      where: {
        projectId_consultantId: {
          projectId: req.params.id,
          consultantId: parseInt(req.params.consultantId)
        }
      }
    });
    res.json({ message: 'Consultant unstaffed successfully' });
  } catch (error) {
    console.error('Remove staffed consultant error:', error);
    res.status(500).json({ error: 'Failed to unstaff consultant' });
  }
});

// --- SPRINT MODULE ROUTES ---

// List all Sprints
app.get('/api/sprints', authenticateToken, async (req, res) => {
  try {
    const list = await prisma.sprint.findMany({
      include: { project: true }
    });
    res.json(list);
  } catch (error) {
    res.status(500).json({ error: 'Fetch sprints failed' });
  }
});

// View Single Sprint Details
app.get('/api/sprints/:id', authenticateToken, async (req, res) => {
  try {
    const sprint = await prisma.sprint.findUnique({
      where: { id: parseInt(req.params.id) },
      include: {
        project: {
          include: { customer: true, manager: true }
        },
        owner: true,
        timeLogs: true
      }
    });

    if (!sprint) return res.status(404).json({ error: 'Sprint not found' });

    // Aggregate actual hours
    const actualHours = sprint.timeLogs.reduce((sum, log) => sum + log.hours, 0);

    res.json({
      ...sprint,
      actualEffortHours: actualHours
    });
  } catch (error) {
    console.error('Fetch sprint details error:', error);
    res.status(500).json({ error: 'Server fetch failed' });
  }
});

// Update Sprint (PMO or Manager)
app.put('/api/sprints/:id', authenticateToken, async (req, res) => {
  if (!req.user.roles.includes('PMO') && !req.user.roles.includes('Manager')) {
    return res.status(403).json({ error: 'Unauthorized. PMO or Manager role required.' });
  }

  const { name, sprintCode, projectId, startDate, endDate, status, description, plannedEffort, ownerId } = req.body;

  try {
    const sprint = await prisma.sprint.findUnique({
      where: { id: parseInt(req.params.id) }
    });

    if (!sprint) return res.status(404).json({ error: 'Sprint not found' });

    let dataUpdate = {};
    if (name !== undefined) dataUpdate.name = name;
    if (sprintCode !== undefined) dataUpdate.sprintCode = sprintCode;
    if (projectId !== undefined) dataUpdate.projectId = projectId;
    if (startDate !== undefined) dataUpdate.startDate = startDate ? new Date(startDate) : null;
    if (endDate !== undefined) dataUpdate.endDate = endDate ? new Date(endDate) : null;
    if (status !== undefined) dataUpdate.status = status;
    if (description !== undefined) dataUpdate.description = description;
    
    if (plannedEffort !== undefined) {
      const parsedPe = parseFloat(plannedEffort);
      dataUpdate.plannedEffort = isNaN(parsedPe) ? 0 : parsedPe;
    }
    if (ownerId !== undefined) {
      const parsedOwner = parseInt(ownerId, 10);
      dataUpdate.ownerId = (isNaN(parsedOwner) || parsedOwner <= 0) ? null : parsedOwner;
    }

    const updated = await prisma.sprint.update({
      where: { id: parseInt(req.params.id) },
      data: dataUpdate
    });
    res.json(updated);
  } catch (error) {
    console.error('Update sprint error:', error);
    res.status(500).json({ error: 'Failed to update sprint' });
  }
});

// List Tasks for a specific Sprint
app.get('/api/sprints/:id/tasks', authenticateToken, async (req, res) => {
  try {
    const list = await prisma.task.findMany({
      where: { sprintId: parseInt(req.params.id) },
      include: {
        project: true,
        sprint: true,
        assignedConsultant: true
      },
      orderBy: { id: 'asc' }
    });
    res.json(list);
  } catch (error) {
    console.error('Fetch sprint tasks error:', error);
    res.status(500).json({ error: 'Server fetch tasks failed' });
  }
});

// Create Sprint (Manager only)
app.post('/api/sprints', authenticateToken, async (req, res) => {
  if (!req.user.roles.includes('Manager')) {
    return res.status(403).json({ error: 'Unauthorized. Managers only.' });
  }

  const { projectId, startDate, endDate, status } = req.body;

  if (!projectId) {
    return res.status(400).json({ error: 'Project ID is required.' });
  }

  try {
    const project = await prisma.project.findUnique({
      where: { id: projectId }
    });
    if (!project) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    const count = await prisma.sprint.count({
      where: { projectId: projectId }
    });
    const sprintNo = count + 1;
    const sprintCode = `${project.id}-SP-${sprintNo}`;

    let generatedName = '';
    if (startDate && endDate) {
      const sD = new Date(startDate);
      const eD = new Date(endDate);
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const startDay = sD.getDate();
      const startMonth = months[sD.getMonth()];
      const endDay = eD.getDate();
      const endMonth = months[eD.getMonth()];
      const endYear = String(eD.getFullYear()).slice(-2);
      generatedName = `${sprintNo}-${project.id}-${startDay}${startMonth}-${endDay}${endMonth}${endYear}`;
    } else {
      generatedName = `${sprintNo}-${project.id}-Sprint`;
    }

    const sprint = await prisma.sprint.create({
      data: {
        sprintCode,
        name: generatedName,
        projectId,
        startDate: startDate ? new Date(startDate) : null,
        endDate: endDate ? new Date(endDate) : null,
        status: status ? status.trim().toUpperCase() : 'NEW'
      }
    });

    res.json(sprint);
  } catch (error) {
    console.error('Create sprint error:', error);
    res.status(500).json({ error: 'Failed to create sprint' });
  }
});

// --- TASK MODULE ROUTES ---

// List Tasks with detailed fields
app.get('/api/tasks', authenticateToken, async (req, res) => {
  try {
    const list = await prisma.task.findMany({
      include: {
        project: true,
        sprint: true,
        assignedConsultant: true
      },
      orderBy: { id: 'desc' }
    });

    const mapped = list.map(t => ({
      id: t.id,
      taskCode: t.taskCode,
      projectId: t.project.id,
      projectName: t.project.id,
      sprintName: t.sprint ? t.sprint.name : 'No Sprint',
      name: t.name,
      startDate: t.startDate,
      endDate: t.endDate,
      status: t.status,
      assignedName: t.assignedConsultant ? `${t.assignedConsultant.firstName} ${t.assignedConsultant.lastName}` : 'Unassigned'
    }));

    res.json(mapped);
  } catch (error) {
    res.status(500).json({ error: 'Fetch tasks failed' });
  }
});

// Task Detail view
app.get('/api/tasks/:id', authenticateToken, async (req, res) => {
  try {
    const task = await prisma.task.findUnique({
      where: { id: parseInt(req.params.id) },
      include: {
        project: {
          include: {
            customer: true,
            consultants: {
              include: {
                consultant: {
                  include: {
                    user: true
                  }
                }
              }
            }
          }
        },
        sprint: true,
        assignedConsultant: {
          include: {
            user: true
          }
        },
        history: { include: { changedBy: true }, orderBy: { changedAt: 'desc' } },
        timeLogs: { include: { consultant: true }, orderBy: { logDate: 'desc' } }
      }
    });

    if (!task) return res.status(404).json({ error: 'Task not found' });

    // Enterprise Permission Check
    const isManager = req.user.roles.includes('Manager');
    const isPMO = req.user.roles.includes('PMO');
    const isAssigned = task.assignedConsultant && task.assignedConsultant.userId === req.user.userId;
    const isMapped = task.project && task.project.consultants.some(
      pc => pc.consultant.userId === req.user.userId
    );

    if (!isManager && !isPMO && !isAssigned && !isMapped) {
      return res.status(403).json({ error: 'Access denied. You are not staffed on this project/task.' });
    }

    res.json(task);
  } catch (error) {
    console.error('Fetch task detail failed:', error);
    res.status(500).json({ error: 'Fetch failed' });
  }
});

// Add Task (Manager only)
app.post('/api/tasks', authenticateToken, async (req, res) => {
  if (!req.user.roles.includes('Manager') && !req.user.roles.includes('PMO')) {
    return res.status(403).json({ error: 'Unauthorized. Manager or PMO role required.' });
  }

  const {
    name, projectId, sprintId, assignedConsultantId, startDate, endDate, description,
    taskType, billingType, actualStartDate, actualEndDate, plannedStartDate, plannedEndDate,
    plannedEffort, actualEffort, totalEffort, completedEffort, priority, category, status
  } = req.body;

  try {
    const count = await prisma.task.count();
    const taskCode = `P${String(10000000 + count + 1)}`;

    const task = await prisma.task.create({
      data: {
        taskCode,
        name,
        projectId,
        sprintId: sprintId ? parseInt(sprintId) : null,
        assignedConsultantId: assignedConsultantId ? parseInt(assignedConsultantId) : null,
        startDate: startDate ? new Date(startDate) : null,
        endDate: endDate ? new Date(endDate) : null,
        status: status || 'TO DO',
        description,
        taskType: taskType || 'External',
        billingType: billingType || 'Billable',
        actualStartDate: actualStartDate ? new Date(actualStartDate) : null,
        actualEndDate: actualEndDate ? new Date(actualEndDate) : null,
        plannedStartDate: plannedStartDate ? new Date(plannedStartDate) : null,
        plannedEndDate: plannedEndDate ? new Date(plannedEndDate) : null,
        plannedEffort: plannedEffort ? parseFloat(plannedEffort) : 0,
        actualEffort: actualEffort ? parseFloat(actualEffort) : 0,
        totalEffort: totalEffort ? parseFloat(totalEffort) : 0,
        completedEffort: completedEffort ? parseFloat(completedEffort) : 0,
        priority: priority || '',
        category: category || ''
      }
    });

    // Create Initial Audit Log
    await prisma.taskHistory.create({
      data: {
        taskId: task.id,
        oldStatus: 'NONE',
        newStatus: status || 'TO DO',
        changedById: req.user.userId
      }
    });

    // Trigger Notification to assigned user
    if (assignedConsultantId) {
      const assignedConsultant = await prisma.consultant.findUnique({
        where: { id: parseInt(assignedConsultantId) }
      });
      if (assignedConsultant) {
        await prisma.notification.create({
          data: {
            userId: assignedConsultant.userId,
            message: `New task assigned to you: ${name} (${taskCode})`
          }
        });
      }
    }

    res.json(task);
  } catch (error) {
    console.error('Create task error:', error);
    res.status(500).json({ error: 'Failed to create task' });
  }
});

// Update Task Status & Auditing triggers (PMO only)
app.put('/api/tasks/:id', authenticateToken, async (req, res) => {
  if (!req.user.roles.includes('PMO')) {
    return res.status(403).json({ error: 'Unauthorized. PMO role required.' });
  }

  const taskId = parseInt(req.params.id);
  const {
    status, name, assignedConsultantId, description, startDate, endDate,
    taskType, billingType, actualStartDate, actualEndDate, plannedStartDate, plannedEndDate,
    plannedEffort, actualEffort, totalEffort, completedEffort, priority, category
  } = req.body;

  try {
    const task = await prisma.task.findUnique({
      where: { id: taskId }
    });

    if (!task) return res.status(404).json({ error: 'Task not found' });

    let oldStatus = task.status;
    let dataUpdate = {};

    if (status && status !== oldStatus) {
      dataUpdate.status = status;
    }
    if (name) dataUpdate.name = name;
    if (description !== undefined) dataUpdate.description = description;
    if (assignedConsultantId !== undefined) {
      dataUpdate.assignedConsultantId = assignedConsultantId ? parseInt(assignedConsultantId) : null;
    }
    if (startDate) dataUpdate.startDate = new Date(startDate);
    if (endDate) dataUpdate.endDate = new Date(endDate);

    if (taskType !== undefined) dataUpdate.taskType = taskType;
    if (billingType !== undefined) dataUpdate.billingType = billingType;
    if (actualStartDate !== undefined) dataUpdate.actualStartDate = actualStartDate ? new Date(actualStartDate) : null;
    if (actualEndDate !== undefined) dataUpdate.actualEndDate = actualEndDate ? new Date(actualEndDate) : null;
    if (plannedStartDate !== undefined) dataUpdate.plannedStartDate = plannedStartDate ? new Date(plannedStartDate) : null;
    if (plannedEndDate !== undefined) dataUpdate.plannedEndDate = plannedEndDate ? new Date(plannedEndDate) : null;
    if (plannedEffort !== undefined) dataUpdate.plannedEffort = plannedEffort ? parseFloat(plannedEffort) : 0;
    if (actualEffort !== undefined) dataUpdate.actualEffort = actualEffort ? parseFloat(actualEffort) : 0;
    if (totalEffort !== undefined) dataUpdate.totalEffort = totalEffort ? parseFloat(totalEffort) : 0;
    if (completedEffort !== undefined) dataUpdate.completedEffort = completedEffort ? parseFloat(completedEffort) : 0;
    if (priority !== undefined) dataUpdate.priority = priority;
    if (category !== undefined) dataUpdate.category = category;

    const updatedTask = await prisma.task.update({
      where: { id: taskId },
      data: dataUpdate
    });

    // Trigger History Audit Log if status changed
    if (status && status !== oldStatus) {
      await prisma.taskHistory.create({
        data: {
          taskId,
          oldStatus,
          newStatus: status,
          changedById: req.user.userId
        }
      });
    }

    // Trigger notification if reassigned
    if (assignedConsultantId && parseInt(assignedConsultantId) !== task.assignedConsultantId) {
      const newConsultant = await prisma.consultant.findUnique({
        where: { id: parseInt(assignedConsultantId) }
      });
      if (newConsultant) {
        await prisma.notification.create({
          data: {
            userId: newConsultant.userId,
            message: `Task "${updatedTask.name}" has been assigned to you.`
          }
        });
      }
    }

    res.json(updatedTask);
  } catch (error) {
    console.error('Update task failed:', error);
    res.status(500).json({ error: 'Failed to update task' });
  }
});

// Effort Logs Time API
app.post('/api/tasks/:id/logs', authenticateToken, async (req, res) => {
  const taskId = parseInt(req.params.id);
  const { hours, logDate, description } = req.body;
  const consultantId = req.user.consultantId;

  if (!consultantId) {
    return res.status(403).json({ error: 'Only consultants can log hours.' });
  }

  if (!hours || isNaN(hours) || parseFloat(hours) <= 0) {
    return res.status(400).json({ error: 'Invalid hours input.' });
  }

  try {
    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: { project: true }
    });

    if (!task) return res.status(404).json({ error: 'Task not found' });

    const log = await prisma.timeLog.create({
      data: {
        projectId: task.projectId,
        sprintId: task.sprintId,
        taskId: task.id,
        consultantId,
        hours: parseFloat(hours),
        logDate: logDate ? new Date(logDate) : new Date(),
        description
      }
    });

    // Check actual vs planned effort variance
    const project = await prisma.project.findUnique({
      where: { id: task.projectId },
      include: { timeLogs: true }
    });

    const totalHours = project.timeLogs.reduce((sum, l) => sum + l.hours, 0);
    const planned = project.plannedEffortHours || 0;

    // Trigger governance notification to PMO/Manager if effort exceeds 90% planned
    if (planned > 0 && totalHours >= planned * 0.9) {
      // Find Managers and PMO users to alert
      const alertUsers = await prisma.user.findMany({
        where: {
          roles: {
            some: {
              role: {
                name: { in: ['Manager', 'PMO'] }
              }
            }
          }
        }
      });

      for (let user of alertUsers) {
        await prisma.notification.create({
          data: {
            userId: user.id,
            message: `⚠️ Project Governance Warning: "${project.name}" has consumed ${Math.round(totalHours)} hrs (${Math.round((totalHours/planned)*100)}%) of its planned ${planned} hrs.`
          }
        });
      }
    }

    res.json(log);
  } catch (error) {
    console.error('Failed to log hours:', error);
    res.status(500).json({ error: 'Failed to record time log' });
  }
});

// --- NOTIFICATION ROUTES ---

// List Notifications
app.get('/api/notifications', authenticateToken, async (req, res) => {
  try {
    const list = await prisma.notification.findMany({
      where: { userId: req.user.userId },
      orderBy: { createdAt: 'desc' }
    });
    res.json(list);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
});

// Mark Notification as read
app.post('/api/notifications/:id/read', authenticateToken, async (req, res) => {
  try {
    const updated = await prisma.notification.update({
      where: { id: parseInt(req.params.id) },
      data: { readStatus: true }
    });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Update failed' });
  }
});

// --- PROFILE EDIT & CHANGE PASSWORD API ---

app.put('/api/profile', authenticateToken, async (req, res) => {
  const { firstName, lastName, department, designation, mobile, profileImage, roles } = req.body;

  if (profileImage && profileImage.length > 3 * 1024 * 1024) {
    return res.status(400).json({ error: 'Profile image size must be less than 2MB' });
  }

  try {
    const consultant = await prisma.consultant.findUnique({
      where: { userId: req.user.userId }
    });
    if (!consultant) {
      return res.status(400).json({ error: 'User is not associated with a consultant profile' });
    }

    await prisma.$transaction(async (tx) => {
      // 1. Update Consultant profile details
      await tx.consultant.update({
        where: { id: consultant.id },
        data: {
          firstName: firstName !== undefined ? firstName : undefined,
          lastName: lastName !== undefined ? lastName : undefined,
          department: department !== undefined ? department : undefined,
          designation: designation !== undefined ? designation : undefined,
          mobile: mobile !== undefined ? mobile : undefined,
          profileImage: profileImage !== undefined ? profileImage : undefined
        }
      });

      // 2. Update roles if provided and user is PMO
      if (roles && Array.isArray(roles) && req.user.roles.includes('PMO')) {
        const allowedRoles = ['Consultant', 'Manager', 'PMO'];
        const filteredRoles = roles.filter(r => allowedRoles.includes(r));

        if (filteredRoles.length > 0) {
          const dbRoles = await tx.role.findMany({
            where: { name: { in: filteredRoles } }
          });

          await tx.userRole.deleteMany({
            where: { userId: req.user.userId }
          });

          for (const role of dbRoles) {
            await tx.userRole.create({
              data: {
                userId: req.user.userId,
                roleId: role.id
              }
            });
          }
        }
      }
    });

    // Fetch fresh complete details
    const freshConsultant = await prisma.consultant.findUnique({
      where: { id: consultant.id },
      include: { user: { include: { roles: { include: { role: true } } } } }
    });

    res.json({
      id: freshConsultant.id,
      userId: freshConsultant.userId,
      firstName: freshConsultant.firstName,
      lastName: freshConsultant.lastName,
      mobile: freshConsultant.mobile,
      department: freshConsultant.department,
      designation: freshConsultant.designation,
      ratePerMonth: freshConsultant.ratePerMonth,
      profileImage: freshConsultant.profileImage,
      status: freshConsultant.status,
      createdAt: freshConsultant.createdAt,
      updatedAt: freshConsultant.updatedAt,
      user: {
        id: freshConsultant.user.id,
        email: freshConsultant.user.email,
        roles: freshConsultant.user.roles.map(ur => ur.role.name)
      }
    });
  } catch (err) {
    console.error('Failed to update profile:', err);
    res.status(500).json({ error: 'Failed to update profile details' });
  }
});

app.post('/api/profile/password', authenticateToken, async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Current password and new password are required' });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId }
    });

    const validPassword = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid current password' });
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: newHash }
    });

    res.json({ message: 'Password changed successfully' });
  } catch (err) {
    console.error('Failed to change password:', err);
    res.status(500).json({ error: 'Failed to change password' });
  }
});

// --- REPORT GENERATION API (JSON Preview + CSV/PDF Export) ---

// JSON preview endpoint — returns { headers: [], rows: [] } for in-browser preview
app.get('/api/reports/preview', authenticateToken, async (req, res) => {
  const { reportType, projectId, sprintId, taskType, consultantId, startDate, endDate } = req.query;
  if (!reportType) return res.status(400).json({ error: 'Report type required' });

  // Resolve report code
  let reportCode = '';
  if (reportType.startsWith('101')) reportCode = '101';
  else if (reportType.startsWith('102')) reportCode = '102';
  else if (reportType.startsWith('103')) reportCode = '103';
  else if (reportType.startsWith('104')) reportCode = '104';
  else if (reportType.startsWith('105')) reportCode = '105';
  else if (reportType.startsWith('106')) reportCode = '106';

  if (!reportCode) {
    return res.status(400).json({ error: 'Unsupported report type' });
  }

  // Role-based Access Check
  const userRoles = req.user.roles || [];
  const isPMO = userRoles.includes('PMO');
  const isManager = userRoles.includes('Manager');
  const isConsultant = userRoles.includes('Consultant');

  const allowedRoles = {
    '101': ['PMO', 'Manager', 'Consultant'],
    '102': ['PMO', 'Manager'],
    '103': ['PMO', 'Manager', 'Consultant'],
    '104': ['PMO', 'Manager'],
    '105': ['PMO'],
    '106': ['PMO']
  };

  const allowed = allowedRoles[reportCode];
  if (!allowed || !allowed.some(r => userRoles.includes(r))) {
    return res.status(403).json({ error: 'Access denied: Insufficient permissions for this report' });
  }

  // Security bounds helper for project-based access
  const verifyProjectAccess = async (projId) => {
    if (!projId) return false;
    if (isPMO) return true;
    if (isManager) {
      const proj = await prisma.project.findFirst({
        where: {
          id: projId,
          OR: [
            { managerId: req.user.consultantId },
            { actingManagerId: req.user.consultantId }
          ]
        }
      });
      return !!proj;
    }
    // Consultant
    const proj = await prisma.project.findFirst({
      where: {
        id: projId,
        consultants: {
          some: { consultantId: req.user.consultantId }
        }
      }
    });
    return !!proj;
  };

  try {
    let headers = [];
    let rows = [];

    if (reportCode === '101') {
      if (!sprintId) return res.status(400).json({ error: 'Sprint ID required for Sprint Plan Report' });
      const sprint = await prisma.sprint.findUnique({
        where: { id: parseInt(sprintId) },
        include: {
          project: { include: { customer: true } },
          tasks: { include: { assignedConsultant: true } }
        }
      });
      if (!sprint) return res.status(404).json({ error: 'Sprint not found' });

      // Security check
      const hasAccess = await verifyProjectAccess(sprint.projectId);
      if (!hasAccess) {
        return res.status(403).json({ error: 'Access denied: You do not have access to this sprint\'s project' });
      }

      let filteredTasks = sprint.tasks || [];
      if (taskType === 'Internal') {
        filteredTasks = filteredTasks.filter(t => t.taskType === 'Internal');
      } else if (taskType === 'External') {
        filteredTasks = filteredTasks.filter(t => t.taskType === 'External');
      }

      headers = ['Task Code', 'Task Name', 'Task Type', 'Billing Type', 'Planned Effort (Hrs)', 'Actual Effort (Hrs)', 'Status', 'Assignee'];
      rows = filteredTasks.map(t => [
        t.taskCode || 'N/A',
        t.name,
        t.taskType || 'External',
        t.billingType || 'Billable',
        t.plannedEffort || 0,
        t.actualEffort || 0,
        t.status,
        t.assignedConsultant ? `${t.assignedConsultant.firstName} ${t.assignedConsultant.lastName}` : 'Unassigned'
      ]);

      return res.json({
        reportType,
        headers,
        rows,
        meta: {
          customerName: sprint.project.customer.name,
          projectName: sprint.project.name,
          sprintName: sprint.name,
          taskType
        }
      });

    } else if (reportCode === '102') {
      if (!startDate || !endDate) return res.status(400).json({ error: 'Start Date and End Date are required' });

      const start = new Date(startDate); start.setHours(0,0,0,0);
      const end = new Date(endDate); end.setHours(23,59,59,999);

      const logWhere = {
        logDate: { gte: start, lte: end }
      };

      if (projectId && projectId !== 'All') {
        const hasAccess = await verifyProjectAccess(projectId);
        if (!hasAccess) return res.status(403).json({ error: 'Access denied to this project' });
        logWhere.projectId = projectId;
      } else {
        if (!isPMO && isManager) {
          logWhere.project = {
            OR: [
              { managerId: req.user.consultantId },
              { actingManagerId: req.user.consultantId }
            ]
          };
        }
      }

      const logs = await prisma.timeLog.findMany({
        where: logWhere,
        include: {
          project: { include: { customer: true } },
          task: true,
          consultant: { include: { user: true } }
        },
        orderBy: [
          { project: { name: 'asc' } },
          { logDate: 'asc' }
        ]
      });

      let filteredLogs = logs;
      if (taskType === 'Internal') {
        filteredLogs = logs.filter(l => l.task && l.task.taskType === 'Internal');
      } else if (taskType === 'External') {
        filteredLogs = logs.filter(l => !l.task || l.task.taskType === 'External');
      }

      const projectGroups = {};
      filteredLogs.forEach(l => {
        const pName = l.project.name;
        if (!projectGroups[pName]) {
          projectGroups[pName] = {
            totalHours: 0,
            logs: []
          };
        }
        projectGroups[pName].totalHours += l.hours;
        projectGroups[pName].logs.push(l);
      });

      headers = ['Project Name', 'Consultant Email', 'Task Name', 'Task Type', 'Time Spent (In Hours)', 'Log Date'];
      const finalRows = [];
      const projectSummary = [];

      Object.keys(projectGroups).sort().forEach(pName => {
        const group = projectGroups[pName];
        projectSummary.push({ projectName: pName, totalHours: group.totalHours });
        finalRows.push(['Subtotal', pName, '', '', group.totalHours, '']);
        group.logs.forEach(l => {
          const dateStr = l.logDate.toLocaleDateString('en-GB').replace(/\//g, '-');
          finalRows.push([
            l.project.name,
            l.consultant.user.email,
            l.task ? l.task.name : 'N/A',
            l.task ? (l.task.taskType || 'External') : 'External',
            l.hours,
            dateStr
          ]);
        });
      });

      const totalTimeSpent = filteredLogs.reduce((sum, l) => sum + l.hours, 0);

      return res.json({
        reportType,
        headers,
        rows: finalRows,
        meta: {
          totalTimeSpent,
          startDate,
          endDate,
          taskType,
          projectSummary
        }
      });

    } else if (reportCode === '103') {
      let targetConsultantId = consultantId;
      if (!isPMO && !isManager) {
        targetConsultantId = String(req.user.consultantId);
      }

      if (!targetConsultantId) return res.status(400).json({ error: 'Consultant ID required for Consultant Project Wise Time Report' });
      if (!startDate || !endDate) return res.status(400).json({ error: 'Start Date and End Date are required' });

      const consultant = await prisma.consultant.findUnique({
        where: { id: parseInt(targetConsultantId) },
        include: { user: true }
      });
      if (!consultant) return res.status(404).json({ error: 'Consultant not found' });

      const start = new Date(startDate); start.setHours(0,0,0,0);
      const end = new Date(endDate); end.setHours(23,59,59,999);

      const logWhere = {
        consultantId: parseInt(targetConsultantId),
        logDate: { gte: start, lte: end }
      };

      if (projectId && projectId !== 'All') {
        const hasAccess = await verifyProjectAccess(projectId);
        if (!hasAccess) return res.status(403).json({ error: 'Access denied to this project' });
        logWhere.projectId = projectId;
      } else {
        if (!isPMO && isManager) {
          logWhere.project = {
            OR: [
              { managerId: req.user.consultantId },
              { actingManagerId: req.user.consultantId }
            ]
          };
        } else if (!isPMO && !isManager) {
          // Consultant can only query projects they are part of
          logWhere.project = {
            consultants: {
              some: { consultantId: req.user.consultantId }
            }
          };
        }
      }

      const logs = await prisma.timeLog.findMany({
        where: logWhere,
        include: {
          project: true,
          task: true,
          consultant: { include: { user: true } }
        },
        orderBy: [
          { project: { name: 'asc' } },
          { logDate: 'asc' }
        ]
      });

      let filteredLogs = logs;
      if (taskType === 'Internal') {
        filteredLogs = logs.filter(l => l.task && l.task.taskType === 'Internal');
      } else if (taskType === 'External') {
        filteredLogs = logs.filter(l => !l.task || l.task.taskType === 'External');
      }

      const projectGroups = {};
      filteredLogs.forEach(l => {
        const pName = l.project.name;
        if (!projectGroups[pName]) {
          projectGroups[pName] = {
            totalHours: 0,
            logs: []
          };
        }
        projectGroups[pName].totalHours += l.hours;
        projectGroups[pName].logs.push(l);
      });

      headers = ['Consultant Email', 'Project Name', 'Task Name', 'Task Type', 'Time Spent (In Hours)', 'Log Date'];
      const finalRows = [];
      const projectSummary = [];
      
      Object.keys(projectGroups).sort().forEach(pName => {
        const group = projectGroups[pName];
        projectSummary.push({ projectName: pName, totalHours: group.totalHours });
        finalRows.push(['Subtotal', pName, '', '', group.totalHours, '']);
        group.logs.forEach(l => {
          const dateStr = l.logDate.toLocaleDateString('en-GB').replace(/\//g, '-');
          finalRows.push([
            l.consultant.user.email,
            l.project.name,
            l.task ? l.task.name : 'N/A',
            l.task ? (l.task.taskType || 'External') : 'External',
            l.hours,
            dateStr
          ]);
        });
      });

      const totalTimeSpent = filteredLogs.reduce((sum, l) => sum + l.hours, 0);

      return res.json({
        reportType,
        headers,
        rows: finalRows,
        meta: {
          consultantName: `${consultant.firstName} ${consultant.lastName}`,
          consultantEmail: consultant.user.email,
          totalTimeSpent,
          startDate,
          endDate,
          taskType,
          projectSummary
        }
      });

    } else if (reportCode === '104') {
      if (!projectId) return res.status(400).json({ error: 'Project ID required for Sprint Status Report' });
      const hasAccess = await verifyProjectAccess(projectId);
      if (!hasAccess) return res.status(403).json({ error: 'Access denied to this project' });

      if (sprintId && sprintId !== 'All') {
        const sprint = await prisma.sprint.findUnique({
          where: { id: parseInt(sprintId) },
          include: {
            project: { include: { customer: true } },
            tasks: { include: { assignedConsultant: true } }
          }
        });
        if (!sprint) return res.status(404).json({ error: 'Sprint not found' });

        let filteredTasks = sprint.tasks || [];
        if (taskType === 'Internal') {
          filteredTasks = filteredTasks.filter(t => t.taskType === 'Internal');
        } else if (taskType === 'External') {
          filteredTasks = filteredTasks.filter(t => t.taskType === 'External');
        }

        headers = ['Task Code', 'Task Name', 'Assignee', 'Planned Effort (Hrs)', 'Actual Effort (Hrs)', 'Status', 'Priority', 'Category'];
        rows = filteredTasks.map(t => [
          t.taskCode || 'N/A',
          t.name,
          t.assignedConsultant ? `${t.assignedConsultant.firstName} ${t.assignedConsultant.lastName}` : 'Unassigned',
          t.plannedEffort || 0,
          t.actualEffort || 0,
          t.status,
          t.priority || 'Medium',
          t.category || 'Development'
        ]);

        const totalPlanned = filteredTasks.reduce((sum, t) => sum + (t.plannedEffort || 0), 0);
        const totalActual = filteredTasks.reduce((sum, t) => sum + (t.actualEffort || 0), 0);

        const statusCounts = {};
        filteredTasks.forEach(t => {
          const s = t.status || 'TO DO';
          statusCounts[s] = (statusCounts[s] || 0) + 1;
        });

        return res.json({
          reportType,
          headers,
          rows,
          meta: {
            sprintName: sprint.name,
            projectName: sprint.project.name,
            customerName: sprint.project.customer.name,
            startDate: sprint.startDate ? sprint.startDate.toISOString().split('T')[0] : 'N/A',
            endDate: sprint.endDate ? sprint.endDate.toISOString().split('T')[0] : 'N/A',
            status: sprint.status,
            totalPlanned,
            totalActual,
            statusCounts
          }
        });
      } else {
        // All Sprints
        const sprints = await prisma.sprint.findMany({
          where: { projectId },
          include: {
            project: { include: { customer: true } },
            tasks: true
          },
          orderBy: { startDate: 'asc' }
        });
        const project = await prisma.project.findUnique({
          where: { id: projectId },
          include: { customer: true }
        });

        headers = ['Sprint Name', 'Start Date', 'End Date', 'Status', 'Tasks Count', 'Planned Effort (Hrs)', 'Actual Effort (Hrs)'];
        rows = sprints.map(s => {
          let tasks = s.tasks || [];
          if (taskType === 'Internal') {
            tasks = tasks.filter(t => t.taskType === 'Internal');
          } else if (taskType === 'External') {
            tasks = tasks.filter(t => t.taskType === 'External');
          }
          const pEffort = tasks.reduce((sum, t) => sum + (t.plannedEffort || 0), 0);
          const aEffort = tasks.reduce((sum, t) => sum + (t.actualEffort || 0), 0);
          return [
            s.name,
            s.startDate ? s.startDate.toISOString().split('T')[0] : 'N/A',
            s.endDate ? s.endDate.toISOString().split('T')[0] : 'N/A',
            s.status,
            tasks.length,
            pEffort,
            aEffort
          ];
        });

        return res.json({
          reportType,
          headers,
          rows,
          meta: {
            sprintName: 'All Sprints',
            projectName: project.name,
            customerName: project.customer.name,
            sprintsSummary: sprints.map(s => {
              let tasks = s.tasks || [];
              if (taskType === 'Internal') {
                tasks = tasks.filter(t => t.taskType === 'Internal');
              } else if (taskType === 'External') {
                tasks = tasks.filter(t => t.taskType === 'External');
              }
              return {
                name: s.name,
                planned: tasks.reduce((sum, t) => sum + (t.plannedEffort || 0), 0),
                actual: tasks.reduce((sum, t) => sum + (t.actualEffort || 0), 0)
              };
            })
          }
        });
      }

    } else if (reportCode === '105') {
      if (!startDate || !endDate) return res.status(400).json({ error: 'Start Date and End Date are required' });
      const start = new Date(startDate); start.setHours(0,0,0,0);
      const end = new Date(endDate); end.setHours(23,59,59,999);

      const logWhere = {
        logDate: { gte: start, lte: end }
      };
      if (consultantId && consultantId !== 'All') {
        logWhere.consultantId = parseInt(consultantId);
      }

      const logs = await prisma.timeLog.findMany({
        where: logWhere,
        include: {
          consultant: { include: { user: true } },
          project: true,
          task: true
        },
        orderBy: { logDate: 'asc' }
      });

      let filteredLogs = logs;
      if (taskType === 'Internal') {
        filteredLogs = logs.filter(l => l.task && l.task.taskType === 'Internal');
      } else if (taskType === 'External') {
        filteredLogs = logs.filter(l => !l.task || l.task.taskType === 'External');
      }

      const getWeekRange = (date) => {
        const d = new Date(date);
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1);
        const monday = new Date(d.setDate(diff));
        monday.setHours(0,0,0,0);
        const sunday = new Date(monday);
        sunday.setDate(monday.getDate() + 6);
        sunday.setHours(23,59,59,999);
        
        const monStr = monday.toLocaleDateString('en-GB').replace(/\//g, '-');
        const sunStr = sunday.toLocaleDateString('en-GB').replace(/\//g, '-');
        return { key: monday.getTime(), label: `${monStr} To ${sunStr}` };
      };

      const groups = {};
      filteredLogs.forEach(l => {
        const cName = `${l.consultant.firstName} ${l.consultant.lastName}`;
        const { key, label } = getWeekRange(l.logDate);
        if (!groups[cName]) {
          groups[cName] = {};
        }
        if (!groups[cName][key]) {
          groups[cName][key] = {
            label,
            hours: 0,
            projects: new Set(),
            logsCount: 0
          };
        }
        groups[cName][key].hours += l.hours;
        groups[cName][key].projects.add(l.project.name);
        groups[cName][key].logsCount += 1;
      });

      headers = ['Consultant Name', 'Week Period', 'Total Hours Logged', 'Projects Worked On', 'Logs Count'];
      const finalRows = [];
      const consultantSummary = [];

      Object.keys(groups).sort().forEach(cName => {
        let totalC = 0;
        Object.keys(groups[cName]).sort().forEach(wKey => {
          const w = groups[cName][wKey];
          totalC += w.hours;
          finalRows.push([
            cName,
            w.label,
            w.hours,
            Array.from(w.projects).join(', '),
            w.logsCount
          ]);
        });
        consultantSummary.push({ consultantName: cName, totalHours: totalC });
        finalRows.push(['Subtotal', cName, totalC, '', '']);
      });

      const totalTimeSpent = filteredLogs.reduce((sum, l) => sum + l.hours, 0);

      return res.json({
        reportType,
        headers,
        rows: finalRows,
        meta: {
          startDate,
          endDate,
          totalTimeSpent,
          consultantSummary
        }
      });

    } else if (reportCode === '106') {
      if (!projectId || projectId === 'All') {
        return res.status(400).json({ error: 'Project ID is required' });
      }
      if (!startDate || !endDate) {
        return res.status(400).json({ error: 'Start Date and End Date are required' });
      }

      const hasAccess = await verifyProjectAccess(projectId);
      if (!hasAccess) return res.status(403).json({ error: 'Access denied to this project' });

      const p = await prisma.project.findUnique({
        where: { id: projectId },
        include: {
          customer: true,
          manager: true
        }
      });
      if (!p) return res.status(404).json({ error: 'Project not found' });

      const sprints = await prisma.sprint.findMany({
        where: { projectId },
        orderBy: { id: 'asc' }
      });

      const start = new Date(startDate); start.setHours(0,0,0,0);
      const end = new Date(endDate); end.setHours(23,59,59,999);

      const logs = await prisma.timeLog.findMany({
        where: {
          projectId,
          logDate: { gte: start, lte: end }
        },
        include: {
          consultant: { include: { user: true } }
        }
      });

      const totalConsumedHours = logs.reduce((sum, l) => sum + l.hours, 0);

      const totalSprints = sprints.length;
      const completedSprints = sprints.filter(s => {
        const sStatus = (s.status || '').trim().toUpperCase();
        return sStatus === 'CLOSED';
      }).length;
      const remainingSprints = totalSprints - completedSprints;

      const sprintsData = sprints.map((s, idx) => {
        const sprintLogs = logs.filter(l => l.sprintId === s.id);
        const consMap = {};
        sprintLogs.forEach(l => {
          const cName = `${l.consultant.firstName} ${l.consultant.lastName}`;
          consMap[cName] = (consMap[cName] || 0) + l.hours;
        });
        const consultantsList = Object.keys(consMap).sort().map(name => ({
          name,
          hours: consMap[name]
        }));
        const totalHours = sprintLogs.reduce((sum, l) => sum + l.hours, 0);
        return {
          sprintNumber: idx + 1,
          id: s.id,
          name: s.name,
          consultants: consultantsList,
          totalHours
        };
      });

      const generalLogs = logs.filter(l => !l.sprintId);
      let generalSprint = null;
      if (generalLogs.length > 0) {
        const consMap = {};
        generalLogs.forEach(l => {
          const cName = `${l.consultant.firstName} ${l.consultant.lastName}`;
          consMap[cName] = (consMap[cName] || 0) + l.hours;
        });
        const consultantsList = Object.keys(consMap).sort().map(name => ({
          name,
          hours: consMap[name]
        }));
        const totalHours = generalLogs.reduce((sum, l) => sum + l.hours, 0);
        generalSprint = {
          sprintNumber: null,
          name: 'Other Tasks (No Sprint)',
          consultants: consultantsList,
          totalHours
        };
      }

      const totalConsMap = {};
      logs.forEach(l => {
        const cName = `${l.consultant.firstName} ${l.consultant.lastName}`;
        totalConsMap[cName] = (totalConsMap[cName] || 0) + l.hours;
      });
      const grandTotalList = Object.keys(totalConsMap).sort().map(name => ({
        name,
        hours: totalConsMap[name]
      }));

      const balanceHours = p.plannedEffortHours ? p.plannedEffortHours - totalConsumedHours : null;

      const formatDateStr = (d) => {
        if (!d) return 'N/A';
        const dateObj = new Date(d);
        if (isNaN(dateObj.getTime())) return 'N/A';
        return dateObj.toLocaleDateString('en-GB').replace(/\//g, '-');
      };

      const projectStartDate = formatDateStr(p.startDate);
      const projectEndDate = formatDateStr(p.endDate);

      headers = ['Consultant Name', 'Total Efforts'];
      rows = grandTotalList.map(c => [c.name, c.hours.toFixed(2)]);

      return res.json({
        reportType,
        headers,
        rows,
        meta: {
          projectName: p.name,
          projectStartDate,
          projectEndDate,
          totalSprints,
          completedSprints,
          remainingSprints,
          plannedHours: p.plannedEffortHours || 0,
          actualHours: totalConsumedHours,
          balanceHours: balanceHours !== null ? balanceHours : '',
          reportStartDate: startDate.split('-').reverse().join('-'),
          reportEndDate: endDate.split('-').reverse().join('-'),
          generatedAt: new Date().toLocaleString('en-GB'),
          sprints: sprintsData,
          generalSprint,
          totalProjectTimeSpent: grandTotalList,
          grandTotalHours: totalConsumedHours
        }
      });
    }

    res.json({ reportType, headers, rows });
  } catch (err) {
    console.error('Report preview error:', err);
    res.status(500).json({ error: 'Failed to generate preview' });
  }
});

// --- REPORT GENERATION API (CSV Export) ---

app.get('/api/reports', authenticateToken, async (req, res) => {
  const { reportType, projectId, sprintId, taskType, consultantId, startDate, endDate } = req.query;

  if (!reportType) {
    return res.status(400).json({ error: 'Report type parameter required' });
  }

  // Resolve report code
  let reportCode = '';
  if (reportType.startsWith('101')) reportCode = '101';
  else if (reportType.startsWith('102')) reportCode = '102';
  else if (reportType.startsWith('103')) reportCode = '103';
  else if (reportType.startsWith('104')) reportCode = '104';
  else if (reportType.startsWith('105')) reportCode = '105';
  else if (reportType.startsWith('106')) reportCode = '106';

  if (!reportCode) {
    return res.status(400).json({ error: 'Unsupported report type' });
  }

  // Role-based Access Check
  const userRoles = req.user.roles || [];
  const isPMO = userRoles.includes('PMO');
  const isManager = userRoles.includes('Manager');
  const isConsultant = userRoles.includes('Consultant');

  const allowedRoles = {
    '101': ['PMO', 'Manager', 'Consultant'],
    '102': ['PMO', 'Manager'],
    '103': ['PMO', 'Manager', 'Consultant'],
    '104': ['PMO', 'Manager'],
    '105': ['PMO'],
    '106': ['PMO']
  };

  const allowed = allowedRoles[reportCode];
  if (!allowed || !allowed.some(r => userRoles.includes(r))) {
    return res.status(403).json({ error: 'Access denied: Insufficient permissions for this report' });
  }

  // Security bounds helper for project-based access
  const verifyProjectAccess = async (projId) => {
    if (!projId) return false;
    if (isPMO) return true;
    if (isManager) {
      const proj = await prisma.project.findFirst({
        where: {
          id: projId,
          OR: [
            { managerId: req.user.consultantId },
            { actingManagerId: req.user.consultantId }
          ]
        }
      });
      return !!proj;
    }
    // Consultant
    const proj = await prisma.project.findFirst({
      where: {
        id: projId,
        consultants: {
          some: { consultantId: req.user.consultantId }
        }
      }
    });
    return !!proj;
  };

  try {
    let filename = `${reportType.replace(/\s+/g, '_')}_Report.csv`;
    let csvContent = '';

    if (reportCode === '101') {
      if (!sprintId) return res.status(400).json({ error: 'Sprint ID required' });
      const sprint = await prisma.sprint.findUnique({
        where: { id: parseInt(sprintId) },
        include: {
          project: { include: { customer: true } },
          tasks: { include: { assignedConsultant: true } }
        }
      });
      if (!sprint) return res.status(404).json({ error: 'Sprint not found' });

      // Security check
      const hasAccess = await verifyProjectAccess(sprint.projectId);
      if (!hasAccess) {
        return res.status(403).json({ error: 'Access denied' });
      }

      let filteredTasks = sprint.tasks || [];
      if (taskType === 'Internal') {
        filteredTasks = filteredTasks.filter(t => t.taskType === 'Internal');
      } else if (taskType === 'External') {
        filteredTasks = filteredTasks.filter(t => t.taskType === 'External');
      }

      csvContent = 'Task Code,Task Name,Task Type,Billing Type,Planned Effort (Hrs),Actual Effort (Hrs),Status,Assignee\n';
      filteredTasks.forEach(t => {
        const assignee = t.assignedConsultant ? `${t.assignedConsultant.firstName} ${t.assignedConsultant.lastName}` : 'Unassigned';
        csvContent += `"${t.taskCode || 'N/A'}","${t.name.replace(/"/g, '""')}","${t.taskType || 'External'}","${t.billingType || 'Billable'}",${t.plannedEffort || 0},${t.actualEffort || 0},"${t.status}","${assignee}"\n`;
      });

    } else if (reportCode === '102') {
      if (!startDate || !endDate) return res.status(400).json({ error: 'Dates required' });
      const start = new Date(startDate); start.setHours(0,0,0,0);
      const end = new Date(endDate); end.setHours(23,59,59,999);

      const logWhere = {
        logDate: { gte: start, lte: end }
      };

      if (projectId && projectId !== 'All') {
        const hasAccess = await verifyProjectAccess(projectId);
        if (!hasAccess) return res.status(403).json({ error: 'Access denied' });
        logWhere.projectId = projectId;
      } else {
        if (!isPMO && isManager) {
          logWhere.project = {
            OR: [
              { managerId: req.user.consultantId },
              { actingManagerId: req.user.consultantId }
            ]
          };
        }
      }

      const logs = await prisma.timeLog.findMany({
        where: logWhere,
        include: {
          project: true,
          task: true,
          consultant: { include: { user: true } }
        },
        orderBy: [
          { project: { name: 'asc' } },
          { logDate: 'asc' }
        ]
      });

      let filteredLogs = logs;
      if (taskType === 'Internal') {
        filteredLogs = logs.filter(l => l.task && l.task.taskType === 'Internal');
      } else if (taskType === 'External') {
        filteredLogs = logs.filter(l => !l.task || l.task.taskType === 'External');
      }

      const projectGroups = {};
      filteredLogs.forEach(l => {
        const pName = l.project.name;
        if (!projectGroups[pName]) {
          projectGroups[pName] = {
            totalHours: 0,
            logs: []
          };
        }
        projectGroups[pName].totalHours += l.hours;
        projectGroups[pName].logs.push(l);
      });

      csvContent = 'Project Name,Consultant Email,Task Name,Task Type,Time Spent (In Hours),Log Date\n';
      Object.keys(projectGroups).sort().forEach(pName => {
        const group = projectGroups[pName];
        csvContent += `"Subtotal","${pName}","","",${group.totalHours},""\n`;
        group.logs.forEach(l => {
          const dateStr = l.logDate.toLocaleDateString('en-GB').replace(/\//g, '-');
          csvContent += `"${l.project.name}","${l.consultant.user.email}","${(l.task ? l.task.name : 'N/A').replace(/"/g, '""')}","${l.task ? (l.task.taskType || 'External') : 'External'}",${l.hours},"${dateStr}"\n`;
        });
      });

    } else if (reportCode === '103') {
      let targetConsultantId = consultantId;
      if (!isPMO && !isManager) {
        targetConsultantId = String(req.user.consultantId);
      }

      if (!targetConsultantId) return res.status(400).json({ error: 'Consultant ID required' });
      if (!startDate || !endDate) return res.status(400).json({ error: 'Dates required' });

      const start = new Date(startDate); start.setHours(0,0,0,0);
      const end = new Date(endDate); end.setHours(23,59,59,999);

      const logWhere = {
        consultantId: parseInt(targetConsultantId),
        logDate: { gte: start, lte: end }
      };

      if (projectId && projectId !== 'All') {
        const hasAccess = await verifyProjectAccess(projectId);
        if (!hasAccess) return res.status(403).json({ error: 'Access denied' });
        logWhere.projectId = projectId;
      } else {
        if (!isPMO && isManager) {
          logWhere.project = {
            OR: [
              { managerId: req.user.consultantId },
              { actingManagerId: req.user.consultantId }
            ]
          };
        } else if (!isPMO && !isManager) {
          logWhere.project = {
            consultants: {
              some: { consultantId: req.user.consultantId }
            }
          };
        }
      }

      const logs = await prisma.timeLog.findMany({
        where: logWhere,
        include: {
          project: true,
          task: true,
          consultant: { include: { user: true } }
        },
        orderBy: [
          { project: { name: 'asc' } },
          { logDate: 'asc' }
        ]
      });

      let filteredLogs = logs;
      if (taskType === 'Internal') {
        filteredLogs = logs.filter(l => l.task && l.task.taskType === 'Internal');
      } else if (taskType === 'External') {
        filteredLogs = logs.filter(l => !l.task || l.task.taskType === 'External');
      }

      const projectGroups = {};
      filteredLogs.forEach(l => {
        const pName = l.project.name;
        if (!projectGroups[pName]) {
          projectGroups[pName] = {
            totalHours: 0,
            logs: []
          };
        }
        projectGroups[pName].totalHours += l.hours;
        projectGroups[pName].logs.push(l);
      });

      csvContent = 'Consultant Email,Project Name,Task Name,Task Type,Time Spent (In Hours),Log Date\n';
      Object.keys(projectGroups).sort().forEach(pName => {
        const group = projectGroups[pName];
        csvContent += `"Subtotal","${pName}","","",${group.totalHours},""\n`;
        group.logs.forEach(l => {
          const dateStr = l.logDate.toLocaleDateString('en-GB').replace(/\//g, '-');
          csvContent += `"${l.consultant.user.email}","${l.project.name}","${(l.task ? l.task.name : 'N/A').replace(/"/g, '""')}","${l.task ? (l.task.taskType || 'External') : 'External'}",${l.hours},"${dateStr}"\n`;
        });
      });

    } else if (reportCode === '104') {
      if (!projectId) return res.status(400).json({ error: 'Project ID required' });
      const hasAccess = await verifyProjectAccess(projectId);
      if (!hasAccess) return res.status(403).json({ error: 'Access denied' });

      if (sprintId && sprintId !== 'All') {
        const sprint = await prisma.sprint.findUnique({
          where: { id: parseInt(sprintId) },
          include: {
            tasks: { include: { assignedConsultant: true } }
          }
        });
        if (!sprint) return res.status(404).json({ error: 'Sprint not found' });

        let filteredTasks = sprint.tasks || [];
        if (taskType === 'Internal') {
          filteredTasks = filteredTasks.filter(t => t.taskType === 'Internal');
        } else if (taskType === 'External') {
          filteredTasks = filteredTasks.filter(t => t.taskType === 'External');
        }

        csvContent = 'Task Code,Task Name,Assignee,Planned Effort (Hrs),Actual Effort (Hrs),Status,Priority,Category\n';
        filteredTasks.forEach(t => {
          const assignee = t.assignedConsultant ? `${t.assignedConsultant.firstName} ${t.assignedConsultant.lastName}` : 'Unassigned';
          csvContent += `"${t.taskCode || 'N/A'}","${t.name.replace(/"/g, '""')}","${assignee}",${t.plannedEffort || 0},${t.actualEffort || 0},"${t.status}","${t.priority || 'Medium'}","${t.category || 'Development'}"\n`;
        });
      } else {
        // All sprints
        const sprints = await prisma.sprint.findMany({
          where: { projectId },
          include: { tasks: true }
        });
        csvContent = 'Sprint Name,Start Date,End Date,Status,Tasks Count,Planned Effort (Hrs),Actual Effort (Hrs)\n';
        sprints.forEach(s => {
          let tasks = s.tasks || [];
          if (taskType === 'Internal') {
            tasks = tasks.filter(t => t.taskType === 'Internal');
          } else if (taskType === 'External') {
            tasks = tasks.filter(t => t.taskType === 'External');
          }
          const pEffort = tasks.reduce((sum, t) => sum + (t.plannedEffort || 0), 0);
          const aEffort = tasks.reduce((sum, t) => sum + (t.actualEffort || 0), 0);
          const start = s.startDate ? s.startDate.toISOString().split('T')[0] : 'N/A';
          const end = s.endDate ? s.endDate.toISOString().split('T')[0] : 'N/A';
          csvContent += `"${s.name}",${start},${end},"${s.status}",${tasks.length},${pEffort},${aEffort}\n`;
        });
      }

    } else if (reportCode === '105') {
      if (!startDate || !endDate) return res.status(400).json({ error: 'Dates required' });
      const start = new Date(startDate); start.setHours(0,0,0,0);
      const end = new Date(endDate); end.setHours(23,59,59,999);

      const logWhere = {
        logDate: { gte: start, lte: end }
      };
      if (consultantId && consultantId !== 'All') {
        logWhere.consultantId = parseInt(consultantId);
      }

      const logs = await prisma.timeLog.findMany({
        where: logWhere,
        include: {
          consultant: { include: { user: true } },
          project: true,
          task: true
        },
        orderBy: { logDate: 'asc' }
      });

      let filteredLogs = logs;
      if (taskType === 'Internal') {
        filteredLogs = logs.filter(l => l.task && l.task.taskType === 'Internal');
      } else if (taskType === 'External') {
        filteredLogs = logs.filter(l => !l.task || l.task.taskType === 'External');
      }

      const getWeekRange = (date) => {
        const d = new Date(date);
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1);
        const monday = new Date(d.setDate(diff));
        monday.setHours(0,0,0,0);
        const sunday = new Date(monday);
        sunday.setDate(monday.getDate() + 6);
        sunday.setHours(23,59,59,999);
        
        const monStr = monday.toLocaleDateString('en-GB').replace(/\//g, '-');
        const sunStr = sunday.toLocaleDateString('en-GB').replace(/\//g, '-');
        return { key: monday.getTime(), label: `${monStr} To ${sunStr}` };
      };

      const groups = {};
      filteredLogs.forEach(l => {
        const cName = `${l.consultant.firstName} ${l.consultant.lastName}`;
        const { key, label } = getWeekRange(l.logDate);
        if (!groups[cName]) groups[cName] = {};
        if (!groups[cName][key]) {
          groups[cName][key] = {
            label,
            hours: 0,
            projects: new Set(),
            logsCount: 0
          };
        }
        groups[cName][key].hours += l.hours;
        groups[cName][key].projects.add(l.project.name);
        groups[cName][key].logsCount += 1;
      });

      csvContent = 'Consultant Name,Week Period,Total Hours Logged,Projects Worked On,Logs Count\n';
      Object.keys(groups).sort().forEach(cName => {
        let totalC = 0;
        Object.keys(groups[cName]).sort().forEach(wKey => {
          const w = groups[cName][wKey];
          totalC += w.hours;
          csvContent += `"${cName}","${w.label}",${w.hours},"${Array.from(w.projects).join(', ').replace(/"/g, '""')}",${w.logsCount}\n`;
        });
        csvContent += `"Subtotal","${cName}",${totalC},"",""\n`;
      });

    } else if (reportCode === '106') {
      if (!projectId || projectId === 'All') {
        return res.status(400).json({ error: 'Project ID is required' });
      }
      if (!startDate || !endDate) {
        return res.status(400).json({ error: 'Start Date and End Date are required' });
      }

      const hasAccess = await verifyProjectAccess(projectId);
      if (!hasAccess) return res.status(403).json({ error: 'Access denied to this project' });

      const p = await prisma.project.findUnique({
        where: { id: projectId },
        include: {
          customer: true,
          manager: true
        }
      });
      if (!p) return res.status(404).json({ error: 'Project not found' });

      const sprints = await prisma.sprint.findMany({
        where: { projectId },
        orderBy: { id: 'asc' }
      });

      const start = new Date(startDate); start.setHours(0,0,0,0);
      const end = new Date(endDate); end.setHours(23,59,59,999);

      const logs = await prisma.timeLog.findMany({
        where: {
          projectId,
          logDate: { gte: start, lte: end }
        },
        include: {
          consultant: { include: { user: true } }
        }
      });

      const totalConsumedHours = logs.reduce((sum, l) => sum + l.hours, 0);

      const totalSprints = sprints.length;
      const completedSprints = sprints.filter(s => {
        const sStatus = (s.status || '').trim().toUpperCase();
        return sStatus === 'CLOSED';
      }).length;
      const remainingSprints = totalSprints - completedSprints;

      const formatDateStr = (d) => {
        if (!d) return 'N/A';
        const dateObj = new Date(d);
        if (isNaN(dateObj.getTime())) return 'N/A';
        return dateObj.toLocaleDateString('en-GB').replace(/\//g, '-');
      };

      const projectStartDate = formatDateStr(p.startDate);
      const projectEndDate = formatDateStr(p.endDate);

      const balanceHours = p.plannedEffortHours ? p.plannedEffortHours - totalConsumedHours : null;

      csvContent = 'Project Status Report\n';
      csvContent += `Total Time Spent: ${totalConsumedHours.toFixed(2)} Hrs\n`;
      csvContent += `Report Period: ${startDate.split('-').reverse().join('-')} To ${endDate.split('-').reverse().join('-')} (Generated On: ${new Date().toLocaleDateString('en-GB')})\n\n`;

      csvContent += 'Project Name,Start Date,End Date\n';
      csvContent += `"${p.name}","${projectStartDate}","${projectEndDate}"\n\n`;

      csvContent += 'Sprint Metrics Summary\n';
      csvContent += `Total Sprints,${totalSprints},Total Estimated Project Hrs,${p.plannedEffortHours || ''}\n`;
      csvContent += `Completed Sprints,${completedSprints},Total Consumed Hrs,${totalConsumedHours.toFixed(2)}\n`;
      csvContent += `Remaining Sprints,${remainingSprints},Balance Remaining Hrs,${balanceHours !== null ? balanceHours.toFixed(2) : ''}\n\n`;

      sprints.forEach((s, idx) => {
        const sprintLogs = logs.filter(l => l.sprintId === s.id);
        const consMap = {};
        sprintLogs.forEach(l => {
          const cName = `${l.consultant.firstName} ${l.consultant.lastName}`;
          consMap[cName] = (consMap[cName] || 0) + l.hours;
        });

        csvContent += `Sprint-${idx + 1}: ${s.name}\n`;
        csvContent += 'Consultant Name,Total Efforts\n';
        Object.keys(consMap).sort().forEach(name => {
          csvContent += `"${name}",${consMap[name].toFixed(2)}\n`;
        });
        const sprintTotal = sprintLogs.reduce((sum, l) => sum + l.hours, 0);
        csvContent += `Total,${sprintTotal.toFixed(2)}\n\n`;
      });

      const generalLogs = logs.filter(l => !l.sprintId);
      if (generalLogs.length > 0) {
        const consMap = {};
        generalLogs.forEach(l => {
          const cName = `${l.consultant.firstName} ${l.consultant.lastName}`;
          consMap[cName] = (consMap[cName] || 0) + l.hours;
        });

        csvContent += 'Other Tasks (No Sprint)\n';
        csvContent += 'Consultant Name,Total Efforts\n';
        Object.keys(consMap).sort().forEach(name => {
          csvContent += `"${name}",${consMap[name].toFixed(2)}\n`;
        });
        const generalTotal = generalLogs.reduce((sum, l) => sum + l.hours, 0);
        csvContent += `Total,${generalTotal.toFixed(2)}\n\n`;
      }

      const totalConsMap = {};
      logs.forEach(l => {
        const cName = `${l.consultant.firstName} ${l.consultant.lastName}`;
        totalConsMap[cName] = (totalConsMap[cName] || 0) + l.hours;
      });

      csvContent += 'Total Project Time Spent\n';
      csvContent += 'Consultant Name,Total Efforts\n';
      Object.keys(totalConsMap).sort().forEach(name => {
        csvContent += `"${name}",${totalConsMap[name].toFixed(2)}\n`;
      });
      csvContent += `Total,${totalConsumedHours.toFixed(2)}\n`;
    }

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csvContent);
  } catch (error) {
    console.error('Failed to generate report:', error);
    res.status(500).json({ error: 'Failed to generate report' });
  }
});

// Fallback all non-API GET requests to React's index.html to support SPA routing
app.use((req, res, next) => {
  if (req.method === 'GET' && !req.path.startsWith('/api') && !req.path.includes('.')) {
    return res.sendFile(path.join(__dirname, 'public', 'index.html'));
  }
  next();
});

app.listen(PORT, () => {
  console.log(`🚀 ProjectPulse Server running at http://localhost:${PORT}`);
});
