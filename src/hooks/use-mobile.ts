import * as React from "react";

// Celular é abaixo de 860px (C-V3). Mesmo número do `--breakpoint-md` (53,75rem) do globals.css;
// o guarda src/app/themeContrast.test.ts confere os dois.
const MOBILE_BREAKPOINT = 860;
const MOBILE_QUERY = `(max-width: ${MOBILE_BREAKPOINT - 1}px)`;

function subscribe(onChange: () => void) {
  const mql = window.matchMedia(MOBILE_QUERY);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}

export function isMobileViewport() {
  return window.matchMedia(MOBILE_QUERY).matches;
}

export function useIsMobile() {
  return React.useSyncExternalStore(subscribe, isMobileViewport, () => false);
}
