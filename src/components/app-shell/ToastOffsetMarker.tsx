"use client";

import { useEffect, useRef } from "react";

// O Toaster é global e mora fora do `@container/main`: ele lê o deslocamento de baixo de `--toast-offset`
// (ui/sonner.tsx). A barra fixa põe esta marca dentro dela; depois da hidratação a marca observa a caixa
// do pai (a região `bar`) e grava `--toast-offset` no <html> enquanto a barra tem caixa. Com `display:
// none` (desktop largo) a caixa é 0 e a variável é apagada. Nunca decide layout: só lê (PD-E3, PD-E4).
export const TOAST_OFFSET_VAR = "--toast-offset";
export const TOAST_OFFSET_WITH_BAR = "96px";

export function ToastOffsetMarker() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const bar = ref.current?.parentElement;
    if (!bar || typeof ResizeObserver === "undefined") return;
    const root = document.documentElement;

    const observer = new ResizeObserver((entries) => {
      const box = entries.at(-1)?.contentRect;
      const visible = box !== undefined && box.width > 0 && box.height > 0;
      if (visible)
        root.style.setProperty(TOAST_OFFSET_VAR, TOAST_OFFSET_WITH_BAR);
      else root.style.removeProperty(TOAST_OFFSET_VAR);
    });
    observer.observe(bar);

    return () => {
      observer.disconnect();
      root.style.removeProperty(TOAST_OFFSET_VAR);
    };
  }, []);

  return <span ref={ref} hidden data-slot="toast-offset-marker" />;
}
