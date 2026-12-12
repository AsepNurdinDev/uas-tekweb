import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Lock, Mail, User } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { FormField } from '@/components/common/FormFields';
import { BrandLogo } from '@/components/common/PageElements';
import { Seo } from '@/components/common/Seo';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from '@/components/common/ui';
import { ApiError, authApi, QUERY_KEYS } from '@/utils/api';
import { useAuth } from '@/utils/auth';

const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Nama lengkap minimal 2 karakter.').max(120),
    email: z.string().trim().min(1, 'Email wajib diisi.').email('Format email tidak valid.'),
    password: z.string().min(8, 'Password minimal 8 karakter.'),
    password_confirmation: z.string().min(1, 'Konfirmasi password wajib diisi.'),
  })
  .refine((data) => data.password === data.password_confirmation, {
    message: 'Konfirmasi password tidak cocok.',
    path: ['password_confirmation'],
  });

export default function RegisterPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { setAuth } = useAuth();
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '', password_confirmation: '' },
  });

  const registerMutation = useMutation({
    mutationFn: (payload) => authApi.register(payload),
    onSuccess: (data) => {
      setAuth(data.token, data.user);
      queryClient.setQueryData(QUERY_KEYS.me, { user: data.user });
      toast.success(data.message || 'Registrasi berhasil.');
      const from = location.state?.from;
      if (from && from !== '/login' && from !== '/register') {
        navigate(from, { replace: true });
        return;
      }
      navigate('/', { replace: true });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.status === 422) {
        Object.entries(err.fieldErrors).forEach(([field, messages]) => {
          if (['name', 'email', 'password', 'password_confirmation'].includes(field)) {
            setError(field, { message: messages[0] });
          }
        });
      }
      toast.error(err instanceof ApiError ? err.message : 'Registrasi gagal.');
    },
  });

  return (
    <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center px-4 py-12">
      <Seo
        title="Daftar Akun Baru"
        description="Daftar akun gratis di Community Event untuk mengajukan event dan memesan tiket acara komunitas."
        noIndex
      />
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <BrandLogo />
          <p className="mt-2 text-sm text-slate-500">
            Bergabung untuk menemukan dan menyelenggarakan event komunitas.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Buat Akun Baru</CardTitle>
            <CardDescription>Lengkapi data berikut untuk mendaftar sebagai anggota.</CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleSubmit((values) => registerMutation.mutate(values))}
              className="space-y-4"
              noValidate
            >
              <FormField id="name" label="Nama Lengkap" required error={errors.name?.message}>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="name"
                    autoComplete="name"
                    placeholder="Contoh: Budi Santoso"
                    className="pl-9"
                    {...register('name')}
                  />
                </div>
              </FormField>

              <FormField id="email" label="Email" required error={errors.email?.message}>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="nama@domain.com"
                    className="pl-9"
                    {...register('email')}
                  />
                </div>
              </FormField>

              <FormField
                id="password"
                label="Password"
                required
                hint="Minimal 8 karakter."
                error={errors.password?.message}
              >
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Minimal 8 karakter"
                    className="pl-9"
                    {...register('password')}
                  />
                </div>
              </FormField>

              <FormField
                id="password_confirmation"
                label="Konfirmasi Password"
                required
                error={errors.password_confirmation?.message}
              >
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="password_confirmation"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Ulangi password"
                    className="pl-9"
                    {...register('password_confirmation')}
                  />
                </div>
              </FormField>

              <Button type="submit" className="w-full" isLoading={registerMutation.isPending}>
                Daftar Akun
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-600">
              Sudah memiliki akun?{' '}
              <Link
                to="/login"
                state={location.state}
                className="font-semibold text-indigo-700 hover:underline"
              >
                Masuk di sini
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
