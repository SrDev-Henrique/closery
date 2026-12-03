import { cn } from "@/lib/utils";

// Título de bloco do dashboard (handoff #6): h2 Satoshi 900 de 32px (26px no celular) com a
// descrição que o bloco já tem logo abaixo, em 15px. Server-safe: só desenha.
export function SectionTitle({
  id,
  title,
  description,
  className,
}: {
  id?: string;
  title: string;
  description?: string;
  className?: string;
}) {
  return (
    <div
      data-slot="section-title"
      className={cn("flex flex-col gap-1.5", className)}
    >
      <h2
        id={id}
        className="font-heading text-[32px] leading-[1.1] font-black tracking-[-0.03em] max-md:text-[26px]"
      >
        {title}
      </h2>
      {description && (
        <p className="text-[15px] leading-normal text-muted-foreground">
          {description}
        </p>
      )}
    </div>
  );
}
