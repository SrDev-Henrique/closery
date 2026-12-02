"use client";

import { useParams, useRouter } from "next/navigation";
import { type ReactNode, Suspense, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

import { StatusSlotContext } from "./RequestSheetStatus";

export {
  RequestSheetStatus,
  RequestSheetStatusSkeleton,
} from "./RequestSheetStatus";

// A casca do preview (README #4 §8, SF-E16). Um SheetContent só; a posição é de CSS e vai pelo
// `side` que o `useIsMobile()` escolhe: no desktop o painel solta das bordas (12 em cima, à direita
// e embaixo, até 540, raio 32, sombra `--shadow-preview` e o anel de hoje); no celular é o bottom
// sheet (preso embaixo, topo a 5%, raio 32 só em cima, a alça). O `cn` troca as classes do mesmo
// `data-[side=...]` do Sheet (`inset-y-0`, `w-3/4`, `border-l`, `sm:max-w-sm`).
const PANEL_CLASS = cn(
  "gap-0 overflow-hidden rounded-[32px] border-0 bg-card text-card-foreground [box-shadow:var(--shadow-preview)] ring-1 ring-foreground/10",
  "data-[side=right]:inset-y-3 data-[side=right]:right-3 data-[side=right]:h-auto data-[side=right]:w-[min(540px,calc(100%-24px))] data-[side=right]:border-l-0 data-[side=right]:sm:max-w-none",
  "data-[side=bottom]:top-[5%] data-[side=bottom]:rounded-b-none data-[side=bottom]:border-t-0",
);

// Detalhe rápido da solicitação: o Sheet da rota interceptada. `open` é constante (o slot só existe
// enquanto a URL é a do detalhe): estado local não reabriria sob a Activity. Fechar = voltar no
// histórico, uma vez só: a trava impede dois router.back() (Escape + Fechar, ou fundo + Escape)
// antes de a navegação terminar, que tirariam a pessoa da tela de baixo.
export function RequestSheet({ children }: { children: ReactNode }) {
  const router = useRouter();
  const isMobile = useIsMobile();
  const closing = useRef(false);
  const [statusSlot, setStatusSlot] = useState<HTMLElement | null>(null);

  // Roda de novo quando a Activity revela o slot outra vez.
  useEffect(() => {
    closing.current = false;
  }, []);

  function handleOpenChange(open: boolean) {
    if (open || closing.current) return;
    closing.current = true;
    router.back();
  }

  return (
    <Sheet open onOpenChange={handleOpenChange}>
      <SheetContent
        side={isMobile ? "bottom" : "right"}
        showCloseButton={false}
        overlayClassName="bg-scrim supports-backdrop-filter:backdrop-blur-none"
        className={PANEL_CLASS}
      >
        <StatusSlotContext.Provider value={statusSlot}>
          <div
            data-slot="request-sheet-handle"
            aria-hidden="true"
            className="flex justify-center pt-2.5 md:hidden"
          >
            <span className="h-[5px] w-10 rounded-[9px] bg-muted-foreground/45" />
          </div>
          <div
            data-slot="request-sheet-bar"
            className="flex items-center justify-between gap-2.5 px-5 pt-3.5 pb-3"
          >
            <div
              ref={setStatusSlot}
              data-slot="request-sheet-status"
              className="flex min-w-0 flex-wrap items-center gap-1.5"
            />
            <SheetClose
              render={
                <Button
                  type="button"
                  variant="accent"
                  size="pill-sm"
                  className="h-10 px-4 max-md:h-11"
                />
              }
            >
              Fechar
            </SheetClose>
          </div>
          {/* `useParams` lê dado de runtime: fora de um Suspense travaria o prerender da rota. O
              fallback é o mesmo corpo, sem a `key`. */}
          <Suspense fallback={<SheetBody>{children}</SheetBody>}>
            <KeyedSheetBody>{children}</KeyedSheetBody>
          </Suspense>
        </StatusSlotContext.Provider>
      </SheetContent>
    </Sheet>
  );
}

const BODY_CLASS =
  "flex min-h-0 flex-1 flex-col gap-7 overflow-y-auto px-5 pt-1 pb-7";

function SheetBody({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <div key={id ?? ""} data-slot="request-sheet-body" className={BODY_CLASS}>
      {children}
    </div>
  );
}

// `key` por id: abrir outra solicitação volta o corpo ao topo; o mesmo id (o router.refresh depois
// de mover) mantém a rolagem e o rascunho (SF-E24).
function KeyedSheetBody({ children }: { children: ReactNode }) {
  const { id } = useParams<{ id?: string }>();
  return <SheetBody id={id}>{children}</SheetBody>;
}
