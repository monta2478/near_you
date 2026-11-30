import { useEffect, useRef } from 'react';

/**
 * usePolling hook:
 * - Polls an async function every intervalMs
 * - Pauses when document.hidden is true
 * - Avoids overlapping calls with an in-flight flag
 * - Cleans up intervals and timers on unmount
 *
 * @param callback Async function to poll
 * @param intervalMs Polling interval in ms (default 5000)
 * @param enabled Whether polling is active (default true)
 */
export const usePolling = (
  callback: () => Promise<void> | void,
  intervalMs = 5000,
  enabled = true
) => {
  const savedCallback = useRef(callback);
  const isExecutingRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  useEffect(() => {
    if (!enabled) {
      if (timerRef.current) clearTimeout(timerRef.current);
      return;
    }

    let isMounted = true;

    const executePoll = async () => {
      if (!isMounted || !enabled) return;

      // Don't poll if document is hidden or if an execution is already in flight
      if (typeof document !== 'undefined' && document.hidden) {
        scheduleNext();
        return;
      }

      if (isExecutingRef.current) {
        scheduleNext();
        return;
      }

      try {
        isExecutingRef.current = true;
        await savedCallback.current();
      } catch (err) {
        // Polling errors handled inside callback
      } finally {
        isExecutingRef.current = false;
        if (isMounted && enabled) {
          scheduleNext();
        }
      }
    };

    const scheduleNext = () => {
      if (!isMounted || !enabled) return;
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(executePoll, intervalMs);
    };

    // Initial immediate invocation
    executePoll();

    // Listen for visibility change so we immediately resume when user returns to tab
    const handleVisibilityChange = () => {
      if (!document.hidden && enabled && isMounted && !isExecutingRef.current) {
        executePoll();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      isMounted = false;
      if (timerRef.current) clearTimeout(timerRef.current);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [intervalMs, enabled]);
};

export default usePolling;
