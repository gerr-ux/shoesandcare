'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Sparkles,
  Plus,
  Trash2,
  LogOut,
  Package,
  Clock,
  CheckCircle2,
  XCircle,
  Truck,
  Store,
  CreditCard,
  Banknote,
  Camera,
  User as UserIcon,
  Edit3,
  History,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { formatRupiah, formatDate, ORDER_STATUS_META } from '@/lib/format';

export default function UserDashboardPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('orders'); // 'orders' | 'new_order' | 'services' | 'profile'
  const [user, setUser] = useState(null);
  const [services, setServices] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  // Form Buat Pesanan Multi-Sepatu
  const [deliveryMethod, setDeliveryMethod] = useState('drop_off');
  const [pickupAddress, setPickupAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [orderItems, setOrderItems] = useState([
    { serviceId: '', shoeBrand: '', shoeColor: '', itemNotes: '', beforeImageUrl: '' },
  ]);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [uploadingIdx, setUploadingIdx] = useState(null);

  // Modal Edit Pesanan (saat status masih pending)
  const [editingOrder, setEditingOrder] = useState(null);
  const [editPickupAddress, setEditPickupAddress] = useState('');
  const [editPaymentMethod, setEditPaymentMethod] = useState('cash');
  const [editItems, setEditItems] = useState([]);

  // Modal Detail & Audit Log
  const [detailOrder, setDetailOrder] = useState(null);

  // Form Profil
  const [profileForm, setProfileForm] = useState({
    name: '',
    phone: '',
    address: '',
    password: '',
  });

  function showToast(message, type = 'success') {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  }

  const fetchAllData = useCallback(async () => {
    try {
      const [meRes, svcRes, ordRes] = await Promise.all([
        fetch('/api/auth/me'),
        fetch('/api/services'),
        fetch('/api/orders'),
      ]);

      if (!meRes.ok) {
        router.push('/login');
        return;
      }

      const meData = await meRes.json();
      const svcData = await svcRes.json();
      const ordData = await ordRes.json();

      setUser(meData.user);
      setPickupAddress(meData.user.address || '');
      setProfileForm({
        name: meData.user.name || '',
        phone: meData.user.phone || '',
        address: meData.user.address || '',
        password: '',
      });

      const activeSvcs = svcData.services || [];
      setServices(activeSvcs);
      if (activeSvcs.length > 0) {
        setOrderItems((prev) =>
          prev.map((it) => (it.serviceId ? it : { ...it, serviceId: String(activeSvcs[0].id) }))
        );
      }

      setOrders(ordData.orders || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  }

  function addShoeRow() {
    setOrderItems([
      ...orderItems,
      {
        serviceId: services[0] ? String(services[0].id) : '',
        shoeBrand: '',
        shoeColor: '',
        itemNotes: '',
        beforeImageUrl: '',
      },
    ]);
  }

  function removeShoeRow(index) {
    if (orderItems.length === 1) return;
    setOrderItems(orderItems.filter((_, idx) => idx !== index));
  }

  function updateShoeRow(index, field, value) {
    const updated = [...orderItems];
    updated[index][field] = value;
    setOrderItems(updated);
  }

  async function handleUploadBeforeImage(index, file) {
    if (!file) return;
    setUploadingIdx(index);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Gagal mengunggah foto', 'error');
        return;
      }
      updateShoeRow(index, 'beforeImageUrl', data.url);
      showToast('Foto kondisi awal sepatu berhasil diunggah!');
    } catch (err) {
      showToast('Error saat mengunggah gambar', 'error');
    } finally {
      setUploadingIdx(null);
    }
  }

  // Hitung estimasi total biaya
  const subtotalShoes = orderItems.reduce((sum, item) => {
    const found = services.find((s) => String(s.id) === String(item.serviceId));
    return sum + (found ? Number(found.price) : 0);
  }, 0);
  const deliveryFee = deliveryMethod === 'pick_up' ? 15000 : 0;
  const grandTotal = subtotalShoes + deliveryFee;

  async function handleCreateOrder(e) {
    e.preventDefault();
    setSubmittingOrder(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deliveryMethod,
          pickupAddress,
          paymentMethod,
          items: orderItems,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Gagal membuat pesanan', 'error');
        setSubmittingOrder(false);
        return;
      }

      showToast('Pesanan cuci sepatu berhasil dibuat!');
      setOrderItems([
        {
          serviceId: services[0] ? String(services[0].id) : '',
          shoeBrand: '',
          shoeColor: '',
          itemNotes: '',
          beforeImageUrl: '',
        },
      ]);
      await fetchAllData();
      setActiveTab('orders');
    } catch (err) {
      showToast('Kesalahan jaringan saat membuat pesanan', 'error');
    } finally {
      setSubmittingOrder(false);
    }
  }

  async function handleCancelOrder(orderId) {
    if (!confirm('Yakin ingin membatalkan pesanan ini? Tindakan ini tidak dapat dibatalkan.')) {
      return;
    }
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'cancel' }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Gagal membatalkan pesanan', 'error');
        return;
      }
      showToast('Pesanan berhasil dibatalkan.');
      fetchAllData();
    } catch (err) {
      showToast('Gagal membatalkan pesanan', 'error');
    }
  }

  function openEditModal(order) {
    setEditingOrder(order);
    setEditPickupAddress(order.pickupAddress || '');
    setEditPaymentMethod(order.paymentMethod);
    setEditItems(
      order.items.map((it) => ({
        id: it.id,
        shoeBrand: it.shoeBrand,
        shoeColor: it.shoeColor,
        itemNotes: it.itemNotes || '',
      }))
    );
  }

  async function handleSaveEditOrder(e) {
    e.preventDefault();
    try {
      const res = await fetch(`/api/orders/${editingOrder.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'user_edit',
          pickupAddress: editPickupAddress,
          paymentMethod: editPaymentMethod,
          itemUpdates: editItems,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Gagal memperbarui pesanan', 'error');
        return;
      }
      showToast('Detail pesanan berhasil diperbarui!');
      setEditingOrder(null);
      fetchAllData();
    } catch (err) {
      showToast('Kesalahan saat memperbarui pesanan', 'error');
    }
  }

  async function handleUpdateProfile(e) {
    e.preventDefault();
    try {
      const res = await fetch('/api/auth/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profileForm),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Gagal update profil', 'error');
        return;
      }
      showToast('Profil Anda berhasil diperbarui!');
      setProfileForm({ ...profileForm, password: '' });
      fetchAllData();
    } catch (err) {
      showToast('Gagal update profil', 'error');
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex items-center gap-3 text-blue-600 font-semibold">
          <RefreshCw className="w-5 h-5 animate-spin" />
          Memuat Dashboard Pelanggan...
        </div>
      </div>
    );
  }

  const activeOrdersCount = orders.filter((o) =>
    ['pending', 'accepted', 'received', 'in_progress', 'ready'].includes(o.orderStatus)
  ).length;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Toast Notification */}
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

      {/* Top Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <span className="font-extrabold text-lg text-slate-900">
                Sole<span className="text-blue-600">Craft</span>
              </span>
              <span className="ml-2 text-xs font-semibold px-2 py-0.5 rounded-md bg-blue-50 text-blue-700">
                Pelanggan
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <span className="hidden sm:inline text-sm text-slate-600">
              Halo, <strong className="text-slate-900">{user?.name}</strong>
            </span>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 transition"
            >
              <LogOut className="w-4 h-4" />
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-1">
        {/* Summary Banner */}
        <div className="grid sm:grid-cols-3 gap-4 mb-8">
          <div className="bg-white rounded-2xl p-5 border border-slate-200 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase">Total Pesanan Saya</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{orders.length}</p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Package className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-200 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase">Sedang Diproses</p>
              <p className="text-2xl font-extrabold text-amber-600 mt-1">{activeOrdersCount}</p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-6 h-6" />
            </div>
          </div>

          <button
            onClick={() => setActiveTab('new_order')}
            className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-2xl p-5 flex items-center justify-between transition shadow-md shadow-blue-600/20 text-left"
          >
            <div>
              <p className="text-xs font-semibold text-blue-100 uppercase">Layanan Cepat</p>
              <p className="text-lg font-extrabold mt-1">+ Buat Pesanan Baru</p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-white/20 flex items-center justify-center">
              <Plus className="w-6 h-6" />
            </div>
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 mb-6 border-b border-slate-200 pb-3">
          {[
            { id: 'orders', label: 'Pesanan & Pelacakan', icon: Package },
            { id: 'new_order', label: 'Pesan Cuci Sepatu', icon: Plus },
            { id: 'services', label: 'Katalog Layanan', icon: Sparkles },
            { id: 'profile', label: 'Profil Saya', icon: UserIcon },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
                  active
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: DAFTAR PESANAN & PELACAKAN */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            {orders.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center">
                <Package className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h3 className="text-lg font-bold text-slate-900">Belum Ada Pesanan Cuci Sepatu</h3>
                <p className="text-sm text-slate-500 mt-1 mb-5">
                  Mulai buat pesanan pertama Anda untuk merawat sepatu kesayangan.
                </p>
                <button
                  onClick={() => setActiveTab('new_order')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
                >
                  <Plus className="w-4 h-4" />
                  Buat Pesanan Sekarang
                </button>
              </div>
            ) : (
              orders.map((order) => {
                const statusMeta = ORDER_STATUS_META[order.orderStatus] || ORDER_STATUS_META.pending;
                const isPending = order.orderStatus === 'pending';

                return (
                  <div
                    key={order.id}
                    className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:border-slate-300 transition"
                  >
                    {/* Header Card */}
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5">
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
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {order.paymentStatus === 'paid' ? 'LUNAS (PAID)' : 'BELUM BAYAR'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          Dibuat pada {formatDate(order.createdAt)} • Metode:{' '}
                          <strong className="text-slate-700">
                            {order.deliveryMethod === 'pick_up' ? 'Pick Up Kurir' : 'Drop Off Gerai'}
                          </strong>{' '}
                          • Bayar:{' '}
                          <strong className="text-slate-700 uppercase">{order.paymentMethod}</strong>
                        </p>
                      </div>

                      <div className="text-right">
                        <span className="text-xs text-slate-400 block">Total Tagihan</span>
                        <span className="text-lg font-extrabold text-blue-600">
                          {formatRupiah(order.totalPrice)}
                        </span>
                      </div>
                    </div>

                    {/* Alert Alasan Penolakan jika Rejected */}
                    {order.orderStatus === 'rejected' && order.rejectionReason && (
                      <div className="mt-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
                        <strong>Alasan Penolakan Admin:</strong> {order.rejectionReason}
                      </div>
                    )}

                    {/* Daftar Sepatu dalam 1 Transaksi */}
                    <div className="mt-4 grid md:grid-cols-2 gap-4">
                      {order.items.map((item) => (
                        <div
                          key={item.id}
                          className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col justify-between gap-3"
                        >
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-slate-900 text-sm">
                                {item.shoeBrand} ({item.shoeColor})
                              </span>
                              <span className="text-xs font-bold text-blue-600">
                                {formatRupiah(item.subtotalPrice)}
                              </span>
                            </div>
                            <span className="inline-block mt-1 text-xs font-semibold px-2 py-0.5 rounded bg-blue-100 text-blue-800">
                              {item.service?.serviceName}
                            </span>
                            {item.itemNotes && (
                              <p className="text-xs text-slate-600 mt-2">
                                Catatan: <em>{item.itemNotes}</em>
                              </p>
                            )}
                          </div>

                          {/* Foto Before & After */}
                          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/60">
                            <div>
                              <span className="text-[11px] font-semibold text-slate-500 block mb-1">
                                Foto Awal (Before)
                              </span>
                              {item.beforeImageUrl ? (
                                <img
                                  src={item.beforeImageUrl}
                                  alt="Before"
                                  className="w-full h-24 object-cover rounded-lg border border-slate-200"
                                />
                              ) : (
                                <div className="w-full h-24 rounded-lg bg-slate-200/60 flex items-center justify-center text-[11px] text-slate-400">
                                  Tidak ada foto
                                </div>
                              )}
                            </div>
                            <div>
                              <span className="text-[11px] font-semibold text-slate-500 block mb-1">
                                Hasil Akhir (After)
                              </span>
                              {item.afterImageUrl ? (
                                <img
                                  src={item.afterImageUrl}
                                  alt="After"
                                  className="w-full h-24 object-cover rounded-lg border border-emerald-300"
                                />
                              ) : (
                                <div className="w-full h-24 rounded-lg bg-slate-200/60 flex items-center justify-center text-[11px] text-slate-400">
                                  Menunggu selesai
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Action Bar Bawah */}
                    <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                      <button
                        onClick={() => setDetailOrder(order)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-600"
                      >
                        <History className="w-4 h-4" />
                        Lihat Riwayat Status ({order.logs?.length || 0})
                      </button>

                      {/* Tombol Edit & Batalkan hanya muncul saat status masih PENDING */}
                      {isPending && (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => openEditModal(order)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 transition"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Edit Detail
                          </button>
                          <button
                            onClick={() => handleCancelOrder(order.id)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Batalkan Pesanan
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 2: FORM PESANAN BARU (MULTI-SEPATU) */}
        {activeTab === 'new_order' && (
          <form
            onSubmit={handleCreateOrder}
            className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-8"
          >
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">
                Form Pemesanan Perawatan Sepatu
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Anda dapat menambahkan lebih dari 1 pasang sepatu dengan jenis layanan berbeda dalam satu transaksi.
              </p>
            </div>

            {/* Daftar Item Sepatu */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">
                  1. Daftar Sepatu ({orderItems.length} Pasang)
                </h3>
                <button
                  type="button"
                  onClick={addShoeRow}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold transition"
                >
                  <Plus className="w-4 h-4" />
                  Tambah Sepatu Lain
                </button>
              </div>

              {orderItems.map((item, idx) => (
                <div
                  key={idx}
                  className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4 relative"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-blue-600 bg-blue-100 px-2.5 py-1 rounded-lg">
                      Sepatu #{idx + 1}
                    </span>
                    {orderItems.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeShoeRow(idx)}
                        className="text-xs font-semibold text-rose-600 hover:underline inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Hapus Item
                      </button>
                    )}
                  </div>

                  <div className="grid sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Pilih Layanan Treatment *
                      </label>
                      <select
                        required
                        value={item.serviceId}
                        onChange={(e) => updateShoeRow(idx, 'serviceId', e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:ring-2 focus:ring-blue-500"
                      >
                        {services.map((svc) => (
                          <option key={svc.id} value={svc.id}>
                            {svc.serviceName} — {formatRupiah(svc.price)} ({svc.estimatedDays} Hari)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Merek & Tipe Sepatu *
                      </label>
                      <input
                        type="text"
                        required
                        value={item.shoeBrand}
                        onChange={(e) => updateShoeRow(idx, 'shoeBrand', e.target.value)}
                        placeholder="Misal: Nike Air Force 1"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Warna Dominan *
                      </label>
                      <input
                        type="text"
                        required
                        value={item.shoeColor}
                        onChange={(e) => updateShoeRow(idx, 'shoeColor', e.target.value)}
                        placeholder="Misal: Putih / Hitam"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Catatan Kondisi Noda / Kerusakan
                      </label>
                      <input
                        type="text"
                        value={item.itemNotes}
                        onChange={(e) => updateShoeRow(idx, 'itemNotes', e.target.value)}
                        placeholder="Misal: Midsole menguning, noda kopi di bagian depan"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Unggah Foto Kondisi Awal (Before)
                      </label>
                      <div className="flex items-center gap-3">
                        <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-300 hover:border-blue-500 text-xs font-semibold text-slate-700 transition">
                          <Camera className="w-4 h-4 text-blue-600" />
                          {uploadingIdx === idx
                            ? 'Mengunggah...'
                            : item.beforeImageUrl
                            ? 'Ganti Foto'
                            : 'Pilih Foto Sepatu'}
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="hidden"
                            onChange={(e) => handleUploadBeforeImage(idx, e.target.files?.[0])}
                          />
                        </label>
                        {item.beforeImageUrl && (
                          <img
                            src={item.beforeImageUrl}
                            alt="Preview"
                            className="w-11 h-11 rounded-lg object-cover border border-slate-300"
                          />
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Metode Serah Terima & Pembayaran */}
            <div className="grid md:grid-cols-2 gap-6 pt-4 border-t border-slate-200">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 mb-3">
                  2. Metode Serah Terima Sepatu
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setDeliveryMethod('drop_off')}
                    className={`p-4 rounded-2xl border text-left transition ${
                      deliveryMethod === 'drop_off'
                        ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-600'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <Store className="w-5 h-5 text-blue-600 mb-2" />
                    <p className="font-bold text-sm text-slate-900">Drop Off</p>
                    <p className="text-xs text-slate-500 mt-0.5">Antar langsung ke gerai (Gratis)</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeliveryMethod('pick_up')}
                    className={`p-4 rounded-2xl border text-left transition ${
                      deliveryMethod === 'pick_up'
                        ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-600'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <Truck className="w-5 h-5 text-blue-600 mb-2" />
                    <p className="font-bold text-sm text-slate-900">Pick Up Kurir</p>
                    <p className="text-xs text-slate-500 mt-0.5">Dijemput & diantar (+Rp 15.000)</p>
                  </button>
                </div>

                {deliveryMethod === 'pick_up' && (
                  <div className="mt-3">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Alamat Penjemputan & Pengantaran *
                    </label>
                    <textarea
                      required
                      rows={2}
                      value={pickupAddress}
                      onChange={(e) => setPickupAddress(e.target.value)}
                      placeholder="Masukkan alamat lengkap penjemputan..."
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                )}
              </div>

              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 mb-3">
                  3. Metode Pembayaran
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cash')}
                    className={`p-4 rounded-2xl border text-left transition ${
                      paymentMethod === 'cash'
                        ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-600'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <Banknote className="w-5 h-5 text-emerald-600 mb-2" />
                    <p className="font-bold text-sm text-slate-900">Tunai (Cash)</p>
                    <p className="text-xs text-slate-500 mt-0.5">Bayar di gerai / ke kurir</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('transfer')}
                    className={`p-4 rounded-2xl border text-left transition ${
                      paymentMethod === 'transfer'
                        ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-600'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <CreditCard className="w-5 h-5 text-indigo-600 mb-2" />
                    <p className="font-bold text-sm text-slate-900">Transfer Bank / QRIS</p>
                    <p className="text-xs text-slate-500 mt-0.5">Konfirmasi lunas oleh Admin</p>
                  </button>
                </div>

                {/* Ringkasan Biaya */}
                <div className="mt-4 p-4 rounded-2xl bg-slate-900 text-white space-y-1.5 text-sm">
                  <div className="flex justify-between text-slate-300">
                    <span>Subtotal Layanan ({orderItems.length} pasang)</span>
                    <span>{formatRupiah(subtotalShoes)}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Biaya Antar-Jemput</span>
                    <span>{formatRupiah(deliveryFee)}</span>
                  </div>
                  <div className="flex justify-between font-extrabold text-base pt-2 border-t border-slate-700 text-cyan-300">
                    <span>Total Estimasi Pembayaran</span>
                    <span>{formatRupiah(grandTotal)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setActiveTab('orders')}
                className="px-5 py-3 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submittingOrder}
                className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-bold shadow-md shadow-blue-600/20"
              >
                {submittingOrder ? 'Mengirim Pesanan...' : 'Kirim Pesanan Cuci Sepatu'}
              </button>
            </div>
          </form>
        )}

        {/* TAB 3: KATALOG LAYANAN */}
        {activeTab === 'services' && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {services.map((svc) => (
              <div
                key={svc.id}
                className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-lg font-bold text-slate-900">{svc.serviceName}</h3>
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700">
                      {svc.estimatedDays} Hari
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 mt-3 leading-relaxed">{svc.description}</p>
                </div>
                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-lg font-extrabold text-blue-600">
                    {formatRupiah(svc.price)}
                  </span>
                  <button
                    onClick={() => {
                      setOrderItems([
                        {
                          serviceId: String(svc.id),
                          shoeBrand: '',
                          shoeColor: '',
                          itemNotes: '',
                          beforeImageUrl: '',
                        },
                      ]);
                      setActiveTab('new_order');
                    }}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition"
                  >
                    Pilih Layanan
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 4: PROFIL SAYA */}
        {activeTab === 'profile' && (
          <form
            onSubmit={handleUpdateProfile}
            className="max-w-xl bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-4"
          >
            <h2 className="text-xl font-extrabold text-slate-900">Pengaturan Profil Akun</h2>
            <p className="text-sm text-slate-500">
              Perbarui informasi kontak dan alamat default penjemputan sepatu Anda.
            </p>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Email (Tetap)</label>
              <input
                type="email"
                disabled
                value={user?.email || ''}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-500 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nama Lengkap</label>
              <input
                type="text"
                required
                value={profileForm.name}
                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nomor WhatsApp</label>
              <input
                type="tel"
                value={profileForm.phone}
                onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Alamat Lengkap</label>
              <textarea
                rows={3}
                value={profileForm.address}
                onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Password Baru (Kosongkan jika tidak ingin mengganti)
              </label>
              <input
                type="password"
                minLength={6}
                value={profileForm.password}
                onChange={(e) => setProfileForm({ ...profileForm, password: e.target.value })}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm transition"
            >
              Simpan Perubahan Profil
            </button>
          </form>
        )}
      </main>

      {/* MODAL EDIT PESANAN (SAAT STATUS PENDING) */}
      {editingOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEditOrder}
            className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <h3 className="text-lg font-extrabold text-slate-900">
              Edit Detail Pesanan ({editingOrder.orderCode})
            </h3>

            {editingOrder.deliveryMethod === 'pick_up' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Alamat Penjemputan
                </label>
                <textarea
                  rows={2}
                  required
                  value={editPickupAddress}
                  onChange={(e) => setEditPickupAddress(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Metode Pembayaran
              </label>
              <select
                value={editPaymentMethod}
                onChange={(e) => setEditPaymentMethod(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              >
                <option value="cash">Cash (Tunai)</option>
                <option value="transfer">Transfer Bank / QRIS</option>
              </select>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-bold uppercase text-slate-500">Detail Sepatu</p>
              {editItems.map((it, i) => (
                <div key={it.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      value={it.shoeBrand}
                      onChange={(e) => {
                        const copy = [...editItems];
                        copy[i].shoeBrand = e.target.value;
                        setEditItems(copy);
                      }}
                      placeholder="Merek Sepatu"
                      className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
                    />
                    <input
                      type="text"
                      required
                      value={it.shoeColor}
                      onChange={(e) => {
                        const copy = [...editItems];
                        copy[i].shoeColor = e.target.value;
                        setEditItems(copy);
                      }}
                      placeholder="Warna"
                      className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
                    />
                  </div>
                  <input
                    type="text"
                    value={it.itemNotes}
                    onChange={(e) => {
                      const copy = [...editItems];
                      copy[i].itemNotes = e.target.value;
                      setEditItems(copy);
                    }}
                    placeholder="Catatan kondisi noda/kerusakan"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 text-slate-700"
              >
                Tutup
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 text-white"
              >
                Simpan Perubahan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL RIWAYAT STATUS (AUDIT TRAIL) */}
      {detailOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-extrabold text-slate-900">
                Audit Trail — {detailOrder.orderCode}
              </h3>
              <button
                onClick={() => setDetailOrder(null)}
                className="text-xs font-bold text-slate-500 hover:text-slate-900"
              >
                Tutup
              </button>
            </div>

            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {detailOrder.logs?.map((log) => (
                <div key={log.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                  <div className="flex justify-between font-bold text-slate-800">
                    <span className="uppercase text-blue-600">{log.statusTo}</span>
                    <span className="text-slate-400 font-normal">{formatDate(log.loggedAt)}</span>
                  </div>
                  <p className="text-slate-600 mt-1">{log.remark}</p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Oleh: {log.user?.name} ({log.user?.role})
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
