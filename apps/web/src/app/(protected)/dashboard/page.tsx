'use client';

import { Flame } from '@gravity-ui/icons';
import { PageHeader } from '@/components/shared/page-header';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/hooks/use-auth';
import { FoundationOverview } from './_components/foundation-overview';
import { SystemStatusCard } from './_components/system-status-card';

export default function DashboardPage() {
  const { user } = useAuth();

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        title={`Welcome${user?.name ? `, ${user.name}` : ''}`}
        description="Your personal developer journey and desktop productivity workspace."
        actions={
          <Badge variant="default">
            <Flame className="h-3 w-3" />
            Obsidian Ember
          </Badge>
        }
      />

      <SystemStatusCard />
      <FoundationOverview />
    </div>
  );
}
