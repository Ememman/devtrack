'use client';

import type { TotpSetupResponse } from '@devtrack/shared-types';
import { ShieldCheck } from '@gravity-ui/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, History, KeyRound, Laptop, LogOut } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/use-auth';
import { useI18n } from '@/providers/i18n-provider';
import { useToast } from '@/providers/toast-provider';
import { authService } from '@/services/auth.service';
import { devtrackService } from '@/services/devtrack.service';

export function SecuritySessionsCard() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const { user, refreshUser } = useAuth();
  const toast = useToast();

  const [totpSetup, setTotpSetup] = useState<TotpSetupResponse | null>(null);
  const [totpCode, setTotpCode] = useState('');
  const [disableCode, setDisableCode] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [newKeyName, setNewKeyName] = useState('');
  const [createdKeySecret, setCreatedKeySecret] = useState<string | null>(null);

  const { data: sessions } = useQuery({
    queryKey: ['auth', 'sessions'],
    queryFn: () => authService.listSessions(),
  });

  const { data: apiKeys } = useQuery({
    queryKey: ['settings', 'api-keys'],
    queryFn: () => devtrackService.listApiKeys(),
  });

  const createKey = useMutation({
    mutationFn: () =>
      devtrackService.createApiKey({
        name: newKeyName.trim(),
        scopes: ['read:stats', 'read:activity'],
      }),
    onSuccess: (res) => {
      setNewKeyName('');
      setCreatedKeySecret(res.secret);
      void queryClient.invalidateQueries({ queryKey: ['settings', 'api-keys'] });
      void queryClient.invalidateQueries({ queryKey: ['audit', 'logs'] });
      toast.success(
        t('settingsPage.security.toastKeyCreatedTitle'),
        t('settingsPage.security.toastKeyCreatedDesc'),
      );
    },
    onError: () =>
      toast.error(
        t('settingsPage.security.toastKeyCreateFailedTitle'),
        t('settingsPage.security.toastKeyCreateFailedDesc'),
      ),
  });

  const revokeKey = useMutation({
    mutationFn: (id: string) => devtrackService.revokeApiKey(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['settings', 'api-keys'] });
      void queryClient.invalidateQueries({ queryKey: ['audit', 'logs'] });
      toast.info(
        t('settingsPage.security.toastKeyRevokedTitle'),
        t('settingsPage.security.toastKeyRevokedDesc'),
      );
    },
  });

  const { data: auditLogs } = useQuery({
    queryKey: ['audit', 'logs'],
    queryFn: () => devtrackService.listAuditLogs(20),
  });

  const startSetup = useMutation({
    mutationFn: () => authService.setupTotp(),
    onSuccess: (res) => {
      setTotpSetup(res);
      setRecoveryCodes(null);
      toast.info(
        t('settingsPage.security.toast2faReadyTitle'),
        t('settingsPage.security.toast2faReadyDesc'),
      );
    },
    onError: () =>
      toast.error(
        t('settingsPage.security.toast2faSetupFailedTitle'),
        t('settingsPage.security.toast2faSetupFailedDesc'),
      ),
  });

  const confirmEnable = useMutation({
    mutationFn: () => authService.enableTotp(totpCode.trim()),
    onSuccess: async (res) => {
      setTotpSetup(null);
      setTotpCode('');
      setRecoveryCodes(res.recoveryCodes);
      await refreshUser();
      toast.success(
        t('settingsPage.security.toast2faEnabledTitle'),
        t('settingsPage.security.toast2faEnabledDesc'),
      );
    },
    onError: () =>
      toast.error(
        t('settingsPage.security.toastInvalidCodeTitle'),
        t('settingsPage.security.toastInvalidEnableCodeDesc'),
      ),
  });

  const confirmDisable = useMutation({
    mutationFn: () => authService.disableTotp(disableCode.trim()),
    onSuccess: async () => {
      setDisableCode('');
      setRecoveryCodes(null);
      await refreshUser();
      toast.info(
        t('settingsPage.security.toast2faDisabledTitle'),
        t('settingsPage.security.toast2faDisabledDesc'),
      );
    },
    onError: () =>
      toast.error(
        t('settingsPage.security.toastInvalidCodeTitle'),
        t('settingsPage.security.toastInvalidDisableCodeDesc'),
      ),
  });

  const revokeOne = useMutation({
    mutationFn: (id: string) => authService.revokeSession(id),
    onSuccess: () => {
      toast.info(t('settingsPage.security.toastSessionRevoked'));
      void queryClient.invalidateQueries({ queryKey: ['auth', 'sessions'] });
    },
  });

  const revokeOthers = useMutation({
    mutationFn: () => authService.revokeOtherSessions(),
    onSuccess: (res) => {
      toast.success(
        t('settingsPage.security.toastOtherSessionsRevokedTitle'),
        t('settingsPage.security.toastOtherSessionsRevokedDesc', {
          count: res.revokedCount,
        }),
      );
      void queryClient.invalidateQueries({ queryKey: ['auth', 'sessions'] });
    },
  });

  return (
    <Card id="security" className="scroll-mt-6">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" />
              {t('settingsPage.security.cardTitle')}
            </CardTitle>
            <CardDescription className="mt-1">
              {t('settingsPage.security.cardDesc')}
            </CardDescription>
          </div>
          <Badge variant={user?.totpEnabled ? 'productive' : 'neutral'}>
            {user?.totpEnabled
              ? t('settingsPage.security.badge2faEnabled')
              : t('settingsPage.security.badge2faOff')}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        <div className="space-y-3 rounded-xl border border-border bg-elevated/35 p-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-primary" />
              <span className="font-semibold text-foreground">
                {t('settingsPage.security.totpHeading')}
              </span>
            </div>
            {!user?.totpEnabled && !totpSetup ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={startSetup.isPending}
                onClick={() => startSetup.mutate()}
              >
                {startSetup.isPending
                  ? t('settingsPage.security.generating')
                  : t('settingsPage.security.setup2fa')}
              </Button>
            ) : null}
          </div>

          {totpSetup ? (
            <div className="space-y-3 border-t border-border pt-3">
              <p className="text-muted-foreground">
                {t('settingsPage.security.base32Prompt')}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <code className="rounded-lg bg-card px-3 py-1.5 font-mono text-xs text-foreground">
                  {totpSetup.secret}
                </code>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    void navigator.clipboard.writeText(totpSetup.secret);
                    toast.success(t('settingsPage.security.toastSecretCopied'));
                  }}
                >
                  <Copy className="h-3.5 w-3.5" /> {t('settingsPage.security.copySecret')}
                </Button>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Input
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  placeholder={t('settingsPage.security.confirmCodePlaceholder')}
                  className="h-9 font-mono text-xs sm:max-w-[220px]"
                />
                <Button
                  type="button"
                  size="sm"
                  disabled={totpCode.trim().length < 6 || confirmEnable.isPending}
                  onClick={() => confirmEnable.mutate()}
                >
                  {t('settingsPage.security.verifyEnable2fa')}
                </Button>
              </div>
            </div>
          ) : null}

          {recoveryCodes ? (
            <div className="space-y-2 rounded-lg border border-[color:var(--warning)]/40 bg-[color:var(--warning)]/10 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold text-[color:var(--warning)]">
                  {t('settingsPage.security.recoveryCodesWarning')}
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    void navigator.clipboard.writeText(recoveryCodes.join('\n'));
                    toast.success(t('settingsPage.security.toastRecoveryCopied'));
                  }}
                >
                  <Copy className="h-3.5 w-3.5" /> {t('settingsPage.security.copyAll')}
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px] sm:grid-cols-4">
                {recoveryCodes.map((c) => (
                  <code key={c} className="rounded bg-card px-2 py-1 text-center text-foreground">
                    {c}
                  </code>
                ))}
              </div>
            </div>
          ) : null}

          {user?.totpEnabled ? (
            <div className="flex flex-col gap-2 border-t border-border pt-3 sm:flex-row sm:items-center">
              <Input
                value={disableCode}
                onChange={(e) => setDisableCode(e.target.value)}
                placeholder={t('settingsPage.security.disableCodePlaceholder')}
                className="h-9 font-mono text-xs sm:max-w-xs"
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={disableCode.trim().length < 6 || confirmDisable.isPending}
                onClick={() => confirmDisable.mutate()}
                className="text-[color:var(--danger)]"
              >
                {t('settingsPage.security.disable2fa')}
              </Button>
            </div>
          ) : null}
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <Laptop className="h-4 w-4 text-primary" />
              {t('settingsPage.security.activeSessionsTitle', {
                count: (sessions ?? []).length,
              })}
            </div>
            {(sessions ?? []).length > 1 ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={revokeOthers.isPending}
                onClick={() => revokeOthers.mutate()}
              >
                <LogOut className="h-3.5 w-3.5" />
                {t('settingsPage.security.revokeOtherSessions')}
              </Button>
            ) : null}
          </div>

          <div className="divide-y divide-border rounded-xl border border-border text-xs">
            {(sessions ?? []).length === 0 ? (
              <p className="p-4 text-muted-foreground">
                {t('settingsPage.security.noActiveSessions')}
              </p>
            ) : (
              (sessions ?? []).map((s) => (
                <div
                  key={s.id}
                  className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate font-medium text-foreground">
                        {s.userAgent}
                      </span>
                      {s.isCurrent ? (
                        <Badge variant="productive">{t('settingsPage.security.currentBadge')}</Badge>
                      ) : null}
                    </div>
                    <p className="font-mono text-[11px] text-muted-foreground">
                      {t('settingsPage.security.sessionMeta', {
                        ip: s.ipAddress,
                        started: new Date(s.createdAt).toLocaleString(),
                      })}
                    </p>
                  </div>
                  {!s.isCurrent ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="shrink-0 text-[color:var(--danger)] hover:bg-[color:var(--danger)]/10 hover:text-[color:var(--danger)]"
                      onClick={() => revokeOne.mutate(s.id)}
                    >
                      {t('settingsPage.security.revoke')}
                    </Button>
                  ) : null}
                </div>
              ))
            )}
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
            <KeyRound className="h-4 w-4 text-primary" />
            {t('settingsPage.security.apiKeysTitle', { count: (apiKeys ?? []).length })}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              value={newKeyName}
              onChange={(e) => setNewKeyName(e.target.value)}
              placeholder={t('settingsPage.security.keyLabelPlaceholder')}
              className="sm:max-w-xs"
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!newKeyName.trim() || createKey.isPending}
              onClick={() => createKey.mutate()}
            >
              {t('settingsPage.security.generateKeyBtn')}
            </Button>
          </div>
          {createdKeySecret && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/40 bg-primary/10 p-2.5 text-xs">
              <code className="break-all font-mono text-[11px] text-foreground">
                {createdKeySecret}
              </code>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  void navigator.clipboard.writeText(createdKeySecret);
                  toast.success(
                    t('common.copied'),
                    t('settingsPage.security.toastKeyCopiedDesc'),
                  );
                }}
              >
                <Copy className="h-3.5 w-3.5" /> {t('settingsPage.security.copyOnce')}
              </Button>
            </div>
          )}
          {(apiKeys ?? []).length > 0 && (
            <div className="divide-y divide-border rounded-xl border border-border text-xs">
              {(apiKeys ?? []).map((k) => (
                <div
                  key={k.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
                >
                  <div className="min-w-0">
                    <span className="font-medium text-foreground">{k.name}</span>
                    <span className="ml-2 font-mono text-[11px] text-muted-foreground">
                      {k.prefix}…
                    </span>
                    <span className="ml-2 text-[10px] text-muted-foreground">
                      ({k.scopes.join(', ')})
                    </span>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="text-[color:var(--danger)] hover:bg-[color:var(--danger)]/10 hover:text-[color:var(--danger)]"
                    onClick={() => revokeKey.mutate(k.id)}
                  >
                    {t('settingsPage.security.revoke')}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
            <History className="h-4 w-4 text-primary" />
            {t('settingsPage.security.auditLogTitle', { count: (auditLogs ?? []).length })}
          </div>
          <div className="max-h-56 divide-y divide-border overflow-y-auto rounded-xl border border-border text-xs">
            {(auditLogs ?? []).length === 0 ? (
              <p className="p-4 text-muted-foreground">
                {t('settingsPage.security.noAuditLogs')}
              </p>
            ) : (
              (auditLogs ?? []).map((log) => (
                <div
                  key={log.id}
                  className="flex flex-col gap-1 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="font-mono text-[10px]">
                      {log.action}
                    </Badge>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {t('settingsPage.security.ipLabel', { ip: log.ipAddress })}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] text-muted-foreground">
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
