import { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../contexts/AuthContext';
import { AuthError } from '../services/auth.service';
import { Input } from '../components/atoms/Input';
import { Button } from '../components/atoms/Button';
import { ErrorAlert } from '../components/molecules/ErrorAlert';

const loginSchema = z.object({
  email: z.string().email('Ingrese un email válido'),
  password: z.string().min(1, 'La contraseña es requerida'),
});

type LoginForm = z.infer<typeof loginSchema>;

export function LoginPage() {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const onSubmit = async (data: LoginForm) => {
    setServerError('');
    try {
      await login(data.email, data.password);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      if (err instanceof AuthError) {
        setServerError(err.message);
      } else {
        setServerError('Error inesperado. Intente más tarde.');
      }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-indigo-600">RouteLedger</h1>
          <p className="mt-2 text-sm text-gray-600">
            Plataforma logística — Inicie sesión para continuar
          </p>
        </div>

        <div className="bg-white shadow-sm rounded-lg border border-gray-200 p-8">
          <form className="space-y-5" onSubmit={handleSubmit(onSubmit)} noValidate>
            {serverError && <ErrorAlert message={serverError} />}

            <Input
              id="email"
              type="email"
              label="Correo electrónico"
              placeholder="admin@routeledger.com"
              autoComplete="email"
              error={errors.email?.message}
              {...register('email')}
            />

            <Input
              id="password"
              type="password"
              label="Contraseña"
              placeholder="••••••••"
              autoComplete="current-password"
              error={errors.password?.message}
              {...register('password')}
            />

            <Button type="submit" isLoading={isSubmitting} className="w-full">
              Iniciar sesión
            </Button>
          </form>

          <div className="mt-6 pt-4 border-t border-gray-200">
            <p className="text-xs text-gray-500 text-center mb-2 font-medium">Usuarios de demostración</p>
            <div className="text-xs text-gray-500 text-center space-y-1">
              <p><strong>Admin:</strong> admin@routeledger.com / admin123</p>
              <p><strong>Operador 1:</strong> operator@routeledger.com / admin123</p>
              <p><strong>Operador 2:</strong> operator2@routeledger.com / admin123</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
