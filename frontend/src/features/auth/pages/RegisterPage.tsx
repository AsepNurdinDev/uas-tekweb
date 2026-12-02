import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, Mail, User } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FormField } from '@/components/forms/FormField';
import { BrandLogo } from '@/components/navigation/BrandLogo';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useRegister } from '@/features/auth/hooks/useAuth';
import { registerSchema, type RegisterFormValues } from '@/features/auth/schemas/authSchemas';
import { ApiError } from '@/lib/axios';

export default function RegisterPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const registerMutation = useRegister();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      password_confirmation: '',
    },
  });

  const onSubmit = (values: RegisterFormValues) => {
    registerMutation.mutate(values, {
      onSuccess: () => {
        const state = location.state as { from?: string } | null;
        if (state?.from && state.from !== '/login' && state.from !== '/register') {
          navigate(state.from, { replace: true });
          return;
        }
        navigate('/', { replace: true });
      },
      onError: (err) => {
        if (err instanceof ApiError && err.status === 422) {
          Object.entries(err.fieldErrors).forEach(([field, messages]) => {
            if (
              field === 'name' ||
              field === 'email' ||
              field === 'password' ||
              field === 'password_confirmation'
            ) {
              setError(field, { message: messages[0] });
            }
          });
        }
      },
    });
  };

  return (
    <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <BrandLogo />
          <p className="mt-2 text-sm text-slate-500">
            Bergabung dengan komunitas untuk menemukan dan menyelenggarakan event.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Buat Akun Baru</CardTitle>
            <CardDescription>
              Lengkapi data berikut untuk mendaftar sebagai anggota.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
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
