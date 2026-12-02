import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { FolderKanban, Pencil, Plus, Trash2 } from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { TableSkeleton } from '@/components/feedback/LoadingState';
import { FormField } from '@/components/forms/FormField';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { PageHeader } from '@/components/shared/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import {
  useAdminCategories,
  useCreateCategory,
  useDeleteCategory,
  useUpdateCategory,
} from '@/features/categories/hooks/useCategories';
import {
  categorySchema,
  type CategoryFormValues,
} from '@/features/categories/schemas/categorySchema';
import type { Category } from '@/types/api';

export default function AdminCategoriesPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);

  const categoriesQuery = useAdminCategories();
  const createMutation = useCreateCategory();
  const updateMutation = useUpdateCategory();
  const deleteMutation = useDeleteCategory();

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: '', description: '', is_active: true },
  });

  const openCreate = () => {
    setEditingCategory(null);
    reset({ name: '', description: '', is_active: true });
    setDialogOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditingCategory(cat);
    reset({
      name: cat.name,
      description: cat.description ?? '',
      is_active: cat.is_active,
    });
    setDialogOpen(true);
  };

  const onSubmit = (values: CategoryFormValues) => {
    const payload = {
      name: values.name,
      description: values.description || null,
      is_active: values.is_active,
    };

    if (editingCategory) {
      updateMutation.mutate(
        { id: editingCategory.id, payload },
        { onSuccess: () => setDialogOpen(false) },
      );
    } else {
      createMutation.mutate(payload, {
        onSuccess: () => setDialogOpen(false),
      });
    }
  };

  const categories = categoriesQuery.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manajemen Kategori"
        description="Kelola kategori yang digunakan untuk mengelompokkan event komunitas."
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
          description="Tambahkan kategori agar penyelenggara dapat mengklasifikasikan event."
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

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingCategory ? 'Edit Kategori' : 'Tambah Kategori Baru'}</DialogTitle>
            <DialogDescription>
              Kategori aktif akan ditampilkan di katalog publik dan formulir pengajuan event.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <FormField id="cat-name" label="Nama Kategori" required error={errors.name?.message}>
              <Input
                id="cat-name"
                placeholder="Contoh: Teknologi & Startup"
                {...register('name')}
              />
            </FormField>

            <FormField
              id="cat-description"
              label="Deskripsi (Opsional)"
              error={errors.description?.message}
            >
              <Textarea
                id="cat-description"
                rows={3}
                placeholder="Penjelasan singkat kategori..."
                {...register('description')}
              />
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
        description={`Kategori "${deleteTarget?.name ?? ''}" akan dihapus. Kategori yang masih digunakan event tidak dapat dihapus.`}
        confirmLabel="Ya, Hapus"
        variant="destructive"
        isLoading={deleteMutation.isPending}
        onConfirm={() => {
          if (!deleteTarget) return;
          deleteMutation.mutate(deleteTarget.id, {
            onSuccess: () => setDeleteTarget(null),
          });
        }}
      />
    </div>
  );
}
