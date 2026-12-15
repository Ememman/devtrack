'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useToast } from '@/providers/toast-provider';
import { devtrackService } from '@/services/devtrack.service';

interface PersistedFocusState {
  activeId: string;
  title: string;
  targetMinutes: number;
  breakMinutes: number;
  running: boolean;
  accumulatedSeconds: number;
  lastResumedAt: number | null;
}

interface FocusTimerContextValue {
  activeId: string | null;
  title: string;
  targetMinutes: number;
  breakMinutes: number;
  elapsedSeconds: number;
  remainingSeconds: number;
  running: boolean;
  isStarting: boolean;
  isEnding: boolean;
  isPipSupported: boolean;
  isPipOpen: boolean;
  setTitle: (title: string) => void;
  setTargetMinutes: (mins: number) => void;
  setBreakMinutes: (mins: number) => void;
  startSession: () => void;
  toggleRunning: () => void;
  completeSession: () => void;
  cancelSession: () => void;
  openPipOverlay: () => Promise<void>;
  closePipOverlay: () => void;
}

const STORAGE_KEY = 'devtrack_active_focus_session';
const COMPANION_FOCUS_URL = 'http://127.0.0.1:47891/focus-timer';

const FocusTimerContext = createContext<FocusTimerContextValue | null>(null);

interface DocumentPiP {
  requestWindow: (opts?: { width?: number; height?: number }) => Promise<Window>;
}

function getDocumentPiP(): DocumentPiP | null {
  if (typeof window === 'undefined') return null;
  const pip = (window as unknown as { documentPictureInPicture?: DocumentPiP })
    .documentPictureInPicture;
  return pip && typeof pip.requestWindow === 'function' ? pip : null;
}

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const m = String(Math.floor(safe / 60)).padStart(2, '0');
  const s = String(safe % 60).padStart(2, '0');
  return `${m}:${s}`;
}

export function FocusTimerProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const toast = useToast();

  const [title, setTitle] = useState('Deep Coding Session');
  const [targetMinutes, setTargetMinutes] = useState(50);
  const [breakMinutes, setBreakMinutes] = useState(10);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [accumulatedSeconds, setAccumulatedSeconds] = useState(0);
  const [lastResumedAt, setLastResumedAt] = useState<number | null>(null);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [isPipOpen, setIsPipOpen] = useState(false);
  const [isPipSupported, setIsPipSupported] = useState(false);

  const pipWindowRef = useRef<Window | null>(null);

  // Hydrate persisted focus session across page navigation / reloads
  useEffect(() => {
    setIsPipSupported(Boolean(getDocumentPiP()));
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as PersistedFocusState;
      if (saved && saved.activeId) {
        setActiveId(saved.activeId);
        setTitle(saved.title || 'Deep Coding Session');
        setTargetMinutes(saved.targetMinutes || 50);
        setBreakMinutes(saved.breakMinutes || 10);
        setRunning(Boolean(saved.running));
        setAccumulatedSeconds(Number(saved.accumulatedSeconds) || 0);
        setLastResumedAt(saved.lastResumedAt ?? null);
      }
    } catch {
      // Ignore malformed storage
    }
  }, []);

  // Persist active session state
  useEffect(() => {
    if (!activeId) {
      window.localStorage.removeItem(STORAGE_KEY);
      return;
    }
    const payload: PersistedFocusState = {
      activeId,
      title,
      targetMinutes,
      breakMinutes,
      running,
      accumulatedSeconds,
      lastResumedAt,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  }, [activeId, title, targetMinutes, breakMinutes, running, accumulatedSeconds, lastResumedAt]);

  // Live 1-second ticker while running
  useEffect(() => {
    if (!running) return;
    setNowTick(Date.now());
    const id = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const elapsedSeconds = useMemo(() => {
    if (!activeId) return 0;
    if (!running || !lastResumedAt) return accumulatedSeconds;
    return accumulatedSeconds + Math.max(0, Math.floor((nowTick - lastResumedAt) / 1000));
  }, [activeId, accumulatedSeconds, lastResumedAt, nowTick, running]);

  const remainingSeconds = Math.max(0, targetMinutes * 60 - elapsedSeconds);

  const closePipOverlay = useCallback(() => {
    if (pipWindowRef.current && !pipWindowRef.current.closed) {
      pipWindowRef.current.close();
    }
    pipWindowRef.current = null;
    setIsPipOpen(false);
  }, []);

  // Sync focus timer state to local Electron Desktop Companion bridge (if running)
  useEffect(() => {
    const pushToCompanion = () => {
      void fetch(COMPANION_FOCUS_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          activeId
            ? {
                active: true,
                title,
                remainingSeconds,
                targetMinutes,
                running,
              }
            : { active: false },
        ),
      }).catch(() => {});
    };

    pushToCompanion();
  }, [activeId, title, remainingSeconds, targetMinutes, running]);

  const startMutation = useMutation({
    mutationFn: () =>
      devtrackService.createFocusSession({
        title: title.trim() || 'Deep Coding Session',
        targetMinutes,
        breakMinutes,
      }),
    onSuccess: (created) => {
      setActiveId(created.id);
      setAccumulatedSeconds(0);
      setLastResumedAt(Date.now());
      setRunning(true);
      toast.success(
        'Focus session started',
        `${targetMinutes}m block for "${title.trim() || 'Deep Coding Session'}".`,
      );
      void queryClient.invalidateQueries({ queryKey: ['focus-sessions'] });
    },
    onError: () => {
      toast.error('Failed to start', 'Could not create focus session.');
    },
  });

  const endMutation = useMutation({
    mutationFn: (status: 'completed' | 'cancelled') =>
      devtrackService.updateFocusSession(activeId!, {
        status,
        actualProductiveSeconds: elapsedSeconds,
      }),
    onSuccess: (_, status) => {
      setRunning(false);
      setActiveId(null);
      setAccumulatedSeconds(0);
      setLastResumedAt(null);
      closePipOverlay();
      if (status === 'completed') {
        toast.success('Focus session completed!', 'Great work staying in flow.');
      } else {
        toast.info('Session cancelled', 'Focus timer has been reset.');
      }
      void queryClient.invalidateQueries({ queryKey: ['focus-sessions'] });
    },
  });

  const toggleRunning = useCallback(() => {
    if (!activeId) return;
    if (running) {
      const now = Date.now();
      const delta = lastResumedAt ? Math.max(0, Math.floor((now - lastResumedAt) / 1000)) : 0;
      setAccumulatedSeconds((prev) => prev + delta);
      setLastResumedAt(null);
      setRunning(false);
    } else {
      setLastResumedAt(Date.now());
      setRunning(true);
    }
  }, [activeId, lastResumedAt, running]);

  const completeSession = useCallback(() => {
    if (!activeId || endMutation.isPending) return;
    endMutation.mutate('completed');
  }, [activeId, endMutation]);

  const cancelSession = useCallback(() => {
    if (!activeId || endMutation.isPending) return;
    endMutation.mutate('cancelled');
  }, [activeId, endMutation]);

  // Keep latest handlers accessible from PiP window buttons
  const actionsRef = useRef({ toggleRunning, completeSession });
  actionsRef.current = { toggleRunning, completeSession };

  const openPipOverlay = useCallback(async () => {
    const pip = getDocumentPiP();
    if (!pip) {
      toast.info(
        'Pop-out overlay requires Chrome or Edge',
        'Use the Electron Desktop Companion for always-on-top desktop overlays.',
      );
      return;
    }

    if (pipWindowRef.current && !pipWindowRef.current.closed) {
      pipWindowRef.current.focus();
      return;
    }

    try {
      const pipWin = await pip.requestWindow({ width: 310, height: 146 });
      pipWindowRef.current = pipWin;
      setIsPipOpen(true);

      const doc = pipWin.document;
      doc.title = 'DevTrack Focus Timer';
      doc.body.style.margin = '0';
      doc.body.style.background = '#111318';
      doc.body.style.color = '#F5F5F5';
      doc.body.style.fontFamily =
        'Inter, system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
      doc.body.style.overflow = 'hidden';

      doc.body.innerHTML = `
        <div style="height:100vh;box-sizing:border-box;padding:12px 14px;display:flex;flex-direction:column;justify-content:space-between;background:linear-gradient(135deg,#111318,#191D24 65%,#3D1B10);border-top:2px solid #FF7133;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <div style="min-width:0;">
              <div style="font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#FF8957;">DEVTRACK FOCUS</div>
              <div id="dt-pip-title" style="font-size:12px;font-weight:600;color:#F5F5F5;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:190px;"></div>
            </div>
            <div id="dt-pip-clock" style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:26px;font-weight:800;letter-spacing:-0.02em;color:#FFFFFF;">00:00</div>
          </div>
          <div style="height:4px;width:100%;border-radius:999px;background:rgba(255,255,255,0.12);overflow:hidden;">
            <div id="dt-pip-bar" style="height:100%;width:0%;background:linear-gradient(90deg,#FF7133,#FF9B6A);transition:width 0.35s ease;"></div>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <span id="dt-pip-status" style="font-size:11px;color:#A0A6B2;">In Flow</span>
            <div style="display:flex;gap:6px;">
              <button id="dt-pip-toggle" style="cursor:pointer;border:1px solid #303641;background:#232832;color:#F5F5F5;border-radius:8px;padding:5px 10px;font-size:11px;font-weight:600;">Pause</button>
              <button id="dt-pip-done" style="cursor:pointer;border:none;background:#FF7133;color:#FFFFFF;border-radius:8px;padding:5px 10px;font-size:11px;font-weight:600;">Done</button>
            </div>
          </div>
        </div>
      `;

      doc.getElementById('dt-pip-toggle')?.addEventListener('click', () => {
        actionsRef.current.toggleRunning();
      });
      doc.getElementById('dt-pip-done')?.addEventListener('click', () => {
        actionsRef.current.completeSession();
      });

      pipWin.addEventListener('pagehide', () => {
        pipWindowRef.current = null;
        setIsPipOpen(false);
      });
    } catch {
      toast.error('Overlay blocked', 'Allow Picture-in-Picture to float the timer.');
    }
  }, [toast]);

  // Keep PiP DOM updated every second
  useEffect(() => {
    const pipWin = pipWindowRef.current;
    if (!pipWin || pipWin.closed) return;
    const doc = pipWin.document;
    const titleEl = doc.getElementById('dt-pip-title');
    const clockEl = doc.getElementById('dt-pip-clock');
    const barEl = doc.getElementById('dt-pip-bar');
    const statusEl = doc.getElementById('dt-pip-status');
    const toggleBtn = doc.getElementById('dt-pip-toggle');

    const totalSec = Math.max(1, targetMinutes * 60);
    const pct = Math.min(100, Math.round((elapsedSeconds / totalSec) * 100));

    if (titleEl) titleEl.textContent = title;
    if (clockEl) clockEl.textContent = formatClock(remainingSeconds);
    if (barEl) barEl.style.width = `${pct}%`;
    if (statusEl) statusEl.textContent = running ? 'In Flow' : 'Paused';
    if (toggleBtn) toggleBtn.textContent = running ? 'Pause' : 'Resume';
  }, [elapsedSeconds, remainingSeconds, running, targetMinutes, title]);

  const value = useMemo<FocusTimerContextValue>(
    () => ({
      activeId,
      title,
      targetMinutes,
      breakMinutes,
      elapsedSeconds,
      remainingSeconds,
      running,
      isStarting: startMutation.isPending,
      isEnding: endMutation.isPending,
      isPipSupported,
      isPipOpen,
      setTitle,
      setTargetMinutes,
      setBreakMinutes,
      startSession: () => startMutation.mutate(),
      toggleRunning,
      completeSession,
      cancelSession,
      openPipOverlay,
      closePipOverlay,
    }),
    [
      activeId,
      title,
      targetMinutes,
      breakMinutes,
      elapsedSeconds,
      remainingSeconds,
      running,
      startMutation,
      endMutation.isPending,
      isPipSupported,
      isPipOpen,
      toggleRunning,
      completeSession,
      cancelSession,
      openPipOverlay,
      closePipOverlay,
    ],
  );

  return (
    <FocusTimerContext.Provider value={value}>{children}</FocusTimerContext.Provider>
  );
}

export function useFocusTimer() {
  const ctx = useContext(FocusTimerContext);
  if (!ctx) {
    throw new Error('useFocusTimer must be used within FocusTimerProvider');
  }
  return ctx;
}
