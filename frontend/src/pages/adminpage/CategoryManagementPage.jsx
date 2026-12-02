import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FolderKanban, Pencil, Plus, Trash2 } from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/common/Feedback';
import { FormField } from '@/components/common/FormFields';
import { ConfirmDialog, PageHeader } from '@/components/common/PageElements';
import {
  Badge,
  Button,
  Card,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
} from '@/components/common/ui';
import { ApiError, categoryApi, QUERY_KEYS } from '@/utils/api';

const categorySchema = z.object({
  name: z.string().trim().min(2, 'Nama kategori minimal 2 karakter.').max(100),
  description: z.string().trim().max(500).optional().nullable(),
  is_active: z.boolean(),
});

export default function CategoryManagementPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const queryClient = useQueryClient();

  const categoriesQuery = useQuery({
    queryKey: QUERY_KEYS.adminCategories,
    queryFn: () => categoryApi.getAdminCategories(),
  });

  const createMutation = useMutation({
    mutationFn: (payload) => categoryApi.createCategory(payload),
    onSuccess: (res) => {
      toast.success(res.message || 'Kategori ditambahkan.');
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminCategories });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.categories });
      setDialogOpen(false);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Gagal membuat kategori.'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => categoryApi.updateCategory(id, payload),
    onSuccess: (res) => {
      toast.success(res.message || 'Kategori diperbarui.');
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminCategories });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.categories });
      setDialogOpen(false);
    },
    onError: (err) =>
      toast.error(err instanceof ApiError ? err.message : 'Gagal memperbarui kategori.'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => categoryApi.deleteCategory(id),
    onSuccess: (res) => {
      toast.success(res.message || 'Kategori dihapus.');
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminCategories });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.categories });
      setDeleteTarget(null);
    },
    onError: (err) =>
      toast.error(err instanceof ApiError ? err.message : 'Gagal menghapus kategori.'),
  });

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: '', description: '', is_active: true },
  });

  const openCreate = () => {
    setEditingCategory(null);
    reset({ name: '', description: '', is_active: true });
    setDialogOpen(true);
  };

  const openEdit = (cat) => {
    setEditingCategory(cat);
    reset({ name: cat.name, description: cat.description ?? '', is_active: cat.is_active });
    setDialogOpen(true);
  };

  const categories = categoriesQuery.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manajemen Kategori"
        description="Kelola kategori untuk mengelompokkan event komunitas."
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Tambah Kategori
          </Button>
        }
      />

      {categoriesQuery.isLoading ? (
        <TableSkeleton rows={5} cols={4} />
      ) : categoriesQuery.isError ? (
        <ErrorState
          message={categoriesQuery.error.message}
          onRetry={() => categoriesQuery.refetch()}
        />
      ) : categories.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-6 w-6" />}
          title="Belum ada kategori"
          action={<Button onClick={openCreate}>Tambah Kategori Pertama</Button>}
        />
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama Kategori</TableHead>
                <TableHead>Slug</TableHead>
                <TableHead>Deskripsi</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {categories.map((cat) => (
                <TableRow key={cat.id}>
                  <TableCell className="font-semibold text-slate-900">{cat.name}</TableCell>
                  <TableCell className="font-mono text-xs text-slate-500">{cat.slug}</TableCell>
                  <TableCell className="max-w-xs truncate text-xs text-slate-600">
                    {cat.description || '-'}
                  </TableCell>
                  <TableCell>
                    <Badge variant={cat.is_active ? 'success' : 'neutral'}>
                      {cat.is_active ? 'Aktif' : 'Nonaktif'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit ${cat.name}`}
                        onClick={() => openEdit(cat)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Hapus ${cat.name}`}
                        onClick={() => setDeleteTarget(cat)}
                        className="text-red-600 hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingCategory ? 'Edit Kategori' : 'Tambah Kategori Baru'}</DialogTitle>
            <DialogDescription>
              Kategori aktif akan tampil di beranda dan formulir pengajuan event.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={handleSubmit((values) => {
              const payload = {
                name: values.name,
                description: values.description || null,
                is_active: values.is_active,
              };
              if (editingCategory) updateMutation.mutate({ id: editingCategory.id, payload });
              else createMutation.mutate(payload);
            })}
            className="space-y-4"
          >
            <FormField id="cat-name" label="Nama Kategori" required error={errors.name?.message}>
              <Input id="cat-name" placeholder="Contoh: Teknologi & Startup" {...register('name')} />
            </FormField>

            <FormField
              id="cat-description"
              label="Deskripsi (Opsional)"
              error={errors.description?.message}
            >
              <Textarea id="cat-description" rows={3} {...register('description')} />
            </FormField>

            <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5">
              <div>
                <p className="text-sm font-medium text-slate-900">Status Aktif</p>
                <p className="text-xs text-slate-500">Tampilkan kategori ini untuk publik.</p>
              </div>
              <Controller
                control={control}
                name="is_active"
                render={({ field }) => (
                  <Switch checked={field.value} onCheckedChange={field.onChange} />
                )}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Batal
              </Button>
              <Button
                type="submit"
                isLoading={createMutation.isPending || updateMutation.isPending}
              >
                Simpan Kategori
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Hapus Kategori?"
        description={`Kategori "${deleteTarget?.name ?? ''}" akan dihapus.`}
        confirmLabel="Ya, Hapus"
        variant="destructive"
        isLoading={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
      />
    </div>
  );
}
