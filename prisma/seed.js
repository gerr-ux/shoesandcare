const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('Memulai seeding database Neon PostgreSQL...');

  const adminPassword = await bcrypt.hash('admin123', 10);
  const userPassword = await bcrypt.hash('user123', 10);

  // 1. Seed Users (1 Admin & 1 Demo User)
  const admin = await prisma.user.upsert({
    where: { email: 'admin@solecraft.id' },
    update: {},
    create: {
      name: 'Admin Workshop SoleCraft',
      email: 'admin@solecraft.id',
      password: adminPassword,
      phone: '081234567890',
      address: 'Jl. Raya Serpong No. 88, Tangerang Selatan, Banten',
      role: 'admin',
    },
  });

  const demoUser = await prisma.user.upsert({
    where: { email: 'user@solecraft.id' },
    update: {},
    create: {
      name: 'Raka Pratama',
      email: 'user@solecraft.id',
      password: userPassword,
      phone: '089876543210',
      address: 'Perumahan Griya Asri Blok B2 No. 14, Tangerang',
      role: 'user',
    },
  });

  // 2. Seed 6 Master Services sesuai Dokumen Konsep
  const servicesData = [
    {
      serviceName: 'Fast Clean',
      description: 'Pembersihan cepat pada bagian luar sepatu (upper dan midsole) tanpa mencuci bagian dalam dan tali secara mendalam. Cocok untuk sneakers harian, kanvas, mesh.',
      price: 30000,
      estimatedDays: 1,
      isActive: true,
    },
    {
      serviceName: 'Deep Clean',
      description: 'Pembersihan menyeluruh pada seluruh bagian sepatu meliputi upper, midsole, outsole, insole, serta tali sepatu dengan cairan khusus.',
      price: 50000,
      estimatedDays: 3,
      isActive: true,
    },
    {
      serviceName: 'Unyellowing',
      description: 'Perawatan khusus untuk menghilangkan noda oksidasi kuning pada bagian midsole karet atau icy sole agar kembali cerah.',
      price: 75000,
      estimatedDays: 4,
      isActive: true,
    },
    {
      serviceName: 'Repaint / Recolor',
      description: 'Pengecatan ulang bagian upper atau midsole yang warnanya sudah pudar atau tergores menggunakan cat khusus bahan sepatu.',
      price: 125000,
      estimatedDays: 6,
      isActive: true,
    },
    {
      serviceName: 'Reglue / Repair',
      description: 'Perbaikan perekatan ulang bagian sol sepatu yang terbuka/lepas menggunakan lem khusus berkekuatan tinggi.',
      price: 70000,
      estimatedDays: 4,
      isActive: true,
    },
    {
      serviceName: 'Leather & Suede Care',
      description: 'Perawatan khusus pengembalian kelembapan kulit asli (conditioning) serta penyikatan lembut untuk tekstur bulu suede.',
      price: 65000,
      estimatedDays: 3,
      isActive: true,
    },
  ];

  const existingServices = await prisma.service.count();
  if (existingServices === 0) {
    await prisma.service.createMany({
      data: servicesData,
    });
    console.log('6 layanan standar Shoe Care berhasil ditambahkan.');
  }

  console.log('Seeding selesai!');
  console.log('Akun Admin -> admin@solecraft.id / admin123');
  console.log('Akun User  -> user@solecraft.id / user123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
