import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export async function PATCH(request, { params }) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const id = Number(params.id);
    const body = await request.json();
    const { role, name, phone, address } = body;

    const updated = await prisma.user.update({
      where: { id },
      data: {
        ...(role && { role }),
        ...(name && { name: name.trim() }),
        ...(phone !== undefined && { phone: phone.trim() }),
        ...(address !== undefined && { address: address.trim() }),
      },
      select: { id: true, name: true, email: true, role: true },
    });

    return NextResponse.json({ message: 'Data pengguna diperbarui', user: updated });
  } catch (error) {
    console.error('PATCH user error:', error);
    return NextResponse.json({ error: 'Gagal memperbarui pengguna' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const id = Number(params.id);
    if (id === Number(session.id)) {
      return NextResponse.json({ error: 'Anda tidak dapat menghapus akun sendiri.' }, { status: 400 });
    }

    await prisma.user.delete({ where: { id } });
    return NextResponse.json({ message: 'Akun pengguna berhasil dihapus.' });
  } catch (error) {
    console.error('DELETE user error:', error);
    return NextResponse.json({ error: 'Gagal menghapus pengguna' }, { status: 500 });
  }
}
