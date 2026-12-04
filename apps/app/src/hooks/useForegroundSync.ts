import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { IS_WEB } from '../services/api';

interface ForegroundSyncOptions {
  intervalMs?: number;
  minFocusGapMs?: number;
}

const DEFAULT_INTERVAL_MS = 25_000;
const DEFAULT_MIN_FOCUS_GAP_MS = 3_000;

/**
 * Runs a silent sync callback whenever the app/tab returns to the foreground
 * and on a gentle foreground-only interval. Stops all timers while hidden or
 * backgrounded, deduplicates rapid focus/visibility events, and never overlaps
 * in-flight requests.
 */
export function useForegroundSync(
  enabled: boolean,
  onSync: () => Promise<void> | void,
  options?: ForegroundSyncOptions
) {
  const intervalMs = options?.intervalMs ?? DEFAULT_INTERVAL_MS;
  const minFocusGapMs = options?.minFocusGapMs ?? DEFAULT_MIN_FOCUS_GAP_MS;

  const onSyncRef = useRef(onSync);
  onSyncRef.current = onSync;

  useEffect(() => {
    if (!enabled) return;

    let disposed = false;
    let inFlight = false;
    let lastSyncAt = Date.now();
    let timer: ReturnType<typeof setInterval> | null = null;

    const isForeground = (): boolean => {
      if (IS_WEB) {
        return typeof document === 'undefined' || document.visibilityState !== 'hidden';
      }
      return AppState.currentState === 'active';
    };

    const isOnline = (): boolean => {
      if (!IS_WEB || typeof navigator === 'undefined') return true;
      return navigator.onLine !== false;
    };

    const stopTimer = () => {
      if (timer !== null) {
        clearInterval(timer);
        timer = null;
      }
    };

    const restartTimer = () => {
      stopTimer();
      if (disposed || !isForeground()) return;
      timer = setInterval(() => {
        void runSync(false);
      }, intervalMs);
    };

    const startTimerIfStopped = () => {
      if (timer === null) restartTimer();
    };

    const runSync = async (respectMinGap: boolean) => {
      if (disposed || inFlight || !isForeground() || !isOnline()) return;
      if (respectMinGap && Date.now() - lastSyncAt < minFocusGapMs) return;

      inFlight = true;
      lastSyncAt = Date.now();
      try {
        await onSyncRef.current();
      } finally {
        inFlight = false;
        if (!disposed && isForeground()) {
          restartTimer();
        }
      }
    };

    if (IS_WEB) {
      if (isForeground()) restartTimer();

      const handleVisibilityChange = () => {
        if (isForeground()) {
          startTimerIfStopped();
          void runSync(true);
        } else {
          stopTimer();
        }
      };

      const handleFocus = () => {
        if (!isForeground()) return;
        startTimerIfStopped();
        void runSync(true);
      };

      const handleOnline = () => {
        if (!isForeground()) return;
        startTimerIfStopped();
        void runSync(false);
      };

      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', handleVisibilityChange);
      }
      if (typeof window !== 'undefined') {
        window.addEventListener('focus', handleFocus);
        window.addEventListener('online', handleOnline);
      }

      return () => {
        disposed = true;
        stopTimer();
        if (typeof document !== 'undefined') {
          document.removeEventListener('visibilitychange', handleVisibilityChange);
        }
        if (typeof window !== 'undefined') {
          window.removeEventListener('focus', handleFocus);
          window.removeEventListener('online', handleOnline);
        }
      };
    }

    let wasActive = AppState.currentState === 'active';
    if (wasActive) restartTimer();

    const subscription = AppState.addEventListener('change', (nextState) => {
      const isNowActive = nextState === 'active';
      const becameActive = isNowActive && !wasActive;
      wasActive = isNowActive;

      if (isNowActive) {
        startTimerIfStopped();
        if (becameActive) {
          void runSync(true);
        }
      } else {
        stopTimer();
      }
    });

    return () => {
      disposed = true;
      stopTimer();
      subscription.remove();
    };
  }, [enabled, intervalMs, minFocusGapMs]);
}
