import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  ReceiptText,
  User,
  Users,
  X,
} from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { BrandLogo } from '@/components/common/PageElements';
import { authApi } from '@/utils/api';
import { useAuthStore } from '@/utils/auth';
import { cn, getInitials } from '@/utils/formatDate';

const adminNavItems = [
  { label: 'Dashboard', to: '/admin', icon: LayoutDashboard, end: true },
  { label: 'Kelola Event', to: '/admin/events', icon: CalendarDays, end: false },
  { label: 'Moderasi Pengajuan', to: '/admin/approvals', icon: ClipboardCheck, end: true },
  { label: 'Kategori', to: '/admin/categories', icon: FolderKanban, end: true },
  { label: 'Pengguna', to: '/admin/users', icon: Users, end: true },
  { label: 'Semua Pesanan', to: '/admin/bookings', icon: ReceiptText, end: true },
  { label: 'Verifikasi Bayar', to: '/admin/payments', icon: CheckCircle2, end: true },
  { label: 'Profil Admin', to: '/admin/profile', icon: User, end: true },
];

export function AdminSidebar({ onClose }) {
  const { user, clearAuth } = useAuthStore();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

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
      onClose?.();
      toast.success('Anda telah keluar dari akun.');
      navigate('/');
    },
  });

  return (
    <div className="flex h-full flex-col bg-slate-900 text-slate-200">
      <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
        <BrandLogo to="/admin" inverted subtitle="Admin Panel" />
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            aria-label="Tutup menu admin"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav aria-label="Navigasi admin" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {adminNavItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onClose}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white',
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-slate-800 p-4">
        <div className="mb-3 flex items-center gap-3 rounded-lg bg-slate-800/80 p-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-500 text-xs font-semibold text-white">
            {getInitials(user?.name)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{user?.name}</p>
            <p className="truncate text-xs text-slate-400">Administrator</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => logoutMutation.mutate()}
          disabled={logoutMutation.isPending}
          className="flex w-full items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm font-medium text-red-300 transition-colors hover:bg-red-950/50 hover:text-red-200 disabled:opacity-50"
        >
          <LogOut className="h-4 w-4" />
          Keluar
        </button>
      </div>
    </div>
  );
}
