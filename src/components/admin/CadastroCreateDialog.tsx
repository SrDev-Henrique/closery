"use client";

import { type LucideIcon, Plus } from "lucide-react";
import { type ReactNode, useRef, useState } from "react";

import { CadastroDialog } from "@/components/admin/CadastroDialog";
import { Button } from "@/components/ui/button";

// O gatilho do "Novo …" de um cadastro e o modal dele num só lugar. `hero` é o botão primário do cabeçalho
// (52px, `Plus`, padding 18 à esquerda e gap 8 como no protótipo), só da área útil acima de 860px: vai na
// `action` do `PageHero`, à direita do título. No celular o protótipo põe o botão na largura toda embaixo da
// descrição, e é o `hero-mobile` (mesmo botão, `w-full`), que vai nos `children` do `PageHero`; um esconde o
// outro com `display: none`, então só um fica na árvore de acessibilidade por largura. `empty` é o do cartão
// de vazio (48px, sem ícone, 15px). Cada gatilho leva o próprio modal: só um abre por vez. O formulário filho
// recebe `close` e a função fecha o modal quando ele salva. Vem de quem chama (um componente cliente por
// cadastro): uma função não atravessa a fronteira entre Server e Client Component. `description` é a linha
// sob o título do modal (o setor em que o turno ou o item será criado).
// Opcionais para o modal que muda de fase (o convite da Equipe: o formulário e depois o link): `icon` troca o
// `Plus` do botão do cabeçalho, `locked` impede fechar por clique fora e Esc (o `CadastroDialog`) e
// `onOpenChange` avisa cada abertura e fechamento, para quem guarda o que o modal mostra voltar ao começo.
export type CadastroTrigger = "hero" | "hero-mobile" | "empty";

const TRIGGER_CLASS: Record<CadastroTrigger, string | undefined> = {
  hero: "gap-2 pl-[18px] max-md:hidden",
  "hero-mobile": "w-full gap-2 md:hidden",
  empty: undefined,
};

export function CadastroCreateDialog({
  title,
  description,
  trigger = "hero",
  label,
  icon: Icon = Plus,
  locked = false,
  onOpenChange,
  children,
}: {
  /** Título do modal e, no `hero`, o rótulo do botão ("Novo destino"). */
  title: string;
  description?: string;
  trigger?: CadastroTrigger;
  /** Rótulo do botão quando não é o título ("Criar o primeiro destino"). */
  label?: string;
  /** O ícone do botão do cabeçalho (`hero` e `hero-mobile`); o padrão é o `Plus`. */
  icon?: LucideIcon;
  /** Com `true`, clicar fora e Esc não fecham o modal; o X e `close` continuam fechando. */
  locked?: boolean;
  /** Chamado com `true` ao abrir e `false` ao fechar, por qualquer caminho. */
  onOpenChange?: (open: boolean) => void;
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpenState] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const hero = trigger !== "empty";

  function setOpen(next: boolean) {
    setOpenState(next);
    onOpenChange?.(next);
  }

  return (
    <>
      <Button
        ref={triggerRef}
        type="button"
        size={hero ? "pill-md" : "pill-dialog"}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={TRIGGER_CLASS[trigger]}
        onClick={() => setOpen(true)}
      >
        {hero ? <Icon aria-hidden="true" strokeWidth={2.4} /> : null}
        {label ?? title}
      </Button>
      <CadastroDialog
        open={open}
        onOpenChange={setOpen}
        title={title}
        description={description}
        finalFocus={triggerRef}
        locked={locked}
      >
        {children(() => setOpen(false))}
      </CadastroDialog>
    </>
  );
}
