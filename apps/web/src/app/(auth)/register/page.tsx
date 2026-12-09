'use client';

import { DEFAULT_TIMEZONE } from '@devtrack/shared-utils';
import { registerSchema, type RegisterInput } from '@devtrack/validation';
import { CircleExclamation } from '@gravity-ui/icons';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { DevTrackLogo } from '@/components/shared/devtrack-logo';
import { OAuthButtons } from '@/components/shared/oauth-buttons';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/use-auth';
import { ApiClientError } from '@/lib/api-client';

export default function RegisterPage() {
  const router = useRouter();
  const { register: registerAccount } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      username: '',
      email: '',
      password: '',
      confirmPassword: '',
      timezone: DEFAULT_TIMEZONE,
    },
  });

  const onSubmit = async (values: RegisterInput) => {
    setServerError(null);
    try {
      await registerAccount(values);
      router.replace('/dashboard');
    } catch (error) {
      if (error instanceof ApiClientError) {
        setServerError(error.message);
      } else {
        setServerError('Unable to reach the DevTrack API. Please try again.');
      }
    }
  };

  return (
    <Card className="w-full max-w-md border-border bg-card shadow-xl">
      <CardHeader className="items-center space-y-2 text-center">
        <div className="h-16 w-16">
          <DevTrackLogo variant="badge" animated />
        </div>
        <CardTitle className="text-xl">Create your DevTrack account</CardTitle>
        <CardDescription>
          Default desktop schedule timezone is set to {DEFAULT_TIMEZONE} (customizable later).
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <CardContent className="space-y-4">
          {serverError ? (
            <div className="flex items-start gap-2 rounded-lg border border-[color:var(--danger)]/35 bg-[color:var(--danger)]/10 p-3 text-xs text-[color:var(--danger)]">
              <CircleExclamation className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{serverError}</span>
            </div>
          ) : null}

          <OAuthButtons />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">Full Name</Label>
              <Input id="name" placeholder="Jane Developer" {...register('name')} />
              {errors.name ? (
                <p className="text-xs text-[color:var(--danger)]">{errors.name.message}</p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <Input id="username" placeholder="janedev" {...register('username')} />
              {errors.username ? (
                <p className="text-xs text-[color:var(--danger)]">{errors.username.message}</p>
              ) : null}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              {...register('email')}
            />
            {errors.email ? (
              <p className="text-xs text-[color:var(--danger)]">{errors.email.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
              {...register('password')}
            />
            {errors.password ? (
              <p className="text-xs text-[color:var(--danger)]">{errors.password.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Confirm Password</Label>
            <Input
              id="confirmPassword"
              type="password"
              autoComplete="new-password"
              placeholder="Re-enter your password"
              {...register('confirmPassword')}
            />
            {errors.confirmPassword ? (
              <p className="text-xs text-[color:var(--danger)]">
                {errors.confirmPassword.message}
              </p>
            ) : null}
          </div>
        </CardContent>

        <CardFooter className="flex flex-col gap-3">
          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? 'Creating account...' : 'Create account'}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            Already have an account?{' '}
            <Link
              href="/login"
              className="font-medium text-primary hover:underline"
            >
              Sign in
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
