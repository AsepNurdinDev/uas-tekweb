import { useState } from 'react';
import { Eye, Search, Shield, Users as UsersIcon } from 'lucide-react';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { TableSkeleton } from '@/components/feedback/LoadingState';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { PageHeader } from '@/components/shared/PageHeader';
import { Pagination } from '@/components/shared/Pagination';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useAdminUsers, useUpdateUserRole } from '@/features/admin/hooks/useAdmin';
import { formatDateTime } from '@/lib/utils';
import { useAuthStore } from '@/stores/authStore';
import type { User, UserRole } from '@/types/api';

export default function AdminUsersPage() {
  const currentUser = useAuthStore((s) => s.user);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRole | ''>('');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [roleChangeTarget, setRoleChangeTarget] = useState<{
    user: User;
    nextRole: UserRole;
  } | null>(null);

  const usersQuery = useAdminUsers({ search: search || undefined, role: roleFilter, page });
  const updateRoleMutation = useUpdateUserRole();

  const users = usersQuery.data?.data ?? [];

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manajemen Pengguna"
        description="Lihat daftar akun terdaftar, cari pengguna, dan atur hak akses role."
      />

      <form
        onSubmit={handleSearch}
        className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex flex-1 gap-2 sm:max-w-md">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari nama atau email..."
              aria-label="Cari pengguna"
              className="pl-9"
            />
          </div>
          <Button type="submit" variant="outline">
            Cari
          </Button>
        </div>

        <div className="w-full sm:w-48">
          <Select
            aria-label="Filter role"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value as UserRole | '');
              setPage(1);
            }}
          >
            <option value="">Semua Role</option>
            <option value="user">User</option>
            <option value="admin">Admin</option>
          </Select>
        </div>
      </form>

      {usersQuery.isLoading ? (
        <TableSkeleton rows={6} cols={5} />
      ) : usersQuery.isError ? (
        <ErrorState message={usersQuery.error.message} onRetry={() => usersQuery.refetch()} />
      ) : users.length === 0 ? (
        <EmptyState
          icon={<UsersIcon className="h-6 w-6" />}
          title="Pengguna tidak ditemukan"
          description="Coba ubah kata kunci pencarian atau filter role."
        />
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama & Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Terdaftar</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => {
                const isSelf = u.id === currentUser?.id;
                const nextRole: UserRole = u.role === 'admin' ? 'user' : 'admin';

                return (
                  <TableRow key={u.id}>
                    <TableCell>
                      <p className="font-semibold text-slate-900">
                        {u.name}{' '}
                        {isSelf && (
                          <span className="text-xs font-normal text-indigo-700">(Anda)</span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </TableCell>
                    <TableCell>
                      <Badge variant={u.role === 'admin' ? 'primary' : 'default'}>
                        {u.role === 'admin' ? 'Admin' : 'User'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={u.is_active === false ? 'danger' : 'success'}>
                        {u.is_active === false ? 'Nonaktif' : 'Aktif'}
                      </Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs text-slate-500">
                      {formatDateTime(u.created_at)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button variant="ghost" size="sm" onClick={() => setSelectedUser(u)}>
                          <Eye className="h-3.5 w-3.5" />
                          Detail
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={isSelf}
                          title={isSelf ? 'Tidak dapat mengubah role akun sendiri' : undefined}
                          onClick={() => setRoleChangeTarget({ user: u, nextRole })}
                        >
                          <Shield className="h-3.5 w-3.5" />
                          Jadikan {nextRole === 'admin' ? 'Admin' : 'User'}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>

          <div className="p-4">
            <Pagination meta={usersQuery.data?.meta} onPageChange={setPage} />
          </div>
        </Card>
      )}

      {/* User Detail Dialog */}
      <Dialog open={Boolean(selectedUser)} onOpenChange={(open) => !open && setSelectedUser(null)}>
        <DialogContent>
          {selectedUser && (
            <>
              <DialogHeader>
                <DialogTitle>{selectedUser.name}</DialogTitle>
                <DialogDescription>{selectedUser.email}</DialogDescription>
              </DialogHeader>
              <div className="space-y-2 rounded-lg bg-slate-50 p-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">ID Pengguna</span>
                  <span className="font-mono font-medium">#{selectedUser.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Role</span>
                  <Badge variant={selectedUser.role === 'admin' ? 'primary' : 'default'}>
                    {selectedUser.role}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Status Akun</span>
                  <Badge variant={selectedUser.is_active === false ? 'danger' : 'success'}>
                    {selectedUser.is_active === false ? 'Nonaktif' : 'Aktif'}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Terdaftar</span>
                  <span>{formatDateTime(selectedUser.created_at)}</span>
                </div>
              </div>
              <p className="text-xs text-slate-500">
                Catatan: Backend saat ini mendukung perubahan role (user/admin). Endpoint toggle
                status aktif/nonaktif akun belum tersedia di API.
              </p>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Role Confirm */}
      <ConfirmDialog
        open={Boolean(roleChangeTarget)}
        onOpenChange={(open) => !open && setRoleChangeTarget(null)}
        title="Ubah Role Pengguna?"
        description={`Role akun ${roleChangeTarget?.user.name ?? ''} akan diubah menjadi ${roleChangeTarget?.nextRole ?? ''}.`}
        confirmLabel="Ya, Ubah Role"
        isLoading={updateRoleMutation.isPending}
        onConfirm={() => {
          if (!roleChangeTarget) return;
          updateRoleMutation.mutate(
            { userId: roleChangeTarget.user.id, role: roleChangeTarget.nextRole },
            { onSuccess: () => setRoleChangeTarget(null) },
          );
        }}
      />
    </div>
  );
}
