import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Lock, Mail } from 'lucide-react';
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

const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email wajib diisi.').email('Format email tidak valid.'),
  password: z.string().min(1, 'Password wajib diisi.'),
});

export default function LoginPage() {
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
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const loginMutation = useMutation({
    mutationFn: (payload) => authApi.login(payload),
    onSuccess: (data) => {
      setAuth(data.token, data.user);
      queryClient.setQueryData(QUERY_KEYS.me, { user: data.user });
      toast.success(data.message || 'Login berhasil.');
      const from = location.state?.from;
      if (from && from !== '/login' && from !== '/register') {
        navigate(from, { replace: true });
        return;
      }
      navigate(data.user.role === 'admin' ? '/admin' : '/', { replace: true });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.status === 422) {
        Object.entries(err.fieldErrors).forEach(([field, messages]) => {
          if (field === 'email' || field === 'password') setError(field, { message: messages[0] });
        });
      }
      toast.error(err instanceof ApiError ? err.message : 'Login gagal.');
    },
  });

  return (
    <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center px-4 py-12">
      <Seo
        title="Masuk Akun"
        description="Masuk ke akun Community Event untuk mengajukan event komunitas atau memesan tiket acara."
        noIndex
      />
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <BrandLogo />
          <p className="mt-2 text-sm text-slate-500">
            Masuk untuk mengajukan event atau memesan tiket komunitas.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Masuk ke Akun Anda</CardTitle>
            <CardDescription>Gunakan email dan password yang terdaftar.</CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleSubmit((values) => loginMutation.mutate(values))}
              className="space-y-4"
              noValidate
            >
              <FormField id="email" label="Email" required error={errors.email?.message}>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="nama@komunitas.id"
                    className="pl-9"
                    {...register('email')}
                  />
                </div>
              </FormField>

              <FormField id="password" label="Password" required error={errors.password?.message}>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="Masukkan password"
                    className="pl-9"
                    {...register('password')}
                  />
                </div>
              </FormField>

              <Button type="submit" className="w-full" isLoading={loginMutation.isPending}>
                Masuk
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-600">
              Belum punya akun?{' '}
              <Link
                to="/register"
                state={location.state}
                className="font-semibold text-indigo-700 hover:underline"
              >
                Daftar sekarang
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
