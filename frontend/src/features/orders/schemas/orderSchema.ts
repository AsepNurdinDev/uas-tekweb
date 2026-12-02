import { z } from 'zod';

export const paymentProofSchema = z.object({
  payment_note: z.string().trim().max(500, 'Catatan pembayaran maksimal 500 karakter.').optional(),
});

export const rejectPaymentSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(5, 'Alasan penolakan minimal 5 karakter.')
    .max(1000, 'Alasan penolakan maksimal 1000 karakter.'),
});

export type PaymentProofFormValues = z.infer<typeof paymentProofSchema>;
export type RejectPaymentFormValues = z.infer<typeof rejectPaymentSchema>;
