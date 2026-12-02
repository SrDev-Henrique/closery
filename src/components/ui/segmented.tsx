"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { cn } from "cn";
import type { LucideIcon } from "lucide-react";
import { type MotionStyle, useSpring } from "motion/react";
import * as m from "motion/react-m";
import Link from "next/link";
import {
  type CSSProperties,
  type MouseEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import type { SectorColor } from "@/features/sectors/colors";
import { SECTOR_COLOR_BG } from "@/features/sectors/colors";
import { MOTION_DURATION, MOTION_SPRING } from "@/lib/motion";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

export type SegmentedOption = {
  id: string;
  /** Nome acessível (o `aria-label` continua sendo ele). */
  name: string;
  /** Texto visível; pode ser mais curto que `name`. */
  label: string;
  color?: SectorColor | null;
  /** Ícone de 16px antes do rótulo (decorativo: o nome acessível é o `name`). */
  icon?: LucideIcon;
  /** Destino da opção. Obrigatório em `mode="link"`; ignorado em `mode="radio"`. */
  href?: string;
};

/** A caixa do segmento marcado, em px, contra o trilho (o filho que rola do grupo). */
type FitBox = { left: number; width: number };

/**
 * `radio` (padrão): um `radiogroup` de rádios, o de sempre. `link`: um `nav` com um `Link` por opção
 * (`href`), o atual com `aria-current="page"` e sem `radiogroup`; para quem troca de URL, não de estado.
 */
type SegmentedMode = "radio" | "link";

/** O seletor do segmento marcado em cada modo (o thumb, o `fit` e o scroll medem o mesmo elemento). */
const CHECKED_SELECTOR = {
  radio: '[role="radio"][aria-checked="true"]',
  link: '[aria-current="page"]',
} as const;

// Peso e tinta do segmento marcado em cada modo. Classes inteiras e estáticas (o Tailwind só gera o que
// aparece escrito). `pending` é a tinta antes de o thumb ser medido (PA-08).
const CHECKED_WEIGHT = {
  radio: "aria-checked:font-bold",
  link: "aria-[current=page]:font-bold",
} as const;
const CHECKED_INK = {
  radio: {
    measured: "aria-checked:text-thumb-foreground",
    pending: "aria-checked:text-foreground",
  },
  link: {
    measured: "aria-[current=page]:text-thumb-foreground",
    pending: "aria-[current=page]:text-foreground",
  },
} as const;

// Tamanho do trilho e do alvo de toque. "md" é o de hoje (Início): 48 de trilho e alvo de 44 só no
// celular. "sm" é o do Período: 44 de trilho e alvo de 44 em todas as larguras (cobre o trilho, por
// cima do preenchimento dele).
const TRACK_SIZE = { md: "h-12", sm: "h-11" } as const;
const ITEM_SIZE = {
  md: "max-md:-my-0.5 max-md:h-11",
  sm: "-my-1 h-11",
} as const;

// Foco do item. "item": o anel inset de hoje, no alvo. "pill": o anel só na pílula visível (o
// thumb, 4px para dentro), pelo ::after, com o alvo de 44px sem anel (o `after:` do PR #16).
const ITEM_FOCUS = {
  item: "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
  pill: "focus-visible:ring-0 focus-visible:outline-none after:pointer-events-none after:absolute after:inset-x-0 after:inset-y-1 after:rounded-full focus-visible:after:outline-2 focus-visible:after:outline-solid focus-visible:after:outline-transparent focus-visible:after:ring-2 focus-visible:after:ring-ring",
} as const;

/**
 * A troca de cor do rótulo acompanha o thumb pelo token de duração (nenhum `duration-[…]` em classe: o
 * guarda `motionUsage.test.ts` recusa duração literal em arquivo do Motion).
 */
const LABEL_COLOR_STYLE: CSSProperties = {
  transitionDuration: `${MOTION_DURATION.base}s`,
};

/**
 * Mede o segmento marcado contra o trilho: `left = caixa.left − trilho.left`, `width = caixa.width`. O
 * trilho (e não o grupo) é a referência porque é ele quem rola e o thumb mora dentro dele. Sem
 * marcado ou sem largura (trilho escondido) devolve `null`: o thumb fica escondido até uma medida válida.
 */
function readFitBox(
  track: HTMLElement | null,
  checkedSelector: string,
): FitBox | null {
  const checked = track?.querySelector<HTMLElement>(checkedSelector);
  if (!track || !checked) return null;
  const box = checked.getBoundingClientRect();
  if (box.width <= 0) return null;
  return {
    left: box.left - track.getBoundingClientRect().left,
    width: box.width,
  };
}

function sameBox(a: FitBox | null, b: FitBox | null): boolean {
  if (a === null || b === null) return a === b;
  return a.left === b.left && a.width === b.width;
}

/** O miolo de cada opção, igual nos dois modos: a bolinha do setor, o ícone e o rótulo. */
function OptionContent({ option }: { option: SegmentedOption }) {
  const Icon = option.icon;
  return (
    <>
      {option.color != null && (
        <span
          aria-hidden="true"
          data-sector-dot=""
          className={cn(
            "size-2 flex-none rounded-full",
            SECTOR_COLOR_BG[option.color],
          )}
        />
      )}
      {Icon && (
        <Icon
          aria-hidden="true"
          strokeWidth={2.2}
          className="size-4 flex-none"
        />
      )}
      <span className="truncate" title={option.name}>
        {option.label}
      </span>
    </>
  );
}

/**
 * Controle segmentado compartilhado. Extraído do `SectorPicker` sem mudar comportamento: o layout
 * `equal` (padrão) é o do Início, com os segmentos dividindo o trilho. O `fit` é o de Passagens: o thumb
 * mede o segmento marcado (`getBoundingClientRect` contra o trilho, num `useLayoutEffect`, antes da
 * pintura) e a troca anima por FLIP, com `x` e `scaleX` em mola (`MOTION_SPRING.thumb`); a primeira medida,
 * o `document.fonts.ready`, o resize e o movimento reduzido pulam sem animar.
 *
 * `mode="link"` (o seletor de visão de Solicitações): as opções são links (`href`), o grupo é um `nav` e o
 * atual leva `aria-current="page"`. O clique simples cancela a navegação do `Link` e chama
 * `onValueChange(id)` (quem usa decide como navegar, ex.: dentro de uma transição); com Ctrl, Meta, Shift,
 * Alt ou o botão do meio o `Link` segue sozinho (nova aba).
 */
export function Segmented({
  options,
  value,
  onValueChange,
  label,
  layout = "equal",
  disabled = false,
  className,
  size = "md",
  itemClassName,
  focusRing = "item",
  mode = "radio",
}: {
  options: readonly SegmentedOption[];
  value: string;
  onValueChange: (id: string) => void;
  label: string;
  layout?: "equal" | "fit";
  disabled?: boolean;
  /** A largura vem por aqui (`w-[330px]` ou `w-full`), com o fundo (`bg-accent`) se for o caso. */
  className?: string;
  size?: "md" | "sm";
  /** Corpo, peso e padding de cada opção; vence o padrão (mesclado por último). */
  itemClassName?: string;
  focusRing?: "item" | "pill";
  mode?: SegmentedMode;
}) {
  const count = options.length;
  const index = options.findIndex((option) => option.id === value);
  const thumbIndex = Math.max(index, 0);
  const scrolls = count > 4;
  const checkedSelector = CHECKED_SELECTOR[mode];
  const reduceMotion = usePrefersReducedMotion();
  const thumbRef = useRef<HTMLSpanElement>(null);
  const lastThumbIndex = useRef(thumbIndex);
  const thumbX = useSpring(0, MOTION_SPRING.thumb);
  const trackRef = useRef<HTMLDivElement>(null);
  // `fit`: o thumb não é uma fração do trilho, ele mede o segmento marcado. `boxRef` é a última caixa
  // aplicada (o que o thumb mostra); `fitBox` é o mesmo valor em estado, para o React desenhar `left`/`width`.
  const [fitBox, setFitBox] = useState<FitBox | null>(null);
  const boxRef = useRef<FitBox | null>(null);
  const lastValue = useRef(value);
  const fitX = useSpring(0, MOTION_SPRING.thumb);
  const fitScale = useSpring(1, MOTION_SPRING.thumb);

  // `equal`: a troca vem do CSS (`--i`); o thumb volta ao índice de antes e a mola o leva a 0.
  useLayoutEffect(() => {
    if (layout !== "equal") return;
    const from = lastThumbIndex.current;
    lastThumbIndex.current = thumbIndex;
    if (from === thumbIndex) return;
    const width = thumbRef.current?.offsetWidth ?? 0;
    if (reduceMotion || width === 0) {
      thumbX.jump(0);
      return;
    }
    thumbX.jump(thumbX.get() + (from - thumbIndex) * width);
    thumbX.set(0);
  }, [layout, thumbIndex, reduceMotion, thumbX]);

  // `fit`: mede antes da pintura. Só a troca de valor anima (FLIP); a primeira medida e o resto pulam.
  useLayoutEffect(() => {
    if (layout !== "fit") return;
    const changed = lastValue.current !== value;
    lastValue.current = value;
    const next = readFitBox(trackRef.current, checkedSelector);
    const prev = boxRef.current;
    if (sameBox(prev, next)) return;
    boxRef.current = next;
    if (prev && next && changed && !reduceMotion) {
      // O visual de agora (no meio de um voo também): a caixa de antes mais o que a mola já andou.
      const visualLeft = prev.left + fitX.get();
      const visualWidth = prev.width * fitScale.get();
      fitX.jump(visualLeft - next.left);
      fitScale.jump(visualWidth / next.width);
      fitX.set(0);
      fitScale.set(1);
    } else {
      fitX.jump(0);
      fitScale.jump(1);
    }
    setFitBox(next);
  }, [layout, value, options, reduceMotion, fitX, fitScale, checkedSelector]);

  // `fit`: a fonte que chega e o resize mudam as larguras; remede e pula (nunca anima).
  useEffect(() => {
    if (layout !== "fit") return;
    let alive = true;
    const remeasure = () => {
      if (!alive) return;
      const next = readFitBox(trackRef.current, checkedSelector);
      if (sameBox(boxRef.current, next)) return;
      boxRef.current = next;
      fitX.jump(0);
      fitScale.jump(1);
      setFitBox(next);
    };
    const fonts = document.fonts?.ready;
    if (fonts) void fonts.then(remeasure).catch(() => {});
    window.addEventListener("resize", remeasure);
    return () => {
      alive = false;
      window.removeEventListener("resize", remeasure);
    };
  }, [layout, fitX, fitScale, checkedSelector]);

  useEffect(() => {
    if (!scrolls || index < 0) return;
    const checked =
      trackRef.current?.querySelector<HTMLElement>(checkedSelector);
    // O grupo que rola é o pai do trilho (o `radiogroup` ou o `nav`).
    const group = trackRef.current?.parentElement;
    if (!checked || !group || typeof group.scrollTo !== "function") return;
    if (group.scrollWidth <= group.clientWidth) return;
    const reduce =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const box = checked.getBoundingClientRect();
    const rail = group.getBoundingClientRect();
    const left =
      group.scrollLeft +
      (box.left - rail.left) -
      (group.clientWidth - box.width) / 2;
    group.scrollTo({
      left: Math.max(0, left),
      behavior: reduce ? "auto" : "smooth",
    });
  }, [index, scrolls, checkedSelector]);

  // O thumb só aparece com um marcado e, no `fit`, depois de medido. Enquanto não aparece, o rótulo
  // marcado fica na tinta do trilho (foreground sobre seg): a do thumb some no escuro (PA-08).
  const thumbVisible = index >= 0 && (layout !== "fit" || fitBox !== null);
  const checkedInk =
    layout === "fit" && !thumbVisible
      ? CHECKED_INK[mode].pending
      : CHECKED_INK[mode].measured;

  // Mesmas classes nos dois modos; só o peso e a tinta do marcado mudam de seletor.
  const itemClasses = cn(
    "relative z-10 flex flex-1 cursor-pointer items-center justify-center gap-[7px] rounded-full px-1.5 font-heading text-[15px] leading-[normal] font-medium text-foreground outline-none transition-colors aria-disabled:cursor-default motion-reduce:transition-none",
    CHECKED_WEIGHT[mode],
    ITEM_FOCUS[focusRing],
    ITEM_SIZE[size],
    checkedInk,
    layout === "fit"
      ? "flex-none px-5 max-md:px-4 max-md:text-[14px]"
      : cn("flex-1 px-1.5", scrolls ? "min-w-[6.5rem]" : "min-w-0"),
    disabled && "opacity-60",
    itemClassName,
  );

  const rootClassName = cn(
    "flex overflow-x-auto rounded-full bg-seg p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
    TRACK_SIZE[size],
    layout === "fit"
      ? "w-[max-content] max-w-full"
      : "w-[min(100%,max(30rem,calc(var(--n)*6.5rem+0.5rem)))]",
    className,
  );
  const rootStyle = { "--n": count } as CSSProperties;

  /** Clique simples = o escopo navega; com modificador ou botão do meio, o `Link` abre onde o navegador quiser. */
  function handleLinkClick(event: MouseEvent<HTMLAnchorElement>, id: string) {
    if (disabled) {
      event.preventDefault();
      return;
    }
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    if (id !== value) onValueChange(id);
  }

  const track = (
    <div
      ref={trackRef}
      data-slot="segmented-track"
      className={cn(
        "relative flex",
        layout === "fit"
          ? "w-max flex-none"
          : cn(
              "flex-1 shrink-0",
              scrolls ? "min-w-[max(100%,calc(var(--n)*6.5rem))]" : "min-w-0",
            ),
      )}
    >
      <m.span
        ref={thumbRef}
        aria-hidden="true"
        data-slot="sector-picker-thumb"
        style={
          layout === "fit"
            ? ({
                left: fitBox?.left ?? 0,
                width: fitBox?.width ?? 0,
                x: fitX,
                scaleX: fitScale,
                originX: 0,
              } as MotionStyle)
            : ({ "--i": thumbIndex, x: thumbX } as MotionStyle)
        }
        className={cn(
          "pointer-events-none absolute inset-y-0 rounded-full bg-thumb shadow-thumb",
          layout === "fit"
            ? ""
            : "left-[calc(var(--i)*100%/var(--n))] w-[calc(100%/var(--n))]",
          thumbVisible ? "" : "opacity-0",
        )}
      />
      {options.map((option) => {
        if (mode === "link") {
          if (option.href === undefined) {
            throw new Error(
              `Segmented mode="link": a opção "${option.id}" não tem href`,
            );
          }
          return (
            <Link
              key={option.id}
              href={option.href}
              aria-label={option.name}
              aria-current={option.id === value ? "page" : undefined}
              aria-disabled={disabled || undefined}
              tabIndex={disabled ? -1 : undefined}
              draggable={false}
              onClick={(event) => handleLinkClick(event, option.id)}
              style={LABEL_COLOR_STYLE}
              className={cn(itemClasses, "no-underline")}
            >
              <OptionContent option={option} />
            </Link>
          );
        }
        return (
          <Radio.Root
            key={option.id}
            value={option.id}
            aria-label={option.name}
            style={LABEL_COLOR_STYLE}
            className={itemClasses}
          >
            <OptionContent option={option} />
          </Radio.Root>
        );
      })}
    </div>
  );

  if (mode === "link") {
    return (
      <nav
        aria-label={label}
        aria-disabled={disabled || undefined}
        data-layout={layout}
        style={rootStyle}
        className={rootClassName}
      >
        {track}
      </nav>
    );
  }

  return (
    <RadioGroup
      aria-label={label}
      value={value}
      onValueChange={(next) => onValueChange(String(next))}
      data-layout={layout}
      disabled={disabled}
      style={rootStyle}
      className={rootClassName}
    >
      {track}
    </RadioGroup>
  );
}
