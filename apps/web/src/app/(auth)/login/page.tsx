'use client';

import { loginSchema, type LoginInput } from '@devtrack/validation';
import { CircleExclamation } from '@gravity-ui/icons';
import { zodResolver } from '@hookform/resolvers/zod';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Loader2, Lock, Mail, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { DevTrackLogo } from '@/components/shared/devtrack-logo';
import { OAuthButtons } from '@/components/shared/oauth-buttons';
import { Button } from '@/components/ui/button';
import { ErrorShake } from '@/components/ui/craft-transitions';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { FloatingInput } from '@/components/ui/floating-input';
import { useAuth } from '@/hooks/use-auth';
import { ApiClientError } from '@/lib/api-client';
import { useI18n } from '@/providers/i18n-provider';
import { useToast } from '@/providers/toast-provider';

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();
  const { t } = useI18n();
  const toast = useToast();
  const [serverError, setServerError] = useState<string | null>(null);
  const [needs2fa, setNeeds2fa] = useState(false);
  const [totpCode, setTotpCode] = useState('');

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
      await login({ ...values, totpCode: needs2fa ? totpCode.trim() : undefined });
      toast.success('Welcome back!', 'Signed in to your DevTrack workspace.');
      router.replace('/dashboard');
    } catch (error) {
      if (error instanceof ApiClientError && error.message === '2FA_REQUIRED') {
        setNeeds2fa(true);
        toast.info('Two-factor authentication', 'Enter your 6-digit authenticator or recovery code.');
        return;
      }
      const msg =
        error instanceof ApiClientError
          ? error.message
          : 'Unable to reach the DevTrack API. Please try again.';
      setServerError(msg);
      toast.error('Sign in failed', msg);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
      className="w-full max-w-md"
    >
      <Card className="relative overflow-hidden border-border/90 bg-card/95 shadow-2xl backdrop-blur-sm">
        <div
          aria-hidden="true"
          className="h-1 w-full bg-gradient-to-r from-primary/40 via-primary to-primary/40"
        />

        <CardHeader className="items-center space-y-2 px-4 pb-4 pt-6 text-center sm:px-6 sm:pt-7">
          <motion.div
            initial={{ scale: 0.86, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="h-16 w-16"
          >
            <DevTrackLogo variant="badge" animated />
          </motion.div>
          <CardTitle className="text-2xl font-bold tracking-tight">
            {t('auth.loginTitle')}
          </CardTitle>
          <CardDescription className="max-w-xs text-xs sm:text-sm">
            {t('auth.loginSubtitle')}
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <CardContent className="space-y-5 px-4 sm:px-6">
            <AnimatePresence mode="wait">
              {serverError ? (
                <ErrorShake shakeKey={serverError}>
                  <motion.div
                    key="server-error"
                    initial={{ opacity: 0, y: -6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.98 }}
                    transition={{ duration: 0.2 }}
                    className="flex items-start gap-2.5 rounded-xl border border-[color:var(--danger)]/35 bg-[color:var(--danger)]/10 p-3 text-xs text-[color:var(--danger)]"
                  >
                    <CircleExclamation className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{serverError}</span>
                  </motion.div>
                </ErrorShake>
              ) : null}
            </AnimatePresence>

            <OAuthButtons />

            <div className="space-y-4">
              <FloatingInput
                id="email"
                type="email"
                label={t('auth.emailLabel')}
                requiredMark
                autoComplete="email"
                leftIcon={<Mail className="h-4 w-4" />}
                error={errors.email?.message}
                {...register('email')}
              />

              <FloatingInput
                id="password"
                type="password"
                label={t('auth.passwordLabel')}
                requiredMark
                autoComplete="current-password"
                leftIcon={<Lock className="h-4 w-4" />}
                error={errors.password?.message}
                {...register('password')}
              />

              {needs2fa ? (
                <FloatingInput
                  id="totpCode"
                  type="text"
                  label="Authenticator or Recovery Code"
                  requiredMark
                  autoComplete="one-time-code"
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  leftIcon={<ShieldCheck className="h-4 w-4" />}
                />
              ) : null}
            </div>
          </CardContent>

          <CardFooter className="flex flex-col gap-4 px-4 pb-6 pt-2 sm:px-6 sm:pb-7">
            <motion.div
              whileHover={{ scale: isSubmitting ? 1 : 1.01 }}
              whileTap={{ scale: isSubmitting ? 1 : 0.985 }}
              className="w-full"
            >
              <Button
                type="submit"
                variant="stroke"
                className="group h-11 w-full rounded-xl font-semibold backdrop-blur-md"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {t('auth.signingIn')}
                  </>
                ) : (
                  <>
                    {t('auth.signIn')}
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </>
                )}
              </Button>
            </motion.div>

            <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
              {t('auth.agreePrefix')}{' '}
              <Link
                href="/terms"
                className="font-medium text-foreground underline underline-offset-2 transition-colors hover:text-primary"
              >
                {t('auth.termsOfService')}
              </Link>{' '}
              {t('auth.and')}{' '}
              <Link
                href="/privacy-policy"
                className="font-medium text-foreground underline underline-offset-2 transition-colors hover:text-primary"
              >
                {t('auth.privacyPolicy')}
              </Link>
              .
            </p>

            <p className="text-center text-xs text-muted-foreground">
              {t('auth.noAccount')}{' '}
              <Link
                href="/register"
                className="font-semibold text-primary transition-colors hover:underline"
              >
                {t('auth.createAccount')}
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </motion.div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginFormContent />
    </Suspense>
  );
}
