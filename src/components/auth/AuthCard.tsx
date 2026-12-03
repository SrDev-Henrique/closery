import { cn } from "cn";
import { Lock } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

// O cartão dos formulários de acesso (Entrar, Redefinir senha, Convite): `<section aria-label>` em `card`,
// raio 34, padding 30 (`22px 20px` abaixo de 760px de viewport), coluna com gap 22 entre os blocos. O
// `rounded-[34px]` arbitrário vive SÓ aqui: não há passo igual na escala `rounded-*` do projeto, e as
// outras telas de acesso reusam este componente. Aceita o resto das props da `<section>` (o `aria-busy`
// do esqueleto de "Lendo o link"). Servidor, sem estado.
type AuthCardProps = Omit<ComponentProps<"section">, "aria-label"> & {
  /** Nome da região (vira o `aria-label` da `<section>`): "Entrar", "Senha nova"… */
  label: string;
};

export function AuthCard({
  label,
  className,
  children,
  ...props
}: AuthCardProps) {
  return (
    <section
      aria-label={label}
      className={cn(
        "flex min-w-0 flex-col gap-[22px] rounded-[34px] bg-card p-[30px] max-[760px]:px-5 max-[760px]:py-[22px]",
        className,
      )}
      {...props}
    >
      {children}
    </section>
  );
}

// Separador "OU" entre o formulário e os jeitos alternativos: duas linhas de 1px em `border` com o texto
// no meio (Geist Mono 500 12px, tracking .06em, `muted-foreground`). A primeira linha é um `<hr>`
// (`role="separator"`, nome "ou"); o "OU" visível e a segunda linha são só do visual (`aria-hidden`), para
// o leitor de tela anunciar UM separador.
export function AuthSeparator({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex items-center gap-3.5 font-mono text-xs leading-[normal] font-medium tracking-[0.06em] text-muted-foreground",
        className,
      )}
    >
      <hr aria-label="ou" className="h-px flex-1 border-0 bg-border" />
      <span aria-hidden="true">OU</span>
      <span aria-hidden="true" className="h-px flex-1 bg-border" />
    </div>
  );
}

// Rodapé do cartão: filete de 1px em `border` em cima, padding-top 18 e gap 10 entre as linhas (o convite,
// que só tem o link de privacidade, passa `pt-2.5`). Recebe `AuthNote`s e links.
export function AuthCardFooter({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-2.5 border-t border-border pt-[18px]",
        className,
      )}
    >
      {children}
    </div>
  );
}

// Aviso do rodapé: o cadeado de 16px e o texto (Geist 14.5px, `muted-foreground`), alinhados pelo topo.
// O ícone é decorativo (o texto diz tudo).
export function AuthNote({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <p
      className={cn(
        "flex items-start gap-2.5 text-[14.5px] leading-[1.5] text-pretty text-muted-foreground",
        className,
      )}
    >
      <Lock
        aria-hidden="true"
        strokeWidth={2.2}
        className="mt-[3px] size-4 shrink-0"
      />
      {children}
    </p>
  );
}
