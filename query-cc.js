const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const cc = await prisma.customerConsultant.findMany();
  console.log('CustomerConsultant mappings:', cc);

  const customers = await prisma.customer.findMany({
    include: { consultants: true }
  });
  console.log('All Customers with consultants count:', customers.map(c => ({ id: c.id, name: c.name, consultantsCount: c.consultants.length })));
}

main().catch(console.error).finally(() => prisma.$disconnect());
