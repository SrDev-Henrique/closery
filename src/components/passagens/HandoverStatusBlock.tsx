import { cn } from "cn";
import {
  CircleCheck,
  Clock,
  type LucideIcon,
  TriangleAlert,
} from "lucide-react";
import type { ReactNode } from "react";

// Bloco de status da passagem (pack de correção do Início, spec §6.4.1):
// largura inteira, no estilo do bloco "Fica para o próximo turno" (raio 22px,
// padding 18px 22px), Satoshi 700/16px e ícone de 18px. O tom escurece
// (`on-pastel/10`) ou esverdeia (`on-pastel-success-soft`) a cor do setor por
// cima, então serve para qualquer setor. O `STATUS_TONE` é exportado para o
// guarda de contraste (`themeContrast.test.ts`) ler o fundo dos blocos daqui: o
// par medido é o mesmo que o cartão desenha.
const STATUS_BLOCK =
  "flex items-center gap-2.5 self-stretch rounded-[22px] px-[22px] py-[18px] font-heading text-base leading-[normal] font-bold";

export const STATUS_TONE = {
  pending: { className: "bg-on-pastel/10 text-on-pastel", Icon: Clock },
  confirmed: {
    className: "bg-on-pastel-success-soft text-on-pastel-success",
    Icon: CircleCheck,
  },
  // "Não confirmada" (PD-E9): o aviso fixo, igual nos dois temas. `--warning` muda com o tema e
  // não foi medido sobre os pastéis; estes dois tokens foram (themeContrast.test.ts, cinco setores).
  unconfirmed: {
    className: "bg-on-pastel-warning-soft text-on-pastel-warning",
    Icon: TriangleAlert,
  },
} as const satisfies Record<string, { className: string; Icon: LucideIcon }>;

export type HandoverStatusTone = keyof typeof STATUS_TONE;

export function HandoverStatusBlock({
  tone,
  children,
  className,
}: {
  tone: HandoverStatusTone;
  children: ReactNode;
  className?: string;
}) {
  const { className: toneClass, Icon } = STATUS_TONE[tone];
  return (
    <p className={cn(STATUS_BLOCK, toneClass, className)}>
      <Icon
        aria-hidden="true"
        strokeWidth={2.2}
        className="size-[18px] shrink-0"
      />
      {children}
    </p>
  );
}
