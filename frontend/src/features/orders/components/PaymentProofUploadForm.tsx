import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Upload } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { FormField } from '@/components/forms/FormField';
import { ImageUploadField } from '@/components/forms/ImageUploadField';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useUploadPaymentProof } from '@/features/orders/hooks/useOrders';
import {
  paymentProofSchema,
  type PaymentProofFormValues,
} from '@/features/orders/schemas/orderSchema';

interface PaymentProofUploadFormProps {
  orderId: number;
  onSuccess?: () => void;
}

export function PaymentProofUploadForm({ orderId, onSuccess }: PaymentProofUploadFormProps) {
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [uploadPercent, setUploadPercent] = useState<number>(0);

  const uploadMutation = useUploadPaymentProof();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PaymentProofFormValues>({
    resolver: zodResolver(paymentProofSchema),
    defaultValues: { payment_note: '' },
  });

  const onSubmit = (values: PaymentProofFormValues) => {
    if (!proofFile) {
      setFileError('Bukti pembayaran wajib diunggah.');
      return;
    }
    setFileError(null);
    setUploadPercent(0);

    uploadMutation.mutate(
      {
        orderId,
        file: proofFile,
        paymentNote: values.payment_note,
        onUploadProgress: (pct) => setUploadPercent(pct),
      },
      {
        onSuccess: () => {
          setProofFile(null);
          setUploadPercent(0);
          reset();
          onSuccess?.();
        },
        onError: () => {
          setUploadPercent(0);
        },
      },
    );
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <ImageUploadField
        id="payment_proof"
        label="Unggah Bukti Transfer Bank *"
        value={proofFile}
        error={fileError ?? undefined}
        disabled={uploadMutation.isPending}
        onChange={(file) => {
          setProofFile(file);
          if (file) setFileError(null);
        }}
      />

      <FormField
        id="payment_note"
        label="Catatan Pembayaran (Opsional)"
        hint="Contoh: Nama pengirim, bank asal, atau waktu transfer."
        error={errors.payment_note?.message}
      >
        <Textarea
          id="payment_note"
          rows={3}
          placeholder="Transfer dari Bank BCA a.n. Budi Santoso..."
          disabled={uploadMutation.isPending}
          {...register('payment_note')}
        />
      </FormField>

      {uploadMutation.isPending && uploadPercent > 0 && (
        <div className="space-y-1">
          <div className="flex justify-between text-xs text-slate-600">
            <span>Mengunggah bukti pembayaran...</span>
            <span className="font-semibold">{uploadPercent}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full bg-indigo-600 transition-all"
              style={{ width: `${uploadPercent}%` }}
            />
          </div>
        </div>
      )}

      <Button type="submit" className="w-full sm:w-auto" isLoading={uploadMutation.isPending}>
        <Upload className="h-4 w-4" />
        Kirim Bukti Pembayaran
      </Button>
    </form>
  );
}
