'use client';

import { DEFAULT_TIMEZONE } from '@devtrack/shared-utils';
import { registerSchema, type RegisterInput } from '@devtrack/validation';
import { CircleExclamation } from '@gravity-ui/icons';
import { zodResolver } from '@hookform/resolvers/zod';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, AtSign, Check, Loader2, Lock, Mail, User } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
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
import { CraftCheckbox } from '@/components/ui/craft-transitions';
import { FloatingInput } from '@/components/ui/floating-input';
import { useAuth } from '@/hooks/use-auth';
import { ApiClientError } from '@/lib/api-client';
import { cn } from '@/lib/utils';
import { useI18n } from '@/providers/i18n-provider';
import { useToast } from '@/providers/toast-provider';

function getPasswordStrength(password: string) {
  const checks = {
    length: password.length >= 8,
    mixedCase: /[a-z]/.test(password) && /[A-Z]/.test(password),
    number: /\d/.test(password),
    symbol: /[^A-Za-z0-9]/.test(password),
  };

  const score = Object.values(checks).filter(Boolean).length;
  const meta = [
    { labelKey: '', color: 'bg-muted' },
    { labelKey: 'authExtra.strengthWeak', color: 'bg-[color:var(--danger)]' },
    { labelKey: 'authExtra.strengthFair', color: 'bg-amber-500' },
    { labelKey: 'authExtra.strengthGood', color: 'bg-sky-500' },
    { labelKey: 'authExtra.strengthStrong', color: 'bg-emerald-500' },
  ][score];

  return { score, checks, ...meta };
}

export default function RegisterPage() {
  const router = useRouter();
  const { register: registerAccount } = useAuth();
  const { t } = useI18n();
  const toast = useToast();
  const [serverError, setServerError] = useState<string | null>(null);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [termsError, setTermsError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<Omit<RegisterInput, 'timezone'> & { timezone?: string }, unknown, RegisterInput>({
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

  const passwordValue = watch('password') ?? '';
  const strength = useMemo(() => getPasswordStrength(passwordValue), [passwordValue]);

  const onSubmit = async (values: RegisterInput) => {
    setServerError(null);
    if (!acceptedTerms) {
      setTermsError(t('authExtra.termsRequired'));
      return;
    }
    setTermsError(null);
    try {
      await registerAccount(values);
      toast.success(t('authExtra.accountCreatedTitle'), t('authExtra.accountCreatedDesc'));
      router.replace('/dashboard');
    } catch (error) {
      const msg =
        error instanceof ApiClientError
          ? error.message
          : t('authExtra.apiUnreachable');
      setServerError(msg);
      toast.error(t('authExtra.registrationFailed'), msg);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
      className="w-full max-w-lg"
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
            {t('auth.registerTitle')}
          </CardTitle>
          <CardDescription className="max-w-sm text-xs sm:text-sm">
            {t('auth.registerSubtitle')}
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <CardContent className="space-y-5 px-4 sm:px-6">
            <AnimatePresence mode="wait">
              {serverError ? (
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
              ) : null}
            </AnimatePresence>

            <OAuthButtons />

            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FloatingInput
                  id="name"
                  label={t('auth.fullNameLabel')}
                  requiredMark
                  autoComplete="name"
                  leftIcon={<User className="h-4 w-4" />}
                  error={errors.name?.message}
                  {...register('name')}
                />

                <FloatingInput
                  id="username"
                  label={t('auth.usernameLabel')}
                  requiredMark
                  autoComplete="username"
                  leftIcon={<AtSign className="h-4 w-4" />}
                  error={errors.username?.message}
                  {...register('username')}
                />
              </div>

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

              <div className="space-y-2">
                <FloatingInput
                  id="password"
                  type="password"
                  label={t('auth.passwordLabel')}
                  requiredMark
                  autoComplete="new-password"
                  leftIcon={<Lock className="h-4 w-4" />}
                  error={errors.password?.message}
                  {...register('password')}
                />

                <AnimatePresence>
                  {passwordValue.length > 0 ? (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden px-1"
                    >
                      <div className="flex items-center gap-1.5 pt-1">
                        {[1, 2, 3, 4].map((step) => (
                          <div
                            key={step}
                            className="h-1 flex-1 overflow-hidden rounded-full bg-muted"
                          >
                            <motion.div
                              initial={false}
                              animate={{
                                scaleX: strength.score >= step ? 1 : 0,
                              }}
                              transition={{ duration: 0.22, ease: 'easeOut' }}
                              style={{ transformOrigin: 'left' }}
                              className={cn('h-full w-full rounded-full', strength.color)}
                            />
                          </div>
                        ))}
                        <span className="ml-1.5 min-w-[44px] text-right text-[11px] font-semibold text-muted-foreground">
                          {strength.labelKey ? t(strength.labelKey) : ''}
                        </span>
                      </div>

                      <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 transition-colors',
                            strength.checks.length && 'text-emerald-500',
                          )}
                        >
                          <Check className="h-3 w-3" />
                          {t('authExtra.ruleLength')}
                        </span>
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 transition-colors',
                            strength.checks.mixedCase && 'text-emerald-500',
                          )}
                        >
                          <Check className="h-3 w-3" />
                          {t('authExtra.ruleMixedCase')}
                        </span>
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 transition-colors',
                            strength.checks.number && 'text-emerald-500',
                          )}
                        >
                          <Check className="h-3 w-3" />
                          {t('authExtra.ruleNumber')}
                        </span>
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 transition-colors',
                            strength.checks.symbol && 'text-emerald-500',
                          )}
                        >
                          <Check className="h-3 w-3" />
                          {t('authExtra.ruleSymbol')}
                        </span>
                      </div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>

              <FloatingInput
                id="confirmPassword"
                type="password"
                label={t('authExtra.confirmPasswordLabel')}
                requiredMark
                autoComplete="new-password"
                leftIcon={<Lock className="h-4 w-4" />}
                error={errors.confirmPassword?.message}
                {...register('confirmPassword')}
              />

              <div className="space-y-1.5 rounded-xl border border-border bg-elevated/30 p-3">
                <div className="flex items-start gap-2.5">
                  <CraftCheckbox
                    ariaLabel={t('authExtra.agreeCheckboxAria')}
                    checked={acceptedTerms}
                    onChange={(checked) => {
                      setAcceptedTerms(checked);
                      if (checked) setTermsError(null);
                    }}
                  />
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {t('auth.agreePrefix')}{' '}
                    <Link
                      href="/terms"
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-foreground underline underline-offset-2 transition-colors hover:text-primary"
                    >
                      {t('auth.termsOfService')}
                    </Link>{' '}
                    {t('auth.and')}{' '}
                    <Link
                      href="/privacy-policy"
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-foreground underline underline-offset-2 transition-colors hover:text-primary"
                    >
                      {t('auth.privacyPolicy')}
                    </Link>
                    .
                  </p>
                </div>
                {termsError ? (
                  <p className="pl-7 text-[11px] font-medium text-[color:var(--danger)]">
                    {termsError}
                  </p>
                ) : null}
              </div>
            </div>
          </CardContent>

          <CardFooter className="flex flex-col gap-4 px-4 pb-6 pt-2 sm:px-6 sm:pb-7">
            <motion.div
              whileHover={{ scale: isSubmitting || !acceptedTerms ? 1 : 1.01 }}
              whileTap={{ scale: isSubmitting || !acceptedTerms ? 1 : 0.985 }}
              className="w-full"
            >
              <Button
                type="submit"
                variant="stroke"
                className="group h-11 w-full rounded-xl font-semibold backdrop-blur-md"
                disabled={isSubmitting || !acceptedTerms}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {t('auth.creatingAccount')}
                  </>
                ) : (
                  <>
                    {t('auth.createAccountBtn')}
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </>
                )}
              </Button>
            </motion.div>

            <p className="text-center text-xs text-muted-foreground">
              {t('auth.haveAccount')}{' '}
              <Link
                href="/login"
                className="font-semibold text-primary transition-colors hover:underline"
              >
                {t('auth.signInLink')}
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </motion.div>
  );
}
