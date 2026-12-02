import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ErrorState, PageLoader } from '@/components/common/Feedback';
import { Breadcrumbs, PageHeader } from '@/components/common/PageElements';
import { EventSubmissionForm } from '@/components/event/EventSubmissionForm';
import { ApiError, categoryApi, eventApi, QUERY_KEYS } from '@/utils/api';

export default function CreateEventPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const categoriesQuery = useQuery({
    queryKey: QUERY_KEYS.adminCategories,
    queryFn: () => categoryApi.getAdminCategories(),
    staleTime: 2 * 60 * 1000,
  });

  const createMutation = useMutation({
    mutationFn: (payload) => eventApi.createAdminEvent(payload),
    onSuccess: (res) => {
      toast.success(res.message || 'Event berhasil dibuat dan dipublikasikan.');
      queryClient.invalidateQueries({ queryKey: ['admin', 'events'] });
      queryClient.invalidateQueries({ queryKey: ['events', 'public'] });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminDashboard });
      navigate('/admin/events');
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Gagal membuat event.');
    },
  });

  if (categoriesQuery.isLoading) return <PageLoader label="Menyiapkan formulir event..." />;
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
        title="Tambah Event Baru (Admin)"
        description="Event yang dibuat Admin akan langsung berstatus Disetujui dan tampil di situs publik."
        breadcrumbs={
          <Breadcrumbs
            items={[
              { label: 'Admin', to: '/admin' },
              { label: 'Kelola Event', to: '/admin/events' },
              { label: 'Tambah Event' },
            ]}
          />
        }
      />

      <EventSubmissionForm
        categories={categoriesQuery.data ?? []}
        submitLabel="Buat & Publikasikan Event"
        isSubmitting={createMutation.isPending}
        onCancel={() => navigate('/admin/events')}
        onSubmit={(payload) => createMutation.mutate(payload)}
      />
    </div>
  );
}
