"use client";

import { Copy } from "lucide-react";
import { type ReactNode, useEffect, useRef } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useShareLink } from "./useShareLink";

// O bloco de um link que aparece uma vez só (o do convite e o da nova senha), dentro de um modal: o campo
// somente leitura com o botão de copiar, a nota, "Copiar link" e "Compartilhar" (só com `navigator.share`),
// e o que mais vier em `children` ("Gerar outro convite"). O campo seleciona tudo ao focar. O botão de ícone
// do campo se chama "Copiar o link": o "Copiar link" do texto continua único na tela. `autoFocusCopy` leva o
// foco ao "Copiar link" ao montar: o convite troca o formulário (que tinha o foco) por este bloco.
export function LinkShareBlock({
  url,
  fieldLabel,
  note,
  shareTitle,
  shareText,
  autoFocusCopy = false,
  children,
}: {
  url: string;
  /** O nome acessível do campo ("Link do convite", "Link para copiar"). */
  fieldLabel: string;
  note: ReactNode;
  shareTitle: string;
  shareText: string;
  autoFocusCopy?: boolean;
  children?: ReactNode;
}) {
  const { canShare, copy, share } = useShareLink({
    url,
    shareTitle,
    shareText,
  });

  const copyRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (autoFocusCopy) copyRef.current?.focus();
  }, [autoFocusCopy]);

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex min-w-0 items-center gap-2 rounded-[18px] bg-accent py-2 pr-2 pl-4 has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-foreground">
        <Input
          readOnly
          value={url}
          aria-label={fieldLabel}
          onFocus={(event) => event.currentTarget.select()}
          className="h-11 flex-1 truncate border-0 bg-transparent px-0 font-mono text-base leading-[normal] focus-visible:border-0 focus-visible:ring-0 md:text-sm dark:bg-transparent"
        />
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="surface"
                size="icon-pill"
                aria-label="Copiar o link"
                onClick={copy}
              />
            }
          >
            <Copy aria-hidden="true" />
          </TooltipTrigger>
          <TooltipContent side="bottom">Copiar</TooltipContent>
        </Tooltip>
      </div>
      <p className="text-[14.5px] leading-[1.5] text-muted-foreground">
        {note}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          ref={copyRef}
          type="button"
          size="pill-md"
          className="min-w-0 flex-1"
          onClick={copy}
        >
          Copiar link
        </Button>
        {canShare && (
          <Button
            type="button"
            variant="accent"
            size="pill-md"
            className="min-w-0 flex-1"
            onClick={share}
          >
            Compartilhar
          </Button>
        )}
      </div>
      {children}
    </div>
  );
}
