import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2 } from 'lucide-react';
import { useFieldArray, useForm } from 'react-hook-form';
import { z } from 'zod';
import { FormField, ImageUploadField } from '@/components/common/FormFields';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
  Textarea,
} from '@/components/common/ui';
import { resolveStorageUrl } from '@/utils/api';
import { toDateTimeLocalInput } from '@/utils/formatDate';

const ticketTypeSchema = z
  .object({
    id: z.number().nullable().optional(),
    sold: z.number().optional(),
    name: z
      .string()
      .trim()
      .min(2, 'Nama tiket minimal 2 karakter.')
      .max(100, 'Nama tiket maksimal 100 karakter.'),
    description: z.string().trim().max(500).optional().nullable(),
    price: z.coerce
      .number({ invalid_type_error: 'Harga harus berupa angka.' })
      .int('Harga harus bilangan bulat.')
      .min(0, 'Harga tidak boleh negatif.'),
    quota: z.coerce
      .number({ invalid_type_error: 'Kuota harus berupa angka.' })
      .int('Kuota harus bilangan bulat.')
      .min(1, 'Kuota minimal 1 tiket.'),
    sales_starts_at: z.string().optional().nullable(),
    sales_ends_at: z.string().optional().nullable(),
  })
  .refine(
    (data) =>
      !data.sales_starts_at ||
      !data.sales_ends_at ||
      new Date(data.sales_ends_at).getTime() > new Date(data.sales_starts_at).getTime(),
    {
      message: 'Waktu berakhir penjualan harus setelah waktu mulai penjualan.',
      path: ['sales_ends_at'],
    },
  );

const eventFormSchema = z
  .object({
    category_id: z.coerce.number().int().min(1, 'Kategori wajib dipilih.'),
    title: z.string().trim().min(3, 'Judul event minimal 3 karakter.').max(180),
    description: z.string().trim().min(20, 'Deskripsi event minimal 20 karakter.'),
    venue_name: z.string().trim().min(2, 'Nama venue wajib diisi.').max(180),
    address: z.string().trim().min(5, 'Alamat lengkap wajib diisi.').max(500),
    city: z.string().trim().min(2, 'Kota wajib diisi.').max(100),
    starts_at: z.string().min(1, 'Waktu mulai wajib diisi.'),
    ends_at: z.string().min(1, 'Waktu selesai wajib diisi.'),
    organizer_name: z.string().trim().min(2, 'Nama penyelenggara wajib diisi.').max(150),
    organizer_contact: z.string().trim().max(100).optional().nullable(),
    ticket_types: z.array(ticketTypeSchema).min(1, 'Minimal harus memiliki 1 jenis tiket.'),
  })
  .refine((data) => !data.starts_at || new Date(data.starts_at).getTime() > Date.now(), {
    message: 'Waktu mulai harus di masa mendatang.',
    path: ['starts_at'],
  })
  .refine(
    (data) =>
      !data.starts_at ||
      !data.ends_at ||
      new Date(data.ends_at).getTime() > new Date(data.starts_at).getTime(),
    {
      message: 'Waktu selesai harus setelah waktu mulai.',
      path: ['ends_at'],
    },
  )
  .superRefine((data, ctx) => {
    if (!data.starts_at) return;
    const eventStartMs = new Date(data.starts_at).getTime();
    if (Number.isNaN(eventStartMs)) return;

    data.ticket_types.forEach((tt, index) => {
      if (tt.sales_starts_at && new Date(tt.sales_starts_at).getTime() > eventStartMs) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Waktu mulai penjualan tiket tidak boleh melewati waktu mulai event.',
          path: ['ticket_types', index, 'sales_starts_at'],
        });
      }
      if (tt.sales_ends_at && new Date(tt.sales_ends_at).getTime() > eventStartMs) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Masa berlaku penjualan tiket tidak boleh melewati waktu mulai event.',
          path: ['ticket_types', index, 'sales_ends_at'],
        });
      }
    });
  });

export function EventSubmissionForm({
  categories,
  initialEvent,
  submitLabel,
  isSubmitting,
  onSubmit,
  onCancel,
}) {
  const [posterFile, setPosterFile] = useState(null);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      category_id: initialEvent?.category?.id ?? initialEvent?.category_id ?? 0,
      title: initialEvent?.title ?? '',
      description: initialEvent?.description ?? '',
      venue_name: initialEvent?.venue_name ?? '',
      address: initialEvent?.address ?? '',
      city: initialEvent?.city ?? '',
      starts_at: toDateTimeLocalInput(initialEvent?.starts_at),
      ends_at: toDateTimeLocalInput(initialEvent?.ends_at),
      organizer_name: initialEvent?.organizer_name ?? '',
      organizer_contact: initialEvent?.organizer_contact ?? '',
      ticket_types:
        initialEvent?.ticket_types && initialEvent.ticket_types.length > 0
          ? initialEvent.ticket_types.map((t) => ({
              id: t.id ?? null,
              sold: t.sold ?? 0,
              name: t.name,
              description: t.description ?? '',
              price: t.price,
              quota: t.quota,
              sales_starts_at: toDateTimeLocalInput(t.sales_starts_at),
              sales_ends_at: toDateTimeLocalInput(t.sales_ends_at),
            }))
          : [
              {
                id: null,
                sold: 0,
                name: 'Reguler',
                description: '',
                price: 0,
                quota: 50,
                sales_starts_at: '',
                sales_ends_at: '',
              },
            ],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'ticket_types' });

  const handleValidSubmit = (values) => {
    onSubmit({
      ...values,
      poster: posterFile,
      organizer_contact: values.organizer_contact || null,
      ticket_types: values.ticket_types.map((tt) => ({
        ...(tt.id ? { id: tt.id } : {}),
        name: tt.name,
        description: tt.description || null,
        price: Number(tt.price),
        quota: Number(tt.quota),
        sales_starts_at: tt.sales_starts_at || null,
        sales_ends_at: tt.sales_ends_at || null,
      })),
    });
  };

  return (
    <form onSubmit={handleSubmit(handleValidSubmit)} className="space-y-6" noValidate>
      <Card>
        <CardHeader>
          <CardTitle>Informasi Utama Event</CardTitle>
          <CardDescription>
            Lengkapi judul, kategori, deskripsi, dan poster acara komunitas.
          </CardDescription>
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
              <Input
                id="title"
                placeholder="Contoh: Workshop Web Modern & React"
                {...register('title')}
              />
            </FormField>

            <FormField
              id="category_id"
              label="Kategori"
              required
              error={errors.category_id?.message}
            >
              <Select id="category_id" {...register('category_id')}>
                <option value={0}>Pilih Kategori...</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField id="city" label="Kota" required error={errors.city?.message}>
              <Input id="city" placeholder="Contoh: Denpasar" {...register('city')} />
            </FormField>
          </div>

          <FormField
            id="description"
            label="Deskripsi Lengkap Event"
            required
            error={errors.description?.message}
          >
            <Textarea
              id="description"
              rows={5}
              placeholder="Jelaskan agenda, pembicara, manfaat, dan ketentuan peserta..."
              {...register('description')}
            />
          </FormField>

          <ImageUploadField
            id="poster"
            label="Poster Event (Opsional)"
            value={posterFile}
            existingImageUrl={resolveStorageUrl(
              initialEvent?.poster_url ?? initialEvent?.poster_path,
            )}
            disabled={isSubmitting}
            onChange={setPosterFile}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Waktu, Lokasi & Penyelenggara</CardTitle>
          <CardDescription>Pastikan waktu mulai berada di masa mendatang.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="starts_at"
            label="Tanggal & Jam Mulai"
            required
            error={errors.starts_at?.message}
          >
            <Input id="starts_at" type="datetime-local" {...register('starts_at')} />
          </FormField>

          <FormField
            id="ends_at"
            label="Tanggal & Jam Selesai"
            required
            error={errors.ends_at?.message}
          >
            <Input id="ends_at" type="datetime-local" {...register('ends_at')} />
          </FormField>

          <FormField
            id="venue_name"
            label="Nama Tempat / Venue"
            required
            error={errors.venue_name?.message}
            className="sm:col-span-2"
          >
            <Input
              id="venue_name"
              placeholder="Contoh: Auditorium Fakultas Teknik"
              {...register('venue_name')}
            />
          </FormField>

          <FormField
            id="address"
            label="Alamat Lengkap"
            required
            error={errors.address?.message}
            className="sm:col-span-2"
          >
            <Textarea
              id="address"
              rows={2}
              placeholder="Jalan, nomor gedung, kecamatan, kode pos..."
              {...register('address')}
            />
          </FormField>

          <FormField
            id="organizer_name"
            label="Nama Penyelenggara / Komunitas"
            required
            error={errors.organizer_name?.message}
          >
            <Input
              id="organizer_name"
              placeholder="Contoh: Komunitas Developer Bali"
              {...register('organizer_name')}
            />
          </FormField>

          <FormField
            id="organizer_contact"
            label="Kontak Penyelenggara (Opsional)"
            error={errors.organizer_contact?.message}
          >
            <Input
              id="organizer_contact"
              placeholder="WhatsApp / Email / Instagram"
              {...register('organizer_contact')}
            />
          </FormField>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Jenis Tiket</CardTitle>
            <CardDescription>
              Tambahkan minimal satu jenis tiket. Gunakan harga 0 untuk tiket gratis.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              append({
                name: '',
                description: '',
                price: 0,
                quota: 25,
                sales_starts_at: '',
                sales_ends_at: '',
              })
            }
          >
            <Plus className="h-4 w-4" />
            Tambah Tiket
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {fields.map((field, index) => (
            <div
              key={field.id}
              className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Tiket #{index + 1}
                </span>
                {fields.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={(field.sold ?? 0) > 0}
                    onClick={() => remove(index)}
                    className="h-7 text-red-600 hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Hapus
                  </Button>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <FormField
                  id={`ticket_types.${index}.name`}
                  label="Nama Tiket"
                  required
                  error={errors.ticket_types?.[index]?.name?.message}
                >
                  <Input
                    id={`ticket_types.${index}.name`}
                    placeholder="Contoh: Early Bird / VIP"
                    {...register(`ticket_types.${index}.name`)}
                  />
                </FormField>

                <FormField
                  id={`ticket_types.${index}.price`}
                  label="Harga (IDR)"
                  required
                  error={errors.ticket_types?.[index]?.price?.message}
                >
                  <Input
                    id={`ticket_types.${index}.price`}
                    type="number"
                    min={0}
                    step={1000}
                    {...register(`ticket_types.${index}.price`)}
                  />
                </FormField>

                <FormField
                  id={`ticket_types.${index}.quota`}
                  label="Kuota"
                  required
                  error={errors.ticket_types?.[index]?.quota?.message}
                >
                  <Input
                    id={`ticket_types.${index}.quota`}
                    type="number"
                    min={1}
                    {...register(`ticket_types.${index}.quota`)}
                  />
                </FormField>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <FormField
                  id={`ticket_types.${index}.sales_starts_at`}
                  label="Berlaku Mulai (Opsional)"
                  hint="Kosongkan jika langsung dibuka saat terbit."
                  error={errors.ticket_types?.[index]?.sales_starts_at?.message}
                >
                  <Input
                    id={`ticket_types.${index}.sales_starts_at`}
                    type="datetime-local"
                    {...register(`ticket_types.${index}.sales_starts_at`)}
                  />
                </FormField>

                <FormField
                  id={`ticket_types.${index}.sales_ends_at`}
                  label="Berlaku Sampai (Opsional)"
                  hint="Kosongkan jika berlaku sampai event dimulai."
                  error={errors.ticket_types?.[index]?.sales_ends_at?.message}
                >
                  <Input
                    id={`ticket_types.${index}.sales_ends_at`}
                    type="datetime-local"
                    {...register(`ticket_types.${index}.sales_ends_at`)}
                  />
                </FormField>
              </div>

              <FormField
                id={`ticket_types.${index}.description`}
                label="Keterangan Tiket (Opsional)"
                error={errors.ticket_types?.[index]?.description?.message}
              >
                <Input
                  id={`ticket_types.${index}.description`}
                  placeholder="Contoh: Termasuk sertifikat dan snack"
                  {...register(`ticket_types.${index}.description`)}
                />
              </FormField>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="flex items-center justify-end gap-3">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
            Batal
          </Button>
        )}
        <Button type="submit" size="lg" isLoading={isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
