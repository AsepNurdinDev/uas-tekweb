# Sistem Informasi Event Berbasis Komunitas

Project ini terdiri dari:
- `frontend/` — React + Vite
- `backend/` — Laravel 13 REST API
- `infrastructure/` — Docker Compose, Dockerfile, dan konfigurasi Nginx

## Menjalankan di Home Lab

Baca panduan lengkap di [`infrastructure/README.md`](infrastructure/README.md).

Ringkasnya:

```bash
make init
# Edit .env: ganti password database dan APP_URL
make config
make up
make migrate
make seed
```

Aplikasi lokal tersedia di `http://localhost:8080`.

Untuk akses publik melalui Cloudflare Tunnel, isi `CLOUDFLARE_TUNNEL_TOKEN` di `.env`, atur Public Hostname menuju `http://frontend:80`, lalu jalankan `make public`.

Jangan commit file `.env` atau secret lainnya.
