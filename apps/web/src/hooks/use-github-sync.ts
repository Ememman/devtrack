'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { useToast } from '@/providers/toast-provider';
import { devtrackService } from '@/services/devtrack.service';

const INFLIGHT_KEY = ['github', 'sync-inflight'] as const;
const STATUS_KEY = ['github', 'sync-status'] as const;
const ACTIVE_WINDOW_MS = 4 * 60_000;

interface SyncStatusPayload {
  inProgress?: boolean;
  retryAfterSeconds?: number;
  latest: Record<string, unknown> | null;
}

function isServerSyncActive(data: SyncStatusPayload | undefined): boolean {
  if (!data) return false;
  if (data.inProgress) return true;
  const latest = data.latest;
  if (!latest || latest.status !== 'started') return false;
  const startedAt = typeof latest.startedAt === 'string' ? Date.parse(latest.startedAt) : NaN;
  if (!Number.isFinite(startedAt)) return true;
  return Date.now() - startedAt < ACTIVE_WINDOW_MS;
}

export function useGitHubSync() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const wasSyncingRef = useRef(false);

  const statusQuery = useQuery({
    queryKey: STATUS_KEY,
    queryFn: () => devtrackService.getGitHubSyncStatus() as Promise<SyncStatusPayload>,
    refetchInterval: (query) =>
      isServerSyncActive(query.state.data) ? 4_000 : 20_000,
  });

  const inflightQuery = useQuery({
    queryKey: INFLIGHT_KEY,
    queryFn: async () => false,
    initialData: false,
    staleTime: Infinity,
    gcTime: Infinity,
  });

  const serverSyncing = isServerSyncActive(statusQuery.data);
  const isSyncing = Boolean(inflightQuery.data) || serverSyncing;

  useEffect(() => {
    if (wasSyncingRef.current && !serverSyncing) {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      void queryClient.invalidateQueries({ queryKey: ['activities'] });
      void queryClient.invalidateQueries({ queryKey: ['github'] });
    }
    wasSyncingRef.current = serverSyncing;
  }, [serverSyncing, queryClient]);

  const mutation = useMutation({
    mutationFn: () => devtrackService.syncGitHub(),
    onMutate: () => {
      queryClient.setQueryData(INFLIGHT_KEY, true);
    },
    onSuccess: (res) => {
      if (res.status === 'already_in_progress') {
        toast.info(
          'Syncing in progress',
          res.message || 'A GitHub sync is already running. Please wait for it to finish.',
        );
        void queryClient.invalidateQueries({ queryKey: STATUS_KEY });
        return;
      }
      toast.success('GitHub synced', `${res.recordsProcessed} records processed.`);
      void queryClient.invalidateQueries();
    },
    onError: (err: Error) => {
      toast.toast({
        variant: 'error',
        title: 'Sync failed',
        description: err.message || 'Could not sync GitHub data right now.',
        duration: 7000,
        action: {
          label: 'Retry sync',
          onClick: () => mutation.mutate(),
        },
      });
    },
    onSettled: () => {
      queryClient.setQueryData(INFLIGHT_KEY, false);
      void queryClient.invalidateQueries({ queryKey: STATUS_KEY });
    },
  });

  const requestSync = () => {
    const inflight = queryClient.getQueryData<boolean>(INFLIGHT_KEY);
    if (inflight || serverSyncing || mutation.isPending) {
      const remaining = statusQuery.data?.retryAfterSeconds;
      toast.info(
        'Syncing in progress',
        remaining && remaining > 0
          ? `A GitHub sync is already running (~${remaining}s lock window). Please wait for it to finish.`
          : 'A GitHub sync is already running. Please wait for it to finish.',
      );
      return;
    }
    queryClient.setQueryData(INFLIGHT_KEY, true);
    mutation.mutate();
  };

  return { isSyncing: isSyncing || mutation.isPending, requestSync };
}
