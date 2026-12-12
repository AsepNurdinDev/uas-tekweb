# EventNih — Deployment Home Lab

Dokumen ini menyiapkan project React + Laravel agar dapat dijalankan di server Home Lab melalui Docker dan Cloudflare Tunnel pada `https://eventnih.site`.

## Struktur repository yang diharapkan

```text
.
├── backend/                 # Laravel API
├── frontend/                # React + Vite
├── infrastructure/
│   ├── compose.yaml
│   ├── compose.production.yaml
│   ├── docker/
│   │   ├── backend/Dockerfile
│   │   └── frontend/Dockerfile
│   └── nginx/
│       ├── backend.Dockerfile
│       ├── backend.conf
│       └── default.conf
├── .env.example
├── .gitignore
├── .dockerignore
└── Makefile
```

Pastikan isi folder `infrastructure/` berada tepat di lokasi tersebut, bukan tersarang menjadi `infrastructure/infrastructure/`.

## 1. Persiapan server Home Lab

Install Docker Engine, Docker Compose plugin, Git, Make, dan OpenSSL di server. Pastikan user yang akan menjalankan deployment memiliki izin menggunakan Docker.

Clone repository GitHub ke server, lalu masuk ke root repository (folder yang berisi `backend/`, `frontend/`, `infrastructure/`, dan `Makefile`).

```bash
git clone <URL_REPOSITORY_GITHUB> eventnih
cd eventnih
```

## 2. Buat konfigurasi environment

```bash
make init
nano .env
```

`make init` membuat `.env`, APP_KEY Laravel, serta password MySQL acak. Perintah ini tidak menimpa `.env` yang sudah ada.

Periksa nilai berikut:

```env
APP_ENV=production
APP_DEBUG=false
APP_URL=https://eventnih.site
VITE_API_BASE_URL=/api/v1
DB_DATABASE=eventnih
DB_USERNAME=eventnih
```

Isi `CLOUDFLARE_TUNNEL_TOKEN` dengan token tunnel yang dibuat dari Cloudflare Zero Trust. Jangan commit `.env` ke GitHub dan jangan membagikan token, APP_KEY, password database, atau secret payment.

Untuk mengaktifkan Midtrans, isi `MIDTRANS_SERVER_KEY` dan `MIDTRANS_CLIENT_KEY`. Gunakan kredensial production dan ubah `MIDTRANS_IS_PRODUCTION=true` hanya setelah akun Midtrans live siap. URL notifikasi harus tetap mengarah ke:

`https://eventnih.site/api/v1/payments/midtrans/notification`

`GEMINI_API_KEY` hanya diperlukan jika fitur AI digunakan.

## 3. Konfigurasi Cloudflare Tunnel

Di Cloudflare Zero Trust, pilih tunnel yang akan digunakan dan tambahkan Public Hostname:

- Subdomain: kosong (apex/root domain)
- Domain: `eventnih.site`
- Service type: `HTTP`
- URL: `frontend:80`

Jika ingin `www.eventnih.site` juga aktif, tambahkan Public Hostname kedua yang mengarah ke `http://frontend:80`. Pastikan DNS domain dikelola oleh Cloudflare dan hostname tersebut terhubung ke tunnel yang sama.

Cloudflare Tunnel berjalan sebagai container `cloudflared` di jaringan Docker. Tidak perlu membuka port 80/443 dari internet atau melakukan port-forwarding router. Port lokal frontend hanya terikat ke `127.0.0.1:8080`.

## 4. Validasi, build, dan jalankan

```bash
make config
make build
make public
```

Pantau container:

```bash
make ps
make logs
```

Tunggu sampai `database`, `backend-nginx`, dan `frontend` berstatus healthy. Kemudian jalankan migration:

```bash
make migrate
make cache
```

`make migrate` hanya menjalankan migration yang belum diterapkan. Jangan menggunakan `make fresh` pada database yang berisi data karena perintah tersebut menghapus seluruh tabel.

## 5. Verifikasi website

Periksa dari browser:

- `https://eventnih.site` — React frontend
- `https://eventnih.site/api/v1/events` — API publik; respons JSON menandakan reverse proxy API bekerja

Pemeriksaan Laravel health endpoint dari server:

```bash
docker compose --env-file .env \
  -f infrastructure/compose.yaml \
  -f infrastructure/compose.production.yaml \
  exec backend-nginx wget -qO- http://127.0.0.1/up
```

Pemeriksaan frontend health endpoint dari server:

```bash
curl -i http://127.0.0.1:8080/healthz
```

## 6. Update setelah push GitHub

Sebelum update, backup database dan file upload. Lalu:

```bash
git pull --ff-only
make build
make public
make migrate
make cache
```

Volume `database-data` menyimpan MySQL dan `backend-storage` menyimpan file upload. `make down` tidak menghapus volume. Jangan menjalankan `docker compose down -v` kecuali memang ingin menghapus seluruh data persisten.

## 7. Troubleshooting

```bash
make ps
make logs
# Log service tertentu:
docker compose --env-file .env \
  -f infrastructure/compose.yaml \
  -f infrastructure/compose.production.yaml logs -f backend database backend-nginx frontend cloudflared
```

Jika tunnel tidak tersambung, pastikan token benar, tunnel aktif di Cloudflare Zero Trust, dan Public Hostname mengarah ke `http://frontend:80`. Jika API gagal, periksa log `backend`, `backend-nginx`, dan status MySQL.

## Catatan batas verifikasi

Build image Docker dan koneksi Cloudflare tidak dapat dibuktikan dari lingkungan pengembangan ini tanpa Docker Engine dan token/domain milik pemilik server. Jalankan `make config`, `make build`, lalu `make public` di Home Lab untuk validasi runtime sebenarnya.
