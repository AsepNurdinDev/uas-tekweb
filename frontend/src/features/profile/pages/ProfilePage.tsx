import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Info, Shield, User as UserIcon } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { FormField } from '@/components/forms/FormField';
import { PageHeader } from '@/components/shared/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useCurrentUser, useUpdateProfile } from '@/features/auth/hooks/useAuth';
import { profileSchema, type ProfileFormValues } from '@/features/auth/schemas/authSchemas';
import { ApiError } from '@/lib/axios';
import { useAuthStore } from '@/stores/authStore';

export default function ProfilePage() {
  const user = useAuthStore((s) => s.user);
  const currentUserQuery = useCurrentUser();
  const updateProfileMutation = useUpdateProfile();

  const activeUser = currentUserQuery.data?.user ?? user;

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: activeUser?.name ?? '',
      email: activeUser?.email ?? '',
    },
  });

  useEffect(() => {
    if (activeUser) {
      reset({
        name: activeUser.name,
        email: activeUser.email,
      });
    }
  }, [activeUser, reset]);

  const onSubmit = (values: ProfileFormValues) => {
    updateProfileMutation.mutate(values, {
      onError: (err) => {
        if (err instanceof ApiError && err.status === 422) {
          Object.entries(err.fieldErrors).forEach(([field, messages]) => {
            if (field === 'name' || field === 'email') {
              setError(field, { message: messages[0] });
            }
          });
        }
      },
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profil Akun"
        description="Perbarui informasi nama dan alamat email akun Anda."
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Informasi Pribadi</CardTitle>
            <CardDescription>Perubahan akan langsung disimpan pada akun Anda.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              <FormField id="name" label="Nama Lengkap" required error={errors.name?.message}>
                <Input id="name" {...register('name')} />
              </FormField>

              <FormField id="email" label="Alamat Email" required error={errors.email?.message}>
                <Input id="email" type="email" {...register('email')} />
              </FormField>

              <div className="pt-2">
                <Button
                  type="submit"
                  disabled={!isDirty}
                  isLoading={updateProfileMutation.isPending}
                >
                  Simpan Perubahan
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Informasi Keanggotaan</CardTitle>
            <CardDescription>Status dan hak akses akun Anda saat ini.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3">
              <span className="flex items-center gap-2 text-slate-600">
                <Shield className="h-4 w-4 text-indigo-700" />
                Role Akun
              </span>
              <Badge variant={activeUser?.role === 'admin' ? 'primary' : 'default'}>
                {activeUser?.role === 'admin' ? 'Administrator' : 'Anggota Komunitas'}
              </Badge>
            </div>

            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3">
              <span className="flex items-center gap-2 text-slate-600">
                <UserIcon className="h-4 w-4 text-emerald-600" />
                Status Akun
              </span>
              <Badge variant={activeUser?.is_active === false ? 'danger' : 'success'}>
                {activeUser?.is_active === false ? 'Nonaktif' : 'Aktif'}
              </Badge>
            </div>

            <div className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 text-xs text-slate-600">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <span>
                Perubahan password belum tersedia melalui endpoint API saat ini. Hubungi
                administrator jika memerlukan reset kata sandi.
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
