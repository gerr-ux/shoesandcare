import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

function generateOrderCode() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `SC-${y}${m}${d}-${rand}`;
}

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const whereClause = session.role === 'admin' ? {} : { userId: Number(session.id) };

    const orders = await prisma.order.findMany({
      where: whereClause,
      include: {
        user: {
          select: { id: true, name: true, email: true, phone: true, address: true },
        },
        items: {
          include: {
            service: true,
          },
        },
        logs: {
          include: {
            user: { select: { name: true, role: true } },
          },
          orderBy: { loggedAt: 'desc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ orders });
  } catch (error) {
    console.error('GET orders error:', error);
    return NextResponse.json({ error: 'Gagal mengambil data pesanan' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { deliveryMethod, pickupAddress, paymentMethod, items } = body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: 'Minimal harus memasukkan 1 pasang sepatu dalam pesanan.' },
        { status: 400 }
      );
    }

    if (deliveryMethod === 'pick_up' && (!pickupAddress || pickupAddress.trim().length < 5)) {
      return NextResponse.json(
        { error: 'Alamat penjemputan wajib diisi jika memilih layanan Pick Up.' },
        { status: 400 }
      );
    }

    // Ambil harga asli layanan dari database untuk mencegah manipulasi harga dari client
    const serviceIds = items.map((item) => Number(item.serviceId));
    const dbServices = await prisma.service.findMany({
      where: { id: { in: serviceIds }, isActive: true },
    });

    const serviceMap = new Map(dbServices.map((s) => [s.id, s]));

    let itemsSubtotal = 0;
    const preparedItems = [];

    for (const item of items) {
      const svc = serviceMap.get(Number(item.serviceId));
      if (!svc) {
        return NextResponse.json(
          { error: 'Salah satu layanan tidak valid atau sedang tidak aktif.' },
          { status: 400 }
        );
      }
      if (!item.shoeBrand || !item.shoeColor) {
        return NextResponse.json(
          { error: 'Merek dan warna sepatu wajib diisi untuk setiap item.' },
          { status: 400 }
        );
      }
      const priceNum = Number(svc.price);
      itemsSubtotal += priceNum;

      preparedItems.push({
        serviceId: svc.id,
        shoeBrand: item.shoeBrand.trim(),
        shoeColor: item.shoeColor.trim(),
        itemNotes: item.itemNotes?.trim() || '',
        beforeImageUrl: item.beforeImageUrl || null,
        subtotalPrice: priceNum,
      });
    }

    const deliveryFee = deliveryMethod === 'pick_up' ? 15000 : 0;
    const totalPrice = itemsSubtotal + deliveryFee;

    const newOrder = await prisma.order.create({
      data: {
        orderCode: generateOrderCode(),
        userId: Number(session.id),
        deliveryMethod: deliveryMethod === 'pick_up' ? 'pick_up' : 'drop_off',
        pickupAddress: deliveryMethod === 'pick_up' ? pickupAddress.trim() : null,
        deliveryFee,
        totalPrice,
        paymentMethod: paymentMethod === 'transfer' ? 'transfer' : 'cash',
        paymentStatus: 'unpaid',
        orderStatus: 'pending',
        items: {
          create: preparedItems,
        },
        logs: {
          create: {
            changedBy: Number(session.id),
            statusFrom: null,
            statusTo: 'pending',
            remark: 'Pesanan baru dibuat oleh pelanggan',
          },
        },
      },
      include: {
        items: { include: { service: true } },
      },
    });

    return NextResponse.json(
      { message: 'Pesanan berhasil dibuat!', order: newOrder },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST order error:', error);
    return NextResponse.json({ error: 'Gagal membuat pesanan' }, { status: 500 });
  }
}
