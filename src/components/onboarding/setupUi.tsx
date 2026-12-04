"use client";

import { type LucideIcon, PowerOff, Trash2 } from "lucide-react";
import { type KeyboardEvent, type ReactNode, useId, useRef } from "react";

import { rovingTarget } from "@/components/profile/roving";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { SetupSector } from "@/features/onboarding/snapshot";
import { SECTOR_COLOR_BG, type SectorColor } from "@/features/sectors/colors";
import { cn } from "@/lib/utils";

import { useTour } from "./tourContext";

// As peças que as etapas da Configuração repartem: a bolinha do setor, o botão redondo de ação de linha, o
// vazio tracejado e as abas de setor de Turnos e Itens.

/** A bolinha da cor do setor (a cor nunca é a única pista: o nome vem ao lado). */
export function SectorDot({
  color,
  className,
}: {
  color: SectorColor;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      data-slot="sector-dot"
      className={cn(
        "size-3.5 flex-none rounded-full border border-foreground/20",
        SECTOR_COLOR_BG[color],
        className,
      )}
    />
  );
}

// O botão redondo de ação de linha em três peles: `solid` (40px, fundo `accent`, nos cartões das etapas),
// `ghost` (34px, sem fundo, nas linhas compactas da Revisão) e `on-pastel` (36px, fundo translúcido da tinta,
// no cabeçalho colorido do setor). Todas ficam com 44px no celular (alvo de toque).
const APPEARANCE = {
  solid: { variant: "accent", size: "size-10 max-md:size-11" },
  ghost: { variant: "ghost", size: "size-[34px] max-md:size-11" },
  "on-pastel": {
    variant: "on-pastel-secondary",
    size: "size-9 max-md:size-11",
  },
} as const;

// A exclusão leva a tinta de perigo (no hover, o fundo `danger`). Sobre o pastel a tinta é a do próprio cartão.
const DANGER_CLASS =
  "text-danger-foreground hover:bg-danger hover:brightness-100";

/**
 * O botão redondo de ação de linha (Editar, Excluir...): só com ícone, então leva `aria-label` e tooltip com o
 * mesmo texto.
 */
export function RowIconButton({
  label,
  icon: Icon,
  onClick,
  tone = "default",
  appearance = "solid",
  disabled,
  className,
}: {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
  tone?: "default" | "danger";
  appearance?: keyof typeof APPEARANCE;
  disabled?: boolean;
  className?: string;
}) {
  const skin = APPEARANCE[appearance];
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type="button"
            variant={skin.variant}
            size="icon-pill"
            aria-label={label}
            disabled={disabled}
            onClick={onClick}
            className={cn(
              skin.size,
              tone === "danger" && appearance !== "on-pastel" && DANGER_CLASS,
              className,
            )}
          />
        }
      >
        <Icon aria-hidden="true" strokeWidth={2.2} className="size-4" />
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

/**
 * O botão de tirar um registro de uso: "Excluir {nome}" na Configuração e "Desativar {nome}" no tour da demonstração
 * (depois da configuração nada se exclui). É o `RowIconButton` com o rótulo e o ícone do modo; o que o clique faz
 * (o modal de excluir ou o de desativar) é de quem o chama.
 */
export function RemoveRowButton({
  name,
  appearance,
  onClick,
}: {
  name: string;
  appearance?: keyof typeof APPEARANCE;
  onClick: () => void;
}) {
  const tour = useTour() !== null;
  return (
    <RowIconButton
      label={`${tour ? "Desativar" : "Excluir"} ${name}`}
      icon={tour ? PowerOff : Trash2}
      tone={tour ? "default" : "danger"}
      appearance={appearance}
      onClick={onClick}
    />
  );
}

/** O estado vazio: borda tracejada, o texto e, se houver, a ação (o "Copiar os turnos de ..."). */
export function SetupEmpty({
  children,
  action,
}: {
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div
      data-slot="setup-empty"
      className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] border-[1.5px] border-dashed border-input px-5 py-[18px] text-[15px] leading-normal text-muted-foreground"
    >
      <p className="min-w-0 flex-1 text-pretty">{children}</p>
      {action}
    </div>
  );
}

type SectorTabsProps = {
  sectors: readonly SetupSector[];
  selectedId: string | null;
  onSelect: (sectorId: string) => void;
  /** O número do contador de cada aba (turnos ou itens do setor). */
  countOf: (sector: SetupSector) => number;
  /** O texto oculto do contador: "3 turnos". */
  countLabel: (count: number) => string;
  /** O nome acessível do grupo de abas. */
  label: string;
  children: ReactNode;
};

/**
 * As abas de setor de Turnos e Itens: pílulas de 44px com a bolinha da cor, o nome e um contador (que fica em
 * perigo quando o setor tem 0). Abas de verdade (`tablist`, `tab`, `tabpanel`) com as setas, Home e End, que
 * ativam ao mover o foco. Com muitos setores a fila rola na horizontal. O painel é o `children`.
 */
export function SectorTabs({
  sectors,
  selectedId,
  onSelect,
  countOf,
  countLabel,
  label,
  children,
}: SectorTabsProps) {
  const uid = useId();
  const refs = useRef(new Map<string, HTMLButtonElement>());
  const tabId = (id: string) => `${uid}-tab-${id}`;
  const panelId = `${uid}-panel`;

  function handleKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    const next = rovingTarget(
      event.key,
      index,
      sectors.map(() => false),
      "horizontal",
    );
    if (next === null) return;
    event.preventDefault();
    const target = sectors[next];
    if (!target) return;
    onSelect(target.id);
    refs.current.get(target.id)?.focus();
  }

  return (
    <>
      <div
        role="tablist"
        aria-label={label}
        data-slot="sector-tabs"
        className="relative -mx-1 flex gap-2 overflow-x-auto px-1 py-1 [scrollbar-width:none]"
      >
        {sectors.map((sector, index) => {
          const selected = sector.id === selectedId;
          const count = countOf(sector);
          return (
            <button
              key={sector.id}
              ref={(node) => {
                if (node) refs.current.set(sector.id, node);
                else refs.current.delete(sector.id);
              }}
              type="button"
              role="tab"
              id={tabId(sector.id)}
              aria-selected={selected}
              aria-controls={panelId}
              tabIndex={selected ? 0 : -1}
              onClick={() => onSelect(sector.id)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={cn(
                "inline-flex h-11 flex-none items-center gap-2.5 rounded-full py-0 pr-2 pl-3.5 font-heading text-[15px] font-bold whitespace-nowrap outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                selected
                  ? "bg-primary text-primary-foreground"
                  : "bg-card text-card-foreground hover:bg-accent",
              )}
            >
              <SectorDot color={sector.color} />
              <span className="max-w-[16ch] truncate" title={sector.name}>
                {sector.name}
              </span>
              <span
                data-slot="sector-tab-count"
                className={cn(
                  "inline-grid min-w-7 place-items-center rounded-full px-2 py-1 font-mono text-xs leading-none font-medium tabular-nums",
                  count === 0
                    ? "bg-danger text-danger-foreground"
                    : selected
                      ? "bg-primary-foreground/15 text-primary-foreground"
                      : "bg-accent text-foreground",
                )}
              >
                <span aria-hidden="true">{count}</span>
                <span className="sr-only">{countLabel(count)}</span>
              </span>
            </button>
          );
        })}
      </div>
      <div
        role="tabpanel"
        id={panelId}
        aria-labelledby={selectedId ? tabId(selectedId) : undefined}
        // O painel não é um alvo de foco: o conteúdo dele já tem os controles.
        tabIndex={-1}
        className="outline-none"
      >
        {children}
      </div>
    </>
  );
}
