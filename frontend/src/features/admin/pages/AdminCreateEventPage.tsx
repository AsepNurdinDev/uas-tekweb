import { useNavigate } from 'react-router-dom';
import { ErrorState } from '@/components/feedback/ErrorState';
import { PageLoader } from '@/components/feedback/LoadingState';
import { Breadcrumbs } from '@/components/shared/Breadcrumbs';
import { PageHeader } from '@/components/shared/PageHeader';
import { useAdminCategories } from '@/features/categories/hooks/useCategories';
import { EventSubmissionForm } from '@/features/events/components/EventSubmissionForm';
import { useCreateAdminEvent } from '@/features/events/hooks/useEvents';

export default function AdminCreateEventPage() {
  const navigate = useNavigate();
  const categoriesQuery = useAdminCategories();
  const createEventMutation = useCreateAdminEvent();

  if (categoriesQuery.isLoading) {
    return <PageLoader label="Menyiapkan formulir event..." />;
  }

  if (categoriesQuery.isError) {
    return (
      <ErrorState
        message="Gagal memuat daftar kategori."
        onRetry={() => categoriesQuery.refetch()}
      />
    );
  }

  return (
    <div>
      <PageHeader
        title="Buat Event Baru (Admin)"
        description="Event yang dibuat Admin akan langsung berstatus Disetujui dan dipublikasikan ke katalog publik."
        breadcrumbs={
          <Breadcrumbs
            items={[
              { label: 'Admin', to: '/admin' },
              { label: 'Kelola Event', to: '/admin/events' },
              { label: 'Buat Event' },
            ]}
          />
        }
      />

      <EventSubmissionForm
        categories={categoriesQuery.data ?? []}
        submitLabel="Buat & Publikasikan Event"
        isSubmitting={createEventMutation.isPending}
        onCancel={() => navigate('/admin/events')}
        onSubmit={(payload) => {
          createEventMutation.mutate(payload, {
            onSuccess: () => navigate('/admin/events'),
          });
        }}
      />
    </div>
  );
}
