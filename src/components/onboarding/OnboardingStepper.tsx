"use client";

import { Check } from "lucide-react";
import * as m from "motion/react-m";

import type { SetupStep } from "@/features/onboarding/validation";
import { stepperLineTransition, stepperRingTransition } from "@/lib/motion";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import { cn } from "@/lib/utils";

import type { StepperItem } from "./stepperModel";

type OnboardingStepperProps = {
  items: readonly StepperItem[];
  /** Vai até a etapa (só chamado nas que já dá para alcançar). */
  onGo: (step: SetupStep) => void;
  className?: string;
};

// A cor do marcador de cada estado. A etapa atual leva o anel duplo (o do cartão e o da tinta); com
// pendência o anel é da tinta de perigo. As cores trocam na hora (nenhuma transição de CSS no marcador).
const MARKER_TONE = {
  current: "bg-primary text-primary-foreground",
  done: "bg-primary text-primary-foreground",
  pending: "bg-danger text-danger-foreground",
  idle: "bg-accent text-muted-foreground",
} as const;

// O stepper vertical da Configuração: um `nav` com a lista de seis etapas, cada uma um botão com o marcador
// (número, check ou "!"), o nome e o texto de baixo (descrição, contagem ou a mensagem da pendência). As já
// alcançadas levam à etapa; as outras ficam `aria-disabled` e fora da ordem de Tab. A atual tem
// `aria-current="step"`. O estado também vem em texto oculto, para o leitor de tela. O anel e a linha de
// progresso são do Motion (nunca na carga: `initial={false}`; com movimento reduzido, trocam na hora).
export function OnboardingStepper({
  items,
  onGo,
  className,
}: OnboardingStepperProps) {
  const reduce = usePrefersReducedMotion();
  const last = items.length - 1;

  return (
    <nav
      aria-label="Etapas da configuração"
      data-slot="onboarding-stepper"
      className={className}
    >
      <ol className="flex flex-col">
        {items.map((item) => (
          <li
            key={item.step}
            data-slot="onboarding-step"
            data-step={item.step}
            data-status={item.status}
            className={cn("relative", item.index < last && "pb-[26px]")}
          >
            {item.index < last && (
              <span
                aria-hidden="true"
                data-slot="onboarding-step-line"
                className="absolute top-[42px] bottom-[6px] left-[17px] w-0.5 overflow-hidden rounded-full bg-accent"
              >
                <m.span
                  className="absolute inset-0 origin-top rounded-full bg-foreground"
                  initial={false}
                  animate={{ scaleY: item.filled ? 1 : 0 }}
                  transition={stepperLineTransition(item.index, reduce)}
                />
              </span>
            )}
            <button
              type="button"
              aria-current={item.isCurrent ? "step" : undefined}
              aria-disabled={item.reachable ? undefined : true}
              tabIndex={item.reachable ? undefined : -1}
              onClick={() => {
                if (item.reachable && !item.isCurrent) onGo(item.step);
              }}
              className={cn(
                "flex min-h-11 w-full items-start gap-3.5 rounded-2xl text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                item.reachable && !item.isCurrent
                  ? "cursor-pointer"
                  : "cursor-default",
              )}
            >
              <span
                data-slot="onboarding-step-marker"
                className={cn(
                  "relative grid size-9 flex-none place-items-center rounded-full font-mono text-[13px] leading-none font-medium",
                  MARKER_TONE[item.status],
                )}
              >
                <m.span
                  aria-hidden="true"
                  data-slot="onboarding-step-ring"
                  className={cn(
                    "pointer-events-none absolute inset-0 rounded-full ring-4 ring-card outline-2 outline-offset-4 outline-solid",
                    item.hasPending
                      ? "outline-danger-foreground"
                      : "outline-foreground",
                  )}
                  initial={false}
                  animate={{
                    opacity: item.isCurrent ? 1 : 0,
                    scale: item.isCurrent ? 1 : 0.8,
                  }}
                  transition={stepperRingTransition(reduce)}
                />
                <span aria-hidden="true" className="relative">
                  {item.status === "done" ? (
                    <Check className="size-4" strokeWidth={2.6} />
                  ) : item.status === "pending" ? (
                    "!"
                  ) : (
                    item.index + 1
                  )}
                </span>
              </span>
              <span className="flex min-w-0 flex-col gap-0.5 pt-px">
                <span
                  className={cn(
                    "font-heading text-base leading-[1.3] font-bold",
                    item.reachable
                      ? "text-foreground"
                      : "text-muted-foreground",
                  )}
                >
                  {item.label}
                  <span className="sr-only">{`, ${item.stateText}`}</span>
                </span>
                {item.description && (
                  <span
                    className={cn(
                      "text-[13.5px] leading-[1.35]",
                      item.hasPending
                        ? "text-danger-foreground"
                        : "text-muted-foreground",
                    )}
                  >
                    {item.description}
                  </span>
                )}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
