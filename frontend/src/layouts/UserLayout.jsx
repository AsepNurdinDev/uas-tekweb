import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  CalendarCheck,
  CalendarPlus,
  Home,
  LogOut,
  Menu,
  ReceiptText,
  Ticket,
  User,
  X,
} from 'lucide-react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { BrandLogo } from '@/components/common/PageElements';
import { Seo } from '@/components/common/Seo';
import { Button } from '@/components/common/ui';
import { authApi } from '@/utils/api';
import { useAuth, useUi } from '@/utils/auth';
import { cn, getInitials } from '@/utils/formatDate';

const userNavItems = [
  { label: 'Beranda Event', to: '/', icon: Home, end: true },
  { label: 'Profil & Ringkasan', to: '/user/profile', icon: User, end: true },
  { label: 'Buat Event', to: '/user/create-event', icon: CalendarPlus, end: true },
  { label: 'Event Saya', to: '/user/my-events', icon: CalendarCheck, end: true },
  { label: 'Riwayat Pesanan', to: '/user/bookings', icon: ReceiptText, end: false },
  { label: 'Tiket Saya', to: '/user/my-tickets', icon: Ticket, end: true },
];

const USER_ROUTE_TITLES = [
  { prefix: '/user/create-event', title: 'Ajukan Event Baru' },
  { prefix: '/user/my-events', title: 'Pengajuan Event Saya' },
  { prefix: '/user/bookings', title: 'Riwayat Pesanan' },
  { prefix: '/user/my-tickets', title: 'Tiket Digital Saya' },
  { prefix: '/user/profile', title: 'Profil & Ringkasan Akun' },
];

export function UserLayout() {
  const { user, clearAuth } = useAuth();
  const { mobileSidebarOpen, setMobileSidebarOpen } = useUi();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const pageTitle =
    USER_ROUTE_TITLES.find((entry) => pathname.startsWith(entry.prefix))?.title ?? 'Akun Saya';

  const logoutMutation = useMutation({
    mutationFn: async () => {
      try {
        return await authApi.logout();
      } catch {
        return { message: 'Logout berhasil.' };
      }
    },
    onSettled: () => {
      clearAuth();
      queryClient.clear();
      setMobileSidebarOpen(false);
      toast.success('Anda telah keluar dari akun.');
      navigate('/');
    },
  });

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
        <BrandLogo subtitle="Akun Saya" />
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(false)}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
          aria-label="Tutup menu samping"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav aria-label="Menu pengguna" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {userNavItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileSidebarOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-slate-200 p-4">
        <div className="mb-3 flex items-center gap-3 rounded-lg bg-slate-50 p-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-700 text-xs font-semibold text-white">
            {getInitials(user?.name)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-900">{user?.name}</p>
            <p className="truncate text-xs text-slate-500">{user?.email}</p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => logoutMutation.mutate()}
          isLoading={logoutMutation.isPending}
          className="w-full justify-start text-red-600 hover:bg-red-50 hover:text-red-700"
        >
          <LogOut className="h-4 w-4" />
          Keluar
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Seo title={pageTitle} noIndex />
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:fixed lg:inset-y-0 lg:block no-print">
        {sidebarContent}
      </aside>

      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden no-print">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 w-72 max-w-[85vw] bg-white shadow-xl">
            {sidebarContent}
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
              aria-label="Buka menu navigasi"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-medium text-slate-600">Akun Saya</span>
          </div>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/">
              <ArrowLeft className="h-4 w-4" />
              Kembali ke Beranda
            </Link>
          </Button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
