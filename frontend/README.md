# Community Event — Frontend Application

Frontend produksi untuk **Community Event — Sistem Informasi Event Berbasis Komunitas**, dibangun dengan React, Vite, TypeScript (strict), Tailwind CSS, shadcn/ui (Radix UI), TanStack Query, Zustand, React Hook Form, dan Zod, serta terintegrasi langsung dengan backend **Laravel 13 + Sanctum REST API**.

## Fitur Utama

### Website Publik
- **Beranda**: Hero pencarian event, kategori populer, event pilihan, event mendatang, keunggulan platform, dan ajakan pengajuan event komunitas.
- **Katalog Event (`/events`)**: Pencarian kata kunci, filter kategori, filter kota, filter tanggal, pengurutan hasil, dan pagination.
- **Detail Event (`/events/:slug`)**: Poster, deskripsi lengkap, jadwal, lokasi, informasi penyelenggara, jenis tiket & kuota real-time, serta panel pemesanan tiket.
- **Kategori (`/categories`)**: Direktori kategori aktif.

### Autentikasi & Otorisasi
- Registrasi, login, logout (pencabutan token Sanctum), dan sinkronisasi sesi (`/me`).
- Proteksi route berbasis peran: `GuestRoute`, `ProtectedRoute`, dan `AdminRoute`.
- Penyimpanan token & profil ringkas via Zustand (`persist`) serta penanganan otomatis HTTP `401`, `403`, `404`, `422`, dan `500`.

### Portal Pengguna (`/dashboard`)
- **Overview**: Statistik real-time dari data pengajuan event, pesanan, dan tiket pengguna.
- **Ajukan Event & Event Saya**: Formulir dinamis dengan pratinjau poster, multiple jenis tiket, status moderasi, edit/ajukan ulang untuk status `pending`/`rejected`, serta hapus sesuai aturan backend.
- **Pemesanan & Pembayaran Manual**: Pemilihan jenis & jumlah tiket, dialog konfirmasi, pembuatan tagihan 24 jam, unggah bukti transfer bank manual dengan pratinjau & indikator progres, pembatalan pesanan, dan tampilan alasan penolakan.
- **Tiket Digital (`/dashboard/tickets`)**: Tampilan e-ticket profesional siap cetak (`window.print()`).
- **Profil (`/dashboard/profile`)**: Pembaruan nama dan email.

### Admin Console (`/admin`)
- **Admin Dashboard**: KPI real-time + grafik Recharts distribusi event dan status pesanan.
- **Manajemen Event**: Tabel TanStack Table, pencarian, filter status, buat event langsung terbit, edit event & publikasi, serta CRUD jenis tiket.
- **Moderasi Pengajuan**: Tinjau detail & poster, setujui (dengan konfirmasi), atau tolak dengan alasan wajib.
- **Manajemen Kategori**: CRUD lengkap kategori + status aktif/nonaktif.
- **Manajemen Pengguna**: Pencarian, filter role, detail pengguna, dan ubah role (`user`/`admin`).
- **Pesanan & Verifikasi Pembayaran**: Inspeksi bukti transfer, konfirmasi verifikasi (menerbitkan tiket otomatis), atau tolak pembayaran dengan alasan (mengembalikan kuota otomatis).

## Instalasi & Menjalankan Proyek

### Prasyarat
- Node.js 20+ dan npm 10+
- Backend Laravel aktif di `http://127.0.0.1:8000` (atau sesuai `VITE_API_BASE_URL`)

### Langkah Setup
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

### Variabel Lingkungan (`.env`)
```env
VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1
```

## Perintah Pengembangan & QA

| Perintah | Deskripsi |
| --- | --- |
| `npm run dev` | Menjalankan server pengembangan Vite |
| `npm run build` | Kompilasi TypeScript + build produksi Vite |
| `npm run preview` | Pratinjau hasil build produksi |
| `npm run typecheck` | Pemeriksaan tipe TypeScript strict (`tsconfig.app` & `tsconfig.node`) |
| `npm run lint` | Analisis statis ESLint |
| `npm run format` | Format seluruh kode dengan Prettier |
| `npm run format:check` | Verifikasi kesesuaian format Prettier |
| `npm run test` | Menjalankan seluruh unit & integration test Vitest + RTL |
| `npm run test:watch` | Mode watch pengujian Vitest |

## Dokumentasi Integrasi API

Lihat [docs/API_INTEGRATION_REPORT.md](./docs/API_INTEGRATION_REPORT.md) untuk daftar lengkap endpoint yang terintegrasi serta laporan kesenjangan/keterbatasan kontrak backend.
