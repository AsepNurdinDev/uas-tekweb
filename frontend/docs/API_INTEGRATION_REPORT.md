# Laporan Integrasi Backend API & Temuan Keterbatasan

Dokumen ini merangkum seluruh endpoint backend Laravel (`/api/v1`) yang terintegrasi dengan frontend serta catatan mismatch atau keterbatasan backend yang ditemukan saat inspeksi kode sumber backend.

## 1. Endpoint Backend yang Terintegrasi

### Autentikasi & Profil
- `POST /api/v1/register`
- `POST /api/v1/login`
- `POST /api/v1/logout`
- `GET /api/v1/me`
- `PUT /api/v1/me`

### Publik
- `GET /api/v1/categories`
- `GET /api/v1/events` (mendukung `search`, `category_id`, `city`, `date`, `page`)
- `GET /api/v1/events/{event:slug}`

### Pengguna Terautentikasi
- `POST /api/v1/my/events` (`multipart/form-data`)
- `GET /api/v1/my/events`
- `GET /api/v1/my/events/{event}`
- `PUT /api/v1/my/events/{event}` (atau `POST` + `_method=PUT` saat menyertakan file poster)
- `DELETE /api/v1/my/events/{event}`
- `POST /api/v1/events/{event}/orders`
- `GET /api/v1/my/orders`
- `GET /api/v1/my/orders/{order}`
- `POST /api/v1/my/orders/{order}/payment-proof` (`multipart/form-data`)
- `POST /api/v1/my/orders/{order}/cancel`
- `GET /api/v1/my/tickets`

### Admin (`/api/v1/admin`)
- `GET /api/v1/admin/dashboard`
- `GET /api/v1/admin/event-submissions`
- `POST /api/v1/admin/events`
- `GET /api/v1/admin/events` (mendukung `status`, `page`)
- `GET /api/v1/admin/events/{event}`
- `PUT /api/v1/admin/events/{event}`
- `DELETE /api/v1/admin/events/{event}`
- `POST /api/v1/admin/events/{event}/approve`
- `POST /api/v1/admin/events/{event}/reject`
- `POST /api/v1/admin/events/{event}/ticket-types`
- `PUT /api/v1/admin/ticket-types/{ticketType}`
- `DELETE /api/v1/admin/ticket-types/{ticketType}`
- `GET /api/v1/admin/categories`
- `POST /api/v1/admin/categories`
- `PUT /api/v1/admin/categories/{category}`
- `DELETE /api/v1/admin/categories/{category}`
- `GET /api/v1/admin/users` (mendukung `search`, `role`, `page`)
- `PATCH /api/v1/admin/users/{user}/role`
- `GET /api/v1/admin/orders` (mendukung `status`, `page`)
- `GET /api/v1/admin/orders/{order}`
- `POST /api/v1/admin/orders/{order}/verify`
- `POST /api/v1/admin/orders/{order}/reject-payment`

---

## 2. Backend Mismatch & Keterbatasan yang Ditemukan

Frontend **tidak memalsukan** fitur atau data yang tidak disediakan backend. Berikut temuan nyata pada kode backend saat ini:

1. **`EventResource` tidak menyertakan `admin_note`, `is_published`, dan `user`**:
   - Meskipun `EventController` melakukan `with('user')` dan menyimpan `admin_note` saat penolakan event, `EventResource::toArray()` belum menyertakan properti tersebut.
   - **Perilaku Frontend**: Tipe TypeScript & UI sudah mendukung tampilan `admin_note`, `is_published`, dan `user` secara opsional sehingga akan otomatis tampil begitu backend menambahkannya ke `EventResource`.
2. **`OrderResource` tidak menyertakan relasi `user`**:
   - `TicketOrderController::adminIndex` dan `adminShow` memuat relasi `user`, namun `OrderResource::toArray()` belum mengembalikannya.
   - **Perilaku Frontend**: Menampilkan `order_code`, detail event, item tiket, bukti pembayaran, dan catatan pembeli; akan otomatis kompatibel jika `user` ditambahkan ke `OrderResource`.
3. **Instruksi Rekening Bank Manual Tidak Dikembalikan API**:
   - Endpoint pembuatan/detail pesanan tidak mengembalikan nomor rekening bank tujuan.
   - **Perilaku Frontend**: Tidak mengarang nomor rekening fiktif; menampilkan nominal tagihan, tenggat waktu 24 jam (`expires_at`), dan formulir unggah bukti transfer manual.
4. **QR Code Tiket Tidak Disediakan Backend**:
   - `Ticket` hanya memiliki `ticket_code` (`TKT-...`) tanpa URL/payload QR.
   - **Perilaku Frontend**: Tidak membuat QR palsu; menampilkan `ticket_code` resmi dari backend dan mendukung `qr_code_url` jika suatu saat backend menyediakannya.
5. **Parameter Filter/Pencarian Server-Side yang Belum Tersedia**:
   - `GET /events` belum memiliki parameter `sort` (selalu `starts_at ASC`); frontend menerapkan pengurutan pada data halaman aktif.
   - `GET /my/orders` belum memiliki parameter `status`; frontend menerapkan filter status pada data halaman aktif.
   - `GET /admin/events` dan `GET /admin/orders` belum memiliki parameter `search`; frontend menerapkan pencarian pada data halaman aktif.
6. **Endpoint Manajemen Akun yang Belum Tersedia**:
   - Belum ada endpoint perubahan password pengguna (`PUT /me/password`).
   - Belum ada endpoint toggle status `is_active` pengguna pada Admin (`PATCH /admin/users/{user}/status`); Admin saat ini dapat mengubah `role` (`user`/`admin`).
   - Belum ada endpoint statistik khusus User Dashboard (`GET /my/dashboard`); ringkasan User Dashboard dihitung secara akurat dari data nyata `/my/events`, `/my/orders`, dan `/my/tickets`.
7. **Konfigurasi CORS & Storage Link Backend**:
   - Pastikan `php artisan storage:link` sudah dijalankan di folder `backend` agar URL poster dan bukti transfer (`/storage/...`) dapat diakses oleh browser.
   - Pastikan CORS Laravel mengizinkan origin frontend (mis. `http://localhost:5173`).
