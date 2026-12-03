"use client";

import { cn } from "cn";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { buttonVariants } from "@/components/ui/button";

// "Voltar" da página de privacidade: leva para onde a pessoa estava (o convite,
// a entrada, /conta). Quem abriu a página direto, sem histórico, cai em /entrar.
// O href existe sempre (funciona sem JavaScript); com histórico, o clique
// volta uma página em vez de seguir o link (o clique com modificador segue o
// link, como no next/link).
//
// Duas formas, a mesma lógica: `pill` é o botão do cabeçalho (44px, `card`, `ArrowLeft`, Satoshi 15px) e
// `text` (padrão) é o link sublinhado do fim da página, sozinho numa linha, com 44px de altura e de
// largura mínimas em qualquer tela (ui-rules §1.4).
const FORM = {
  pill: cn(
    buttonVariants({ variant: "surface", size: "pill-sm" }),
    "pl-3.5 text-[15px]",
  ),
  text: "inline-flex min-h-11 min-w-11 w-fit items-center self-start text-[15px] underline underline-offset-4 hover:text-muted-foreground",
} as const;

export function BackLink({ variant = "text" }: { variant?: "pill" | "text" }) {
  const router = useRouter();
  return (
    <Link
      href="/entrar"
      onClick={(event) => {
        // Ctrl/Cmd/Shift/Alt-clique é "abrir em outra aba": segue o link.
        const modified =
          event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
        if (!modified && event.button === 0 && window.history.length > 1) {
          event.preventDefault();
          router.back();
        }
      }}
      className={FORM[variant]}
    >
      {variant === "pill" ? (
        <ArrowLeft className="size-[17px]" strokeWidth={2.2} aria-hidden />
      ) : null}
      Voltar
    </Link>
  );
}
