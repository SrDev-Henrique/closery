import { cn } from "cn";
import type { ReactNode } from "react";

import { ToastOffsetMarker } from "@/components/app-shell/ToastOffsetMarker";

/**
 * Grade da coluna principal com o rail (Passagem de turno: Preenchendo, Resumo e as duas correções).
 *
 * Decide tudo por CSS, em container query do `@container/main` (a área útil, que inclui o padding de 40):
 * com a área útil a partir de 1080 a grade é `minmax(0,1fr) 340px`, o rail fica `sticky top-5` e a barra
 * some; abaixo, uma coluna: o rail some (`hide`) ou desce para o fim (`stack`) e a barra aparece. Nada
 * mede largura em JS (hidratação, PD-E3). O rail e a barra existem no DOM nas duas larguras e o que não
 * vale fica com `display: none`, que o tira da árvore de acessibilidade; no jsdom (sem CSS) os dois
 * aparecem e os testes escopam por `data-slot`.
 *
 * A barra é filha em fluxo, depois da grade, `sticky`: repousa depois do último campo e não o cobre.
 * `sticky` falha com `overflow` diferente de `visible` em qualquer ancestral
 * (`stickyAncestors.test.ts` guarda o layout do app).
 */
export function RailLayout({
  children,
  rail,
  bar,
  railBelow = "hide",
  className,
}: {
  children: ReactNode;
  rail?: ReactNode;
  bar?: ReactNode;
  railBelow?: "hide" | "stack";
  className?: string;
}) {
  return (
    <div data-slot="rail-layout" className={cn("flex flex-col", className)}>
      <div className="grid grid-cols-1 gap-5 @min-[1080px]/main:grid-cols-[minmax(0,1fr)_340px]">
        <div data-slot="main" className="flex min-w-0 flex-col gap-4">
          {children}
        </div>
        {rail ? (
          <aside
            data-slot="rail"
            className={cn(
              "flex min-w-0 flex-col gap-4 @min-[1080px]/main:sticky @min-[1080px]/main:top-5 @min-[1080px]/main:self-start",
              railBelow === "hide" && "@max-[1079px]/main:hidden",
            )}
          >
            {rail}
          </aside>
        ) : null}
      </div>
      {bar ? (
        <div
          data-slot="bar"
          className="sticky bottom-3 z-20 mt-5 md:bottom-5 @min-[1080px]/main:hidden"
        >
          {bar}
          <ToastOffsetMarker />
        </div>
      ) : null}
    </div>
  );
}
