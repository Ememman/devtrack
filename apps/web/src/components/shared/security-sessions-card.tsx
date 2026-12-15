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
import { useToast } from '@/providers/toast-provider';
import { authService } from '@/services/auth.service';
import { devtrackService } from '@/services/devtrack.service';

export function SecuritySessionsCard() {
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
      toast.success('API key created', 'Copy the secret now — it will not be shown again.');
    },
    onError: () => toast.error('Creation failed', 'Could not create personal API key.'),
  });

  const revokeKey = useMutation({
    mutationFn: (id: string) => devtrackService.revokeApiKey(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['settings', 'api-keys'] });
      void queryClient.invalidateQueries({ queryKey: ['audit', 'logs'] });
      toast.info('API key revoked', 'The key can no longer authenticate.');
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
      toast.info('2FA setup ready', 'Add the secret to your authenticator app and enter the 6-digit code.');
    },
    onError: () => toast.error('Setup failed', 'Could not initialize 2FA setup.'),
  });

  const confirmEnable = useMutation({
    mutationFn: () => authService.enableTotp(totpCode.trim()),
    onSuccess: async (res) => {
      setTotpSetup(null);
      setTotpCode('');
      setRecoveryCodes(res.recoveryCodes);
      await refreshUser();
      toast.success('2FA enabled', 'Save your single-use recovery codes in a safe place.');
    },
    onError: () => toast.error('Invalid code', 'Enter the current 6-digit code from your authenticator app.'),
  });

  const confirmDisable = useMutation({
    mutationFn: () => authService.disableTotp(disableCode.trim()),
    onSuccess: async () => {
      setDisableCode('');
      setRecoveryCodes(null);
      await refreshUser();
      toast.info('2FA disabled', 'Two-factor authentication has been turned off.');
    },
    onError: () => toast.error('Invalid code', 'Provide a valid 6-digit or recovery code to disable 2FA.'),
  });

  const revokeOne = useMutation({
    mutationFn: (id: string) => authService.revokeSession(id),
    onSuccess: () => {
      toast.info('Session revoked');
      void queryClient.invalidateQueries({ queryKey: ['auth', 'sessions'] });
    },
  });

  const revokeOthers = useMutation({
    mutationFn: () => authService.revokeOtherSessions(),
    onSuccess: (res) => {
      toast.success('Other sessions revoked', `Signed out ${res.revokedCount} other session(s).`);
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
              Security, 2FA &amp; Active Sessions
            </CardTitle>
            <CardDescription className="mt-1">
              Protect your account with TOTP two-factor authentication and revoke active browser sessions anytime.
            </CardDescription>
          </div>
          <Badge variant={user?.totpEnabled ? 'productive' : 'neutral'}>
            {user?.totpEnabled ? '2FA Enabled' : '2FA Off'}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* TOTP 2FA Section */}
        <div className="space-y-3 rounded-xl border border-border bg-elevated/35 p-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-primary" />
              <span className="font-semibold text-foreground">
                Two-Factor Authentication (Authenticator App / TOTP)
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
                {startSetup.isPending ? 'Generating...' : 'Setup 2FA'}
              </Button>
            ) : null}
          </div>

          {totpSetup ? (
            <div className="space-y-3 border-t border-border pt-3">
              <p className="text-muted-foreground">
                Add this Base32 key to Google Authenticator, Authy, 1Password, or Bitwarden:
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
                    toast.success('Secret copied');
                  }}
                >
                  <Copy className="h-3.5 w-3.5" /> Copy Secret
                </Button>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Input
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  placeholder="Enter 6-digit code to confirm"
                  className="h-9 font-mono text-xs sm:max-w-[220px]"
                />
                <Button
                  type="button"
                  size="sm"
                  disabled={totpCode.trim().length < 6 || confirmEnable.isPending}
                  onClick={() => confirmEnable.mutate()}
                >
                  Verify &amp; Enable 2FA
                </Button>
              </div>
            </div>
          ) : null}

          {recoveryCodes ? (
            <div className="space-y-2 rounded-lg border border-[color:var(--warning)]/40 bg-[color:var(--warning)]/10 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold text-[color:var(--warning)]">
                  Single-Use Recovery Codes (shown once — save them now):
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    void navigator.clipboard.writeText(recoveryCodes.join('\n'));
                    toast.success('Recovery codes copied');
                  }}
                >
                  <Copy className="h-3.5 w-3.5" /> Copy All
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
                placeholder="6-digit or recovery code to disable 2FA"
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
                Disable 2FA
              </Button>
            </div>
          ) : null}
        </div>

        {/* Active Sessions Section */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <Laptop className="h-4 w-4 text-primary" />
              Active Web Sessions ({(sessions ?? []).length})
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
                Revoke All Other Sessions
              </Button>
            ) : null}
          </div>

          <div className="divide-y divide-border rounded-xl border border-border text-xs">
            {(sessions ?? []).length === 0 ? (
              <p className="p-4 text-muted-foreground">No active web sessions found.</p>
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
                      {s.isCurrent ? <Badge variant="productive">Current</Badge> : null}
                    </div>
                    <p className="font-mono text-[11px] text-muted-foreground">
                      IP: {s.ipAddress} · Started {new Date(s.createdAt).toLocaleString()}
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
                      Revoke
                    </Button>
                  ) : null}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Personal Scoped API Keys */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
            <KeyRound className="h-4 w-4 text-primary" />
            Personal Scoped API Keys ({(apiKeys ?? []).length})
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              value={newKeyName}
              onChange={(e) => setNewKeyName(e.target.value)}
              placeholder="Key label (e.g. Portfolio Widget, CLI Script)"
              className="sm:max-w-xs"
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!newKeyName.trim() || createKey.isPending}
              onClick={() => createKey.mutate()}
            >
              Generate Scoped Key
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
                  toast.success('Copied', 'API key copied to clipboard.');
                }}
              >
                <Copy className="h-3.5 w-3.5" /> Copy Once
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
                    Revoke
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Security Audit Log Viewer */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
            <History className="h-4 w-4 text-primary" />
            Recent Security Audit Log ({(auditLogs ?? []).length})
          </div>
          <div className="max-h-56 divide-y divide-border overflow-y-auto rounded-xl border border-border text-xs">
            {(auditLogs ?? []).length === 0 ? (
              <p className="p-4 text-muted-foreground">No security events recorded yet.</p>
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
                      IP: {log.ipAddress}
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
