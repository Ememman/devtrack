'use client';

import { Lock, Star } from '@gravity-ui/icons';
import { useQuery } from '@tanstack/react-query';
import { PageHeader } from '@/components/shared/page-header';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { devtrackService } from '@/services/devtrack.service';

export default function AchievementsPage() {
  const { data: achievements } = useQuery({
    queryKey: ['achievements'],
    queryFn: () => devtrackService.listAchievements(),
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="Achievements"
        description="Unlocked strictly from verified GitHub contributions, completed projects, and journal consistency."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(achievements ?? []).map((a) => (
          <Card
            key={a.code}
            className={
              a.unlocked
                ? 'border-primary/40 bg-primary/5'
                : 'border-border bg-card/60 opacity-75'
            }
          >
            <CardHeader className="flex flex-row items-start justify-between space-y-0">
              <div className="space-y-1">
                <CardTitle className="flex items-center gap-2 text-sm">
                  {a.unlocked ? (
                    <Star className="h-4 w-4 text-primary" />
                  ) : (
                    <Lock className="h-4 w-4 text-muted-foreground" />
                  )}
                  {a.title}
                </CardTitle>
                <CardDescription className="text-xs">{a.description}</CardDescription>
              </div>
              <Badge variant={a.unlocked ? 'default' : 'neutral'}>
                {a.unlocked ? 'Unlocked' : 'Locked'}
              </Badge>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              <span className="font-mono">{a.progressText}</span>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
