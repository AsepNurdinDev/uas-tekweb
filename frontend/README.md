# Community Event — Frontend

Frontend React + Vite untuk **Sistem Informasi Event Berbasis Komunitas** yang terintegrasi dengan backend Laravel Sanctum REST API.

## Struktur Folder

```text
frontend/
├── public/
├── src/
│   ├── assets/
│   │   ├── images/
│   │   └── icons/
│   ├── components/
│   │   ├── common/
│   │   ├── navbar/
│   │   ├── footer/
│   │   ├── event/
│   │   └── admin/
│   ├── layouts/
│   │   ├── MainLayout.jsx
│   │   ├── UserLayout.jsx
│   │   └── AdminLayout.jsx
│   ├── pages/
│   │   ├── userpage/
│   │   │   ├── HomePage.jsx
│   │   │   ├── EventListPage.jsx
│   │   │   ├── EventDetailPage.jsx
│   │   │   ├── CreateEventPage.jsx
│   │   │   ├── MyEventsPage.jsx
│   │   │   ├── MyTicketsPage.jsx
│   │   │   ├── BookingPage.jsx
│   │   │   ├── ProfilePage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   └── RegisterPage.jsx
│   │   └── adminpage/
│   │       ├── DashboardPage.jsx
│   │       ├── EventManagementPage.jsx
│   │       ├── EventApprovalPage.jsx
│   │       ├── CreateEventPage.jsx
│   │       ├── EditEventPage.jsx
│   │       ├── CategoryManagementPage.jsx
│   │       ├── UserManagementPage.jsx
│   │       ├── BookingManagementPage.jsx
│   │       └── ProfilePage.jsx
│   ├── utils/
│   │   ├── api.js
│   │   ├── auth.js
│   │   └── formatDate.js
│   ├── App.css
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── .gitignore
├── eslint.config.js
├── index.html
├── package.json
├── package-lock.json
├── README.md
└── vite.config.js
```

## Menjalankan Proyek

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

## Perintah Tersedia

- `npm run dev` — Menjalankan dev server Vite
- `npm run lint` — Pemeriksaan ESLint
- `npm run build` — Build produksi ke folder `dist/`
- `npm run preview` — Pratinjau hasil build produksi
