import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { formatRupiah } from '@/lib/format';
import {
  Sparkles,
  ShieldCheck,
  Truck,
  Camera,
  Clock,
  ArrowRight,
  CheckCircle2,
  Cloud,
  Layers,
} from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const session = await getSession();
  let services = [];

  try {
    services = await prisma.service.findMany({
      where: { isActive: true },
      orderBy: { id: 'asc' },
    });
  } catch (err) {
    // Fallback jika database belum di-seed saat pertama kali build
    services = [];
  }

  const dashboardHref =
    session?.role === 'admin' ? '/admin/dashboard' : '/user/dashboard';

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold shadow-sm shadow-blue-600/30">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <span className="font-extrabold text-lg tracking-tight text-slate-900">
                Sole<span className="text-blue-600">Craft</span>
              </span>
              <span className="hidden sm:inline-block ml-2 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                Cloud Care
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
            <a href="#layanan" className="hover:text-blue-600 transition">
              Katalog Layanan
            </a>
            <a href="#alur" className="hover:text-blue-600 transition">
              Cara Kerja
            </a>
            <a href="#arsitektur" className="hover:text-blue-600 transition">
              Arsitektur Cloud
            </a>
          </nav>

          <div className="flex items-center gap-3">
            {session ? (
              <Link
                href={dashboardHref}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition shadow-sm"
              >
                Dashboard ({session.role === 'admin' ? 'Admin' : 'Pelanggan'})
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 transition"
                >
                  Masuk
                </Link>
                <Link
                  href="/register"
                  className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition shadow-sm shadow-blue-600/20"
                >
                  Daftar Sekarang
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-900 via-slate-900 to-blue-950 text-white py-20 lg:py-28">
        <div className="absolute inset-0 bg-[radial-gradient(#3b82f6_1px,transparent_1px)] [background-size:24px_24px] opacity-15" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/15 border border-blue-400/30 text-blue-300 text-xs font-semibold">
              <Cloud className="w-4 h-4" />
              Sistem Informasi Shoe Care & Laundry Berbasis Cloud
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
              Perawatan Sepatu Presisi dengan{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300">
                Pelacakan Real-Time
              </span>
            </h1>
            <p className="text-slate-300 text-lg max-w-2xl leading-relaxed">
              Pesan layanan Deep Clean, Unyellowing, hingga Repaint untuk beberapa pasang sepatu sekaligus. Pantau progres pencucian, foto kondisi Before–After, dan pilih antar-jemput langsung dari dashboard Anda.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href={session ? dashboardHref : '/register'}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-base transition shadow-lg shadow-blue-600/30"
              >
                Mulai Cuci Sepatu
                <ArrowRight className="w-5 h-5" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-semibold text-base transition"
              >
                Masuk Akun Demo
              </Link>
            </div>
          </div>

          {/* Interactive Status Card Preview */}
          <div className="lg:col-span-5">
            <div className="bg-white/10 backdrop-blur-xl border border-white/15 rounded-2xl p-6 shadow-2xl space-y-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <p className="text-xs text-blue-300 font-semibold uppercase tracking-wider">
                    Live Order Tracker
                  </p>
                  <p className="text-lg font-bold text-white mt-0.5">
                    #SC-20261208-8492
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  In Progress
                </span>
              </div>

              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between bg-white/5 rounded-xl p-3">
                  <div>
                    <p className="font-semibold text-white">Nike Air Force 1 Low</p>
                    <p className="text-xs text-slate-300">Deep Clean + Unyellowing</p>
                  </div>
                  <span className="text-cyan-300 font-bold">Rp 125.000</span>
                </div>
                <div className="flex items-center justify-between bg-white/5 rounded-xl p-3">
                  <div>
                    <p className="font-semibold text-white">Adidas Samba OG</p>
                    <p className="text-xs text-slate-300">Leather & Suede Care</p>
                  </div>
                  <span className="text-cyan-300 font-bold">Rp 65.000</span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 text-center text-xs">
                <div className="bg-blue-500/20 border border-blue-400/30 rounded-lg p-2.5">
                  <Camera className="w-4 h-4 mx-auto mb-1 text-blue-300" />
                  <span className="text-slate-200">Foto Before/After</span>
                </div>
                <div className="bg-blue-500/20 border border-blue-400/30 rounded-lg p-2.5">
                  <Truck className="w-4 h-4 mx-auto mb-1 text-blue-300" />
                  <span className="text-slate-200">Drop Off / Pick Up</span>
                </div>
                <div className="bg-blue-500/20 border border-blue-400/30 rounded-lg p-2.5">
                  <ShieldCheck className="w-4 h-4 mx-auto mb-1 text-blue-300" />
                  <span className="text-slate-200">Garansi Aman</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Katalog Layanan Section */}
      <section id="layanan" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="text-blue-600 font-bold text-xs uppercase tracking-widest">
            Katalog Treatment
          </span>
          <h2 className="text-3xl font-extrabold text-slate-900 mt-2">
            Pilihan Layanan Perawatan Sepatu
          </h2>
          <p className="text-slate-600 mt-3">
            Setiap layanan ditangani menggunakan cairan pembersih khusus sesuai karakter material kanvas, kulit, mesh, hingga suede.
          </p>
        </div>

        {services.length === 0 ? (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-center text-amber-800 max-w-xl mx-auto">
            <p className="font-semibold">Data layanan belum tersedia di database.</p>
            <p className="text-sm mt-1">
              Jalankan <code className="bg-amber-100 px-1.5 py-0.5 rounded">npm run db:push && npm run db:seed</code> untuk mengisi 6 layanan standar Shoe Care.
            </p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {services.map((svc) => (
              <div
                key={svc.id}
                className="bg-white rounded-2xl border border-slate-200 p-6 hover:shadow-lg hover:border-blue-300 transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <h3 className="text-lg font-bold text-slate-900">
                      {svc.serviceName}
                    </h3>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 shrink-0">
                      <Clock className="w-3.5 h-3.5 text-blue-600" />
                      {svc.estimatedDays} Hari
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 mt-3 leading-relaxed">
                    {svc.description}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-slate-400 block">Tarif Mulai</span>
                    <span className="text-xl font-extrabold text-blue-600">
                      {formatRupiah(svc.price)}
                    </span>
                  </div>
                  <Link
                    href={session ? dashboardHref : '/login'}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-800 hover:text-blue-600 transition"
                  >
                    Pesan
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Alur Kerja End-to-End */}
      <section id="alur" className="py-20 bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-blue-600 font-bold text-xs uppercase tracking-widest">
              Standard Operating Flow
            </span>
            <h2 className="text-3xl font-extrabold text-slate-900 mt-2">
              Alur Pemesanan & Perawatan Sepatu
            </h2>
          </div>

          <div className="grid md:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              { step: '01', title: 'Buat Pesanan', desc: 'Pilih layanan multi-sepatu, metode Drop Off/Pick Up & foto awal.' },
              { step: '02', title: 'Validasi Admin', desc: 'Admin memverifikasi kondisi sepatu atau user membatalkan jika masih pending.' },
              { step: '03', title: 'Serah Terima Masuk', desc: 'Sepatu diantar ke toko atau dijemput kurir menuju workshop.' },
              { step: '04', title: 'Proses Cuci', desc: 'Teknisi melakukan treatment pembersihan / unyellowing / repaint.' },
              { step: '05', title: 'QC & Foto After', desc: 'Admin mengunggah foto hasil akhir & konfirmasi pelunasan bayar.' },
              { step: '06', title: 'Selesai', desc: 'Sepatu bersih diserahkan kembali ke tangan pelanggan.' },
            ].map((item) => (
              <div
                key={item.step}
                className="bg-slate-50 rounded-2xl p-5 border border-slate-200/80"
              >
                <span className="text-xs font-extrabold text-blue-600 bg-blue-100 px-2.5 py-1 rounded-lg">
                  Tahap {item.step}
                </span>
                <h3 className="font-bold text-slate-900 mt-3">{item.title}</h3>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer & Cloud Stack Info */}
      <footer id="arsitektur" className="bg-slate-900 text-slate-400 py-12 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <p className="text-white font-bold text-sm">
                SoleCraft Cloud Shoe Care System
              </p>
              <p className="text-xs text-slate-400">
                Fullstack Next.js • Neon Serverless PostgreSQL • GitHub CI/CD • Vercel
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span className="inline-flex items-center gap-1.5 text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
              Role-Based Access Control (Admin & User)
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
