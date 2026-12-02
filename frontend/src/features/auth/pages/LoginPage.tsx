import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, Mail } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FormField } from '@/components/forms/FormField';
import { BrandLogo } from '@/components/navigation/BrandLogo';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useLogin } from '@/features/auth/hooks/useAuth';
import { loginSchema, type LoginFormValues } from '@/features/auth/schemas/authSchemas';
import { ApiError } from '@/lib/axios';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const loginMutation = useLogin();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = (values: LoginFormValues) => {
    loginMutation.mutate(values, {
      onSuccess: (data) => {
        const state = location.state as { from?: string } | null;
        if (state?.from && state.from !== '/login' && state.from !== '/register') {
          navigate(state.from, { replace: true });
          return;
        }
        navigate(data.user.role === 'admin' ? '/admin' : '/', { replace: true });
      },
      onError: (err) => {
        if (err instanceof ApiError && err.status === 422) {
          Object.entries(err.fieldErrors).forEach(([field, messages]) => {
            if (field === 'email' || field === 'password') {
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
            Masuk untuk mengajukan event atau membeli tiket komunitas.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Masuk ke Akun Anda</CardTitle>
            <CardDescription>Gunakan email dan password yang terdaftar.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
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
