'use client';

import { SetupHealthChecklist } from '@/components/shared/setup-health-checklist';
import { FoundationOverview } from './_components/foundation-overview';

export default function DashboardPage() {
  return (
    <div className="w-full space-y-6">
      <SetupHealthChecklist />
      <FoundationOverview />
    </div>
  );
}
