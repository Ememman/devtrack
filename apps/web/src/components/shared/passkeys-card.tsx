'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Fingerprint, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useI18n } from '@/providers/i18n-provider';
import { useToast } from '@/providers/toast-provider';
import { authService } from '@/services/auth.service';

export function PasskeysCard() {
  const { t } = useI18n();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [deviceName, setDeviceName] = useState('');
  const [stepUpPassword, setStepUpPassword] = useState('');
  const [stepUpTotp, setStepUpTotp] = useState('');

  const { data: passkeys = [], isLoading } = useQuery({
    queryKey: ['auth-passkeys'],
    queryFn: () => authService.listPasskeys(),
  });

  const registerMutation = useMutation({
    mutationFn: () =>
      authService.registerPasskey(deviceName.trim() || t('settingsPage.passkeys.defaultName')),
    onSuccess: (created) => {
      setDeviceName('');
      void queryClient.invalidateQueries({ queryKey: ['auth-passkeys'] });
      toast.success(t('pages.settings.passkeys.registeredToast'), created.name);
    },
    onError: (err: Error) => {
      toast.error(t('pages.settings.passkeys.errorToast'), err.message);
    },
  });

  const removeMutation = useMutation({
    mutationFn: (id: string) =>
      authService.removePasskey(id, {
        ...(stepUpPassword ? { currentPassword: stepUpPassword } : {}),
        ...(stepUpTotp.trim() ? { totpCode: stepUpTotp.trim() } : {}),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['auth-passkeys'] });
      toast.success(t('pages.settings.passkeys.removedToast'));
    },
    onError: (err: Error) => {
      toast.error(t('pages.settings.passkeys.errorToast'), err.message);
    },
  });

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Fingerprint className="h-4 w-4 text-primary" />
            <CardTitle className="text-base">{t('pages.settings.passkeys.title')}</CardTitle>
          </div>
          <Badge variant={passkeys.length > 0 ? 'productive' : 'outline'}>
            {passkeys.length}
          </Badge>
        </div>
        <CardDescription>{t('pages.settings.passkeys.subtitle')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={deviceName}
            onChange={(e) => setDeviceName(e.target.value)}
            placeholder={t('pages.settings.passkeys.namePlaceholder')}
            className="h-9 text-xs sm:max-w-xs"
          />
          <Button
            type="button"
            size="sm"
            disabled={registerMutation.isPending}
            onClick={() => registerMutation.mutate()}
          >
            <Plus className="h-3.5 w-3.5" />
            {registerMutation.isPending
              ? t('pages.settings.passkeys.registering')
              : t('pages.settings.passkeys.addButton')}
          </Button>
        </div>

        {passkeys.length > 0 ? (
          <div className="space-y-3">
            <div className="grid gap-2 rounded-lg border border-border bg-muted/20 p-2.5 sm:grid-cols-2">
              <Input
                type="password"
                autoComplete="current-password"
                value={stepUpPassword}
                onChange={(e) => setStepUpPassword(e.target.value)}
                placeholder={t('pages.privacy.stepUpPasswordPlaceholder')}
                className="h-8 text-xs"
              />
              <Input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={stepUpTotp}
                onChange={(e) => setStepUpTotp(e.target.value)}
                placeholder={t('pages.privacy.stepUpTotpPlaceholder')}
                className="h-8 font-mono text-xs"
              />
            </div>

            <div className="divide-y divide-border rounded-lg border border-border">
              {passkeys.map((pk) => (
                <div
                  key={pk.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{pk.name}</p>
                    <p className="font-mono text-[11px] text-muted-foreground">
                      {t('settingsPage.passkeys.meta', {
                        algorithm: pk.algorithm === -7 ? 'ES256' : 'RS256',
                        date: new Date(pk.createdAt).toLocaleDateString(),
                      })}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={removeMutation.isPending}
                    onClick={() => removeMutation.mutate(pk.id)}
                    className="h-8 text-[color:var(--danger)] hover:bg-[color:var(--danger)]/10 hover:text-[color:var(--danger)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        ) : !isLoading ? (
          <p className="text-xs text-muted-foreground">{t('pages.settings.passkeys.empty')}</p>
        ) : null}
      </CardContent>
    </Card>
  );
}
