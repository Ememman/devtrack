'use client';

import { useQuery } from '@tanstack/react-query';
import { dashboardService } from './dashboard.service';

export function useDashboardSystemOverview() {
  return useQuery({
    queryKey: ['dashboard', 'system-overview'],
    queryFn: () => dashboardService.getSystemOverview(),
    refetchInterval: 30_000,
  });
}
