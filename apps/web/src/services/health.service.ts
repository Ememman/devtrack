import type { HealthStatus } from '@devtrack/shared-types';
import { apiRequest } from '@/lib/api-client';

export const healthService = {
  getHealth(): Promise<HealthStatus> {
    return apiRequest<HealthStatus>('/health', {
      method: 'GET',
      skipAuth: true,
    });
  },
};
