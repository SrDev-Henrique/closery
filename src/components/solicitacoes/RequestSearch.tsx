"use client";

import { cn } from "cn";
import { Search, X } from "lucide-react";
import { useRef, useState } from "react";

import { PressButton } from "@/components/motion/PressButton";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  SEARCH_DEBOUNCE_MS,
  SEARCH_MAX_LENGTH,
} from "@/features/requests/limits";
import { normalizeSearch } from "@/features/requests/search";
import { useDebouncedCommit } from "@/hooks/useDebouncedCommit";
import { PRESS_SCALE_ICON } from "@/lib/motion";

import { useRequestsScope } from "./RequestsScope";

/**
 * A busca de Solicitações (spec §6.2, SE-E8): uma pílula `card` de 300×44 (100%×48 no celular) que lê e
 * escreve pelo `RequestsScope`. O texto é local; depois de `SEARCH_DEBOUNCE_MS` sem digitar, vai à URL por
 * `apply` (`router.replace`, sem rolar a página, de volta à primeira página). Enter envia na hora; o X
 * limpa na hora e devolve o foco ao campo. A busca não conta no contador de filtros (SO-D2).
 */
export function RequestSearch({ className }: { className?: string }) {
  const { filters, apply } = useRequestsScope();
  const inputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(filters.search);

  // A URL manda (o padrão do React de ajustar o estado durante o render, sem efeito): quando a busca do
  // escopo muda por fora (Limpar filtros, a pílula, o servidor) o campo a acompanha, a não ser que o
  // texto já normalize para esse valor ("rede " continua "rede ", a pessoa ainda está digitando).
  const [seen, setSeen] = useState(filters.search);
  if (seen !== filters.search) {
    setSeen(filters.search);
    if (normalizeSearch(text) !== filters.search) setText(filters.search);
  }

  const dirty = normalizeSearch(text) !== filters.search;
  const { flush, cancel } = useDebouncedCommit(
    text,
    () => apply({ search: normalizeSearch(text) }),
    SEARCH_DEBOUNCE_MS,
    dirty,
  );

  function clear() {
    cancel();
    setText("");
    if (filters.search !== "") apply({ search: "" });
    // O X some com o texto: sem isto o foco se perderia.
    inputRef.current?.focus();
  }

  return (
    <div
      data-slot="request-search"
      className={cn(
        "flex h-11 w-[300px] items-center gap-2.5 rounded-full bg-card pr-4 pl-4 has-[input:focus]:ring-2 has-[input:focus]:ring-ring max-md:h-12 max-md:w-full",
        className,
      )}
    >
      <label className="flex min-w-0 flex-1 items-center gap-2.5 self-stretch">
        <Search
          aria-hidden="true"
          strokeWidth={2.2}
          className="size-[17px] flex-none text-muted-foreground"
        />
        <input
          ref={inputRef}
          type="search"
          aria-label="Busca"
          placeholder="Descrição ou destino"
          maxLength={SEARCH_MAX_LENGTH}
          autoComplete="off"
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            if (dirty) flush();
            else cancel();
          }}
          className="min-w-0 flex-1 self-stretch appearance-none border-0 bg-transparent p-0 text-[15px] leading-[normal] text-foreground outline-none placeholder:text-muted-foreground max-md:text-base [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
        />
      </label>
      {text !== "" && (
        <Tooltip>
          <TooltipTrigger
            render={
              <PressButton
                type="button"
                aria-label="Limpar busca"
                onClick={clear}
                pressScale={PRESS_SCALE_ICON}
                className="-mr-1.5 flex size-7 flex-none items-center justify-center rounded-full outline-none focus-visible:outline-solid focus-visible:ring-2 focus-visible:ring-ring max-md:-mr-3.5 max-md:size-11"
              >
                <span className="flex size-7 items-center justify-center rounded-full bg-accent">
                  <X aria-hidden="true" strokeWidth={2.6} className="size-3" />
                </span>
              </PressButton>
            }
          />
          <TooltipContent>Limpar busca</TooltipContent>
        </Tooltip>
      )}
    </div>
  );
}
