import { ArrowRight, FolderKanban } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { PageHeader } from '@/components/shared/PageHeader';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { usePublicCategories } from '@/features/categories/hooks/useCategories';

export default function CategoriesPage() {
  const categoriesQuery = usePublicCategories();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader
        title="Kategori Event"
        description="Temukan event komunitas berdasarkan kategori dan bidang minat."
      />

      {categoriesQuery.isLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} className="h-36 rounded-xl" />
          ))}
        </div>
      ) : categoriesQuery.isError ? (
        <ErrorState
          message={categoriesQuery.error.message}
          onRetry={() => categoriesQuery.refetch()}
        />
      ) : (categoriesQuery.data ?? []).length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-6 w-6" />}
          title="Belum ada kategori tersedia"
          description="Kategori akan ditampilkan di sini setelah Admin menambahkannya."
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {(categoriesQuery.data ?? []).map((category) => (
            <Link key={category.id} to={`/events?category_id=${category.id}`} className="group">
              <Card className="h-full transition-all group-hover:-translate-y-0.5 group-hover:border-indigo-300 group-hover:shadow-md">
                <CardContent className="flex h-full flex-col justify-between p-6">
                  <div>
                    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                      <FolderKanban className="h-5 w-5" />
                    </div>
                    <h2 className="text-lg font-semibold text-slate-900 group-hover:text-indigo-700">
                      {category.name}
                    </h2>
                    <p className="mt-2 text-sm text-slate-500">
                      {category.description || 'Lihat seluruh event komunitas pada kategori ini.'}
                    </p>
                  </div>
                  <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-700">
                    Lihat Event
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
