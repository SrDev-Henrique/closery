"use client";

import { Select as BaseSelect } from "@base-ui/react/select";
import { cn } from "cn";
import { Check, ChevronDown } from "lucide-react";
import type { HTMLMotionProps } from "motion/react";
import * as m from "motion/react-m";
import { type CSSProperties, type ReactNode, useState } from "react";
import { chevronMotion, popupMotion } from "@/lib/motion";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

export type SelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

/** Opacidade do rótulo mono dentro da pílula (0,7 no protótipo); o `themeContrast.test.ts` lê esta constante. */
export const PILL_EYEBROW_OPACITY = 0.7;

// Largura padrão do conteúdo do popup (o protótipo mede 232 com o padding de 6 de cada lado).
const DEFAULT_POPUP_MIN_WIDTH = 220;
// O padding de 6px de cada lado do popup, em border-box.
const POPUP_PADDING_X = 12;
// Distância do popup ao gatilho: com um gatilho de 44, o popup fica 52px abaixo do topo dele.
const DEFAULT_SIDE_OFFSET = 8;

/**
 * O painel do `Select`: portal, posicionador, popup e lista do Base UI, com o visual do menu
 * (`bg-menu`, `shadow-menu`, raio 22, padding 6) e a entrada e a saída do Motion (`popupMotion`: escala
 * e opacidade; com movimento reduzido, só o fade). Vive dentro de um `BaseSelect.Root`, e `open` é o
 * estado dele (escolhe a animação). `width` numérico é a largura do CONTEÚDO (o painel soma o padding
 * de 6+6 e a usa como largura mínima); `"anchor"` é a largura do gatilho. Quem monta o gatilho (a pílula
 * de filtro do `Select` ou o campo escuro do turno) usa esta parte e o `SelectItem` em vez de repetir
 * o painel.
 */
export function SelectPopup({
  open,
  children,
  sideOffset = DEFAULT_SIDE_OFFSET,
  width = DEFAULT_POPUP_MIN_WIDTH,
  align = "start",
  className,
}: {
  open: boolean;
  children: ReactNode;
  sideOffset?: number;
  width?: number | "anchor";
  align?: "start" | "center" | "end";
  className?: string;
}) {
  const reduce = usePrefersReducedMotion();
  const popup = popupMotion(reduce);
  const style: CSSProperties | undefined =
    width === "anchor" ? undefined : { minWidth: width + POPUP_PADDING_X };

  return (
    <BaseSelect.Portal>
      <BaseSelect.Positioner
        side="bottom"
        align={align}
        alignItemWithTrigger={false}
        sideOffset={sideOffset}
        className="z-50"
      >
        <BaseSelect.Popup
          data-slot="select-popup"
          className={cn(
            "origin-[var(--transform-origin)] rounded-[22px] bg-menu p-1.5 shadow-menu outline-none select-none",
            width === "anchor" && "w-(--anchor-width)",
            className,
          )}
          style={style}
          render={(popupProps) => (
            <m.div
              {...(popupProps as HTMLMotionProps<"div">)}
              initial={popup.initial}
              animate={open ? popup.open : popup.closed}
            />
          )}
        >
          <BaseSelect.List className="flex max-h-[var(--available-height)] scroll-py-2 flex-col gap-px overflow-y-auto">
            {children}
          </BaseSelect.List>
        </BaseSelect.Popup>
      </BaseSelect.Positioner>
    </BaseSelect.Portal>
  );
}

/**
 * Uma opção do painel: 42px, raio 14, hover e teclado em `accent`, o `Check` de 16px reservado em todas
 * (`opacity-0` nas não marcadas, nunca `hidden`, para o texto não pular) e a marcada em 600. `children`
 * é o que vem depois do `Check` (o `Select` passa o `BaseSelect.ItemText` com o rótulo; a opção do turno
 * passa o nome e o horário e uma `className` com `min-h-[46px]`).
 */
export function SelectItem({
  value,
  disabled,
  className,
  children,
}: {
  value: string;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <BaseSelect.Item
      value={value}
      disabled={disabled}
      className={cn(
        "group/option flex min-h-[42px] cursor-default items-center gap-2.5 rounded-[14px] pr-3.5 pl-2.5",
        "text-[14.5px] leading-[normal] font-normal text-foreground outline-none select-none",
        "focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
        "data-[selected]:font-semibold data-highlighted:bg-accent",
        className,
      )}
    >
      <BaseSelect.ItemIndicator
        keepMounted
        className="flex size-4 flex-none items-center justify-center opacity-0 group-data-[selected]/option:opacity-100"
      >
        <Check aria-hidden="true" className="size-4" strokeWidth={2.4} />
      </BaseSelect.ItemIndicator>
      {children}
    </BaseSelect.Item>
  );
}

/**
 * Escolha de um valor em popover, usada pelos filtros do histórico (PA-D3/T6). A semântica é de
 * `Select` (listbox com valor), não de menu de ações. Os valores finos vêm do protótipo de Passagens
 * (`medidas-fechamento.md` §2): pílula de 44px com a largura do conteúdo (teto de 320), popup 52px abaixo
 * do topo do gatilho (44 + 8) em `bg-menu`/`shadow-menu` com raio 22, opções de 42px com 1px entre
 * elas e o `Check` reservado. Entrada e saída do popup e o giro do chevron são do Motion (presets de
 * `src/lib/motion.ts`); nenhuma classe de transição de CSS corre atrás deles. O painel e as opções são
 * as partes `SelectPopup` e `SelectItem`, que o campo de turno também usa.
 *
 * Para servir de campo de formulário (a Unidade e o Setor da Configuração, pelo `SelectField picker="popup"`) tem
 * props opcionais, todas sem efeito quando ausentes: `id` (o `htmlFor` do rótulo visível), `disabled` (não abre e
 * sai do foco), `ariaInvalid` e `ariaDescribedBy` (o erro e a descrição do campo), `popupWidth="anchor"` (o popup
 * com a largura do gatilho) e `itemClassName` (a classe de cada opção). O desenho do campo (52px, `accent`, raio 16)
 * vem do `className` de quem monta.
 */
export function Select({
  value,
  onValueChange,
  options,
  label,
  placeholder,
  popupMinWidth,
  className,
  eyebrow,
  id,
  disabled = false,
  ariaInvalid,
  ariaDescribedBy,
  popupWidth,
  itemClassName,
}: {
  value: string | null;
  onValueChange: (value: string) => void;
  options: readonly SelectOption[];
  label: string;
  placeholder?: string;
  // Largura mínima do CONTEÚDO do popup (220 por padrão; 320 no Item); o popup soma o padding de 6+6.
  popupMinWidth?: number;
  className?: string;
  // Rótulo mono curto dentro do gatilho (usado pelas pílulas de filtro).
  eyebrow?: string;
  // O `id` do gatilho: um `<label htmlFor>` visível aponta para ele (clicar no rótulo abre a lista).
  id?: string;
  // Sem interação: o gatilho não abre, não recebe foco e fica a .6 de opacidade.
  disabled?: boolean;
  // Liga o erro do campo ao gatilho (`aria-invalid` e `aria-describedby`).
  ariaInvalid?: boolean;
  ariaDescribedBy?: string;
  // `"anchor"`: o popup tem a largura do gatilho (campo de formulário). Sem ela vale `popupMinWidth`.
  popupWidth?: "anchor";
  // Soma-se às classes de cada opção (o campo de formulário leva a opção a 44px no celular).
  itemClassName?: string;
}) {
  const reduce = usePrefersReducedMotion();
  const [open, setOpen] = useState(false);
  const chevron = chevronMotion(open, reduce);

  return (
    <BaseSelect.Root
      value={value ?? null}
      onValueChange={(next) => onValueChange(String(next))}
      items={options}
      open={open}
      onOpenChange={(next) => setOpen(next)}
      disabled={disabled}
    >
      <BaseSelect.Trigger
        id={id}
        aria-label={label}
        aria-invalid={ariaInvalid ? true : undefined}
        aria-describedby={ariaDescribedBy}
        className={cn(
          "flex h-11 max-w-[320px] min-w-0 items-center justify-between gap-2 rounded-full bg-card pr-3.5 pl-4",
          "font-heading text-sm font-bold leading-[normal] select-none",
          "transition-colors hover:bg-accent focus-visible:outline-solid focus-visible:ring-3 focus-visible:ring-ring/50",
          "outline-none data-disabled:cursor-not-allowed data-disabled:opacity-60",
          className,
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          {eyebrow !== undefined && (
            <span
              className="font-mono text-[11px] font-medium tracking-[0.66px] uppercase"
              style={{ opacity: PILL_EYEBROW_OPACITY }}
            >
              {eyebrow}
            </span>
          )}
          <BaseSelect.Value
            placeholder={placeholder ?? label}
            className="min-w-0 truncate"
          />
        </span>
        <BaseSelect.Icon className="flex-none">
          <m.span
            data-slot="select-chevron"
            className="flex"
            initial={false}
            animate={chevron.animate}
            transition={chevron.transition}
          >
            <ChevronDown aria-hidden="true" className="size-3.5" />
          </m.span>
        </BaseSelect.Icon>
      </BaseSelect.Trigger>
      <SelectPopup
        open={open}
        width={popupWidth === "anchor" ? "anchor" : popupMinWidth}
      >
        {options.map((option) => (
          <SelectItem
            key={option.value}
            value={option.value}
            disabled={option.disabled}
            className={itemClassName}
          >
            <BaseSelect.ItemText>{option.label}</BaseSelect.ItemText>
          </SelectItem>
        ))}
      </SelectPopup>
    </BaseSelect.Root>
  );
}
