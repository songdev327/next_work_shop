// prisma/seed.js
const { PrismaClient } = require('@prisma/client');
const dotenv = require('dotenv');
dotenv.config();

const prisma = new PrismaClient();

async function main() {
  // มี user อยู่แล้ว -> ข้าม
  const userCount = await prisma.user.count();
  if (userCount > 0) {
    console.log('Users already exist. Skip seeding.');
    return;
  }

  // สร้างร้านแรก (ถ้ายังไม่มี)
  let shop = await prisma.shop.findFirst();
  if (!shop) {
    shop = await prisma.shop.create({
      data: {
        name: process.env.SUPERADMIN_SHOP_NAME || 'ร้านเริ่มต้น',
        phone: '',
        email: '',
        address: '',
        logo: 'default-logo.png',
        promptpay: ''
      }
    });
  }

  // ผูก Organization กับร้าน (ถ้ายังไม่มี)
  const org = await prisma.organization.findFirst({ where: { shopId: shop.id } });
  if (!org) {
    await prisma.organization.create({
      data: {
        name: shop.name,
        phone: shop.phone || '',
        address: shop.address || '',
        email: shop.email || '',
        website: '',
        promptpay: shop.promptpay || '',
        logo: shop.logo || 'default-logo.png',
        taxCode: '',
        shopId: shop.id
      }
    });
  }

  // ค่าดีฟอลต์ของ superadmin
  const username = process.env.SUPERADMIN_USERNAME || 'admin';
  const password = process.env.SUPERADMIN_PASSWORD || 'admin';
  const displayName = process.env.SUPERADMIN_NAME || 'Super Admin';

  await prisma.user.create({
    data: {
      name: displayName,
      username,
      password,          // *** ตอนนี้ระบบยังเทียบแบบ plain text ***
      level: 'superadmin',
      status: 'use',
      shopId: shop.id
    }
  });

  console.log(`✅ Created superadmin: ${username} / ${password} (shopId=${shop.id})`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
