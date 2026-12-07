import { useEffect, useState } from "react";

/** Returns `value` after it has stopped changing for `delayMs`. */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

/** Sets the browser tab title (helps screen-reader and history navigation). */
export function usePageTitle(title: string): void {
  useEffect(() => {
    document.title = `${title} · PromptVault`;
  }, [title]);
}
