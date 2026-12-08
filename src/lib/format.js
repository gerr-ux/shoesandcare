export function formatRupiah(amount) {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatDate(dateString) {
  if (!dateString) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(dateString));
}

export const ORDER_STATUS_META = {
  pending: {
    label: 'Menunggu Konfirmasi',
    badge: 'bg-amber-100 text-amber-800 border-amber-200',
    step: 1,
  },
  accepted: {
    label: 'Diterima (Siap Dijemput/Antar)',
    badge: 'bg-blue-100 text-blue-800 border-blue-200',
    step: 2,
  },
  received: {
    label: 'Sepatu Diterima di Workshop',
    badge: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    step: 3,
  },
  in_progress: {
    label: 'Sedang Dicuci / Treatment',
    badge: 'bg-purple-100 text-purple-800 border-purple-200',
    step: 4,
  },
  ready: {
    label: 'Selesai (Siap Diambil/Diantar)',
    badge: 'bg-teal-100 text-teal-800 border-teal-200',
    step: 5,
  },
  completed: {
    label: 'Selesai & Diserahkan',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    step: 6,
  },
  rejected: {
    label: 'Ditolak Admin',
    badge: 'bg-rose-100 text-rose-800 border-rose-200',
    step: -1,
  },
  cancelled: {
    label: 'Dibatalkan Pelanggan',
    badge: 'bg-slate-200 text-slate-700 border-slate-300',
    step: -1,
  },
};
