import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Upload } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { FormField, ImageUploadField } from '@/components/common/FormFields';
import { Button, Textarea } from '@/components/common/ui';
import { ApiError, orderApi, QUERY_KEYS } from '@/utils/api';

export function PaymentProofUploadForm({ orderId, onSuccess }) {
  const [proofFile, setProofFile] = useState(null);
  const [fileError, setFileError] = useState(null);
  const [uploadPercent, setUploadPercent] = useState(0);
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({ defaultValues: { payment_note: '' } });

  const uploadMutation = useMutation({
    mutationFn: ({ file, paymentNote }) =>
      orderApi.uploadPaymentProof(orderId, file, paymentNote, (pct) => setUploadPercent(pct)),
    onSuccess: (res) => {
      toast.success(res.message || 'Bukti pembayaran berhasil dikirim.');
      queryClient.invalidateQueries({ queryKey: ['orders', 'my'] });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.myOrderDetail(orderId) });
      setProofFile(null);
      setUploadPercent(0);
      reset();
      onSuccess?.();
    },
    onError: (err) => {
      setUploadPercent(0);
      toast.error(err instanceof ApiError ? err.message : 'Gagal mengunggah bukti pembayaran.');
    },
  });

  const onSubmit = (values) => {
    if (!proofFile) {
      setFileError('Bukti pembayaran wajib diunggah.');
      return;
    }
    setFileError(null);
    setUploadPercent(0);
    uploadMutation.mutate({ file: proofFile, paymentNote: values.payment_note });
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
          {...register('payment_note', {
            maxLength: { value: 500, message: 'Catatan maksimal 500 karakter.' },
          })}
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
