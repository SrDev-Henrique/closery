"use client";

import { useEffect } from "react";

// O navegador só rola até `#âncora` se o alvo já está no documento quando a página termina de
// carregar; a seção de comentários chega por streaming (Suspense) e a âncora se perderia. Este
// componente não desenha nada: na montagem, se a URL pede esta âncora, leva a tela até ela.
export function ScrollToHash({ id }: { id: string }) {
  useEffect(() => {
    if (window.location.hash !== `#${id}`) return;
    document.getElementById(id)?.scrollIntoView({ block: "start" });
  }, [id]);
  return null;
}
