'use client';

import {
  Braces,
  Clock,
  Copy,
  KeyRound,
  Lock,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { useI18n } from '@/providers/i18n-provider';
import { useToast } from '@/providers/toast-provider';

type ToolTab = 'json' | 'jwt' | 'encoding' | 'timestamp' | 'crypto';

function decodeBase64Url(segment: string): string {
  const padded = segment.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(segment.length / 4) * 4, '=');
  const bytes = Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export default function DevToolboxPage() {
  const { t } = useI18n();
  const toast = useToast();
  const [tab, setTab] = useState<ToolTab>('json');

  // JSON Formatter
  const [jsonInput, setJsonInput] = useState('{"app":"DevTrack","ready":true,"version":1}');
  const [jsonError, setJsonError] = useState<string | null>(null);

  // JWT Decoder
  const [jwtInput, setJwtInput] = useState('');

  // Base64 / URL
  const [encInput, setEncInput] = useState('');
  const [encOutput, setEncOutput] = useState('');

  // Timestamp
  const [nowSec, setNowSec] = useState(() => Math.floor(Date.now() / 1000));
  const [tsInput, setTsInput] = useState(() => String(Math.floor(Date.now() / 1000)));

  // Crypto / UUID / SHA-256
  const [generatedUuid, setGeneratedUuid] = useState('');
  const [generatedSecret, setGeneratedSecret] = useState('');
  const [hashInput, setHashInput] = useState('');
  const [sha256Output, setSha256Output] = useState('');

  useEffect(() => {
    const t = setInterval(() => setNowSec(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(t);
  }, []);

  const copyText = async (val: string, label: string) => {
    if (!val) return;
    try {
      await navigator.clipboard.writeText(val);
      toast.success(
        t('common.copied'),
        t('toolsPages.toolbox.copiedToClipboard', { label }),
      );
    } catch {
      toast.error(t('toolsPages.toolbox.copyFailed'));
    }
  };

  const formatJson = (spaces: number, sortKeys = false) => {
    try {
      const parsed = JSON.parse(jsonInput);
      const normalized =
        sortKeys && parsed && typeof parsed === 'object' && !Array.isArray(parsed)
          ? Object.fromEntries(
              Object.keys(parsed as Record<string, unknown>)
                .sort()
                .map((k) => [k, (parsed as Record<string, unknown>)[k]]),
            )
          : parsed;
      setJsonInput(JSON.stringify(normalized, null, spaces));
      setJsonError(null);
    } catch (e) {
      setJsonError(e instanceof Error ? e.message : t('toolsPages.toolbox.invalidJson'));
    }
  };

  const decodedJwt = useMemo(() => {
    const raw = jwtInput.trim();
    if (!raw) return null;
    const parts = raw.split('.');
    if (parts.length < 2) return { error: t('toolsPages.toolbox.jwtMinSegmentsError') };
    try {
      const header = JSON.parse(decodeBase64Url(parts[0]));
      const payload = JSON.parse(decodeBase64Url(parts[1])) as Record<string, unknown>;
      const exp = typeof payload.exp === 'number' ? payload.exp : null;
      const expired = exp ? exp * 1000 < Date.now() : null;
      return { header, payload, exp, expired };
    } catch {
      return { error: t('toolsPages.toolbox.jwtDecodeError') };
    }
  }, [jwtInput, t]);

  const parsedTimestamp = useMemo(() => {
    const trimmed = tsInput.trim();
    if (!trimmed) return null;
    const num = Number(trimmed);
    const ms = Number.isFinite(num)
      ? trimmed.length >= 13
        ? num
        : num * 1000
      : Date.parse(trimmed);
    if (!Number.isFinite(ms)) return null;
    const d = new Date(ms);
    return {
      iso: d.toISOString(),
      manila: d.toLocaleString('en-US', { timeZone: 'Asia/Manila' }),
      local: d.toLocaleString(),
      unixSec: Math.floor(ms / 1000),
      unixMs: ms,
    };
  }, [tsInput]);

  const generateCryptoValues = () => {
    setGeneratedUuid(crypto.randomUUID());
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    setGeneratedSecret(hex);
  };

  useEffect(() => {
    generateCryptoValues();
  }, []);

  useEffect(() => {
    if (!hashInput) {
      setSha256Output('');
      return;
    }
    let cancelled = false;
    const encoded = new TextEncoder().encode(hashInput);
    void crypto.subtle.digest('SHA-256', encoded).then((buf) => {
      if (cancelled) return;
      const hex = Array.from(new Uint8Array(buf), (b) =>
        b.toString(16).padStart(2, '0'),
      ).join('');
      setSha256Output(hex);
    });
    return () => {
      cancelled = true;
    };
  }, [hashInput]);

  return (
    <div className="w-full space-y-6">
      <PageHeader
        kicker={t('pages.toolbox.kicker')}
        title={t('pages.toolbox.title')}
        badge={
          <Badge variant="productive" className="font-mono text-[10px]">
            {t('pages.toolbox.badge')}
          </Badge>
        }
        description={t('pages.toolbox.description')}
      />

      <div className="flex flex-wrap gap-1.5 rounded-xl border border-border bg-card/70 p-2">
        {(
          [
            { id: 'json', labelKey: 'toolsPages.toolbox.tabJson', icon: Braces },
            { id: 'jwt', labelKey: 'toolsPages.toolbox.tabJwt', icon: ShieldCheck },
            { id: 'encoding', labelKey: 'toolsPages.toolbox.tabEncoding', icon: Lock },
            { id: 'timestamp', labelKey: 'toolsPages.toolbox.tabTimestamp', icon: Clock },
            { id: 'crypto', labelKey: 'toolsPages.toolbox.tabCrypto', icon: KeyRound },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                'inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                active
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:bg-elevated hover:text-foreground',
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {t(item.labelKey)}
            </button>
          );
        })}
      </div>

      {tab === 'json' ? (
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
            <CardTitle className="text-sm">{t('toolsPages.toolbox.jsonTitle')}</CardTitle>
            <div className="flex flex-wrap gap-1.5">
              <Button type="button" size="sm" onClick={() => formatJson(2)}>
                {t('toolsPages.toolbox.format2Spaces')}
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => formatJson(2, true)}>
                {t('toolsPages.toolbox.sortKeys')}
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => formatJson(0)}>
                {t('toolsPages.toolbox.minify')}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void copyText(jsonInput, 'JSON')}
              >
                <Copy className="h-3.5 w-3.5" /> {t('common.copy')}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {jsonError ? (
              <p className="rounded-lg border border-[color:var(--danger)]/35 bg-[color:var(--danger)]/10 px-3 py-2 font-mono text-xs text-[color:var(--danger)]">
                {jsonError}
              </p>
            ) : null}
            <textarea
              rows={12}
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              className="w-full rounded-xl border border-border bg-background p-3 font-mono text-xs text-foreground focus:border-primary focus:outline-none"
            />
          </CardContent>
        </Card>
      ) : null}

      {tab === 'jwt' ? (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">{t('toolsPages.toolbox.jwtTitle')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <textarea
              rows={3}
              value={jwtInput}
              onChange={(e) => setJwtInput(e.target.value)}
              placeholder={t('toolsPages.toolbox.jwtPlaceholder')}
              className="w-full rounded-xl border border-border bg-background p-3 font-mono text-xs text-foreground focus:border-primary focus:outline-none"
            />
            {decodedJwt ? (
              'error' in decodedJwt ? (
                <p className="text-xs text-[color:var(--danger)]">{decodedJwt.error}</p>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-foreground">
                      {t('toolsPages.toolbox.jwtHeader')}
                    </p>
                    <pre className="overflow-auto rounded-xl border border-border bg-background p-3 font-mono text-xs text-foreground">
                      {JSON.stringify(decodedJwt.header, null, 2)}
                    </pre>
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-foreground">
                        {t('toolsPages.toolbox.jwtPayload')}
                      </p>
                      {decodedJwt.expired !== null ? (
                        <Badge variant={decodedJwt.expired ? 'distracting' : 'productive'}>
                          {decodedJwt.expired
                            ? t('toolsPages.toolbox.jwtExpired')
                            : t('common.active')}
                        </Badge>
                      ) : null}
                    </div>
                    <pre className="overflow-auto rounded-xl border border-border bg-background p-3 font-mono text-xs text-foreground">
                      {JSON.stringify(decodedJwt.payload, null, 2)}
                    </pre>
                  </div>
                </div>
              )
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {tab === 'encoding' ? (
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
            <CardTitle className="text-sm">{t('toolsPages.toolbox.encodingTitle')}</CardTitle>
            <div className="flex flex-wrap gap-1.5">
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  try {
                    const bytes = new TextEncoder().encode(encInput);
                    setEncOutput(btoa(String.fromCharCode(...bytes)));
                  } catch {
                    toast.error(t('toolsPages.toolbox.encodeFailed'));
                  }
                }}
              >
                {t('toolsPages.toolbox.base64Encode')}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  try {
                    const bytes = Uint8Array.from(atob(encInput.trim()), (c) => c.charCodeAt(0));
                    setEncOutput(new TextDecoder().decode(bytes));
                  } catch {
                    toast.error(t('toolsPages.toolbox.invalidBase64'));
                  }
                }}
              >
                {t('toolsPages.toolbox.base64Decode')}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setEncOutput(encodeURIComponent(encInput))}
              >
                {t('toolsPages.toolbox.urlEncode')}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  try {
                    setEncOutput(decodeURIComponent(encInput));
                  } catch {
                    toast.error(t('toolsPages.toolbox.invalidUrlEncoded'));
                  }
                }}
              >
                {t('toolsPages.toolbox.urlDecode')}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <textarea
              rows={6}
              value={encInput}
              onChange={(e) => setEncInput(e.target.value)}
              placeholder={t('toolsPages.toolbox.inputPlaceholder')}
              className="w-full rounded-xl border border-border bg-background p-3 font-mono text-xs text-foreground focus:border-primary focus:outline-none"
            />
            <div className="relative">
              <textarea
                rows={6}
                readOnly
                value={encOutput}
                placeholder={t('toolsPages.toolbox.outputPlaceholder')}
                className="w-full rounded-xl border border-border bg-elevated/40 p-3 font-mono text-xs text-foreground"
              />
              {encOutput ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="absolute right-2 bottom-2 h-7 text-[11px]"
                  onClick={() =>
                    void copyText(encOutput, t('toolsPages.toolbox.outputCopyLabel'))
                  }
                >
                  <Copy className="h-3 w-3" /> {t('common.copy')}
                </Button>
              ) : null}
            </div>
          </CardContent>
        </Card>
      ) : null}

      {tab === 'timestamp' ? (
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
            <CardTitle className="text-sm">{t('toolsPages.toolbox.timestampTitle')}</CardTitle>
            <Badge variant="outline" className="font-mono text-xs">
              {t('toolsPages.toolbox.nowLabel', { now: nowSec })}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Input
                value={tsInput}
                onChange={(e) => setTsInput(e.target.value)}
                placeholder={t('toolsPages.toolbox.timestampPlaceholder')}
                className="max-w-sm font-mono text-xs"
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setTsInput(String(Math.floor(Date.now() / 1000)))}
              >
                {t('toolsPages.toolbox.useNow')}
              </Button>
            </div>
            {parsedTimestamp ? (
              <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                {[
                  { label: t('toolsPages.toolbox.isoUtc'), value: parsedTimestamp.iso },
                  { label: 'Asia/Manila', value: parsedTimestamp.manila },
                  {
                    label: t('toolsPages.toolbox.unixSeconds'),
                    value: String(parsedTimestamp.unixSec),
                  },
                  {
                    label: t('toolsPages.toolbox.unixMilliseconds'),
                    value: String(parsedTimestamp.unixMs),
                  },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between rounded-xl border border-border bg-elevated/35 p-3"
                  >
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                        {row.label}
                      </p>
                      <p className="mt-0.5 font-mono font-semibold text-foreground">
                        {row.value}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label={t('toolsPages.toolbox.copyAria', { label: row.label })}
                      onClick={() => void copyText(row.value, row.label)}
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                {t('toolsPages.toolbox.invalidTimestamp')}
              </p>
            )}
          </CardContent>
        </Card>
      ) : null}

      {tab === 'crypto' ? (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-sm">{t('toolsPages.toolbox.cryptoTitle')}</CardTitle>
            <Button type="button" size="sm" variant="outline" onClick={generateCryptoValues}>
              <RefreshCw className="h-3.5 w-3.5" /> {t('toolsPages.toolbox.regenerate')}
            </Button>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-elevated/35 p-3">
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    {t('toolsPages.toolbox.uuidV4')}
                  </p>
                  <p className="mt-0.5 truncate font-mono font-semibold text-foreground">
                    {generatedUuid}
                  </p>
                </div>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={t('toolsPages.toolbox.copyUuidAria')}
                  onClick={() => void copyText(generatedUuid, 'UUID')}
                >
                  <Copy className="h-3.5 w-3.5" />
                </Button>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-elevated/35 p-3">
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    {t('toolsPages.toolbox.hexSecretLabel')}
                  </p>
                  <p className="mt-0.5 truncate font-mono font-semibold text-foreground">
                    {generatedSecret}
                  </p>
                </div>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={t('toolsPages.toolbox.copySecretAria')}
                  onClick={() =>
                    void copyText(generatedSecret, t('toolsPages.toolbox.hexSecretCopyLabel'))
                  }
                >
                  <Copy className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Input
                value={hashInput}
                onChange={(e) => setHashInput(e.target.value)}
                placeholder={t('toolsPages.toolbox.sha256Placeholder')}
                className="font-mono text-xs"
              />
              {sha256Output ? (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background p-3">
                  <code className="truncate font-mono text-xs text-primary">{sha256Output}</code>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={t('toolsPages.toolbox.copySha256Aria')}
                    onClick={() => void copyText(sha256Output, 'SHA-256')}
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ) : null}
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
