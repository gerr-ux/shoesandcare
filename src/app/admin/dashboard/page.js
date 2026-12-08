'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Sparkles,
  LogOut,
  Package,
  CheckCircle2,
  XCircle,
  Camera,
  Trash2,
  Plus,
  Edit3,
  Users,
  DollarSign,
  Clock,
  AlertTriangle,
  RefreshCw,
  Shield,
  Check,
} from 'lucide-react';
import { formatRupiah, formatDate, ORDER_STATUS_META } from '@/lib/format';

export default function AdminDashboardPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('orders'); // 'orders' | 'services' | 'users'
  const [orders, setOrders] = useState([]);
  const [services, setServices] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  // Modal Tolak Order
  const [rejectModalOrder, setRejectModalOrder] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');

  // Modal Update Progres & Upload Foto After
  const [progressModalOrder, setProgressModalOrder] = useState(null);
  const [nextStatus, setNextStatus] = useState('received');
  const [afterImageMap, setAfterImageMap] = useState({});
  const [uploadingItemId, setUploadingItemId] = useState(null);

  // Modal CRUD Service (Tambah / Edit Layanan)
  const [serviceModal, setServiceModal] = useState(null); // null | { mode: 'create' | 'edit', data: ... }
  const [serviceForm, setServiceForm] = useState({
    serviceName: '',
    description: '',
    price: '',
    estimatedDays: 2,
    isActive: true,
  });

  function showToast(message, type = 'success') {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  }

  const fetchAdminData = useCallback(async () => {
    try {
      const [meRes, ordRes, svcRes, usrRes] = await Promise.all([
        fetch('/api/auth/me'),
        fetch('/api/orders'),
        fetch('/api/services?all=true'),
        fetch('/api/users'),
      ]);

      if (!meRes.ok) {
        router.push('/login');
        return;
      }

      const meData = await meRes.json();
      if (meData.user.role !== 'admin') {
        router.push('/user/dashboard');
        return;
      }

      const ordData = await ordRes.json();
      const svcData = await svcRes.json();
      const usrData = await usrRes.json();

      setOrders(ordData.orders || []);
      setServices(svcData.services || []);
      setUsersList(usrData.users || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchAdminData();
  }, [fetchAdminData]);

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  }

  // 1. Terima Order
  async function handleAcceptOrder(orderId) {
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'accept' }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Gagal menerima order', 'error');
        return;
      }
      showToast('Pesanan diterima! Tombol batal di sisi pelanggan otomatis terkunci.');
      fetchAdminData();
    } catch (err) {
      showToast('Kesalahan jaringan', 'error');
    }
  }

  // 2. Tolak Order dengan Alasan
  async function handleRejectSubmit(e) {
    e.preventDefault();
    try {
      const res = await fetch(`/api/orders/${rejectModalOrder.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reject', rejectionReason }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Gagal menolak pesanan', 'error');
        return;
      }
      showToast('Pesanan telah ditolak dan alasan dikirim ke pelanggan.');
      setRejectModalOrder(null);
      setRejectionReason('');
      fetchAdminData();
    } catch (err) {
      showToast('Kesalahan jaringan', 'error');
    }
  }

  // 3. Buka Modal Update Progres & Foto After
  function openProgressModal(order) {
    setProgressModalOrder(order);
    const progression = {
      accepted: 'received',
      received: 'in_progress',
      in_progress: 'ready',
      ready: 'completed',
      completed: 'completed',
    };
    setNextStatus(progression[order.orderStatus] || order.orderStatus);

    const initialMap = {};
    order.items.forEach((it) => {
      initialMap[it.id] = it.afterImageUrl || '';
    });
    setAfterImageMap(initialMap);
  }

  async function handleUploadAfterPhoto(itemId, file) {
    if (!file) return;
    setUploadingItemId(itemId);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Gagal unggah foto', 'error');
        return;
      }
      setAfterImageMap((prev) => ({ ...prev, [itemId]: data.url }));
      showToast('Foto hasil akhir (After) siap disimpan!');
    } catch (err) {
      showToast('Gagal mengunggah foto', 'error');
    } finally {
      setUploadingItemId(null);
    }
  }

  async function handleProgressSubmit(e) {
    e.preventDefault();
    try {
      const afterImages = Object.entries(afterImageMap).map(([itemId, url]) => ({
        itemId: Number(itemId),
        afterImageUrl: url,
      }));

      const res = await fetch(`/api/orders/${progressModalOrder.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_status',
          nextStatus,
          afterImages,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Gagal update status', 'error');
        return;
      }
      showToast('Progres pengerjaan & foto berhasil diperbarui!');
      setProgressModalOrder(null);
      fetchAdminData();
    } catch (err) {
      showToast('Kesalahan jaringan', 'error');
    }
  }

  // 4. Konfirmasi Pembayaran Lunas
  async function handleMarkPaid(orderId) {
    if (!confirm('Konfirmasi bahwa pembayaran pesanan ini telah LUNAS?')) return;
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'mark_paid' }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Gagal konfirmasi pembayaran', 'error');
        return;
      }
      showToast('Status pembayaran diperbarui menjadi LUNAS (PAID).');
      fetchAdminData();
    } catch (err) {
      showToast('Kesalahan jaringan', 'error');
    }
  }

  // 5. Hapus Order Spam / Tidak Valid
  async function handleDeleteOrder(orderId) {
    if (!confirm('Hapus permanen data transaksi ini dari database?')) return;
    try {
      const res = await fetch(`/api/orders/${orderId}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Gagal menghapus transaksi', 'error');
        return;
      }
      showToast('Transaksi berhasil dihapus.');
      fetchAdminData();
    } catch (err) {
      showToast('Kesalahan jaringan', 'error');
    }
  }

  // 6. CRUD Layanan (Create / Update / Delete)
  function openCreateService() {
    setServiceForm({
      serviceName: '',
      description: '',
      price: '',
      estimatedDays: 2,
      isActive: true,
    });
    setServiceModal({ mode: 'create' });
  }

  function openEditService(svc) {
    setServiceForm({
      serviceName: svc.serviceName,
      description: svc.description,
      price: Number(svc.price),
      estimatedDays: svc.estimatedDays,
      isActive: svc.isActive,
    });
    setServiceModal({ mode: 'edit', id: svc.id });
  }

  async function handleServiceSubmit(e) {
    e.preventDefault();
    try {
      const isEdit = serviceModal.mode === 'edit';
      const url = isEdit ? `/api/services/${serviceModal.id}` : '/api/services';
      const method = isEdit ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(serviceForm),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Gagal menyimpan layanan', 'error');
        return;
      }
      showToast(isEdit ? 'Layanan berhasil diperbarui!' : 'Layanan baru berhasil ditambahkan!');
      setServiceModal(null);
      fetchAdminData();
    } catch (err) {
      showToast('Kesalahan jaringan', 'error');
    }
  }

  async function handleDeleteService(id) {
    if (!confirm('Hapus atau nonaktifkan layanan ini?')) return;
    try {
      const res = await fetch(`/api/services/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Gagal menghapus layanan', 'error');
        return;
      }
      showToast(data.message);
      fetchAdminData();
    } catch (err) {
      showToast('Kesalahan jaringan', 'error');
    }
  }

  // 7. Manajemen User (Ubah Role / Hapus Akun)
  async function handleToggleUserRole(targetUser) {
    const newRole = targetUser.role === 'admin' ? 'user' : 'admin';
    if (!confirm(`Ubah role ${targetUser.name} menjadi ${newRole.toUpperCase()}?`)) return;
    try {
      const res = await fetch(`/api/users/${targetUser.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: newRole }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Gagal ubah role', 'error');
        return;
      }
      showToast('Role pengguna berhasil diubah.');
      fetchAdminData();
    } catch (err) {
      showToast('Kesalahan jaringan', 'error');
    }
  }

  async function handleDeleteUser(targetUser) {
    if (!confirm(`Hapus akun ${targetUser.name} beserta seluruh riwayat pesanannya?`)) return;
    try {
      const res = await fetch(`/api/users/${targetUser.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Gagal menghapus pengguna', 'error');
        return;
      }
      showToast('Akun pengguna berhasil dihapus.');
      fetchAdminData();
    } catch (err) {
      showToast('Kesalahan jaringan', 'error');
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex items-center gap-3 text-indigo-600 font-semibold">
          <RefreshCw className="w-5 h-5 animate-spin" />
          Memuat Panel Admin Workshop...
        </div>
      </div>
    );
  }

  // Statistik Ringkasan Admin
  const pendingCount = orders.filter((o) => o.orderStatus === 'pending').length;
  const activeCount = orders.filter((o) =>
    ['accepted', 'received', 'in_progress', 'ready'].includes(o.orderStatus)
  ).length;
  const totalRevenuePaid = orders
    .filter((o) => o.paymentStatus === 'paid' && !['rejected', 'cancelled'].includes(o.orderStatus))
    .reduce((sum, o) => sum + Number(o.totalPrice), 0);

  const filteredOrders =
    statusFilter === 'all'
      ? orders
      : orders.filter((o) => o.orderStatus === statusFilter);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-2xl shadow-lg text-sm font-semibold flex items-center gap-2 border ${
            toast.type === 'error'
              ? 'bg-rose-600 text-white border-rose-500'
              : 'bg-slate-900 text-white border-slate-700'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertTriangle className="w-4 h-4" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          )}
          {toast.message}
        </div>
      )}

      {/* Navbar Admin */}
      <header className="bg-slate-900 text-white sticky top-0 z-30 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <span className="font-extrabold text-lg">
                Sole<span className="text-indigo-400">Craft</span>
              </span>
              <span className="ml-2 text-xs font-bold px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                Admin Panel
              </span>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-300 bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 transition"
          >
            <LogOut className="w-4 h-4" />
            Keluar Admin
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-1">
        {/* KPI Cards */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-2xl p-5 border border-slate-200 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase">Perlu Konfirmasi</p>
              <p className="text-2xl font-extrabold text-amber-600 mt-1">{pendingCount}</p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-200 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase">Sedang Dikerjakan</p>
              <p className="text-2xl font-extrabold text-blue-600 mt-1">{activeCount}</p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Package className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-200 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase">Pendapatan Lunas</p>
              <p className="text-xl font-extrabold text-emerald-600 mt-1">
                {formatRupiah(totalRevenuePaid)}
              </p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <DollarSign className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-200 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase">Total Pelanggan</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">
                {usersList.filter((u) => u.role === 'user').length}
              </p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Users className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 mb-6 border-b border-slate-200 pb-3">
          {[
            { id: 'orders', label: `Manajemen Order (${orders.length})`, icon: Package },
            { id: 'services', label: `Katalog Layanan (${services.length})`, icon: Sparkles },
            { id: 'users', label: `Data Pengguna (${usersList.length})`, icon: Users },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
                  active
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: MANAJEMEN ORDER MASUK (TERIMA, TOLAK, UPDATE PROGRES, BAYAR) */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            {/* Filter Pills */}
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'all', label: 'Semua' },
                { id: 'pending', label: 'Menunggu Konfirmasi' },
                { id: 'accepted', label: 'Diterima' },
                { id: 'in_progress', label: 'Proses Cuci' },
                { id: 'ready', label: 'Siap Diambil' },
                { id: 'completed', label: 'Selesai' },
                { id: 'rejected', label: 'Ditolak' },
                { id: 'cancelled', label: 'Dibatalkan User' },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setStatusFilter(f.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition ${
                    statusFilter === f.id
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {filteredOrders.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500 text-sm">
                Tidak ada pesanan pada kategori filter ini.
              </div>
            ) : (
              filteredOrders.map((order) => {
                const statusMeta = ORDER_STATUS_META[order.orderStatus] || ORDER_STATUS_META.pending;
                const isPending = order.orderStatus === 'pending';
                const canUpdateProgress = ['accepted', 'received', 'in_progress', 'ready'].includes(
                  order.orderStatus
                );

                return (
                  <div
                    key={order.id}
                    className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
                  >
                    {/* Header Info */}
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-extrabold text-base text-slate-900">
                            {order.orderCode}
                          </span>
                          <span
                            className={`text-xs font-bold px-3 py-1 rounded-full border ${statusMeta.badge}`}
                          >
                            {statusMeta.label}
                          </span>
                          <span
                            className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                              order.paymentStatus === 'paid'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}
                          >
                            {order.paymentStatus === 'paid' ? 'LUNAS' : 'BELUM BAYAR'} ({order.paymentMethod.toUpperCase()})
                          </span>
                        </div>

                        <p className="text-xs text-slate-600 mt-1.5">
                          Pelanggan: <strong>{order.user?.name}</strong> ({order.user?.phone || order.user?.email}) •{' '}
                          {formatDate(order.createdAt)}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Logistik:{' '}
                          <strong className="text-slate-700">
                            {order.deliveryMethod === 'pick_up'
                              ? `Pick Up Kurir (${order.pickupAddress})`
                              : 'Drop Off langsung ke Gerai'}
                          </strong>
                        </p>
                      </div>

                      <div className="text-right">
                        <span className="text-xs text-slate-400 block">Total Transaksi</span>
                        <span className="text-lg font-extrabold text-slate-900">
                          {formatRupiah(order.totalPrice)}
                        </span>
                      </div>
                    </div>

                    {order.rejectionReason && (
                      <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                        <strong>Alasan Penolakan:</strong> {order.rejectionReason}
                      </div>
                    )}

                    {/* Daftar Sepatu */}
                    <div className="grid md:grid-cols-2 gap-3">
                      {order.items.map((item) => (
                        <div
                          key={item.id}
                          className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <p className="text-sm font-bold text-slate-900">
                              {item.shoeBrand} — {item.shoeColor}
                            </p>
                            <span className="inline-block text-xs font-semibold px-2 py-0.5 rounded bg-indigo-100 text-indigo-800">
                              {item.service?.serviceName} ({formatRupiah(item.subtotalPrice)})
                            </span>
                            {item.itemNotes && (
                              <p className="text-xs text-slate-600">Catatan: {item.itemNotes}</p>
                            )}
                          </div>

                          <div className="flex gap-2 shrink-0">
                            {item.beforeImageUrl && (
                              <div className="text-center">
                                <img
                                  src={item.beforeImageUrl}
                                  alt="Before"
                                  className="w-14 h-14 rounded-lg object-cover border border-slate-300"
                                />
                                <span className="text-[10px] text-slate-500">Before</span>
                              </div>
                            )}
                            {item.afterImageUrl && (
                              <div className="text-center">
                                <img
                                  src={item.afterImageUrl}
                                  alt="After"
                                  className="w-14 h-14 rounded-lg object-cover border border-emerald-400"
                                />
                                <span className="text-[10px] text-emerald-600 font-bold">After</span>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Tombol Aksi Admin */}
                    <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                      <button
                        onClick={() => handleDeleteOrder(order.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-rose-600 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Hapus Data
                      </button>

                      <div className="flex flex-wrap items-center gap-2">
                        {/* Jika status PENDING: Tombol Terima & Tolak */}
                        {isPending && (
                          <>
                            <button
                              onClick={() => {
                                setRejectModalOrder(order);
                                setRejectionReason('');
                              }}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-xs font-bold transition"
                            >
                              <XCircle className="w-4 h-4" />
                              Tolak Order
                            </button>
                            <button
                              onClick={() => handleAcceptOrder(order.id)}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              Terima Order
                            </button>
                          </>
                        )}

                        {/* Konfirmasi Pembayaran Lunas */}
                        {!['rejected', 'cancelled'].includes(order.orderStatus) &&
                          order.paymentStatus === 'unpaid' && (
                            <button
                              onClick={() => handleMarkPaid(order.id)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition"
                            >
                              <Check className="w-4 h-4" />
                              Tandai Lunas (Paid)
                            </button>
                          )}

                        {/* Update Progres Cuci & Unggah Foto After */}
                        {canUpdateProgress && (
                          <button
                            onClick={() => openProgressModal(order)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition"
                          >
                            <Camera className="w-4 h-4" />
                            Update Progres / Foto After
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 2: MANAJEMEN KATALOG LAYANAN (CRUD) */}
        {activeTab === 'services' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-slate-900">
                Master Katalog Layanan Shoe Care
              </h2>
              <button
                onClick={openCreateService}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition"
              >
                <Plus className="w-4 h-4" />
                Tambah Layanan Baru
              </button>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase text-slate-600">
                    <th className="py-3.5 px-4">Nama Layanan</th>
                    <th className="py-3.5 px-4">Deskripsi</th>
                    <th className="py-3.5 px-4">Tarif</th>
                    <th className="py-3.5 px-4">Estimasi</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {services.map((svc) => (
                    <tr key={svc.id} className="hover:bg-slate-50/80">
                      <td className="py-3.5 px-4 font-bold text-slate-900">{svc.serviceName}</td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 max-w-xs">{svc.description}</td>
                      <td className="py-3.5 px-4 font-bold text-indigo-600">
                        {formatRupiah(svc.price)}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">{svc.estimatedDays} Hari</td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                            svc.isActive
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {svc.isActive ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-2">
                        <button
                          onClick={() => openEditService(svc)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteService(svc.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Hapus
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: MANAJEMEN PENGGUNA (CRUD) */}
        {activeTab === 'users' && (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase text-slate-600">
                  <th className="py-3.5 px-4">Nama Pengguna</th>
                  <th className="py-3.5 px-4">Email & Kontak</th>
                  <th className="py-3.5 px-4">Role</th>
                  <th className="py-3.5 px-4">Jumlah Order</th>
                  <th className="py-3.5 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {usersList.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/80">
                    <td className="py-3.5 px-4 font-bold text-slate-900">{u.name}</td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      <div>{u.email}</div>
                      <div className="text-slate-400">{u.phone || '-'}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-full uppercase ${
                          u.role === 'admin'
                            ? 'bg-indigo-100 text-indigo-800'
                            : 'bg-blue-50 text-blue-700'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold text-slate-700">
                      {u._count?.orders || 0} Transaksi
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2">
                      <button
                        onClick={() => handleToggleUserRole(u)}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
                      >
                        Ubah Role
                      </button>
                      <button
                        onClick={() => handleDeleteUser(u)}
                        className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-600"
                      >
                        Hapus
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {/* MODAL TOLAK ORDER */}
      {rejectModalOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleRejectSubmit}
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4"
          >
            <h3 className="text-lg font-extrabold text-slate-900">
              Tolak Pesanan ({rejectModalOrder.orderCode})
            </h3>
            <p className="text-xs text-slate-500">
              Tuliskan alasan penolakan yang jelas agar pelanggan memahami penyebabnya (misal: bahan suede terlalu rapuh atau antrean workshop penuh).
            </p>
            <textarea
              required
              rows={3}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Masukkan alasan penolakan..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-rose-500"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectModalOrder(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-semibold text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
              >
                Konfirmasi Tolak Pesanan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL UPDATE PROGRES & FOTO AFTER */}
      {progressModalOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleProgressSubmit}
            className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <h3 className="text-lg font-extrabold text-slate-900">
              Update Progres ({progressModalOrder.orderCode})
            </h3>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Tahap Status Pengerjaan
              </label>
              <select
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              >
                <option value="accepted">Accepted (Disetujui / Menunggu Sepatu)</option>
                <option value="received">Received (Sepatu Diterima di Workshop)</option>
                <option value="in_progress">In Progress (Sedang Dicuci / Treatment)</option>
                <option value="ready">Ready (Selesai — Siap Diambil/Diantar)</option>
                <option value="completed">Completed (Diserahkan ke Pelanggan — Wajib Lunas)</option>
              </select>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-bold uppercase text-slate-500">
                Unggah Foto Hasil Akhir (After) per Sepatu
              </p>
              {progressModalOrder.items.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-xs font-bold text-slate-900">
                      {item.shoeBrand} ({item.shoeColor})
                    </p>
                    <p className="text-[11px] text-slate-500">{item.service?.serviceName}</p>
                    <label className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:border-indigo-500 text-xs font-semibold cursor-pointer">
                      <Camera className="w-3.5 h-3.5 text-indigo-600" />
                      {uploadingItemId === item.id ? 'Mengunggah...' : 'Pilih Foto After'}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => handleUploadAfterPhoto(item.id, e.target.files?.[0])}
                      />
                    </label>
                  </div>

                  {afterImageMap[item.id] && (
                    <img
                      src={afterImageMap[item.id]}
                      alt="After preview"
                      className="w-16 h-16 rounded-xl object-cover border border-emerald-400"
                    />
                  )}
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setProgressModalOrder(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-semibold text-slate-700"
              >
                Tutup
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
              >
                Simpan Progres
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL TAMBAH / EDIT LAYANAN */}
      {serviceModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleServiceSubmit}
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4"
          >
            <h3 className="text-lg font-extrabold text-slate-900">
              {serviceModal.mode === 'edit' ? 'Edit Layanan Shoe Care' : 'Tambah Layanan Baru'}
            </h3>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nama Layanan *</label>
              <input
                type="text"
                required
                value={serviceForm.serviceName}
                onChange={(e) => setServiceForm({ ...serviceForm, serviceName: e.target.value })}
                placeholder="Misal: Whitening Boost"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Deskripsi Perawatan</label>
              <textarea
                rows={2}
                value={serviceForm.description}
                onChange={(e) => setServiceForm({ ...serviceForm, description: e.target.value })}
                placeholder="Penjelasan proses dan jenis bahan sepatu..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tarif (Rp) *</label>
                <input
                  type="number"
                  required
                  min={1000}
                  value={serviceForm.price}
                  onChange={(e) => setServiceForm({ ...serviceForm, price: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Estimasi (Hari) *</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={serviceForm.estimatedDays}
                  onChange={(e) =>
                    setServiceForm({ ...serviceForm, estimatedDays: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={serviceForm.isActive}
                onChange={(e) => setServiceForm({ ...serviceForm, isActive: e.target.checked })}
                className="rounded border-slate-300 text-indigo-600"
              />
              Layanan Aktif & Tampil di Katalog Pelanggan
            </label>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setServiceModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-semibold text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
              >
                Simpan Layanan
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
