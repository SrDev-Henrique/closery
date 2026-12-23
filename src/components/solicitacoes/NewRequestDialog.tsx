"use client";

import type { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { cn } from "cn";
import { Plus } from "lucide-react";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { SectorChoice } from "@/features/admin/sectors";
import type { HandoverRef } from "@/features/handovers/types";
import type { RequestFormChoices } from "@/features/requests/types";
import { SECTOR_COLOR_BG, type SectorColor } from "@/features/sectors/colors";

import { RequestForm, type RequestFormHandle } from "./RequestForm";

// O gatilho do cabeçalho de Solicitações (SE-E10, medidas.md §1): pílula de 48 (`size="pill"`: Satoshi 16/700,
// ícone de 18) com padding 0 22 0 18 e gap 8; abaixo de 860, círculo de 48 só com o ícone de 20 (o texto vira
// `sr-only`: o nome acessível continua "Nova solicitação").
const HERO_TRIGGER_CLASS =
  "gap-2 pl-[18px] max-md:size-12 max-md:gap-0 max-md:p-0";

// Gatilho "Nova solicitação" + diálogo com o RequestForm. O conteúdo desmonta
// ao fechar, então cada abertura começa com o estado novo (destino padrão,
// descrição vazia, sem itens). Quem fecha é o X do Dialog global, o Esc ou o
// clique fora, menos durante o envio; com a lista de itens aberta, o Esc fecha
// só a lista.
export function NewRequestDialog({
  sectors,
  sector,
  initialSectorId,
  choices,
  originRef,
  trigger = "button",
  triggerVariant = "default",
  triggerClassName,
}: {
  sectors: readonly SectorChoice[] | null;
  // A linha do setor no título; null quando o formulário tem o campo Setor.
  sector: { name: string; color: SectorColor } | null;
  initialSectorId: string;
  choices: RequestFormChoices;
  originRef: HandoverRef | null;
  // "button" é o de hoje (a passagem usa). "hero" é o do cabeçalho da tela: um botão só, com tooltip, e
  // `triggerVariant` e `triggerClassName` não valem para ele.
  trigger?: "button" | "hero";
  // `ghost` é a base sem fundo sobre a qual o chamador desenha o gatilho (a pílula de 44px em `bg-accent`
  // do cartão "Solicitações abertas" da passagem).
  triggerVariant?: "default" | "outline" | "ghost";
  triggerClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const heroRef = useRef<HTMLButtonElement>(null);
  const formRef = useRef<RequestFormHandle>(null);

  function handleOpenChange(
    next: boolean,
    details: DialogPrimitive.Root.ChangeEventDetails,
  ) {
    if (
      !next &&
      (pending ||
        (details.reason === "escape-key" && formRef.current?.dismissPicker()))
    ) {
      details.cancel();
      return;
    }
    setOpen(next);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {trigger === "hero" ? (
        // Sem `DialogTrigger`: o Tooltip e o diálogo não aninham gatilhos. O diálogo é controlado e o foco volta
        // ao botão pelo `finalFocus`.
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                ref={heroRef}
                type="button"
                size="pill"
                aria-haspopup="dialog"
                aria-expanded={open}
                onClick={() => setOpen(true)}
                className={HERO_TRIGGER_CLASS}
              />
            }
          >
            <Plus
              aria-hidden="true"
              strokeWidth={2.4}
              className="size-[18px] max-md:size-5"
            />
            <span className="max-md:sr-only">Nova solicitação</span>
          </TooltipTrigger>
          {/* Com o texto visível (md+) o tooltip repetiria o rótulo: só o círculo do celular o mostra. */}
          <TooltipContent className="md:hidden">
            Nova solicitação
          </TooltipContent>
        </Tooltip>
      ) : (
        <DialogTrigger
          render={
            <Button
              type="button"
              variant={triggerVariant}
              className={triggerClassName}
            />
          }
        >
          <Plus aria-hidden="true" />
          Nova solicitação
        </DialogTrigger>
      )}
      <DialogContent finalFocus={trigger === "hero" ? heroRef : undefined}>
        <DialogHeader className="gap-2">
          <DialogTitle>Nova solicitação</DialogTitle>
          {sector && (
            <p className="flex items-center gap-[7px] text-[14.5px] leading-[normal] font-medium">
              <span
                aria-hidden="true"
                className={cn(
                  "size-[9px] flex-none rounded-full",
                  SECTOR_COLOR_BG[sector.color],
                )}
              />
              <span className="min-w-0 break-words">{sector.name}</span>
            </p>
          )}
          <DialogDescription>
            Ela entra como Solicitada. A equipe do setor move o status até a
            entrega.
          </DialogDescription>
        </DialogHeader>
        <RequestForm
          ref={formRef}
          sectors={sectors}
          initialSectorId={initialSectorId}
          choices={choices}
          originRef={originRef}
          onPendingChange={setPending}
          onCreated={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
