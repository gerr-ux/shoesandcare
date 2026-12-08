import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export async function PATCH(request, { params }) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const orderId = Number(params.id);
    const body = await request.json();
    const { action } = body;

    const existingOrder = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!existingOrder) {
      return NextResponse.json({ error: 'Pesanan tidak ditemukan' }, { status: 404 });
    }

    // =========================================================================
    // A. AKSI KHUSUS USER (PELANGGAN)
    // =========================================================================
    if (session.role === 'user') {
      // Kunci otorisasi: hanya boleh mengubah pesanan miliknya sendiri
      if (existingOrder.userId !== Number(session.id)) {
        return NextResponse.json(
          { error: 'Forbidden: Anda tidak memiliki akses ke pesanan ini.' },
          { status: 403 }
        );
      }

      // Kunci otorisasi: hanya boleh edit / cancel saat status masih 'pending'
      if (existingOrder.orderStatus !== 'pending') {
        return NextResponse.json(
          { error: 'Pesanan sudah dikonfirmasi Admin sehingga tidak dapat diubah atau dibatalkan.' },
          { status: 403 }
        );
      }

      if (action === 'cancel') {
        const cancelledOrder = await prisma.order.update({
          where: { id: orderId },
          data: {
            orderStatus: 'cancelled',
            logs: {
              create: {
                changedBy: Number(session.id),
                statusFrom: existingOrder.orderStatus,
                statusTo: 'cancelled',
                remark: 'Dibatalkan secara mandiri oleh pelanggan',
              },
            },
          },
        });
        return NextResponse.json({ message: 'Pesanan berhasil dibatalkan.', order: cancelledOrder });
      }

      if (action === 'user_edit') {
        const { pickupAddress, paymentMethod, itemUpdates } = body;

        if (Array.isArray(itemUpdates)) {
          for (const upd of itemUpdates) {
            await prisma.orderItem.updateMany({
              where: { id: Number(upd.id), orderId },
              data: {
                ...(upd.shoeBrand && { shoeBrand: upd.shoeBrand.trim() }),
                ...(upd.shoeColor && { shoeColor: upd.shoeColor.trim() }),
                ...(upd.itemNotes !== undefined && { itemNotes: upd.itemNotes.trim() }),
              },
            });
          }
        }

        const updatedOrder = await prisma.order.update({
          where: { id: orderId },
          data: {
            ...(pickupAddress !== undefined && { pickupAddress: pickupAddress.trim() }),
            ...(paymentMethod && { paymentMethod }),
            logs: {
              create: {
                changedBy: Number(session.id),
                statusFrom: 'pending',
                statusTo: 'pending',
                remark: 'Pelanggan memperbarui catatan/detail pesanan',
              },
            },
          },
        });

        return NextResponse.json({ message: 'Detail pesanan berhasil diperbarui.', order: updatedOrder });
      }

      return NextResponse.json({ error: 'Aksi user tidak valid' }, { status: 400 });
    }

    // =========================================================================
    // B. AKSI KHUSUS ADMIN (PENGELOLA GERAI)
    // =========================================================================
    if (session.role === 'admin') {
      // 1. Terima Order (pending -> accepted)
      if (action === 'accept') {
        if (existingOrder.orderStatus !== 'pending') {
          return NextResponse.json({ error: 'Hanya pesanan pending yang dapat diterima.' }, { status: 400 });
        }
        const updated = await prisma.order.update({
          where: { id: orderId },
          data: {
            orderStatus: 'accepted',
            logs: {
              create: {
                changedBy: Number(session.id),
                statusFrom: 'pending',
                statusTo: 'accepted',
                remark: 'Pesanan disetujui dan diterima oleh Admin',
              },
            },
          },
        });
        return NextResponse.json({ message: 'Pesanan berhasil diterima!', order: updated });
      }

      // 2. Tolak Order (pending -> rejected + wajib alasan penolakan)
      if (action === 'reject') {
        if (existingOrder.orderStatus !== 'pending') {
          return NextResponse.json({ error: 'Hanya pesanan pending yang dapat ditolak.' }, { status: 400 });
        }
        const { rejectionReason } = body;
        if (!rejectionReason || rejectionReason.trim().length < 3) {
          return NextResponse.json(
            { error: 'Alasan penolakan wajib diisi agar pelanggan mengetahui penyebabnya.' },
            { status: 400 }
          );
        }
        const updated = await prisma.order.update({
          where: { id: orderId },
          data: {
            orderStatus: 'rejected',
            rejectionReason: rejectionReason.trim(),
            logs: {
              create: {
                changedBy: Number(session.id),
                statusFrom: 'pending',
                statusTo: 'rejected',
                remark: `Pesanan ditolak Admin: ${rejectionReason.trim()}`,
              },
            },
          },
        });
        return NextResponse.json({ message: 'Pesanan telah ditolak.', order: updated });
      }

      // 3. Update Progres Pencucian & Foto After
      if (action === 'update_status') {
        const { nextStatus, afterImages } = body;
        const allowedStatuses = ['accepted', 'received', 'in_progress', 'ready', 'completed'];

        if (!allowedStatuses.includes(nextStatus)) {
          return NextResponse.json({ error: 'Status pesanan tidak valid.' }, { status: 400 });
        }

        // Aturan Validasi Bisnis: Tidak boleh 'completed' jika paymentStatus masih 'unpaid'
        if (nextStatus === 'completed' && existingOrder.paymentStatus !== 'paid') {
          return NextResponse.json(
            { error: 'Transaksi tidak dapat diselesaikan (Completed) sebelum status pembayaran LUNAS (Paid).' },
            { status: 400 }
          );
        }

        if (Array.isArray(afterImages)) {
          for (const imgObj of afterImages) {
            if (imgObj.afterImageUrl) {
              await prisma.orderItem.updateMany({
                where: { id: Number(imgObj.itemId), orderId },
                data: { afterImageUrl: imgObj.afterImageUrl },
              });
            }
          }
        }

        const updated = await prisma.order.update({
          where: { id: orderId },
          data: {
            orderStatus: nextStatus,
            logs: {
              create: {
                changedBy: Number(session.id),
                statusFrom: existingOrder.orderStatus,
                statusTo: nextStatus,
                remark: `Status diperbarui oleh Admin menjadi ${nextStatus}`,
              },
            },
          },
        });

        return NextResponse.json({ message: 'Progres pesanan berhasil diperbarui.', order: updated });
      }

      // 4. Konfirmasi Pembayaran Lunas
      if (action === 'mark_paid') {
        const updated = await prisma.order.update({
          where: { id: orderId },
          data: {
            paymentStatus: 'paid',
            logs: {
              create: {
                changedBy: Number(session.id),
                statusFrom: existingOrder.orderStatus,
                statusTo: existingOrder.orderStatus,
                remark: `Pembayaran (${existingOrder.paymentMethod.toUpperCase()}) dikonfirmasi LUNAS oleh Admin`,
              },
            },
          },
        });
        return NextResponse.json({ message: 'Status pembayaran berhasil diubah menjadi LUNAS.', order: updated });
      }
    }

    return NextResponse.json({ error: 'Permintaan tidak valid' }, { status: 400 });
  } catch (error) {
    console.error('PATCH order error:', error);
    return NextResponse.json({ error: 'Terjadi kesalahan saat memproses pesanan' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Hanya Admin yang dapat menghapus transaksi' }, { status: 403 });
    }

    const orderId = Number(params.id);
    await prisma.order.delete({ where: { id: orderId } });

    return NextResponse.json({ message: 'Data transaksi berhasil dihapus.' });
  } catch (error) {
    console.error('DELETE order error:', error);
    return NextResponse.json({ error: 'Gagal menghapus transaksi' }, { status: 500 });
  }
}
