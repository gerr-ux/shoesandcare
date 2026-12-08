import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const includeInactive = searchParams.get('all') === 'true';

    const services = await prisma.service.findMany({
      where: includeInactive ? {} : { isActive: true },
      orderBy: { id: 'asc' },
    });

    return NextResponse.json({ services });
  } catch (error) {
    console.error('GET services error:', error);
    return NextResponse.json({ error: 'Gagal memuat daftar layanan' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Hanya Admin yang diizinkan' }, { status: 403 });
    }

    const body = await request.json();
    const { serviceName, description, price, estimatedDays, isActive } = body;

    if (!serviceName || !price || !estimatedDays) {
      return NextResponse.json(
        { error: 'Nama layanan, harga, dan estimasi hari wajib diisi' },
        { status: 400 }
      );
    }

    const created = await prisma.service.create({
      data: {
        serviceName: serviceName.trim(),
        description: description?.trim() || '',
        price: Number(price),
        estimatedDays: Number(estimatedDays),
        isActive: isActive !== undefined ? Boolean(isActive) : true,
      },
    });

    return NextResponse.json({ message: 'Layanan berhasil ditambahkan', service: created }, { status: 201 });
  } catch (error) {
    console.error('POST service error:', error);
    return NextResponse.json({ error: 'Gagal menambah layanan' }, { status: 500 });
  }
}
