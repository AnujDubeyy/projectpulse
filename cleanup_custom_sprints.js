const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  await prisma.sprint.deleteMany({
    where: { projectId: 'PRJ-TEST-CUSTOM' }
  });
  await prisma.project.deleteMany({
    where: { id: 'PRJ-TEST-CUSTOM' }
  });
  await prisma.customerConsultant.deleteMany({
    where: { customer: { name: 'Test Customer LLC' } }
  });
  await prisma.customer.deleteMany({
    where: { name: 'Test Customer LLC' }
  });
  console.log('Cleanup complete.');
}

main().finally(() => prisma.$disconnect());
