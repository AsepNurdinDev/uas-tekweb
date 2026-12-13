import { Menu } from 'lucide-react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { Seo } from '@/components/common/Seo';
import { Button } from '@/components/common/ui';
import { useUi } from '@/utils/auth';

const ADMIN_ROUTE_TITLES = [
  { prefix: '/admin/events/create', title: 'Buat Event Baru — Admin' },
  { prefix: '/admin/events', title: 'Kelola Event — Admin' },
  { prefix: '/admin/approvals', title: 'Moderasi Pengajuan — Admin' },
  { prefix: '/admin/categories', title: 'Kategori Event — Admin' },
  { prefix: '/admin/users', title: 'Manajemen Pengguna — Admin' },
  { prefix: '/admin/bookings', title: 'Manajemen Pesanan — Admin' },
  { prefix: '/admin/profile', title: 'Profil Admin' },
];

export function AdminLayout() {
  const { mobileSidebarOpen, setMobileSidebarOpen } = useUi();
  const { pathname } = useLocation();
  const pageTitle =
    ADMIN_ROUTE_TITLES.find((entry) => pathname.startsWith(entry.prefix))?.title ??
    'Dashboard Admin';

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Seo title={pageTitle} noIndex />
      <aside className="hidden w-64 shrink-0 lg:fixed lg:inset-y-0 lg:block no-print">
        <AdminSidebar />
      </aside>

      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden no-print">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 w-72 max-w-[85vw] shadow-xl">
            <AdminSidebar onClose={() => setMobileSidebarOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8 no-print">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Buka menu admin"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-semibold text-slate-800">Admin Panel</span>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link to="/">Situs Publik</Link>
          </Button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
