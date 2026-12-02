import { useNavigate } from 'react-router-dom';
import { ErrorState } from '@/components/feedback/ErrorState';
import { PageLoader } from '@/components/feedback/LoadingState';
import { Breadcrumbs } from '@/components/shared/Breadcrumbs';
import { PageHeader } from '@/components/shared/PageHeader';
import { usePublicCategories } from '@/features/categories/hooks/useCategories';
import { EventSubmissionForm } from '@/features/events/components/EventSubmissionForm';
import { useCreateMyEvent } from '@/features/events/hooks/useEvents';

export default function CreateEventPage() {
  const navigate = useNavigate();
  const categoriesQuery = usePublicCategories();
  const createEventMutation = useCreateMyEvent();

  if (categoriesQuery.isLoading) {
    return <PageLoader label="Menyiapkan formulir event..." />;
  }

  if (categoriesQuery.isError) {
    return (
      <ErrorState
        message="Gagal memuat daftar kategori untuk formulir event."
        onRetry={() => categoriesQuery.refetch()}
      />
    );
  }

  return (
    <div>
      <PageHeader
        title="Ajukan Event Komunitas"
        description="Event yang Anda ajukan akan berstatus Menunggu Persetujuan hingga diverifikasi Admin."
        breadcrumbs={
          <Breadcrumbs
            items={[
              { label: 'Dashboard', to: '/dashboard' },
              { label: 'Pengajuan Event', to: '/dashboard/events' },
              { label: 'Ajukan Baru' },
            ]}
          />
        }
      />

      <EventSubmissionForm
        categories={categoriesQuery.data ?? []}
        submitLabel="Kirim Pengajuan Event"
        isSubmitting={createEventMutation.isPending}
        onCancel={() => navigate('/dashboard/events')}
        onSubmit={(payload) => {
          createEventMutation.mutate(payload, {
            onSuccess: () => navigate('/dashboard/events'),
          });
        }}
      />
    </div>
  );
}
