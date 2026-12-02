import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, Search, Shield, Users as UsersIcon } from 'lucide-react';
import { toast } from 'sonner';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/common/Feedback';
import { ConfirmDialog, PageHeader, Pagination } from '@/components/common/PageElements';
import {
  Badge,
  Button,
  Card,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Input,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/common/ui';
import { adminApi, ApiError, QUERY_KEYS } from '@/utils/api';
import { useAuthStore } from '@/utils/auth';
import { formatDateTime } from '@/utils/formatDate';

export default function UserManagementPage() {
  const currentUser = useAuthStore((s) => s.user);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [roleChangeTarget, setRoleChangeTarget] = useState(null);
  const queryClient = useQueryClient();

  const params = { search: search || undefined, role: roleFilter, page };

  const usersQuery = useQuery({
    queryKey: QUERY_KEYS.adminUsers(params),
    queryFn: () => adminApi.getUsers(params),
    placeholderData: (prev) => prev,
  });

  const updateRoleMutation = useMutation({
    mutationFn: ({ userId, role }) => adminApi.updateUserRole(userId, role),
    onSuccess: (res) => {
      toast.success(res.message || 'Role pengguna diperbarui.');
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminDashboard });
      setRoleChangeTarget(null);
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Gagal memperbarui role pengguna.');
    },
  });

  const users = usersQuery.data?.data ?? [];

  const handleSearch = (e) => {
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
              setRoleFilter(e.target.value);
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
                const nextRole = u.role === 'admin' ? 'user' : 'admin';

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
                  <span className="text-slate-500">Terdaftar</span>
                  <span>{formatDateTime(selectedUser.created_at)}</span>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(roleChangeTarget)}
        onOpenChange={(open) => !open && setRoleChangeTarget(null)}
        title="Ubah Role Pengguna?"
        description={`Role akun ${roleChangeTarget?.user.name ?? ''} akan diubah menjadi ${roleChangeTarget?.nextRole ?? ''}.`}
        confirmLabel="Ya, Ubah Role"
        isLoading={updateRoleMutation.isPending}
        onConfirm={() =>
          roleChangeTarget &&
          updateRoleMutation.mutate({
            userId: roleChangeTarget.user.id,
            role: roleChangeTarget.nextRole,
          })
        }
      />
    </div>
  );
}
