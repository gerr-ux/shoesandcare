import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export async function PATCH(request, { params }) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Hanya Admin' }, { status: 403 });
    }

    const id = Number(params.id);
    const body = await request.json();
    const { serviceName, description, price, estimatedDays, isActive } = body;

    const updated = await prisma.service.update({
      where: { id },
      data: {
        ...(serviceName !== undefined && { serviceName: serviceName.trim() }),
        ...(description !== undefined && { description: description.trim() }),
        ...(price !== undefined && { price: Number(price) }),
        ...(estimatedDays !== undefined && { estimatedDays: Number(estimatedDays) }),
        ...(isActive !== undefined && { isActive: Boolean(isActive) }),
      },
    });

    return NextResponse.json({ message: 'Layanan berhasil diperbarui', service: updated });
  } catch (error) {
    console.error('PATCH service error:', error);
    return NextResponse.json({ error: 'Gagal memperbarui layanan' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Hanya Admin' }, { status: 403 });
    }

    const id = Number(params.id);

    // Cek apakah layanan pernah dipakai dalam order_items
    const usedCount = await prisma.orderItem.count({
      where: { serviceId: id },
    });

    if (usedCount > 0) {
      // Soft-disable jika sudah pernah dipakai dalam transaksi historis
      await prisma.service.update({
        where: { id },
        data: { isActive: false },
      });
      return NextResponse.json({
        message: 'Layanan dinonaktifkan karena sudah tercatat pada riwayat transaksi pelanggan.',
      });
    }

    await prisma.service.delete({ where: { id } });
    return NextResponse.json({ message: 'Layanan berhasil dihapus permanen' });
  } catch (error) {
    console.error('DELETE service error:', error);
    return NextResponse.json({ error: 'Gagal menghapus layanan' }, { status: 500 });
  }
}
