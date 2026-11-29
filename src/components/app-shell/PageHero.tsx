import { cn } from "cn";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { buttonVariants } from "@/components/ui/button";

// Topo das telas do fluxo de passagem (extraído do padrão do histórico e do
// Início). O voltar do protótipo é uma pílula de 36px com texto, não só ícone:
// `size="default"` dá h-9/14px/16px de ícone; o `max-md:h-9` mantém 36px também
// no celular (o default sobe para 44px). Servidor: só Link, sem "use client".
type PageHeroProps = {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  context?: string;
  backHref?: string;
  backLabel?: string;
  children?: ReactNode;
};

export function PageHero({
  title,
  subtitle,
  eyebrow,
  context,
  backHref,
  backLabel = "Voltar",
  children,
}: PageHeroProps) {
  return (
    <section className="flex flex-col gap-3.5 pt-6 max-md:pt-3">
      {eyebrow ? (
        <p className="font-mono text-[13px] leading-none font-medium tracking-[0.06em] text-muted-foreground">
          {eyebrow}
        </p>
      ) : null}
      <div className="flex flex-col items-start gap-3.5">
        {backHref ? (
          <Link
            href={backHref}
            className={cn(
              buttonVariants({ variant: "surface", size: "default" }),
              "h-9 gap-1.5 border-0 pl-2.5 pr-3.5 font-heading font-bold max-md:h-11",
              "[&_svg:not([class*='size-'])]:size-4",
            )}
          >
            <ChevronLeft aria-hidden />
            {backLabel}
          </Link>
        ) : null}
        <h1 className="font-heading text-[44px] leading-[0.95] font-black tracking-[-0.04em] @min-[900px]/main:text-[60px] @min-[1040px]/main:text-[72px]">
          {title}
        </h1>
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
