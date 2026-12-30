'use client';

import {
  Check,
  Code2,
  Copy,
  Download,
  Pin,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { AnimatedSelect } from '@/components/ui/animated-select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { useI18n } from '@/providers/i18n-provider';
import { useToast } from '@/providers/toast-provider';

interface SnippetItem {
  id: string;
  title: string;
  language: string;
  code: string;
  tags: string[];
  pinned: boolean;
  updatedAt: string;
}

const STORAGE_KEY = 'devtrack_snippets_vault_v1';

const LANGUAGES = [
  'typescript',
  'bash',
  'powershell',
  'git',
  'sql',
  'mongodb',
  'docker',
  'json',
  'css',
] as const;

const STARTER_SNIPPETS: Omit<SnippetItem, 'id' | 'updatedAt'>[] = [
  {
    title: 'Undo last Git commit (keep staged changes)',
    language: 'git',
    code: 'git reset --soft HEAD~1',
    tags: ['git', 'undo'],
    pinned: true,
  },
  {
    title: 'Kill process on Windows port (PowerShell)',
    language: 'powershell',
    code: 'Get-NetTCPConnection -LocalPort 3000 | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }',
    tags: ['windows', 'port'],
    pinned: false,
  },
  {
    title: 'Prune unused Docker containers & images',
    language: 'docker',
    code: 'docker system prune -af --volumes',
    tags: ['docker', 'cleanup'],
    pinned: false,
  },
  {
    title: 'MongoDB find duplicates aggregation',
    language: 'mongodb',
    code: `db.collection.aggregate([\n  { $group: { _id: "$email", count: { $sum: 1 } } },\n  { $match: { count: { $gt: 1 } } }\n])`,
    tags: ['mongo', 'query'],
    pinned: false,
  },
];

export default function SnippetsVaultPage() {
  const { t } = useI18n();
  const toast = useToast();
  const importRef = useRef<HTMLInputElement>(null);
  const [snippets, setSnippets] = useState<SnippetItem[]>([]);
  const [search, setSearch] = useState('');
  const [langFilter, setLangFilter] = useState('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState('');
  const [language, setLanguage] = useState<string>('typescript');
  const [tagsInput, setTagsInput] = useState('');
  const [code, setCode] = useState('');

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SnippetItem[];
        if (Array.isArray(parsed)) setSnippets(parsed);
      }
    } catch {
      // ignore corrupt storage
    }
  }, []);

  const persist = (next: SnippetItem[]) => {
    setSnippets(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore quota errors
    }
  };

  const handleAdd = () => {
    if (!title.trim() || !code.trim()) return;
    const item: SnippetItem = {
      id:
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Date.now()}`,
      title: title.trim(),
      language,
      code,
      tags: tagsInput
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean),
      pinned: false,
      updatedAt: new Date().toISOString(),
    };
    persist([item, ...snippets]);
    setTitle('');
    setTagsInput('');
    setCode('');
    setShowForm(false);
    toast.success(
      t('toolsPages.snippets.toastSavedTitle'),
      t('toolsPages.snippets.toastSavedDesc', { title: item.title }),
    );
  };

  const handleLoadStarters = () => {
    const now = new Date().toISOString();
    const created: SnippetItem[] = STARTER_SNIPPETS.map((s, idx) => ({
      ...s,
      id: `starter-${Date.now()}-${idx}`,
      updatedAt: now,
    }));
    persist([...created, ...snippets]);
    toast.success(
      t('toolsPages.snippets.toastStartersTitle'),
      t('toolsPages.snippets.toastStartersDesc', { count: created.length }),
    );
  };

  const handleCopy = async (item: SnippetItem) => {
    try {
      await navigator.clipboard.writeText(item.code);
      setCopiedId(item.id);
      toast.success(t('toolsPages.snippets.toastCopiedTitle'), item.title);
      setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 1800);
    } catch {
      toast.error(
        t('toolsPages.snippets.toastCopyFailedTitle'),
        t('toolsPages.snippets.toastCopyFailedDesc'),
      );
    }
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(snippets, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `devtrack-snippets-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as SnippetItem[];
        if (!Array.isArray(parsed)) throw new Error('Invalid JSON');
        const valid = parsed.filter((s) => s?.title && s?.code);
        persist([...valid, ...snippets]);
        toast.success(
          t('toolsPages.snippets.toastImportedTitle'),
          t('toolsPages.snippets.toastImportedDesc', { count: valid.length }),
        );
      } catch {
        toast.error(
          t('toolsPages.snippets.toastImportFailedTitle'),
          t('toolsPages.snippets.toastImportFailedDesc'),
        );
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return snippets
      .filter((s) => {
        if (langFilter !== 'all' && s.language !== langFilter) return false;
        if (!q) return true;
        return (
          s.title.toLowerCase().includes(q) ||
          s.code.toLowerCase().includes(q) ||
          s.language.toLowerCase().includes(q) ||
          s.tags.some((t) => t.includes(q))
        );
      })
      .sort((a, b) => Number(b.pinned) - Number(a.pinned));
  }, [snippets, search, langFilter]);

  return (
    <div className="w-full space-y-6">
      <PageHeader
        kicker={t('pages.snippets.kicker')}
        title={t('pages.snippets.title')}
        badge={
          <Badge variant="outline" className="font-mono text-[11px]">
            {t('common.savedCount', { count: snippets.length })}
          </Badge>
        }
        description={t('pages.snippets.description')}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={importRef}
              type="file"
              accept="application/json"
              onChange={handleImport}
              className="hidden"
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => importRef.current?.click()}
            >
              <Upload className="h-3.5 w-3.5" /> {t('toolsPages.snippets.importBtn')}
            </Button>
            {snippets.length > 0 ? (
              <Button type="button" size="sm" variant="outline" onClick={handleExport}>
                <Download className="h-3.5 w-3.5" /> {t('toolsPages.snippets.exportBtn')}
              </Button>
            ) : null}
            <Button type="button" size="sm" onClick={() => setShowForm((v) => !v)}>
              <Plus className="h-3.5 w-3.5" /> {t('toolsPages.snippets.newSnippet')}
            </Button>
          </div>
        }
      />

      {showForm ? (
        <Card className="border-primary/40">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">{t('toolsPages.snippets.createTitle')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Input
                placeholder={t('toolsPages.snippets.titlePlaceholder')}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="sm:col-span-2"
              />
              <AnimatedSelect
                value={language}
                onChange={setLanguage}
                options={LANGUAGES.map((l) => ({ value: l, label: l }))}
                ariaLabel={t('toolsPages.snippets.languageAriaLabel')}
                className="w-full"
              />
            </div>
            <Input
              placeholder={t('toolsPages.snippets.tagsPlaceholder')}
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
            />
            <textarea
              rows={5}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder={t('toolsPages.snippets.codePlaceholder')}
              className="w-full rounded-xl border border-border bg-background p-3 font-mono text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <Button type="button" size="sm" variant="outline" onClick={() => setShowForm(false)}>
                {t('common.cancel')}
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={!title.trim() || !code.trim()}
                onClick={handleAdd}
              >
                {t('toolsPages.snippets.saveSnippet')}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Search & Language Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card/70 p-3">
        <div className="relative min-w-56 flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t('toolsPages.snippets.searchPlaceholder')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {['all', ...LANGUAGES].map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => setLangFilter(lang)}
              className={cn(
                'cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium capitalize transition-colors',
                langFilter === lang
                  ? 'border-primary bg-primary/14 text-primary'
                  : 'border-border bg-elevated/50 text-muted-foreground hover:text-foreground',
              )}
            >
              {lang === 'all' ? t('toolsPages.snippets.filterAll') : lang}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/15 text-primary">
              <Code2 className="h-5 w-5" />
            </div>
            <p className="text-sm font-medium text-foreground">
              {snippets.length === 0
                ? t('toolsPages.snippets.emptyVault')
                : t('toolsPages.snippets.noMatches')}
            </p>
            {snippets.length === 0 ? (
              <div className="flex flex-wrap justify-center gap-2">
                <Button type="button" size="sm" onClick={handleLoadStarters}>
                  {t('toolsPages.snippets.loadStarters')}
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setShowForm(true)}>
                  {t('toolsPages.snippets.createFirst')}
                </Button>
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filtered.map((item) => (
            <Card
              key={item.id}
              className={cn(
                'flex flex-col justify-between transition-all hover:border-primary/45',
                item.pinned && 'border-primary/40 bg-gradient-to-br from-card to-primary/[0.04]',
              )}
            >
              <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <CardTitle className="truncate text-sm">{item.title}</CardTitle>
                    <Badge variant="outline" className="font-mono text-[10px] uppercase">
                      {item.language}
                    </Badge>
                  </div>
                  {item.tags.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {item.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded bg-elevated px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={
                      item.pinned
                        ? t('toolsPages.snippets.unpinAria')
                        : t('toolsPages.snippets.pinAria')
                    }
                    onClick={() =>
                      persist(
                        snippets.map((s) =>
                          s.id === item.id ? { ...s, pinned: !s.pinned } : s,
                        ),
                      )
                    }
                  >
                    <Pin
                      className={cn(
                        'h-3.5 w-3.5',
                        item.pinned ? 'text-primary' : 'text-muted-foreground',
                      )}
                    />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={t('toolsPages.snippets.copyAria', { title: item.title })}
                    onClick={() => void handleCopy(item)}
                  >
                    {copiedId === item.id ? (
                      <Check className="h-3.5 w-3.5 text-[color:var(--success)]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={t('toolsPages.snippets.deleteAria', { title: item.title })}
                    onClick={() => {
                      persist(snippets.filter((s) => s.id !== item.id));
                      toast.info(t('toolsPages.snippets.toastDeleted'));
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-[color:var(--danger)]" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <pre className="max-h-48 overflow-auto rounded-xl border border-border bg-background/85 p-3 font-mono text-xs leading-relaxed text-foreground">
                  {item.code}
                </pre>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
