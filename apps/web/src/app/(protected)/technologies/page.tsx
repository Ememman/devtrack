'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Cpu, Plus } from '@gravity-ui/icons';
import { useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { AnimatedSelect } from '@/components/ui/animated-select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useI18n } from '@/providers/i18n-provider';
import { devtrackService } from '@/services/devtrack.service';

export default function TechnologiesPage() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [category, setCategory] = useState('framework');

  const { data: technologies } = useQuery({
    queryKey: ['technologies'],
    queryFn: () => devtrackService.listTechnologies(),
  });

  const addMutation = useMutation({
    mutationFn: () => devtrackService.addTechnology(name, category),
    onSuccess: () => {
      setName('');
      void queryClient.invalidateQueries({ queryKey: ['technologies'] });
    },
  });

  return (
    <div className="w-full space-y-6">
      <PageHeader
        kicker={t('pages.technologies.kicker')}
        title={t('pages.technologies.title')}
        badge={
          technologies ? (
            <Badge variant="outline" className="font-mono text-[11px]">
              {t('common.trackedCount', { count: technologies.length })}
            </Badge>
          ) : null
        }
        description={t('pages.technologies.description')}
      />

      <Card className="border-border/80 bg-card/80">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">{t('codePages.technologies.addTitle')}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          <Input
            placeholder={t('codePages.technologies.namePlaceholder')}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="max-w-xs"
          />
          <AnimatedSelect
            value={category}
            onChange={setCategory}
            options={[
              { value: 'language', label: t('codePages.technologies.categories.language') },
              { value: 'framework', label: t('codePages.technologies.categories.framework') },
              { value: 'library', label: t('codePages.technologies.categories.library') },
              { value: 'database', label: t('codePages.technologies.categories.database') },
              { value: 'tool', label: t('codePages.technologies.categories.tool') },
              { value: 'cloud', label: t('codePages.technologies.categories.cloud') },
              { value: 'platform', label: t('codePages.technologies.categories.platform') },
            ]}
            className="w-40"
            ariaLabel={t('codePages.technologies.categoryAria')}
          />
          <Button
            type="button"
            disabled={!name.trim() || addMutation.isPending}
            onClick={() => addMutation.mutate()}
          >
            <Plus className="h-4 w-4" /> {t('codePages.technologies.addButton')}
          </Button>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {(technologies ?? []).map((tech) => (
          <Card
            key={tech.id}
            className="border-border/70 bg-card/80 transition-all hover:-translate-y-0.5 hover:border-primary/45 hover:shadow-md"
          >
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Cpu className="h-4 w-4 text-primary" />
                {tech.name}
              </CardTitle>
              <Badge variant={tech.source === 'github' ? 'development' : 'wrapped'}>
                {tech.source === 'github' || tech.source === 'manual'
                  ? t(`codePages.technologies.sources.${tech.source}`)
                  : tech.source}
              </Badge>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              <CardDescription>
                {['language', 'framework', 'library', 'database', 'tool', 'cloud', 'platform'].includes(
                  tech.category,
                )
                  ? t(`codePages.technologies.categories.${tech.category}`)
                  : tech.category}
              </CardDescription>
              <p className="mt-2">
                {t('codePages.technologies.trackedOccurrences')}{' '}
                <strong className="text-foreground">{tech.usageCount}</strong>
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
