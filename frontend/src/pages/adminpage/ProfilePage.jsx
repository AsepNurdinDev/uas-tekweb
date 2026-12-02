import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ShieldCheck } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { FormField } from '@/components/common/FormFields';
import { PageHeader } from '@/components/common/PageElements';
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
import { ApiError, authApi, QUERY_KEYS } from '@/utils/api';
import { useAuthStore } from '@/utils/auth';

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Nama lengkap minimal 2 karakter.').max(120),
  email: z.string().trim().min(1, 'Email wajib diisi.').email('Format email tidak valid.'),
});

export default function ProfilePage() {
  const { user, setUser } = useAuthStore();
  const queryClient = useQueryClient();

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
    if (user) reset({ name: user.name, email: user.email });
  }, [user, reset]);

  const updateMutation = useMutation({
    mutationFn: (payload) => authApi.updateProfile(payload),
    onSuccess: (res) => {
      setUser(res.user);
      queryClient.setQueryData(QUERY_KEYS.me, { user: res.user });
      toast.success(res.message || 'Profil Admin berhasil diperbarui.');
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
        title="Profil Admin"
        description="Kelola informasi akun administrator Anda."
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Informasi Administrator</CardTitle>
            <CardDescription>Perbarui nama tampilan dan alamat email akun admin.</CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleSubmit((values) => updateMutation.mutate(values))}
              className="space-y-4"
              noValidate
            >
              <FormField id="admin-name" label="Nama Lengkap" required error={errors.name?.message}>
                <Input id="admin-name" {...register('name')} />
              </FormField>
              <FormField
                id="admin-email"
                label="Alamat Email"
                required
                error={errors.email?.message}
              >
                <Input id="admin-email" type="email" {...register('email')} />
              </FormField>
              <Button type="submit" disabled={!isDirty} isLoading={updateMutation.isPending}>
                Simpan Perubahan
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Hak Akses</CardTitle>
            <CardDescription>Status kewenangan akun pada sistem.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3">
              <span className="flex items-center gap-2 text-slate-600">
                <ShieldCheck className="h-4 w-4 text-indigo-700" />
                Role Sistem
              </span>
              <Badge variant="primary">Administrator</Badge>
            </div>
            <p className="text-xs text-slate-500">
              Admin memiliki akses penuh untuk moderasi pengajuan event, CRUD event & kategori,
              manajemen pengguna, dan verifikasi pembayaran tiket.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
