import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarCheck, ReceiptText, Shield, Ticket, User as UserIcon } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { FormField } from '@/components/common/FormFields';
import { PageHeader, StatCard } from '@/components/common/PageElements';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from '@/components/common/ui';
import { ApiError, authApi, eventApi, orderApi, QUERY_KEYS, ticketApi } from '@/utils/api';
import { useAuthStore } from '@/utils/auth';

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Nama lengkap minimal 2 karakter.').max(120),
  email: z.string().trim().min(1, 'Email wajib diisi.').email('Format email tidak valid.'),
});

export default function ProfilePage() {
  const { user, setUser } = useAuthStore();
  const queryClient = useQueryClient();

  const myEventsQuery = useQuery({
    queryKey: QUERY_KEYS.myEvents(1),
    queryFn: () => eventApi.getMyEvents(1),
  });
  const myOrdersQuery = useQuery({
    queryKey: QUERY_KEYS.myOrders(1),
    queryFn: () => orderApi.getMyOrders(1),
  });
  const myTicketsQuery = useQuery({
    queryKey: QUERY_KEYS.myTickets(1),
    queryFn: () => ticketApi.getMyTickets(1),
  });

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user?.name ?? '', email: user?.email ?? '' },
  });

  useEffect(() => {
    if (user) {
      reset({ name: user.name, email: user.email });
    }
  }, [user, reset]);

  const updateMutation = useMutation({
    mutationFn: (payload) => authApi.updateProfile(payload),
    onSuccess: (res) => {
      setUser(res.user);
      queryClient.setQueryData(QUERY_KEYS.me, { user: res.user });
      toast.success(res.message || 'Profil berhasil diperbarui.');
    },
    onError: (err) => {
      if (err instanceof ApiError && err.status === 422) {
        Object.entries(err.fieldErrors).forEach(([field, messages]) => {
          if (field === 'name' || field === 'email') setError(field, { message: messages[0] });
        });
      }
      toast.error(err instanceof ApiError ? err.message : 'Gagal memperbarui profil.');
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Halo, ${user?.name ?? 'Anggota'}`}
        description="Ringkasan aktivitas akun serta pengaturan profil Anda."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title="Event Diajukan"
          value={myEventsQuery.data?.meta.total ?? 0}
          icon={<CalendarCheck className="h-5 w-5" />}
          tone="indigo"
        />
        <StatCard
          title="Total Pesanan"
          value={myOrdersQuery.data?.meta.total ?? 0}
          icon={<ReceiptText className="h-5 w-5" />}
          tone="blue"
        />
        <StatCard
          title="Tiket Terbit"
          value={myTicketsQuery.data?.meta.total ?? 0}
          icon={<Ticket className="h-5 w-5" />}
          tone="emerald"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Informasi Pribadi</CardTitle>
            <CardDescription>Perbarui nama dan alamat email akun Anda.</CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleSubmit((values) => updateMutation.mutate(values))}
              className="space-y-4"
              noValidate
            >
              <FormField id="name" label="Nama Lengkap" required error={errors.name?.message}>
                <Input id="name" {...register('name')} />
              </FormField>

              <FormField id="email" label="Alamat Email" required error={errors.email?.message}>
                <Input id="email" type="email" {...register('email')} />
              </FormField>

              <Button type="submit" disabled={!isDirty} isLoading={updateMutation.isPending}>
                Simpan Perubahan
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Status Akun</CardTitle>
            <CardDescription>Hak akses dan keaktifan akun Anda.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3">
              <span className="flex items-center gap-2 text-slate-600">
                <Shield className="h-4 w-4 text-indigo-700" />
                Role
              </span>
              <Badge>{user?.role === 'admin' ? 'Administrator' : 'Anggota Komunitas'}</Badge>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3">
              <span className="flex items-center gap-2 text-slate-600">
                <UserIcon className="h-4 w-4 text-emerald-600" />
                Status
              </span>
              <Badge variant={user?.is_active === false ? 'danger' : 'success'}>
                {user?.is_active === false ? 'Nonaktif' : 'Aktif'}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
