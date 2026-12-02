import { z } from 'zod';

export const ticketTypeSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Nama tiket minimal 2 karakter.')
    .max(100, 'Nama tiket maksimal 100 karakter.'),
  description: z.string().trim().max(500, 'Deskripsi maksimal 500 karakter.').optional().nullable(),
  price: z.coerce
    .number({ invalid_type_error: 'Harga tiket harus berupa angka.' })
    .int('Harga harus bilangan bulat.')
    .min(0, 'Harga tidak boleh negatif.'),
  quota: z.coerce
    .number({ invalid_type_error: 'Kuota tiket harus berupa angka.' })
    .int('Kuota harus bilangan bulat.')
    .min(1, 'Kuota minimal 1 tiket.'),
});

export const eventFormSchema = z
  .object({
    category_id: z.coerce
      .number({ invalid_type_error: 'Pilih kategori event.' })
      .int()
      .min(1, 'Kategori wajib dipilih.'),
    title: z
      .string()
      .trim()
      .min(3, 'Judul event minimal 3 karakter.')
      .max(180, 'Judul event maksimal 180 karakter.'),
    description: z.string().trim().min(20, 'Deskripsi event minimal 20 karakter.'),
    venue_name: z
      .string()
      .trim()
      .min(2, 'Nama venue wajib diisi.')
      .max(180, 'Nama venue maksimal 180 karakter.'),
    address: z
      .string()
      .trim()
      .min(5, 'Alamat lengkap wajib diisi.')
      .max(500, 'Alamat maksimal 500 karakter.'),
    city: z
      .string()
      .trim()
      .min(2, 'Kota wajib diisi.')
      .max(100, 'Nama kota maksimal 100 karakter.'),
    starts_at: z.string().min(1, 'Waktu mulai wajib diisi.'),
    ends_at: z.string().min(1, 'Waktu selesai wajib diisi.'),
    organizer_name: z
      .string()
      .trim()
      .min(2, 'Nama penyelenggara wajib diisi.')
      .max(150, 'Nama penyelenggara maksimal 150 karakter.'),
    organizer_contact: z
      .string()
      .trim()
      .max(100, 'Kontak penyelenggara maksimal 100 karakter.')
      .optional()
      .nullable(),
    ticket_types: z.array(ticketTypeSchema).min(1, 'Minimal harus memiliki 1 jenis tiket.'),
  })
  .refine(
    (data) => {
      if (!data.starts_at) return true;
      return new Date(data.starts_at).getTime() > Date.now();
    },
    {
      message: 'Waktu mulai harus di masa mendatang.',
      path: ['starts_at'],
    },
  )
  .refine(
    (data) => {
      if (!data.starts_at || !data.ends_at) return true;
      return new Date(data.ends_at).getTime() > new Date(data.starts_at).getTime();
    },
    {
      message: 'Waktu selesai harus setelah waktu mulai.',
      path: ['ends_at'],
    },
  );

export const adminEventEditSchema = z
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

export const rejectReasonSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(5, 'Alasan penolakan minimal 5 karakter.')
    .max(1000, 'Alasan penolakan maksimal 1000 karakter.'),
});

export type EventFormValues = z.infer<typeof eventFormSchema>;
export type AdminEventEditValues = z.infer<typeof adminEventEditSchema>;
export type TicketTypeFormValues = z.infer<typeof ticketTypeSchema>;
export type RejectReasonFormValues = z.infer<typeof rejectReasonSchema>;
