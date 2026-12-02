import type { ReactNode } from "react";

/**
 * Título de seção de um sheet de filtros: eyebrow mono 12 em caixa alta pela CSS e gap de 10 até o controle. Passagens e
 * Solicitações usam o mesmo.
 */
export function SheetSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-2.5">
      <span className="font-mono text-[12px] leading-none font-medium uppercase tracking-[0.06em] text-muted-foreground">
        {title}
      </span>
      {children}
    </section>
  );
}
