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
import { devtrackService } from '@/services/devtrack.service';

export default function TechnologiesPage() {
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
        kicker="GitHub"
        title="Technologies"
        backLink={{ href: '/repositories', label: 'Repositories' }}
        quickLinks={[
          { href: '/commits', label: 'Commits' },
          { href: '/wrapped/yearly', label: 'Yearly Wrapped' },
        ]}
        badge={
          technologies ? (
            <Badge variant="outline" className="font-mono text-[11px]">
              {technologies.length} tracked
            </Badge>
          ) : null
        }
        description="Languages, frameworks & tools across your stack."
      />

      <Card className="border-border/80 bg-card/80">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Add Technology / Framework</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          <Input
            placeholder="e.g., Next.js, NestJS, MongoDB, Docker"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="max-w-xs"
          />
          <AnimatedSelect
            value={category}
            onChange={setCategory}
            options={[
              { value: 'language', label: 'Language' },
              { value: 'framework', label: 'Framework' },
              { value: 'library', label: 'Library' },
              { value: 'database', label: 'Database' },
              { value: 'tool', label: 'Tool' },
              { value: 'cloud', label: 'Cloud' },
              { value: 'platform', label: 'Platform' },
            ]}
            className="w-40"
            ariaLabel="Technology category"
          />
          <Button
            type="button"
            disabled={!name.trim() || addMutation.isPending}
            onClick={() => addMutation.mutate()}
          >
            <Plus className="h-4 w-4" /> Add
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
                {tech.source}
              </Badge>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              <CardDescription className="capitalize">{tech.category}</CardDescription>
              <p className="mt-2">
                Tracked occurrences: <strong className="text-foreground">{tech.usageCount}</strong>
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
