import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { type InvoiceStatus, PrismaClient } from '../src/generated/prisma/client.js';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env['DATABASE_URL'] }),
});

// must match the ids and names in the auth and customers seeds
const ADMIN_ID = '01940000-0000-7000-8000-000000000001';
const STAFF_ID = '01940000-0000-7000-8000-000000000002';
const customers = [
  'PT Samudra Logistik',
  'PT Nusantara Bahari',
  'CV Bintang Timur Shipping',
  'PT Selat Makmur',
  'PT Arus Kencana',
  'PT Dermaga Jaya',
  'CV Laut Biru',
  'PT Kapal Mas Abadi',
  'PT Cahaya Pelabuhan',
  'PT Lama Sentosa',
].map((name, i) => ({ id: `01940000-0000-7000-8001-${String(i + 1).padStart(12, '0')}`, name }));

const services = [
  { description: 'Container freight 20ft, Jakarta - Surabaya', unitPrice: 8_500_000 },
  { description: 'Container freight 40ft, Jakarta - Makassar', unitPrice: 14_750_000 },
  { description: 'Port handling charge', unitPrice: 1_250_000 },
  { description: 'Customs clearance', unitPrice: 2_400_000 },
  { description: 'Warehouse storage per day', unitPrice: 350_000 },
  { description: 'Trucking to consignee', unitPrice: 3_100_000 },
  { description: 'Cargo insurance', unitPrice: 975_000 },
];

// status, how many days ago the invoice was issued and, for paid ones, how many days after issuing
// it was paid; oldest first. The last rows are this month's work: a few payments that came in
// yesterday and today, and fresh invoices that went out
const plan: [InvoiceStatus, number, number?][] = [
  ['PAID', 170],
  ['PAID', 150],
  ['CANCELLED', 140],
  ['PAID', 125],
  ['PAID', 110],
  ['PAID', 95],
  ['PAID', 80],
  ['CANCELLED', 70],
  ['PAID', 64],
  ['SENT', 58],
  ['PAID', 50],
  ['SENT', 46],
  ['PAID', 40],
  ['SENT', 41],
  ['CANCELLED', 30],
  ['PAID', 26],
  ['PAID', 24, 23],
  ['SENT', 20],
  ['PAID', 16, 16],
  ['SENT', 15],
  ['PAID', 12, 11],
  ['SENT', 10],
  ['DRAFT', 8],
  ['SENT', 6],
  ['DRAFT', 4],
  ['DRAFT', 3],
  ['SENT', 2],
  ['DRAFT', 1],
  ['SENT', 1],
  ['DRAFT', 0],
];

const DAY = 24 * 60 * 60 * 1000;
const today = new Date(new Date().toISOString().slice(0, 10));
const daysAgo = (days: number): Date => new Date(today.getTime() - days * DAY);

async function main(): Promise<void> {
  const ids = plan.map((_, i) => `01940000-0000-7000-8002-${String(i + 1).padStart(12, '0')}`);
  // delete and recreate only the seeded invoices, so the seed can run again without touching real data
  await prisma.invoice.deleteMany({ where: { id: { in: ids } } });

  for (const [i, [status, age, paidAfter]] of plan.entries()) {
    // the archived customer only has old invoices
    const customer = customers[age > 100 && i % 3 === 0 ? 9 : i % 9]!;
    const createdById = i % 2 === 0 ? ADMIN_ID : STAFF_ID;
    const issueDate = daysAgo(age);
    // SENT invoices issued more than 30 days ago are past due, that's how overdue shows up
    const dueDate = new Date(issueDate.getTime() + 30 * DAY);

    const items = Array.from({ length: (i % 3) + 1 }, (_, n) => {
      const service = services[(i + n * 2) % services.length]!;
      const quantity = ((i + n) % 4) + 1;
      return { ...service, quantity, amount: service.unitPrice * quantity };
    });
    const total = items.reduce((sum, item) => sum + item.amount, 0);

    const history: {
      fromStatus: InvoiceStatus | null;
      toStatus: InvoiceStatus;
      changedAt: Date;
      note?: string;
    }[] = [{ fromStatus: null, toStatus: 'DRAFT', changedAt: issueDate }];
    if (status === 'SENT' || status === 'PAID') {
      history.push({
        fromStatus: 'DRAFT',
        toStatus: 'SENT',
        changedAt: new Date(issueDate.getTime() + DAY),
      });
    }
    if (status === 'PAID') {
      history.push({
        fromStatus: 'SENT',
        toStatus: 'PAID',
        changedAt: new Date(issueDate.getTime() + (paidAfter ?? Math.min(age, 20)) * DAY),
        note: 'Paid by bank transfer',
      });
    }
    if (status === 'CANCELLED') {
      history.push({
        fromStatus: 'DRAFT',
        toStatus: 'CANCELLED',
        changedAt: new Date(issueDate.getTime() + 2 * DAY),
        note: 'Shipment cancelled by customer',
      });
    }

    await prisma.invoice.create({
      data: {
        id: ids[i],
        invoiceNo: i + 1,
        customerId: customer.id,
        customerName: customer.name,
        status,
        issueDate,
        dueDate,
        totalAmount: total,
        notes: i % 4 === 0 ? 'Payment to BCA 123-456-7890 a.n. PT Mini ERP' : null,
        createdById,
        createdAt: issueDate,
        items: {
          create: items.map(({ description, quantity, unitPrice, amount }) => ({
            description,
            quantity,
            unitPrice,
            amount,
          })),
        },
        history: {
          create: history.map((entry) => ({
            ...entry,
            changedById: entry.toStatus === 'PAID' ? ADMIN_ID : createdById,
          })),
        },
      },
    });
  }

  // the numbers above were set by hand, so the sequence has to continue after the last one
  await prisma.$executeRaw`
    SELECT setval(pg_get_serial_sequence('invoices.invoices', 'invoice_no'), MAX(invoice_no))
    FROM invoices.invoices`;

  console.log(`invoices: ${plan.length} invoices with items and status history`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
