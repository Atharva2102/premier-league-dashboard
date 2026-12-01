import * as React from "react";

const subscribe = () => () => {};

/** false during SSR and hydration, true once the component is running on the client. */
export function useMounted(): boolean {
  return React.useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
