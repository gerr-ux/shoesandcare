# SoleCraft — Aplikasi Shoe Care & Laundry Berbasis Cloud Computing

Aplikasi fullstack sistem informasi perawatan sepatu (*Shoe Care & Laundry*) yang dibangun menggunakan **Next.js (App Router)**, **Tailwind CSS**, **Prisma ORM**, dan **Neon Serverless PostgreSQL**, serta siap di-push ke **GitHub** dan di-deploy ke **Vercel**.

---

## Fitur Utama

1. **Autentikasi & Otorisasi Multi-Role (Login & Register):**
   - Registrasi akun pelanggan otomatis mendapat role `user`.
   - Middleware Next.js memproteksi rute `/user/*` dan `/admin/*` serta memvalidasi otorisasi API di sisi backend.
2. **Dashboard Pelanggan (`User`):**
   - **Create Order Multi-Sepatu:** Pesan 1 atau beberapa pasang sepatu sekaligus dengan layanan berbeda dalam satu transaksi, pilih metode serah terima (`Drop Off` / `Pick Up`), metode bayar (`Cash` / `Transfer`), dan unggah foto kondisi awal (`Before`).
   - **Read & Real-Time Tracking:** Pantau status pesanan (`Pending` → `Accepted` → `Received` → `In Progress` → `Ready` → `Completed`), status pembayaran (`Unpaid` / `Paid`), perbandingan foto `Before & After`, serta riwayat audit log.
   - **Update & Cancel Mandiri:** Pelanggan dapat mengedit detail sepatu atau membatalkan pesanan miliknya sendiri selama status masih `Pending`.
   - **Update Profil:** Mengubah nama, nomor WhatsApp, alamat penjemputan, dan password.
3. **Dashboard Pengelola Gerai (`Admin`):**
   - **Validasi Order Masuk:** Menerima pesanan (`Terima Order`) atau menolak pesanan (`Tolak Order`) dengan wajib mencantumkan alasan penolakan.
   - **Update Progres & Foto After:** Memperbarui tahapan pencucian hingga selesai dan mengunggah foto hasil akhir (`After`) untuk setiap pasang sepatu.
   - **Konfirmasi Pembayaran:** Mengubah status pembayaran menjadi `Paid` (transaksi tidak dapat diselesaikan ke `Completed` sebelum lunas).
   - **CRUD Katalog Layanan & Manajemen Pengguna:** Menambah/mengedit/menghapus layanan Shoe Care serta mengelola role atau akun pengguna.

---

## Panduan Instalasi & Deployment (Neon → GitHub → Vercel)

### Langkah 1: Siapkan Database Cloud di Neon
1. Buka [console.neon.tech](https://console.neon.tech) dan buat proyek baru (pilih region terdekat, misal `Singapore / ap-southeast-1`).
2. Salin **Pooled Connection String** (`DATABASE_URL`).

### Langkah 2: Jalankan & Uji di Komputer Lokal
1. Ekstrak folder proyek ini dan buka terminal di dalam direktori proyek.
2. Salin file `.env.example` menjadi `.env`, lalu tempelkan `DATABASE_URL` dari Neon:
   ```bash
   cp .env.example .env
   ```
3. Install dependencies, dorong skema tabel ke Neon, dan isi data awal (6 layanan Shoe Care + akun demo Admin & User):
   ```bash
   npm install
   npm run db:push
   npm run db:seed
   ```
4. Jalankan server lokal:
   ```bash
   npm run dev
   ```
   Buka `http://localhost:3000`.
   - **Akun Demo Admin:** `admin@solecraft.id` / `admin123`
   - **Akun Demo User:** `user@solecraft.id` / `user123`

### Langkah 3: Push ke GitHub
```bash
git init
git add .
git commit -m "Initial commit: SoleCraft Shoe Care Cloud App"
git branch -M main
git remote add origin https://github.com/USERNAME_ANDA/NAMA_REPO.git
git push -u origin main
```

### Langkah 4: Deploy ke Vercel
1. Buka [vercel.com](https://vercel.com), klik **Add New Project**, dan pilih repositori GitHub Anda.
2. Pada bagian **Environment Variables**, tambahkan:
   - `DATABASE_URL` = *(Pooled Connection String dari Neon)*
   - `JWT_SECRET` = *(String acak minimal 32 karakter)*
3. Klik **Deploy**. Vercel akan otomatis menjalankan `prisma generate && next build` dan menerbitkan URL HTTPS aplikasi Anda.
