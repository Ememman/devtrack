'use client';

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
        actions={<Badge variant="development">Phase 1 — Foundation</Badge>}
      />

      <SystemStatusCard />
      <FoundationOverview />
    </div>
  );
}
