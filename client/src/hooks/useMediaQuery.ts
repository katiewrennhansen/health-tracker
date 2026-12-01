import { useSyncExternalStore } from "react";

/**
 * Whether a CSS media query matches, e.g. `useMediaQuery("(min-width: 768px)")`, re-rendering when
 * it starts or stops matching (such as when the window is resized across a breakpoint).
 */
export const useMediaQuery = (query: string) =>
  useSyncExternalStore(
    (onChange) => {
      const mediaQuery = window.matchMedia(query);
      mediaQuery.addEventListener("change", onChange);
      return () => mediaQuery.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
  );
