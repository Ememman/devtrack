'use client';

import { loginSchema, type LoginInput } from '@devtrack/validation';
import { CircleExclamation } from '@gravity-ui/icons';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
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

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    const oauthErr = searchParams.get('error');
    if (oauthErr) setServerError(oauthErr);
  }, [searchParams]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: LoginInput) => {
    setServerError(null);
    try {
      await login(values);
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
        <CardTitle className="text-xl">Sign in to DevTrack</CardTitle>
        <CardDescription>
          Access your personal developer journey and productivity workspace.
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
              autoComplete="current-password"
              placeholder="Enter your password"
              {...register('password')}
            />
            {errors.password ? (
              <p className="text-xs text-[color:var(--danger)]">{errors.password.message}</p>
            ) : null}
          </div>
        </CardContent>

        <CardFooter className="flex flex-col gap-3">
          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in...' : 'Sign in'}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            New to DevTrack?{' '}
            <Link
              href="/register"
              className="font-medium text-primary hover:underline"
            >
              Create an account
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginFormContent />
    </Suspense>
  );
}
