import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { ErrorState, PageLoader } from '@/components/common/Feedback';
import { FormField, ImageUploadField } from '@/components/common/FormFields';
import { Breadcrumbs, ConfirmDialog, PageHeader } from '@/components/common/PageElements';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Select,
  Switch,
  Textarea,
} from '@/components/common/ui';
import { ApiError, categoryApi, eventApi, QUERY_KEYS, resolveStorageUrl } from '@/utils/api';
import { formatCurrency, toDateTimeLocalInput } from '@/utils/formatDate';

const adminEventEditSchema = z
  .object({
    category_id: z.coerce.number().int().min(1, 'Kategori wajib dipilih.'),
    title: z.string().trim().min(3, 'Judul minimal 3 karakter.').max(180),
    description: z.string().trim().min(20, 'Deskripsi minimal 20 karakter.'),
    venue_name: z.string().trim().min(2, 'Venue wajib diisi.').max(180),
    address: z.string().trim().min(5, 'Alamat wajib diisi.').max(500),
    city: z.string().trim().min(2, 'Kota wajib diisi.').max(100),
    starts_at: z.string().min(1, 'Waktu mulai wajib diisi.'),
    ends_at: z.string().min(1, 'Waktu selesai wajib diisi.'),
    organizer_name: z.string().trim().min(2, 'Penyelenggara wajib diisi.').max(150),
    organizer_contact: z.string().trim().max(100).optional().nullable(),
    status: z.enum(['approved', 'cancelled', 'completed']),
    is_published: z.boolean(),
  })
  .refine((data) => new Date(data.ends_at).getTime() > new Date(data.starts_at).getTime(), {
    message: 'Waktu selesai harus setelah waktu mulai.',
    path: ['ends_at'],
  });

const ticketSchema = z.object({
  name: z.string().trim().min(2, 'Nama tiket minimal 2 karakter.').max(100),
  description: z.string().trim().max(500).optional().nullable(),
  price: z.coerce.number().int().min(0),
  quota: z.coerce.number().int().min(1),
});

export default function EditEventPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [posterFile, setPosterFile] = useState(null);
  const [ticketDialogOpen, setTicketDialogOpen] = useState(false);
  const [editingTicket, setEditingTicket] = useState(null);
  const [deleteTicketTarget, setDeleteTicketTarget] = useState(null);

  const eventQuery = useQuery({
    queryKey: QUERY_KEYS.adminEventDetail(id),
    queryFn: () => eventApi.getAdminEventById(id),
    enabled: Boolean(id),
  });

  const categoriesQuery = useQuery({
    queryKey: QUERY_KEYS.adminCategories,
    queryFn: () => categoryApi.getAdminCategories(),
  });

  const updateEventMutation = useMutation({
    mutationFn: (payload) => eventApi.updateAdminEvent(id, payload),
    onSuccess: (res) => {
      toast.success(res.message || 'Event diperbarui.');
      queryClient.invalidateQueries({ queryKey: ['admin', 'events'] });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminEventDetail(id) });
      queryClient.invalidateQueries({ queryKey: ['events', 'public'] });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminDashboard });
      navigate('/admin/events');
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Gagal memperbarui event.');
    },
  });

  const addTicketMutation = useMutation({
    mutationFn: (payload) => eventApi.addTicketType(Number(id), payload),
    onSuccess: (res) => {
      toast.success(res.message || 'Jenis tiket ditambahkan.');
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminEventDetail(id) });
      setTicketDialogOpen(false);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Gagal menambah tiket.'),
  });

  const updateTicketMutation = useMutation({
    mutationFn: ({ ticketTypeId, payload }) => eventApi.updateTicketType(ticketTypeId, payload),
    onSuccess: (res) => {
      toast.success(res.message || 'Jenis tiket diperbarui.');
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminEventDetail(id) });
      setTicketDialogOpen(false);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Gagal memperbarui tiket.'),
  });

  const deleteTicketMutation = useMutation({
    mutationFn: (ticketTypeId) => eventApi.deleteTicketType(ticketTypeId),
    onSuccess: (res) => {
      toast.success(res.message || 'Jenis tiket dihapus.');
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminEventDetail(id) });
      setDeleteTicketTarget(null);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Gagal menghapus tiket.'),
  });

  const event = eventQuery.data;

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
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

  const ticketForm = useForm({
    resolver: zodResolver(ticketSchema),
    defaultValues: { name: '', description: '', price: 0, quota: 50 },
  });

  const openAddTicket = () => {
    setEditingTicket(null);
    ticketForm.reset({ name: '', description: '', price: 0, quota: 50 });
    setTicketDialogOpen(true);
  };

  const openEditTicket = (tt) => {
    setEditingTicket(tt);
    ticketForm.reset({
      name: tt.name,
      description: tt.description ?? '',
      price: tt.price,
      quota: tt.quota,
    });
    setTicketDialogOpen(true);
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
        onSubmit={handleSubmit((values) =>
          updateEventMutation.mutate({
            ...values,
            poster: posterFile,
            organizer_contact: values.organizer_contact || null,
          }),
        )}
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
                    Publikasikan di Situs Publik
                  </p>
                  <p className="text-xs text-slate-500">
                    Aktifkan agar event muncul pada beranda dan katalog publik.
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

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Manajemen Jenis Tiket</CardTitle>
            <CardDescription>
              Tambah, ubah kuota/harga, atau hapus jenis tiket yang belum terjual.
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

      <Dialog open={ticketDialogOpen} onOpenChange={setTicketDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingTicket ? 'Edit Jenis Tiket' : 'Tambah Jenis Tiket'}</DialogTitle>
            <DialogDescription>
              Kuota tidak boleh lebih kecil dari jumlah tiket yang sudah terjual.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={ticketForm.handleSubmit((values) => {
              const payload = {
                name: values.name,
                description: values.description || null,
                price: Number(values.price),
                quota: Number(values.quota),
              };
              if (editingTicket) {
                updateTicketMutation.mutate({ ticketTypeId: editingTicket.id, payload });
              } else {
                addTicketMutation.mutate(payload);
              }
            })}
            className="space-y-4"
          >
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
            <FormField id="tt-desc" label="Deskripsi (Opsional)">
              <Input id="tt-desc" {...ticketForm.register('description')} />
            </FormField>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setTicketDialogOpen(false)}>
                Batal
              </Button>
              <Button
                type="submit"
                isLoading={addTicketMutation.isPending || updateTicketMutation.isPending}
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
        description={`Jenis tiket "${deleteTicketTarget?.name ?? ''}" akan dihapus.`}
        confirmLabel="Hapus"
        variant="destructive"
        isLoading={deleteTicketMutation.isPending}
        onConfirm={() => deleteTicketTarget && deleteTicketMutation.mutate(deleteTicketTarget.id)}
      />
    </div>
  );
}
