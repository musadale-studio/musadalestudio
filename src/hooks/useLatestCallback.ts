import { useCallback, useLayoutEffect, useRef } from "react";

/**
 * Returns a function with a stable identity that always calls the latest `fn`.
 *
 * Use it for "load data" functions defined inside a component that an effect
 * calls: list the returned function in the effect's dependencies (it never
 * changes) next to the values that should actually trigger a reload, e.g.
 *
 *   const load = useLatestCallback(async () => { ... uses id, user ... });
 *   useEffect(() => { load(); }, [id, load]);
 */
export function useLatestCallback<A extends unknown[], R>(fn: (...args: A) => R): (...args: A) => R {
  const ref = useRef(fn);
  useLayoutEffect(() => {
    ref.current = fn;
  });
  return useCallback((...args: A) => ref.current(...args), []);
}
