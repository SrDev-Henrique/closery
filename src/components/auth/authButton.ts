import { cn } from "cn";

import { buttonVariants } from "@/components/ui/button";

// As classes dos botões das telas de acesso, SEM "use client": serve o `<Link>` estilizado como botão em
// Server Component ("Entrar" do convite indisponível, "Ir para a entrada") e o `AuthButton` de
// `AuthFields.tsx`. Pílula sem a borda da base, Satoshi 700, ícone de 18px (traço 2.2) e gap 10:
// - `primary`: 54px, 16px, `primary`; hover em `brightness(1.06)`.
// - `surface`: 54px, 16px, `card` (o secundário sobre o fundo da página: "Ir para a entrada"); hover `accent`.
// - `alt`: 52px, 15px, `accent` (o jeito alternativo dentro do cartão: passkey, Google, Facebook);
//   hover em `brightness(1.08)`.
// Quem precisa de outra altura passa no `className` (o twMerge troca o `h-*`); o `mt-1` do botão de
// enviar do formulário é do `AuthButton`, não daqui (um link fora do formulário não o quer).
export type AuthButtonTone = "primary" | "surface" | "alt";

const ICON_STROKE = "[&_svg:not([class*='stroke-'])]:stroke-[2.2]";

export function authButtonClass(
  tone: AuthButtonTone,
  className?: string,
): string {
  if (tone === "alt") {
    return cn(
      buttonVariants({ variant: "accent", size: "pill-md" }),
      "text-[15px]",
      ICON_STROKE,
      className,
    );
  }
  return cn(
    buttonVariants({
      variant: tone === "primary" ? "default" : "surface",
      size: "pill-md",
    }),
    "h-[54px] px-7",
    tone === "primary" && "hover:bg-primary hover:brightness-[1.06]",
    ICON_STROKE,
    className,
  );
}
