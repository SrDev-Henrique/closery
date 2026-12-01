import { cn } from "cn";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { buttonVariants } from "@/components/ui/button";

// Topo das telas de operação (extraído do padrão do histórico e do Início). O `h1` tem a fórmula do
// `Greeting` (72px, 60px com área útil abaixo de 900, 44px no celular); a `action` fica à direita do `h1`,
// centrada na linha dele, com a descrição embaixo em largura inteira (o botão de filtros do celular);
// `className` mescla o padding de cada tela (o `pt-6` é o padrão). O voltar do protótipo é uma pílula de
// 36px com texto, não só ícone: `size="default"` dá h-9/14px/16px de ícone; o `max-md:h-9` mantém 36px
// também no celular (o default sobe para 44px). Servidor: só Link, sem "use client".
const HEADING_CLASS =
  "font-heading text-[72px] leading-[0.95] font-black tracking-[-0.04em] break-words max-md:text-[44px] md:@max-[899px]/main:text-[60px]";

// O voltar do protótipo: pílula de 36px com texto (44 no celular). Exportada para quem troca o link
// pelo slot `back` (a Corrigir com motivo, que passa a saída por um diálogo) e precisa do mesmo visual.
export const PAGE_HERO_BACK_CLASS = cn(
  buttonVariants({ variant: "surface", size: "default" }),
  "h-9 gap-1.5 border-0 pl-2.5 pr-3.5 font-heading font-bold max-md:h-11",
  "[&_svg:not([class*='size-'])]:size-4",
);

type PageHeroProps = {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  context?: string;
  backHref?: string;
  backLabel?: string;
  /** Substitui o link de voltar (`backHref` e `backLabel` são ignorados): telas que interceptam a saída. */
  back?: ReactNode;
  /** À direita do título, centrado na linha dele (a descrição fica embaixo, em largura inteira). */
  action?: ReactNode;
  /** Mesclado na `<section>`; o padrão (`pt-6 max-md:pt-3`) é o de hoje. */
  className?: string;
  children?: ReactNode;
};

export function PageHero({
  title,
  subtitle,
  eyebrow,
  context,
  backHref,
  backLabel = "Voltar",
  back,
  action,
  className,
  children,
}: PageHeroProps) {
  const heading = <h1 className={HEADING_CLASS}>{title}</h1>;
  return (
    <section
      className={cn("flex flex-col gap-3.5 pt-6 max-md:pt-3", className)}
    >
      {eyebrow ? (
        <p className="font-mono text-[13px] leading-none font-medium tracking-[0.06em] text-muted-foreground">
          {eyebrow}
        </p>
      ) : null}
      <div className="flex flex-col items-start gap-3.5">
        {back ??
          (backHref ? (
            <Link href={backHref} className={PAGE_HERO_BACK_CLASS}>
              <ChevronLeft aria-hidden />
              {backLabel}
            </Link>
          ) : null)}
        {action ? (
          <div
            data-slot="page-hero-heading-row"
            className="flex w-full items-center justify-between gap-3 [&>h1]:min-w-0"
          >
            {heading}
            <div
              data-slot="page-hero-action"
              className="flex flex-none items-center"
            >
              {action}
            </div>
          </div>
        ) : (
          heading
        )}
        {subtitle ? (
          <p className="text-[17px] leading-[1.5] text-muted-foreground text-pretty">
            {subtitle}
          </p>
        ) : null}
        {context ? (
          <span className="font-mono text-[13px] leading-[normal] font-medium tracking-[0.04em] text-muted-foreground">
            {context}
          </span>
        ) : null}
      </div>
      {children}
    </section>
  );
}
