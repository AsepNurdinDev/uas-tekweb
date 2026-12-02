import { AlertTriangle } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ErrorState } from '@/components/feedback/ErrorState';
import { PageLoader } from '@/components/feedback/LoadingState';
import { Breadcrumbs } from '@/components/shared/Breadcrumbs';
import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { usePublicCategories } from '@/features/categories/hooks/useCategories';
import { EventSubmissionForm } from '@/features/events/components/EventSubmissionForm';
import { useMyEventDetail, useUpdateMyEvent } from '@/features/events/hooks/useEvents';

export default function EditMyEventPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const eventQuery = useMyEventDetail(id);
  const categoriesQuery = usePublicCategories();
  const updateMutation = useUpdateMyEvent();

  if (eventQuery.isLoading || categoriesQuery.isLoading) {
    return <PageLoader label="Memuat data pengajuan event..." />;
  }

  if (eventQuery.isError || !eventQuery.data) {
    return (
      <ErrorState
        title="Pengajuan event tidak ditemukan"
        message={eventQuery.error?.message || 'Data event tidak tersedia.'}
        onRetry={() => eventQuery.refetch()}
      />
    );
  }

  const event = eventQuery.data;
  const canEdit = event.status === 'pending' || event.status === 'rejected';

  return (
    <div>
      <PageHeader
        title={
          event.status === 'rejected' ? 'Perbaiki & Ajukan Ulang Event' : 'Edit Pengajuan Event'
        }
        description="Perubahan pada pengajuan akan dikirim ulang untuk ditinjau oleh Admin."
        breadcrumbs={
          <Breadcrumbs
            items={[
              { label: 'Dashboard', to: '/dashboard' },
              { label: 'Pengajuan Event', to: '/dashboard/events' },
              { label: event.title },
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
                Event yang sudah berstatus <strong>{event.status}</strong> tidak dapat diubah oleh
                pengaju. Hubungi Admin jika diperlukan perubahan data.
              </p>
              <Button variant="outline" size="sm" asChild className="mt-4">
                <Link to="/dashboard/events">Kembali ke Pengajuan Saya</Link>
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <>
          {event.status === 'rejected' && event.admin_note && (
            <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              <p className="font-semibold">Catatan Penolakan Admin:</p>
              <p className="mt-1">{event.admin_note}</p>
            </div>
          )}

          <EventSubmissionForm
            categories={categoriesQuery.data ?? []}
            initialEvent={event}
            submitLabel={event.status === 'rejected' ? 'Ajukan Ulang Event' : 'Simpan Perubahan'}
            isSubmitting={updateMutation.isPending}
            onCancel={() => navigate('/dashboard/events')}
            onSubmit={(payload) => {
              updateMutation.mutate(
                { id: event.id, payload },
                { onSuccess: () => navigate('/dashboard/events') },
              );
            }}
          />
        </>
      )}
    </div>
  );
}
