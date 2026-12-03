"use client";

import { Plus } from "lucide-react";
import { type ReactNode, useRef, useState } from "react";

import { CadastroDialog } from "@/components/admin/CadastroDialog";
import { Button } from "@/components/ui/button";

// O gatilho do "Novo …" de um cadastro e o modal dele num só lugar. `hero` é o botão primário do cabeçalho
// (52px, `Plus`, padding 18 à esquerda e gap 8 como no protótipo); `empty` é o do cartão de vazio (48px, sem
// ícone, 15px). Cada gatilho leva o próprio modal: só um abre por vez. O formulário filho recebe `close` e a
// função fecha o modal quando ele salva. Vem de quem chama (um componente cliente por cadastro): uma função
// não atravessa a fronteira entre Server e Client Component.
export function CadastroCreateDialog({
  title,
  trigger = "hero",
  label,
  children,
}: {
  /** Título do modal e, no `hero`, o rótulo do botão ("Novo destino"). */
  title: string;
  trigger?: "hero" | "empty";
  /** Rótulo do botão quando não é o título ("Criar o primeiro destino"). */
  label?: string;
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const hero = trigger === "hero";

  return (
    <>
      <Button
        ref={triggerRef}
        type="button"
        size={hero ? "pill-md" : "pill-dialog"}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={hero ? "gap-2 pl-[18px]" : undefined}
        onClick={() => setOpen(true)}
      >
        {hero ? <Plus aria-hidden="true" strokeWidth={2.4} /> : null}
        {label ?? title}
      </Button>
      <CadastroDialog
        open={open}
        onOpenChange={setOpen}
        title={title}
        finalFocus={triggerRef}
      >
        {children(() => setOpen(false))}
      </CadastroDialog>
    </>
  );
}
