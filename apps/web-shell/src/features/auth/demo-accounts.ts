export interface DemoAccount {
  role: string;
  access: string;
  email: string;
  password: string;
}

// must match apps/service-auth/prisma/seed.ts
export const demoAccounts: DemoAccount[] = [
  {
    role: 'Admin',
    access: 'Full access',
    email: 'admin@minierp.test',
    password: 'Admin123!',
  },
  {
    role: 'Staff',
    access: 'Cannot archive customers, mark paid or cancel',
    email: 'staff@minierp.test',
    password: 'Staff123!',
  },
];
