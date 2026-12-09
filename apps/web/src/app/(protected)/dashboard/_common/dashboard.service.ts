import { healthService } from '@/services/health.service';
import type { DashboardSystemOverview } from './dashboard.type';

export const dashboardService = {
  async getSystemOverview(): Promise<DashboardSystemOverview> {
    const health = await healthService.getHealth();
    return { health };
  },
};
