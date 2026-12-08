import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';

export async function POST(request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file');

    if (!file || typeof file === 'string') {
      return NextResponse.json({ error: 'File gambar tidak ditemukan' }, { status: 400 });
    }

    // Validasi MIME type & ukuran maksimal 4MB
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: 'Format gambar harus JPG, PNG, atau WebP.' },
        { status: 400 }
      );
    }

    if (file.size > 4 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'Ukuran gambar maksimal 4 MB.' },
        { status: 400 }
      );
    }

    // Konversi ke Base64 Data URL terkompresi agar langsung jalan di Vercel tanpa setup bucket tambahan,
    // namun tetap stateless dan tersimpan di Neon PostgreSQL.
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const base64 = buffer.toString('base64');
    const dataUrl = `data:${file.type};base64,${base64}`;

    return NextResponse.json({
      url: dataUrl,
      message: 'Foto berhasil diunggah',
    });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json({ error: 'Gagal mengunggah gambar' }, { status: 500 });
  }
}
