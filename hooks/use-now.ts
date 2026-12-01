import * as React from "react";

let snapshot = 0;
const listeners = new Set<() => void>();
const timers = new Map<number, ReturnType<typeof setInterval>>();
const counts = new Map<number, number>();

function tick() {
  snapshot = Date.now();
  for (const l of listeners) l();
}

/**
 * Current time in ms, re-rendering every `intervalMs`. Returns null on the server and until the first
 * client tick, so prerendered output never depends on the clock.
 */
export function useNow(intervalMs = 1000): number | null {
  const subscribe = React.useCallback(
    (cb: () => void) => {
      listeners.add(cb);
      counts.set(intervalMs, (counts.get(intervalMs) ?? 0) + 1);
      if (!timers.has(intervalMs)) timers.set(intervalMs, setInterval(tick, intervalMs));
      if (!snapshot) tick();
      else cb();
      return () => {
        listeners.delete(cb);
        const n = (counts.get(intervalMs) ?? 1) - 1;
        counts.set(intervalMs, n);
        if (n <= 0) {
          clearInterval(timers.get(intervalMs));
          timers.delete(intervalMs);
          counts.delete(intervalMs);
        }
      };
    },
    [intervalMs],
  );
  const value = React.useSyncExternalStore(
    subscribe,
    () => snapshot,
    () => 0,
  );
  return value || null;
}
