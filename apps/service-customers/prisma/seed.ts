import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env['DATABASE_URL'] }),
});

// fixed ids and names, because service-invoices' seed points its invoices at them
const customers = [
  {
    name: 'PT Samudra Logistik',
    email: 'finance@samudralogistik.co.id',
    phone: '+62 21 5550 1101',
    address: 'Jl. Yos Sudarso No. 12, Tanjung Priok, Jakarta Utara',
  },
  {
    name: 'PT Nusantara Bahari',
    email: 'ap@nusantarabahari.co.id',
    phone: '+62 31 5550 2202',
    address: 'Jl. Perak Timur No. 45, Surabaya',
  },
  {
    name: 'CV Bintang Timur Shipping',
    email: 'admin@bintangtimur.id',
    phone: '+62 411 555 303',
    address: 'Jl. Nusantara No. 8, Makassar',
  },
  {
    name: 'PT Selat Makmur',
    email: 'billing@selatmakmur.co.id',
    phone: '+62 778 555 404',
    address: 'Jl. Raja Ali Haji No. 3, Batam',
  },
  {
    name: 'PT Arus Kencana',
    email: 'finance@aruskencana.co.id',
    phone: '+62 24 5550 505',
    address: 'Jl. Coaster No. 21, Semarang',
  },
  {
    name: 'PT Dermaga Jaya',
    email: 'accounting@dermagajaya.co.id',
    phone: '+62 61 5550 606',
    address: 'Jl. Sumatera No. 17, Belawan, Medan',
  },
  {
    name: 'CV Laut Biru',
    email: 'halo@lautbiru.id',
    phone: '+62 361 555 707',
    address: 'Jl. Pelabuhan Benoa No. 5, Denpasar',
  },
  {
    name: 'PT Kapal Mas Abadi',
    email: 'invoice@kapalmas.co.id',
    phone: '+62 542 555 808',
    address: 'Jl. Yos Sudarso No. 30, Balikpapan',
  },
  {
    name: 'PT Cahaya Pelabuhan',
    email: 'finance@cahayapelabuhan.co.id',
    phone: '+62 711 555 909',
    address: 'Jl. Boom Baru No. 9, Palembang',
  },
  // archived, to show that old customers stay on their invoices
  {
    name: 'PT Lama Sentosa',
    email: 'office@lamasentosa.co.id',
    phone: '+62 22 5551 010',
    address: 'Jl. Asia Afrika No. 77, Bandung',
    archived: true,
  },
];

const customerId = (n: number): string => `01940000-0000-7000-8001-${String(n).padStart(12, '0')}`;

async function main(): Promise<void> {
  for (const [i, { archived, ...customer }] of customers.entries()) {
    const id = customerId(i + 1);
    const data = { ...customer, customerNo: i + 1, archivedAt: archived ? new Date() : null };
    await prisma.customer.upsert({ where: { id }, update: data, create: { id, ...data } });
  }

  // the numbers are set by hand and upsert still burns one per run, so point the sequence at the last one
  await prisma.$executeRaw`
    SELECT setval(pg_get_serial_sequence('customers.customers', 'customer_no'), MAX(customer_no))
    FROM customers.customers`;

  console.log(`customers: ${customers.length} customers`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
