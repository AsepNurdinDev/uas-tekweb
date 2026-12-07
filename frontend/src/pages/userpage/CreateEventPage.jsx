import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ErrorState, PageLoader } from '@/components/common/Feedback';
import { Breadcrumbs, PageHeader } from '@/components/common/PageElements';
import { Button } from '@/components/common/ui';
import { EventSubmissionForm } from '@/components/event/EventSubmissionForm';
import { ApiError, categoryApi, eventApi, QUERY_KEYS } from '@/utils/api';

export default function CreateEventPage() {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const categoriesQuery = useQuery({
    queryKey: QUERY_KEYS.categories,
    queryFn: () => categoryApi.getPublicCategories(),
    staleTime: 10 * 60 * 1000,
  });

  const eventQuery = useQuery({
    queryKey: QUERY_KEYS.myEventDetail(id ?? ''),
    queryFn: () => eventApi.getMyEventById(id),
    enabled: isEditMode,
  });

  const createMutation = useMutation({
    mutationFn: (payload) => eventApi.createMyEvent(payload),
    onSuccess: (res) => {
      toast.success(res.message || 'Pengajuan event berhasil dikirim.');
      queryClient.invalidateQueries({ queryKey: ['events', 'my'] });
      navigate('/user/my-events');
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Gagal mengirim pengajuan event.');
    },
  });

  const updateMutation = useMutation({
    mutationFn: (payload) => eventApi.updateMyEvent(id, payload),
    onSuccess: (res) => {
      toast.success(res.message || 'Perubahan event dikirim dan menunggu persetujuan Admin.');
      queryClient.invalidateQueries({ queryKey: ['events', 'my'] });
      queryClient.invalidateQueries({ queryKey: ['events', 'public'] });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.myEventDetail(id) });
      navigate('/user/my-events');
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Gagal memperbarui pengajuan event.');
    },
  });

  if (categoriesQuery.isLoading || (isEditMode && eventQuery.isLoading)) {
    return <PageLoader label="Menyiapkan formulir event..." />;
  }

  if (categoriesQuery.isError || (isEditMode && (eventQuery.isError || !eventQuery.data))) {
    return (
      <ErrorState
        message="Gagal memuat data formulir event."
        onRetry={() => {
          categoriesQuery.refetch();
          if (isEditMode) eventQuery.refetch();
        }}
      />
    );
  }

  const existing = isEditMode ? eventQuery.data : null;
  const canEdit =
    !existing ||
    existing.status === 'pending' ||
    existing.status === 'rejected' ||
    existing.status === 'approved';

  return (
    <div>
      <PageHeader
        title={
          existing
            ? existing.status === 'rejected'
              ? 'Perbaiki & Ajukan Ulang Event'
              : 'Edit Pengajuan Event'
            : 'Buat Event Komunitas'
        }
        description="Event yang Anda ajukan akan berstatus Menunggu Persetujuan hingga disetujui Admin."
        breadcrumbs={
          <Breadcrumbs
            items={[
              { label: 'Beranda', to: '/' },
              { label: 'Event Saya', to: '/user/my-events' },
              { label: existing ? 'Edit Event' : 'Buat Event' },
            ]}
          />
        }
      />

      {!canEdit ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-amber-900">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <h2 className="font-semibold">Event Tidak Dapat Diedit</h2>
              <p className="mt-1 text-sm">
                Event yang sudah berstatus <strong>{existing.status}</strong> tidak dapat diubah
                sendiri. Hubungi Admin jika diperlukan perubahan data.
              </p>
              <Button variant="outline" size="sm" asChild className="mt-4">
                <Link to="/user/my-events">Kembali ke Event Saya</Link>
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <>
          {existing?.status === 'rejected' && existing.admin_note && (
            <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              <p className="font-semibold">Catatan Penolakan Admin:</p>
              <p className="mt-1">{existing.admin_note}</p>
            </div>
          )}

          {existing?.status === 'approved' && (
            <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <p className="font-semibold">Perhatian Sebelum Mengedit Event Terpublikasi</p>
              <p className="mt-1">
                Setelah perubahan disimpan, event ini akan berstatus{' '}
                <strong>Menunggu Persetujuan</strong> dan ditarik sementara dari katalog publik
                hingga disetujui kembali oleh Admin.
              </p>
            </div>
          )}

          <EventSubmissionForm
            categories={categoriesQuery.data ?? []}
            initialEvent={existing ?? undefined}
            submitLabel={
              existing
                ? existing.status === 'rejected'
                  ? 'Ajukan Ulang Event'
                  : 'Simpan Perubahan'
                : 'Kirim Pengajuan Event'
            }
            isSubmitting={createMutation.isPending || updateMutation.isPending}
            onCancel={() => navigate('/user/my-events')}
            onSubmit={(payload) => {
              if (existing) updateMutation.mutate(payload);
              else createMutation.mutate(payload);
            }}
          />
        </>
      )}
    </div>
  );
}
