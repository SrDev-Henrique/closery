"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { cn } from "cn";
import { type MotionStyle, useSpring } from "motion/react";
import * as m from "motion/react-m";
import { type CSSProperties, useEffect, useLayoutEffect, useRef } from "react";

import type { SectorColor } from "@/features/sectors/colors";
import { SECTOR_COLOR_BG } from "@/features/sectors/colors";
import { MOTION_SPRING } from "@/lib/motion";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

export type SegmentedOption = {
  id: string;
  /** Nome acessível (o `aria-label` continua sendo ele). */
  name: string;
  /** Texto visível; pode ser mais curto que `name`. */
  label: string;
  color?: SectorColor | null;
};

/**
 * Controle segmentado compartilhado. Extraído do `SectorPicker` sem mudar comportamento: o layout
 * `equal` (padrão) é o do Início, com os segmentos dividindo o trilho. `fit` será usado na tela de
 * Passagens (Task 8), com os segmentos medidos por `offsetLeft`/`offsetWidth`.
 */
export function Segmented({
  options,
  value,
  onValueChange,
  label,
  layout = "equal",
  disabled = false,
  className,
}: {
  options: readonly SegmentedOption[];
  value: string;
  onValueChange: (id: string) => void;
  label: string;
  layout?: "equal" | "fit";
  disabled?: boolean;
  className?: string;
}) {
  const count = options.length;
  const index = options.findIndex((option) => option.id === value);
  const thumbIndex = Math.max(index, 0);
  const scrolls = count > 4;
  const reduceMotion = usePrefersReducedMotion();
  const thumbRef = useRef<HTMLSpanElement>(null);
  const lastThumbIndex = useRef(thumbIndex);
  const thumbX = useSpring(0, MOTION_SPRING.thumb);
  const trackRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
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
  }, [thumbIndex, reduceMotion, thumbX]);

  useEffect(() => {
    if (!scrolls || index < 0) return;
    const checked = trackRef.current?.querySelector<HTMLElement>(
      '[role="radio"][aria-checked="true"]',
    );
    const group = checked?.closest<HTMLElement>('[role="radiogroup"]');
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
  }, [index, scrolls]);

  return (
    <RadioGroup
      aria-label={label}
      value={value}
      onValueChange={(next) => onValueChange(String(next))}
      data-layout={layout}
      disabled={disabled}
      style={{ "--n": count } as CSSProperties}
      className={cn(
        "flex h-12 w-[min(100%,max(30rem,calc(var(--n)*6.5rem+0.5rem)))] overflow-x-auto rounded-full bg-seg p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        className,
      )}
    >
      <div
        ref={trackRef}
        className={cn(
          "relative flex flex-1 shrink-0",
          scrolls ? "min-w-[max(100%,calc(var(--n)*6.5rem))]" : "min-w-0",
        )}
      >
        <m.span
          ref={thumbRef}
          aria-hidden="true"
          data-slot="sector-picker-thumb"
          style={{ "--i": thumbIndex, x: thumbX } as MotionStyle}
          className={cn(
            "pointer-events-none absolute inset-y-0 left-[calc(var(--i)*100%/var(--n))] w-[calc(100%/var(--n))] rounded-full bg-thumb shadow-thumb",
            index < 0 && "opacity-0",
          )}
        />
        {options.map((option) => (
          <Radio.Root
            key={option.id}
            value={option.id}
            aria-label={option.name}
            className={cn(
              "relative z-10 flex flex-1 cursor-pointer items-center justify-center gap-[7px] rounded-full px-1.5 font-heading text-[15px] leading-[normal] font-medium text-foreground outline-none transition-colors duration-[250ms] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset aria-checked:font-bold aria-checked:text-thumb-foreground aria-disabled:cursor-default motion-reduce:transition-none max-md:-my-0.5 max-md:h-11",
              scrolls ? "min-w-[6.5rem]" : "min-w-0",
              disabled && "opacity-60",
            )}
          >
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
            <span className="truncate" title={option.name}>
              {option.label}
            </span>
          </Radio.Root>
        ))}
      </div>
    </RadioGroup>
  );
}
