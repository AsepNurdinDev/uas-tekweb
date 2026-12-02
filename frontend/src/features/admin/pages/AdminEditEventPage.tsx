import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { ErrorState } from '@/components/feedback/ErrorState';
import { PageLoader } from '@/components/feedback/LoadingState';
import { FormField } from '@/components/forms/FormField';
import { ImageUploadField } from '@/components/forms/ImageUploadField';
import { Breadcrumbs } from '@/components/shared/Breadcrumbs';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { useAdminCategories } from '@/features/categories/hooks/useCategories';
import {
  useAddTicketType,
  useAdminEventDetail,
  useDeleteTicketType,
  useUpdateAdminEvent,
  useUpdateTicketType,
} from '@/features/events/hooks/useEvents';
import {
  adminEventEditSchema,
  ticketTypeSchema,
  type AdminEventEditValues,
  type TicketTypeFormValues,
} from '@/features/events/schemas/eventSchema';
import { formatCurrency, resolveStorageUrl, toDateTimeLocalInput } from '@/lib/utils';
import type { TicketType } from '@/types/api';

export default function AdminEditEventPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();

  const eventQuery = useAdminEventDetail(id);
  const categoriesQuery = useAdminCategories();
  const updateEventMutation = useUpdateAdminEvent();
  const addTicketTypeMutation = useAddTicketType();
  const updateTicketTypeMutation = useUpdateTicketType(id);
  const deleteTicketTypeMutation = useDeleteTicketType(id);

  const [posterFile, setPosterFile] = useState<File | null>(null);
  const [ticketDialogOpen, setTicketDialogOpen] = useState(false);
  const [editingTicket, setEditingTicket] = useState<TicketType | null>(null);
  const [deleteTicketTarget, setDeleteTicketTarget] = useState<TicketType | null>(null);

  const event = eventQuery.data;

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AdminEventEditValues>({
    resolver: zodResolver(adminEventEditSchema),
    defaultValues: {
      category_id: 0,
      title: '',
      description: '',
      venue_name: '',
      address: '',
      city: '',
      starts_at: '',
      ends_at: '',
      organizer_name: '',
      organizer_contact: '',
      status: 'approved',
      is_published: true,
    },
  });

  useEffect(() => {
    if (event) {
      const validStatus =
        event.status === 'cancelled' || event.status === 'completed' ? event.status : 'approved';
      reset({
        category_id: event.category?.id ?? event.category_id ?? 0,
        title: event.title,
        description: event.description,
        venue_name: event.venue_name,
        address: event.address,
        city: event.city,
        starts_at: toDateTimeLocalInput(event.starts_at),
        ends_at: toDateTimeLocalInput(event.ends_at),
        organizer_name: event.organizer_name,
        organizer_contact: event.organizer_contact ?? '',
        status: validStatus,
        is_published: event.status === 'pending' ? true : (event.is_published ?? true),
      });
    }
  }, [event, reset]);

  const ticketForm = useForm<TicketTypeFormValues>({
    resolver: zodResolver(ticketTypeSchema),
    defaultValues: { name: '', description: '', price: 0, quota: 50 },
  });

  const openAddTicket = () => {
    setEditingTicket(null);
    ticketForm.reset({ name: '', description: '', price: 0, quota: 50 });
    setTicketDialogOpen(true);
  };

  const openEditTicket = (tt: TicketType) => {
    setEditingTicket(tt);
    ticketForm.reset({
      name: tt.name,
      description: tt.description ?? '',
      price: tt.price,
      quota: tt.quota,
    });
    setTicketDialogOpen(true);
  };

  const handleSaveTicket = (values: TicketTypeFormValues) => {
    if (!event) return;
    const payload = {
      name: values.name,
      description: values.description || null,
      price: Number(values.price),
      quota: Number(values.quota),
    };

    if (editingTicket) {
      updateTicketTypeMutation.mutate(
        { ticketTypeId: editingTicket.id, payload },
        { onSuccess: () => setTicketDialogOpen(false) },
      );
    } else {
      addTicketTypeMutation.mutate(
        { eventId: event.id, payload },
        { onSuccess: () => setTicketDialogOpen(false) },
      );
    }
  };

  if (eventQuery.isLoading || categoriesQuery.isLoading) {
    return <PageLoader label="Memuat data event..." />;
  }

  if (eventQuery.isError || !event) {
    return (
      <ErrorState
        title="Event tidak ditemukan"
        message={eventQuery.error?.message || 'Gagal memuat detail event.'}
        onRetry={() => eventQuery.refetch()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Edit Event: ${event.title}`}
        description="Perbarui detail event, status publikasi, serta kelola jenis dan kuota tiket."
        breadcrumbs={
          <Breadcrumbs
            items={[
              { label: 'Admin', to: '/admin' },
              { label: 'Kelola Event', to: '/admin/events' },
              { label: 'Edit Event' },
            ]}
          />
        }
      />

      <form
        onSubmit={handleSubmit((values) => {
          updateEventMutation.mutate(
            {
              id: event.id,
              payload: {
                ...values,
                poster: posterFile,
                organizer_contact: values.organizer_contact || null,
              },
            },
            {
              onSuccess: () => navigate('/admin/events'),
            },
          );
        })}
        className="space-y-6"
        noValidate
      >
        <Card>
          <CardHeader>
            <CardTitle>Detail & Publikasi Event</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="title"
                label="Judul Event"
                required
                error={errors.title?.message}
                className="sm:col-span-2"
              >
                <Input id="title" {...register('title')} />
              </FormField>

              <FormField
                id="category_id"
                label="Kategori"
                required
                error={errors.category_id?.message}
              >
                <Select id="category_id" {...register('category_id')}>
                  {(categoriesQuery.data ?? []).map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField id="status" label="Status Event" required error={errors.status?.message}>
                <Select id="status" {...register('status')}>
                  <option value="approved">Disetujui (Aktif / Tayang)</option>
                  <option value="completed">Selesai (Acara Sudah Berakhir)</option>
                  <option value="cancelled">Dibatalkan</option>
                </Select>
              </FormField>

              <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 sm:col-span-2">
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    Publikasikan di Katalog Publik
                  </p>
                  <p className="text-xs text-slate-500">
                    Event yang tidak dipublikasikan tidak akan muncul di halaman pengunjung.
                  </p>
                </div>
                <Controller
                  control={control}
                  name="is_published"
                  render={({ field }) => (
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  )}
                />
              </div>

              <FormField
                id="starts_at"
                label="Waktu Mulai"
                required
                error={errors.starts_at?.message}
              >
                <Input id="starts_at" type="datetime-local" {...register('starts_at')} />
              </FormField>

              <FormField
                id="ends_at"
                label="Waktu Selesai"
                required
                error={errors.ends_at?.message}
              >
                <Input id="ends_at" type="datetime-local" {...register('ends_at')} />
              </FormField>

              <FormField
                id="venue_name"
                label="Nama Venue"
                required
                error={errors.venue_name?.message}
              >
                <Input id="venue_name" {...register('venue_name')} />
              </FormField>

              <FormField id="city" label="Kota" required error={errors.city?.message}>
                <Input id="city" {...register('city')} />
              </FormField>

              <FormField
                id="address"
                label="Alamat Lengkap"
                required
                error={errors.address?.message}
                className="sm:col-span-2"
              >
                <Textarea id="address" rows={2} {...register('address')} />
              </FormField>

              <FormField
                id="organizer_name"
                label="Penyelenggara"
                required
                error={errors.organizer_name?.message}
              >
                <Input id="organizer_name" {...register('organizer_name')} />
              </FormField>

              <FormField
                id="organizer_contact"
                label="Kontak Penyelenggara"
                error={errors.organizer_contact?.message}
              >
                <Input id="organizer_contact" {...register('organizer_contact')} />
              </FormField>
            </div>

            <FormField
              id="description"
              label="Deskripsi"
              required
              error={errors.description?.message}
            >
              <Textarea id="description" rows={5} {...register('description')} />
            </FormField>

            <ImageUploadField
              id="poster"
              label="Poster Event"
              value={posterFile}
              existingImageUrl={resolveStorageUrl(event.poster_url ?? event.poster_path)}
              onChange={setPosterFile}
            />

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => navigate('/admin/events')}>
                Batal
              </Button>
              <Button type="submit" isLoading={updateEventMutation.isPending}>
                Simpan Perubahan Event
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>

      {/* Ticket Types Management */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Manajemen Jenis Tiket</CardTitle>
            <CardDescription>
              Tambah, ubah kuota/harga, atau hapus jenis tiket yang belum memiliki pesanan.
            </CardDescription>
          </div>
          <Button type="button" size="sm" onClick={openAddTicket}>
            <Plus className="h-4 w-4" />
            Tambah Jenis Tiket
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {(event.ticket_types ?? []).map((tt) => (
            <div
              key={tt.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center"
            >
              <div>
                <p className="font-semibold text-slate-900">{tt.name}</p>
                {tt.description && <p className="text-xs text-slate-500">{tt.description}</p>}
                <p className="mt-1 text-xs text-slate-600">
                  Harga: <strong>{formatCurrency(tt.price)}</strong> • Kuota:{' '}
                  <strong>{tt.quota}</strong> • Terjual: <strong>{tt.sold}</strong> • Sisa:{' '}
                  <strong>{tt.available}</strong>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => openEditTicket(tt)}>
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={tt.sold > 0}
                  title={
                    tt.sold > 0 ? 'Tiket sudah terjual tidak dapat dihapus' : 'Hapus jenis tiket'
                  }
                  onClick={() => setDeleteTicketTarget(tt)}
                  className="text-red-600 hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Hapus
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Ticket Type Add/Edit Dialog */}
      <Dialog open={ticketDialogOpen} onOpenChange={setTicketDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingTicket ? 'Edit Jenis Tiket' : 'Tambah Jenis Tiket'}</DialogTitle>
            <DialogDescription>
              Kuota tidak boleh lebih kecil dari jumlah tiket yang sudah dipesan.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={ticketForm.handleSubmit(handleSaveTicket)} className="space-y-4">
            <FormField
              id="tt-name"
              label="Nama Tiket"
              required
              error={ticketForm.formState.errors.name?.message}
            >
              <Input id="tt-name" {...ticketForm.register('name')} />
            </FormField>
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField
                id="tt-price"
                label="Harga (IDR)"
                required
                error={ticketForm.formState.errors.price?.message}
              >
                <Input id="tt-price" type="number" min={0} {...ticketForm.register('price')} />
              </FormField>
              <FormField
                id="tt-quota"
                label="Kuota"
                required
                error={ticketForm.formState.errors.quota?.message}
              >
                <Input
                  id="tt-quota"
                  type="number"
                  min={editingTicket ? Math.max(1, editingTicket.sold) : 1}
                  {...ticketForm.register('quota')}
                />
              </FormField>
            </div>
            <FormField
              id="tt-desc"
              label="Deskripsi (Opsional)"
              error={ticketForm.formState.errors.description?.message}
            >
              <Input id="tt-desc" {...ticketForm.register('description')} />
            </FormField>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setTicketDialogOpen(false)}>
                Batal
              </Button>
              <Button
                type="submit"
                isLoading={addTicketTypeMutation.isPending || updateTicketTypeMutation.isPending}
              >
                Simpan Tiket
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTicketTarget)}
        onOpenChange={(open) => !open && setDeleteTicketTarget(null)}
        title="Hapus Jenis Tiket?"
        description={`Jenis tiket "${deleteTicketTarget?.name ?? ''}" akan dihapus dari event ini.`}
        confirmLabel="Hapus"
        variant="destructive"
        isLoading={deleteTicketTypeMutation.isPending}
        onConfirm={() => {
          if (!deleteTicketTarget) return;
          deleteTicketTypeMutation.mutate(deleteTicketTarget.id, {
            onSuccess: () => setDeleteTicketTarget(null),
          });
        }}
      />
    </div>
  );
}
