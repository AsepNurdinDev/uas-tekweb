import { useState } from 'react';
import {
  CalendarCheck,
  CalendarPlus,
  LayoutDashboard,
  LogOut,
  Menu,
  ReceiptText,
  ShieldCheck,
  Ticket,
  User,
  X,
} from 'lucide-react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { BrandLogo } from '@/components/navigation/BrandLogo';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useLogout } from '@/features/auth/hooks/useAuth';
import { APP_NAME, APP_TAGLINE } from '@/lib/constants';
import { cn, getInitials } from '@/lib/utils';
import { useAuthStore } from '@/stores/authStore';

const publicNavItems = [
  { label: 'Beranda', to: '/' },
  { label: 'Daftar Event', to: '/events' },
  { label: 'Kategori', to: '/categories' },
];

export function PublicLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { isAuthenticated, user } = useAuthStore();
  const logoutMutation = useLogout();
  const navigate = useNavigate();

  const handleLogout = () => {
    logoutMutation.mutate(undefined, {
      onSettled: () => {
        setMobileMenuOpen(false);
        navigate('/');
      },
    });
  };

  const isAdmin = user?.role === 'admin';

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-sm no-print">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-8">
            <BrandLogo />
            <nav aria-label="Navigasi utama" className="hidden items-center gap-1 md:flex">
              {publicNavItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    cn(
                      'rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="hidden items-center gap-2.5 md:flex">
            {isAuthenticated && user ? (
              isAdmin ? (
                <>
                  <Button size="sm" asChild>
                    <Link to="/admin">
                      <ShieldCheck className="h-4 w-4" />
                      Admin Panel
                    </Link>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleLogout}
                    isLoading={logoutMutation.isPending}
                  >
                    <LogOut className="h-4 w-4" />
                    Keluar
                  </Button>
                </>
              ) : (
                <>
                  <Button size="sm" asChild>
                    <Link to="/dashboard/events/new">
                      <CalendarPlus className="h-4 w-4" />
                      Buat Event
                    </Link>
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        className="flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                      >
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-700 text-xs font-semibold text-white">
                          {getInitials(user.name)}
                        </span>
                        <span className="max-w-[130px] truncate">{user.name}</span>
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56">
                      <DropdownMenuLabel>
                        <div className="flex flex-col">
                          <span className="text-sm font-semibold text-slate-900">{user.name}</span>
                          <span className="text-xs font-normal text-slate-500">{user.email}</span>
                        </div>
                      </DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => navigate('/dashboard')}>
                        <LayoutDashboard className="h-4 w-4" />
                        Dashboard Saya
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => navigate('/dashboard/events')}>
                        <CalendarCheck className="h-4 w-4" />
                        Event Saya
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => navigate('/dashboard/orders')}>
                        <ReceiptText className="h-4 w-4" />
                        Riwayat Pesanan
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => navigate('/dashboard/tickets')}>
                        <Ticket className="h-4 w-4" />
                        Tiket Saya
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => navigate('/dashboard/profile')}>
                        <User className="h-4 w-4" />
                        Profil
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={handleLogout}
                        className="text-red-600 focus:bg-red-50 focus:text-red-700"
                      >
                        <LogOut className="h-4 w-4" />
                        Keluar
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </>
              )
            ) : (
              <>
                <Button variant="ghost" asChild>
                  <Link to="/login">Masuk</Link>
                </Button>
                <Button asChild>
                  <Link to="/register">Daftar</Link>
                </Button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 md:hidden"
            aria-label="Toggle menu navigasi"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-slate-200 bg-white px-4 pb-4 pt-3 md:hidden">
            <nav className="flex flex-col gap-1">
              {publicNavItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'rounded-lg px-3 py-2.5 text-sm font-medium',
                      isActive
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'text-slate-700 hover:bg-slate-100',
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
            <div className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-3">
              {isAuthenticated && user ? (
                isAdmin ? (
                  <>
                    <Button asChild onClick={() => setMobileMenuOpen(false)}>
                      <Link to="/admin">Admin Panel</Link>
                    </Button>
                    <Button variant="outline" onClick={handleLogout}>
                      Keluar
                    </Button>
                  </>
                ) : (
                  <>
                    <Button asChild onClick={() => setMobileMenuOpen(false)}>
                      <Link to="/dashboard/events/new">Buat Event</Link>
                    </Button>
                    <Button variant="outline" asChild onClick={() => setMobileMenuOpen(false)}>
                      <Link to="/dashboard">Dashboard Saya</Link>
                    </Button>
                    <Button variant="ghost" onClick={handleLogout} className="text-red-600">
                      Keluar
                    </Button>
                  </>
                )
              ) : (
                <>
                  <Button variant="outline" asChild onClick={() => setMobileMenuOpen(false)}>
                    <Link to="/login">Masuk</Link>
                  </Button>
                  <Button asChild onClick={() => setMobileMenuOpen(false)}>
                    <Link to="/register">Daftar</Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white no-print">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div className="space-y-1.5">
              <BrandLogo />
              <p className="text-xs text-slate-500">{APP_TAGLINE}</p>
            </div>
            <div className="flex flex-wrap gap-5 text-sm text-slate-600">
              <Link to="/" className="hover:text-indigo-700">
                Beranda
              </Link>
              <Link to="/events" className="hover:text-indigo-700">
                Daftar Event
              </Link>
              <Link to="/categories" className="hover:text-indigo-700">
                Kategori
              </Link>
            </div>
          </div>
          <div className="mt-6 border-t border-slate-100 pt-4 text-xs text-slate-400">
            © {new Date().getFullYear()} {APP_NAME}. Seluruh hak cipta dilindungi.
          </div>
        </div>
      </footer>
    </div>
  );
}
