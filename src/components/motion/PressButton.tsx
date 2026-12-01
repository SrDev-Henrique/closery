"use client";

import type { HTMLMotionProps } from "motion/react";
import * as m from "motion/react-m";
import { useMemo } from "react";

import { MOTION_SPRING, PRESS_SCALE } from "@/lib/motion";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

// O elemento de todo `Button` (src/components/ui/button.tsx, pela prop `render` do Base UI): um
// <button> do Motion que encolhe ao apertar (PRESS_SCALE, mola `press`) e volta ao soltar. O botão só de
// ícone (o de filtros do celular) passa `pressScale={PRESS_SCALE_ICON}`; um valor fora de (0, 1] cai no
// padrão. Não encolhe
// com movimento reduzido nem quando abre um popup (`aria-haspopup`): o popup se posiciona contra o
// tamanho do gatilho, que responde só com a cor. `data-press` desliga o aperto de CSS do
// `buttonVariants`, que fica só para o <Link> cru. Sem valor inicial: o HTML do servidor é um <button>
// sem estilo, e o `button.tsx` continua sem "use client" (o `buttonVariants` serve Server Components).
export function PressButton({
  pressScale = PRESS_SCALE,
  ...props
}: HTMLMotionProps<"button"> & {
  /** Até quanto o botão encolhe ao apertar (padrão `PRESS_SCALE`; vem de `src/lib/motion.ts`). */
  pressScale?: number;
}) {
  const reduce = usePrefersReducedMotion();
  const popup = props["aria-haspopup"];
  const anchorsPopup =
    popup !== undefined && popup !== false && popup !== "false";
  const scale =
    Number.isFinite(pressScale) && pressScale > 0 && pressScale <= 1
      ? pressScale
      : PRESS_SCALE;
  const press = useMemo(() => ({ scale }), [scale]);
  return (
    <m.button
      data-press="motion"
      whileTap={reduce || anchorsPopup ? undefined : press}
      transition={MOTION_SPRING.press}
      {...props}
    />
  );
}
