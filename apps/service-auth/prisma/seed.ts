import 'dotenv/config';
import { Permission } from '@mini-erp/contracts';
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '../src/generated/prisma/client.js';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env['DATABASE_URL'] }),
});

const descriptions: Record<Permission, string> = {
  [Permission.CUSTOMER_READ]: 'View customers',
  [Permission.CUSTOMER_WRITE]: 'Create and edit customers',
  [Permission.CUSTOMER_ARCHIVE]: 'Archive customers',
  [Permission.INVOICE_READ]: 'View invoices and their history',
  [Permission.INVOICE_WRITE]: 'Create and edit draft invoices and their items',
  [Permission.INVOICE_STATUS_SEND]: 'Send a draft invoice',
  [Permission.INVOICE_STATUS_SETTLE]: 'Mark an invoice as paid or cancel it',
  [Permission.DASHBOARD_READ]: 'View the dashboard',
};

// staff can do the daily work, but archiving customers and settling invoices is for admins
const roles = [
  { code: 'ADMIN', name: 'Administrator', permissions: Object.values(Permission) },
  {
    code: 'STAFF',
    name: 'Staff',
    permissions: [
      Permission.CUSTOMER_READ,
      Permission.CUSTOMER_WRITE,
      Permission.INVOICE_READ,
      Permission.INVOICE_WRITE,
      Permission.INVOICE_STATUS_SEND,
      Permission.DASHBOARD_READ,
    ],
  },
];

// fixed ids, because service-invoices' seed uses them as created_by_id
const users = [
  {
    id: '01940000-0000-7000-8000-000000000001',
    role: 'ADMIN',
    fullName: 'Ayu Lestari',
    email: 'admin@minierp.test',
    password: 'Admin123!',
  },
  {
    id: '01940000-0000-7000-8000-000000000002',
    role: 'STAFF',
    fullName: 'Budi Santoso',
    email: 'staff@minierp.test',
    password: 'Staff123!',
  },
];

async function main(): Promise<void> {
  for (const [code, description] of Object.entries(descriptions)) {
    await prisma.permission.upsert({
      where: { code },
      update: { description },
      create: { code, description },
    });
  }

  for (const role of roles) {
    const saved = await prisma.role.upsert({
      where: { code: role.code },
      update: { name: role.name },
      create: { code: role.code, name: role.name },
    });
    const permissions = await prisma.permission.findMany({
      where: { code: { in: role.permissions } },
    });

    await prisma.rolePermission.deleteMany({ where: { roleId: saved.id } });
    await prisma.rolePermission.createMany({
      data: permissions.map((permission) => ({ roleId: saved.id, permissionId: permission.id })),
    });
  }

  for (const user of users) {
    const role = await prisma.role.findUniqueOrThrow({ where: { code: user.role } });
    const data = {
      roleId: role.id,
      fullName: user.fullName,
      email: user.email,
      passwordHash: await bcrypt.hash(user.password, 10),
    };
    await prisma.user.upsert({
      where: { id: user.id },
      update: data,
      create: { id: user.id, ...data },
    });
  }

  console.log(
    `auth: ${roles.length} roles, ${Object.keys(descriptions).length} permissions, ${users.length} users`,
  );
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
