import * as path from 'path';
import { config } from 'dotenv';
config({ path: path.resolve(__dirname, '..', '..', '.env') });

import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const BCRYPT_ROUNDS = 10;

async function main() {
  const env = process.env.NODE_ENV ?? 'development';
  if (env === 'production') {
    console.log('Skipping seed in production environment.');
    return;
  }

  console.log(`Seeding database (env: ${env})...`);

  const merchant1 = await prisma.merchant.upsert({
    where: { email: 'tienda-tech@example.com' },
    update: {},
    create: {
      id: '550e8400-e29b-41d4-a716-446655440000',
      name: 'Tienda Tech',
      email: 'tienda-tech@example.com',
      active: true,
    },
  });

  const merchant2 = await prisma.merchant.upsert({
    where: { email: 'farmacia-salud@example.com' },
    update: {},
    create: {
      id: '550e8400-e29b-41d4-a716-446655440010',
      name: 'Farmacia Salud',
      email: 'farmacia-salud@example.com',
      active: true,
    },
  });

  const courier1 = await prisma.courier.upsert({
    where: { email: 'carlos.mensajero@example.com' },
    update: {},
    create: {
      id: '550e8400-e29b-41d4-a716-446655440001',
      name: 'Carlos Mensajero',
      email: 'carlos.mensajero@example.com',
      active: true,
    },
  });

  const courier2 = await prisma.courier.upsert({
    where: { email: 'ana.express@example.com' },
    update: {},
    create: {
      id: '550e8400-e29b-41d4-a716-446655440002',
      name: 'Ana Express',
      email: 'ana.express@example.com',
      active: true,
    },
  });

  await prisma.merchantRate.upsert({
    where: {
      merchantId_version: {
        merchantId: merchant1.id,
        version: 1,
      },
    },
    update: {},
    create: {
      merchantId: merchant1.id,
      baseAmount: 5000,
      perKmAmount: 1200,
      currency: 'COP',
      version: 1,
      validFrom: new Date('2024-01-01'),
    },
  });

  await prisma.merchantRate.upsert({
    where: {
      merchantId_version: {
        merchantId: merchant2.id,
        version: 1,
      },
    },
    update: {},
    create: {
      merchantId: merchant2.id,
      baseAmount: 4500,
      perKmAmount: 1000,
      currency: 'COP',
      version: 1,
      validFrom: new Date('2024-01-01'),
    },
  });

  const hashedPassword = await bcrypt.hash('admin123', BCRYPT_ROUNDS);

  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@routeledger.com' },
    update: { password: hashedPassword },
    create: {
      id: '660e8400-e29b-41d4-a716-446655440100',
      email: 'admin@routeledger.com',
      password: hashedPassword,
      role: 'admin',
      active: true,
    },
  });

  const operator1 = await prisma.user.upsert({
    where: { email: 'operator@routeledger.com' },
    update: { password: hashedPassword },
    create: {
      id: '660e8400-e29b-41d4-a716-446655440101',
      email: 'operator@routeledger.com',
      password: hashedPassword,
      role: 'operator',
      active: true,
    },
  });

  const operator2 = await prisma.user.upsert({
    where: { email: 'operator2@routeledger.com' },
    update: { password: hashedPassword },
    create: {
      id: '660e8400-e29b-41d4-a716-446655440102',
      email: 'operator2@routeledger.com',
      password: hashedPassword,
      role: 'operator',
      active: true,
    },
  });

  for (const merchant of [merchant1, merchant2]) {
    await prisma.userMerchant.upsert({
      where: {
        userId_merchantId: { userId: adminUser.id, merchantId: merchant.id },
      },
      update: {},
      create: { userId: adminUser.id, merchantId: merchant.id },
    });
  }

  await prisma.userMerchant.upsert({
    where: {
      userId_merchantId: { userId: operator1.id, merchantId: merchant1.id },
    },
    update: {},
    create: { userId: operator1.id, merchantId: merchant1.id },
  });

  await prisma.userMerchant.upsert({
    where: {
      userId_merchantId: { userId: operator2.id, merchantId: merchant2.id },
    },
    update: {},
    create: { userId: operator2.id, merchantId: merchant2.id },
  });

  console.log('Seed data:');
  console.log(`  Merchants: ${merchant1.name}, ${merchant2.name}`);
  console.log(`  Couriers: ${courier1.name}, ${courier2.name}`);
  console.log('  Users:');
  console.log('    admin@routeledger.com (admin, all merchants)');
  console.log('    operator@routeledger.com (operator, Tienda Tech)');
  console.log('    operator2@routeledger.com (operator, Farmacia Salud)');
  console.log('  Password for all: admin123');
  console.log('Seeding complete.');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
