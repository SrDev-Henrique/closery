import { cn } from "cn";
import { Info } from "lucide-react";
import type { ReactNode } from "react";

// O aviso da demonstração dentro do cartão de acesso: `info` com a tinta `info-foreground`, raio 16, 14.5px e o
// `Info` de 17px (decorativo: o texto diz tudo). É o par do `AuthErrorBlock` (mesma forma, outro tom). Só existe
// com `CLOSERY_DEMO=1`. `role="note"`: o leitor de tela o anuncia como nota, não como erro.
export function DemoNote({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <p
      role="note"
      className={cn(
        "flex items-start gap-2.5 rounded-2xl bg-info px-4 py-3.5 text-[14.5px] leading-[1.45] text-info-foreground",
        className,
      )}
    >
      <Info
        aria-hidden="true"
        strokeWidth={2.4}
        className="mt-px size-[17px] shrink-0"
      />
      {children}
    </p>
  );
}

// A troca entre "Entrar" e "Criar conta" no rodapé do cartão: a pergunta e um botão de texto de 44px (um botão, não um
// link, porque ele troca o conteúdo do cartão e não navega).
export function DemoSwitchPrompt({
  prompt,
  label,
  onClick,
}: {
  prompt: string;
  label: string;
  onClick: () => void;
}) {
  return (
    <p className="flex flex-wrap items-center gap-x-1.5 text-[14.5px] leading-[1.5] text-muted-foreground">
      {prompt}
      <button
        type="button"
        onClick={onClick}
        className="inline-flex min-h-11 items-center rounded-full px-1.5 font-semibold text-foreground underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {label}
      </button>
    </p>
  );
}
