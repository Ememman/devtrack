import { QueryClient } from '@tanstack/react-query';
import { ApiClientError } from '@/lib/api-client';

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000,
        gcTime: 10 * 60 * 1000,
        refetchOnWindowFocus: false,
        refetchOnReconnect: true,
        retry: (failureCount, error) => {
          // Never retry 4xx client errors (auth/validation/not-found)
          if (error instanceof ApiClientError && error.statusCode >= 400 && error.statusCode < 500) {
            return false;
          }
          return failureCount < 2;
        },
        retryDelay: (attempt) => Math.min(8000, 1000 * 2 ** attempt),
      },
      mutations: {
        retry: 0,
      },
    },
  });
}
